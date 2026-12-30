export const collectionNames = [
  'coffee',
  'wings',
  'na-beers',
  'reubens',
  'syrup',
  'blog',
] as const

export type CollectionName = (typeof collectionNames)[number]

/**
 * The collections the site publishes as a ranking, best first. The blog is
 * the only one that reads chronologically, because a post is not better or
 * worse than the post before it.
 */
export const rankedCollections = [
  'coffee',
  'wings',
  'na-beers',
  'reubens',
  'syrup',
] as const satisfies readonly CollectionName[]

export type RankedCollection = (typeof rankedCollections)[number]

export const isRankedCollection = (
  collection: CollectionName,
): collection is RankedCollection =>
  (rankedCollections as readonly CollectionName[]).includes(collection)

export type SanityImage = {
  alt: string
  caption?: string
  credit?: string
  asset?: {
    _id?: string
    _ref?: string
    url?: string
    metadata?: {
      dimensions?: {
        width: number
        height: number
        aspectRatio?: number
      }
      lqip?: string
      dominantColor?: string | null
    }
  }
  crop?: { top: number; bottom: number; left: number; right: number }
  hotspot?: { x: number; y: number; height: number; width: number }
  display?: ImageDisplay
}

export type ImageDisplay = 'inline' | 'wide' | 'full'

export type Money = {
  amountCents: number
  currency: string
}

/**
 * The grades, best first. Mirrors the Studio's list in
 * `studio/schemaTypes/shared.ts`; the order is what the star conversion and
 * any grade comparison read, so it is the ordering that matters, not the
 * individual strings.
 */
export const grades = [
  'S+',
  'S',
  'S-',
  'A+',
  'A',
  'A-',
  'B+',
  'B',
  'B-',
  'C',
  'D',
  'F',
] as const

export type Grade = (typeof grades)[number]

/**
 * The dataset is not typed, so a stale or hand-written value can reach the
 * renderer wearing the Grade type. Anything off the list is treated as no
 * grade at all rather than printed as one.
 */
export const isGrade = (value: unknown): value is Grade =>
  grades.includes(value as Grade)

/**
 * Omitted legacy values are recommended. A non-recommendation is a record of
 * something not worth returning to, so `content-contract.ts` asks it only for
 * the fields every document has: everything a collection demands of a
 * recommendation is optional on one, and the pages render around the gaps.
 */
export type RecommendationStatus = 'recommended' | 'notRecommended'

/**
 * Where a wing stands on the main wings list, per docs/wings-constitution.md:
 * every buffalo wing is on it, a place with no buffalo puts its single best
 * wing on it with an asterisk, and every other wing stays off it.
 */
export const mainListRoles = ['buffalo', 'bestNonBuffalo', 'none'] as const

export type MainListRole = (typeof mainListRoles)[number]

export type PortableTextBlock = {
  _key: string
  _type: 'block'
  children: Array<{
    _key: string
    _type: 'span'
    marks?: string[]
    text: string
  }>
  markDefs?: Array<{
    _key: string
    _type: string
    href?: string
  }>
  listItem?: 'bullet' | 'number'
  style?: string
}

export type PortableTextImage = SanityImage & {
  _key: string
  _type: 'imageWithAlt'
}

export type CalloutBlock = {
  _key: string
  _type: 'callout'
  tone: 'note' | 'warning' | 'quote'
  content: PortableTextBlock[]
}

export type CodeBlock = {
  _key: string
  _type: 'codeBlock'
  language: string
  filename?: string
  code: string
}

export type DividerBlock = {
  _key: string
  _type: 'divider'
  variant: 'line' | 'asterisks'
}

export type PortableTextContent = Array<PortableTextBlock | PortableTextImage>

export type PostBodyContent = Array<
  | PortableTextBlock
  | PortableTextImage
  | CalloutBlock
  | CodeBlock
  | DividerBlock
>

