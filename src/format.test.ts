import { describe, expect, it } from 'vitest'
import { formatCommentDate } from './format'

describe('formatCommentDate', () => {
  it('formats as "D Mon, HH:MM" with zero-padded time', () => {
    const ts = new Date(2026, 5, 28, 9, 5).getTime() // 28 Jun 2026, 09:05
    expect(formatCommentDate(ts)).toBe('28 Jun, 09:05')
  })

  it('pads neither the day nor a double-digit hour/minute', () => {
    const ts = new Date(2026, 0, 3, 14, 32).getTime() // 3 Jan 2026, 14:32
    expect(formatCommentDate(ts)).toBe('3 Jan, 14:32')
  })
})
