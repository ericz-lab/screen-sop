// Relative URLs only: ai-space serves the app under an origin of its own.

type BoxAnnotation = { id: string; kind: "box"; x: number; y: number; w: number; h: number; color?: string };
type NumberAnnotation = { id: string; kind: "number"; x: number; y: number; num: number; color?: string };
type ArrowAnnotation = { id: string; kind: "arrow"; x1: number; y1: number; x2: number; y2: number; color?: string };
type Annotation = BoxAnnotation | NumberAnnotation | ArrowAnnotation;

type CalloutType = "tip" | "warning" | "note";

type FrameRecord = {
  id: string;
  projectId: string;
  filename: string;
  mimeType: string;
  timestampSec: number;
  width: number;
  height: number;
  source: string;
  label: string | null;
};

type StepRecord = {
  id: string;
  projectId: string;
  stepNumber: number;
  title: string;
  timestampSec: number | null;
  frameId: string | null;
  instruction: string;
  calloutType: CalloutType | null;
  calloutText: string | null;
  annotations: Annotation[];
};

type TranscriptSegment = { start: number; end: number; text: string };
type FaqItem = { q: string; a: string };

type ProjectRecord = {
  id: string;
  title: string;
  summary: string;
  audience: string;
  language: string;
  sourceKind: string;
  status: string;
  progressPct: number;
  progressMessage: string;
  errorMessage: string | null;
  pipelineNotes: string[];
  videoFilename: string | null;
  durationSec: number;
  videoWidth: number;
  videoHeight: number;
  hasAudio: boolean;
  prerequisites: string[];
  estimatedMinutes: number;
  transcriptText: string;
  transcriptSegments: TranscriptSegment[];
  faq: FaqItem[];
  createdAt: string;
  updatedAt: string;
};

type ProjectSummary = ProjectRecord & {
  stepCount: number;
  frameCount: number;
  thumbnailFilename: string | null;
};

type ProjectDetail = {
  project: ProjectRecord;
  frames: FrameRecord[];
  steps: StepRecord[];
};

const MESSAGES = {
  en: {
    title: "Screen SOP",
    newTutorial: "+ New Tutorial",
    export: "Export ▾",
    exportPreviewHtml: "Preview / Print HTML",
    exportDownloadHtml: "Download Standalone HTML",
    exportCopyMd: "Copy Markdown",
    exportDownloadMd: "Download Markdown (.md)",
    language: "Language",
    theme_system: "Theme: system",
    theme_light: "Theme: light",
    theme_dark: "Theme: dark",
    themeNext: "click to change",
    menu: "Tutorials",
    searchPlaceholder: "Search SOP guides…",
    emptyTitle: "Turn screen recordings into illustrated SOPs",
    emptyDesc: "Record your screen with live step markers, drop a local video, or upload screenshots to build offline-ready step-by-step guides.",
    captureStudioTitle: "Create New Tutorial",
    tabRecord: "Record Screen",
    tabVideo: "Upload Video",
    tabScreenshots: "Screenshots",
    fieldTitle: "Tutorial Title (optional)",
    fieldTitlePlaceholder: "e.g., How to deploy a release",
    fieldAudience: "Target Audience",
    fieldAudiencePlaceholder: "e.g., New teammates, Ops",
    fieldLang: "Output Language",
    langAuto: "Auto detect",
    langZh: "中文",
    langEn: "English",
    includeMic: "Include microphone narration",
    startRecording: "Start Screen Recording",
    pauseRecording: "Pause",
    resumeRecording: "Resume",
    markStep: "Mark Step (M)",
    markerLabelPlaceholder: "Optional marker note…",
    stopAndGenerate: "Stop & Generate SOP",
    recordingHint: "Share a window or screen, then click Mark Step (or press M) at each important action so exact screenshots are captured.",
    recorderUnsupported: "Screen recording is not supported in this browser context. Use Upload Video or Screenshots instead.",
    markersRecorded: "Marked steps",
    dropVideoTitle: "Drop a local video here or click to browse",
    dropVideoHint: "Supports .mp4, .mov, .webm, .mkv — processed 100% locally with ffmpeg",
    uploadVideoBtn: "Upload & Generate SOP",
    uploading: "Uploading…",
    dropShotsTitle: "Drop PNG / JPG / WebP screenshots here or click to browse",
    dropShotsHint: "Select 1 to 24 screenshots in step order",
    uploadShotsBtn: "Generate SOP from Screenshots",
    noProjectsMatch: "No matching tutorials",
    stepsUnit: "{n} steps",
    statusReady: "Ready",
    statusError: "Error",
    statusProcessing: "Processing",
    stageProbing: "1. Probe Video",
    stageExtracting: "2. Extract Frames",
    stageTranscribing: "3. Transcribe Audio",
    stageSynthesizing: "4. AI Synthesize",
    videoDrawerTitle: "Original Video & Timestamped Transcript",
    transcriptOnlyTitle: "Timestamped Transcript",
    grabFrameBtn: "Grab Frame at Current Time",
    grabTargetNew: "Add as new step",
    grabTargetStep: "Replace Step #{n}",
    transcriptHeading: "Transcript (click to seek)",
    noTranscript: "No narration transcript available.",
    saved: "Saved",
    saving: "Saving…",
    addStep: "+ Add Step",
    regenerateAi: "Regenerate AI",
    deleteProject: "Delete",
    confirmDeleteProject: "Delete this tutorial and its local media files permanently?",
    audienceLabel: "Audience",
    minutesLabel: "Est. min",
    prerequisitesTitle: "Prerequisites",
    addPrereq: "+ Add prerequisite",
    prereqPlaceholder: "Required tool, permission, or account…",
    stepTitlePlaceholder: "Step title…",
    stepInstructionPlaceholder: "Write clear instructions for this step (**bold** UI controls, `code` commands)…",
    moveUp: "Move up",
    moveDown: "Move down",
    swapFrame: "Swap Frame",
    annotateBtn: "Annotate",
    aiRewriteBtn: "AI Rewrite",
    deleteStep: "Delete step",
    annotationsCount: "{n} annotations",
    calloutNone: "No callout",
    calloutTip: "Tip",
    calloutWarning: "Warning",
    calloutNote: "Note",
    calloutPlaceholder: "Add a helpful tip, warning, or note…",
    rewritePlaceholder: "Tell AI how to improve this step (Enter sends, Shift+Enter newline)…",
    rewriteSend: "Rewrite",
    rewriting: "Rewriting…",
    chipConcise: "Make concise",
    chipBeginner: "Beginner-friendly",
    chipZh: "Translate to Chinese",
    chipEn: "Translate to English",
    faqTitle: "Frequently Asked Questions",
    addFaq: "+ Add FAQ",
    faqQPlaceholder: "Question…",
    faqAPlaceholder: "Answer…",
    annotatorTitle: "Annotate Screenshot",
    toolBox: "Callout Box",
    toolNumber: "Number Pin ①",
    toolArrow: "Arrow ↗",
    undo: "Undo",
    clearAll: "Clear",
    downloadAnnotated: "Download PNG",
    cancel: "Cancel",
    saveAnnotations: "Save Annotations",
    annotatorHint: "Drag to draw boxes/arrows; click to stamp numbered pins.",
    pickFrameTitle: "Choose a Screenshot Frame",
    noFramesYet: "No extracted frames available yet.",
    toastCopiedMd: "Markdown copied to clipboard",
    toastSavedAnnotations: "Annotations saved",
    toastFrameGrabbed: "Frame captured at {time}",
    toastRewritten: "Step rewritten by AI",
    toastDeleted: "Tutorial deleted",
    toastCreated: "Processing started…",
    capFfmpegOk: "ffmpeg ready",
    capFfmpegMissing: "ffmpeg missing",
    capAiOk: "AI connected",
    capAiLocal: "Offline mode",
    filmstripTitle: "Keyframe Filmstrip ({n} frames)",
    filmstripHint: "Click to jump to step or seek video",
    handbookCode: "SOP HANDBOOK",
    stepCode: "STEP {n}",
  },
  zh: {
    title: "录屏转图文",
    newTutorial: "+ 新建教程",
    export: "导出 ▾",
    exportPreviewHtml: "预览 / 打印 PDF",
    exportDownloadHtml: "下载离线 HTML 单文件",
    exportCopyMd: "复制 Markdown",
    exportDownloadMd: "下载 Markdown (.md)",
    language: "语言",
    theme_system: "主题:跟随系统",
    theme_light: "主题:浅色",
    theme_dark: "主题:深色",
    themeNext: "点击切换",
    menu: "教程列表",
    searchPlaceholder: "搜索图文教程…",
    emptyTitle: "把录屏与视频一键转成图文 SOP 手册",
    emptyDesc: "支持浏览器直接录屏并随时标记关键步骤、拖入本地视频文件，或上传多张截图，快速生成可离线分发的图文教程。",
    captureStudioTitle: "新建图文教程",
    tabRecord: "屏幕录制",
    tabVideo: "上传视频",
    tabScreenshots: "多图生成",
    fieldTitle: "教程标题（可选）",
    fieldTitlePlaceholder: "例如：本地部署并验证应用流程",
    fieldAudience: "适用对象",
    fieldAudiencePlaceholder: "例如：新同事、运维人员",
    fieldLang: "生成语言",
    langAuto: "自动识别",
    langZh: "中文",
    langEn: "English",
    includeMic: "同步录制麦克风旁白",
    startRecording: "开始录屏",
    pauseRecording: "暂停",
    resumeRecording: "继续",
    markStep: "标记关键步骤 (M)",
    markerLabelPlaceholder: "可选：简短备注当前步骤…",
    stopAndGenerate: "结束并生成图文",
    recordingHint: "选择要共享的窗口或屏幕，操作到关键界面时点击「标记关键步骤」或按 M 键，即可精准锁定关键帧截图。",
    recorderUnsupported: "当前浏览器环境不支持屏幕录制，请使用「上传视频」或「多图生成」。",
    markersRecorded: "已标记步骤",
    dropVideoTitle: "拖入本地视频文件，或点击选择",
    dropVideoHint: "支持 .mp4 / .mov / .webm / .mkv，全部由本地 ffmpeg 隐私处理",
    uploadVideoBtn: "上传并生成图文 SOP",
    uploading: "正在上传…",
    dropShotsTitle: "拖入多张 PNG / JPG / WebP 截图，或点击选择",
    dropShotsHint: "按步骤顺序选择 1 至 24 张截图",
    uploadShotsBtn: "根据截图生成 SOP",
    noProjectsMatch: "没有匹配的教程",
    stepsUnit: "{n} 步",
    statusReady: "已就绪",
    statusError: "失败",
    statusProcessing: "处理中",
    stageProbing: "1. 解析视频",
    stageExtracting: "2. 提取关键帧",
    stageTranscribing: "3. 语音转文字",
    stageSynthesizing: "4. AI 图文整理",
    videoDrawerTitle: "原始视频与旁白时间轴",
    transcriptOnlyTitle: "旁白时间轴记录",
    grabFrameBtn: "截取当前画面",
    grabTargetNew: "作为新步骤添加",
    grabTargetStep: "替换第 {n} 步截图",
    transcriptHeading: "语音旁白（点击跳转对应画面）",
    noTranscript: "暂无旁白文本。",
    saved: "已自动保存",
    saving: "保存中…",
    addStep: "+ 新增步骤",
    regenerateAi: "AI 重新生成",
    deleteProject: "删除",
    confirmDeleteProject: "确定永久删除此教程及关联的本地视频和截图文件吗？",
    audienceLabel: "适用对象",
    minutesLabel: "预计分钟",
    prerequisitesTitle: "准备工作",
    addPrereq: "+ 添加准备项",
    prereqPlaceholder: "所需工具、账号或前置条件…",
    stepTitlePlaceholder: "输入步骤标题…",
    stepInstructionPlaceholder: "填写本步骤的详细操作说明（支持 **加粗** 按钮名称与 `代码`）…",
    moveUp: "上移",
    moveDown: "下移",
    swapFrame: "更换截图",
    annotateBtn: "标注截图",
    aiRewriteBtn: "AI 润色此步",
    deleteStep: "删除此步",
    annotationsCount: "{n} 处标注",
    calloutNone: "无提示框",
    calloutTip: "提示 Tip",
    calloutWarning: "注意 Warning",
    calloutNote: "说明 Note",
    calloutPlaceholder: "补充关键提示、注意事项或说明…",
    rewritePlaceholder: "输入润色要求（Enter 发送，Shift+Enter 换行）…",
    rewriteSend: "润色",
    rewriting: "润色中…",
    chipConcise: "更精炼",
    chipBeginner: "新手更易懂",
    chipZh: "转为中文",
    chipEn: "译为英文",
    faqTitle: "常见问题",
    addFaq: "+ 添加问答",
    faqQPlaceholder: "输入常见问题…",
    faqAPlaceholder: "输入解答内容…",
    annotatorTitle: "标注步骤截图",
    toolBox: "红色方框",
    toolNumber: "序号圆点 ①",
    toolArrow: "指示箭头 ↗",
    undo: "撤销",
    clearAll: "清空",
    downloadAnnotated: "下载标注图",
    cancel: "取消",
    saveAnnotations: "保存标注",
    annotatorHint: "拖拽绘制方框或箭头；点击画面放置自动递增的序号圆点。",
    pickFrameTitle: "选择步骤截图",
    noFramesYet: "暂无可用关键帧。",
    toastCopiedMd: "已复制 Markdown 到剪贴板",
    toastSavedAnnotations: "截图标注已保存",
    toastFrameGrabbed: "已截取 {time} 处的画面",
    toastRewritten: "AI 已润色此步骤",
    toastDeleted: "教程已删除",
    toastCreated: "已开始后台处理…",
    capFfmpegOk: "ffmpeg 就绪",
    capFfmpegMissing: "未检测到 ffmpeg",
    capAiOk: "AI 服务已连接",
    capAiLocal: "离线模式",
    filmstripTitle: "关键帧胶片条（共 {n} 帧）",
    filmstripHint: "点击跳转步骤或定位视频",
    handbookCode: "图文操作手册",
    stepCode: "STEP {n}",
  },
} as const;

