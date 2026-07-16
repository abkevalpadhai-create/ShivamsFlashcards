import {
  Brain,
  ChevronRight,
  ClipboardCopy,
  Folder,
  FolderPlus,
  Home,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react'

import {
  useEffect,
  useMemo,
  useState,
} from 'react'

import CardEditor from '../components/CardEditor'
import GridFlashcard from '../components/GridFlashcard'
import { createEmptyCard } from '../data/cardModel'
import { getNextReviewDate } from '../data/revision'

const OBSERVATIONS_STORAGE_KEY =
  'shivams-flashcards-observations'

const OBSERVATION_FOLDERS_STORAGE_KEY =
  'shivams-flashcards-observation-folders'

const CURRENT_OBSERVATION_FOLDER_STORAGE_KEY =
  'shivams-flashcards-current-observation-folder'

const MAX_FOLDER_DEPTH = 4
const MAX_CARDS_PER_FOLDER = 300

function createUniqueId(prefix = 'item') {
  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`
}

function getCardFrontText(card) {
  return card?.front?.text ?? card?.question ?? ''
}

function getCardBackText(card) {
  return card?.back?.text ?? card?.answer ?? ''
}

function hasCardImage(card) {
  return Boolean(
    card?.front?.image?.src ||
      card?.back?.image?.src ||
      card?.image,
  )
}

function normaliseObservationCard(card) {
  if (!card || typeof card !== 'object') {
    return null
  }

  const frontText = getCardFrontText(card)
  const backText = getCardBackText(card)

  const existingFront =
    card?.front && typeof card.front === 'object'
      ? card.front
      : {}

  const existingBack =
    card?.back && typeof card.back === 'object'
      ? card.back
      : {}

  const safeFolderId =
    typeof card.folderId === 'string' &&
    card.folderId.trim()
      ? card.folderId
      : null

  return {
    ...card,

    id:
      card.id ||
      createUniqueId('observation'),

    folderId: safeFolderId,

    color: card.color || 'red',

    front: {
      ...existingFront,

      text:
        typeof existingFront.text === 'string'
          ? existingFront.text
          : frontText,

      image:
        existingFront.image ??
        (card?.image
          ? {
              src: card.image,
            }
          : null),

      strokes: Array.isArray(
        existingFront.strokes,
      )
        ? existingFront.strokes
        : [],
    },

    back: {
      ...existingBack,

      text:
        typeof existingBack.text === 'string'
          ? existingBack.text
          : backText,

      image: existingBack.image ?? null,

      strokes: Array.isArray(
        existingBack.strokes,
      )
        ? existingBack.strokes
        : [],
    },
  }
}

function normaliseFolder(folder) {
  if (!folder || typeof folder !== 'object') {
    return null
  }

  return {
    id:
      folder.id ||
      createUniqueId('observation-folder'),

    name:
      typeof folder.name === 'string' &&
      folder.name.trim()
        ? folder.name.trim()
        : 'Untitled folder',

    parentId:
      typeof folder.parentId === 'string' &&
      folder.parentId.trim()
        ? folder.parentId
        : null,

    createdAt:
      folder.createdAt ||
      new Date().toISOString(),
  }
}

function safelyReadArray(storageKey) {
  try {
    const saved =
      localStorage.getItem(storageKey)

    if (!saved) {
      return []
    }

    const parsed = JSON.parse(saved)

    return Array.isArray(parsed)
      ? parsed
      : []
  } catch (error) {
    console.error(
      `Could not read ${storageKey}:`,
      error,
    )

    return []
  }
}

function getRememberedObservationFolderId() {
  try {
    const saved = localStorage.getItem(
      CURRENT_OBSERVATION_FOLDER_STORAGE_KEY,
    )

    return saved || null
  } catch {
    return null
  }
}

function ObservationPage() {
  const [
    observations,
    setObservations,
  ] = useState(() =>
    safelyReadArray(
      OBSERVATIONS_STORAGE_KEY,
    )
      .map(normaliseObservationCard)
      .filter(Boolean),
  )

  const [
    folders,
    setFolders,
  ] = useState(() =>
    safelyReadArray(
      OBSERVATION_FOLDERS_STORAGE_KEY,
    )
      .map(normaliseFolder)
      .filter(Boolean),
  )

  /*
   * NEW:
   * Start from the last remembered
   * Observation folder instead of always
   * starting at root.
   */
  const [
    currentFolderId,
    setCurrentFolderId,
  ] = useState(() =>
    getRememberedObservationFolderId(),
  )

  const [
    editingCardId,
    setEditingCardId,
  ] = useState(null)

  /*
   * Repair Observation cards whose folder
   * no longer exists.
   *
   * Such cards are safely moved to root.
   */
  useEffect(() => {
    setObservations((currentCards) => {
      let changed = false

      const validFolderIds = new Set(
        folders.map((folder) => folder.id),
      )

      const repairedCards =
        currentCards.map((card) => {
          if (
            card.folderId !== null &&
            !validFolderIds.has(
              card.folderId,
            )
          ) {
            changed = true

            return {
              ...card,
              folderId: null,
            }
          }

          return card
        })

      return changed
        ? repairedCards
        : currentCards
    })
  }, [folders])

  /*
   * Save all Observation cards.
   */
  useEffect(() => {
    try {
      localStorage.setItem(
        OBSERVATIONS_STORAGE_KEY,
        JSON.stringify(observations),
      )
    } catch (error) {
      console.error(
        'Could not save Observation cards:',
        error,
      )

      window.alert(
        'Browser storage is full. Your latest Observation card change may not have been saved.',
      )
    }
  }, [observations])

  /*
   * Save all Observation folders.
   */
  useEffect(() => {
    try {
      localStorage.setItem(
        OBSERVATION_FOLDERS_STORAGE_KEY,
        JSON.stringify(folders),
      )
    } catch (error) {
      console.error(
        'Could not save Observation folders:',
        error,
      )

      window.alert(
        'Browser storage is full. Your latest Observation folder change may not have been saved.',
      )
    }
  }, [folders])

  /*
   * NEW:
   * Remember the exact Observation folder.
   *
   * We intentionally save only the folder
   * location—not card flip state.
   *
   * Therefore:
   * - refresh keeps the exact folder;
   * - cards naturally reset to front.
   */
  useEffect(() => {
    try {
      if (currentFolderId) {
        localStorage.setItem(
          CURRENT_OBSERVATION_FOLDER_STORAGE_KEY,
          currentFolderId,
        )
      } else {
        localStorage.removeItem(
          CURRENT_OBSERVATION_FOLDER_STORAGE_KEY,
        )
      }
    } catch (error) {
      console.error(
        'Could not remember Observation folder:',
        error,
      )
    }
  }, [currentFolderId])

  /*
   * NEW:
   * If a remembered folder was deleted,
   * safely return to Observation root.
   */
  useEffect(() => {
    if (!currentFolderId) {
      return
    }

    const folderStillExists =
      folders.some(
        (folder) =>
          folder.id === currentFolderId,
      )

    if (!folderStillExists) {
      setCurrentFolderId(null)
    }
  }, [folders, currentFolderId])

  const currentFolder = useMemo(
    () =>
      currentFolderId === null
        ? null
        : folders.find(
            (folder) =>
              folder.id ===
              currentFolderId,
          ) || null,
    [currentFolderId, folders],
  )

  const currentFolders = useMemo(
    () =>
      folders.filter(
        (folder) =>
          (folder.parentId ?? null) ===
          currentFolderId,
      ),
    [folders, currentFolderId],
  )

  const currentCards = useMemo(
    () =>
      observations.filter((card) => {
        const cardFolderId =
          typeof card.folderId ===
            'string' &&
          card.folderId.trim()
            ? card.folderId
            : null

        return (
          cardFolderId === currentFolderId
        )
      }),
    [observations, currentFolderId],
  )

  const breadcrumbFolders =
    useMemo(() => {
      if (!currentFolderId) {
        return []
      }

      const path = []
      const visited = new Set()

      let folder = folders.find(
        (candidate) =>
          candidate.id ===
          currentFolderId,
      )

      while (
        folder &&
        !visited.has(folder.id)
      ) {
        visited.add(folder.id)

        path.unshift(folder)

        if (!folder.parentId) {
          break
        }

        folder = folders.find(
          (candidate) =>
            candidate.id ===
            folder.parentId,
        )
      }

      return path
    }, [currentFolderId, folders])

  const currentDepth =
    breadcrumbFolders.length

  const totalObservationCount =
    observations.length

  const totalCardsWithImages =
    useMemo(
      () =>
        observations.filter((card) =>
          hasCardImage(card),
        ).length,
      [observations],
    )

  const editingCard = useMemo(
    () =>
      editingCardId
        ? observations.find(
            (card) =>
              card.id === editingCardId,
          ) || null
        : null,
    [editingCardId, observations],
  )

  const createFolder = () => {
    if (
      currentDepth >= MAX_FOLDER_DEPTH
    ) {
      window.alert(
        `Maximum folder depth reached. Observation supports up to ${MAX_FOLDER_DEPTH} folder levels.`,
      )

      return
    }

    const rawName = window.prompt(
      `Enter folder name.\n\nYou are creating Level ${
        currentDepth + 1
      } of ${MAX_FOLDER_DEPTH}.`,
    )

    if (rawName === null) {
      return
    }

    const name = rawName.trim()

    if (!name) {
      window.alert(
        'Folder name cannot be empty.',
      )

      return
    }

    const duplicateExists =
      currentFolders.some(
        (folder) =>
          folder.name.toLowerCase() ===
          name.toLowerCase(),
      )

    if (duplicateExists) {
      window.alert(
        'A folder with this name already exists here.',
      )

      return
    }

    const newFolder = {
      id: createUniqueId(
        'observation-folder',
      ),

      name,

      parentId: currentFolderId,

      createdAt:
        new Date().toISOString(),
    }

    setFolders((current) => [
      ...current,
      newFolder,
    ])
  }

  const createCard = () => {
    if (
      currentCards.length >=
      MAX_CARDS_PER_FOLDER
    ) {
      window.alert(
        `This location already contains the maximum of ${MAX_CARDS_PER_FOLDER} cards.`,
      )

      return
    }

    const now = new Date()

    const newCard = createEmptyCard({
      folderId: currentFolderId,

      color: 'red',

      nextReviewAt:
        getNextReviewDate('red', now),
    })

    const observationCard =
      normaliseObservationCard({
        ...newCard,

        folderId: currentFolderId,
      })

    if (!observationCard) {
      return
    }

    setObservations((current) => [
      ...current,
      observationCard,
    ])

    setEditingCardId(
      observationCard.id,
    )
  }

  const openFolder = (folderId) => {
    setEditingCardId(null)

    setCurrentFolderId(folderId)
  }

  const goToRoot = () => {
    setEditingCardId(null)

    setCurrentFolderId(null)
  }

  const deleteFolder = (folder) => {
    const hasSubfolders = folders.some(
      (candidate) =>
        candidate.parentId === folder.id,
    )

    const hasCards = observations.some(
      (card) =>
        card.folderId === folder.id,
    )

    if (hasSubfolders || hasCards) {
      window.alert(
        'This folder is not empty. Move or delete its cards and subfolders before deleting it.',
      )

      return
    }

    const confirmed = window.confirm(
      `Permanently delete the empty folder "${folder.name}"?`,
    )

    if (!confirmed) {
      return
    }

    setFolders((current) =>
      current.filter(
        (candidate) =>
          candidate.id !== folder.id,
      ),
    )
  }

  const deleteObservation = (
    cardOrId,
  ) => {
    const cardId =
      typeof cardOrId === 'string'
        ? cardOrId
        : cardOrId?.id

    const card = observations.find(
      (candidate) =>
        candidate.id === cardId,
    )

    if (!card) {
      return
    }

    const title =
      getCardFrontText(card).trim() ||
      'Untitled observation'

    const confirmed = window.confirm(
      `Permanently delete "${title}" from Observation? This cannot be undone.`,
    )

    if (!confirmed) {
      return
    }

    setObservations((current) =>
      current.filter(
        (candidate) =>
          candidate.id !== cardId,
      ),
    )

    if (editingCardId === cardId) {
      setEditingCardId(null)
    }
  }

  const handleEdit = (cardOrId) => {
    const cardId =
      typeof cardOrId === 'string'
        ? cardOrId
        : cardOrId?.id

    if (!cardId) {
      return
    }

    setEditingCardId(cardId)
  }

  const handleEditorChange = (
    updatedCard,
  ) => {
    if (!updatedCard?.id) {
      return
    }

    setObservations((current) =>
      current.map((card) =>
        card.id === updatedCard.id
          ? normaliseObservationCard({
              ...updatedCard,

              folderId:
                card.folderId ?? null,
            })
          : card,
      ),
    )
  }

  const closeEditor = () => {
    setEditingCardId(null)
  }

  const handleObservationAction = () => {
    window.alert(
      'This card is already in Observation.',
    )
  }

  if (editingCard) {
    return (
      <main className="page-content observation-page">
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

            <h1>
              {getCardFrontText(
                editingCard,
              ).trim()
                ? 'Edit Observation Card'
                : 'New Observation Card'}
            </h1>

            <p className="page-description">
              Editing in{' '}
              {currentFolder
                ? currentFolder.name
                : 'Observation root'}
              .
            </p>
          </div>
        </section>

        <section className="workspace-panel">
          <CardEditor
            card={editingCard}
            onChange={
              handleEditorChange
            }
            onDone={closeEditor}
          />
        </section>
      </main>
    )
  }

  return (
    <main className="page-content observation-page">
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

          <h1>Observation</h1>

          <p className="page-description">
            Organise important cards into
            up to four folder levels for
            focused observation and revision.
          </p>
        </div>
      </section>

      <section className="workspace-panel">
        <div className="workspace-header">
          <div>
            <p className="workspace-label">
              Observation workspace
            </p>

            <h2>
              {currentFolder
                ? currentFolder.name
                : 'Observation'}
            </h2>
          </div>

          <div className="content-summary">
            <div className="summary-item">
              <ClipboardCopy size={17} />

              <span>
                {totalObservationCount}{' '}
                {totalObservationCount === 1
                  ? 'observation'
                  : 'observations'}
              </span>
            </div>

            <div className="summary-item">
              <ImageIcon size={17} />

              <span>
                {totalCardsWithImages}{' '}
                {totalCardsWithImages === 1
                  ? 'card with image'
                  : 'cards with images'}
              </span>
            </div>
          </div>
        </div>

        <div className="observation-folder-toolbar">
          <div className="observation-breadcrumbs">
            <button
              type="button"
              className="observation-breadcrumb-button"
              onClick={goToRoot}
            >
              <Home size={16} />

              <span>Observation</span>
            </button>

            {breadcrumbFolders.map(
              (folder) => (
                <div
                  className="observation-breadcrumb-item"
                  key={folder.id}
                >
                  <ChevronRight size={15} />

                  <button
                    type="button"
                    className="observation-breadcrumb-button"
                    onClick={() =>
                      openFolder(folder.id)
                    }
                  >
                    {folder.name}
                  </button>
                </div>
              ),
            )}
          </div>

          <div className="observation-toolbar-actions">
            <button
              type="button"
              className="observation-new-folder-button"
              onClick={createCard}
              disabled={
                currentCards.length >=
                MAX_CARDS_PER_FOLDER
              }
              title={
                currentCards.length >=
                MAX_CARDS_PER_FOLDER
                  ? `Maximum ${MAX_CARDS_PER_FOLDER} cards reached`
                  : 'Create a new card in this location'
              }
            >
              <Plus size={18} />

              <span>New card</span>
            </button>

            <button
              type="button"
              className="observation-new-folder-button"
              onClick={createFolder}
              disabled={
                currentDepth >=
                MAX_FOLDER_DEPTH
              }
              title={
                currentDepth >=
                MAX_FOLDER_DEPTH
                  ? 'Maximum 4 folder levels reached'
                  : `Create Level ${
                      currentDepth + 1
                    } folder`
              }
            >
              <FolderPlus size={18} />

              <span>New folder</span>
            </button>
          </div>
        </div>

        <div className="observation-location-summary">
          <span>
            Level {currentDepth} /{' '}
            {MAX_FOLDER_DEPTH}
          </span>

          <span>
            {currentFolders.length}{' '}
            {currentFolders.length === 1
              ? 'folder'
              : 'folders'}
          </span>

          <span>
            {currentCards.length} /{' '}
            {MAX_CARDS_PER_FOLDER} cards
          </span>
        </div>

        {currentFolders.length > 0 && (
          <section className="observation-folders-section">
            <div className="cards-section-header">
              <div>
                <p className="workspace-label">
                  Folders
                </p>

                <h3>
                  {currentFolder
                    ? `Folders in ${currentFolder.name}`
                    : 'Observation folders'}
                </h3>
              </div>
            </div>

            <div className="observation-folder-grid">
              {currentFolders.map(
                (folder) => (
                  <div
                    className="observation-folder-card"
                    key={folder.id}
                  >
                    <button
                      type="button"
                      className="observation-folder-open-area"
                      onClick={() =>
                        openFolder(
                          folder.id,
                        )
                      }
                    >
                      <div className="observation-folder-icon">
                        <Folder size={25} />
                      </div>

                      <div className="observation-folder-info">
                        <strong>
                          {folder.name}
                        </strong>

                        <span>
                          Level{' '}
                          {currentDepth + 1}
                        </span>
                      </div>

                      <ChevronRight
                        size={20}
                      />
                    </button>

                    <button
                      type="button"
                      className="observation-folder-delete-button"
                      title="Delete empty folder"
                      onClick={() =>
                        deleteFolder(folder)
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ),
              )}
            </div>
          </section>
        )}

        <section className="cards-section">
          <div className="cards-section-header">
            <div>
              <p className="workspace-label">
                Flashcards
              </p>

              <h3>
                {currentFolder
                  ? `Cards in ${currentFolder.name}`
                  : 'Cards in Observation'}
              </h3>
            </div>
          </div>

          {currentCards.length > 0 ? (
            <div className="flashcard-grid">
              {currentCards.map((card) => (
                <div
                  className="observation-card-wrapper"
                  key={card.id}
                >
                  <GridFlashcard
                    card={card}
                    onEdit={() =>
                      handleEdit(card.id)
                    }
                    onObservation={
                      handleObservationAction
                    }
                    onDelete={() =>
                      deleteObservation(
                        card.id,
                      )
                    }
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="cards-empty-state">
              <ClipboardCopy
                size={44}
                strokeWidth={1.5}
              />

              <h3>
                No cards in this location yet
              </h3>

              <p>
                Create a new card here or
                copy cards from Concepts or
                Q&amp;A.
              </p>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default ObservationPage