/** The parts of a location's address, every one but the city optional. */
export type PostalAddress = {
  address?: string | null
  city: string
  state?: string | null
  zip?: string | null
}

/** "4900 W Broadway Ave, Crystal, MN 55429", skipping any part not recorded. */
export const fullAddress = ({ address, city, state, zip }: PostalAddress) =>
  [address, city, [state, zip].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')

// OpenStreetMap finds "525 Blake Rd N" but nothing at all for
// "525 Blake Rd N, Suite 102", so a unit never reaches the query.
const unitPart = /^(suite|ste\.?|unit|apt\.?|#)(\s|\d|$)/i

/**
 * OpenStreetMap directions to the place, by address alone: adding the
 * restaurant's name makes OpenStreetMap find nothing. Undefined when there is
 * no street address to route to.
 */
export const directionsUrl = (place: PostalAddress) => {
  const street = place.address
    ?.split(',')
    .map((part) => part.trim())
    // The first part is the street itself, even when it reads "#2 Market Sq".
    .filter((part, index) => part && (index === 0 || !unitPart.test(part)))
    .join(', ')
  if (!street) return undefined
  // The page can print a ZIP+4, but OpenStreetMap stores five digits.
  const to = fullAddress({
    ...place,
    address: street,
    zip: place.zip?.slice(0, 5),
  })
  return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(to)}`
}
