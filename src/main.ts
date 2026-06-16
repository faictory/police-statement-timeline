// [client-web spike] App entrypoint. Skeleton wiring: read the uploaded file, run
// the (placeholder) tool logic, render the result into #results. The build phase
// replaces processInput + the rendering with the real tool.
import { processInput } from './logic'

const fileInput = document.querySelector<HTMLInputElement>('#file-input')!
const runButton = document.querySelector<HTMLButtonElement>('#run')!
const results = document.querySelector<HTMLElement>('#results')!

runButton.addEventListener('click', async () => {
  const file = fileInput.files?.[0]
  if (!file) {
    results.textContent = 'No file selected.'
    return
  }
  const text = await file.text()
  results.textContent = processInput(text)
})
