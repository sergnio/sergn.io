import AxeBuilder from '@axe-core/playwright'
import type { AxeResults } from 'axe-core'
import { expect, test } from './tracker-stub'

// One representative page per template: home, a collection index, the wings
// ranking, a wing page with others at its place, how wings are ranked, a detail
// page with a hero image, a rich-text-heavy blog post, and the static pages.
const pages = [
  '/',
  '/coffee',
  '/wings',
  '/wings/corner-bar-buffalo',
  '/wings/how-we-rank',
  '/coffee/colombia-perky',
  '/blog/a-table-for-two',
  '/not-found',
]

/**
 * SC 2.5.8 target size is axe's `target-size` rule. Where axe cannot decide a
 * target's size or spacing it marks the result incomplete (needs review)
 * rather than failing it, so those fail here too. None needs review today. If
 * one ever has to be accepted, TESTING.md section VII says to list it here by
 * page and accessible name, with the reason a person accepted it.
 */
const unreviewedTargetSizes = (results: AxeResults) =>
  results.incomplete
    .filter((result) => result.id === 'target-size')
    .flatMap((result) =>
      result.nodes.map(
        (node) => `${node.target.join(' ')}: ${node.failureSummary ?? ''}`,
      ),
    )

test.describe('accessibility', () => {
  for (const viewport of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 1024 },
  ]) {
    for (const path of pages) {
      test(`${path} has no detectable WCAG 2.2 A/AA violations on ${viewport.name}`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport)
        await page.goto(path)
        // axe judges target size only for targets on screen, so the viewport
        // grows to hold the whole page before it runs. Web fonts and growing
        // the viewport can both change the page's height, so it is measured
        // again until the page fits.
        await page.evaluate(() => document.fonts.ready)
        const measure = () =>
          page.evaluate(() => ({
            pageHeight: document.documentElement.scrollHeight,
            viewportHeight: window.innerHeight,
          }))
        let { pageHeight, viewportHeight } = await measure()
        for (let tries = 0; tries < 3 && pageHeight > viewportHeight; tries++) {
          await page.setViewportSize({
            width: viewport.width,
            height: pageHeight,
          })
          ;({ pageHeight, viewportHeight } = await measure())
        }
        expect(pageHeight, 'the whole page fits on screen').toBeLessThanOrEqual(
          viewportHeight,
        )

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()

        expect(results.violations).toEqual([])
        expect(unreviewedTargetSizes(results)).toEqual([])
      })
    }
  }

  test('every page exposes the same landmark and heading skeleton', async ({
    page,
  }) => {
    for (const path of pages) {
      await page.goto(path)

      await expect(page.getByRole('banner')).toBeVisible()
      await expect(page.getByRole('main')).toBeVisible()
      await expect(page.getByRole('contentinfo')).toBeVisible()
      await expect(
        page.getByRole('navigation', { name: 'Primary navigation' }),
      ).toBeVisible()
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    }
  })

  test('skip link is the first tab stop and moves focus into main', async ({
    page,
  }) => {
    await page.goto('/')

    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to content' })
    await expect(skipLink).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#main-content$/)
    await expect(page.getByRole('main')).toBeFocused()
  })
})

// Semantics that axe's WCAG ruleset does not flag but a screen-reader user
// relies on: a card grid announced as a list with a count, an unambiguous
// accessible name on every repeated link, and terse visual meta ("A+")
// that still carries its label when read out of visual context.
test.describe('screen-reader semantics', () => {
  test('collection cards are exposed as a labelled list', async ({ page }) => {
    await page.goto('/blog')

    const list = page.getByRole('list', { name: 'Random thoughts' })
    await expect(list).toBeVisible()
    await expect(list.getByRole('listitem')).toHaveCount(2)
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'Small rituals, better cups',
      }),
    ).toBeVisible()
  })

  // A ranking says where each entry places. The badge that carries that for
  // sighted readers is decorative, so the position has to reach assistive
  // technology from the list itself - one ordered list spanning the podium
  // cards and the rows below them, not two lists that restart the count.
  test('a ranking is one ordered list, labelled as ranked', async ({
    page,
  }) => {
    await page.goto('/coffee')

    const list = page.getByRole('list', {
      name: 'Coffee, ranked best to worst',
      exact: true,
    })
    await expect(list).toBeVisible()
    // Safari strips list semantics from a list styled `list-style: none`,
    // which would take the only rank a screen reader gets with it.
    await expect(list).toHaveAttribute('role', 'list')
    await expect(list.getByRole('listitem')).toHaveCount(3)
    await expect(
      page.getByRole('list', { name: /ranked best to worst/ }),
    ).toHaveCount(1)

    // Sighted readers see a rank badge on every entry, but it is hidden from
    // the accessible tree, so the only rank an assistive technology hears is
    // the list position.
    await expect(list.getByText(/^#\d+$/)).toHaveText(['#1', '#2', '#3'])
    expect(await list.ariaSnapshot()).not.toMatch(/#\d/)
  })

  test('non-recommendations retain labelled list semantics', async ({
    page,
  }) => {
    await page.goto('/syrup')

    const list = page.getByRole('list', {
      name: 'Maple syrup, not recommended',
      exact: true,
    })
    await expect(list).toHaveAttribute('role', 'list')
    await expect(list.getByRole('listitem')).toHaveCount(2)
  })
})

/*
 * WCAG 2.2 success criteria axe has no concept of: reflow and text resizing.
 * The axe pass above is green on pages that fail both, so these check the
 * rendered geometry instead. TESTING.md section VII wants visual snapshots
 * for them; they move once #35 lands snapshot baselines (#147).
 */
test.describe('WCAG 2.2 geometry', () => {
  /**
   * SC 1.4.10 Reflow: 320 CSS px wide with no horizontal scrolling. Checking
   * the document's scroll width alone misses an element that overflows into a
   * clipped ancestor, so every rendered box is checked against the viewport
   * too. Fixed-position chrome is exempt because it does not scroll.
   */
  test('nothing overflows horizontally at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })

    for (const path of pages) {
      await page.goto(path)

      const result = await page.evaluate(() => {
        const overflowing = [
          ...document.querySelectorAll<HTMLElement>('body *'),
        ].filter((element) => {
          const box = element.getBoundingClientRect()
          if (box.width === 0) return false
          const style = getComputedStyle(element)
          if (style.position === 'fixed' || style.visibility === 'hidden') {
            return false
          }
          return box.right > window.innerWidth + 1 || box.left < -1
        })

        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          overflowing: overflowing.map(
            (element) =>
              `${element.tagName.toLowerCase()}.${element.className || '(none)'}`,
          ),
        }
      })

      expect(result.overflowing, path).toEqual([])
      expect(result.scrollWidth, path).toBeLessThanOrEqual(result.clientWidth)
    }
  })

  /**
   * SC 1.4.4 Resize Text: doubling the root font size must not lose content or
   * force horizontal scrolling. This is the text-only case, which is stricter
   * than page zoom and is what the site's rem-based type scale has to survive.
   */
  test('doubling the root font size loses no content', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1024 })

    for (const path of pages) {
      await page.goto(path)
      await page.addStyleTag({ content: 'html { font-size: 32px !important }' })

      const result = await page.evaluate(() => ({
        rootFontSize: getComputedStyle(document.documentElement).fontSize,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))

      expect(result.rootFontSize, path).toBe('32px')
      expect(result.scrollWidth, path).toBeLessThanOrEqual(result.clientWidth)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('navigation').first()).toBeVisible()
    }
  })
})
