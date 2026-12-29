import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'

export const unanswered: string[] = []

// Runs after every handler a test declares, so it also catches a handler that
// matches but returns nothing, which MSW would otherwise send to the network.
const refuseUnanswered = http.all('*', ({ request }) => {
  unanswered.push(`${request.method} ${request.url}`)
  return HttpResponse.error()
})

export const server = setupServer(refuseUnanswered)
