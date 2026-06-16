import type { BuildResult } from './types'

export function serializeToJSON(buildResult: BuildResult): string {
  return JSON.stringify(buildResult, null, 2)
}

function formatTimeForMarkdown(normalizedTime: string, timezone: string): string {
  // Parse ISO 8601 format: "2026-03-31T22:40:00-07:00"
  // Extract date/time and offset from the string directly
  const match = normalizedTime.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/)
  if (!match) {
    return normalizedTime
  }

  const year = match[1]
  const month = match[2]
  const day = match[3]
  const hours = match[4]
  const minutes = match[5]

  // Get timezone abbreviation based on timezone string
  const tzAbbr = getTimezoneAbbr(timezone)

  // Format: "2026-03-31 22:40 PT"
  return `${year}-${month}-${day} ${hours}:${minutes} ${tzAbbr}`
}

function getTimezoneAbbr(timezone: string): string {
  // Map timezone to abbreviation
  // These are simplified abbreviations; for DST-aware ones, we'd need a full database
  const abbrs: Record<string, string> = {
    UTC: 'UTC',
    'America/Los_Angeles': 'PT',
    'America/New_York': 'ET',
    'America/Chicago': 'CT',
    'America/Phoenix': 'MT',
  }
  return abbrs[timezone] || timezone
}

export function serializeToMarkdown(buildResult: BuildResult): string {
  const { entries, timezone } = buildResult

  // Build summary line
  const statementCount = entries.filter((e) => e.source === 'statement').length
  const cadCount = entries.filter((e) => e.source === 'cad').length
  const conflictCount = buildResult.conflicts.length
  const gapCount = buildResult.gaps.length

  const summary =
    `${entries.length} events (${statementCount} statement, ${cadCount} CAD)` +
    (conflictCount > 0 ? ` · ${conflictCount} conflict${conflictCount !== 1 ? 's' : ''}` : '') +
    (gapCount > 0 ? ` · ${gapCount} gap${gapCount !== 1 ? 's' : ''} (> ${buildResult.gap_threshold_minutes} min)` : '')

  // Build table header
  const header =
    '| Time (TZ) | Raw Timestamp | Source | Incident ID | Description | Flags |'
  const separator = '| --- | --- | --- | --- | --- | --- |'

  // Build table rows
  const rows = entries.map((entry) => {
    const formattedTime = formatTimeForMarkdown(entry.normalized_time, timezone)
    const flags = entry.flags
      .map((flag) => flag.toUpperCase())
      .join(' ')

    return (
      `| ${formattedTime} | ${entry.raw_timestamp} | ${entry.source} | ` +
      `${entry.incident_id} | ${entry.description} | ${flags} |`
    )
  })

  return [summary, '', header, separator, ...rows].join('\n')
}
