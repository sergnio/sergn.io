// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WingReview } from '#/lib/content-types'
import { getFixtureCollection } from '#/lib/fixtures'
import { renderPage } from '#/test/render'
import { WingsPage } from './wings-page'

// jsdom has no IntersectionObserver; the sticky tier heads need one to mount.
vi.stubGlobal(
  'IntersectionObserver',
  class {
    observe() {}
    disconnect() {}
  },
)

afterEach(cleanup)

const wings = getFixtureCollection('wings')

const renderWings = (collection: WingReview[] = wings) =>
  renderPage(<WingsPage wings={collection} />, '/wings')

/** Each tier is a region headed by its grade, e.g. "Grade A". */
const tiers = () => screen.getAllByRole('region', { name: /^Grade / })

/** The tier lists, in page order. A tier can hold a podium list and a rows list. */
const tierLists = () => screen.getAllByRole('list', { name: /^Grade / })

/** Every ranked entry, podium cards and rows alike, in page order. */
const entries = () =>
  tierLists().flatMap((list) => within(list).getAllByRole('listitem'))

const entryNamed = (place: string) => {
  const entry = entries().find((item) =>
    within(item).queryByRole('heading', { level: 3, name: place }),
  )
  if (!entry) throw new Error(`No wing entry for ${place}`)
  return entry
}

