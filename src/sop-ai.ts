import { existsSync } from "node:fs";
import { join } from "node:path";
import { ask, hasSpaceApi, type ModelImageInput } from "../model.ts";
import { sanitizeAnnotations } from "./store.ts";
import type {
  CalloutType,
  FaqItem,
  FrameRecord,
  GeneratedStepDraft,
  ProjectRecord,
  SopSynthesisOutput,
  StepRecord,
  TranscriptSegment,
} from "./types.ts";

export function formatTimestamp(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || !Number.isFinite(sec) || sec < 0) return "00:00";
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const candidates: string[] = [];

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    candidates.push(fenceMatch[1].trim());
  }
  candidates.push(trimmed);

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const text of candidates) {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function normalizeCalloutType(v: unknown): CalloutType | null {
  if (v === "tip" || v === "warning" || v === "note") return v;
  return null;
}

export function parseSopResponse(
  rawText: string,
  frames: FrameRecord[],
  opts: { fallbackTitle: string; selectedFrames?: FrameRecord[] },
): SopSynthesisOutput | null {
  const obj = extractJsonObject(rawText);
  if (!obj) return null;

  const frameById = new Map(frames.map((f) => [f.id, f]));
  const selected = opts.selectedFrames && opts.selectedFrames.length > 0 ? opts.selectedFrames : frames;

  const title = typeof obj.title === "string" && obj.title.trim() ? obj.title.trim() : opts.fallbackTitle;
  const summary = typeof obj.summary === "string" ? obj.summary.trim() : "";
  const prerequisites = Array.isArray(obj.prerequisites)
    ? obj.prerequisites.map((x) => String(x ?? "").trim()).filter(Boolean).slice(0, 12)
    : [];
  const estimatedMinutes = Number.isFinite(Number(obj.estimatedMinutes))
    ? Math.max(1, Math.min(240, Math.round(Number(obj.estimatedMinutes))))
    : Math.max(2, Math.ceil(Math.max(1, frames.length) * 0.8));

  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const steps: GeneratedStepDraft[] = [];

  for (let i = 0; i < rawSteps.length; i++) {
    const item = rawSteps[i];
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;

    let matchedFrame: FrameRecord | undefined;
    if (typeof r.frameId === "string" && frameById.has(r.frameId)) {
      matchedFrame = frameById.get(r.frameId);
    } else if (typeof r.frameIndex === "number" && r.frameIndex >= 1 && r.frameIndex <= selected.length) {
      matchedFrame = selected[Math.floor(r.frameIndex) - 1];
    } else if (typeof r.frameId === "string") {
      const idxMatch = r.frameId.match(/(\d+)/);
      if (idxMatch) {
        const idx = Number(idxMatch[1]) - 1;
        if (idx >= 0 && idx < selected.length) matchedFrame = selected[idx];
      }
    }
    if (!matchedFrame && i < selected.length) {
      matchedFrame = selected[i];
    }

    const tsNum = Number(r.timestampSec);
    const timestampSec =
      Number.isFinite(tsNum) && tsNum >= 0
        ? Math.round(tsNum * 100) / 100
        : matchedFrame
          ? matchedFrame.timestampSec
          : null;

    const stepTitle =
      typeof r.title === "string" && r.title.trim()
        ? r.title.trim()
        : matchedFrame?.label || `Step ${steps.length + 1}`;
    const instruction = typeof r.instruction === "string" ? r.instruction.trim() : "";
    const calloutType = normalizeCalloutType(r.calloutType);
    const calloutText =
      calloutType && typeof r.calloutText === "string" && r.calloutText.trim() ? r.calloutText.trim() : null;

    steps.push({
      stepNumber: steps.length + 1,
      title: stepTitle,
      timestampSec,
      frameId: matchedFrame?.id ?? null,
      instruction,
      calloutType: calloutText ? calloutType : null,
      calloutText,
      annotations: sanitizeAnnotations(r.annotations),
    });
  }

  if (steps.length === 0) return null;

  const faq: FaqItem[] = Array.isArray(obj.faq)
    ? obj.faq
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => ({ q: String(x.q ?? "").trim(), a: String(x.a ?? "").trim() }))
        .filter((x) => x.q.length > 0 && x.a.length > 0)
        .slice(0, 8)
    : [];

  return {
    title,
    summary,
    prerequisites,
    estimatedMinutes,
    steps,
    faq,
    usedAi: true,
  };
}