type Lang = keyof typeof MESSAGES;
type Key = keyof (typeof MESSAGES)["en"];
type Theme = "system" | "light" | "dark";

const root = document.documentElement;
const savePref = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};

let lang: Lang = root.lang.startsWith("zh") ? "zh" : "en";
let theme: Theme = (root.dataset.theme as Theme | undefined) ?? "system";
if (new URLSearchParams(location.search).get("lang")) savePref("screen-sop.lang", lang);

const t = (key: Key, vars: Record<string, string | number> = {}) =>
  MESSAGES[lang][key].replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] !== undefined ? String(vars[k]) : m));

const THEME_ICONS: Record<Theme, string> = {
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  light:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  dark: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtTime(sec: number | null | undefined, withTenths = false): string {
  if (sec === null || sec === undefined || !Number.isFinite(sec) || sec < 0) return withTenths ? "00:00.0" : "00:00";
  const total = Math.floor(sec);
  const base = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  if (!withTenths) return base;
  const tenths = Math.floor((sec - total) * 10);
  return `${base}.${tenths}`;
}

function showToast(msg: string) {
  const region = document.getElementById("toastRegion")!;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function renderAnnotationSvgHtml(annotations: Annotation[], width = 1600, height = 960): string {
  if (!annotations || annotations.length === 0) return "";
  const w = width > 0 ? width : 1600;
  const h = height > 0 ? height : 960;
  const vw = 1000;
  const vh = Math.max(200, Math.round((vw * h) / w));
  const strokeW = 6;
  const badgeR = 20;

  const defs: string[] = [];
  const seenColors = new Set<string>();
  const markerId = (color: string) => {
    const id = `ar-${color.replace(/[^a-zA-Z0-9]/g, "")}`;
    if (!seenColors.has(id)) {
      seenColors.add(id);
      defs.push(
        `<marker id="${id}" markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto" markerUnits="strokeWidth">` +
          `<path d="M0,0 L8,3.5 L0,7 z" fill="${esc(color)}"/></marker>`,
      );
    }
    return id;
  };

  const shapes = annotations
    .map((ann) => {
      const color = ann.color || "#ef4444";
      if (ann.kind === "box") {
        return `<rect x="${(ann.x * vw).toFixed(1)}" y="${(ann.y * vh).toFixed(1)}" width="${(ann.w * vw).toFixed(1)}" height="${(ann.h * vh).toFixed(1)}" rx="8" fill="${esc(color)}" fill-opacity="0.12" stroke="${esc(color)}" stroke-width="${strokeW}"/>`;
      }
      if (ann.kind === "arrow") {
        const mid = markerId(color);
        return `<line x1="${(ann.x1 * vw).toFixed(1)}" y1="${(ann.y1 * vh).toFixed(1)}" x2="${(ann.x2 * vw).toFixed(1)}" y2="${(ann.y2 * vh).toFixed(1)}" stroke="${esc(color)}" stroke-width="${strokeW + 1}" stroke-linecap="round" marker-end="url(#${mid})"/>`;
      }
      const cx = (ann.x * vw).toFixed(1);
      const cy = (ann.y * vh).toFixed(1);
      return `<g><circle cx="${cx}" cy="${cy}" r="${badgeR}" fill="${esc(color)}" stroke="#fff" stroke-width="3"/><text x="${cx}" y="${(Number(cy) + 6).toFixed(1)}" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="18" font-weight="700">${ann.num}</text></g>`;
    })
    .join("");

  return `<svg class="ann-overlay" viewBox="0 0 ${vw} ${vh}" preserveAspectRatio="none">${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${shapes}</svg>`;
}

// Application State
let projects: ProjectSummary[] = [];
let activeId: string | null = new URLSearchParams(location.search).get("project");
let activeDetail: ProjectDetail | null = null;
let searchQuery = "";
let capabilities = { ffmpeg: true, ffprobe: true, spaceApi: false };
let pollTimer: number | null = null;
let saveTimer: number | null = null;
let openRewriteStepId: string | null = null;
let drawerOpen = false;
let savingState: "saved" | "saving" = "saved";

// Capture Modal State
let captureTab: "record" | "video" | "screenshots" = "record";
let captureTitle = "";
let captureAudience = "";
let captureLanguage = "auto";
let selectedVideoFile: File | null = null;
let selectedScreenshots: File[] = [];
let uploadingBusy = false;

// Screen Recorder State
let mediaRecorder: MediaRecorder | null = null;
let recordedChunks: BlobPart[] = [];
let displayStream: MediaStream | null = null;
let micStream: MediaStream | null = null;
let audioCtx: AudioContext | null = null;
let recState: "idle" | "recording" | "paused" = "idle";
let recElapsedMs = 0;
let recLastResumeAt = 0;
let recTickTimer: number | null = null;
let recIncludeMic = true;
let recMarkers: Array<{ timestampSec: number; label: string }> = [];

// Annotator Modal State
let annotatingStepId: string | null = null;
let annotatingFrame: FrameRecord | null = null;
let annDraft: Annotation[] = [];
let annTool: "box" | "number" | "arrow" = "box";
let annColor = "#ef4444";
let annDrawing: { startX: number; startY: number; curX: number; curY: number } | null = null;

// Frame Picker State
let framePickerStepId: string | null = null;

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))) as T & {
    ok?: boolean;
    error?: string;
  };
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function paintStaticI18n() {
  root.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t("title");
  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n as Key);
  }
  const searchInput = document.getElementById("searchInput") as HTMLInputElement;
  searchInput.placeholder = t("searchPlaceholder");
  document.getElementById("mobileMenuBtn")!.setAttribute("aria-label", t("menu"));

  const langsEl = document.getElementById("langs")!;
  langsEl.setAttribute("aria-label", t("language"));
  for (const b of langsEl.querySelectorAll<HTMLElement>("[data-lang]")) {
    b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  }
  const themeBtn = document.getElementById("theme") as HTMLButtonElement;
  themeBtn.title = `${t(`theme_${theme}`)} (${t("themeNext")})`;
  themeBtn.setAttribute("aria-label", themeBtn.title);
  themeBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${THEME_ICONS[theme]}</svg>`;

  renderCapabilities();
  renderSidebar();
  renderEditor();
  if (!document.getElementById("captureModal")!.hidden) renderCaptureBody();
  if (!document.getElementById("annotatorModal")!.hidden) renderAnnotatorModal();
}

function renderCapabilities() {
  const el = document.getElementById("capBadge")!;
  el.innerHTML = `
    <span class="cap-pill"><span class="${capabilities.ffmpeg ? "cap-ok" : "cap-warn"}">●</span> ${esc(capabilities.ffmpeg ? t("capFfmpegOk") : t("capFfmpegMissing"))}</span>
    <span class="cap-pill"><span class="${capabilities.spaceApi ? "cap-ok" : "cap-warn"}">●</span> ${esc(capabilities.spaceApi ? t("capAiOk") : t("capAiLocal"))}</span>
  `;
}

function renderSidebar() {
  const listEl = document.getElementById("projectList")!;
  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? projects.filter((p) => p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q))
    : projects;

  if (filtered.length === 0) {
    listEl.innerHTML = `<p style="padding:1rem;font-size:0.85rem;color:var(--muted);text-align:center">${esc(t("noProjectsMatch"))}</p>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((p) => {
      const busy = ["probing", "extracting_frames", "transcribing", "synthesizing"].includes(p.status);
      const dotCls = p.status === "ready" ? "ready" : p.status === "error" ? "error" : "busy";
      const statusLabel = p.status === "ready" ? t("statusReady") : p.status === "error" ? t("statusError") : `${p.progressPct}%`;
      const dateStr = new Date(p.updatedAt).toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", {
        month: "short",
        day: "numeric",
      });
      return `<button type="button" class="project-item ${p.id === activeId ? "active" : ""}" data-select-project="${esc(p.id)}">
        <div class="project-item-title">${esc(p.title)}</div>
        <div class="project-item-meta">
          <span class="status-dot ${dotCls}"></span>
          <span>${esc(busy ? `${t("statusProcessing")} ${statusLabel}` : statusLabel)}</span>
          <span>·</span>
          <span>${esc(t("stepsUnit", { n: p.stepCount }))}</span>
          <span>·</span>
          <span>${esc(dateStr)}</span>
        </div>
      </button>`;
    })
    .join("");
}

