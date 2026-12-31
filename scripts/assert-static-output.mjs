import { access, readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { assertRatingMatchesGrade } from './review-rating.mjs'
import { assertReviewRatesShownDish } from './reviewed-dish.mjs'
import { publicationDay, sitemapNamespace } from './sitemap-lastmod.mjs'
import { contentDay } from './structured-dates.mjs'
import { visiblePublicationDates } from './visible-dates.mjs'
import { visibleGrade, visiblePage } from './visible-grade.mjs'
import { visibleRanking } from './visible-ranking.mjs'
import { isDirectoryIndex, pageFile, pageUrl } from './page-files.mjs'
import { assertRobotsTxt } from './robots-txt.mjs'
import {
  assertPreviewImageDescribed,
  assertRobotsMeta,
  assertSearchHead,
  headTags,
} from './search-head.mjs'

const outputDirectory = path.join(process.cwd(), 'dist', 'client')
const contentSource = process.env.VITE_CONTENT_SOURCE ?? 'sanity'
const collections = ['coffee', 'wings', 'na-beers', 'reubens', 'syrup', 'blog']

const requireFile = async (relativePath) => {
  try {
    await access(path.join(outputDirectory, relativePath))
  } catch {
    throw new Error(`Expected prerendered output at ${relativePath}.`)
  }
}

const detailLinks = async (collection) => {
  const indexPath = path.join(outputDirectory, pageFile(`/${collection}`))
  const html = await readFile(indexPath, 'utf8')
  const matcher = new RegExp(`href="/${collection}/([^"/?#]+)"`, 'g')
  return [...html.matchAll(matcher)].map((match) =>
    decodeURIComponent(match[1]),
  )
}

await Promise.all([
  requireFile('index.html'),
  requireFile(pageFile('/not-found')),
  requireFile('robots.txt'),
  requireFile('sitemap.xml'),
  requireFile('feed.xml'),
  ...collections.map((collection) => requireFile(pageFile(`/${collection}`))),
])

for (const collection of collections) {
  const slugs = await detailLinks(collection)
  for (const slug of slugs) {
    await requireFile(pageFile(`/${collection}/${slug}`))
  }

  if (slugs.length === 0) {
    if (contentSource === 'fixtures') {
      throw new Error(
        `Fixture ${collection} index did not link to a detail route.`,
      )
    }

    // An empty dataset is a supported production state: the index must still
    // prerender its heading and the empty-state copy rather than nothing.
    const html = await readFile(
      path.join(outputDirectory, pageFile(`/${collection}`)),
      'utf8',
    )
    // Matched by the copy a reader sees, so a restyle cannot break the build.
    if (!html.includes('Nothing published here yet.')) {
      throw new Error(
        `Empty ${collection} index did not prerender the empty-state message.`,
      )
    }
    if (!/<h1[^>]*>/.test(html)) {
      throw new Error(`Empty ${collection} index did not prerender a heading.`)
    }
  }
}

// Every indexable page must ship a complete social preview in its prerendered
// HTML: a title, description, Open Graph title/description/url, and a Twitter
// card. Missing tags only show up when a URL is shared, long after deploy.
const socialTags = [
  ['<title>', /<title>[^<]+<\/title>/],
  ['meta description', /<meta name="description" content="[^"]+"/],
  ['og:title', /<meta property="og:title" content="[^"]+"/],
  ['og:description', /<meta property="og:description" content="[^"]+"/],
  ['og:url', /<meta property="og:url" content="https:\/\/sergn\.io[^"]*"/],
  ['twitter:card', /<meta name="twitter:card" content="[^"]+"/],
  ['canonical', /<link rel="canonical" href="https:\/\/sergn\.io[^"]*"/],
]

// A social card without an image previews as a bare line of text, so every
// page must name one - either its own content image or the site default -
// as an absolute URL, since crawlers do not resolve relative og:image paths.
const socialImageTags = [
  ['og:image', /<meta property="og:image" content="https:\/\/[^"]+"/],
  ['og:image:alt', /<meta property="og:image:alt" content="[^"]+"/],
  ['twitter:image', /<meta name="twitter:image" content="https:\/\/[^"]+"/],
]

for (const page of [
  'index.html',
  ...collections.map((c) => pageFile(`/${c}`)),
]) {
  const html = await readFile(path.join(outputDirectory, page), 'utf8')
  const head = html.split('</head>')[0]
  for (const [label, matcher] of socialTags) {
    if (!matcher.test(head)) {
      throw new Error(`Prerendered ${page} is missing a ${label} tag.`)
    }
  }
}

const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])

