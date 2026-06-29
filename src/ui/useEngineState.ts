import { useEffect, useState } from 'react'
import { DEFAULT_MARKER_STYLE, DEFAULT_TEXT_STYLE } from '../constants'
import type { DrawingEngine, MarkerStyle, TextStyle, ToolKind } from '../engine'

/**
 * Mirrors a DrawingEngine's tool/style/textStyle in React state by subscribing
 * to `toolChanged`/`styleChanged`, so the UI reflects the engine even when it
 * changes programmatically, not just from clicks routed through this hook's caller.
 */
export function useEngineState(engine: DrawingEngine | null): {
  tool: ToolKind
  style: MarkerStyle
  textStyle: TextStyle
  canUndo: boolean
  canRedo: boolean
  activeMarkerCount: number
  replayActive: boolean
  replayIndex: number
  replayTotal: number
} {
  const [tool, setTool] = useState<ToolKind>('pan')
  const [style, setStyle] = useState<MarkerStyle>(DEFAULT_MARKER_STYLE)
  const [textStyle, setTextStyle] = useState<TextStyle>(DEFAULT_TEXT_STYLE)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [activeMarkerCount, setActiveMarkerCount] = useState(0)
  const [replayActive, setReplayActive] = useState(false)
  const [replayIndex, setReplayIndex] = useState(0)
  const [replayTotal, setReplayTotal] = useState(0)

  useEffect(() => {
    if (!engine) return

    // The engine's initial tool/style/textStyle/history match this hook's
    // useState defaults by construction (a fresh engine starts with no
    // history), so no synchronous sync call is needed here — only subscribe
    // for changes.
    const offTool = engine.on('toolChanged', ({ tool }) => setTool(tool))
    const offStyle = engine.on('styleChanged', ({ style: next }) => {
      // styleChanged carries either MarkerStyle or TextStyle; tell them apart
      // by a field unique to each.
      if ('strokeWidth' in next) setStyle(next)
      else setTextStyle(next)
    })
    const offHistory = engine.on('historyChanged', ({ canUndo, canRedo }) => {
      setCanUndo(canUndo)
      setCanRedo(canRedo)
    })
    const offActive = engine.on('activeMarkersChanged', ({ count }) =>
      setActiveMarkerCount(count),
    )
    const offReplay = engine.on('replayChanged', ({ active, index, total }) => {
      setReplayActive(active)
      setReplayIndex(index)
      setReplayTotal(total)
    })

    return () => {
      offTool()
      offStyle()
      offHistory()
      offActive()
      offReplay()
    }
  }, [engine])

  return {
    tool,
    style,
    textStyle,
    canUndo,
    canRedo,
    activeMarkerCount,
    replayActive,
    replayIndex,
    replayTotal,
  }
}
