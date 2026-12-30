import type { BrewRecipe, Grade, Money } from './content-types'
import { isGrade } from './content-types'

export const formatMoney = (money?: Money) => {
  if (!money) return undefined

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: money.currency,
  }).format(money.amountCents / 100)
}

export const formatPackageSize = (size?: { amount: number; unit: string }) => {
  if (!size) return undefined
  return `${formatNumber(size.amount)} ${size.unit}`
}

/**
 * Syrup is sold in bottles from 250ml to 3L, so the sticker price says more
 * about the bottle than the syrup. Price per liter is what compares them.
 */
export const formatPricePerLiter = (price?: Money, liters?: number) => {
  if (!price || !liters) return undefined
  return `${formatMoney({ ...price, amountCents: price.amountCents / liters })} / L`
}

/**
 * The crown stands in for the grade rather than decorating it. Only an S+
 * can be crowned, so the letter it hides is always the same one and printing
 * both would say the same thing twice.
 */
export const formatGrade = (grade?: Grade, isCrowned?: boolean) => {
  if (isCrowned) return '👑'
  return isGrade(grade) ? grade : undefined
}

/** The grade in words, since a screen reader says only "crown" for the emoji. */
export const formatSpokenGrade = (grade?: Grade, isCrowned?: boolean) => {
  if (isCrowned)
    return isGrade(grade) ? `${grade}, the crown pick` : 'The crown pick'
  return formatGrade(grade)
}

export const formatDate = (date?: string) => {
  if (!date) return undefined

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(date))
}

/** A review with no recorded count stands for a single visit. */
export const formatVisits = (visitCount?: number | null) => {
  const visits = visitCount ?? 1
  return visits === 1 ? '1 visit' : `${visits} visits`
}

export const formatAbv = (abv?: number, note?: string) => {
  if (note) return note
  if (abv === undefined) return undefined
  return `${formatNumber(abv)}% ABV`
}

/**
 * The method a recipe is actually brewed with. The Studio's method list ends
 * in "Other", which is a placeholder for the free-text methodOther beside it,
 * so printing method alone would show a literal "Other" on the page.
 */
export const formatMethod = (recipe: BrewRecipe) => {
  if (recipe.method === 'Other')
    return (recipe.methodOther ?? '').trim() || recipe.method
  return recipe.method
}

export const formatDrink = (recipe: BrewRecipe) => {
  if (recipe.drink === 'Other')
    return (recipe.drinkOther ?? '').trim() || undefined
  return recipe.drink
}

export const formatCupContents = (recipe: BrewRecipe) => {
  const milk = [
    recipe.milkGrams && `${formatNumber(recipe.milkGrams)}g`,
    recipe.milk,
  ]
    .filter(Boolean)
    .join(' ')
  const contents = [milk && `${milk} milk`, ...(recipe.additions ?? [])]
  return contents.filter(Boolean).join(' · ')
}

export const formatList = (values?: string[]) => {
  if (!values?.length) return undefined
  return values.join(', ')
}

export const formatLocation = (location?: {
  city?: string
  address?: string
}) => {
  const parts = [location?.address, location?.city].filter(Boolean)
  return parts.length ? parts.join(', ') : undefined
}

export const formatGrinder = (recipe: BrewRecipe) => {
  const { grinder } = recipe
  if (!grinder) return undefined
  const model = grinder.model ? ` (${grinder.model})` : ''

  switch (grinder.system) {
    case 'manual-number-rotations':
      return `${grinder.name}${model}: number ${formatNumber(grinder.number ?? 0)}, ${formatNumber(grinder.rotations ?? 0)} rotation${grinder.rotations === 1 ? '' : 's'}`
    case 'niche-setting':
      return `${grinder.name}${model}: setting ${formatNumber(grinder.setting ?? 0)}`
    default:
      return `${grinder.name}${model}${recipe.notes ? `: ${recipe.notes}` : ''}`
  }
}

export const formatBrewSettings = (recipe: BrewRecipe) => {
  const settings = [
    recipe.doseGrams && `${formatNumber(recipe.doseGrams)}g dose`,
    recipe.waterGrams && `${formatNumber(recipe.waterGrams)}g water`,
    recipe.yieldGrams && `${formatNumber(recipe.yieldGrams)}g yield`,
    recipe.waterTemperatureC && `${formatNumber(recipe.waterTemperatureC)}°C`,
    recipe.brewTimeSeconds && `${formatNumber(recipe.brewTimeSeconds)} sec`,
    recipe.ratio,
  ].filter(Boolean)

  return settings.join(' · ')
}

const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)
