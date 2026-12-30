import starsByGrade from '../src/lib/grade-stars.json' with { type: 'json' }

/** Fails unless a Review's rating is exactly what its displayed grade is worth. */
export const assertRatingMatchesGrade = ({ rating, grade, ladder, page }) => {
  ladder.slice(1).forEach((lower, index) => {
    const higher = ladder[index]
    if (!(starsByGrade[higher] > starsByGrade[lower])) {
      throw new Error(
        `Prerendered ${page} prints ${higher} above ${lower}, but they earn ${starsByGrade[higher]} and ${starsByGrade[lower]} stars.`,
      )
    }
  })

  const expected = {
    ratingValue: starsByGrade[grade],
    bestRating: starsByGrade[ladder[0]],
    worstRating: starsByGrade[ladder.at(-1)],
  }
  for (const [field, stars] of Object.entries(expected)) {
    if (rating?.[field] !== stars) {
      throw new Error(
        `Prerendered ${page} shows grade ${grade}, so its ${field} must be ${stars}, not ${rating?.[field]}.`,
      )
    }
  }
}
