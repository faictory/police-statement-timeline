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

  it('recognizes "time" as timestamp header', () => {
    const csv = `time,incident_id
03/31 22:30,2026-0100`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(1)
    expect(result[0].raw_timestamp).toBe('03/31 22:30')
  })

  it('recognizes "datetime" as timestamp header', () => {
    const csv = `datetime,incident_id
2026-03-31 22:30:45,2026-0100`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(1)
    expect(result[0].raw_timestamp).toBe('2026-03-31 22:30:45')
  })

  it('recognizes "incident" as incident_id header', () => {
    const csv = `timestamp,incident
03/31 22:30,2026-0100`

    const result = parseCADCSV(csv)
    expect(result[0].incident_id).toBe('2026-0100')
  })

  it('recognizes "call_id" as incident_id header', () => {
    const csv = `timestamp,call_id
03/31 22:30,2026-0100`

    const result = parseCADCSV(csv)
    expect(result[0].incident_id).toBe('2026-0100')
  })

  it('recognizes "event" as description header', () => {
    const csv = `timestamp,event
03/31 22:30,Traffic Stop`

    const result = parseCADCSV(csv)
    expect(result[0].description).toBe('Traffic Stop')
  })

  it('recognizes "disposition" as description header', () => {
    const csv = `timestamp,disposition
03/31 22:30,Cleared`

    const result = parseCADCSV(csv)
    expect(result[0].description).toBe('Cleared')
  })

  it('preserves raw timestamp strings with complex formats', () => {
    const csv = `timestamp,incident_id
2026-03-31T22:30:45.123Z,2026-0100
03/31/2026 22:30,2026-0101
"Mar 31, 2026 10:30 PM",2026-0102`

    const result = parseCADCSV(csv)
    expect(result).toHaveLength(3)
    expect(result[0].raw_timestamp).toBe('2026-03-31T22:30:45.123Z')
    expect(result[1].raw_timestamp).toBe('03/31/2026 22:30')
    expect(result[2].raw_timestamp).toBe('Mar 31, 2026 10:30 PM')
  })

  it('handles case-insensitive matching for all timestamp header aliases', () => {
    const aliases = ['TIMESTAMP', 'TIME', 'DATETIME', 'CALL_TIME', 'Time', 'DateTime']
    aliases.forEach((alias) => {
      const csv = `${alias}
03/31 22:30`
      const result = parseCADCSV(csv)
      expect(result).toHaveLength(1)
      expect(result[0].raw_timestamp).toBe('03/31 22:30')
    })
  })

  it('handles case-insensitive matching for all incident_id header aliases', () => {
    const aliases = ['INCIDENT_ID', 'INCIDENT', 'CAD_ID', 'CALL_ID', 'Incident_Id']
    aliases.forEach((alias) => {
      const csv = `timestamp,${alias}
03/31 22:30,2026-0100`
      const result = parseCADCSV(csv)
      expect(result).toHaveLength(1)
      expect(result[0].incident_id).toBe('2026-0100')
    })
  })

  it('handles case-insensitive matching for all description header aliases', () => {
    const aliases = ['DESCRIPTION', 'NATURE', 'EVENT', 'DISPOSITION', 'Nature']
    aliases.forEach((alias) => {
      const csv = `timestamp,${alias}
03/31 22:30,Test Description`
      const result = parseCADCSV(csv)
      expect(result).toHaveLength(1)
      expect(result[0].description).toBe('Test Description')
    })
  })

  it('yields events for all recognized timestamp header aliases', () => {
    const headers = ['timestamp', 'time', 'datetime', 'call_time']
    headers.forEach((header) => {
      const csv = `${header}
03/31 22:30
03/31 22:35`
      const result = parseCADCSV(csv)
      expect(result).toHaveLength(2)
      expect(result[0].source).toBe('cad')
      expect(result[1].source).toBe('cad')
    })
  })

  it('captures all incident_id aliases correctly', () => {
    const headers = ['incident_id', 'incident', 'cad_id', 'call_id']
    headers.forEach((header) => {
      const csv = `timestamp,${header}
03/31 22:30,2026-0100`
      const result = parseCADCSV(csv)
      expect(result[0].incident_id).toBe('2026-0100')
    })
  })

  it('captures all description aliases correctly', () => {
    const headers = ['description', 'nature', 'event', 'disposition']
    headers.forEach((header) => {
      const csv = `timestamp,${header}
03/31 22:30,Test Value`
      const result = parseCADCSV(csv)
      expect(result[0].description).toBe('Test Value')
    })
  })
})
