/**
 * One-off: swap the old office number for +971 50 108 2323 in every page and
 * Site Settings, in place, so edits made in the admin panel survive (the
 * seeds would overwrite them). DRY_RUN=1 reports without writing.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const dry = !!process.env.DRY_RUN
const swap = (s: string) =>
  s
    .replace(/\+971 6 543 6933|\+971 6 5436933/g, '+971 50 108 2323')
    .replace(/\+971-6-543-6933/g, '+971-50-108-2323')
    .replace(/\+97165436933/g, '+971501082323')
const deep = (v: unknown): unknown =>
  typeof v === 'string'
    ? swap(v)
    : Array.isArray(v)
      ? v.map(deep)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)]))
        : v

const payload = await getPayload({ config })

const pages = await payload.find({ collection: 'pages', draft: true, depth: 0, limit: 1000, pagination: false })
for (const page of pages.docs) {
  const { id, createdAt, updatedAt, ...rest } = page
  const next = deep(rest) as typeof rest
  if (JSON.stringify(next) === JSON.stringify(rest)) continue
  console.log(`${dry ? '[dry] ' : ''}page ${page.slug} (${page._status})`)
  // Only a published latest version goes live; a pending draft stays a draft.
  if (!dry) await payload.update({ collection: 'pages', id, depth: 0, draft: page._status !== 'published', data: next })
}

const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
const { id: _sid, createdAt: _c, updatedAt: _u, ...settingsRest } = settings
const nextSettings = deep(settingsRest) as typeof settingsRest
if (JSON.stringify(nextSettings) !== JSON.stringify(settingsRest)) {
  console.log(`${dry ? '[dry] ' : ''}global site-settings`)
  if (!dry) await payload.updateGlobal({ slug: 'site-settings', depth: 0, data: nextSettings })
}

console.log('done')
process.exit(0)
