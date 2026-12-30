import type { MaterialType } from '../types';

export type ParsedVideo =
  | {
      kind: 'youtube';
      youtubeId: string;
      embedUrl: string;
      normalizedUrl: string;
    }
  | {
      kind: 'mp4';
      mediaUrl: string;
      normalizedUrl: string;
    }
  | {
      kind: 'invalid';
      error: string;
    };

export function normalizeUrlString(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function extractYouTubeId(rawUrl: string): string | null {
  const candidate = normalizeUrlString(rawUrl);
  if (!candidate) return null;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, '').replace(/^m\./i, '').toLowerCase();

  let videoId: string | null = null;

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    if (seg) videoId = seg;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments[0] === 'watch' || parsed.searchParams.has('v')) {
      videoId = parsed.searchParams.get('v');
    } else if (
      segments[0] === 'shorts' ||
      segments[0] === 'embed' ||
      segments[0] === 'live'
    ) {
      videoId = segments[1] ?? null;
    }
  }

  if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return videoId;
  }
  return null;
}

export function isMp4Url(rawUrl: string): boolean {
  const candidate = normalizeUrlString(rawUrl);
  if (!candidate) return false;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return /\.mp4$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function parseVideoUrl(rawUrl: string): ParsedVideo {
  const normalizedUrl = normalizeUrlString(rawUrl);
  if (!normalizedUrl) {
    return {
      kind: 'invalid',
      error: 'Informe o endereço do vídeo do YouTube ou um link terminado em .mp4.',
    };
  }

  const ytId = extractYouTubeId(normalizedUrl);
  if (ytId) {
    return {
      kind: 'youtube',
      youtubeId: ytId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      normalizedUrl,
    };
  }

  if (isMp4Url(normalizedUrl)) {
    return {
      kind: 'mp4',
      mediaUrl: normalizedUrl,
      normalizedUrl,
    };
  }

  return {
    kind: 'invalid',
    error:
      'Não reconhecemos esse link. Use um endereço do YouTube (watch?v=, youtu.be/ ou shorts/) ou um link de vídeo que termine em .mp4.',
  };
}

export function validateWebsiteUrl(rawUrl: string): { valid: true; url: string } | { valid: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Informe o endereço do site.' };
  }
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return { valid: false, error: 'Endereço inválido. Use um link de site comum (ex.: https://...).' };
  }
  const normalized = normalizeUrlString(trimmed);
  try {
    const parsed = new URL(normalized);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname.includes('.')) {
      return { valid: false, error: 'Endereço de site incompleto. Exemplo: https://exemplo.com.br' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: 'Endereço de site inválido. Confira se digitou corretamente.' };
  }
}

export function getMaterialSeal(type: MaterialType): {
  label: string;
  tone: 'green' | 'yellow';
  typeLabel: string;
} {
  switch (type) {
    case 'text':
      return { label: 'dentro da sala', tone: 'green', typeLabel: 'Texto colado' };
    case 'pdf':
      return { label: 'dentro da sala', tone: 'green', typeLabel: 'PDF' };
    case 'video':
      return { label: 'dentro da sala', tone: 'green', typeLabel: 'Vídeo / Aula' };
    case 'link':
      return { label: 'o site pode bloquear', tone: 'yellow', typeLabel: 'Link de site' };
  }
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
