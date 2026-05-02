import path from "path";
import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

export const VIDEOS_DIR = path.resolve("public/videos");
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
