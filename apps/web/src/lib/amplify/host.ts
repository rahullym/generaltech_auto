/**
 * AWS Amplify only.
 *
 * - One address per site: the domain without "www" redirects to the one with it,
 *   as Vercel's domain settings do.
 * - Keeps the *.amplify.app test address out of search engines.
 */
import { defineMiddleware } from 'astro:middleware'

export const onRequest = defineMiddleware(async ({ url }, next) => {
  if (url.hostname === 'generaltechautomation.ae') {
    return new Response(null, {
      status: 308,
      headers: { Location: `https://www.generaltechautomation.ae${url.pathname}${url.search}` },
    })
  }

  const response = await next()
  if (!url.hostname.endsWith('.amplify.app')) return response

  const headers = new Headers(response.headers)
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
})
