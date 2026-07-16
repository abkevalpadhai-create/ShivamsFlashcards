import { ClipboardCopy, Edit3, RefreshCw } from 'lucide-react'
import { useState } from 'react'

function InkPreview({ strokes = [] }) {
  if (!Array.isArray(strokes) || strokes.length === 0) return null

  return (
    <svg className="grid-card-ink" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      {strokes.map((stroke, strokeIndex) => {
        const points = Array.isArray(stroke?.points) ? stroke.points : []
        if (!points.length) return null
        const d = points.map((point, index) => {
          const x = (Number(point.x) || 0) * 1000
          const y = (Number(point.y) || 0) * 600
          return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
        }).join(' ')
        return (
          <path
            key={stroke.id || strokeIndex}
            d={d}
            fill="none"
            stroke={stroke.color || '#ef4444'}
            strokeWidth={Math.max(1.5, Number(stroke.baseSize) || 3)}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
    </svg>
  )
}

export default function GridFlashcard({ card, onEdit, onObservation }) {
  const [activeSide, setActiveSide] = useState('front')
  const side = card?.[activeSide] || {}
  const isFront = activeSide === 'front'
  const text = side.text?.trim() || ''
  const image = side.image?.src || null

  return (
    <article className={`grid-real-card ${card.color || 'red'}`}>
      <div className="grid-real-card-topbar">
        <span className={`card-color-badge ${card.color || 'red'}`}>
          {(card.color || 'red').toUpperCase()}
        </span>
        <span className="grid-real-card-side">{isFront ? 'FRONT' : 'BACK'}</span>
      </div>

      <div className="grid-real-card-stage">
        {text && <div className="grid-real-card-text">{text}</div>}
        {image && (
          <img
            className="grid-real-card-image"
            src={image}
            alt={isFront ? 'Question' : 'Answer'}
            draggable="false"
          />
        )}
        {!text && !image && (!side.strokes || side.strokes.length === 0) && (
          <div className="grid-real-card-empty">
            {isFront ? 'Empty front' : 'No answer added yet.'}
          </div>
        )}
        <InkPreview strokes={side.strokes} />
      </div>

      <div className="grid-real-card-hover-actions">
        <button
  type="button"
  onClick={(event) => {
    event.stopPropagation()

    setActiveSide((current) =>
      current === 'front' ? 'back' : 'front',
    )
  }}
>
  <RefreshCw size={16} />
  <span>Flip</span>
</button>
        <button type="button" onClick={() => onEdit?.(card)}>
          <Edit3 size={16} /> <span>Edit</span>
        </button>
        <button type="button" onClick={() => onObservation?.(card)}>
          <ClipboardCopy size={16} /> <span>Observation</span>
        </button>
      </div>
    </article>
  )
}
