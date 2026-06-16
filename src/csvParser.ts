import type { RawEvent } from './types'

export function parseCADCSV(csvText: string): RawEvent[] {
  const lines = csvText.trim().split('\n')

  if (lines.length < 1) {
    throw new Error(
      'CAD CSV is missing a recognized timestamp column (expected one of: timestamp, time, datetime, call_time).'
    )
  }

  // Parse header row
  const headerLine = lines[0]
  const headers = parseCSVLine(headerLine)

  // Find recognized columns (case-insensitive matching)
  const timestampHeaderNames = ['timestamp', 'time', 'datetime', 'call_time']
  const incidentIdHeaderNames = ['incident_id', 'incident', 'cad_id', 'call_id']
  const descriptionHeaderNames = ['description', 'nature', 'event', 'disposition']

  const timestampColIndex = headers.findIndex((h) =>
    timestampHeaderNames.includes(h.toLowerCase())
  )
  const incidentIdColIndex = headers.findIndex((h) =>
    incidentIdHeaderNames.includes(h.toLowerCase())
  )
  const descriptionColIndex = headers.findIndex((h) =>
    descriptionHeaderNames.includes(h.toLowerCase())
  )

  // Timestamp column is required
  if (timestampColIndex === -1) {
    throw new Error(
      'CAD CSV is missing a recognized timestamp column (expected one of: timestamp, time, datetime, call_time).'
    )
  }

  // Parse data rows
  const events: RawEvent[] = []
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const values = parseCSVLine(line)

    const event: RawEvent = {
      source: 'cad',
      raw_timestamp: values[timestampColIndex] || '',
      incident_id: incidentIdColIndex !== -1 ? values[incidentIdColIndex] || '' : '',
      description: descriptionColIndex !== -1 ? values[descriptionColIndex] || '' : '',
    }

    events.push(event)
  }

  return events
}

function parseCSVLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const nextChar = line[i + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      fields.push(current)
      current = ''
    } else {
      current += char
    }
  }

  fields.push(current)
  return fields
}
