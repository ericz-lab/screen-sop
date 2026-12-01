# Screen SOP

An [ai-space](https://github.com/ericz-lab/ai-space) app that turns screen recordings, local videos, or screenshot sequences into illustrated step-by-step tutorials and SOP handbooks.

## Features

- **Flexible capture & import**: Record your screen in-browser (with optional microphone audio and live `M` step markers), drop local `.mp4` / `.mov` / `.webm` / `.mkv` videos, or upload a batch of screenshots.
- **Local `ffmpeg` keyframe pipeline**: Automatically probes media, extracts sharp scene-change and marker keyframes, and lets you scrub the video to recapture any step at an exact timestamp.
- **Speech & Vision synthesis**: Transcribes audio via your Space's speech service and synthesizes structured steps, prerequisites, callouts, and FAQs using your Space's multimodal model (with automatic offline skeleton fallback).
- **Built-in screenshot annotator**: Draw red highlight boxes, numbered callout pins, and arrows directly on step screenshots.
- **Offline exports**: Export self-contained printable HTML tutorials (with embedded screenshots and annotation overlays) or clean Markdown.

## Install

Install from the ai-space App Store or via CLI:

```sh
space app install screen-sop
```

Requires `ffmpeg` and `ffprobe` on the machine for video processing.

## Privacy & Online Requirements

Screen recording, `ffmpeg` frame extraction, screenshot annotation, SOP editing, and HTML/Markdown exports run locally on your machine. Optional audio transcription and multimodal step synthesis send extracted audio and keyframe images to the speech and model services configured on your Space.

## Development

```sh
bun test
space app build screen-sop
```

## License

MIT
