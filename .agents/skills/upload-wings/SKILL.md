---
name: upload-wings
description: Add a wing review to the user's Sanity Studio using the Sanity CLI from rough notes, grades, and a photo. Use when asked to upload wings, add a wing review to Studio, or save/publish wings on sergn.io. No browser involvement. Defaults to a draft; publishes only when explicitly requested.
---

# Upload wings

Turn rough notes and a photo into a complete `wingReview` through the authenticated Sanity CLI. Do not open, automate, or depend on a browser. Do not build reusable scripts or new credential infrastructure for a content upload.

## Context and access

- Resolve the repository root as `../../..` relative to this skill directory (resolve symlinks first). Run Sanity commands from its `studio/` directory.
- Before authoring, read `AGENTS.md`, the hosting/content guidance in `README.md`, `studio/sanity.cli.ts`, `studio/schemaTypes/reviews.ts`, `studio/schemaTypes/location.ts`, `studio/schemaTypes/shared.ts`, and `src/lib/content-contract.ts`. These are authoritative if configuration or fields change.
- Read `docs/wings-constitution.md` and follow it: one entry per flavor and wing type, the S-tier gate, and which wings belong on the main list. Ask the user before applying a grade or status it does not allow.
- Read `~/.agents/VOICE.md` before editing prose in the user's voice. Preserve his opinions and phrasing; lightly clean up notes, never invent tasting experiences.
- Confirm project and dataset from `studio/sanity.cli.ts`. Use explicit `--project-id` and `--dataset` flags on dataset commands. Current values are `0vbjaawm` and `production`.
- Use `npx --no sanity --help` and per-command `--help` for the installed CLI syntax. Use its existing login, not a Studio browser session. Check authentication with `npx --no sanity api users/me` and project access with `npx --no sanity users list`.
- If authentication is absent or expired, stop and ask the user to authenticate independently with `cd studio && npx --no sanity login`, then resume when ready. Do not launch login or any browser yourself. Never request credentials in chat, read/extract stored tokens, or put credentials in commands, temporary files, the repository, or `.env.local`.

## Collect and map content

Accept conversational input with an attached image or local image path. No template is required. Extract everything already supplied, then ask one compact question covering only missing required information or genuine ambiguity.

- Every wing, recommended or not, points at a `location`: one physical place (a single branch, never a whole chain) shared by every wing reviewed there. A location owes a name, a unique slug, a city, and an address; its website, map point, and visit count are optional.
- Required of a recommendation: title, unique URL slug, location, visit date, order's style/flavor, hero image with alt text, and review notes.
- Required of a non-recommendation: title, unique URL slug, location, and the notes saying why it is not worth returning to. Every other field stays optional, so fill in what is known and leave the rest unset rather than inventing a fuller record.
- Recommendation status: settle it from the user's notes, and ask when they do not. Write `recommendationStatus` explicitly on every draft instead of leaning on the schema default; it decides which fields the contract demands, which Studio list the review appears in, and whether it is ranked at all.
- Derive a concise title from the location's name and flavor, and never end it with "Wings": the whole page is wings, so "Runyons Buffalo", not "Runyons Buffalo Wings". Generate a lowercase, hyphen-separated slug from the title, at most 96 characters; ask only if ambiguous. Check uniqueness across both drafts and published wing reviews.
- Ask a recommendation for the visit date if absent. Do not default to today. Resolve relative dates against the user's local date and clarify ambiguous dates; use an approximate exact date only with user approval. Ask a non-recommendation once, accept that the date may not be remembered, and leave `visitedAt` unset rather than pressing for it.
- Visit count lives on the location, because a visit is to the place, not to one flavor. When a review adds a visit to a known location, ask once whether to bump its `visitCount`. On a new location, ask once if the notes do not say; when it is one or unknown, leave it unset, since the site reads a missing count as one visit.
- Grade: optional, one of `S+`, `S`, `S-`, `A+`, `A`, `A-`, `B+`, `B`, `B-`, `C`, `D`, `F`. Do not convert a score out of five or any other scale without clarification. Preserve category grades in notes and ask which grade, if any, is overall; do not invent an average.
- `isCrowned` marks the single best entry in the category. Only an `S+` can wear it, and only one per category, so never set it unless the user says so outright. The Studio rejects a second crown, and the page prints the crown in place of the letter.
- Optional on the wing: heat, positive integer piece count, sides, price, photo caption/credit, and publication date. Leave unknown optional fields unset. Store a supplied USD price as integer cents; clarify ambiguous currency.
- Inspect the image locally before writing factual alt text (5-180 characters). Describe visible subjects, not an imagined flavor or filename. Preserve supplied credit; never invent attribution.
- Run every photo through the `prepare-photo` skill before uploading, and upload only its output. It turns the photo upright, strips GPS and other metadata, converts it to sRGB JPEG, and never touches the original.
- If an attachment has no accessible local file, ask for a usable file/path. For several photos, ask which is the hero unless specified; add additional images to review notes only if requested.

