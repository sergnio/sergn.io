import { defineField, defineType } from 'sanity'
import type { ValidationContext } from 'sanity'
import { slugFields } from './shared'

/**
 * One physical place, not a brand: two branches of the same chain are two
 * locations. Visits are counted here because a visit is to the place, not to
 * any one thing ordered there. Locations are never ranked; what is served at
 * them is.
 */
export const location = defineType({
  name: 'location',
  title: 'Location',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (Rule) => [
        Rule.required(),
        Rule.custom(warnOnNameAndCityTwin).warning(),
      ],
    }),
    ...slugFields({ source: 'name' }),
    defineField({
      name: 'address',
      title: 'Street address',
      description:
        'Street and number, as OpenStreetMap writes it. A suite or unit after a comma shows on the page but is left out of the directions link.',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'city',
      title: 'City',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'state',
      title: 'State',
      description: 'Two-letter postal code, like MN.',
      type: 'string',
      initialValue: 'MN',
      validation: (Rule) => [
        Rule.required(),
        Rule.regex(/^[A-Z]{2}$/, { name: 'two-letter state code' }).error(
          'Use the two-letter postal code, like MN.',
        ),
      ],
    }),
    defineField({
      name: 'zip',
      title: 'ZIP code',
      type: 'string',
      validation: (Rule) => [
        Rule.required(),
        Rule.regex(/^\d{5}(-\d{4})?$/, { name: 'ZIP code' }).error(
          'Use five digits, like 55429, or ZIP+4, like 55429-1234.',
        ),
      ],
    }),
    defineField({ name: 'url', title: 'Website', type: 'url' }),
    defineField({ name: 'point', title: 'Map point', type: 'geopoint' }),
    defineField({
      name: 'visitCount',
      title: 'Visit count',
      description: 'How many times we have eaten here.',
      type: 'number',
      initialValue: 1,
      validation: (Rule) => Rule.integer().min(1),
    }),
  ],
  preview: {
    select: {
      title: 'name',
      address: 'address',
      city: 'city',
      state: 'state',
      zip: 'zip',
    },
    prepare: ({ title, address, city, state, zip }) => ({
      title,
      subtitle: [address, city, [state, zip].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', '),
    }),
  },
})

const warnOnNameAndCityTwin = async (
  name: unknown,
  context: ValidationContext,
) => {
  const document = context.document as
    { _id: string; city?: string } | undefined
  if (typeof name !== 'string' || !name.trim() || !document?.city?.trim()) {
    return true
  }

  const id = document._id.replace(/^drafts\./, '')
  const twin = await context
    .getClient({ apiVersion: '2025-05-01' })
    .fetch<{ address?: string } | null>(
      '*[_type == "location" && lower(name) == lower($name) && lower(city) == lower($city) && !(_id in [$draftId, $publishedId])][0]{address}',
      {
        name: name.trim(),
        city: document.city.trim(),
        draftId: `drafts.${id}`,
        publishedId: id,
      },
    )

  return twin === null
    ? true
    : `Another location in this city already has this name${twin.address ? ` (${twin.address})` : ''}. Pick that one from the wing instead, unless this is a different branch.`
}
