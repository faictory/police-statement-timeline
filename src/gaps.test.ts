import { describe, it, expect } from 'vitest'
import { detectGaps } from './gaps'
import type { TimelineEntry } from './types'

describe('detectGaps', () => {
  it('flags gaps strictly greater than threshold', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'Event 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:20:00Z',
        raw_timestamp: '10:20',
        source: 'cad',
        incident_id: '001',
        description: 'Event 2',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps).toHaveLength(1)
    expect(gaps[0].minutes).toBe(20)
    expect(entries[1].flags).toContain('gap')
  })

  it('does not flag gaps at threshold', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'Event 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:15:00Z',
        raw_timestamp: '10:15',
        source: 'cad',
        incident_id: '001',
        description: 'Event 2',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps).toHaveLength(0)
    expect(entries[1].flags).not.toContain('gap')
  })

  it('does not flag gaps below threshold', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'Event 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:10:00Z',
        raw_timestamp: '10:10',
        source: 'cad',
        incident_id: '001',
        description: 'Event 2',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps).toHaveLength(0)
    expect(entries[1].flags).not.toContain('gap')
  })

  it('ignores non-CAD events when calculating gaps', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:05:00Z',
        raw_timestamp: '10:05',
        source: 'statement',
        incident_id: '001',
        description: 'Statement 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:25:00Z',
        raw_timestamp: '10:25',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 2',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    // Gap is 25 minutes (between CAD events), so should be flagged
    expect(gaps).toHaveLength(1)
    expect(gaps[0].minutes).toBe(25)
    expect(entries[2].flags).toContain('gap')
  })

  it('handles multiple gaps', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:20:00Z',
        raw_timestamp: '10:20',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 2',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:50:00Z',
        raw_timestamp: '10:50',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 3',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps).toHaveLength(2)
    expect(gaps[0].minutes).toBe(20)
    expect(gaps[1].minutes).toBe(30)
    expect(entries[1].flags).toContain('gap')
    expect(entries[2].flags).toContain('gap')
  })

  it('returns Gap objects with correct structure', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:20:00Z',
        raw_timestamp: '10:20',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 2',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps[0]).toHaveProperty('after')
    expect(gaps[0]).toHaveProperty('before')
    expect(gaps[0]).toHaveProperty('minutes')
    expect(gaps[0].after).toBe('2026-03-31T10:00:00Z')
    expect(gaps[0].before).toBe('2026-03-31T10:20:00Z')
  })

  it('raising threshold above largest gap removes all gap flags', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:20:00Z',
        raw_timestamp: '10:20',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 2',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:50:00Z',
        raw_timestamp: '10:50',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 3',
        flags: [],
      },
    ]

    // With threshold 15, both gaps (20 and 30 minutes) are flagged
    const gapsLowThreshold = detectGaps(entries, 15)
    expect(gapsLowThreshold).toHaveLength(2)
    expect(entries[1].flags).toContain('gap')
    expect(entries[2].flags).toContain('gap')

    // Reset flags for next test
    entries[1].flags = []
    entries[2].flags = []

    // With threshold 100, both gaps are now ignored (above the threshold)
    const gapsHighThreshold = detectGaps(entries, 100)
    expect(gapsHighThreshold).toHaveLength(0)
    expect(entries[1].flags).not.toContain('gap')
    expect(entries[2].flags).not.toContain('gap')
  })

  it('handles edge case with single CAD event', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'cad',
        incident_id: '001',
        description: 'CAD 1',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps).toHaveLength(0)
  })

  it('handles edge case with no CAD events', () => {
    const entries: TimelineEntry[] = [
      {
        normalized_time: '2026-03-31T10:00:00Z',
        raw_timestamp: '10:00',
        source: 'statement',
        incident_id: '001',
        description: 'Statement 1',
        flags: [],
      },
      {
        normalized_time: '2026-03-31T10:20:00Z',
        raw_timestamp: '10:20',
        source: 'statement',
        incident_id: '001',
        description: 'Statement 2',
        flags: [],
      },
    ]

    const gaps = detectGaps(entries, 15)
    expect(gaps).toHaveLength(0)
  })
})
