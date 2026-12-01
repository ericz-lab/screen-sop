import { existsSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { hasSpaceApi } from "../model.ts";
import { exportProjectHtml, exportProjectMarkdown } from "./export.ts";
import { extractFrameAt, getMediaCapabilities, readPngDimensions } from "./ffmpeg.ts";
import { startRegeneratePipeline, startScreenshotsPipeline, startVideoPipeline } from "./pipeline.ts";
import { rewriteStepWithAi } from "./sop-ai.ts";
import { sanitizeAnnotations, type SopStore } from "./store.ts";
import type { CalloutType, FaqItem, FrameRecord, MarkerInput, SourceKind } from "./types.ts";

const SAFE_FILENAME = /^[a-zA-Z0-9._-]+$/;

function guessVideoExt(filename: string, mime: string): string {
  const ext = extname(filename).toLowerCase();
  if ([".mp4", ".mov", ".webm", ".mkv", ".m4v"].includes(ext)) return ext;
  if (mime.includes("webm")) return ".webm";
  if (mime.includes("quicktime")) return ".mov";
  if (mime.includes("matroska")) return ".mkv";
  return ".mp4";
}

function guessVideoMime(filename: string): string {
  const ext = extname(filename).toLowerCase();
  if (ext === ".webm") return "video/webm";
  if (ext === ".mov") return "video/quicktime";
  if (ext === ".mkv") return "video/x-matroska";
  return "video/mp4";
}

function guessImageInfo(filename: string, mime: string): { ext: string; mimeType: string } | null {
  const ext = extname(filename).toLowerCase();
  if (mime === "image/png" || ext === ".png") return { ext: ".png", mimeType: "image/png" };
  if (mime === "image/jpeg" || ext === ".jpg" || ext === ".jpeg") return { ext: ".jpg", mimeType: "image/jpeg" };
  if (mime === "image/webp" || ext === ".webp") return { ext: ".webp", mimeType: "image/webp" };
  if (mime === "image/gif" || ext === ".gif") return { ext: ".gif", mimeType: "image/gif" };
  if (mime === "image/svg+xml" || ext === ".svg") return { ext: ".svg", mimeType: "image/svg+xml" };
  return null;
}

function safeDownloadName(title: string, ext: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${slug || "screen-sop"}.${ext}`;
}

export function buildWidgetPayload(store: SopStore) {
  const projects = store.listProjects();
  const totalGuides = projects.length;
  const totalSteps = projects.reduce((sum, p) => sum + p.stepCount, 0);
  const readyCount = projects.filter((p) => p.status === "ready").length;
  const latest = projects[0] ?? null;

  const items = projects.slice(0, 5).map((p) => ({
    text: `${p.title} · ${p.stepCount} steps`,
    url: `/?project=${encodeURIComponent(p.id)}`,
    time: p.updatedAt,
  }));

  if (items.length === 0) {
    items.push({
      text: "No SOP guides yet — record your screen or drop a video",
      url: "/",
      time: new Date().toISOString(),
    });
  }

  const blocks: Array<Record<string, unknown>> = [
    {
      type: "metric",
      label: { en: "SOP Guides", zh: "图文教程" },
      value: totalGuides,
      caption: {
        en: `${readyCount} ready · ${totalSteps} steps total`,
        zh: `已就绪 ${readyCount} 份 · 共 ${totalSteps} 步`,
      },
      tone: totalGuides > 0 ? "positive" : "neutral",
      url: "/",
    },
  ];

  if (latest) {
    blocks.push({
      type: "status",
      label: { en: "Latest Guide", zh: "最近教程" },
      value: latest.title.slice(0, 120),
      caption: {
        en: `${latest.stepCount} steps · ~${latest.estimatedMinutes} min`,
        zh: `${latest.stepCount} 步 · 约 ${latest.estimatedMinutes} 分钟`,
      },
      time: latest.updatedAt,
      tone: latest.status === "error" ? "negative" : latest.status === "ready" ? "positive" : "warning",
      url: `/?project=${encodeURIComponent(latest.id)}`,
    });
  }

  return {
    ok: true,
    asOf: new Date().toISOString(),
    items,
    blocks,
  };
}

function parseMarkersField(raw: FormDataEntryValue | null): MarkerInput[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((item): MarkerInput | null => {
        if (typeof item === "number" && Number.isFinite(item) && item >= 0) {
          return { timestampSec: Math.round(item * 100) / 100 };
        }
        if (item && typeof item === "object") {
          const r = item as Record<string, unknown>;
          const ts = Number(r.timestampSec ?? r.time ?? r.t);
          if (Number.isFinite(ts) && ts >= 0) {
            return {
              timestampSec: Math.round(ts * 100) / 100,
              label: typeof r.label === "string" && r.label.trim() ? r.label.trim().slice(0, 120) : undefined,
            };
          }
        }
        return null;
      })
      .filter((x): x is MarkerInput => x !== null)
      .slice(0, 30);
  } catch {
    return [];
  }
}

async function readFrameAsDataUri(store: SopStore, projectId: string, frame: FrameRecord): Promise<string | null> {
  const filePath = join(store.projectFramesDir(projectId), frame.filename);
  if (!existsSync(filePath)) return null;
  const bytes = await Bun.file(filePath).bytes();
  const base64 = Buffer.from(bytes).toString("base64");
  return `data:${frame.mimeType};base64,${base64}`;
}

export function createApiHandler(store: SopStore) {
  return async function handleRequest(req: Request): Promise<Response | null> {
    const url = new URL(req.url);
    const { pathname } = url;
    const method = req.method.toUpperCase();

    if (pathname === "/healthz" && method === "GET") {
      return new Response("ok", { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
    }

    if (pathname === "/api/widget" && method === "GET") {
      return Response.json(buildWidgetPayload(store));
    }

    if (pathname === "/api/capabilities" && method === "GET") {
      const media = getMediaCapabilities();
      return Response.json({
        ok: true,
        ffmpeg: Boolean(media.ffmpeg),
        ffprobe: Boolean(media.ffprobe),
        spaceApi: hasSpaceApi(),
      });
    }

    // List projects
    if (pathname === "/api/projects" && method === "GET") {
      return Response.json({ ok: true, projects: store.listProjects() });
    }

    // Upload video or screen recording
    if (pathname === "/api/projects/video" && method === "POST") {
      try {
        const form = await req.formData();
        const file = form.get("video");
        if (!(file instanceof File) || file.size === 0) {
          return Response.json({ ok: false, error: "A non-empty video file is required." }, { status: 400 });
        }
        const rawTitle = String(form.get("title") ?? "").trim();
        const audience = String(form.get("audience") ?? "").trim().slice(0, 120);
        const language = String(form.get("language") ?? "auto").trim() || "auto";
        const sourceRaw = String(form.get("sourceKind") ?? "video");
        const sourceKind: SourceKind = sourceRaw === "recording" ? "recording" : "video";
        const markers = parseMarkersField(form.get("markers"));

        const fallbackTitle = file.name.replace(/\.[^.]+$/, "") || "Screen Recording SOP";
        const ext = guessVideoExt(file.name, file.type);
        const videoFilename = `source${ext}`;

        const project = store.createProject({
          title: rawTitle || fallbackTitle,
          audience,
          language,
          sourceKind,
          status: "probing",
          videoFilename,
          markers,
        });

        const videoPath = join(store.projectMediaDir(project.id), videoFilename);
        await Bun.write(videoPath, file);

        startVideoPipeline(store, project.id);
        return Response.json({ ok: true, project: store.getProject(project.id) }, { status: 201 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return Response.json({ ok: false, error: msg }, { status: 500 });
      }
    }

    // Upload screenshot sequence
    if (pathname === "/api/projects/screenshots" && method === "POST") {
      try {
        const form = await req.formData();
        const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
        if (files.length === 0) {
          return Response.json({ ok: false, error: "Please upload at least one screenshot image." }, { status: 400 });
        }

        const rawTitle = String(form.get("title") ?? "").trim();
        const audience = String(form.get("audience") ?? "").trim().slice(0, 120);
        const language = String(form.get("language") ?? "auto").trim() || "auto";

        const project = store.createProject({
          title: rawTitle || "Illustrated Screenshot SOP",
          audience,
          language,
          sourceKind: "screenshots",
          status: "synthesizing",
        });

        const framesDir = store.projectFramesDir(project.id);
        let savedCount = 0;

        for (let i = 0; i < Math.min(files.length, 24); i++) {
          const f = files[i]!;
          const info = guessImageInfo(f.name, f.type);
          if (!info) continue;
          const filename = `shot-${String(i + 1).padStart(3, "0")}${info.ext}`;
          const targetPath = join(framesDir, filename);
          const bytes = new Uint8Array(await f.arrayBuffer());
          await Bun.write(targetPath, bytes);
          const dims = info.mimeType === "image/png" ? readPngDimensions(bytes) : { width: 0, height: 0 };
          store.addFrame({
            projectId: project.id,
            filename,
            mimeType: info.mimeType,
            timestampSec: i * 5,
            width: dims.width,
            height: dims.height,
            source: "upload",
            label: f.name.replace(/\.[^.]+$/, "").slice(0, 80) || null,
          });
          savedCount++;
        }

        if (savedCount === 0) {
          store.deleteProject(project.id);
          return Response.json(
            { ok: false, error: "No supported image files found (PNG, JPG, WebP, GIF)." },
            { status: 400 },
          );
        }

        startScreenshotsPipeline(store, project.id);
        return Response.json({ ok: true, project: store.getProject(project.id) }, { status: 201 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return Response.json({ ok: false, error: msg }, { status: 500 });
      }
    }

    // Match /api/projects/:id/...
    const projMatch = pathname.match(/^\/api\/projects\/([^/]+)(?:\/(.*))?$/);
    if (!projMatch) return null;

    const projectId = decodeURIComponent(projMatch[1]!);
    const sub = projMatch[2] ?? "";

    // GET /api/projects/:id
    if (sub === "" && method === "GET") {
      const detail = store.getProjectDetail(projectId);
      if (!detail) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      return Response.json({ ok: true, ...detail });
    }

    // PATCH /api/projects/:id
    if (sub === "" && method === "PATCH") {
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body || typeof body !== "object") {
        return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
      }
      const patch: Parameters<SopStore["updateProject"]>[1] = {};
      if (typeof body.title === "string") patch.title = body.title;
      if (typeof body.summary === "string") patch.summary = body.summary;
      if (typeof body.audience === "string") patch.audience = body.audience;
      if (typeof body.language === "string") patch.language = body.language;
      if (typeof body.estimatedMinutes === "number" && Number.isFinite(body.estimatedMinutes)) {
        patch.estimatedMinutes = body.estimatedMinutes;
      }
      if (Array.isArray(body.prerequisites)) {
        patch.prerequisites = body.prerequisites.map((x) => String(x ?? "").trim()).filter(Boolean).slice(0, 20);
      }
      if (Array.isArray(body.faq)) {
        patch.faq = body.faq
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((x): FaqItem => ({ q: String(x.q ?? "").trim(), a: String(x.a ?? "").trim() }))
          .filter((x) => x.q || x.a)
          .slice(0, 15);
      }
      if (typeof body.transcriptText === "string") patch.transcriptText = body.transcriptText;

      const updated = store.updateProject(projectId, patch);
      if (!updated) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      return Response.json({ ok: true, project: updated });
    }

    // DELETE /api/projects/:id
    if (sub === "" && method === "DELETE") {
      const removed = store.deleteProject(projectId);
      if (!removed) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      return Response.json({ ok: true });
    }

    // POST /api/projects/:id/regenerate
    if (sub === "regenerate" && method === "POST") {
      const project = store.getProject(projectId);
      if (!project) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      if (typeof body.language === "string" && body.language.trim()) {
        store.updateProject(projectId, { language: body.language.trim() });
      }
      startRegeneratePipeline(store, projectId);
      return Response.json({ ok: true, project: store.getProject(projectId) });
    }

    // POST /api/projects/:id/extract-frame
    if (sub === "extract-frame" && method === "POST") {
      const project = store.getProject(projectId);
      if (!project) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      if (!project.videoFilename) {
        return Response.json({ ok: false, error: "This project does not have a source video." }, { status: 400 });
      }
      const videoPath = join(store.projectMediaDir(projectId), project.videoFilename);
      if (!existsSync(videoPath)) {
        return Response.json({ ok: false, error: "Source video file not found on disk." }, { status: 404 });
      }
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      const timestampSec = Number(body?.timestampSec);
      if (!Number.isFinite(timestampSec) || timestampSec < 0) {
        return Response.json({ ok: false, error: "Valid timestampSec (>= 0) is required." }, { status: 400 });
      }

      try {
        const filename = `manual-${Date.now()}-${Math.floor(timestampSec * 10)}.png`;
        const outPath = join(store.projectFramesDir(projectId), filename);
        const info = await extractFrameAt(videoPath, timestampSec, outPath);
        const frame = store.addFrame({
          projectId,
          filename,
          mimeType: "image/png",
          timestampSec: Math.round(timestampSec * 100) / 100,
          width: info.width || project.videoWidth,
          height: info.height || project.videoHeight,
          source: "manual",
          label: typeof body?.label === "string" && body.label.trim() ? body.label.trim().slice(0, 80) : null,
        });

        let updatedStep = null;
        if (typeof body?.stepId === "string" && body.stepId.trim()) {
          updatedStep = store.updateStep(projectId, body.stepId.trim(), {
            frameId: frame.id,
            timestampSec: frame.timestampSec,
          });
        }
        return Response.json({ ok: true, frame, step: updatedStep }, { status: 201 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return Response.json({ ok: false, error: msg }, { status: 500 });
      }
    }

    // POST /api/projects/:id/steps
    if (sub === "steps" && method === "POST") {
      const project = store.getProject(projectId);
      if (!project) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const step = store.addStep(projectId, {
        title: typeof body.title === "string" ? body.title : undefined,
        timestampSec: typeof body.timestampSec === "number" ? body.timestampSec : null,
        frameId: typeof body.frameId === "string" ? body.frameId : null,
        instruction: typeof body.instruction === "string" ? body.instruction : "",
        calloutType:
          body.calloutType === "tip" || body.calloutType === "warning" || body.calloutType === "note"
            ? body.calloutType
            : null,
        calloutText: typeof body.calloutText === "string" ? body.calloutText : null,
        annotations: sanitizeAnnotations(body.annotations),
      });
      return Response.json({ ok: true, step, steps: store.listSteps(projectId) }, { status: 201 });
    }

    // POST /api/projects/:id/steps/reorder
    if (sub === "steps/reorder" && method === "POST") {
      const project = store.getProject(projectId);
      if (!project) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      const body = (await req.json().catch(() => null)) as { stepIds?: unknown } | null;
      if (!Array.isArray(body?.stepIds)) {
        return Response.json({ ok: false, error: "stepIds array is required" }, { status: 400 });
      }
      const steps = store.reorderSteps(
        projectId,
        body.stepIds.map((x) => String(x)),
      );
      return Response.json({ ok: true, steps });
    }

    // Step item routes: /api/projects/:id/steps/:stepId[/rewrite]
    const stepMatch = sub.match(/^steps\/([^/]+)(?:\/(rewrite))?$/);
    if (stepMatch) {
      const stepId = decodeURIComponent(stepMatch[1]!);
      const action = stepMatch[2] ?? "";

      if (action === "" && method === "PATCH") {
        const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
        if (!body || typeof body !== "object") {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }
        const patch: Parameters<SopStore["updateStep"]>[2] = {};
        if (typeof body.title === "string") patch.title = body.title;
        if (body.timestampSec === null || (typeof body.timestampSec === "number" && Number.isFinite(body.timestampSec))) {
          patch.timestampSec = body.timestampSec;
        }
        if (body.frameId === null || typeof body.frameId === "string") patch.frameId = body.frameId;
        if (typeof body.instruction === "string") patch.instruction = body.instruction;
        if (
          body.calloutType === null ||
          body.calloutType === "tip" ||
          body.calloutType === "warning" ||
          body.calloutType === "note"
        ) {
          patch.calloutType = body.calloutType as CalloutType | null;
        }
        if (body.calloutText === null || typeof body.calloutText === "string") patch.calloutText = body.calloutText;
        if (Array.isArray(body.annotations)) patch.annotations = sanitizeAnnotations(body.annotations);

        const updated = store.updateStep(projectId, stepId, patch);
        if (!updated) return Response.json({ ok: false, error: "Step not found" }, { status: 404 });
        return Response.json({ ok: true, step: updated });
      }

      if (action === "" && method === "DELETE") {
        const removed = store.deleteStep(projectId, stepId);
        if (!removed) return Response.json({ ok: false, error: "Step not found" }, { status: 404 });
        return Response.json({ ok: true, steps: store.listSteps(projectId) });
      }

      if (action === "rewrite" && method === "POST") {
        const project = store.getProject(projectId);
        const step = store.getStep(stepId);
        if (!project || !step || step.projectId !== projectId) {
          return Response.json({ ok: false, error: "Step not found" }, { status: 404 });
        }
        const body = (await req.json().catch(() => null)) as { prompt?: string; language?: string } | null;
        const userPrompt = String(body?.prompt ?? "").trim();
        if (!userPrompt) {
          return Response.json({ ok: false, error: "Rewrite instruction prompt is required." }, { status: 400 });
        }
        try {
          const frame = step.frameId ? store.getFrame(step.frameId) : null;
          const rewritten = await rewriteStepWithAi({
            project,
            step,
            frame,
            framesDir: store.projectFramesDir(projectId),
            userPrompt,
            language: body?.language,
          });
          const updated = store.updateStep(projectId, stepId, rewritten);
          return Response.json({ ok: true, step: updated });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return Response.json({ ok: false, error: msg }, { status: 502 });
        }
      }
    }

    // Stream video with Range support
    if (sub === "media/video" && method === "GET") {
      const project = store.getProject(projectId);
      if (!project || !project.videoFilename) {
        return new Response("Not found", { status: 404 });
      }
      const videoPath = join(store.projectMediaDir(projectId), project.videoFilename);
      if (!existsSync(videoPath)) return new Response("Not found", { status: 404 });

      const size = statSync(videoPath).size;
      const mime = guessVideoMime(project.videoFilename);
      const range = req.headers.get("range");
      const file = Bun.file(videoPath);

      if (range) {
        const m = range.match(/bytes=(\d*)-(\d*)/);
        if (m) {
          const start = m[1] ? Number(m[1]) : 0;
          const end = m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
          if (start >= size || start > end) {
            return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
          }
          const chunk = file.slice(start, end + 1);
          return new Response(chunk, {
            status: 206,
            headers: {
              "content-type": mime,
              "accept-ranges": "bytes",
              "content-range": `bytes ${start}-${end}/${size}`,
              "content-length": String(end - start + 1),
              "cache-control": "private, max-age=3600",
            },
          });
        }
      }

      return new Response(file, {
        status: 200,
        headers: {
          "content-type": mime,
          "accept-ranges": "bytes",
          "content-length": String(size),
          "cache-control": "private, max-age=3600",
        },
      });
    }

    // Serve frame image
    const frameMatch = sub.match(/^media\/frames\/([^/]+)$/);
    if (frameMatch && method === "GET") {
      const rawName = decodeURIComponent(frameMatch[1]!);
      const cleanName = basename(rawName);
      if (!SAFE_FILENAME.test(cleanName)) {
        return new Response("Bad filename", { status: 400 });
      }
      const filePath = join(store.projectFramesDir(projectId), cleanName);
      if (!existsSync(filePath)) return new Response("Not found", { status: 404 });
      const info = guessImageInfo(cleanName, "");
      return new Response(Bun.file(filePath), {
        status: 200,
        headers: {
          "content-type": info?.mimeType ?? "application/octet-stream",
          "cache-control": "private, max-age=3600",
        },
      });
    }

    // Export standalone HTML
    if (sub === "export.html" && method === "GET") {
      const detail = store.getProjectDetail(projectId);
      if (!detail) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      const lang = url.searchParams.get("lang") === "zh" ? "zh" : "en";
      const html = await exportProjectHtml(
        detail,
        (frame) => readFrameAsDataUri(store, projectId, frame),
        lang,
      );
      const headers: Record<string, string> = {
        "content-type": "text/html; charset=utf-8",
      };
      if (url.searchParams.get("download") === "1") {
        headers["content-disposition"] = `attachment; filename="${safeDownloadName(detail.project.title, "html")}"`;
      }
      return new Response(html, { status: 200, headers });
    }

    // Export Markdown
    if (sub === "export.md" && method === "GET") {
      const detail = store.getProjectDetail(projectId);
      if (!detail) return Response.json({ ok: false, error: "Project not found" }, { status: 404 });
      const lang = url.searchParams.get("lang") === "zh" ? "zh" : "en";
      const embedImages = url.searchParams.get("embed") === "1";
      const md = await exportProjectMarkdown(detail, {
        lang,
        embedImages,
        readFrameDataUri: embedImages ? (frame) => readFrameAsDataUri(store, projectId, frame) : undefined,
      });
      const headers: Record<string, string> = {
        "content-type": "text/markdown; charset=utf-8",
      };
      if (url.searchParams.get("download") === "1") {
        headers["content-disposition"] = `attachment; filename="${safeDownloadName(detail.project.title, "md")}"`;
      }
      return new Response(md, { status: 200, headers });
    }

    return null;
  };
}
