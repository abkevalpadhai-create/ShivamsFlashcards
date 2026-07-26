import {
  Download,
  Upload,
  Settings,
} from 'lucide-react'

function SettingsPage() {
  const exportBackup = () => {
    try {
      const backup = {
        app: "Shivam's Flashcards",
        version: '1.0.2',
        exportedAt: new Date().toISOString(),
        data: {},
      }

      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('shivams-flashcards-')) {
          backup.data[key] = localStorage.getItem(key)
        }
      })

      const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        {
          type: 'application/json',
        },
      )

      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')

      const date = new Date()
        .toISOString()
        .slice(0, 10)

      link.href = url
      link.download = `shivams-flashcards-backup-${date}.json`

      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      URL.revokeObjectURL(url)

      alert('Backup exported successfully.')
    } catch (error) {
      console.error(error)
      alert('Export failed.')
    }
  }

  const importBackup = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    const reader = new FileReader()

    reader.onload = () => {
      try {
        const backup = JSON.parse(reader.result)

        if (!backup.data) {
          alert('Invalid backup file.')
          return
        }

        const confirmed = window.confirm(
          'This will replace your current flashcards.\n\nContinue?',
        )

        if (!confirmed) return

        Object.entries(backup.data).forEach(
          ([key, value]) => {
            localStorage.setItem(key, value)
          },
        )

        alert(
          'Backup imported successfully.\n\nThe page will now reload.',
        )

        window.location.reload()
      } catch (error) {
        console.error(error)
        alert('Invalid or corrupted backup.')
      }
    }

    reader.readAsText(file)

    event.target.value = ''
  }

  return (
    <main className="page-content">
      <section className="welcome-card">
        <div className="welcome-icon">
          <Settings size={34} strokeWidth={1.8} />
        </div>

        <div>
          <p className="eyebrow">
            Shivam&apos;s Flashcards
          </p>

          <h1>Settings</h1>

          <p className="page-description">
            Backup your flashcards and restore
            them on any device.
          </p>
        </div>
      </section>

      <section className="empty-state">
        <Settings
          size={42}
          strokeWidth={1.5}
        />

        <h2>Backup & Restore</h2>

        <p>
          Export your complete flashcard
          collection or import an existing
          backup.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '14px',
            marginTop: '24px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <button
            className="primary-button"
            onClick={exportBackup}
          >
            <Download size={18} />
            <span>Export Backup</span>
          </button>

          <label
            className="primary-button"
            style={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Upload size={18} />
            <span>Import Backup</span>

            <input
              hidden
              type="file"
              accept=".json"
              onChange={importBackup}
            />
          </label>
        </div>

        <p
          style={{
            marginTop: '22px',
            opacity: 0.75,
            fontSize: '0.9rem',
            textAlign: 'center',
          }}
        >
          Import replaces the current browser
          data with the selected backup.
        </p>
      </section>
    </main>
  )
}

export default SettingsPage