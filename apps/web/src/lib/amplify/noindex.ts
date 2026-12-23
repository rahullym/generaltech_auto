/** AWS Amplify only: keeps the *.amplify.app test address out of search engines. */
import { defineMiddleware } from 'astro:middleware'

export const onRequest = defineMiddleware(async ({ request, url }, next) => {
  const response = await next()
  const hosts = [url.hostname, request.headers.get('x-forwarded-host'), request.headers.get('host')]
  if (!hosts.some((host) => host?.split(':')[0]?.endsWith('.amplify.app'))) return response

  const headers = new Headers(response.headers)
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
})
