import { describe, it, expect, beforeEach } from 'vitest'
import { render, displayError } from './render'
import type { BuildResult } from './types'

describe('render', () => {
  let timelineElement: HTMLElement
  let summaryElement: HTMLElement

  beforeEach(() => {
    timelineElement = document.createElement('table')
    summaryElement = document.createElement('div')
  })

  it('renders fixture BuildResult with 6 rows, conflicts, and gaps', () => {
    const fixtureResult: BuildResult = {
      version: 1,
      timezone: 'America/Los_Angeles',
      gap_threshold_minutes: 15,
      entries: [
        {
          normalized_time: '22:30',
          raw_timestamp: '03/31 22:30',
          source: 'cad',
          incident_id: '2026-0100',
          description: 'Initial complaint',
          flags: [],
        },
        {
          normalized_time: '22:35',
          raw_timestamp: '03/31 22:35',
          source: 'cad',
          incident_id: '2026-0200',
          description: 'Dispatch received',
          flags: [],
        },
        {
          normalized_time: '22:40',
          raw_timestamp: '22:40',
          source: 'statement',
          incident_id: '2026-0456',
          description: 'Officers dispatched to 3rd & Pine',
          flags: ['conflict'],
        },
        {
          normalized_time: '22:42',
          raw_timestamp: '03/31 22:42',
          source: 'cad',
          incident_id: '2026-0456',
          description: 'Arrived on scene',
          flags: ['conflict'],
        },
        {
          normalized_time: '23:00',
          raw_timestamp: '23:00',
          source: 'statement',
          incident_id: '',
          description: 'Units clearing from scene',
          flags: [],
        },
        {
          normalized_time: '23:05',
          raw_timestamp: '03/31 23:05',
          source: 'cad',
          incident_id: '2026-0300',
          description: 'Follow-up incident',
          flags: ['gap'],
        },
      ],
      conflicts: [
        {
          incident_id: '2026-0456',
          statement_time: '22:40',
          cad_time: '22:42',
        },
      ],
      gaps: [
        {
          after: '22:42',
          before: '23:05',
          minutes: 23,
        },
      ],
    }

    render(fixtureResult, timelineElement, summaryElement)

    // Check that 6 rows were created
    const rows = timelineElement.querySelectorAll('tbody tr')
    expect(rows).toHaveLength(6)

    // Check that each row has data-source attribute
    rows.forEach((row, index) => {
      const expectedSource = fixtureResult.entries[index].source
      expect(row.getAttribute('data-source')).toBe(expectedSource)
    })

    // Check for CONFLICT badges
    const conflictBadges = timelineElement.querySelectorAll(
      'span.badge.conflict'
    )
    expect(conflictBadges.length).toBeGreaterThan(0)

    // Check for GAP badges
    const gapBadges = timelineElement.querySelectorAll('span.badge.gap')
    expect(gapBadges.length).toBeGreaterThan(0)

    // Check summary text
    const expectedSummary =
      '6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)'
    expect(summaryElement.textContent).toBe(expectedSummary)
  })
})

describe('displayError', () => {
  let timelineElement: HTMLElement
  let summaryElement: HTMLElement
  let errorElement: HTMLElement

  beforeEach(() => {
    timelineElement = document.createElement('table')
    timelineElement.innerHTML = '<tbody><tr><td>Test row</td></tr></tbody>'
    summaryElement = document.createElement('div')
    summaryElement.textContent = 'Test summary'
    errorElement = document.createElement('div')
  })

  it('clears timeline and summary when displaying error', () => {
    displayError('Test error message', errorElement, timelineElement, summaryElement)

    expect(timelineElement.innerHTML).toBe('')
    expect(summaryElement.innerHTML).toBe('')
    expect(errorElement.textContent).toBe('Test error message')
  })
})
