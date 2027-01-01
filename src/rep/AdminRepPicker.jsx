import { Fragment, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { Card, ErrorBox, Loading } from './ui'
import { setViewingRep, viewingRep } from './viewingRep'

// For admins: whose app is on screen, and the way to change it. The screens
// start again for each rep, so one rep's data never stays under another's name.
export default function AdminRepPicker({ children }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [reps, setReps] = useState(null)
  const [error, setError] = useState(null)
  const [id, setId] = useState(() => viewingRep()?.id || '')

  const load = () => {
    setError(null)
    api.get('/api/users').then((users) => {
      const list = users.filter((u) => u.role === 'sales_rep' && u.active !== false).sort((a, b) => a.name.localeCompare(b.name))
      const current = list.find((u) => u.id === viewingRep()?.id) || list[0]
      setViewingRep(current ? { id: current.id, name: current.name } : null)
      setId(current?.id || '')
      setReps(list)
    }).catch(setError)
  }
  useEffect(() => { load(); return () => setViewingRep(null) }, [])

  const pick = (e) => {
    const next = reps.find((u) => u.id === e.target.value)
    setViewingRep({ id: next.id, name: next.name })
    setId(next.id)
    // An open lead or doctor belongs to the rep before: back to the list.
    navigate(pathname.split('/').slice(0, 3).join('/'))
  }

  if (error || !reps?.length) {
    return (
      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-4 pb-28">
        {error ? <ErrorBox error={error} onRetry={load} /> : !reps ? <Loading /> : <Card><p className="text-sm">There are no active sales reps yet.</p></Card>}
      </main>
    )
  }
  return (
    <>
      <label className="flex items-center gap-3 w-full max-w-md mx-auto px-4 pt-4">
        <span className="text-sm font-semibold flex-shrink-0">Sales rep</span>
        <select value={id} onChange={pick} className="r-input">
          {reps.map((u) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
        </select>
      </label>
      <Fragment key={id}>{children}</Fragment>
    </>
  )
}
