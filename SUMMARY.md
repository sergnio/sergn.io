# Issue #63: MSW for outbound requests in Vitest

Fixes #63. Rules followed: [TESTING.md](TESTING.md).

## Scope assumption

The issue asked for MSW and React Testing Library. The owner's comment on #63 moves the React Testing Library part to #101 ("This issue keeps the MSW part"), and RTL and user-event are already installed and used (`wing-detail`, `back-to-list-link`, `wings-page.intro` tests). So this change covers MSW only and leaves the `renderToStaticMarkup` component tests to #101.

## What I did

- Added `msw` 3.0.13 as an exact-pinned dev dependency. The lockfile was regenerated with npm 10 on Node 22, as `mise.toml` requires.
- `src/test/msw.ts`: one shared `setupServer()` with no default handlers. Each test declares the responses it needs with `server.use(...)`.
- `src/test/setup.ts`, registered as `setupFiles` in `vitest.config.ts`: starts the server, resets handlers after each test, and closes it after the file. A request that no handler answers is refused, and `afterEach` fails the test that sent it. That holds even when the code under test catches the error, as the short-links function does. Without this, a request to a live service could pass silently.
- Converted `netlify/edge-functions/short-links/short-links.test.ts` from `vi.stubGlobal('fetch', vi.fn())` to an MSW handler on GoatCounter's count API. The tests now check the request GoatCounter actually receives (the `Authorization` header and the JSON body) instead of the arguments passed to a mock. A down GoatCounter is `HttpResponse.error()`.
  - Added one case: the redirect still happens when GoatCounter rejects the count (401). This was untested before.
  - The redirect test now awaits its count. Under MSW, its unawaited request was landing in the next test's handler. The old `mockReset` hid this.
- TESTING.md 1.0.0 to 1.1.0 (minor version, new rule, per its Governance section): outbound HTTP in unit and integration tests is answered with an MSW handler, not a `fetch` stub, and an unanswered request fails the test. It also notes the Sanity limitation below.

## What I did not do

- **No MSW example for Sanity.** I tried testing `fetchCollection` against a mocked Sanity API, but MSW cannot intercept `@sanity/client` in Node. Its transport, `get-it` 9, calls the `undici` npm package's `fetch` with its own dispatcher, not `globalThis.fetch` or `http`. The trial request went past MSW to the real `api.sanity.io` (a fake project id, so it got a 404). I removed the trial test. Covering Sanity would mean forcing Vitest to resolve `get-it`'s browser build, or using undici's `MockAgent`. Neither fits "keep the setup minimal". Sanity reads stay tested on the fixtures, and both TESTING.md and `src/test/msw.ts` say so.
- No other tests converted. `short-links` was the only test that stubbed a network call. The other stubs (`IntersectionObserver` in `wings-page.intro`, the fake Studio client in `studio/schemaTypes/recommendation-status.test.ts`) are not HTTP.
- No browser (service worker) MSW setup and no `msw/vite` plugin. Nothing needs mocking in dev or e2e. Playwright already stubs third parties with `page.route` (`e2e/tracker-stub.ts`).
- Not committed. AGENTS.md requires `github-account personal` before committing, and that command is not installed in this sandbox. Nothing was pushed.

## Test results

- `npm test`: 21 files, 254 tests pass (253 before; the new one is the GoatCounter 401 case).
- `npm run lint`, `npm run typecheck`, `npx prettier --check .`: clean.
- Mutation checks on `short-links.ts`: changing `Bearer` to `Token` fails the "counts the scan" test, and removing the `catch` fails the "GoatCounter is down" test.
- Guard checks: a test that sends a request no handler answers and swallows the error fails with `No handler answered GET https://example.com/x`. Removing the GoatCounter handler from the redirect test makes that test fail the same way.
- `npm run test:e2e`: **not run**. Chromium could not be installed because the sandbox disk is full (127 MB free of 20 GB, `ENOSPC` while extracting). This change touches only Vitest setup and one Vitest test, so e2e is not affected, but it is unverified here.

## Review first

1. `src/test/setup.ts`: the `onUnhandledFrame` callback and the `afterEach` throw. This is the one piece beyond the stock MSW recipe. It exists so swallowed errors cannot hide a live request. MSW 3 renamed `onUnhandledRequest` to `onUnhandledFrame`.
2. The new TESTING.md rule and the Sanity caveat in section IX. Make sure the wording is what you want binding.
3. `short-links.test.ts`: whether asserting on `received` requests reads better than the old `mock.calls`.
