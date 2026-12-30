import { describe, expect, it } from 'vitest'
import { planPostalCodes } from './location-postal-codes-plan'
import type { StoredLocation } from './location-postal-codes-plan'

const steveOs = (overrides: Partial<StoredLocation> = {}): StoredLocation => ({
  _id: 'location-steve-os',
  _rev: 'rev-1',
  name: "Steve O's",
  ...overrides,
})

const known = { 'location-steve-os': { state: 'MN', zip: '55429' } }

describe('location postal codes', () => {
  it('fills in the state and ZIP of a location that has neither', () => {
    expect(planPostalCodes([steveOs()], known)).toEqual({
      sets: [
        {
          _id: 'location-steve-os',
          _rev: 'rev-1',
          set: { state: 'MN', zip: '55429' },
        },
      ],
      problems: [],
    })
  })

  it('fills only the half that is missing', () => {
    expect(planPostalCodes([steveOs({ state: 'MN' })], known).sets).toEqual([
      { _id: 'location-steve-os', _rev: 'rev-1', set: { zip: '55429' } },
    ])
  })

  it('leaves a location alone once it has both, even if an editor changed them', () => {
    expect(
      planPostalCodes([steveOs({ state: 'MN', zip: '55428' })], known),
    ).toEqual({ sets: [], problems: [] })
  })

  it('refuses everything when a location has no known state and ZIP', () => {
    const plan = planPostalCodes(
      [steveOs(), steveOs({ _id: 'location-new-place', name: 'New Place' })],
      known,
    )

    expect(plan.sets).toEqual([])
    expect(plan.problems).toEqual([
      'location-new-place (New Place) has no state and ZIP - add them to postalCodes',
    ])
  })
})
