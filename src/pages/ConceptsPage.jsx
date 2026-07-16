import {
  Brain,
  ChevronRight,
  FilePlus2,
  Folder,
  FolderPlus,
  Home,
  Layers3,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import CardEditor from '../components/CardEditor'
import CardViewer from '../components/CardViewer'
import GridFlashcard from '../components/GridFlashcard'

import {
  createEmptyCard,
  migrateCards,
} from '../data/cardModel'

import { getNextReviewDate } from '../data/revision'
import { importCardsFromZip } from '../utils/cardImport'

const FOLDERS_STORAGE_KEY =
  'shivams-flashcards-concept-folders'

const CARDS_STORAGE_KEY =
  'shivams-flashcards-concept-cards'

const OBSERVATIONS_STORAGE_KEY =
  'shivams-flashcards-observations'

const OBSERVATION_FOLDERS_STORAGE_KEY =
  'shivams-flashcards-observation-folders'

const CURRENT_CONCEPT_FOLDER_STORAGE_KEY =
  'shivams-flashcards-current-concept-folder'

const MAX_DEPTH = 4
const MAX_CARDS_PER_FOLDER = 300

function createId() {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`
}

function getCardFrontText(card) {
  return card?.front?.text ?? card?.question ?? ''
}

function getCardBackText(card) {
  return card?.back?.text ?? card?.answer ?? ''
}

function safelyReadArray(storageKey) {
  try {
    const saved = localStorage.getItem(storageKey)

    if (!saved) {
      return []
    }

    const parsed = JSON.parse(saved)

    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error(
      `Could not read ${storageKey}:`,
      error,
    )

    return []
  }
}

function getRememberedConceptFolderId() {
  try {
    const saved = localStorage.getItem(
      CURRENT_CONCEPT_FOLDER_STORAGE_KEY,
    )

    return saved || null
  } catch {
    return null
  }
}

function cloneStrokes(strokes) {
  if (!Array.isArray(strokes)) {
    return []
  }

  return strokes.map((stroke) => ({
    ...stroke,

    points: Array.isArray(stroke?.points)
      ? stroke.points.map((point) => ({
          ...point,
        }))
      : [],
  }))
}

function cloneImage(image) {
  if (!image || typeof image !== 'object') {
    return image ?? null
  }

  return {
    ...image,
  }
}

function ConceptsPage() {
  const [folders, setFolders] = useState(() => {
    try {
      const saved = localStorage.getItem(
        FOLDERS_STORAGE_KEY,
      )

      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [cards, setCards] = useState(() => {
    try {
      const saved = localStorage.getItem(
        CARDS_STORAGE_KEY,
      )

      const parsed = saved ? JSON.parse(saved) : []

      return migrateCards(parsed)
    } catch {
      return []
    }
  })

  const [currentFolderId, setCurrentFolderId] =
    useState(() => getRememberedConceptFolderId())

  const [showNewFolderForm, setShowNewFolderForm] =
    useState(false)

  const [newFolderName, setNewFolderName] =
    useState('')

  const [editingCardId, setEditingCardId] =
    useState(null)

  const [viewerCardId, setViewerCardId] =
    useState(null)

  const [returnToViewerCardId, setReturnToViewerCardId] =
    useState(null)

  const [searchQuery, setSearchQuery] =
    useState('')

  const importInputRef = useRef(null)

  const [isImporting, setIsImporting] =
    useState(false)

  const [importMessage, setImportMessage] =
    useState('')

  const [
    observationPickerCard,
    setObservationPickerCard,
  ] = useState(null)

  const [
    observationPickerFolderId,
    setObservationPickerFolderId,
  ] = useState(null)

  const [
    observationPickerMessage,
    setObservationPickerMessage,
  ] = useState('')

  const [
    observationFolders,
    setObservationFolders,
  ] = useState([])

  const [
    observationCards,
    setObservationCards,
  ] = useState([])

  useEffect(() => {
    localStorage.setItem(
      FOLDERS_STORAGE_KEY,
      JSON.stringify(folders),
    )
  }, [folders])

  useEffect(() => {
    try {
      localStorage.setItem(
        CARDS_STORAGE_KEY,
        JSON.stringify(cards),
      )
    } catch {
      window.alert(
        'Browser storage is full. Large images can use a lot of space. Your latest change may not have been saved.',
      )
    }
  }, [cards])

  /*
   * Remember the exact Concepts folder.
   *
   * Important:
   * We save only the folder location.
   * We do NOT save card flip state.
   *
   * Therefore:
   * - Refresh keeps you in the same folder.
   * - Cards naturally return to their front side.
   */
  useEffect(() => {
    try {
      if (currentFolderId) {
        localStorage.setItem(
          CURRENT_CONCEPT_FOLDER_STORAGE_KEY,
          currentFolderId,
        )
      } else {
        localStorage.removeItem(
          CURRENT_CONCEPT_FOLDER_STORAGE_KEY,
        )
      }
    } catch (error) {
      console.error(
        'Could not remember Concepts folder:',
        error,
      )
    }
  }, [currentFolderId])

  /*
   * Safety check:
   * If the remembered folder no longer exists,
   * return safely to Concepts root.
   */
  useEffect(() => {
    if (!currentFolderId) {
      return
    }

    const folderStillExists = folders.some(
      (folder) => folder.id === currentFolderId,
    )

    if (!folderStillExists) {
      setCurrentFolderId(null)
    }
  }, [folders, currentFolderId])

  const currentFolder = useMemo(
    () =>
      folders.find(
        (folder) => folder.id === currentFolderId,
      ) ?? null,
    [folders, currentFolderId],
  )

  const visibleFolders = useMemo(
    () =>
      folders.filter(
        (folder) =>
          (folder.parentId ?? null) ===
          (currentFolderId ?? null),
      ),
    [folders, currentFolderId],
  )

  const folderCards = useMemo(
    () =>
      cards.filter(
        (card) =>
          (card.folderId ?? null) ===
          (currentFolderId ?? null),
      ),
    [cards, currentFolderId],
  )

  const filteredCards = useMemo(() => {
    const query = searchQuery
      .trim()
      .toLowerCase()

    if (!query) {
      return folderCards
    }

    return folderCards.filter((card) => {
      const searchableText = [
        getCardFrontText(card),
        getCardBackText(card),
      ]
        .join(' ')
        .toLowerCase()

      return searchableText.includes(query)
    })
  }, [folderCards, searchQuery])

  const editingCard =
    cards.find(
      (card) => card.id === editingCardId,
    ) ?? null

  const breadcrumbs = useMemo(() => {
    const path = []

    let folder = currentFolder

    while (folder) {
      path.unshift(folder)

      folder =
        folders.find(
          (candidate) =>
            candidate.id === folder.parentId,
        ) ?? null
    }

    return path
  }, [currentFolder, folders])

  const currentDepth = currentFolder
    ? currentFolder.depth
    : 0

  const canCreateSubfolder =
    currentDepth < MAX_DEPTH

  const canCreateCard =
    folderCards.length < MAX_CARDS_PER_FOLDER

  const observationPickerCurrentFolder =
    useMemo(() => {
      if (observationPickerFolderId === null) {
        return null
      }

      return (
        observationFolders.find(
          (folder) =>
            folder.id ===
            observationPickerFolderId,
        ) ?? null
      )
    }, [
      observationFolders,
      observationPickerFolderId,
    ])

  const observationPickerVisibleFolders =
    useMemo(
      () =>
        observationFolders.filter(
          (folder) =>
            (folder.parentId ?? null) ===
            (observationPickerFolderId ?? null),
        ),
      [
        observationFolders,
        observationPickerFolderId,
      ],
    )

  const observationPickerBreadcrumbs =
    useMemo(() => {
      if (!observationPickerFolderId) {
        return []
      }

      const path = []
      const visited = new Set()

      let folder =
        observationFolders.find(
          (candidate) =>
            candidate.id ===
            observationPickerFolderId,
        ) ?? null

      while (
        folder &&
        !visited.has(folder.id)
      ) {
        visited.add(folder.id)

        path.unshift(folder)

        if (!folder.parentId) {
          break
        }

        folder =
          observationFolders.find(
            (candidate) =>
              candidate.id === folder.parentId,
          ) ?? null
      }

      return path
    }, [
      observationFolders,
      observationPickerFolderId,
    ])

  const observationCardsInCurrentDestination =
    useMemo(
      () =>
        observationCards.filter(
          (card) =>
            (card.folderId ?? null) ===
            (observationPickerFolderId ?? null),
        ),
      [
        observationCards,
        observationPickerFolderId,
      ],
    )

  const createFolder = (event) => {
    event.preventDefault()

    const cleanName = newFolderName.trim()

    if (
      !cleanName ||
      !canCreateSubfolder
    ) {
      return
    }

    setFolders((currentFolders) => [
      ...currentFolders,

      {
        id: createId(),

        name: cleanName,

        parentId: currentFolderId,

        depth: currentDepth + 1,

        createdAt: new Date().toISOString(),
      },
    ])

    setNewFolderName('')

    setShowNewFolderForm(false)
  }

  const createCard = () => {
    if (!canCreateCard) {
      window.alert(
        `This section already contains the maximum of ${MAX_CARDS_PER_FOLDER} cards.`,
      )

      return
    }

    const now = new Date()

    const newCard = createEmptyCard({
      folderId: currentFolderId,

      color: 'red',

      nextReviewAt: getNextReviewDate(
        'red',
        now,
      ),
    })

    setCards((currentCards) => [
      ...currentCards,
      newCard,
    ])

    setEditingCardId(newCard.id)
  }

  const importCards = async (event) => {
    const file = event.target.files?.[0]

    if (!file || isImporting) {
      event.target.value = ''

      return
    }

    setIsImporting(true)

    setImportMessage('Importing cards...')

    try {
      const result = await importCardsFromZip({
        file,

        folderId: currentFolderId,

        existingCardCount: folderCards.length,

        maxCardsPerFolder:
          MAX_CARDS_PER_FOLDER,
      })

      const now = new Date()

      const preparedCards =
        result.cards.map((card) => ({
          ...card,

          folderId: currentFolderId,

          nextReviewAt:
            card.nextReviewAt ||
            getNextReviewDate(
              card.color || 'red',
              now,
            ),
        }))

      setCards((currentCards) => [
        ...currentCards,
        ...preparedCards,
      ])

      setImportMessage(
        `${result.count} ${
          result.count === 1
            ? 'card'
            : 'cards'
        } imported successfully.`,
      )
    } catch (error) {
      console.error(error)

      setImportMessage(
        error.message ||
          'Could not import cards.',
      )

      window.alert(
        error.message ||
          'Could not import cards.',
      )
    } finally {
      setIsImporting(false)

      event.target.value = ''
    }
  }

  const updateCard = (updatedCard) => {
    setCards((currentCards) =>
      currentCards.map((card) => {
        if (card.id !== updatedCard.id) {
          return card
        }

        const colorChanged =
          card.color !== updatedCard.color

        return {
          ...updatedCard,

          folderId: card.folderId ?? null,

          nextReviewAt: colorChanged
            ? getNextReviewDate(
                updatedCard.color,
              )
            : updatedCard.nextReviewAt,
        }
      }),
    )
  }

  const deleteCard = (cardOrId) => {
    const cardId =
      typeof cardOrId === 'string'
        ? cardOrId
        : cardOrId?.id

    const card = cards.find(
      (candidate) =>
        candidate.id === cardId,
    )

    if (!card) {
      return
    }    const title =
      getCardFrontText(card).trim() ||
      'Untitled card'

    const confirmed = window.confirm(
      `Permanently delete "${title}"? This cannot be undone.`,
    )

    if (!confirmed) {
      return
    }

    setCards((currentCards) =>
      currentCards.filter(
        (candidate) =>
          candidate.id !== cardId,
      ),
    )

    setEditingCardId(null)

    if (viewerCardId === cardId) {
      setViewerCardId(null)
    }

    if (returnToViewerCardId === cardId) {
      setReturnToViewerCardId(null)
    }
  }

  const openObservationPicker = (card) => {
    const latestFolders = safelyReadArray(
      OBSERVATION_FOLDERS_STORAGE_KEY,
    )

    const latestObservations = safelyReadArray(
      OBSERVATIONS_STORAGE_KEY,
    )

    setObservationFolders(latestFolders)

    setObservationCards(latestObservations)

    setObservationPickerCard(card)

    setObservationPickerFolderId(null)

    setObservationPickerMessage('')
  }

  const closeObservationPicker = () => {
    setObservationPickerCard(null)

    setObservationPickerFolderId(null)

    setObservationPickerMessage('')

    setObservationFolders([])

    setObservationCards([])
  }

  const copyCardToSelectedObservationFolder =
    () => {
      if (!observationPickerCard) {
        return
      }

      const destinationFolderId =
        observationPickerFolderId ?? null

      const latestObservations =
        safelyReadArray(
          OBSERVATIONS_STORAGE_KEY,
        )

      const cardsInDestination =
        latestObservations.filter(
          (observation) =>
            (observation.folderId ?? null) ===
            destinationFolderId,
        )

      if (
        cardsInDestination.length >=
        MAX_CARDS_PER_FOLDER
      ) {
        setObservationPickerMessage(
          `This Observation location already contains the maximum of ${MAX_CARDS_PER_FOLDER} cards.`,
        )

        return
      }

      const alreadyCopiedHere =
        latestObservations.some(
          (observation) =>
            observation.sourceCardId ===
              observationPickerCard.id &&
            (observation.folderId ?? null) ===
              destinationFolderId,
        )

      if (alreadyCopiedHere) {
        setObservationPickerMessage(
          'This card is already copied to this Observation location.',
        )

        return
      }

      const now = new Date().toISOString()

      const observation = {
        ...observationPickerCard,

        id: createId(),

        sourceCardId:
          observationPickerCard.id,

        folderId: destinationFolderId,

        copiedAt: now,

        createdAt:
          observationPickerCard.createdAt ||
          now,

        updatedAt: now,

        front: {
          ...(observationPickerCard.front ||
            {}),

          text:
            observationPickerCard.front
              ?.text ??
            observationPickerCard.question ??
            '',

          image: cloneImage(
            observationPickerCard.front
              ?.image,
          ),

          strokes: cloneStrokes(
            observationPickerCard.front
              ?.strokes,
          ),
        },

        back: {
          ...(observationPickerCard.back ||
            {}),

          text:
            observationPickerCard.back
              ?.text ??
            observationPickerCard.answer ??
            '',

          image: cloneImage(
            observationPickerCard.back
              ?.image,
          ),

          strokes: cloneStrokes(
            observationPickerCard.back
              ?.strokes,
          ),
        },
      }

      const updatedObservations = [
        ...latestObservations,
        observation,
      ]

      try {
        localStorage.setItem(
          OBSERVATIONS_STORAGE_KEY,
          JSON.stringify(
            updatedObservations,
          ),
        )

        setObservationCards(
          updatedObservations,
        )

        setObservationPickerMessage(
          `Copied successfully to ${
            observationPickerCurrentFolder
              ? observationPickerCurrentFolder
                  .name
              : 'Observation root'
          }.`,
        )

        window.setTimeout(() => {
          closeObservationPicker()
        }, 700)
      } catch (error) {
        console.error(
          'Could not copy card to Observation:',
          error,
        )

        setObservationPickerMessage(
          'The card could not be copied to Observation. Browser storage may be full.',
        )
      }
    }

  const collectDescendantIds = (
    folderId,
    allFolders,
  ) => {
    const children = allFolders.filter(
      (folder) =>
        folder.parentId === folderId,
    )

    return children.flatMap((child) => [
      child.id,

      ...collectDescendantIds(
        child.id,
        allFolders,
      ),
    ])
  }

  const deleteFolder = (
    event,
    folderId,
  ) => {
    event.stopPropagation()

    const folderToDelete = folders.find(
      (folder) =>
        folder.id === folderId,
    )

    if (!folderToDelete) {
      return
    }

    const confirmed = window.confirm(
      `Permanently delete "${folderToDelete.name}" and every folder and card inside it? This cannot be undone.`,
    )

    if (!confirmed) {
      return
    }

    const descendantIds =
      collectDescendantIds(
        folderId,
        folders,
      )

    const idsToDelete = new Set([
      folderId,
      ...descendantIds,
    ])

    setFolders((currentFolders) =>
      currentFolders.filter(
        (folder) =>
          !idsToDelete.has(folder.id),
      ),
    )

    setCards((currentCards) =>
      currentCards.filter(
        (card) =>
          !idsToDelete.has(card.folderId),
      ),
    )

    if (
      idsToDelete.has(currentFolderId)
    ) {
      setCurrentFolderId(
        folderToDelete.parentId ?? null,
      )
    }

    setViewerCardId(null)
    setReturnToViewerCardId(null)
    setEditingCardId(null)
  }

  const openFolder = (folderId) => {
    setCurrentFolderId(folderId)

    setShowNewFolderForm(false)

    setNewFolderName('')

    setSearchQuery('')

    setViewerCardId(null)

    setReturnToViewerCardId(null)
  }

  const goToFolder = (folderId) => {
    setCurrentFolderId(folderId)

    setShowNewFolderForm(false)

    setNewFolderName('')

    setSearchQuery('')

    setViewerCardId(null)

    setReturnToViewerCardId(null)
  }

  const openCardViewer = (cardId) => {
    setReturnToViewerCardId(null)

    setViewerCardId(cardId)
  }

  const closeCardViewer = () => {
    setViewerCardId(null)

    setReturnToViewerCardId(null)
  }

  const editCardFromViewer = (card) => {
    if (!card?.id) {
      return
    }

    setReturnToViewerCardId(card.id)

    setViewerCardId(null)

    setEditingCardId(card.id)
  }

  const sendCardToObservationFromViewer = (
    card,
  ) => {
    if (!card?.id) {
      return
    }

    /*
     * Remember the current card so that after
     * the Observation destination picker closes,
     * we can return to the same viewer card.
     */
    setReturnToViewerCardId(card.id)

    setViewerCardId(null)

    openObservationPicker(card)
  }

  const closeObservationPickerAndReturnToViewer =
    () => {
      const cardIdToRestore =
        returnToViewerCardId

      closeObservationPicker()

      if (cardIdToRestore) {
        setViewerCardId(cardIdToRestore)

        setReturnToViewerCardId(null)
      }
    }

  return (
    <main className="page-content concepts-page">
      <section className="welcome-card">
        <div className="welcome-icon">
          <Brain
            size={34}
            strokeWidth={1.8}
          />
        </div>

        <div>
          <p className="eyebrow">
            Shivam&apos;s Flashcards
          </p>

          <h1>Concepts</h1>

          <p className="page-description">
            Build folders, create two-sided
            cards, paste images directly from
            OneNote, and schedule revision
            automatically.
          </p>
        </div>
      </section>

      <section className="workspace-panel">
        <div className="workspace-header">
          <div>
            <p className="workspace-label">
              Level {currentDepth} of{' '}
              {MAX_DEPTH}
            </p>

            <h2>
              {currentFolder
                ? currentFolder.name
                : 'All Concepts'}
            </h2>
          </div>

          <div className="workspace-actions">
            {canCreateSubfolder && (
              <button
                className="secondary-action-button"
                type="button"
                onClick={() =>
                  setShowNewFolderForm(true)
                }
              >
                <FolderPlus size={18} />

                <span>New folder</span>
              </button>
            )}

            <button
              className="secondary-action-button"
              disabled={
                !currentFolderId ||
                !canCreateCard ||
                isImporting
              }
              type="button"
              onClick={() =>
                importInputRef.current?.click()
              }
            >
              <Upload size={18} />

              <span>
                {isImporting
                  ? 'Importing...'
                  : 'Import Cards'}
              </span>
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept=".zip,application/zip"
              hidden
              onChange={importCards}
            />

            <button
              className="primary-button"
              disabled={!canCreateCard}
              type="button"
              onClick={createCard}
            >
              <FilePlus2 size={18} />

              <span>New card</span>
            </button>
          </div>
        </div>

        {importMessage && (
          <div
            className={`image-processing-message ${
              importMessage.includes(
                'successfully',
              )
                ? 'import-success-message'
                : ''
            }`}
          >
            {importMessage}
          </div>
        )}

        <nav
          aria-label="Folder path"
          className="breadcrumbs"
        >
          <button
            type="button"
            onClick={() =>
              goToFolder(null)
            }
          >
            <Home size={16} />

            <span>Concepts</span>
          </button>

          {breadcrumbs.map((folder) => (
            <span
              className="breadcrumb-part"
              key={folder.id}
            >
              <ChevronRight size={15} />

              <button
                type="button"
                onClick={() =>
                  goToFolder(folder.id)
                }
              >
                {folder.name}
              </button>
            </span>
          ))}
        </nav>

        {showNewFolderForm &&
          canCreateSubfolder && (
            <form
              className="new-folder-form"
              onSubmit={createFolder}
            >
              <div className="new-folder-input-wrap">
                <Folder size={19} />

                <input
                  autoFocus
                  maxLength={80}
                  placeholder="Enter folder name"
                  type="text"
                  value={newFolderName}
                  onChange={(event) =>
                    setNewFolderName(
                      event.target.value,
                    )
                  }
                />
              </div>

              <button
                className="create-folder-button"
                disabled={
                  !newFolderName.trim()
                }
                type="submit"
              >
                <Plus size={18} />

                Create
              </button>

              <button
                aria-label="Cancel folder creation"
                className="icon-button"
                type="button"
                onClick={() => {
                  setShowNewFolderForm(false)

                  setNewFolderName('')
                }}
              >
                <X size={19} />
              </button>
            </form>
          )}

        <div className="content-summary">
          <div className="summary-item">
            <Layers3 size={17} />

            <span>
              {visibleFolders.length}{' '}
              {visibleFolders.length === 1
                ? 'folder'
                : 'folders'}
            </span>
          </div>

          <div className="summary-item">
            <FilePlus2 size={17} />

            <span>
              {folderCards.length} /{' '}
              {MAX_CARDS_PER_FOLDER} cards
            </span>
          </div>
        </div>

        {visibleFolders.length > 0 && (
          <div className="folder-grid">
            {visibleFolders.map(
              (folder) => (
                <article
                  className="folder-card"
                  key={folder.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    openFolder(folder.id)
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key ===
                        'Enter' ||
                      event.key === ' '
                    ) {
                      openFolder(folder.id)
                    }
                  }}
                >
                  <div className="folder-card-icon">
                    <Folder size={25} />
                  </div>

                  <div className="folder-card-text">
                    <h3>{folder.name}</h3>

                    <p>
                      Level {folder.depth}
                    </p>
                  </div>

                  <button
                    aria-label={`Delete ${folder.name}`}
                    className="delete-folder-button"
                    type="button"
                    onClick={(event) =>
                      deleteFolder(
                        event,
                        folder.id,
                      )
                    }
                  >
                    <Trash2 size={17} />
                  </button>

                  <ChevronRight
                    className="folder-arrow"
                    size={19}
                  />
                </article>
              ),
            )}
          </div>
        )}

        <div className="cards-section">
          <div className="cards-section-header">
            <div>
              <p className="workspace-label">
                Flashcards
              </p>

              <h3>
                {currentFolder
                  ? `Cards in ${currentFolder.name}`
                  : 'Cards in Concepts'}
              </h3>
            </div>

            {folderCards.length > 0 && (
              <label className="card-search">
                <Search size={17} />

                <input
                  placeholder="Search cards..."
                  type="search"
                  value={searchQuery}
                  onChange={(event) =>
                    setSearchQuery(
                      event.target.value,
                    )
                  }
                />
              </label>
            )}
          </div>

          {filteredCards.length > 0 ? (
            <div className="flashcard-grid">
              {filteredCards.map((card) => (
                <div
                  key={card.id}
                  className="grid-card-viewer-trigger"
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    openCardViewer(card.id)
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter'
                    ) {
                      openCardViewer(card.id)
                    }
                  }}
                >
                  <GridFlashcard
                    card={card}
                    onEdit={() =>
                      setEditingCardId(
                        card.id,
                      )
                    }
                    onObservation={() =>
                      openObservationPicker(
                        card,
                      )
                    }
                    onDelete={() =>
                      deleteCard(card.id)
                    }
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="cards-empty-state">
              <FilePlus2
                size={40}
                strokeWidth={1.5}
              />

              <h3>
                {searchQuery
                  ? 'No matching cards'
                  : 'No cards here yet'}
              </h3>

              <p>
                {searchQuery
                  ? 'Try another search term.'
                  : 'Create your first two-sided card. Every change saves automatically.'}
              </p>

              {!searchQuery &&
                canCreateCard && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={createCard}
                  >
                    <Plus size={18} />

                    Create first card
                  </button>
                )}
            </div>
          )}
        </div>
      </section>      {viewerCardId && !editingCard && (
        <CardViewer
          cards={filteredCards}
          initialCardId={viewerCardId}
          onClose={closeCardViewer}
          onEdit={editCardFromViewer}
          onObservation={
            sendCardToObservationFromViewer
          }
        />
      )}

      {editingCard && (
        <CardEditor
          card={editingCard}
          onChange={updateCard}
          onDone={() => {
            setEditingCardId(null)

            if (returnToViewerCardId) {
              setViewerCardId(
                returnToViewerCardId,
              )

              setReturnToViewerCardId(null)
            }
          }}
          onDelete={deleteCard}
        />
      )}

      {observationPickerCard && (
        <div
          className="observation-picker-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Choose Observation destination"
        >
          <div className="observation-picker-modal">
            <div className="observation-picker-header">
              <div>
                <p className="workspace-label">
                  Send to Observation
                </p>

                <h2>
                  Choose destination folder
                </h2>
              </div>

              <button
                type="button"
                className="observation-picker-close-button"
                aria-label="Close Observation picker"
                onClick={() => {
                  if (returnToViewerCardId) {
                    closeObservationPickerAndReturnToViewer()
                  } else {
                    closeObservationPicker()
                  }
                }}
              >
                <X size={22} />
              </button>
            </div>

            <div className="observation-picker-card-preview">
              <span>
                Card
              </span>

              <strong>
                {getCardFrontText(
                  observationPickerCard,
                ).trim() ||
                  'Untitled card'}
              </strong>
            </div>

            <nav
              className="observation-picker-breadcrumbs"
              aria-label="Observation destination path"
            >
              <button
                type="button"
                onClick={() =>
                  setObservationPickerFolderId(
                    null,
                  )
                }
              >
                <Home size={16} />

                <span>Observation</span>
              </button>

              {observationPickerBreadcrumbs.map(
                (folder) => (
                  <span
                    className="observation-picker-breadcrumb-part"
                    key={folder.id}
                  >
                    <ChevronRight
                      size={15}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setObservationPickerFolderId(
                          folder.id,
                        )
                      }
                    >
                      {folder.name}
                    </button>
                  </span>
                ),
              )}
            </nav>

            <div className="observation-picker-current-location">
              <div>
                <span>
                  Current destination
                </span>

                <strong>
                  {observationPickerCurrentFolder
                    ? observationPickerCurrentFolder
                        .name
                    : 'Observation root'}
                </strong>
              </div>

              <span>
                {
                  observationCardsInCurrentDestination.length
                }{' '}
                / {MAX_CARDS_PER_FOLDER}{' '}
                cards
              </span>
            </div>

            <div className="observation-picker-folder-list">
              {observationPickerVisibleFolders.length >
              0 ? (
                observationPickerVisibleFolders.map(
                  (folder) => (
                    <button
                      type="button"
                      className="observation-picker-folder-button"
                      key={folder.id}
                      onClick={() =>
                        setObservationPickerFolderId(
                          folder.id,
                        )
                      }
                    >
                      <span className="observation-picker-folder-icon">
                        <Folder
                          size={21}
                        />
                      </span>

                      <span className="observation-picker-folder-name">
                        {folder.name}
                      </span>

                      <ChevronRight
                        size={18}
                      />
                    </button>
                  ),
                )
              ) : (
                <div className="observation-picker-empty-folders">
                  <Folder
                    size={34}
                    strokeWidth={1.5}
                  />

                  <p>
                    No subfolders here. You
                    can copy the card directly
                    to this location.
                  </p>
                </div>
              )}
            </div>

            {observationPickerMessage && (
              <div
                className={`observation-picker-message ${
                  observationPickerMessage.includes(
                    'successfully',
                  )
                    ? 'observation-picker-message-success'
                    : 'observation-picker-message-error'
                }`}
              >
                {observationPickerMessage}
              </div>
            )}

            <div className="observation-picker-actions">
              <button
                type="button"
                className="secondary-action-button"
                onClick={() => {
                  if (returnToViewerCardId) {
                    closeObservationPickerAndReturnToViewer()
                  } else {
                    closeObservationPicker()
                  }
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary-button"
                disabled={
                  observationCardsInCurrentDestination.length >=
                  MAX_CARDS_PER_FOLDER
                }
                onClick={
                  copyCardToSelectedObservationFolder
                }
              >
                Copy here
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default ConceptsPage