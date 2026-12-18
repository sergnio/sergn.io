# Summary: #41 AEO research and audit

Branch `overnight/sergn-io-issue-41-answer-engin-fcbfd7`, one commit (`docs: Research and audit answer engine optimization for #41`). Not pushed, no PR opened.

## What I did

- Wrote `docs/aeo.md`:
  - a crawler table (Googlebot, Google-Extended, Bingbot, OAI-SearchBot, GPTBot, ChatGPT-User, Claude-SearchBot/User, ClaudeBot, PerplexityBot/User, Applebot(-Extended), CCBot), each marked documented or inferred;
  - 11 criteria (C1-C11), each with its basis and label;
  - a "not a criterion" list (llms.txt, question headings, FAQ markup, etc.);
  - eight audit findings (A1-A8) with quoted evidence from a fixtures build (`npm ci`, `npm run build:fixtures`, `grep -a` on `dist/client`);
  - 14 open questions for Sergio, each with a recommendation and reason;
  - an 8-PR plan for section 3, each with the build assertion it adds.
- Added a one-line pointer to it in `docs/backlog.md`.
- No site code, `robots.txt` or structured data touched.

## Findings worth knowing first

1. **The issue's premise on coffee is stale.** `Coffee` already has `grade` and ships a `Review` (`coffee/colombia-perky`). The README's structured data paragraph is also stale on this. The real gap is that a recommended entry can be ranked with no grade: fixture `coffee/ethiopia-direct-trade` is #3 and ships breadcrumb only. This changes Q4 from "does coffee gain a rating" to "should a recommended entry owe a grade".
2. **Sitemap `<lastmod>` is the build date on all 32 URLs** and reviews have no `dateModified`.
3. **The home page has no prose**, only `<h1>sergn.io</h1>` and nav. Four of five rankings introduce themselves as "Ranked / Best first".
4. **Rating not visible as a rating:** the page shows "Grade S", the markup says 4.8/5. Google requires visible ratings, and no page explains the scale. The `starsByGrade` comment says "spread evenly" and the values are not.
5. `robots.txt` is `User-agent: *` / `Allow: /` only, so training bots are allowed by omission.

## What I did not do

- **Run the Rich Results Test or schema.org validator.** Needs network; the sandbox firewall required an approval nobody could give. The issue's validation acceptance item stays for the implementing PRs.
- **Read vendor pages directly.** Direct fetches (Google, OpenAI, Perplexity, schema.org, llmstxt.org) were blocked, so sources were located and summarised through web search. The doc says so at the top. **Re-read the cited pages before relying on exact wording.** Apple's Applebot page and Common Crawl's CCBot page were not retrieved at all and are labelled inferred.
- Run Lighthouse or Playwright (no code changed).
- `github-account personal` is not installed in the sandbox, so the identity pin was not run. The existing git identity (`sergnio`, noreply) was used. Run `github-account personal` and `github-account status` before pushing.
- Per `AGENTS.md`, the commit carries no co-author line.

## Test results

Docs-only change, so no code tests were relevant. `npm ci` and `npm run build:fixtures` succeeded (the build includes `assert-static-output.mjs`). `prettier --check docs` passes. No em dashes in the new text.

## Reviewer: look at first

1. "Open questions for Sergio" in `docs/aeo.md` (Q1-Q3 on bot policy are the ones that gate PR 2).
2. Audit A3 (coffee premise) and A5 (recency), the findings that change the issue's scope.
3. The source-verification caveat, then spot-check two or three cited URLs.

## Suggested PR body

> Part of #41
>
> Adds `docs/aeo.md`: the criteria this site holds itself to for answer engines (each tied to a cited source and labelled documented, inferred or speculative), an audit of the prerendered output against them, the decisions that are Sergio's with a recommendation each, and a proposed split of the code changes into small PRs. No site code, `robots.txt` or structured data changes. This is section 1 and 2 of the issue; section 3 follows, so #41 stays open.
>
> Notes for review: the issue says coffee has no rating, but coffee already has a grade and ships `Review` markup, so the audit reframes that question. Vendor docs were reached through search summaries, not read in full, and the Rich Results Test could not be run; both are called out in the doc.
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)
