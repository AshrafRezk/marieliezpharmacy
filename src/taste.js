/**
 * "Picked for you": learns which brands and aisles a shopper likes from what they search,
 * open and add on this site. Stored only in this browser and never sent anywhere.
 * Medicines and intimate-health items are not recorded, because phones get shared.
 */
import { isPharmacistOnly, varied } from './data/storefront.js'

const KEY = 'marieliez-taste-v1'
const PRIVATE_CATEGORIES = new Set(['women-care'])
/** Older interests fade each time a new one is recorded. */
const FADE = 0.94
const MAX_KEYS = 30

export const SIGNAL = { search: 1, open: 2, add: 4 }

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY))
    if (data?.brands && data?.aisles) return data
  } catch {
    /* ignore */
  }
  return { brands: {}, aisles: {} }
}

let taste = load()

function bump(map, key, weight) {
  for (const k of Object.keys(map)) map[k] *= FADE
  if (key) map[key] = (map[key] || 0) + weight
  const top = Object.entries(map)
    .filter(([, v]) => v > 0.05)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_KEYS)
  return Object.fromEntries(top)
}

const isPrivate = (p) => isPharmacistOnly(p) || PRIVATE_CATEGORIES.has(p.categorySlug)

export function noteInterest(product, weight) {
  if (!product || isPrivate(product)) return
  taste.brands = bump(taste.brands, product.brand, weight)
  taste.aisles = bump(taste.aisles, product.subcategorySlug, weight)
  try {
    localStorage.setItem(KEY, JSON.stringify(taste))
  } catch {
    /* ignore */
  }
}

export function forgetTaste() {
  taste = { brands: {}, aisles: {} }
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

/** Most likely picks, best first. Empty until the shopper has shown some interest. */
export function pickForShopper(products, skipIds = new Set(), limit = 14) {
  const scored = products
    .filter((p) => !isPrivate(p) && !skipIds.has(p.id))
    .map((p) => ({
      p,
      score: 1.5 * (taste.brands[p.brand] || 0) + (taste.aisles[p.subcategorySlug] || 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
  return varied(scored.map(({ p }) => p), limit, 3)
}
