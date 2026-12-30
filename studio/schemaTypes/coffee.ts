import { orderRankField } from './orderRank'
import { defineField, defineType } from 'sanity'
import {
  crownField,
  formatGradeBadge,
  recommendationStatusField,
  requiredForNonRecommendations,
  requiredForRecommendations,
  slugFields,
} from './shared'

type BrewRecipeValue = {
  method?: string
  methodOther?: string
  drink?: string
  drinkOther?: string
  grinder?: {
    name?: string
    system?: string
    number?: number
    rotations?: number
    setting?: number
  }
  notes?: string
}

export const validateBrewRecipe = (value: BrewRecipeValue | undefined) => {
  if (!value?.method) return 'Choose a brew method.'
  if (value.method === 'Other' && !value.methodOther?.trim()) {
    return 'Describe the other brew method.'
  }
  if (value.drink === 'Other' && !value.drinkOther?.trim()) {
    return 'Describe the other drink.'
  }

  const grinder = value.grinder
  if (!grinder) return true
  if (!grinder.name?.trim() || !grinder.system) {
    return 'Add the grinder name and system.'
  }

  if (grinder.system === 'manual-number-rotations') {
    if (
      typeof grinder.number !== 'number' ||
      typeof grinder.rotations !== 'number'
    ) {
      return 'Manual recipes require both a grinder number and rotations.'
    }
    if (grinder.number < 0 || grinder.rotations < 0) {
      return 'Manual grinder number and rotations cannot be negative.'
    }
  }

  if (grinder.system === 'niche-setting') {
    if (typeof grinder.setting !== 'number' || grinder.setting < 0) {
      return 'Niche recipes require a non-negative setting.'
    }
  }

  if (grinder.system === 'other' && !value.notes?.trim()) {
    return 'Add a practical note for this grinder system.'
  }

  return true
}

export const coffeeDrinks = [
  'Straight',
  'Americano',
  'Cortado',
  'Cappuccino',
  'Flat White',
  'Latte',
  'Other',
] as const

const drinksWithoutMilk = new Set<string | undefined>([
  undefined,
  'Straight',
  'Americano',
])

const isMilkDrink = (recipe: unknown) =>
  !drinksWithoutMilk.has((recipe as { drink?: string } | undefined)?.drink)

