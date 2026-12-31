import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { assertRobotsTxt, parseRobotsTxt } from './robots-txt.mjs'

const sitemapUrl = 'https://sergn.io/sitemap.xml'
const check = (text) => () => assertRobotsTxt({ text, sitemapUrl })

describe('robots.txt', () => {
  it('accepts the file the site ships', () => {
    expect(check(readFileSync('public/robots.txt', 'utf8'))).not.toThrow()
  })

  it('groups consecutive user agents and reads fields case-insensitively', () => {
    const { groups, sitemaps } = parseRobotsTxt(
      'User-agent: GPTBot\nuser-agent: CCBot # training\nDisallow: /\n\nUSER-AGENT: *\nAllow: /\nSitemap: https://sergn.io/sitemap.xml\n',
    )

    expect(groups).toEqual([
      {
        agents: ['gptbot', 'ccbot'],
        rules: [{ field: 'disallow', path: '/' }],
      },
      { agents: ['*'], rules: [{ field: 'allow', path: '/' }] },
    ])
    expect(sitemaps).toEqual([sitemapUrl])
  })

  it('accepts a named bot being blocked while everyone else may crawl', () => {
    expect(
      check(
        `User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`,
      ),
    ).not.toThrow()
  })

  it('rejects a file that does not advertise the sitemap', () => {
    expect(check('User-agent: *\nAllow: /\n')).toThrow(/Sitemap line/)
  })

  it('rejects a sitemap line pointing somewhere else', () => {
    expect(
      check('User-agent: *\nAllow: /\nSitemap: https://sergn.io/other.xml\n'),
    ).toThrow(/Sitemap line/)
  })

  it('rejects a file with no group for every other crawler', () => {
    expect(
      check(`User-agent: Googlebot\nAllow: /\nSitemap: ${sitemapUrl}\n`),
    ).toThrow(/no group for User-agent: \*/)
  })

  it('rejects blocking the whole site for every crawler', () => {
    expect(
      check(`User-agent: *\nDisallow: /\nSitemap: ${sitemapUrl}\n`),
    ).toThrow(/disallows the whole site/)
  })

  it('accepts blocking one path for every crawler', () => {
    expect(
      check(`User-agent: *\nDisallow: /drafts\nSitemap: ${sitemapUrl}\n`),
    ).not.toThrow()
  })
})
