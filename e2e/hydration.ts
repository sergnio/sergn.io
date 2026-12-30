import type { Page } from '@playwright/test'

/**
 * Resolves once React has hydrated the page, the point it stops being static
 * markup and starts handling clicks itself. The root layout marks the document
 * from an effect, which runs only after hydration. The client router existing
 * is too early: it is built before React has the route code it hydrates with,
 * and a click in that gap is lost (#137).
 */
export const awaitHydration = async (page: Page) => {
  await page.waitForFunction(
    () => document.documentElement.dataset.hydrated === 'true',
  )
}
