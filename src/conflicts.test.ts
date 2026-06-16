import { describe, it, expect } from 'vitest'
import { detectConflicts } from './conflicts'
import type { TimelineEntry } from './types'

describe('detectConflicts', () => {
  it('detects conflict when statement and CAD share same incident_id with differing normalized times', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0456',
        description: 'Officers dispatched',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '2026-0456',
        description: 'Dispatch acknowledged',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(1)
    expect(result.conflicts[0]).toEqual({
      incident_id: '2026-0456',
      statement_time: '22:40',
      cad_time: '22:42',
    })
    expect(result.entryIndicesWithConflicts).toEqual(new Set([0, 1]))
  })

  it('does not detect conflict when normalized times are equal', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0456',
        description: 'Event',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'cad',
        incident_id: '2026-0456',
        description: 'Event',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(0)
    expect(result.entryIndicesWithConflicts.size).toBe(0)
  })

  it('does not detect conflict with different incident_ids', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0456',
        description: 'Event 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '2026-0789',
        description: 'Event 2',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(0)
  })

  it('does not detect conflict when incident_id is empty', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '',
        description: 'Event without incident',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '',
        description: 'Event without incident',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(0)
  })

  it('detects multiple conflicts with different incident_ids', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0001',
        description: 'Event 1a',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '2026-0001',
        description: 'Event 1b',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T23:00:00-07:00',
        raw_timestamp: '23:00',
        source: 'statement',
        incident_id: '2026-0002',
        description: 'Event 2a',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T23:05:00-07:00',
        raw_timestamp: '23:05',
        source: 'cad',
        incident_id: '2026-0002',
        description: 'Event 2b',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(2)
    expect(result.conflicts[0]).toEqual({
      incident_id: '2026-0001',
      statement_time: '22:40',
      cad_time: '22:42',
    })
    expect(result.conflicts[1]).toEqual({
      incident_id: '2026-0002',
      statement_time: '23:00',
      cad_time: '23:05',
    })
  })

  it('generates all pairings when multiple statement or CAD entries for same incident', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0001',
        description: 'Statement 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:41:00-07:00',
        raw_timestamp: '22:41',
        source: 'statement',
        incident_id: '2026-0001',
        description: 'Statement 2',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '2026-0001',
        description: 'CAD 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:43:00-07:00',
        raw_timestamp: '22:43',
        source: 'cad',
        incident_id: '2026-0001',
        description: 'CAD 2',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(4)
    expect(result.entryIndicesWithConflicts).toEqual(new Set([0, 1, 2, 3]))
  })

  it('returns empty result when no entries', () => {
    const result = detectConflicts([])
    expect(result.conflicts).toHaveLength(0)
    expect(result.entryIndicesWithConflicts.size).toBe(0)
  })

  it('returns empty result when only statement entries', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0001',
        description: 'Event 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'statement',
        incident_id: '2026-0002',
        description: 'Event 2',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(0)
  })

  it('returns empty result when only CAD entries', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'cad',
        incident_id: '2026-0001',
        description: 'Event 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '2026-0002',
        description: 'Event 2',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(0)
  })

  it('correctly identifies entry indices for conflicting entries', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T22:40:00-07:00',
        raw_timestamp: '22:40',
        source: 'statement',
        incident_id: '2026-0001',
        description: 'Statement event',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:50:00-07:00',
        raw_timestamp: '22:50',
        source: 'statement',
        incident_id: '2026-0002',
        description: 'Different incident',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:42:00-07:00',
        raw_timestamp: '22:42',
        source: 'cad',
        incident_id: '2026-0001',
        description: 'CAD event',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T22:51:00-07:00',
        raw_timestamp: '22:51',
        source: 'cad',
        incident_id: '2026-0003',
        description: 'Another incident',
        flags: [],
      },
    ]

    const result = detectConflicts(entries)
    expect(result.conflicts).toHaveLength(1)
    expect(result.entryIndicesWithConflicts).toEqual(new Set([0, 2]))
  })
})
