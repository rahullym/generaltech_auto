# General Tech Automation

Marketing site, blog and documentation built on **Astro 7** (frontend) and
**Payload 3** (CMS), in a pnpm workspace.

## Architecture

```
apps/
  cms/    Payload 3.88 on Next.js 16 — admin panel + REST/GraphQL API
  web/    Astro 7 — SSR frontend, consumes the CMS over REST
```

Payload's admin panel is a Next.js app, so it cannot run inside Astro. The two
apps deploy independently; Astro talks to Payload over HTTP.

| | URL (dev) |
|---|---|
| Website | http://localhost:4331 |
| Admin panel | http://localhost:3010/admin |
| REST API | http://localhost:3010/api |
| GraphQL | http://localhost:3010/api/graphql |

## Getting started

```bash
# 1. Database
pnpm db:up                    # Postgres 17 in Docker on :5434

# 2. Environment
cp .env.example apps/cms/.env
cp .env.example apps/web/.env
openssl rand -base64 32       # paste into PAYLOAD_SECRET in apps/cms/.env
# Use the same PAYLOAD_PREVIEW_SECRET value in both .env files.

# 3. Install, migrate, seed, run
pnpm install
pnpm --filter cms migrate     # apply the initial schema
pnpm --filter cms seed        # demo content + admin user
pnpm dev                      # starts both apps
```

The seed creates `admin@example.com` / `changeme123` — change it before
deploying anywhere. Override with `SEED_EMAIL` and `SEED_PASSWORD`.

Open http://localhost:3010/admin to edit, http://localhost:4331 to view.

### Ports

`3000`, `4321` and `5432` were already in use on the original dev machine, so
this project uses **3010** (CMS), **4331** (web) and **5434** (Postgres).
Change them in `apps/*/package.json`, `docker-compose.yml` and the `.env` files.

### First content

The homepage reads the **Page** with slug `home`. The seed creates it; edit it
in the admin panel and reload the site to see changes immediately (SSR).

## Content model

**Collections**
- `pages` — block-based page builder (Hero, Rich Text, Media, Feature Grid,
  Service Index, Industries, Process Steps, Stats, Coverage, Logo Wall, Why Us,
  CTA, Contact, FAQ)
- `posts` — blog, with categories, tags, authors and `publishedAt`
- `docs` — self-nesting documentation tree via `parent` + `order`
- `categories`, `media`, `users`

**Globals** — `header`, `footer`, `site-settings`

Pages, posts and docs all have drafts + autosave enabled.

## Draft preview

Payload's Preview button and live-preview iframe point at
`/api/preview?secret=…&path=…` on the Astro app, which validates the shared
secret, sets an httpOnly cookie, and redirects. Routes then read drafts using
`PAYLOAD_API_KEY`.

To enable it:
1. In the admin panel, open a user, tick **Enable API Key**, copy the key.
2. Set `PAYLOAD_API_KEY` in `apps/web/.env`.
3. Set the same `PAYLOAD_PREVIEW_SECRET` in both `.env` files.

Exit preview at `/api/exit-preview`.

## Page copy

The site's pages carry client-approved copy, which is treated as immutable —
headings, sentences and terminology are the source documents', and only their
arrangement into blocks belongs to this repo.

| Page | Slug | Seeded by |
|---|---|---|
| Home | `home` | `apps/cms/src/scripts/seed-homepage.ts` |
| About Us, Products, Brands, Services, Applications, Contact Us | `about_us`, `products`, `brands`, `services`, `applications`, `contact_us` | `apps/cms/src/scripts/seed-pages.ts` |

The copy for the six pages lives in `apps/cms/src/content/pages/*.ts`, one module
each, so a module can be read against its source document without reading past
any plumbing. Re-run `pnpm --filter cms seed:pages` after editing one, then
`pnpm --filter web snapshot` so the deployed site picks it up.

Slugs are not normalised beyond a tidy-up: `about_us` and `contact_us` keep
their underscores because the live navigation points at them.

