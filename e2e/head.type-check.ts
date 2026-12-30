import type { Page } from '@playwright/test'
import { headTag } from './head'

/**
 * Never run. `npm run typecheck` fails if `headTag` starts accepting a
 * locator a person reads, which `playwright/no-raw-locators` cannot see.
 */
export const headTagRejectsPageLocators = (page: Page) => {
  // @ts-expect-error A class selector is not a head tag.
  headTag(page, '.wing-top', {})
  // @ts-expect-error Only <meta> and <link> are machine-read head tags.
  headTag(page, 'div', { name: 'description' })
  // @ts-expect-error A class is not an attribute crawlers read.
  headTag(page, 'meta', { class: 'wing-top' })
  // @ts-expect-error The tag and its attributes are separate arguments.
  headTag(page, 'meta[name="description"]', {})
}
