import { describe, it, expect } from 'vitest'
import { importTimeline } from './importer'
import type { BuildResult } from './types'

const validBuildResult: BuildResult = {
  version: 1,
  timezone: 'America/Los_Angeles',
  gap_threshold_minutes: 15,
  entries: [
    {
      normalized_time: '2026-03-31T22:40:00-07:00',
      raw_timestamp: '22:40',
      source: 'statement',
      incident_id: '2026-0456',
      description: 'Officers dispatched to 3rd & Pine',
      flags: ['conflict'],
    },
    {
      normalized_time: '2026-03-31T22:42:00-07:00',
      raw_timestamp: '22:42',
      source: 'cad',
      incident_id: '2026-0456',
      description: 'Dispatch acknowledged',
      flags: [],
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
      after: '2026-03-31T22:42:00-07:00',
      before: '2026-03-31T23:05:00-07:00',
      minutes: 23,
    },
  ],
}

describe('importTimeline', () => {
  it('imports valid JSON string and returns BuildResult', () => {
    const json = JSON.stringify(validBuildResult)
    const result = importTimeline(json)
    expect(result).toEqual(validBuildResult)
  })

  it('imports valid JSON object and returns BuildResult', () => {
    const result = importTimeline(validBuildResult)
    expect(result).toEqual(validBuildResult)
  })

  it('preserves entry order from JSON', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'UTC',
      gap_threshold_minutes: 10,
      entries: [
        {
          normalized_time: '2026-01-01T01:00:00Z',
          raw_timestamp: '01:00',
          source: 'statement',
          incident_id: 'A',
          description: 'First',
          flags: [],
        },
        {
          normalized_time: '2026-01-01T02:00:00Z',
          raw_timestamp: '02:00',
          source: 'cad',
          incident_id: 'B',
          description: 'Second',
          flags: [],
        },
        {
          normalized_time: '2026-01-01T03:00:00Z',
          raw_timestamp: '03:00',
          source: 'statement',
          incident_id: 'C',
          description: 'Third',
          flags: [],
        },
      ],
      conflicts: [],
      gaps: [],
    }

    const result = importTimeline(JSON.stringify(buildResult))
    expect(result.entries).toHaveLength(3)
    expect(result.entries[0].description).toBe('First')
    expect(result.entries[1].description).toBe('Second')
    expect(result.entries[2].description).toBe('Third')
  })

  it('preserves source attribution', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'America/New_York',
      gap_threshold_minutes: 20,
      entries: [
        {
          normalized_time: '2026-02-01T10:00:00-05:00',
          raw_timestamp: '10:00 AM',
          source: 'statement',
          incident_id: 'INC-001',
          description: 'Statement event',
          flags: [],
        },
        {
          normalized_time: '2026-02-01T10:05:00-05:00',
          raw_timestamp: '10:05',
          source: 'cad',
          incident_id: 'INC-001',
          description: 'CAD event',
          flags: [],
        },
      ],
      conflicts: [],
      gaps: [],
    }

    const result = importTimeline(JSON.stringify(buildResult))
    expect(result.entries[0].source).toBe('statement')
    expect(result.entries[1].source).toBe('cad')
  })

  it('rejects invalid JSON string', () => {
    expect(() => importTimeline('not valid json {')).toThrow('Invalid JSON')
  })

  it('rejects non-object root', () => {
    expect(() => importTimeline('[]')).toThrow('Expected JSON object')
  })

  it('rejects missing version', () => {
    const invalid = { ...validBuildResult, version: undefined }
    expect(() => importTimeline(invalid)).toThrow('Expected version 1')
  })

  it('rejects unsupported version', () => {
    const invalid = { ...validBuildResult, version: 2 }
    expect(() => importTimeline(invalid)).toThrow('Expected version 1, got 2')
  })

  it('rejects non-string timezone', () => {
    const invalid = { ...validBuildResult, timezone: 123 }
    expect(() => importTimeline(invalid)).toThrow('Expected timezone to be a string')
  })

  it('rejects non-number gap_threshold_minutes', () => {
    const invalid = { ...validBuildResult, gap_threshold_minutes: 'not a number' }
    expect(() => importTimeline(invalid)).toThrow('Expected gap_threshold_minutes to be a number')
  })

  it('rejects non-array entries', () => {
    const invalid = { ...validBuildResult, entries: 'not an array' }
    expect(() => importTimeline(invalid)).toThrow('Expected entries to be an array')
  })

  it('rejects entry with non-string normalized_time', () => {
    const invalid = {
      ...validBuildResult,
      entries: [
        {
          normalized_time: 123,
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'Test',
          flags: [],
        },
      ],
    }
    expect(() => importTimeline(invalid)).toThrow('Entry 0: normalized_time must be a string')
  })

  it('rejects entry with invalid source', () => {
    const invalid = {
      ...validBuildResult,
      entries: [
        {
          normalized_time: '2026-03-31T22:40:00-07:00',
          raw_timestamp: '22:40',
          source: 'invalid_source',
          incident_id: '2026-0456',
          description: 'Test',
          flags: [],
        },
      ],
    }
    expect(() => importTimeline(invalid)).toThrow("Entry 0: source must be 'statement' or 'cad'")
  })

  it('rejects entry with invalid flag', () => {
    const invalid = {
      ...validBuildResult,
      entries: [
        {
          normalized_time: '2026-03-31T22:40:00-07:00',
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'Test',
          flags: ['invalid_flag'],
        },
      ],
    }
    expect(() => importTimeline(invalid)).toThrow("Entry 0: flags[0] must be 'conflict' or 'gap'")
  })

  it('rejects conflict with missing incident_id', () => {
    const invalid = {
      ...validBuildResult,
      conflicts: [
        {
          statement_time: '22:40',
          cad_time: '22:42',
        },
      ],
    }
    expect(() => importTimeline(invalid)).toThrow('Conflict 0: incident_id must be a string')
  })

  it('rejects gap with non-number minutes', () => {
    const invalid = {
      ...validBuildResult,
      gaps: [
        {
          after: '2026-03-31T22:42:00-07:00',
          before: '2026-03-31T23:05:00-07:00',
          minutes: 'not a number',
        },
      ],
    }
    expect(() => importTimeline(invalid)).toThrow('Gap 0: minutes must be a number')
  })

  it('handles empty entries, conflicts, and gaps', () => {
    const buildResult: BuildResult = {
      version: 1,
      timezone: 'UTC',
      gap_threshold_minutes: 15,
      entries: [],
      conflicts: [],
      gaps: [],
    }

    const result = importTimeline(JSON.stringify(buildResult))
    expect(result.entries).toEqual([])
    expect(result.conflicts).toEqual([])
    expect(result.gaps).toEqual([])
  })

  it('round-trips serialized and deserialized data', () => {
    const original: BuildResult = {
      version: 1,
      timezone: 'America/Chicago',
      gap_threshold_minutes: 25,
      entries: [
        {
          normalized_time: '2026-04-15T14:30:00-05:00',
          raw_timestamp: '2:30 PM',
          source: 'statement',
          incident_id: 'INCIDENT-789',
          description: 'Officers arrived at scene',
          flags: ['conflict', 'gap'],
        },
      ],
      conflicts: [
        {
          incident_id: 'INCIDENT-789',
          statement_time: '2:30 PM',
          cad_time: '2:35 PM',
        },
      ],
      gaps: [
        {
          after: '2026-04-15T14:30:00-05:00',
          before: '2026-04-15T15:00:00-05:00',
          minutes: 30,
        },
      ],
    }

    const serialized = JSON.stringify(original)
    const deserialized = importTimeline(serialized)

    expect(deserialized).toEqual(original)
    expect(deserialized.entries.length).toBe(original.entries.length)
    expect(deserialized.entries[0].source).toBe(original.entries[0].source)
    expect(deserialized.entries[0].flags).toEqual(original.entries[0].flags)
  })
})
