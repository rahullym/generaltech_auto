/**
 * Structured data for an application note: TechArticle + BreadcrumbList. The
 * note's FAQ block publishes the FAQPage node itself.
 */
import type { Page } from './types'

const SITE = 'https://www.generaltechautomation.ae'
const HUB = 'solutions/application-notes'

export const isNote = (page: Page): boolean => page.slug.startsWith(`${HUB}/`)

export const noteSchema = (page: Page) => {
  const url = `${SITE}/${page.slug}`
  const organisation = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'General Tech Automation', url: `${SITE}/` }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${url}#article`,
        headline: page.title,
        description: page.meta?.description,
        url,
        mainEntityOfPage: url,
        datePublished: page.createdAt,
        dateModified: page.updatedAt,
        author: organisation,
        publisher: organisation,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumbs`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Application Notes', item: `${SITE}/${HUB}` },
          { '@type': 'ListItem', position: 3, name: page.application?.cardTitle || page.title, item: url },
        ],
      },
    ],
  }
}
