// [client-web spike] Placeholder tool logic. Pure and framework-free so it is
// unit-testable without a DOM. The build phase replaces this with the real tool.
export function processInput(input: string): string {
  const lines = input
    .trim()
    .split('\n')
    .filter((line) => line.length > 0)
  return `Processed ${lines.length} line(s).`
}
