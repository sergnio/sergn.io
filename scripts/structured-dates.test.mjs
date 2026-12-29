import { describe, expect, it } from 'vitest'
import { contentDay } from './structured-dates.mjs'

const visit = '2025-01-10T12:00:00.000Z'
const edit = '2025-02-01T09:00:00.000Z'

const read = (type, dates, shown = [visit]) =>
  contentDay({
    block: { '@type': type, ...dates },
    shownDates: new Set(shown),
    page: 'coffee/x/index.html',
  })

describe('the day a page is dated', () => {
  it('is the date a review shows', () => {
    const dates = { datePublished: visit, dateModified: visit }

    expect(read('Review', dates)).toBe('2025-01-10')
  })

  it('is the last edit of an article, which the page need not show', () => {
    const dates = { datePublished: visit, dateModified: edit }

    expect(read('Article', dates)).toBe('2025-02-01')
  })

  it('is nothing for a review with no date to show', () => {
    expect(read('Review', {}, [])).toBeUndefined()
  })

  it.each(['Review', 'Article'])(
    'rejects a %s with no dates on a page that shows one',
    (type) => {
      expect(() => read(type, {})).toThrow(
        `shows a reader ${visit} but its ${type} has no dates`,
      )
    },
  )

  it.each([
    ['only datePublished', { datePublished: visit }, /no dateModified/],
    ['only dateModified', { dateModified: visit }, /no datePublished/],
    [
      'a modified date before its published one',
      { datePublished: edit, dateModified: visit },
      /before it was published/,
    ],
    [
      'a date that does not parse',
      { datePublished: visit, dateModified: 'soon' },
      /unparseable Review date/,
    ],
    [
      'a modified date the page does not show',
      { datePublished: visit, dateModified: edit },
      /no visible publication <time>/,
    ],
  ])('rejects a review with %s', (_, dates, message) => {
    expect(() => read('Review', dates)).toThrow(message)
  })
})
