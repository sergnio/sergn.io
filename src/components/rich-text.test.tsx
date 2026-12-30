// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getFixtureDocument } from '#/lib/fixtures'
import { RichText } from './rich-text'

afterEach(cleanup)

const renderPostBody = (slug: string) => {
  const post = getFixtureDocument('blog', slug)
  if (post?._type !== 'post') throw new Error(`No blog fixture for ${slug}`)
  render(<RichText value={post.body} />)
}

// Numbered or bulleted is meaning a reader hears ("1.", "2."), and the
// list element is the only place it lives, so this reads the tag.
const describeList = (list: HTMLElement) => ({
  numbered: list.tagName === 'OL',
  items: within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent),
})

describe('rich text', () => {
  it('renders headings, quotes, lists, code, and inline images', () => {
    renderPostBody('a-table-for-two')

    expect(
      screen.getByRole('heading', { level: 2, name: 'The setting' }),
    ).toBeTruthy()
    expect(
      within(screen.getByRole('blockquote')).getByText(
        'Good food does not need to be complicated.',
      ),
    ).toBeTruthy()
    expect(screen.getAllByRole('list').map(describeList)).toEqual([
      {
        numbered: false,
        items: ['Order the rye', 'Ask for the sauce on the side'],
      },
      { numbered: true, items: ['Arrive hungry', 'Leave satisfied'] },
    ])
    expect(screen.getByRole('code').textContent).toBe('two')

    const figure = screen.getByRole('figure')
    expect(
      within(figure).getByAltText(
        'A rye sandwich cut in half on a wooden board',
      ),
    ).toBeTruthy()
    expect(within(figure).getByText('The rye, cut and ready.')).toBeTruthy()
  })

  it('renders nothing for an empty body', () => {
    render(<RichText value={[]} />)

    expect(screen.queryByRole('paragraph')).toBeNull()
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
