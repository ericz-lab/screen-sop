import { existsSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { MarkerInput, VideoProbeInfo } from "./types.ts";

const FALLBACK_DIRS = ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];

export function findBinary(name: "ffmpeg" | "ffprobe"): string | null {
  const fromPath = Bun.which(name);
  if (fromPath) return fromPath;
  for (const dir of FALLBACK_DIRS) {
    const candidate = join(dir, name);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

export function getMediaCapabilities(): { ffmpeg: string | null; ffprobe: string | null; ready: boolean } {
  const ffmpeg = findBinary("ffmpeg");
  const ffprobe = findBinary("ffprobe");
  return { ffmpeg, ffprobe, ready: Boolean(ffmpeg && ffprobe) };
}

async function runProcess(
  args: string[],
  timeoutMs = 180_000,
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const proc = Bun.spawn(args, {
    stdout: "pipe",
    stderr: "pipe",
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try {
      proc.kill();
    } catch {
      /* ignore */
    }
  }, timeoutMs);

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  clearTimeout(timer);
  if (timedOut) {
    throw new Error(`Process timed out after ${timeoutMs}ms: ${args[0]}`);
  }
  return { exitCode, stdout, stderr };
}

export async function probeVideo(videoPath: string): Promise<VideoProbeInfo> {
  const ffprobe = findBinary("ffprobe");
  if (!ffprobe) {
    throw new Error("ffprobe not found on this machine. Install ffmpeg to process videos.");
  }

  const res = await runProcess([
    ffprobe,
    "-v",
    "error",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    videoPath,
  ]);
  if (res.exitCode !== 0) {
    throw new Error(`ffprobe failed: ${res.stderr.trim() || `exit ${res.exitCode}`}`);
  }

  const parsed = JSON.parse(res.stdout) as {
    format?: { duration?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      duration?: string;
    }>;
  };

  const streams = parsed.streams ?? [];
  const videoStream = streams.find((s) => s.codec_type === "video");
  const audioStream = streams.find((s) => s.codec_type === "audio");

  let durationSec = Number(parsed.format?.duration);
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    durationSec = Number(videoStream?.duration);
  }
  if (!Number.isFinite(durationSec) || durationSec < 0) {
    durationSec = 0;
  }

  return {
    durationSec: Math.round(durationSec * 100) / 100,
    width: Number(videoStream?.width) || 0,
    height: Number(videoStream?.height) || 0,
    hasAudio: Boolean(audioStream),
    codec: videoStream?.codec_name ?? null,
  };
}

export async function extractFrameAt(
  videoPath: string,
  timestampSec: number,
  outPngPath: string,
): Promise<{ width: number; height: number; sizeBytes: number }> {
  const ffmpeg = findBinary("ffmpeg");
  if (!ffmpeg) {
    throw new Error("ffmpeg not found on this machine.");
  }

  const safeTs = Math.max(0, Number.isFinite(timestampSec) ? timestampSec : 0);
  const tsStr = safeTs.toFixed(3);

  // Fast input seek first; fall back to accurate output seek if near EOF produces no frame.
  let res = await runProcess([
    ffmpeg,
    "-y",
    "-v",
    "error",
    "-ss",
    tsStr,
    "-i",
    videoPath,
    "-frames:v",
    "1",
    "-vf",
    "scale='min(1600,iw)':-2",
    outPngPath,
  ]);

  if (res.exitCode !== 0 || !existsSync(outPngPath) || statSync(outPngPath).size === 0) {
    const fallbackTs = Math.max(0, safeTs - 0.15).toFixed(3);
    res = await runProcess([
      ffmpeg,
      "-y",
      "-v",
      "error",
      "-i",
      videoPath,
      "-ss",
      fallbackTs,
      "-frames:v",
      "1",
      "-vf",
      "scale='min(1600,iw)':-2",
      outPngPath,
    ]);
  }

  if (res.exitCode !== 0 || !existsSync(outPngPath) || statSync(outPngPath).size === 0) {
    throw new Error(`ffmpeg frame extraction failed at ${tsStr}s: ${res.stderr.trim() || `exit ${res.exitCode}`}`);
  }

  const sizeBytes = statSync(outPngPath).size;
  const dims = readPngDimensions(await Bun.file(outPngPath).bytes());
  return { width: dims.width, height: dims.height, sizeBytes };
}

export function readPngDimensions(bytes: Uint8Array): { width: number; height: number } {
  // PNG IHDR chunk starts at byte 16 (width: 4 bytes BE, height: 4 bytes BE)
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return {
      width: view.getUint32(16, false),
      height: view.getUint32(20, false),
    };
  }
  return { width: 0, height: 0 };
}

