import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApiHandler } from "../src/app-server.ts";
import { exportProjectHtml, exportProjectMarkdown, renderAnnotationSvg } from "../src/export.ts";
import {
  extractFrameAt,
  extractKeyframes,
  findBinary,
  planKeyframeTimestamps,
  probeVideo,
  readPngDimensions,
} from "../src/ffmpeg.ts";
import { buildFallbackSop, parseSopResponse, synthesizeSop } from "../src/sop-ai.ts";
import { SopStore } from "../src/store.ts";

let workDir: string;

beforeAll(() => {
  workDir = mkdtempSync(join(tmpdir(), "screen-sop-test-"));
});

afterAll(() => {
  if (workDir && existsSync(workDir)) {
    rmSync(workDir, { recursive: true, force: true });
  }
});

describe("SopStore SQLite CRUD & Seeding", () => {
  test("seeds demo tutorial once and supports full project/step CRUD + reorder", () => {
    const dir = join(workDir, "store-crud");
    const store = new SopStore(dir);

    const demo = store.seedDemoIfEmpty();
    expect(demo).not.toBeNull();
    expect(demo!.id).toBe("sop_demo_guide");
    expect(store.seedDemoIfEmpty()).toBeNull();

    const demoDetail = store.getProjectDetail("sop_demo_guide")!;
    expect(demoDetail.frames.length).toBe(4);
    expect(demoDetail.steps.length).toBe(4);
    expect(demoDetail.steps[0]!.annotations.length).toBeGreaterThan(0);

    // Create custom project
    const proj = store.createProject({
      title: "Release Checklist",
      audience: "Devs",
      language: "en",
      sourceKind: "video",
      status: "ready",
    });
    expect(store.listProjects().length).toBe(2);

    const s1 = store.addStep(proj.id, { title: "First", instruction: "Open app" });
    const s2 = store.addStep(proj.id, { title: "Second", instruction: "Click deploy", calloutType: "warning", calloutText: "Check env" });
    const s3 = store.addStep(proj.id, { title: "Third", instruction: "Verify healthz" });

    // Reorder steps
    const reordered = store.reorderSteps(proj.id, [s3.id, s1.id, s2.id]);
    expect(reordered.map((s) => s.title)).toEqual(["Third", "First", "Second"]);
    expect(reordered.map((s) => s.stepNumber)).toEqual([1, 2, 3]);

    // Update step annotations
    const updated = store.updateStep(proj.id, s1.id, {
      annotations: [
        { id: "a1", kind: "box", x: 0.1, y: 0.2, w: 0.3, h: 0.2, color: "#ef4444" },
        { id: "a2", kind: "number", x: 0.5, y: 0.5, num: 1, color: "#0284c7" },
      ],
    });
    expect(updated?.annotations.length).toBe(2);

    // Delete middle step and verify renumbering
    expect(store.deleteStep(proj.id, s1.id)).toBe(true);
    const remaining = store.listSteps(proj.id);
    expect(remaining.map((s) => s.stepNumber)).toEqual([1, 2]);
    expect(remaining.map((s) => s.title)).toEqual(["Third", "Second"]);

    // Delete project
    expect(store.deleteProject(proj.id)).toBe(true);
    expect(store.getProject(proj.id)).toBeNull();
    store.close();
  });
});

