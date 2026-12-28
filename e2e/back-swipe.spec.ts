import type { Page } from '@playwright/test'
import { awaitClientRouter } from './client-router'
import { expect, test } from './tracker-stub'

const lists = [
  { path: '/wings', item: 'Downtown Arena' },
  { path: '/coffee', item: 'Grocery Store House Blend' },
  { path: '/syrup', item: 'Hamel' },
  { path: '/reubens', item: 'Pub Grill Reuben' },
  { path: '/na-beers', item: 'Flat Tonic Brew' },
]

test.use({ viewport: { width: 390, height: 844 } })

test.beforeEach(async ({ page }) => {
  await page.route('https://images.unsplash.com/**', (route) =>
    route.fulfill({
      path: 'public/icon-192.png',
      headers: { 'cache-control': 'public, max-age=31536000' },
    }),
  )
})

// Card photos sit in a link hidden from screen readers.
const listPhotos = (page: Page) =>
  page.getByRole('main').getByRole('img', { includeHidden: true })

// Whether a photo draws with its page is only readable from this attribute.
const photoDecoding = (page: Page) =>
  listPhotos(page).evaluateAll((images) => [
    ...new Set(
      images
        .filter((image) => image instanceof HTMLImageElement)
        .map((image) => image.decoding),
    ),
  ])

test('Safari may show its picture of the last page during a back swipe', async ({
  page,
}) => {
  await page.goto('/wings')
  await awaitClientRouter(page)
  // Safari reads this browser setting itself, so it is the requirement.
  const restoration = () => page.evaluate(() => history.scrollRestoration)
  expect(await restoration()).toBe('auto')

  await page.getByRole('link', { name: 'Downtown Arena' }).click()
  await expect(page).not.toHaveURL(/\/wings$/)
  expect(await restoration()).toBe('auto')

  // Changing it even briefly during Back blanks the next swipe.
  await page.evaluate(() => {
    window.addEventListener('popstate', () => {
      document.documentElement.dataset.duringBack = history.scrollRestoration
    })
  })
  await page.goBack()
  await expect(page).toHaveURL(/\/wings$/)
  expect(
    await page.evaluate(() => document.documentElement.dataset.duringBack),
  ).toBe('auto')
})

for (const { path, item } of lists) {
  test(`Back to ${path} redraws from memory with its photos ready`, async ({
    page,
  }) => {
    const dataRequests: string[] = []
    page.on('request', (request) => {
      if (/staticServerFnCache/.test(request.url()))
        dataRequests.push(request.url())
    })
    await page.goto(path)
    await awaitClientRouter(page)
    expect(await photoDecoding(page)).toEqual(['async'])

    await page.getByRole('link', { name: item, exact: true }).click()
    await expect(page).not.toHaveURL(new RegExp(`${path}$`))
    await page.waitForLoadState('networkidle')
    expect(dataRequests).not.toEqual([])

    dataRequests.length = 0
    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(
      page.getByRole('link', { name: item, exact: true }),
    ).toBeVisible()
    expect(await photoDecoding(page)).toEqual(['sync'])
    await page.waitForLoadState('networkidle')
    expect(dataRequests).toEqual([])
  })
}
