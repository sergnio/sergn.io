// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WingReview } from '#/lib/content-types'
import { getFixtureCollection } from '#/lib/fixtures'
import { renderPage } from '#/test/render'
import { WingsPage } from './wings-page'

const questLine =
  'On a quest with Mike to find the best wings. Flavor, crunch, juiciness and size matter.'

// jsdom has no IntersectionObserver; the sticky tier heads need one to mount.
vi.stubGlobal(
  'IntersectionObserver',
  class {
    observe() {}
    disconnect() {}
  },
)

afterEach(cleanup)

const renderWingsPage = (wings: WingReview[]) =>
  renderPage(<WingsPage wings={wings} />, '/wings')

describe('the wings page intro', () => {
  it('tells the quest under the Wings heading', async () => {
    await renderWingsPage(getFixtureCollection('wings'))

    expect(screen.getByText(questLine)).toBeTruthy()
  })

  it('keeps the quest out of the heading outline', async () => {
    await renderWingsPage(getFixtureCollection('wings'))

    expect(screen.queryByRole('heading', { name: questLine })).toBeNull()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('says nothing about ranking above the list', async () => {
    await renderWingsPage(getFixtureCollection('wings'))

    expect(screen.queryByText(/Ranked|Best first|Recommended/)).toBeNull()
  })

  it('still tells the quest before any wing is published', async () => {
    await renderWingsPage([])

    expect(screen.getByText(questLine)).toBeTruthy()
  })
})

it('gives the top wing one visible grade and one accessible grade phrase', async () => {
  await renderWingsPage(getFixtureCollection('wings'))

  const tier = screen.getByRole('region', { name: /Grade\s*A/ })
  const grade = within(tier).getByRole('img', { name: 'Grade A+' })

  expect(grade.textContent).toBe('A+')
  expect(within(tier).queryByText(/^Grade:? A\+$/)).toBeNull()
})
