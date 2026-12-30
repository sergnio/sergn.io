import type { CollectionName } from './content-types'
import {
  grades,
  isGrade,
  isRankedCollection,
  mainListRoles,
} from './content-types'
import { classifyLinkHref } from './links'
import { wingRulesSlug } from './wings'

/**
 * The shape the site renders with. `content-types.ts` declares these fields
 * non-optional, but GROQ hands back whatever the dataset happens to hold, so
 * the types are a promise nothing checks. This module is that check: it runs
 * on every fetch, so a document that cannot render correctly fails the build
 * with the collection, slug and field named instead of surfacing as a blank
 * section, a broken URL or a stack trace from inside the renderer.
 */
const requiredByCollection: Record<CollectionName, string[]> = {
  coffee: ['boughtFrom', 'bagSize.amount', 'bagSize.unit', 'brewRecipes'],
  wings: ['visitedAt', 'order.styleOrFlavor', 'notes'],
  'na-beers': ['brewery'],
  reubens: ['restaurant', 'visitedAt'],
  syrup: ['producer'],
  blog: ['excerpt', 'body'],
}

const alwaysRequired = ['_id', '_type', 'title', 'slug']

/**
 * A non-recommendation is exempt from the full record, but not from saying
 * why: the detail page has nothing but a generic callout without it.
 */
const requiredOfNonRecommendations = ['notes']

const recommendationStatuses = ['recommended', 'notRecommended']

/** Slugs become URL path segments, so anything else breaks the URL graph. */
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const readPath = (document: unknown, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === 'object'
          ? (value as Record<string, unknown>)[key]
          : undefined,
      document,
    )

const isMissing = (value: unknown) => {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

const isImageLike = (value: Record<string, unknown>) =>
  value._type === 'imageWithAlt' || 'asset' in value

/** Every image the site renders gets an alt attribute from this field. */
const collectImagesMissingAlt = (value: unknown, path: string): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) =>
      collectImagesMissingAlt(entry, `${path}[${index}]`),
    )
  }

  if (!value || typeof value !== 'object') return []

  const record = value as Record<string, unknown>
  const nested = Object.entries(record).flatMap(([key, entry]) =>
    collectImagesMissingAlt(entry, path ? `${path}.${key}` : key),
  )

  if (isImageLike(record) && isMissing(record.alt)) {
    return [path, ...nested]
  }

  return nested
}

/**
 * Rich text link destinations. The renderer refuses to emit an anchor it
 * cannot classify, so an unchecked href would silently drop the link instead
 * of publishing a broken or executable one - which is worse to debug than a
 * failed build that names the document.
 */
const collectBadLinks = (value: unknown, path: string): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) =>
      collectBadLinks(entry, `${path}[${index}]`),
    )
  }

  if (!value || typeof value !== 'object') return []

  const record = value as Record<string, unknown>
  const nested = Object.entries(record).flatMap(([key, entry]) =>
    collectBadLinks(entry, path ? `${path}.${key}` : key),
  )

  if (record._type !== 'link') return nested

  const destination = classifyLinkHref(record.href)
  if (destination.kind !== 'unsafe') return nested

  return [`at "${path}" that ${destination.reason}`, ...nested]
}

const describe = (collection: CollectionName, document: unknown) => {
  const record = (document ?? {}) as Record<string, unknown>
  const slug = typeof record.slug === 'string' ? record.slug : '(no slug)'
  const id = typeof record._id === 'string' ? record._id : '(no _id)'
  return `${collection} document "${slug}" (${id})`
}

