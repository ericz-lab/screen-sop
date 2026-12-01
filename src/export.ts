import { formatTimestamp } from "./sop-ai.ts";
import type { Annotation, CalloutType, FrameRecord, ProjectDetail } from "./types.ts";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderInlineMarkdown(text: string): string {
  const escaped = escapeHtml(text);
  const withCode = escaped.replace(/`([^`]+)`/g, "<code>$1</code>");
  const withBold = withCode.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const withItalic = withBold.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");
  return withItalic.replace(/\n/g, "<br/>");
}

/**
 * Generates a crisp aspect-aware vector SVG overlay for screenshot annotations.
 * Using aspect-corrected viewBox ensures numbered circles and arrowheads stay circular/proportional.
 */
export function renderAnnotationSvg(annotations: Annotation[], width = 1600, height = 960): string {
  if (!annotations || annotations.length === 0) return "";
  const w = width > 0 ? width : 1600;
  const h = height > 0 ? height : 960;
  const vw = 1000;
  const vh = Math.max(200, Math.round((vw * h) / w));
  const strokeW = Math.max(4, Math.round(vw * 0.0055));
  const badgeR = Math.max(16, Math.round(vw * 0.02));

  const defs: string[] = [];
  const usedArrowColors = new Map<string, string>();

  const arrowMarkerId = (color: string) => {
    const clean = color.replace(/[^a-zA-Z0-9]/g, "");
    const id = `arrow-${clean || "red"}`;
    if (!usedArrowColors.has(id)) {
      usedArrowColors.set(id, color);
      defs.push(
        `<marker id="${id}" markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto" markerUnits="strokeWidth">` +
          `<path d="M0,0 L8,3.5 L0,7 z" fill="${escapeHtml(color)}"/>` +
          `</marker>`,
      );
    }
    return id;
  };

  const parts: string[] = [];
  for (const ann of annotations) {
    const color = ann.color || "#ef4444";
    if (ann.kind === "box") {
      const rx = (ann.x * vw).toFixed(1);
      const ry = (ann.y * vh).toFixed(1);
      const rw = (ann.w * vw).toFixed(1);
      const rh = (ann.h * vh).toFixed(1);
      parts.push(
        `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="8" fill="${escapeHtml(color)}" fill-opacity="0.10" stroke="${escapeHtml(color)}" stroke-width="${strokeW}"/>`,
      );
    } else if (ann.kind === "arrow") {
      const mid = arrowMarkerId(color);
      const x1 = (ann.x1 * vw).toFixed(1);
      const y1 = (ann.y1 * vh).toFixed(1);
      const x2 = (ann.x2 * vw).toFixed(1);
      const y2 = (ann.y2 * vh).toFixed(1);
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeHtml(color)}" stroke-width="${strokeW + 1}" stroke-linecap="round" marker-end="url(#${mid})"/>`,
      );
    } else if (ann.kind === "number") {
      const cx = (ann.x * vw).toFixed(1);
      const cy = (ann.y * vh).toFixed(1);
      parts.push(
        `<g>` +
          `<circle cx="${cx}" cy="${cy}" r="${badgeR}" fill="${escapeHtml(color)}" stroke="#ffffff" stroke-width="3"/>` +
          `<text x="${cx}" y="${(Number(cy) + 6).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700">${ann.num}</text>` +
          `</g>`,
      );
    }
  }

  return `<svg class="ann-overlay" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" preserveAspectRatio="none">${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${parts.join("")}</svg>`;
}

const CALLOUT_LABELS: Record<"en" | "zh", Record<CalloutType, string>> = {
  en: { tip: "Tip", warning: "Warning", note: "Note" },
  zh: { tip: "提示", warning: "注意", note: "说明" },
};

