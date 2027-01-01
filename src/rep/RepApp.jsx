// The sales rep app: a small phone-first CRM every sales rep sees instead of
// the full CRM. Admins can open it for any rep (AdminRepPicker) (docs/superpowers/specs/2026-12-12-sales-rep-app-design.md).
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Home, Users, Stethoscope, DollarSign, MoreHorizontal, Sun, Moon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../hooks/useAuth'
import AdminRepPicker from './AdminRepPicker'
import './rep.css'

const TABS = [
  { to: '/rep', label: 'Home', icon: Home, end: true },
  { to: '/rep/leads', label: 'Leads', icon: Users },
  { to: '/rep/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/rep/sales', label: 'Sales', icon: DollarSign },
  { to: '/rep/more', label: 'More', icon: MoreHorizontal },
]

export default function RepApp() {
  const { isDark, toggle } = useTheme()
  const { pathname } = useLocation()
  const { user } = useAuth()
  const screen = (
    <main key={pathname} className="flex-1 w-full max-w-md mx-auto px-4 pt-4 pb-28">
      <Outlet />
    </main>
  )
  return (
    <div className="rep flex flex-col">
      <div className="rep-aura" aria-hidden="true" />
      <header className="rep-top">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center gap-3">
          <img src="/logo.png" alt="Aim Dental Laboratory" width="107" height="32" className="h-8 w-auto -ml-1" />
          <img src="/kh-logo.png" alt="Kings Highway Dental Laboratory" width="107" height="32" className="rep-kh h-8 w-auto" />
          <button type="button" onClick={toggle} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className="rep-mode ml-auto">
            {isDark ? <Sun size={23} /> : <Moon size={23} />}
          </button>
        </div>
      </header>
      {user?.role === 'admin' ? <AdminRepPicker>{screen}</AdminRepPicker> : screen}
      <nav className="rep-tabs" aria-label="Main">
        <div className="max-w-md mx-auto grid grid-cols-5">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `rep-tab ${isActive ? 'on' : ''}`}>
              <Icon size={22} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
