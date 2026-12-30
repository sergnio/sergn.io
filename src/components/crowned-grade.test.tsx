// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { ContentDocument } from '#/lib/content-types'
import { getFixtureCollection } from '#/lib/fixtures'
import { CollectionPage } from './collection-page'
import { ContentDetail } from './content-detail'

afterEach(cleanup)

const syrups = getFixtureCollection('syrup')

const renderSyrupList = async (documents: ContentDocument[] = syrups) => {
  const rootRoute = createRootRoute()
  const routeTree = rootRoute.addChildren([
    createRoute({
      getParentRoute: () => rootRoute,
      path: '/syrup',
      component: () => (
        <CollectionPage
          collection="syrup"
          documents={documents}
          title="Maple syrup"
        />
      ),
    }),
    createRoute({
      getParentRoute: () => rootRoute,
      path: '/syrup/$slug',
      component: () => null,
    }),
  ])
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/syrup'] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: 'Maple syrup' })
}

const rankedEntry = (title: string) => {
  const ranking = screen.getByRole('list', {
    name: 'Maple syrup, ranked best to worst',
  })
  const entry = within(ranking)
    .getAllByRole('listitem')
    .find((item) => within(item).queryByRole('heading', { name: title }))
  if (!entry) throw new Error(`${title} is not in the ranking`)
  return entry
}

const syrup = (slug: string) => {
  const document = syrups.find((entry) => entry.slug === slug)
  if (!document) throw new Error(`No syrup fixture for ${slug}`)
  return document
}

/** The fixture crown, moved from the podium's first card to a lower row. */
const crownedBelowThePodium = () =>
  syrups.map((entry) => {
    if (entry.isCrowned) return { ...entry, isCrowned: false }
    if (entry.slug === 'wild-country') {
      return { ...entry, grade: 'S+' as const, isCrowned: true }
    }
    return entry
  })

// A real browser's accessibility tree, which leaves the emoji out, is checked
// in e2e/screen-reader.spec.ts. Here: the meaning is printed beside the crown.
describe('a crowned grade', () => {
  it('is spelled out on its podium card, beside the crown', async () => {
    await renderSyrupList()
    const entry = rankedEntry('Sweet Ontario')

    expect(within(entry).getByText('S+, the crown pick')).toBeTruthy()
    expect(within(entry).getByText('👑')).toBeTruthy()
  })

  it('is spelled out on a ranked row below the podium', async () => {
    await renderSyrupList(crownedBelowThePodium())

    expect(
      within(rankedEntry('Wild Country')).getByText('S+, the crown pick'),
    ).toBeTruthy()
    expect(
      within(rankedEntry('Sweet Ontario')).queryByText(/crown pick/),
    ).toBeNull()
  })

  it('leaves an uncrowned grade as its letter alone', async () => {
    await renderSyrupList()
    const entry = rankedEntry('Skluzaceks')

    expect(
      within(entry).getByText(syrup('skluzaceks').grade ?? ''),
    ).toBeTruthy()
    expect(within(entry).queryByText(/crown/)).toBeNull()
    expect(within(entry).queryByText('👑')).toBeNull()
  })

  it('is spelled out on the detail page', () => {
    render(<ContentDetail document={syrup('sweet-ontario')} />)

    expect(screen.getByText('S+, the crown pick')).toBeTruthy()
  })

  it('leaves an uncrowned detail page without one', () => {
    render(<ContentDetail document={syrup('skluzaceks')} />)

    expect(screen.queryByText(/crown/)).toBeNull()
  })
})
