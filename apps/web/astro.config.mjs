// @ts-check
import { readdir, readFile, writeFile } from 'node:fs/promises'

import node from '@astrojs/node'
import vercel from '@astrojs/vercel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, envField } from 'astro/config'

// AWS Amplify Hosting (`pnpm --filter web build:amplify`). The adapter is only
// loaded there, so Vercel and Node builds do not need it.
const onAmplify = process.env.DEPLOY_TARGET === 'amplify'
const amplify = onAmplify ? (await import('@aws-amplifygen3/adapter-astro')).default : null

/**
 * The /admin, /api and /_next proxy that Vercel gets from scripts/proxy-cms.mjs.
 * @type {import('astro').AstroIntegration}
 */
const amplifyRoutes = {
  name: 'amplify-routes',
  hooks: {
    'astro:config:setup': ({ injectRoute, addMiddleware }) => {
      const entrypoint = './src/lib/amplify/cms-proxy.ts'
      for (const pattern of ['/admin/[...path]', '/api/[...path]', '/_next/[...path]']) {
        injectRoute({ pattern, entrypoint, prerender: false })
      }
      addMiddleware({ entrypoint: new URL('./src/lib/amplify/host.ts', import.meta.url), order: 'pre' })
    },
    // The adapter lists its route for static files after the pages' own
    // catch-all, `[...slug]`, which then answers 404 for everything in public/.
    // Name those files and folders ahead of it.
    'astro:build:done': async () => {
      const file = new URL('./.amplify/deployment-manifest.json', import.meta.url)
      const manifest = JSON.parse(await readFile(file, 'utf8'))
      const entries = await readdir(new URL('./public/', import.meta.url), { withFileTypes: true })
      const compute = { kind: 'compute', computeName: 'default' }
      manifest.routes.unshift(
        ...entries.map((entry) => ({
          source: `^/${entry.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${entry.isDirectory() ? '/.+' : ''}$`,
          target: { kind: 'static', cacheControl: 'public, max-age=3600' },
          fallback: compute,
        })),
      )
      await writeFile(file, JSON.stringify(manifest, null, 2))
    },
  },
}

export default defineConfig({
  // Canonical origin. Everything that has to name the site absolutely — the
  // canonical link, og:url, robots.txt, the sitemap — is built from this, so
  // getting it wrong is not cosmetic: production was publishing
  // `<link rel="canonical" href="http://localhost:4331/…">` on every page,
  // because PUBLIC_SITE_URL is not set on the host and the localhost default
  // was taking its place. Vercel exposes the project's production hostname at
  // build time, so the deployed site names itself correctly whether or not the
  // variable is set. Set PUBLIC_SITE_URL to override — that is what to use once
  // the real domain points here.
  site:
    process.env.PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:4331'),

  // SSR: content is read from Payload on each request, so edits go live
  // immediately. Individual routes can still opt into `prerender = true`.
  output: 'server',

  redirects: {
    // Sample text from the first setup; the real page is /about_us.
    '/about': '/about_us',
    // Saved with the whole address as its slug. See src/lib/slug-corrections.ts.
    '/blog/httpswwwgeneraltechautomationaeblogplc-programming-cost-uae': '/blog/plc-programming-cost-uae',
  },

  // Vercel sets VERCEL=1 in its build container. Everywhere else — local
  // `pnpm start`, Docker, a plain VPS — the standalone Node server is what
  // runs, so the adapter is chosen rather than swapped.
  adapter: process.env.VERCEL ? vercel() : amplify ? amplify() : node({ mode: 'standalone' }),
  integrations: onAmplify ? [amplifyRoutes] : [],

  // On Amplify Astro has to be told which addresses it answers for. Otherwise it
  // takes every request for "localhost" and its cross-site check then refuses
  // picture uploads sent from the admin panel.
  ...(onAmplify
    ? {
        security: {
          allowedDomains: ['www.generaltechautomation.ae', 'generaltechautomation.ae', '**.amplify.app'].map(
            (hostname) => ({ hostname, protocol: 'https' }),
          ),
        },
      }
    : {}),

  env: {
    schema: {
      PAYLOAD_URL: envField.string({
        context: 'server',
        access: 'secret',
        default: 'http://localhost:3010',
      }),
      PAYLOAD_PREVIEW_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      PAYLOAD_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      // Where the images in the snapshot are read from, when that is not the
      // Vercel Blob store their links name. On AWS: /api/media/file
      SNAPSHOT_MEDIA_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      PUBLIC_SITE_URL: envField.string({
        context: 'client',
        access: 'public',
        default: 'http://localhost:4331',
      }),
      // Web3Forms access key for the contact form. The browser posts enquiries
      // straight to Web3Forms, which emails them to the address the key was
      // created for. The key is public by design: it ships in the page and
      // can only submit to that inbox. See components/blocks/Contact.astro.
      PUBLIC_WEB3FORMS_ACCESS_KEY: envField.string({
        context: 'client',
        access: 'public',
        default: 'f3f5e52e-292b-49e9-a334-20c4af081586',
      }),
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
})