const violationsFor = (collection: CollectionName, document: unknown) => {
  if (!document || typeof document !== 'object') {
    return [`${collection} returned a ${typeof document} instead of a document`]
  }

  const subject = describe(collection, document)
  const notRecommended =
    readPath(document, 'recommendationStatus') === 'notRecommended'
  const violations = [
    ...alwaysRequired,
    ...(notRecommended
      ? requiredOfNonRecommendations
      : requiredByCollection[collection]),
  ]
    .filter((path) => isMissing(readPath(document, path)))
    .map((path) => `${subject} is missing required field "${path}"`)

  const status = readPath(document, 'recommendationStatus')
  if (
    !isMissing(status) &&
    !recommendationStatuses.includes(status as string)
  ) {
    violations.push(
      `${subject} has an unknown recommendation status: ${JSON.stringify(status)} (expected ${recommendationStatuses.join(' or ')})`,
    )
  }

  const slug = (document as { slug?: unknown }).slug
  if (typeof slug === 'string' && slug !== '' && !slugPattern.test(slug)) {
    violations.push(
      `${subject} has a slug that is not URL safe: "${slug}" (expected lowercase words separated by single hyphens)`,
    )
  }

  if (collection === 'wings' && slug === wingRulesSlug) {
    violations.push(
      `${subject} has the slug "${slug}", which /wings/${slug} already uses for how wings are ranked - pick another`,
    )
  }

  return violations.concat(
    collection === 'wings'
      ? [
          ...locationViolations(document, subject),
          ...mainListRoleViolations(document, subject),
        ]
      : [],
    gradeViolations(document, subject),
    rankViolations(collection, document, subject),
    collectImagesMissingAlt(document, '').map(
      (path) => `${subject} has an image without alt text at "${path}"`,
    ),
    collectBadLinks(document, '').map(
      (problem) => `${subject} has a rich text link ${problem}`,
    ),
  )
}

const requiredOfLocations = ['name', 'city', 'address']

/** Every wing, recommended or not, is reviewed somewhere that exists. */
const locationViolations = (document: unknown, subject: string) => {
  const location = readPath(document, 'location')
  const ref = readPath(location, '_ref')
  if (isMissing(ref)) {
    return [
      `${subject} has no location - pick one in the Studio, or create it there`,
    ]
  }

  if (isMissing(readPath(location, '_id'))) {
    return [
      `${subject} points at location ${JSON.stringify(ref)}, which is missing or unpublished - publish that location or pick another`,
    ]
  }

  return requiredOfLocations
    .filter((field) => isMissing(readPath(location, field)))
    .map(
      (field) =>
        `${subject} is at location ${JSON.stringify(ref)}, which is missing required field "${field}"`,
    )
}

/**
 * The wings page lists a wing by its role, so a wing without one would drop
 * off the list silently. A main-list wing also sits under its grade letter.
 */
const mainListRoleViolations = (document: unknown, subject: string) => {
  const role = readPath(document, 'mainListRole')
  if (isMissing(role)) {
    return [
      `${subject} has no main list role - pick Buffalo, Best non-buffalo, or Neither in the Studio`,
    ]
  }
  if (!(mainListRoles as readonly unknown[]).includes(role)) {
    return [
      `${subject} has an unknown main list role: ${JSON.stringify(role)} (expected one of ${mainListRoles.join(', ')})`,
    ]
  }
  if (isOnMainList(document) && isMissing(readPath(document, 'grade'))) {
    return [
      `${subject} is on the main wings list with no grade, so it has no tier to sit in - grade it in the Studio`,
    ]
  }
  return []
}

const isOnMainList = (document: unknown) => {
  const role = readPath(document, 'mainListRole')
  return (
    readPath(document, 'recommendationStatus') !== 'notRecommended' &&
    (role === 'buffalo' || role === 'bestNonBuffalo')
  )
}

/** S, A, B, C, D, F: the tier letters, best first. */
const tierLetters = [...new Set(grades.map((grade) => grade.charAt(0)))]

/**
 * The constitution's letter grade follows the ranking, so walking the main
 * list best first, the tier letter may only stay the same or step down.
 * Order within a letter is the Studio's to set.
 */
const wingTierOrderViolations = (
  collection: CollectionName,
  documents: unknown[],
) => {
  if (collection !== 'wings') return []

  const letters = documents
    .filter(isOnMainList)
    .map((document) => readPath(document, 'grade'))
    .filter(isGrade)
    .map((grade) => grade.charAt(0))
  const climb = letters.findIndex(
    (letter, index) =>
      index > 0 &&
      tierLetters.indexOf(letter) < tierLetters.indexOf(letters[index - 1]),
  )
  if (climb === -1) return []

  const [above, below] = [letters[climb - 1], letters[climb]]
  return [
    `wings ranks a ${below} wing below a ${above} wing on the main list, but every ${below} ranks above every ${above} - drag it up among the other ${below} wings in the Studio`,
  ]
}

/**
 * A grade off the list cannot be rendered or converted to stars, and a crown
 * on anything but an S+ contradicts what the crown means. Both are cheaper to
 * catch here, naming the document, than to find as a blank row on the page.
 */