describe("Real local ffmpeg probe & frame extraction", () => {
  test("synthesizes a 2s video and extracts real PNG keyframes + single-second frame", async () => {
    const ffmpeg = findBinary("ffmpeg");
    const ffprobe = findBinary("ffprobe");
    expect(ffmpeg).not.toBeNull();
    expect(ffprobe).not.toBeNull();

    const vidDir = join(workDir, "ffmpeg-real");
    const outFrames = join(vidDir, "frames");
    mkdirSync(vidDir, { recursive: true });
    const videoPath = join(vidDir, "testsrc.mp4");

    const proc = Bun.spawn(
      [
        ffmpeg!,
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc=duration=2:size=320x180:rate=5",
        "-pix_fmt",
        "yuv420p",
        videoPath,
      ],
      { stdout: "pipe", stderr: "pipe" },
    );
    const code = await proc.exited;
    expect(code).toBe(0);
    expect(existsSync(videoPath)).toBe(true);

    // Probe
    const probe = await probeVideo(videoPath);
    expect(probe.durationSec).toBeGreaterThanOrEqual(1.8);
    expect(probe.width).toBe(320);
    expect(probe.height).toBe(180);
    expect(probe.hasAudio).toBe(false);

    // Extract keyframes with a user marker
    const frames = await extractKeyframes(videoPath, outFrames, {
      durationSec: probe.durationSec,
      markers: [{ timestampSec: 0.6, label: "Key click" }],
      minFrames: 4,
      maxFrames: 6,
    });
    expect(frames.length).toBeGreaterThanOrEqual(4);
    expect(frames.some((f) => f.source === "marker" && f.label === "Key click")).toBe(true);

    for (const f of frames) {
      const fullPath = join(outFrames, f.filename);
      expect(existsSync(fullPath)).toBe(true);
      const bytes = await Bun.file(fullPath).bytes();
      // PNG magic bytes: 89 50 4E 47
      expect(bytes[0]).toBe(0x89);
      expect(bytes[1]).toBe(0x50);
      expect(bytes[2]).toBe(0x4e);
      expect(bytes[3]).toBe(0x47);
      const dims = readPngDimensions(bytes);
      expect(dims.width).toBe(320);
      expect(dims.height).toBe(180);
    }

    // Single frame extraction at exact second
    const manualPath = join(outFrames, "manual-1.2.png");
    const single = await extractFrameAt(videoPath, 1.2, manualPath);
    expect(single.width).toBe(320);
    expect(single.height).toBe(180);
    expect(single.sizeBytes).toBeGreaterThan(200);
  });

  test("planKeyframeTimestamps prioritizes markers and caps within bounds", () => {
    const planned = planKeyframeTimestamps({
      durationSec: 60,
      markers: [
        { timestampSec: 5, label: "Start" },
        { timestampSec: 25, label: "Mid" },
      ],
      sceneTimestamps: [12, 18, 40, 52],
      minFrames: 4,
      maxFrames: 8,
    });
    expect(planned.length).toBeGreaterThanOrEqual(4);
    expect(planned.length).toBeLessThanOrEqual(8);
    expect(planned.some((p) => p.source === "marker" && p.timestampSec === 5)).toBe(true);
    expect(planned.some((p) => p.source === "marker" && p.timestampSec === 25)).toBe(true);
  });
});

describe("AI SOP JSON Parsing & Fallback", () => {
  test("parses fenced JSON SOP response and maps frames accurately", () => {
    const frames = [
      {
        id: "frm_1",
        projectId: "p1",
        filename: "frame-001.png",
        mimeType: "image/png",
        timestampSec: 1.5,
        width: 800,
        height: 450,
        source: "marker" as const,
        label: "Open settings",
        createdAt: new Date().toISOString(),
      },
      {
        id: "frm_2",
        projectId: "p1",
        filename: "frame-002.png",
        mimeType: "image/png",
        timestampSec: 8.0,
        width: 800,
        height: 450,
        source: "scene" as const,
        label: null,
        createdAt: new Date().toISOString(),
      },
    ];

    const raw = `Here is your SOP:
\`\`\`json
{
  "title": "Configure Notifications",
  "summary": "Enable alerts in two quick steps.",
  "prerequisites": ["Admin access"],
  "estimatedMinutes": 2,
  "steps": [
    {
      "stepNumber": 1,
      "title": "Open Settings",
      "timestampSec": 1.5,
      "frameId": "frm_1",
      "instruction": "Click **Settings** in the sidebar.",
      "calloutType": "tip",
      "calloutText": "Use Cmd+, for fast access."
    },
    {
      "stepNumber": 2,
      "title": "Save Alert Channel",
      "frameIndex": 2,
      "instruction": "Paste webhook URL and click **Save**.",
      "calloutType": "warning",
      "calloutText": "Never commit tokens."
    }
  ],
  "faq": [{ "q": "Does it work offline?", "a": "Local logs still record." }]
}
\`\`\``;

    const parsed = parseSopResponse(raw, frames, { fallbackTitle: "Fallback" });
    expect(parsed).not.toBeNull();
    expect(parsed!.usedAi).toBe(true);
    expect(parsed!.title).toBe("Configure Notifications");
    expect(parsed!.steps.length).toBe(2);
    expect(parsed!.steps[0]!.frameId).toBe("frm_1");
    expect(parsed!.steps[1]!.frameId).toBe("frm_2");
    expect(parsed!.steps[1]!.calloutType).toBe("warning");
    expect(parsed!.faq.length).toBe(1);
  });

  test("falls back to editable skeleton SOP when AI fails", async () => {
    const dir = join(workDir, "ai-fallback");
    const store = new SopStore(dir);
    const proj = store.createProject({ title: "Offline Video Demo", sourceKind: "video" });
    const f1 = store.addFrame({
      projectId: proj.id,
      filename: "frame-001.png",
      timestampSec: 3,
      source: "marker",
      label: "Login screen",
    });

    const res = await synthesizeSop({
      project: proj,
      frames: [f1],
      framesDir: store.projectFramesDir(proj.id),
      transcriptText: "Click sign in to open dashboard.",
      transcriptSegments: [{ start: 1, end: 5, text: "Click sign in to open dashboard." }],
      askFn: async () => {
        throw new Error("Simulated model timeout");
      },
    });

    expect(res.usedAi).toBe(false);
    expect(res.note).toContain("Simulated model timeout");
    expect(res.steps.length).toBe(1);
    expect(res.steps[0]!.frameId).toBe(f1.id);
    expect(res.steps[0]!.instruction).toContain("Click sign in");

    // Also test direct buildFallbackSop
    const direct = buildFallbackSop(proj, [f1], [], "Offline");
    expect(direct.steps[0]!.title).toBe("Login screen");
    store.close();
  });
});

