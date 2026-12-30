// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { CollectionName, ContentDocument } from '#/lib/content-types'
import { rankedCollections } from '#/lib/content-types'
import { getFixtureCollection } from '#/lib/fixtures'
import { renderPage } from '#/test/render'
import { CollectionPage } from './collection-page'

afterEach(cleanup)

const renderCollection = (
  collection: CollectionName,
  documents: ContentDocument[] = getFixtureCollection(collection),
) =>
  renderPage(
    <CollectionPage
      collection={collection}
      documents={documents}
      title={collection}
    />,
    `/${collection}`,
  )

const ranking = (collection: CollectionName) =>
  screen.getByRole('list', { name: `${collection}, ranked best to worst` })

const rejects = (collection: CollectionName) =>
  screen.getByRole('list', { name: `${collection}, not recommended` })

/** The entry titles in a list, in the order a reader meets them. */
const titlesIn = (list: HTMLElement) =>
  within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)

/**
 * Card photos sit inside a link hidden from screen readers (the title link
 * already names the entry), so they are looked up with `hidden: true`.
 */
const photosIn = (element: HTMLElement) =>
  within(element).queryAllByRole('img', { hidden: true })

const isNotRecommended = (document: ContentDocument) =>
  document.recommendationStatus === 'notRecommended'

