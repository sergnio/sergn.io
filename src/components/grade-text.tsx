import type { Grade } from '#/lib/content-types'
import { formatGrade, formatSpokenGrade } from '#/lib/formatters'

/** A grade as printed, with a symbol like the crown read out in words. */
export const GradeText = ({
  grade,
  isCrowned,
}: {
  grade?: Grade
  isCrowned?: boolean
}) => {
  const shown = formatGrade(grade, isCrowned)
  const spoken = formatSpokenGrade(grade, isCrowned)
  if (shown === spoken) return <>{shown}</>

  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="visually-hidden">{spoken}</span>
    </>
  )
}
