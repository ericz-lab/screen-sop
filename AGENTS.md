# Screen SOP (`screen-sop` / 录屏转图文)

An ai-space spec-2 app made inside ai-space. This directory is its source; what runs is the installed
package, made from it by `space app build screen-sop`.

## Structure

- `space.yaml` — spec-2 manifest (`version: 0.1.0`, `i18n.zh`, `widgets`, `backup: false`, `launch.idleTimeoutMs: 1800000`, `offline`). Raise nothing by hand: `space app build` bumps the patch version.
- `icon.svg` — custom 64×64 cyan-slate broadcast viewfinder + stepped SOP handbook icon.
- `server.ts` — Bun HTTP server (`127.0.0.1`, `PORT`, `idleTimeout: 255`, `development: false`), bundles `public/index.html` and serves `/healthz` + `/api/*`.
- `model.ts` — Space service wrappers: `ask(prompt, { tag, images, ... })` (`POST /api/model/run`) and `transcribeAudio(...)` (`POST /api/speech/transcribe`). Never names a model or speech provider.
- `src/types.ts` — shared types for projects, frames, steps, vector annotations, transcripts, and FAQs.
- `src/ffmpeg.ts` — local `ffmpeg` / `ffprobe` discovery, video probing, scene-change + marker + interval PNG keyframe extraction, single-second frame grabs, and 16kHz mono audio extraction.
- `src/store.ts` — `bun:sqlite` persistence under `SPACE_APP_DATA_DIR/screen-sop.db` and media files under `SPACE_APP_DATA_DIR/media/<projectId>/`, plus first-boot demo SOP seeding.
- `src/sop-ai.ts` — multimodal Vision SOP prompt builder, JSON response parser, offline skeleton SOP fallback, and single-step AI rewrite (`tag: "sop"` / `tag: "rewrite"`).
- `src/pipeline.ts` — non-blocking background pipeline (`probing` → `extracting_frames` → `transcribing` → `synthesizing` → `ready` / `error`) with graceful skips for silent videos or offline environments.
- `src/export.ts` — standalone offline HTML export (embedded base64 images, vector SVG annotation overlays, `@media print` PDF rules) and clean Markdown export.
- `src/app-server.ts` — HTTP API routes (`/healthz`, `/api/widget`, `/api/capabilities`, `/api/projects*`, Range video streaming, frame serving, exports).
- `public/` — full-bleed technical handbook UI (`index.html`, `style.css`, `app.ts`): browser screen recorder with live `Mark Step (M)`, local video drag-and-drop, screenshot sequence upload, filmstrip keyframe scrubber, vertical timeline spine SOP editor, built-in vector screenshot annotator (box / numbered pins / arrow + annotated PNG download), and AI step rewrite.
- `test/screen-sop.test.ts` — `bun:test` suite covering SQLite CRUD, real `ffmpeg` video synthesis/probing/frame extraction, AI JSON parsing + fallback, HTML/Markdown exports with SVG overlays, and HTTP API routes.

## Verification

Run unit & integration tests (includes real local `ffmpeg` frame extraction):

```sh
bun test
```

## Rules

Bun and its built-in APIs only (`Bun.serve`, `bun:sqlite`, `Bun.file`, `Bun.spawn`, `fetch`, `node:fs`, `node:path`), no `node_modules`; keep data under `SPACE_APP_DATA_DIR`. After a change, run `space app build screen-sop` and open the app to check it.

Keep what the template already enforces:

- **Usage.** `public/index.html` loads `/_space/usage.js`, so the panel shows the app's time in use. Keep the line in every page.
- **Fix this.** `public/index.html` loads `/_space/feedback.js`, the space's Fix this (随手改) button. Keep it in every page.
- **Models & Speech.** Call models and speech through `model.ts` with clear tags (`sop`, `rewrite`, `transcribe`). Never name a model or speech provider.
- **Timeouts.** `server.ts` sets `idleTimeout: 255` and `model.ts` sets `timeout: false` on fetch.
- **Phone width.** `style.css` prevents horizontal overflow at 375 px and 1440 px in both languages and both themes.
- **Full-bleed.** The page fills the window edge to edge on desktop and mobile with 1px border dividers and no outer frame around the app.
- **Chinese and English.** Every visible string goes through `MESSAGES` / `t()` in `public/app.ts` and `data-i18n` in `public/index.html`; keep the `中 / EN` toggle and `space.yaml` `i18n.zh`.
- **Theme.** Keep the `system → light → dark` cycle button, `<head>` pre-paint script, and dark CSS tokens written twice (`@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`).
- **System bar.** Inside ai-space the page's header folds away and the panel's one bar stands over it.
  Every control in the header the person needs carries `data-space-item` (`="main"` for the main
  action, `="back"` for the way out of what is open), or it cannot be reached there; the logo, the name,
  中 / EN and the theme button do not. Keep the `bar.js` line in `<head>` and the `space-bar` listener in
  `app.ts` (docs/app-spec.md#the-system-bar in ai-space). What sits under the header reads its
  height from `--bar` in `style.css`, which is 0 there.
- **Portable paths.** Use `import.meta.dir`, never `new URL(..., import.meta.url).pathname`.
- **No fixed hosts.** Use relative URLs in the page and `SPACE_API_URL` on the server.
