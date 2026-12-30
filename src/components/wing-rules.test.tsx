// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { formatDate } from '#/lib/formatters'
import { renderPage } from '#/test/render'
import constitution from '../../docs/wings-constitution.md?raw'
import { WingRules } from './wing-rules'

afterEach(cleanup)

const renderRules = () => renderPage(<WingRules />, '/wings/how-we-rank')

describe('how wings are ranked', () => {
  it('is headed by its title and leads back to the wings list', async () => {
    await renderRules()

    expect(
      screen.getByRole('heading', { level: 1, name: 'How wings are ranked' }),
    ).toBeTruthy()
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(
      within(crumbs).getByRole('link', { name: 'Wings' }).getAttribute('href'),
    ).toBe('/wings')
  })

  it('explains how the number and the letter work together', async () => {
    await renderRules()

    const section = screen.getByRole('region', {
      name: 'A number and a letter',
    })
    expect(
      within(section).getByText(/personal ranking, best first/),
    ).toBeTruthy()
    expect(
      within(section).getByText(/not be disappointed by anything in S tier/),
    ).toBeTruthy()
    expect(
      within(section).getByText(/every S ranks above every A/),
    ).toBeTruthy()
  })

  it('gives every core principle in the constitution its own section', async () => {
    await renderRules()

    const principles = [...constitution.matchAll(/^### [IVX]+\. (.+)$/gm)].map(
      (match) => match[1],
    )

    expect(principles.length).toBeGreaterThan(0)
    for (const principle of principles) {
      expect(screen.getByRole('region', { name: principle })).toBeTruthy()
    }
  })

  it('shows the constitution version it was written from', async () => {
    await renderRules()

    const [, version, amended] =
      constitution.match(
        /\*\*Version\*\*: (\S+) \|.*\*\*Last Amended\*\*: (\d{4}-\d{2}-\d{2})/,
      ) ?? []

    expect(
      screen.getByText(`Rules version ${version}, last changed`, {
        exact: false,
      }),
    ).toBeTruthy()
    expect(screen.getByText(formatDate(amended)!)).toBeTruthy()
  })
})
