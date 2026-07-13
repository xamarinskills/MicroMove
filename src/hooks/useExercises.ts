import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ROUTES } from '../lib/api'

// ── API shapes ────────────────────────────────────────────────────────────────

export interface ExerciseCategory {
  id:          string
  slug:        string         // 'neck-upper-back' | 'lower-back-core' | ...
  name:        string         // 'Neck & Upper Back', ...
  icon:        string         // emoji
  color?:      string
  theme_color?: string        // hex color from API e.g. '#C8F135'
}

export interface ExerciseStep {
  text:  string
  order: number
}

export interface ExerciseMedia {
  id:         string
  url:        string
  type:       'thumbnail' | 'gif' | 'video' | 'image'
  is_primary: boolean
  sort_order: number
  // Video-specific metadata stored as JSONB on exercise_media rows
  metadata?:  {
    step_order?: number      // 1-based step index this video belongs to
    duration_sec?: number    // actual video duration (populated on first play if needed)
    source?: 'gdrive' | 'supabase' | 'local'
    [key: string]: unknown
  }
}

export interface ExerciseMetadata {
  calories:           number
  met:                number
  desk_friendly:      boolean
  pain_relief_rating: number
}

export interface Exercise {
  id:            string
  slug:          string
  name:          string
  description:   string
  instructions:  string               // legacy newline-separated string
  steps_json:    ExerciseStep[]       // [{text, order}] — 5 steps per exercise
  category:      ExerciseCategory
  difficulty:    'beginner' | 'intermediate' | 'advanced'
  duration_sec:  number
  reps_default:  number | null
  sets_default:  number | null
  muscle_groups: string[]
  pain_areas:    string[]             // e.g. ['Lower Back', 'Disc Compression']
  metadata:      ExerciseMetadata
  media:         ExerciseMedia[]      // real Supabase Storage .webp URLs
  is_featured:   boolean
  is_favourite?: boolean
}

export interface ExerciseListResponse {
  exercises:   Exercise[]
  total:       number
  page:        number
  limit:       number
  total_pages: number   // API returns total_pages, NOT pages
}

export type DifficultyFilter = 'all' | 'beginner' | 'intermediate' | 'advanced'

// ── Debounce helper ───────────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ── Main hook ─────────────────────────────────────────────────────────────────

export function useExercises(initialLimit = 10) {
  const qc = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  // ── Filter state — search query synced with URL search params ──────────────
  const search = searchParams.get('search') ?? ''
  const setSearch = (val: string) => {
    setSearchParams(prev => {
      if (val) {
        prev.set('search', val)
      } else {
        prev.delete('search')
      }
      return prev
    }, { replace: true })
  }

  const [category,   setCategory]   = useState<string>('all')  // stores slug or 'all'
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all')
  const [page,       setPage]       = useState(1)
  const [sortBy,     setSortBy]     = useState<string>('display_order')
  const [sortOrder,  setSortOrder]  = useState<'asc' | 'desc'>('asc')

  // Reset to page 1 whenever filters change
  useEffect(() => { setPage(1) }, [search, category, difficulty, sortBy, sortOrder])

  const debouncedSearch = useDebounce(search, 300)

  // ── Categories — cache forever (slug list never changes at runtime) ──────────
  const categoriesQuery = useQuery<ExerciseCategory[]>({
    queryKey: ['exercise-categories'],
    queryFn:  () => api.get<ExerciseCategory[]>(ROUTES.EX.categories),
    staleTime: Infinity,
  })

  // ── Resolve selected slug → category UUID for the API (needs ?category=UUID) ─
  const categoryId = (() => {
    if (category === 'all') return null
    return categoriesQuery.data?.find(c => c.slug === category)?.id ?? null
  })()

  // ── Exercise list ───────────────────────────────────────────────────────────
  const exercisesQuery = useQuery<ExerciseListResponse>({
    queryKey: ['exercises', debouncedSearch, category, difficulty, page, sortBy, sortOrder, initialLimit],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: String(initialLimit) })
      if (debouncedSearch)          params.set('search',     debouncedSearch)
      if (categoryId)               params.set('category',   categoryId)      // UUID required
      if (difficulty !== 'all')     params.set('difficulty', difficulty)
      if (sortBy)                   params.set('sortBy',     sortBy)
      if (sortOrder)                params.set('sortOrder',  sortOrder)
      return api.get<ExerciseListResponse>(`${ROUTES.EX.list}?${params}`)
    },
    // Don't fire category queries until categories have loaded (so we have the UUID)
    enabled: category === 'all' || !!categoryId,
    placeholderData: (prev) => prev,
  })

  // ── Favourites ──────────────────────────────────────────────────────────────
  const favouritesQuery = useQuery<Exercise[]>({
    queryKey: ['exercise-favourites'],
    queryFn:  () => api.get<Exercise[]>(ROUTES.EX.favourites),
    staleTime: 0,  // always fetch fresh after invalidation
  })

  // ── Optimistic add favourite ────────────────────────────────────────────────
  const addFav = useMutation({
    mutationFn: (id: string) => api.post(ROUTES.EX.addFav(id), {}),

    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['exercise-favourites'] })
      const prev = qc.getQueryData<Exercise[]>(['exercise-favourites']) ?? []

      // Optimistically add: find full exercise obj from page cache or use stub
      const ex = exercisesQuery.data?.exercises.find(e => e.id === id)
      const stub = ex ?? ({ id } as Exercise)
      if (!prev.some(f => f.id === id)) {
        qc.setQueryData<Exercise[]>(['exercise-favourites'], [...prev, stub])
      }
      return { prev }
    },

    onError: (_err, _id, ctx) => {
      if (ctx?.prev !== undefined) {
        qc.setQueryData(['exercise-favourites'], ctx.prev)
      }
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['exercise-favourites'] })
    },
  })

  // ── Optimistic remove favourite ─────────────────────────────────────────────
  const removeFav = useMutation({
    mutationFn: (id: string) => api.delete(ROUTES.EX.removeFav(id)),

    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['exercise-favourites'] })
      const prev = qc.getQueryData<Exercise[]>(['exercise-favourites']) ?? []
      qc.setQueryData<Exercise[]>(
        ['exercise-favourites'],
        prev.filter(f => f.id !== id)
      )
      return { prev }
    },

    onError: (_err, _id, ctx) => {
      if (ctx?.prev !== undefined) {
        qc.setQueryData(['exercise-favourites'], ctx.prev)
      }
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['exercise-favourites'] })
    },
  })

  // ── Derived helpers ─────────────────────────────────────────────────────────
  const isFavourite = useCallback(
    (id: string) => favouritesQuery.data?.some(f => f.id === id) ?? false,
    [favouritesQuery.data]
  )

  const toggleFavourite = useCallback(
    (id: string) => {
      if (isFavourite(id)) removeFav.mutate(id)
      else                 addFav.mutate(id)
    },
    [isFavourite, addFav, removeFav]
  )

  return {
    // filter state
    search,        setSearch,
    category,      setCategory,
    difficulty,    setDifficulty,
    page,          setPage,
    sortBy,        setSortBy,
    sortOrder,     setSortOrder,

    // queries
    categories:   categoriesQuery,
    exercises:    exercisesQuery,
    favourites:   favouritesQuery,

    // actions
    isFavourite,
    toggleFavourite,

    // computed
    favouriteCount: favouritesQuery.data?.length ?? 0,
  }
}
