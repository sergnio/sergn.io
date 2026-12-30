export type PostalCode = { state: string; zip: string }

export type StoredLocation = {
  _id: string
  _rev: string
  name?: string | null
  state?: string | null
  zip?: string | null
}

export type PostalCodePlan = {
  sets: Array<{ _id: string; _rev: string; set: Partial<PostalCode> }>
  problems: string[]
}

/**
 * Decides which locations get a state and ZIP. A value already on a location
 * wins, so rerunning never undoes an editor's fix, and one location with no
 * known values refuses the whole run.
 */
export const planPostalCodes = (
  locations: StoredLocation[],
  postalCodes: Partial<Record<string, PostalCode>>,
): PostalCodePlan => {
  const sets: PostalCodePlan['sets'] = []
  const problems: string[] = []

  for (const location of locations) {
    const set: Partial<PostalCode> = {}
    if (!location.state?.trim()) set.state = postalCodes[location._id]?.state
    if (!location.zip?.trim()) set.zip = postalCodes[location._id]?.zip
    if (!Object.keys(set).length) continue

    if (Object.values(set).some((value) => !value)) {
      problems.push(
        `${location._id} (${location.name}) has no state and ZIP - add them to postalCodes`,
      )
      continue
    }
    sets.push({ _id: location._id, _rev: location._rev, set })
  }

  return problems.length ? { sets: [], problems } : { sets, problems }
}