function isBusyStatus(status: string): boolean {
  return ["probing", "extracting_frames", "transcribing", "synthesizing"].includes(status);
}

function stopPolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function startPolling(projectId: string) {
  stopPolling();
  pollTimer = window.setInterval(async () => {
    if (activeId !== projectId) {
      stopPolling();
      return;
    }
    try {
      const data = await apiJson<ProjectDetail & { ok: true }>(`api/projects/${encodeURIComponent(projectId)}`);
      activeDetail = { project: data.project, frames: data.frames, steps: data.steps };
      await refreshProjectListOnly();
      renderEditor();
      if (!isBusyStatus(data.project.status)) {
        stopPolling();
      }
    } catch {
      stopPolling();
    }
  }, 1200);
}

async function refreshProjectListOnly() {
  const data = await apiJson<{ ok: true; projects: ProjectSummary[] }>("api/projects");
  projects = data.projects;
  renderSidebar();
}

async function selectProject(id: string | null) {
  stopPolling();
  activeId = id;
  openRewriteStepId = null;
  closeMobileSidebar();

  const url = new URL(location.href);
  if (id) url.searchParams.set("project", id);
  else url.searchParams.delete("project");
  history.replaceState(null, "", url.toString());

  if (!id) {
    activeDetail = null;
    renderSidebar();
    renderEditor();
    return;
  }

  try {
    const data = await apiJson<ProjectDetail & { ok: true }>(`api/projects/${encodeURIComponent(id)}`);
    activeDetail = { project: data.project, frames: data.frames, steps: data.steps };
    renderSidebar();
    renderEditor();
    if (isBusyStatus(data.project.status)) {
      startPolling(id);
    }
  } catch (err) {
    showToast((err as Error).message);
    activeDetail = null;
    renderEditor();
  }
}

function renderEditor() {
  const emptyEl = document.getElementById("emptyState")!;
  const shellEl = document.getElementById("sopShell")!;
  const exportBtn = document.getElementById("exportMenuBtn") as HTMLButtonElement;

  if (!activeDetail) {
    emptyEl.hidden = false;
    shellEl.innerHTML = "";
    exportBtn.disabled = true;
    return;
  }

  emptyEl.hidden = true;
  exportBtn.disabled = false;

  const { project, frames, steps } = activeDetail;
  const frameById = new Map(frames.map((f) => [f.id, f]));
  const busy = isBusyStatus(project.status);

  // Progress Card
  let progressHtml = "";
  if (busy) {
    const stages: Array<{ key: string; label: string }> = [
      { key: "probing", label: t("stageProbing") },
      { key: "extracting_frames", label: t("stageExtracting") },
      { key: "transcribing", label: t("stageTranscribing") },
      { key: "synthesizing", label: t("stageSynthesizing") },
    ];
    const currentIdx = stages.findIndex((s) => s.key === project.status);
    progressHtml = `<section class="progress-card">
      <div class="progress-top">
        <span>${esc(project.progressMessage || t("statusProcessing"))}</span>
        <span>${project.progressPct}%</span>
      </div>
      <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${project.progressPct}%"></div></div>
      <div class="stage-row">
        ${stages
          .map((s, idx) => {
            const cls = idx < currentIdx ? "done" : idx === currentIdx ? "active" : "";
            return `<span class="stage-chip ${cls}">${esc(s.label)}</span>`;
          })
          .join("")}
      </div>
    </section>`;
  }

  // Error or Pipeline Notes Banner
  let noticeHtml = "";
  if (project.status === "error" && project.errorMessage) {
    noticeHtml += `<div class="notice-banner error"><strong>${esc(t("statusError"))}:</strong> ${esc(project.errorMessage)}</div>`;
  }
  if (project.pipelineNotes.length > 0 && !busy) {
    noticeHtml += `<div class="notice-banner">${project.pipelineNotes.map((n) => `<div>• ${esc(n)}</div>`).join("")}</div>`;
  }

  // Video & Transcript Drawer
  let drawerHtml = "";
  const hasVideo = Boolean(project.videoFilename);
  const hasTranscript = project.transcriptSegments.length > 0 || Boolean(project.transcriptText);
  if (hasVideo || hasTranscript) {
    const stepTargetOpts = [
      `<option value="">${esc(t("grabTargetNew"))}</option>`,
      ...steps.map((s) => `<option value="${esc(s.id)}">${esc(t("grabTargetStep", { n: s.stepNumber }))}</option>`),
    ].join("");

    const transcriptBody =
      project.transcriptSegments.length > 0
        ? project.transcriptSegments
            .map(
              (seg) => `<button type="button" class="t-seg-btn" data-seek="${seg.start}">
                <span class="t-seg-time">${fmtTime(seg.start)}</span>
                <span>${esc(seg.text)}</span>
              </button>`,
            )
            .join("")
        : project.transcriptText
          ? `<div style="font-size:0.86rem;line-height:1.55">${esc(project.transcriptText)}</div>`
          : `<div style="font-size:0.84rem;color:var(--muted)">${esc(t("noTranscript"))}</div>`;

    drawerHtml = `<details class="media-drawer" id="mediaDrawer" ${drawerOpen ? "open" : ""}>
      <summary>
        <span>${esc(hasVideo ? t("videoDrawerTitle") : t("transcriptOnlyTitle"))}</span>
        <span style="font-size:0.8rem;color:var(--muted)">${project.durationSec > 0 ? fmtTime(project.durationSec) : ""} ▾</span>
      </summary>
      <div class="media-drawer-grid ${hasVideo && hasTranscript ? "" : "single"}">
        ${
          hasVideo
            ? `<div class="video-box">
                <video id="sourceVideo" controls preload="metadata" src="api/projects/${encodeURIComponent(project.id)}/media/video"></video>
                <div class="grab-bar">
                  <span class="ts-readout" id="videoTimeReadout">00:00</span>
                  <select id="grabTargetSelect">${stepTargetOpts}</select>
                  <button type="button" class="btn btn-sm btn-primary" id="grabFrameBtn">${esc(t("grabFrameBtn"))}</button>
                </div>
              </div>`
            : ""
        }
        ${
          hasTranscript
            ? `<div class="transcript-panel">
                <h4>${esc(t("transcriptHeading"))}</h4>
                ${transcriptBody}
              </div>`
            : ""
        }
      </div>
    </details>`;
  }

  // Filmstrip Keyframe Scrubber Bar
  let filmstripHtml = "";
  if (frames.length > 0) {
    const stepIdByFrame = new Map<string, string>();
    for (const st of steps) {
      if (st.frameId && !stepIdByFrame.has(st.frameId)) stepIdByFrame.set(st.frameId, st.id);
    }
    filmstripHtml = `<section class="filmstrip-card">
      <div class="filmstrip-head">
        <span>${esc(t("filmstripTitle", { n: frames.length }))}</span>
        <span>${esc(t("filmstripHint"))}</span>
      </div>
      <div class="filmstrip-track">
        ${frames
          .map((f) => {
            const url = `api/projects/${encodeURIComponent(project.id)}/media/frames/${encodeURIComponent(f.filename)}`;
            const linkedStep = stepIdByFrame.get(f.id) || "";
            const markerCls = f.source === "marker" ? "film-tag-marker" : "";
            return `<button type="button" class="film-tile" data-film-ts="${f.timestampSec}" data-film-step="${esc(linkedStep)}">
              <img src="${url}" alt="" loading="lazy" />
              <div class="film-tile-bar">
                <span>${fmtTime(f.timestampSec, true)}</span>
                <span class="${markerCls}">${esc(f.source)}</span>
              </div>
            </button>`;
          })
          .join("")}
      </div>
    </section>`;
  }

  // Editorial Hero Card
  const heroHtml = `<section class="sop-hero">
    <div class="hero-toolbar">
      <div class="doc-code-badge">
        <span>${esc(t("handbookCode"))}</span>
        <span class="save-badge" id="saveBadge">${esc(savingState === "saving" ? t("saving") : t("saved"))}</span>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn btn-sm" id="addStepBtn">${esc(t("addStep"))}</button>
        <button type="button" class="btn btn-sm" id="regenerateBtn" ${busy ? "disabled" : ""}>${esc(t("regenerateAi"))}</button>
        <button type="button" class="btn btn-sm btn-danger" id="deleteProjectBtn">${esc(t("deleteProject"))}</button>
      </div>
    </div>
    <input type="text" class="title-input" id="projTitleInput" value="${esc(project.title)}" />
    <textarea class="summary-input" id="projSummaryInput" rows="2">${esc(project.summary)}</textarea>
    <div class="meta-row">
      <div class="meta-field">
        <label for="projAudienceInput">${esc(t("audienceLabel"))}</label>
        <input type="text" id="projAudienceInput" value="${esc(project.audience)}" placeholder="—" />
      </div>
      <div class="meta-field">
        <label for="projMinutesInput">${esc(t("minutesLabel"))}</label>
        <input type="number" min="1" max="240" id="projMinutesInput" value="${project.estimatedMinutes}" />
      </div>
    </div>
    <div class="prereq-section">
      <div class="section-subhead">
        <h3>${esc(t("prerequisitesTitle"))}</h3>
        <button type="button" class="btn btn-sm btn-subtle" id="addPrereqBtn">${esc(t("addPrereq"))}</button>
      </div>
      <div class="prereq-items">
        ${project.prerequisites
          .map(
            (p, idx) => `<div class="prereq-row">
              <input type="text" data-prereq-idx="${idx}" value="${esc(p)}" placeholder="${esc(t("prereqPlaceholder"))}" />
              <button type="button" class="icon-btn" data-remove-prereq="${idx}" aria-label="${esc(t("deleteStep"))}">
                <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6l-12 12"/></svg>
              </button>
            </div>`,
          )
          .join("")}
      </div>
    </div>
  </section>`;

  // Step Cards
  const stepsHtml = `<div class="steps-stack">
    ${steps
      .map((step, idx) => {
        const frame = step.frameId ? frameById.get(step.frameId) : null;
        const imgUrl = frame
          ? `api/projects/${encodeURIComponent(project.id)}/media/frames/${encodeURIComponent(frame.filename)}`
          : null;
        const overlaySvg = frame ? renderAnnotationSvgHtml(step.annotations, frame.width || 1600, frame.height || 960) : "";
        const calloutCls = step.calloutType ? `callout-${step.calloutType}` : "";

        return `<article class="step-card" data-step-id="${esc(step.id)}">
          <div class="step-spine-node" aria-hidden="true">${String(step.stepNumber).padStart(2, "0")}</div>
          <div class="step-header">
            <span class="step-badge-code">${esc(t("stepCode", { n: String(step.stepNumber).padStart(2, "0") }))}</span>
            <input type="text" class="step-title-input" data-step-field="title" value="${esc(step.title)}" placeholder="${esc(t("stepTitlePlaceholder"))}" />
            ${
              step.timestampSec !== null
                ? `<button type="button" class="ts-btn" data-seek="${step.timestampSec}">${fmtTime(step.timestampSec, true)}</button>`
                : ""
            }
            <div class="step-controls">
              <button type="button" class="btn btn-sm" data-move-step="up" ${idx === 0 ? "disabled" : ""} title="${esc(t("moveUp"))}">↑</button>
              <button type="button" class="btn btn-sm" data-move-step="down" ${idx === steps.length - 1 ? "disabled" : ""} title="${esc(t("moveDown"))}">↓</button>
              ${frames.length > 0 ? `<button type="button" class="btn btn-sm" data-pick-frame="${esc(step.id)}">${esc(t("swapFrame"))}</button>` : ""}
              ${frame ? `<button type="button" class="btn btn-sm" data-annotate-step="${esc(step.id)}">${esc(t("annotateBtn"))}</button>` : ""}
              <button type="button" class="btn btn-sm" data-toggle-rewrite="${esc(step.id)}">${esc(t("aiRewriteBtn"))}</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-step="${esc(step.id)}" title="${esc(t("deleteStep"))}">×</button>
            </div>
          </div>

          ${
            openRewriteStepId === step.id
              ? `<div class="rewrite-box" data-rewrite-box="${esc(step.id)}">
                  <div class="rewrite-chips">
                    <button type="button" class="chip-btn" data-rewrite-chip="${esc(t("chipConcise"))}">${esc(t("chipConcise"))}</button>
                    <button type="button" class="chip-btn" data-rewrite-chip="${esc(t("chipBeginner"))}">${esc(t("chipBeginner"))}</button>
                    <button type="button" class="chip-btn" data-rewrite-chip="${esc(t("chipZh"))}">${esc(t("chipZh"))}</button>
                    <button type="button" class="chip-btn" data-rewrite-chip="${esc(t("chipEn"))}">${esc(t("chipEn"))}</button>
                  </div>
                  <div class="rewrite-input-row">
                    <textarea data-rewrite-input="${esc(step.id)}" placeholder="${esc(t("rewritePlaceholder"))}"></textarea>
                    <button type="button" class="btn btn-sm btn-primary" data-rewrite-submit="${esc(step.id)}">${esc(t("rewriteSend"))}</button>
                  </div>
                </div>`
              : ""
          }

          ${
            imgUrl
              ? `<div>
                  <div class="frame-box">
                    <img src="${imgUrl}" alt="${esc(step.title)}" loading="lazy" />
                    ${overlaySvg}
                  </div>
                  ${
                    step.annotations.length > 0
                      ? `<div class="frame-actions-bar" style="margin-top:6px"><span class="ann-count">${esc(t("annotationsCount", { n: step.annotations.length }))}</span></div>`
                      : ""
                  }
                </div>`
              : ""
          }

          <textarea class="step-instruction" data-step-field="instruction" placeholder="${esc(t("stepInstructionPlaceholder"))}">${esc(step.instruction)}</textarea>

          <div class="callout-editor ${calloutCls}">
            <div class="callout-top">
              <select data-step-field="calloutType">
                <option value="" ${!step.calloutType ? "selected" : ""}>${esc(t("calloutNone"))}</option>
                <option value="tip" ${step.calloutType === "tip" ? "selected" : ""}>${esc(t("calloutTip"))}</option>
                <option value="warning" ${step.calloutType === "warning" ? "selected" : ""}>${esc(t("calloutWarning"))}</option>
                <option value="note" ${step.calloutType === "note" ? "selected" : ""}>${esc(t("calloutNote"))}</option>
              </select>
            </div>
            ${
              step.calloutType
                ? `<textarea class="callout-text-input" data-step-field="calloutText" placeholder="${esc(t("calloutPlaceholder"))}">${esc(step.calloutText ?? "")}</textarea>`
                : ""
            }
          </div>
        </article>`;
      })
      .join("")}
  </div>`;

  // FAQ Section
  const faqHtml = `<section class="faq-card">
    <div class="section-subhead">
      <h3>${esc(t("faqTitle"))}</h3>
      <button type="button" class="btn btn-sm btn-subtle" id="addFaqBtn">${esc(t("addFaq"))}</button>
    </div>
    ${project.faq
      .map(
        (item, idx) => `<div class="faq-entry" data-faq-idx="${idx}">
          <div class="faq-q-row">
            <input type="text" data-faq-field="q" value="${esc(item.q)}" placeholder="${esc(t("faqQPlaceholder"))}" />
            <button type="button" class="icon-btn" data-remove-faq="${idx}" aria-label="${esc(t("deleteStep"))}">
              <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6l-12 12"/></svg>
            </button>
          </div>
          <textarea rows="2" data-faq-field="a" placeholder="${esc(t("faqAPlaceholder"))}">${esc(item.a)}</textarea>
        </div>`,
      )
      .join("")}
  </section>`;

  shellEl.innerHTML = `${progressHtml}${noticeHtml}${drawerHtml}${heroHtml}${filmstripHtml}${stepsHtml}${faqHtml}`;
  bindEditorEvents();
}

