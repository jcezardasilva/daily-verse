# Video Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate CafeVideo effects into independent layers and expose video rendering as a service via three API endpoints (sync, async, SSE).

**Architecture:** `videoService.js` owns all Remotion rendering logic and the in-memory job store. `routes/video.js` wires three endpoints that delegate to the service. React effect components under `themes/CafeVideo/effects/` are pure components receiving only primitive props; `themes/CafeVideo/Video.tsx` is the sole compositor that calls Remotion hooks.

**Tech Stack:** Node.js ESM, Express, Remotion 4, React 19, Vitest, Supertest

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `server/video_editor/themes/CafeVideo/effects/Overlay.tsx` | Cinematic gradient overlay (static) |
| Create | `server/video_editor/themes/CafeVideo/effects/Steam.tsx` | 8 animated steam columns |
| Create | `server/video_editor/themes/CafeVideo/effects/Particles.tsx` | 20 floating particles |
| Create | `server/video_editor/themes/CafeVideo/effects/Hearts.tsx` | 3 SVG hearts with draw animation |
| Create | `server/video_editor/themes/CafeVideo/effects/TextLayer.tsx` | Spring-animated verse text |
| Create | `server/video_editor/themes/CafeVideo/Video.tsx` | Compositor — calls hooks, renders effects |
| Modify | `server/video_editor/Root.tsx` | Update import to new theme path |
| Create | `server/services/videoService.js` | renderVideo, createJob, getJob |
| Create | `server/routes/video.js` | POST /sync, POST /async, GET /job/:id, POST /stream |
| Modify | `server/main.js` | Register video routes + /videos static serving |
| Create | `server/public/videos/.gitkeep` | Ensure videos directory exists in git |
| Modify | `server/package.json` | Add vitest + supertest dev dependencies |
| Create | `server/vitest.config.js` | Vitest config for Node ESM |
| Create | `server/tests/videoService.test.js` | Unit tests for service layer |
| Create | `server/tests/videoRoutes.test.js` | Integration tests for routes |

---

## Task 1: Install test dependencies

**Files:**
- Modify: `server/package.json`
- Create: `server/vitest.config.js`

- [ ] **Step 1: Add dev dependencies**

In `server/`, run:

```bash
npm install --save-dev vitest supertest
```

- [ ] **Step 2: Add test script to `server/package.json`**

```json
{
  "scripts": {
    "start": "node main.js",
    "test": "vitest run"
  }
}
```

- [ ] **Step 3: Create `server/vitest.config.js`**

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
  },
});
```

- [ ] **Step 4: Verify vitest runs (no tests yet)**

```bash
cd server && npm test
```

Expected output: `No test files found` or `0 tests passed`

- [ ] **Step 5: Commit**

```bash
git add server/package.json server/package-lock.json server/vitest.config.js
git commit -m "chore: add vitest and supertest for server tests"
```

---

## Task 2: Create effect components

**Files:**
- Create: `server/video_editor/themes/CafeVideo/effects/Overlay.tsx`
- Create: `server/video_editor/themes/CafeVideo/effects/Steam.tsx`
- Create: `server/video_editor/themes/CafeVideo/effects/Particles.tsx`
- Create: `server/video_editor/themes/CafeVideo/effects/Hearts.tsx`
- Create: `server/video_editor/themes/CafeVideo/effects/TextLayer.tsx`

- [ ] **Step 1: Create directory**

```bash
mkdir -p server/video_editor/themes/CafeVideo/effects
```

- [ ] **Step 2: Create `server/video_editor/themes/CafeVideo/effects/Overlay.tsx`**

```tsx
export const Overlay = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: "linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0.1))",
    }}
  />
);
```

- [ ] **Step 3: Create `server/video_editor/themes/CafeVideo/effects/Steam.tsx`**

```tsx
import { interpolate } from "remotion";

type SteamProps = { frame: number; durationInFrames: number };

