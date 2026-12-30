import type { WingReview } from './content-types'

/**
 * The page explaining docs/wings-constitution.md. It sits beside the wing
 * pages, so the content contract keeps any wing from taking its slug.
 */
export const wingRulesSlug = 'how-we-rank'
export const wingRulesPath = `/wings/${wingRulesSlug}`

/** The wings that hold the top spots as photo cards; the rest render as rows. */
export const podiumSize = 3

export type MainListEntry = {
  wing: WingReview
  rank: number
}

export type WingTier = {
  letter: string
  entries: MainListEntry[]
}

/**
 * The main list per docs/wings-constitution.md: the ranked buffalo wings plus
 * each no-buffalo place's best wing, numbered among themselves.
 */
export const mainList = (wings: WingReview[]): MainListEntry[] =>
  wings.filter(isOnMainList).map((wing, index) => ({ wing, rank: index + 1 }))

export const isOnMainList = (wing: WingReview) =>
  wing.recommendationStatus !== 'notRecommended' &&
  (wing.mainListRole === 'buffalo' || wing.mainListRole === 'bestNonBuffalo')

/** Groups the list under its grade letters, which follow the ranking. */
export const wingTiers = (entries: MainListEntry[]): WingTier[] =>
  entries.reduce<WingTier[]>((tiers, entry) => {
    const letter = tierLetter(entry.wing)
    const current = tiers.at(-1)
    if (current?.letter === letter) current.entries.push(entry)
    else tiers.push({ letter, entries: [entry] })
    return tiers
  }, [])

export const tierLetter = (wing: Pick<WingReview, 'grade'>) =>
  wing.grade?.charAt(0) ?? ''

/**
 * The wing itself, with the place it is from taken off: "Steve O's Big Boy
 * Buffalo" at Steve O's reads "Big Boy Buffalo". A title that is only the
 * place, or names it differently, falls back to the ordered flavor.
 */
export const wingName = (wing: WingReview) => {
  const place = wing.location.name
  const flavor = wing.order?.styleOrFlavor ?? ''
  if (!wing.title.startsWith(place)) return flavor
  return wing.title.slice(place.length).trim() || flavor
}

export type WingStanding = {
  wing: WingReview
  rank?: number
}

export type WingPageData = WingStanding & {
  listLength: number
  siblings: WingStanding[]
}

/**
 * One wing with its spot on the main list, out of how many, and every other
 * published wing at its place. Drafts never reach the published collection.
 */
export const wingPageData = (
  wings: WingReview[],
  slug: string,
): WingPageData | undefined => {
  const wing = wings.find((entry) => entry.slug === slug)
  if (!wing) return undefined

  const entries = mainList(wings)
  const standing = (entry: WingReview): WingStanding => ({
    wing: entry,
    rank: entries.find((listed) => listed.wing._id === entry._id)?.rank,
  })

  return {
    ...standing(wing),
    listLength: entries.length,
    siblings: wings
      .filter(
        (entry) =>
          entry._id !== wing._id && entry.location._id === wing.location._id,
      )
      .map(standing),
  }
}