// Reads the dimensions out of a PNG's IHDR chunk, which always starts at byte
// 8, so an image regenerated at the wrong size fails the build rather than
// shipping cropped or blurry.
const pngDimensions = async (relativePath) => {
  await requireFile(relativePath)
  const png = await readFile(path.join(outputDirectory, relativePath))
  if (!png.subarray(0, 8).equals(pngSignature)) {
    throw new Error(`dist/client/${relativePath} is not a PNG.`)
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
}

const requirePngSize = async (relativePath, width, height, reason) => {
  const actual = await pngDimensions(relativePath)
  if (actual.width !== width || actual.height !== height) {
    throw new Error(
      `dist/client/${relativePath} is ${actual.width}x${actual.height}; ${reason} expect ${width}x${height}.`,
    )
  }
}

// The default preview image is only useful if it actually ships, is a real
// PNG, and matches the 1.91:1 / 1200x630 size the social platforms crop to.
await requirePngSize('og-image.png', 1200, 630, 'social previews')

// Home-screen shortcuts ignore the SVG favicon: iOS uses the apple-touch-icon
// and Android reads the manifest, so a missing or mis-sized icon degrades to a
// screenshot or a bare letter - invisible until someone installs the site.
await requirePngSize('apple-touch-icon.png', 180, 180, 'iOS home screens')

await requireFile('site.webmanifest')
const manifestSource = await readFile(
  path.join(outputDirectory, 'site.webmanifest'),
  'utf8',
)
let manifest
try {
  manifest = JSON.parse(manifestSource)
} catch (error) {
  throw new Error(`dist/client/site.webmanifest is not valid JSON: ${error}.`)
}
for (const field of ['name', 'short_name', 'start_url', 'theme_color']) {
  if (!manifest[field]) {
    throw new Error(`dist/client/site.webmanifest is missing "${field}".`)
  }
}
// Chrome only offers installation with a 192px and a 512px icon present, and
// only if each one actually resolves.
for (const size of [192, 512]) {
  const icon = manifest.icons?.find(
    (candidate) => candidate.sizes === `${size}x${size}`,
  )
  if (!icon) {
    throw new Error(
      `dist/client/site.webmanifest does not declare a ${size}x${size} icon.`,
    )
  }
  await requirePngSize(
    icon.src.replace(/^\//, ''),
    size,
    size,
    `the manifest's ${icon.sizes} entry`,
  )
}

// Every page must carry the install surface, not just the home page: a
// shortcut can be saved from any URL, and a page that omits these falls back
// to a screenshot icon and the default browser chrome colour.
const installTags = [
  [
    'apple-touch-icon',
    /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png"/,
  ],
  ['manifest', /<link rel="manifest" href="\/site\.webmanifest"/],
  ['theme-color', /<meta name="theme-color" content="#[0-9a-fA-F]{6}"/],
  // Feed autodiscovery: readers look for this on whichever page they are
  // handed, so it belongs on every page rather than only on /blog.
  [
    'feed autodiscovery link',
    /<link rel="alternate" type="application\/rss\+xml"[^>]*href="\/feed\.xml"/,
  ],
]

const home = await readFile(path.join(outputDirectory, 'index.html'), 'utf8')
if (!/<h1[^>]*>/.test(home)) {
  throw new Error('The home page did not prerender a heading.')
}

// Screen-reader semantics that axe cannot see in the prerendered markup:
// a page outline that skips a level (h1 -> h3) misleads anyone navigating by
// heading, and a <time> without a datetime attribute is not machine readable
// by assistive tech or crawlers, since the visible text is a localised string.
const prerenderedPages = async (directory = outputDirectory) => {
  const entries = await readdir(directory, { withFileTypes: true })
  const pages = []
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'assets' || entry.name === '__tsr') continue
      pages.push(...(await prerenderedPages(entryPath)))
    } else if (entry.name.endsWith('.html')) {
      pages.push(entryPath)
    }
  }
  return pages
}

const pageFacts = []

for (const pagePath of await prerenderedPages()) {
  const page = path.relative(outputDirectory, pagePath)
  const html = await readFile(pagePath, 'utf8')
  const head = html.split('</head>')[0]
  const body = html.split('<body')[1] ?? ''

  // Netlify serves a directory index only at its trailing-slash URL, so
  // /coffee/index.html would 301 the canonical /coffee to /coffee/, a URL
  // every page says is not canonical (docs/aeo.md, round 3).
  if (isDirectoryIndex(page)) {
    throw new Error(
      `Prerendered ${page} is a directory index, which Netlify serves only at ${pageUrl(page.replace(/\/?index\.html$/, '.html'))}/ and redirects to from its canonical URL. Keep autoSubfolderIndex: false in vite.config.ts.`,
    )
  }

  for (const [label, matcher] of socialImageTags) {
    if (!matcher.test(head)) {
      throw new Error(`Prerendered ${page} is missing a ${label} tag.`)
    }
  }

  for (const [label, matcher] of installTags) {
    if (!matcher.test(head)) {
      throw new Error(`Prerendered ${page} is missing a ${label} tag.`)
    }
  }

  const themeColor = head.match(
    /<meta name="theme-color" content="([^"]+)"/,
  )?.[1]
  if (themeColor !== manifest.theme_color) {
    throw new Error(
      `Prerendered ${page} declares theme-color ${themeColor}, but the manifest declares ${manifest.theme_color}.`,
    )
  }

  const levels = [...body.matchAll(/<h([1-6])[\s>]/g)].map((match) =>
    Number(match[1]),
  )
  if (levels.filter((level) => level === 1).length !== 1) {
    throw new Error(`Prerendered ${page} must contain exactly one <h1>.`)
  }
  if (levels[0] !== 1) {
    throw new Error(`Prerendered ${page} does not open its outline with <h1>.`)
  }
  let previous = 1
  for (const level of levels) {
    if (level > previous + 1) {
      throw new Error(
        `Prerendered ${page} skips from <h${previous}> to <h${level}>; heading levels must not jump.`,
      )
    }
    previous = level
  }

  for (const [tag] of body.matchAll(/<time\b[^>]*>/g)) {
    if (!/\sdatetime="[^"]+"/i.test(tag)) {
      throw new Error(
        `Prerendered ${page} has a <time> element without a datetime attribute.`,
      )
    }
  }

  // Loading strategy is the difference between an image that starts in the
  // preload scanner and one that cannot start until layout runs. A page has
  // exactly one Largest Contentful Paint element, so at most one image may
  // claim priority, it has to be the first image in document order (nothing
  // above it can out-paint it), and eager and fetchpriority="high" have to
  // agree: eager alone still queues behind the stylesheet, and high priority
  // on a lazy image is a contradiction the browser ignores.
  const images = [...body.matchAll(/<img\b[^>]*>/g)].map((match) => match[0])
  for (const tag of images) {
    const loading = tag.match(/\sloading="([^"]*)"/)?.[1]
    if (loading !== 'lazy' && loading !== 'eager') {
      throw new Error(
        `Prerendered ${page} has an image with loading="${loading ?? ''}"; every image must declare lazy or eager: ${tag}`,
      )
    }
    if ((loading === 'eager') !== /\sfetchpriority="high"/i.test(tag)) {
      throw new Error(
        `Prerendered ${page} has an image whose loading and fetchpriority disagree; an eager image must be fetchpriority="high" and a lazy one must not be: ${tag}`,
      )
    }
    // Intrinsic dimensions are what stop the page reflowing when an image
    // arrives, and they cost nothing: Sanity reports them with the asset.
    if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) {
      throw new Error(
        `Prerendered ${page} has an image without intrinsic width and height, so the page shifts when it loads: ${tag}`,
      )
    }
    // Alt text is the only description a crawler or screen reader gets of a
    // photo, and a srcset without sizes makes the browser assume the image
    // spans the whole viewport, so a phone downloads the largest file.
    if (!/\salt="[^"]+"/.test(tag)) {
      throw new Error(
        `Prerendered ${page} has an image without alt text: ${tag}`,
      )
    }
    if (/\ssrcset="/i.test(tag) && !/\ssizes="[^"]+"/.test(tag)) {
      throw new Error(
        `Prerendered ${page} has a responsive image without sizes, so every screen fetches its largest file: ${tag}`,
      )
    }
  }

  const eagerImages = images.filter((tag) => /\sloading="eager"/.test(tag))
  if (eagerImages.length > 1) {
    throw new Error(
      `Prerendered ${page} marks ${eagerImages.length} images as eager; only the one Largest Contentful Paint candidate may skip lazy loading.`,
    )
  }
  if (eagerImages.length === 1 && eagerImages[0] !== images[0]) {
    throw new Error(
      `Prerendered ${page} prioritises an image that is not the first on the page, so an unprioritised image paints above it: ${eagerImages[0]}`,
    )
  }

  const segments = pageUrl(page).split('/').slice(1)
  const isCollectionPage = collections.includes(segments[0])
  if (page === 'index.html' && eagerImages.length > 0) {
    // The home page paints its LCP with the hero heading; every card sits
    // below the fold, so prioritising one only competes with the text.
    throw new Error(
      'The prerendered home page prioritises a card image, but its Largest Contentful Paint is the hero heading.',
    )
  }
  if (
    isCollectionPage &&
    segments.length === 1 &&
    images.length > 0 &&
    eagerImages.length === 0
  ) {
    throw new Error(
      `Prerendered ${page} leaves its topmost card image lazy, so the collection's Largest Contentful Paint cannot start until layout.`,
    )
  }
  if (
    isCollectionPage &&
    segments.length === 2 &&
    body.includes('detail-hero__image') &&
    eagerImages.length === 0
  ) {
    throw new Error(
      `Prerendered ${page} has a hero image that is not prioritised, so its Largest Contentful Paint cannot start until layout.`,
    )
  }

  pageFacts.push({
    page,
    url: pageUrl(page),
    canonical: head.match(/<link rel="canonical" href="([^"]+)"/)?.[1],
    noindex: /<meta name="robots" content="[^"]*noindex/.test(head),
    anchors: [...body.matchAll(/<a\b[^>]*>/g)].map((match) => ({
      tag: match[0],
      href: match[0].match(/\shref="([^"]*)"/)?.[1] ?? '',
    })),
    ids: new Set(
      [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]),
    ),
  })
}

