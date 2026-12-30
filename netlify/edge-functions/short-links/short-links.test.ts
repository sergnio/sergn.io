import { HttpResponse, http } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '#/test/msw'
import redirectShortLink, { SHORT_LINKS, config } from './short-links'
import type { EdgeContext } from './short-links'

const GOATCOUNTER_COUNT_API = 'https://sergnio.goatcounter.com/api/v0/count'

/** Answers GoatCounter's count API and keeps every request it receives. */
const goatCounter = (
  response: () => Response = () => new Response(null, { status: 202 }),
) => {
  const received: Request[] = []
  server.use(
    http.post(GOATCOUNTER_COUNT_API, ({ request }) => {
      received.push(request)
      return response()
    }),
  )
  return received
}

const scan = (
  path: string,
  { token }: { token?: string } = { token: 'test-token' },
) => {
  vi.stubGlobal('Netlify', { env: { get: () => token } })
  const pending: Array<Promise<unknown>> = []
  const context: EdgeContext = {
    ip: '203.0.113.7',
    waitUntil: (promise) => pending.push(promise),
  }
  const request = new Request(`https://sergn.io${path}`, {
    headers: { 'user-agent': 'iPhone Camera' },
  })
  const response = redirectShortLink(request, context)
  return { response, counted: Promise.all(pending) }
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('short links', () => {
  it('routes every short link, and only those, to the edge function', () => {
    expect(config.path).toEqual(Object.keys(SHORT_LINKS))
  })

  it('redirects /ai to the class page without caching', async () => {
    goatCounter()
    const { response, counted } = scan('/ai')
    // Settled here, so this scan's count cannot reach the next test's handler.
    await counted

    expect(response?.status).toBe(302)
    expect(response?.headers.get('location')).toBe(SHORT_LINKS['/ai'])
    expect(response?.headers.get('cache-control')).toBe('no-store')
  })

  it('counts the scan in GoatCounter with the visitor details', async () => {
    const received = goatCounter()
    const { counted } = scan('/ai')
    await counted

    expect(received).toHaveLength(1)
    expect(received[0].headers.get('authorization')).toBe('Bearer test-token')
    expect(await received[0].json()).toEqual({
      hits: [
        {
          path: '/ai',
          title: 'QR: /ai',
          ip: '203.0.113.7',
          user_agent: 'iPhone Camera',
          ref: '',
        },
      ],
    })
  })

  it('still redirects when GoatCounter is down', async () => {
    const received = goatCounter(() => HttpResponse.error())
    const { response, counted } = scan('/ai')
    await counted

    expect(response?.status).toBe(302)
    expect(received).toHaveLength(1)
  })

  it('still redirects when GoatCounter rejects the count', async () => {
    const received = goatCounter(
      () => new Response('invalid token', { status: 401 }),
    )
    const { response, counted } = scan('/ai')
    await counted

    expect(response?.status).toBe(302)
    expect(received).toHaveLength(1)
  })

  it('still redirects, without counting, when the token is missing', async () => {
    const received = goatCounter()
    const { response, counted } = scan('/ai', {})
    await counted

    expect(response?.status).toBe(302)
    expect(received).toHaveLength(0)
  })

  it('passes through paths that are not short links', () => {
    expect(scan('/coffee').response).toBeUndefined()
  })
})
