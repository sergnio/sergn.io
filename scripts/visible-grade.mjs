import { JSDOM } from 'jsdom'

const scalePattern =
  /^Grades, best to worst: ([^.]+)\.(?: The crown marks the one (\S+) picked as the best in its category\.)?$/
const labelPattern = /^Grade (\S+?)(, the crown pick)?$/

/** A prerendered page without the parts marked hidden from every reader. */
export const visiblePage = (html) => {
  const { document } = new JSDOM(html).window
  document.querySelectorAll('[hidden]').forEach((element) => element.remove())
  return document
}

const printedScale = (document) => {
  for (const paragraph of document.querySelectorAll('p')) {
    const scale = paragraph.textContent.trim().match(scalePattern)
    if (scale) return { ladder: scale[1].split(', '), crownedGrade: scale[2] }
  }
  return {}
}

/** Every grade a mark tells a reader: its letter or crown, and its label. */
const gradesReadFrom = (mark, crownedGrade) => {
  const printed = mark.textContent.trim()
  const label = mark.closest('[role="img"]')?.getAttribute('aria-label')
  const [, labelled, crownPick] = label?.match(labelPattern) ?? []
  const drawsCrown = crownPick && mark.querySelector('svg')

  const readings = []
  if (label !== undefined) readings.push(labelled)
  if (printed) readings.push(printed === '👑' ? crownedGrade : printed)
  else if (!drawsCrown) readings.push(undefined)
  return readings
}

/** The grade and scale a detail page shows, or no grade when it shows none. */
export const visibleGrade = (document, page) => {
  const marks = [...document.querySelectorAll('data[value]')]
  if (marks.length > 1) {
    throw new Error(
      `Prerendered ${page} marks ${marks.length} grades as its own (${marks.map((mark) => mark.value).join(', ')}); a review has one.`,
    )
  }
  const { ladder, crownedGrade } = printedScale(document)
  if (marks.length === 0) return { ladder }

  const grade = marks[0].value
  for (const reading of gradesReadFrom(marks[0], crownedGrade)) {
    if (reading !== grade) {
      throw new Error(
        `Prerendered ${page} marks its grade as ${grade} but shows a reader ${reading ?? 'no grade'}.`,
      )
    }
  }
  return { grade, ladder }
}
