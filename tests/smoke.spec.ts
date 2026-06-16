// [client-web spike] The completion smoke-run's evidence. The judge reads the
// PASS/FAIL summary below from stdout, so keep the delimited block intact.
import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const fixturePath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'examples',
  'sample.csv',
)

test('canonical interaction produces real DOM output', async ({ page }) => {
  const summary: string[] = []
  let passed = false
  try {
    await page.goto('/')

    // TODO(build): perform the canonical interaction on the bundled fixture.
    await page.setInputFiles('#file-input', fixturePath)
    await page.click('#run')

    // TODO(build): assert the REAL result is present in the DOM. The skeleton
    // just echoes a line count; the real tool asserts its real output (e.g. a
    // results table with a 'shortfall' column + an 'underpaid: N of M' line).
    const results = page.locator('#results')
    await expect(results).not.toBeEmpty()
    const text = ((await results.textContent()) ?? '').trim()

    summary.push(`interaction: uploaded ${path.basename(fixturePath)}, clicked Run`)
    summary.push(`dom #results: ${JSON.stringify(text)}`)
    passed = text.length > 0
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
