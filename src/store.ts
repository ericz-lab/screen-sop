import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  Annotation,
  CalloutType,
  FaqItem,
  FrameRecord,
  GeneratedStepDraft,
  MarkerInput,
  ProjectDetail,
  ProjectRecord,
  ProjectStatus,
  ProjectSummary,
  SourceKind,
  StepRecord,
  TranscriptSegment,
} from "./types.ts";

export function resolveDataDir(explicitDir?: string): string {
  const dir = explicitDir || process.env.SPACE_APP_DATA_DIR || join(import.meta.dir, "..", ".data");
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(dir, "media"), { recursive: true });
  return dir;
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function sanitizeAnnotations(input: unknown): Annotation[] {
  if (!Array.isArray(input)) return [];
  const out: Annotation[] = [];
  for (const item of input.slice(0, 40)) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const id = typeof r.id === "string" && r.id.trim() ? r.id.trim().slice(0, 40) : makeId("ann");
    const color =
      typeof r.color === "string" && /^#[0-9a-fA-F]{3,8}$/.test(r.color.trim()) ? r.color.trim() : "#ef4444";
    const clamp01 = (v: unknown) => Math.max(0, Math.min(1, Number(v) || 0));

    if (r.kind === "box") {
      const x = clamp01(r.x);
      const y = clamp01(r.y);
      const w = Math.max(0.01, Math.min(1 - x, Number(r.w) || 0.05));
      const h = Math.max(0.01, Math.min(1 - y, Number(r.h) || 0.05));
      out.push({ id, kind: "box", x, y, w, h, color });
    } else if (r.kind === "number") {
      const num = Math.max(1, Math.min(99, Math.round(Number(r.num) || out.length + 1)));
      out.push({ id, kind: "number", x: clamp01(r.x), y: clamp01(r.y), num, color });
    } else if (r.kind === "arrow") {
      out.push({
        id,
        kind: "arrow",
        x1: clamp01(r.x1),
        y1: clamp01(r.y1),
        x2: clamp01(r.x2),
        y2: clamp01(r.y2),
        color,
      });
    }
  }
  return out;
}

function buildDemoSvg(opts: {
  stepNum: number;
  title: string;
  subtitle: string;
  accent: string;
  lines: string[];
  badge: string;
}): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lineEls = opts.lines
    .map(
      (l, i) =>
        `<text x="72" y="${188 + i * 34}" fill="${i === 0 ? "#e2e8f0" : "#94a3b8"}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16">${esc(l)}</text>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
  <defs>
    <linearGradient id="bg${opts.stepNum}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#bg${opts.stepNum})"/>
  <rect x="36" y="34" width="728" height="412" rx="14" fill="#111827" stroke="#334155" stroke-width="2"/>
  <rect x="36" y="34" width="728" height="44" rx="14" fill="#1e293b"/>
  <rect x="36" y="64" width="728" height="14" fill="#1e293b"/>
  <circle cx="64" cy="56" r="6" fill="#ef4444"/>
  <circle cx="84" cy="56" r="6" fill="#f59e0b"/>
  <circle cx="104" cy="56" r="6" fill="#10b981"/>
  <text x="130" y="61" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="14" font-weight="600">${esc(opts.badge)}</text>
  <rect x="60" y="96" width="680" height="58" rx="10" fill="#1e293b" stroke="${opts.accent}" stroke-width="1.5"/>
  <text x="80" y="122" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="18" font-weight="700">0${opts.stepNum} · ${esc(opts.title)}</text>
  <text x="80" y="144" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13">${esc(opts.subtitle)}</text>
  <rect x="60" y="162" width="680" height="206" rx="10" fill="#0b1120" stroke="#1e293b"/>
  ${lineEls}
  <rect x="60" y="384" width="196" height="40" rx="8" fill="${opts.accent}"/>
  <text x="158" y="409" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="14" font-weight="600">Action Verified ✓</text>
  <text x="736" y="409" text-anchor="end" fill="#64748b" font-family="ui-monospace, monospace" font-size="13">800 × 480 · Demo Capture</text>
</svg>`;
}