// The prerendered pages must agree with each other. An internal link that
// resolves to nothing is a 404 the build could have caught, a fragment with no
// matching id scrolls nowhere (the skip link is exactly this shape), and a
// trailing slash points crawlers at a duplicate of a URL whose canonical form
// has none.
const pagesByUrl = new Map(pageFacts.map((facts) => [facts.url, facts]))

// Authored links carry a destination the renderer cannot infer, so the built
// anchors are the only place their rendering can be proved: a new tab must not
// hand the opener over, a link to this site must not open one at all, and no
// anchor may point at a scheme the browser executes rather than navigates to.
const navigableScheme = /^(?:https?|mailto|tel):/i

for (const facts of pageFacts) {
  for (const { tag, href } of facts.anchors) {
    if (/\starget="_blank"/.test(tag)) {
      const rel = tag.match(/\srel="([^"]*)"/)?.[1] ?? ''
      if (!/\bnoopener\b|\bnoreferrer\b/.test(rel)) {
        throw new Error(
          `Prerendered ${facts.page} opens ${href} in a new tab without rel="noopener": ${tag}`,
        )
      }
      if (href.startsWith('/') && !href.startsWith('//')) {
        throw new Error(
          `Prerendered ${facts.page} opens the internal link ${href} in a new tab; links within the site must stay in the same tab.`,
        )
      }
    }

    if (href !== '' && !href.startsWith('/') && !href.startsWith('#')) {
      if (!navigableScheme.test(href)) {
        throw new Error(
          `Prerendered ${facts.page} links to "${href}", which is not an http(s), mailto or tel URL.`,
        )
      }
    }

    if (href.startsWith('#')) {
      if (!facts.ids.has(href.slice(1))) {
        throw new Error(
          `Prerendered ${facts.page} links to ${href}, but no element on the page has that id.`,
        )
      }
      continue
    }

    // Only same-origin paths are the build's to guarantee.
    if (!href.startsWith('/') || href.startsWith('//')) continue

    const [pathname, fragment] = href.split('#')
    const target = decodeURIComponent(pathname.split('?')[0])
    if (target !== '/' && target.endsWith('/')) {
      throw new Error(
        `Prerendered ${facts.page} links to ${href}, but internal links must omit the trailing slash to match the canonical URL.`,
      )
    }

    const targetPage = pagesByUrl.get(target)
    if (!targetPage) {
      // Not a page, so it must be a file the build emitted (/feed.xml).
      try {
        await access(path.join(outputDirectory, target.replace(/^\//, '')))
      } catch {
        throw new Error(
          `Prerendered ${facts.page} links to ${href}, which the build never emitted.`,
        )
      }
      continue
    }

    if (fragment && !targetPage.ids.has(fragment)) {
      throw new Error(
        `Prerendered ${facts.page} links to ${href}, but ${targetPage.page} has no element with that id.`,
      )
    }
  }
}

const sitemap = await readFile(
  path.join(outputDirectory, 'sitemap.xml'),
  'utf8',
)
if (
  sitemap.match(/<urlset\b[^>]*\sxmlns="([^"]+)"/)?.[1] !== sitemapNamespace
) {
  throw new Error(
    `The generated sitemap must use the ${sitemapNamespace} namespace.`,
  )
}
if (!sitemap.includes('https://sergn.io/coffee')) {
  throw new Error('The generated sitemap is missing the Coffee collection.')
}
if (sitemap.includes('https://sergn.io/not-found')) {
  throw new Error('The 404 page must not appear in the sitemap.')
}
for (const collection of collections) {
  if (sitemap.includes(`<loc>https://sergn.io/${collection}/</loc>`)) {
    throw new Error(
      `The sitemap lists a trailing-slash duplicate of /${collection}, which is not its canonical URL.`,
    )
  }
}

// Spot checks cannot notice a page that was never added to the sitemap, so the
// sitemap and the prerendered output are compared as sets: every indexable page
// appears exactly once under its own canonical URL, every noindex page is
// absent, and the sitemap advertises nothing the build did not produce.
const sitemapLocations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => match[1],
)
const indexablePages = pageFacts.filter((facts) => !facts.noindex)

