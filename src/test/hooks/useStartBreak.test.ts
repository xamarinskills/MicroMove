// src/test/hooks/useStartBreak.test.ts
// Tests for the shared useStartBreak hook (Phase 6)

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// ── Mocks ────────────────────────────────────────────────────────────────────
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<any>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

const mockMutate = vi.fn()
vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual<any>('@tanstack/react-query')
  return {
    ...actual,
    useMutation: () => ({ mutate: mockMutate }),
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  }
})

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'tok' } } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() })),
    removeChannel: vi.fn(),
  },
}))

import { useStartBreak } from '../../hooks/useStartBreak'

// ─────────────────────────────────────────────────────────────────────────────
describe('useStartBreak hook', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
    mockMutate.mockClear()
  })

  it('navigates to exercise slug when session has exercise_slug', () => {
    const { result } = renderHook(() => useStartBreak())
    const session = { id: 'sess-1', exercise_slug: 'seated-cat-cow' }
    act(() => { result.current(session) })
    expect(mockNavigate).toHaveBeenCalledWith('/exercise/seated-cat-cow/start')
  })

  it('appends ?autostart=true when autostart option is true', () => {
    const { result } = renderHook(() => useStartBreak())
    const session = { id: 'sess-1', exercise_slug: 'shoulder-rolls' }
    act(() => { result.current(session, { autostart: true }) })
    expect(mockNavigate).toHaveBeenCalledWith('/exercise/shoulder-rolls/start?autostart=true')
  })

  it('PATCHes session when session has an id', () => {
    const { result } = renderHook(() => useStartBreak())
    const session = { id: 'sess-abc', exercise_slug: 'neck-stretch' }
    act(() => { result.current(session) })
    expect(mockMutate).toHaveBeenCalledWith('sess-abc')
  })

  it('falls back to /schedule when no session provided', () => {
    const { result } = renderHook(() => useStartBreak())
    act(() => { result.current(undefined) })
    expect(mockNavigate).toHaveBeenCalledWith('/schedule')
  })

  it('slugifies exercise name when no explicit slug is present', () => {
    const { result } = renderHook(() => useStartBreak())
    const session = { id: 'sess-2', exercise: 'Seated Cat Cow' }
    act(() => { result.current(session) })
    expect(mockNavigate).toHaveBeenCalledWith('/exercise/seated-cat-cow/start')
  })
})