describe('the wings page', () => {
  it('heads each tier with its letter and wing count', async () => {
    await renderWings()

    expect(
      tiers().map((tier) => [
        within(tier).getByRole('heading', { level: 2 }).textContent,
        within(tier).getByText(/^\d+ wings?$/).textContent,
      ]),
    ).toEqual([
      ['Grade A', '2 wings'],
      ['Grade B', '1 wing'],
      ['Grade C', '1 wing'],
    ])
  })

  it('gives the top three photo cards and a crown in place of the first rank', async () => {
    await renderWings()
    const cards = screen.getAllByRole('article')

    expect(
      cards.map(
        (card) => within(card).getByRole('heading', { level: 3 }).textContent,
      ),
    ).toEqual(['Neighborhood Tavern', 'Eastside Smokehouse', 'The Corner Bar'])
    expect(within(cards[0]).getByTestId('wing-crown')).toBeTruthy()
    expect(within(cards[0]).queryByText('1')).toBeNull()
    expect(within(cards[1]).queryByTestId('wing-crown')).toBeNull()

    const row = entryNamed('Downtown Arena')
    expect(within(row).queryByRole('article')).toBeNull()
  })

  it('shows every rank but the first, numbered straight through the list', async () => {
    await renderWings()

    expect(
      entries().map(
        (entry) => within(entry).queryByText(/^\d+$/)?.textContent ?? 'crown',
      ),
    ).toEqual(['crown', '2', '3', '4'])
  })

  it('numbers each tier list from its first rank, podium cards included', async () => {
    await renderWings()

    expect(tierLists().map((list) => list.getAttribute('start'))).toEqual([
      '1',
      '3',
      '4',
    ])
  })

  it('states each rank to screen readers, which ignore an ol start', async () => {
    await renderWings()

    expect(
      entries().map(
        (entry) =>
          `${entry.getAttribute('aria-posinset')}/${entry.getAttribute('aria-setsize')}`,
      ),
    ).toEqual(['1/4', '2/4', '3/4', '4/4'])
  })

  it('reads each grade as one phrase', async () => {
    await renderWings()

    expect(
      screen
        .getAllByRole('img', { name: /^Grade / })
        .map((grade) => [grade.getAttribute('aria-label'), grade.textContent]),
    ).toEqual([
      ['Grade A+', 'A+'],
      ['Grade A', 'A'],
      ['Grade B', 'B'],
      ['Grade C', 'C'],
    ])
  })

  it('keeps wings off the main list off the page', async () => {
    await renderWings()
    const targets = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))

    expect(targets).toContain('/wings/neighborhood-buffalo')
    expect(targets).not.toContain('/wings/corner-bar-honey-hot')
    expect(targets).not.toContain('/wings/gas-station-case-wings')
  })

  it('links each entry to its own wing page', async () => {
    await renderWings()

    expect(
      within(entryNamed('Downtown Arena'))
        .getByRole('link', { name: 'Downtown Arena' })
        .getAttribute('href'),
    ).toBe('/wings/arena-concession-wings')
  })

  it('marks the best non-buffalo wing and explains it in a footnote', async () => {
    await renderWings()
    const asterisks = screen.getAllByRole('link', {
      name: 'Not buffalo, see footnote',
    })

    expect(asterisks).toHaveLength(1)
    expect(
      within(entryNamed('Eastside Smokehouse')).getByRole('link', {
        name: 'Not buffalo, see footnote',
      }),
    ).toBe(asterisks[0])
    expect(asterisks[0].getAttribute('href')).toBe('#footnote-non-buffalo')
    expect(
      screen.getByText(
        /Eastside Smokehouse had no buffalo on the menu, so its best wing holds the spot\./,
      ),
    ).toBeTruthy()
  })

  it('leads each entry with the place and puts the wing type under it', async () => {
    await renderWings()
    const card = screen.getByRole('article', { name: 'Neighborhood Tavern' })

    expect(within(card).getByRole('heading', { level: 3 }).textContent).toBe(
      'Neighborhood Tavern',
    )
    expect(within(card).getByText('Buffalo')).toBeTruthy()
  })

  it('shows a podium card its grade, visits, and visit date', async () => {
    await renderWings()
    const card = screen.getByRole('article', { name: 'Neighborhood Tavern' })

    expect(within(card).getByRole('img', { name: 'Grade A+' })).toBeTruthy()
    expect(within(card).getByText(/^1 visit ·/)).toBeTruthy()
    expect(
      within(card).getByText('Feb 11, 2025').getAttribute('datetime'),
    ).toBe('2025-02-11')
  })

  it('stands the drumette in for a podium photo that is missing', async () => {
    await renderWings()
    const withPhoto = screen.getByRole('article', {
      name: 'Neighborhood Tavern',
    })
    const withoutPhoto = screen.getByRole('article', { name: 'The Corner Bar' })

    expect(within(withPhoto).getAllByRole('img')).toHaveLength(2)
    expect(within(withPhoto).queryByText('No photo yet')).toBeNull()
    // The card already names the wing, so the drumette is drawn but not announced.
    expect(
      within(withoutPhoto).getAllByRole('img', { name: 'Grade B' }),
    ).toEqual(within(withoutPhoto).getAllByRole('img'))
    expect(within(withoutPhoto).getByText('No photo yet')).toBeTruthy()
  })

  it('sets every grade modifier in its own slot, even when there is none', async () => {
    await renderWings()

    expect(
      screen
        .getAllByTestId('grade-modifier')
        .map((modifier) => modifier.textContent),
    ).toEqual(['+', '', '', ''])
  })

  it('prints no footnote when every wing is buffalo', async () => {
    await renderWings(
      wings.filter((wing) => wing.mainListRole !== 'bestNonBuffalo'),
    )

    expect(screen.queryByText(/had no buffalo on the menu/)).toBeNull()
    expect(
      screen.queryByRole('link', { name: 'Not buffalo, see footnote' }),
    ).toBeNull()
  })

  describe('the link to how wings are ranked', () => {
    const rulesLink = () =>
      screen.getByRole('link', { name: 'How wings are ranked' })

    it('opens the rules page from under the list', async () => {
      await renderWings()

      expect(rulesLink().getAttribute('href')).toBe('/wings/how-we-rank')
    })

    it('stays out of every tier, so it is never read as a ranked wing', async () => {
      await renderWings()

      for (const tier of tiers()) {
        expect(
          within(tier).queryByRole('link', { name: 'How wings are ranked' }),
        ).toBeNull()
      }
    })

    it('is there before any wing is published', async () => {
      await renderWings([])

      expect(rulesLink().getAttribute('href')).toBe('/wings/how-we-rank')
    })
  })
})