for (const facts of indexablePages) {
  const url = `https://sergn.io${facts.url}`
  if (facts.canonical !== url) {
    throw new Error(
      `Prerendered ${facts.page} is served at ${url} but declares canonical ${facts.canonical}.`,
    )
  }
  const listed = sitemapLocations.filter((location) => location === url).length
  if (listed !== 1) {
    throw new Error(
      `The sitemap lists ${url} ${listed} time(s); every indexable page must appear exactly once.`,
    )
  }
}

for (const facts of pageFacts.filter((facts) => facts.noindex)) {
  const url = `https://sergn.io${facts.url}`
  if (sitemapLocations.includes(url)) {
    throw new Error(
      `The sitemap lists ${url}, but ${facts.page} is marked noindex.`,
    )
  }
}

const indexableUrls = new Set(
  indexablePages.map((facts) => `https://sergn.io${facts.url}`),
)
for (const location of sitemapLocations) {
  if (!indexableUrls.has(location)) {
    throw new Error(
      `The sitemap lists ${location}, which the build did not prerender as an indexable page.`,
    )
  }
}

// Web fonts must be discoverable by the preload scanner on first byte. An
// @import inside the bundled CSS instead makes the browser fetch and parse
// styles.css before it even learns the font stylesheet exists, delaying every
// woff2 by two serial round trips.
const cssAssets = (await readdir(path.join(outputDirectory, 'assets'))).filter(
  (file) => file.endsWith('.css'),
)
for (const asset of cssAssets) {
  const css = await readFile(
    path.join(outputDirectory, 'assets', asset),
    'utf8',
  )
  if (/@import\s+url\(\s*['"]?https?:/i.test(css)) {
    throw new Error(
      `Bundled CSS ${asset} @imports a remote stylesheet. Link it from the document head instead.`,
    )
  }
}

// Fonts are served from this origin. A third-party font stylesheet costs two
// extra DNS + TLS handshakes and delays every woff2 behind a cross-origin CSS
// response, and it hands every reader's IP to a third party - so no
// prerendered page may reference Google's font hosts at all.
for (const pagePath of await prerenderedPages()) {
  const html = await readFile(pagePath, 'utf8')
  const offendingHost = html.match(/fonts\.(?:googleapis|gstatic)\.com/)?.[0]
  if (offendingHost) {
    throw new Error(
      `Prerendered ${path.relative(outputDirectory, pagePath)} references ${offendingHost}. Fonts must be self-hosted; regenerate with scripts/generate-fonts.mjs.`,
    )
  }
}

// The font stylesheet is emitted by Vite as its own CSS asset. Everything it
// declares must resolve to a file the build actually shipped, or the page
// silently falls back to system fonts in production while looking fine here.
const fontFaceCss = []
for (const asset of cssAssets) {
  const css = await readFile(
    path.join(outputDirectory, 'assets', asset),
    'utf8',
  )
  if (css.includes('@font-face')) fontFaceCss.push({ asset, css })
}
if (fontFaceCss.length !== 1) {
  throw new Error(
    `Expected exactly one emitted CSS asset to declare @font-face, found ${fontFaceCss.length}.`,
  )
}
const [{ asset: fontAsset, css: fontCss }] = fontFaceCss

const declaredFonts = [...fontCss.matchAll(/url\(([^)]+)\)/g)].map((match) =>
  match[1].replace(/['"]/g, ''),
)
if (declaredFonts.length === 0) {
  throw new Error(`${fontAsset} declares @font-face but no font source URL.`)
}
for (const source of declaredFonts) {
  if (!source.startsWith('/fonts/')) {
    throw new Error(
      `${fontAsset} loads a font from ${source}. Fonts must be self-hosted under /fonts/.`,
    )
  }
  await requireFile(source.slice(1))
}

// An unreferenced woff2 is dead weight in the deploy and a sign the generator
// and the checked-in stylesheet have drifted apart. Each family's OFL text ships beside it.
const shippedFontFiles = await readdir(path.join(outputDirectory, 'fonts'))
for (const file of shippedFontFiles) {
  if (/^LICENSE-[a-z-]+\.txt$/.test(file)) {
    const license = await readFile(
      path.join(outputDirectory, 'fonts', file),
      'utf8',
    )
    if (
      !/^Copyright .+\n/.test(license) ||
      !license.includes('SIL OPEN FONT LICENSE Version 1.1')
    ) {
      throw new Error(
        `/fonts/${file} is not an OFL 1.1 text with a copyright line.`,
      )
    }
    continue
  }
  const family = file.replace(/-v\d+-.*$/, '')
  if (!shippedFontFiles.includes(`LICENSE-${family}.txt`)) {
    throw new Error(
      `/fonts/${file} ships without /fonts/LICENSE-${family}.txt.`,
    )
  }
  if (!declaredFonts.includes(`/fonts/${file}`)) {
    throw new Error(
      `/fonts/${file} is shipped but no @font-face references it. Re-run scripts/generate-fonts.mjs.`,
    )
  }
}

// The latin faces are what an English page paints with, so they are the font
// bytes on the critical path. A ceiling, not a target: it exists to catch a
// newly added family or a subset dropped from the generator request.
let latinFontBytes = 0
for (const source of declaredFonts) {
  // woff2 carries its own compression, so its on-disk size is what ships.
  const { size } = await stat(path.join(outputDirectory, source.slice(1)))
  if (source.includes('-latin.')) latinFontBytes += size
}
const fontBudgetBytes = 180 * 1024
if (latinFontBytes > fontBudgetBytes) {
  throw new Error(
    `Latin font faces total ${Math.round(latinFontBytes / 1024)} KB, over the ${fontBudgetBytes / 1024} KB budget.`,
  )
}

// Preloads are hardcoded in the document head so the preload scanner can start
// them on first byte, which means they can drift from the stylesheet. A
// preload naming a URL no @font-face uses is a wasted download on every visit.
for (const pagePath of await prerenderedPages()) {
  const page = path.relative(outputDirectory, pagePath)
  const head = (await readFile(pagePath, 'utf8')).split('</head>')[0]

  if (
    !new RegExp(`<link rel="stylesheet" href="/assets/${fontAsset}"`).test(head)
  ) {
    throw new Error(
      `Prerendered ${page} does not link the font stylesheet from its head.`,
    )
  }

  const preloads = [...head.matchAll(/<link[^>]*rel="preload"[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => tag.includes('as="font"'))
  if (preloads.length === 0) {
    throw new Error(`Prerendered ${page} preloads no font.`)
  }
  for (const tag of preloads) {
    const href = tag.match(/href="([^"]+)"/)?.[1]
    if (!href || !declaredFonts.includes(href)) {
      throw new Error(
        `Prerendered ${page} preloads ${href ?? 'a font with no href'}, which no @font-face declares. Update preloadedFonts in src/routes/__root.tsx.`,
      )
    }
    // A font preload without crossorigin is fetched twice: once anonymously
    // for the preload and again by the CSS in CORS mode.
    if (!/\bcrossorigin\b/.test(tag)) {
      throw new Error(
        `Prerendered ${page} preloads ${href} without crossorigin, so the browser downloads it twice.`,
      )
    }
  }
}

// Analytics is a head-level invariant like og:image or theme-color, so it gets
// the same per-page treatment. The tag is written once in src/routes/__root.tsx,
// but that is not enough on its own to know it ships: React 19 hoists
// `<script async src>` out of the component tree as a resource and the
// prerenderer then drops it, which silently emptied every static page while the
// tag still looked correct in the source. Loading with `defer` is what keeps it
// in the markup, and this is what proves it stayed there.
const trackerSource = 'https://gc.zgo.at/count.js'
const trackerEndpoint = 'https://sergnio.goatcounter.com/count'

for (const pagePath of await prerenderedPages()) {
  const page = path.relative(outputDirectory, pagePath)
  const html = await readFile(pagePath, 'utf8')

  // Every script tag is parsed and its src compared as a literal string.
  // Interpolating the URL into a pattern would leave its dots as wildcards, so
  // a typo like gc.zgo.at/countXjs would satisfy the only check that reads the
  // prerendered files at all.
  const tracker = [...html.matchAll(/<script\b[^>]*>/g)]
    .map((match) => match[0])
    .find((tag) => tag.match(/\bsrc="([^"]*)"/)?.[1] === trackerSource)
  if (!tracker) {
    throw new Error(
      `Prerendered ${page} does not ship the analytics tracker (${trackerSource}). React hoists async scripts out of the prerendered output; it must load with defer from the document body.`,
    )
  }

  // Without the site code the script loads and then discards every hit, which
  // looks identical to working analytics from the outside.
  const endpoint = tracker.match(/data-goatcounter="([^"]*)"/)?.[1]
  if (endpoint !== trackerEndpoint) {
    throw new Error(
      `Prerendered ${page} points the analytics tracker at ${endpoint ?? 'no endpoint'}, expected ${trackerEndpoint}. A wrong site code drops every hit silently.`,
    )
  }
}

// A Lighthouse pass measures the payload the browser actually downloads before
// the page is interactive, but nothing in CI runs Lighthouse. Pin the same
// number here instead: every prerendered page's render-blocking stylesheets and
// module scripts (the entry plus everything it modulepreloads) must stay under
// budget once gzipped, which is how Netlify serves them. The budget is a
// ceiling, not a target - it exists to catch a dependency that silently doubles
// the bundle, not to police normal drift.
const initialPayloadBudgetBytes = 140 * 1024

const gzippedAssetSize = new Map()
const gzippedSize = async (reference, page) => {
  if (!gzippedAssetSize.has(reference)) {
    let contents
    try {
      contents = await readFile(path.join(outputDirectory, reference))
    } catch {
      throw new Error(
        `Page ${page} references ${reference}, which the build did not emit. A dangling preload or script costs a wasted 404 round trip on every visit.`,
      )
    }
    gzippedAssetSize.set(reference, gzipSync(contents).length)
  }
  return gzippedAssetSize.get(reference)
}

for (const pagePath of await prerenderedPages()) {
  const page = path.relative(outputDirectory, pagePath)
  const head = (await readFile(pagePath, 'utf8')).split('</head>')[0]
  const references = new Set(
    [
      ...head.matchAll(
        /<(?:link|script)\b[^>]*\b(?:href|src)="(\/assets\/[^"]+)"[^>]*>/g,
      ),
    ].map((match) => match[1]),
  )

  let payload = 0
  for (const reference of references) {
    payload += await gzippedSize(reference, page)
  }

  if (references.size === 0) {
    throw new Error(
      `Page ${page} loads no local stylesheet or module script, so the payload budget cannot be measured.`,
    )
  }
  if (payload > initialPayloadBudgetBytes) {
    throw new Error(
      `Page ${page} ships ${Math.round(payload / 1024)} KB of gzipped CSS and JS up front, over the ${initialPayloadBudgetBytes / 1024} KB budget.`,
    )
  }
}

// Long-lived caching for /assets is only safe while every filename in there
// carries a content hash. Assert both halves of that contract together, so a
// build config change that drops hashing can never quietly ship alongside an
// immutable Cache-Control.
const assetFiles = await readdir(path.join(outputDirectory, 'assets'), {
  recursive: true,
  withFileTypes: true,
})
for (const entry of assetFiles) {
  if (!entry.isFile()) continue
  if (!/-[A-Za-z0-9_-]{8}\.[A-Za-z0-9]+$/.test(entry.name)) {
    throw new Error(
      `Asset ${entry.name} has no content hash in its filename, so it must not be served with an immutable Cache-Control.`,
    )
  }
}

const netlifyConfig = await readFile(
  path.join(process.cwd(), 'netlify.toml'),
  'utf8',
)

// Every unknown URL must answer 404 with the 404 page, not a soft 200 and not
// a redirect, or crawlers index the error page under every mistyped URL.
const notFoundRule = netlifyConfig
  .split(/^\[\[redirects\]\]$/m)
  .slice(1)
  .find((block) => /^\s*from\s*=\s*"\/\*"\s*$/m.test(block))
const notFoundTarget = notFoundRule?.match(/^\s*to\s*=\s*"([^"]+)"/m)?.[1]
if (!notFoundRule || !/^\s*status\s*=\s*404\s*$/m.test(notFoundRule)) {
  throw new Error('netlify.toml must answer unknown URLs (/*) with status 404.')
}
if (notFoundTarget !== `/${pageFile('/not-found')}`) {
  throw new Error(
    `netlify.toml serves unknown URLs ${notFoundTarget ?? 'nothing'}, but the 404 page is prerendered as /${pageFile('/not-found')}.`,
  )
}
const assetHeaderRule = netlifyConfig
  .split(/^\[\[headers\]\]$/m)
  .slice(1)
  .find((block) => /^\s*for\s*=\s*"\/assets\/\*"\s*$/m.test(block))