describe("HTML & Markdown Exports with Vector SVG Annotations", () => {
  test("exports standalone HTML with embedded images, SVG annotation overlay, and Markdown", async () => {
    const dir = join(workDir, "exports");
    const store = new SopStore(dir);
    store.seedDemoIfEmpty();
    const detail = store.getProjectDetail("sop_demo_guide")!;

    const svg = renderAnnotationSvg(
      [
        { id: "b1", kind: "box", x: 0.1, y: 0.1, w: 0.4, h: 0.2, color: "#ef4444" },
        { id: "n1", kind: "number", x: 0.2, y: 0.2, num: 1, color: "#ef4444" },
        { id: "ar1", kind: "arrow", x1: 0.3, y1: 0.3, x2: 0.5, y2: 0.5, color: "#0284c7" },
      ],
      800,
      480,
    );
    expect(svg).toContain("<rect");
    expect(svg).toContain("<circle");
    expect(svg).toContain("<line");
    expect(svg).toContain("marker-end=");

    const html = await exportProjectHtml(
      detail,
      async () => "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      "en",
    );
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("@media print");
    expect(html).toContain("data:image/svg+xml;base64,");
    expect(html).toContain('class="ann-overlay"');
    expect(html).toContain("callout-tip");

    const md = await exportProjectMarkdown(detail, { lang: "zh" });
    expect(md).toContain("# Sample SOP");
    expect(md).toContain("## 1.");
    expect(md).toContain("> **提示:**");
    expect(md).toContain("## 常见问题");

    store.close();
  });
});