The 16 service pages and 20 application examples are Pages too, with their
**Page type** set to *Service* or *Application example*. Their copy was imported
from `apps/cms/src/content/services/*.json` and
`apps/cms/src/content/applications/*.json` by `pnpm --filter cms seed:inner`,
which replaces each page it loads — so it is for rebuilding a database, not for
editing; edits belong in the admin panel. An application example's card on
`/applications` comes from the **Card** tab on its page, a service's old paths
(which redirect to it) from its **Service** tab, and the short labels in the
Services menu from the header's dropdown items.

## Hosting

| | |
|---|---|
| Website | Vercel project `generaltech-auto-cms` (the name predates the split) — deploys from `main` |
| CMS | Vercel project `generaltech-auto-admin` — the admin panel is at https://www.generaltechautomation.ae/admin |
| Database | Neon Postgres `generaltech-auto-cms-db`, Frankfurt, connected to the CMS project |
| Uploads | Vercel Blob store `generaltech-auto-cms-media`, connected to the CMS project |

The CMS is deployed from a working tree, not from git, because both projects
build from this repo and the root `vercel.json` belongs to the website:

```bash
pnpm deploy:cms       # payload migrate && next build, on Vercel
```

It only needs redeploying when `apps/cms` changes; content edits need nothing.

The website proxies `/admin`, `/api` and `/_next` to the CMS deployment
(`scripts/proxy-cms.mjs`, run by the website's build), which is why the panel
sits on the site's own domain. The website itself reaches the CMS at
`https://generaltech-auto-admin-origin.vercel.app` — that is its `PAYLOAD_URL` —
and the CMS's other hostname, `generaltech-auto-admin.vercel.app`, redirects
`/admin` to the site.

The panel's own scripts and styles do **not** go through that proxy: the CMS
is built with Next's `assetPrefix` set to `NEXT_PUBLIC_ASSET_URL` (the origin
hostname above, set on the CMS project), so the admin HTML links to them on
the CMS's hostname directly. The website project hosted the CMS before the
split, and once those deployments expired Vercel answered 410 Gone on the
site's domain for every `/_next/static` path they had contained — chunk names
are content hashes, so that was most of each new build, and the panel came up
blank. See the comment in `apps/cms/next.config.mjs`.

The website reads the CMS named by `PAYLOAD_URL` on every render and the CDN
holds each page for a minute, so a published edit is live about a minute later.
If the CMS cannot be reached, or takes longer than eight seconds, the site
answers from `apps/web/src/data/snapshot.json` instead. Refresh that fallback
from the hosted CMS now and then:

```bash
PAYLOAD_URL=https://generaltech-auto-admin-origin.vercel.app pnpm --filter web snapshot
```

### AWS

A copy of both apps runs on AWS Amplify Hosting (account 807770661892,
us-east-1) on test addresses only; the domain is still served by Vercel. The
same code builds for both hosts.

| | |
|---|---|
| Website | Amplify app `generaltech-auto`, `apps/web/amplify.jsonc` |
| CMS | Amplify app `generaltech-auto-admin`, `apps/cms/amplify.jsonc` |
| Database | `generaltech_auto` on the shared RDS server `teknoppy-website-dbs` |
| Uploads | S3 bucket `generaltech-auto-media-807770661892`, served by the CMS at `/api/media/file/<name>` |

```bash
aws amplifygen3 deploy --app generaltech-auto --env preview --filter apps/web --config amplify.jsonc
```

`--env production` is the version the domain will use (`generaltech-auto.amplify.app`
and `generaltech-auto-admin.amplify.app`); `--env preview` is the test copy. Only the
website app gets the domain. It passes `/admin`, `/api` and `/_next` to the CMS app, so
the live CMS has `FRONTEND_URL` and `NEXT_PUBLIC_SERVER_URL` set to
`https://www.generaltechautomation.ae`: sign in there, not on its amplify.app address.

