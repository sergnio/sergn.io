import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { cardDate, cardGrade, cardImage, cardSummary } from '#/lib/card-fields'
import { podiumSize } from '#/lib/collection-sections'
import type { CollectionName, ContentDocument } from '#/lib/content-types'
import { formatDate } from '#/lib/formatters'
import { ContentCard } from './content-card'
import { GradeText } from './grade-text'

type RankedCollectionProps = {
  collection: CollectionName
  documents: ContentDocument[]
  title: string
}

type RankedEntryProps = {
  collection: CollectionName
  document: ContentDocument
  rank: number
}

/**
 * Every ranking renders under its page's "Recommended" section heading, so its
 * entry titles sit a level below that h2.
 *
 * A ranking is one ordered list, not a podium list plus a runners-up list:
 * the numbering has to continue across the two shapes, and assistive
 * technology has to hear one sequence, so both render as items of the same
 * <ol> and the layout alone tells them apart.
 */
export const RankedCollection = ({
  collection,
  documents,
  title,
}: RankedCollectionProps) => {
  // Only a podium card paints an image, so the LCP candidate is the topmost
  // one of those that has one - never a row further down the page.
  const priorityIndex = documents
    .slice(0, podiumSize)
    .findIndex((document) => Boolean(cardImage(document)))

  // `list-style: none` makes Safari drop list semantics, and the rank badges
  // are decorative, so the position would go with it without an explicit role.
  return (
    <ol
      aria-label={`${title}, ranked best to worst`}
      className="ranked-list"
      role="list"
    >
      {documents.map((document, index) => (
        <li
          className={
            index < podiumSize ? 'ranked-list__podium' : 'ranked-list__row'
          }
          key={document._id}
        >
          {index < podiumSize ? (
            <ContentCard
              collection={collection}
              document={document}
              headingLevel={3}
              priority={index === priorityIndex}
              rank={index + 1}
            />
          ) : (
            <RankedRow
              collection={collection}
              document={document}
              rank={index + 1}
            />
          )}
        </li>
      ))}
    </ol>
  )
}

const RankedRow = ({ collection, document, rank }: RankedEntryProps) => {
  const date = cardDate(document)
  const grade = cardGrade(document)
  const summary = cardSummary(document)
  const titleId = useId()

  return (
    <article aria-labelledby={titleId} className="ranked-row">
      <p aria-hidden="true" className="ranked-row__rank">
        #{rank}
      </p>
      <div className="ranked-row__body">
        <h3 id={titleId}>
          <Link params={{ slug: document.slug }} to={`/${collection}/$slug`}>
            {document.title}
          </Link>
        </h3>
        {summary ? <p>{summary}</p> : null}
      </div>
      <div className="ranked-row__meta">
        {grade ? (
          <span className="content-card__grade">
            <span className="visually-hidden">Grade: </span>
            <GradeText {...grade} />
          </span>
        ) : null}
        {date ? <time dateTime={date}>{formatDate(date)}</time> : null}
      </div>
    </article>
  )
}
