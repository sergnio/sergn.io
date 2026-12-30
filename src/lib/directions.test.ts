import { describe, expect, it } from 'vitest'
import { directionsUrl, fullAddress } from './directions'

const steveOs = {
  address: '4900 W Broadway Ave',
  city: 'Crystal',
  state: 'MN',
  zip: '55429',
}

describe('fullAddress', () => {
  it('writes street, city, state, and ZIP the way a letter does', () => {
    expect(fullAddress(steveOs)).toBe('4900 W Broadway Ave, Crystal, MN 55429')
  })

  it('leaves out a state or ZIP the location has not recorded yet', () => {
    expect(fullAddress({ ...steveOs, state: undefined, zip: undefined })).toBe(
      '4900 W Broadway Ave, Crystal',
    )
    expect(fullAddress({ ...steveOs, zip: '' })).toBe(
      '4900 W Broadway Ave, Crystal, MN',
    )
  })
})

describe('directionsUrl', () => {
  it('sends the full address to OpenStreetMap directions as the destination', () => {
    expect(directionsUrl(steveOs)).toBe(
      'https://www.openstreetmap.org/directions?to=4900%20W%20Broadway%20Ave%2C%20Crystal%2C%20MN%2055429',
    )
  })

  it('drops a suite, which OpenStreetMap cannot find', () => {
    expect(
      directionsUrl({
        address: '525 Blake Rd N, Suite 102',
        city: 'Hopkins',
        state: 'MN',
        zip: '55343',
      }),
    ).toBe(
      'https://www.openstreetmap.org/directions?to=525%20Blake%20Rd%20N%2C%20Hopkins%2C%20MN%2055343',
    )
  })

  it('keeps a street that only looks like a unit', () => {
    expect(directionsUrl({ address: '12 Suiter Way', city: 'Crystal' })).toBe(
      'https://www.openstreetmap.org/directions?to=12%20Suiter%20Way%2C%20Crystal',
    )
  })

  it('keeps a street whose number reads like a unit', () => {
    expect(
      directionsUrl({ address: '#2 Market Square', city: 'Crystal' }),
    ).toBe(
      'https://www.openstreetmap.org/directions?to=%232%20Market%20Square%2C%20Crystal',
    )
  })

  it('sends the five-digit ZIP of a ZIP+4, the form OpenStreetMap stores', () => {
    expect(directionsUrl({ ...steveOs, zip: '55429-1234' })).toBe(
      'https://www.openstreetmap.org/directions?to=4900%20W%20Broadway%20Ave%2C%20Crystal%2C%20MN%2055429',
    )
  })

  it('has nothing to send for a place with no street address', () => {
    expect(directionsUrl({ ...steveOs, address: '' })).toBeUndefined()
  })
})
