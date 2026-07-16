import JSZip from 'jszip'
import {
  createEmptyCard,
  migrateCard,
} from '../data/cardModel'

export const CARD_IMPORT_FORMAT =
  'shivams-flashcards-import'

export const CARD_IMPORT_VERSION = 1

const DEFAULT_MAX_CARDS_PER_FOLDER = 300

const SUPPORTED_IMAGE_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'webp',
]

const getExtension = (filename = '') => {
  const parts = filename
    .toLowerCase()
    .split('.')

  return parts.length > 1
    ? parts.pop()
    : ''
}

const isSupportedImage = (filename) =>
  SUPPORTED_IMAGE_EXTENSIONS.includes(
    getExtension(filename),
  )

const getMimeType = (filename) => {
  const extension = getExtension(filename)

  if (extension === 'png') {
    return 'image/png'
  }

  if (
    extension === 'jpg' ||
    extension === 'jpeg'
  ) {
    return 'image/jpeg'
  }

  if (extension === 'webp') {
    return 'image/webp'
  }

  return 'application/octet-stream'
}

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      resolve(reader.result)
    }

    reader.onerror = () => {
      reject(
        new Error(
          'Could not read an imported image.',
        ),
      )
    }

    reader.readAsDataURL(blob)
  })

const normalisePath = (path = '') =>
  path
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')

const findZipFile = (zip, requestedPath) => {
  const normalisedRequestedPath =
    normalisePath(requestedPath)

  if (!normalisedRequestedPath) {
    return null
  }

  const exactFile =
    zip.file(normalisedRequestedPath)

  if (exactFile) {
    return exactFile
  }

  const requestedLower =
    normalisedRequestedPath.toLowerCase()

  const matchingName = Object.keys(
    zip.files,
  ).find(
    (filename) =>
      normalisePath(filename).toLowerCase() ===
      requestedLower,
  )

  return matchingName
    ? zip.file(matchingName)
    : null
}

const getManifestFile = (zip) => {
  const exactManifest = zip.file(
    'cards.json',
  )

  if (exactManifest) {
    return exactManifest
  }

  const manifestName = Object.keys(
    zip.files,
  ).find((filename) =>
    normalisePath(filename)
      .toLowerCase()
      .endsWith('/cards.json'),
  )

  return manifestName
    ? zip.file(manifestName)
    : null
}

const validateManifest = (manifest) => {
  if (
    !manifest ||
    typeof manifest !== 'object'
  ) {
    throw new Error(
      'The import package has an invalid cards.json file.',
    )
  }

  if (
    manifest.format !== CARD_IMPORT_FORMAT
  ) {
    throw new Error(
      'This ZIP is not a Shivam’s Flashcards import package.',
    )
  }

  if (
    Number(manifest.version) !==
    CARD_IMPORT_VERSION
  ) {
    throw new Error(
      `Unsupported import version: ${manifest.version}.`,
    )
  }

  if (!Array.isArray(manifest.cards)) {
    throw new Error(
      'The cards.json file does not contain a cards array.',
    )
  }

  if (manifest.cards.length === 0) {
    throw new Error(
      'The import package contains no cards.',
    )
  }
}

const readImageFromZip = async (
  zip,
  imagePath,
) => {
  if (!imagePath) {
    return null
  }

  if (!isSupportedImage(imagePath)) {
    throw new Error(
      `Unsupported image type: ${imagePath}`,
    )
  }

  const imageFile = findZipFile(
    zip,
    imagePath,
  )

  if (!imageFile) {
    throw new Error(
      `Missing image in ZIP: ${imagePath}`,
    )
  }

  const imageBlob = await imageFile.async(
    'blob',
  )

  const typedBlob = new Blob(
    [imageBlob],
    {
      type: getMimeType(imagePath),
    },
  )

  const src = await blobToDataUrl(
    typedBlob,
  )

  return {
    src,
    x: 50,
    y: 50,
    width: 500,
    height: 300,
  }
}

const createImportedSide = async (
  zip,
  side = {},
) => {
  const imagePath =
    typeof side.image === 'string'
      ? side.image
      : side.image?.path || null

  const image = imagePath
    ? await readImageFromZip(
        zip,
        imagePath,
      )
    : null

  return {
    text:
      typeof side.text === 'string'
        ? side.text
        : '',
    image,
    strokes: [],
  }
}

const createImportedCard = async (
  zip,
  rawCard,
  folderId,
) => {
  const emptyCard = createEmptyCard()

  const front = await createImportedSide(
    zip,
    rawCard.front,
  )

  const back = await createImportedSide(
    zip,
    rawCard.back,
  )

  return migrateCard({
    ...emptyCard,

    folderId,

    front,
    back,

    color: ['red', 'blue', 'green'].includes(
      rawCard.color,
    )
      ? rawCard.color
      : 'red',
  })
}

export const importCardsFromZip = async ({
  file,
  folderId,
  existingCardCount = 0,
  maxCardsPerFolder =
    DEFAULT_MAX_CARDS_PER_FOLDER,
}) => {
  if (!file) {
    throw new Error(
      'Please choose a ZIP import package.',
    )
  }

  if (!folderId) {
    throw new Error(
      'Open a folder before importing cards.',
    )
  }

  const filename =
    file.name?.toLowerCase() || ''

  if (!filename.endsWith('.zip')) {
    throw new Error(
      'Please choose a .zip import package.',
    )
  }

  const zip = await JSZip.loadAsync(file)

  const manifestFile =
    getManifestFile(zip)

  if (!manifestFile) {
    throw new Error(
      'The ZIP does not contain cards.json.',
    )
  }

  let manifest

  try {
    const manifestText =
      await manifestFile.async('text')

    manifest = JSON.parse(manifestText)
  } catch {
    throw new Error(
      'The cards.json file is not valid JSON.',
    )
  }

  validateManifest(manifest)

  const availableSlots = Math.max(
    0,
    maxCardsPerFolder -
      existingCardCount,
  )

  if (availableSlots === 0) {
    throw new Error(
      `This folder already has the maximum of ${maxCardsPerFolder} cards.`,
    )
  }

  if (
    manifest.cards.length >
    availableSlots
  ) {
    throw new Error(
      `This import contains ${manifest.cards.length} cards, but this folder only has space for ${availableSlots} more.`,
    )
  }

  const importedCards = []

  for (
    let index = 0;
    index < manifest.cards.length;
    index += 1
  ) {
    const rawCard =
      manifest.cards[index]

    try {
      const importedCard =
        await createImportedCard(
          zip,
          rawCard,
          folderId,
        )

      importedCards.push(
        importedCard,
      )
    } catch (error) {
      throw new Error(
        `Could not import card ${
          index + 1
        }: ${
          error.message ||
          'Unknown import error.'
        }`,
      )
    }
  }

  return {
    cards: importedCards,

    count: importedCards.length,

    packageName:
      typeof manifest.name === 'string'
        ? manifest.name
        : file.name,
  }
}