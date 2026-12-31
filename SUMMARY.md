# AEO round 3 and SEO pass (issue #41)

Part of #41. Builds on rounds 1 ([#130](https://github.com/sergnio/sergn.io/pull/130)) and 2 ([#133](https://github.com/sergnio/sergn.io/pull/133)). The full write-up, with a finding table, is in `docs/aeo.md` under [Round 3](docs/aeo.md#round-3-2026-12-30).

## Look at this first

**Every canonical URL on the live site 301-redirects.** `curl -I https://sergn.io/coffee` answers `301 Location: /coffee/`, and blog posts do the same. Every page declares the slashless URL canonical, the sitemap lists it and every link uses it, so all of them point at a URL that redirects away. The cause: the prerender wrote `coffee/index.html`, and Netlify serves a directory index only at the trailing-slash URL.

The fix sets `autoSubfolderIndex: false` in `vite.config.ts`, so the prerender writes flat files (`coffee.html`, `coffee/colombia-perky.html`). Netlify serves those at `/coffee` with no redirect. Every build script now maps URLs to files through `scripts/page-files.mjs`, and the Netlify 404 rule names `/not-found.html`.

**This cannot be proven locally.** The Vite preview server answers both layouts the same way. On the deploy preview, check that:

- `curl -I` on `/coffee`, `/coffee/colombia-perky` and one blog post answers `200` with no `Location` header;
- `/coffee/` redirects to `/coffee`;
- an unknown URL still answers `404` with the styled page.

The expected behaviour comes from Netlify's trailing-slash support guide, which I recalled but did not open tonight. The fact that pretty URLs are on is visible from the live redirect.

The second thing to review is a **judgement call**. Detail page `<title>`s now name the collection ("Hamel | Maple Syrup | sergn.io"), and detail descriptions now open with the kind of review and the grade shown on the page ("Maple syrup review, graded A: Hidden Springs Maple · Amber, Rich Taste"). Both are templates built from existing fields, not new prose. Veto them if you would rather keep the old form.

## What I did

SEO fixes, from a page-by-page audit of the fixtures build:

- **Flat-file prerender**, so canonical URLs stop redirecting (above).
- **Padded titles.** A title typed with spaces (fixture `Pub Grill Reuben`) no longer reaches `<title>`, `og:title`, the breadcrumb, `ItemList` or `Review` names.
- **Thin descriptions.** Descriptions like "Ethiopia", "Store Brand", or "Hamel" (which was just the title) now say what the entry is and carry the visible grade.
- **`og:image:alt`.** It is now the photo's own alt text. It used to be the entry title.
- **Site URLs.** `WebSite.url` and `Person.url` are now `https://sergn.io/`, matching the home canonical.

AEO items that needed none of the open questions:

- **C1.** Only the 404 page may be `noindex`, no page may opt out of snippets, and the 404 page declares no canonical or `og:url`.
- **C5, consistency only.** Every `author` and `publisher` must reference the home `Person` `@id`, and anything it restates must match.
- **C4.** A `Review` `url`, an `Article` `mainEntityOfPage` and an `ItemList` `url` must be their own page's canonical.
- **Plan 2, policy-neutral half.** `robots.txt` must name the built sitemap and must not block `User-agent: *` outright.
- **Plan 8, partly.** All 60 JSON-LD blocks were checked offline against the schema.org vocabulary (types, properties, domains, ranges, enum values), with no problems. The checker was confirmed to catch injected errors.

New build checks: `scripts/search-head.mjs`, `scripts/robots-txt.mjs` and `scripts/page-files.mjs`, each with unit tests, wired into `scripts/assert-static-output.mjs`. They enforce:

- each search-facing head tag appears exactly once, with no stray spaces;
- `og:url` equals the canonical, which equals the served URL;
- the Twitter tags equal their Open Graph sources;
- titles follow "entry | collection | site";
- a description is not just the title;
- the description's grade matches the grade shown on the page;
- the preview image's alt text matches the page's;
- the robots meta and `robots.txt` rules above;
- the 404 rule and its file;
- no directory index;
- images have alt text and `sizes`;
- the author and page-pointer rules above.

Also updated: the README (SEO, URL graph, structured data and hosting sections), `docs/aeo.md` (round 3), the metadata unit tests, and the e2e expectations. The e2e link crawl no longer follows redirects.

## What I did not do

- **Waiting on Sergio's open questions:**
  - `robots.txt` bot and training groups (Q1-Q3)
  - `llms.txt` (Q9)
  - `Person` `description`, `sameAs`, surname, `/about` (Q5)
  - a required grade on recommended entries, and "how I grade" copy (Q4, Q6)
  - re-review dates and date labels (Q8)
  - home and index introductions, a longer home title, and longer index descriptions (Q10; these are in his voice)
  - the verdict block and rank on non-wing detail pages (Q11)
  - ranking-item enrichment (Q7)
- **Not run:** the Rich Results Test (a browser-only tool; run one page per template on the deploy preview) and Lighthouse.
- **Noted but not changed, because none is a defect:** `itemReviewed` image, `og:image` width and height, `og:type` of `article` on reviews, an `Article` image for posts with no cover, the public `/pages.json` from TanStack's sitemap generator, and `/not-found` answering 200 when requested directly (it is `noindex`).
- **No commit, push or PR.** The task said not to, and `github-account` is not installed in this sandbox. When opened, the PR body should say "Part of #41".
- **Wings.** No visual change. The wings constitution covers nothing in the head, so only the wing pages' `<title>`, description and preview alt text changed: [docs/wings-constitution.md](docs/wings-constitution.md).

## Test results

- `npm ci`: OK.
- `npm run build:fixtures`: passes, including every new check. Sitemap: 33 URLs, 16 dated, unchanged from before this round.
- `npm run typecheck`, `npm run lint`, `npm run check:format`: pass.
- `npm test`: 39 files, 490 tests pass, plus 2 expected-fail tests that came from `main`.
- `npm run test:e2e` (CI mode, Chromium): 166 passed, with no retries or flakes. Visual snapshots are unchanged.
- **Deliberate breaks.** Each was applied to a copy of the fixtures build and run through `scripts/assert-static-output.mjs`. All 22 failed with their own message, and the unbroken copy passed:
  - a directory index;
  - a padded title;
  - a title without its collection;
  - a duplicate description;
  - `og:url` not matching the canonical;
  - a mismatched `twitter:description`;
  - a description that only repeats the title;
  - a description that claims another grade;
  - a description that omits the grade;
  - the title used as `og:image:alt`;
  - `nosnippet`;
  - a canonical on the 404 page;
  - an old 404 target;
  - a 404 rule with status 200;
  - `robots.txt` with no `Sitemap:` line;
  - `robots.txt` disallowing everything;
  - a slashless `WebSite.url`;
  - a foreign author `@id`;
  - a mismatched author name;
  - a `Review` url that is not the canonical;
  - an image with no alt text;
  - a `srcset` with no `sizes`.
