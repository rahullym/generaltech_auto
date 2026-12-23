import { NextResponse, type NextRequest } from 'next/server'

// AWS Amplify copy of the CMS (the live one stays on Vercel for now).
//
// - Keeps the amplify.app test address out of search engines.
// - Locks the admin while CMS_ADMIN_LOCKED=1 (set on Amplify only): only
//   reads of the REST API and the media files work. The panel, including its
//   first-user page, answers 404 and nothing can be written. Remove the variable and
//   redeploy to open the admin at cutover.
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// Everything not named here is closed. A list of closed paths instead would
// miss other spellings of them: `/%61dmin` is served as `/admin`.
const OPEN_PATHS = [/^\/api\/(?!graphql)/, /^\/_next\//, /^\/[\w-]+\.(png|svg|ico)$/]

function isLocked(request: NextRequest): NextResponse | null {
  if (process.env.CMS_ADMIN_LOCKED !== '1') return null
  if (!READ_METHODS.has(request.method)) {
    return NextResponse.json(
      { errors: [{ message: 'This copy of the CMS is read-only.' }] },
      { status: 403 },
    )
  }
  if (!OPEN_PATHS.some((path) => path.test(request.nextUrl.pathname))) {
    return new NextResponse('Not found', { status: 404 })
  }
  return null
}

export function proxy(request: NextRequest) {
  const response = isLocked(request) ?? NextResponse.next()
  // Amplify's CDN may hand the server its own origin host, so check every name.
  const hosts = [
    request.headers.get('x-forwarded-host'),
    request.headers.get('host'),
    request.nextUrl.hostname,
  ]
  if (hosts.some((host) => (host || '').split(':')[0].endsWith('.amplify.app'))) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
