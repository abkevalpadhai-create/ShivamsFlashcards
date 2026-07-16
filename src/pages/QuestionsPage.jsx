import { BookOpen } from 'lucide-react'

function QuestionsPage() {
  return (
    <main className="page-content">
      <section className="welcome-card">
        <div className="welcome-icon">
          <BookOpen size={34} strokeWidth={1.8} />
        </div>

        <div>
          <p className="eyebrow">Shivam&apos;s Flashcards</p>
          <h1>Q&amp;A</h1>
          <p className="page-description">
            Practice questions and keep their answers together.
          </p>
        </div>
      </section>

      <section className="empty-state">
        <BookOpen size={42} strokeWidth={1.5} />
        <h2>Q&amp;A is ready</h2>
        <p>
          Questions, answers, images, automatic saving, and card organization
          will be added in an upcoming stage.
        </p>
      </section>
    </main>
  )
}

export default QuestionsPage