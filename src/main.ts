import { buildTimeline } from './timeline'
import { render, displayError } from './render'
import { serializeToJSON, serializeToMarkdown } from './serializers'
import { importTimeline } from './importer'
import type { BuildResult } from './types'

let currentResult: BuildResult | null = null

document.addEventListener('DOMContentLoaded', () => {
  const statementInput = document.querySelector<HTMLTextAreaElement>(
    '#statement-input'
  )!
  const cadFileInput = document.querySelector<HTMLInputElement>('#cad-file')!
  const timezoneSelect = document.querySelector<HTMLSelectElement>(
    '#timezone-select'
  )!
  const gapThresholdInput = document.querySelector<HTMLInputElement>(
    '#gap-threshold'
  )!
  const buildBtn = document.querySelector<HTMLButtonElement>(
    '#build-timeline-btn'
  )!
  const timelineElement = document.querySelector<HTMLElement>('#timeline')!
  const summaryElement = document.querySelector<HTMLElement>('#summary')!
  const errorElement = document.querySelector<HTMLElement>('#error')!
  const exportJsonBtn = document.querySelector<HTMLButtonElement>(
    '#export-json-btn'
  )!
  const exportMdBtn = document.querySelector<HTMLButtonElement>(
    '#export-md-btn'
  )!
  const importJsonInput = document.querySelector<HTMLInputElement>(
    '#import-json'
  )!

  buildBtn.addEventListener('click', async () => {
    const statementText = statementInput.value
    const cadFile = cadFileInput.files?.[0]

    if (!cadFile) {
      displayError(
        'Please select a CAD file',
        errorElement,
        timelineElement,
        summaryElement
      )
      exportJsonBtn.disabled = true
      exportMdBtn.disabled = true
      return
    }

    const cadCsvText = await cadFile.text()
    const timezone = timezoneSelect.value
    const gapThreshold = parseInt(gapThresholdInput.value, 10)

    try {
      const result = buildTimeline(
        statementText,
        cadCsvText,
        timezone,
        gapThreshold
      )
      currentResult = result
      errorElement.textContent = ''
      render(result, timelineElement, summaryElement)
      exportJsonBtn.disabled = false
      exportMdBtn.disabled = false
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unknown error occurred'
      displayError(message, errorElement, timelineElement, summaryElement)
      exportJsonBtn.disabled = true
      exportMdBtn.disabled = true
    }
  })

  exportJsonBtn.addEventListener('click', () => {
    if (!currentResult) return
    const serialized = serializeToJSON(currentResult)
    const blob = new Blob([serialized], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'timeline.json'
    link.click()
    URL.revokeObjectURL(url)
  })

  exportMdBtn.addEventListener('click', () => {
    if (!currentResult) return
    const serialized = serializeToMarkdown(currentResult)
    const blob = new Blob([serialized], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'timeline.md'
    link.click()
    URL.revokeObjectURL(url)
  })

  importJsonInput.addEventListener('change', async () => {
    const jsonFile = importJsonInput.files?.[0]

    if (!jsonFile) {
      return
    }

    try {
      const jsonText = await jsonFile.text()
      const result = importTimeline(jsonText)
      currentResult = result
      errorElement.textContent = ''
      render(result, timelineElement, summaryElement)
      exportJsonBtn.disabled = false
      exportMdBtn.disabled = false
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unknown error occurred'
      displayError(message, errorElement, timelineElement, summaryElement)
      exportJsonBtn.disabled = true
      exportMdBtn.disabled = true
    }
  })
})

export function getCurrentResult(): BuildResult | null {
  return currentResult
}

export function setCurrentResult(result: BuildResult): void {
  currentResult = result
}
