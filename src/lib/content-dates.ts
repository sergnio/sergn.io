import type { ContentDocument } from './content-types'

/** The one date a page shows, shared by cards, detail pages and markup. */
export const shownDate = (document: ContentDocument) => {
  if (document._type === 'wingReview' || document._type === 'reubenReview') {
    return document.visitedAt
  }
  return document.publishedAt
}
