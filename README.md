# sergn.io

A statically prerendered TanStack Start public site for coffee, wings, N/A beers,
reubens, and blog posts. Published content is read from Sanity only while the
site builds. Readers receive static HTML and transformed Sanity image URLs. The
nested `studio/` workspace is the authenticated Sanity editing interface.

## Local development

Use Node 22.12 or later. Copy the public configuration template, which already
carries the real public project identifiers:

```bash
cp .env.example .env.local
npm ci
npm run dev
```

`VITE_SANITY_PROJECT_ID` and `VITE_SANITY_DATASET` are public identifiers, not
secrets. The production build intentionally fails without them. Netlify must
provide both values in every production and deploy-preview build context.

For a complete local visual check before a Sanity project exists, use the
explicit fixture mode:

```bash
npm run build:fixtures
npm run preview
```

Fixture mode is rejected when `NETLIFY` is set. It is only a local development
and automated-check path, never a fallback for a missing production CMS
configuration.

Run the Studio with the same `.env.local` values:

```bash
npm run studio:dev
```

The Studio uses the editor's Sanity login. Do not put `SANITY_AUTH_TOKEN`, a
Sanity write token, a Netlify build-hook URL, or any draft-preview credential in
this repository or `.env.local`.

## Ranking entries

Every collection but the blog publishes as a ranking, best first. Coffee, wings,
N/A beers, and reubens each open in the Studio as a drag-and-drop list; the order
you leave it in is the order the site renders, and the rank badges on the page
are positions in that list, not a separate field to fill in.

Placing a new entry:

1. Create and publish it as usual. It arrives at the top of the list, so it is
   impossible to miss.
2. Open that collection's list in the Studio and drag it to where it belongs.

Drag order is stored per document in `orderRank`, a sparse LexoRank string, so
slotting an entry between two others rewrites one document rather than
renumbering everything below it.

`rating` stays independent of rank. It is what the page prints beside an entry,
not what sorts them - two entries can share a rating and still have a settled
order, and an unrated entry still holds a rank.

The build refuses to publish a ranked entry with no rank, naming the document
and the list to drag it in. `src/lib/content-contract.ts` is where that check
lives, alongside the rest of the content contract.

### Backfilling a collection that predates its ranking

Entries published before a collection became a ranking carry no `orderRank`, so
the first build after the switch fails on every one of them. Open that
collection's list in the Studio and choose **Reset Order**: it ranks each entry
it finds in one transaction, and dragging from there is the normal flow. Do this
before merging the change that makes the collection ranked, or the deploy that
ships it is the build that breaks.

## Checks

```bash
npm run typecheck
npm run lint
npm run check:format
npm test
npm run build:fixtures
npm run build
npm run test:e2e
```

`npm run lint` requires `const name = () => ...` over `function name() {...}`,
with an implicit return when the body is one expression. Function declarations
are only reported, never rewritten: converting one that is used before its
definition breaks the code, so move it up first. `npm run lint:fix` rewrites
implicit returns only, and formats the files it changes. It compiles each file
before and after, and leaves the file alone unless the output is identical, so
use it rather than `eslint --fix`, which skips that check. On a PR from this
repo, CI's `autofix` job runs the same command and pushes a
`style: Apply eslint autofixes` commit to the branch (pull before pushing again).
A function that has to stay a declaration, like an overloaded one, gets an inline
`eslint-disable-next-line` with the reason.

`npm run build:fixtures` verifies static prerendering, dynamic detail-route
output, and sitemap generation.

`npm run build` (with `.env.local` in place) builds against the live public
Sanity dataset over the network. It must succeed even while that dataset holds
no documents: `scripts/assert-static-output.mjs` then requires every collection
index to prerender its heading and empty-state message instead of nothing. CI
runs this as the `build-live-sanity` job.

Content coming back from Sanity is checked against the shape the site renders
with before anything is rendered. `src/lib/content-types.ts` declares fields
like a coffee's `bagSize` or a post's `body` as non-optional, but GROQ returns
whatever the dataset holds, so `src/lib/content-contract.ts` enforces that
promise on every fetch: required fields must be present and non-blank, slugs
must be URL-safe and unique within their collection, and every image must carry
alt text. A violation fails the build naming the collection, slug, document id
and field, and the message is printed to stderr because the prerenderer reports
a throwing loader only as `Failed to fetch /coffee/: Internal Server Error`. An
empty dataset passes trivially; the first real document that cannot render
correctly fails loudly instead of shipping as a blank section or a dead URL.

