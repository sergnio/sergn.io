/** The day a page's Review or Article dates it, once it agrees with the page. */
export const contentDay = ({ block, shownDates, page }) => {
  const { '@type': type, datePublished, dateModified } = block
  if (!datePublished) {
    if (dateModified) {
      throw new Error(
        `Prerendered ${page} has a dateModified with no datePublished.`,
      )
    }
    if (shownDates.size > 0) {
      throw new Error(
        `Prerendered ${page} shows a reader ${[...shownDates].join(', ')} but its ${type} has no dates.`,
      )
    }
    return undefined
  }
  if (!dateModified) {
    throw new Error(
      `Prerendered ${page} has a ${type} with datePublished but no dateModified.`,
    )
  }

  const published = new Date(datePublished)
  const modified = new Date(dateModified)
  if (Number.isNaN(published.getTime()) || Number.isNaN(modified.getTime())) {
    throw new Error(`Prerendered ${page} has an unparseable ${type} date.`)
  }
  if (modified < published) {
    throw new Error(
      `Prerendered ${page} claims it was modified (${dateModified}) before it was published (${datePublished}).`,
    )
  }

  // A review's dates must both be ones the reader can see. An article's
  // dateModified is its last edit, which the page does not print.
  const mustBeVisible =
    type === 'Review' ? [datePublished, dateModified] : [datePublished]
  for (const date of mustBeVisible) {
    if (!shownDates.has(date)) {
      throw new Error(
        `Prerendered ${page} dates its ${type} ${date}, which no visible publication <time> on the page shows.`,
      )
    }
  }
  return modified.toISOString().slice(0, 10)
}