if (!assetHeaderRule) {
  throw new Error('netlify.toml declares no [[headers]] rule for /assets/*.')
}
const cacheControl = assetHeaderRule.match(/Cache-Control\s*=\s*"([^"]+)"/)?.[1]
if (!/\bimmutable\b/.test(cacheControl ?? '')) {
  throw new Error(
    `The /assets/* Cache-Control must be immutable, got: ${cacheControl ?? '(none)'}`,
  )
}
const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] ?? 0)
if (maxAge < 31536000) {
  throw new Error(
    `The /assets/* Cache-Control max-age must be at least one year, got ${maxAge}.`,
  )
}

// Security headers are only settable in netlify.toml for a static site, so a
// missing directive here is invisible until someone scans the deployed site.
const headerBlock = (glob) =>
  netlifyConfig
    .split(/^\[\[headers\]\]$/m)
    .slice(1)
    .find((block) =>
      new RegExp(
        `^\\s*for\\s*=\\s*"${glob.replace('*', '\\*')}"\\s*$`,
        'm',
      ).test(block),
    )

const siteHeaders = headerBlock('/*')
if (!siteHeaders) {
  throw new Error('netlify.toml declares no [[headers]] rule for /*.')
}
const headerValue = (name) =>
  siteHeaders.match(new RegExp(`${name}\\s*=\\s*"([^"]+)"`))?.[1]

