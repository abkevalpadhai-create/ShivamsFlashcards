import { useEffect, useRef, useState } from 'react'
import {
  createEmptyCard,
  migrateCard,
  touchCard,
} from '../data/cardModel'
import {
  createCardImage,
  getImageFileFromClipboard,
} from '../utils/imageUtils'
import CardCanvas from './CardCanvas'

const REVISION_LABELS = {
  red: 'Every 5 days',
  blue: 'Every 15 days',
  green: 'Every 60 days',
}

function SideEditor({
  sideName,
  side,
  onChange,
}) {
  const fileInputRef = useRef(null)
  const [imageMessage, setImageMessage] = useState('')

  const updateText = (event) => {
    onChange({
      ...side,
      text: event.target.value,
    })
  }

  const processImage = async (file) => {
    if (!file) return

    try {
      setImageMessage('Processing image...')

      const image = await createCardImage(file)

      onChange({
        ...side,
        image,
      })

      setImageMessage('Image added successfully.')
    } catch (error) {
      console.error(error)

      setImageMessage(
        error.message || 'Could not add image.',
      )
    }
  }

  const handlePaste = async (event) => {
    const imageFile = getImageFileFromClipboard(
      event.clipboardData,
    )

    if (!imageFile) return

    event.preventDefault()
    await processImage(imageFile)
  }

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]

    await processImage(file)

    event.target.value = ''
  }

  const removeImage = () => {
    onChange({
      ...side,
      image: null,
    })

    setImageMessage('')
  }

  return (
    <section
      className="card-side-editor canvas-side-editor"
      onPaste={handlePaste}
    >
      <div className="card-side-editor-heading">
        <div>
          <span className="card-side-kicker">
            {sideName} side
          </span>

          <h3>
            {sideName === 'Front'
              ? 'Question / prompt'
              : 'Answer / content'}
          </h3>
        </div>

        <span className="paste-hint">
          Ctrl+V image from OneNote
        </span>
      </div>

      <textarea
        className="card-side-textarea"
        value={side.text}
        onChange={updateText}
        onPaste={handlePaste}
        placeholder={
          sideName === 'Front'
            ? 'Type your question or prompt here.'
            : 'Type your answer or content here.'
        }
      />

      <div className="canvas-editor-label-row">
        <span>Card surface</span>

        <small>
          Mouse: move and resize image
        </small>
      </div>

      <CardCanvas
        side={side}
        sideName={sideName}
        editable
        onSideChange={onChange}
        onPaste={handlePaste}
        onChooseImage={() =>
          fileInputRef.current?.click()
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleFileChange}
      />

      <div className="card-image-zone-actions canvas-image-actions">
        {side.image?.src ? (
          <>
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                fileInputRef.current?.click()
              }
            >
              Replace image
            </button>

            <button
              type="button"
              className="danger-text-button"
              onClick={removeImage}
            >
              Remove image
            </button>
          </>
        ) : (
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              fileInputRef.current?.click()
            }
          >
            Choose image
          </button>
        )}
      </div>

      {imageMessage && (
        <div className="image-processing-message">
          {imageMessage}
        </div>
      )}
    </section>
  )
}

export default function CardEditor({
  card,
  onChange,
  onDone,
  onDelete,
}) {
  const [draft, setDraft] = useState(() =>
    card
      ? migrateCard(card)
      : createEmptyCard(),
  )

  useEffect(() => {
    setDraft(
      card
        ? migrateCard(card)
        : createEmptyCard(),
    )
  }, [card])

  const commit = (nextCard) => {
    const updatedCard = touchCard(nextCard)

    setDraft(updatedCard)
    onChange?.(updatedCard)
  }

  const updateSide = (sideName, nextSide) => {
    commit({
      ...draft,
      [sideName]: nextSide,
    })
  }

  const updateColour = (color) => {
    commit({
      ...draft,
      color,
    })
  }

  return (
    <div className="card-editor-backdrop">
      <div className="card-editor-modal rich-editor-modal">
        <header className="card-editor-header">
          <div>
            <span className="editor-kicker">
              AUTO-SAVING TWO-SIDED CARD
            </span>

            <h2>
              {card
                ? 'Edit flashcard'
                : 'New flashcard'}
            </h2>
          </div>

          <button
            type="button"
            className="modal-close-button"
            onClick={onDone}
            aria-label="Close editor"
          >
            ×
          </button>
        </header>

        <div className="rich-editor-scroll-area">
          <div className="desktop-split-editor-grid">
            <SideEditor
              sideName="Front"
              side={draft.front}
              onChange={(nextSide) =>
                updateSide('front', nextSide)
              }
            />

            <div className="card-side-divider">
              <span>FLIP CARD</span>
            </div>

            <SideEditor
              sideName="Back"
              side={draft.back}
              onChange={(nextSide) =>
                updateSide('back', nextSide)
              }
            />
          </div>

          <section className="revision-colour-section">
            <div className="revision-section-heading">
              <span className="card-side-kicker">
                Revision colour
              </span>

              <h3>
                Choose the repetition interval
              </h3>
            </div>

            <div className="revision-colour-options">
              {['red', 'blue', 'green'].map(
                (color) => (
                  <button
                    key={color}
                    type="button"
                    className={`revision-colour-option ${color} ${
                      draft.color === color
                        ? 'selected'
                        : ''
                    }`}
                    onClick={() =>
                      updateColour(color)
                    }
                  >
                    <span
                      className={`revision-dot ${color}`}
                    />

                    <span>
                      <strong>
                        {color[0].toUpperCase() +
                          color.slice(1)}
                      </strong>

                      <small>
                        {REVISION_LABELS[color]}
                      </small>
                    </span>
                  </button>
                ),
              )}
            </div>
          </section>
        </div>

        <footer className="card-editor-footer">
          <span className="autosave-status">
            Changes save automatically
          </span>

          <div className="editor-footer-actions">
            {card && onDelete && (
              <button
                type="button"
                className="delete-card-button"
                onClick={() => onDelete(draft)}
              >
                Delete
              </button>
            )}

            <button
              type="button"
              className="done-card-button"
              onClick={onDone}
            >
              Done
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}