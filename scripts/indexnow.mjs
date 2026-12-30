/**
 * Tells Bing and the other IndexNow search engines which pages exist.
 * Run after a deploy that adds or changes many pages: npm run indexnow
 */
import { SITE_URL } from '../src/data/storefront.js'

/** Public by design: the same value is served at /<key>.txt to prove ownership. */
const KEY = '519febceef1d409f144d34615ebfebc2'

const sitemap = await fetch(`${SITE_URL}/sitemap.xml`).then((r) => r.text())
const urlList = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
if (!urlList.length) throw new Error('No addresses found in the live sitemap')
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE_URL).host, key: KEY, urlList }),
})
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} pages`, await res.text())
if (!res.ok) process.exit(1)
