import { describe, expect, it } from 'vitest'
import {
  formatBrewSettings,
  formatCupContents,
  formatGrade,
  formatSpokenGrade,
  formatGrinder,
  formatMoney,
  formatPackageSize,
  formatVisits,
} from './formatters'

describe('content formatters', () => {
  it('formats integer cents without floating point artifacts', () => {
    expect(formatMoney({ amountCents: 1543, currency: 'USD' })).toBe('$15.43')
  })

  it('counts an unrecorded visit count as one visit', () => {
    expect(formatVisits(undefined)).toBe('1 visit')
    expect(formatVisits(null)).toBe('1 visit')
    expect(formatVisits(1)).toBe('1 visit')
    expect(formatVisits(4)).toBe('4 visits')
  })

  it('formats coffee bag weights', () => {
    expect(formatPackageSize({ amount: 250, unit: 'g' })).toBe('250 g')
  })

  it('keeps legacy manual grinder number and rotations visible', () => {
    expect(
      formatGrinder({
        _key: 'manual',
        method: 'Moka Pot',
        grinder: {
          name: 'Manual grinder',
          system: 'manual-number-rotations',
          number: 4,
          rotations: 1,
        },
      }),
    ).toBe('Manual grinder: number 4, 1 rotation')
  })

  it('formats optional recipe settings together', () => {
    expect(
      formatBrewSettings({
        _key: 'filter',
        method: 'Filter',
        grinder: { name: 'Niche', system: 'niche-setting', setting: 22 },
        doseGrams: 18,
        waterTemperatureC: 93,
        brewTimeSeconds: 180,
      }),
    ).toBe('18g dose · 93°C · 180 sec')
  })

  it('lists additions without inventing milk', () => {
    expect(
      formatCupContents({
        _key: 'americano',
        method: 'Espresso',
        drink: 'Americano',
        additions: ['Splash of maple syrup'],
        grinder: { name: 'Niche', system: 'niche-setting', setting: 12 },
      }),
    ).toBe('Splash of maple syrup')
  })
})

describe('grades', () => {
  it('prints the letter an uncrowned entry earned', () => {
    expect(formatGrade('A-')).toBe('A-')
  })

  it('shows the crown alone, because it can only ever hide an S+', () => {
    expect(formatGrade('S+', true)).toBe('👑')
  })

  it('has nothing to print for an ungraded entry', () => {
    expect(formatGrade(undefined)).toBeUndefined()
  })

  it('prints nothing for a value that is not a grade', () => {
    expect(formatGrade('Amber, Rich Taste' as never)).toBeUndefined()
  })

  it('reads the crown aloud as the S+ it stands for', () => {
    expect(formatSpokenGrade('S+', true)).toBe('S+, the crown pick')
  })

  it('reads an uncrowned grade as its letter', () => {
    expect(formatSpokenGrade('S+')).toBe('S+')
    expect(formatSpokenGrade(undefined)).toBeUndefined()
  })
})
