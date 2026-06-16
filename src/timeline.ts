import type { TimelineEntry, BuildResult, RawEvent } from './types'
import { parseCADCSV } from './csvParser'
import { parseStatement } from './statementParser'
import { normalizeTime } from './timeNormalizer'
import { detectConflicts } from './conflicts'
import { detectGaps } from './gaps'

function parseMonthName(monthName: string): number {
  const months: { [key: string]: number } = {
    january: 1,
    february: 2,
    march: 3,
    april: 4,
    may: 5,
    june: 6,
    july: 7,
    august: 8,
    september: 9,
    october: 10,
    november: 11,
    december: 12,
  }
  return months[monthName.toLowerCase()] || 3
}

function extractDateContext(dateStr: string): {
  year?: number
  month?: number
  day?: number
} {
  // Parse "March 31, 2026" or "March 31 2026" format
  const match = dateStr.match(
    /(\w+)\s+(\d{1,2}),?\s+(\d{4})/
  )
  if (match) {
    return {
      month: parseMonthName(match[1]),
      day: parseInt(match[2], 10),
      year: parseInt(match[3], 10),
    }
  }
  return {}
}

export function buildTimeline(
  statementText: string,
  cadCsvText: string,
  timezone: string,
  gapThresholdMinutes: number
): BuildResult {
  // Parse CSV (propagate rejection if timestamp column missing)
  const cadEvents = parseCADCSV(cadCsvText)

  // Parse statements
  const statementResult = parseStatement(statementText)
  const statementEvents = statementResult.events

  // Combine all raw events
  const allRawEvents: (RawEvent & { date?: string })[] = [
    ...statementEvents,
    ...cadEvents,
  ]

  // Normalize times and create timeline entries
  const entries: TimelineEntry[] = allRawEvents.map((event) => {
    // Extract date context from statement if available
    const dateContext = event.date ? extractDateContext(event.date) : undefined

    // Normalize the time
    const normalized = normalizeTime(event.raw_timestamp, timezone, dateContext)

    return {
      normalized_time: normalized.normalized_time,
      raw_timestamp: normalized.raw_timestamp,
      source: event.source,
      incident_id: event.incident_id || '',
      description: event.description,
      flags: [],
    }
  })

  // Sort by normalized time ascending
  entries.sort((a, b) => a.normalized_time.localeCompare(b.normalized_time))

  // Detect conflicts and mark conflicting entries
  const { conflicts, entryIndicesWithConflicts } = detectConflicts(entries)
  for (const index of entryIndicesWithConflicts) {
    if (!entries[index].flags.includes('conflict')) {
      entries[index].flags.push('conflict')
    }
  }

  // Detect gaps and mark gap entries
  const gaps = detectGaps(entries, gapThresholdMinutes)

  return {
    version: 1,
    timezone,
    gap_threshold_minutes: gapThresholdMinutes,
    entries,
    conflicts,
    gaps,
  }
}
