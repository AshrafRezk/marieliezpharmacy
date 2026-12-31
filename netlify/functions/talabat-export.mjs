/**
 * Private mailbox for Talabat's "export is ready" message.
 * Talabat posts to ?key=<CATALOG_KEY>; the monthly job reads it back with the same key.
 * Set CATALOG_KEY in the Netlify environment. Without it, everything is refused.
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { getStore } from '@netlify/blobs'

const digest = (s) => createHash('sha256').update(s).digest()
const reply = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

export async function handle(req, key, store) {
  const url = new URL(req.url)
  const given =
    req.method === 'POST'
      ? url.searchParams.get('key')
      : req.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!key || !given || !timingSafeEqual(digest(given), digest(key))) return reply(403)

  if (req.method === 'POST') {
    const text = await req.text()
    if (text.length > 10_000) return reply(413)
    let body
    try {
      body = JSON.parse(text)
    } catch {
      return reply(400)
    }
    // Other Talabat messages (orders, price updates) are acknowledged and not kept.
    if (!/^\d+$/.test(String(body?.jobId)) || !body.status) return reply(204)
    const { jobId, platformVendorId, status, downloadURL } = body
    await store.setJSON(`job-${jobId}`, { platformVendorId, status, downloadURL })
    return reply(204)
  }
  if (req.method !== 'GET') return reply(405)
  const job = url.searchParams.get('job') || ''
  const message = /^\d+$/.test(job) && (await store.get(`job-${job}`, { type: 'json' }))
  return message ? Response.json(message, { headers: { 'Cache-Control': 'no-store' } }) : reply(404)
}

export default (req) =>
  handle(req, process.env.CATALOG_KEY, getStore({ name: 'talabat-export', consistency: 'strong' }))
