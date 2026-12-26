import type { Env } from './types';

export const MAX_BODY_BYTES = 8192;

const DEFAULT_ORIGINS = [
  'https://foliario.org',
  'https://www.foliario.org',
  'https://foliario.semyonsychov.workers.dev',
  'https://solicarta.org',
  'https://www.solicarta.org',
  'https://solicarta.semyonsychov.workers.dev'
];

export function isAllowedOrigin(request: Request, env: Env): boolean {
  const allowed = new Set<string>(DEFAULT_ORIGINS);
  allowed.add(new URL(request.url).origin);
  if (env.ALLOWED_ORIGINS) {
    for (const part of env.ALLOWED_ORIGINS.split(',')) {
      const trimmed = part.trim();
      if (trimmed) allowed.add(trimmed);
    }
  }

  const origin = request.headers.get('Origin');
  if (origin) return allowed.has(origin);

  const secFetch = request.headers.get('Sec-Fetch-Site');
  if (secFetch === 'same-origin') return true;

  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}

export async function readBoundedJson(
  request: Request,
  maxBytes = MAX_BODY_BYTES
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }

  let bytes: Uint8Array;
  if (request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          return { ok: false, status: 413, error: 'payload_too_large' };
        }
        chunks.push(value);
      }
    } catch {
      return { ok: false, status: 400, error: 'read_error' };
    }
    bytes = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      bytes.set(c, offset);
      offset += c.byteLength;
    }
  } else {
    const buf = await request.arrayBuffer();
    if (buf.byteLength > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
    bytes = new Uint8Array(buf);
  }

  try {
    const text = new TextDecoder().decode(bytes);
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export function verifyStatsSecret(request: Request, env: Env): 'ok' | 'unconfigured' | 'unauthorized' {
  const secret = env.STATS_SECRET?.trim();
  if (!secret || secret.length < 16) return 'unconfigured';

  const auth = request.headers.get('Authorization') ?? '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const headerToken = (request.headers.get('X-Stats-Secret') ?? '').trim();
  const candidate = bearer || headerToken;
  if (!candidate) return 'unauthorized';

  return timingSafeEqual(candidate, secret) ? 'ok' : 'unauthorized';
}
