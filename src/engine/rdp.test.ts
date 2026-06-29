import { describe, expect, it } from 'vitest'
import { simplifyRDP } from './rdp'

const identity = (p: { x: number; y: number }) => p

describe('simplifyRDP', () => {
  it('drops near-collinear points within epsilon', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 5, y: 0.5 },
      { x: 10, y: 0 },
    ]
    expect(simplifyRDP(points, 2, identity)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ])
  })

  it('keeps a point whose deviation exceeds epsilon', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 5, y: 10 },
      { x: 10, y: 0 },
    ]
    expect(simplifyRDP(points, 2, identity)).toEqual(points)
  })

  it('leaves short paths untouched', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ]
    expect(simplifyRDP(points, 2, identity)).toEqual(points)
  })
})