const gradeViolations = (document: unknown, subject: string) => {
  const grade = readPath(document, 'grade')
  const violations: string[] = []

  if (!isMissing(grade) && !isGrade(grade)) {
    violations.push(
      `${subject} has an unknown grade: ${JSON.stringify(grade)} (expected one of ${grades.join(', ')})`,
    )
  }

  if (readPath(document, 'isCrowned') === true && grade !== 'S+') {
    violations.push(
      `${subject} wears the crown on a grade of ${JSON.stringify(grade)} - only an S+ can be crowned`,
    )
  }

  return violations
}

/**
 * Every collection but the blog renders best to worst, so a document with no
 * rank has no correct position to render at - it would silently land wherever
 * the sort happened to drop it and quietly misstate the ranking.
 */
const rankViolations = (
  collection: CollectionName,
  document: unknown,
  subject: string,
) => {
  if (
    !isRankedCollection(collection) ||
    readPath(document, 'recommendationStatus') === 'notRecommended'
  )
    return []
  if (!isMissing(readPath(document, 'orderRank'))) return []

  return [
    `${subject} has no rank, so it cannot be placed in the ${collection} ranking - open the ${collection} list in the Studio and drag it into position`,
  ]
}

/** Two documents sharing a rank leave their order down to the sort's whim. */
const duplicateRankViolations = (
  collection: CollectionName,
  documents: unknown[],
) => {
  if (!isRankedCollection(collection)) return []

  const seen = new Set<string>()

  return documents
    .filter(
      (document) =>
        readPath(document, 'recommendationStatus') !== 'notRecommended',
    )
    .flatMap((document) => {
      const rank = readPath(document, 'orderRank')
      if (typeof rank !== 'string' || rank === '') return []
      if (!seen.has(rank)) {
        seen.add(rank)
        return []
      }
      return [
        `${collection} has more than one document ranked at "${rank}", so which of them places higher is undefined - reset the order from the ${collection} list in the Studio`,
      ]
    })
}

const duplicateSlugViolations = (
  collection: CollectionName,
  documents: unknown[],
) => {
  const seen = new Set<string>()

  return documents.flatMap((document) => {
    const slug = readPath(document, 'slug')
    if (typeof slug !== 'string' || slug === '') return []
    if (!seen.has(slug)) {
      seen.add(slug)
      return []
    }
    return [
      `${collection} has more than one document with the slug "${slug}", so only one of them can be published at /${collection}/${slug}`,
    ]
  })
}

/**
 * The Studio checks for a rival crown before writing, which two concurrent
 * edits can both pass. This is the check that cannot race: the whole
 * collection is in hand, so a second crown fails the build.
 */
const duplicateCrownViolations = (
  collection: CollectionName,
  documents: unknown[],
) => {
  const crowned = documents
    .filter((document) => readPath(document, 'isCrowned') === true)
    .map((document) => {
      const slug = readPath(document, 'slug')
      return typeof slug === 'string' ? slug : '(no slug)'
    })

  if (crowned.length < 2) return []

  return [
    `${collection} crowns more than one entry (${crowned.join(', ')}), but a category has one king - take the crown off all but the best`,
  ]
}

const fail = (violations: string[]): never => {
  const message = `Content contract violated:\n${violations.map((violation) => `  - ${violation}`).join('\n')}`

  // The prerenderer fetches each page over HTTP and reports only "Internal
  // Server Error" when a loader throws, so the thrown message never reaches
  // the build log. Printing it here is what makes a failed build actionable.
  if (import.meta.env.MODE !== 'test') console.error(message)

  throw new Error(message)
}

export const assertValidCollection = <T>(
  collection: CollectionName,
  documents: T[],
): T[] => {
  if (!Array.isArray(documents)) {
    fail([`${collection} returned ${typeof documents} instead of a list`])
  }

  const violations = [
    ...documents.flatMap((document) => violationsFor(collection, document)),
    ...duplicateSlugViolations(collection, documents),
    ...duplicateRankViolations(collection, documents),
    ...duplicateCrownViolations(collection, documents),
    ...wingTierOrderViolations(collection, documents),
  ]

  if (violations.length > 0) fail(violations)

  return documents
}

export const assertValidDocument = <T>(
  collection: CollectionName,
  document: T,
): T => {
  if (document === undefined || document === null) return document

  const violations = violationsFor(collection, document)
  if (violations.length > 0) fail(violations)

  return document
}
