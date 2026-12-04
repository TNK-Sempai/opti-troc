#!/usr/bin/env node
/**
 * Contrôle des traductions, lancé par npm run lint (échoue en cas d'écart) :
 * - toute clé de messages/fr.json existe dans nl.json et en.json, et
 *   inversement (même chemin, même type : texte, objet ou tableau) ;
 * - tout message ICU (texte contenant « { ») se lit sans erreur, dans les
 *   trois langues, et garde les mêmes variables qu'en français.
 *
 *   node scripts/i18n-check-keys.mjs
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { parse } from '@formatjs/icu-messageformat-parser'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LOCALES = ['fr', 'nl', 'en']
const read = (l) => JSON.parse(readFileSync(path.join(ROOT, 'messages', `${l}.json`), 'utf8'))
const messages = Object.fromEntries(LOCALES.map((l) => [l, read(l)]))

/** Chemins et types de toutes les feuilles. */
function leaves(value, prefix = '', out = new Map()) {
  if (Array.isArray(value)) {
    out.set(prefix, `tableau(${value.length})`)
    value.forEach((v, i) => leaves(v, `${prefix}[${i}]`, out))
  } else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) leaves(v, prefix ? `${prefix}.${k}` : k, out)
  } else {
    out.set(prefix, typeof value)
  }
  return out
}

/** Variables d'un message ICU (noms seulement). */
function variables(ast, out = new Set()) {
  for (const el of ast) {
    if (el.value && typeof el.value === 'string' && el.type !== 0) out.add(el.value)
    if (el.options) for (const opt of Object.values(el.options)) variables(opt.value, out)
    if (el.children) variables(el.children, out)
  }
  return out
}

const errors = []
const ref = leaves(messages.fr)
for (const l of LOCALES.filter((x) => x !== 'fr')) {
  const other = leaves(messages[l])
  for (const [k, type] of ref) {
    if (!other.has(k)) errors.push(`${l}.json : clé manquante « ${k} »`)
    else if (other.get(k) !== type) errors.push(`${l}.json : type différent pour « ${k} » (${other.get(k)} au lieu de ${type})`)
  }
  for (const k of other.keys()) if (!ref.has(k)) errors.push(`${l}.json : clé en trop « ${k} » (absente de fr.json)`)
}

// Messages ICU : seuls les textes avec une accolade sont lus comme ICU.
const get = (obj, key) =>
  key.split(/\.|\[(\d+)\]/).filter(Boolean).reduce((v, part) => (v == null ? v : v[part]), obj)
for (const [k, type] of ref) {
  if (type !== 'string') continue
  const fr = get(messages.fr, k)
  if (!fr.includes('{')) continue
  let frVars
  try {
    frVars = variables(parse(fr, { ignoreTag: true }))
  } catch (e) {
    errors.push(`fr.json : message ICU illisible « ${k} » (${e.message})`)
    continue
  }
  for (const l of LOCALES.filter((x) => x !== 'fr')) {
    const text = get(messages[l], k)
    if (typeof text !== 'string') continue
    try {
      const vars = variables(parse(text, { ignoreTag: true }))
      const missing = [...frVars].filter((v) => !vars.has(v))
      if (missing.length) errors.push(`${l}.json : « ${k} » sans la variable ${missing.join(', ')}`)
    } catch (e) {
      errors.push(`${l}.json : message ICU illisible « ${k} » (${e.message})`)
    }
  }
}

if (errors.length) {
  console.error(`Traductions : ${errors.length} écart(s)`)
  for (const e of errors.slice(0, 50)) console.error(`  ${e}`)
  if (errors.length > 50) console.error(`  ... et ${errors.length - 50} autre(s)`)
  process.exit(1)
}
console.log(`Traductions : ${ref.size} clés identiques en ${LOCALES.join(', ')} ; messages ICU lisibles.`)