for (const header of [
  'Content-Security-Policy',
  'Referrer-Policy',
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'Permissions-Policy',
]) {
  if (!headerValue(header)) {
    throw new Error(`The /* header rule is missing ${header}.`)
  }
}
if (headerValue('X-Content-Type-Options') !== 'nosniff') {
  throw new Error('X-Content-Type-Options must be nosniff.')
}

const csp = headerValue('Content-Security-Policy')
const directives = new Map(
  csp
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .filter((parts) => parts[0])
    .map(([name, ...values]) => [name, values]),
)
for (const [directive, required] of [
  ['default-src', "'self'"],
  ['base-uri', "'self'"],
  ['object-src', "'none'"],
  ['frame-ancestors', "'none'"],
  ['form-action', "'self'"],
]) {
  const values = directives.get(directive)
  if (!values || values.join(' ') !== required) {
    throw new Error(
      `The CSP ${directive} must be exactly ${required}, got: ${values?.join(' ') ?? '(missing)'}`,
    )
  }
}
for (const [directive, values] of directives) {
  if (values.includes('*') || values.includes("'unsafe-eval'")) {
    throw new Error(
      `The CSP ${directive} allows ${values.includes('*') ? 'any origin' : "'unsafe-eval'"}.`,
    )
  }
}

// Every origin the prerendered pages actually load from must be allowed by the
// CSP, or the deployed site silently drops fonts, images, or styles. Fixture
// builds reference throwaway image hosts that production never serves, so this
// coverage check only applies to real content builds.
if (contentSource === 'sanity') {
  const allowedOrigins = new Set(
    [...directives.values()].flat().filter((value) => value.startsWith('http')),
  )
  const pages = [
    'index.html',
    pageFile('/not-found'),
    ...collections.map((collection) => pageFile(`/${collection}`)),
  ]
  for (const page of pages) {
    const html = await readFile(path.join(outputDirectory, page), 'utf8')
    for (const match of html.matchAll(
      /(?:href|src|srcset)="(https:\/\/[^"/]+)/g,
    )) {
      const origin = match[1]
      if (origin === 'https://sergn.io') continue
      if (!allowedOrigins.has(origin)) {
        throw new Error(
          `Prerendered ${page} loads ${origin}, which the Content-Security-Policy does not allow.`,
        )
      }
    }
  }
}

// Structured data is only useful if it parses and points at canonical URLs.
// A JSON-LD block that throws on parse, or a breadcrumb whose last item is not
// the page it sits on, is silently ignored by crawlers and shows up nowhere in
// the rendered page, so nothing but a build check catches it.
const jsonLdBlocks = (html, page) =>
  [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ].map((match) => {
    try {
      return JSON.parse(match[1])
    } catch (error) {
      throw new Error(
        `Prerendered ${page} has a JSON-LD block that does not parse: ${error.message}`,
      )
    }
  })

const breadcrumbTrail = (blocks, page) => {
  const breadcrumb = blocks.find((block) => block['@type'] === 'BreadcrumbList')
  if (!breadcrumb) {
    throw new Error(`Prerendered ${page} is missing BreadcrumbList JSON-LD.`)
  }

  const items = breadcrumb.itemListElement
  items.forEach((item, index) => {
    if (item.position !== index + 1) {
      throw new Error(
        `Prerendered ${page} has a breadcrumb item at position ${item.position}, expected ${index + 1}.`,
      )
    }
    if (!item.name || !item.item?.startsWith('https://sergn.io')) {
      throw new Error(
        `Prerendered ${page} has a breadcrumb item without a name or an absolute site URL.`,
      )
    }
  })
  if (items[0].item !== 'https://sergn.io/') {
    throw new Error(
      `Prerendered ${page} breadcrumb does not start at the home page.`,
    )
  }
  return items
}

for (const pagePath of await prerenderedPages()) {
  const page = path.relative(outputDirectory, pagePath)
  const html = await readFile(pagePath, 'utf8')
  for (const block of jsonLdBlocks(html, page)) {
    if (block['@context'] !== 'https://schema.org') {
      throw new Error(
        `Prerendered ${page} has JSON-LD without an https://schema.org @context.`,
      )
    }
    if (!block['@type'] && !block['@graph']) {
      throw new Error(`Prerendered ${page} has JSON-LD without an @type.`)
    }
  }
}

const homeGraph = jsonLdBlocks(home, 'index.html').flatMap(
  (block) => block['@graph'] ?? [block],
)
// The site is identified by its home page, so the WebSite node names the
// URL the home page declares canonical, trailing slash included.
const homeCanonical = headTags(home.split('</head>')[0]).get('canonical')?.[0]
if (
  !homeGraph.some(
    (node) => node['@type'] === 'WebSite' && node.url === homeCanonical,
  )
) {
  throw new Error(
    `The home page is missing WebSite JSON-LD whose url is its canonical, ${homeCanonical}.`,
  )
}