export class SopStore {
  readonly dataDir: string;
  readonly mediaDir: string;
  readonly db: Database;

  constructor(dataDir?: string) {
    this.dataDir = resolveDataDir(dataDir);
    this.mediaDir = join(this.dataDir, "media");
    this.db = new Database(join(this.dataDir, "screen-sop.db"));
    this.db.run("PRAGMA journal_mode = WAL");
    this.db.run("PRAGMA foreign_keys = ON");
    this.initSchema();
  }

  close(): void {
    this.db.close();
  }

  private initSchema(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        audience TEXT NOT NULL DEFAULT '',
        language TEXT NOT NULL DEFAULT 'auto',
        source_kind TEXT NOT NULL DEFAULT 'video',
        status TEXT NOT NULL DEFAULT 'draft',
        progress_pct INTEGER NOT NULL DEFAULT 0,
        progress_message TEXT NOT NULL DEFAULT '',
        error_message TEXT,
        pipeline_notes_json TEXT NOT NULL DEFAULT '[]',
        video_filename TEXT,
        duration_sec REAL NOT NULL DEFAULT 0,
        video_width INTEGER NOT NULL DEFAULT 0,
        video_height INTEGER NOT NULL DEFAULT 0,
        has_audio INTEGER NOT NULL DEFAULT 0,
        markers_json TEXT NOT NULL DEFAULT '[]',
        prerequisites_json TEXT NOT NULL DEFAULT '[]',
        estimated_minutes INTEGER NOT NULL DEFAULT 3,
        transcript_text TEXT NOT NULL DEFAULT '',
        transcript_segments_json TEXT NOT NULL DEFAULT '[]',
        faq_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS frames (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL DEFAULT 'image/png',
        timestamp_sec REAL NOT NULL DEFAULT 0,
        width INTEGER NOT NULL DEFAULT 0,
        height INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'interval',
        label TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS steps (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        step_number INTEGER NOT NULL,
        title TEXT NOT NULL,
        timestamp_sec REAL,
        frame_id TEXT REFERENCES frames(id) ON DELETE SET NULL,
        instruction TEXT NOT NULL DEFAULT '',
        callout_type TEXT,
        callout_text TEXT,
        annotations_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_frames_project ON frames(project_id, timestamp_sec);
      CREATE INDEX IF NOT EXISTS idx_steps_project ON steps(project_id, step_number);
    `);
  }

  projectMediaDir(projectId: string): string {
    const dir = join(this.mediaDir, projectId);
    mkdirSync(dir, { recursive: true });
    return dir;
  }

  projectFramesDir(projectId: string): string {
    const dir = join(this.projectMediaDir(projectId), "frames");
    mkdirSync(dir, { recursive: true });
    return dir;
  }

  private mapProject(row: Record<string, unknown>): ProjectRecord {
    return {
      id: String(row.id),
      title: String(row.title),
      summary: String(row.summary ?? ""),
      audience: String(row.audience ?? ""),
      language: String(row.language ?? "auto"),
      sourceKind: String(row.source_kind) as SourceKind,
      status: String(row.status) as ProjectStatus,
      progressPct: Number(row.progress_pct ?? 0),
      progressMessage: String(row.progress_message ?? ""),
      errorMessage: row.error_message ? String(row.error_message) : null,
      pipelineNotes: parseJson<string[]>(row.pipeline_notes_json as string, []),
      videoFilename: row.video_filename ? String(row.video_filename) : null,
      durationSec: Number(row.duration_sec ?? 0),
      videoWidth: Number(row.video_width ?? 0),
      videoHeight: Number(row.video_height ?? 0),
      hasAudio: Boolean(row.has_audio),
      markers: parseJson<MarkerInput[]>(row.markers_json as string, []),
      prerequisites: parseJson<string[]>(row.prerequisites_json as string, []),
      estimatedMinutes: Number(row.estimated_minutes ?? 3),
      transcriptText: String(row.transcript_text ?? ""),
      transcriptSegments: parseJson<TranscriptSegment[]>(row.transcript_segments_json as string, []),
      faq: parseJson<FaqItem[]>(row.faq_json as string, []),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  private mapFrame(row: Record<string, unknown>): FrameRecord {
    return {
      id: String(row.id),
      projectId: String(row.project_id),
      filename: String(row.filename),
      mimeType: String(row.mime_type ?? "image/png"),
      timestampSec: Number(row.timestamp_sec ?? 0),
      width: Number(row.width ?? 0),
      height: Number(row.height ?? 0),
      source: String(row.source ?? "interval") as FrameRecord["source"],
      label: row.label ? String(row.label) : null,
      createdAt: String(row.created_at),
    };
  }

  private mapStep(row: Record<string, unknown>): StepRecord {
    const rawCallout = row.callout_type ? String(row.callout_type) : null;
    const calloutType: CalloutType | null =
      rawCallout === "tip" || rawCallout === "warning" || rawCallout === "note" ? rawCallout : null;
    return {
      id: String(row.id),
      projectId: String(row.project_id),
      stepNumber: Number(row.step_number),
      title: String(row.title),
      timestampSec: row.timestamp_sec === null || row.timestamp_sec === undefined ? null : Number(row.timestamp_sec),
      frameId: row.frame_id ? String(row.frame_id) : null,
      instruction: String(row.instruction ?? ""),
      calloutType,
      calloutText: row.callout_text ? String(row.callout_text) : null,
      annotations: sanitizeAnnotations(parseJson(row.annotations_json as string, [])),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  createProject(input: {
    id?: string;
    title: string;
    summary?: string;
    audience?: string;
    language?: string;
    sourceKind: SourceKind;
    status?: ProjectStatus;
    videoFilename?: string | null;
    markers?: MarkerInput[];
  }): ProjectRecord {
    const id = input.id ?? makeId("sop");
    const ts = nowIso();
    this.db
      .query(
        `INSERT INTO projects (
          id, title, summary, audience, language, source_kind, status,
          progress_pct, progress_message, video_filename, markers_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.title.trim() || "Untitled SOP",
        input.summary ?? "",
        input.audience ?? "",
        input.language ?? "auto",
        input.sourceKind,
        input.status ?? "draft",
        0,
        "",
        input.videoFilename ?? null,
        JSON.stringify(input.markers ?? []),
        ts,
        ts,
      );
    this.projectMediaDir(id);
    return this.getProject(id)!;
  }

  getProject(id: string): ProjectRecord | null {
    const row = this.db.query("SELECT * FROM projects WHERE id = ?").get(id) as Record<string, unknown> | null;
    return row ? this.mapProject(row) : null;
  }

  listProjects(): ProjectSummary[] {
    const rows = this.db
      .query(
        `SELECT p.*,
          (SELECT COUNT(*) FROM steps s WHERE s.project_id = p.id) AS step_count,
          (SELECT COUNT(*) FROM frames f WHERE f.project_id = p.id) AS frame_count,
          (SELECT f.filename FROM steps s JOIN frames f ON f.id = s.frame_id WHERE s.project_id = p.id ORDER BY s.step_number ASC LIMIT 1) AS step_thumb,
          (SELECT f.filename FROM frames f WHERE f.project_id = p.id ORDER BY f.timestamp_sec ASC, f.created_at ASC LIMIT 1) AS first_thumb
        FROM projects p
        ORDER BY p.updated_at DESC, p.created_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      ...this.mapProject(row),
      stepCount: Number(row.step_count ?? 0),
      frameCount: Number(row.frame_count ?? 0),
      thumbnailFilename: row.step_thumb ? String(row.step_thumb) : row.first_thumb ? String(row.first_thumb) : null,
    }));
  }

  getProjectDetail(id: string): ProjectDetail | null {
    const project = this.getProject(id);
    if (!project) return null;
    const frames = this.listFrames(id);
    const steps = this.listSteps(id);
    return { project, frames, steps };
  }

  updateProject(
    id: string,
    patch: Partial<{
      title: string;
      summary: string;
      audience: string;
      language: string;
      status: ProjectStatus;
      progressPct: number;
      progressMessage: string;
      errorMessage: string | null;
      pipelineNotes: string[];
      videoFilename: string | null;
      durationSec: number;
      videoWidth: number;
      videoHeight: number;
      hasAudio: boolean;
      markers: MarkerInput[];
      prerequisites: string[];
      estimatedMinutes: number;
      transcriptText: string;
      transcriptSegments: TranscriptSegment[];
      faq: FaqItem[];
    }>,
  ): ProjectRecord | null {
    const current = this.getProject(id);
    if (!current) return null;

    const sets: string[] = [];
    const values: unknown[] = [];
    const push = (col: string, val: unknown) => {
      sets.push(`${col} = ?`);
      values.push(val);
    };

    if (patch.title !== undefined) push("title", patch.title.trim() || current.title);
    if (patch.summary !== undefined) push("summary", patch.summary);
    if (patch.audience !== undefined) push("audience", patch.audience);
    if (patch.language !== undefined) push("language", patch.language);
    if (patch.status !== undefined) push("status", patch.status);
    if (patch.progressPct !== undefined) push("progress_pct", Math.max(0, Math.min(100, Math.round(patch.progressPct))));
    if (patch.progressMessage !== undefined) push("progress_message", patch.progressMessage);
    if (patch.errorMessage !== undefined) push("error_message", patch.errorMessage);
    if (patch.pipelineNotes !== undefined) push("pipeline_notes_json", JSON.stringify(patch.pipelineNotes));
    if (patch.videoFilename !== undefined) push("video_filename", patch.videoFilename);
    if (patch.durationSec !== undefined) push("duration_sec", patch.durationSec);
    if (patch.videoWidth !== undefined) push("video_width", patch.videoWidth);
    if (patch.videoHeight !== undefined) push("video_height", patch.videoHeight);
    if (patch.hasAudio !== undefined) push("has_audio", patch.hasAudio ? 1 : 0);
    if (patch.markers !== undefined) push("markers_json", JSON.stringify(patch.markers));
    if (patch.prerequisites !== undefined) push("prerequisites_json", JSON.stringify(patch.prerequisites));
    if (patch.estimatedMinutes !== undefined) {
      push("estimated_minutes", Math.max(1, Math.min(240, Math.round(patch.estimatedMinutes))));
    }
    if (patch.transcriptText !== undefined) push("transcript_text", patch.transcriptText);
    if (patch.transcriptSegments !== undefined) push("transcript_segments_json", JSON.stringify(patch.transcriptSegments));
    if (patch.faq !== undefined) push("faq_json", JSON.stringify(patch.faq));

    push("updated_at", nowIso());
    values.push(id);

    this.db.query(`UPDATE projects SET ${sets.join(", ")} WHERE id = ?`).run(...(values as never[]));
    return this.getProject(id);
  }

  deleteProject(id: string): boolean {
    const info = this.db.query("DELETE FROM projects WHERE id = ?").run(id);
    if (info.changes > 0) {
      const dir = join(this.mediaDir, id);
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
      }
      return true;
    }
    return false;
  }

  addFrame(input: {
    projectId: string;
    filename: string;
    mimeType?: string;
    timestampSec: number;
    width?: number;
    height?: number;
    source: FrameRecord["source"];
    label?: string | null;
  }): FrameRecord {
    const id = makeId("frm");
    const ts = nowIso();
    this.db
      .query(
        `INSERT INTO frames (id, project_id, filename, mime_type, timestamp_sec, width, height, source, label, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.projectId,
        input.filename,
        input.mimeType ?? "image/png",
        input.timestampSec,
        input.width ?? 0,
        input.height ?? 0,
        input.source,
        input.label ?? null,
        ts,
      );
    return this.getFrame(id)!;
  }

  getFrame(frameId: string): FrameRecord | null {
    const row = this.db.query("SELECT * FROM frames WHERE id = ?").get(frameId) as Record<string, unknown> | null;
    return row ? this.mapFrame(row) : null;
  }

  listFrames(projectId: string): FrameRecord[] {
    const rows = this.db
      .query("SELECT * FROM frames WHERE project_id = ? ORDER BY timestamp_sec ASC, created_at ASC")
      .all(projectId) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapFrame(r));
  }

  clearFrames(projectId: string): void {
    this.db.query("DELETE FROM frames WHERE project_id = ?").run(projectId);
  }

  listSteps(projectId: string): StepRecord[] {
    const rows = this.db
      .query("SELECT * FROM steps WHERE project_id = ? ORDER BY step_number ASC, created_at ASC")
      .all(projectId) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapStep(r));
  }

  getStep(stepId: string): StepRecord | null {
    const row = this.db.query("SELECT * FROM steps WHERE id = ?").get(stepId) as Record<string, unknown> | null;
    return row ? this.mapStep(row) : null;
  }

  replaceSteps(projectId: string, drafts: GeneratedStepDraft[]): StepRecord[] {
    const ts = nowIso();
    const tx = this.db.transaction(() => {
      this.db.query("DELETE FROM steps WHERE project_id = ?").run(projectId);
      const insert = this.db.query(
        `INSERT INTO steps (
          id, project_id, step_number, title, timestamp_sec, frame_id,
          instruction, callout_type, callout_text, annotations_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      drafts.forEach((d, idx) => {
        insert.run(
          makeId("stp"),
          projectId,
          idx + 1,
          d.title.trim() || `Step ${idx + 1}`,
          d.timestampSec,
          d.frameId,
          d.instruction,
          d.calloutType,
          d.calloutText,
          JSON.stringify(sanitizeAnnotations(d.annotations)),
          ts,
          ts,
        );
      });
      this.db.query("UPDATE projects SET updated_at = ? WHERE id = ?").run(ts, projectId);
    });
    tx();
    return this.listSteps(projectId);
  }

  addStep(
    projectId: string,
    input: {
      title?: string;
      timestampSec?: number | null;
      frameId?: string | null;
      instruction?: string;
      calloutType?: CalloutType | null;
      calloutText?: string | null;
      annotations?: Annotation[];
    },
  ): StepRecord {
    const existing = this.listSteps(projectId);
    const stepNumber = existing.length + 1;
    const id = makeId("stp");
    const ts = nowIso();
    this.db
      .query(
        `INSERT INTO steps (
          id, project_id, step_number, title, timestamp_sec, frame_id,
          instruction, callout_type, callout_text, annotations_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        projectId,
        stepNumber,
        input.title?.trim() || `Step ${stepNumber}`,
        input.timestampSec ?? null,
        input.frameId ?? null,
        input.instruction ?? "",
        input.calloutType ?? null,
        input.calloutText ?? null,
        JSON.stringify(sanitizeAnnotations(input.annotations ?? [])),
        ts,
        ts,
      );
    this.db.query("UPDATE projects SET updated_at = ? WHERE id = ?").run(ts, projectId);
    return this.getStep(id)!;
  }

  updateStep(
    projectId: string,
    stepId: string,
    patch: Partial<{
      title: string;
      timestampSec: number | null;
      frameId: string | null;
      instruction: string;
      calloutType: CalloutType | null;
      calloutText: string | null;
      annotations: Annotation[];
    }>,
  ): StepRecord | null {
    const existing = this.getStep(stepId);
    if (!existing || existing.projectId !== projectId) return null;

    const sets: string[] = [];
    const values: unknown[] = [];
    const push = (col: string, val: unknown) => {
      sets.push(`${col} = ?`);
      values.push(val);
    };

    if (patch.title !== undefined) push("title", patch.title.trim() || existing.title);
    if (patch.timestampSec !== undefined) push("timestamp_sec", patch.timestampSec);
    if (patch.frameId !== undefined) push("frame_id", patch.frameId);
    if (patch.instruction !== undefined) push("instruction", patch.instruction);
    if (patch.calloutType !== undefined) push("callout_type", patch.calloutType);
    if (patch.calloutText !== undefined) push("callout_text", patch.calloutText);
    if (patch.annotations !== undefined) push("annotations_json", JSON.stringify(sanitizeAnnotations(patch.annotations)));

    const ts = nowIso();
    push("updated_at", ts);
    values.push(stepId, projectId);

    this.db.query(`UPDATE steps SET ${sets.join(", ")} WHERE id = ? AND project_id = ?`).run(...(values as never[]));
    this.db.query("UPDATE projects SET updated_at = ? WHERE id = ?").run(ts, projectId);
    return this.getStep(stepId);
  }

  deleteStep(projectId: string, stepId: string): boolean {
    const info = this.db.query("DELETE FROM steps WHERE id = ? AND project_id = ?").run(stepId, projectId);
    if (info.changes === 0) return false;
    this.renumberSteps(projectId);
    return true;
  }

  reorderSteps(projectId: string, orderedIds: string[]): StepRecord[] {
    const steps = this.listSteps(projectId);
    const byId = new Map(steps.map((s) => [s.id, s]));
    const nextOrder: string[] = [];
    for (const id of orderedIds) {
      if (byId.has(id) && !nextOrder.includes(id)) nextOrder.push(id);
    }
    for (const s of steps) {
      if (!nextOrder.includes(s.id)) nextOrder.push(s.id);
    }
    const ts = nowIso();
    const tx = this.db.transaction(() => {
      const stmt = this.db.query("UPDATE steps SET step_number = ?, updated_at = ? WHERE id = ? AND project_id = ?");
      nextOrder.forEach((id, idx) => stmt.run(idx + 1, ts, id, projectId));
      this.db.query("UPDATE projects SET updated_at = ? WHERE id = ?").run(ts, projectId);
    });
    tx();
    return this.listSteps(projectId);
  }

  private renumberSteps(projectId: string): void {
    const steps = this.listSteps(projectId);
    const ts = nowIso();
    const tx = this.db.transaction(() => {
      const stmt = this.db.query("UPDATE steps SET step_number = ?, updated_at = ? WHERE id = ?");
      steps.forEach((s, idx) => stmt.run(idx + 1, ts, s.id));
      this.db.query("UPDATE projects SET updated_at = ? WHERE id = ?").run(ts, projectId);
    });
    tx();
  }

  seedDemoIfEmpty(): ProjectRecord | null {
    const row = this.db.query("SELECT COUNT(*) as c FROM projects").get() as { c: number };
    if (row.c > 0) return null;

    const project = this.createProject({
      id: "sop_demo_guide",
      title: "Sample SOP · Publish & Verify a Local Workspace Release",
      summary:
        "A ready-to-edit demonstration tutorial generated with annotated screenshots, callout badges, and printable offline exports. Try editing any step, adding red callout boxes or numbered pins, or exporting standalone HTML & Markdown.",
      audience: "Engineers & Operators",
      language: "en",
      sourceKind: "demo",
      status: "ready",
    });

    const framesDir = this.projectFramesDir(project.id);
    const demoSpecs = [
      {
        filename: "demo-01.svg",
        timestampSec: 2,
        stepNum: 1,
        badge: "Capture Studio · Screen Recorder",
        title: "Record Screen & Mark Key Steps",
        subtitle: "Use Mark Step (M) during recording to lock exact keyframe timestamps",
        accent: "#0284c7",
        lines: [
          "$ Start Screen Capture  [1920x1080 · 30fps · Mic ON]",
          "  00:02  ● Marker #1 saved: Open workspace settings",
          "  00:14  ● Marker #2 saved: Run local verification check",
          "  00:29  ● Marker #3 saved: Review generated SOP & export",
        ],
        instruction:
          "Click **New Tutorial** in the top bar and choose **Record Screen**. Enable microphone capture if you want voice narration transcribed automatically. While demonstrating the workflow, press **Mark Step** whenever you reach an important screen so `ffmpeg` extracts that exact frame.",
        calloutType: "tip" as CalloutType,
        calloutText: "You can also drag-and-drop any local .mp4 / .mov / .webm recording or a folder of screenshots directly.",
        annotations: [
          { id: "ann_d1_1", kind: "box" as const, x: 0.07, y: 0.19, w: 0.86, h: 0.14, color: "#ef4444" },
          { id: "ann_d1_2", kind: "number" as const, x: 0.11, y: 0.25, num: 1, color: "#ef4444" },
        ],
      },
      {
        filename: "demo-02.svg",
        timestampSec: 14,
        stepNum: 2,
        badge: "Local Pipeline · ffmpeg + Speech + Vision",
        title: "Automatic Keyframe & Transcript Pipeline",
        subtitle: "Runs locally with ffmpeg scene detection and ai-space multimodal synthesis",
        accent: "#0ea5e9",
        lines: [
          "[probing]           duration=42.0s  1920x1080  audio=yes",
          "[extracting_frames] 3 user markers + 4 scene changes -> 7 PNGs",
          "[transcribing]      16kHz mono WAV -> /api/speech/transcribe (OK)",
          "[synthesizing]      7 screenshots + transcript -> structured SOP JSON",
        ],
        instruction:
          "Once recording stops or a video finishes uploading, the local server probes the video, extracts sharp PNG keyframes at your markers and visual scene transitions, transcribes spoken narration, and synthesizes a structured tutorial.",
        calloutType: "note" as CalloutType,
        calloutText: "Silent videos and offline environments work gracefully — frames are always extracted and organized into an editable SOP.",
        annotations: [
          { id: "ann_d2_1", kind: "arrow" as const, x1: 0.62, y1: 0.56, x2: 0.34, y2: 0.48, color: "#f59e0b" },
          { id: "ann_d2_2", kind: "number" as const, x: 0.64, y: 0.57, num: 2, color: "#f59e0b" },
        ],
      },
      {
        filename: "demo-03.svg",
        timestampSec: 26,
        stepNum: 3,
        badge: "Screenshot Annotator · Vector Overlays",
        title: "Highlight UI Targets with Callout Boxes & Pins",
        subtitle: "Draw crisp red boxes, numbered pins ①②③, and arrows without mutating originals",
        accent: "#ef4444",
        lines: [
          "Tool: [ Box ]  [ Number ①②③ ]  [ Arrow ↗ ]   Color: ● #ef4444",
          "• Annotations store normalized coordinates (0..1)",
          "• Overlaid live in the editor and preserved in HTML/PDF export",
          "• Use Grab Frame on the video player to swap any screenshot",
        ],
        instruction:
          "Click **Annotate** on any step card to open the built-in screenshot annotator. Draw red callout boxes around buttons, stamp numbered pins (`①`, `②`, `③`) in reading order, or point arrows at subtle settings. Click **AI Rewrite** if you want to tighten or localize a step's wording.",
        calloutType: "warning" as CalloutType,
        calloutText: "Always double-check sensitive tokens or private emails in screenshots before sharing exported guides externally.",
        annotations: [
          { id: "ann_d3_1", kind: "box" as const, x: 0.07, y: 0.79, w: 0.26, h: 0.1, color: "#ef4444" },
          { id: "ann_d3_2", kind: "arrow" as const, x1: 0.44, y1: 0.74, x2: 0.33, y2: 0.83, color: "#ef4444" },
        ],
      },
      {
        filename: "demo-04.svg",
        timestampSec: 38,
        stepNum: 4,
        badge: "Offline Distribution · HTML · PDF · Markdown",
        title: "Export Standalone HTML, Print PDF, or Copy Markdown",
        subtitle: "Self-contained single-file guides ready for wikis, onboarding, and offline sharing",
        accent: "#0d9488",
        lines: [
          "GET /api/projects/sop_demo_guide/export.html  -> 200 OK (single file)",
          "GET /api/projects/sop_demo_guide/export.md    -> 200 OK (clean GFM)",
          "@media print -> clean page breaks & sharp vector SVG annotations",
          "Copy Markdown -> ready to paste into GitHub, Notion, or Docs",
        ],
        instruction:
          "Open the **Export** menu in the top bar to download a standalone `.html` tutorial (with base64-embedded screenshots and vector annotations), print directly to PDF, or copy clean Markdown to your clipboard.",
        calloutType: "tip" as CalloutType,
        calloutText: "Standalone HTML exports require zero external assets or internet access — anyone can double-click and read them offline.",
        annotations: [
          { id: "ann_d4_1", kind: "number" as const, x: 0.18, y: 0.84, num: 1, color: "#10b981" },
        ],
      },
    ];

    const drafts: GeneratedStepDraft[] = [];
    for (const item of demoSpecs) {
      const svg = buildDemoSvg(item);
      writeFileSync(join(framesDir, item.filename), svg, "utf8");
      const frame = this.addFrame({
        projectId: project.id,
        filename: item.filename,
        mimeType: "image/svg+xml",
        timestampSec: item.timestampSec,
        width: 800,
        height: 480,
        source: "demo",
        label: item.title,
      });
      drafts.push({
        stepNumber: item.stepNum,
        title: item.title,
        timestampSec: item.timestampSec,
        frameId: frame.id,
        instruction: item.instruction,
        calloutType: item.calloutType,
        calloutText: item.calloutText,
        annotations: item.annotations,
      });
    }

    this.replaceSteps(project.id, drafts);
    this.updateProject(project.id, {
      status: "ready",
      progressPct: 100,
      progressMessage: "Ready",
      durationSec: 42,
      videoWidth: 800,
      videoHeight: 480,
      hasAudio: false,
      prerequisites: [
        "Local ffmpeg installed for video keyframe extraction",
        "Optional microphone for narrated walkthroughs",
        "Any modern browser to view or print exported HTML guides",
      ],
      estimatedMinutes: 4,
      transcriptText:
        "00:02 Start recording your screen and press Mark Step whenever you click a key button. 00:14 Screen SOP automatically runs local ffmpeg frame extraction and audio transcription. 00:26 Annotate screenshots with red boxes, numbered pins, or arrows. 00:38 Export a single-file HTML handbook or clean Markdown.",
      transcriptSegments: [
        { start: 2, end: 13, text: "Start recording your screen and press Mark Step whenever you click a key button." },
        { start: 14, end: 25, text: "Screen SOP automatically runs local ffmpeg frame extraction and audio transcription." },
        { start: 26, end: 37, text: "Annotate screenshots with red boxes, numbered pins, or arrows." },
        { start: 38, end: 42, text: "Export a single-file HTML handbook or clean Markdown." },
      ],
      faq: [
        {
          q: "What happens if my recording has no audio track?",
          a: "Transcription is skipped gracefully and AI synthesizes steps purely from your extracted screenshots and step markers.",
        },
        {
          q: "Can I replace a screenshot from a different moment in the video?",
          a: "Yes — open the Video & Transcript drawer, scrub to the exact second you want, and click Grab Frame to attach or add it.",
        },
      ],
    });

    return this.getProject(project.id);
  }
}
