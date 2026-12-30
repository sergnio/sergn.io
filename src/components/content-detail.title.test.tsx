// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Coffee } from '#/lib/content-types'
import { getFixtureDocument } from '#/lib/fixtures'
import { ContentDetail } from './content-detail'

afterEach(cleanup)

const coffee = (slug: string) => {
  const document = getFixtureDocument('coffee', slug)
  if (document?._type !== 'coffee') throw new Error(`No coffee for ${slug}`)
  return document
}

describe('a coffee page title', () => {
  it('is plain heading text, even when the coffee has a product page', () => {
    render(<ContentDetail document={coffee('colombia-perky')} />)
    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Colombia Perky',
    })

    expect(within(title).queryByRole('link')).toBeNull()
  })

  it('leaves the product page on the roaster', () => {
    render(<ContentDetail document={coffee('colombia-perky')} />)

    expect(
      screen
        .getByRole('link', { name: 'Avo Coffee Roasters' })
        .getAttribute('href'),
    ).toBe('https://avocoffeeroasters.example.com')
  })

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['only spaces', '   '],
  ])(
    'names the product page by its site when the roaster is %s',
    (_, roaster) => {
      render(
        <ContentDetail document={{ ...coffee('colombia-perky'), roaster }} />,
      )

      expect(
        screen.getByRole('link', { name: 'avocoffeeroasters.example.com' }),
      ).toHaveProperty('href', 'https://avocoffeeroasters.example.com/')
    },
  )

  it('drops a blank roaster row without a product page', () => {
    render(
      <ContentDetail
        document={{
          ...coffee('colombia-perky'),
          roaster: '   ',
          purchaseUrl: undefined,
        }}
      />,
    )

    expect(
      screen.getAllByRole('term').map((term) => term.textContent),
    ).not.toContain('Roaster')
  })

  it('leaves the roaster unlinked without a product page', () => {
    const { purchaseUrl: _, ...unlinked }: Coffee = coffee('colombia-perky')
    render(<ContentDetail document={unlinked} />)

    expect(
      screen.queryByRole('link', { name: 'Avo Coffee Roasters' }),
    ).toBeNull()
    expect(
      screen.getAllByRole('definition').map((value) => value.textContent),
    ).toContain('Avo Coffee Roasters')
  })
})