## CLI workflow

### 1. Check for existing content

Query matching wing reviews by location name, title, and date before uploading assets or creating documents. Use an authenticated query with API version `2021-06-07` for raw draft and published visibility:

```sh
npx --no sanity documents query '*[_type == "wingReview" && (location->name match "*Northbound*" || title match "*Northbound*")]{_id, title, visitedAt, "location": location->name}' --api-version 2021-06-07 --project-id 0vbjaawm --dataset production
```

Substitute the actual search terms, constructing queries safely instead of interpolating unescaped user text. If a likely duplicate exists, ask whether to finish/update it or create a distinct visit. Never overwrite an existing review without authorization. Query slug conflicts too, excluding both IDs of the document being edited.

### 2. Find or create the location

Search existing locations by name and city before creating one, with the same authenticated raw query:

```sh
npx --no sanity documents query '*[_type == "location" && (name match "*Northbound*" || slug.current match "*northbound*")]{_id, name, "slug": slug.current, address, city, state, zip, url, visitCount}' --api-version 2021-06-07 --project-id 0vbjaawm --dataset production
```

- One match at the same place: use its published `_id`. Confirm with the user only when two branches could both fit. If it has no `state` or `zip`, mention it so the user can fill them in; the directions link reads only street and city until then.
- No match: ask for the street address, city, state, and ZIP code if the notes do not give them; never guess an address. Create a new published location (`_type: "location"`, `_id` of `location-<slug>`, `name`, `slug: { _type: "slug", current: "..." }`, `address`, `city`, `state` as a two-letter code like `"MN"`, `zip` as five digits or ZIP+4, plus a supplied `url` or `visitCount`) with `npx --no sanity documents create`, after checking the slug is unused by any location. A wing cannot be published until the location it points at is published.
- Never create a second location with the same name and city as an existing one; that is the same place, or a branch the user has to name.

### 3. Upload the photo

Use `npx --no sanity assets upload --help`, then upload the local file with explicit project/dataset flags. Save the returned asset JSON in a temporary directory and use its actual `_id` as the image reference. Do not guess asset IDs or URLs. Use a neutral filename such as `wing-review.jpg` rather than exposing the original camera filename. Reuse a verified asset from an earlier successful upload when resuming instead of uploading again.

A non-recommendation with no photo skips this step. Do not ask for one twice or hold the upload waiting on it; the detail page renders without a hero image.

### 4. Prepare and validate the draft

Prepare JSON/NDJSON in a unique temporary directory outside the repository. For a new review, generate a UUID and set `_id` to `drafts.<uuid>`, never the bare UUID. Use the exact schema shape:

- `_type: "wingReview"`.
- `recommendationStatus: "recommended"` or `"notRecommended"`, always set explicitly.
- `slug: { _type: "slug", current: "..." }`.
- `mainListRole: "buffalo"`, `"bestNonBuffalo"`, or `"none"`, per the constitution's main list rules; ask when the notes do not settle it, since the build fails without it.
- `location: { _type: "reference", _ref: "<location _id from step 2>" }`, on every wing.
- `visitedAt: "YYYY-MM-DD"`, `order: { styleOrFlavor: "..." }` plus supplied optional order values, and `heroImage: { _type: "imageWithAlt", image: { _type: "image", asset: { _type: "reference", _ref: "<uploaded asset ID>" } }, alt: "..." }`. A recommendation owes all three. On a non-recommendation each is optional: include the ones the user actually supplied and omit the rest entirely. Never fabricate a date, a flavor, or a photo to fill the shape out.
- `notes`: Portable Text blocks with unique `_key` values, `_type: "block"`, `style: "normal"`, `markDefs: []`, and `children` containing `_type: "span"`, `_key`, `text`, and `marks: []`.
- Omit unknown optional objects entirely, rather than creating incomplete money or order objects.

For an authorized update, fetch the latest draft (or published document if no draft exists), preserve unrelated fields, and apply only the requested changes. Do not change an existing published slug without permission. Never delete or unpublish a published document to save a draft.

CLI/API writes bypass Studio form validation. Before writing, validate the candidate NDJSON against the local schema:

```sh
npx --no sanity documents validate --file /tmp/<unique-directory>/candidate.ndjson --yes --format json --project-id 0vbjaawm --dataset production
```

Inspect validation output, not just the exit status. Resolve errors from known facts, ask if information is missing, and check the content contract too. Never claim a complete draft or publish content with unresolved required-field errors.

### 5. Save and read back

For a new draft, use `npx --no sanity documents create <candidate.json>` with explicit project/dataset flags and no `--replace`. Retain its ID across retries and query before retrying an uncertain write.