function transcriptExcerptNear(
  segments: TranscriptSegment[],
  startSec: number,
  endSec: number,
): string {
  if (segments.length === 0) return "";
  const hits = segments.filter((s) => s.end >= startSec - 1 && s.start <= endSec + 1);
  return hits
    .map((h) => h.text)
    .join(" ")
    .trim();
}

export function buildFallbackSop(
  project: ProjectRecord,
  frames: FrameRecord[],
  transcriptSegments: TranscriptSegment[],
  reason: string,
): SopSynthesisOutput {
  const isZh = project.language === "zh" || /[\u4e00-\u9fff]/.test(project.title + project.transcriptText);
  const steps: GeneratedStepDraft[] = frames.map((frame, i) => {
    const nextTs = frames[i + 1]?.timestampSec ?? Math.max(project.durationSec, frame.timestampSec + 10);
    const excerpt = transcriptExcerptNear(transcriptSegments, frame.timestampSec, nextTs);
    const labelTitle = frame.label?.trim();
    const defaultTitle = isZh
      ? labelTitle || `步骤 ${i + 1}（${formatTimestamp(frame.timestampSec)}）`
      : labelTitle || `Step ${i + 1} (${formatTimestamp(frame.timestampSec)})`;

    const instruction = excerpt
      ? excerpt
      : isZh
        ? `查看 ${formatTimestamp(frame.timestampSec)} 处的界面截图，补充本步骤的具体操作说明与预期结果。`
        : `Review the screenshot captured at ${formatTimestamp(frame.timestampSec)} and describe the exact action and expected outcome for this step.`;

    return {
      stepNumber: i + 1,
      title: defaultTitle,
      timestampSec: frame.timestampSec,
      frameId: frame.id,
      instruction,
      calloutType: frame.source === "marker" ? "tip" : null,
      calloutText:
        frame.source === "marker"
          ? isZh
            ? "录制过程中手动标记的关键步骤。"
            : "Captured from a manual step marker during recording."
          : null,
      annotations: [],
    };
  });

  if (steps.length === 0) {
    steps.push({
      stepNumber: 1,
      title: isZh ? "步骤 1" : "Step 1",
      timestampSec: 0,
      frameId: null,
      instruction:
        project.transcriptText ||
        (isZh ? "在此编写操作步骤说明。" : "Write the first step instruction here."),
      calloutType: null,
      calloutText: null,
      annotations: [],
    });
  }

  return {
    title: project.title,
    summary: isZh
      ? `已自动整理 ${frames.length} 张关键截图与时间轴信息，可直接在线编辑、标注截图并导出离线文档。`
      : `Automatically organized ${frames.length} keyframe screenshots with timestamps. Edit instructions, annotate screenshots, and export offline.`,
    prerequisites: [],
    estimatedMinutes: Math.max(2, Math.ceil(steps.length * 0.8)),
    steps,
    faq: [],
    usedAi: false,
    note: reason,
  };
}

export function pickRepresentativeFrames(frames: FrameRecord[], maxCount = 8): FrameRecord[] {
  const visionSupported = frames.filter((f) =>
    ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(f.mimeType),
  );
  if (visionSupported.length <= maxCount) return visionSupported;

  // Always prefer user markers first, then evenly distribute remaining slots
  const markers = visionSupported.filter((f) => f.source === "marker");
  if (markers.length >= maxCount) {
    const out: FrameRecord[] = [];
    const stride = markers.length / maxCount;
    for (let i = 0; i < maxCount; i++) out.push(markers[Math.floor(i * stride)]!);
    return out;
  }

  const selected = new Set<FrameRecord>(markers);
  const remaining = visionSupported.filter((f) => !selected.has(f));
  const need = maxCount - selected.size;
  const stride = remaining.length / need;
  for (let i = 0; i < need; i++) {
    const item = remaining[Math.floor(i * stride)];
    if (item) selected.add(item);
  }
  return visionSupported.filter((f) => selected.has(f)).slice(0, maxCount);
}

