import type { LatLng, Marker, MarkerStyle, TextStyle, ToolKind } from './types'

/** Payloads for engine → UI events. The UI subscribes; the engine never imports React. */
export interface EngineEventMap {
  toolChanged: { tool: ToolKind }
  styleChanged: { style: MarkerStyle | TextStyle }
  activeMarkersChanged: { markers: Marker[]; count: number }
  historyChanged: { canUndo: boolean; canRedo: boolean }
  replayChanged: { active: boolean; index: number; total: number }
  /** Text tool released — UI should collect the text (its own dialog, not
   * a native prompt) and call `engine.addTextMarker()` with the result. */
  textInputRequested: { anchor: LatLng; style: TextStyle }
}

export type EngineEvent = keyof EngineEventMap

type Handler<T> = (payload: T) => void

/** Minimal typed event emitter — the one-way engine → UI boundary. */
export class Emitter<TMap extends object> {
  private handlers: { [K in keyof TMap]?: Set<Handler<TMap[K]>> } = {}

  /** Subscribe to an event. Returns an unsubscribe function. */
  on<K extends keyof TMap>(event: K, handler: Handler<TMap[K]>): () => void {
    const set = (this.handlers[event] ??= new Set())
    set.add(handler)
    return () => set.delete(handler)
  }

  emit<K extends keyof TMap>(event: K, payload: TMap[K]): void {
    this.handlers[event]?.forEach((h) => h(payload))
  }

  clear(): void {
    this.handlers = {}
  }
}
