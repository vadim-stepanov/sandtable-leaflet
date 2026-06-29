import { ANCHOR_FOCUS_RADIUS_METERS } from '../constants'
import type { LatLng, LatLngBounds, Marker } from './types'

const EARTH_RADIUS_M = 6_371_000
const METERS_PER_DEGREE_LAT = 111_320

/** Great-circle distance between two geo points, in meters (haversine). */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

function boundsOfPoints(points: LatLng[]): LatLngBounds {
  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  return {
    sw: { lat: Math.min(...lats), lng: Math.min(...lngs) },
    ne: { lat: Math.max(...lats), lng: Math.max(...lngs) },
  }
}

/** Bounding box around a center point, `meters` out in every direction. */
function boundsAroundPoint(center: LatLng, meters: number): LatLngBounds {
  const dLat = meters / METERS_PER_DEGREE_LAT
  const dLng =
    meters / (METERS_PER_DEGREE_LAT * Math.cos((center.lat * Math.PI) / 180))
  return {
    sw: { lat: center.lat - dLat, lng: center.lng - dLng },
    ne: { lat: center.lat + dLat, lng: center.lng + dLng },
  }
}

/**
 * Geo bounding box framing a marker, for `flyToBounds` on replay focus.
 * Anchored markers (pin/text/arrow) only store one geo point — their pixel geometry isn't in world coords — so a real ground
 * extent is faked around the anchor (`ANCHOR_FOCUS_RADIUS_METERS`); framing a
 * true zero-size point would zoom `flyToBounds` in to the map's max zoom.
 */
export function markerBounds(marker: Marker): LatLngBounds {
  switch (marker.type) {
    case 'rect':
      return boundsOfPoints(marker.corners)
    case 'freehand':
      return boundsOfPoints(marker.path)
    case 'circle':
      return boundsAroundPoint(marker.center, marker.radiusMeters)
    case 'pin':
    case 'text':
      return boundsAroundPoint(marker.anchor, ANCHOR_FOCUS_RADIUS_METERS)
    case 'arrow':
      return boundsAroundPoint(marker.tip, ANCHOR_FOCUS_RADIUS_METERS)
  }
}