Website variables (`aws amplifygen3 var set`, then deploy again):

- `PAYLOAD_URL` — the CMS's address. Pages read it, and `/admin`, `/api` and
  `/_next` are proxied to it (`apps/web/src/lib/amplify/cms-proxy.ts`). Never
  point it at a CMS with an empty database: that is a successful answer, not an
  outage, so the blog and docs lists would be blank. Remove the variable
  (`aws amplifygen3 var unset`) and redeploy to serve the snapshot alone.
- `SNAPSHOT_MEDIA_URL` — `/api/media/file`, so images named in the snapshot come
  from the S3 bucket instead of Vercel Blob. Leave it unset on Vercel.
- Pages never print the CMS's own address: `apps/web/src/lib/payload.ts` turns its
  media links into `/api/media/file/…` on this site.
- `PUBLIC_SITE_URL` — the live address, for canonical links and the sitemap.
- `PAYLOAD_API_KEY`, `PAYLOAD_PREVIEW_SECRET` — only for draft previews.

`scripts/aws-db-copy.yml` replaces the AWS database with a fresh copy of Neon;
run it again right before moving the domain, because edits made in the live
admin after the last copy are not on AWS. Then run `scripts/aws-content-fixes.yml`,
which corrects mistakes in the live content.

## Contact form

