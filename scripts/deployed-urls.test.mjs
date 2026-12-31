import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '#/test/msw'
import { checkDeployedUrls, collections } from './deployed-urls.mjs'

const base = 'https://deploy-preview-1--sergnio.netlify.app'

const pages = new Map(
  collections.flatMap((collection) => [
    [`/${collection}`, `<a href="/${collection}/first">First</a>`],
    [`/${collection}/first`, '<h1>First</h1>'],
  ]),
)

const redirect = (to) =>
  new HttpResponse(null, { status: 301, headers: { location: to } })

/**
 * A deploy that answers like Netlify does for flat files: the page at its
 * own URL, a 301 from the trailing-slash form, and `layout` for anything
 * the default does not cover.
 */
const deploy = ({ moved = {}, layout = () => undefined } = {}) =>
  server.use(
    http.get(`${base}/*`, ({ request }) => {
      const { pathname } = new URL(request.url)
      const answer = layout(pathname)
      if (answer) return answer
      if (pages.has(pathname)) return HttpResponse.html(pages.get(pathname))
      if (pathname.endsWith('/') && pages.has(pathname.slice(0, -1))) {
        return redirect(`${base}${pathname.slice(0, -1)}`)
      }
      if (moved[pathname]) return redirect(moved[pathname])
      return new HttpResponse('Not found', { status: 404 })
    }),
  )

const failures = (results) =>
  results.filter((result) => !result.ok).map((result) => result.path)

describe('checking a deploy', () => {
  it('passes a site that serves every canonical URL and redirects the rest to it', async () => {
    deploy({ moved: { '/coffee/old-name': '/coffee/first' } })

    const results = await checkDeployedUrls({
      base,
      moved: [['/coffee/old-name', '/coffee/first']],
    })

    expect(failures(results)).toEqual([])
    expect(results.map((result) => result.path)).toEqual(
      expect.arrayContaining([
        '/coffee',
        '/coffee/',
        '/coffee/first',
        '/coffee/first/',
        '/coffee/old-name',
        '/this-url-does-not-exist',
      ]),
    )
  })

  it('fails a canonical URL that redirects to its trailing-slash form', async () => {
    deploy({
      // A directory index: served only at the trailing-slash URL.
      layout: (pathname) => {
        if (pathname === '/coffee') return redirect(`${base}/coffee/`)
        if (pathname === '/coffee/')
          return HttpResponse.html(pages.get('/coffee'))
        return undefined
      },
    })

    const results = await checkDeployedUrls({ base })

    expect(failures(results)).toEqual(['/coffee', '/coffee/'])
  })

  it('fails a trailing-slash URL that falls through to the 404 page', async () => {
    deploy({
      layout: (pathname) =>
        pathname === '/wings/'
          ? new HttpResponse('Not found', { status: 404 })
          : undefined,
    })

    const results = await checkDeployedUrls({ base })

    expect(failures(results)).toEqual(['/wings/'])
  })

  it('fails a renamed slug that no longer redirects', async () => {
    deploy()

    const results = await checkDeployedUrls({
      base,
      moved: [['/blog/old-name', '/blog/first']],
    })

    expect(failures(results)).toEqual(['/blog/old-name'])
  })

  it('fails an unknown URL that answers 200', async () => {
    deploy({
      layout: (pathname) =>
        pathname === '/this-url-does-not-exist'
          ? HttpResponse.html('<h1>Home</h1>')
          : undefined,
    })

    const results = await checkDeployedUrls({ base })

    expect(failures(results)).toEqual(['/this-url-does-not-exist'])
  })

  it('skips the detail check for a collection with nothing published', async () => {
    deploy({
      layout: (pathname) =>
        pathname === '/reubens' ? HttpResponse.html('<p>Soon.</p>') : undefined,
    })

    const results = await checkDeployedUrls({ base })

    expect(failures(results)).toEqual([])
    expect(results.filter((result) => result.skipped)).toEqual([
      expect.objectContaining({ path: '/reubens/<slug>' }),
    ])
  })
})
