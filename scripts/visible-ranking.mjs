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

const linkTarget = (link) =>
  decodeURIComponent(link.getAttribute('href').split(/[?#]/)[0])

/** The paths a collection's page ranks, best first, as a reader sees them. */
export function visibleRanking(document, collection, page) {
  return rankedRows(document, collection).map(({ position, row }, index) => {
    if (position !== index + 1) {
      throw new Error(
        `The ${page} ranking skips from #${index} to #${position}.`,
      )
    }
    const title = row.querySelector(
      ':is(h2, h3) a[href]:not([aria-hidden="true"])',
    )
    if (!title) {
      throw new Error(`The ${page} ranking's #${position} title links nowhere.`)
    }
    const target = linkTarget(title)
    for (const link of row.querySelectorAll(`a[href^="/${collection}/"]`)) {
      if (linkTarget(link) !== target) {
        throw new Error(
          `The ${page} ranking's #${position} title opens ${target}, but another link in its row opens ${linkTarget(link)}.`,
        )
      }
    }
    return target
  })
}
