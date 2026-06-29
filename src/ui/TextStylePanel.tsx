import { FONT_SIZE_MAX_PX, FONT_SIZE_MIN_PX } from '../constants'
import type { TextStyle } from '../engine'
import { Slider } from '../components/ui/slider'
import { ColorSwatches } from './ColorSwatches'

export function TextStylePanel({
  style,
  onChange,
}: {
  style: TextStyle
  onChange: (patch: Partial<TextStyle>) => void
}) {
  return (
    <div className="flex w-48 flex-col gap-3 rounded-md bg-white/90 p-3 shadow">
      <ColorSwatches
        value={style.color}
        onChange={(color) => onChange({ color })}
      />

      <label className="flex flex-col gap-1 text-xs text-neutral-700">
        Font size
        <Slider
          value={[style.fontSize]}
          min={FONT_SIZE_MIN_PX}
          max={FONT_SIZE_MAX_PX}
          step={1}
          onValueChange={([fontSize]) => onChange({ fontSize })}
        />
      </label>

      <div className="flex gap-1">
        <ToggleButton
          label="Bold"
          active={style.fontWeight === 'bold'}
          onClick={() =>
            onChange({
              fontWeight: style.fontWeight === 'bold' ? 'normal' : 'bold',
            })
          }
        >
          B
        </ToggleButton>
        <ToggleButton
          label="Italic"
          active={style.fontStyle === 'italic'}
          onClick={() =>
            onChange({
              fontStyle: style.fontStyle === 'italic' ? 'normal' : 'italic',
            })
          }
        >
          I
        </ToggleButton>
      </div>

      <label className="flex items-center gap-2 text-xs text-neutral-700">
        <input
          type="checkbox"
          checked={style.backgroundColor !== null}
          onChange={(e) =>
            onChange({ backgroundColor: e.target.checked ? '#ffffff' : null })
          }
        />
        Background
      </label>

      {style.backgroundColor !== null && (
        <ColorSwatches
          label="Background"
          value={style.backgroundColor}
          onChange={(backgroundColor) => onChange({ backgroundColor })}
        />
      )}
    </div>
  )
}

function ToggleButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`h-7 w-7 rounded text-sm font-semibold ${
        active
          ? 'bg-neutral-800 text-white'
          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
      }`}
    >
      {children}
    </button>
  )
}
