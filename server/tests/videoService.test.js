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
