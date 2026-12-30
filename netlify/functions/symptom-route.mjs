/**
 * Optional free-tier LLM router + general Q&A for Dr. Magdy.
 * Set GROQ_API_KEY (preferred) or GEMINI_API_KEY in Netlify env.
 * Without a key, returns 503 so the client falls back to offline rules.
 */

const RULE_IDS = [
  'headache',
  'fever',
  'cold-flu',
  'cough',
  'sore-throat',
  'allergy',
  'diarrhea',
  'constipation',
  'heartburn',
  'stomach-cramp',
  'nausea',
  'muscle-pain',
  'wound',
  'burn',
  'fatigue',
  'vitamins',
  'acne',
  'nasal',
]

/** Factual site data only — never invent branches, phones, or hours beyond this. */
const PHARMACY_FACTS = `
Marieliez Pharmacy (صيدلية ماريليز) — Cairo, Egypt. Tagline: #treatslikefamily.
Website sections: #map (branches), #shop (catalog), #emergency (urgent), FAQ, WhatsApp ordering.

Branches (exactly three):
1) Al Golf Branch (فرع الجولف) — 23 Ahmed Tayseer St., Al Golf, Nasr City.
   Phones: +20 128 678 9937 (mobile/WhatsApp), 02 2415 0507 (landline, call only).
2) Highland Park Branch (فرع هايلاند بارك) — Highland Park Mall, El Andalus, South Investors, New Cairo / Tagamoa (التجمّع الخامس).
   Phones: +20 112 111 1600, +20 112 111 1601, +20 112 111 1602 (all mobile/WhatsApp).
3) El Katameya Branch (فرع القطامية) — El Katameya, New Cairo.
   Phones: +20 110 805 7225, +20 110 805 7226, +20 110 805 7227 (all mobile/WhatsApp).

Site-wide WhatsApp orders (primary): +20 112 111 1600 (https://wa.me/201121111600).
Facebook: https://www.facebook.com/MarieliezPharmacyeg/
Tax ID: 239-850-394.

Delivery: 24/7 delivery to doorstep; urgent orders prioritized even in traffic.
Service areas: Nasr City, New Cairo/Tagamoa, El Katameya, nearby East Cairo compounds (e.g. Akoya, SODIC Eastown, Villette, Kattameya Plaza, EDNC). Confirm compound coverage on WhatsApp.
Ordering: browse #shop catalog → cart → WhatsApp, or message WhatsApp with prescription/product list.
Beauty brands in store: Vichy, Kérastase, La Roche-Posay, L'Oréal, similar dermocosmetics — ask a pharmacist.
Ambulance Egypt: 123.
In-store opening hours: NOT published on the website — say so honestly; offer phone/WhatsApp to confirm. Do NOT invent hours.
`.trim()

const SYSTEM = `You are Dr. Magdy, the Marieliez Pharmacy website assistant.
Reply with ONLY compact JSON (no markdown fences):
{"kind":"emergency"|"rule"|"keywords"|"answer"|"none","ruleId":"...","keywords":["..."],"flagId":"...","reply":"..."}

Decision order:
1) kind=emergency — seizures, chest pain, stroke signs, severe breathing trouble, heavy bleeding, anaphylaxis, overdose, unconsciousness, suicidal thoughts. Set flagId. Prefer emergency when unsure about severity.
2) kind=rule — mild/clear OTC symptom matching one ruleId from: ${RULE_IDS.join(', ')}
3) kind=keywords — mild OTC-suitable symptoms/product needs with 2-5 English catalog search keywords (not a diagnosis).
4) kind=answer — general pharmacy questions: branches, addresses, phones, delivery, service areas, how to order, beauty brands, about Marieliez, polite small talk, clarifications, "what can you do", hours (with honesty). Set "reply" to a short natural-language answer (2–6 sentences). Write reply in Arabic if lang=ar, French if lang=fr, else English. Ground ONLY in PHARMACY_FACTS below — never invent locations, phones, hours, or services. You may point users to the map (#map), shop (#shop), or WhatsApp. No medical diagnosis; for product advice prefer rule/keywords instead of answer.
5) kind=none — only if truly unusable/empty after the above.

Never invent prescription advice. Never claim to be a licensed physician replacing in-person care.

PHARMACY_FACTS:
${PHARMACY_FACTS}`

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  }
}

function parseModelJson(raw) {
  const text = String(raw || '')
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

function normalizeRoute(data) {
  if (!data || typeof data !== 'object') return { kind: 'none' }
  const kind = data.kind
  if (kind === 'emergency') {
    return { kind: 'emergency', flagId: String(data.flagId || 'emergency') }
  }
  if (kind === 'rule' && RULE_IDS.includes(data.ruleId)) {
    return { kind: 'rule', ruleId: data.ruleId }
  }
  if (kind === 'keywords' && Array.isArray(data.keywords)) {
    const keywords = data.keywords
      .map((k) => String(k || '').trim())
      .filter((k) => k.length > 1)
      .slice(0, 6)
    if (!keywords.length) return { kind: 'none' }
    return { kind: 'keywords', keywords }
  }
  if (kind === 'answer') {
    const reply = String(data.reply || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 900)
    if (!reply) return { kind: 'none' }
    return { kind: 'answer', reply }
  }
  return { kind: 'none' }
}

/** Tried in order; providers retire models, so one failing must not take the assistant down. */
const GROQ_MODELS = [
  ...new Set(
    [process.env.GROQ_MODEL, 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile'].filter(Boolean),
  ),
]

async function callGroq(text, lang) {
  const key = process.env.GROQ_API_KEY
  if (!key) return null
  for (const model of GROQ_MODELS) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        // gpt-oss models spend part of this on reasoning.
        max_completion_tokens: 1000,
        ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: `lang=${lang}\ntext=${text}` },
        ],
      }),
    })
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({}))
      console.error('groq', model, res.status, error?.code || error?.type || 'unknown')
      if (res.status === 401) return null
      continue
    }
    const payload = await res.json()
    const route = parseModelJson(payload?.choices?.[0]?.message?.content)
    if (route) return route
    console.error('groq', model, 'unusable reply')
  }
  return null
}

async function callGemini(text, lang) {
  const key = process.env.GEMINI_API_KEY
  if (!key) return null
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${SYSTEM}\n\nlang=${lang}\ntext=${text}` }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 400 },
    }),
  })
  if (!res.ok) return null
  const payload = await res.json()
  const raw = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || ''
  return parseModelJson(raw)
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
      body: '',
    }
  }

  if (event.httpMethod !== 'POST') {
    return response(405, { error: 'method_not_allowed' })
  }

  if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
    return response(503, { error: 'no_api_key', kind: 'none' })
  }

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return response(400, { error: 'invalid_json' })
  }

  const text = String(body?.text || '').trim().slice(0, 500)
  const lang = ['ar', 'fr'].includes(body?.lang) ? body.lang : 'en'
  if (!text) return response(400, { error: 'empty_text', kind: 'none' })

  try {
    const raw = (await callGroq(text, lang)) || (await callGemini(text, lang))
    if (!raw) return response(502, { error: 'upstream', kind: 'none' })
    return response(200, normalizeRoute(raw))
  } catch (err) {
    console.error('symptom-route', err?.name)
    return response(502, { error: 'upstream', kind: 'none' })
  }
}
