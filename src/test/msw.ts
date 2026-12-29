import { setupServer } from 'msw/node'

/**
 * Stands in for every outside service a test would otherwise reach. It starts
 * with no handlers: each test declares the responses it needs with
 * `server.use(...)`, and `src/test/setup.ts` fails any request nobody declared.
 *
 * It sees `fetch` and Node's `http`, not `@sanity/client`, which sends through
 * its own copy of `undici`. Tests read Sanity content from the fixtures instead.
 */
export const server = setupServer()
