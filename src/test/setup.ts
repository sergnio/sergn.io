import { afterAll, afterEach, beforeAll } from 'vitest'
import { server, unanswered } from './msw'

beforeAll(() =>
  server.listen({
    // HTTP is refused in msw.ts, so only other protocols, like WebSocket, get here.
    onUnhandledFrame: ({ frame }) => {
      unanswered.push(frame.protocol)
      // Throwing is what stops MSW from passing the frame to the network.
      throw new Error(`No handler answered a ${frame.protocol} connection.`)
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
