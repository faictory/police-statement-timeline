import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const examplesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'examples',
)

test('malformed CSV without timestamp column shows specific error', async ({
  page,
}) => {
  const malformedCsvPath = path.join(examplesDir, 'malformed-no-timestamp.csv')

  await page.goto('/')

  // Select the malformed CSV (no timestamp column)
  await page.setInputFiles('#cad-file', malformedCsvPath)

  // Click Build Timeline
  await page.click('#build-timeline-btn')

  // Verify the specific error message appears in #error
  const errorElement = page.locator('#error')
  await expect(errorElement).toHaveText(
    'CAD CSV is missing a recognized timestamp column (expected one of: timestamp, time, datetime, call_time).'
  )

  // Verify timeline is empty
  const timelineBody = page.locator('#timeline tbody')
  const timelineRows = timelineBody.locator('tr')
  await expect(timelineRows).toHaveCount(0)

  // Verify summary is empty
  const summaryElement = page.locator('#summary')
  await expect(summaryElement).toHaveText('')
})

test('export JSON then import reproduces timeline with identical row ordering and source attribution', async ({
  page,
}) => {
  const cadCsvPath = path.join(examplesDir, 'sample-cad.csv')
  const sampleStatementText = `03/31 22:30 Initial complaint #2026-0100
03/31 22:35 Dispatch received #2026-0200
03/31 22:45 Officers arrived #2026-0456`

  await page.goto('/')

  // Fill in statement text
  await page.fill('#statement-input', sampleStatementText)

  // Select CAD file
  await page.setInputFiles('#cad-file', cadCsvPath)

  // Click Build Timeline
  await page.click('#build-timeline-btn')

  // Wait for the timeline to be populated
  const timelineBody = page.locator('#timeline tbody')
  const initialRows = timelineBody.locator('tr')
  await expect(initialRows).not.toHaveCount(0)

  // Get initial row data for comparison
  const initialRowCount = await initialRows.count()
  const initialData: Array<{ time: string; source: string; description: string }> = []
  for (let i = 0; i < initialRowCount; i++) {
    const row = initialRows.nth(i)
    const cells = row.locator('td')
    const time = await cells.nth(0).textContent()
    const source = await cells.nth(2).textContent()
    const description = await cells.nth(4).textContent()
    initialData.push({
      time: time || '',
      source: source || '',
      description: description || '',
    })
  }

  // Export JSON
  const downloadPromise = page.waitForEvent('download')
  await page.click('#export-json-btn')
  const download = await downloadPromise
  const downloadPath = await download.path()

  // Import the downloaded JSON
  await page.setInputFiles('#import-json', downloadPath)

  // Wait for the timeline to re-render
  const reimportedRows = timelineBody.locator('tr')
  await expect(reimportedRows).toHaveCount(initialRowCount)

  // Verify row ordering and source attribution match
  for (let i = 0; i < initialRowCount; i++) {
    const row = reimportedRows.nth(i)
    const cells = row.locator('td')
    const time = await cells.nth(0).textContent()
    const source = await cells.nth(2).textContent()
    const description = await cells.nth(4).textContent()

    expect(time).toBe(initialData[i].time)
    expect(source).toBe(initialData[i].source)
    expect(description).toBe(initialData[i].description)
  }
})
