export const REVISION_INTERVALS = {
  red: 5,
  blue: 15,
  green: 60,
}

export const REVISION_LABELS = {
  red: 'Red',
  blue: 'Blue',
  green: 'Green',
}

export function getNextReviewDate(color, fromDate = new Date()) {
  const interval =
    REVISION_INTERVALS[color] ?? REVISION_INTERVALS.red

  const nextDate = new Date(fromDate)

  nextDate.setHours(0, 0, 0, 0)
  nextDate.setDate(nextDate.getDate() + interval)

  return nextDate.toISOString()
}

export function isCardDue(card, now = new Date()) {
  if (!card?.nextReviewAt) {
    return false
  }

  const today = new Date(now)
  today.setHours(23, 59, 59, 999)

  const reviewDate = new Date(card.nextReviewAt)

  return reviewDate <= today
}

export function formatReviewDate(dateString) {
  if (!dateString) {
    return 'Not scheduled'
  }

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Invalid date'
  }

  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function getDaysUntilReview(dateString) {
  if (!dateString) {
    return null
  }

  const today = new Date()
  const target = new Date(dateString)

  today.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)

  return Math.round(
    (target.getTime() - today.getTime()) /
      (1000 * 60 * 60 * 24),
  )
}