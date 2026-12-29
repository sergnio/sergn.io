import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './msw'

// No test may reach a live service (TESTING.md IX). A request no handler
// answers is refused, and the test that sent it fails even when the code
// under test catches the refusal.
const unanswered: string[] = []

beforeAll(() =>
  server.listen({
    onUnhandledFrame({ frame, defaults }) {
      const { request } = frame.data as { request?: Request }
      unanswered.push(
        request ? `${request.method} ${request.url}` : frame.protocol,
      )
      defaults.error()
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
