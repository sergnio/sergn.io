import { describe, expect, it } from 'vitest'
import { assertReviewRatesShownDish } from './reviewed-dish.mjs'
import { visiblePage } from './visible-grade.mjs'

const page = 'reubens/x/index.html'

const check = ({
  heading = 'Classic Reuben',
  name = 'Classic Reuben at Fifth Street Deli',
  type = 'MenuItem',
  shownRestaurant = 'Fifth Street Deli',
  restaurant = 'Fifth Street Deli',
}) =>
  assertReviewRatesShownDish({
    document: visiblePage(
      `<h1>${heading}</h1>${shownRestaurant ? `<span data-restaurant>${shownRestaurant}</span>` : ''}`,
    ),
    page,
    review: {
      itemReviewed: {
        '@type': type,
        name,
        ...(restaurant ? { offers: { offeredBy: { name: restaurant } } } : {}),
      },
    },
  })

describe('the dish a review rates', () => {
  it('accepts the dish in the heading at its restaurant', () => {
    expect(() => check({})).not.toThrow()
  })

  it.each([
    ['the heading', { heading: ' Classic  Reuben ' }],
    ['the markup', { name: ' Classic  Reuben  at Fifth Street Deli ' }],
    ['the restaurant shown', { shownRestaurant: ' Fifth  Street Deli ' }],
  ])('ignores extra spaces in %s, which no reader sees', (_, spacing) => {
    expect(() => check(spacing)).not.toThrow()
  })

  it('accepts a dish with no restaurant on the page or in the markup', () => {
    const nameless = { shownRestaurant: '', restaurant: '' }

    expect(() => check({ ...nameless, name: 'Classic Reuben' })).not.toThrow()
  })

  it.each([
    [
      'names another restaurant',
      { restaurant: 'Nowhere', name: 'Classic Reuben at Nowhere' },
    ],
    ['names a restaurant the page never shows', { shownRestaurant: '' }],
    [
      'leaves out the restaurant the page shows',
      { restaurant: '', name: 'Classic Reuben' },
    ],
  ])('rejects a review that %s', (_, change) => {
    expect(() => check(change)).toThrow('but its Review says')
  })

  it.each([
    ['another dish', { name: 'Turkey Club at Fifth Street Deli' }],
    ['the restaurant itself', { type: 'Restaurant' }],
    ['a dish the page never names', { heading: ' ' }],
  ])('rejects a review of %s', (_, change) => {
    expect(() => check(change)).toThrow(
      'must assign its Review rating to the dish in its heading',
    )
  })
})
