import { describe, expect, it } from 'vitest'
import { haversineMeters, markerBounds } from './geo'
import type { ArrowMarker, CircleMarker, PinMarker, RectMarker } from './types'

const MARKER_STYLE = { color: '#000', opacity: 1, fill: false, strokeWidth: 1 }

describe('haversineMeters', () => {
  it('is zero for the same point', () => {
    expect(haversineMeters({ lat: 50, lng: 30 }, { lat: 50, lng: 30 })).toBe(0)
  })

  it('matches the ~111.2 km/degree of latitude rule of thumb', () => {
    const d = haversineMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })
    expect(d).toBeGreaterThan(110_000)
    expect(d).toBeLessThan(112_000)
  })
})

describe('markerBounds', () => {
  it('rect: normalizes corners regardless of order', () => {
    const marker: RectMarker = {
      type: 'rect',
      id: 'm1',
      corners: [
        { lat: 10, lng: 50 },
        { lat: 5, lng: 40 },
      ],
      style: MARKER_STYLE,
    }
    expect(markerBounds(marker)).toEqual({
      sw: { lat: 5, lng: 40 },
      ne: { lat: 10, lng: 50 },
    })
  })

  it('circle: expands the center by ~radius in both directions', () => {
    const marker: CircleMarker = {
      type: 'circle',
      id: 'm2',
      center: { lat: 0, lng: 0 },
      radiusMeters: 111_320, // ~1 degree of latitude
      style: MARKER_STYLE,
    }
    const bounds = markerBounds(marker)
    expect(bounds.sw.lat).toBeCloseTo(-1, 5)
    expect(bounds.ne.lat).toBeCloseTo(1, 5)
  })

  it('pin: frames a small area around the anchor, not a zero-size point', () => {
    const marker: PinMarker = {
      type: 'pin',
      id: 'm3',
      anchor: { lat: 1, lng: 2 },
      style: { color: '#000', opacity: 1 },
    }
    const bounds = markerBounds(marker)
    expect(bounds.sw.lat).toBeLessThan(1)
    expect(bounds.ne.lat).toBeGreaterThan(1)
    expect(bounds.sw.lng).toBeLessThan(2)
    expect(bounds.ne.lng).toBeGreaterThan(2)
  })

  it('arrow: frames a small area around the head (the geo anchor)', () => {
    const marker: ArrowMarker = {
      type: 'arrow',
      id: 'm4',
      tip: { lat: 3, lng: 4 },
      tailOffset: { x: 100, y: 0 },
      baseHalfWidth: 10,
      style: MARKER_STYLE,
    }
    const bounds = markerBounds(marker)
    expect(bounds.sw.lat).toBeLessThan(3)
    expect(bounds.ne.lat).toBeGreaterThan(3)
  })
})