export const Steam = ({ frame, durationInFrames }: SteamProps) => (
  <>
    {[...Array(8)].map((_, i) => {
      const seed = i * 100;
      const y = interpolate(frame + seed, [0, durationInFrames], [0, -200]);
      const xOffset = Math.sin((frame + seed) * 0.03) * 10;

      return (
        <div
          key={i}
          style={{
            position: "absolute",
            bottom: 300,
            left: 500 + xOffset,
            width: 20,
            height: 120,
            background: "radial-gradient(circle, rgba(255,255,255,0.15), transparent)",
            borderRadius: 50,
            transform: `translateY(${y}px)`,
            opacity: 0.3,
            filter: "blur(8px)",
          }}
        />
      );
    })}
  </>
);
```

- [ ] **Step 4: Create `server/video_editor/themes/CafeVideo/effects/Particles.tsx`**

```tsx
import { random } from "remotion";

type ParticlesProps = { frame: number };

export const Particles = ({ frame }: ParticlesProps) => (
  <>
    {[...Array(20)].map((_, i) => {
      const seed = i * 999;
      const x = random(seed) * 1080;
      const startY = random(seed + 1) * 1920;
      const y = (startY + frame * (0.3 + random(seed + 2))) % 1920;

      return (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 3,
            height: 3,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.4)",
            left: x,
            top: y,
            opacity: 0.6,
          }}
        />
      );
    })}
  </>
);
```

- [ ] **Step 5: Create `server/video_editor/themes/CafeVideo/effects/Hearts.tsx`**

```tsx
import { interpolate } from "remotion";

type HeartsProps = { frame: number; durationInFrames: number };

const HEARTS = [
  { delay: 0,  leftOffset: 0,   size: 120, swaySpeed: 0.07 },
  { delay: 20, leftOffset: 80,  size: 80,  swaySpeed: 0.05 },
  { delay: 40, leftOffset: -50, size: 95,  swaySpeed: 0.09 },
];

const HEART_PATH_LENGTH = 600;

export const Hearts = ({ frame, durationInFrames }: HeartsProps) => (
  <>
    {HEARTS.map(({ delay, leftOffset, size, swaySpeed }, i) => {
      const f = Math.max(frame - delay, 0);

      const riseY = interpolate(f, [0, durationInFrames], [0, -900], {
        extrapolateRight: "clamp",
      });
      const sway = Math.sin(f * swaySpeed) * 18;
      const heartOpacity = interpolate(
        f,
        [0, 15, durationInFrames - 40, durationInFrames - 20],
        [0, 1, 1, 0],
        { extrapolateRight: "clamp" }
      );
      const drawProgress = interpolate(f, [0, 60], [0, 1], {
        extrapolateRight: "clamp",
      });
      const dashOffset = HEART_PATH_LENGTH * (1 - drawProgress);

      return (
        <svg
          key={i}
          style={{
            position: "absolute",
            left: 280 + leftOffset,
            bottom: 320,
            opacity: heartOpacity,
            transform: `translateY(${riseY}px) translateX(${sway}px)`,
          }}
          width={size}
          height={size * 0.92}
          viewBox="0 0 100 90"
        >
          <path
            d="M50 80 C10 55, 0 30, 10 18 C18 8, 32 6, 42 14 C45 16, 48 20, 50 24 C52 20, 55 16, 58 14 C68 6, 82 8, 90 18 C100 30, 90 55, 50 80 Z"
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={HEART_PATH_LENGTH}
            strokeDashoffset={dashOffset}
          />
        </svg>
      );
    })}
  </>
);
```

- [ ] **Step 6: Create `server/video_editor/themes/CafeVideo/effects/TextLayer.tsx`**

```tsx
import { interpolate, spring } from "remotion";

type TextLayerProps = { text: string; frame: number };

