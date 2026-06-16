export interface NormalizedTime {
  normalized_time: string
  raw_timestamp: string
}

// Determines if a given date is in US DST period (2nd Sunday March to 1st Sunday November)
function isUSTimezoneDST(year: number, month: number, day: number): boolean {
  // DST starts on 2nd Sunday of March
  const dstStart = getDSTStartDate(year)
  // DST ends on 1st Sunday of November
  const dstEnd = getDSTEndDate(year)

  const date = new Date(year, month - 1, day)
  return date >= dstStart && date < dstEnd
}

function getDSTStartDate(year: number): Date {
  // Find 2nd Sunday in March
  let sundayCount = 0
  for (let day = 1; day <= 31; day++) {
    const d = new Date(year, 2, day) // March = month 2
    if (d.getDay() === 0) {
      sundayCount++
      if (sundayCount === 2) {
        return d
      }
    }
  }
  return new Date(year, 2, 1)
}

function getDSTEndDate(year: number): Date {
  // Find 1st Sunday in November
  for (let day = 1; day <= 7; day++) {
    const d = new Date(year, 10, day) // November = month 10
    if (d.getDay() === 0) {
      return d
    }
  }
  return new Date(year, 10, 1)
}

function getTimezoneOffset(timezone: string, year: number, month: number, day: number): string {
  switch (timezone) {
    case 'UTC':
      return '+00:00'
    case 'America/Los_Angeles':
      return isUSTimezoneDST(year, month, day) ? '-07:00' : '-08:00'
    case 'America/New_York':
      return isUSTimezoneDST(year, month, day) ? '-04:00' : '-05:00'
    case 'America/Chicago':
      return isUSTimezoneDST(year, month, day) ? '-05:00' : '-06:00'
    case 'America/Phoenix':
      // Arizona does not observe DST
      return '-07:00'
    default:
      throw new Error(`Unsupported timezone: ${timezone}`)
  }
}

// Parse time from various formats: "22:40", "22:40:30", etc.
function parseTimeComponents(timeStr: string): { hour: number; minute: number; second: number } {
  const match = timeStr.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/)
  if (!match) {
    throw new Error(`Could not parse time from: ${timeStr}`)
  }

  return {
    hour: parseInt(match[1], 10),
    minute: parseInt(match[2], 10),
    second: parseInt(match[3] || '0', 10),
  }
}

// Extract date components from raw timestamp if present
function extractDateComponents(
  rawTimestamp: string
): { year?: number; month?: number; day?: number } {
  // Try to match patterns like "03/31", "3/31", "03/31 22:40", etc.
  const dateMatch = rawTimestamp.match(/(\d{1,2})\/(\d{1,2})/)
  if (dateMatch) {
    const month = parseInt(dateMatch[1], 10)
    const day = parseInt(dateMatch[2], 10)
    // Assume current year (2026) if not specified
    return { year: 2026, month, day }
  }

  return {}
}

export function normalizeTime(
  rawTimestamp: string,
  timezone: string,
  dateContext?: { year?: number; month?: number; day?: number }
): NormalizedTime {
  // Parse the time from the raw timestamp
  const { hour, minute, second } = parseTimeComponents(rawTimestamp)

  // Extract date from raw timestamp or use provided context
  const extractedDate = extractDateComponents(rawTimestamp)

  // Combine extracted date with provided context (context takes precedence)
  let year = dateContext?.year ?? extractedDate.year ?? 2026
  let month = dateContext?.month ?? extractedDate.month ?? 3
  let day = dateContext?.day ?? extractedDate.day ?? 31

  // Validate date components
  if (month < 1 || month > 12) {
    month = 3
  }
  if (day < 1 || day > 31) {
    day = 31
  }

  // Get the timezone offset for this date
  const offset = getTimezoneOffset(timezone, year, month, day)

  // Format as ISO-8601 with offset
  const dateStr = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
  const normalized_time = `${dateStr}T${timeStr}${offset}`

  return {
    normalized_time,
    raw_timestamp: rawTimestamp,
  }
}
