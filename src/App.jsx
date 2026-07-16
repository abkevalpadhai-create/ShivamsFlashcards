import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import Layout from './components/Layout'
import ConceptsPage from './pages/ConceptsPage'
import ObservationPage from './pages/ObservationPage'
import QuestionsPage from './pages/QuestionsPage'
import ReviewPage from './pages/ReviewPage'
import SettingsPage from './pages/SettingsPage'

const THEME_STORAGE_KEY = 'shivams-flashcards-theme'

function App() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) !== 'light'
  })

  useEffect(() => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      darkMode ? 'dark' : 'light',
    )
  }, [darkMode])

  const toggleTheme = () => {
    setDarkMode((currentMode) => !currentMode)
  }

  return (
    <Routes>
      <Route
        element={
          <Layout darkMode={darkMode} toggleTheme={toggleTheme} />
        }
      >
        <Route index element={<Navigate replace to="/concepts" />} />
        <Route path="concepts" element={<ConceptsPage />} />
        <Route path="questions" element={<QuestionsPage />} />
        <Route path="observation" element={<ObservationPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate replace to="/concepts" />} />
      </Route>
    </Routes>
  )
}

export default App