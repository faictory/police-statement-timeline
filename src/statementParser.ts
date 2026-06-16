import type { RawEvent } from './types'

export interface StatementParseResult {
  events: RawEvent[]
  skipped_count: number
}

export function parseStatement(text: string): StatementParseResult {
  const lines = text.split('\n')
  const events: RawEvent[] = []
  let skipped_count = 0
  let extractedDate: string | undefined

  for (const line of lines) {
    // Skip empty lines silently
    if (!line.trim()) {
      continue
    }

    // Try to extract date from header-like lines (e.g., "March 31, 2026")
    if (!extractedDate) {
      const dateMatch = line.match(
        /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}/i
      )
      if (dateMatch) {
        extractedDate = dateMatch[0]
      }
    }

    // Try to extract a clock time (24-hour or 12-hour format)
    const timeMatch = extractTime(line)
    if (!timeMatch) {
      skipped_count++
      continue
    }

    // Extract incident ID token: #2026-0456, CAD 2026-0456, incident 2026-0456
    const incidentMatch = line.match(
      /#(\d{4}-\d{4})|CAD\s+(\d{4}-\d{4})|incident\s+(\d{4}-\d{4})/i
    )
    const incident_id = incidentMatch
      ? incidentMatch[1] || incidentMatch[2] || incidentMatch[3]
      : undefined

    // Remove time and incident token from line to get description
    let description = line
    // Remove the time (preserve the exact raw string for raw_timestamp)
    description = description.replace(timeMatch.raw, '').trim()
    // Remove incident ID token if present
    if (incident_id) {
      description = description.replace(/#\s*\d{4}-\d{4}/i, '').trim()
      description = description.replace(/CAD\s+\d{4}-\d{4}/i, '').trim()
      description = description.replace(/incident\s+\d{4}-\d{4}/i, '').trim()
    }

    const event: RawEvent = {
      source: 'statement',
      raw_timestamp: timeMatch.raw,
      incident_id,
      description,
    }

    // Attach date if extracted (for downstream normalization)
    if (extractedDate) {
      ;(event as any).date = extractedDate
    }

    events.push(event)
  }

  return { events, skipped_count }
}

interface TimeMatch {
  raw: string
}

function extractTime(line: string): TimeMatch | null {
  // 12-hour format: HH:MM[:SS] AM/PM or HH:MM[:SS] am/pm (e.g., 10:40 PM, 10:40:30 PM)
  // Hour range: 1-12 (with optional leading zero for 01-09)
  const match12h = line.match(
    /\b(0?[1-9]|1[0-2]):[0-5][0-9](?::[0-5][0-9])?\s*([AP]M|[ap]m)\b/
  )
  if (match12h) {
    return { raw: match12h[0] }
  }

  // 24-hour format: HH:MM[:SS] where HH is 0-23 (e.g., 22:40, 10:30, 22:40:30)
  // Only matches if NOT followed by AM/PM
  const match24h = line.match(/\b([0-1]?[0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?\b/)
  if (match24h) {
    return { raw: match24h[0] }
  }

  return null
}
