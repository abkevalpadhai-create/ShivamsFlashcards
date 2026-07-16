import { useEffect, useRef, useState } from 'react'

const COLOR_FAMILIES = [
  { hue: 0, name: 'Red' },
  { hue: 15, name: 'Orange red' },
  { hue: 30, name: 'Orange' },
  { hue: 45, name: 'Gold' },
  { hue: 60, name: 'Yellow' },
  { hue: 90, name: 'Lime' },
  { hue: 120, name: 'Green' },
  { hue: 150, name: 'Mint' },
  { hue: 180, name: 'Cyan' },
  { hue: 200, name: 'Sky blue' },
  { hue: 220, name: 'Blue' },
  { hue: 240, name: 'Indigo' },
  { hue: 270, name: 'Purple' },
  { hue: 300, name: 'Magenta' },
  { hue: 330, name: 'Pink' },
]

const LIGHTNESS_LEVELS = [
  25,
  35,
  45,
  55,
  65,
  75,
  85,
]

const COLOUR_PRESETS = [
  '#ffffff',
  '#f8fafc',
  '#e2e8f0',
  '#94a3b8',
  '#64748b',
  '#334155',
  '#111827',
  '#000000',

  ...COLOR_FAMILIES.flatMap(({ hue }) =>
    LIGHTNESS_LEVELS.map(
      (lightness) =>
        `hsl(${hue} 90% ${lightness}%)`,
    ),
  ),
]

export default function PenToolbar({
  tool,
  color,
  width,
  onToolChange,
  onColorChange,
  onWidthChange,
}) {
  const [paletteOpen, setPaletteOpen] =
    useState(false)

  const paletteRef = useRef(null)

  useEffect(() => {
    const handleOutsidePointer = (event) => {
      if (
        paletteRef.current &&
        !paletteRef.current.contains(event.target)
      ) {
        setPaletteOpen(false)
      }
    }

    document.addEventListener(
      'pointerdown',
      handleOutsidePointer,
    )

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsidePointer,
      )
    }
  }, [])

  return (
    <div
      className="pen-toolbar"
      onPointerDown={(event) =>
        event.stopPropagation()
      }
    >
      <div className="pen-tool-buttons">
        <button
          type="button"
          className={`pen-tool-button ${
            tool === 'pen' ? 'active' : ''
          }`}
          onClick={() => onToolChange('pen')}
          title="Pen mode"
        >
          <span className="pen-tool-icon">✒</span>
          <span>Pen</span>
        </button>

        <button
          type="button"
          className={`pen-tool-button ${
            tool === 'eraser' ? 'active' : ''
          }`}
          onClick={() => onToolChange('eraser')}
          title="Whole-stroke eraser"
        >
          <span className="pen-tool-icon">⌫</span>
          <span>Eraser</span>
        </button>
      </div>

      <div
        className="pen-colour-control"
        ref={paletteRef}
      >
        <button
          type="button"
          className="pen-colour-button"
          onClick={() =>
            setPaletteOpen((current) => !current)
          }
          title="Choose pen colour"
        >
          <span
            className="current-pen-colour"
            style={{ background: color }}
          />

          <span>Colour</span>

          <span className="colour-chevron">
            {paletteOpen ? '▲' : '▼'}
          </span>
        </button>

        {paletteOpen && (
          <div className="pen-colour-popover">
            <div className="pen-colour-popover-header">
              <div>
                <strong>Pen colour</strong>
                <small>
                  {COLOUR_PRESETS.length} presets +
                  custom colour
                </small>
              </div>

              <button
                type="button"
                className="close-colour-popover"
                onClick={() =>
                  setPaletteOpen(false)
                }
                aria-label="Close colour palette"
              >
                ×
              </button>
            </div>

            <div className="pen-colour-grid">
              {COLOUR_PRESETS.map(
                (preset, index) => (
                  <button
                    key={`${preset}-${index}`}
                    type="button"
                    className={`pen-colour-swatch ${
                      color === preset
                        ? 'selected'
                        : ''
                    }`}
                    style={{
                      background: preset,
                    }}
                    onClick={() => {
                      onColorChange(preset)
                      setPaletteOpen(false)
                    }}
                    title={`Choose ${preset}`}
                    aria-label={`Choose colour ${index + 1}`}
                  />
                ),
              )}
            </div>

            <label className="custom-colour-row">
              <span>
                <strong>Custom colour</strong>
                <small>
                  Choose any colour you want
                </small>
              </span>

              <input
                type="color"
                value={
                  color.startsWith('#') &&
                  color.length === 7
                    ? color
                    : '#ffffff'
                }
                onChange={(event) =>
                  onColorChange(event.target.value)
                }
              />
            </label>
          </div>
        )}
      </div>

      <label className="pen-width-control">
        <div className="pen-width-heading">
          <span>Width</span>
          <strong>{width}px</strong>
        </div>

        <div className="pen-width-slider-row">
          <span className="pen-width-preview thin" />

          <input
            type="range"
            min="1"
            max="30"
            step="1"
            value={width}
            onChange={(event) =>
              onWidthChange(
                Number(event.target.value),
              )
            }
          />

          <span className="pen-width-preview thick" />
        </div>
      </label>
    </div>
  )
}