export const TextLayer = ({ text, frame }: TextLayerProps) => {
  const textSpring = spring({
    frame,
    fps: 30,
    config: { damping: 12, stiffness: 100 },
  });

  const translateY = interpolate(textSpring, [0, 1], [80, 0]);
  const opacity = interpolate(frame, [0, 25], [0, 1]);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 600,
        left: 60,
        right: 60,
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(245, 239, 226, 0.92)",
          borderRadius: "12px 40px 36px 20px / 30px 20px 40px 16px",
          padding: "40px 50px",
        }}
      >
        <div
          style={{
            color: "#3a2010",
            fontSize: 60,
            fontWeight: "bold",
            lineHeight: 1.3,
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 7: Commit**

```bash
git add server/video_editor/themes/
git commit -m "feat: extract CafeVideo effects into individual layer components"
```

---

## Task 3: Create CafeVideo compositor and update Root

**Files:**
- Create: `server/video_editor/themes/CafeVideo/Video.tsx`
- Modify: `server/video_editor/Root.tsx`

- [ ] **Step 1: Create `server/video_editor/themes/CafeVideo/Video.tsx`**

```tsx
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  staticFile,
} from "remotion";
import { Overlay } from "./effects/Overlay";
import { Steam } from "./effects/Steam";
import { Particles } from "./effects/Particles";
import { Hearts } from "./effects/Hearts";
import { TextLayer } from "./effects/TextLayer";

export const Video = ({ text }: { text: string }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const scale = interpolate(frame, [0, durationInFrames], [1, 1.08], {
    extrapolateRight: "clamp",
  });
  const lightPulse = 0.95 + Math.sin(frame * 0.05) * 0.05;

  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile("cafe.jpg")})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        transform: `scale(${scale})`,
        filter: `brightness(${lightPulse})`,
      }}
    >
      <Overlay />
      <Steam frame={frame} durationInFrames={durationInFrames} />
      <Particles frame={frame} />
      <Hearts frame={frame} durationInFrames={durationInFrames} />
      <TextLayer text={text} frame={frame} />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Update `server/video_editor/Root.tsx`**

Replace the file content with:

```tsx
import { Composition } from "remotion";
import { Video } from "./themes/CafeVideo/Video";

const calcDuration = ({ props }: { props: { text: string } }) => {
  const words = props.text.trim().split(/\s+/).length;
  const frames = Math.max(300, 300 + Math.floor(words / 5) * 30);
  return { durationInFrames: frames };
};

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="CafeVideo"
        component={Video}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ text: "Respire. Desacelere." }}
        calculateMetadata={calcDuration}
      />
    </>
  );
};
```

- [ ] **Step 3: Commit**

```bash
git add server/video_editor/themes/CafeVideo/Video.tsx server/video_editor/Root.tsx
git commit -m "feat: add CafeVideo compositor and update Root import to theme path"
```

---

## Task 4: Write tests for videoService

**Files:**
- Create: `server/tests/videoService.test.js`

- [ ] **Step 1: Create `server/tests/videoService.test.js`**

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@remotion/bundler', () => ({
  bundle: vi.fn().mockResolvedValue('/tmp/bundle'),
}));

vi.mock('@remotion/renderer', () => ({
  selectComposition: vi.fn().mockResolvedValue({ id: 'CafeVideo' }),
  renderMedia: vi.fn().mockResolvedValue(undefined),
}));

// Import after mocks are set up
const { renderVideo, createJob, getJob } = await import('../services/videoService.js');

describe('renderVideo', () => {
  it('calls bundle and renderMedia and returns the output path', async () => {
    const { bundle } = await import('@remotion/bundler');
    const { renderMedia } = await import('@remotion/renderer');

    const result = await renderVideo('Test text', '/tmp/out.mp4');

    expect(bundle).toHaveBeenCalledOnce();
    expect(renderMedia).toHaveBeenCalledOnce();
    expect(result).toBe('/tmp/out.mp4');
  });

  it('calls onProgress callback when provided', async () => {
    const { renderMedia } = await import('@remotion/renderer');
    renderMedia.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ progress: 0.5 });
    });

    const onProgress = vi.fn();
    await renderVideo('Test text', '/tmp/out.mp4', onProgress);

    expect(onProgress).toHaveBeenCalledWith(50);
  });
});

describe('createJob', () => {
  it('returns a jobId and pending status immediately', () => {
    const result = createJob('Test text');
    expect(result.jobId).toBeTypeOf('string');
    expect(result.status).toBe('pending');
  });

  it('stores the job so getJob can retrieve it', () => {
    const { jobId } = createJob('Test text');
    const job = getJob(jobId);
    expect(job).not.toBeNull();
    expect(job.jobId).toBe(jobId);
  });
});

describe('getJob', () => {
  it('returns null for unknown jobId', () => {
    expect(getJob('does-not-exist')).toBeNull();
  });

  it('returns the job object for a known jobId', () => {
    const { jobId } = createJob('Hello');
    const job = getJob(jobId);
    expect(job).toMatchObject({ jobId, status: expect.stringMatching(/pending|rendering|done|error/) });
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL (service not yet created)**

```bash
cd server && npm test tests/videoService.test.js
```

Expected: `Cannot find module '../services/videoService.js'`

---

## Task 5: Create videoService

**Files:**
- Create: `server/services/videoService.js`
- Create: `server/public/videos/.gitkeep`

- [ ] **Step 1: Create `server/public/videos/.gitkeep`**

```bash
mkdir -p server/public/videos && touch server/public/videos/.gitkeep
```

- [ ] **Step 2: Create `server/services/videoService.js`**

```js
import path from "path";
import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const VIDEOS_DIR = path.resolve("public/videos");
mkdirSync(VIDEOS_DIR, { recursive: true });

