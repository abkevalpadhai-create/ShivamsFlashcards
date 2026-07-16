import { useEffect, useRef, useState } from 'react'
import PenToolbar from './PenToolbar'

const MIN_IMAGE_WIDTH = 80
const MIN_IMAGE_HEIGHT = 50

const DEFAULT_PEN_COLOR = '#f8fafc'
const DEFAULT_PEN_SIZE = 5

const PEN_TOOL_KEY = 'shivam-flashcards-pen-tool'
const PEN_COLOR_KEY = 'shivam-flashcards-pen-color'
const PEN_WIDTH_KEY = 'shivam-flashcards-pen-width'

const clamp = (value, min, max) =>
  Math.min(Math.max(value, min), max)

function getSavedPenTool() {
  const saved = localStorage.getItem(PEN_TOOL_KEY)

  return saved === 'eraser' ? 'eraser' : 'pen'
}

function getSavedPenColor() {
  return (
    localStorage.getItem(PEN_COLOR_KEY) ||
    DEFAULT_PEN_COLOR
  )
}

function getSavedPenWidth() {
  const saved = Number(
    localStorage.getItem(PEN_WIDTH_KEY),
  )

  if (!Number.isFinite(saved)) {
    return DEFAULT_PEN_SIZE
  }

  return clamp(saved, 1, 30)
}

function createStrokeId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  return `stroke-${Date.now()}-${Math.random()}`
}

function getCanvasPoint(event, element) {
  const rect = element.getBoundingClientRect()

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  }
}

function getNormalisedPoint(event, element) {
  const rect = element.getBoundingClientRect()

  return {
    x: clamp(
      (event.clientX - rect.left) / rect.width,
      0,
      1,
    ),
    y: clamp(
      (event.clientY - rect.top) / rect.height,
      0,
      1,
    ),
    pressure:
      Number.isFinite(event.pressure) &&
      event.pressure > 0
        ? event.pressure
        : 0.5,
    time: performance.now(),
  }
}

function getStrokeWidth(stroke, point) {
  const pressure = clamp(
    Number(point?.pressure) || 0.5,
    0.08,
    1,
  )

  return Math.max(
    1,
    (stroke?.baseSize || DEFAULT_PEN_SIZE) *
      (0.35 + pressure * 0.9),
  )
}

function prepareCanvas(
  canvas,
  displayWidth,
  displayHeight,
) {
  if (!canvas) return null

  const dpr = window.devicePixelRatio || 1

  const pixelWidth = Math.round(
    displayWidth * dpr,
  )

  const pixelHeight = Math.round(
    displayHeight * dpr,
  )

  if (
    canvas.width !== pixelWidth ||
    canvas.height !== pixelHeight
  ) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }

  canvas.style.width = `${displayWidth}px`
  canvas.style.height = `${displayHeight}px`

  const context = canvas.getContext('2d', {
    alpha: true,
    desynchronized: true,
  })

  if (!context) return null

  context.setTransform(
    dpr,
    0,
    0,
    dpr,
    0,
    0,
  )

  context.lineCap = 'round'
  context.lineJoin = 'round'

  return context
}

function clearCanvas(canvas, cardElement) {
  if (!canvas || !cardElement) return

  const rect = cardElement.getBoundingClientRect()

  if (rect.width <= 0 || rect.height <= 0) {
    return
  }

  const context = prepareCanvas(
    canvas,
    rect.width,
    rect.height,
  )

  if (!context) return

  context.clearRect(
    0,
    0,
    rect.width,
    rect.height,
  )
}

function drawDot(
  context,
  point,
  stroke,
  width,
  height,
) {
  const x = point.x * width
  const y = point.y * height

  const radius =
    getStrokeWidth(stroke, point) / 2

  context.beginPath()

  context.arc(
    x,
    y,
    Math.max(0.75, radius),
    0,
    Math.PI * 2,
  )

  context.fillStyle =
    stroke.color || DEFAULT_PEN_COLOR

  context.fill()
}

