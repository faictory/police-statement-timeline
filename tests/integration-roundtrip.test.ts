import { describe, it, expect } from 'vitest'
import { buildTimeline } from '../src/timeline'
import { serializeToJSON, serializeToMarkdown } from '../src/serializers'
import { importTimeline } from '../src/importer'
import type { BuildResult } from '../src/types'

describe('Integration: JSON export/import round-trip', () => {
  it('round-trip reproduces entry ordering and source attributions', () => {
    const statementText = `March 31, 2026
22:40 Officers dispatched to 3rd & Pine #2026-0456
22:45 Officers arrived at scene #2026-0456`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:42:00,2026-0456,DISPATCH - disturbance
2026-03-31 23:05:00,2026-0456,ON SCENE`

    const original = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)

    const serialized = serializeToJSON(original)
    const imported = importTimeline(serialized)

    expect(imported.entries.length).toBe(original.entries.length)
    expect(imported.entries).toEqual(original.entries)
    expect(imported.timezone).toBe(original.timezone)
    expect(imported.gap_threshold_minutes).toBe(original.gap_threshold_minutes)
    expect(imported.version).toBe(original.version)
    expect(imported.conflicts).toEqual(original.conflicts)
    expect(imported.gaps).toEqual(original.gaps)
  })

  it('preserves entry order after round-trip', () => {
    const statementText = `March 31, 2026
22:40 First event #INC-001
22:50 Second event #INC-002
23:00 Third event #INC-003`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:45:00,INC-001,CAD first
2026-03-31 22:55:00,INC-002,CAD second`

    const original = buildTimeline(statementText, cadCsvText, 'America/New_York', 20)

    const imported = importTimeline(JSON.parse(serializeToJSON(original)))

    expect(imported.entries.length).toBe(original.entries.length)
    for (let i = 0; i < original.entries.length; i++) {
      expect(imported.entries[i].normalized_time).toBe(original.entries[i].normalized_time)
      expect(imported.entries[i].description).toBe(original.entries[i].description)
    }
  })

  it('preserves source attribution after round-trip', () => {
    const statementText = `March 31, 2026
22:40 Statement event #INC-001
22:50 Another statement #INC-002`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:45:00,INC-001,CAD event
2026-03-31 22:55:00,INC-002,Another CAD`

    const original = buildTimeline(statementText, cadCsvText, 'America/Chicago', 15)

    const imported = importTimeline(serializeToJSON(original))

    const statementEntries = imported.entries.filter((e) => e.source === 'statement')
    const cadEntries = imported.entries.filter((e) => e.source === 'cad')

    expect(statementEntries.length).toBe(original.entries.filter((e) => e.source === 'statement').length)
    expect(cadEntries.length).toBe(original.entries.filter((e) => e.source === 'cad').length)

    for (let i = 0; i < imported.entries.length; i++) {
      expect(imported.entries[i].source).toBe(original.entries[i].source)
    }
  })

  it('handles empty timeline round-trip', () => {
    const statementText = ''
    const cadCsvText = 'timestamp,incident_id,description\n'

    const original = buildTimeline(statementText, cadCsvText, 'UTC', 10)

    const imported = importTimeline(serializeToJSON(original))

    expect(imported.entries).toEqual(original.entries)
    expect(imported.entries).toHaveLength(0)
  })

  it('preserves conflict information after round-trip', () => {
    const statementText = `March 31, 2026
22:40 Officers dispatched #2026-0456
22:45 Officers arrived #2026-0456`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:42:00,2026-0456,DISPATCH
2026-03-31 23:05:00,2026-0456,ON SCENE`

    const original = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)

    const imported = importTimeline(serializeToJSON(original))

    expect(imported.conflicts).toEqual(original.conflicts)
    expect(imported.conflicts.length).toBe(original.conflicts.length)
  })

  it('preserves gap information after round-trip', () => {
    const statementText = `March 31, 2026
22:40 Event one #INC-001
23:00 Event two #INC-002`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:41:00,INC-001,CAD one
2026-03-31 23:30:00,INC-002,CAD two`

    const original = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)

    const imported = importTimeline(JSON.stringify(original))

    expect(imported.gaps).toEqual(original.gaps)
  })

  it('JSON string and object import produce identical results', () => {
    const statementText = `March 31, 2026
22:40 Event #INC-001`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:45:00,INC-001,CAD event`

    const original = buildTimeline(statementText, cadCsvText, 'America/Phoenix', 15)
    const serialized = serializeToJSON(original)

    const importedFromString = importTimeline(serialized)
    const importedFromObject = importTimeline(JSON.parse(serialized))

    expect(importedFromString).toEqual(importedFromObject)
  })
})