Anything authorable in the Studio has to reach the page. Every field the GROQ
projections fetch is either rendered by `src/components/content-detail.tsx` or
listed in the `notRenderedInBody` table in `src/components/content-detail.test.tsx`
with a reason (Sanity system fields, head-only SEO overrides, image identity
carried by `src` and `srcset`). The test walks each fixture document's leaf
values, formats them the way the page would, and fails naming any value that
never made it into the markup, so a new Studio field cannot be fetched and then
silently dropped.

`npm run test:e2e` runs the Playwright suite against a fixtures build, including
`e2e/a11y.spec.ts`, which fails on any axe-core WCAG 2.2 A/AA violation across a
representative page of each template and pins the landmark, single-`h1`, and
skip-link focus contract, and `e2e/performance.spec.ts`, which pins the font
loading path and the hero image's eager/intrinsic-size attributes.

Beyond axe, the build asserts the screen-reader semantics axe cannot see in
static markup: every prerendered page opens with exactly one `<h1>` and never
skips a heading level, and every `<time>` carries a machine-readable `datetime`
attribute (its visible text is a localised string). Card grids render as
labelled `<ul>` lists so assistive tech announces an item count, and repeated
links such as "See all" carry a per-collection `aria-label`.

Every page ships a social preview image. `pageHead()` uses the content's own
image when it has one and otherwise falls back to `public/og-image.png`, so the
home page, the collection indexes, and any unillustrated entry still preview as
a `summary_large_image` card instead of a bare line of text. That default is
rendered by `node scripts/generate-og-image.mjs` (Playwright screenshots an HTML
template in the site's own type and palette), and the build asserts the file
ships, is a real PNG, is 1200x630, and that every prerendered page names an
absolute `og:image`, `og:image:alt`, and `twitter:image`.

The head is what a search result and a link preview are built from, so the
build reads it back from every indexable page (`scripts/search-head.mjs`): each
of the title, description, canonical, Open Graph and Twitter tags appears
exactly once, without stray spaces, `og:url` equals the canonical and the URL
the page is served at, and the Twitter tags repeat the Open Graph ones. A detail
page is titled by the entry, then its collection, then the site ("Hamel | Maple
Syrup | sergn.io"), so a bare name says what it is in a search result; the
collection is the one its breadcrumb names. A review's description says what
kind of review it is and the grade the page shows ("Maple syrup review, graded
A: ..."), and the build fails if it claims a grade the page does not show or
leaves out one it does. A description may not just repeat the title. A preview
photo taken from the page is described by the alt text the page gives it, not
by the entry's name. Only the 404 page may carry `noindex`, nothing may opt out
of snippets, and the 404 page declares no canonical or `og:url`, since it
answers every unknown URL. `public/robots.txt` must keep its `Sitemap:` line
and must not disallow the whole site for `User-agent: *`; the per-bot policy is
still open ([docs/aeo.md](docs/aeo.md#open-questions-for-the-user), Q1 to Q3).
Every image needs alt text, and a responsive one needs `sizes`.

Saving the site to a phone home screen is covered too. `public/favicon.svg` is
ignored by both iOS and Android there, so the root head also links an
`apple-touch-icon` and `public/site.webmanifest`, and declares a `theme-color`
that matches the manifest's `theme_color`. The PNGs (180x180, 192x192, 512x512)
are rendered by `node scripts/generate-app-icons.mjs` from the same mark as the
favicon. The build asserts the manifest is valid JSON with a name, `start_url`
and `theme_color`, that its 192 and 512 icons exist at exactly those sizes, that
the apple-touch-icon is 180x180, and that every prerendered page links both and
declares a `theme-color` equal to the manifest's.

The blog publishes an RSS 2.0 feed at `/feed.xml`, and every page links it with
a `rel="alternate"` autodiscovery tag so a reader can subscribe from whichever
URL it is handed. `scripts/generate-feed.mjs` runs after `vite build` and builds
the channel by reading the `Article` JSON-LD back out of the prerendered blog
pages, so the feed can never describe a post the site does not serve and an
empty dataset simply yields an empty channel. `lastBuildDate` comes from the
newest post rather than the clock, so an unchanged rebuild produces a
byte-identical feed. The build asserts the document is well-formed RSS 2.0 with
a channel title, link, description and `atom:link` self reference, that its item
count matches the number of prerendered blog posts, and that every item points
at a real permalink with a matching `guid` and a parseable `pubDate`.

The build cross-checks the site's URL graph against itself. Every internal
`<a href>` in the prerendered output must resolve to a page the build emitted or
a file it wrote, every fragment link must match an element `id` on the page it
points at (the skip link is exactly this shape), and no internal link may carry
a trailing slash, which would send crawlers to a duplicate of a URL whose
canonical form has none. The sitemap is compared as a set rather than spot
checked: every indexable page appears exactly once under its own canonical URL,
every `noindex` page is absent, and the sitemap advertises nothing the build did
not prerender - so a new page cannot ship without being listed.
`scripts/generate-sitemap-lastmod.mjs` runs after the prerender, corrects the
generated sitemap namespace, and uses each detail page's visible publication
date or the blog post's last edit. Home and collection pages have no reliable
date of their own, so they omit `<lastmod>`, as do details that only show a visit
date. The build validates the namespace and checks each sitemap date against its
page. `e2e/navigation.spec.ts`
crawls the same graph over HTTP against the preview server without following
redirects, which is what proves the host actually serves those extensionless
paths itself instead of redirecting or falling through to the 404 shell.

Pages are prerendered as flat files: `/coffee` is `dist/client/coffee.html` and
`/coffee/colombia-perky` is `dist/client/coffee/colombia-perky.html`
(`autoSubfolderIndex: false` in `vite.config.ts`, mapped in
`scripts/page-files.mjs`). Netlify serves a directory index such as
`coffee/index.html` only at `/coffee/` and 301-redirects `/coffee` there, the
opposite of the canonical every page declares, while a flat file is served at
`/coffee` itself (see [docs/aeo.md](docs/aeo.md#round-3-2026-12-30) for the
live evidence). The build fails on any directory index other than the home
page's.

Netlify matches redirect rules with or without a trailing slash, so
`netlify.toml` cannot add or remove one; the file layout is the only lever.
Before merging a change to how pages are written or routed, run
`npm run check:deploy -- <deploy preview URL>` (add `/old-url=/new-url` pairs
for renamed slugs). It requests every collection index and one detail page per
collection with and without the trailing slash, each pair of old and new URLs
you name, and an unknown URL, and fails unless each answers 200, 301 to the
slashless URL, or 404 as it should.

Authored links get their destination classified in `src/lib/links.ts` before
anything renders. A link into this site (a root-relative path, a fragment, or an
absolute `https://sergn.io` URL) renders as a plain in-tab anchor, so it behaves
like every other link on the site and joins the URL-graph check above. A link to
anywhere else opens in a new tab with `rel="noopener noreferrer"` and a
visually hidden "(opens in a new tab)" so the context switch is announced.
Anything else - a `javascript:` or `data:` scheme, a protocol-relative
`//host/path` that reads like an internal path but is not, a page-relative URL
whose target depends on where the text is rendered, or a missing href - fails
the content contract, because the Studio's URL validation is client-side only
and content written by API or import never sees it. The build then re-checks the
rendered result: no anchor may open a new tab without `rel="noopener"`, no
internal link may open one at all, and no anchor anywhere may point at a scheme
outside `http(s)`, `mailto` and `tel`.

Structured data is built in `src/lib/metadata.ts` and emitted from route heads:
the home page carries a `WebSite` + `Person` graph, every collection index and
detail page carries a `BreadcrumbList` ending at its own canonical URL, every
ranking index adds an `ItemList` of its recommended entries in rank order, blog
posts add `Article`, and every graded review (coffee, wings, N/A beers, reubens,
syrup) adds `Review` with a 1-5 `reviewRating`. Wing and reuben ratings describe
the individual dish as a `MenuItem`, with the restaurant under
`offers.offeredBy`. An ungraded entry carries the breadcrumb only. Where the page shows an explicit publication date, the review uses it for
`datePublished` and `dateModified` until the Studio records re-reviews
(see [docs/aeo.md](docs/aeo.md#open-questions-for-the-user), Q8). Wing and reuben
pages show a visit date, so they omit the review's publication and modification
dates. Every graded detail page prints the grade ladder ("Grades, best to worst:
S+ ... F") and wraps its grade in `<data value>`, so the letter stays machine
readable where a crown or stamp stands in for it.

The build parses every JSON-LD block in the prerendered output and fails on a
block that does not parse, a missing `@context`, or a breadcrumb that skips its
collection index or does not end at the page it sits on. The `WebSite` node's
`url` must be the home page's canonical (`https://sergn.io/`), every `author`
and `publisher` must reference the home page's `Person` by its `@id` and restate
nothing that differs from it, and a `Review` `url`, an `Article`
`mainEntityOfPage` and an `ItemList` `url` must each be the canonical of the
page they sit on. It also checks the
markup against what each page shows: a detail page ships a `Review` exactly when
it shows a grade, the letter, crown or stamp a reader gets matches the `<data>`
value, its rating is exactly that grade's stars in `src/lib/grade-stars.json`,
stars fall as the printed ladder falls and its ends meet `bestRating` and
`worstRating`, nothing it matches is `hidden`, a review's dates match its visible
publication `<time>` and are never left out when one is shown, every shown date
prints the day its `datetime` names, `dateModified` is never before `datePublished`, and
each ranking's `ItemList` names the same entries in the same order as the
numbered list a reader sees. The reasoning behind these checks, and what is
still undecided, is in [docs/aeo.md](docs/aeo.md).

The build also enforces an initial-payload budget. For every prerendered page it
gzips each local stylesheet and module script the document head loads up front
(the entry bundle plus everything it `modulepreload`s) and fails above 140 KB
combined - roughly 30 KB of headroom over the current ~110 KB. The budget is a
ceiling meant to catch a dependency that silently doubles the bundle, not a
target to optimise against. The same pass fails on a `/assets/` reference the
build never emitted, which would cost a wasted 404 round trip on every visit.

A Lighthouse pass (desktop and mobile, home page, a collection index, and both
detail templates) scores 100 for accessibility, best practices, and SEO.

### Accessible geometry

axe covers rules a machine can decide from the DOM. Three WCAG 2.2 AA criteria
depend on rendered geometry. axe has no rule at all for two of them (reflow,
resize text), so the axe pass was green on pages that failed them.

- **2.5.8 Target Size (Minimum)** - axe's `target-size` rule, run by the axe
  pass in `e2e/a11y.spec.ts` on a 390px and a 1280px viewport. axe passes a
  target of at least 24x24 CSS px, or a smaller one with 24px of clear space
  around it, and skips links inside a sentence. It checks only targets on
  screen, so the viewport is first made as tall as the page. Where axe cannot
  decide, it marks the result "incomplete" (needs review); the test fails on
  those too, as TESTING.md section VII requires. An earlier DOM sweep found two
  real failures, the header wordmark (22px tall) and the links in a detail
  page's fact rows (18px tall), both fixed in `src/styles.css` by growing the
  hit area without moving the layout.
- **1.4.10 Reflow** - nothing overflows horizontally at 320 CSS px. Checking
  `scrollWidth` alone would miss an element overflowing into a clipped
  ancestor, so every rendered box is also checked against the viewport.
- **1.4.4 Resize Text** - doubling the root font size loses no content and
  forces no horizontal scrolling. This is the text-only case, which is stricter
  than page zoom and is what the rem-based type scale has to survive.

The reflow and resize checks measure rendered boxes, and move to visual
snapshots once #35 adds snapshot baselines (#147). Every check was
negative-tested against a deliberately broken page.

### Fonts

Web fonts are self-hosted. `scripts/generate-fonts.mjs` mirrors the Google Fonts
CSS API into `public/fonts/` and writes `src/fonts.css`; both are committed, and
re-running the script is the only supported way to change them. Serving them
from this origin removes two DNS + TLS handshakes and a serial round trip from
the critical path (`HTML` -> googleapis CSS -> gstatic woff2), lets the CSP drop
both Google origins, and keeps reader IP addresses off a third party. Browser
cache partitioning means a shared Google cache hit was never available anyway.

The generator collapses faces that share a family, style and subset with a
byte-identical file into one `@font-face` declaring a weight _range_. Newsreader
and Onest are variable, so Google serves one binary per subset under a URL for
every weight - without the merge a page using two weights downloaded it twice.
Newsreader ships 400 to 650 and Onest 400 to 600; `docs/brand.md` says which
weight each role uses.

Font filenames carry the family version Google publishes (`v16`, `v26`), so a
font that actually changes lands at a new URL; that is what makes the
`immutable` cache header for `/fonts/*` in `netlify.toml` safe.

`src/routes/__root.tsx` links `src/fonts.css` from the document head rather than
`@import`-ing it from `src/styles.css` - an `@import` hides it from the preload
scanner, so the woff2 files cannot start until `styles.css` has been fetched and
parsed - and preloads the Newsreader and DM Mono latin faces every page
paints first. Onest also paints above the fold on many pages (the mobile Menu
button, wing place names), but only the ranked lists and the 404 page opt into
preloading it; elsewhere it arrives with `font-display: swap`, so a cold first
visit can briefly show the fallback sans.

All three families are under the SIL Open Font License 1.1. Each family's
license text, with its copyright line, is committed beside the files as
`public/fonts/LICENSE-<family>.txt` and served at `/fonts/LICENSE-<family>.txt`.
The generator keeps those files and refuses to run without one per family.

The build fails if any prerendered page mentions `fonts.googleapis.com` or
`fonts.gstatic.com`, if more or fewer than one emitted CSS asset declares
`@font-face`, if a declared font source is off-origin or missing from the
output, if a shipped woff2 is referenced by no `@font-face` or has no OFL license
beside it, if the latin faces
exceed a 180 KB budget, or if any page fails to link the font stylesheet,
preloads no font, preloads a URL no `@font-face` declares, or preloads without
`crossorigin` (which makes the browser download the file twice). E2e tests prove
the fonts are served as `font/woff2`, that the preloaded families reach
`status: 'loaded'`, and that no request leaves for a Google host.

### Image loading priority

Every page has exactly one Largest Contentful Paint element, and the only
images allowed to skip lazy loading are the ones that can be it. A lazy image
cannot start downloading until layout has run, so leaving the LCP candidate
lazy costs the page its largest paint; every other image is off-screen on load
and prioritising it only takes bandwidth from the one that matters.

- Collection index pages prioritise the topmost card that actually _has_ an
  image, which is not always the first card - a document with no hero leaves
  its card image-less, and `CollectionPage` looks the index up with `cardImage`
  rather than assuming zero.
- Detail pages prioritise the hero image.
- The home page prioritises nothing: its LCP is the hero heading, and every
  card sits below the fold.

`priority` sets `loading="eager"` **and** `fetchpriority="high"` together.
Eager alone still queues the image behind the stylesheet; `fetchpriority` on a
lazy image is a contradiction the browser ignores.

The build fails if any image declares neither `lazy` nor `eager`, if an image's
`loading` and `fetchpriority` disagree, if an image ships without intrinsic
`width`/`height` (which is what stops the page reflowing when it arrives), if a
page marks more than one image eager, if the eager image is not the first image
in document order, if the home page prioritises a card, or if a collection
index with cards or a detail page with a hero prioritises nothing. E2e tests
pin the rendered attributes and, separately, that the element the browser
reports as Largest Contentful Paint on a collection index really is the
prioritised image.

## Hosting contract

`netlify.toml` publishes `dist/client` from `npm run build`, answers every
unknown URL with `/not-found.html` and status 404 (the build checks that the
rule exists and names the file the prerender wrote), and serves
`/assets/*` with `Cache-Control: public, max-age=31536000, immutable`. Vite puts
a content hash in every filename under `assets`, so a new build always produces
a new URL and repeat visitors never pay a revalidation round trip. The build
asserts both halves of that: the header rule must be immutable and at least a
year, and every emitted asset filename must still carry a hash. `/__tsr/*` is
deliberately left on Netlify's default, because those filenames hash the
server-function call rather than the response.

Every response also carries a baseline set of security headers from the same
file: a Content-Security-Policy, `Referrer-Policy`, `Strict-Transport-Security`,
`X-Content-Type-Options: nosniff`, and a `Permissions-Policy`. The CSP allows
`'unsafe-inline'` for scripts because TanStack Start emits an inline hydration
payload on every prerendered page and Netlify cannot mint a nonce for static
files; it still restricts script, style, font, image, and connect sources to
this origin plus Google Fonts and the Sanity CDN, and forbids framing entirely.
The build asserts the header rule exists, that the locked-down directives are
exactly as intended, that no directive allows `*` or `'unsafe-eval'`, and that
every origin the prerendered pages actually load from is covered by the policy.
`e2e/security.spec.ts` additionally replays the real policy from `netlify.toml`
against the preview server, so a change that would break fonts or hydration
fails locally rather than after a deploy.

Configure Netlify with these public environment variables:

- `VITE_SANITY_PROJECT_ID`
- `VITE_SANITY_DATASET` set to `production`

Create the Sanity project and its public `production` dataset outside this
repository. Host the Studio at the selected `*.sanity.studio` address, invite
the editor there, and configure a Sanity webhook for published changes only to
a Netlify build hook kept exclusively in Sanity's webhook settings. No reader
authentication, database, server mutation, draft website preview, or Sanity
write token is part of this application.

The Studio deployment workflow needs one GitHub environment secret named
`SANITY_AUTH_TOKEN` and public GitHub environment variables
`SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET`. It deploys only after
changes to Studio-related files merge to `main`.

The canonical public URL remains `https://sergn.io`. Domain, DNS, Netlify project, Sanity project, Studio
hostname, webhook, and credential setup are owner actions and are deliberately
not automated by this repository.