function smoothPressure(previousPressure, currentPressure) {
  const previous = clamp(
    Number(previousPressure) || 0.5,
    0.08,
    1,
  )

  const current = clamp(
    Number(currentPressure) || 0.5,
    0.08,
    1,
  )

  return previous * 0.72 + current * 0.28
}

function getMidpoint(first, second) {
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    pressure:
      (
        (Number(first.pressure) || 0.5) +
        (Number(second.pressure) || 0.5)
      ) / 2,
  }
}

function drawSegment(
  context,
  previousPrevious,
  previous,
  current,
  stroke,
  width,
  height,
) {
  if (!previous || !current) return

  const smoothedCurrent = {
    ...current,
    pressure: smoothPressure(
      previous.pressure,
      current.pressure,
    ),
  }

  const start = previousPrevious
    ? getMidpoint(previousPrevious, previous)
    : previous

  const end = getMidpoint(
    previous,
    smoothedCurrent,
  )

  context.beginPath()

  context.moveTo(
    start.x * width,
    start.y * height,
  )

  context.quadraticCurveTo(
    previous.x * width,
    previous.y * height,
    end.x * width,
    end.y * height,
  )

  context.strokeStyle =
    stroke.color || DEFAULT_PEN_COLOR

  context.lineWidth = getStrokeWidth(
    stroke,
    {
      pressure:
        (
          (Number(previous.pressure) || 0.5) +
          smoothedCurrent.pressure
        ) / 2,
    },
  )

  context.stroke()
}

function drawCompleteStroke(
  context,
  stroke,
  width,
  height,
) {
  const points = stroke?.points

  if (!Array.isArray(points) || points.length === 0) {
    return
  }

  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'

  if (points.length === 1) {
    drawDot(
      context,
      points[0],
      stroke,
      width,
      height,
    )

    context.restore()
    return
  }

  for (
    let index = 1;
    index < points.length;
    index += 1
  ) {
    drawSegment(
      context,
      index > 1 ? points[index - 2] : null,
      points[index - 1],
      points[index],
      stroke,
      width,
      height,
    )
  }

  const lastPoint = points[points.length - 1]
  const previousPoint = points[points.length - 2]

  context.beginPath()
  context.moveTo(
    ((previousPoint.x + lastPoint.x) / 2) * width,
    ((previousPoint.y + lastPoint.y) / 2) * height,
  )
  context.lineTo(
    lastPoint.x * width,
    lastPoint.y * height,
  )
  context.strokeStyle =
    stroke.color || DEFAULT_PEN_COLOR
  context.lineWidth = getStrokeWidth(
    stroke,
    lastPoint,
  )
  context.stroke()

  context.restore()
}

function redrawSavedStrokes(
  canvas,
  cardElement,
  strokes,
) {
  if (!canvas || !cardElement) return

  const rect = cardElement.getBoundingClientRect()

  if (rect.width <= 0 || rect.height <= 0) {
    return
  }

  const context = prepareCanvas(
    canvas,
    rect.width,
    rect.height,
  )

  if (!context) return

  context.clearRect(
    0,
    0,
    rect.width,
    rect.height,
  )

  ;(strokes || []).forEach((stroke) => {
    drawCompleteStroke(
      context,
      stroke,
      rect.width,
      rect.height,
    )
  })
}

function distanceToSegment(
  pointX,
  pointY,
  startX,
  startY,
  endX,
  endY,
) {
  const segmentX = endX - startX
  const segmentY = endY - startY

  const lengthSquared =
    segmentX * segmentX +
    segmentY * segmentY

  if (lengthSquared === 0) {
    return Math.hypot(
      pointX - startX,
      pointY - startY,
    )
  }

  const projection = clamp(
    (
      (pointX - startX) * segmentX +
      (pointY - startY) * segmentY
    ) / lengthSquared,
    0,
    1,
  )

  const closestX =
    startX + projection * segmentX

  const closestY =
    startY + projection * segmentY

  return Math.hypot(
    pointX - closestX,
    pointY - closestY,
  )
}

