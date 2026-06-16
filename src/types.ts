export type EventSource = 'statement' | 'cad'

export interface NormalizedTime {
  normalized_time: string
  raw_timestamp: string
}

export interface RawEvent {
  source: EventSource
  raw_timestamp: string
  incident_id?: string
  description: string
  [key: string]: unknown
}

export interface TimelineEntry {
  normalized_time: string
  raw_timestamp: string
  source: EventSource
  incident_id: string
  description: string
  flags: ('conflict' | 'gap')[]
}

export interface Conflict {
  incident_id: string
  statement_time: string
  cad_time: string
}

export interface Gap {
  after: string
  before: string
  minutes: number
}

export interface BuildResult {
  version: number
  timezone: string
  gap_threshold_minutes: number
  entries: TimelineEntry[]
  conflicts: Conflict[]
  gaps: Gap[]
}

export interface SummaryCounts {
  total_events: number
  statement_count: number
  cad_count: number
  skipped_count: number
  conflict_count: number
  gap_count: number
}
