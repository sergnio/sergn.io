# Content to-do

Every review entry that still needs something from the user, read from the public `production` dataset on
2026-12-29. Part of [#54], and covers what is left of [#39].

This is a snapshot, not a live list. Tick items off here or rerun the query at the bottom and rewrite it.

Each entry is listed by its Studio name (the document `title`, which is what the Studio list shows), under
the Studio list it lives in. Collections run worst first, and so do entries within a collection: missing
entries and missing photos first, then thin notes, then optional fields.

## At a glance

| Collection  | Published                | [#54] floor (3) | [#54] target (5) | Biggest gap                                    |
| ----------- | ------------------------ | --------------- | ---------------- | ---------------------------------------------- |
| N/A beers   | 0                        | 3 short         | 5 short          | Empty, the index renders its empty state       |
| Reubens     | 0                        | 3 short         | 5 short          | Empty, the index renders its empty state       |
| Wings       | 15 (13 on the main list) | met             | met              | 7 entries have no photo; Bunny's is unrecorded |
| Coffee      | 3                        | met             | 2 short          | Notes are one or two sentences; no dates       |
| Maple syrup | 6                        | met             | met              | Price and maple grade mostly blank             |
| Blog        | 5                        | n/a             | n/a              | "First post" is still a test post              |

To clear [#54]'s floor: 6 new entries (3 N/A beers, 3 Reubens). To hit its target of five everywhere: 12 new
entries (5 N/A beers, 5 Reubens, 2 coffees), plus a photo on 7 wing entries.

Things that are fine everywhere and are not repeated below: all 24 published reviews (15 wings, 6 syrups,
3 coffees) have a grade and a rank (`orderRank`). Blog posts have neither, by design. Every photo that exists
has alt text, and every published entry has a valid slug. Every wing points at a location with a name, city,
and address. Every published grade order matches the ranking, as
[the wings constitution](wings-constitution.md) Article III requires.

## Drafts

- [ ] **Check for drafts in the Studio.** The public dataset never shows drafts to an anonymous reader, so
      this audit could not see any. The last two counts on record ([#39] on 2026-10-04, [#54] when it was
      filed) both found zero. To check, run this from `studio/` while logged in:
      `npx sanity documents query '*[_id in path("drafts.**")]{_id, _type, title}' --api-version v2024-01-01`.
      Keep the version flag: the CLI's default version hides drafts, so an empty result would mean nothing.
      Any result is an unpublished draft that belongs on this list.

## Issue [#54]: fill each collection to 3-5 entries

- [ ] N/A beers: add at least 3, ideally 5 (`upload-na-beer` skill).
- [ ] Reubens: add at least 3, ideally 5 (`upload-reuben` skill).
- [ ] Coffee: add 2 more to reach 5 (`upload-coffee` skill). Optional, the floor is met.
- [ ] Wings: add photos to the 7 entries listed below. [#54] asks for a hero image on every entry.
- [ ] Once the new entries are in, do one ranking pass per collection, as [#54] suggests, rather than one per
      upload.
- [ ] After publishing, confirm a new build deployed (the site is prerendered, so publishing alone changes
      nothing), then check the live site: the new entries show up and no review index still renders its empty
      state.
- Already done: the three upload skills [#54] asked for exist in `.agents/skills/`, and all 24 published
  reviews have a rank.

## Issue [#39]: pending wing reviews

- [ ] **Bunny's** is still not recorded. There is no location record and no entry. Needs a visit date,
      flavor (one entry per flavor tried, per Article V), grade, notes, and a photo.
- [ ] Photos: [#39] listed eight of nine entries without one. Runyons Buffalo, both Steve O's entries,
      Wingstop Original Hot, and King of the Wing now have one. Still missing: Hilltop Buffalo, Monte Carlo
      House Asian Zing, Cedar Inn Buffalo, The Nook Buffalo, and three entries split out since [#39] (Runyons
      Spicy Buffalo, Wingstop Korean BBQ, Wingstop Smoky BBQ).
- [#39]'s "Flavors folded into notes" section predates constitution 2.0.0. Article V now requires every flavor
  tried to be its own entry, so the folded flavors show up as missing entries under Wings below.

## N/A beers (Studio: "N/A beers - Recommended")

- [ ] **No entries.** The collection is empty. See [#54] above.

## Reubens (Studio: "Reuben reviews - Recommended")

- [ ] **No entries.** The collection is empty. See [#54] above.

## Wings (Studio: "Wing reviews - Recommended")

Rules: [wings constitution](wings-constitution.md). Notes are checked against Article I and II (flavor first,
then crunch, juiciness, and size, with size noted only when it is unusual). A missing size is not listed as a
gap, because this audit cannot tell whether the wings were unusual; add it if they were. Price is checked
against Article II: it breaks ties between otherwise even wings, so a missing price matters most where two
entries share a grade.

Wings have one photo slot today. A second photo can go inline in the notes now, or wait for
[#94] (several photos with one cover).

### Flavors with no entry of their own (Article V)

Only Hilltop Spicy Asian is confirmed as eaten. The other three items (four flavors) are guesses from a
photo's alt text or an old slug, so confirm each flavor was actually tried before writing a review. If it was
not, delete the item.

- [ ] **Hilltop Spicy Asian.** Confirmed (graded B in [#39], folded into Hilltop Buffalo's notes at the time,
      and no longer mentioned there). Needs its own entry at the Hilltop location, main list role "Neither".
- [ ] **NE Moose Bar & Grill, second flavor.** Needs confirmation. The photo shows two flavors and the
      entry's old slug was `ne-moose-bar-grill-buffalo-and-asian`, so an Asian-style flavor was likely tried.
- [ ] **King of the Wing Spicy Garlic.** Needs confirmation. The photo shows spicy garlic wings beside
      the buffalo.
- [ ] **Steve O's Teriyaki and Sweet and Spicy.** Both need confirmation. The Drums & Flats photo shows
      both beside the buffalo.

### Entries

- [ ] **The Nook Buffalo** (B+)
  - [ ] No photo.
  - [ ] Notes are 5 words ("Nothing notable, they were decent.") and cover none of flavor, crunch, or
        juiciness.
  - [ ] No price, and it ties Cedar Inn Buffalo at B+.
- [ ] **Cedar Inn Buffalo** (B+)
  - [ ] No photo.
  - [ ] Notes are about the supplier change, not the wing: no flavor, crunch, or juiciness. "(July 26)"
        reads as a date; spell it out.
  - [ ] Visit date is 2025-03-16, but the notes describe a later visit after the supplier change. Either move
        the date to the visit the grade reflects or say which visit the grade is for ([#93] tracks visit
        history).
  - [ ] No price, and it ties The Nook Buffalo at B+.
- [ ] **Wingstop Korean BBQ** (B)
  - [ ] No photo.
  - [ ] Notes are shared boilerplate with Smoky BBQ ("Part of a forty-wing order..."). Nothing about this
        flavor.
  - [ ] No price. Low priority: it was one 40-piece order, priced on Wingstop Original Hot.
- [ ] **Wingstop Smoky BBQ** (B)
  - [ ] No photo.
  - [ ] Notes are the same boilerplate as Korean BBQ. Nothing about this flavor.
  - [ ] No price. Low priority, same order as above.
- [ ] **Runyons Spicy Buffalo** (A)
  - [ ] No photo.
  - [ ] Notes (15 words) cover the sauce only: no crunch or juiciness.
  - [ ] No price, and it ties NE Moose Bar & Grill Buffalo and Monte Carlo House Asian Zing at A.
- [ ] **Monte Carlo House Asian Zing** (A, asterisk wing)
  - [ ] No photo.
  - [ ] Notes say "crispy" but nothing about the House Asian Zing sauce itself, which Article I makes the
        main thing.
  - [ ] No price, and it ties two others at A.
- [ ] **Hilltop Buffalo** (A+)
  - [ ] No photo.
  - [ ] Notes cover cooking, breading, and size, but not how the buffalo sauce tastes.
  - [ ] Its Spicy Asian has no entry (see above).
- [ ] **NE Moose Bar & Grill Buffalo** (A)
  - [ ] Notes are 8 words. No crunch.
  - [ ] No price, and it ties two others at A.
  - [ ] Possible second flavor has no entry; confirm it first (see above).
  - [ ] Only one photo.
- [ ] **King of the Wing** (B-)
  - [ ] Notes are 9 words and compare it to BWW without saying what was wrong with the wing.
  - [ ] Studio name has no flavor; every other wing is "Venue Flavor". Consider "King of the Wing Buffalo"
        ([#40] would derive this). Changing the title alone does not change the slug.
  - [ ] Notes say "not great" and "more expensive", but it is a recommendation with no price recorded.
        Decide whether it belongs under "Not recommended", and add the price either way.
  - [ ] Possible Spicy Garlic has no entry; confirm it first (see above).
  - [ ] Only one photo.
- [ ] **Sportsmen's Hot** (A-)
  - [ ] Notes cover sauce and price history but not crunch or juiciness. The photo's alt text says
        boneless; if so, say so in the notes.
  - [ ] Only one photo.
- [ ] **Steve O's Drums & Flats Buffalo** (S-)
  - [ ] Notes say "crispy" and "normal size" but nothing about the sauce or juiciness. Two typos: "is cook"
        and "so proud that and are".
  - [ ] No price, and it ties Steve O's Big Boy Buffalo at S-.
  - [ ] Possible Teriyaki and Sweet and Spicy have no entries; confirm them first (see above).
  - [ ] Only one photo.
- [ ] **Steve O's Big Boy Buffalo** (S-)
  - [ ] Notes cover size and sauce but not crunch or juiciness. "The sauce is a proper buffalo" is missing
        its full stop.
  - [ ] No price, and it ties Steve O's Drums & Flats Buffalo at S-.
  - [ ] Only one photo.
- [ ] **Wingstop Original Hot** (B)
  - [ ] Notes cover size and value but not flavor, crunch, or juiciness. Article II says price only breaks
        ties, so "the value is amazing" should not be doing the work here.
  - [ ] Only one photo.
- [ ] **Northbound Brew Pub Buffalo** (S+, crowned)
  - [ ] No price. Not a tie, so low priority.
  - [ ] Notes cover flavor and juiciness, not crunch.
  - [ ] Only one photo.
- [ ] **Runyons Buffalo** (S)
  - [ ] No price. Not a tie, so low priority.
  - [ ] Only one photo.

### Locations (Studio: "Locations")

The wing page prints a location's visit count when it has one.

- [ ] Visit count is blank on 9 of 11: Cedar Inn, Hilltop, King of the Wing, Monte Carlo, NE Moose Bar &
      Grill, Runyons, Sportsmen's Restaurant & Taverna, The Nook, Wingstop. Only Northbound Brew Pub (6) and
      Steve O's (11) have one.
- [ ] Website is blank on 8 of 11: Cedar Inn, Hilltop, King of the Wing, Monte Carlo, Northbound Brew Pub,
      Runyons, Steve O's, Wingstop.
- [ ] Map point is blank on all 11. The site does not use it yet; it only matters for the proximity map
      ([#53]). Directions ([#89]) use the address, not the map point.

## Coffee (Studio: "Coffee - Recommended")

All three have a photo, grade, rank, origin, roaster, process, tasting notes, bag size, and one brew recipe.
None has a roast level, roast date, purchase date, or published date. A missing published date leaves the
card with no date and the page's review markup with no `datePublished`.

- [ ] **Lady's Slipper** (S+, crowned)
  - [ ] Notes are 2 words ("The best."). The crowned coffee needs the fullest write-up in the collection, not
        the thinnest.
  - [ ] No published date, roast level, roast date, or purchase date.
  - [ ] Only one photo.
- [ ] **Gold Dust** (S)
  - [ ] Notes are one sentence (16 words).
  - [ ] No price.
  - [ ] No published date, roast level, roast date, or purchase date.
  - [ ] Only one photo.
- [ ] **Pink Bourbon** (S)
  - [ ] Notes are 18 words.
  - [ ] No price. It was a gift, so leaving it blank may be correct; say so in the notes if it is.
  - [ ] No published date, roast level, roast date, or purchase date.
  - [ ] Only one photo.

## Maple syrup (Studio: "Syrup reviews - Recommended")

All six have a photo, grade, rank, producer, origin, and bought-from.

- [ ] **Hamel** (B-)
  - [ ] Notes are 13 words and say it "doesn't cut it". Decide whether it belongs under "Not recommended".
  - [ ] No price or maple grade.
  - [ ] Only one photo.
- [ ] **Hidden Springs** (A)
  - [ ] Notes say "probably wouldn't recommend over other types", but it is ranked as a recommendation.
        Decide which it is.
  - [ ] No price.
  - [ ] Only one photo.
- [ ] **Skluzaceks** (S-)
  - [ ] No price, maple grade, or volume.
  - [ ] Only one photo.
- [ ] **Specially Selected 100% Pure Maple Syrup** (S-)
  - [ ] No published date (the only syrup without one).
  - [ ] No maple grade field, though the notes say the label reads "Grade A, Amber Color and Rich Taste".
        Move it into the field.
  - [ ] Only one photo.
- [ ] **Wild Country** (S)
  - [ ] No price or maple grade.
  - [ ] Notes are 15 words.
  - [ ] Only one photo.
- [ ] **Sweet Ontario** (S+, crowned)
  - [ ] No price.
  - [ ] Only one photo.

## Blog (Studio: "Random thoughts")

Not ranked and not part of [#54]'s count. Every post has a cover image, excerpt, and published date.

- [ ] **First post**: a 13-word test post ("I am testing things out"). Delete it, or rewrite it into a real
      post. Deleting it changes the blog's count and its `/blog/first-post/` URL stops existing.
- [ ] None of the five posts has an image in its body; only the cover. Optional.

## How this was made

Read-only `GET` against `https://0vbjaawm.api.sanity.io/v2024-01-01/data/query/production` (the public
project and dataset in `.env.example`), with no token, so published documents only:

```groq
*[_type in ["coffee", "wingReview", "naBeer", "reubenReview", "syrupReview", "post", "location"]]{
  ...,
  "heroAsset": heroImage.image.asset->{_id, metadata{dimensions}},
  "loc": location->{_id, name, city, address, url, point, visitCount}
} | order(_type asc, orderRank asc)
```

Thresholds: "very short" notes are under 15 words. A wing's notes are "weak" when they skip flavor,
crunch, or juiciness; size counts only when the wings were unusually big or small. "Only one
photo" means the hero image and no image inside the notes.

[#39]: https://github.com/sergnio/sergn.io/issues/39
[#40]: https://github.com/sergnio/sergn.io/issues/40
[#53]: https://github.com/sergnio/sergn.io/issues/53
[#54]: https://github.com/sergnio/sergn.io/issues/54
[#89]: https://github.com/sergnio/sergn.io/issues/89
[#93]: https://github.com/sergnio/sergn.io/issues/93
[#94]: https://github.com/sergnio/sergn.io/issues/94