const jobs = new Map();

export async function renderVideo(text, outputPath, onProgress) {
  const entry = path.resolve("./video_editor/index.tsx");

  const bundleLocation = await bundle({
    entryPoint: entry,
    publicDir: path.resolve("./public"),
  });

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "CafeVideo",
    inputProps: { text },
  });

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: outputPath,
    inputProps: { text },
    concurrency: 1,
    timeoutInMilliseconds: 120000,
    chromiumOptions: { args: ["--no-sandbox"] },
    onProgress: onProgress
      ? ({ progress }) => onProgress(Math.round(progress * 100))
      : undefined,
  });

  return outputPath;
}

export function createJob(text) {
  const jobId = randomUUID();
  const outputPath = path.join(VIDEOS_DIR, `${jobId}.mp4`);
  const job = { jobId, status: "pending", url: null, error: null };

  jobs.set(jobId, job);

  (async () => {
    job.status = "rendering";
    try {
      await renderVideo(text, outputPath);
      job.status = "done";
      job.url = `/videos/${jobId}.mp4`;
    } catch (err) {
      job.status = "error";
      job.error = err.message;
    }
  })();

  return { jobId, status: "pending" };
}

export function getJob(jobId) {
  return jobs.get(jobId) ?? null;
}
```

- [ ] **Step 3: Run service tests — expect PASS**

```bash
cd server && npm test tests/videoService.test.js
```

Expected: `3 tests passed`

- [ ] **Step 4: Commit**

```bash
git add server/services/videoService.js server/public/videos/.gitkeep
git commit -m "feat: add videoService with renderVideo, createJob, and getJob"
```

---

## Task 6: Write tests for video routes

**Files:**
- Create: `server/tests/videoRoutes.test.js`

- [ ] **Step 1: Create `server/tests/videoRoutes.test.js`**

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import bodyParser from 'body-parser';

vi.mock('../services/videoService.js', () => ({
  renderVideo: vi.fn().mockResolvedValue('/tmp/out.mp4'),
  createJob: vi.fn().mockReturnValue({ jobId: 'mock-job-id', status: 'pending' }),
  getJob: vi.fn(),
}));

const videoRouter = (await import('../routes/video.js')).default;

const app = express();
app.use(bodyParser.json());
app.use('/api/video', videoRouter);

describe('POST /api/video/sync', () => {
  it('returns 400 when text is missing', async () => {
    const res = await request(app).post('/api/video/sync').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('text is required');
  });

  it('returns 200 with url when text is provided', async () => {
    const res = await request(app)
      .post('/api/video/sync')
      .send({ text: 'Respire.' });
    expect(res.status).toBe(200);
    expect(res.body.url).toMatch(/^\/videos\/.+\.mp4$/);
    expect(res.body.filename).toMatch(/\.mp4$/);
  });

  it('returns 500 when renderVideo throws', async () => {
    const { renderVideo } = await import('../services/videoService.js');
    renderVideo.mockRejectedValueOnce(new Error('render failed'));

    const res = await request(app)
      .post('/api/video/sync')
      .send({ text: 'Respire.' });
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('render failed');
  });
});

describe('POST /api/video/async', () => {
  it('returns 400 when text is missing', async () => {
    const res = await request(app).post('/api/video/async').send({});
    expect(res.status).toBe(400);
  });

  it('returns 202 with jobId and pending status', async () => {
    const res = await request(app)
      .post('/api/video/async')
      .send({ text: 'Respire.' });
    expect(res.status).toBe(202);
    expect(res.body.jobId).toBe('mock-job-id');
    expect(res.body.status).toBe('pending');
  });
});

describe('GET /api/video/job/:jobId', () => {
  it('returns 404 for unknown job', async () => {
    const { getJob } = await import('../services/videoService.js');
    getJob.mockReturnValueOnce(null);

    const res = await request(app).get('/api/video/job/unknown-id');
    expect(res.status).toBe(404);
  });

  it('returns job object for known job', async () => {
    const { getJob } = await import('../services/videoService.js');
    getJob.mockReturnValueOnce({
      jobId: 'abc',
      status: 'done',
      url: '/videos/abc.mp4',
      error: null,
    });

    const res = await request(app).get('/api/video/job/abc');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('done');
    expect(res.body.url).toBe('/videos/abc.mp4');
  });
});

describe('POST /api/video/stream', () => {
  it('returns 400 when text is missing', async () => {
    const res = await request(app).post('/api/video/stream').send({});
    expect(res.status).toBe(400);
  });

  it('sends SSE headers and done event', async () => {
    const { renderVideo } = await import('../services/videoService.js');
    renderVideo.mockResolvedValueOnce('/tmp/out.mp4');

    const res = await request(app)
      .post('/api/video/stream')
      .send({ text: 'Respire.' });

    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.text).toContain('"event":"start"');
    expect(res.text).toContain('"event":"done"');
    expect(res.text).toContain('/videos/');
  });

  it('sends error event when renderVideo throws', async () => {
    const { renderVideo } = await import('../services/videoService.js');
    renderVideo.mockRejectedValueOnce(new Error('crash'));

    const res = await request(app)
      .post('/api/video/stream')
      .send({ text: 'Respire.' });

    expect(res.text).toContain('"event":"error"');
    expect(res.text).toContain('"message":"crash"');
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL (routes not yet created)**

```bash
cd server && npm test tests/videoRoutes.test.js
```

Expected: `Cannot find module '../routes/video.js'`

---

## Task 7: Create video routes

**Files:**
- Create: `server/routes/video.js`

- [ ] **Step 1: Create `server/routes/video.js`**

```js
import { Router } from "express";
import path from "path";
import { randomUUID } from "crypto";
import { renderVideo, createJob, getJob } from "../services/videoService.js";

