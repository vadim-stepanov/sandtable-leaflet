import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  MAX_COMMENTS,
  MAX_COMMENT_TEXT,
  MAX_FREEHAND_POINTS,
  MAX_MARKERS_PER_COMMENT,
  MAX_TEXT_MARKER,
  SCHEMA_VERSION,
} from './constants'

describe('constants', () => {
  it('limits are positive integers', () => {
    for (const v of [
      MAX_COMMENTS,
      MAX_MARKERS_PER_COMMENT,
      MAX_COMMENT_TEXT,
      MAX_TEXT_MARKER,
      MAX_FREEHAND_POINTS,
      DEFAULT_ZOOM,
      SCHEMA_VERSION,
    ]) {
      expect(Number.isInteger(v)).toBe(true)
      expect(v).toBeGreaterThan(0)
    }
  })

  it('default center is within valid geo range (Kyiv)', () => {
    expect(DEFAULT_CENTER.lat).toBeGreaterThanOrEqual(-90)
    expect(DEFAULT_CENTER.lat).toBeLessThanOrEqual(90)
    expect(DEFAULT_CENTER.lng).toBeGreaterThanOrEqual(-180)
    expect(DEFAULT_CENTER.lng).toBeLessThanOrEqual(180)
  })
})
