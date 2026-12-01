// Ask the Space's model and speech services (docs/model.md and docs/speech.md in ai-space).
// No model or speech provider is named: the Space picks them for this app and `tag`,
// so the operator can change them from the panel without touching the app.

export type ModelImageInput = { data: string };

export type AskOptions = {
  tag?: string;
  system?: string;
  timeoutMs?: number;
  thinking?: number;
  images?: ModelImageInput[];
};

export type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
};

export type TranscribeResult = {
  text: string;
  language?: string;
  segments: TranscriptSegment[];
  provider?: string;
};

export function hasSpaceApi(): boolean {
  return Boolean(process.env.SPACE_API_URL && process.env.SPACE_APP_TOKEN);
}

export async function ask(prompt: string, opts: AskOptions = {}): Promise<string> {
  const base = process.env.SPACE_API_URL;
  const token = process.env.SPACE_APP_TOKEN;
  if (!base || !token) {
    throw new Error("SPACE_API_URL and SPACE_APP_TOKEN are missing: run the app inside ai-space");
  }
  const body: Record<string, unknown> = { prompt };
  if (opts.tag) body.tag = opts.tag;
  if (opts.system) body.system = opts.system;
  if (typeof opts.timeoutMs === "number") body.timeoutMs = opts.timeoutMs;
  if (typeof opts.thinking === "number") body.thinking = opts.thinking;
  if (opts.images && opts.images.length > 0) body.images = opts.images.slice(0, 8);

  const res = await fetch(new URL("/api/model/run", base), {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    // Bun's fetch drops a connection idle for 5 minutes; a model call sends nothing until it answers.
    timeout: false,
  } as RequestInit);

  const data = (await res.json().catch(() => null)) as { ok?: boolean; text?: string; error?: string } | null;
  if (!res.ok || !data?.ok || typeof data.text !== "string") {
    throw new Error(data?.error ?? `model call failed (${res.status})`);
  }
  return data.text;
}

export async function transcribeAudio(
  audioBytes: Uint8Array,
  filename: string,
  opts: { language?: string; context?: string; tag?: string } = {},
): Promise<TranscribeResult> {
  const base = process.env.SPACE_API_URL;
  const token = process.env.SPACE_APP_TOKEN;
  if (!base || !token) {
    throw new Error("SPACE_API_URL and SPACE_APP_TOKEN are missing: speech service unavailable");
  }

  const form = new FormData();
  const mime = filename.endsWith(".mp3") ? "audio/mpeg" : "audio/wav";
  form.append("file", new Blob([audioBytes], { type: mime }), filename);
  form.append("tag", opts.tag ?? "transcribe");
  if (opts.language) form.append("language", opts.language);
  if (opts.context) form.append("context", opts.context.slice(0, 300));

  const res = await fetch(new URL("/api/speech/transcribe", base), {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: form,
    timeout: false,
  } as RequestInit);

  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    text?: string;
    language?: string;
    segments?: Array<{ start?: number; end?: number; text?: string }>;
    provider?: string;
    error?: string;
  } | null;

  if (!res.ok || !data?.ok || typeof data.text !== "string") {
    throw new Error(data?.error ?? `speech transcribe failed (${res.status})`);
  }

  const segments: TranscriptSegment[] = Array.isArray(data.segments)
    ? data.segments
        .filter((s) => typeof s?.text === "string" && s.text.trim().length > 0)
        .map((s) => ({
          start: Number.isFinite(Number(s.start)) ? Number(s.start) : 0,
          end: Number.isFinite(Number(s.end)) ? Number(s.end) : 0,
          text: String(s.text).trim(),
        }))
    : [];

  return {
    text: data.text.trim(),
    language: data.language,
    segments,
    provider: data.provider,
  };
}
