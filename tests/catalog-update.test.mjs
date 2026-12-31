import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handle } from '../netlify/functions/talabat-export.mjs'
import { compare, link, lostPicks, parseCsv, summarise } from '../scripts/catalog-update.mjs'
import { downloadHeaders, fetchExport } from '../scripts/fetch-talabat-export.mjs'

const product = (sku, price = 100, extra = {}) => ({
  id: `id-${sku}`, sku, title: `Product ${sku}`, slug: `product-${sku}`.toLowerCase(), price, originalPrice: price, image: '', category: 'Skincare', ...extra,
})
const row = (sku, price = '100.0', active = '1') => ({ sku, barcode: '', price, active })

test('reads the documented export format, with quotes, commas and a byte mark', () => {
  const rows = parseCsv('\uFEFF"SKU","Barcode","Price","Active"\r\n"HRQZBZ","09556404007059","58.0","1"\r\n"A, ""B""","","2","0"\r\n')
  assert.deepEqual(rows[0], { sku: 'HRQZBZ', barcode: '09556404007059', price: '58.0', active: '1' })
  assert.equal(rows[1].sku, 'A, "B"')
  assert.throws(() => parseCsv('a,b\n"cut'), /cut off/)
})

test('changes prices, hides, returns and reports new products', () => {
  const r = compare([product('A'), product('B'), product('C'), product('D')], [product('H', 40)], [row('A', '120'), row('B', '100', '0'), row('D', '300'), row('H', '45'), row('N', '9')])
  assert.deepEqual(r.products.map((p) => [p.sku, p.price]), [['A', 120], ['D', 300], ['H', 45]])
  assert.deepEqual(r.hidden.map((p) => p.sku), ['B', 'C'])
  assert.deepEqual(r.returned.map((p) => p.sku), ['H'])
  assert.deepEqual(r.fresh.map((f) => f.sku), ['N'])
  assert.deepEqual(r.prices.filter((c) => c.big).map((c) => c.product.sku), ['D'])
  assert.equal(r.tooMany, true)
})

test('keeps the old price when the new one is unusable, and leaves uncoded products alone', () => {
  const r = compare([product('A'), product('B'), product(undefined)], [], [row('A', '0'), row('B', 'abc')])
  assert.deepEqual(r.products.map((p) => p.price), [100, 100, 100])
  assert.equal(r.badPrices.length, 2)
  assert.equal(r.unlinked.length, 1)
  assert.equal(r.tooMany, false)
})

test('refuses exports it cannot trust', () => {
  const list = [product('A')]
  assert.throws(() => compare(list, [], []), /no products/)
  assert.throws(() => compare(list, [], [{ sku: 'A', price: '1' }]), /active/)
  assert.throws(() => compare(list, [], [row('A'), row('A')]), /twice/)
  assert.throws(() => compare(list, [], [row('A', '1', 'yes')]), /expected 0 or 1/)
  assert.throws(() => compare([product(undefined)], [], [row('A')]), /link step/)
})

test('links by exact name or photo barcode, never by an ambiguous one', () => {
  const list = ['One, 50ml', 'Two', 'Two', 'Four'].map((title, i) => ({ id: i, title, image: title === 'Four' ? 'https://x/6221060005888.jpg' : '' }))
  const rows = [{ sku: 'a', name: 'ONE 50ml', barcode: '' }, { sku: 'b', name: 'Two', barcode: '' }, { sku: 'd', name: 'Other', barcode: '06221060005888' }]
  const r = link(list, rows)
  assert.deepEqual(r.products.map((p) => p.sku), ['a', undefined, undefined, 'd'])
})

test('spots hand-picked products that disappear, by full name or prefix', () => {
  const src = `['product-a-50ml', 'product-b'] <a href="/?p=product-c-1">`
  const p = (slug) => ({ slug })
  assert.deepEqual(lostPicks(src, [p('product-a-50ml'), p('product-b-x'), p('product-c-1')], [p('product-a-50ml')]), ['product-b', 'product-c-1'])
})

test('codes from the export cannot inject mentions or links into the summary', () => {
  const r = compare([product('A')], [], [row('A'), row('@someone [x](http://y)')])
  assert.doesNotMatch(summarise(r, []), /@|\[/)
})

const memory = () => {
  const m = new Map()
  return { m, setJSON: async (k, v) => m.set(k, v), get: async (k) => m.get(k) ?? null }
}
const post = (key, body) => new Request(`https://s/f?key=${key}`, { method: 'POST', body: JSON.stringify(body) })
const message = { jobId: 7, platformVendorId: 'v1', status: 'COMPLETED', downloadURL: 'https://files.example/x.csv' }

test('mailbox needs the key, keeps export messages and ignores others', async () => {
  const store = memory()
  assert.equal((await handle(post('bad', message), 'k', store)).status, 403)
  assert.equal((await handle(post('undefined', message), undefined, store)).status, 403)
  assert.equal((await handle(post('k', { order_id: 'secret' }), 'k', store)).status, 204)
  assert.equal(store.m.size, 0)
  assert.equal((await handle(post('k', message), 'k', store)).status, 204)
  assert.equal((await handle(new Request('https://s/f?job=7'), 'k', store)).status, 403)
  const get = (job) => handle(new Request(`https://s/f?job=${job}`, { headers: { authorization: 'Bearer k' } }), 'k', store)
  assert.equal((await (await get(7)).json()).downloadURL, message.downloadURL)
  assert.equal((await get(8)).status, 404)
})

test('the Talabat key is only sent to Delivery Hero', () => {
  assert.ok(downloadHeaders('https://partners-me.deliveryhero.io/x', 't').Authorization)
  for (const u of ['https://evil.example/x', 'https://deliveryhero.io.evil.example/x', 'https://evildeliveryhero.io/x']) assert.deepEqual(downloadHeaders(u, 't'), {})
  assert.throws(() => downloadHeaders('http://partners-me.deliveryhero.io/x', 't'), /secure/)
})

test('requests, waits for and downloads the export', async () => {
  const calls = []
  let polls = 0
  const fetch = async (url, opt = {}) => {
    calls.push([opt.method || 'GET', String(url), opt.headers?.Authorization])
    if (opt.method === 'POST') return Response.json({ job_id: 7 })
    if (String(url).includes('talabat-export')) return ++polls < 3 ? new Response(null, { status: 404 }) : Response.json(message)
    return new Response('sku,price,active\n')
  }
  const env = { TALABAT_TOKEN: 'tok', TALABAT_VENDOR_ID: 'v1', CATALOG_KEY: 'k' }
  assert.equal(await fetchExport(env, { fetch, wait: 0 }), 'sku,price,active\n')
  assert.deepEqual(calls.filter((c) => c[0] !== 'GET').map((c) => c[1]), ['https://partners-me.deliveryhero.io/api/assortment/v1/vendors/v1/products/export'])
  assert.equal(calls.at(-1)[2], undefined)
  await assert.rejects(fetchExport({ ...env, TALABAT_VENDOR_ID: 'v2' }, { fetch, wait: 0 }), /different shop/)
  await assert.rejects(fetchExport(env, { fetch: async (u, o) => (o.method ? Response.json({ job_id: 1 }) : new Response(null, { status: 404 })), wait: 0, tries: 2 }), /in time/)
})
