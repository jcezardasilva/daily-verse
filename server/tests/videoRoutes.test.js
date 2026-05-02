import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import bodyParser from 'body-parser';

vi.mock('../services/videoService.js', () => ({
  renderVideo: vi.fn().mockResolvedValue('/tmp/out.mp4'),
  createJob: vi.fn().mockReturnValue({ jobId: 'mock-job-id', status: 'pending' }),
  getJob: vi.fn(),
  VIDEOS_DIR: '/tmp/videos',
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
