import { awaitHydration } from './hydration'
import { expect, test } from './tracker-stub'

// Regression for #137: the wait specs use before clicking returned as soon as
// the router existed, while React was still waiting on the page's route code.
// A click in that gap hit static markup and was lost. Holding the route code
// back makes that gap as wide as the test needs, instead of a rare race.
test('the hydration wait holds until a click would reach the page', async ({
  page,
}) => {
  let releaseRouteCode = () => {}
  const routeCodeHeld = new Promise<void>((resolve) => {
    releaseRouteCode = resolve
  })
  await page.route('**/assets/_slug-*.js', async (route) => {
    await routeCodeHeld
    await route.continue()
  })

  await page.setViewportSize({ width: 480, height: 900 })
  // The held code also holds the load event, so wait only for the markup.
  await page.goto('/coffee/colombia-perky', { waitUntil: 'domcontentloaded' })
  let hydrated = false
  const hydration = awaitHydration(page).then(() => {
    hydrated = true
  })

  // The router now exists, the old and too early signal, but the route code
  // has not arrived, so React has not taken over the markup yet.
  await page.waitForFunction(() => '__TSR_ROUTER__' in window)
  const menuButton = page.getByRole('button', { name: 'Menu' })
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  expect(hydrated, 'the wait returned before hydration').toBe(false)

  releaseRouteCode()
  await hydration
  await menuButton.click()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
})
