import { describe, expect, it } from 'vitest'
import { visibleGrade, visiblePage } from './visible-grade.mjs'

const ladder = ['S+', 'S', 'A+', 'A', 'F']
const scale = `<p>Grades, best to worst: ${ladder.join(', ')}.</p>`
const crownedScale = (grade) =>
  `<p>Grades, best to worst: ${ladder.join(', ')}. The crown marks the one ${grade} picked as the best in its category.</p>`
const stamp = (label, content) =>
  `<div role="img" aria-label="${label}"><data value="A+">${content}</data></div>${scale}`
const crown = (spoken, printed = '👑') =>
  `<data value="S+"><span aria-hidden="true">${printed}</span><span>${spoken}</span></data>`

const read = (html) => visibleGrade(visiblePage(html), 'coffee/x/index.html')

describe('the grade a page shows', () => {
  it.each([
    ['a letter', `<data value="S">S</data>${scale}`, 'S'],
    ['a crown', crown('S+, the crown pick') + crownedScale('S+'), 'S+'],
    ['a stamped letter', stamp('Grade A+', '<b>A+</b>'), 'A+'],
    ['a stamped crown', stamp('Grade A+, the crown pick', '<svg></svg>'), 'A+'],
  ])('reads %s', (_, html, grade) => {
    expect(read(html)).toEqual({ grade, ladder })
  })

  it.each([
    ['a different letter', `<data value="S">F</data>${scale}`],
    [
      'a crown for another grade',
      crown('S+, the crown pick') + crownedScale('S'),
    ],
    ['a crown nothing explains', crown('S+, the crown pick') + scale],
    [
      'a crown announced as another grade',
      crown('S, the crown pick') + crownedScale('S+'),
    ],
    ['a crown announced as a plain letter', crown('S+') + crownedScale('S+')],
    ['a crown with no words', crown('') + crownedScale('S+')],
    [
      'a crown announced as an emoji',
      `<data value="S+">👑</data>${crownedScale('S+')}`,
    ],
    [
      'a letter announced as the crown pick',
      crown('S+, the crown pick', 'S+') + scale,
    ],
    [
      'crown words with no crown',
      `<data value="S+">S+, the crown pick</data>${crownedScale('S+')}`,
    ],
    ['a blank mark', `<data value="S"></data>${scale}`],
    ['a stamp with another letter', stamp('Grade A+', '<b>F</b>')],
    ['a stamp announced as another grade', stamp('Grade F', '<b>A+</b>')],
    [
      'a crowned stamp announced as another grade',
      stamp('Grade F, the crown pick', '<svg></svg>'),
    ],
    ['a crowned stamp with no crown', stamp('Grade A+, the crown pick', '')],
    ['a stamp with no label', stamp('', '<b>A+</b>')],
    ['a stamp whose label names no grade', stamp('Wings', '<b>A+</b>')],
  ])('rejects %s', (_, html) => {
    expect(() => read(html)).toThrow(/marks its grade as .+ but shows a reader/)
  })

  it('rejects two grades claimed by one page', () => {
    expect(() =>
      read(`<data value="S">S</data><data value="A">A</data>${scale}`),
    ).toThrow(/marks 2 grades/)
  })

  it('reads no grade from a page that shows none', () => {
    expect(read('<p>Not graded yet.</p>').grade).toBeUndefined()
  })

  it.each([
    ['itself hidden', `<data value="S" hidden>S</data>${scale}`],
    [
      'in a hidden section',
      `<div hidden><data value="S">S</data></div>${scale}`,
    ],
  ])('reads no grade from a mark %s', (_, html) => {
    expect(read(html)).toEqual({ grade: undefined, ladder })
  })

  it('rejects a mark whose letter is hidden', () => {
    expect(() =>
      read(`<data value="S"><b hidden>S</b></data>${scale}`),
    ).toThrow(/shows a reader no grade/)
  })

  it.each([
    [
      'a crown wrapper',
      crown('S+, the crown pick').replace('<data', '<data aria-hidden="true"') +
        crownedScale('S+'),
    ],
    ['a letter wrapper', `<data value="S" aria-hidden="true">S</data>${scale}`],
    [
      'an ancestor',
      `<div aria-hidden="true"><p><data value="S">S</data></p></div>${scale}`,
    ],
    [
      'a stamp',
      stamp('Grade A+', 'A+').replace('<div', '<div aria-hidden="true"'),
    ],
    [
      'an ancestor of a stamp',
      `<div aria-hidden="true">${stamp('Grade A+', 'A+')}</div>${scale}`,
    ],
  ])('rejects a grade that %s hides from screen readers', (_, html) => {
    expect(() => read(html)).toThrow(/shows a reader no grade/)
  })

  it('reports no scale when the scale is hidden', () => {
    const hiddenScale = scale.replace('<p>', '<p hidden>')

    expect(read(`<data value="S">S</data>${hiddenScale}`)).toEqual({
      grade: 'S',
      ladder: undefined,
    })
  })

  it('finds the scale by its text, whatever its styling', () => {
    const styled = scale.replace('<p>', '<p class="grade-scale muted">')

    expect(read(`<data value="S">S</data>${styled}`).ladder).toEqual(ladder)
  })

  it('reports no scale when the page prints none', () => {
    expect(read('<data value="S">S</data>').ladder).toBeUndefined()
  })
})