function scheduleProjectSave(patch: Partial<ProjectRecord>) {
  if (!activeDetail) return;
  const projectId = activeDetail.project.id;
  Object.assign(activeDetail.project, patch);
  savingState = "saving";
  const badge = document.getElementById("saveBadge");
  if (badge) badge.textContent = t("saving");

  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = window.setTimeout(async () => {
    try {
      const res = await apiJson<{ ok: true; project: ProjectRecord }>(`api/projects/${encodeURIComponent(projectId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (activeDetail && activeDetail.project.id === projectId) {
        activeDetail.project = res.project;
      }
      savingState = "saved";
      const b = document.getElementById("saveBadge");
      if (b) b.textContent = t("saved");
      await refreshProjectListOnly();
    } catch (err) {
      showToast((err as Error).message);
    }
  }, 420);
}

const stepSaveTimers = new Map<string, number>();

function scheduleStepSave(stepId: string, patch: Partial<StepRecord>, immediate = false) {
  if (!activeDetail) return;
  const projectId = activeDetail.project.id;
  const step = activeDetail.steps.find((s) => s.id === stepId);
  if (step) Object.assign(step, patch);

  savingState = "saving";
  const badge = document.getElementById("saveBadge");
  if (badge) badge.textContent = t("saving");

  const prev = stepSaveTimers.get(stepId);
  if (prev !== undefined) clearTimeout(prev);

  const run = async () => {
    try {
      const res = await apiJson<{ ok: true; step: StepRecord }>(
        `api/projects/${encodeURIComponent(projectId)}/steps/${encodeURIComponent(stepId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(patch),
        },
      );
      if (activeDetail && activeDetail.project.id === projectId) {
        const idx = activeDetail.steps.findIndex((s) => s.id === stepId);
        if (idx >= 0) activeDetail.steps[idx] = res.step;
      }
      savingState = "saved";
      const b = document.getElementById("saveBadge");
      if (b) b.textContent = t("saved");
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  if (immediate) void run();
  else stepSaveTimers.set(stepId, window.setTimeout(run, 420));
}

function bindEditorEvents() {
  if (!activeDetail) return;
  const project = activeDetail.project;

  const drawer = document.getElementById("mediaDrawer") as HTMLDetailsElement | null;
  drawer?.addEventListener("toggle", () => {
    drawerOpen = drawer.open;
  });

  const videoEl = document.getElementById("sourceVideo") as HTMLVideoElement | null;
  const tsReadout = document.getElementById("videoTimeReadout");
  videoEl?.addEventListener("timeupdate", () => {
    if (tsReadout) tsReadout.textContent = fmtTime(videoEl.currentTime, true);
  });

  // Filmstrip tile clicks: jump to linked step card AND seek video if present
  for (const tile of document.querySelectorAll<HTMLElement>("[data-film-ts]")) {
    tile.addEventListener("click", () => {
      const stepId = tile.dataset.filmStep;
      const ts = Number(tile.dataset.filmTs);
      if (stepId) {
        const card = document.querySelector<HTMLElement>(`[data-step-id="${stepId}"]`);
        card?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (videoEl && Number.isFinite(ts)) {
        videoEl.currentTime = ts;
      }
    });
  }

  document.getElementById("grabFrameBtn")?.addEventListener("click", async () => {
    if (!videoEl || !activeDetail) return;
    const timestampSec = Math.round(videoEl.currentTime * 100) / 100;
    const targetStepId = (document.getElementById("grabTargetSelect") as HTMLSelectElement | null)?.value || "";
    try {
      const res = await apiJson<{ ok: true; frame: FrameRecord; step: StepRecord | null }>(
        `api/projects/${encodeURIComponent(project.id)}/extract-frame`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ timestampSec, stepId: targetStepId || undefined }),
        },
      );
      if (!targetStepId) {
        await apiJson(`api/projects/${encodeURIComponent(project.id)}/steps`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: lang === "zh" ? `步骤（${fmtTime(timestampSec)}）` : `Step (${fmtTime(timestampSec)})`,
            timestampSec,
            frameId: res.frame.id,
          }),
        });
      }
      showToast(t("toastFrameGrabbed", { time: fmtTime(timestampSec) }));
      await selectProject(project.id);
    } catch (err) {
      showToast((err as Error).message);
    }
  });

  // Seek video buttons
  for (const btn of document.querySelectorAll<HTMLElement>("[data-seek]")) {
    btn.addEventListener("click", () => {
      const sec = Number(btn.dataset.seek);
      if (!Number.isFinite(sec)) return;
      if (drawer && !drawer.open) {
        drawer.open = true;
        drawerOpen = true;
      }
      if (videoEl) {
        videoEl.currentTime = sec;
        void videoEl.play().catch(() => {});
        videoEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  // Hero inputs
  document.getElementById("projTitleInput")?.addEventListener("input", (e) => {
    scheduleProjectSave({ title: (e.target as HTMLInputElement).value });
  });
  document.getElementById("projSummaryInput")?.addEventListener("input", (e) => {
    scheduleProjectSave({ summary: (e.target as HTMLTextAreaElement).value });
  });
  document.getElementById("projAudienceInput")?.addEventListener("input", (e) => {
    scheduleProjectSave({ audience: (e.target as HTMLInputElement).value });
  });
  document.getElementById("projMinutesInput")?.addEventListener("input", (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    if (Number.isFinite(val) && val > 0) scheduleProjectSave({ estimatedMinutes: val });
  });

  // Prerequisites
  document.getElementById("addPrereqBtn")?.addEventListener("click", () => {
    const next = [...project.prerequisites, ""];
    scheduleProjectSave({ prerequisites: next });
    renderEditor();
  });
  for (const inp of document.querySelectorAll<HTMLInputElement>("[data-prereq-idx]")) {
    inp.addEventListener("input", () => {
      const idx = Number(inp.dataset.prereqIdx);
      const next = [...project.prerequisites];
      next[idx] = inp.value;
      scheduleProjectSave({ prerequisites: next });
    });
  }
  for (const btn of document.querySelectorAll<HTMLElement>("[data-remove-prereq]")) {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.removePrereq);
      const next = project.prerequisites.filter((_, i) => i !== idx);
      scheduleProjectSave({ prerequisites: next });
      renderEditor();
    });
  }

  // Hero action buttons
  document.getElementById("addStepBtn")?.addEventListener("click", async () => {
    try {
      await apiJson(`api/projects/${encodeURIComponent(project.id)}/steps`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: lang === "zh" ? `步骤 ${activeDetail!.steps.length + 1}` : `Step ${activeDetail!.steps.length + 1}` }),
      });
      await selectProject(project.id);
    } catch (err) {
      showToast((err as Error).message);
    }
  });

  document.getElementById("regenerateBtn")?.addEventListener("click", async () => {
    try {
      await apiJson(`api/projects/${encodeURIComponent(project.id)}/regenerate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ language: lang }),
      });
      showToast(t("toastCreated"));
      await selectProject(project.id);
    } catch (err) {
      showToast((err as Error).message);
    }
  });

  document.getElementById("deleteProjectBtn")?.addEventListener("click", async () => {
    if (!confirm(t("confirmDeleteProject"))) return;
    try {
      await apiJson(`api/projects/${encodeURIComponent(project.id)}`, { method: "DELETE" });
      showToast(t("toastDeleted"));
      await refreshProjectListOnly();
      await selectProject(projects[0]?.id ?? null);
    } catch (err) {
      showToast((err as Error).message);
    }
  });

  // Step card interactions
  for (const card of document.querySelectorAll<HTMLElement>("[data-step-id]")) {
    const stepId = card.dataset.stepId!;
    const titleInp = card.querySelector<HTMLInputElement>('[data-step-field="title"]');
    titleInp?.addEventListener("input", () => scheduleStepSave(stepId, { title: titleInp.value }));

    const instrInp = card.querySelector<HTMLTextAreaElement>('[data-step-field="instruction"]');
    instrInp?.addEventListener("input", () => scheduleStepSave(stepId, { instruction: instrInp.value }));

    const calloutSel = card.querySelector<HTMLSelectElement>('[data-step-field="calloutType"]');
    calloutSel?.addEventListener("change", () => {
      const val = (calloutSel.value || null) as CalloutType | null;
      const cur = activeDetail!.steps.find((s) => s.id === stepId);
      scheduleStepSave(stepId, { calloutType: val, calloutText: val ? cur?.calloutText || "" : null }, true);
      renderEditor();
    });

    const calloutTxt = card.querySelector<HTMLTextAreaElement>('[data-step-field="calloutText"]');
    calloutTxt?.addEventListener("input", () => scheduleStepSave(stepId, { calloutText: calloutTxt.value }));

    // Reorder
    for (const moveBtn of card.querySelectorAll<HTMLButtonElement>("[data-move-step]")) {
      moveBtn.addEventListener("click", async () => {
        if (!activeDetail) return;
        const dir = moveBtn.dataset.moveStep;
        const ids = activeDetail.steps.map((s) => s.id);
        const idx = ids.indexOf(stepId);
        const swap = dir === "up" ? idx - 1 : idx + 1;
        if (swap < 0 || swap >= ids.length) return;
        [ids[idx], ids[swap]] = [ids[swap]!, ids[idx]!];
        try {
          const res = await apiJson<{ ok: true; steps: StepRecord[] }>(
            `api/projects/${encodeURIComponent(project.id)}/steps/reorder`,
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ stepIds: ids }),
            },
          );
          activeDetail.steps = res.steps;
          renderEditor();
        } catch (err) {
          showToast((err as Error).message);
        }
      });
    }

    // Delete step
    card.querySelector<HTMLElement>("[data-delete-step]")?.addEventListener("click", async () => {
      try {
        const res = await apiJson<{ ok: true; steps: StepRecord[] }>(
          `api/projects/${encodeURIComponent(project.id)}/steps/${encodeURIComponent(stepId)}`,
          { method: "DELETE" },
        );
        if (activeDetail) activeDetail.steps = res.steps;
        await refreshProjectListOnly();
        renderEditor();
      } catch (err) {
        showToast((err as Error).message);
      }
    });

    // Pick frame
    card.querySelector<HTMLElement>("[data-pick-frame]")?.addEventListener("click", () => {
      openFramePicker(stepId);
    });

    // Annotate
    card.querySelector<HTMLElement>("[data-annotate-step]")?.addEventListener("click", () => {
      openAnnotator(stepId);
    });

    // Toggle AI Rewrite
    card.querySelector<HTMLElement>("[data-toggle-rewrite]")?.addEventListener("click", () => {
      openRewriteStepId = openRewriteStepId === stepId ? null : stepId;
      renderEditor();
      const ta = document.querySelector<HTMLTextAreaElement>(`[data-rewrite-input="${stepId}"]`);
      ta?.focus();
    });

    // AI Rewrite panel bindings
    const rwInput = card.querySelector<HTMLTextAreaElement>(`[data-rewrite-input="${stepId}"]`);
    const rwSubmit = card.querySelector<HTMLButtonElement>(`[data-rewrite-submit="${stepId}"]`);

    const executeRewrite = async () => {
      if (!rwInput || !rwSubmit) return;
      const prompt = rwInput.value.trim();
      if (!prompt) return;
      rwSubmit.disabled = true;
      rwSubmit.textContent = t("rewriting");
      try {
        const res = await apiJson<{ ok: true; step: StepRecord }>(
          `api/projects/${encodeURIComponent(project.id)}/steps/${encodeURIComponent(stepId)}/rewrite`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ prompt, language: lang }),
          },
        );
        if (activeDetail) {
          const i = activeDetail.steps.findIndex((s) => s.id === stepId);
          if (i >= 0) activeDetail.steps[i] = res.step;
        }
        openRewriteStepId = null;
        showToast(t("toastRewritten"));
        renderEditor();
      } catch (err) {
        showToast((err as Error).message);
        rwSubmit.disabled = false;
        rwSubmit.textContent = t("rewriteSend");
      }
    };

    rwSubmit?.addEventListener("click", () => void executeRewrite());
    // Enter sends, Shift+Enter newline, IME isComposing safe!
    rwInput?.addEventListener("keydown", (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void executeRewrite();
      }
    });
    for (const chip of card.querySelectorAll<HTMLButtonElement>("[data-rewrite-chip]")) {
      chip.addEventListener("click", () => {
        if (rwInput) {
          rwInput.value = chip.dataset.rewriteChip || "";
          rwInput.focus();
        }
      });
    }
  }

  // FAQ
  document.getElementById("addFaqBtn")?.addEventListener("click", () => {
    const next: FaqItem[] = [...project.faq, { q: "", a: "" }];
    scheduleProjectSave({ faq: next });
    renderEditor();
  });
  for (const row of document.querySelectorAll<HTMLElement>("[data-faq-idx]")) {
    const idx = Number(row.dataset.faqIdx);
    const qEl = row.querySelector<HTMLInputElement>('[data-faq-field="q"]');
    const aEl = row.querySelector<HTMLTextAreaElement>('[data-faq-field="a"]');
    const updateFaq = () => {
      const next = project.faq.map((f, i) => (i === idx ? { q: qEl?.value ?? "", a: aEl?.value ?? "" } : f));
      scheduleProjectSave({ faq: next });
    };
    qEl?.addEventListener("input", updateFaq);
    aEl?.addEventListener("input", updateFaq);
    row.querySelector<HTMLElement>("[data-remove-faq]")?.addEventListener("click", () => {
      const next = project.faq.filter((_, i) => i !== idx);
      scheduleProjectSave({ faq: next });
      renderEditor();
    });
  }
}

// ============================================================
// Capture Studio Modal (Screen Recorder + Video + Screenshots)
// ============================================================

function openCaptureModal(defaultTab: "record" | "video" | "screenshots" = "record") {
  captureTab = defaultTab;
  captureTitle = "";
  captureAudience = "";
  captureLanguage = lang;
  selectedVideoFile = null;
  selectedScreenshots = [];
  uploadingBusy = false;
  document.getElementById("captureModal")!.hidden = false;
  syncCaptureTabs();
  renderCaptureBody();
}

function cleanupRecorderMedia() {
  if (recTickTimer !== null) {
    clearInterval(recTickTimer);
    recTickTimer = null;
  }
  displayStream?.getTracks().forEach((tr) => tr.stop());
  micStream?.getTracks().forEach((tr) => tr.stop());
  displayStream = null;
  micStream = null;
  if (audioCtx) {
    void audioCtx.close().catch(() => {});
    audioCtx = null;
  }
  mediaRecorder = null;
  recState = "idle";
}

function closeCaptureModal() {
  if (recState !== "idle") {
    try {
      mediaRecorder?.stop();
    } catch {
      /* ignore */
    }
    cleanupRecorderMedia();
  }
  document.getElementById("captureModal")!.hidden = true;
}

function syncCaptureTabs() {
  for (const btn of document.querySelectorAll<HTMLElement>("#captureTabs [data-tab]")) {
    btn.setAttribute("aria-selected", String(btn.dataset.tab === captureTab));
  }
}

function currentRecSeconds(): number {
  const totalMs = recState === "recording" ? recElapsedMs + (Date.now() - recLastResumeAt) : recElapsedMs;
  return Math.round((totalMs / 1000) * 100) / 100;
}

function addRecordingMarker(customLabel = "") {
  if (recState === "idle") return;
  const ts = currentRecSeconds();
  recMarkers.push({ timestampSec: ts, label: customLabel.trim() });
  const listEl = document.getElementById("markerChips");
  if (listEl) {
    listEl.innerHTML = recMarkers
      .map(
        (m, i) =>
          `<span class="marker-chip">#${i + 1} · ${fmtTime(m.timestampSec)}${m.label ? ` ${esc(m.label)}` : ""}</span>`,
      )
      .join("");
  }
  showToast(`#${recMarkers.length} @ ${fmtTime(ts)}`);
}

async function startScreenRecording() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    showToast(t("recorderUnsupported"));
    return;
  }
  try {
    displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: true,
    });

    const combinedTracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];

    if (recIncludeMic && navigator.mediaDevices.getUserMedia) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        micStream = null;
      }
    }

    const dispAudio = displayStream.getAudioTracks();
    const micAudio = micStream?.getAudioTracks() ?? [];
    if (dispAudio.length > 0 && micAudio.length > 0) {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      audioCtx.createMediaStreamSource(new MediaStream(dispAudio)).connect(dest);
      audioCtx.createMediaStreamSource(new MediaStream(micAudio)).connect(dest);
      combinedTracks.push(...dest.stream.getAudioTracks());
    } else if (micAudio.length > 0) {
      combinedTracks.push(...micAudio);
    } else if (dispAudio.length > 0) {
      combinedTracks.push(...dispAudio);
    }

    const mixedStream = new MediaStream(combinedTracks);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";

    recordedChunks = [];
    recMarkers = [];
    recElapsedMs = 0;
    recLastResumeAt = Date.now();
    recState = "recording";

    mediaRecorder = new MediaRecorder(mixedStream, { mimeType });
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const markersCopy = [...recMarkers];
      cleanupRecorderMedia();
      if (blob.size > 0 && !document.getElementById("captureModal")!.hidden) {
        void submitRecordedVideo(blob, markersCopy);
      }
    };

    // If user clicks browser's native "Stop sharing" button, gracefully finish recording
    displayStream.getVideoTracks()[0]?.addEventListener("ended", () => {
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
    });

    mediaRecorder.start(400);
    renderCaptureBody();

    const preview = document.getElementById("recPreviewVideo") as HTMLVideoElement | null;
    if (preview && displayStream) {
      preview.srcObject = displayStream;
      void preview.play().catch(() => {});
    }

    recTickTimer = window.setInterval(() => {
      const el = document.getElementById("recTimerText");
      if (el) el.textContent = `REC ${fmtTime(currentRecSeconds(), true)}`;
    }, 100);
  } catch (err) {
    cleanupRecorderMedia();
    showToast((err as Error).message);
  }
}