describe("HTTP API Routes", () => {
  test("handles healthz, widget, projects, extract-frame, frame serving, and exports", async () => {
    const dir = join(workDir, "http-api");
    const store = new SopStore(dir);
    store.seedDemoIfEmpty();
    const handle = createApiHandler(store);

    // /healthz
    const hRes = (await handle(new Request("http://127.0.0.1/healthz")))!;
    expect(hRes.status).toBe(200);
    expect(await hRes.text()).toBe("ok");

    // /api/widget
    const wRes = (await handle(new Request("http://127.0.0.1/api/widget")))!;
    expect(wRes.status).toBe(200);
    const wJson = (await wRes.json()) as { ok: boolean; items: unknown[]; blocks: unknown[] };
    expect(wJson.ok).toBe(true);
    expect(wJson.items.length).toBeGreaterThan(0);
    expect(wJson.blocks.length).toBeGreaterThan(0);

    // /api/projects
    const pRes = (await handle(new Request("http://127.0.0.1/api/projects")))!;
    const pJson = (await pRes.json()) as { ok: boolean; projects: Array<{ id: string }> };
    expect(pJson.ok).toBe(true);
    expect(pJson.projects[0]!.id).toBe("sop_demo_guide");

    // Serve demo frame + reject traversal
    const fRes = (await handle(new Request("http://127.0.0.1/api/projects/sop_demo_guide/media/frames/demo-01.svg")))!;
    expect(fRes.status).toBe(200);
    expect(fRes.headers.get("content-type")).toContain("image/svg+xml");

    const badRes = (await handle(
      new Request("http://127.0.0.1/api/projects/sop_demo_guide/media/frames/..%2Fscreen-sop.db"),
    ))!;
    expect(badRes.status).toBe(404);

    // Export HTML & MD
    const htmlRes = (await handle(new Request("http://127.0.0.1/api/projects/sop_demo_guide/export.html?lang=en")))!;
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get("content-type")).toContain("text/html");
    expect(await htmlRes.text()).toContain("class=\"ann-overlay\"");

    const mdRes = (await handle(new Request("http://127.0.0.1/api/projects/sop_demo_guide/export.md?lang=zh")))!;
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("content-type")).toContain("text/markdown");

    // PATCH project title
    const patchRes = (await handle(
      new Request("http://127.0.0.1/api/projects/sop_demo_guide", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Updated Demo Title" }),
      }),
    ))!;
    expect(patchRes.status).toBe(200);
    const patchJson = (await patchRes.json()) as { ok: boolean; project: { title: string } };
    expect(patchJson.project.title).toBe("Updated Demo Title");

    // Upload real screenshots sequence
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=",
      "base64",
    );
    const form = new FormData();
    form.append("title", "Quick Shots");
    form.append("files", new File([tinyPng], "step1.png", { type: "image/png" }));
    form.append("files", new File([tinyPng], "step2.png", { type: "image/png" }));

    const shotRes = (await handle(
      new Request("http://127.0.0.1/api/projects/screenshots", { method: "POST", body: form }),
    ))!;
    expect(shotRes.status).toBe(201);
    const shotJson = (await shotRes.json()) as { ok: boolean; project: { id: string } };
    expect(shotJson.ok).toBe(true);

    // Wait briefly for offline screenshots pipeline to settle to ready
    await Bun.sleep(150);
    const detailRes = (await handle(new Request(`http://127.0.0.1/api/projects/${shotJson.project.id}`)))!;
    const detailJson = (await detailRes.json()) as {
      ok: boolean;
      project: { status: string };
      frames: unknown[];
      steps: unknown[];
    };
    expect(detailJson.project.status).toBe("ready");
    expect(detailJson.frames.length).toBe(2);
    expect(detailJson.steps.length).toBe(2);

    // Upload real synthesized mp4 video via POST /api/projects/video, verify pipeline + extract-frame + Range stream
    const ffmpeg = findBinary("ffmpeg")!;
    const vidPath = join(workDir, "api-test.mp4");
    const gen = Bun.spawn(
      [ffmpeg, "-y", "-f", "lavfi", "-i", "testsrc=duration=2:size=320x180:rate=5", "-pix_fmt", "yuv420p", vidPath],
      { stdout: "pipe", stderr: "pipe" },
    );
    expect(await gen.exited).toBe(0);

    const vForm = new FormData();
    vForm.append("title", "Video Pipeline Smoke");
    vForm.append("video", new File([await Bun.file(vidPath).bytes()], "demo.mp4", { type: "video/mp4" }));
    vForm.append("markers", JSON.stringify([{ timestampSec: 0.8, label: "Clicked CTA" }]));

    const vRes = (await handle(
      new Request("http://127.0.0.1/api/projects/video", { method: "POST", body: vForm }),
    ))!;
    expect(vRes.status).toBe(201);
    const vJson = (await vRes.json()) as { ok: boolean; project: { id: string } };

    // Poll until background ffmpeg + fallback synthesis finishes
    let finalStatus = "";
    for (let i = 0; i < 30; i++) {
      await Bun.sleep(100);
      const r = (await handle(new Request(`http://127.0.0.1/api/projects/${vJson.project.id}`)))!;
      const j = (await r.json()) as { project: { status: string } };
      finalStatus = j.project.status;
      if (finalStatus === "ready" || finalStatus === "error") break;
    }
    expect(finalStatus).toBe("ready");

    // Verify Range streaming on video
    const rangeRes = (await handle(
      new Request(`http://127.0.0.1/api/projects/${vJson.project.id}/media/video`, {
        headers: { range: "bytes=0-127" },
      }),
    ))!;
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("content-range")).toMatch(/^bytes 0-127\//);

    // Verify POST /api/projects/:id/extract-frame grabs exact frame
    const grabRes = (await handle(
      new Request(`http://127.0.0.1/api/projects/${vJson.project.id}/extract-frame`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ timestampSec: 1.1 }),
      }),
    ))!;
    expect(grabRes.status).toBe(201);
    const grabJson = (await grabRes.json()) as { ok: boolean; frame: { width: number; height: number } };
    expect(grabJson.ok).toBe(true);
    expect(grabJson.frame.width).toBe(320);
    expect(grabJson.frame.height).toBe(180);

    store.close();
  });
});
