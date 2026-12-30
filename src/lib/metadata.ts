import type {
  Coffee,
  CollectionName,
  ContentDocument,
  Grade,
  NaBeer,
  Post,
  RankedCollection,
  ReubenReview,
  SanityImage,
  SyrupReview,
  WingReview,
} from './content-types'
import { grades, isGrade, isRankedCollection } from './content-types'
import { shownPublicationDate } from './content-dates'
import { sansFontPreload } from './font-preloads'
import gradeStars from './grade-stars.json'
import { imageUrl } from './sanity/image'
import { isOnMainList, wingName } from './wings'

export const siteUrl = 'https://sergn.io'
export const siteName = 'sergn.io'
export const siteDescription =
  'Coffee, wings, N/A beers, reubens, maple syrup, and notes from Sergio.'

/**
 * The brand colour browsers paint their chrome with. Kept in sync with
 * theme_color in public/site.webmanifest, which the build asserts.
 */
export const brandColor = '#30272d'

/**
 * The social preview every page falls back to. Without it a shared link
 * previews as a bare text card, which is what happens on the home page, every
 * collection index, and any content item that has no image of its own.
 */
export const defaultSocialImage = {
  url: `${siteUrl}/og-image.png`,
  alt: 'sergn.io - coffee, wings, N/A beers, reubens, maple syrup.',
}

export const canonicalUrl = (path: string) => new URL(path, siteUrl).toString()

const socialImage = (image?: SanityImage) => imageUrl(image, 1200)

const contentImage = (document: ContentDocument) =>
  document._type === 'post' ? document.coverImage : document.heroImage

/**
 * What a shared link previews as. A non-recommendation may carry nothing but
 * its title, so a document with no details described falls back to it rather
 * than publishing an empty description.
 */
export const contentDescription = (document: ContentDocument) =>
  describeContent(document) || document.title

const describeContent = (document: ContentDocument) => {
  if (document._type === 'post') {
    return document.seo?.description ?? document.excerpt
  }

  if (document._type === 'coffee') {
    return [
      document.roaster,
      document.origin,
      document.tastingNotes?.join(', '),
    ]
      .filter(Boolean)
      .join(' · ')
  }

  if (document._type === 'wingReview') {
    return [document.location.name, document.order?.styleOrFlavor]
      .filter(Boolean)
      .join(' - ')
  }

  if (document._type === 'naBeer') {
    return [document.brewery, document.style].filter(Boolean).join(' · ')
  }

  if (document._type === 'syrupReview') {
    return [document.producer, document.mapleGrade].filter(Boolean).join(' · ')
  }

  return document.restaurant
}

type SocialMetaOptions = {
  description: string
  image?: string
  ogType?: 'article' | 'website'
  path: string
  /** Set on pages that paint Onest above the fold. */
  preloadSans?: boolean
  title: string
}

/**
 * Title, description, canonical, Open Graph, and Twitter card tags for one
 * page. Every indexable page goes through here so a shared URL always
 * previews with a real title and description, not just the site name.
 */
export const pageHead = ({
  description,
  image,
  ogType = 'website',
  path,
  preloadSans = false,
  title,
}: SocialMetaOptions) => {
  const url = canonicalUrl(path)
  const preview = image
    ? { url: image, alt: title }
    : { ...defaultSocialImage, alt: `${title} - ${siteName}` }

  return {
    meta: [
      { title: `${title} | ${siteName}` },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: ogType },
      { property: 'og:url', content: url },
      { property: 'og:image', content: preview.url },
      { property: 'og:image:alt', content: preview.alt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: preview.url },
      { name: 'twitter:image:alt', content: preview.alt },
    ],
    links: [
      { rel: 'canonical', href: url },
      ...(preloadSans ? [sansFontPreload] : []),
    ],
  }
}

export const contentHead = (document: ContentDocument, path: string) => {
  const title =
    document._type === 'post'
      ? (document.seo?.title ?? document.title)
      : document.title

  return pageHead({
    description: contentDescription(document),
    image: socialImage(contentImage(document)),
    ogType: document._type === 'post' ? 'article' : 'website',
    path,
    title,
  })
}

export const collectionTitles: Record<CollectionName, string> = {
  blog: 'Random thoughts',
  coffee: 'Coffee',
  'na-beers': 'N/A Beers',
  reubens: 'Reubens',
  syrup: 'Maple Syrup',
  wings: 'Wings',
}

const personId = `${siteUrl}/#person`

const author = {
  '@type': 'Person',
  '@id': personId,
  name: 'Sergio',
  url: siteUrl,
}

/**
 * The site's own identity, emitted once on the home page. Without a WebSite
 * node a crawler has to infer the site name and owner from the title tag.
 */
export const siteJsonLd = () =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        description: siteDescription,
        publisher: { '@id': personId },
      },
      author,
    ],
  })

type Crumb = { name: string; path: string }

/** A trail always starts at the home page, so callers pass only what follows. */
export const breadcrumbJsonLd = (trail: Crumb[]) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...trail].map(
      (crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: canonicalUrl(crumb.path),
      }),
    ),
  })