async function submitRecordedVideo(blob: Blob, markers: Array<{ timestampSec: number; label: string }>) {
  uploadingBusy = true;
  renderCaptureBody();
  try {
    const form = new FormData();
    form.append("video", new File([blob], `screen-recording-${Date.now()}.webm`, { type: "video/webm" }));
    form.append("title", captureTitle || (lang === "zh" ? "屏幕录制图文教程" : "Screen Recording SOP"));
    form.append("audience", captureAudience);
    form.append("language", captureLanguage);
    form.append("sourceKind", "recording");
    form.append("markers", JSON.stringify(markers));

    const res = await apiJson<{ ok: true; project: ProjectRecord }>("api/projects/video", {
      method: "POST",
      body: form,
    });
    uploadingBusy = false;
    document.getElementById("captureModal")!.hidden = true;
    showToast(t("toastCreated"));
    await refreshProjectListOnly();
    await selectProject(res.project.id);
  } catch (err) {
    uploadingBusy = false;
    showToast((err as Error).message);
    renderCaptureBody();
  }
}

async function submitUploadedVideo() {
  if (!selectedVideoFile || uploadingBusy) return;
  uploadingBusy = true;
  renderCaptureBody();
  try {
    const form = new FormData();
    form.append("video", selectedVideoFile);
    form.append("title", captureTitle);
    form.append("audience", captureAudience);
    form.append("language", captureLanguage);
    form.append("sourceKind", "video");

    const res = await apiJson<{ ok: true; project: ProjectRecord }>("api/projects/video", {
      method: "POST",
      body: form,
    });
    uploadingBusy = false;
    document.getElementById("captureModal")!.hidden = true;
    showToast(t("toastCreated"));
    await refreshProjectListOnly();
    await selectProject(res.project.id);
  } catch (err) {
    uploadingBusy = false;
    showToast((err as Error).message);
    renderCaptureBody();
  }
}

