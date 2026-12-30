import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { http } from 'msw'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { server } from './msw'

describe('a request no handler answers', () => {
  const reachedNetwork: string[] = []
  const liveService = createServer((request, response) => {
    reachedNetwork.push(`${request.method} ${request.url}`)
    response.end()
  })

  beforeAll(
    () =>
      new Promise<void>((resolve) => {
        liveService.listen(0, '127.0.0.1', resolve)
      }),
  )

  afterAll(async () => {
    await new Promise((resolve) => liveService.close(resolve))
    // Checked here because `it.fails` would swallow a failed assertion.
    expect(reachedNetwork).toEqual([])
  })

  const liveUrl = () => {
    const { port } = liveService.address() as AddressInfo
    return `http://127.0.0.1:${port}/unanswered`
  }

  it.fails(
    'fails its test even when the code catches the refusal',
    async () => {
      await fetch(liveUrl()).catch(() => {})
    },
  )

  it.fails(
    'fails its test when a matching handler returns nothing',
    async () => {
      server.use(http.get(liveUrl(), () => undefined))
      await fetch(liveUrl()).catch(() => {})
    },
  )
})
