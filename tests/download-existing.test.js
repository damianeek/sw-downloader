import fs from 'fs';
import os from 'os';
import path from 'path';

// Env must be set BEFORE importing config (see tests/audio.test.js). YTDLP_BIN
// points at a non-existent binary on purpose: every test here must resolve
// without ever reaching yt-dlp.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-existing-test-'));
const outDir = path.join(tmp, 'downloads');
fs.mkdirSync(outDir);

process.env.OUTPUT_DIR = outDir;
process.env.TEMP_DIR = path.join(tmp, 'tmp');
process.env.STATE_FILE = path.join(tmp, 'state.json');
process.env.YTDLP_BIN = path.join(tmp, 'no-such-yt-dlp');
process.env.AUDIO_OUTPUT_DIR = '';
process.env.GENERATE_NFO = 'false';
process.env.DOWNLOAD_SUBTITLES = 'false';

const ID = 'g5D9BnhqIfs';
const NAME = `Stan Wyjątkowy (2022) - 2026-12-05 - Test episode [${ID}]`;

describe('YouTube URL identity', () => {
  let videoId;
  let isSameVideo;

  beforeAll(async () => {
    ({ videoId, isSameVideo } = await import('../src/youtubeUrl.js'));
  });

  it.each([
    [`https://www.youtube.com/watch?v=${ID}`, ID],
    [`https://www.youtube.com/watch?v=${ID}&pp=0gcJCagIAYcqIYzv`, ID],
    [`https://youtu.be/${ID}?si=abc123`, ID],
    [`https://www.youtube.com/live/${ID}`, ID],
    [`https://www.youtube.com/shorts/${ID}`, ID],
    ['https://example.com/video', null],
    [null, null],
  ])('videoId(%p) → %p', (url, expected) => {
    expect(videoId(url)).toBe(expected);
  });

  it('same video with tracking params is the same video', () => {
    expect(isSameVideo(`https://www.youtube.com/watch?v=${ID}`, `https://www.youtube.com/watch?v=${ID}&pp=0gcJCagIAYcqIYzv`)).toBe(true);
  });

  it('different videos are not the same video', () => {
    expect(isSameVideo(`https://www.youtube.com/watch?v=${ID}`, 'https://www.youtube.com/watch?v=15YPHG-ellY')).toBe(false);
  });

  it('non-YouTube URLs fall back to string comparison', () => {
    expect(isSameVideo('https://example.com/a', 'https://example.com/a')).toBe(true);
    expect(isSameVideo('https://example.com/a', 'https://example.com/b')).toBe(false);
  });
});

describe('already-downloaded episode', () => {
  let findExistingVideoFile;
  let downloadStream;

  beforeAll(async () => {
    ({ findExistingVideoFile, downloadStream } = await import('../src/download.js'));
  });

  afterAll(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('findExistingVideoFile matches by [videoId] and skips empty files', () => {
    const empty = path.join(outDir, `Empty [15YPHG-ellY].mp4`);
    fs.writeFileSync(empty, '');
    expect(findExistingVideoFile(outDir, '15YPHG-ellY')).toBeNull();

    const file = path.join(outDir, `${NAME}.mp4`);
    fs.writeFileSync(file, 'not a real video');
    expect(findExistingVideoFile(outDir, ID)).toBe(file);
    expect(findExistingVideoFile(outDir, 'aaaaaaaaaaa')).toBeNull();
    expect(findExistingVideoFile(outDir, null)).toBeNull();

    fs.rmSync(empty, { force: true });
  });

  it('downloadStream reuses the file on disk instead of calling yt-dlp', async () => {
    const file = path.join(outDir, `${NAME}.mp4`);
    // yt-dlp binary does not exist — reaching it would reject the promise
    await expect(downloadStream(`https://www.youtube.com/watch?v=${ID}&pp=0gcJCagIAYcqIYzv`)).resolves.toBe(file);
  });

  it('reuse works with the plain URL spelling too', async () => {
    const file = path.join(outDir, `${NAME}.mp4`);
    await expect(downloadStream(`https://www.youtube.com/watch?v=${ID}`)).resolves.toBe(file);
  });
});