// The author is one entity, defined once on the home page and referenced
// everywhere else, so every attribution resolves to the same node
// (docs/aeo.md, C5). Whatever Q5 adds to it, no page may name someone else.
const person = homeGraph.find((node) => node['@type'] === 'Person')
if (!person?.['@id']) {
  throw new Error('The home page is missing the Person JSON-LD for the author.')
}
const pagePointers = {
  Review: 'url',
  Article: 'mainEntityOfPage',
  ItemList: 'url',
}
for (const facts of pageFacts) {
  const html = await readFile(path.join(outputDirectory, facts.page), 'utf8')
  const canonical = `https://sergn.io${facts.url}`
  for (const block of jsonLdBlocks(html, facts.page)) {
    for (const node of block['@graph'] ?? [block]) {
      for (const role of ['author', 'publisher']) {
        const reference = node[role]
        if (!reference) continue
        if (reference['@id'] !== person['@id']) {
          throw new Error(
            `Prerendered ${facts.page} gives a ${node['@type']} the ${role} ${reference['@id'] ?? '(no @id)'}, not the site's Person ${person['@id']}.`,
          )
        }
        for (const field of ['@type', 'name', 'url']) {
          if (field in reference && reference[field] !== person[field]) {
            throw new Error(
              `Prerendered ${facts.page} restates the ${role}'s ${field} as ${reference[field]}, but the home page's Person says ${person[field]}.`,
            )
          }
        }
      }

      // A block describing this page must name this page, not a near copy.
      const pointer = pagePointers[node['@type']]
      if (pointer && node[pointer] !== canonical) {
        throw new Error(
          `Prerendered ${facts.page} has a ${node['@type']} whose ${pointer} is ${node[pointer]}, not its canonical ${canonical}.`,
        )
      }
    }
  }
}

for (const collection of collections) {
  const indexPage = pageFile(`/${collection}`)
  const indexHtml = await readFile(
    path.join(outputDirectory, indexPage),
    'utf8',
  )
  const trail = breadcrumbTrail(jsonLdBlocks(indexHtml, indexPage), indexPage)
  if (trail.at(-1).item !== `https://sergn.io/${collection}`) {
    throw new Error(
      `The /${collection} breadcrumb does not end at its own canonical URL.`,
    )
  }

  for (const slug of await detailLinks(collection)) {
    const page = pageFile(`/${collection}/${slug}`)
    const detailHtml = await readFile(path.join(outputDirectory, page), 'utf8')
    const detailTrail = breadcrumbTrail(jsonLdBlocks(detailHtml, page), page)
    if (detailTrail.at(-1).item !== `https://sergn.io/${collection}/${slug}`) {
      throw new Error(
        `The /${collection}/${slug} breadcrumb does not end at its own canonical URL.`,
      )
    }
    if (detailTrail.at(-2)?.item !== `https://sergn.io/${collection}`) {
      throw new Error(
        `The /${collection}/${slug} breadcrumb does not pass through its collection index.`,
      )
    }
  }
}

// The blog feed must describe exactly the posts the site actually serves.
// It is generated from the prerendered pages (scripts/generate-feed.mjs), so
// these assertions are what stop it from silently drifting into an empty or
// half-written channel that feed readers would happily accept.
const feed = await readFile(path.join(outputDirectory, 'feed.xml'), 'utf8')
if (
  !/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<rss version="2\.0"/.test(feed)
) {
  throw new Error('feed.xml is not a well-formed RSS 2.0 document.')
}
for (const [label, matcher] of [
  ['channel title', /<channel>\s*<title>[^<]+<\/title>/],
  ['channel link', /<link>https:\/\/sergn\.io\/blog<\/link>/],
  ['channel description', /<description>[^<]+<\/description>/],
  [
    'atom self link',
    /<atom:link href="https:\/\/sergn\.io\/feed\.xml" rel="self"/,
  ],
]) {
  if (!matcher.test(feed)) {
    throw new Error(`feed.xml is missing its ${label}.`)
  }
}

const feedItems = [...feed.matchAll(/<item>(.*?)<\/item>/gs)].map(
  (match) => match[1],
)
const blogSlugs = [...new Set(await detailLinks('blog'))]
if (feedItems.length !== blogSlugs.length) {
  throw new Error(
    `feed.xml lists ${feedItems.length} item(s) but the site prerenders ${blogSlugs.length} blog post(s).`,
  )
}

for (const item of feedItems) {
  const link = item.match(/<link>([^<]+)<\/link>/)?.[1]
  const slug = link?.replace('https://sergn.io/blog/', '')
  if (!link || !slug || !blogSlugs.includes(slug)) {
    throw new Error(
      `feed.xml item links ${link ?? 'nothing'}, which is not a prerendered blog post.`,
    )
  }
  await requireFile(pageFile(`/blog/${slug}`))

  if (item.match(/<guid[^>]*>([^<]+)<\/guid>/)?.[1] !== link) {
    throw new Error(
      `feed.xml item for ${link} has a guid that is not its permalink.`,
    )
  }
  if (!/<title>[^<]+<\/title>/.test(item)) {
    throw new Error(`feed.xml item for ${link} has no title.`)
  }
  const pubDate = item.match(/<pubDate>([^<]+)<\/pubDate>/)?.[1]
  if (!pubDate || Number.isNaN(new Date(pubDate).getTime())) {
    throw new Error(
      `feed.xml item for ${link} has an unparseable pubDate: ${pubDate ?? 'none'}.`,
    )
  }
}

// Each detail page's structured data must match the grade and dates it prints
// (docs/aeo.md, C4, C6, C8).
const ownContentDates = new Map()
const dishCollections = new Set(['wings', 'reubens'])
let printedLadder

