import { describe, it, expect } from 'vitest'
import { processInput } from './logic'

describe('processInput', () => {
  it('counts non-empty lines', () => {
    expect(processInput('a\nb\n\nc')).toBe('Processed 3 line(s).')
  })
})
