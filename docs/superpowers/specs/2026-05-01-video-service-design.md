# Video Service Design

## Overview

Refactor the video editing codebase to:
1. Separate visual effects into independent layers per theme folder
2. Expose video rendering as a service with three endpoint types (sync, async, SSE)

---

## Architecture

### Directory Structure

```
server/
├── main.js                          # Express app — registers routes
├── render.js                        # unchanged standalone script
├── routes/
│   └── video.js                     # 3 video endpoints
├── services/
│   └── videoService.js              # rendering logic + in-memory job store
├── public/
│   └── videos/                      # generated videos (served statically)
└── video_editor/
    ├── index.tsx                     # registerRoot (unchanged)
    ├── Root.tsx                      # registers all theme compositions
    └── themes/
        └── CafeVideo/
            ├── Video.tsx             # compositor — imports and positions effects
            └── effects/
                ├── Steam.tsx         # animated steam rising from cup
                ├── Particles.tsx     # floating particles
                ├── Hearts.tsx        # animated SVG hearts
                ├── Overlay.tsx       # cinematic gradient overlay
                └── TextLayer.tsx     # text with spring animation
```

---

## Components

### `videoService.js`

Single responsibility: Remotion bundling, rendering, and job lifecycle.

**Exports:**

- `renderVideo(text, outputPath, onProgress?) → Promise<string>` — bundles and renders; optional `onProgress(percent: number)` callback driven by Remotion's `onProgress({ progress })` (0–1 scaled to 0–100)
- `createJob(text) → { jobId, status }` — generates a UUID job ID, stores in `Map`, fires `renderVideo` in background
- `getJob(jobId) → { jobId, status, url?, error? }` — reads from `Map`

**Job states:** `pending` → `rendering` → `done` | `error`

**Job store:** `Map<string, Job>` in-memory. Sufficient for current scale; replaceable with Redis/Bull without changing `renderVideo`.

**Output path:** `public/videos/<jobId>.mp4` — deterministic, recoverable by jobId.

### `routes/video.js`

Three endpoints, all accepting `{ text: string }` in the request body.

### `video_editor/themes/CafeVideo/Video.tsx`

The compositor. Calls `useCurrentFrame()` and `useVideoConfig()` once — calculates `scale` and `lightPulse` — then passes primitive values down to effect components.

### Effect components

Pure components — no Remotion hooks, only props.

| File | Props | Responsibility |
|------|-------|----------------|
| `Steam.tsx` | `{ frame, durationInFrames }` | 8 blurred rising columns |
| `Particles.tsx` | `{ frame }` | 20 floating dots with random positions |
| `Hearts.tsx` | `{ frame, durationInFrames }` | 3 SVG hearts with draw animation |
| `Overlay.tsx` | none | static cinematic gradient |
| `TextLayer.tsx` | `{ text, frame }` | spring-animated verse text |

---

## Data Flow

### Sync endpoint

```
POST /api/video/sync  { text }
  → videoService.renderVideo(text, outputPath)
  → await renderMedia(...)
  → 200 { url: "/videos/<jobId>.mp4", filename }
```

### Async endpoint

```
POST /api/video/async  { text }
  → videoService.createJob(text)          # fires render in background
  → 202 { jobId, status: "pending" }

GET /api/video/job/:jobId
  → videoService.getJob(jobId)
  → 200 { jobId, status, url?, error? }
```

### SSE endpoint

```
POST /api/video/stream  { text }
  → sets SSE headers (text/event-stream)
  → videoService.renderVideo(text, outputPath, onProgress)
      onProgress(percent) → sends: data: {"event":"progress","percent":42}
  → on start  → sends: data: {"event":"start","jobId":"..."}
  → on done   → sends: data: {"event":"done","url":"/videos/....mp4"}
  → on error  → sends: data: {"event":"error","message":"..."}
  → closes connection
```

Remotion's `renderMedia` exposes an `onProgress` callback `({ progress })` where `progress` is 0–1. This drives both SSE events and async job status updates.

---

## Static File Serving

`main.js` adds:
```js
app.use("/videos", express.static(path.join("public", "videos")));
```

Videos persist on disk and are accessible at `/videos/<jobId>.mp4` indefinitely.

---

## Error Handling

- `renderVideo` throws on Remotion failure — callers catch and set job status to `error`
- Sync endpoint returns `500 { error: message }`
- Async job stores `error` message in job record; `GET /job/:id` returns `{ status: "error", error }`
- SSE sends `{"event":"error","message":"..."}` then closes the stream
- Missing `text` in request body returns `400 { error: "text is required" }`

---

## `Root.tsx` update

Imports `Video` from the new theme path:
```ts
import { Video } from "./themes/CafeVideo/Video";
```
Composition ID and config unchanged (`CafeVideo`, 1080×1920, 30fps).

---

## Out of scope

- Authentication/authorization on video endpoints
- Video deduplication (same text → same video)
- Job persistence across server restarts
- Multiple concurrent renders (concurrency stays at 1)
- Other themes beyond `CafeVideo`
