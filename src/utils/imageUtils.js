const MAX_IMAGE_DIMENSION = 2200
const JPEG_QUALITY = 0.86

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read image.'))

    reader.readAsDataURL(file)
  })

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not load image.'))

    image.src = src
  })

export const compressImageFile = async (file) => {
  if (!file?.type?.startsWith('image/')) {
    throw new Error('The selected item is not an image.')
  }

  const originalSrc = await readFileAsDataUrl(file)
  const image = await loadImage(originalSrc)

  let width = image.naturalWidth
  let height = image.naturalHeight

  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    const scale = Math.min(
      MAX_IMAGE_DIMENSION / width,
      MAX_IMAGE_DIMENSION / height,
    )

    width = Math.round(width * scale)
    height = Math.round(height * scale)
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')

  if (!context) {
    return {
      src: originalSrc,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
    }
  }

  context.drawImage(image, 0, 0, width, height)

  const shouldPreserveTransparency =
    file.type === 'image/png' ||
    file.type === 'image/webp'

  const outputType = shouldPreserveTransparency
    ? 'image/webp'
    : 'image/jpeg'

  const src = canvas.toDataURL(outputType, JPEG_QUALITY)

  return {
    src,
    naturalWidth: width,
    naturalHeight: height,
  }
}

export const createCardImage = async (file) => {
  const result = await compressImageFile(file)

  const maxStartingWidth = 620

  const scale = Math.min(
    1,
    maxStartingWidth / result.naturalWidth,
  )

  return {
    src: result.src,
    x: 50,
    y: 100,
    width: Math.round(result.naturalWidth * scale),
    height: Math.round(result.naturalHeight * scale),
  }
}

export const getImageFileFromClipboard = (clipboardData) => {
  if (!clipboardData?.items) return null

  const items = Array.from(clipboardData.items)

  const imageItem = items.find(
    (item) =>
      item.kind === 'file' &&
      item.type.startsWith('image/'),
  )

  return imageItem?.getAsFile() || null
}