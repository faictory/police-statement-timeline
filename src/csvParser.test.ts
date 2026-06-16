import { describe, it, expect } from 'vitest'
import { parseCADCSV } from './csvParser'

describe('parseCADCSV', () => {
  it('parses valid CSV with recognized timestamp header', () => {
    const csv = `timestamp,incident_id,description
03/31 22:30,2026-0100,Initial complaint
03/31 22:35,2026-0200,Dispatch received`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(2)
    expect(result[0]).toEqual({
      source: 'cad',
      raw_timestamp: '03/31 22:30',
      incident_id: '2026-0100',
      description: 'Initial complaint',
    })
    expect(result[1]).toEqual({
      source: 'cad',
      raw_timestamp: '03/31 22:35',
      incident_id: '2026-0200',
      description: 'Dispatch received',
    })
  })

  it('throws when timestamp column is missing', () => {
    const csv = `incident_id,description
2026-0100,Initial complaint`

    expect(() => parseCADCSV(csv)).toThrow(
      'CAD CSV is missing a recognized timestamp column (expected one of: timestamp, time, datetime, call_time).'
    )
  })

  it('recognizes alternative timestamp headers', () => {
    const csv = `call_time,incident_id
03/31 22:30,2026-0100`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(1)
    expect(result[0].raw_timestamp).toBe('03/31 22:30')
  })

  it('handles missing optional columns', () => {
    const csv = `timestamp
03/31 22:30`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      source: 'cad',
      raw_timestamp: '03/31 22:30',
      incident_id: '',
      description: '',
    })
  })

  it('handles case-insensitive header matching', () => {
    const csv = `TimeStamp,Incident_ID
03/31 22:30,2026-0100`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(1)
    expect(result[0].raw_timestamp).toBe('03/31 22:30')
  })

  it('skips empty lines', () => {
    const csv = `timestamp,incident_id
03/31 22:30,2026-0100

03/31 22:35,2026-0200`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(2)
  })

  it('handles trailing newline', () => {
    const csv = `timestamp,incident_id
03/31 22:30,2026-0100
`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(1)
  })

  it('recognizes alternative incident_id headers', () => {
    const csv = `timestamp,cad_id
03/31 22:30,2026-0100`

    const result = parseCADCSV(csv)
    expect(result[0].incident_id).toBe('2026-0100')
  })

  it('recognizes alternative description headers', () => {
    const csv = `timestamp,nature
03/31 22:30,Alarm`

    const result = parseCADCSV(csv)
    expect(result[0].description).toBe('Alarm')
  })
})
