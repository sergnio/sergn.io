/** Text as a browser prints it, without the spaces it collapses. */
const printed = (text) => text?.replace(/\s+/g, ' ').trim()

/** A dish page's rating belongs to the dish in its heading, not the place. */
export const assertReviewRatesShownDish = ({ review, document, page }) => {
  const { itemReviewed } = review
  const dish = printed(document.querySelector('h1')?.textContent)
  const restaurant = printed(
    document.querySelector('[data-restaurant]')?.textContent,
  )
  const claimed = printed(itemReviewed?.offers?.offeredBy?.name)
  if (claimed !== restaurant) {
    throw new Error(
      `Prerendered ${page} shows ${restaurant ?? 'no restaurant'}, but its Review says ${claimed ?? 'no restaurant'} serves the dish.`,
    )
  }
  const expectedName = restaurant ? `${dish} at ${restaurant}` : dish
  if (
    itemReviewed?.['@type'] !== 'MenuItem' ||
    !dish ||
    printed(itemReviewed.name) !== expectedName
  ) {
    throw new Error(
      `Prerendered ${page} must assign its Review rating to the dish in its heading, "${expectedName}", not "${itemReviewed?.name}".`,
    )
  }
}
