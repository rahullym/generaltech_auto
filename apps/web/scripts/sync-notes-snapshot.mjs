/**
 * Copies the application notes from a CMS into the committed snapshot, and
 * nothing else — the other pages keep whatever the snapshot already holds.
 *
 * The notes are authored in `apps/cms/src/content/application-notes/*.json`.
 * Load them into a local CMS first (`SEED_ONLY=application-notes pnpm --filter
 * cms seed:inner`), start it, then run this with PAYLOAD_URL pointing at it:
 *
 *   pnpm --filter web sync:notes [slug ...]
 *
 * Give the last part of one or more addresses to copy only those notes; "hub"
 * is the listing page. With none given, every note and the hub are copied.
 */
import { copyFile, readFile, writeFile } from 'node:fs/promises'

const CMS = (process.env.PAYLOAD_URL ?? 'http://localhost:3010').replace(/\/+$/, '')
const HUB = 'solutions/application-notes'
const SNAPSHOT = new URL('../src/data/snapshot.json', import.meta.url)
const MEDIA_FROM = new URL('../../cms/media/', import.meta.url)
const MEDIA_TO = new URL('../public/cms/', import.meta.url)

const res = await fetch(`${CMS}/api/pages?limit=300&depth=2`)
if (!res.ok) throw new Error(`${res.status} from ${CMS} — is the CMS running?`)

const wanted = process.argv.slice(2).map((name) => (name === 'hub' ? HUB : `${HUB}/${name}`))
const pages = (await res.json()).docs
  .filter((page) => (wanted.length ? wanted.includes(page.slug) : page.slug === HUB || page.slug.startsWith(`${HUB}/`)))
  .sort((a, b) => (a.application?.order ?? 0) - (b.application?.order ?? 0))

const absent = wanted.filter((slug) => !pages.some((page) => page.slug === slug))
if (absent.length || !pages.length) throw new Error(`not in the CMS: ${absent.join(', ') || 'any note'}`)

/** Uploads are served from public/cms on the site. */
const files = new Set()
const localise = (value) => {
  if (Array.isArray(value)) return value.map(localise)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localise(v)]))
  const file = typeof value === 'string' && /\/api\/media\/file\/([^/?]+)$/.exec(value)
  if (!file) return value
  files.add(decodeURIComponent(file[1]))
  return `/cms/${file[1]}`
}

const snapshot = JSON.parse(await readFile(SNAPSHOT, 'utf8'))
const existing = snapshot.collections.pages
let nextId = Math.max(...existing.map((page) => Number(page.id) || 0)) + 1

for (const page of pages) {
  const copy = localise(page)
  const index = existing.findIndex((doc) => doc.slug === page.slug)
  if (index === -1) existing.push({ ...copy, id: nextId++ })
  else existing[index] = { ...copy, id: existing[index].id, createdAt: existing[index].createdAt }
  console.log(`${index === -1 ? 'added' : 'updated'} /${page.slug}`)
}

for (const file of files) await copyFile(new URL(file, MEDIA_FROM), new URL(file, MEDIA_TO))
await writeFile(SNAPSHOT, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`${files.size} pictures copied`)
