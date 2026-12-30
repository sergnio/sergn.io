import { describe, expect, it } from 'vitest'
import { visiblePage } from './visible-grade.mjs'
import { visibleRanking } from './visible-ranking.mjs'

const read = (html, collection) =>
  visibleRanking(visiblePage(html), collection, `${collection}/index.html`)

const coffee = (slug, attributes = '') =>
  `<li ${attributes}><h3><a href="/coffee/${slug}">${slug}</a></h3></li>`
const podiumCard = ({ image, title }) =>
  `<li><a aria-hidden="true" href="${image}"></a><h2><a href="${title}">Title</a></h2></li>`
const coffees = (...rows) =>
  `<ol aria-label="Coffee, ranked best to worst">${rows.join('')}</ol>`
const wing = (position, slug, attributes = '') =>
  `<li aria-posinset="${position}" ${attributes}><h3><a href="/wings/${slug}">${slug}</a></h3></li>`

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

  it('reads a card whose image and title open the same entry', () => {
    const card = podiumCard({ image: '/coffee/best', title: '/coffee/best' })

    expect(read(coffees(card), 'coffee')).toEqual(['/coffee/best'])
  })

  it.each([
    ['another entry', '/coffee/next'],
    ['another collection', '/wings/best'],
  ])('rejects a card whose title opens %s than its image', (_, title) => {
    const card = podiumCard({ image: '/coffee/best', title })

    expect(() => read(coffees(card), 'coffee')).toThrow(
      `title opens ${title}, but another link in its row opens /coffee/best`,
    )
  })

  it('rejects a card only its image links from', () => {
    const html = coffees(
      '<li><a aria-hidden="true" href="/coffee/best"></a><h2>Best</h2></li>',
    )

    expect(() => read(html, 'coffee')).toThrow(/#1 title links nowhere/)
  })

  it('rejects a row whose only link is hidden', () => {
    const html = coffees(
      '<li><h3><a href="/coffee/best" hidden>best</a></h3></li>',
    )

    expect(() => read(html, 'coffee')).toThrow(/#1 title links nowhere/)
  })
})
