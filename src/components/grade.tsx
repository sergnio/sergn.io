import type { ReactNode } from 'react'
import type { Grade } from '#/lib/content-types'
import { grades } from '#/lib/content-types'

/** Keeps the letter machine readable where a crown stands in for it. */
export const GradeValue = ({
  children,
  grade,
}: {
  children: ReactNode
  grade: Grade
}) => {
  return <data value={grade}>{children}</data>
}

/** The whole ladder, so a reader can tell what any one letter is worth. */
export const gradeScaleText = `Grades, best to worst: ${grades.join(', ')}.`

/** Explains the crown only where one stands in for the letter. */
export const GradeScale = ({ crowned = false }: { crowned?: boolean }) => {
  return (
    <p className="grade-scale">
      {crowned
        ? `${gradeScaleText} The crown marks the one ${grades[0]} picked as the best in its category.`
        : gradeScaleText}
    </p>
  )
}
