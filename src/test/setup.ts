/// <reference types="vitest/globals" />
// src/test/setup.ts — runs before every test file
import '@testing-library/jest-dom'
import { server } from './mocks/server'

// Start MSW before all tests, reset handlers between tests, close after all
beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

// ── Browser API polyfills required by JSDOM ───────────────────────────────────

// Cursor component and media queries use window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

// Some chart/animation components use ResizeObserver
window.ResizeObserver = window.ResizeObserver || class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
