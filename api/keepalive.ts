// Anti-pause Supabase Free : appelé une fois par jour par le cron Vercel (vercel.json).
// Fait une vraie écriture en base via la RPC keepalive_ping(). Clé publique seulement.
import { PUBLIC_SUPABASE_KEY, PUBLIC_SUPABASE_URL } from '../src/config'

export default async function handler(req: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('unauthorized', { status: 401 })
  }
  const url = process.env.SUPABASE_URL || PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_ANON_KEY || PUBLIC_SUPABASE_KEY

  const res = await fetch(`${url}/rest/v1/rpc/keepalive_ping`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: '{}',
  })
  const body = await res.text()
  return new Response(JSON.stringify({ ok: res.ok, status: res.status, touched_at: body }), {
    status: res.ok ? 200 : 502,
    headers: { 'Content-Type': 'application/json' },
  })
}