function strokeIsHit(
  stroke,
  eraserPoint,
  width,
  height,
) {
  const points = stroke?.points

  if (!Array.isArray(points) || points.length === 0) {
    return false
  }

  const eraserX = eraserPoint.x * width
  const eraserY = eraserPoint.y * height

  const hitRadius = 14

  if (points.length === 1) {
    const pointX = points[0].x * width
    const pointY = points[0].y * height

    return (
      Math.hypot(
        eraserX - pointX,
        eraserY - pointY,
      ) <= hitRadius
    )
  }

  for (
    let index = 1;
    index < points.length;
    index += 1
  ) {
    const previous = points[index - 1]
    const current = points[index]

    const distance = distanceToSegment(
      eraserX,
      eraserY,
      previous.x * width,
      previous.y * height,
      current.x * width,
      current.y * height,
    )

    if (distance <= hitRadius) {
      return true
    }
  }

  return false
}

function isPenEraserEvent(event) {
  if (event.pointerType !== 'pen') {
    return false
  }

  return (
    event.button === 2 ||
    event.button === 5 ||
    (event.buttons & 2) === 2 ||
    (event.buttons & 32) === 32
  )
}

export default function CardCanvas({
  side,
  sideName,
  editable = false,
  onSideChange,
  onPaste,
  onChooseImage,
}) {
  const canvasRef = useRef(null)
const savedInkCanvasRef = useRef(null)
const liveInkCanvasRef = useRef(null)
const stylusCursorRef = useRef(null)

  const interactionRef = useRef(null)
  const activeStrokeRef = useRef(null)
  const activePointerIdRef = useRef(null)

  const eraserActiveRef = useRef(false)
  const erasedStrokeIdsRef = useRef(new Set())
  const latestSideRef = useRef(side)

  const [selectedImage, setSelectedImage] =
    useState(false)

  const [workingImage, setWorkingImage] = useState(
    side?.image || null,
  )

  const [penTool, setPenTool] = useState(
    getSavedPenTool,
  )

  const [penColor, setPenColor] = useState(
    getSavedPenColor,
  )

  const [penWidth, setPenWidth] = useState(
    getSavedPenWidth,
  )

  useEffect(() => {
    latestSideRef.current = side
  }, [side])

  useEffect(() => {
    setWorkingImage(side?.image || null)
  }, [side?.image])

  useEffect(() => {
    const cardElement = canvasRef.current
    const savedCanvas =
      savedInkCanvasRef.current
    const liveCanvas =
      liveInkCanvasRef.current

    if (
      !cardElement ||
      !savedCanvas ||
      !liveCanvas
    ) {
      return
    }

    const redraw = () => {
      redrawSavedStrokes(
        savedCanvas,
        cardElement,
        side?.strokes || [],
      )

      clearCanvas(
        liveCanvas,
        cardElement,
      )
    }

    redraw()

    const resizeObserver =
      new ResizeObserver(redraw)

    resizeObserver.observe(cardElement)

    return () => {
      resizeObserver.disconnect()
    }
  }, [side?.strokes])

  const changePenTool = (nextTool) => {
    setPenTool(nextTool)

    localStorage.setItem(
      PEN_TOOL_KEY,
      nextTool,
    )
  }

  const changePenColor = (nextColor) => {
    setPenColor(nextColor)

    localStorage.setItem(
      PEN_COLOR_KEY,
      nextColor,
    )
  }

  const changePenWidth = (nextWidth) => {
    const safeWidth = clamp(
      Number(nextWidth) || DEFAULT_PEN_SIZE,
      1,
      30,
    )

    setPenWidth(safeWidth)

    localStorage.setItem(
      PEN_WIDTH_KEY,
      String(safeWidth),
    )
  }

  const commitImage = (nextImage) => {
    setWorkingImage(nextImage)

    onSideChange?.({
      ...latestSideRef.current,
      image: nextImage,
    })
  }

  const beginMove = (event) => {
    if (
      !editable ||
      event.pointerType !== 'mouse' ||
      !workingImage ||
      !canvasRef.current
    ) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    const point = getCanvasPoint(
      event,
      canvasRef.current,
    )

    interactionRef.current = {
      type: 'move',
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      image: { ...workingImage },
    }

    event.currentTarget.setPointerCapture(
      event.pointerId,
    )

    setSelectedImage(true)
  }

  const beginResize = (event, corner) => {
    if (
      !editable ||
      event.pointerType !== 'mouse' ||
      !workingImage ||
      !canvasRef.current
    ) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    const point = getCanvasPoint(
      event,
      canvasRef.current,
    )

    interactionRef.current = {
      type: 'resize',
      corner,
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      image: { ...workingImage },
    }

    event.currentTarget.setPointerCapture(
      event.pointerId,
    )

    setSelectedImage(true)
  }

  const handleImagePointerMove = (event) => {
    const interaction = interactionRef.current

    if (
      !interaction ||
      interaction.pointerId !== event.pointerId ||
      !canvasRef.current
    ) {
      return
    }

    event.preventDefault()

    const cardElement = canvasRef.current

    const point = getCanvasPoint(
      event,
      cardElement,
    )

    const dx = point.x - interaction.startX
    const dy = point.y - interaction.startY

    const canvasWidth = cardElement.clientWidth
    const canvasHeight = cardElement.clientHeight

    const startImage = interaction.image

    let nextImage = { ...startImage }

    if (interaction.type === 'move') {
      nextImage.x = clamp(
        startImage.x + dx,
        0,
        Math.max(
          0,
          canvasWidth - startImage.width,
        ),
      )

      nextImage.y = clamp(
        startImage.y + dy,
        0,
        Math.max(
          0,
          canvasHeight - startImage.height,
        ),
      )
    }

    if (interaction.type === 'resize') {
      const { corner } = interaction

      if (corner === 'se') {
        nextImage.width = clamp(
          startImage.width + dx,
          MIN_IMAGE_WIDTH,
          canvasWidth - startImage.x,
        )

        nextImage.height = clamp(
          startImage.height + dy,
          MIN_IMAGE_HEIGHT,
          canvasHeight - startImage.y,
        )
      }

      if (corner === 'sw') {
        const proposedX = clamp(
          startImage.x + dx,
          0,
          startImage.x +
            startImage.width -
            MIN_IMAGE_WIDTH,
        )

        nextImage.x = proposedX

        nextImage.width =
          startImage.width +
          (startImage.x - proposedX)

        nextImage.height = clamp(
          startImage.height + dy,
          MIN_IMAGE_HEIGHT,
          canvasHeight - startImage.y,
        )
      }

      if (corner === 'ne') {
        const proposedY = clamp(
          startImage.y + dy,
          0,
          startImage.y +
            startImage.height -
            MIN_IMAGE_HEIGHT,
        )

        nextImage.y = proposedY

        nextImage.height =
          startImage.height +
          (startImage.y - proposedY)

        nextImage.width = clamp(
          startImage.width + dx,
          MIN_IMAGE_WIDTH,
          canvasWidth - startImage.x,
        )
      }

      if (corner === 'nw') {
        const proposedX = clamp(
          startImage.x + dx,
          0,
          startImage.x +
            startImage.width -
            MIN_IMAGE_WIDTH,
        )

        const proposedY = clamp(
          startImage.y + dy,
          0,
          startImage.y +
            startImage.height -
            MIN_IMAGE_HEIGHT,
        )

        nextImage.x = proposedX
        nextImage.y = proposedY

        nextImage.width =
          startImage.width +
          (startImage.x - proposedX)

        nextImage.height =
          startImage.height +
          (startImage.y - proposedY)
      }
    }

    setWorkingImage(nextImage)
  }

  const endImageInteraction = (event) => {
    const interaction = interactionRef.current

    if (
      !interaction ||
      interaction.pointerId !== event.pointerId
    ) {
      return
    }

    interactionRef.current = null

    try {
      event.currentTarget.releasePointerCapture(
        event.pointerId,
      )
    } catch {
      // Capture may already be released.
    }

    if (workingImage) {
      commitImage(workingImage)
    }
  }

  const eraseTouchedStrokes = (event) => {
    if (!canvasRef.current || !editable) {
      return
    }

    const currentSide = latestSideRef.current

    const currentStrokes = Array.isArray(
      currentSide?.strokes,
    )
      ? currentSide.strokes
      : []

    if (currentStrokes.length === 0) {
      return
    }

    const point = getNormalisedPoint(
      event,
      canvasRef.current,
    )

    const rect =
      canvasRef.current.getBoundingClientRect()

    const newlyErasedIds = new Set(
      erasedStrokeIdsRef.current,
    )

    currentStrokes.forEach((stroke) => {
      if (
        !newlyErasedIds.has(stroke.id) &&
        strokeIsHit(
          stroke,
          point,
          rect.width,
          rect.height,
        )
      ) {
        newlyErasedIds.add(stroke.id)
      }
    })

    if (
      newlyErasedIds.size ===
      erasedStrokeIdsRef.current.size
    ) {
      return
    }

    erasedStrokeIdsRef.current =
      newlyErasedIds

    const nextStrokes = currentStrokes.filter(
      (stroke) =>
        !newlyErasedIds.has(stroke.id),
    )

    const nextSide = {
      ...currentSide,
      strokes: nextStrokes,
    }

    latestSideRef.current = nextSide

    redrawSavedStrokes(
      savedInkCanvasRef.current,
      canvasRef.current,
      nextStrokes,
    )

    onSideChange?.(nextSide)
  }

  const beginPenAction = (event) => {
    if (
      !editable ||
      event.pointerType !== 'pen' ||
      !canvasRef.current
    ) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    activePointerIdRef.current =
      event.pointerId

    if (
      penTool === 'eraser' ||
      isPenEraserEvent(event)
    ) {
      eraserActiveRef.current = true
      erasedStrokeIdsRef.current = new Set()

      eraseTouchedStrokes(event)

      try {
        canvasRef.current.setPointerCapture(
          event.pointerId,
        )
      } catch {
        // Some devices reject capture.
      }

      return
    }

    eraserActiveRef.current = false

    const point = getNormalisedPoint(
      event,
      canvasRef.current,
    )

    const newStroke = {
      id: createStrokeId(),
      color: penColor,
      baseSize: penWidth,
      points: [point],
    }

    activeStrokeRef.current = newStroke

    clearCanvas(
      liveInkCanvasRef.current,
      canvasRef.current,
    )

    const rect =
      canvasRef.current.getBoundingClientRect()

    const liveContext = prepareCanvas(
      liveInkCanvasRef.current,
      rect.width,
      rect.height,
    )

    if (liveContext) {
      drawDot(
        liveContext,
        point,
        newStroke,
        rect.width,
        rect.height,
      )
    }

    try {
      canvasRef.current.setPointerCapture(
        event.pointerId,
      )
    } catch {
      // Some devices reject capture.
    }
  }

  const continuePenAction = (event) => {
    if (
      event.pointerType !== 'pen' ||
      activePointerIdRef.current !==
        event.pointerId ||
      !canvasRef.current
    ) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    if (
      eraserActiveRef.current ||
      penTool === 'eraser' ||
      isPenEraserEvent(event)
    ) {
      eraserActiveRef.current = true

      const events =
        typeof event.getCoalescedEvents ===
        'function'
          ? event.getCoalescedEvents()
          : [event]

      events.forEach(eraseTouchedStrokes)
      return
    }

    const activeStroke =
      activeStrokeRef.current

    if (!activeStroke) return

    const events =
      typeof event.getCoalescedEvents === 'function'
        ? event.getCoalescedEvents()
        : [event]

    const rect =
      canvasRef.current.getBoundingClientRect()

    const liveContext = prepareCanvas(
      liveInkCanvasRef.current,
      rect.width,
      rect.height,
    )

    if (!liveContext) return

    let previousPoint =
      activeStroke.points[
        activeStroke.points.length - 1
      ]

    let previousPreviousPoint =
      activeStroke.points.length > 1
        ? activeStroke.points[
            activeStroke.points.length - 2
          ]
        : null

    const newPoints = []

    events.forEach((penEvent) => {
      const rawPoint = getNormalisedPoint(
        penEvent,
        canvasRef.current,
      )

      const currentPoint = {
        ...rawPoint,
        pressure: smoothPressure(
          previousPoint.pressure,
          rawPoint.pressure,
        ),
      }

      drawSegment(
        liveContext,
        previousPreviousPoint,
        previousPoint,
        currentPoint,
        activeStroke,
        rect.width,
        rect.height,
      )

      newPoints.push(currentPoint)
      previousPreviousPoint = previousPoint
      previousPoint = currentPoint
    })

    activeStrokeRef.current = {
      ...activeStroke,
      points: [
        ...activeStroke.points,
        ...newPoints,
      ],
    }
  }

  const finishPenAction = (event) => {
    if (
      event.pointerType !== 'pen' ||
      activePointerIdRef.current !==
        event.pointerId
    ) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    activePointerIdRef.current = null

    if (eraserActiveRef.current) {
      eraserActiveRef.current = false
      erasedStrokeIdsRef.current = new Set()

      try {
        canvasRef.current?.releasePointerCapture(
          event.pointerId,
        )
      } catch {
        // Capture may already be released.
      }

      return
    }

    const finishedStroke =
      activeStrokeRef.current

    activeStrokeRef.current = null

    if (!finishedStroke) return

    const currentSide =
      latestSideRef.current

    const nextStrokes = [
      ...(Array.isArray(currentSide?.strokes)
        ? currentSide.strokes
        : []),
      finishedStroke,
    ]

    const nextSide = {
      ...currentSide,
      strokes: nextStrokes,
    }

    latestSideRef.current = nextSide

    clearCanvas(
      liveInkCanvasRef.current,
      canvasRef.current,
    )

    redrawSavedStrokes(
      savedInkCanvasRef.current,
      canvasRef.current,
      nextStrokes,
    )

    onSideChange?.(nextSide)

    try {
      canvasRef.current?.releasePointerCapture(
        event.pointerId,
      )
    } catch {
      // Capture may already be released.
    }
  }
const updateStylusCursor = (event) => {
  if (
    event.pointerType !== 'pen' ||
    !canvasRef.current ||
    !stylusCursorRef.current
  ) {
    return
  }

  const rect =
    canvasRef.current.getBoundingClientRect()

  const x = event.clientX - rect.left
  const y = event.clientY - rect.top

  const cursor = stylusCursorRef.current

  const isEraser =
    penTool === 'eraser' ||
    isPenEraserEvent(event)

  cursor.style.display = 'block'

  cursor.style.transform =
    `translate3d(${x}px, ${y}px, 0) ` +
    'translate(-50%, -50%)'

  cursor.classList.toggle(
    'is-eraser',
    isEraser,
  )

  cursor.classList.toggle(
    'is-pen',
    !isEraser,
  )

  if (!isEraser) {
    cursor.style.background = penColor
    cursor.style.borderColor = penColor
  }
}

const hideStylusCursor = (event) => {
  if (
    event?.pointerType &&
    event.pointerType !== 'pen'
  ) {
    return
  }

  if (stylusCursorRef.current) {
    stylusCursorRef.current.style.display =
      'none'
  }
}
  const handleCanvasPointerDown = (event) => {
    if (event.pointerType === 'pen') {
      beginPenAction(event)
      return
    }

    if (event.pointerType === 'mouse') {
      setSelectedImage(false)
    }
  }

  return (
    <div className="card-canvas-shell">
      {editable && (
        <PenToolbar
          tool={penTool}
          color={penColor}
          width={penWidth}
          onToolChange={changePenTool}
          onColorChange={changePenColor}
          onWidthChange={changePenWidth}
        />
      )}

      <div
  ref={canvasRef}
  className={`card-canvas ${
    editable
      ? 'is-editable'
      : 'is-display-only'
  }`}
  onPaste={onPaste}
  onPointerEnter={updateStylusCursor}
  onPointerDown={(event) => {
    updateStylusCursor(event)
    handleCanvasPointerDown(event)
  }}
  onPointerMove={(event) => {
    updateStylusCursor(event)
    continuePenAction(event)
  }}
  onPointerUp={(event) => {
    updateStylusCursor(event)
    finishPenAction(event)
  }}
  onPointerLeave={hideStylusCursor}
  onPointerCancel={(event) => {
    hideStylusCursor(event)
    finishPenAction(event)
  }}
  tabIndex={editable ? 0 : undefined}
>
        <div className="card-canvas-side-label">
          {sideName}
        </div>

        {side?.text?.trim() ? (
          <div className="card-canvas-text">
            {side.text}
          </div>
        ) : (
          <div className="card-canvas-empty-text">
            {editable
              ? 'Write with your stylus anywhere on this card, or add text/image.'
              : 'No text added'}
          </div>
        )}

        {workingImage?.src && (
          <div
            className={`card-canvas-image-object ${
              selectedImage && editable
                ? 'is-selected'
                : ''
            }`}
            style={{
              left: `${workingImage.x}px`,
              top: `${workingImage.y}px`,
              width: `${workingImage.width}px`,
              height: `${workingImage.height}px`,
            }}
            onPointerDown={(event) => {
              if (event.pointerType === 'pen') {
                beginPenAction(event)
                return
              }

              beginMove(event)
            }}
            onPointerMove={(event) => {
              if (event.pointerType === 'pen') {
                continuePenAction(event)
                return
              }

              handleImagePointerMove(event)
            }}
            onPointerUp={(event) => {
              if (event.pointerType === 'pen') {
                finishPenAction(event)
                return
              }

              endImageInteraction(event)
            }}
            onPointerCancel={(event) => {
              if (event.pointerType === 'pen') {
                finishPenAction(event)
                return
              }

              endImageInteraction(event)
            }}
          >
            <img
              src={workingImage.src}
              alt={`${sideName} attachment`}
              draggable="false"
            />

            {editable && selectedImage && (
              <>
                {['nw', 'ne', 'sw', 'se'].map(
                  (corner) => (
                    <button
                      key={corner}
                      type="button"
                      aria-label={`Resize from ${corner}`}
                      className={`image-resize-handle ${corner}`}
                      onPointerDown={(event) =>
                        beginResize(event, corner)
                      }
                      onPointerMove={
                        handleImagePointerMove
                      }
                      onPointerUp={
                        endImageInteraction
                      }
                      onPointerCancel={
                        endImageInteraction
                      }
                    />
                  ),
                )}
              </>
            )}
          </div>
        )}

        <canvas
          ref={savedInkCanvasRef}
          className="card-handwriting-layer card-saved-ink-layer"
          aria-hidden="true"
        />

        <canvas
          ref={liveInkCanvasRef}
          className="card-handwriting-layer card-live-ink-layer"
          aria-hidden="true"
        />

        {editable && !workingImage && (
          <button
            type="button"
            className="card-canvas-add-image"
            onClick={onChooseImage}
          >
            Paste with Ctrl+V or click to add image
          </button>
        )}
        {editable && (
  <div
    ref={stylusCursorRef}
    className="stylus-hover-cursor is-pen"
    aria-hidden="true"
  />
)}
      </div>
    </div>
  )
}