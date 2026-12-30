import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

/**
 * Renders a page component inside a real TanStack router, so its links get the
 * hrefs the site builds instead of a mock's guess (TESTING.md III). Resolves
 * once the router has drawn the page's h1.
 */
export const renderPage = async (page: ReactNode, path = '/') => {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => page }),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
}
