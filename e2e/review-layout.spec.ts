import type { Locator, Page } from '@playwright/test'
import { expect, test } from './tracker-stub'

const bounds = async (locator: Locator) => {
  await expect(locator).toBeVisible()
  return locator.evaluate((element) => {
    const { top, right, bottom, left, width } = element.getBoundingClientRect()
    return { top, right, bottom, left, width }
  })
}

/**
 * The review's opening lines (label, title, and date). Nothing a person reads
 * names them as one block, so a test id finds the reading column they fill.
 */
const reviewHeading = (page: Page) => bounds(page.getByTestId('detail-opening'))

const reviews = [
  '/coffee/colombia-perky',
  '/na-beers/bright-lager',
  '/reubens/the-rye-house-reuben',
  '/syrup/sweet-ontario',
]

for (const path of reviews) {
  test(`${path} leads with the review and photo, with facts below both`, async ({
    page,
  }) => {
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)

      const heading = await reviewHeading(page)
      const image = await bounds(page.getByRole('figure'))
      const notes = await bounds(page.getByRole('region', { name: 'Notes' }))
      const details = page.getByRole('region', { name: 'Details' })
      const term = await bounds(details.getByRole('term').first())
      const definition = await bounds(details.getByRole('definition').first())
      // The title's size is the requirement itself, so it is read directly.
      const titleSize = await page
        .getByRole('heading', { level: 1 })
        .evaluate((element) => parseFloat(getComputedStyle(element).fontSize))

      expect(titleSize).toBeLessThanOrEqual(48)
      expect(notes.top).toBeGreaterThan(heading.bottom)
      expect(term.top).toBeGreaterThan(Math.max(notes.bottom, image.bottom))
      expect(term.left).toBe(heading.left)

      if (width >= 896) {
        expect(heading.top).toBe(image.top)
        expect(notes.left).toBe(heading.left)
        expect(notes.right).toBeLessThan(image.left)
        expect(notes.top - heading.bottom).toBeLessThanOrEqual(32)
        expect(definition.right).toBe(image.right)
      } else {
        expect(image.top).toBeGreaterThan(heading.bottom)
        expect(notes.top).toBeGreaterThan(image.bottom)
        expect(image.left).toBe(heading.left)
      }
    }
  })
}

test('a review without a hero keeps a single reading column above the facts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/coffee/ethiopia-direct-trade')
  await page.evaluate(() => document.fonts.ready)

  await expect(page.getByRole('figure')).toHaveCount(0)
  const heading = await reviewHeading(page)
  const notes = await bounds(page.getByRole('region', { name: 'Notes' }))
  const facts = await bounds(page.getByRole('region', { name: 'Details' }))

  expect(notes.top).toBeGreaterThan(heading.bottom)
  expect(notes.left).toBe(heading.left)
  expect(notes.width).toBe(heading.width)
  expect(notes.width).toBeLessThanOrEqual(768)
  expect(facts.top).toBeGreaterThan(notes.bottom)
})

/** The wing page's own photo, as opposed to the ones inside its notes. */
const heroPhoto = (page: Page) =>
  page.getByRole('figure').filter({
    has: page.getByRole('img', { name: 'A plate of sauced chicken wings' }),
  })

test('a wing page puts its photo beside the text on desktop and above the name on mobile', async ({
  page,
}) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/wings/neighborhood-buffalo')
    await page.evaluate(() => document.fonts.ready)

    const crumbs = await bounds(
      page.getByRole('navigation', { name: 'Breadcrumb' }),
    )
    const title = await bounds(page.getByRole('heading', { level: 1 }))
    const photo = await bounds(heroPhoto(page))

    if (width >= 896) {
      expect(photo.top).toBe(title.top)
      expect(photo.left).toBeGreaterThan(title.right)
    } else {
      expect(photo.top).toBeGreaterThan(crumbs.bottom)
      expect(title.top).toBeGreaterThan(photo.bottom)
    }
  }
})

test('embedded review images stay inside the wing text column', async ({
  page,
}) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/wings/neighborhood-buffalo')
    await page.evaluate(() => document.fonts.ready)

    const notesRegion = page.getByRole('region', { name: 'Notes' })
    const notes = await bounds(notesRegion)
    const photo = await bounds(heroPhoto(page))
    const figures = notesRegion.getByRole('figure')
    expect(await figures.count()).toBeGreaterThan(0)
    for (const figure of await figures.all()) {
      const image = await bounds(figure)
      expect(image.left).toBe(notes.left)
      expect(image.right).toBeLessThanOrEqual(notes.right)
      if (width >= 896) expect(image.right).toBeLessThan(photo.left)
      else expect(image.right).toBeLessThanOrEqual(width - 16)
    }
  }
})

test('a wing page shows the whole photo, never cropped', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/wings/neighborhood-buffalo')

  const image = heroPhoto(page).getByRole('img')
  await expect(image).toHaveJSProperty('complete', true)
  const ratios = await image.evaluate((element: HTMLImageElement) => ({
    shown: element.clientWidth / element.clientHeight,
    natural: element.naturalWidth / element.naturalHeight,
  }))
  expect(ratios.shown).toBeCloseTo(ratios.natural, 1)
})

test('a podium wing with no photo keeps the same 4:3 slot as one with a photo', async ({
  page,
}) => {
  const headingOffset = async (place: string) => {
    const card = page.getByRole('article').filter({
      has: page.getByRole('link', { name: place }),
    })
    const article = await bounds(card)
    const heading = await bounds(card.getByRole('heading'))
    return { offset: heading.top - article.top, width: article.width }
  }

  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/wings')
    await page.evaluate(() => document.fonts.ready)

    const withPhoto = await headingOffset('Eastside Smokehouse')
    const withoutPhoto = await headingOffset('The Corner Bar')
    expect(withoutPhoto.width).toBe(withPhoto.width)
    expect(withoutPhoto.offset).toBeCloseTo(withPhoto.offset, 0)
  }
})