describe('a ranked collection page', () => {
  it.each(rankedCollections)(
    'keeps %s non-recommendations out of the ranking and under their own heading',
    async (collection) => {
      const documents = getFixtureCollection(collection)
      const notRecommended = documents.filter(isNotRecommended)
      const recommended = documents.filter(
        (document) => !isNotRecommended(document),
      )

      expect(notRecommended.length).toBeGreaterThan(0)
      expect(recommended.length).toBeGreaterThan(0)

      await renderCollection(collection, documents)

      expect(titlesIn(ranking(collection))).toEqual(
        recommended.map((document) => document.title),
      )
      expect(titlesIn(rejects(collection))).toEqual(
        notRecommended.map((document) => document.title),
      )
    },
  )

  it.each(['wings', 'reubens'] as const)(
    'shows how often each %s restaurant was visited, one when unrecorded',
    async (collection) => {
      const documents = getFixtureCollection(collection)
      await renderCollection(collection, documents)

      for (const document of documents) {
        const visitCount =
          document._type === 'wingReview'
            ? document.location.visitCount
            : document.visitCount
        const visits = visitCount ? `${visitCount} visits` : '1 visit'
        const entry = screen.getByRole('article', {
          name: document.title.trim(),
        })

        expect(
          within(entry).getByText(new RegExp(`(^| )${visits}$`)),
        ).toBeTruthy()
      }
    },
  )

  it('labels every non-recommendation on its card, not just in the heading', async () => {
    const documents = getFixtureCollection('wings')
    await renderCollection('wings', documents)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Not recommended' }),
    ).toBeTruthy()
    expect(
      within(rejects('wings')).getAllByText('Not recommended'),
    ).toHaveLength(documents.filter(isNotRecommended).length)
  })

  it('numbers the ranking from one, so a non-recommendation never takes a place', async () => {
    const documents = getFixtureCollection('syrup')
    await renderCollection('syrup', documents)

    expect(
      within(ranking('syrup'))
        .getAllByText(/^#\d+$/)
        .map((badge) => badge.textContent),
    ).toEqual(
      documents
        .filter((document) => !isNotRecommended(document))
        .map((_, index) => `#${index + 1}`),
    )
    expect(within(rejects('syrup')).queryByText(/^#\d+$/)).toBeNull()
  })

  // A non-recommendation often has no photo, so its card gets the labelled
  // placeholder every imageless card gets rather than a hole in the grid.
  it('gives a photoless non-recommendation a labelled placeholder', async () => {
    const documents = getFixtureCollection('syrup')
    const sparse = documents.find(
      (document) => document.slug === 'airport-gift-shop-syrup',
    )
    if (!sparse) throw new Error('No sparse syrup fixture')
    expect(sparse.recommendationStatus).toBe('notRecommended')
    expect('heroImage' in sparse && sparse.heroImage).toBeFalsy()

    await renderCollection('syrup', documents)
    const card = within(rejects('syrup')).getByRole('article', {
      name: sparse.title,
    })

    expect(within(card).getByText('Maple Syrup')).toBeTruthy()
    expect(photosIn(card)).toEqual([])
  })

  it('shows a card photo with its alt text and no placeholder', async () => {
    await renderCollection('coffee')
    const card = screen.getByRole('article', { name: 'Colombia Perky' })
    const [photo] = photosIn(card)

    expect(photo.getAttribute('alt')).toBe(
      'A cup of dark coffee beside a coffee brewer',
    )
    expect(photo.getAttribute('src')).toMatch(
      /images\.unsplash\.com\/photo-1495474472287-4d71bcdd2085/,
    )
    // The placeholder names the collection, as the eyebrow above the title
    // does, so the name shows exactly once on a card with a photo.
    expect(within(card).getAllByText('Coffee')).toHaveLength(1)
  })

  it('shows the roaster and published date on a coffee card', async () => {
    await renderCollection('coffee')
    const card = screen.getByRole('article', { name: 'Colombia Perky' })

    expect(within(card).getByText('Avo Coffee Roasters')).toBeTruthy()
    expect(within(card).getByText('Jan 10, 2025')).toBeTruthy()
  })

  it('falls back to the origin on a coffee card whose roaster is unset', async () => {
    await renderCollection('coffee')
    const card = screen.getByRole('article', { name: 'Ethiopia Direct Trade' })

    expect(within(card).getByText('Ethiopia')).toBeTruthy()
  })

  it('prioritises the first non-recommendation photo when it is the only section', async () => {
    await renderCollection(
      'syrup',
      getFixtureCollection('syrup').filter(isNotRecommended),
    )
    const prioritised = photosIn(rejects('syrup')).filter(
      (photo) => photo.getAttribute('fetchpriority') === 'high',
    )

    expect(prioritised).toHaveLength(1)
    expect(prioritised[0].getAttribute('loading')).toBe('eager')
  })

  // A photoless podium leaves the first non-recommendation photo as the page's
  // largest image, so the priority has to follow the image rather than the
  // section that happens to be on top.
  it('hands the priority down to a non-recommendation when no podium card has a photo', async () => {
    const documents = getFixtureCollection('syrup').map((document) =>
      isNotRecommended(document)
        ? document
        : { ...document, heroImage: undefined },
    )
    await renderCollection('syrup', documents)
    const prioritised = (list: HTMLElement) =>
      photosIn(list).filter(
        (photo) => photo.getAttribute('fetchpriority') === 'high',
      )

    expect(prioritised(ranking('syrup'))).toEqual([])
    expect(prioritised(rejects('syrup'))).toHaveLength(1)
    expect(prioritised(rejects('syrup'))[0].getAttribute('loading')).toBe(
      'eager',
    )
  })

  it('drops a section entirely rather than printing an empty heading', async () => {
    await renderCollection(
      'wings',
      getFixtureCollection('wings').filter(
        (document) => !isNotRecommended(document),
      ),
    )

    expect(
      screen.getByRole('heading', { level: 2, name: 'Recommended' }),
    ).toBeTruthy()
    expect(screen.queryByText('Not recommended')).toBeNull()
    expect(
      screen.queryByRole('list', { name: 'wings, not recommended' }),
    ).toBeNull()
  })

  // Card and row titles sit under the section h2 they are listed beneath, so
  // the page outline never jumps a level.
  it('heads every entry one level below its section', async () => {
    const documents = getFixtureCollection('coffee')
    await renderCollection('coffee', documents)

    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2)
    for (const { title } of documents) {
      expect(
        screen.getByRole('heading', { level: 3, name: title }),
      ).toBeTruthy()
    }
  })
})

describe('an unranked collection page', () => {
  it('lists the blog as one grid with no recommendation sections', async () => {
    const documents = getFixtureCollection('blog')
    await renderCollection('blog', documents)

    expect(screen.queryByText('Not recommended')).toBeNull()
    expect(
      screen.queryByRole('list', { name: /ranked best to worst/ }),
    ).toBeNull()
    expect(titlesIn(screen.getByRole('list', { name: 'blog' }))).toEqual(
      documents.map((document) => document.title),
    )
  })

  it('prints no rank on a blog card', async () => {
    await renderCollection('blog')

    expect(screen.queryByText(/^#\d+$/)).toBeNull()
  })

  it('shows the excerpt and published date on a blog card', async () => {
    await renderCollection('blog')
    const card = screen.getByRole('article', {
      name: 'Small rituals, better cups',
    })

    expect(
      within(card).getByText(
        'A few repeatable choices that make weekday coffee feel considered.',
      ),
    ).toBeTruthy()
    expect(within(card).getByText('Mar 21, 2025')).toBeTruthy()
  })

  it('shows a placeholder in place of a missing cover image', async () => {
    await renderCollection('blog')
    const card = screen.getByRole('article', { name: 'A table for two' })

    // The eyebrow reads "Random thoughts" too; the placeholder is the second.
    expect(within(card).getAllByText('Random thoughts')).toHaveLength(2)
    expect(photosIn(card)).toEqual([])
  })
})
