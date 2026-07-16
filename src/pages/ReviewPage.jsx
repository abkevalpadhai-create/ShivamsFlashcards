import {
  CalendarCheck2,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  getNextReviewDate,
  isCardDue,
  REVISION_INTERVALS,
  REVISION_LABELS,
} from '../data/revision'

const CARDS_STORAGE_KEY = 'shivams-flashcards-concept-cards'

function ReviewPage() {
  const [cards, setCards] = useState(() => {
    try {
      const saved = localStorage.getItem(CARDS_STORAGE_KEY)

      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [showAnswer, setShowAnswer] = useState(false)
  const [reviewedCount, setReviewedCount] = useState(0)

  const dueCards = useMemo(
    () =>
      cards
        .filter((card) => isCardDue(card))
        .sort(
          (firstCard, secondCard) =>
            new Date(firstCard.nextReviewAt) -
            new Date(secondCard.nextReviewAt),
        ),
    [cards],
  )

  const currentCard = dueCards[0] ?? null

  const dueCounts = useMemo(
    () => ({
      red: dueCards.filter((card) => card.color === 'red').length,

      blue: dueCards.filter((card) => card.color === 'blue').length,

      green: dueCards.filter((card) => card.color === 'green').length,
    }),
    [dueCards],
  )

  const totalSessionCards = reviewedCount + dueCards.length

  const reviewCard = (color) => {
    if (!currentCard) {
      return
    }

    const now = new Date()

    const updatedCards = cards.map((card) => {
      if (card.id !== currentCard.id) {
        return card
      }

      return {
        ...card,
        color,
        lastReviewedAt: now.toISOString(),
        nextReviewAt: getNextReviewDate(color, now),
        updatedAt: now.toISOString(),
      }
    })

    setCards(updatedCards)

    localStorage.setItem(
      CARDS_STORAGE_KEY,
      JSON.stringify(updatedCards),
    )

    setReviewedCount((count) => count + 1)
    setShowAnswer(false)
  }

  const resetSessionCounter = () => {
    setReviewedCount(0)
    setShowAnswer(false)
  }

  return (
    <main className="page-content today-review-page">
      <section className="welcome-card">
        <div className="welcome-icon">
          <CalendarCheck2 size={34} strokeWidth={1.8} />
        </div>

        <div>
          <p className="eyebrow">
            Shivam&apos;s Flashcards
          </p>

          <h1>Today&apos;s Review</h1>

          <p className="page-description">
            Review every due card and schedule its next repetition
            automatically.
          </p>
        </div>
      </section>

      <section className="review-dashboard">
        <article className="review-stat-card">
          <span>Due now</span>
          <strong>{dueCards.length}</strong>
        </article>

        <article className="review-stat-card red">
          <span>Red</span>
          <strong>{dueCounts.red}</strong>
        </article>

        <article className="review-stat-card blue">
          <span>Blue</span>
          <strong>{dueCounts.blue}</strong>
        </article>

        <article className="review-stat-card green">
          <span>Green</span>
          <strong>{dueCounts.green}</strong>
        </article>
      </section>

      {currentCard ? (
        <section className="review-workspace">
          <header className="review-progress-header">
            <div>
              <p className="workspace-label">
                Review session
              </p>

              <h2>
                Card {reviewedCount + 1} of {totalSessionCards}
              </h2>
            </div>

            <div className="review-progress-text">
              {reviewedCount} completed
            </div>
          </header>

          <div className="review-progress-track">
            <div
              className="review-progress-fill"
              style={{
                width: `${
                  totalSessionCards > 0
                    ? (reviewedCount / totalSessionCards) * 100
                    : 0
                }%`,
              }}
            />
          </div>

          <article className={`review-card ${currentCard.color}`}>
            <div className="review-card-color-line" />

            <div className="review-question-section">
              <div className="review-section-label">
                Question
              </div>

              <h3>
                {currentCard.question?.trim() || 'Untitled card'}
              </h3>

              {currentCard.image && (
                <div className="review-image-wrap">
                  <div className="review-image-label">
                    <ImageIcon size={16} />
                    Attached image
                  </div>

                  <img
                    alt="Flashcard attachment"
                    src={currentCard.image}
                  />
                </div>
              )}
            </div>

            <div className="review-answer-section">
              {showAnswer ? (
                <>
                  <div className="review-section-label">
                    Answer
                  </div>

                  <div className="review-answer-content">
                    {currentCard.answer?.trim() || 'No answer added.'}
                  </div>

                  <button
                    className="hide-answer-button"
                    type="button"
                    onClick={() => setShowAnswer(false)}
                  >
                    <EyeOff size={18} />
                    Hide answer
                  </button>
                </>
              ) : (
                <button
                  className="show-answer-button"
                  type="button"
                  onClick={() => setShowAnswer(true)}
                >
                  <Eye size={20} />
                  Show answer
                </button>
              )}
            </div>
          </article>

          {showAnswer && (
            <section className="review-rating-panel">
              <div className="review-rating-heading">
                <p className="workspace-label">
                  How well did you remember it?
                </p>

                <h3>Choose the next repetition</h3>
              </div>

              <div className="review-rating-options">
                {Object.entries(REVISION_INTERVALS).map(
                  ([color, days]) => (
                    <button
                      className={`review-rating-button ${color}`}
                      key={color}
                      type="button"
                      onClick={() => reviewCard(color)}
                    >
                      <span className="rating-color-dot" />

                      <strong>
                        {REVISION_LABELS[color]}
                      </strong>

                      <small>
                        Review again in {days} days
                      </small>
                    </button>
                  ),
                )}
              </div>
            </section>
          )}
        </section>
      ) : (
        <section className="review-complete-state">
          <div className="review-complete-icon">
            <CheckCircle2 size={48} />
          </div>

          <h2>
            {reviewedCount > 0
              ? 'Review session complete'
              : 'Nothing due right now'}
          </h2>

          <p>
            {reviewedCount > 0
              ? `You reviewed ${reviewedCount} ${
                  reviewedCount === 1 ? 'card' : 'cards'
                } in this session.`
              : 'Your next cards will automatically appear here when their review dates arrive.'}
          </p>

          {reviewedCount > 0 && (
            <button
              className="secondary-button"
              type="button"
              onClick={resetSessionCounter}
            >
              <RotateCcw size={18} />
              Finish session
            </button>
          )}
        </section>
      )}
    </main>
  )
}

export default ReviewPage