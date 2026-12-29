/** Wings rank across tier sections, so each row states its own position. */
function rankedRows(document, collection) {
  if (collection === 'wings') {
    return [...document.querySelectorAll('li[aria-posinset]')]
      .map((row) => ({
        position: Number(row.getAttribute('aria-posinset')),
        row,
      }))
      .sort((a, b) => a.position - b.position)
  }
  return [
    ...document.querySelectorAll(
      'ol[aria-label$=", ranked best to worst"] > li',
    ),
  ].map((row, index) => ({ position: index + 1, row }))
}

/** The paths a collection's page ranks, best first, as a reader sees them. */
export function visibleRanking(document, collection, page) {
  return rankedRows(document, collection).map(({ position, row }, index) => {
    if (position !== index + 1) {
      throw new Error(
        `The ${page} ranking skips from #${index} to #${position}.`,
      )
    }
    const link = row.querySelector(`a[href^="/${collection}/"]`)
    if (!link) {
      throw new Error(`The ${page} ranking's #${position} links nowhere.`)
    }
    return decodeURIComponent(link.getAttribute('href').split(/[?#]/)[0])
  })
}
