/**
 * Gives every location a state and ZIP code (#89), so its directions link
 * carries the full address.
 *
 *   npx sanity exec migrations/location-postal-codes.ts --with-user-token
 *   npx sanity exec migrations/location-postal-codes.ts --with-user-token -- --apply
 *
 * It only prints the plan unless `--apply` is passed, and is safe to rerun:
 * a location that already has a state or ZIP keeps it.
 */
import { getCliClient } from 'sanity/cli'
import { planPostalCodes } from './location-postal-codes-plan'
import type { PostalCode, StoredLocation } from './location-postal-codes-plan'

/**
 * Checked on 2026-12-29 against OpenStreetMap's geocoder (Nominatim) and the
 * US Census geocoder, which agree on all but The Nook. Both infer its ZIP from
 * boundaries as 55105; the restaurant's own contact page prints 55116, so the
 * restaurant wins. OpenStreetMap finds each full address but King of the
 * Wing's, which it only knows as "11469 Marketplace Dr", without the "N".
 */
const postalCodes: Partial<Record<string, PostalCode>> = {
  'location-cedar-inn': { state: 'MN', zip: '55407' },
  'location-hilltop': { state: 'MN', zip: '55436' },
  'location-king-of-the-wing': { state: 'MN', zip: '55316' },
  'location-monte-carlo': { state: 'MN', zip: '55401' },
  'location-ne-moose-bar-grill': { state: 'MN', zip: '55413' },
  'location-northbound-brew-pub': { state: 'MN', zip: '55406' },
  'location-runyons': { state: 'MN', zip: '55401' },
  'location-sportsmens-restaurant-taverna': { state: 'MN', zip: '55746' },
  'location-steve-os': { state: 'MN', zip: '55429' },
  'location-the-nook': { state: 'MN', zip: '55116' },
  'location-wingstop': { state: 'MN', zip: '55343' },
}

const apply = process.argv.includes('--apply')

const client = getCliClient({ apiVersion: '2025-05-01' }).withConfig({
  perspective: 'raw',
})

// Drafts too, so an unpublished edit does not resurface without a ZIP.
const locations = await client.fetch<StoredLocation[]>(
  '*[_type == "location" && !(_id in path("versions.**"))] | order(_id) {_id, _rev, name, state, zip}',
)
const { sets, problems } = planPostalCodes(
  locations,
  Object.fromEntries(
    locations.flatMap(({ _id }) => {
      const known = postalCodes[_id.replace(/^drafts\./, '')]
      return known ? [[_id, known]] : []
    }),
  ),
)

// A version staged in a Content Release would publish over the filled-in
// values later, so wait until no release holds a location.
const staged = await client.fetch<string[]>(
  '*[_type == "location" && _id in path("versions.**")]._id',
)
for (const id of staged) {
  problems.push(`${id} is staged in a release - publish or discard it first`)
}

console.log(`${locations.length} locations, ${sets.length} to fill in.\n`)
const transaction = client.transaction()
for (const { _id, _rev, set } of sets) {
  console.log(`Set ${JSON.stringify(set)} on ${_id}`)
  transaction.patch(_id, (patch) => patch.ifRevisionId(_rev).set(set))
}

if (problems.length) {
  console.log(`\nCannot apply until these are fixed:`)
  for (const problem of problems) console.log(`  - ${problem}`)
  process.exitCode = 1
} else if (!sets.length) {
  console.log('Nothing to do.')
} else if (!apply) {
  console.log('\nDry run: nothing was written. Pass --apply to write it.')
} else {
  const result = await transaction.commit({ visibility: 'sync' })
  console.log(`\nApplied in transaction ${result.transactionId}.`)
}
