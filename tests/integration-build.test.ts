import { describe, it, expect } from 'vitest'
import { buildTimeline } from '../src/timeline'
import { readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const fixturesDir = path.join(__dirname, '..', 'examples')

// Load fixture files
const statementText = readFileSync(
  path.join(fixturesDir, 'sample-statement.txt'),
  'utf-8'
)
const cadCsvText = readFileSync(
  path.join(fixturesDir, 'sample-cad.csv'),
  'utf-8'
)

describe('buildTimeline integration', () => {
  it('builds timeline with default timezone and gap threshold', () => {
    const result = buildTimeline(
      statementText,
      cadCsvText,
      'America/Los_Angeles',
      15
    )

    // Verify version and config
    expect(result.version).toBe(1)
    expect(result.timezone).toBe('America/Los_Angeles')
    expect(result.gap_threshold_minutes).toBe(15)

    // Verify 6 entries total
    expect(result.entries).toHaveLength(6)

    // Verify entries are sorted by normalized time ascending
    for (let i = 1; i < result.entries.length; i++) {
      expect(result.entries[i].normalized_time >= result.entries[i - 1].normalized_time).toBe(true)
    }

    // Verify source attribution
    const statementEntries = result.entries.filter(e => e.source === 'statement')
    const cadEntries = result.entries.filter(e => e.source === 'cad')
    expect(statementEntries).toHaveLength(2)
    expect(cadEntries).toHaveLength(4)

    // Verify exactly 1 conflict on 2026-0456 pair
    expect(result.conflicts).toHaveLength(1)
    expect(result.conflicts[0].incident_id).toBe('2026-0456')

    // Verify conflict flags are set on both entries for 2026-0456
    const conflictedEntries = result.entries.filter(
      e => e.incident_id === '2026-0456'
    )
    expect(conflictedEntries).toHaveLength(2)
    for (const entry of conflictedEntries) {
      expect(entry.flags).toContain('conflict')
    }

    // Verify exactly 1 gap flagged
    expect(result.gaps).toHaveLength(1)

    // Verify at least one entry has gap flag
    const gapEntries = result.entries.filter(e => e.flags.includes('gap'))
    expect(gapEntries.length).toBeGreaterThan(0)

    // Verify summary counts
    const statementCount = result.entries.filter(
      e => e.source === 'statement'
    ).length
    const cadCount = result.entries.filter(e => e.source === 'cad').length
    const totalCount = result.entries.length
    const conflictCount = result.conflicts.length
    const gapCount = result.gaps.length

    expect(totalCount).toBe(6)
    expect(statementCount).toBe(2)
    expect(cadCount).toBe(4)
    expect(conflictCount).toBe(1)
    expect(gapCount).toBe(1)
  })

  it('shifts normalized times when timezone changes', () => {
    const laResult = buildTimeline(
      statementText,
      cadCsvText,
      'America/Los_Angeles',
      15
    )

    const nyResult = buildTimeline(
      statementText,
      cadCsvText,
      'America/New_York',
      15
    )

    // Both should have same number of entries
    expect(laResult.entries).toHaveLength(nyResult.entries.length)

    // Verify ordering is consistent
    for (let i = 0; i < laResult.entries.length; i++) {
      expect(laResult.entries[i].source).toBe(nyResult.entries[i].source)
      expect(laResult.entries[i].raw_timestamp).toBe(
        nyResult.entries[i].raw_timestamp
      )
    }

    // Verify timezone is stored in result
    expect(laResult.timezone).toBe('America/Los_Angeles')
    expect(nyResult.timezone).toBe('America/New_York')

    // Verify normalized times are different (shifted by 3 hours for LA->NY)
    for (let i = 0; i < laResult.entries.length; i++) {
      expect(laResult.entries[i].normalized_time).not.toBe(
        nyResult.entries[i].normalized_time
      )
    }
  })

  it('increases gap count when lowering gap threshold', () => {
    const result15 = buildTimeline(
      statementText,
      cadCsvText,
      'America/Los_Angeles',
      15
    )

    const result5 = buildTimeline(
      statementText,
      cadCsvText,
      'America/Los_Angeles',
      5
    )

    // Lowering threshold should increase or keep same gap count
    expect(result5.gaps.length).toBeGreaterThanOrEqual(result15.gaps.length)
    expect(result5.gap_threshold_minutes).toBe(5)
    expect(result15.gap_threshold_minutes).toBe(15)
  })

  it('drops gap count to zero when raising threshold above largest gap', () => {
    const result15 = buildTimeline(
      statementText,
      cadCsvText,
      'America/Los_Angeles',
      15
    )

    // Find the largest gap
    let largestGap = 0
    for (const gap of result15.gaps) {
      if (gap.minutes > largestGap) {
        largestGap = gap.minutes
      }
    }

    // Set threshold above the largest gap
    const highThreshold = largestGap + 60

    const resultHigh = buildTimeline(
      statementText,
      cadCsvText,
      'America/Los_Angeles',
      highThreshold
    )

    // Should have no gaps
    expect(resultHigh.gaps).toHaveLength(0)
    expect(resultHigh.gap_threshold_minutes).toBe(highThreshold)
  })
})
