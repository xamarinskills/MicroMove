// src/test/utils.tsx
// Shared render wrapper: QueryClient + BrowserRouter per test (no shared state)
import { ReactNode } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

function makeQC() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
}

interface WrapperProps { children: ReactNode; initialPath?: string }

function AllProviders({ children, initialPath = '/' }: WrapperProps) {
  return (
    <QueryClientProvider client={makeQC()}>
      <MemoryRouter initialEntries={[initialPath]}>
        {children}
      </MemoryRouter>
    </QueryClientProvider>
  )
}

export function renderWithProviders(
  ui: React.ReactElement,
  { initialPath = '/', ...opts }: RenderOptions & { initialPath?: string } = {}
) {
  return render(ui, {
    wrapper: ({ children }) => <AllProviders initialPath={initialPath}>{children}</AllProviders>,
    ...opts,
  })
}

export { screen, waitFor, fireEvent, act } from '@testing-library/react'
export { userEvent } from '@testing-library/user-event'
