# Advantech Application Notes — design

**Intent.** Four Advantech-based application notes (water/pumping telemetry, unmanned substation, pump PdM & vibration, remote tank farm) published at `/solutions/application-notes/<slug>`, with a listing hub at `/solutions/application-notes`, a featured grid on the homepage, a BOM table with exact part numbers, and quote / WhatsApp CTAs on +971 50 108 2323. Lead generation and SEO for Advantech part-number searches in the UAE/MEA.

**Goals.** All four notes live with overview, challenge, architecture, BOM table, CTAs, meta title/description; cross-links to related pages; responsive; no new infrastructure.
**Non-goals.** Hosting PDF datasheets (a "Request datasheet" WhatsApp link stands in); changing the site's office phone number elsewhere; a new collection or route handler.
**Anti-goals.** A parallel content system beside the existing application examples; copy that invents client results.

## Approaches considered

1. **Pages of kind "Application example" under a `solutions/application-notes/` slug prefix, plus one new `bom` block** — chosen. Reuses the whole existing pipeline: JSON authoring → `seed:inner` → Pages → `[...slug].astro` → BlockRenderer, the card fields, SEO meta, snapshot fallback. New code is one block (CMS + Astro + migration), one `source` filter on the Application Index block, and a `[label](url)` link in authored prose.
2. A new `kind: 'applicationNote'` with its own tab and listing helper — more schema, same output; rejected.
3. Rich-text tables for the BOM via Lexical's table feature — needs the table feature enabled, renderer support, and gives editors a free-form grid with no part-number semantics; rejected.

## Decisions (mine)

- Content authored in `apps/cms/src/content/application-notes/*.json`, same shape as `content/applications`, seeded by `seed:inner`. Datasheet and quote links go to `https://wa.me/971501082323?text=…` and `tel:+971501082323`; "Request a technical quote" goes to `/contact_us`.
- `bom` block: `eyebrow`, `heading`, `intro`, `rows[]{partNumber, role, description}`, `footnote`. The Astro component renders a table on wide screens and stacked cards on phones, with a per-row "Request datasheet" WhatsApp link and the two CTAs under it.
- Application Index block gains `source`: `applications` (default; excludes the notes) or `notes`. The hub page and the homepage featured grid use `notes`; `/applications` is unchanged.
- Header gets a top-level "Application Notes" item (navItems max 8; this is the 8th). Homepage gets a notes grid inserted after its services carousel by the seed, only if absent, so admin edits elsewhere on the page survive.
- Cross-links are internal (products, brands, services, related application examples); external Advantech product URLs are not guessed.
- Migration generated against the local Docker Postgres, applied in production by `pnpm deploy:cms` (its build runs `payload migrate`). Content seeded against the production database, then the snapshot refreshed if live is a superset of it.

## Left to the builder
Exact copy of each note (from the brief), diagram node choices, which existing photo each card uses.
