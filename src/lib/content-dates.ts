import type { ContentDocument } from './content-types'

/**
 * The one date a page shows for a document: the visit for wings and reubens,
 * the publish date for everything else. Cards, detail pages and the
 * structured data all read it from here, so the date a crawler is handed can
 * never differ from the date a reader sees beside the review.
 */
export function shownDate(document: ContentDocument) {
  if (document._type === 'wingReview' || document._type === 'reubenReview') {
    return document.visitedAt
  }
  return document.publishedAt
}