async function submitScreenshots() {
  if (selectedScreenshots.length === 0 || uploadingBusy) return;
  uploadingBusy = true;
  renderCaptureBody();
  try {
    const form = new FormData();
    for (const file of selectedScreenshots) form.append("files", file);
    form.append("title", captureTitle);
    form.append("audience", captureAudience);
    form.append("language", captureLanguage);

    const res = await apiJson<{ ok: true; project: ProjectRecord }>("api/projects/screenshots", {
      method: "POST",
      body: form,
    });
    uploadingBusy = false;
    document.getElementById("captureModal")!.hidden = true;
    showToast(t("toastCreated"));
    await refreshProjectListOnly();
    await selectProject(res.project.id);
  } catch (err) {
    uploadingBusy = false;
    showToast((err as Error).message);
    renderCaptureBody();
  }
}

function renderCaptureBody() {
  const body = document.getElementById("captureBody")!;
  const commonFields = `<div class="field">
      <label for="capTitle">${esc(t("fieldTitle"))}</label>
      <input type="text" id="capTitle" value="${esc(captureTitle)}" placeholder="${esc(t("fieldTitlePlaceholder"))}" />
    </div>
    <div class="field-grid">
      <div class="field">
        <label for="capAudience">${esc(t("fieldAudience"))}</label>
        <input type="text" id="capAudience" value="${esc(captureAudience)}" placeholder="${esc(t("fieldAudiencePlaceholder"))}" />
      </div>
      <div class="field">
        <label for="capLang">${esc(t("fieldLang"))}</label>
        <select id="capLang">
          <option value="auto" ${captureLanguage === "auto" ? "selected" : ""}>${esc(t("langAuto"))}</option>
          <option value="zh" ${captureLanguage === "zh" ? "selected" : ""}>${esc(t("langZh"))}</option>
          <option value="en" ${captureLanguage === "en" ? "selected" : ""}>${esc(t("langEn"))}</option>
        </select>
      </div>
    </div>`;

  if (captureTab === "record") {
    const unsupported = !navigator.mediaDevices?.getDisplayMedia;
    body.innerHTML = `${commonFields}
      ${
        recState === "idle"
          ? `<label class="check-row">
              <input type="checkbox" id="recMicCheck" ${recIncludeMic ? "checked" : ""} />
              <span>${esc(t("includeMic"))}</span>
            </label>
            <p style="margin:0;font-size:0.86rem;color:var(--muted)">${esc(unsupported ? t("recorderUnsupported") : t("recordingHint"))}</p>
            <div>
              <button type="button" class="btn btn-rec" id="startRecBtn" ${unsupported || uploadingBusy ? "disabled" : ""}>
                ● ${esc(uploadingBusy ? t("uploading") : t("startRecording"))}
              </button>
            </div>`
          : `<div class="recorder-stage">
              <video id="recPreviewVideo" muted playsinline autoplay></video>
              <div class="rec-badge">
                <span class="rec-dot ${recState === "paused" ? "paused" : ""}"></span>
                <span id="recTimerText">REC ${fmtTime(currentRecSeconds(), true)}</span>
              </div>
            </div>
            <div class="rec-controls">
              <button type="button" class="btn btn-marker" id="markStepBtn">★ ${esc(t("markStep"))}</button>
              <input type="text" id="markerNoteInput" style="flex:1;min-width:140px;height:36px;padding:0 0.65rem;border:1px solid var(--border);border-radius:8px;background:var(--bg)" placeholder="${esc(t("markerLabelPlaceholder"))}" />
              <button type="button" class="btn" id="pauseRecBtn">${esc(recState === "paused" ? t("resumeRecording") : t("pauseRecording"))}</button>
              <button type="button" class="btn btn-rec" id="stopRecBtn">${esc(t("stopAndGenerate"))}</button>
            </div>
            <div>
              <div style="font-size:0.78rem;color:var(--muted);margin-bottom:4px">${esc(t("markersRecorded"))} (${recMarkers.length})</div>
              <div class="marker-list" id="markerChips">
                ${recMarkers.map((m, i) => `<span class="marker-chip">#${i + 1} · ${fmtTime(m.timestampSec)}${m.label ? ` ${esc(m.label)}` : ""}</span>`).join("")}
              </div>
            </div>`
      }`;
  } else if (captureTab === "video") {
    body.innerHTML = `${commonFields}
      <div class="dropzone" id="videoDropzone">
        <p><strong>${esc(selectedVideoFile ? selectedVideoFile.name : t("dropVideoTitle"))}</strong></p>
        <small>${esc(selectedVideoFile ? `${(selectedVideoFile.size / (1024 * 1024)).toFixed(2)} MB` : t("dropVideoHint"))}</small>
        <input type="file" id="videoFileInput" accept=".mp4,.mov,.webm,.mkv,video/*" hidden />
      </div>
      <div>
        <button type="button" class="btn btn-primary" id="submitVideoBtn" ${!selectedVideoFile || uploadingBusy ? "disabled" : ""}>
          ${esc(uploadingBusy ? t("uploading") : t("uploadVideoBtn"))}
        </button>
      </div>`;
  } else {
    body.innerHTML = `${commonFields}
      <div class="dropzone" id="shotsDropzone">
        <p><strong>${esc(t("dropShotsTitle"))}</strong></p>
        <small>${esc(t("dropShotsHint"))}</small>
        <input type="file" id="shotsFileInput" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden />
      </div>
      ${
        selectedScreenshots.length > 0
          ? `<div class="shot-preview-grid" id="shotPreviewGrid"></div>`
          : ""
      }
      <div>
        <button type="button" class="btn btn-primary" id="submitShotsBtn" ${selectedScreenshots.length === 0 || uploadingBusy ? "disabled" : ""}>
          ${esc(uploadingBusy ? t("uploading") : `${t("uploadShotsBtn")} (${selectedScreenshots.length})`)}
        </button>
      </div>`;

    const grid = document.getElementById("shotPreviewGrid");
    if (grid) {
      selectedScreenshots.forEach((file, idx) => {
        const card = document.createElement("div");
        card.className = "shot-thumb";
        const url = URL.createObjectURL(file);
        card.innerHTML = `<img src="${url}" alt="" /><div class="shot-thumb-bar"><span>#${idx + 1}</span><button type="button" class="btn btn-sm btn-danger" style="height:22px;padding:0 5px" data-remove-shot="${idx}">×</button></div>`;
        grid.appendChild(card);
      });
    }
  }

  // Bind common fields
  document.getElementById("capTitle")?.addEventListener("input", (e) => {
    captureTitle = (e.target as HTMLInputElement).value;
  });
  document.getElementById("capAudience")?.addEventListener("input", (e) => {
    captureAudience = (e.target as HTMLInputElement).value;
  });
  document.getElementById("capLang")?.addEventListener("change", (e) => {
    captureLanguage = (e.target as HTMLSelectElement).value;
  });

  // Tab-specific bindings
  document.getElementById("recMicCheck")?.addEventListener("change", (e) => {
    recIncludeMic = (e.target as HTMLInputElement).checked;
  });
  document.getElementById("startRecBtn")?.addEventListener("click", () => void startScreenRecording());
  document.getElementById("markStepBtn")?.addEventListener("click", () => {
    const noteInp = document.getElementById("markerNoteInput") as HTMLInputElement | null;
    addRecordingMarker(noteInp?.value || "");
    if (noteInp) noteInp.value = "";
  });
  document.getElementById("pauseRecBtn")?.addEventListener("click", () => {
    if (!mediaRecorder) return;
    if (recState === "recording") {
      mediaRecorder.pause();
      recElapsedMs += Date.now() - recLastResumeAt;
      recState = "paused";
    } else if (recState === "paused") {
      mediaRecorder.resume();
      recLastResumeAt = Date.now();
      recState = "recording";
    }
    renderCaptureBody();
    const preview = document.getElementById("recPreviewVideo") as HTMLVideoElement | null;
    if (preview && displayStream) {
      preview.srcObject = displayStream;
      void preview.play().catch(() => {});
    }
  });
  document.getElementById("stopRecBtn")?.addEventListener("click", () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      if (recState === "recording") recElapsedMs += Date.now() - recLastResumeAt;
      mediaRecorder.stop();
    }
  });

  // Video upload bindings
  const vDrop = document.getElementById("videoDropzone");
  const vInput = document.getElementById("videoFileInput") as HTMLInputElement | null;
  vDrop?.addEventListener("click", () => vInput?.click());
  vDrop?.addEventListener("dragover", (e) => {
    e.preventDefault();
    vDrop.classList.add("dragover");
  });
  vDrop?.addEventListener("dragleave", () => vDrop.classList.remove("dragover"));
  vDrop?.addEventListener("drop", (e) => {
    e.preventDefault();
    vDrop.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      selectedVideoFile = file;
      renderCaptureBody();
    }
  });
  vInput?.addEventListener("change", () => {
    const file = vInput.files?.[0];
    if (file) {
      selectedVideoFile = file;
      renderCaptureBody();
    }
  });
  document.getElementById("submitVideoBtn")?.addEventListener("click", () => void submitUploadedVideo());

  // Screenshots upload bindings
  const sDrop = document.getElementById("shotsDropzone");
  const sInput = document.getElementById("shotsFileInput") as HTMLInputElement | null;
  sDrop?.addEventListener("click", () => sInput?.click());
  sDrop?.addEventListener("dragover", (e) => {
    e.preventDefault();
    sDrop.classList.add("dragover");
  });
  sDrop?.addEventListener("dragleave", () => sDrop.classList.remove("dragover"));
  sDrop?.addEventListener("drop", (e) => {
    e.preventDefault();
    sDrop.classList.remove("dragover");
    const list = Array.from(e.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
    if (list.length > 0) {
      selectedScreenshots = [...selectedScreenshots, ...list].slice(0, 24);
      renderCaptureBody();
    }
  });
  sInput?.addEventListener("change", () => {
    const list = Array.from(sInput.files ?? []);
    if (list.length > 0) {
      selectedScreenshots = [...selectedScreenshots, ...list].slice(0, 24);
      renderCaptureBody();
    }
  });
  for (const rm of document.querySelectorAll<HTMLElement>("[data-remove-shot]")) {
    rm.addEventListener("click", () => {
      const idx = Number(rm.dataset.removeShot);
      selectedScreenshots = selectedScreenshots.filter((_, i) => i !== idx);
      renderCaptureBody();
    });
  }
  document.getElementById("submitShotsBtn")?.addEventListener("click", () => void submitScreenshots());
}

