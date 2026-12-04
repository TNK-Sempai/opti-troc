#!/usr/bin/env node
/**
 * Traductions, étape 3 : génère messages/fr.json à partir de lib/copy
 * (mêmes clés : espace de noms = nom du fichier, puis noms d'export et
 * clés des objets), et messages/nl.json et messages/en.json, copies du
 * français tant que la traduction n'est pas faite.
 *
 *   node scripts/i18n-export-copy.mjs          écrit les trois fichiers
 *   node scripts/i18n-export-copy.mjs --check  vérifie qu'ils sont à jour
 *
 * Tant que les composants lisent encore lib/copy (étape d'extraction à
 * venir), lib/copy reste la source : relancer ce script après toute
 * modification d'un texte. Les fonctions (pluriels, phrases avec un nombre
 * ou une date) ne sont pas exportables telles quelles : elles sont listées
 * dans messages/_fonctions-a-convertir.json et deviendront des messages ICU.
 *
 * L'admin (lib/copy/admin.ts) reste en français : non exportée.
 * L'espace de noms « locale » (sélecteur de langue) est écrit à la main
 * dans messages/<langue>.json et conservé tel quel.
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
  const mod = await import(pathToFileURL(file).href)
  const exported = {}
  for (const [name, value] of Object.entries(mod)) {
    const s = serialize(value, `${ns}.${name}`)
    if (s !== undefined && !(typeof s === 'object' && !Array.isArray(s) && Object.keys(s).length === 0)) exported[name] = s
  }
  copy[ns] = exported
}

function withLocaleNamespace(file, generated) {
  const existing = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  return { locale: existing.locale ?? {}, ...generated }
}

const outputs = ['fr', 'nl', 'en'].map((lang) => {
  const file = path.join(ROOT, 'messages', `${lang}.json`)
  return { file, content: JSON.stringify(withLocaleNamespace(file, copy), null, 2) + '\n' }
})
outputs.push({
  file: path.join(ROOT, 'messages', '_fonctions-a-convertir.json'),
  content: JSON.stringify(functions, null, 2) + '\n',
})

if (CHECK) {
  const stale = outputs.filter(({ file, content }) => !existsSync(file) || readFileSync(file, 'utf8') !== content)
  if (stale.length) {
    console.error('Messages à régénérer (node scripts/i18n-export-copy.mjs) :', stale.map((o) => path.relative(ROOT, o.file)))
    process.exit(1)
  }
  console.log('Messages à jour.')
} else {
  for (const { file, content } of outputs) writeFileSync(file, content)
  console.log(`messages/fr.json, nl.json, en.json : ${SOURCES.length} espaces de noms ; ${functions.length} fonctions à convertir.`)
}
