import { validateDocument } from '@sanity/validation'
import type { ValidateDocumentWorkspaceOptions } from '@sanity/validation'
import { evaluate, parse } from 'groq-js'
import type { SanityDocument } from 'sanity'
import { createSchema } from 'sanity'
import { describe, expect, it } from 'vitest'
import { schemaTypes } from './index'

/**
 * Sanity disables Publish while a document carries a validation error, so
 * these run the Studio's real rules against real documents: what an editor
 * can and cannot publish is the behaviour under test.
 */
const schema = createSchema({ name: 'test', types: schemaTypes })

// Slug uniqueness is the only rule that reaches the dataset. The Studio's own
// queries run for real, with groq-js, against the documents a test passes in;
// by default no other document holds the slug.
const clientFor = (dataset: unknown[]) => {
  const client = {
    fetch: async (query: string, params?: Record<string, unknown>) =>
      (await evaluate(parse(query), { dataset, params })).get(),
    getDataUrl: () => '',
    observable: { fetch: () => undefined, request: () => undefined },
    withConfig: () => client,
  }
  return client as never
}

// Validation needs a locale source only to word its messages. These tests read
// which fields fail, never the wording, so each message is left as its key.
//
// Sanity's public `validateDocument({ document, schema, client })` builds this
// for itself, but it validates as the CLI does, and there (in 6.12) every
// error on an object field such as the slug or hero image comes back as a
// warning. Publish runs the Studio's validation, which only the workspace form
// reaches, so the test supplies the locale source the private
// `getFallbackLocaleSource` would have.
const i18n: ValidateDocumentWorkspaceOptions['workspace']['i18n'] = {
  currentLocale: { id: 'en-US' },
  loadNamespaces: async () => {},
  t: ((key: string) => key) as never,
}

const errorsFor = async (
  document: Record<string, unknown>,
  dataset: unknown[] = [],
) => {
  const markers = await validateDocument({
    document: {
      _id: 'drafts.test-document',
      _rev: 'rev',
      _createdAt: '2025-01-01T00:00:00.000Z',
      _updatedAt: '2025-01-01T00:00:00.000Z',
      ...document,
    } as SanityDocument,
    workspace: {
      schema,
      getClient: () => clientFor(dataset),
      i18n,
    },
    getDocumentExists: async () => true,
  })

  return markers
    .filter((marker) => marker.level === 'error')
    .map((marker) => marker.path.join('.'))
}

const reviewTypes = [
  'coffee',
  'wingReview',
  'naBeer',
  'reubenReview',
  'syrupReview',
] as const

/** Every wing names its location, whatever its status. */
const requiredOfEvery: Partial<
  Record<(typeof reviewTypes)[number], Record<string, unknown>>
> = {
  wingReview: {
    location: { _type: 'reference', _ref: 'location-test' },
    mainListRole: 'none',
  },
}

const notes = [
  {
    _key: 'why',
    _type: 'block',
    style: 'normal',
    children: [
      { _key: 'span', _type: 'span', text: 'Would not buy this again.' },
    ],
  },
]

