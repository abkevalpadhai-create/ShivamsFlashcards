import { useState } from 'react'
import CardCanvas from './CardCanvas'

export default function RichFlashcard({
  card,
  defaultSide = 'front',
  showFlipButton = true,
  onEdit,
}) {
  const [activeSide, setActiveSide] =
    useState(defaultSide)

  const isFront = activeSide === 'front'

  const activeCardSide = isFront
    ? card.front
    : card.back

  const flipCard = () => {
    setActiveSide((current) =>
      current === 'front' ? 'back' : 'front',
    )
  }

  return (
    <article
      className={`rich-flashcard rich-flashcard-${
        card.color || 'red'
      }`}
    >
      <div className="rich-card-topbar">
        <span
          className={`card-color-badge ${
            card.color || 'red'
          }`}
        >
          {(card.color || 'red').toUpperCase()}
        </span>

        <span className="rich-card-current-side">
          {isFront ? 'FRONT' : 'BACK'}
        </span>
      </div>

      <div className="rich-card-stage">
        <CardCanvas
          side={activeCardSide}
          sideName={isFront ? 'Front' : 'Back'}
        />
      </div>

      <div className="rich-card-actions">
        {showFlipButton && (
          <button
            type="button"
            className="rich-card-flip-button"
            onClick={flipCard}
          >
            {isFront
              ? 'Show back'
              : 'Show front'}
          </button>
        )}

        {onEdit && (
          <button
            type="button"
            className="rich-card-edit-button"
            onClick={() => onEdit(card)}
          >
            Edit
          </button>
        )}
      </div>
    </article>
  )
}