const router = Router();
const VIDEOS_DIR = path.resolve("public/videos");

router.post("/sync", async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "text is required" });

  const jobId = randomUUID();
  const outputPath = path.join(VIDEOS_DIR, `${jobId}.mp4`);

  try {
    await renderVideo(text, outputPath);
    res.json({ url: `/videos/${jobId}.mp4`, filename: `${jobId}.mp4` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/async", (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "text is required" });

  const { jobId, status } = createJob(text);
  res.status(202).json({ jobId, status });
});

router.get("/job/:jobId", (req, res) => {
  const job = getJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: "job not found" });
  res.json(job);
});

router.post("/stream", async (req, res) => {
  const { text } = req.body;
  if (!text) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const jobId = randomUUID();
  const outputPath = path.join(VIDEOS_DIR, `${jobId}.mp4`);
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  send({ event: "start", jobId });

  try {
    await renderVideo(text, outputPath, (percent) => {
      send({ event: "progress", percent });
    });
    send({ event: "done", url: `/videos/${jobId}.mp4` });
  } catch (err) {
    send({ event: "error", message: err.message });
  } finally {
    res.end();
  }
});

export default router;
```

- [ ] **Step 2: Run route tests — expect PASS**

```bash
cd server && npm test tests/videoRoutes.test.js
```

Expected: `9 tests passed`

- [ ] **Step 3: Commit**

```bash
git add server/routes/video.js
git commit -m "feat: add video routes for sync, async, and SSE endpoints"
```

---

## Task 8: Wire routes into main.js

**Files:**
- Modify: `server/main.js`

- [ ] **Step 1: Update `server/main.js`**

Replace the full file content with:

```js
import fetch from "node-fetch";
import jsdom from "jsdom";
import bodyParser from 'body-parser';
import express from "express";
import cors from "cors";
import path from "path";
import videoRoutes from "./routes/video.js";

