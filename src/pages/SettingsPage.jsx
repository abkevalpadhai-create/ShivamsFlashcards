import { Settings } from 'lucide-react'

function SettingsPage() {
  return (
    <main className="page-content">
      <section className="welcome-card">
        <div className="welcome-icon">
          <Settings size={34} strokeWidth={1.8} />
        </div>

        <div>
          <p className="eyebrow">Shivam&apos;s Flashcards</p>
          <h1>Settings</h1>
          <p className="page-description">
            Manage your theme, repetition intervals, storage, and account.
          </p>
        </div>
      </section>

      <section className="empty-state">
        <Settings size={42} strokeWidth={1.5} />
        <h2>Settings foundation is ready</h2>
        <p>
          Your current revision intervals are Red: 5 days, Blue: 15 days, and
          Green: 60 days.
        </p>
      </section>
    </main>
  )
}

export default SettingsPage