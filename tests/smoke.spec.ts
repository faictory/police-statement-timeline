// [client-web spike] The completion smoke-run's evidence. The judge reads the
// PASS/FAIL summary below from stdout, so keep the delimited block intact.
import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { readFileSync } from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const statementPath = path.join(__dirname, '..', 'examples', 'sample-statement.txt')
const cadPath = path.join(__dirname, '..', 'examples', 'sample-cad.csv')

const statementText = readFileSync(statementPath, 'utf-8')

test('canonical interaction produces real DOM output', async ({ page }) => {
  const summary: string[] = []
  let passed = false
  try {
    await page.goto('/')

    // Perform the canonical interaction: paste statement, upload CAD file, build timeline
    await page.fill('#statement-input', statementText)
    await page.setInputFiles('#cad-file', cadPath)
    await page.click('#build-timeline-btn')

    // Wait for the timeline to be rendered
    await expect(page.locator('#timeline tbody tr')).toHaveCount(6)

    // Assert timeline has exactly 6 data rows
    const timelineRows = await page.locator('#timeline tbody tr').count()
    if (timelineRows !== 6) {
      throw new Error(`Expected 6 timeline rows, got ${timelineRows}`)
    }

    // Assert all rows have a data-source of 'statement' or 'cad'
    const rows = page.locator('#timeline tbody tr')
    for (let i = 0; i < 6; i++) {
      const row = rows.nth(i)
      const sourceCell = row.locator('td').nth(2) // Source is the 3rd column
      const sourceText = await sourceCell.textContent()
      if (sourceText !== 'statement' && sourceText !== 'cad') {
        throw new Error(`Row ${i} has invalid source: ${sourceText}`)
      }
    }

    // Assert rows are in ascending normalized-time order
    const times: string[] = []
    for (let i = 0; i < 6; i++) {
      const row = rows.nth(i)
      const timeCell = row.locator('td').nth(0) // Time is the 1st column
      const timeText = await timeCell.textContent()
      times.push(timeText ?? '')
    }
    for (let i = 1; i < times.length; i++) {
      if (times[i] < times[i - 1]) {
        throw new Error(`Times not in ascending order: ${times[i - 1]} > ${times[i]}`)
      }
    }

    // Assert at least one CONFLICT badge
    let hasConflict = false
    for (let i = 0; i < 6; i++) {
      const row = rows.nth(i)
      const flagsCell = row.locator('td').nth(5) // Flags is the 6th column
      const flagsText = await flagsCell.textContent()
      if (flagsText?.includes('CONFLICT')) {
        hasConflict = true
        break
      }
    }
    if (!hasConflict) {
      throw new Error('No CONFLICT badge found in timeline')
    }

    // Assert at least one GAP badge
    let hasGap = false
    for (let i = 0; i < 6; i++) {
      const row = rows.nth(i)
      const flagsCell = row.locator('td').nth(5) // Flags is the 6th column
      const flagsText = await flagsCell.textContent()
      if (flagsText?.includes('GAP')) {
        hasGap = true
        break
      }
    }
    if (!hasGap) {
      throw new Error('No GAP badge found in timeline')
    }

    // Assert #summary text matches expected value
    const summaryText = await page.locator('#summary').textContent()
    const expectedSummary = '6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)'
    if (summaryText?.trim() !== expectedSummary) {
      throw new Error(`Summary mismatch. Expected: "${expectedSummary}", Got: "${summaryText?.trim()}"`)
    }

    summary.push(`interaction: pasted statement from ${path.basename(statementPath)}, uploaded ${path.basename(cadPath)}, clicked Build Timeline`)
    summary.push(`dom #timeline: 6 rows, all with valid source`)
    summary.push(`dom #summary: "${summaryText?.trim()}"`)
    summary.push(`assertions: conflict badge present, gap badge present, rows in ascending time order`)
    passed = true
  } catch (err) {
    summary.push(`error: ${(err as Error).message}`)
  } finally {
    // The judge-readable block. Keep the delimiters and the RESULT line.
    console.log('=== SMOKE SUMMARY ===')
    for (const line of summary) console.log(line)
    console.log(passed ? 'RESULT: PASS' : 'RESULT: FAIL')
    console.log('=== END SMOKE SUMMARY ===')
  }
  expect(passed).toBe(true)
})
