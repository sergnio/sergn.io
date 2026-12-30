import type { ReactNode } from 'react'
import type {
  Coffee,
  ContentDocument,
  Post,
  ReubenReview,
  WingReview,
} from '#/lib/content-types'
import { shownDate, shownPublicationDate } from '#/lib/content-dates'
import { isGrade } from '#/lib/content-types'
import {
  formatAbv,
  formatBrewSettings,
  formatCupContents,
  formatDate,
  formatDrink,
  formatGrinder,
  formatList,
  formatLocation,
  formatMethod,
  formatMoney,
  formatPackageSize,
  formatPricePerLiter,
  formatVisits,
} from '#/lib/formatters'
import { photoSizes } from '#/lib/page-photos'
import { ImageFigure } from './content-image'
import { GradeScale, GradeValue } from './grade'
import { GradeText } from './grade-text'
import { RichText } from './rich-text'

/** Wings have their own page, `wing-detail.tsx`. */
type DetailDocument = Exclude<ContentDocument, WingReview>

type ContentDetailProps = {
  document: DetailDocument
}

const heroImage = (document: DetailDocument) =>
  document._type === 'post' ? document.coverImage : document.heroImage

const detailLabel = (document: DetailDocument) => {
  switch (document._type) {
    case 'coffee':
      return 'Coffee notes'
    case 'naBeer':
      return 'N/A beer review'
    case 'reubenReview':
      return 'Reuben review'
    case 'syrupReview':
      return 'Maple syrup review'
    case 'post':
      return 'Random thoughts'
  }
}

type Fact = { label: string; value: ReactNode }

/**
 * The rows a document actually has. Everything authorable in the Studio is
 * listed here, so a field someone fills in never silently disappears from the
 * page; rows with no value drop out rather than rendering an empty term.
 */
const facts = (document: DetailDocument): Fact[] => {
  if (document._type === 'coffee') {
    return [
      { label: 'Roaster', value: roasterValue(document) },
      { label: 'Origin', value: document.origin },
      { label: 'Roast', value: document.roastLevel },
      { label: 'Process', value: document.process },
      { label: 'Bought from', value: document.boughtFrom },
      { label: 'Bag', value: formatPackageSize(document.bagSize) },
      { label: 'Tasting notes', value: formatList(document.tastingNotes) },
      { label: 'Roasted', value: formatDate(document.roastDate) },
      { label: 'Purchased', value: formatDate(document.purchasedAt) },
      { label: 'Price', value: formatMoney(document.price) },
      gradeFact(document),
    ]
  }

  if (document._type === 'naBeer') {
    return [
      { label: 'Brewery', value: document.brewery },
      { label: 'Style', value: document.style },
      { label: 'ABV', value: formatAbv(document.abvPercent, document.abvNote) },
      {
        label: 'Package',
        value: document.package
          ? `${formatPackageSize(document.package)} ${document.packageFormat?.toLowerCase() ?? ''}`.trim()
          : undefined,
      },
      { label: 'Bought from', value: document.boughtFrom },
      { label: 'Purchased', value: formatDate(document.purchasedAt) },
      { label: 'Price', value: formatMoney(document.price) },
      gradeFact(document),
    ]
  }

  if (document._type === 'reubenReview') {
    const { other, ...namedDetails } = document.orderDetails ?? {}

    return [
      { label: 'Restaurant', value: restaurantValue(document) },
      { label: 'Where', value: placeValue(document.location) },
      { label: 'Visits', value: formatVisits(document.visitCount) },
      ...Object.entries(namedDetails).map(([label, value]) => ({
        label,
        value,
      })),
      ...(other ?? []).map(({ label, value }) => ({ label, value })),
      { label: 'Price', value: formatMoney(document.price) },
      gradeFact(document),
    ]
  }

  if (document._type === 'syrupReview') {
    return [
      { label: 'Producer', value: document.producer },
      { label: 'Maple grade', value: document.mapleGrade },
      { label: 'Origin', value: document.origin },
      { label: 'Bought from', value: document.boughtFrom },
      {
        label: 'Volume',
        value: document.volumeLiters ? `${document.volumeLiters} L` : undefined,
      },
      { label: 'Price', value: formatMoney(document.price) },
      {
        label: 'Price per liter',
        value: formatPricePerLiter(document.price, document.volumeLiters),
      },
      gradeFact(document),
    ]
  }

  return []
}

/** The roaster, linked to the coffee's product page when there is one. */
const roasterValue = ({ roaster, purchaseUrl }: Coffee) => {
  const name = roaster?.trim()
  if (!purchaseUrl) return name
  return <a href={purchaseUrl}>{name || siteName(purchaseUrl)}</a>
}

const siteName = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

