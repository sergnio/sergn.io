import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './msw'

const unanswered: string[] = []

beforeAll(() =>
  server.listen({
    onUnhandledFrame({ frame }) {
      const { request } = frame.data as { request?: Request }
      const sent = request ? `${request.method} ${request.url}` : frame.protocol
      unanswered.push(sent)
      // Throwing is what stops MSW from passing the request to the network.
      throw new Error(`No handler answered ${sent}.`)
    },
  }),
)

afterEach(() => {
  server.resetHandlers()
  const sent = unanswered.splice(0)
  if (sent.length > 0) {
    throw new Error(
      `No handler answered ${sent.join(', ')}. Declare the response with server.use(...).`,
    )
  }
})

afterAll(() => server.close())
