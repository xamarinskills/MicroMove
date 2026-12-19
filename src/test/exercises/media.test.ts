import { describe, it, expect } from 'vitest'
import { resolveExerciseImage, resolveLocalExerciseImage } from '../../pages/ExercisePlayer/lib/media'
import type { Exercise } from '../../hooks/useExercises'

describe('Exercise media resolution (#50)', () => {
  it('prefers bundled local asset over broken Supabase storage thumbnail URL', () => {
    const exercise = {
      id: 'ex-1',
      slug: 'seated-cat-cow',
      name: 'Seated Cat-Cow',
      media: [
        {
          id: 'm-1',
          type: 'thumbnail',
          is_primary: true,
          url: 'https://yibuufuvvxdlltagsaex.supabase.co/storage/v1/object/public/exercises/seated-cat-cow/thumbnail.webp',
        },
      ],
    } as unknown as Exercise

    const local = resolveLocalExerciseImage('seated-cat-cow')
    expect(local).toBeTruthy()
    expect(local).toContain('exercise-seated-cat-cow.png')

    const resolved = resolveExerciseImage(exercise)
    expect(resolved).toBe(local)
    expect(resolved).not.toContain('supabase.co/storage')
  })

  it('falls back to DB thumbnail URL when no bundled local asset exists', () => {
    const exercise = {
      id: 'ex-2',
      slug: 'custom-unbundled-slug',
      name: 'Custom Exercise',
      media: [
        {
          id: 'm-2',
          type: 'thumbnail',
          is_primary: true,
          url: 'https://cdn.example.com/custom-thumb.webp',
        },
      ],
    } as unknown as Exercise

    expect(resolveLocalExerciseImage('custom-unbundled-slug')).toBeNull()
    expect(resolveExerciseImage(exercise)).toBe('https://cdn.example.com/custom-thumb.webp')
  })
})
