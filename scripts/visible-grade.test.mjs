import { describe, expect, it } from 'vitest'
import { visibleGrade } from './visible-grade.mjs'

const ladder = ['S+', 'S', 'A+', 'A', 'F']
const scale = `<p>Grades, best to worst: ${ladder.join(', ')}.</p>`
const crownedScale = (grade) =>
  `<p>Grades, best to worst: ${ladder.join(', ')}. The crown marks the one ${grade} picked as the best in its category.</p>`
const stamp = (label, content) =>
  `<div role="img" aria-label="${label}"><data value="A+">${content}</data></div>${scale}`

const read = (html) => visibleGrade(html, 'coffee/x/index.html')

describe('the grade a page shows', () => {
  it.each([
    ['a letter', `<data value="S">S</data>${scale}`, 'S'],
    ['a crown', `<data value="S+">👑</data>${crownedScale('S+')}`, 'S+'],
    ['a stamped letter', stamp('Grade A+', '<b>A+</b>'), 'A+'],
    ['a stamped crown', stamp('Grade A+, the crown pick', '<svg></svg>'), 'A+'],
  ])('reads %s', (_, html, grade) => {
    expect(read(html)).toEqual({ grade, ladder })
  })

  it.each([
    ['a different letter', `<data value="S">F</data>${scale}`],
    [
      'a crown for another grade',
      `<data value="S">👑</data>${crownedScale('S+')}`,
    ],
    ['a crown nothing explains', `<data value="S+">👑</data>${scale}`],
    ['a blank mark', `<data value="S"></data>${scale}`],
    ['a stamp with another letter', stamp('Grade A+', '<b>F</b>')],
    ['a stamp announced as another grade', stamp('Grade F', '<b>A+</b>')],
    [
      'a crowned stamp announced as another grade',
      stamp('Grade F, the crown pick', '<svg></svg>'),
    ],
    ['a crowned stamp with no crown', stamp('Grade A+, the crown pick', '')],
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

  it('finds the scale by its text, whatever its styling', () => {
    const styled = scale.replace('<p>', '<p class="grade-scale muted">')

    expect(read(`<data value="S">S</data>${styled}`).ladder).toEqual(ladder)
  })

  it('reports no scale when the page prints none', () => {
    expect(read('<data value="S">S</data>').ladder).toBeUndefined()
  })
})
