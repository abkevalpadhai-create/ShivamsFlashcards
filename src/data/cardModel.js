export const CARD_SCHEMA_VERSION = 2

export const createEmptyCardSide = () => ({
  text: '',
  image: null,
  strokes: [],
})

export const createEmptyCard = (overrides = {}) => {
  const now = new Date().toISOString()

  return {
    id: crypto.randomUUID(),
    schemaVersion: CARD_SCHEMA_VERSION,

    front: createEmptyCardSide(),
    back: createEmptyCardSide(),

    color: 'red',
    nextReviewAt: null,
    lastReviewedAt: null,

    createdAt: now,
    updatedAt: now,

    ...overrides,
  }
}

const normaliseImage = (image) => {
  if (!image) return null

  if (typeof image === 'string') {
    return {
      src: image,
      x: 50,
      y: 50,
      width: 500,
      height: 300,
    }
  }

  if (typeof image === 'object' && image.src) {
    return {
      src: image.src,
      x: Number.isFinite(image.x) ? image.x : 50,
      y: Number.isFinite(image.y) ? image.y : 50,
      width: Number.isFinite(image.width) ? image.width : 500,
      height: Number.isFinite(image.height) ? image.height : 300,
    }
  }

  return null
}

const normaliseSide = (side = {}) => ({
  text: typeof side.text === 'string' ? side.text : '',
  image: normaliseImage(side.image),
  strokes: Array.isArray(side.strokes) ? side.strokes : [],
})

export const migrateCard = (card = {}) => {
  if (card.schemaVersion === CARD_SCHEMA_VERSION && card.front && card.back) {
    return {
      ...card,
      front: normaliseSide(card.front),
      back: normaliseSide(card.back),
    }
  }

  const now = new Date().toISOString()

  return {
    ...card,

    id: card.id || crypto.randomUUID(),
    schemaVersion: CARD_SCHEMA_VERSION,

    front: {
      text:
        typeof card.question === 'string'
          ? card.question
          : '',
      image: normaliseImage(card.image),
      strokes: [],
    },

    back: {
      text:
        typeof card.answer === 'string'
          ? card.answer
          : '',
      image: null,
      strokes: [],
    },

    color: card.color || 'red',
    nextReviewAt: card.nextReviewAt || null,
    lastReviewedAt: card.lastReviewedAt || null,

    createdAt: card.createdAt || now,
    updatedAt: card.updatedAt || now,
  }
}

export const migrateCards = (cards) => {
  if (!Array.isArray(cards)) return []
  return cards.map(migrateCard)
}

export const touchCard = (card) => ({
  ...card,
  updatedAt: new Date().toISOString(),
})