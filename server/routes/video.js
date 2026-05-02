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
