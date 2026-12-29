import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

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

  it.fails(
    'fails its test even when the code catches the refusal',
    async () => {
      const { port } = liveService.address() as AddressInfo
      await fetch(`http://127.0.0.1:${port}/unanswered`).catch(() => {})
    },
  )
})
