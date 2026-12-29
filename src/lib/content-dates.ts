import type { ContentDocument, ReubenReview, WingReview } from './content-types'

// Visit dates and publication dates carry different meanings in structured data.
const showsVisitDate = (
  document: ContentDocument,
): document is WingReview | ReubenReview =>
  document._type === 'wingReview' || document._type === 'reubenReview'

export const shownPublicationDate = (document: ContentDocument) =>
  showsVisitDate(document) ? undefined : document.publishedAt

/** The one date a page shows, shared by cards, detail pages and markup. */
export const shownDate = (document: ContentDocument) =>
  showsVisitDate(document) ? document.visitedAt : shownPublicationDate(document)