For existing drafts, use `npx --no sanity api` with a JSON mutation body and a revision-guarded patch (`ifRevisionID` using the fetched `_rev`). Use `set` for supplied fields and `unset` only when explicitly needed. For a published review without a draft, create a draft copy with the same base ID, excluding system revision/timestamp fields. A conflict means refetch and reconcile, not blindly replace.

Authenticated mutations can be sent without exposing credentials:

```sh
npx --no sanity api 'data/mutate/{dataset}' --project-hosted --api-version v2021-06-07 --project-id 0vbjaawm --dataset production --method POST --input /tmp/<unique-directory>/mutation.json --header 'Content-Type: application/json'
```

Read back the exact draft using an authenticated raw query. Verify persisted title, `recommendationStatus`, location reference, date, flavor, grade, notes, image reference, alt text, optional values, and draft ID. Check the status against what was intended before step 6 branches on it: an absent value reads as a recommendation, so a partial write would route a non-recommendation into the ranking path while the read-back looks fine. Validate the read-back document as well. Do not report success solely because the write command exited successfully.

### 6. Rank a recommendation before the upload is finished

A rank belongs to a recommendation only, so this step follows `recommendationStatus`.

**Not recommended: skip this step.** `src/lib/content-contract.ts` exempts a non-recommendation from the rank rule, `studio/deskStructure.ts` keeps it out of the orderable list, and the site sorts it by date beneath the ranking. There is nothing to drag and nothing to wait for. Go straight to step 7.

**Recommended: the upload is not finished until the review has a rank, and assigning it is part of the upload.** Place it by grade so the user only drags to correct the order, never to fill it in:

0. If the entry already has an `orderRank`, keep it: the user may have placed it by hand. Skip to step 4 and only verify it.
1. Fetch the current ranking with an authenticated raw query, counting a draft and its published copy once (prefer the draft) and leaving out both IDs of the entry being ranked: `*[_type == "wingReview" && recommendationStatus != "notRecommended" && defined(orderRank) && !(_id in [$draftId, $publishedId])]{_id, title, grade, isCrowned, orderRank} | order(orderRank asc)`.
2. Treat the existing order as the user's: he reorders by hand, so never re-rank an existing entry. Place the new one directly beneath the last entry graded at or above it (`S+` down to `F`, a crowned entry above all), or at the top if there is none. An ungraded entry goes to the bottom. Place several new entries one at a time, best first, so each sees the last.
3. Generate a rank between its neighbors with the repository's `lexorank` package, run from a repository checkout with dependencies installed (`npm ci`). Pass each rank in single quotes and only after checking it matches `^[0-9]\|[0-9a-z]+:[0-9a-z]*$`, since it came from the dataset and goes into a shell command. Pass an empty string for a missing neighbor, and stop if it prints nothing rather than writing an empty rank:

```sh
node -e '
const { LexoRank } = require("lexorank")
const [above, below] = process.argv.slice(1).map((rank) => rank && LexoRank.parse(rank))
console.log((above && below ? above.between(below) : above ? above.genNext() : below ? below.genPrev() : LexoRank.middle()).toString())
' '<rank above>' '<rank below>'
```

4. Set `orderRank` on the draft with a revision-guarded patch, read it back, and verify it is unique among recommended wing reviews and sorts between its intended neighbors.

Tell the user where it landed (between which two entries) and that he can drag it in **Wing reviews - Recommended** in the Studio if it is off. An unranked or duplicate-ranked recommendation is an incomplete upload: do not publish it, and do not report it as done.

### 7. Publish only when explicitly requested

An explicit request to publish authorizes publishing after verification; do not ask redundantly. "Upload" or "add to Studio" alone means draft.

Use the CLI's authenticated API command and the currently documented Sanity document publishing action. Inspect `npx --no sanity openapi --help` and the relevant Actions API specification before constructing the request; do not guess the payload. Prefer the supported publish action over manually creating a published document and deleting its draft. If the supported action cannot be established, leave the verified draft and report the blocker.

Read back the published base ID and verify its content and draft state. The public site is statically built: publication and deployment are separate. Use `curl` or another terminal HTTP client to check the public `/wings/<slug>` page and confirm the actual new content, not just an HTTP 200. No browser. If not verified, say "Published in Studio; public-site update not verified." Do not create hooks, change hosting, or trigger unrelated deployments without authorization.

## Finish

Reply briefly with title, overall grade if supplied, recommendation status, and verified draft/published status. For a recommendation, say where it was ranked. Include the document ID and, if the Studio route can be established from repository configuration, a Studio link (never claim it was opened or verified in a browser). Report blockers or incomplete fields clearly. Do not commit/push code for a content upload.

## Invocation

- Pi: `/skill:upload-wings`
- Claude Code: `/upload-wings`

Example input: "Buffalo wings at Example Tavern, visited June 5, 2026. Grade A+. Crispy, good heat, a little dry. 10 wings for $16. Photo: /path/wings.HEIC. Save as draft."
