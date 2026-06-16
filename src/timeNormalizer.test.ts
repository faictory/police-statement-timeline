import { describe, it, expect } from 'vitest'
import { normalizeTime } from './timeNormalizer'

describe('normalizeTime', () => {
  it('handles canonical case: 22:40 in Los Angeles on DST date', () => {
    const result = normalizeTime('22:40', 'America/Los_Angeles', {
      year: 2026,
      month: 3,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-03-31T22:40:00-07:00')
    expect(result.raw_timestamp).toBe('22:40')
  })

  it('preserves raw_timestamp round-trip', () => {
    const raw = '03/31 22:40:30'
    const result = normalizeTime(raw, 'America/Los_Angeles')
    expect(result.raw_timestamp).toBe(raw)
  })

  it('changes offset when timezone switches', () => {
    const dateContext = { year: 2026, month: 3, day: 31 }

    const laResult = normalizeTime('22:40', 'America/Los_Angeles', dateContext)
    const nyResult = normalizeTime('22:40', 'America/New_York', dateContext)

    expect(laResult.normalized_time).toBe('2026-03-31T22:40:00-07:00')
    expect(nyResult.normalized_time).toBe('2026-03-31T22:40:00-04:00')
  })

  it('handles UTC timezone', () => {
    const result = normalizeTime('22:40', 'UTC', {
      year: 2026,
      month: 3,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-03-31T22:40:00+00:00')
  })

  it('handles Chicago timezone with DST', () => {
    const result = normalizeTime('22:40', 'America/Chicago', {
      year: 2026,
      month: 3,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-03-31T22:40:00-05:00')
  })

  it('handles Phoenix timezone without DST', () => {
    const result = normalizeTime('22:40', 'America/Phoenix', {
      year: 2026,
      month: 3,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-03-31T22:40:00-07:00')
  })

  it('respects dateContext precedence over extracted date', () => {
    const result = normalizeTime('03/15 22:40', 'America/Los_Angeles', {
      year: 2026,
      month: 3,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-03-31T22:40:00-07:00')
  })

  it('applies default date when none provided', () => {
    const result = normalizeTime('22:40', 'America/Los_Angeles')
    // Default is 2026-03-31
    expect(result.normalized_time).toBe('2026-03-31T22:40:00-07:00')
  })

  it('parses time with seconds', () => {
    const result = normalizeTime('22:40:30', 'America/Los_Angeles', {
      year: 2026,
      month: 3,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-03-31T22:40:30-07:00')
  })

  it('handles winter time (non-DST) for Los Angeles', () => {
    const result = normalizeTime('22:40', 'America/Los_Angeles', {
      year: 2026,
      month: 12,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-12-31T22:40:00-08:00')
  })

  it('handles winter time (non-DST) for New York', () => {
    const result = normalizeTime('22:40', 'America/New_York', {
      year: 2026,
      month: 12,
      day: 31,
    })
    expect(result.normalized_time).toBe('2026-12-31T22:40:00-05:00')
  })
})
