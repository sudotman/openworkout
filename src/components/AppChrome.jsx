import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Dumbbell,
  History,
  Settings,
  Utensils,
} from 'lucide-react'
import { LogoMark, Wordmark } from './Logo.jsx'

export const NAV_ITEMS = [
  { id: 'train', label: 'Train', icon: Dumbbell },
  { id: 'routines', label: 'Routines', icon: ClipboardList },
  { id: 'history', label: 'History', icon: History },
  { id: 'library', label: 'Exercises', icon: BookOpen },
  { id: 'nutrition', label: 'Protein', icon: Utensils },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
]

export function Brand() {
  return (
    <div className="brand">
      <LogoMark size={19} />
      <Wordmark height={15} />
    </div>
  )
}

export function Sidebar({ view, navigate, activeWorkout, openSettings }) {
  return (
    <aside className="sidebar">
      <Brand />
      <nav className="side-nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const selected = view === item.id
          return (
            <button
              key={item.id}
              className={'side-nav-item ' + (selected ? 'is-active' : '')}
              onClick={() => navigate(item.id)}
            >
              <Icon size={19} strokeWidth={selected ? 2.4 : 1.8} />
              <span>{item.label}</span>
              {item.id === 'train' && activeWorkout && <i className="live-dot" />}
            </button>
          )
        })}
      </nav>
      <div className="sidebar-bottom">
        <button className="side-nav-item" onClick={openSettings}>
          <Settings size={19} strokeWidth={1.8} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  )
}

export function MobileTopBar({ openSettings, openSession, activeWorkout }) {
  return (
    <header className="mobile-topbar">
      <Brand />
      <div className="mobile-topbar-actions">
        {activeWorkout && (
          // Back to the session from any tab, the way a call banner works.
          <button className="mobile-live" onClick={openSession}><i /> In session</button>
        )}
        <button className="icon-button" onClick={openSettings} aria-label="Open settings">
          <Settings size={20} />
        </button>
      </div>
    </header>
  )
}

export function MobileNav({ view, navigate, activeWorkout }) {
  return (
    <nav className="mobile-nav" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const selected = view === item.id
        return (
          <button
            key={item.id}
            className={selected ? 'is-active' : ''}
            onClick={() => navigate(item.id)}
          >
            <span className="mobile-nav-icon">
              <Icon size={20} strokeWidth={selected ? 2.5 : 1.9} />
              {item.id === 'train' && activeWorkout && <i className="nav-live-dot" />}
            </span>
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

export function ViewHeader({ title, action }) {
  return (
    <header className="view-header">
      <h1>{title}</h1>
      {action}
    </header>
  )
}

export function EmptyState({ icon: Icon, title, body, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      <span><Icon size={27} /></span>
      <h2>{title}</h2>
      <p>{body}</p>
      <button className="button button--dark" onClick={onAction}>{actionLabel}</button>
    </div>
  )
}

export function FeatureLoader({ compact = false }) {
  return (
    <div className={'feature-loader ' + (compact ? 'feature-loader--compact' : '')} role="status">
      <span />
      <p>Loading…</p>
    </div>
  )
}