for (const facts of pageFacts) {
  const segments = facts.url.split('/').slice(1)
  if (segments.length !== 2 || !collections.includes(segments[0])) continue

  const html = await readFile(path.join(outputDirectory, facts.page), 'utf8')
  const visible = visiblePage(html)
  const blocks = jsonLdBlocks(html, facts.page)
  const review = blocks.find((block) => block['@type'] === 'Review')
  const article = blocks.find((block) => block['@type'] === 'Article')
  const dated = review ?? article
  const shownDates = visiblePublicationDates(visible, facts.page)

  const { grade: shownGrade, ladder } = visibleGrade(visible, facts.page)

  // A search result shows the description, so a review's description states
  // the grade the page shows, and never one it does not (docs/aeo.md, round 3).
  if (segments[0] !== 'blog') {
    const description =
      headTags(html.split('</head>')[0]).get('description')?.[0] ?? ''
    const claimed = description.match(
      /\bgraded ([SABCDF][+-]?)(?=[\s:,.]|$)/,
    )?.[1]
    if (claimed !== (shownGrade ?? undefined)) {
      throw new Error(
        `Prerendered ${facts.page} is described as graded ${claimed ?? '(nothing)'}, but the page shows ${shownGrade ?? 'no grade'}.`,
      )
    }
  }

  if (review && !shownGrade) {
    throw new Error(
      `Prerendered ${facts.page} ships a Review rating that the page never shows as a grade.`,
    )
  }
  if (review && dishCollections.has(segments[0])) {
    assertReviewRatesShownDish({ review, document: visible, page: facts.page })
  }
  if (shownGrade) {
    if (!review) {
      throw new Error(
        `Prerendered ${facts.page} shows grade ${shownGrade} but ships no Review JSON-LD for it.`,
      )
    }

    if (!ladder) {
      throw new Error(
        `Prerendered ${facts.page} shows grade ${shownGrade} without the grade scale that explains it.`,
      )
    }
    if (printedLadder && printedLadder.join() !== ladder.join()) {
      throw new Error(
        `Prerendered ${facts.page} prints the grade scale as ${ladder.join(', ')}, but other pages print ${printedLadder.join(', ')}.`,
      )
    }
    printedLadder = ladder
    if (!ladder.includes(shownGrade)) {
      throw new Error(
        `Prerendered ${facts.page} shows grade ${shownGrade}, which is not on its printed scale.`,
      )
    }

    assertRatingMatchesGrade({
      rating: review.reviewRating,
      grade: shownGrade,
      ladder,
      page: facts.page,
    })
  }

  if (segments[0] === 'blog' && !article) {
    throw new Error(`Prerendered ${facts.page} ships no Article JSON-LD.`)
  }
  const day = dated
    ? contentDay({ block: dated, shownDates, page: facts.page })
    : publicationDay(visible)
  if (day) ownContentDates.set(facts.url, day)
}

// Each sitemap date must come from the page it describes (docs/aeo.md, C8).
const sitemapEntries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(
  (match) => ({
    loc: match[1].match(/<loc>([^<]+)<\/loc>/)?.[1],
    lastmods: [...match[1].matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map(
      (lastmod) => lastmod[1],
    ),
  }),
)

for (const { loc, lastmods } of sitemapEntries) {
  const facts = pagesByUrl.get(
    decodeURIComponent(loc.slice('https://sergn.io'.length)) || '/',
  )
  const expected = ownContentDates.get(facts.url)

  if (lastmods.length > 1) {
    throw new Error(`The sitemap gives ${loc} more than one <lastmod>.`)
  }
  if (lastmods[0] !== expected) {
    throw new Error(
      `The sitemap dates ${loc} ${lastmods[0] ?? '(none)'}, but its content says ${expected ?? 'nothing'}. Run scripts/generate-sitemap-lastmod.mjs after the prerender.`,
    )
  }
}

// The head every search result and link preview is built from
// (scripts/search-head.mjs, docs/aeo.md round 3).
const fallbackImage = 'https://sergn.io/og-image.png'
for (const facts of pageFacts) {
  const html = await readFile(path.join(outputDirectory, facts.page), 'utf8')
  const tags = headTags(html.split('</head>')[0])
  assertRobotsMeta({
    tags,
    page: facts.page,
    mayBeNoindex: facts.url === '/not-found',
  })

  if (facts.noindex) {
    // The 404 page answers every unknown URL, so it cannot claim one.
    for (const key of ['canonical', 'og:url']) {
      if (tags.has(key)) {
        throw new Error(
          `Prerendered ${facts.page} is noindex but declares ${key} ${tags.get(key)[0]}.`,
        )
      }
    }
    continue
  }

  const isDetail = facts.url.split('/').length === 3
  const section = isDetail
    ? breadcrumbTrail(jsonLdBlocks(html, facts.page), facts.page).at(-2).name
    : undefined
  assertSearchHead({
    tags,
    page: facts.page,
    url: `https://sergn.io${facts.url}`,
    section,
    siteName: 'sergn.io',
  })
  assertPreviewImageDescribed({
    tags,
    imageTags: [
      ...(html.split('<body')[1] ?? '').matchAll(/<img\b[^>]*>/g),
    ].map((match) => match[0]),
    page: facts.page,
    fallbackImage,
  })
}

assertRobotsTxt({
  text: await readFile(path.join(outputDirectory, 'robots.txt'), 'utf8'),
  sitemapUrl: 'https://sergn.io/sitemap.xml',
})

// A ranking says it is one twice, in the ItemList and in the numbered list a
// reader sees, and the two must agree on who is where (docs/aeo.md, C7).
for (const collection of collections.filter((name) => name !== 'blog')) {
  const page = pageFile(`/${collection}`)
  const html = await readFile(path.join(outputDirectory, page), 'utf8')
  const itemList = jsonLdBlocks(html, page).find(
    (block) => block['@type'] === 'ItemList',
  )

  const shown = visibleRanking(visiblePage(html), collection, page).map(
    (href) => `https://sergn.io${href}`,
  )
  const marked = (itemList?.itemListElement ?? []).map((item, index) => {
    if (item.position !== index + 1) {
      throw new Error(
        `The ${page} ItemList puts an item at position ${item.position}, expected ${index + 1}.`,
      )
    }
    return item.url
  })

  if (shown.join('\n') !== marked.join('\n')) {
    throw new Error(
      `The ${page} ItemList ranks ${marked.join(', ') || 'nothing'}, but the page shows ${shown.join(', ') || 'nothing'}.`,
    )
  }
  if (itemList && itemList.numberOfItems !== shown.length) {
    throw new Error(
      `The ${page} ItemList claims ${itemList.numberOfItems} items but the page ranks ${shown.length}.`,
    )
  }
}