The contact page posts straight from the browser to
[Web3Forms](https://web3forms.com), which emails each enquiry to the inbox its
access key was created for. The key is public by design and lives in
`PUBLIC_WEB3FORMS_ACCESS_KEY` (default in `apps/web/astro.config.mjs`); to send
enquiries somewhere else, change the address in the Web3Forms dashboard or use
a key made for the new inbox.

The form carries Web3Forms' `botcheck` honeypot. If Web3Forms cannot be reached,
the page composes the enquiry into the sender's own mail client instead, so the
form is never a dead end.

## Common tasks

```bash
pnpm dev              # both apps
pnpm dev:cms          # Payload only
pnpm dev:web          # Astro only
pnpm build            # build both apps (no database needed)
pnpm migrate          # apply pending migrations
pnpm typecheck        # every workspace
pnpm generate:types   # regenerate payload-types.ts after schema changes
pnpm --filter cms seed        # re-seed demo content (idempotent)
pnpm --filter cms seed:home   # reload the approved homepage copy (idempotent)
pnpm --filter cms seed:pages  # reload About/Products/Brands/Services/Applications/Contact (idempotent)
pnpm --filter cms seed:inner  # reload the 16 service pages and 20 application examples (idempotent)
pnpm --filter cms seed:chrome # reload logo, photography, brand wall, nav + footer
pnpm --filter cms migrate     # apply pending migrations
pnpm --filter cms migrate:fresh --force-accept-warning   # drop + rebuild
```

Scripts run with `payload run` must use **top-level `await`** — `payload run`
exits as soon as module evaluation finishes, so a floating promise is silently
dropped. See `apps/cms/src/seed.ts`.

### Schema changes

In development the Postgres adapter uses `push: true` (gated on
`NODE_ENV=development`), so schema edits apply automatically while `pnpm dev`
runs. Before deploying, capture them as a migration:

```bash
pnpm --filter cms migrate:create
```

The initial schema is committed as `apps/cms/src/migrations/*_initial.ts`.

Migrations are **not** part of `pnpm build` — building must not require a
database. Apply them as a release step instead:

```bash
pnpm build            # compile (no DB)
pnpm migrate          # apply migrations
pnpm --filter cms start
```

`pnpm --filter cms deploy` does the last two together.

> On a machine where you have run `pnpm dev`, Payload records a `dev` row in
> `payload_migrations` and `payload migrate` will interactively warn about
> possible data loss. That prompt does not appear against a database that was
> only ever migrated.

## Design system

The frontend uses the same design language as the generaltech.ae marketing
site, so the two read as one brand.

**Tokens** (`apps/web/src/styles/global.css`)

| | |
|---|---|
| Red | `#ed1c25` — `bg-general-red`, `text-general-red` |
| Black / white | `#000` / `#fff` — `general-black`, `general-white` |
| Body text | `#1a1a1a`, muted copy `text-gray-700` |
| Font | Manrope 300–800 for everything; DM Sans **only** for italics (Manrope has no italic face, so `.italic` swaps the family) |

**Layout rhythm**

- Section: `py-32 px-6 md:px-12`, container `max-w-7xl mx-auto`.
- Eyebrow: a 2px red rule + `text-[11px] font-bold tracking-[0.25em] uppercase`.
- Section heading: `text-4xl sm:text-5xl lg:text-[72px] font-black tracking-tight leading-[0.95]`.
- Cards: `rounded-2xl border border-gray-100`, lifting on hover, with a red rule
  that grows to full width.
- Buttons: `rounded-xl px-8 py-5 text-[13px] font-bold uppercase tracking-[0.1em]`.
- Dark sections (hero, CTA, footer) are pure black with `text-white/50` copy.

**Red italic accent.** Headings set their last words in red DM Sans italic.
Editors mark that part by wrapping it in asterisks:

```
Numbers you can *count on.*
```

`splitAccent()` in `apps/web/src/lib/accent.ts` does the split; a heading with no
asterisks renders entirely in black.

**Caption headings.** Card, panel and step titles carry the same two tones:
`CaptionHeading.astro` sets the closing word of a title in red italic, so a
service card reads "PLC Programming and Control Logic *Design*" under a section
heading that reads "Our Automation Engineering *Services*". Captions come from
CMS fields and content files as plain strings, so `splitCaption()` finds that
word rather than waiting for a marker — only on a title-cased caption, never on
a sentence-cased one ("Call logged and triaged" stays whole) and never on a
single word. An explicit `*…*` still wins where an editor wants a different
split. Place names are left alone: the coverage block does not use it.

**Motion.** Anything with `.reveal-item opacity-0 translate-y-8` fades up when it
scrolls into view — one IntersectionObserver in `Base.astro` drives them all, and
re-runs after every view transition. Section headers marked `sticky` pin under the
nav and collapse to their title on desktop. Page navigations show a red progress
bar at the top.

**Chrome.** The nav is fixed: a black contact strip over a white header that
shrinks on scroll. Pages that do not open with a dark hero pass nothing and get a
spacer; pages that do pass `heroFirst` to `Base.astro`.

The Payload admin panel picks up Manrope and the red primary button from
`apps/cms/src/app/(payload)/custom.scss`.

## Homepage content

The approved homepage copy ("Industrial Automation Engineering Company in UAE")
lives in `apps/cms/src/scripts/seed-homepage.ts` and is loaded into the `home`
page with `pnpm --filter cms seed:home`. Re-running it replaces the page, so any
edits made in the admin panel are overwritten — edit the script, or drop it, once
the copy is being maintained in the CMS.

Its structured data is separate: `apps/web/src/lib/home-schema.ts` holds the
ProfessionalService + WebPage + FAQPage `@graph` verbatim, rendered into `<head>`
by `pages/index.astro`. Because that graph already declares an FAQPage, the page
passes `faqSchema={false}` to `BlockRenderer` so the FAQ block does not publish a
second, conflicting copy.

An SEO `meta.title` is used as the complete `<title>` (no site-name suffix) via
`exactTitle` on `Base.astro`.

### The home banner

The Hero block has a `banner` variant: a full-screen section with crossfading
background photography (`images`), the eyebrow rule, the headline with its red
italic accent, a strapline, up to three buttons, slide dots, and a scrolling
marquee of partner marks (`marqueeLogos`). The crossfade and dots are driven by
the script in `components/blocks/Hero.astro`; the marquee animation and the
mark treatment that drops each logo's white field out live in `global.css`.

The other variants are unchanged: `centered` and `minimal` are the dark page
headers, `split` is the light two-column hero.

### Service cards

A Feature Grid renders as a `grid` or as a `carousel` that scrolls left to
right. The carousel track uses native overflow scrolling with CSS snap points,
so touch, trackpad and keyboard all work without a library; the arrows scroll by
exactly one card, a red rail fills to show position, and the track bleeds off the
right edge so the next card is always half-visible. The scrollbar itself is
hidden — the arrows and rail already say where you are.

Feature Grid entries take an `iconName` from a curated set (controller, SCADA
dashboard, HMI screen, network, connected, cabinet, machine, retrofit, shield,
gauge). The icons are inline SVG drawn by `components/blocks/FeatureGrid.astro`,
so they inherit the card's hover colour and stay sharp at any size — an uploaded
raster icon could do neither. A card falls back to an uploaded `icon`, then to
its index. Each card also carries a ghost index watermark and a red rule that
sweeps across its foot on hover.

### Long-form sections

The Rich Text block has an `editorial` layout: the copy sits beside a photo
collage (one or two images, either side, sticky on desktop) with a red crop-mark
outline behind the primary image. Two switches shape the copy itself:

- **`lede`** sets the opening paragraph as a standfirst — larger and near-black,
  so a long passage has an entry point instead of reading as flat grey.
- **`layout: split`** puts a sticky display heading (with its own `eyebrow` and
  `heading` fields, `*accent*` markers included) in a left column and the copy in
  a right one, on a light grey ground.
- **`numbered`** counts each paragraph, printing an `01`-style red index in the
  gutter with a hairline between beats — a CSS counter, so the copy itself is
  never touched.
- **`collapsible`** clamps the copy to ~260px behind a "Read more" toggle, with
  a fade at the cut. The clamp is applied in JavaScript, not CSS, so a reader
  without it still gets the whole passage; the toggle stays hidden when the copy
  is already short enough.

### Brand assets and chrome

`apps/cms/src/scripts/seed-chrome.ts` loads the identity taken from the live
generaltechautomation.ae site — logo (light and dark), homepage photography, the
65 partner logos, the seven-item nav with its 16-service dropdown, and the
footer's Quick Links / Services columns. It touches no body copy. Assets are read
from `ASSET_DIR` (defaults to the scratch directory they were staged in), and
media is matched by filename so re-running does not duplicate uploads.

Nav and footer links point at the live site's paths (`/about_us`, `/products`,
`/service/<slug>`, …). Those pages do not exist in this build yet, so they render
the 404 page until they are created.

