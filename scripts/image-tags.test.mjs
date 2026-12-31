import { describe, expect, it } from 'vitest'
import { assertImageTag, imageTags } from './image-tags.mjs'

const page = 'wings/x.html'

const img = (attributes) =>
  `<img ${Object.entries({
    alt: 'Wings glazed in honey hot sauce',
    height: '900',
    loading: 'lazy',
    src: 'https://cdn.example.com/a.jpg',
    width: '1200',
    ...attributes,
  })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ')}/>`

const check = (attributes) => () =>
  assertImageTag({ tag: img(attributes), page })

describe('a prerendered image', () => {
  it('passes with alt text, a size and a loading strategy', () => {
    expect(check({})).not.toThrow()
  })

  it('may be decorative, with an empty alt', () => {
    expect(check({ alt: '' })).not.toThrow()
  })

  it('fails with no alt attribute at all', () => {
    expect(check({ alt: undefined })).toThrow(/without an alt attribute/)
  })

  it('fails without intrinsic width and height', () => {
    expect(check({ height: undefined })).toThrow(/width and height/)
  })

  it('fails without a declared loading strategy', () => {
    expect(check({ loading: undefined })).toThrow(/lazy or eager/)
  })

  it('passes eager with high fetch priority, and fails eager without it', () => {
    expect(check({ loading: 'eager', fetchpriority: 'high' })).not.toThrow()
    expect(check({ loading: 'eager' })).toThrow(/disagree/)
  })

  it('fails a srcset with no sizes, and passes one with sizes', () => {
    expect(check({ srcset: 'a.jpg 600w, b.jpg 1200w' })).toThrow(/sizes/)
    expect(
      check({ srcset: 'a.jpg 600w, b.jpg 1200w', sizes: '100vw' }),
    ).not.toThrow()
  })
})

describe('the images on a page', () => {
  it('are found in document order', () => {
    const first = img({ alt: 'First' })
    const second = img({ alt: '' })

    expect(imageTags(`<p>${first}</p><div>${second}</div>`)).toEqual([
      first,
      second,
    ])
  })
})
