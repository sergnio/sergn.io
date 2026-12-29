import { describe, expect, it } from 'vitest'
import { visibleDates, visiblePublicationDates } from './visible-dates.mjs'
import { visiblePage } from './visible-grade.mjs'

const read = (html) => visibleDates(visiblePage(html), 'coffee/x/index.html')

describe('the dates a page shows', () => {
  it.each([
    ['a plain date', '2025-02-11', 'Feb 11, 2025'],
    [
      'the first minute of a UTC day',
      '2025-01-10T00:00:00.000Z',
      'Jan 10, 2025',
    ],
    [
      'the last minute of a UTC day',
      '2025-01-10T23:59:00.000Z',
      'Jan 10, 2025',
    ],
  ])('reads %s', (_, datetime, text) => {
    expect(read(`<time datetime="${datetime}">${text}</time>`)).toEqual(
      new Set([datetime]),
    )
  })

  it.each([
    ['another year', 'Jan 10, 2024'],
    ['another day', 'Jan 11, 2025'],
    ['nothing', ''],
  ])('rejects a date that prints %s', (_, text) => {
    expect(() =>
      read(`<time datetime="2025-01-10T12:00:00.000Z">${text}</time>`),
    ).toThrow(/not "Jan 10, 2025"/)
  })

  it('rejects a wrong date printed beside a right one', () => {
    const time = (text) => `<time datetime="2025-01-10">${text}</time>`

    expect(() => read(time('Jan 10, 2025') + time('Jan 10, 2024'))).toThrow(
      /shows a reader "Jan 10, 2024"/,
    )
  })

  it('leaves out a hidden date', () => {
    expect(
      read('<time datetime="2025-01-10" hidden>Jan 10, 2025</time>'),
    ).toEqual(new Set())
  })
})

describe('the publication dates a page shows', () => {
  it('leaves out a visit date', () => {
    const html =
      '<time datetime="2025-01-10" data-published="">Jan 10, 2025</time>' +
      '<time datetime="2025-02-11">Feb 11, 2025</time>'

    expect(
      visiblePublicationDates(visiblePage(html), 'coffee/x/index.html'),
    ).toEqual(new Set(['2025-01-10']))
  })
})
