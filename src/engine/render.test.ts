import { describe, expect, it } from 'vitest'
import { arrowGeometry, pinTangent, pixelRect } from './render'
import type { Point } from './types'

describe('pixelRect', () => {
  it('normalizes corners regardless of drag direction', () => {
    const expected = { x: 10, y: 20, w: 90, h: 60 }
    expect(pixelRect({ x: 10, y: 20 }, { x: 100, y: 80 })).toEqual(expected)
    expect(pixelRect({ x: 100, y: 80 }, { x: 10, y: 20 })).toEqual(expected)
    expect(pixelRect({ x: 100, y: 20 }, { x: 10, y: 80 })).toEqual(expected)
  })

  it('handles a zero-size rect', () => {
    expect(pixelRect({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({
      x: 5,
      y: 5,
      w: 0,
      h: 0,
    })
  })
})

describe('arrowGeometry', () => {
  it('builds a genuinely equilateral head', () => {
    const base = { x: 0, y: 0 }
    const tip = { x: 100, y: 0 }
    const { headLeft, headRight } = arrowGeometry(base, tip, 10)
    const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
    const headBase = dist(headLeft, headRight)
    expect(dist(headLeft, tip)).toBeCloseTo(headBase, 5)
    expect(dist(headRight, tip)).toBeCloseTo(headBase, 5)
  })

  it('keeps a visible neck width at the head, regardless of total arrow length', () => {
    const base = { x: 0, y: 0 }
    const short = arrowGeometry(base, { x: 100, y: 0 }, 10)
    const long = arrowGeometry(base, { x: 10000, y: 0 }, 10)
    // Same head half-width (10) on both → the neck width should match too,
    // since it's derived from the head, not from the overall drag length.
    expect(short.tailNeckLeft.y).toBeCloseTo(long.tailNeckLeft.y, 5)
    expect(short.tailNeckLeft.y).toBeGreaterThan(1)
  })

  it("flares the head wider than the tail's neck at the same point", () => {
    const base = { x: 0, y: 0 }
    const tip = { x: 600, y: 0 }
    const { headLeft, tailNeckLeft } = arrowGeometry(base, tip, 10)
    expect(headLeft.y).toBeGreaterThan(tailNeckLeft.y)
  })

  it('shrinks the head to fit a drag shorter than its natural length', () => {
    const base = { x: 0, y: 0 }
    const tip = { x: 5, y: 0 }
    const { headLeft, headRight } = arrowGeometry(base, tip, 10)
    expect(headLeft.x).toBeLessThanOrEqual(tip.x)
    expect(headRight.x).toBeLessThanOrEqual(tip.x)
  })

  it("cuts a notch into the tail's back edge, proportioned like the head", () => {
    const base = { x: 0, y: 0 }
    const tip = { x: 100, y: 0 }
    const { tailNotch } = arrowGeometry(base, tip, 10)
    // The notch point sits strictly forward of the base line (concave cut),
    // at a fraction of the head's own equilateral length.
    expect(tailNotch.x).toBeGreaterThan(base.x)
    expect(tailNotch.x).toBeCloseTo(10 * Math.sqrt(3) * 0.7, 5)
  })
})

describe('pinTangent', () => {
  it('produces points where the tail line is truly tangent to the circle', () => {
    const tip = { x: 100, y: 200 }
    const radius = 7
    const { center, angle1, angle2 } = pinTangent(tip, radius, 24)
    for (const angle of [angle1, angle2]) {
      const t = {
        x: center.x + radius * Math.cos(angle),
        y: center.y + radius * Math.sin(angle),
      }
      const radiusVec = { x: t.x - center.x, y: t.y - center.y }
      const tailVec = { x: t.x - tip.x, y: t.y - tip.y }
      const dot = radiusVec.x * tailVec.x + radiusVec.y * tailVec.y
      expect(dot).toBeCloseTo(0, 5)
    }
  })
})
