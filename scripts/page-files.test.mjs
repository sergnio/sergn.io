import { describe, expect, it } from 'vitest'
import { isDirectoryIndex, pageFile, pageUrl } from './page-files.mjs'

describe('pageFile', () => {
  it('serves the home page from the root index', () => {
    expect(pageFile('/')).toBe('index.html')
  })

  it('writes every other URL as a flat file named after its path', () => {
    expect(pageFile('/coffee')).toBe('coffee.html')
    expect(pageFile('/coffee/colombia-perky')).toBe(
      'coffee/colombia-perky.html',
    )
  })
})

describe('pageUrl', () => {
  it('reads the URL back out of the file a page was written to', () => {
    expect(pageUrl('index.html')).toBe('/')
    expect(pageUrl('coffee.html')).toBe('/coffee')
    expect(pageUrl('coffee/colombia-perky.html')).toBe('/coffee/colombia-perky')
  })

  it('round-trips with pageFile', () => {
    for (const url of ['/', '/wings', '/blog/a-table-for-two']) {
      expect(pageUrl(pageFile(url))).toBe(url)
    }
  })
})

describe('isDirectoryIndex', () => {
  it('allows the root index, which Netlify serves at /', () => {
    expect(isDirectoryIndex('index.html')).toBe(false)
  })

  it('flags a nested index, which Netlify serves only with a trailing slash', () => {
    expect(isDirectoryIndex('coffee/index.html')).toBe(true)
    expect(isDirectoryIndex('coffee/colombia-perky/index.html')).toBe(true)
  })

  it('leaves flat pages alone', () => {
    expect(isDirectoryIndex('coffee.html')).toBe(false)
    expect(isDirectoryIndex('blog/index-of-things.html')).toBe(false)
  })
})
