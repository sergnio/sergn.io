import type { ContentDocument } from './content-types'
import { shownDate } from './content-dates'
import { formatGrade, formatVisits } from './formatters'

/**
 * How a document summarises itself in a list. Podium cards and ranked rows
 * are two shapes for the same entry, so the fields each one leans on are
 * derived here rather than twice, where they could drift apart.
 */

/**
 * A card's image is the only thing on it big enough to be an LCP candidate,
 * and not every document has one, so callers deciding which card to
 * prioritise have to ask this rather than assume the first card.
 */
export const cardImage = (document: ContentDocument) =>
  document._type === 'post' ? document.coverImage : document.heroImage

export const cardSummary = (document: ContentDocument) => {
  if (document._type === 'coffee') return document.roaster ?? document.origin
  if (document._type === 'wingReview')
    return restaurantSummary(
      document.location.name,
      document.location.visitCount,
    )
  if (document._type === 'naBeer') return document.brewery
  if (document._type === 'reubenReview')
    return restaurantSummary(document.restaurant, document.visitCount)
  if (document._type === 'syrupReview') return document.producer
  return document.excerpt
}

const restaurantSummary = (restaurant?: string, visitCount?: number | null) =>
  [restaurant, formatVisits(visitCount)].filter(Boolean).join(' · ')

/** A card shows the same date as the page it opens. */
export const cardDate = shownDate

/** The grade a card prints, for `<GradeText>`, or nothing to print. */
export const cardGrade = (document: ContentDocument) => {
  if (!('grade' in document)) return undefined
  const { grade, isCrowned } = document
  return formatGrade(grade, isCrowned) ? { grade, isCrowned } : undefined
}
