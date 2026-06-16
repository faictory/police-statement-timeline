import type { BuildResult, TimelineEntry, Conflict, Gap } from './types'

export function importTimeline(
  input: string | object,
): BuildResult {
  let data: unknown

  if (typeof input === 'string') {
    try {
      data = JSON.parse(input)
    } catch (err) {
      throw new Error(`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
    }
  } else {
    data = input
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Expected JSON object')
  }

  const obj = data as Record<string, unknown>

  if (obj.version !== 1) {
    throw new Error(`Expected version 1, got ${obj.version ?? 'undefined'}`)
  }

  if (typeof obj.timezone !== 'string') {
    throw new Error('Expected timezone to be a string')
  }

  if (typeof obj.gap_threshold_minutes !== 'number') {
    throw new Error('Expected gap_threshold_minutes to be a number')
  }

  if (!Array.isArray(obj.entries)) {
    throw new Error('Expected entries to be an array')
  }

  if (!Array.isArray(obj.conflicts)) {
    throw new Error('Expected conflicts to be an array')
  }

  if (!Array.isArray(obj.gaps)) {
    throw new Error('Expected gaps to be an array')
  }

  const entries = validateEntries(obj.entries)
  const conflicts = validateConflicts(obj.conflicts)
  const gaps = validateGaps(obj.gaps)

  return {
    version: 1,
    timezone: obj.timezone,
    gap_threshold_minutes: obj.gap_threshold_minutes,
    entries,
    conflicts,
    gaps,
  }
}

function validateEntries(entries: unknown[]): TimelineEntry[] {
  return entries.map((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Entry ${index} is not an object`)
    }

    const e = entry as Record<string, unknown>

    if (typeof e.normalized_time !== 'string') {
      throw new Error(`Entry ${index}: normalized_time must be a string`)
    }

    if (typeof e.raw_timestamp !== 'string') {
      throw new Error(`Entry ${index}: raw_timestamp must be a string`)
    }

    if (e.source !== 'statement' && e.source !== 'cad') {
      throw new Error(`Entry ${index}: source must be 'statement' or 'cad'`)
    }

    if (typeof e.incident_id !== 'string') {
      throw new Error(`Entry ${index}: incident_id must be a string`)
    }

    if (typeof e.description !== 'string') {
      throw new Error(`Entry ${index}: description must be a string`)
    }

    if (!Array.isArray(e.flags)) {
      throw new Error(`Entry ${index}: flags must be an array`)
    }

    const flags = e.flags as unknown[]
    for (let i = 0; i < flags.length; i++) {
      if (flags[i] !== 'conflict' && flags[i] !== 'gap') {
        throw new Error(`Entry ${index}: flags[${i}] must be 'conflict' or 'gap'`)
      }
    }

    return {
      normalized_time: e.normalized_time,
      raw_timestamp: e.raw_timestamp,
      source: e.source as 'statement' | 'cad',
      incident_id: e.incident_id,
      description: e.description,
      flags: flags as ('conflict' | 'gap')[],
    }
  })
}

function validateConflicts(conflicts: unknown[]): Conflict[] {
  return conflicts.map((conflict, index) => {
    if (!conflict || typeof conflict !== 'object') {
      throw new Error(`Conflict ${index} is not an object`)
    }

    const c = conflict as Record<string, unknown>

    if (typeof c.incident_id !== 'string') {
      throw new Error(`Conflict ${index}: incident_id must be a string`)
    }

    if (typeof c.statement_time !== 'string') {
      throw new Error(`Conflict ${index}: statement_time must be a string`)
    }

    if (typeof c.cad_time !== 'string') {
      throw new Error(`Conflict ${index}: cad_time must be a string`)
    }

    return {
      incident_id: c.incident_id,
      statement_time: c.statement_time,
      cad_time: c.cad_time,
    }
  })
}

function validateGaps(gaps: unknown[]): Gap[] {
  return gaps.map((gap, index) => {
    if (!gap || typeof gap !== 'object') {
      throw new Error(`Gap ${index} is not an object`)
    }

    const g = gap as Record<string, unknown>

    if (typeof g.after !== 'string') {
      throw new Error(`Gap ${index}: after must be a string`)
    }

    if (typeof g.before !== 'string') {
      throw new Error(`Gap ${index}: before must be a string`)
    }

    if (typeof g.minutes !== 'number') {
      throw new Error(`Gap ${index}: minutes must be a number`)
    }

    return {
      after: g.after,
      before: g.before,
      minutes: g.minutes,
    }
  })
}