export const collectionJsonLd = (collection: CollectionName) =>
  breadcrumbJsonLd([
    { name: collectionTitles[collection], path: `/${collection}` },
  ])

/**
 * A ranked index is a list whose order carries the meaning, so it states that
 * order outright instead of leaving a crawler to read it off DOM position and
 * guess whether the page is a ranking or just a feed.
 */
export const rankingJsonLd = (
  collection: RankedCollection,
  documents: ContentDocument[],
) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: collectionTitles[collection],
    url: canonicalUrl(`/${collection}`),
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    numberOfItems: documents.length,
    itemListElement: documents.map((document, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: document.title,
      url: canonicalUrl(`/${collection}/${document.slug}`),
    })),
  })

/**
 * The structured data a collection index ships. It takes the loader's
 * documents because a ranking cannot describe itself without them, and every
 * index route passes them the same way.
 */
export const collectionScripts = (
  collection: CollectionName,
  documents?: ContentDocument[],
) => {
  // A ranking lists what Sergio stands behind, so the entries he does not
  // recommend stay out of the structured data the collection publishes.
  const recommended = documents?.filter((document) =>
    document._type === 'wingReview'
      ? isOnMainList(document)
      : document.recommendationStatus !== 'notRecommended',
  )

  const jsonLd = [
    collectionJsonLd(collection),
    isRankedCollection(collection) && recommended?.length
      ? rankingJsonLd(collection, recommended)
      : undefined,
  ].filter((entry) => entry !== undefined)

  return jsonLd.map((children) => ({
    type: 'application/ld+json',
    children,
  }))
}

type RatedDocument = Coffee | NaBeer | ReubenReview | SyrupReview | WingReview

const isRated = (document: ContentDocument): document is RatedDocument =>
  document._type !== 'post'

/** Text as a browser prints it, without the spaces it collapses. */
const printed = (text: string) => text.replace(/\s+/g, ' ').trim()

const reviewedItem = (document: RatedDocument) => {
  if (document._type === 'coffee') {
    return {
      '@type': 'Product',
      name: document.title,
      ...(document.roaster
        ? { brand: { '@type': 'Brand', name: document.roaster } }
        : {}),
    }
  }

  if (document._type === 'naBeer') {
    return {
      '@type': 'Product',
      name: document.title,
      ...(document.brewery
        ? { brand: { '@type': 'Brand', name: document.brewery } }
        : {}),
    }
  }

  if (document._type === 'syrupReview') {
    return {
      '@type': 'Product',
      name: document.title,
      ...(document.producer
        ? { brand: { '@type': 'Brand', name: document.producer } }
        : {}),
    }
  }

  const dish = printed(
    document._type === 'wingReview'
      ? wingName(document) || document.title
      : document.title,
  )
  const restaurant = printed(
    (document._type === 'wingReview'
      ? document.location.name
      : document.restaurant) ?? '',
  )
  if (!restaurant) return { '@type': 'MenuItem', name: dish }

  const { city, url } = document.location ?? {}

  return {
    '@type': 'MenuItem',
    name: `${dish} at ${restaurant}`,
    offers: {
      '@type': 'Offer',
      offeredBy: {
        '@type': 'Restaurant',
        name: restaurant,
        ...(city
          ? { address: { '@type': 'PostalAddress', addressLocality: city } }
          : {}),
        ...(url ? { sameAs: url } : {}),
      },
    },
  }
}

/** For crawlers only, never rendered. Only the order is meaningful. */
const starsByGrade: Record<Grade, number> = gradeStars

export const reviewJsonLd = (document: ContentDocument, path: string) => {
  if (!isRated(document) || !isGrade(document.grade)) return undefined

  // Use the visible publication date as the baseline until Q8 defines re-reviews.
  const date = shownPublicationDate(document)

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Review',
    name: document.title,
    itemReviewed: reviewedItem(document),
    reviewRating: {
      '@type': 'Rating',
      ratingValue: starsByGrade[document.grade],
      bestRating: starsByGrade[grades[0]],
      worstRating: starsByGrade[grades[grades.length - 1]],
    },
    ...(date ? { datePublished: date, dateModified: date } : {}),
    url: canonicalUrl(path),
    author,
  })
}

export const articleJsonLd = (post: Post) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.seo?.title ?? post.title,
    description: post.seo?.description ?? post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post._updatedAt,
    mainEntityOfPage: canonicalUrl(`/blog/${post.slug}`),
    ...(post.coverImage ? { image: socialImage(post.coverImage) } : {}),
    author,
  })

/**
 * Head for one detail page: social tags plus the structured data that page
 * type supports, so every detail route stays a one-liner.
 */
export const detailHead = (
  collection: CollectionName,
  document: ContentDocument,
) => {
  const path = `/${collection}/${document.slug}`
  const jsonLd = [
    breadcrumbJsonLd([
      { name: collectionTitles[collection], path: `/${collection}` },
      { name: document.title, path },
    ]),
    document._type === 'post'
      ? articleJsonLd(document)
      : reviewJsonLd(document, path),
  ].filter((entry) => entry !== undefined)

  return {
    ...contentHead(document, path),
    scripts: jsonLd.map((children) => ({
      type: 'application/ld+json',
      children,
    })),
  }
}
