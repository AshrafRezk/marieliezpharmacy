/**
 * Asks Talabat for the assortment export, waits for its download link to reach
 * /.netlify/functions/talabat-export, and saves the CSV. Read-only: it never changes Talabat.
 *
 * Usage: node scripts/fetch-talabat-export.mjs <out.csv>
 * Needs TALABAT_TOKEN, TALABAT_VENDOR_ID and CATALOG_KEY in the environment.
 */
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { SITE_URL } from '../src/data/storefront.js'

const API = 'https://partners-me.deliveryhero.io/api/assortment/v1/vendors'

/** The access key only ever goes to Delivery Hero, whatever address the message contains. */
export function downloadHeaders(address, token) {
  const url = new URL(address)
  if (url.protocol !== 'https:') throw new Error('The download link is not secure')
  return /(^|\.)deliveryhero\.io$/.test(url.hostname) ? { Authorization: `Bearer ${token}` } : {}
}

export async function fetchExport(env, { fetch = globalThis.fetch, wait = 10_000, tries = 90 } = {}) {
  const { TALABAT_TOKEN: token, TALABAT_VENDOR_ID: vendor, CATALOG_KEY: key } = env
  if (!token || !vendor || !key) throw new Error('TALABAT_TOKEN, TALABAT_VENDOR_ID and CATALOG_KEY must all be set')
  const res = await fetch(`${API}/${encodeURIComponent(vendor)}/products/export`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`Talabat refused the export request (${res.status})`)
  const { job_id: job } = await res.json()
  if (!job) throw new Error('Talabat did not return an export number')

  for (let i = 0; i < tries; i++) {
    const box = await fetch(`${SITE_URL}/.netlify/functions/talabat-export?job=${encodeURIComponent(job)}`, {
      headers: { Authorization: `Bearer ${key}` },
    })
    if (box.ok) {
      const message = await box.json()
      if (message.status !== 'COMPLETED') throw new Error('Talabat could not complete the export')
      if (String(message.platformVendorId) !== String(vendor)) throw new Error('The export is for a different shop')
      const file = await fetch(message.downloadURL, { headers: downloadHeaders(message.downloadURL, token) })
      if (!file.ok) throw new Error(`The export could not be downloaded (${file.status})`)
      return file.text()
    }
    if (box.status !== 404) throw new Error(`The website mailbox answered ${box.status}`)
    await new Promise((r) => setTimeout(r, wait))
  }
  throw new Error('Talabat did not send the export in time')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    writeFileSync(process.argv[2], await fetchExport(process.env))
    console.log('Export saved.')
  } catch (err) {
    console.error(err.message)
    process.exit(1)
  }
}
