import type { PostalAddress } from '#/lib/directions'
import { directionsUrl, fullAddress } from '#/lib/directions'

/**
 * A location's full address, linked to OpenStreetMap directions in a new tab.
 * Any collection that shows a location renders this, so each gets the link. A
 * place without a street address shows only its city.
 */
export const PlaceAddress = ({ place }: { place: PostalAddress }) => {
  const href = directionsUrl(place)
  if (!href) return <>{place.city}</>
  return (
    <a
      className="wing-hero__address"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {fullAddress(place)}{' '}
      <span className="visually-hidden">(opens directions in a new tab)</span>
    </a>
  )
}
