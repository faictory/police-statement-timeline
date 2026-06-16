import { describe, it, expect } from 'vitest'
import { parseStatement } from './statementParser'

describe('parseStatement', () => {
  it('extracts 24-hour times', () => {
    const result = parseStatement('22:40 Officers dispatched')
    expect(result.events).toHaveLength(1)
    expect(result.events[0]?.raw_timestamp).toBe('22:40')
  })

  it('extracts 12-hour times with AM', () => {
    const result = parseStatement('10:40 AM Officers arrived')
    expect(result.events).toHaveLength(1)
    expect(result.events[0]?.raw_timestamp).toBe('10:40 AM')
  })

  it('extracts 12-hour times with PM', () => {
    const result = parseStatement('10:40 PM Officers left')
    expect(result.events).toHaveLength(1)
    expect(result.events[0]?.raw_timestamp).toBe('10:40 PM')
  })

  it('extracts 12-hour times with lowercase am/pm', () => {
    const result = parseStatement('10:40 pm Officers left')
    expect(result.events).toHaveLength(1)
    expect(result.events[0]?.raw_timestamp).toBe('10:40 pm')
  })

  it('captures incident ID with hash prefix', () => {
    const result = parseStatement('22:40 #2026-0456 Officers dispatched')
    expect(result.events[0]?.incident_id).toBe('2026-0456')
  })

  it('captures incident ID with CAD prefix', () => {
    const result = parseStatement('22:40 CAD 2026-0456 Officers dispatched')
    expect(result.events[0]?.incident_id).toBe('2026-0456')
  })

  it('captures incident ID with incident prefix', () => {
    const result = parseStatement('22:40 incident 2026-0456 Officers dispatched')
    expect(result.events[0]?.incident_id).toBe('2026-0456')
  })

  it('removes time and incident ID from description', () => {
    const result = parseStatement('22:40 #2026-0456 Officers dispatched to Pine')
    expect(result.events[0]?.description).toBe('Officers dispatched to Pine')
  })

  it('skips lines with no parseable time', () => {
    const result = parseStatement(`Some header
22:40 Officers dispatched
no time here
23:00 More events`)
    expect(result.events).toHaveLength(2)
    expect(result.skipped_count).toBe(2)
  })

  it('skips empty lines without incrementing skipped count', () => {
    const result = parseStatement(`22:40 Event 1

23:00 Event 2`)
    expect(result.events).toHaveLength(2)
    expect(result.skipped_count).toBe(0)
  })

  it('extracts date from header', () => {
    const result = parseStatement(`Statement - March 31, 2026
22:40 Officers dispatched`)
    expect(result.events[0]).toHaveProperty('date')
    expect((result.events[0] as any).date).toBe('March 31, 2026')
  })

  it('sets source to statement', () => {
    const result = parseStatement('22:40 Event')
    expect(result.events[0]?.source).toBe('statement')
  })

  it('handles multiple months in date', () => {
    const result = parseStatement(`January 15, 2026
22:40 Officers dispatched`)
    expect((result.events[0] as any).date).toBe('January 15, 2026')
  })

  it('extracts times with seconds in 24-hour format', () => {
    const result = parseStatement('22:40:15 Officers arrived')
    expect(result.events[0]?.raw_timestamp).toBe('22:40:15')
  })

  it('extracts times with seconds in 12-hour format', () => {
    const result = parseStatement('10:40:30 PM Officers arrived')
    expect(result.events[0]?.raw_timestamp).toBe('10:40:30 PM')
  })

  it('sample statement text produces expected results', () => {
    const sampleText = `Police Department Statement - March 31, 2026

22:40 #2026-0456 Officers dispatched to 3rd & Pine
23:00 Units clearing from scene`
    const result = parseStatement(sampleText)

    expect(result.events).toHaveLength(2)
    expect(result.skipped_count).toBe(1) // header line

    expect(result.events[0]).toEqual(
      expect.objectContaining({
        source: 'statement',
        raw_timestamp: '22:40',
        incident_id: '2026-0456',
        description: 'Officers dispatched to 3rd & Pine',
      })
    )

    expect(result.events[1]).toEqual(
      expect.objectContaining({
        source: 'statement',
        raw_timestamp: '23:00',
        incident_id: undefined,
        description: 'Units clearing from scene',
      })
    )
  })
})