const grinder = defineType({
  name: 'grinder',
  title: 'Grinder',
  type: 'object',
  fields: [
    defineField({
      name: 'name',
      title: 'Grinder name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'system',
      title: 'Setting system',
      type: 'string',
      options: {
        list: [
          {
            title: 'Manual number and rotations',
            value: 'manual-number-rotations',
          },
          { title: 'Niche setting', value: 'niche-setting' },
          { title: 'Other', value: 'other' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'model', title: 'Model', type: 'string' }),
    defineField({
      name: 'number',
      title: 'Grinder number',
      type: 'number',
      hidden: ({ parent }) =>
        (parent as { system?: string } | undefined)?.system !==
        'manual-number-rotations',
      validation: (Rule) =>
        Rule.min(0).custom((value, context) =>
          (context.parent as { system?: string } | undefined)?.system ===
            'manual-number-rotations' && typeof value !== 'number'
            ? 'A manual recipe needs a grinder number.'
            : true,
        ),
    }),
    defineField({
      name: 'rotations',
      title: 'Rotations',
      type: 'number',
      hidden: ({ parent }) =>
        (parent as { system?: string } | undefined)?.system !==
        'manual-number-rotations',
      validation: (Rule) =>
        Rule.min(0).custom((value, context) =>
          (context.parent as { system?: string } | undefined)?.system ===
            'manual-number-rotations' && typeof value !== 'number'
            ? 'A manual recipe needs rotations.'
            : true,
        ),
    }),
    defineField({
      name: 'setting',
      title: 'Niche setting',
      type: 'number',
      hidden: ({ parent }) =>
        (parent as { system?: string } | undefined)?.system !== 'niche-setting',
      validation: (Rule) =>
        Rule.min(0).custom((value, context) =>
          (context.parent as { system?: string } | undefined)?.system ===
            'niche-setting' && typeof value !== 'number'
            ? 'A Niche recipe needs a setting.'
            : true,
        ),
    }),
  ],
})

const brewRecipe = defineType({
  name: 'brewRecipe',
  title: 'Brew recipe',
  type: 'object',
  fields: [
    defineField({
      name: 'method',
      title: 'Method',
      type: 'string',
      options: {
        list: [
          'Moka Pot',
          'Filter',
          'V60',
          'Espresso',
          'AeroPress',
          'French Press',
          'Other',
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'methodOther',
      title: 'Other method',
      type: 'string',
      hidden: ({ parent }) =>
        (parent as { method?: string } | undefined)?.method !== 'Other',
      validation: (Rule) =>
        Rule.custom((value, context) =>
          (context.parent as { method?: string } | undefined)?.method ===
            'Other' && !value?.trim()
            ? 'Describe the other brew method.'
            : true,
        ),
    }),
    defineField({
      name: 'drink',
      title: 'Drink',
      type: 'string',
      description: 'Straight is coffee served as it comes out of the brewer.',
      options: { list: [...coffeeDrinks] },
    }),
    defineField({
      name: 'drinkOther',
      title: 'Other drink',
      type: 'string',
      hidden: ({ parent }) =>
        (parent as { drink?: string } | undefined)?.drink !== 'Other',
      validation: (Rule) =>
        Rule.custom((value, context) =>
          (context.parent as { drink?: string } | undefined)?.drink ===
            'Other' && !value?.trim()
            ? 'Describe the other drink.'
            : true,
        ),
    }),
    defineField({
      name: 'milk',
      title: 'Milk',
      type: 'string',
      description: 'For example: whole, oat, half and half.',
      hidden: ({ parent }) => !isMilkDrink(parent),
    }),
    defineField({
      name: 'milkGrams',
      title: 'Milk (g)',
      type: 'number',
      hidden: ({ parent }) => !isMilkDrink(parent),
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'additions',
      title: 'Additions',
      type: 'array',
      description: 'Anything else in the cup, for example: 5g maple syrup.',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      validation: (Rule) => Rule.unique(),
    }),
    defineField({ name: 'label', title: 'Recipe label', type: 'string' }),
    defineField({
      name: 'grinder',
      title: 'Grinder',
      type: 'grinder',
      description: 'Leave empty if the grind was not recorded.',
    }),
    defineField({
      name: 'doseGrams',
      title: 'Dose (g)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'waterGrams',
      title: 'Water (g)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'yieldGrams',
      title: 'Yield (g)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'waterTemperatureC',
      title: 'Water temperature (°C)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'brewTimeSeconds',
      title: 'Brew time (seconds)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({ name: 'ratio', title: 'Ratio', type: 'string' }),
    defineField({
      name: 'steps',
      title: 'Steps',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'notes',
      title: 'Practical note',
      type: 'text',
      rows: 3,
    }),
  ],
  validation: (Rule) => Rule.custom((value) => validateBrewRecipe(value)),
  preview: {
    select: {
      title: 'label',
      drink: 'drink',
      method: 'method',
      grinder: 'grinder.name',
    },
    prepare: ({ title, drink, method, grinder: grinderName }) => ({
      title: title || drink || method || 'Brew recipe',
      subtitle: grinderName,
    }),
  },
})

export const roastLevels = [
  'Light',
  'Medium-light',
  'Medium',
  'Medium-dark',
  'Dark',
] as const

export const coffee = defineType({
  name: 'coffee',
  title: 'Coffee',
  type: 'document',
  groups: [
    { name: 'essentials', title: 'Essentials', default: true },
    { name: 'photo', title: 'Photo' },
    { name: 'tasting', title: 'Tasting and recipe' },
    { name: 'optional', title: 'Optional details' },
    { name: 'publication', title: 'Publication' },
  ],
  fieldsets: [
    {
      name: 'optionalDetails',
      title: 'Optional details',
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Coffee name',
      type: 'string',
      group: 'essentials',
      validation: (Rule) => Rule.required(),
    }),
    ...slugFields({ group: 'essentials' }),
    defineField({
      name: 'boughtFrom',
      title: 'Bought from',
      type: 'string',
      group: 'essentials',
      validation: (Rule) =>
        Rule.custom(requiredForRecommendations('Record where it came from.')),
    }),
    defineField({
      name: 'bagSize',
      title: 'Bag size',
      type: 'packageSize',
      group: 'essentials',
      validation: (Rule) =>
        Rule.custom(requiredForRecommendations('Record the bag size.')).custom(
          (value) => {
            const packageValue = value as { unit?: string } | undefined
            return !packageValue ||
              packageValue.unit === 'g' ||
              packageValue.unit === 'oz'
              ? true
              : 'Coffee bags must use g or oz.'
          },
        ),
    }),
    defineField({
      name: 'heroImage',
      title: 'Hero image',
      type: 'imageWithAlt',
      group: 'photo',
      validation: (Rule) =>
        Rule.custom(requiredForRecommendations('Add a hero image.')),
    }),
    defineField({
      name: 'brewRecipes',
      title: 'Brew recipes',
      type: 'array',
      group: 'tasting',
      description: 'Lead with the cup that earned the grade.',
      of: [{ type: 'brewRecipe' }],
      validation: (Rule) =>
        Rule.custom(requiredForRecommendations('Add at least one recipe.')),
    }),
    defineField({
      name: 'grade',
      title: 'Grade',
      type: 'grade',
      group: 'tasting',
    }),
    crownField(),
    defineField({
      name: 'tastingNotes',
      title: 'Tasting notes',
      type: 'array',
      group: 'tasting',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'notes',
      title: 'Longer notes',
      type: 'blockContent',
      group: 'tasting',
      validation: (Rule) =>
        Rule.custom(
          requiredForNonRecommendations(
            'Say why you would not recommend this.',
          ),
        ),
    }),
    defineField({
      name: 'roaster',
      title: 'Roaster',
      type: 'string',
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    defineField({
      name: 'origin',
      title: 'Origin',
      type: 'string',
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    defineField({
      name: 'roastLevel',
      title: 'Roast level',
      type: 'string',
      group: 'optional',
      fieldset: 'optionalDetails',
      options: { list: [...roastLevels] },
    }),
    defineField({
      name: 'process',
      title: 'Process',
      type: 'string',
      group: 'optional',
      fieldset: 'optionalDetails',
      description:
        'As printed on the bag, for example: washed, natural, honey.',
    }),
    defineField({
      name: 'purchaseUrl',
      title: 'Purchase URL',
      type: 'url',
      description:
        "The coffee's product page. The roaster's name on the page links to it, or the site's address when Roaster is blank.",
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    defineField({
      name: 'purchasedAt',
      title: 'Purchased at',
      type: 'date',
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    defineField({
      name: 'price',
      title: 'Price',
      type: 'money',
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    defineField({
      name: 'roastDate',
      title: 'Roast date',
      type: 'date',
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    defineField({
      name: 'publishedAt',
      title: 'Published at',
      type: 'datetime',
      group: 'optional',
      fieldset: 'optionalDetails',
    }),
    recommendationStatusField(),
    orderRankField('coffee'),
  ],
  preview: {
    select: {
      title: 'title',
      roaster: 'roaster',
      grade: 'grade',
      isCrowned: 'isCrowned',
      media: 'heroImage.image',
    },
    prepare: ({ title, roaster, grade, isCrowned, media }) => ({
      title,
      subtitle: [roaster, formatGradeBadge(grade, isCrowned)]
        .filter(Boolean)
        .join(' · '),
      media,
    }),
  },
})

export const coffeeSchemaTypes = [grinder, brewRecipe, coffee]
