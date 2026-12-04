#!/usr/bin/env node
/**
 * Traductions : synchronise messages/fr.json avec ce qui reste dans
 * lib/copy, et aligne messages/nl.json et messages/en.json sur fr.json.
 *
 *   node scripts/i18n-export-copy.mjs          écrit les fichiers
 *   node scripts/i18n-export-copy.mjs --check  vérifie qu'ils sont à jour
 *
 * Règles (étape 4, extraction par sessions) :
 * - Une clé encore présente dans lib/copy (texte, objet, tableau) est
 *   recopiée dans fr.json : lib/copy reste sa source tant qu'un composant
 *   hors du périmètre migré la lit encore.
 * - Une clé qui n'existe que dans fr.json (texte migré dont l'export a été
 *   retiré de lib/copy, message ICU, nouvelle clé) est conservée : fr.json
 *   est sa source.
 * - nl.json et en.json suivent exactement les clés de fr.json. Une clé
 *   nouvelle reçoit le texte français (copie, à traduire) ; une clé disparue
 *   de fr.json est retirée. Un texte traduit n'est jamais écrasé. Une copie
 *   pas encore traduite (même texte en nl et en en, différent du français
 *   modifié depuis) reprend le nouveau texte français.
 * - Les fonctions de lib/copy (pluriels, phrases avec un nombre, un prix ou
 *   une date) sont listées dans messages/_fonctions-a-convertir.json avec
 *   leur état ; un état déjà noté (converti) est conservé.
 *
 * L'admin (lib/copy/admin.ts) reste en français : non exportée.
 * Contrôle des clés entre langues : scripts/i18n-check-keys.mjs.
 */
import { register } from 'node:module'
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')

// Chargeur : alias « @/ », imports sans extension, « server-only » neutralisé.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
import { existsSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
const ROOT = ${JSON.stringify(ROOT.replace(/\\/g, '/'))}
const tryFile = (base) => [base, base + '.ts', base + '.tsx', base + '/index.ts'].find((f) => existsSync(f))
export async function resolve(specifier, context, next) {
  if (specifier === 'server-only') return { url: 'data:text/javascript,export {}', shortCircuit: true }
  let base = null
  if (specifier.startsWith('@/')) base = ROOT + '/' + specifier.slice(2)
  else if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:'))
    base = fileURLToPath(new URL(specifier, context.parentURL))
  if (base) {
    const file = tryFile(base)
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true, format: file.endsWith('.ts') ? 'module-typescript' : undefined }
  }
  return next(specifier, context)
}
`),
  import.meta.url
)

const COPY_DIR = path.join(ROOT, 'lib', 'copy')
const EXCLUDED = new Set(['admin.ts'])
const SOURCES = [
  ...readdirSync(COPY_DIR)
    .filter((f) => f.endsWith('.ts') && !EXCLUDED.has(f))
    .sort()
    .map((f) => ({ ns: f.replace(/\.ts$/, ''), file: path.join(COPY_DIR, f) })),
  { ns: 'product-categories', file: path.join(ROOT, 'lib', 'product-categories.ts') },
]

const functions = []

/** Garde les textes (chaînes, nombres, booléens), objets et tableaux ; note les fonctions. */
function serialize(value, keyPath) {
  if (typeof value === 'function') {
    functions.push(keyPath)
    return undefined
  }
  if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) return value
  if (Array.isArray(value)) return value.map((v, i) => serialize(v, `${keyPath}[${i}]`)).filter((v) => v !== undefined)
  if (typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      const s = serialize(v, `${keyPath}.${k}`)
      if (s !== undefined) out[k] = s
    }
    return out
  }
  return undefined
}

const copy = {}
for (const { ns, file } of SOURCES) {
  if (!existsSync(file)) continue
  const mod = await import(pathToFileURL(file).href)
  const exported = {}
  for (const [name, value] of Object.entries(mod)) {
    const s = serialize(value, `${ns}.${name}`)
    if (s !== undefined && !(typeof s === 'object' && !Array.isArray(s) && Object.keys(s).length === 0)) exported[name] = s
  }
  copy[ns] = exported
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** fr : les clés générées depuis lib/copy remplacent ; les clés propres à fr.json restent. */
function mergeFr(existing, generated) {
  if (!isObject(existing) || !isObject(generated)) return generated
  const out = { ...existing }
  for (const [k, v] of Object.entries(generated)) out[k] = k in existing ? mergeFr(existing[k], v) : v
  return out
}

/**
 * nl, en : même structure que fr ; textes traduits conservés, clés nouvelles
 * copiées du français. `other` : la même valeur dans l'autre langue. Une
 * valeur identique dans les deux langues mais différente du français est une
 * copie non traduite d'un ancien texte français : elle reprend le nouveau.
 */
function alignOn(fr, current, other) {
  if (isObject(fr)) {
    const out = {}
    for (const [k, v] of Object.entries(fr))
      out[k] = alignOn(v, isObject(current) ? current[k] : undefined, isObject(other) ? other[k] : undefined)
    return out
  }
  if (Array.isArray(fr)) {
    const at = (list, i) => (Array.isArray(list) && list.length === fr.length ? list[i] : undefined)
    return fr.map((v, i) => alignOn(v, at(current, i), at(other, i)))
  }
  if (current === undefined || typeof current !== typeof fr) return fr
  if (typeof fr === 'string' && current !== fr && current === other) return fr
  return current
}

const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {})
const file = (lang) => path.join(ROOT, 'messages', `${lang}.json`)

const fr = mergeFr(read(file('fr')), copy)
const outputs = [{ file: file('fr'), content: JSON.stringify(fr, null, 2) + '\n' }]
const current = { nl: read(file('nl')), en: read(file('en')) }
for (const [lang, other] of [['nl', 'en'], ['en', 'nl']]) {
  outputs.push({ file: file(lang), content: JSON.stringify(alignOn(fr, current[lang], current[other]), null, 2) + '\n' })
}

// Fonctions : état conservé (converti, session), nouvelles fonctions ajoutées « à convertir ».
const fnFile = path.join(ROOT, 'messages', '_fonctions-a-convertir.json')
const previous = read(fnFile)
const entries = Array.isArray(previous) ? previous.map((p) => (typeof p === 'string' ? { fonction: p, etat: 'à convertir' } : p)) : []
for (const f of functions) if (!entries.some((e) => e.fonction === f)) entries.push({ fonction: f, etat: 'à convertir' })
outputs.push({ file: fnFile, content: JSON.stringify(entries, null, 2) + '\n' })

if (CHECK) {
  const stale = outputs.filter(({ file, content }) => !existsSync(file) || readFileSync(file, 'utf8') !== content)
  if (stale.length) {
    console.error('Messages à régénérer (node scripts/i18n-export-copy.mjs) :', stale.map((o) => path.relative(ROOT, o.file)))
    process.exit(1)
  }
  console.log('Messages à jour.')
} else {
  for (const { file, content } of outputs) writeFileSync(file, content)
  const todo = entries.filter((e) => e.etat !== 'converti').length
  console.log(`messages : ${Object.keys(fr).length} espaces de noms ; fonctions : ${entries.length - todo} converties, ${todo} à convertir.`)
}
