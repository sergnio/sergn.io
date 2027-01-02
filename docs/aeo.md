# Answer engine optimization (AEO)

What "excellent AEO" means for sergn.io, how the site measures up today, and what to do about it. Tracked in [#41](https://github.com/sergnio/sergn.io/issues/41); this document covers the issue's research and audit sections. The code changes are proposed in [Plan for the code changes](#plan-for-the-code-changes), and the ones that depend on a decision stay behind [Open questions for the user](#open-questions-for-the-user). What has shipped so far is in [Progress](#progress).

Last surveyed: 2026-12-18. Code rounds 1 and 2: 2026-12-29. Round 3 and its SEO pass: 2026-12-30. The audit below describes the site as it was on the survey date. [Progress](#progress) records the later audits and code changes.

## How to read this document

Every claim carries one of three labels, so a later agent can tell what to trust:

- **Documented** - stated by the operator of the system in its own documentation.
- **Inferred** - follows from documented facts plus how the site is built, but nobody states it.
- **Speculative** - folklore, third-party analysis, or a plausible guess. Never shipped as a rule; it lives here as an open question or a non-goal.

### Source verification status

Not every source below was read in full, and the survey says which. The sandbox firewall blocks most vendor hosts (a plain request returns HTTP 403 "Approval required"), and nobody was present to approve them. Three tiers apply, and each source is tagged where it matters:

- **Opened** - the page body was fetched and read on 2026-12-18. Only [OpenAI's crawler page](https://developers.openai.com/api/docs/bots) is in this tier, and every OpenAI claim below is checked against it.
- **Located via search** - the URL came back from a web search as the vendor's own page, with a vendor-derived summary, but the page itself could not be opened. The claim is a faithful paraphrase of that summary. Re-read the page before quoting exact wording in a PR.
- **Not located** - no vendor page was found; the claim is labelled **inferred** and rests on third-party coverage.

The Rich Results Test and the schema.org validator also could not be run (see [Not verified tonight](#not-verified-tonight)).

## What is verifiable

### Crawlers and what robots.txt controls

Each vendor runs separate user agents for separate jobs. The practical consequence, documented by OpenAI and Anthropic and repeated by Perplexity, is that search visibility, user-triggered fetching, and model training are **independently switchable**. Blocking a training bot does not remove a site from that vendor's search answers.

| User agent                       | Operator     | Job                                                                                                                                                         | Honours robots.txt                     | Source                                                                                                                                                                                                                                                                             |
| -------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Googlebot`                      | Google       | Search index, which feeds AI Overviews and AI Mode                                                                                                          | Yes                                    | [AI features](https://developers.google.com/search/docs/appearance/ai-features) (located via search, not opened)                                                                                                                                                                   |
| `Google-Extended`                | Google       | A robots.txt token only, not a crawler. Controls use of crawled content for Gemini training and grounding. Does not affect Search inclusion or ranking      | Yes                                    | [Google common crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) (located via search, not opened), [generative AI controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) (located via search, not opened) |
| `Bingbot`                        | Microsoft    | Bing index, which feeds Copilot and Bing AI summaries                                                                                                       | Yes                                    | [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a), [Which crawlers does Bing use?](https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0) (both located via search, not opened)                                 |
| `OAI-SearchBot`                  | OpenAI       | Surfaces sites in ChatGPT search. Independent of `GPTBot`, but if both are allowed OpenAI may use one crawl for both purposes                               | Yes                                    | [OpenAI crawlers](https://developers.openai.com/api/docs/bots) (opened)                                                                                                                                                                                                            |
| `GPTBot`                         | OpenAI       | Collects content that may train foundation models                                                                                                           | Yes                                    | [OpenAI crawlers](https://developers.openai.com/api/docs/bots) (opened)                                                                                                                                                                                                            |
| `ChatGPT-User`                   | OpenAI       | Fetches a page when a user asks. OpenAI says robots.txt rules may not apply because a user initiated it, and that it is not used to decide Search inclusion | Not guaranteed                         | [OpenAI crawlers](https://developers.openai.com/api/docs/bots) (opened)                                                                                                                                                                                                            |
| `Claude-SearchBot`               | Anthropic    | Indexes content to improve Claude search results                                                                                                            | Yes                                    | [Anthropic crawler article](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) (located via search, not opened)                                                                                      |
| `Claude-User`                    | Anthropic    | Fetches a page when a Claude user asks                                                                                                                      | Yes (Anthropic says so, unlike OpenAI) | [Anthropic crawler article](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) (located via search, not opened)                                                                                      |
| `ClaudeBot`                      | Anthropic    | Collects public content that may train Claude                                                                                                               | Yes                                    | [Anthropic crawler article](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) (located via search, not opened)                                                                                      |
| `PerplexityBot`                  | Perplexity   | Surfaces and links sites in Perplexity search. Perplexity says it is not used for foundation model training                                                 | Yes                                    | [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) (located via search, not opened)                                                                                                                                                              |
| `Perplexity-User`                | Perplexity   | Fetches a page when a user asks. Perplexity says it generally ignores robots.txt because a user triggered it, and that it is not used for training          | Generally no                           | [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) (located via search, not opened)                                                                                                                                                              |
| `Applebot` / `Applebot-Extended` | Apple        | `Applebot` indexes for Siri, Spotlight, Safari. `Applebot-Extended` is a token that opts content out of training and does not fetch anything                | Yes                                    | Apple's Applebot page (not located; third-party write-ups only, so **inferred**)                                                                                                                                                                                                   |
| `CCBot`                          | Common Crawl | Builds the open Common Crawl corpus that many model builders train on                                                                                       | Yes                                    | [Common Crawl CCBot](https://commoncrawl.org/ccbot) (not opened, not located through search; **inferred**)                                                                                                                                                                         |

Facts that cut across the table:

- **robots.txt is advisory and per group.** A crawler obeys the most specific group that names it and ignores `User-agent: *` once it matches one. So a named group must restate every `Allow` it wants; it does not inherit from `*`. (**Inferred** from the robots exclusion standard, RFC 9309, which was not opened. Bing's 2012 [crawl post](https://blogs.bing.com/webmaster/May-2012/To-crawl-or-not-to-crawl,-that-is-BingBot-s-questi), located via search, says the same for Bingbot: a `bingbot` section overrides everything else, so its rules must be copied there.)
- **robots.txt controls crawling, not removal.** OpenAI documents that a robots.txt change can take about 24 hours to take effect for search (opened). Bing's Webmaster Guidelines say robots.txt governs crawl access rather than indexing, and that `noindex` is the directive for keeping a URL out of results (located via search, not opened). A `noindex` can only be read if the crawler may fetch the page. That content already used for training cannot be withdrawn by editing robots.txt later is **inferred**: no vendor page read states otherwise, and none promises removal.
- **User-triggered fetchers sit outside the robots.txt bargain.** `ChatGPT-User` and `Perplexity-User` may ignore it by design. A policy that depends on blocking them will not hold. (Documented, OpenAI and Perplexity.)
- **Bing now has separate AI Training and AI Grounding preferences.** Per [Bing's New AI Preferences page](https://www.bing.com/webmasters/help/new-ai-preferences-2t1cc16d) and its [announcement](https://blogs.bing.com/search/2026/10/your-content-your-choice-clearer-preferences-for-training-and-grounding/) (both located via search, not opened): training is set in robots.txt through a `__usage_ai-training` user-agent token with a `Disallow` line, or per page by meta tag or `X-Robots-Tag: Bingbot:` header (for example `ai-training:disallow`); grounding (AI Mode, AI Overview, Copilot, Microsoft 365) is page-level only, with `Allow`, `Disallow` and `DisallowExtended` values; both default to Allow when nothing is published. Bing says the robots.txt syntax follows an IETF AI Preferences working-group draft that is not yet a standard. The summary says these apply from 2027-02-01 and that `NOARCHIVE`/`NOCACHE` stop being honoured for training after 2027-03-01, so a site relying on the old tag has to move. The exact meta-tag markup did not come through the summary; confirm it on Bing's page before the robots.txt PR. This replaces the earlier claim that Bing had no documented training opt-out other than `NOARCHIVE`, which came from third-party coverage.
- **Google can be limited with snippet controls.** `nosnippet` and `max-snippet` stop content being used as direct input to AI Overviews and AI Mode; the Search Console opt-out setting does not affect model training. (Documented, [AI features](https://developers.google.com/search/docs/appearance/ai-features), located via search, not opened. The same summary says `Google-Extended` governs training and grounding for other Google AI products.)

### What Google says about AI features

Per [AI features and your website](https://developers.google.com/search/docs/appearance/ai-features), Google's [guide to optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and the 2025 [Search Central blog post](https://developers.google.com/search/blog/2025/05/succeeding-in-ai-search). All three were located via search, not opened; the `llms.txt`, snippet-control and eligibility points below were read in the search summary of the first two.

- AI Overviews and AI Mode are built on core Search ranking and quality systems. The existing SEO guidance still applies.
- No special optimization is required. A page needs to be indexed and eligible to show with a snippet.
- You do not need new machine-readable files, "AI text files", special markup, or Markdown to appear. Google says its Search **ignores `llms.txt`**, so creating one neither helps nor harms.
- Structured data should match the visible page, and Google warns against manufactured "mentions" elsewhere.
- Search Console now has a generative AI performance report, which is the measurement surface for this ([announcement](https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports), located via search, not opened). The Search Console help page for it says the Search report shows impressions only, not clicks (search summary).

### What Microsoft says

Microsoft's own webmaster pages are the primary source here: the [Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a) (list blocking Bingbot as something to avoid, say content Bingbot cannot reliably render may not be indexed) and [New AI Preferences](https://www.bing.com/webmasters/help/new-ai-preferences-2t1cc16d) (see the cross-cutting facts above). Both are located via search, not opened. The [October 2025 Microsoft Advertising post](https://about.ads.microsoft.com/en/blog/post/october-2025/optimizing-your-content-for-inclusion-in-ai-search-answers) is a marketing-side guide, not Webmaster Guidelines; per its search summary it recommends clear titles, descriptions and H1s, descriptive headings, Q&A blocks, lists and tables, JSON-LD, and not hiding key answers in tabs, PDFs or images, and it says no approach guarantees selection. Bing Webmaster Tools has an [AI Performance report](https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c) for Copilot and Bing AI citations, and [IndexNow](https://www.indexnow.org/) lets a site notify Bing and other participating engines of changes; Bing states it does not guarantee crawling or indexing. All located via search, not opened.

### Schema.org and Google structured data

Status of these sources: the `ItemList` and `ListItem` points and the Google review snippet points about self-serving reviews, author-name length and the November 2025 clarification were read in search summaries of schema.org and Google's pages (located via search, not opened). The `Review` and `Rating` property lists, the "visible on the page" and supported-type rules for review snippets, the carousel rule and the profile page rule were **not re-located** in this pass; they come from the earlier survey and are **inferred** until the page is read. Google's carousel feature table, seen in a search summary, does confirm that a carousel combines with Recipe, Course list, Restaurant or Movie.

- **`Review`** takes `itemReviewed`, `reviewRating` (a `Rating` with `ratingValue`, `bestRating`, `worstRating`), `author`, `datePublished`. A `Rating` is "an evaluation on a numeric scale, such as 1 to 5 stars". ([schema.org/Review](https://schema.org/Review), [schema.org/Rating](https://schema.org/Rating); inferred (located via search, not opened).)
- **Google review snippet rules** ([review snippet](https://developers.google.com/search/docs/appearance/structured-data/review-snippet), inferred (located via search, not opened) for the supported-type and visible-on-page rules; the self-serving, author-name and November 2025 points were read in a search summary): the reviewed item must be a supported type (`Product`, `LocalBusiness`, `Organization`, `Book`, `Movie`, `Recipe`, and others); the review and its rating must be **visible on the page**; the author name must be under 100 characters; a review of an entity placed on that entity's own site is ineligible for stars (self-serving), which does not apply here because the user reviews third parties; and a page should not signal what is being reviewed in several conflicting ways (clarified November 2025).
- **`ItemList`** carries `itemListOrder` with three values: ascending, descending ("higher values listed first"), unordered. schema.org says element order in the markup is not a signal and `ListItem.position` is the way to state position. ([schema.org/ItemList](https://schema.org/ItemList); read in a search summary, not opened.)
- **Google's carousel rule** ([Carousel (ItemList)](https://developers.google.com/search/docs/appearance/structured-data/carousel), inferred (located via search, not opened) except the combined-types point, which the feature table confirms): a carousel needs `ItemList` paired with a supported type (Course, Movie, Recipe, Restaurant); on a summary page each `ListItem` carries only `position` and `url`; items should share one type; visible text must be similar to the markup. Anything else in a `ListItem` is ignored by Google, though valid schema.org.
- **`ProfilePage` and `sameAs`** ([Profile page](https://developers.google.com/search/docs/appearance/structured-data/profile-page), inferred (located via search, not opened)): for sites where a person or organisation shares first-hand perspective; `mainEntity` is a `Person` or `Organization`; `sameAs` lists URLs of the entity's other profiles; use the real name, with `alternateName` for handles. The [Article](https://developers.google.com/search/docs/appearance/structured-data/article) docs say `sameAs` and `url` help Google disambiguate an author.

## Criteria this site holds itself to

A rule below is a criterion only if it is documented or follows from a documented fact (labelled **inferred**). Speculative advice is in the last subsection and is not a criterion.

| #   | Criterion                                                                                                                                                                                                  | Basis                                                                                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Every content page is indexable and snippet-eligible: prerendered HTML, a canonical, no stray `noindex`/`nosnippet`, listed in the sitemap.                                                                | Documented (Google AI features).                                                                                                                                                                                                                         |
| C2  | `robots.txt` states a deliberate position for each bot in the table above, separating search/retrieval from training, and keeps its `Sitemap:` line. Each named group restates its own `Allow`/`Disallow`. | Documented (OpenAI, Anthropic, Perplexity, Google, RFC 9309).                                                                                                                                                                                            |
| C3  | Everything an answer needs (rank, grade, date, verdict, facts) is in the prerendered HTML, not painted by script.                                                                                          | Inferred. Bing's Webmaster Guidelines say content Bingbot cannot reliably render may not be indexed (located via search, not opened).                                                                                                                    |
| C4  | Structured data parses, uses documented types and properties, and **agrees with the visible page**. A marked-up rating is visible as a rating.                                                             | Inferred (Google review snippet and carousel rules; located via search, not opened).                                                                                                                                                                     |
| C5  | The site and its author are a named entity: one `Person` node, with a real `description` and `sameAs` links to profiles the user actually controls, defined once and referenced everywhere else.           | Inferred (Google profile page, Article author guidance; located via search, not opened).                                                                                                                                                                 |
| C6  | A rating states its scale in visible text, and any number derived for crawlers is computed by one function and never contradicts the visible grade.                                                        | Inferred (visible-rating rule, located via search, not opened) plus inferred (scale must be stated for an answer engine to quote a letter grade correctly).                                                                                              |
| C7  | A ranking says it is a ranking, in both the markup and the visible text, and the two agree on order and count.                                                                                             | Inferred (schema.org `position` read in a search summary; Google carousel "visible text must match" located via search, not opened).                                                                                                                     |
| C8  | Dates are honest and visible: `datePublished` and `dateModified` mean what they say, match the date a reader sees, and `<lastmod>` in the sitemap moves only when content does.                            | Documented for `dateModified` on `Article` (not re-located, so **inferred** until read); **inferred** for reviews; Google's use of `<lastmod>` only when consistently accurate is documented on its sitemap build page (located via search, not opened). |
| C9  | The page opens with the answer: grade, rank, a one-sentence verdict, then facts, then prose. A reader and an extractor see the same order.                                                                 | **Inferred** from Microsoft's "short direct answers" guidance; Google documents no such requirement.                                                                                                                                                     |
| C10 | The first prerendered paragraph of a key page names the site and its subject in words.                                                                                                                     | **Inferred**. Titles and meta descriptions are documented inputs, but nothing says an answer engine reads the first paragraph preferentially.                                                                                                            |
| C11 | Measurement is on: the site is verified in Search Console (and its generative AI performance report) and in Bing Webmaster Tools (AI Performance).                                                         | Documented.                                                                                                                                                                                                                                              |

### What is deliberately not a criterion

- **`llms.txt`.** Google says its Search ignores it (its [optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), located via search, not opened). No other operator in the table documents reading it. The [proposal](https://llmstxt.org/) is real (located via search, not opened) and describes a Markdown file at `/llms.txt` with an H1 title, a blockquote summary and H2 link lists, but it is a proposal by its author, not a standard any crawler has committed to. Third-party analyses found no correlation between having one and being cited (secondary, **speculative**). Decision in [Q9](#open-questions-for-the-user).
- **Question-form headings.** Microsoft suggests Q&A blocks; nobody documents that headings must be phrased as questions. Forcing "What is the best N/A beer?" onto a ranking page is **speculative** and costs voice.
- **FAQ or HowTo markup added for AI.** Not documented as an answer-engine input and invites a mismatch with visible text (C4).
- **Buying or seeding mentions elsewhere.** Google warns against it. Out of scope per the issue.
- **Per-bot tricks** (hiding content, serving bots different HTML). Cloaking, and incompatible with a static site.

## Audit

Evidence comes from a fixtures build: `npm ci`, then `npm run build:fixtures`, searched with `grep -a` in `dist/client`. The fixtures dataset is the repo's test content (`src/lib/fixtures.ts`), so counts and names below are fixture data. The structure is what carries over to real content. Visible text was extracted from the prerendered HTML with a throwaway script that strips tags; quotes of it are shown as `[tag] text`.

Summary:

| #   | Item                  | Verdict                                                                                                                                                |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A1  | Crawler access        | **Gap.** No stated position. Needs the user's decision.                                                                                                |
| A2  | Entity identity       | **Gap.** `Person` is a bare name and URL, on the home page's graph.                                                                                    |
| A3  | Review coverage       | **Partly stale premise.** Coffee already has a `grade` and ships `Review`. Remaining gaps are ungraded entries and a rating scale that is not visible. |
| A4  | Ranking semantics     | **Partly fine.** Order is stated in markup and visible text. Items carry no grade or verdict.                                                          |
| A5  | Recency               | **Gap.** No `dateModified` on reviews, unlabelled dates, and a sitemap `<lastmod>` that is the build day for every URL.                                |
| A6  | Answer-shaped content | **Mixed.** One-sentence verdict leads. The grade is a fact row, rank is missing on most detail pages.                                                  |
| A7  | Definitional clarity  | **Gap.** The home page has no prose. Four of five rankings introduce themselves as "Ranked / Best first".                                              |
| A8  | `llms.txt`            | Absent. Recommend **reject** for now.                                                                                                                  |

### A1. Crawler access

`public/robots.txt`, copied unchanged into the build:

```
$ grep -a -n '' dist/client/robots.txt
1:User-agent: *
2:Allow: /
3:
4:Sitemap: https://sergn.io/sitemap.xml
```

One group, `*`, so every crawler in the table above is allowed to crawl, retrieve **and train on** the whole site by default. That is a policy by omission. Nothing in `netlify.toml` sets `X-Robots-Tag`, and the only `noindex` in the build is the 404 page (`<meta name="robots" content="noindex"/>` in `dist/client/not-found/index.html`), which is correct. No page carries `nosnippet` or `max-snippet`, so Google's snippet controls are at their permissive default.

Finding: C2 not met. The fix is trivial once decided; the decision is not (see Q1 to Q3). Note that the named groups must each restate `Allow: /`, because a bot that matches a named group ignores the `*` group.

### A2. Entity identity

The whole identity graph, home page only:

```
$ grep -a -o '<script type="application/ld+json">[^<]*' dist/client/index.html
{"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://sergn.io/#website","url":"https://sergn.io","name":"sergn.io","description":"Coffee, wings, N/A beers, reubens, maple syrup, and notes from Sergio.","publisher":{"@id":"https://sergn.io/#person"}},{"@type":"Person","@id":"https://sergn.io/#person","name":"Sergio","url":"https://sergn.io"}]}
```

- The `Person` has `name` and `url` only: no `description`, no `sameAs`, no `image`, no `jobTitle`, no surname. `sameAs` appears nowhere in `src/lib/metadata.ts` except the reviewed place's own website.
- The `url` of the `Person` is the site root, the same value as `WebSite.url`, so the person and the site are not distinguishable by URL.
- Every `Review` and `Article` restates the full bare node inline as `author` (for example `"author":{"@type":"Person","@id":"https://sergn.io/#person","name":"Sergio","url":"https://sergn.io"}` in `coffee/colombia-perky`). That is self-contained, but it means the one place to enrich the entity must also be the one place those inline copies come from. Today they share the `author` constant, so that holds.
- No `Organization`, no `ProfilePage`, no `/about` page; the sitemap lists the home page, six indexes and the details only.

Finding: C5 not met. An answer engine asked "who writes sergn.io" has a first name and nothing to resolve it against. Whether to add `sameAs` and which profiles is the user's call (Q5). `Organization` is not warranted for a personal site: Google's profile docs default to `Person` and the site has no organisation to describe. A `ProfilePage` needs a page whose primary focus is the person, which the site does not have yet.

### A3. Review coverage

**The issue's premise is out of date.** It says coffee has no rating field and ships breadcrumb only. In the current tree `Coffee` has `grade?: Grade` (`src/lib/content-types.ts`), and `reviewJsonLd` marks up any non-post document whose grade is valid. The prerendered coffee page confirms it:

```
$ grep -a -o '<script type="application/ld+json">[^<]*' dist/client/coffee/colombia-perky/index.html | tail -1
{"@context":"https://schema.org","@type":"Review","name":"Colombia Perky","itemReviewed":{"@type":"Product","name":"Colombia Perky","brand":{"@type":"Brand","name":"Avo Coffee Roasters"}},"reviewRating":{"@type":"Rating","ratingValue":4.8,"bestRating":5,"worstRating":1},"datePublished":"2025-01-10T12:00:00.000Z","url":"https://sergn.io/coffee/colombia-perky","author":{...}}
```

The README's structured data section ("Coffee entries have no rating field ... left with the breadcrumb only") and the issue text are stale on this point and should be corrected in the PR that touches that section. The issue's "related: #38 changes the rating scale" has also landed: the grades are the twelve letters `S+` to `F`, mapped to 1-5 in `starsByGrade`.

What is actually still open:

1. **Ungraded entries ship no `Review`, including ranked ones.** Fixtures show two:
   - `coffee/ethiopia-direct-trade` is **#3 in the recommended coffee ranking** yet has no grade. Its JSON-LD is the breadcrumb alone, and its visible facts stop at origin, source and bag size.
   - `syrup/hamel` is a not-recommended entry with no grade (visible text: "Sergio does not recommend this.").

   The content contract only requires a grade for a main-list wing (`src/lib/content-contract.ts:214`). So a recommended coffee, beer, reuben or syrup can be ranked, publicly, with no grade and therefore no machine-readable verdict. This is consistent with `AGENTS.md` (a non-recommendation "owes only a title, a slug and the notes"), but it is a real gap for recommended entries.

2. **The rating is not visible as a rating.** Google requires the marked-up rating to be visible on the page. The page shows a letter, the markup says 4.8 out of 5:
   ```
   [dt] Grade
   [dd] S
   ```
   Nothing on the site explains that S is the top tier, or what range of letters exists (a search of `src/`, `docs/` and `README.md` for a scale explanation found only the wings constitution, which covers wings only). A reader or an answer engine quoting "Grade: S" cannot tell if that is good. That risks C4 and C6.
3. **The conversion is lumpy and its comment is wrong.** The comment says grades are "spread evenly" across 1-5, but the table is `S+ 5, S 4.8, S- 4.5, A+ 4.3, A 4.1, A- 3.8, B+ 3.6, B 3.4, B- 3.1, C 2.5, D 1.5, F 1`, which is not even. Within a letter the site's real signal is rank (wings constitution: "the letter grade follows the ranking"), and rank is not in the `Review`.
4. **Not-recommended entries are reviewed, correctly.** `coffee/grocery-store-house-blend` (visible "Not recommended", grade D) ships a `Review` with `ratingValue` 1.5. Good: a low rating is information.
5. **`itemReviewed` is thin.** Coffee, beer and syrup are a `Product` with a `brand` only. Google's product snippet rules reward more properties (image, description); that is optional and **speculative** as an answer-engine input.

### A4. Ranking semantics

The coffee index, prerendered:

```
$ grep -a -o '<script type="application/ld+json">[^<]*' dist/client/coffee/index.html | tail -1
{"@context":"https://schema.org","@type":"ItemList","name":"Coffee","url":"https://sergn.io/coffee","itemListOrder":"https://schema.org/ItemListOrderDescending","numberOfItems":3,"itemListElement":[{"@type":"ListItem","position":1,"name":"Colombia Perky","url":"https://sergn.io/coffee/colombia-perky"},{"@type":"ListItem","position":2,"name":"Sumatra Long Night","url":"https://sergn.io/coffee/sumatra-long-night"},{"@type":"ListItem","position":3,"name":"Ethiopia Direct Trade","url":"https://sergn.io/coffee/ethiopia-direct-trade"}]}
```

and the same page's visible text, which agrees on order and count (the not-recommended "Grocery Store House Blend" is shown under its own heading and left out of the markup, matching the deliberate filter in `collectionScripts`):

```
[p] Ranked
[h1] Coffee
[p] Best first
[h2] Recommended
... [p] #1 ... [h3] Colombia Perky ... Grade: S
... [p] #2 ... [h3] Sumatra Long Night ... Grade: A
... [p] #3 ... [h3] Ethiopia Direct Trade
[h2] Not recommended   (Tried, and not worth it)
```

- Good: the order is stated outright (C7), visible and structured, and the filter that keeps not-recommended entries out is intentional.
- `itemListOrder: ItemListOrderDescending` is defined by schema.org as "higher values listed first". There is no value being ordered in the markup, and `position` ascends 1, 2, 3. The intent (best first) is right, but strictly the enumeration describes ordering by a value, so a consumer could read it as "position 3 is above position 1". Low risk, and **inferred**; worth a one-line comment or reconsideration (Q7).
- List items carry `position`, `name`, `url` only: no grade, image or verdict. Google's carousel rules **ignore** anything beyond `position` and `url` on a summary page, and schema.org nests extra detail through `item`, which no vendor above documents consuming. Whether an answer engine would quote a richer item is **speculative**. The visible index already prints each grade, so "best coffee on sergn.io" can be answered from the index HTML without opening a detail page.
- The visible ranking has no sentence describing what the ranking is. `Wings` has one ("On a quest with Mike to find the best wings. Flavor, crunch, juiciness and size matter.", from the constitution); coffee, N/A beers, reubens and syrup show only "Ranked" and "Best first". See A7.

### A5. Recency

```
$ for p in coffee/colombia-perky wings/corner-bar-buffalo blog/a-table-for-two; do echo "$p: $(grep -a -c dateModified dist/client/$p/index.html)"; done
coffee/colombia-perky: 0
wings/corner-bar-buffalo: 0
blog/a-table-for-two: 1
```

- Only `Article` (blog) has `dateModified`, from `_updatedAt`. No `Review` does, on any of the five rankings.
- `Review.datePublished` mixes two meanings: wings and reubens use `visitedAt` (`"datePublished":"2025-03-03"`), coffee, beers and syrup use `publishedAt` (`"datePublished":"2025-01-10T12:00:00.000Z"`). A visit date is not a publication date, and a revisit changes the verdict without changing either field.
- Visible dates are present but unlabelled on at least the coffee template: `coffee/colombia-perky` shows `[time] Jan 10, 2025Brewed fresh at the counter.` with no word saying whether that is the review date, the purchase date, or the roast date (the facts list separately gives `Roasted: Jan 5, 2025` and `Purchased: Jan 8, 2025`). Wings label theirs ("Last visit ... Mar 3, 2025").
- `_updatedAt` is a poor source for `dateModified` on reviews: a Studio typo fix would claim a re-review. Fixtures set it equal to the publish date, so the build cannot show the difference.
- **Sitemap `<lastmod>` is the build date for every URL**, including ones that did not change:
  ```
  $ grep -a -c '<loc>' dist/client/sitemap.xml; grep -a -c '<lastmod>2026-12-18</lastmod>' dist/client/sitemap.xml
  32
  32
  ```
  The sitemap comes from TanStack Start's generator (`sitemap: { enabled: true, host }` in `vite.config.ts`), which stamps the build day. Google says it uses `<lastmod>` only when it is consistently and verifiably accurate (documented on its [sitemap build page](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), located via search, not opened), so a value that changes on every deploy trains a crawler to ignore it.
- The feed (`feed.xml`) carries blog posts only (2 items) and is not a freshness signal for the rankings.
- The footer says "© 2026 sergn.io", the only year on the home page.

Finding: C8 not met.

### A6. Answer-shaped content

What leads each detail page, in rendered order (extracted text):

```
coffee/colombia-perky                  wings/corner-bar-buffalo
[p] Coffee notes (eyebrow)             [li] The Corner Bar  (breadcrumb)
[h1] Colombia Perky                    [h1] Buffalo
[time] Jan 10, 2025                    [p] at The Corner Bar, 7 Corner Street, Columbus
[p] A reliable coffee with a sweet,    B  (the grade)
    rounded cup.   <- the verdict      [p] 2 visits   #3 of 4
[dt] Roaster ... Origin ... Roast ...  [p] Last visit  Mar 3, 2025
[dt] Tasting notes, Roasted,           [p] Plain and dependable, a step behind
     Purchased, Price                      the honey hot.   <- the verdict
[dt] Grade  [dd] S    <- last fact
[h2] Brew recipes
```

- Good: a one-sentence verdict leads on both templates, a prerendered `<p>` directly under the h1 (C9). Wings put grade and rank at the top too.
- Coffee, N/A beer, reuben and syrup details bury the grade as the **last** row of the facts list, after price. Their detail pages show **no rank** (the coffee page has no "#1 of 3"); only the wings page does. The strongest quotable answer ("rated S, the best of three coffees") exists only across two pages and a layout.
- The grade renders as a styled stamp. In the wings index the text reads `Grade: A+A+`, the grade announced and then repeated, which a plain-text extractor will see as a stutter.
- Headings are statements (`The setting`, `Brew recipes`, `Practical notes`), not questions. That is fine: see "not a criterion" above.
- The ranking-wide qualifier the verdict needs ("best of what, tasted when, on what scale") is in no single place. See A3 point 2.

Finding: C9 partly met. Wings is closest; the other four templates should follow its order, subject to the [wings constitution](wings-constitution.md) for anything wings-related (its "Presentation" section fixes the asterisk footnote and the one-line ranking summary, and any change to a wings page or the wings list must link it and flag conflicts).

### A7. Definitional clarity

First prerendered text of the key pages:

```
/                       [h1] sergn.io
                        (then only the section links: Wings, Coffee, N/A beers, Reubens, Maple syrup)
                        <title>sergn.io</title>
                        <meta name="description" content="Coffee, wings, N/A beers, reubens, maple syrup, and notes from Sergio.">
/coffee                 [p] Ranked  [h1] Coffee  [p] Best first
/wings                  [h1] Wings  [p] On a quest with Mike to find the best wings. ...
/coffee/colombia-perky  [p] Coffee notes  [h1] Colombia Perky  ... [p] A reliable coffee ...
/blog/a-table-for-two   [p] From the blog  [h1] A table for two
```

- The home page, the entry point and the only page carrying the `WebSite` node, has **no prose at all**. The sentence that says what the site is exists only in the meta description and JSON-LD `description`, which is exactly the "relying on the title tag" the issue warns about. The title is just `sergn.io`.
- Four collection indexes open with the labels "Ranked" and "Best first", which describe the mechanism but name no subject or author ("Sergio's ranked N/A beer reviews, best first"). Only Wings states what is being judged and how.
- Detail pages name the subject in the `h1` and the type in an eyebrow ("Coffee notes", "Maple syrup review"), never the site or its author in a sentence. The detail `<title>` does end in `| sergn.io`.
- `<html lang="en">` is set.

Finding: C10 not met on the home page and four of five indexes; partly met on details.

### A8. `llms.txt`

`dist/client` contains no `llms.txt` and `public/` has none. On the evidence in "what is not a criterion": Google, the largest source of AI answers for a site like this, documents that it ignores the file; none of OpenAI, Anthropic, Perplexity or Microsoft document consuming it; the proposal itself does not prescribe how a consumer should use it. Its cost is small but not zero: it is a hand-maintained list of a site whose content comes from Sanity, so it would drift unless the build generated and asserted it. **Recommend reject now, revisit if a provider in the table documents reading it** (Q9). The existing `sitemap.xml`, per-page canonical and JSON-LD already do the "tell a machine what is here" job through documented channels.

### Not verified tonight

- **Rich Results Test and schema.org validator.** The acceptance criteria want every page's JSON-LD validated. Both are web tools; the sandbox could not reach them. The build already proves each block parses, has an `@context`, and that breadcrumbs are well formed (`scripts/assert-static-output.mjs`). Validation against schema.org and Google is a manual step for the implementing PR, one page per template.
- **Lighthouse and the Playwright suite.** Not run: no code changed.
- **Exact vendor wording, for every source except OpenAI's crawler page.** The rest were located via search but not opened. See [Source verification status](#source-verification-status). Re-read Bing's [New AI Preferences](https://www.bing.com/webmasters/help/new-ai-preferences-2t1cc16d) page before writing the robots.txt PR: the `__usage_ai-training` token and the meta-tag markup must be copied from the page, not from this document.

## Open questions for the user

Each decision below is yours. The recommendation is mine, with the reason, so you can accept or overrule in one line each.

**Q1. Which retrieval and search bots may crawl?**
Recommendation: **allow** `Googlebot`, `Bingbot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Applebot`, stating each group explicitly. Why: the issue's goal is being retrieved, quoted and attributed, and these are the bots that produce answers with links back. Each vendor documents that blocking them costs visibility. Listing them by name rather than leaving them to `*` makes the policy readable and survives someone later adding a `Disallow` to `*`.

**Q2. Which bots may train on the site?** (`GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, and Bing's `__usage_ai-training` preference)
Recommendation: **disallow all six**, as a starting position. Why: vendors document that training is independent from search, so this costs no answer visibility. Training use gives no citation or link back, while the site's value is its attributed opinions. The choice is asymmetric: blocking is reversible (remove the group), but content already trained on cannot be taken back. The counter-argument, **speculative**: being in training data may make a model more likely to know the site exists unprompted. If you want that, allow `GPTBot` and `ClaudeBot` and keep the rest blocked. Caveats to accept either way: `Google-Extended` is documented to leave Search and AI Overviews untouched, so it is not an AI Overviews opt-out. Bing's training and grounding preferences are new (applied from 2027-02-01 per Bing's announcement, read in a search summary only) and its robots.txt syntax follows an IETF draft that is not final, so the exact token may change; the PR should copy it from Bing's page. Bing grounding (Copilot, AI Overview, AI Mode) is page-level only, so it cannot be set in robots.txt, and leaving it at the default Allow is consistent with Q1.

**Q3. How far to go on user-triggered fetchers?**
Recommendation: list them as allowed and **do not try to block them**. Why: OpenAI and Perplexity say robots.txt may not apply to `ChatGPT-User` and `Perplexity-User` because a person asked. A `Disallow` there is a statement of intent the vendor says it may not honour, which makes the file lie.

**Q4. Is the Studio rule "a recommended entry may be ranked with no grade" intended?**
Recommendation: **require a grade on every recommended entry** in `src/lib/content-contract.ts`, as the wings rule already does for the main list, and leave non-recommendations optional (matching `AGENTS.md`). Why: `coffee/ethiopia-direct-trade` is ranked #3 and ships no `Review` and no visible grade, which makes a ranked position that cannot be explained. This replaces the issue's "does coffee gain a rating" question, since coffee already has one. Alternative: keep it optional and accept that ungraded ranked entries carry breadcrumb only; that is valid and needs no code, but it should then be written down in the README as intended.

**Q5. Which profiles go in `sameAs`, and what does the `Person` say?**
Recommendation: add `sameAs` only for public profiles you already link from the site or use under your own name (for example GitHub), a one-sentence `description` in your own voice, and nothing you would not put on a business card. Add the real surname only if you want it attributable; `name` is currently a first name. Do **not** add an `Organization`. Also consider a small `/about` page carrying a `ProfilePage` for you: that is the page Google's profile docs describe, and it gives answer engines a place that says who writes this. Why: every attribution runs through this node and today it resolves to nothing. This is also a privacy decision, which is why it is yours.

**Q6. Should the numeric star conversion stay hidden, or should the scale be stated on the page?**
Recommendation: **keep the 1-5 mapping for crawlers and add visible scale text** (for example, a short "how I grade" section linked from each grade, stating S+ best to F worst) and fix the misleading "spread evenly" comment. Why: Google requires a marked-up rating to be visible, and an answer engine quoting "Grade: B" needs to know what B means. Alternatives: show the numeric equivalent next to the letter (clutters a deliberate letter-grade design), or drop `Review` markup entirely (loses the only machine-readable verdict). I would not drop it.

**Q7. Should ranking items carry the grade, image and a verdict in the markup?**
Recommendation: **no**, keep `position`, `name`, `url`. Instead make the visible index text carry grade and rank (already true) plus one introductory sentence (Q10), and revisit `itemListOrder` wording. Why: Google's carousel docs ignore anything beyond position and URL, no other vendor documents using richer items, and extra fields are another thing that can drift from the page. If you want to experiment, do it on one collection and measure in the Search Console and Bing AI reports (C11) before spreading it.

**Q8. What should `dateModified` mean for a review?**
Recommendation: add an **explicit "reviewed again" date** to the Studio (shown as a labelled visible date, used for `dateModified` and for sitemap `<lastmod>`), and stop using `_updatedAt` for anything a reader sees. Fall back to `publishedAt`, never to the build day. Why: a revisit is the only edit that changes a verdict; a typo fix should not claim freshness. Wings already track `visitedAt` and visit counts, so for wings the last visit is the natural source. This needs a schema change in `studio/`, which is why it is yours.

**Q9. Adopt or reject `llms.txt`?**
Recommendation: **reject for now** and record it. Why: Google documents ignoring it, no other provider documents reading it, and a hand-kept file would drift from Sanity content unless generated and asserted. Reopen if OpenAI, Anthropic, Perplexity or Microsoft document consuming it.

**Q10. Home page and index introductions: who writes them, and in what voice?**
Recommendation: one plain sentence on the home page ("sergn.io is Sergio's ranked reviews of coffee, wings, N/A beers, reubens and maple syrup, plus a blog") and one per collection index of the form the wings page already has (what is judged, by whom, best first). You write or approve the copy; `docs/brand.md` governs voice. For wings, draw it from the [wings constitution](wings-constitution.md) as that document requires. Why: C10, and it costs a visible sentence per page, with no markup.

**Q11. Should detail pages lead with a verdict block and show rank?**
Recommendation: **yes**, on coffee, N/A beers, reubens and syrup: grade, "#N of M in <collection>" and the one-sentence verdict directly under the `h1`, then facts, as wings already do. Why: C9, and it removes the only place where the answer is conveyed by layout and two pages. Keep "Q&A" style headings out (Q12). Wings pages must stay within the [wings constitution](wings-constitution.md).

**Q12. Question-form headings?**
Recommendation: **no**. Why: speculative, no vendor documents it, and it reads as SEO copy on an opinionated personal site.

**Q13. IndexNow?**
Recommendation: **skip for now**. Why: it helps Bing and a few others learn about changes faster, needs a key file and a post-deploy ping step (outside "every merge deploys" as it works today), and a small site gains little. Revisit if Bing's AI Performance report shows stale citations.

**Q14. Are Search Console and Bing Webmaster Tools set up and verified, with generative AI features included?**
Recommendation: **yes, do it before the section 3 PRs merge**, so the site has a before-and-after. Why: C11, and without it none of the changes can be shown to do anything. This is account access only you have.

## Plan for the code changes

Section 3 of the issue, split so each PR is independently reviewable and each lands one asserted invariant. Order is by dependency on the questions above. All PRs say `Part of #41`; only the last says `Fixes #41`. Each adds its assertion to `scripts/assert-static-output.mjs` and a deliberate-break check recorded in its PR (break the thing, show the build fail, restore). Unit tests follow `TESTING.md`: render real output or run real logic, assert what a crawler or reader gets, no mocking of this repo's modules.

1. **Correct the record (docs only).** Fix the README structured data paragraph (coffee has grades), tick the stale premise in the issue, link this document from the README. No code. Can go first and needs no decision.

2. **`robots.txt` policy (needs Q1-Q3).** Write explicit groups per Q1 to Q3, including Bing's `AI Training` preference if Q2 says disallow, each restating its `Allow`/`Disallow`, `Sitemap:` kept. Assertion: parse `dist/client/robots.txt` and fail if any bot named in the policy has no group, if a search or retrieval bot is disallowed, if `Sitemap:` is missing or is not the sitemap the build wrote, or if no group matches `*`. Test it against `public/robots.txt` and against a deliberately broken string. This is a machine-read file, which `TESTING.md` allows parsing directly.

3. **Entity identity (needs Q5).** Enrich the `Person` node in `src/lib/metadata.ts` (`description`, `sameAs`), keep one `author` constant so inline copies stay identical, optionally add the `/about` `ProfilePage` page. Assertion: the home graph's `Person` has a non-empty `description` and at least one absolute `https` `sameAs`; every `author` on every page has the same `@id` and `name` as the home `Person`; `/about` (if added) is in the sitemap and links back to the home page. Unit test in `src/lib/metadata.test.ts`.

4. **Rating scale and coverage (needs Q4, Q6).** Contract: a recommended entry owes a grade (`src/lib/content-contract.ts`, test in `content-contract.test.ts`). Visible scale text and a link to it from the grade. Correct the `starsByGrade` comment; keep one function as the only place stars are computed. Assertion: every prerendered detail page that shows a grade carries a `Review`, and its `ratingValue` equals the star value of that visible grade; no detail page carries a `Review` without a visible grade (C4, C6).

5. **Recency (needs Q8).** Studio field for a re-review date, `dateModified` on `Review` from it, a labelled visible date on every template, sitemap `<lastmod>` from content dates, not the build day (generate or post-process, in the same style as `scripts/generate-feed.mjs`). Assertion: every `Review` and `Article` has `dateModified >= datePublished`; the JSON-LD date for the page equals the visible `<time>` date it shows; no sitemap `<lastmod>` equals the build date unless that page's content date does.

6. **Definitional clarity and ranking text (needs Q7, Q10).** Home lead sentence; one intro sentence per index; decide `itemListOrder` wording with a comment. Assertion: the first non-navigation `<p>` of the home page and of every ranking index contains `sergn.io` or the collection's subject noun (a map from `src/lib/content-types.ts` names, so a new collection fails until it has one); on each ranking index, the `ItemList` order, count and URLs equal the visible `#N` order and links (C7).

7. **Verdict block on detail pages (needs Q11).** Lead with grade, rank and verdict on coffee, N/A beers, reubens and syrup, in the wings order. Integration test with React Testing Library in `src/components/content-detail.test.ts` asserting what a reader sees in order (grade, then "#N of M", then verdict, then facts). Assertion: on every graded detail page the grade appears in the prerendered HTML before the facts list; rank text is present and is consistent with that entry's position on the index. Wings pages follow the [wings constitution](wings-constitution.md) and the PR links it.

8. **Validation record and close-out (`Fixes #41`).** Run the Rich Results Test and the schema.org validator on one page per template (home, index, each detail type, blog post) and record the output in the PR. Run `npm run typecheck`, `lint`, `check:format`, `test`, `test:e2e`, and Lighthouse. Add the section "what was intentionally not done and why" (at least: `llms.txt`, question headings, ranking-item enrichment, `Organization`, IndexNow, if the decisions above hold), and record the policy decisions here in `docs/aeo.md` so a later agent does not redo them.

Out of scope for all of it, per the issue: chasing particular queries, off-site promotion, and rewriting existing entries beyond proving a pattern on one or two pages.

## Progress

### Round 1 (2026-12-29)

Round 1 took the parts of the plan that need none of the open questions. Each line names the plan item and criterion it serves. Every new build check was broken on purpose against a copy of the fixtures build and failed with the message quoted in the PR.

**Done:**

- **Sitemap `<lastmod>` from content (plan 5, C8).** `scripts/generate-sitemap-lastmod.mjs` runs after the prerender and replaces TanStack Start's build-day stamp. A detail page is dated by its own `Review` or `Article` (`dateModified`, else `datePublished`). A listing page gets the newest date among the detail pages it links to. A page with no content date gets no `<lastmod>`: the home page links only to collections, and an ungraded entry has no `Review` to date it by. The pure logic is in `scripts/sitemap-lastmod.mjs` with unit tests beside it. No URL carries the build day.
- **`dateModified` on reviews (plan 5, C8).** `reviewJsonLd` now emits `datePublished` and `dateModified`, both set to the date the page shows: the visit for wings and reubens, `publishedAt` for everything else. One function, `shownDate` in `src/lib/content-dates.ts`, now supplies that date to cards, detail pages and the markup, replacing three copies of the same rule. Until Q8 adds a re-review date, `dateModified` equals `datePublished` on purpose. `_updatedAt` moves on a typo fix or a reorder, so it would claim a fresher verdict than the page holds. The blog's `Article` is unchanged and still uses `_updatedAt`.
- **Visible grade scale (plan 4, C4, C6).** Every graded review page (coffee, N/A beers, reubens, syrup and wings) now prints "Grades, best to worst: S+, S, S-, A+, A, A-, B+, B, B-, C, D, F." under its grade. The text is generated from the `grades` list, so it cannot drift. Where a crown stands in for the letter (a crowned S+ outside wings), the line adds "The crown marks the one S+ picked as the best in its category.", which restates the Studio's own definition of the crown. This is factual scale text, not a "how I grade" essay. That essay, and any link to it, waits for Q6.
- **Markup matches the visible grade (plan 4, C4, C6).** Each detail page wraps its own grade in `<data value="…">`, so the letter is machine readable even where the visible mark is a crown or the wings stamp. The visible design is unchanged. The build now fails if the letter, crown or stamp label a reader gets differs from that `<data>` value, if a crown's words for screen readers name another grade or are missing, if a page shows a grade without a `Review`, ships a `Review` without a visible grade, rates a grade anything but its exact star value, prints the ladder out of star order, or puts the ladder's ends anywhere but `bestRating` and `worstRating`. The star table stays in one place (`src/lib/grade-stars.json`), which both the markup and the build check read, and its values are not evenly spaced: the S and A tiers sit close together near the top and the letters below B- drop faster, so only the order is meaningful. `bestRating` and `worstRating` now come from that table rather than being written out separately.
- **Honest dates (plan 5, C8).** The build fails if a page shows a date that its `Review` or `Article` leaves out, if a post has no `Article`, if either has `datePublished` without `dateModified`, if `dateModified` is earlier than `datePublished`, if a review's dates match no visible `<time>` on the page, or if a visible `<time>` on a detail page prints a different date from its `datetime`.
- **Ranking agreement (plan 6, C7).** The build fails unless each ranking's `ItemList` lists the same URLs, in the same order and with the same count, as the numbered list a reader sees. Wings use `aria-posinset` across tiers, and every other collection uses its "ranked best to worst" list. Hidden rows do not count. Each row is read by its title link, and every other link in the row must open the same entry, wherever it points. The only exception is the wings asterisk, which must open the non-buffalo footnote.
- **Correct the record (plan 1).** The README's structured data section no longer says coffee is unrated. It now describes the `ItemList`, review dates, the grade scale, the new checks and the sitemap dating, and links this document.

**Not done in round 1, and why:**

| Plan item                                                                        | Why not                                                                                                                                                                     |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Tick the stale premise in the issue                                           | Editing the GitHub issue is outside the worktree. Left for the PR author.                                                                                                   |
| 2. `robots.txt` policy                                                           | Q1 to Q3.                                                                                                                                                                   |
| 3. `Person` `description`, `sameAs`, `/about`                                    | Q5.                                                                                                                                                                         |
| 4. Contract: a recommended entry owes a grade                                    | Q4. Until it is decided, a ranked but ungraded entry (fixture `coffee/ethiopia-direct-trade`) ships no `Review`, no visible scale and no sitemap `<lastmod>`.               |
| 4. "How I grade" copy and a link to it from each grade                           | Q6, and it is prose in the user's voice.                                                                                                                                    |
| 5. Studio re-review date, and a word labelling the visible date on each template | Q8. The right label ("Reviewed", "Published") depends on what the date means.                                                                                               |
| 6. Home and index introductions, `itemListOrder` wording                         | Q7 and Q10. Only the C7 build check landed.                                                                                                                                 |
| 7. Verdict block and rank on coffee, N/A beer, reuben and syrup pages            | Q11.                                                                                                                                                                        |
| 8. Rich Results Test and schema.org validator                                    | Both are web tools that the sandbox cannot reach. Still a manual step: run one page per template.                                                                           |
| A6. "Grade: A+A+" in the wings list's extracted text                             | The fix changes what the wings list announces, which the screen-reader snapshots pin. It belongs with plan 7 and must link the [wings constitution](wings-constitution.md). |
| `llms.txt`                                                                       | Q9.                                                                                                                                                                         |

Wings notes, per the [wings constitution](wings-constitution.md): the wing page gained only the scale line and the `<data>` wrapper around its stamp. The constitution's Presentation section covers the asterisk footnote and the list summary, and neither changed. On wings, the crown marks rank #1 rather than a crowned S+, and the "#N of M" beside the stamp already explains it, so the wing page does not print the crown sentence.

### Round 2 (2026-12-29)

The second audit compared the round 1 fixture HTML and metadata with the visible pages, the sitemap, and primary sources. The public robots file still allows all crawlers, and the public sitemap and round 1 fixture sitemap both used the HTTPS sitemap namespace, which differs from the required XML namespace. [Sitemaps protocol](https://www.sitemaps.org/protocol.html)

- **C1 and C8, sitemap.** The build emits and requires the protocol namespace. A dated ungraded review now gets `<lastmod>` from its visible publication date. The home page and collection indexes omit it because a ranking or link can change independently of the newest linked entry. A detail with only a visit date also omits it. Blog details still use the article's edit date. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- **C4 and C8, review dates.** Round 1 used the visible date for both review fields, which mislabelled a visit as a publication on wings and reubens. Those pages still show the visit and carry undated `Review` markup. Where a review shows its publication date, the build checks both fields against that date until Q8 is decided. [Schema.org datePublished](https://schema.org/datePublished)
- **C4, subject of a review.** Wing flavors and reubens now grade their own named `MenuItem` in JSON-LD. Its `offers.offeredBy` names the restaurant, with its city and site when known, so the place stays readable without being the thing rated. The build rejects a restaurant rating on either template, a dish name that differs from the page's heading, and a restaurant that differs from the one the page shows. A schema.org review can describe a `MenuItem`, but Google omits it from the supported review-snippet types. [Schema.org Review](https://schema.org/Review), [Schema.org MenuItem](https://schema.org/MenuItem), [Google review snippets](https://developers.google.com/search/docs/appearance/structured-data/review-snippet)
- **C3 and C7, ranks and grades.** The build compares wing ranks to their ItemList in prerendered order. Each wing list grade appears once in extracted text and has one accessible name. Placement, grades, crown, list summary, and the asterisk footnote follow the [wings constitution](wings-constitution.md).
- **C4 and C6, rating scale.** Coffee already emits a `Review` when graded, and the displayed grade ladder holds across the five templates. Google requires reviews and ratings to be visible. The ladder explains the letters, but acceptance of the numeric conversion as rich-result markup remains unverified and the display policy is Q6. [Google review snippets](https://developers.google.com/search/docs/appearance/structured-data/review-snippet)
- **C2, C5, C9, C10, and C11.** The robots policy is still open. Review and article authors share the homepage Person ID, with profile details open. Prerendered notes and facts are extractable, and rank still leads on wing detail pages only. The homepage and four collection indexes still need the introductions the user approves. Account-level indexing and citation data are unverified. Google documents standard SEO requirements for AI features. [Google AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

The fixture sitemap validates against the protocol XSD. On copies of the fixture output, the build rejected the old namespace, an invented index date, a missing ungraded review date, a visit used as publication, an unsupported modification date, a restaurant rating on a wing page, and out-of-order wing ranks.

**Pending decisions and validation**

- Q1-Q3 crawler and training policy, Q4 grades required for recommendations, Q5 author identity and profile, Q6 grading copy and numeric display, Q7 ranking metadata, Q8 date labels and re-review dates, Q9 `llms.txt`, Q10 introductions, and Q11 detail verdict and rank layout.
- Q12 question headings, Q13 IndexNow, and Q14 console access remain open. The original issue still describes coffee as unrated, and the README and this audit record the correction.
- External schema.org and Rich Results Test results remain pending for the changed pages. Fixture tests check the served output locally. The issue stays open for the remaining decisions and close-out.

### Round 3 (2026-12-30)

Round 3 took the remaining items that need no answer to an open question, and added an SEO pass over the fixtures build: every prerendered page's title, description, canonical, Open Graph and Twitter tags, structured data, headings, images, internal links, 404 handling, sitemap, robots file and loading path. The audit used the fixtures build plus `curl -I` against the live site for hosting behaviour that a local build cannot show. Every new build check was broken on purpose against a copy of the fixtures build and failed with its own message. The checks are listed under **New build checks** below.

**SEO findings, and what happened to each:**

| Area                              | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Outcome                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Canonical URLs (C1)               | **Every canonical URL redirected.** On the live site, `curl -I https://sergn.io/coffee` and `https://sergn.io/blog/politics-always-affects-you` answered `301` to `/coffee/` and to the post's trailing-slash URL. The page at the slash URL declares the slashless URL canonical, the sitemap lists the slashless URL, and every internal link uses it, so every signal pointed at a URL that redirects away. The cause is the prerender layout: `coffee/index.html` is a directory index, which Netlify serves only at `/coffee/`. | **Fixed.** `autoSubfolderIndex: false` in `vite.config.ts` writes `coffee.html`, which Netlify serves at `/coffee`. The trailing-slash duplicates of the indexes are no longer prerendered. `scripts/page-files.mjs` maps URLs to files for every build script. The build fails on any directory index but the root, and the e2e link crawl no longer follows redirects. |
| Titles                            | A title typed with spaces shipped as `<title> Pub Grill Reuben  \| sergn.io</title>`, and in `og:title`. Detail titles named only the entry ("Hamel \| sergn.io"), which says nothing about what Hamel is in a search result.                                                                                                                                                                                                                                                                                                        | **Fixed.** Titles and every JSON-LD name are whitespace-collapsed. A detail title is "entry \| collection \| sergn.io", the collection being the one its breadcrumb names. `og:title` is unchanged.                                                                                                                                                                      |
| Meta descriptions                 | Detail descriptions were bare fragments ("Ethiopia", "Store Brand"), and an entry with no details used its title as its description ("Hamel").                                                                                                                                                                                                                                                                                                                                                                                       | **Fixed** with a factual template, not new prose: "Maple syrup review, graded A: Hidden Springs Maple · Amber, Rich Taste". The grade is the one the page shows; an ungraded entry claims none. Blog posts keep their authored excerpt.                                                                                                                                  |
| Open Graph and Twitter            | `og:image:alt` on a page with its own photo was the entry title, not a description of the photo.                                                                                                                                                                                                                                                                                                                                                                                                                                     | **Fixed.** It is the photo's own alt text, falling back to the title only when the photo has none.                                                                                                                                                                                                                                                                       |
| Structured data                   | `WebSite.url` and the `Person.url` were `https://sergn.io`, while the home page's canonical is `https://sergn.io/`.                                                                                                                                                                                                                                                                                                                                                                                                                  | **Fixed.** Both are the home canonical.                                                                                                                                                                                                                                                                                                                                  |
| Structured data validity (plan 8) | All 60 JSON-LD blocks in the fixtures build checked against the schema.org vocabulary (`schemaorg-current-https.jsonld`, downloaded 2026-12-30): every type and property exists, every property is in its type's domain, every nested value is in its range, and `itemListOrder` is a real enumeration member. No problems.                                                                                                                                                                                                          | **Passed.** The Rich Results Test is a browser app with no API, so it is still a manual step. Google's review snippet does not list `MenuItem` (round 2), so wing and reuben reviews will not earn stars there, by design.                                                                                                                                               |
| 404 handling                      | Unknown URLs answer 404 with the styled page (live check), and the page is `noindex`. The Netlify rule pointed at `/not-found`, which only resolved because of the directory index this round removes.                                                                                                                                                                                                                                                                                                                               | **Fixed.** The rule names `/not-found.html`.                                                                                                                                                                                                                                                                                                                             |
| Headings, images, internal links  | Every page has one `h1` and no skipped levels; every image has an alt attribute (empty only on decorative images, such as a wing sibling's thumbnail, whose heading names it), intrinsic size and, when responsive, `sizes`; every internal link resolves without a trailing slash. Detail pages reach their collection through the header (and the wings crumb).                                                                                                                                                                    | No change needed. Alt text and `sizes` are now asserted alongside the existing checks.                                                                                                                                                                                                                                                                                   |
| Sitemap and robots                | The sitemap already equals the set of indexable pages. `robots.txt` allows everything and names the sitemap.                                                                                                                                                                                                                                                                                                                                                                                                                         | Policy still open (Q1 to Q3). The policy-neutral half of plan 2's check landed: the `Sitemap:` line must name the built sitemap and `User-agent: *` must not be blocked outright.                                                                                                                                                                                        |
| Core Web Vitals                   | The LCP image is preloaded with matching `sizes` and high priority, fonts are self-hosted with `font-display: swap` and preloaded, and images carry intrinsic size. The existing payload, font and priority checks cover the rest.                                                                                                                                                                                                                                                                                                   | No change needed.                                                                                                                                                                                                                                                                                                                                                        |

**AEO items done this round:**

- **C1, snippet eligibility.** The build fails if any page but the 404 is `noindex`, or if any page opts out of snippets (`nosnippet`, `none`, `max-snippet:0`). The 404 page may declare no canonical or `og:url`.
- **C5, one author entity (plan 3's consistency check, not its content).** Every `author` and `publisher` on every page must reference the home page's `Person` by `@id`, and any `name` or `url` it restates must match. Whatever Q5 adds to the `Person`, no page can drift from it.
- **C4, markup names its own page.** A `Review` `url`, an `Article` `mainEntityOfPage` and an `ItemList` `url` must each be the canonical of the page they sit on.
- **C9 and C4, the answer in the snippet.** A review's description states the grade the page shows, and the build fails if it claims another or omits it.

**New build checks** (`scripts/search-head.mjs`, `scripts/robots-txt.mjs`, `scripts/page-files.mjs`, each with unit tests beside it, wired into `scripts/assert-static-output.mjs`): one of each search-facing head tag; no stray spaces in printed head text; `og:url` equal to the canonical and the served URL; Twitter tags equal to their Open Graph sources; a title of entry, collection, site; a description that is not just the title; the preview photo's alt equal to the page's; the robots meta rules above; the `robots.txt` rules above; the 404 rule and its file; no directory index; an alt attribute on every image (empty allowed, for decorative images) and `sizes` (`scripts/image-tags.mjs`); the author and page-pointer rules above; `WebSite.url` equal to the home canonical; the description's grade.

**Not done in round 3, and why:**

| Item                                                                                                                                         | Why not                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `robots.txt` bot and training groups                                                                                                         | Q1 to Q3.                                                                                                   |
| `llms.txt`                                                                                                                                   | Q9.                                                                                                         |
| `Person` `description`, `sameAs`, surname, `/about` `ProfilePage`                                                                            | Q5.                                                                                                         |
| Grade required on recommended entries; "how I grade" copy                                                                                    | Q4 and Q6.                                                                                                  |
| Re-review date, date labels                                                                                                                  | Q8.                                                                                                         |
| Home and index introductions; a longer home title; the short index descriptions                                                              | Q10. "Longer notes from sergn.io." and the bare "sergn.io" home title are copy in the user's voice.         |
| Verdict block and rank on coffee, N/A beer, reuben and syrup detail pages                                                                    | Q11.                                                                                                        |
| Rich Results Test                                                                                                                            | Browser-only tool. Run one page per template on the deploy preview.                                         |
| Lighthouse                                                                                                                                   | Not run in the sandbox.                                                                                     |
| Product `image` in `itemReviewed`, `og:image:width`/`height`, `og:type` of `article` for reviews, an `Article` image for posts with no cover | Optional or speculative improvements, not defects. Left for a later round so each can be judged on its own. |
| `/pages.json` (written by TanStack's sitemap generator) and `/not-found` answering 200 when requested directly                               | Harmless: neither is linked or in the sitemap, and the 404 page is `noindex`.                               |

**What to verify on the deploy preview:** run `npm run check:deploy -- <deploy preview URL>`, adding an `/old-url=/new-url` pair for any slug that has a `previousSlugs` entry. It checks that every collection index and one detail page per collection answer `200` with no `Location`, that their trailing-slash forms answer `301` to the slashless URL, that each old URL answers `301` to its new one, and that an unknown URL answers `404`. Run against `https://sergn.io` on 2026-12-30, before this change deploys, it fails every index and detail page the way C1 describes (`/coffee` answers `301` to `/coffee/`), so it does detect the defect. Netlify's support guide on trailing slashes ([answers.netlify.com/t/31191](https://answers.netlify.com/t/support-guide-how-can-i-alter-trailing-slash-behaviour-in-my-urls-will-enabling-pretty-urls-help/31191), reviewed July 2025, **opened**) says that for a file at `/blog.html`, `/blog` serves it and `/blog/` answers `301` to `/blog`. What neither that guide nor the docs cover is a flat `coffee.html` beside a `coffee/` directory with no index, which is this site's layout for every collection, so the deploy preview is still the proof. Explicit trailing-slash rules in `netlify.toml` are not a fallback: Netlify's [redirect options](https://docs.netlify.com/manage/routing/redirects/redirect-options/) (**opened**) say "Netlify will match paths to rules regardless of whether or not they contain a trailing slash" and "You cannot use a redirect rule to add or remove a trailing slash", and the docs' example of such a rule is marked "This rule will cause an infinite redirect". If the preview fails the check, the layout change is what has to be revisited.