export async function detectSceneTimestamps(
  videoPath: string,
  threshold = 0.16,
  maxScanDurationSec = 900,
): Promise<number[]> {
  const ffmpeg = findBinary("ffmpeg");
  if (!ffmpeg) return [];

  const args = [
    ffmpeg,
    "-v",
    "info",
    "-i",
    videoPath,
    "-t",
    String(maxScanDurationSec),
    "-vf",
    `select='gt(scene,${threshold})',showinfo`,
    "-vsync",
    "vfr",
    "-f",
    "null",
    "-",
  ];

  const res = await runProcess(args, 120_000);
  const timestamps: number[] = [];
  const regex = /pts_time:([0-9]+(?:\.[0-9]+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(res.stderr)) !== null) {
    const t = Number(m[1]);
    if (Number.isFinite(t) && t >= 0) {
      timestamps.push(Math.round(t * 100) / 100);
    }
  }
  return timestamps;
}

export type PlannedFrame = {
  timestampSec: number;
  source: "marker" | "scene" | "interval";
  label: string | null;
};

/**
 * Select 4–12 non-duplicate timestamps combining user markers (highest priority),
 * detected visual scene changes, and evenly spaced fallback points.
 */
export function planKeyframeTimestamps(opts: {
  durationSec: number;
  markers?: MarkerInput[];
  sceneTimestamps?: number[];
  minFrames?: number;
  maxFrames?: number;
}): PlannedFrame[] {
  const duration = Math.max(0, opts.durationSec);
  const maxFrames = Math.max(1, opts.maxFrames ?? 12);
  const minFrames = Math.min(maxFrames, opts.minFrames ?? 4);

  if (duration <= 0.1) {
    return [{ timestampSec: 0, source: "interval", label: null }];
  }

  const clampTs = (t: number) => Math.max(0, Math.min(Math.max(0, duration - 0.08), Math.round(t * 100) / 100));
  const minGap = Math.max(0.35, Math.min(1.5, duration / (maxFrames * 1.4)));

  const chosen: PlannedFrame[] = [];
  const isNearExisting = (t: number, gap: number) => chosen.some((c) => Math.abs(c.timestampSec - t) < gap);

  // 1. User markers always take top priority.
  const sortedMarkers = [...(opts.markers ?? [])]
    .filter((m) => Number.isFinite(m.timestampSec) && m.timestampSec >= 0)
    .sort((a, b) => a.timestampSec - b.timestampSec);

  for (const m of sortedMarkers) {
    if (chosen.length >= maxFrames) break;
    const ts = clampTs(m.timestampSec);
    if (!isNearExisting(ts, 0.25)) {
      chosen.push({
        timestampSec: ts,
        source: "marker",
        label: m.label?.trim() || null,
      });
    }
  }

  // 2. Scene change timestamps fill visual transitions.
  const scenes = [...(opts.sceneTimestamps ?? [])]
    .filter((t) => Number.isFinite(t) && t >= 0 && t <= duration)
    .sort((a, b) => a - b);

  const sceneRoom = Math.max(0, maxFrames - chosen.length);
  if (scenes.length > 0 && sceneRoom > 0) {
    // Subsample evenly if there are too many scene hits.
    const step = scenes.length > sceneRoom ? scenes.length / sceneRoom : 1;
    for (let i = 0; i < scenes.length && chosen.length < maxFrames; i += step) {
      const ts = clampTs(scenes[Math.floor(i)]!);
      if (!isNearExisting(ts, minGap)) {
        chosen.push({ timestampSec: ts, source: "scene", label: null });
      }
    }
  }

  // 3. Evenly spaced fallback so every video yields at least minFrames (typically 4–8).
  const targetCount = duration < 1.2 ? Math.min(minFrames, 4) : Math.max(minFrames, Math.min(8, Math.ceil(duration / 8)));
  const desired = Math.min(maxFrames, Math.max(minFrames, targetCount));

  if (chosen.length < desired) {
    const slots = desired;
    for (let i = 0; i < slots && chosen.length < desired; i++) {
      const ratio = slots === 1 ? 0.5 : (i + 0.5) / slots;
      const ts = clampTs(duration * ratio);
      if (!isNearExisting(ts, Math.min(minGap, duration / (slots * 2.2)))) {
        chosen.push({ timestampSec: ts, source: "interval", label: null });
      }
    }
  }

  // Guarantee at least one frame if everything was filtered
  if (chosen.length === 0) {
    chosen.push({ timestampSec: clampTs(duration * 0.1), source: "interval", label: null });
  }

  chosen.sort((a, b) => a.timestampSec - b.timestampSec);
  return chosen.slice(0, maxFrames);
}

