import type { TempoSpan } from '../../rhythm-module/theory/tempo.ts'
import { sanitizeTempoMap } from '../../rhythm-module/theory/tempo.ts'
import { clampBpm } from '../../rhythm-module/theory/duration.ts'

export type TempoRecipe =
  | { kind: 'ascending'; start: number; step: number; barsEach: number; count: number }
  | { kind: 'descending'; start: number; step: number; barsEach: number; count: number }
  | { kind: 'pyramid'; start: number; step: number; barsEach: number; count: number }
  | { kind: 'alternating'; slow: number; fast: number; barsEach: number; count: number }

export function spansFromRecipe(recipe: TempoRecipe, fallbackBpm: number): TempoSpan[] {
  const barsEach = clampCount(recipe.kind === 'alternating' ? recipe.barsEach : recipe.barsEach, 1, 16)
  const count = clampCount('count' in recipe ? recipe.count : 4, 1, 12)
  const spans: TempoSpan[] = []
  if (recipe.kind === 'ascending' || recipe.kind === 'descending') {
    const sign = recipe.kind === 'ascending' ? 1 : -1
    const step = Math.max(1, Math.round(recipe.step))
    for (let index = 0; index < count; index += 1) {
      spans.push({ bars: barsEach, bpm: clampBpm(recipe.start + sign * step * index) })
    }
  } else if (recipe.kind === 'pyramid') {
    const step = Math.max(1, Math.round(recipe.step))
    const up: TempoSpan[] = []
    for (let index = 0; index < count; index += 1) up.push({ bars: barsEach, bpm: clampBpm(recipe.start + step * index) })
    const down = up.slice(0, -1).reverse()
    spans.push(...up, ...down)
  } else {
    const pairs = clampCount(recipe.count, 1, 8)
    for (let index = 0; index < pairs; index += 1) {
      spans.push({ bars: barsEach, bpm: clampBpm(recipe.slow) })
      spans.push({ bars: barsEach, bpm: clampBpm(recipe.fast) })
    }
  }
  return sanitizeTempoMap(spans, fallbackBpm)
}

export function oneTempoPerBar(barCount: number, bpm: number): TempoSpan[] {
  const count = clampCount(barCount, 1, 8)
  return sanitizeTempoMap(
    Array.from({ length: count }, () => ({ bars: 1, bpm })),
    bpm,
  )
}

/** The beginner ladder from the practice plan: 50 up to 70, then back to 50. */
export function beginnerLadder(): TempoSpan[] {
  return spansFromRecipe({ kind: 'ascending', start: 50, step: 5, barsEach: 4, count: 5 }, 50).concat([{ bars: 4, bpm: 50 }])
}

function clampCount(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.round(value)))
}
