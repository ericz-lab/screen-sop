import { existsSync } from "node:fs";
import { join } from "node:path";
import { hasSpaceApi, transcribeAudio } from "../model.ts";
import { extractAudioForAsr, extractKeyframes, probeVideo } from "./ffmpeg.ts";
import { synthesizeSop } from "./sop-ai.ts";
import type { SopStore } from "./store.ts";
import type { TranscriptSegment } from "./types.ts";

const activeJobs = new Set<string>();

export function isProjectProcessing(projectId: string): boolean {
  return activeJobs.has(projectId);
}

export function startVideoPipeline(store: SopStore, projectId: string): void {
  if (activeJobs.has(projectId)) return;
  activeJobs.add(projectId);
  void runVideoPipeline(store, projectId).finally(() => {
    activeJobs.delete(projectId);
  });
}

export function startScreenshotsPipeline(store: SopStore, projectId: string): void {
  if (activeJobs.has(projectId)) return;
  activeJobs.add(projectId);
  void runScreenshotsPipeline(store, projectId).finally(() => {
    activeJobs.delete(projectId);
  });
}

export function startRegeneratePipeline(store: SopStore, projectId: string): void {
  if (activeJobs.has(projectId)) return;
  activeJobs.add(projectId);
  void runSynthesisStage(store, projectId, []).finally(() => {
    activeJobs.delete(projectId);
  });
}

export async function runVideoPipeline(store: SopStore, projectId: string): Promise<void> {
  const project = store.getProject(projectId);
  if (!project || !project.videoFilename) {
    store.updateProject(projectId, {
      status: "error",
      errorMessage: "Video file not found for project.",
      progressMessage: "Failed",
    });
    return;
  }

  const mediaDir = store.projectMediaDir(projectId);
  const framesDir = store.projectFramesDir(projectId);
  const videoPath = join(mediaDir, project.videoFilename);
  const notes: string[] = [];

  if (!existsSync(videoPath)) {
    store.updateProject(projectId, {
      status: "error",
      errorMessage: "Uploaded video file is missing on disk.",
      progressMessage: "Failed",
    });
    return;
  }

  try {
    // 1. Probe
    store.updateProject(projectId, {
      status: "probing",
      progressPct: 12,
      progressMessage: "Inspecting video stream and audio track…",
      errorMessage: null,
      pipelineNotes: [],
    });
    const probe = await probeVideo(videoPath);
    store.updateProject(projectId, {
      durationSec: probe.durationSec,
      videoWidth: probe.width,
      videoHeight: probe.height,
      hasAudio: probe.hasAudio,
      progressPct: 24,
    });

    // 2. Extract keyframes
    store.updateProject(projectId, {
      status: "extracting_frames",
      progressPct: 35,
      progressMessage: "Extracting sharp PNG keyframes…",
    });
    const extracted = await extractKeyframes(videoPath, framesDir, {
      durationSec: probe.durationSec,
      markers: project.markers,
      minFrames: 4,
      maxFrames: 12,
    });

    store.clearFrames(projectId);
    for (const f of extracted) {
      store.addFrame({
        projectId,
        filename: f.filename,
        mimeType: "image/png",
        timestampSec: f.timestampSec,
        width: f.width || probe.width,
        height: f.height || probe.height,
        source: f.source,
        label: f.label,
      });
    }

    // 3. Transcribe audio (graceful skip when silent or speech service unavailable)
    let transcriptText = "";
    let transcriptSegments: TranscriptSegment[] = [];

    if (!probe.hasAudio) {
      notes.push("No audio track detected in video — skipped speech transcription.");
    } else if (!hasSpaceApi()) {
      notes.push("Speech transcription skipped (SPACE_API_URL / SPACE_APP_TOKEN not configured).");
    } else {
      store.updateProject(projectId, {
        status: "transcribing",
        progressPct: 62,
        progressMessage: "Transcribing narration audio…",
      });
      try {
        const audio = await extractAudioForAsr(videoPath, mediaDir);
        const asr = await transcribeAudio(audio.bytes, audio.filename, {
          language: project.language === "zh" || project.language === "en" ? project.language : undefined,
          context: project.title,
          tag: "transcribe",
        });
        transcriptText = asr.text;
        transcriptSegments = asr.segments;
        if (!transcriptText) {
          notes.push("Audio track contained no recognizable speech — synthesized from visual keyframes.");
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        notes.push(`Audio transcription unavailable (${msg}) — continued with visual keyframes.`);
      }
    }

    store.updateProject(projectId, {
      transcriptText,
      transcriptSegments,
      pipelineNotes: notes,
    });

    // 4. Synthesize SOP
    await runSynthesisStage(store, projectId, notes);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    store.updateProject(projectId, {
      status: "error",
      errorMessage: msg,
      progressMessage: "Processing failed",
      pipelineNotes: notes,
    });
  }
}

export async function runScreenshotsPipeline(store: SopStore, projectId: string): Promise<void> {
  const frames = store.listFrames(projectId);
  if (frames.length === 0) {
    store.updateProject(projectId, {
      status: "error",
      errorMessage: "No screenshots were uploaded.",
      progressMessage: "Failed",
    });
    return;
  }
  await runSynthesisStage(store, projectId, ["Generated from uploaded screenshot sequence."]);
}

async function runSynthesisStage(store: SopStore, projectId: string, baseNotes: string[]): Promise<void> {
  const project = store.getProject(projectId);
  if (!project) return;

  const frames = store.listFrames(projectId);
  const framesDir = store.projectFramesDir(projectId);
  const notes = [...baseNotes];

  store.updateProject(projectId, {
    status: "synthesizing",
    progressPct: 82,
    progressMessage: "Synthesizing illustrated steps with vision model…",
    errorMessage: null,
  });

  try {
    const sop = await synthesizeSop({
      project,
      frames,
      framesDir,
      transcriptText: project.transcriptText,
      transcriptSegments: project.transcriptSegments,
    });
    if (sop.note) notes.push(sop.note);

    store.replaceSteps(projectId, sop.steps);
    store.updateProject(projectId, {
      title: sop.title,
      summary: sop.summary,
      prerequisites: sop.prerequisites,
      estimatedMinutes: sop.estimatedMinutes,
      faq: sop.faq,
      pipelineNotes: notes,
      status: "ready",
      progressPct: 100,
      progressMessage: "Ready",
      errorMessage: null,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    store.updateProject(projectId, {
      status: "error",
      errorMessage: msg,
      progressMessage: "Synthesis failed",
      pipelineNotes: notes,
    });
  }
}
