// The sales rep app: a small phone-first CRM every sales rep sees instead of
// the full CRM (docs/superpowers/specs/2026-12-12-sales-rep-app-design.md).
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Home, Users, Stethoscope, DollarSign, MoreHorizontal } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

const TABS = [
  { to: '/rep', label: 'Home', icon: Home, end: true },
  { to: '/rep/leads', label: 'Leads', icon: Users },
  { to: '/rep/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/rep/sales', label: 'Sales', icon: DollarSign },
  { to: '/rep/more', label: 'More', icon: MoreHorizontal },
]

export default function RepApp() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const firstName = (user?.name || '').split(' ')[0] || 'there'
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-[#207290] text-white" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-white/70">Aim Dental · Kings Highway</p>
            <p className="text-base font-semibold">Hi, {firstName}</p>
          </div>
        </div>
      </header>
      <main key={pathname} className="flex-1 w-full max-w-md mx-auto px-4 pt-4 pb-28">
        <Outlet />
      </main>
      <nav
        className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="max-w-md mx-auto grid grid-cols-5">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${isActive ? 'text-[#06babe]' : 'text-slate-500'}`
              }
            >
              <Icon size={22} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export function Placeholder({ title }) {
  return <h1 className="text-lg font-bold text-slate-800">{title}</h1>
}