export type BrewRecipe = {
  _key: string
  method: string
  methodOther?: string
  drink?: string
  drinkOther?: string
  milk?: string
  milkGrams?: number
  additions?: string[]
  label?: string
  grinder?: {
    name: string
    system: 'manual-number-rotations' | 'niche-setting' | 'other'
    model?: string
    number?: number
    rotations?: number
    setting?: number
  }
  doseGrams?: number
  waterGrams?: number
  yieldGrams?: number
  waterTemperatureC?: number
  brewTimeSeconds?: number
  ratio?: string
  steps?: string[]
  notes?: string
}

/**
 * The place a document holds in its collection's ranking. The Studio's
 * orderable list writes it as a LexoRank string, so inserting between two
 * entries never renumbers the rest; the site sorts on it ascending and the
 * position that falls out is the rank it prints.
 */
type RankedDocument = {
  orderRank?: string
}

type BaseDocument = {
  _id: string
  _type: string
  _createdAt: string
  _updatedAt: string
  title: string
  slug: string
  publishedAt?: string
  recommendationStatus?: RecommendationStatus
}

export type Coffee = BaseDocument &
  RankedDocument & {
    _type: 'coffee'
    roaster?: string
    origin?: string
    roastLevel?: string
    process?: string
    boughtFrom?: string
    purchaseUrl?: string
    purchasedAt?: string
    price?: Money
    bagSize?: { amount: number; unit: 'g' | 'oz' }
    roastDate?: string
    grade?: Grade
    isCrowned?: boolean
    heroImage?: SanityImage
    tastingNotes?: string[]
    notes?: PortableTextContent
    brewRecipes?: BrewRecipe[]
  }

/**
 * One physical place, shared by every wing reviewed there. Only `_ref`
 * survives a dangling reference, so a missing `_id` is how the content
 * contract tells a missing location from a wing that never picked one.
 */
export type Location = {
  _ref: string
  _id: string
  name: string
  city: string
  address: string
  /** Null until every location has one (#89); the address reads without it. */
  state?: string | null
  zip?: string | null
  url?: string
  visitCount?: number | null
}

export type WingReview = BaseDocument &
  RankedDocument & {
    _type: 'wingReview'
    location: Location
    mainListRole: MainListRole
    visitedAt?: string
    order?: {
      styleOrFlavor?: string
      heat?: string
      pieceCount?: number
      sides?: string[]
    }
    price?: Money
    grade?: Grade
    isCrowned?: boolean
    notes?: PortableTextContent
    heroImage?: SanityImage
  }

export type NaBeer = BaseDocument &
  RankedDocument & {
    _type: 'naBeer'
    brewery?: string
    style?: string
    abvPercent?: number
    abvNote?: string
    package?: { amount: number; unit: 'ml' | 'fl-oz' | 'count' }
    packageFormat?: string
    boughtFrom?: string
    purchasedAt?: string
    price?: Money
    grade?: Grade
    isCrowned?: boolean
    notes?: PortableTextContent
    heroImage?: SanityImage
  }

export type ReubenReview = BaseDocument &
  RankedDocument & {
    _type: 'reubenReview'
    restaurant?: string
    location?: { city?: string; address?: string; url?: string }
    visitedAt?: string
    visitCount?: number | null
    price?: Money
    orderDetails?: {
      meat?: string
      bread?: string
      cheese?: string
      sauerkraut?: string
      dressing?: string
      portion?: string
      other?: Array<{ label: string; value: string }>
    }
    grade?: Grade
    isCrowned?: boolean
    notes?: PortableTextContent
    heroImage?: SanityImage
  }

export type SyrupReview = BaseDocument &
  RankedDocument & {
    _type: 'syrupReview'
    producer?: string
    mapleGrade?: string
    origin?: string
    boughtFrom?: string
    volumeLiters?: number
    price?: Money
    grade?: Grade
    isCrowned?: boolean
    notes?: PortableTextContent
    heroImage?: SanityImage
  }

export type Post = BaseDocument & {
  _type: 'post'
  excerpt: string
  coverImage?: SanityImage
  body: PostBodyContent
  tags?: string[]
  seo?: { title?: string; description?: string }
}

export type ContentDocument =
  Coffee | WingReview | NaBeer | ReubenReview | SyrupReview | Post
