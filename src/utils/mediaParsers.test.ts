import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractYouTubeId,
  parseVideoUrl,
  validateWebsiteUrl,
  getMaterialSeal,
} from './mediaParsers';

test('extracts YouTube IDs from watch?v=, youtu.be/, shorts/, embed/, and mobile URLs', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=42'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('parseVideoUrl returns youtube-nocookie embed URL for YouTube links', () => {
  const res = parseVideoUrl('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(res.kind, 'youtube');
  if (res.kind === 'youtube') {
    assert.equal(res.youtubeId, 'dQw4w9WgXcQ');
    assert.match(res.embedUrl, /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  }
});

test('parseVideoUrl detects direct .mp4 video links', () => {
  const res = parseVideoUrl('https://example.com/aulas/aula-01.mp4?token=abc');
  assert.equal(res.kind, 'mp4');
  if (res.kind === 'mp4') {
    assert.equal(res.mediaUrl, 'https://example.com/aulas/aula-01.mp4?token=abc');
  }
});

test('parseVideoUrl rejects unrecognized URLs with helpful message', () => {
  const res = parseVideoUrl('https://example.com/pagina-comum');
  assert.equal(res.kind, 'invalid');
});

test('validateWebsiteUrl normalizes missing scheme and rejects unsafe schemes', () => {
  const ok = validateWebsiteUrl('amazon.com.br');
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.url, 'https://amazon.com.br/');
  }

  const bad = validateWebsiteUrl('javascript:alert(1)');
  assert.equal(bad.valid, false);
});

test('getMaterialSeal returns green dentro da sala for text/pdf/video and yellow for link', () => {
  assert.deepEqual(getMaterialSeal('text').tone, 'green');
  assert.equal(getMaterialSeal('pdf').label, 'dentro da sala');
  assert.equal(getMaterialSeal('video').label, 'dentro da sala');
  assert.equal(getMaterialSeal('link').tone, 'yellow');
  assert.equal(getMaterialSeal('link').label, 'o site pode bloquear');
});
