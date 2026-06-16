import type { TimelineEntry, Gap } from './types'

export function detectGaps(
  entries: TimelineEntry[],
  thresholdMinutes: number
): Gap[] {
  // Filter to CAD events only, keeping track of their indices in the original array
  const cadIndices: number[] = []
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].source === 'cad') {
      cadIndices.push(i)
    }
  }

  const gaps: Gap[] = []

  // Check consecutive CAD events for gaps
  for (let i = 0; i < cadIndices.length - 1; i++) {
    const currentIndex = cadIndices[i]
    const nextIndex = cadIndices[i + 1]

    const current = entries[currentIndex]
    const next = entries[nextIndex]

    const currentTime = new Date(current.normalized_time).getTime()
    const nextTime = new Date(next.normalized_time).getTime()

    const diffMs = nextTime - currentTime
    const diffMinutes = diffMs / (1000 * 60)

    // Gap is flagged only when strictly greater than threshold
    if (diffMinutes > thresholdMinutes) {
      gaps.push({
        after: current.normalized_time,
        before: next.normalized_time,
        minutes: Math.round(diffMinutes),
      })
      // Flag the later CAD entry
      if (!next.flags.includes('gap')) {
        next.flags.push('gap')
      }
    }
  }

  return gaps
}
