import { Brain, Moon, Sun } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { sections } from '../data/sections'

function Layout({ darkMode, toggleTheme }) {
  return (
    <div className={darkMode ? 'app dark-theme' : 'app light-theme'}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Brain size={25} />
          </div>

          <div>
            <strong>Shivam&apos;s</strong>
            <span>Flashcards</span>
          </div>
        </div>

        <nav className="desktop-navigation">
          {sections.map(({ path, title, icon: Icon }) => (
            <NavLink
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
              key={path}
              to={path}
            >
              <Icon size={20} />
              <span>{title}</span>
            </NavLink>
          ))}
        </nav>

        <button className="theme-button" type="button" onClick={toggleTheme}>
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <p className="topbar-label">Personal study system</p>
            <strong>Welcome back, Shivam</strong>
          </div>

          <button
            aria-label="Toggle color theme"
            className="mobile-theme-button"
            type="button"
            onClick={toggleTheme}
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>

        <Outlet />
      </div>

      <nav className="mobile-navigation">
        {sections.map(({ path, shortTitle, icon: Icon }) => (
          <NavLink
            className={({ isActive }) =>
              isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
            }
            key={path}
            to={path}
          >
            <Icon size={20} />
            <span>{shortTitle}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default Layout