export type ExtractedFrameFile = {
  filename: string;
  timestampSec: number;
  width: number;
  height: number;
  source: "marker" | "scene" | "interval";
  label: string | null;
};

export async function extractKeyframes(
  videoPath: string,
  outDir: string,
  opts: {
    durationSec: number;
    markers?: MarkerInput[];
    minFrames?: number;
    maxFrames?: number;
    sceneThreshold?: number;
  },
): Promise<ExtractedFrameFile[]> {
  mkdirSync(outDir, { recursive: true });
  let sceneTimestamps: number[] = [];
  try {
    sceneTimestamps = await detectSceneTimestamps(videoPath, opts.sceneThreshold ?? 0.16);
  } catch {
    sceneTimestamps = [];
  }

  const planned = planKeyframeTimestamps({
    durationSec: opts.durationSec,
    markers: opts.markers,
    sceneTimestamps,
    minFrames: opts.minFrames ?? 4,
    maxFrames: opts.maxFrames ?? 12,
  });

  const results: ExtractedFrameFile[] = [];
  for (let i = 0; i < planned.length; i++) {
    const item = planned[i]!;
    const filename = `frame-${String(i + 1).padStart(3, "0")}.png`;
    const outPath = join(outDir, filename);
    try {
      const info = await extractFrameAt(videoPath, item.timestampSec, outPath);
      results.push({
        filename,
        timestampSec: item.timestampSec,
        width: info.width,
        height: info.height,
        source: item.source,
        label: item.label,
      });
    } catch {
      // Skip unreadable edge frame and continue extracting others
    }
  }

  if (results.length === 0) {
    const filename = "frame-001.png";
    const info = await extractFrameAt(videoPath, 0, join(outDir, filename));
    results.push({
      filename,
      timestampSec: 0,
      width: info.width,
      height: info.height,
      source: "interval",
      label: null,
    });
  }

  return results;
}

export async function extractAudioForAsr(
  videoPath: string,
  outDir: string,
): Promise<{ path: string; filename: string; bytes: Uint8Array }> {
  const ffmpeg = findBinary("ffmpeg");
  if (!ffmpeg) {
    throw new Error("ffmpeg not found on this machine.");
  }
  mkdirSync(outDir, { recursive: true });
  const wavFilename = "audio.wav";
  const wavPath = join(outDir, wavFilename);

  const res = await runProcess([
    ffmpeg,
    "-y",
    "-v",
    "error",
    "-i",
    videoPath,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "16000",
    "-c:a",
    "pcm_s16le",
    wavPath,
  ]);
  if (res.exitCode !== 0 || !existsSync(wavPath) || statSync(wavPath).size < 100) {
    throw new Error(`ffmpeg audio extraction failed: ${res.stderr.trim() || `exit ${res.exitCode}`}`);
  }

  // /api/speech/transcribe enforces a 25 MB limit; if WAV is >23 MB, transcode to compact 48kbps MP3
  const MAX_BYTES = 23 * 1024 * 1024;
  if (statSync(wavPath).size > MAX_BYTES) {
    const mp3Filename = "audio.mp3";
    const mp3Path = join(outDir, mp3Filename);
    const mp3Res = await runProcess([
      ffmpeg,
      "-y",
      "-v",
      "error",
      "-i",
      wavPath,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "48k",
      mp3Path,
    ]);
    if (mp3Res.exitCode === 0 && existsSync(mp3Path) && statSync(mp3Path).size > 0) {
      const bytes = await Bun.file(mp3Path).bytes();
      return { path: mp3Path, filename: mp3Filename, bytes };
    }
  }

  const bytes = await Bun.file(wavPath).bytes();
  return { path: wavPath, filename: wavFilename, bytes };
}