// ============================================================
// Built-in Screenshot Annotator Modal
// ============================================================

function openAnnotator(stepId: string) {
  if (!activeDetail) return;
  const step = activeDetail.steps.find((s) => s.id === stepId);
  if (!step || !step.frameId) return;
  const frame = activeDetail.frames.find((f) => f.id === step.frameId);
  if (!frame) return;

  annotatingStepId = stepId;
  annotatingFrame = frame;
  annDraft = step.annotations.map((a) => ({ ...a }));
  annDrawing = null;
  document.getElementById("annotatorModal")!.hidden = false;
  renderAnnotatorModal();
}

function closeAnnotator() {
  annotatingStepId = null;
  annotatingFrame = null;
  annDrawing = null;
  document.getElementById("annotatorModal")!.hidden = true;
}

function nextNumberPin(): number {
  const nums = annDraft.filter((a): a is NumberAnnotation => a.kind === "number").map((a) => a.num);
  return nums.length > 0 ? Math.max(...nums) + 1 : 1;
}

function renderAnnotatorSvgLive() {
  const host = document.getElementById("annotatorSvgHost");
  if (!host || !annotatingFrame) return;
  const previewList: Annotation[] = [...annDraft];
  if (annDrawing) {
    if (annTool === "box") {
      const x = Math.min(annDrawing.startX, annDrawing.curX);
      const y = Math.min(annDrawing.startY, annDrawing.curY);
      const w = Math.max(0.01, Math.abs(annDrawing.curX - annDrawing.startX));
      const h = Math.max(0.01, Math.abs(annDrawing.curY - annDrawing.startY));
      previewList.push({ id: "preview", kind: "box", x, y, w, h, color: annColor });
    } else if (annTool === "arrow") {
      previewList.push({
        id: "preview",
        kind: "arrow",
        x1: annDrawing.startX,
        y1: annDrawing.startY,
        x2: annDrawing.curX,
        y2: annDrawing.curY,
        color: annColor,
      });
    }
  }
  host.innerHTML = renderAnnotationSvgHtml(previewList, annotatingFrame.width || 1600, annotatingFrame.height || 960);
}

async function downloadAnnotatedPng() {
  if (!annotatingFrame || !activeDetail) return;
  const imgUrl = `api/projects/${encodeURIComponent(activeDetail.project.id)}/media/frames/${encodeURIComponent(annotatingFrame.filename)}`;
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = imgUrl;
  });

  const w = img.naturalWidth || annotatingFrame.width || 1280;
  const h = img.naturalHeight || annotatingFrame.height || 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);

  // Burn vector annotations directly onto the exported PNG
  const strokeW = Math.max(3, Math.round(w * 0.0045));
  for (const ann of annDraft) {
    const color = ann.color || "#ef4444";
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = strokeW;
    if (ann.kind === "box") {
      ctx.save();
      ctx.fillStyle = `${color}1f`;
      ctx.fillRect(ann.x * w, ann.y * h, ann.w * w, ann.h * h);
      ctx.strokeRect(ann.x * w, ann.y * h, ann.w * w, ann.h * h);
      ctx.restore();
    } else if (ann.kind === "arrow") {
      const x1 = ann.x1 * w;
      const y1 = ann.y1 * h;
      const x2 = ann.x2 * w;
      const y2 = ann.y2 * h;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.max(14, strokeW * 3.5);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    } else if (ann.kind === "number") {
      const cx = ann.x * w;
      const cy = ann.y * h;
      const r = Math.max(16, Math.round(w * 0.018));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(2, strokeW * 0.6);
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.round(r * 1.1)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(ann.num), cx, cy + 1);
    }
  }

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `annotated-${annotatingFrame.filename.replace(/\.[^.]+$/, "")}.png`;
  a.click();
}

