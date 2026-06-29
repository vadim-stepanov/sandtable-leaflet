import type { Point } from './types'

function perpendicularDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq
  const projX = a.x + t * dx
  const projY = a.y + t * dy
  return Math.hypot(p.x - projX, p.y - projY)
}

/**
 * Ramer–Douglas–Peucker line simplification. Generic over the point type so
 * callers can simplify by a derived distance (e.g. screen pixels) while
 * keeping the original points (e.g. geo coords) in the result.
 */
export function simplifyRDP<T>(
  points: T[],
  epsilon: number,
  toPoint: (p: T) => Point,
): T[] {
  if (points.length < 3) return points

  let maxDist = 0
  let index = 0
  const first = toPoint(points[0])
  const last = toPoint(points[points.length - 1])
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(toPoint(points[i]), first, last)
    if (d > maxDist) {
      maxDist = d
      index = i
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyRDP(points.slice(0, index + 1), epsilon, toPoint)
    const right = simplifyRDP(points.slice(index), epsilon, toPoint)
    return [...left.slice(0, -1), ...right]
  }
  return [points[0], points[points.length - 1]]
}
