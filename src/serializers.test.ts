import { describe, it, expect } from 'vitest'
import { serializeToJSON, serializeToMarkdown } from './serializers'
import type { BuildResult } from './types'

const sampleBuildResult: BuildResult = {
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
      raw_timestamp: '03/31 22:42',
      source: 'cad',
      incident_id: '2026-0456',
      description: 'DISPATCH - disturbance',
      flags: ['conflict'],
    },
    {
      normalized_time: '2026-03-31T23:05:00-07:00',
      raw_timestamp: '23:05',
      source: 'cad',
      incident_id: '2026-0456',
      description: 'ON SCENE',
      flags: ['gap'],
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

describe('serializeToJSON', () => {
  it('returns a valid JSON string', () => {
    const result = serializeToJSON(sampleBuildResult)
    const parsed = JSON.parse(result)
    expect(parsed.version).toBe(1)
    expect(parsed.timezone).toBe('America/Los_Angeles')
  })

  it('includes all required top-level fields', () => {
    const result = JSON.parse(serializeToJSON(sampleBuildResult))
    expect(result).toHaveProperty('version')
    expect(result).toHaveProperty('timezone')
    expect(result).toHaveProperty('gap_threshold_minutes')
    expect(result).toHaveProperty('entries')
    expect(result).toHaveProperty('conflicts')
    expect(result).toHaveProperty('gaps')
  })

  it('preserves entry structure', () => {
    const result = JSON.parse(serializeToJSON(sampleBuildResult))
    expect(result.entries[0]).toHaveProperty('normalized_time')
    expect(result.entries[0]).toHaveProperty('raw_timestamp')
    expect(result.entries[0]).toHaveProperty('source')
    expect(result.entries[0]).toHaveProperty('incident_id')
    expect(result.entries[0]).toHaveProperty('description')
    expect(result.entries[0]).toHaveProperty('flags')
  })

  it('preserves conflict and gap structures', () => {
    const result = JSON.parse(serializeToJSON(sampleBuildResult))
    expect(result.conflicts[0]).toHaveProperty('incident_id')
    expect(result.conflicts[0]).toHaveProperty('statement_time')
    expect(result.conflicts[0]).toHaveProperty('cad_time')
    expect(result.gaps[0]).toHaveProperty('after')
    expect(result.gaps[0]).toHaveProperty('before')
    expect(result.gaps[0]).toHaveProperty('minutes')
  })
})

describe('serializeToMarkdown', () => {
  it('returns a string', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    expect(typeof result).toBe('string')
  })

  it('starts with summary line', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    const lines = result.split('\n')
    expect(lines[0]).toContain('3 events')
    expect(lines[0]).toContain('1 statement')
    expect(lines[0]).toContain('2 CAD')
  })

  it('includes conflict and gap counts in summary', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    const lines = result.split('\n')
    expect(lines[0]).toContain('conflict')
    expect(lines[0]).toContain('gap')
  })

  it('contains table header with correct columns', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    expect(result).toContain('| Time (TZ) | Raw Timestamp | Source | Incident ID | Description | Flags |')
  })

  it('contains table separator', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    expect(result).toContain('| --- | --- | --- | --- | --- | --- |')
  })

  it('renders entries as table rows', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    expect(result).toContain('statement')
    expect(result).toContain('cad')
    expect(result).toContain('CONFLICT')
    expect(result).toContain('GAP')
  })

  it('preserves raw timestamps in table', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    expect(result).toContain('22:40')
    expect(result).toContain('03/31 22:42')
    expect(result).toContain('23:05')
  })

  it('includes descriptions in table', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    expect(result).toContain('Officers dispatched to 3rd & Pine')
    expect(result).toContain('DISPATCH - disturbance')
    expect(result).toContain('ON SCENE')
  })

  it('formats time with timezone abbreviation', () => {
    const result = serializeToMarkdown(sampleBuildResult)
    // Should contain PT for Pacific Time
    expect(result).toContain('PT')
  })

  it('handles empty flags array', () => {
    const buildResultNoFlags = {
      ...sampleBuildResult,
      entries: [
        {
          ...sampleBuildResult.entries[0],
          flags: [],
        },
      ],
      conflicts: [],
      gaps: [],
    }
    const result = serializeToMarkdown(buildResultNoFlags)
    expect(result).toContain('2026-03-31 22:40 PT')
  })
})
