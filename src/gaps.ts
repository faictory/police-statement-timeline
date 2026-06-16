import type { TimelineEntry, Gap } from './types'

export function detectGaps(
  entries: TimelineEntry[],
  thresholdMinutes: number
): Gap[] {
  // Filter to CAD events only
  const cadEntries = entries.filter((e) => e.source === 'cad')

  const gaps: Gap[] = []

  // Check consecutive CAD events for gaps
  for (let i = 0; i < cadEntries.length - 1; i++) {
    const current = cadEntries[i]
    const next = cadEntries[i + 1]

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
    }
  }

  return gaps
}
