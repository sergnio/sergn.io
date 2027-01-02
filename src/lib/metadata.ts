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

/**
 * The home page's own URL, which is also what the site and its author are
 * identified by. It carries the trailing slash the home page's canonical does,
 * so the WebSite node and the canonical name the same URL.
 */
const homeUrl = canonicalUrl('/')

/** Text as a browser prints it, without the spaces it collapses. */
const printed = (text: string) => text.replace(/\s+/g, ' ').trim()

type SocialImage = { url: string; alt: string }

/**
 * A content image as a link preview. Its alt text describes the photo, which
 * is what og:image:alt is for; the title, which only names the entry, stands
 * in when the photo has none.
 */
const socialImage = (
  image: SanityImage | undefined,
  title: string,
): SocialImage | undefined => {
  const url = imageUrl(image, 1200)
  if (!url) return undefined
  return { url, alt: printed(image?.alt ?? '') || printed(title) }
}

const contentImage = (document: ContentDocument) =>
  document._type === 'post' ? document.coverImage : document.heroImage

/** What a review is of, said in the description so a bare name explains itself. */
const reviewKinds: Record<RatedDocument['_type'], string> = {
  coffee: 'Coffee review',
  wingReview: 'Wing review',
  naBeer: 'N/A beer review',
  reubenReview: 'Reuben review',
  syrupReview: 'Maple syrup review',
}

/**
 * What a shared link or a search result previews as. A review opens with what
 * kind of review it is and the grade the page shows, then the facts. A
 * non-recommendation may carry nothing but its title, so a document with no
 * details described falls back to it rather than publishing an empty
 * description.
 */
export const contentDescription = (document: ContentDocument) => {
  const facts =
    printed(describeContent(document) ?? '') || printed(document.title)
  if (document._type === 'post') return facts

  const grade = isGrade(document.grade) ? `, graded ${document.grade}` : ''
  return `${reviewKinds[document._type]}${grade}: ${facts}`
}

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
  image?: SocialImage
  ogType?: 'article' | 'website'
  path: string
  /** Set on pages that paint Onest above the fold. */
  preloadSans?: boolean
  /**
   * The collection a detail page belongs to, named in the document title so
   * a bare entry name ("Hamel") says what it is in a search result.
   */
  section?: string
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
  section,
  title: rawTitle,
}: SocialMetaOptions) => {
  const url = canonicalUrl(path)
  const title = printed(rawTitle)
  const preview = image ?? {
    ...defaultSocialImage,
    alt: `${title} - ${siteName}`,
  }

  return {
    meta: [
      {
        title: [title, section && printed(section), siteName]
          .filter(Boolean)
          .join(' | '),
      },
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

export const contentHead = (
  collection: CollectionName,
  document: ContentDocument,
  path: string,
) => {
  const title =
    document._type === 'post'
      ? (document.seo?.title ?? document.title)
      : document.title

  return pageHead({
    description: contentDescription(document),
    image: socialImage(contentImage(document), title),
    ogType: document._type === 'post' ? 'article' : 'website',
    path,
    section: collectionTitles[collection],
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
  url: homeUrl,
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
        url: homeUrl,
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
        name: printed(crumb.name),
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
      name: printed(document.title),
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
  // A ranking lists what the user stands behind, so the entries he does not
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

const reviewedItem = (document: RatedDocument) => {
  if (document._type === 'coffee') {
    return {
      '@type': 'Product',
      name: printed(document.title),
      ...(document.roaster
        ? { brand: { '@type': 'Brand', name: document.roaster } }
        : {}),
    }
  }

  if (document._type === 'naBeer') {
    return {
      '@type': 'Product',
      name: printed(document.title),
      ...(document.brewery
        ? { brand: { '@type': 'Brand', name: document.brewery } }
        : {}),
    }
  }

  if (document._type === 'syrupReview') {
    return {
      '@type': 'Product',
      name: printed(document.title),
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
    name: printed(document.title),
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
    headline: printed(post.seo?.title ?? post.title),
    description: post.seo?.description ?? post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post._updatedAt,
    mainEntityOfPage: canonicalUrl(`/blog/${post.slug}`),
    ...(post.coverImage ? { image: imageUrl(post.coverImage, 1200) } : {}),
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
    ...contentHead(collection, document, path),
    scripts: jsonLd.map((children) => ({
      type: 'application/ld+json',
      children,
    })),
  }
}
