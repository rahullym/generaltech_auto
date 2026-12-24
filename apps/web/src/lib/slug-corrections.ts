/**
 * Article addresses that were saved wrongly in the CMS.
 *
 * Every response is corrected as it is read, and an article is looked up under
 * its stored address when the right one finds nothing, so the site is correct
 * whether or not the entry has been fixed in the CMS (`scripts/aws-content-fixes.yml`
 * does that on the AWS copy). Old addresses redirect: see `redirects` in
 * astro.config.mjs.
 */
const STORED: Record<string, string> = {
  'plc-programming-cost-uae': 'httpswwwgeneraltechautomationaeblogplc-programming-cost-uae',
}

export const storedSlug = (slug: string): string | undefined => STORED[slug]

export const correctSlugs = (body: string): string =>
  Object.entries(STORED).reduce((text, [right, wrong]) => text.replaceAll(`"${wrong}"`, `"${right}"`), body)
