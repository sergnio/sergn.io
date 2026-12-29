import type { Locator } from '@playwright/test'
import { expect, test } from './tracker-stub'

/**
 * The "3 of 4" a screen reader says on a list item. ARIA snapshots leave out
 * list positions, so read aria-posinset/setsize and fall back to DOM order.
 */
const announcedPositions = async (list: Locator) => {
  const items = await list.getByRole('listitem').all()
  return Promise.all(
    items.map(async (item, index) => {
      const name = await item.getByRole('heading').innerText()
      const position = (await item.getAttribute('aria-posinset')) ?? index + 1
      const size = (await item.getAttribute('aria-setsize')) ?? items.length
      return `${name}: ${position} of ${size}`
    }),
  )
}

test.describe('what screen readers announce', () => {
  test.describe('/wings', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/wings')
    })

    test('each wing is announced at its rank, even when the podium spans two tiers', async ({
      page,
    }) => {
      const tier = (letter: string) =>
        page.getByRole('region', { name: `Grade ${letter}` }).getByRole('list')

      expect([
        ...(await announcedPositions(tier('A'))),
        ...(await announcedPositions(tier('B'))),
        ...(await announcedPositions(tier('C'))),
      ]).toEqual([
        'Neighborhood Tavern: 1 of 4',
        'Eastside Smokehouse: 2 of 4',
        'The Corner Bar: 3 of 4',
        'Downtown Arena: 4 of 4',
      ])
    })

    test('tiers are headed regions and grades read as one phrase', async ({
      page,
    }) => {
      await expect(page.getByRole('main')).toMatchAriaSnapshot(`
        - heading "Wings" [level=1]
        - region "Grade A":
          - heading "Grade A" [level=2]
          - list:
            - listitem:
              - article:
                - img "Grade A+"
                - heading "Neighborhood Tavern" [level=3]:
                  - link "Neighborhood Tavern"
            - listitem:
              - article:
                - img "Grade A"
                - heading "Eastside Smokehouse" [level=3]
        - region "Grade B":
          - heading "Grade B" [level=2]
          - list:
            - listitem:
              - article:
                - img "Grade B"
                - heading "The Corner Bar" [level=3]
        - region "Grade C":
          - heading "Grade C" [level=2]
          - list:
            - listitem:
              - heading "Downtown Arena" [level=3]
              - img "Grade C"
      `)
    })

    test('a podium wing with no photo announces its grade, not the missing photo', async ({
      page,
    }) => {
      const cornerBar = page.getByRole('listitem').filter({
        has: page.getByRole('heading', { name: 'The Corner Bar' }),
      })

      await expect(
        cornerBar.getByRole('img', { name: 'Grade B' }),
      ).toBeVisible()
      await expect(
        cornerBar.getByRole('img', { name: 'No photo yet' }),
      ).toHaveCount(0)

      // On the wing's own page the placeholder stands in for the hero photo,
      // so it is announced there once, and not again for a photoless sibling.
      await cornerBar.getByRole('link', { name: 'The Corner Bar' }).click()
      await expect(page.getByRole('img', { name: 'No photo yet' })).toHaveCount(
        1,
      )
      await expect(
        page
          .getByRole('region', { name: 'Also tried at The Corner Bar' })
          .getByRole('img'),
      ).toHaveCount(0)
    })

    test('prerendered rankings print the grade once for text extraction', async ({
      page,
      request,
    }) => {
      const response = await request.get('/wings')
      expect(response.ok()).toBe(true)
      const text = await page.evaluate(
        (html) => {
          const document = new DOMParser().parseFromString(html, 'text/html')
          return document.querySelector('main')?.textContent
        },
        await response.text(),
      )

      expect(text).toContain('A+')
      expect(text).not.toMatch(/Grade:? ([A-FS][+-]?)\1/)
    })

    test('the non-buffalo asterisk is a labelled link to its footnote', async ({
      page,
    }) => {
      const eastside = page.getByRole('listitem').filter({
        has: page.getByRole('link', { name: 'Eastside Smokehouse' }),
      })

      await expect(eastside).toMatchAriaSnapshot(`
        - paragraph:
          - text: Dry rub
          - link "Not buffalo, see footnote":
            - /url: "#footnote-non-buffalo"
      `)
      await expect(
        page.getByRole('link', { name: 'Not buffalo, see footnote' }),
      ).toHaveCount(1)
    })
  })

  const collections = [
    {
      path: '/coffee',
      title: 'Coffee',
      ranked: ['Colombia Perky', 'Sumatra Long Night', 'Ethiopia Direct Trade'],
      topGrade: 'S',
      notRecommended: 'Grocery Store House Blend',
    },
    {
      path: '/reubens',
      title: 'Reubens',
      ranked: [
        'The Rye House Reuben',
        'Deli Counter Reuben',
        'Diner Classic Reuben',
      ],
      topGrade: 'S-',
      notRecommended: 'Pub Grill Reuben',
    },
    {
      path: '/syrup',
      title: 'Maple syrup',
      ranked: ['Sweet Ontario', 'Skluzaceks', 'Hidden Springs', 'Wild Country'],
      topGrade: 'S+, the crown pick',
      notRecommended: 'Airport Gift Shop Syrup',
    },
    {
      path: '/na-beers',
      title: 'N/A Beers',
      ranked: [
        'Bright Lager',
        'Hazy Zero IPA',
        'Dark Roast Stout',
        'Golden Hour Pils',
      ],
      topGrade: 'A',
      notRecommended: 'Flat Tonic Brew',
    },
  ]

  for (const { path, title, ranked, topGrade, notRecommended } of collections) {
    test(`${path} announces a named ranking, best first, apart from the not recommended`, async ({
      page,
    }) => {
      await page.goto(path)
      const main = page.getByRole('main')
      const ranking = main.getByRole('list', {
        name: `${title}, ranked best to worst`,
      })

      expect(await announcedPositions(ranking)).toEqual(
        ranked.map(
          (name, index) => `${name}: ${index + 1} of ${ranked.length}`,
        ),
      )
      await expect(main).toMatchAriaSnapshot(`
        - heading "${title}" [level=1]
        - region "Recommended":
          - heading "Recommended" [level=2]
          - list "${title}, ranked best to worst":
            - listitem:
              - article:
                - heading "${ranked[0]}" [level=3]:
                  - link "${ranked[0]}"
                - text: "Grade: ${topGrade}"
        - region "Not recommended":
          - heading "Not recommended" [level=2]
          - list "${title}, not recommended":
            - listitem:
              - article:
                - heading "${notRecommended}" [level=3]
      `)
    })
  }

  test('/blog announces a named list of posts', async ({ page }) => {
    await page.goto('/blog')

    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - heading "Random thoughts" [level=1]
      - list "Random thoughts":
        - listitem:
          - article:
            - heading "Small rituals, better cups" [level=2]:
              - link "Small rituals, better cups"
        - listitem:
          - article:
            - heading "A table for two" [level=2]:
              - link "A table for two"
    `)
  })

  test('a detail page announces its title, details, and recipes in order', async ({
    page,
  }) => {
    await page.goto('/coffee/colombia-perky')

    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - article:
        - heading "Colombia Perky" [level=1]
        - figure "Brewed fresh at the counter.":
          - img "A cup of dark coffee beside a coffee brewer"
        - region "Notes":
          - heading "Notes" [level=2]
        - region "Details":
          - heading "Details" [level=2]
          - term: Roaster
          - definition:
            - link "Avo Coffee Roasters":
              - /url: https://avocoffeeroasters.example.com
          - term: Grade
          - definition: S
        - region "Brew recipes":
          - heading "Brew recipes" [level=2]
          - article:
            - heading "Cappuccino" [level=3]
          - article:
            - heading "Morning moka pot" [level=3]
            - list:
              - listitem: Fill the base with hot water
              - listitem: Add grounds, tamp lightly
    `)
    await expect(
      page.getByRole('heading', { level: 1 }).getByRole('link'),
    ).toHaveCount(0)
  })

  test('a crowned row below the podium reads its grade as what the crown means', async ({
    page,
  }) => {
    await page.goto('/na-beers')

    await expect(
      page.getByRole('listitem').filter({
        has: page.getByRole('heading', { name: 'Golden Hour Pils' }),
      }),
    ).toMatchAriaSnapshot(`
      - listitem:
        - article:
          - heading "Golden Hour Pils" [level=3]:
            - link "Golden Hour Pils"
          - paragraph: Good Times Brewing
          - text: "Grade: S+, the crown pick"
          - time: Mar 30, 2025
    `)
  })

  test('a crowned detail page reads its grade as what the crown means', async ({
    page,
  }) => {
    await page.goto('/syrup/sweet-ontario')

    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - term: Grade
      - definition: S+, the crown pick
    `)
  })
})
