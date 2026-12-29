import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

export const getRouter = () => {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // Prerendered data only changes on deploy, so Back redraws from memory.
    defaultStaleTime: Infinity,
    defaultPreloadStaleTime: Infinity,
    defaultGcTime: Infinity,
    defaultPreloadGcTime: Infinity,
  })
  if (!router.isServer) showSafariSwipePreview()
  return router
}

/** The router's 'manual' makes Safari blank the page uncovered by a back swipe. No router option avoids it. */
const showSafariSwipePreview = () => {
  window.history.scrollRestoration = 'auto'
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