var app = express()

const apiUrl = 'https://dailyverses.net/get/random?language=nvi-pt';

app.use(bodyParser.urlencoded({ extended: false }))
app.use(bodyParser.json())
app.use(cors())

app.use("/", express.static('public'))
app.use("/videos", express.static(path.resolve("public/videos")))
app.use("/api/video", videoRoutes)

app.get('/api', async function (req, res) {
    const qtd = req?.query?.qtd || 1;
    const response = await getVerses(qtd);
    const output = response.map(text => parseText(text));
  res.json(output);
})

app.listen(8080, function () {
  console.log('listening: http://localhost:8080')
})

function parseText(text){
    const dom = new jsdom.JSDOM(text);
    const bibleText = dom.window.document.querySelector(".bibleText").innerHTML;
    const bibleVerse = dom.window.document.querySelector("a").innerHTML;
    return {
        text:bibleText,
        source:bibleVerse
    }
}

async function getText(){
    const response = await fetch(apiUrl);
    return await response.text();
}

async function getVerses(qtd){
    let texts = [];
    for(let i=0;i<qtd;i++){
        texts.push(getText());
    }
    return await Promise.all(texts);
}
```

- [ ] **Step 2: Run all tests to confirm nothing is broken**

```bash
cd server && npm test
```

Expected: all tests pass

- [ ] **Step 3: Commit**

```bash
git add server/main.js
git commit -m "feat: register video routes and /videos static serving in main.js"
```

---

## Task 9: Remove old Video.tsx

**Files:**
- Delete: `server/video_editor/Video.tsx`

- [ ] **Step 1: Delete the old file**

```bash
git rm server/video_editor/Video.tsx
```

- [ ] **Step 2: Confirm nothing imports it**

```bash
grep -r "from.*video_editor/Video" server/ --include="*.ts" --include="*.tsx" --include="*.js"
```

Expected: no output

- [ ] **Step 3: Run all tests**

```bash
cd server && npm test
```

Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git commit -m "chore: remove old Video.tsx now replaced by themes/CafeVideo/Video.tsx"
```

---

## Task 10: Smoke test the server manually

- [ ] **Step 1: Start the server**

```bash
cd server && node main.js
```

Expected: `listening: http://localhost:8080`

- [ ] **Step 2: Test sync endpoint**

```bash
curl -X POST http://localhost:8080/api/video/sync \
  -H "Content-Type: application/json" \
  -d '{"text":"Respire. Desacelere."}' \
  -o /dev/null -w "%{http_code}\n"
```

Expected: `200` (after render completes — may take ~60s)

- [ ] **Step 3: Test async endpoint**

```bash
curl -X POST http://localhost:8080/api/video/async \
  -H "Content-Type: application/json" \
  -d '{"text":"Sua pausa também é importante."}'
```

Expected: `{"jobId":"<uuid>","status":"pending"}`

- [ ] **Step 4: Poll job status**

```bash
curl http://localhost:8080/api/video/job/<jobId-from-step-3>
```

Expected: `{"jobId":"...","status":"rendering"|"done",...}`

- [ ] **Step 5: Test SSE endpoint**

```bash
curl -X POST http://localhost:8080/api/video/stream \
  -H "Content-Type: application/json" \
  -d '{"text":"A paz de Deus."}' \
  --no-buffer
```

Expected: stream of `data: {...}` lines ending with `{"event":"done","url":"/videos/....mp4"}`

- [ ] **Step 6: Confirm video file is accessible**

```bash
curl -I http://localhost:8080/videos/<filename-from-any-step>.mp4
```

Expected: `HTTP/1.1 200 OK` with `Content-Type: video/mp4`

- [ ] **Step 7: Final commit**

```bash
git add -A && git commit -m "feat: video service complete — sync, async, and SSE endpoints"
```
