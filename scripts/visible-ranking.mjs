/** Wings rank across tier sections, so each row states its own position. */
const rankedRows = (document, collection) => {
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

const site = 'https://sergn.io'

/** Where a link goes: a path on this site, or a full address elsewhere. */
const linkTarget = (link, collection) => {
  if (!link.hasAttribute('href')) return 'nowhere'
  const { origin, pathname } = new URL(
    link.getAttribute('href'),
    `${site}/${collection}`,
  )
  return decodeURIComponent(origin === site ? pathname : origin + pathname)
}

const nonBuffaloFootnote = '#footnote-non-buffalo'

/** Marks a place's best non-buffalo wing and opens the note explaining why. */
const isWingAsterisk = (link, document, collection) =>
  collection === 'wings' &&
  link.textContent.trim() === '*' &&
  link.getAttribute('aria-hidden') !== 'true' &&
  link.getAttribute('href') === nonBuffaloFootnote &&
  document.querySelector(nonBuffaloFootnote) !== null

/** The paths a collection's page ranks, best first, as a reader sees them. */
export const visibleRanking = (document, collection, page) => {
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
    const target = linkTarget(title, collection)
    for (const link of row.querySelectorAll('a')) {
      if (isWingAsterisk(link, document, collection)) continue
      const opened = linkTarget(link, collection)
      if (opened !== target) {
        throw new Error(
          `The ${page} ranking's #${position} title opens ${target}, but another link in its row opens ${opened}.`,
        )
      }
    }
    return target
  })
}