Payload's `imageSizes` are width-only, so sharp scales each variant and keeps
the source aspect ratio — a 2:1 site photograph is never centre-cropped into a
square. `Picture` also takes a `raw` prop that skips the srcset entirely and
renders the original; the header, footer and logo wall use it, since logos must
not be resampled at all.

> Media uploaded before this change still carries its old cropped variants.
> Delete the file in the admin panel and re-run the seed to regenerate it.

## Adding a block

1. Define it in `apps/cms/src/blocks/` and export it from `blocks/index.ts`.
2. Add it to the `layout` field's `blocks` array in `collections/Pages.ts`.
3. Create the matching component in `apps/web/src/components/blocks/`.
4. Register it in `apps/web/src/components/BlockRenderer.astro`.

An unregistered `blockType` renders nothing and warns in dev.

## Notes

- Rich text is rendered by `apps/web/src/lib/lexical.ts`, a dependency-free
  Lexical → HTML converter. Extend the `switch` in `renderNode` for new node types.
- The frontend uses its own narrow types in `apps/web/src/lib/types.ts` to keep
  templates readable. Payload's exhaustive generated types are in
  `apps/cms/src/payload-types.ts` and can be imported as `@cms/payload-types`.
- `graphql` is pinned to 16.x — Payload's peer range excludes 17.
- Media uploads are written to `apps/cms/media/` locally and are gitignored.
  Wherever `BLOB_READ_WRITE_TOKEN` is set they go to Vercel Blob instead.
