/**
 * AWS Amplify only: serves /admin, /api and /_next from the CMS, as
 * `scripts/proxy-cms.mjs` does on Vercel. Amplify Hosting cannot proxy a path
 * to another origin from its routing table, so astro.config.mjs injects this
 * as an on-demand route when DEPLOY_TARGET=amplify. `/api/preview` and
 * `/api/exit-preview` are more specific routes and stay the website's.
 */
import { PAYLOAD_URL } from 'astro:env/server'

import type { APIRoute } from 'astro'

export const prerender = false

// Hop-by-hop headers, and ones fetch() sets itself.
const DROP_REQUEST = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
])
// fetch() has already decoded the body, so its encoding and length no longer apply.
const DROP_RESPONSE = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
  'set-cookie',
  // The CMS always answers from an amplify.app address and marks itself noindex.
  // That must not reach pictures on the live domain; ./host.ts decides instead.
  'x-robots-tag',
])

export const ALL: APIRoute = async ({ request, url, rewrite }) => {
  const origin = PAYLOAD_URL.replace(/\/+$/, '')
  // A bare /api is not the CMS's on Vercel either; it gets the site's own 404 page.
  if (!/^https:\/\//.test(origin) || /^\/(api|_next)\/?$/.test(url.pathname)) {
    return rewrite('/404')
  }

  const headers = new Headers()
  for (const [name, value] of request.headers) {
    if (!DROP_REQUEST.has(name.toLowerCase())) headers.set(name, value)
  }
  headers.set('x-forwarded-host', url.host)
  headers.set('x-forwarded-proto', url.protocol.replace(':', ''))

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  let upstream: Response
  try {
    upstream = await fetch(`${origin}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    })
  } catch {
    return new Response('The CMS could not be reached.', { status: 502 })
  }

  const out = new Headers()
  for (const [name, value] of upstream.headers) {
    if (!DROP_RESPONSE.has(name.toLowerCase())) out.set(name, value)
  }
  for (const cookie of upstream.headers.getSetCookie()) out.append('set-cookie', cookie)
  // Absolute redirects back to the CMS host stay on this site, as on Vercel.
  const location = out.get('location')
  if (location?.startsWith(origin)) out.set('location', location.slice(origin.length) || '/')
  // Uploads were cached for 30 days when Vercel Blob served them.
  if (upstream.status === 200 && url.pathname.startsWith('/api/media/file/')) {
    out.set('cache-control', 'public, max-age=2592000')
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: out,
  })
}
