import type { TimelineEntry, Conflict } from './types'

export interface ConflictDetectionResult {
  conflicts: Conflict[]
  entryIndicesWithConflicts: Set<number>
}

export function detectConflicts(entries: TimelineEntry[]): ConflictDetectionResult {
  const conflicts: Conflict[] = []
  const entryIndicesWithConflicts = new Set<number>()

  // Build a map of non-empty incident_id -> entries with that id and their indices
  const incidentMap = new Map<string, { entry: TimelineEntry; index: number }[]>()

  entries.forEach((entry, index) => {
    if (entry.incident_id && entry.incident_id.trim()) {
      if (!incidentMap.has(entry.incident_id)) {
        incidentMap.set(entry.incident_id, [])
      }
      incidentMap.get(entry.incident_id)!.push({ entry, index })
    }
  })

  // For each incident_id, check for conflicts between statement and CAD
  for (const [incident_id, itemsForId] of incidentMap) {
    const statements = itemsForId.filter((item) => item.entry.source === 'statement')
    const cads = itemsForId.filter((item) => item.entry.source === 'cad')

    // Check if any statement and CAD have different normalized times
    for (const stmt of statements) {
      for (const cad of cads) {
        if (stmt.entry.normalized_time !== cad.entry.normalized_time) {
          conflicts.push({
            incident_id,
            statement_time: stmt.entry.raw_timestamp,
            cad_time: cad.entry.raw_timestamp,
          })
          // Mark both entries as having conflicts
          entryIndicesWithConflicts.add(stmt.index)
          entryIndicesWithConflicts.add(cad.index)
        }
      }
    }
  }

  return { conflicts, entryIndicesWithConflicts }
}