describe('Integration: Markdown export mirrors timeline columns', () => {
  it('markdown contains all required table columns in correct order', () => {
    const statementText = `March 31, 2026
22:40 Statement event #INC-001`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:45:00,INC-001,CAD event`

    const buildResult = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)
    const markdown = serializeToMarkdown(buildResult)

    expect(markdown).toContain('| Time (TZ) | Raw Timestamp | Source | Incident ID | Description | Flags |')
    const columnOrder = markdown.match(/\| (.*) \|/)?.[1]
    expect(columnOrder).toContain('Time (TZ)')
    expect(columnOrder?.indexOf('Raw Timestamp')).toBeGreaterThan(columnOrder?.indexOf('Time (TZ)') || -1)
  })

  it('markdown has one row per entry in correct order', () => {
    const statementText = `March 31, 2026
22:40 First event #INC-001
22:45 Second event #INC-002
22:50 Third event #INC-003`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:42:00,INC-001,CAD first
2026-03-31 22:47:00,INC-002,CAD second`

    const buildResult = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)
    const markdown = serializeToMarkdown(buildResult)

    const lines = markdown.split('\n')
    const tableRows = lines.filter((line) => line.startsWith('| ') && !line.includes('Time (TZ)') && !line.includes('---'))

    expect(tableRows.length).toBe(buildResult.entries.length)
  })

  it('markdown summary line precedes table', () => {
    const statementText = `March 31, 2026
22:40 Event one #INC-001
22:45 Event two #INC-002`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:43:00,INC-001,CAD one`

    const buildResult = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)
    const markdown = serializeToMarkdown(buildResult)

    const lines = markdown.split('\n')
    const summaryLineIndex = 0
    const headerIndex = lines.findIndex((line) => line.includes('Time (TZ)'))

    expect(summaryLineIndex).toBeLessThan(headerIndex)
    expect(lines[summaryLineIndex]).toContain('events')
  })

  it('markdown row contains all entry data: time, raw timestamp, source, incident id, description', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'America/Los_Angeles',
      gap_threshold_minutes: 15,
      entries: [
        {
          normalized_time: '2026-03-31T22:40:00-07:00',
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'Officers dispatched',
          flags: [],
        },
      ],
      conflicts: [],
      gaps: [],
    }

    const markdown = serializeToMarkdown(buildResult)

    expect(markdown).toContain('22:40')
    expect(markdown).toContain('statement')
    expect(markdown).toContain('2026-0456')
    expect(markdown).toContain('Officers dispatched')
  })

  it('markdown summary contains event counts per source', () => {
    const statementText = `March 31, 2026
22:40 Statement event one #INC-001
22:45 Statement event two #INC-002
22:50 Statement event three #INC-003`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:42:00,INC-001,CAD event one
2026-03-31 22:47:00,INC-002,CAD event two`

    const buildResult = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)
    const markdown = serializeToMarkdown(buildResult)

    const lines = markdown.split('\n')
    const summaryLine = lines[0]

    expect(summaryLine).toContain('5 events')
    expect(summaryLine).toContain('3 statement')
    expect(summaryLine).toContain('2 CAD')
  })

  it('markdown summary includes conflict count when present', () => {
    const statementText = `March 31, 2026
22:40 Event #INC-001
22:45 Event #INC-001`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:42:00,INC-001,CAD event`

    const buildResult = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)
    const markdown = serializeToMarkdown(buildResult)

    const summaryLine = markdown.split('\n')[0]

    if (buildResult.conflicts.length > 0) {
      expect(summaryLine).toContain('conflict')
    }
  })

  it('markdown summary includes gap count when present', () => {
    const statementText = `March 31, 2026
22:40 Event one #INC-001
23:10 Event two #INC-002`

    const cadCsvText = `timestamp,incident_id,description
2026-03-31 22:41:00,INC-001,CAD one`

    const buildResult = buildTimeline(statementText, cadCsvText, 'America/Los_Angeles', 15)
    const markdown = serializeToMarkdown(buildResult)

    const summaryLine = markdown.split('\n')[0]

    if (buildResult.gaps.length > 0) {
      expect(summaryLine).toContain('gap')
    }
  })

  it('markdown rows display flags (conflict, gap) in uppercase', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'America/Los_Angeles',
      gap_threshold_minutes: 15,
      entries: [
        {
          normalized_time: '2026-03-31T22:40:00-07:00',
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'Event with conflict',
          flags: ['conflict'],
        },
        {
          normalized_time: '2026-03-31T23:05:00-07:00',
          raw_timestamp: '23:05',
          source: 'cad',
          incident_id: '2026-0456',
          description: 'Event with gap',
          flags: ['gap'],
        },
        {
          normalized_time: '2026-04-01T00:00:00-07:00',
          raw_timestamp: '00:00',
          source: 'statement',
          incident_id: '2026-0457',
          description: 'Event with multiple flags',
          flags: ['conflict', 'gap'],
        },
      ],
      conflicts: [
        {
          incident_id: '2026-0456',
          statement_time: '22:40',
          cad_time: '22:42',
        },
      ],
      gaps: [
        {
          after: '2026-03-31T22:40:00-07:00',
          before: '2026-03-31T23:05:00-07:00',
          minutes: 25,
        },
      ],
    }

    const markdown = serializeToMarkdown(buildResult)
    const lines = markdown.split('\n')
    const tableRows = lines.filter((line) => line.includes('Event with'))

    expect(markdown).toContain('CONFLICT')
    expect(markdown).toContain('GAP')
    for (const row of tableRows) {
      const flags = row.match(/\| ([^|]*) \|$/)?.[1] || ''
      if (flags.trim()) {
        expect(flags).toMatch(/^[A-Z\s]+$/)
      }
    }
  })

  it('markdown table with no flags shows empty flag cells', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'America/Los_Angeles',
      gap_threshold_minutes: 15,
      entries: [
        {
          normalized_time: '2026-03-31T22:40:00-07:00',
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'Event without flags',
          flags: [],
        },
      ],
      conflicts: [],
      gaps: [],
    }

    const markdown = serializeToMarkdown(buildResult)
    const lines = markdown.split('\n')
    const dataRow = lines.find((line) => line.includes('Event without flags'))

    expect(dataRow).toBeDefined()
    const flagsSection = dataRow?.split('|').pop()?.trim()
    expect(flagsSection).toBe('')
  })

  it('markdown formats timestamps with timezone abbreviation', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'America/Los_Angeles',
      gap_threshold_minutes: 15,
      entries: [
        {
          normalized_time: '2026-03-31T22:40:00-07:00',
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'PT event',
          flags: [],
        },
      ],
      conflicts: [],
      gaps: [],
    }

    const markdown = serializeToMarkdown(buildResult)

    expect(markdown).toContain('PT')
    expect(markdown).toContain('2026-03-31')
    expect(markdown).toContain('22:40')
  })

  it('markdown table structure is valid for all timezones', () => {
    const timezones = ['UTC', 'America/Los_Angeles', 'America/New_York', 'America/Chicago', 'America/Phoenix']

    for (const tz of timezones) {
      const buildResult: BuildResult = {
        version: 1,
        timezone: tz,
        gap_threshold_minutes: 15,
        entries: [
          {
            normalized_time: '2026-03-31T22:40:00-07:00',
            raw_timestamp: '22:40',
            source: 'statement',
            incident_id: 'INC-001',
            description: 'Test event',
            flags: [],
          },
        ],
        conflicts: [],
        gaps: [],
      }

      const markdown = serializeToMarkdown(buildResult)

      expect(markdown).toContain('| Time (TZ) | Raw Timestamp | Source | Incident ID | Description | Flags |')
      expect(markdown).toContain('| --- | --- | --- | --- | --- | --- |')
    }
  })
})
