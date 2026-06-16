import type { BuildResult } from './types'

function computeSummaryCounts(buildResult: BuildResult) {
  const statement_count = buildResult.entries.filter(
    (e) => e.source === 'statement'
  ).length
  const cad_count = buildResult.entries.filter((e) => e.source === 'cad').length
  const total_events = buildResult.entries.length
  const conflict_count = buildResult.conflicts.length
  const gap_count = buildResult.gaps.length

  return {
    total_events,
    statement_count,
    cad_count,
    skipped_count: 0,
    conflict_count,
    gap_count,
  }
}

function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural
}

function buildSummaryLine(buildResult: BuildResult): string {
  const counts = computeSummaryCounts(buildResult)

  let summary = `${counts.total_events} ${pluralize(counts.total_events, 'event', 'events')} (${counts.statement_count} statement, ${counts.cad_count} CAD)`

  if (counts.conflict_count > 0) {
    summary += ` · ${counts.conflict_count} ${pluralize(counts.conflict_count, 'conflict', 'conflicts')}`
  }

  if (counts.gap_count > 0) {
    summary += ` · ${counts.gap_count} ${pluralize(counts.gap_count, 'gap', 'gaps')} (> ${buildResult.gap_threshold_minutes} min)`
  }

  return summary
}

export function render(
  buildResult: BuildResult,
  timelineElement: HTMLElement,
  summaryElement: HTMLElement
): void {
  // Clear existing content
  timelineElement.innerHTML = ''
  summaryElement.innerHTML = ''

  // Render timeline rows
  const tbody = document.createElement('tbody')

  for (const entry of buildResult.entries) {
    const row = document.createElement('tr')
    row.setAttribute('data-source', entry.source)

    // Time (TZ)
    const timeCell = document.createElement('td')
    timeCell.textContent = entry.normalized_time
    row.appendChild(timeCell)

    // Raw Timestamp
    const rawTimestampCell = document.createElement('td')
    rawTimestampCell.textContent = entry.raw_timestamp
    row.appendChild(rawTimestampCell)

    // Source
    const sourceCell = document.createElement('td')
    sourceCell.textContent = entry.source
    row.appendChild(sourceCell)

    // Incident ID
    const incidentCell = document.createElement('td')
    incidentCell.textContent = entry.incident_id
    row.appendChild(incidentCell)

    // Description
    const descriptionCell = document.createElement('td')
    descriptionCell.textContent = entry.description
    row.appendChild(descriptionCell)

    // Flags
    const flagsCell = document.createElement('td')
    const flagElements: string[] = []
    if (entry.flags.includes('conflict')) {
      flagElements.push('<span class="badge conflict">CONFLICT</span>')
    }
    if (entry.flags.includes('gap')) {
      flagElements.push('<span class="badge gap">GAP</span>')
    }
    flagsCell.innerHTML = flagElements.join(' ')
    row.appendChild(flagsCell)

    tbody.appendChild(row)
  }

  // If timelineElement is already a table, append tbody to it
  if (timelineElement.tagName === 'TABLE') {
    timelineElement.appendChild(tbody)
  } else {
    // Create table if needed
    const table = document.createElement('table')
    table.appendChild(tbody)
    timelineElement.appendChild(table)
  }

  // Render summary
  summaryElement.textContent = buildSummaryLine(buildResult)
}

export function displayError(
  message: string,
  errorElement: HTMLElement,
  timelineElement: HTMLElement,
  summaryElement: HTMLElement
): void {
  // Clear timeline and summary
  timelineElement.innerHTML = ''
  summaryElement.innerHTML = ''

  // Display error
  errorElement.textContent = message
}