function renderAnnotatorModal() {
  if (!annotatingFrame || !activeDetail) return;
  const toolbar = document.getElementById("annotatorToolbar")!;
  const stageWrap = document.getElementById("annotatorStageWrap")!;
  const foot = document.getElementById("annotatorFoot")!;
  const colors = ["#ef4444", "#f59e0b", "#4f46e5", "#10b981"];

  toolbar.innerHTML = `
    <div class="tool-group">
      <button type="button" class="tool-btn ${annTool === "box" ? "active" : ""}" data-ann-tool="box">${esc(t("toolBox"))}</button>
      <button type="button" class="tool-btn ${annTool === "number" ? "active" : ""}" data-ann-tool="number">${esc(t("toolNumber"))}</button>
      <button type="button" class="tool-btn ${annTool === "arrow" ? "active" : ""}" data-ann-tool="arrow">${esc(t("toolArrow"))}</button>
    </div>
    <div class="tool-group" style="margin-left:0.5rem">
      ${colors
        .map(
          (c) =>
            `<button type="button" class="color-swatch ${annColor === c ? "active" : ""}" style="background:${c}" data-ann-color="${c}" aria-label="${c}"></button>`,
        )
        .join("")}
    </div>
    <div class="tool-group" style="margin-left:auto">
      <button type="button" class="btn btn-sm" id="annUndoBtn" ${annDraft.length === 0 ? "disabled" : ""}>${esc(t("undo"))}</button>
      <button type="button" class="btn btn-sm btn-danger" id="annClearBtn" ${annDraft.length === 0 ? "disabled" : ""}>${esc(t("clearAll"))}</button>
    </div>
  `;

  const imgUrl = `api/projects/${encodeURIComponent(activeDetail.project.id)}/media/frames/${encodeURIComponent(annotatingFrame.filename)}`;
  stageWrap.innerHTML = `<div class="annotator-canvas-box" id="annotatorBox">
    <img src="${imgUrl}" alt="" draggable="false" />
    <div id="annotatorSvgHost" style="position:absolute;inset:0;pointer-events:none"></div>
  </div>`;
  renderAnnotatorSvgLive();

  foot.innerHTML = `
    <span style="font-size:0.8rem;color:var(--muted)">${esc(t("annotatorHint"))}</span>
    <div style="display:flex;gap:0.45rem;flex-wrap:wrap">
      <button type="button" class="btn btn-sm" id="annDownloadBtn">${esc(t("downloadAnnotated"))}</button>
      <button type="button" class="btn btn-sm" id="annCancelBtn">${esc(t("cancel"))}</button>
      <button type="button" class="btn btn-sm btn-primary" id="annSaveBtn">${esc(t("saveAnnotations"))}</button>
    </div>
  `;

  for (const b of toolbar.querySelectorAll<HTMLElement>("[data-ann-tool]")) {
    b.addEventListener("click", () => {
      annTool = b.dataset.annTool as typeof annTool;
      renderAnnotatorModal();
    });
  }
  for (const b of toolbar.querySelectorAll<HTMLElement>("[data-ann-color]")) {
    b.addEventListener("click", () => {
      annColor = b.dataset.annColor || "#ef4444";
      renderAnnotatorModal();
    });
  }
  document.getElementById("annUndoBtn")?.addEventListener("click", () => {
    annDraft.pop();
    renderAnnotatorModal();
  });
  document.getElementById("annClearBtn")?.addEventListener("click", () => {
    annDraft = [];
    renderAnnotatorModal();
  });
  document.getElementById("annCancelBtn")?.addEventListener("click", closeAnnotator);
  document.getElementById("annDownloadBtn")?.addEventListener("click", () => void downloadAnnotatedPng());
  document.getElementById("annSaveBtn")?.addEventListener("click", async () => {
    if (!annotatingStepId || !activeDetail) return;
    try {
      const res = await apiJson<{ ok: true; step: StepRecord }>(
        `api/projects/${encodeURIComponent(activeDetail.project.id)}/steps/${encodeURIComponent(annotatingStepId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ annotations: annDraft }),
        },
      );
      const idx = activeDetail.steps.findIndex((s) => s.id === annotatingStepId);
      if (idx >= 0) activeDetail.steps[idx] = res.step;
      closeAnnotator();
      showToast(t("toastSavedAnnotations"));
      renderEditor();
    } catch (err) {
      showToast((err as Error).message);
    }
  });

  // Pointer drawing
  const box = document.getElementById("annotatorBox")!;
  const toNorm = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
    };
  };

  box.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const p = toNorm(e);
    if (annTool === "number") {
      annDraft.push({
        id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: "number",
        x: p.x,
        y: p.y,
        num: nextNumberPin(),
        color: annColor,
      });
      renderAnnotatorModal();
      return;
    }
    box.setPointerCapture(e.pointerId);
    annDrawing = { startX: p.x, startY: p.y, curX: p.x, curY: p.y };
    renderAnnotatorSvgLive();
  });

  box.addEventListener("pointermove", (e) => {
    if (!annDrawing) return;
    const p = toNorm(e);
    annDrawing.curX = p.x;
    annDrawing.curY = p.y;
    renderAnnotatorSvgLive();
  });

  box.addEventListener("pointerup", () => {
    if (!annDrawing) return;
    const d = annDrawing;
    annDrawing = null;
    const dist = Math.hypot(d.curX - d.startX, d.curY - d.startY);
    if (dist > 0.015) {
      if (annTool === "box") {
        annDraft.push({
          id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: "box",
          x: Math.min(d.startX, d.curX),
          y: Math.min(d.startY, d.curY),
          w: Math.abs(d.curX - d.startX),
          h: Math.abs(d.curY - d.startY),
          color: annColor,
        });
      } else if (annTool === "arrow") {
        annDraft.push({
          id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: "arrow",
          x1: d.startX,
          y1: d.startY,
          x2: d.curX,
          y2: d.curY,
          color: annColor,
        });
      }
    }
    renderAnnotatorModal();
  });
}

// ============================================================
// Frame Picker Modal
// ============================================================

function openFramePicker(stepId: string) {
  if (!activeDetail) return;
  framePickerStepId = stepId;
  const step = activeDetail.steps.find((s) => s.id === stepId);
  const body = document.getElementById("framePickerBody")!;
  if (activeDetail.frames.length === 0) {
    body.innerHTML = `<p style="color:var(--muted)">${esc(t("noFramesYet"))}</p>`;
  } else {
    body.innerHTML = `<div class="frame-picker-grid">
      ${activeDetail.frames
        .map((f) => {
          const url = `api/projects/${encodeURIComponent(activeDetail!.project.id)}/media/frames/${encodeURIComponent(f.filename)}`;
          return `<button type="button" class="frame-pick-card ${step?.frameId === f.id ? "selected" : ""}" data-choose-frame="${esc(f.id)}">
            <img src="${url}" alt="" loading="lazy" />
            <div class="frame-pick-meta"><span>${fmtTime(f.timestampSec)}</span><span>${esc(f.source)}</span></div>
          </button>`;
        })
        .join("")}
    </div>`;
  }
  document.getElementById("framePickerModal")!.hidden = false;

  for (const btn of body.querySelectorAll<HTMLElement>("[data-choose-frame]")) {
    btn.addEventListener("click", async () => {
      if (!framePickerStepId || !activeDetail) return;
      const frameId = btn.dataset.chooseFrame!;
      const frame = activeDetail.frames.find((f) => f.id === frameId);
      scheduleStepSave(framePickerStepId, { frameId, timestampSec: frame?.timestampSec ?? null }, true);
      document.getElementById("framePickerModal")!.hidden = true;
      framePickerStepId = null;
      renderEditor();
    });
  }
}

// ============================================================
// Mobile Sidebar & Global Listeners
// ============================================================

function closeMobileSidebar() {
  document.getElementById("sidebar")!.classList.remove("open");
  document.getElementById("sidebarBackdrop")!.hidden = true;
}

document.getElementById("mobileMenuBtn")!.addEventListener("click", () => {
  const sb = document.getElementById("sidebar")!;
  const open = sb.classList.toggle("open");
  document.getElementById("sidebarBackdrop")!.hidden = !open;
});
document.getElementById("sidebarBackdrop")!.addEventListener("click", closeMobileSidebar);

document.getElementById("langs")!.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-lang]");
  if (!b) return;
  lang = b.dataset.lang as Lang;
  savePref("screen-sop.lang", lang);
  paintStaticI18n();
});

document.getElementById("theme")!.addEventListener("click", () => {
  theme = ({ system: "light", light: "dark", dark: "system" } as const)[theme];
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  savePref("screen-sop.theme", theme);
  paintStaticI18n();
});
// In the system bar the panel's language and theme hold, and change while the page is open; not saved.
addEventListener("space-bar", (e) => {
  const panel = (e as CustomEvent<{ lang: Lang; theme: Theme }>).detail;
  theme = panel.theme;
  lang = panel.lang;
  paintStaticI18n();
});

document.getElementById("searchInput")!.addEventListener("input", (e) => {
  searchQuery = (e.target as HTMLInputElement).value;
  renderSidebar();
});

document.getElementById("projectList")!.addEventListener("click", (e) => {
  const item = (e.target as HTMLElement).closest<HTMLElement>("[data-select-project]");
  if (!item) return;
  void selectProject(item.dataset.selectProject!);
});

document.getElementById("newCaptureBtn")!.addEventListener("click", () => openCaptureModal("record"));
document.getElementById("emptyCaptureBtn")!.addEventListener("click", () => openCaptureModal("record"));
document.getElementById("closeCaptureBtn")!.addEventListener("click", closeCaptureModal);
document.getElementById("closeAnnotatorBtn")!.addEventListener("click", closeAnnotator);
document.getElementById("closeFramePickerBtn")!.addEventListener("click", () => {
  document.getElementById("framePickerModal")!.hidden = true;
});

document.getElementById("captureTabs")!.addEventListener("click", (e) => {
  const tab = (e.target as HTMLElement).closest<HTMLElement>("[data-tab]");
  if (!tab || recState !== "idle") return;
  captureTab = tab.dataset.tab as typeof captureTab;
  syncCaptureTabs();
  renderCaptureBody();
});

// Export menu
const exportMenu = document.getElementById("exportMenu")!;
document.getElementById("exportMenuBtn")!.addEventListener("click", (e) => {
  e.stopPropagation();
  exportMenu.hidden = !exportMenu.hidden;
});
document.addEventListener("click", () => {
  exportMenu.hidden = true;
});
exportMenu.addEventListener("click", async (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-export]");
  if (!btn || !activeDetail) return;
  exportMenu.hidden = true;
  const action = btn.dataset.export;
  const pid = encodeURIComponent(activeDetail.project.id);

  if (action === "preview-html") {
    window.open(`api/projects/${pid}/export.html?lang=${lang}`, "_blank", "noopener");
  } else if (action === "download-html") {
    location.href = `api/projects/${pid}/export.html?lang=${lang}&download=1`;
  } else if (action === "download-md") {
    location.href = `api/projects/${pid}/export.md?lang=${lang}&download=1`;
  } else if (action === "copy-md") {
    try {
      const res = await fetch(`api/projects/${pid}/export.md?lang=${lang}`);
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      showToast(t("toastCopiedMd"));
    } catch (err) {
      showToast((err as Error).message);
    }
  }
});

// Keyboard shortcut: 'M' marks a step while screen recording is active
document.addEventListener("keydown", (e) => {
  if (recState !== "recording") return;
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (e.key === "m" || e.key === "M") {
    e.preventDefault();
    addRecordingMarker();
  }
});

// Initial Boot
paintStaticI18n();
try {
  const [caps, list] = await Promise.all([
    apiJson<{ ok: true; ffmpeg: boolean; ffprobe: boolean; spaceApi: boolean }>("api/capabilities"),
    apiJson<{ ok: true; projects: ProjectSummary[] }>("api/projects"),
  ]);
  capabilities = { ffmpeg: caps.ffmpeg, ffprobe: caps.ffprobe, spaceApi: caps.spaceApi };
  projects = list.projects;
  renderCapabilities();
  renderSidebar();

  const initialId = activeId && projects.some((p) => p.id === activeId) ? activeId : projects[0]?.id ?? null;
  await selectProject(initialId);
} catch (err) {
  showToast((err as Error).message);
}
