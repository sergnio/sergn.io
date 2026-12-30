import { test as base, expect } from '@playwright/test'

export const trackerScript = 'https://gc.zgo.at/count.js'
export const fixturePhotos = 'https://images.unsplash.com/**'

/**
 * Stands in for every fixture photo. It is 1200 x 900, the size the fixtures
 * declare, so a photo lays out as the real one would. It carries rows of noise
 * because Chrome does not count a low-detail image, or one drawn larger than
 * its pixels, as the Largest Contentful Paint, which performance.spec.ts checks.
 */
const fixturePhoto = 'e2e/fixtures/photo.png'

/**
 * Every page ships the GoatCounter tracker and the fixtures point their photos
 * at Unsplash, so without this each page load in the suite fetches third-party
 * files for real: dozens of external requests per run, whose latency lands
 * inside the load-state waits the specs depend on. Serving both locally keeps
 * the suite off the network (TESTING.md IX).
 *
 * Anything else headed off the preview server is refused, and the test that
 * sent it fails. A test that needs another host stubs it with its own
 * `route`, which takes precedence over these.
 */
export const test = base.extend<{ stubThirdParties: void }>({
  stubThirdParties: [
    async ({ context, baseURL }, use) => {
      const local = new URL(baseURL ?? 'http://127.0.0.1:4173').origin
      const reached: string[] = []

      await context.route(
        (url) => url.protocol.startsWith('http') && url.origin !== local,
        (route) => {
          reached.push(route.request().url())
          return route.abort('blockedbyclient')
        },
      )
      await context.route(trackerScript, (route) =>
        route.fulfill({
          status: 200,
          contentType: 'text/javascript',
          body: '',
        }),
      )
      await context.route(fixturePhotos, (route) =>
        route.fulfill({
          path: fixturePhoto,
          headers: { 'cache-control': 'public, max-age=31536000' },
        }),
      )

      await use()

      expect(reached, 'requests to a live third party').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