describe('publishing a non-recommendation', () => {
  it('refuses a slug another published document already holds', async () => {
    const draft = {
      _type: 'coffee',
      title: 'Not worth it',
      slug: { _type: 'slug', current: 'not-worth-it' },
      notes,
      recommendationStatus: 'notRecommended',
    }
    const holder = {
      _id: 'another-coffee',
      _type: 'coffee',
      slug: { _type: 'slug', current: 'not-worth-it' },
    }

    expect(await errorsFor(draft, [holder])).toContain('slug')
    expect(await errorsFor(draft)).not.toContain('slug')
  })

  it.each(reviewTypes)(
    'lets a %s publish with nothing but a title, slug and notes',
    async (_type) => {
      expect(
        await errorsFor({
          ...requiredOfEvery[_type],
          _type,
          title: 'Not worth it',
          slug: { _type: 'slug', current: 'not-worth-it' },
          notes,
          recommendationStatus: 'notRecommended',
        }),
      ).toEqual([])
    },
  )

  it.each(reviewTypes)(
    'still asks a %s non-recommendation for the notes saying why',
    async (_type) => {
      expect(
        await errorsFor({
          ...requiredOfEvery[_type],
          _type,
          title: 'Not worth it',
          slug: { _type: 'slug', current: 'not-worth-it' },
          recommendationStatus: 'notRecommended',
        }),
      ).toContain('notes')
    },
  )

  it.each(reviewTypes)(
    'keeps every category field publishable on a %s non-recommendation',
    async (_type) => {
      expect(
        await errorsFor({
          ...requiredOfEvery[_type],
          _type,
          title: 'Not worth it',
          slug: { _type: 'slug', current: 'not-worth-it' },
          notes,
          recommendationStatus: 'notRecommended',
          restaurant: 'The place',
          brewery: 'The brewery',
          producer: 'The producer',
          boughtFrom: 'The shop',
          visitedAt: '2025-01-01',
          order: { styleOrFlavor: 'Buffalo' },
        }),
      ).toEqual([])
    },
  )
})

describe('publishing a recommendation', () => {
  it.each(reviewTypes)('still holds a %s to the full record', async (_type) => {
    expect(
      await errorsFor({
        ...requiredOfEvery[_type],
        _type,
        title: 'Worth it',
        slug: { _type: 'slug', current: 'worth-it' },
        notes,
        recommendationStatus: 'recommended',
      }),
    ).toContain('heroImage')
  })

  const categoryField: Record<(typeof reviewTypes)[number], string> = {
    coffee: 'boughtFrom',
    wingReview: 'order',
    naBeer: 'brewery',
    reubenReview: 'restaurant',
    syrupReview: 'producer',
  }

  it.each(reviewTypes)(
    'still asks a %s recommendation for its category essentials',
    async (_type) => {
      expect(
        await errorsFor({
          ...requiredOfEvery[_type],
          _type,
          title: 'Worth it',
          slug: { _type: 'slug', current: 'worth-it' },
          recommendationStatus: 'recommended',
        }),
      ).toContain(categoryField[_type])
    },
  )
})

describe('publishing wings and their locations', () => {
  it.each(['recommended', 'notRecommended'])(
    'blocks a %s wing that names no location',
    async (recommendationStatus) => {
      expect(
        await errorsFor({
          _type: 'wingReview',
          title: 'Somewhere',
          slug: { _type: 'slug', current: 'somewhere' },
          notes,
          recommendationStatus,
        }),
      ).toContain('location')
    },
  )

  it('asks a location for its name, slug, street, city, state and ZIP', async () => {
    expect(await errorsFor({ _type: 'location' })).toEqual(
      expect.arrayContaining([
        'name',
        'slug',
        'address',
        'city',
        'state',
        'zip',
      ]),
    )
  })

  const steveOs = {
    _type: 'location',
    name: "Steve O's",
    slug: { _type: 'slug', current: 'steve-os' },
    address: '4900 W Broadway Ave',
    city: 'Crystal',
    state: 'MN',
    zip: '55429',
  }

  it.each([
    ['a five-digit ZIP', {}],
    ['a ZIP+4', { zip: '55429-1234' }],
  ])('publishes a location with %s', async (_, change) => {
    expect(await errorsFor({ ...steveOs, ...change })).toEqual([])
  })

  it.each([
    ['a state spelled out', { state: 'Minnesota' }, 'state'],
    ['a lowercase state', { state: 'mn' }, 'state'],
    ['a short ZIP', { zip: '5542' }, 'zip'],
    ['a ZIP with letters', { zip: 'MN 55429' }, 'zip'],
  ])('blocks a location with %s', async (_, change, field) => {
    expect(await errorsFor({ ...steveOs, ...change })).toEqual([field])
  })
})
