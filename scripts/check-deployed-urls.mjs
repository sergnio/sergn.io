// Usage: npm run check:deploy -- <deploy URL> [/old-url=/new-url ...]
// Run it against the Netlify deploy preview before merging a change to how
// pages are written or routed. Every merge to main deploys.
import { checkDeployedUrls } from './deployed-urls.mjs'

const [base, ...pairs] = process.argv.slice(2)
if (!base) {
  console.error(
    'Usage: npm run check:deploy -- <deploy URL> [/old-url=/new-url ...]',
  )
  process.exit(2)
}

const moved = pairs.map((pair) => pair.split('='))
const results = await checkDeployedUrls({ base, moved })

for (const { path, expected, actual, ok, skipped } of results) {
  const label = skipped ? 'skip' : ok ? 'ok  ' : 'FAIL'
  console.log(
    `${label} ${path}: ${actual}${ok ? '' : ` (expected ${expected})`}`,
  )
}

if (results.some((result) => !result.ok)) process.exit(1)
