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
const wingWithFootnote = (href, text = '*') =>
  `<li aria-posinset="1"><h3><a href="/wings/best">Best</a></h3><a aria-label="Not buffalo, see footnote" href="${href}">${text}</a></li>`
const footnote = '<p id="footnote-non-buffalo">Not buffalo</p>'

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

  it.each([
    ['another collection', 'href="/wings/best"', '/wings/best'],
    [
      'another site',
      'href="https://example.com/coffee/best"',
      'https://example.com/coffee/best',
    ],
    ['the ranking itself', 'href="/coffee"', '/coffee'],
    ['the top of the page', 'href="#"', '/coffee'],
    ['a footnote', 'href="#footnote"', '/coffee'],
    ['nowhere', '', 'nowhere'],
  ])('rejects a card whose image opens %s', (_, href, opened) => {
    const card = `<li><a aria-hidden="true" ${href}></a><h2><a href="/coffee/best">Best</a></h2></li>`
    const html = `${coffees(card)}<p id="footnote">Note</p>`

    expect(() => read(html, 'coffee')).toThrow(
      `title opens /coffee/best, but another link in its row opens ${opened}.`,
    )
  })

  it('rejects a title that opens the same path on another site', () => {
    const card = podiumCard({
      image: '/coffee/best',
      title: 'https://example.com/coffee/best',
    })

    expect(() => read(coffees(card), 'coffee')).toThrow(
      'title opens https://example.com/coffee/best',
    )
  })

  it('allows a wing asterisk to open the non-buffalo footnote', () => {
    const html = `<ul>${wingWithFootnote('#footnote-non-buffalo')}</ul>${footnote}`

    expect(read(html, 'wings')).toEqual(['/wings/best'])
  })

  it.each([
    ['a missing footnote', '#footnote-non-buffalo', '/wings'],
    ['another page', '/coffee/best', '/coffee/best'],
  ])('rejects a row whose footnote link opens %s', (_, href, opened) => {
    expect(() => read(`<ul>${wingWithFootnote(href)}</ul>`, 'wings')).toThrow(
      `title opens /wings/best, but another link in its row opens ${opened}.`,
    )
  })

  it('rejects a wing asterisk that opens an unrelated part of the page', () => {
    const html = `<main id="main-content"><ul>${wingWithFootnote('#main-content')}</ul>${footnote}</main>`

    expect(() => read(html, 'wings')).toThrow(/another link in its row/)
  })

  it('rejects a wing link to the footnote that is not the asterisk', () => {
    const html = `<ul>${wingWithFootnote('#footnote-non-buffalo', 'Photo')}</ul>${footnote}`

    expect(() => read(html, 'wings')).toThrow(/another link in its row/)
  })

  it('rejects a footnote link in a ranking without asterisks', () => {
    const row =
      '<li><h3><a href="/coffee/best">Best</a></h3><a href="#footnote-non-buffalo">*</a></li>'

    expect(() => read(`${coffees(row)}${footnote}`, 'coffee')).toThrow(
      /another link in its row/,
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
