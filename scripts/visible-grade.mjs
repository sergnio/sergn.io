import { JSDOM } from 'jsdom'

const scalePattern =
  /^Grades, best to worst: ([^.]+)\.(?: The crown marks the one (\S+) picked as the best in its category\.)?$/
const labelPattern = /^Grade (\S+?)(, the crown pick)?$/
const spokenCrownPattern = /^(\S+), the crown pick$/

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

const silentParts = '[aria-hidden="true"]'

/** What a mark prints, apart from any words it carries for screen readers. */
const printedText = (mark) => {
  const silent = [...mark.querySelectorAll(silentParts)]
  const printed = silent.map((part) => part.textContent).join('')
  return (printed || mark.textContent).trim()
}

const spokenText = (mark) => {
  if (mark.closest(silentParts)) return ''
  const spoken = mark.cloneNode(true)
  spoken.querySelectorAll(silentParts).forEach((part) => part.remove())
  return spoken.textContent.trim()
}

/** A stamp is one labelled image, so its label is all a screen reader gets. */
const stampGrades = (mark, label) => {
  const [, labelled, crownPick] = label.match(labelPattern) ?? []
  const drawsCrown = crownPick && mark.querySelector('svg')
  return drawsCrown ? [labelled] : [labelled, mark.textContent.trim()]
}

/** Every grade a mark tells a reader, on screen and out loud. */
const gradesReadFrom = (mark, crownedGrade) => {
  const stamp = mark.closest('[role="img"]')
  if (stamp) {
    const isSilent = stamp.closest(silentParts)
    const label = isSilent ? '' : stamp.getAttribute('aria-label')
    return stampGrades(mark, label ?? '')
  }

  const printed = printedText(mark)
  const spoken = spokenText(mark)
  if (printed !== '👑') return [printed, spoken]
  return [crownedGrade, spoken.match(spokenCrownPattern)?.[1]]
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
        `Prerendered ${page} marks its grade as ${grade} but shows a reader ${reading || 'no grade'}.`,
      )
    }
  }
  return { grade, ladder }
}
