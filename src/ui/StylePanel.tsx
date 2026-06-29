import { STROKE_WIDTH_MAX_PX, STROKE_WIDTH_MIN_PX } from '../constants'
import type { MarkerStyle } from '../engine'
import { Slider } from '../components/ui/slider'
import { ColorSwatches } from './ColorSwatches'

export function StylePanel({
  style,
  onChange,
}: {
  style: MarkerStyle
  onChange: (patch: Partial<MarkerStyle>) => void
}) {
  return (
    <div className="flex w-48 flex-col gap-3 rounded-md bg-white/90 p-3 shadow">
      <ColorSwatches
        value={style.color}
        onChange={(color) => onChange({ color })}
      />

      <label className="flex flex-col gap-1 text-xs text-neutral-700">
        Opacity
        <Slider
          value={[style.opacity]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={([opacity]) => onChange({ opacity })}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-neutral-700">
        Stroke width
        <Slider
          value={[style.strokeWidth]}
          min={STROKE_WIDTH_MIN_PX}
          max={STROKE_WIDTH_MAX_PX}
          step={1}
          onValueChange={([strokeWidth]) => onChange({ strokeWidth })}
        />
      </label>

      <label className="flex items-center gap-2 text-xs text-neutral-700">
        <input
          type="checkbox"
          checked={style.fill}
          onChange={(e) => onChange({ fill: e.target.checked })}
        />
        Fill (shapes / arrow)
      </label>
    </div>
  )
}
