export type ProjectStatus =
  | "draft"
  | "probing"
  | "extracting_frames"
  | "transcribing"
  | "synthesizing"
  | "ready"
  | "error";

export type SourceKind = "recording" | "video" | "screenshots" | "demo";

export type CalloutType = "tip" | "warning" | "note";

export type BoxAnnotation = {
  id: string;
  kind: "box";
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
};

export type NumberAnnotation = {
  id: string;
  kind: "number";
  x: number;
  y: number;
  num: number;
  color?: string;
};

export type ArrowAnnotation = {
  id: string;
  kind: "arrow";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
};

export type Annotation = BoxAnnotation | NumberAnnotation | ArrowAnnotation;

export type MarkerInput = {
  timestampSec: number;
  label?: string;
};

export type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
};

export type FaqItem = {
  q: string;
  a: string;
};

export type FrameRecord = {
  id: string;
  projectId: string;
  filename: string;
  mimeType: string;
  timestampSec: number;
  width: number;
  height: number;
  source: "marker" | "scene" | "interval" | "manual" | "upload" | "demo";
  label: string | null;
  createdAt: string;
};

export type StepRecord = {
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
  createdAt: string;
  updatedAt: string;
};

export type ProjectRecord = {
  id: string;
  title: string;
  summary: string;
  audience: string;
  language: string;
  sourceKind: SourceKind;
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
  createdAt: string;
  updatedAt: string;
};

export type ProjectSummary = ProjectRecord & {
  stepCount: number;
  frameCount: number;
  thumbnailFilename: string | null;
};

export type ProjectDetail = {
  project: ProjectRecord;
  frames: FrameRecord[];
  steps: StepRecord[];
};

export type VideoProbeInfo = {
  durationSec: number;
  width: number;
  height: number;
  hasAudio: boolean;
  codec: string | null;
};

export type GeneratedStepDraft = {
  stepNumber: number;
  title: string;
  timestampSec: number | null;
  frameId: string | null;
  instruction: string;
  calloutType: CalloutType | null;
  calloutText: string | null;
  annotations: Annotation[];
};

export type SopSynthesisOutput = {
  title: string;
  summary: string;
  prerequisites: string[];
  estimatedMinutes: number;
  steps: GeneratedStepDraft[];
  faq: FaqItem[];
  usedAi: boolean;
  note?: string;
};
