import { agentUrl } from '@/lib/local';

export const dynamic = 'force-dynamic';
const PATHS = ['live', 'answer', 'paper', 'check', 'again', 'file'];

/** Passes the page's requests to the agent on this computer. Requests from any other site are refused. */
async function pass(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const base = agentUrl(), path = (await params).path.join('/');
  if (!base || !PATHS.includes(path) || req.headers.get('sec-fetch-site') !== 'same-origin') return new Response(null, { status: 404 });
  const post = req.method === 'POST';
  const r = await fetch(`${base}/${path}${new URL(req.url).search}`, { method: req.method, headers: { 'x-kal-nahi': 'app', ...(post && { 'content-type': req.headers.get('content-type') ?? '' }) }, body: post ? await req.arrayBuffer() : undefined, cache: 'no-store', signal: req.signal }).catch(() => null);
  if (!r) return Response.json({ trouble: 'off' }, { status: 503 });
  return new Response(r.body, { status: r.status, headers: { 'Content-Type': r.headers.get('content-type') ?? 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
export { pass as GET, pass as POST };
