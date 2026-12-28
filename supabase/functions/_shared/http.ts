// Rules shared by the functions the website calls: which sites may call them, how large a request
// may be, and how often one visitor may ask.

// Only Mizpah's own website. To test from a computer, set the secret EXTRA_ORIGINS for a while,
// for example "http://localhost:3000", and remove it afterwards.
const SITE_ORIGINS = ['https://mizpah360.in', 'https://www.mizpah360.in'];
const extraOrigins = (Deno.env.get('EXTRA_ORIGINS') ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const ORIGINS = [...SITE_ORIGINS, ...extraOrigins];

export type Reply = (status: number, body: Record<string, unknown>) => Response;

// Answers preflight, foreign-site and non-POST requests itself (`early`). Otherwise the function
// carries on and answers with `reply`.
export function openRequest(req: Request): { early: Response | null; reply: Reply } {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = ORIGINS.includes(origin);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };
  if (allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = 'authorization, x-client-info, apikey, content-type';
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
  }
  const reply: Reply = (status, body) => new Response(JSON.stringify(body), { status, headers });

  let early: Response | null = null;
  if (!allowed) early = reply(403, { code: 'origin_not_allowed' });
  else if (req.method === 'OPTIONS') early = new Response('ok', { headers });
  else if (req.method !== 'POST') early = reply(405, { code: 'method_not_allowed' });
  return { early, reply };
}

// Reads the body as text, giving up (null) as soon as it grows past the limit.
export async function readText(req: Request, maxBytes: number): Promise<string | null> {
  if (!req.body) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of req.body) {
    size += chunk.length;
    if (size > maxBytes) return null;
    chunks.push(chunk);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.length;
  }
  return new TextDecoder().decode(all);
}

// Returns the JSON object that was sent, or null when it is too large or not a JSON object.
export async function readJson(req: Request, maxBytes: number): Promise<Record<string, unknown> | null> {
  try {
    const text = await readText(req, maxBytes);
    const body = text ? JSON.parse(text) : null;
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

// The network in front of Supabase sets cf-connecting-ip; a visitor can add to x-forwarded-for.
export function visitorIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') ?? '').split(',')[0]
  ).trim();
}

type Admin = {
  rpc: (
    name: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

// True while `who` is within `max` tries per window. When the count can't be checked the answer is
// no, so a fault can't switch the limit off.
export async function withinLimit(admin: Admin, bucket: string, who: string, max: number, windowSeconds: number) {
  const { data, error } = await admin.rpc('take_rate_limit', {
    bucket,
    who: who || 'unknown',
    max_hits: max,
    window_seconds: windowSeconds,
  });
  if (error) {
    console.error('rate limit', error.message);
    return false;
  }
  return data === true;
}

// Asks Cloudflare Turnstile whether this token came from a real visitor on Mizpah's website. The
// check is off until the secret TURNSTILE_SECRET_KEY is set. If Cloudflare itself can't be reached
// the visitor is let through, because the limits above still apply.
export async function passedHumanCheck(token: unknown, ip: string): Promise<boolean> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  if (!secret) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, ...(ip && { remoteip: ip }) }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await res.json();
    if (!result.success) console.error('human check', result['error-codes']);
    return result.success === true;
  } catch (error) {
    console.error('human check unreachable', String(error));
    return true;
  }
}
