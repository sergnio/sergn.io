import type { ReactNode } from 'react'
import type { Grade } from '#/lib/content-types'
import { grades } from '#/lib/content-types'

/**
 * A review's own grade, wrapped so its letter is machine readable even when
 * what the reader sees is a crown or a stamp. The build reads `value` back out
 * of each prerendered detail page and checks the Review markup against it, so
 * the stars a crawler is handed always describe the grade on the page.
 */
export function GradeValue({
  children,
  grade,
}: {
  children: ReactNode
  grade: Grade
}) {
  return <data value={grade}>{children}</data>
}

/** The whole ladder, so a reader can tell what any one letter is worth. */
export const gradeScaleText = `Grades, best to worst: ${grades.join(', ')}.`

/**
 * The scale a grade sits on, printed beside it. "Grade: B" means nothing to a
 * reader, or to an answer engine quoting the page, who cannot see where B
 * falls. The crown sentence appears only where a crown stands in for the
 * letter, so the page explains every mark it shows.
 */
export function GradeScale({ crowned = false }: { crowned?: boolean }) {
  return (
    <p className="grade-scale">
      {crowned
        ? `${gradeScaleText} The crown marks the one ${grades[0]} picked as the best in its category.`
        : gradeScaleText}
    </p>
  )
}
