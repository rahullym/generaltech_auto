import type { LinkValue } from './types'

/** Route prefix each collection is served under by Astro. */
const PREFIX: Record<string, string> = {
  pages: '',
  posts: '/blog',
}

/** Builds the frontend path for a collection document. */
export const pathFor = (collection: string, slug: string): string => {
  if (collection === 'pages') return slug === 'home' ? '/' : `/${slug}`
  return `${PREFIX[collection] ?? ''}/${slug}`
}

/**
 * Resolves a Payload link field to an href, whether it points at an internal
 * document (possibly returned as a bare id when depth is 0) or an external URL.
 */
export const resolveHref = (link?: LinkValue | null): string => {
  if (!link) return '#'

  if (link.type === 'custom' || (!link.reference && link.url)) {
    return link.url || '#'
  }

  const ref = link.reference
  if (!ref) return '#'

  const value = ref.value
  if (typeof value === 'string') {
    // depth=0 leaves the relationship unpopulated; nothing to link to.
    return '#'
  }

  return value?.slug ? pathFor(ref.relationTo, value.slug) : '#'
}

/** Whether a nav link should be highlighted for the current pathname. */
export const isActive = (href: string, pathname: string): boolean => {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')

export const formatDate = (value: string, locale = 'en-US'): string =>
  new Date(value).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

/** Reading time in minutes, from a plain-text body. */
export const readingTime = (text: string): number =>
  Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 225))