export async function exportProjectHtml(
  detail: ProjectDetail,
  readFrameDataUri: (frame: FrameRecord) => Promise<string | null>,
  lang: "en" | "zh" = "en",
): Promise<string> {
  const { project, frames, steps } = detail;
  const frameMap = new Map(frames.map((f) => [f.id, f]));
  const isZh = lang === "zh";

  const labels = {
    guideTag: isZh ? "图文操作手册 · SOP" : "ILLUSTRATED SOP GUIDE",
    steps: isZh ? "步骤" : "steps",
    minutes: isZh ? "分钟阅读" : "min read",
    audience: isZh ? "适用对象" : "Audience",
    prereqs: isZh ? "准备工作" : "Prerequisites",
    faq: isZh ? "常见问题" : "Frequently Asked Questions",
    transcript: isZh ? "旁白时间轴记录" : "Timestamped Transcript",
    generatedBy: isZh ? "由 Screen SOP 本地离线生成" : "Generated locally by Screen SOP",
    printBtn: isZh ? "打印 / 另存为 PDF" : "Print / Save as PDF",
  };

  const stepHtmlParts: string[] = [];
  for (const step of steps) {
    const frame = step.frameId ? frameMap.get(step.frameId) : null;
    const dataUri = frame ? await readFrameDataUri(frame) : null;
    const overlaySvg =
      frame && step.annotations.length > 0
        ? renderAnnotationSvg(step.annotations, frame.width || 1600, frame.height || 960)
        : "";

    const mediaBlock = dataUri
      ? `<figure class="step-figure">
          <div class="frame-stage">
            <img src="${dataUri}" alt="${escapeHtml(step.title)}" />
            ${overlaySvg}
          </div>
          ${step.timestampSec !== null ? `<figcaption>${formatTimestamp(step.timestampSec)}</figcaption>` : ""}
        </figure>`
      : "";

    const calloutBlock =
      step.calloutType && step.calloutText
        ? `<aside class="callout callout-${step.calloutType}">
            <span class="callout-badge">${CALLOUT_LABELS[lang][step.calloutType]}</span>
            <p>${renderInlineMarkdown(step.calloutText)}</p>
          </aside>`
        : "";

    stepHtmlParts.push(`<section class="step-card">
      <div class="step-head">
        <span class="step-num">${String(step.stepNumber).padStart(2, "0")}</span>
        <div class="step-title-wrap">
          <h2>${escapeHtml(step.title)}</h2>
          ${step.timestampSec !== null ? `<span class="ts-pill">${formatTimestamp(step.timestampSec)}</span>` : ""}
        </div>
      </div>
      <div class="step-body">${renderInlineMarkdown(step.instruction)}</div>
      ${mediaBlock}
      ${calloutBlock}
    </section>`);
  }

  const prereqHtml =
    project.prerequisites.length > 0
      ? `<section class="meta-box">
          <h3>${labels.prereqs}</h3>
          <ul class="prereq-list">
            ${project.prerequisites.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
          </ul>
        </section>`
      : "";

  const faqHtml =
    project.faq.length > 0
      ? `<section class="faq-section">
          <h2>${labels.faq}</h2>
          ${project.faq
            .map(
              (f) => `<div class="faq-item">
                <h3>${escapeHtml(f.q)}</h3>
                <p>${renderInlineMarkdown(f.a)}</p>
              </div>`,
            )
            .join("")}
        </section>`
      : "";

  const transcriptHtml =
    project.transcriptSegments.length > 0
      ? `<details class="transcript-box">
          <summary>${labels.transcript}</summary>
          <div class="transcript-list">
            ${project.transcriptSegments
              .map(
                (seg) =>
                  `<div class="t-row"><span class="t-time">${formatTimestamp(seg.start)}</span><span>${escapeHtml(seg.text)}</span></div>`,
              )
              .join("")}
          </div>
        </details>`
      : "";

  const dateStr = new Date(project.updatedAt).toLocaleDateString(isZh ? "zh-CN" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(project.title)}</title>
  <style>
    :root {
      --bg: #f5f8fa;
      --paper: #ffffff;
      --ink: #0f172a;
      --muted: #526277;
      --line: #d8e1ea;
      --accent: #0284c7;
      --accent-soft: #e0f2fe;
      --tip-bg: #f0fdfa; --tip-bd: #0d9488; --tip-ink: #115e59;
      --warn-bg: #fffbeb; --warn-bd: #d97706; --warn-ink: #92400e;
      --note-bg: #f0f9ff; --note-bd: #0284c7; --note-ink: #075985;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", Roboto, sans-serif;
      line-height: 1.68;
      -webkit-font-smoothing: antialiased;
    }
    .doc {
      max-width: 880px;
      margin: 0 auto;
      padding: 40px 28px 72px;
    }
    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .eyebrow {
      font-size: 12px;
      letter-spacing: 0.08em;
      font-weight: 700;
      color: var(--accent);
      text-transform: uppercase;
    }
    .print-btn {
      border: 1px solid var(--line);
      background: var(--paper);
      color: var(--ink);
      border-radius: 8px;
      padding: 7px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .hero {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 32px 34px;
      margin-bottom: 24px;
    }
    .hero h1 {
      margin: 0 0 12px;
      font-size: 30px;
      line-height: 1.25;
      letter-spacing: -0.02em;
    }
    .hero p.summary {
      margin: 0 0 18px;
      color: #3f3f46;
      font-size: 16px;
    }
    .meta-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 13px;
      color: var(--muted);
    }
    .meta-pills span {
      background: #f4f4f5;
      border-radius: 999px;
      padding: 4px 12px;
    }
    .meta-box {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 20px 26px;
      margin-bottom: 24px;
    }
    .meta-box h3 { margin: 0 0 10px; font-size: 15px; }
    .prereq-list { margin: 0; padding-left: 20px; }
    .prereq-list li { margin: 4px 0; }
    .step-card {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 26px 28px;
      margin-bottom: 22px;
      break-inside: avoid;
    }
    .step-head {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 14px;
    }
    .step-num {
      flex: none;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--accent);
      color: #fff;
      font-weight: 700;
      font-size: 15px;
      display: grid;
      place-items: center;
    }
    .step-title-wrap {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .step-head h2 {
      margin: 0;
      font-size: 20px;
      line-height: 1.3;
    }
    .ts-pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: var(--muted);
      background: #f4f4f5;
      padding: 2px 8px;
      border-radius: 6px;
    }
    .step-body {
      font-size: 15.5px;
      color: #27272a;
      margin-bottom: 16px;
    }
    .step-body code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
      background: #f4f4f5;
      padding: 2px 6px;
      border-radius: 5px;
    }
    .step-figure { margin: 16px 0 0; }
    .frame-stage {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid var(--line);
      background: #0f172a;
      line-height: 0;
    }
    .frame-stage img {
      display: block;
      width: 100%;
      height: auto;
    }
    .frame-stage .ann-overlay {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .step-figure figcaption {
      margin-top: 6px;
      font-size: 12px;
      color: var(--muted);
      text-align: right;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .callout {
      margin-top: 16px;
      padding: 12px 16px;
      border-radius: 10px;
      border-left: 4px solid;
      display: flex;
      gap: 10px;
      align-items: baseline;
    }
    .callout p { margin: 0; font-size: 14px; }
    .callout-badge {
      flex: none;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .callout-tip { background: var(--tip-bg); border-color: var(--tip-bd); color: var(--tip-ink); }
    .callout-warning { background: var(--warn-bg); border-color: var(--warn-bd); color: var(--warn-ink); }
    .callout-note { background: var(--note-bg); border-color: var(--note-bd); color: var(--note-ink); }
    .faq-section {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 24px 28px;
      margin-top: 28px;
      break-inside: avoid;
    }
    .faq-section h2 { margin: 0 0 14px; font-size: 19px; }
    .faq-item { padding: 12px 0; border-top: 1px solid var(--line); }
    .faq-item:first-of-type { border-top: 0; padding-top: 0; }
    .faq-item h3 { margin: 0 0 6px; font-size: 15px; }
    .faq-item p { margin: 0; color: #3f3f46; font-size: 14.5px; }
    .transcript-box {
      margin-top: 22px;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 14px 20px;
    }
    .transcript-box summary { cursor: pointer; font-weight: 600; font-size: 14px; }
    .transcript-list { margin-top: 12px; display: grid; gap: 8px; }
    .t-row { display: flex; gap: 12px; font-size: 13.5px; }
    .t-time { font-family: ui-monospace, monospace; color: var(--muted); flex: none; }
    footer {
      margin-top: 32px;
      text-align: center;
      font-size: 12px;
      color: var(--muted);
    }
    @media print {
      body { background: #ffffff; }
      .doc { max-width: 100%; padding: 0; }
      .print-btn { display: none !important; }
      .hero, .meta-box, .step-card, .faq-section { border-color: #d4d4d8; box-shadow: none; }
      .step-card { page-break-inside: avoid; break-inside: avoid; }
    }
  </style>
</head>
<body>
  <article class="doc">
    <div class="topbar">
      <span class="eyebrow">${labels.guideTag}</span>
      <button class="print-btn" onclick="window.print()">${labels.printBtn}</button>
    </div>
    <header class="hero">
      <h1>${escapeHtml(project.title)}</h1>
      ${project.summary ? `<p class="summary">${renderInlineMarkdown(project.summary)}</p>` : ""}
      <div class="meta-pills">
        <span>${steps.length} ${labels.steps}</span>
        <span>~${project.estimatedMinutes} ${labels.minutes}</span>
        ${project.audience ? `<span>${labels.audience}: ${escapeHtml(project.audience)}</span>` : ""}
        <span>${escapeHtml(dateStr)}</span>
      </div>
    </header>
    ${prereqHtml}
    ${stepHtmlParts.join("\n")}
    ${faqHtml}
    ${transcriptHtml}
    <footer>${labels.generatedBy}</footer>
  </article>
</body>
</html>`;
}

export async function exportProjectMarkdown(
  detail: ProjectDetail,
  opts: {
    lang?: "en" | "zh";
    embedImages?: boolean;
    readFrameDataUri?: (frame: FrameRecord) => Promise<string | null>;
  } = {},
): Promise<string> {
  const { project, frames, steps } = detail;
  const frameMap = new Map(frames.map((f) => [f.id, f]));
  const lang = opts.lang ?? "en";
  const isZh = lang === "zh";

  const lines: string[] = [];
  lines.push(`# ${project.title}`);
  lines.push("");
  if (project.summary) {
    lines.push(project.summary);
    lines.push("");
  }

  const meta: string[] = [];
  meta.push(isZh ? `**步骤数**：${steps.length}` : `**Steps:** ${steps.length}`);
  meta.push(isZh ? `**预计耗时**：约 ${project.estimatedMinutes} 分钟` : `**Estimated time:** ~${project.estimatedMinutes} min`);
  if (project.audience) {
    meta.push(isZh ? `**适用对象**：${project.audience}` : `**Audience:** ${project.audience}`);
  }
  lines.push(meta.join(" · "));
  lines.push("");

  if (project.prerequisites.length > 0) {
    lines.push(isZh ? "## 准备工作" : "## Prerequisites");
    lines.push("");
    for (const p of project.prerequisites) {
      lines.push(`- [ ] ${p}`);
    }
    lines.push("");
  }

  for (const step of steps) {
    const tsBadge = step.timestampSec !== null ? ` (${formatTimestamp(step.timestampSec)})` : "";
    lines.push(`## ${step.stepNumber}. ${step.title}${tsBadge}`);
    lines.push("");
    if (step.instruction) {
      lines.push(step.instruction);
      lines.push("");
    }

    const frame = step.frameId ? frameMap.get(step.frameId) : null;
    if (frame) {
      let imgSrc = `api/projects/${project.id}/media/frames/${frame.filename}`;
      if (opts.embedImages && opts.readFrameDataUri) {
        const uri = await opts.readFrameDataUri(frame);
        if (uri) imgSrc = uri;
      }
      lines.push(`![Step ${step.stepNumber}: ${step.title}](${imgSrc})`);
      if (step.annotations.length > 0) {
        lines.push(
          isZh
            ? `<!-- 包含 ${step.annotations.length} 处截图矢量标注，导出 HTML 版本可完整保留标注图层 -->`
            : `<!-- Includes ${step.annotations.length} vector screenshot annotation(s); export standalone HTML to render overlays -->`,
        );
      }
      lines.push("");
    }

    if (step.calloutType && step.calloutText) {
      const label = CALLOUT_LABELS[lang][step.calloutType];
      lines.push(`> **${label}:** ${step.calloutText.replace(/\n/g, "\n> ")}`);
      lines.push("");
    }
  }

  if (project.faq.length > 0) {
    lines.push(isZh ? "## 常见问题" : "## FAQ");
    lines.push("");
    for (const item of project.faq) {
      lines.push(`**Q: ${item.q}**`);
      lines.push(item.a);
      lines.push("");
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}
