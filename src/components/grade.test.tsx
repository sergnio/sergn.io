// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { CollectionName } from '#/lib/content-types'
import { getFixtureDocument } from '#/lib/fixtures'
import { ContentDetail } from './content-detail'

afterEach(cleanup)

const ladder =
  'Grades, best to worst: S+, S, S-, A+, A, A-, B+, B, B-, C, D, F.'
const crownNote = /The crown marks the one S\+ picked as the best/

function renderDetail(collection: CollectionName, slug: string) {
  const document = getFixtureDocument(collection, slug)
  if (!document || document._type === 'wingReview') {
    throw new Error(`No ${collection} detail fixture for ${slug}`)
  }
  render(<ContentDetail document={document} />)
}

/**
 * A letter means nothing to someone who cannot see where it falls, so a
 * graded review prints the whole ladder beside its grade (docs/aeo.md, C6).
 */
describe('the grade scale on a review', () => {
  it('prints the ladder under a graded review', () => {
    renderDetail('coffee', 'colombia-perky')

    expect(screen.getByText(ladder)).toBeTruthy()
    expect(screen.queryByText(crownNote)).toBeNull()
  })

  it('prints no ladder for a review with no grade to explain', () => {
    renderDetail('coffee', 'ethiopia-direct-trade')

    expect(screen.queryByText(/Grades, best to worst/)).toBeNull()
  })

  it('prints no ladder on a blog post', () => {
    renderDetail('blog', 'a-table-for-two')

    expect(screen.queryByText(/Grades, best to worst/)).toBeNull()
  })

  it('explains the crown where it stands in for the letter', () => {
    renderDetail('syrup', 'sweet-ontario')

    expect(screen.getByText('👑')).toBeTruthy()
    expect(screen.getByText(crownNote).textContent).toContain(ladder)
  })
})
