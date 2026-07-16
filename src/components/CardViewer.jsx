import {
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Maximize,
  Monitor,
  Pencil,
  RectangleVertical,
  RefreshCw,
  X,
} from 'lucide-react'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

function getSideData(card, side) {
  if (!card) {
    return {
      text: '',
      image: null,
      strokes: [],
    }
  }

  const sideData = card?.[side] || {}

  const fallbackText =
    side === 'front'
      ? card?.question || ''
      : card?.answer || ''

  const image =
    sideData?.image?.src ||
    sideData?.image ||
    (side === 'front' ? card?.image : null) ||
    null

  return {
    text:
      typeof sideData?.text === 'string'
        ? sideData.text
        : fallbackText,

    image,

    strokes: Array.isArray(sideData?.strokes)
      ? sideData.strokes
      : [],
  }
}

function CardViewer({
  cards = [],
  initialCardId = null,
  onClose,
  onEdit,
  onObservation,
}) {
  const viewerRef = useRef(null)

  const initialIndex = Math.max(
    0,
    cards.findIndex(
      (card) => card.id === initialCardId,
    ),
  )

  const [currentIndex, setCurrentIndex] =
    useState(initialIndex)

  const [side, setSide] = useState('front')

  /*
   * Fullscreen card viewer orientation.
   *
   * Portrait:
   * Tall vertical card.
   *
   * Landscape:
   * Wide card for horizontal questions,
   * mathematical images and diagrams.
   */
  const [viewerOrientation, setViewerOrientation] =
    useState('portrait')

  const currentCard = cards[currentIndex] || null

  const currentSide = getSideData(
    currentCard,
    side,
  )

  const isFirst = currentIndex <= 0

  const isLast =
    currentIndex >= cards.length - 1

  const isPortrait =
    viewerOrientation === 'portrait'

  const toggleViewerOrientation =
    useCallback(() => {
      setViewerOrientation((current) =>
        current === 'portrait'
          ? 'landscape'
          : 'portrait',
      )
    }, [])

  const goPrevious = useCallback(() => {
    setCurrentIndex((current) => {
      if (current <= 0) {
        return current
      }

      return current - 1
    })

    /*
     * New card always opens on its front side.
     * Portrait/Landscape mode is preserved.
     */
    setSide('front')
  }, [])

  const goNext = useCallback(() => {
    setCurrentIndex((current) => {
      if (current >= cards.length - 1) {
        return current
      }

      return current + 1
    })

    /*
     * New card always opens on its front side.
     * Portrait/Landscape mode is preserved.
     */
    setSide('front')
  }, [cards.length])

  const flipCard = useCallback(() => {
    setSide((current) =>
      current === 'front'
        ? 'back'
        : 'front',
    )
  }, [])

  const closeViewer = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      }
    } catch (error) {
      console.error(
        'Could not exit fullscreen:',
        error,
      )
    }

    onClose?.()
  }, [onClose])

  const enterFullscreen = useCallback(async () => {
    const element = viewerRef.current

    if (!element) {
      return
    }

    try {
      if (!document.fullscreenElement) {
        await element.requestFullscreen()
      }
    } catch (error) {
      console.warn(
        'Automatic fullscreen was not allowed by the browser:',
        error,
      )
    }
  }, [])

  /*
   * Try to enter true browser fullscreen automatically.
   *
   * If the browser refuses automatic fullscreen,
   * the viewer still works as a full-window overlay.
   */
  useEffect(() => {
    enterFullscreen()
  }, [enterFullscreen])

  /*
   * Keyboard controls:
   *
   * Left Arrow  = Previous card
   * Right Arrow = Next card
   * Space       = Flip card
   * P           = Portrait/Landscape
   */
  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target

      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable

      if (isTyping) {
        return
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrevious()
        return
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
        return
      }

      if (
        event.key === ' ' ||
        event.code === 'Space'
      ) {
        event.preventDefault()
        flipCard()
        return
      }

      if (
        event.key === 'p' ||
        event.key === 'P'
      ) {
        event.preventDefault()
        toggleViewerOrientation()
        return
      }

      if (event.key === 'Escape') {
        /*
         * The browser may consume Escape when
         * leaving true fullscreen.
         *
         * The fullscreenchange listener handles
         * that situation.
         */
        if (!document.fullscreenElement) {
          onClose?.()
        }
      }
    }

    window.addEventListener(
      'keydown',
      handleKeyDown,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
      )
    }
  }, [
    flipCard,
    goNext,
    goPrevious,
    onClose,
    toggleViewerOrientation,
  ])

  /*
   * If the user exits true fullscreen using Esc,
   * close the card viewer as well.
   */
  useEffect(() => {
    let wasFullscreen = Boolean(
      document.fullscreenElement,
    )

    const handleFullscreenChange = () => {
      const isFullscreen = Boolean(
        document.fullscreenElement,
      )

      if (wasFullscreen && !isFullscreen) {
        onClose?.()
      }

      wasFullscreen = isFullscreen
    }

    document.addEventListener(
      'fullscreenchange',
      handleFullscreenChange,
    )

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        handleFullscreenChange,
      )
    }
  }, [onClose])

  if (!currentCard) {
    return null
  }

  const color =
    currentCard.color || 'red'

  return (
    <div
      ref={viewerRef}
      className={`card-viewer-overlay card-viewer-overlay-${viewerOrientation}`}
      role="dialog"
      aria-modal="true"
      aria-label="Flashcard viewer"
    >
      <button
        type="button"
        className="card-viewer-close"
        onClick={closeViewer}
        aria-label="Close card viewer"
        title="Close viewer"
      >
        <X size={30} />
      </button>

      <button
        type="button"
        className="card-viewer-fullscreen-button"
        onClick={enterFullscreen}
        aria-label="Enter fullscreen"
        title="Enter fullscreen"
      >
        <Maximize size={20} />
      </button>

      {/*
        Portrait / Landscape toggle.

        In Portrait mode, the button displays
        "Landscape" because clicking it switches
        to Landscape.

        In Landscape mode, it displays "Portrait".
      */}
      <button
        type="button"
        className="card-viewer-orientation-button"
        onClick={toggleViewerOrientation}
        aria-label={
          isPortrait
            ? 'Switch to landscape mode'
            : 'Switch to portrait mode'
        }
        title={
          isPortrait
            ? 'Switch to Landscape — P'
            : 'Switch to Portrait — P'
        }
      >
        {isPortrait ? (
          <Monitor size={20} />
        ) : (
          <RectangleVertical size={20} />
        )}

        <span>
          {isPortrait
            ? 'Landscape'
            : 'Portrait'}
        </span>
      </button>

      <div className="card-viewer-position">
        Card {currentIndex + 1} of{' '}
        {cards.length}
      </div>

      <button
        type="button"
        className="card-viewer-nav card-viewer-nav-left"
        onClick={goPrevious}
        disabled={isFirst}
        aria-label="Previous card"
        title="Previous card — Left arrow"
      >
        <ChevronLeft size={58} />
      </button>

      <article
        className={[
          'card-viewer-card',
          `card-viewer-card-${color}`,
          `card-viewer-card-${viewerOrientation}`,
        ].join(' ')}
      >
        <header className="card-viewer-card-header">
          <span
            className={`card-viewer-color-badge card-viewer-color-${color}`}
          >
            {color.toUpperCase()}
          </span>

          <span className="card-viewer-side-label">
            {side.toUpperCase()}
          </span>
        </header>

        <div className="card-viewer-card-content">
          {currentSide.text ? (
            <div className="card-viewer-text">
              {currentSide.text}
            </div>
          ) : null}

          <div className="card-viewer-media-area">

  {currentSide.image && (
    <>
      <img
        src={currentSide.image}
        alt=""
        className="card-viewer-image"
        draggable="false"
      />

      <svg
        className="card-viewer-strokes"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
      >
        {(currentSide.strokes || []).map((stroke, index) => (
          <path
            key={index}
            d={stroke.path}
            fill="none"
            stroke={stroke.color || "#ff2d55"}
            strokeWidth={stroke.width || 4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </>
  )}

  {!currentSide.image &&
    (currentSide.strokes?.length > 0 ? (
      <svg
        className="card-viewer-strokes"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
      >
        {currentSide.strokes.map((stroke, index) => (
          <path
            key={index}
            d={stroke.path}
            fill="none"
            stroke={stroke.color || "#ff2d55"}
            strokeWidth={stroke.width || 4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    ) : (
      <span className="card-viewer-empty">
        Empty {side}
      </span>
    ))}
</div>
        </div>

        <footer className="card-viewer-card-actions">
          <button
            type="button"
            onClick={flipCard}
            title="Flip card — Space"
          >
            <RefreshCw size={18} />
            <span>Flip</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onObservation?.(currentCard)
            }
          >
            <ClipboardCopy size={18} />
            <span>Observation</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onEdit?.(currentCard)
            }
          >
            <Pencil size={18} />
            <span>Edit</span>
          </button>
        </footer>
      </article>

      <button
        type="button"
        className="card-viewer-nav card-viewer-nav-right"
        onClick={goNext}
        disabled={isLast}
        aria-label="Next card"
        title="Next card — Right arrow"
      >
        <ChevronRight size={58} />
      </button>
    </div>
  )
}

export default CardViewer