export async function synthesizeSop(opts: {
  project: ProjectRecord;
  frames: FrameRecord[];
  framesDir: string;
  transcriptText: string;
  transcriptSegments: TranscriptSegment[];
  askFn?: typeof ask;
}): Promise<SopSynthesisOutput> {
  const { project, frames, framesDir, transcriptText, transcriptSegments } = opts;
  const runAsk = opts.askFn ?? ask;

  if (!opts.askFn && !hasSpaceApi()) {
    return buildFallbackSop(
      project,
      frames,
      transcriptSegments,
      "AI model service is not configured in this standalone environment; generated an editable skeleton SOP with all extracted screenshots.",
    );
  }

  const selectedFrames = pickRepresentativeFrames(frames, 8);
  const images: ModelImageInput[] = [];
  const attachedFrames: FrameRecord[] = [];

  for (const frame of selectedFrames) {
    const filePath = join(framesDir, frame.filename);
    if (!existsSync(filePath)) continue;
    const bytes = await Bun.file(filePath).bytes();
    if (bytes.byteLength === 0 || bytes.byteLength > 4.8 * 1024 * 1024) continue;
    images.push({ data: Buffer.from(bytes).toString("base64") });
    attachedFrames.push(frame);
  }

  const langDirective =
    project.language === "zh"
      ? "Write the entire SOP in clear, concise Simplified Chinese."
      : project.language === "en"
        ? "Write the entire SOP in clear, concise English."
        : "Write the SOP in the same language as the project title and transcript (default to English if unclear).";

  const frameCatalog = (attachedFrames.length > 0 ? attachedFrames : frames)
    .map(
      (f, i) =>
        `- img${i + 1} | frameId="${f.id}" | time=${formatTimestamp(f.timestampSec)} (${f.timestampSec}s) | source=${f.source}${f.label ? ` | userMarker="${f.label}"` : ""}`,
    )
    .join("\n");

  const transcriptBlock =
    transcriptSegments.length > 0
      ? transcriptSegments
          .map((s) => `[${formatTimestamp(s.start)}-${formatTimestamp(s.end)}] ${s.text}`)
          .join("\n")
      : transcriptText || "(No spoken narration / silent capture)";

  const system = `You are a senior technical writer creating crisp, editorial Standard Operating Procedures (SOPs) and illustrated tutorials from screen recordings and screenshots.
Return ONLY valid JSON with no markdown commentary outside the JSON object.
${langDirective}`;

  const prompt = `Create a structured illustrated step-by-step SOP tutorial from the provided screenshots and narration.

Project title hint: ${project.title}
Target audience: ${project.audience || "General users / team members"}
Video duration: ${project.durationSec > 0 ? `${project.durationSec}s` : "Screenshot sequence"}

Available keyframe screenshots (attached in exact img1..imgN order):
${frameCatalog || "(No screenshots attached)"}

Timestamped narration / transcript:
${transcriptBlock.slice(0, 12000)}

Return a single JSON object matching this exact schema:
{
  "title": "Clear action-oriented tutorial title",
  "summary": "2-sentence overview of what the reader will accomplish",
  "prerequisites": ["Short prerequisite 1", "Short prerequisite 2"],
  "estimatedMinutes": 4,
  "steps": [
    {
      "stepNumber": 1,
      "title": "Concise imperative step title",
      "timestampSec": 2.0,
      "frameId": "frm_...",
      "instruction": "Clear, specific step instructions referencing visible UI labels/buttons. Use **bold** for UI controls and \`code\` for commands.",
      "calloutType": "tip",
      "calloutText": "Optional helpful tip, warning, or note (omit calloutType and calloutText when unnecessary)"
    }
  ],
  "faq": [
    { "q": "Common question?", "a": "Concise practical answer." }
  ]
}

Rules:
- Map each step's "frameId" to one of the exact frameId values listed above.
- Cover all key actions in chronological order (typically 4 to 10 steps).
- Only include calloutType ("tip" | "warning" | "note") when genuinely helpful.`;

  try {
    const raw = await runAsk(prompt, {
      tag: "sop",
      system,
      images: images.length > 0 ? images : undefined,
      timeoutMs: 300_000,
    });
    const parsed = parseSopResponse(raw, frames, {
      fallbackTitle: project.title,
      selectedFrames: attachedFrames.length > 0 ? attachedFrames : frames,
    });
    if (parsed) return parsed;
    return buildFallbackSop(
      project,
      frames,
      transcriptSegments,
      "AI returned an unrecognized format; fell back to editable skeleton SOP with all screenshots preserved.",
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return buildFallbackSop(
      project,
      frames,
      transcriptSegments,
      `AI synthesis skipped (${msg}); created an editable skeleton SOP with all extracted screenshots.`,
    );
  }
}

export async function rewriteStepWithAi(opts: {
  project: ProjectRecord;
  step: StepRecord;
  frame?: FrameRecord | null;
  framesDir: string;
  userPrompt: string;
  language?: string;
  askFn?: typeof ask;
}): Promise<{ title: string; instruction: string; calloutType: CalloutType | null; calloutText: string | null }> {
  const runAsk = opts.askFn ?? ask;
  const images: ModelImageInput[] = [];
  if (
    opts.frame &&
    ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(opts.frame.mimeType)
  ) {
    const p = join(opts.framesDir, opts.frame.filename);
    if (existsSync(p)) {
      const bytes = await Bun.file(p).bytes();
      if (bytes.byteLength > 0 && bytes.byteLength <= 4.8 * 1024 * 1024) {
        images.push({ data: Buffer.from(bytes).toString("base64") });
      }
    }
  }

  const langHint =
    opts.language === "zh"
      ? "Reply in Simplified Chinese."
      : opts.language === "en"
        ? "Reply in English."
        : "Keep the same language as the existing step unless the user explicitly asks to translate.";

  const prompt = `Rewrite a single step in an SOP tutorial according to the user's request.

Tutorial title: ${opts.project.title}
Current step #${opts.step.stepNumber}:
- title: ${opts.step.title}
- instruction: ${opts.step.instruction}
- calloutType: ${opts.step.calloutType ?? "none"}
- calloutText: ${opts.step.calloutText ?? ""}

User request: ${opts.userPrompt}
${langHint}

Return ONLY a JSON object:
{
  "title": "Updated concise step title",
  "instruction": "Updated step instruction",
  "calloutType": "tip" | "warning" | "note" | null,
  "calloutText": "Updated callout text or null"
}`;

  const raw = await runAsk(prompt, {
    tag: "rewrite",
    system: "You refine individual SOP tutorial steps. Reply with valid JSON only.",
    images: images.length > 0 ? images : undefined,
    timeoutMs: 120_000,
  });

  const parsed = extractJsonObject(raw);
  if (!parsed) {
    return {
      title: opts.step.title,
      instruction: raw.trim() || opts.step.instruction,
      calloutType: opts.step.calloutType,
      calloutText: opts.step.calloutText,
    };
  }

  const calloutType = normalizeCalloutType(parsed.calloutType);
  const calloutText =
    calloutType && typeof parsed.calloutText === "string" && parsed.calloutText.trim()
      ? parsed.calloutText.trim()
      : null;

  return {
    title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : opts.step.title,
    instruction:
      typeof parsed.instruction === "string" && parsed.instruction.trim()
        ? parsed.instruction.trim()
        : opts.step.instruction,
    calloutType: calloutText ? calloutType : null,
    calloutText,
  };
}