type GradedDocument = Exclude<DetailDocument, Post>

/** Last in the list, so the scale printed under the list sits beside it. */
const gradeFact = (document: GradedDocument): Fact => ({
  label: 'Grade',
  value: isGrade(document.grade) ? (
    <GradeValue grade={document.grade}>
      <GradeText grade={document.grade} isCrowned={document.isCrowned} />
    </GradeValue>
  ) : undefined,
})

/** Marked so the build can check the Review names the same restaurant. */
const restaurantValue = ({ restaurant }: ReubenReview) =>
  restaurant?.trim() ? <span data-restaurant="">{restaurant}</span> : undefined

/** A place, linked to whatever the Studio recorded as its site. */
const placeValue = (location: ReubenReview['location']) => {
  const place = formatLocation(location)
  const url = location?.url

  if (!place) return url ? <a href={url}>Website</a> : undefined
  return url ? <a href={url}>{place}</a> : place
}

const ReviewFacts = ({ document }: ContentDetailProps) => {
  const rows = facts(document).filter((fact) => Boolean(fact.value))
  if (!rows.length) return null

  return (
    <section aria-labelledby="details-title">
      <h2 className="visually-hidden" id="details-title">
        Details
      </h2>
      <dl className="facts">
        {rows.map((fact, index) => (
          <div key={`${fact.label}-${index}`}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const CoffeeRecipes = ({
  document,
}: {
  document: Extract<ContentDocument, { _type: 'coffee' }>
}) => {
  if (!document.brewRecipes?.length) return null

  return (
    <section aria-labelledby="recipes-title" className="detail-section">
      <div className="section-heading">
        <p className="eyebrow">Practical notes</p>
        <h2 id="recipes-title">Brew recipes</h2>
      </div>
      <div className="recipe-list">
        {document.brewRecipes.map((recipe) => {
          const method = formatMethod(recipe)
          const heading = recipe.label ?? formatDrink(recipe) ?? method
          return (
            <article className="recipe" key={recipe._key}>
              <h3>{heading}</h3>
              {heading === method ? null : (
                <p className="recipe__method">{method}</p>
              )}
              {formatGrinder(recipe) ? <p>{formatGrinder(recipe)}</p> : null}
              {!recipe.grinder && recipe.notes ? <p>{recipe.notes}</p> : null}
              {formatCupContents(recipe) ? (
                <p>{formatCupContents(recipe)}</p>
              ) : null}
              {formatBrewSettings(recipe) ? (
                <p className="recipe__settings">{formatBrewSettings(recipe)}</p>
              ) : null}
              {recipe.steps?.length ? (
                <ol>
                  {recipe.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}

const PostDetails = ({ post }: { post: Post }) => (
  <>
    <RichText value={post.body} />
    {post.tags?.length ? (
      <ul aria-label="Tags" className="tag-list">
        {post.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
    ) : null}
  </>
)

export const ContentDetail = ({ document }: ContentDetailProps) => {
  const image = heroImage(document)
  const isReview = document._type !== 'post'
  const date = shownDate(document)

  return (
    <article className={`detail-page${isReview ? ' detail-page--review' : ''}`}>
      <div className={`detail-hero${isReview ? ' detail-hero--review' : ''}`}>
        {/* The test id lets layout tests measure the column these opening
            lines fill. A role would change what screen readers announce. */}
        <header className="detail-hero__copy" data-testid="detail-opening">
          <p className="eyebrow">{detailLabel(document)}</p>
          <h1>{document.title}</h1>
          {document.recommendationStatus === 'notRecommended' ? (
            <p className="detail-callout">Sergio does not recommend this.</p>
          ) : null}
          {date ? (
            <p className="detail-hero__date">
              <time
                dateTime={date}
                data-published={shownPublicationDate(document) ? '' : undefined}
              >
                {formatDate(date)}
              </time>
            </p>
          ) : null}
        </header>
        <ImageFigure
          className="detail-hero__image"
          image={image}
          priority
          sizes={photoSizes.detailHero}
        />
        {document._type !== 'post' && document.notes?.length ? (
          <section aria-labelledby="notes-title" className="detail-hero__notes">
            <h2 className="visually-hidden" id="notes-title">
              Notes
            </h2>
            <RichText value={document.notes} />
          </section>
        ) : null}
      </div>
      <div className="detail-content">
        {document._type === 'post' ? (
          <PostDetails post={document} />
        ) : (
          <>
            <ReviewFacts document={document} />
            {isGrade(document.grade) ? (
              <GradeScale crowned={document.isCrowned === true} />
            ) : null}
            {document._type === 'coffee' ? (
              <CoffeeRecipes document={document} />
            ) : null}
          </>
        )}
      </div>
    </article>
  )
}
