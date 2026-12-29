import { describe, expect, it } from 'vitest'
import { visiblePage } from './visible-grade.mjs'
import { visibleRanking } from './visible-ranking.mjs'

const read = (html, collection) =>
  visibleRanking(visiblePage(html), collection, `${collection}/index.html`)

const coffee = (slug, attributes = '') =>
  `<li ${attributes}><a href="/coffee/${slug}">${slug}</a></li>`
const coffees = (...rows) =>
  `<ol aria-label="Coffee, ranked best to worst">${rows.join('')}</ol>`
const wing = (position, slug, attributes = '') =>
  `<li aria-posinset="${position}" ${attributes}><a href="/wings/${slug}">${slug}</a></li>`

describe('the ranking a page shows', () => {
  it('reads an ordered list from the top', () => {
    expect(read(coffees(coffee('best'), coffee('next')), 'coffee')).toEqual([
      '/coffee/best',
      '/coffee/next',
    ])
  })

  it('leaves out lists that are not the ranking', () => {
    const html = `${coffees(coffee('best'))}<ol>${coffee('unranked')}</ol>`

    expect(read(html, 'coffee')).toEqual(['/coffee/best'])
  })

  it('leaves out a hidden row', () => {
    const html = coffees(coffee('best', 'hidden'), coffee('next'))

    expect(read(html, 'coffee')).toEqual(['/coffee/next'])
  })

  it('reads wings by their stated position across tiers', () => {
    const html = `<ul>${wing(2, 'next')}</ul><ul>${wing(1, 'best')}</ul>`

    expect(read(html, 'wings')).toEqual(['/wings/best', '/wings/next'])
  })

  it('rejects wings whose top row is hidden', () => {
    const html = `<ul>${wing(1, 'best', 'hidden')}${wing(2, 'next')}</ul>`

    expect(() => read(html, 'wings')).toThrow(/skips from #0 to #2/)
  })

  it('rejects a row whose only link is hidden', () => {
    const html = coffees('<li><a href="/coffee/best" hidden>best</a></li>')

    expect(() => read(html, 'coffee')).toThrow(/#1 links nowhere/)
  })
})
