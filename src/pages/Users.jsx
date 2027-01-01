import { useEffect, useState } from 'react'
import api from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Plus, X, Shield, User, Briefcase, Trash2, Pencil, GraduationCap, ChevronDown, ChevronRight, Check, LineChart } from 'lucide-react'
import AnimatedModal from '../components/AnimatedModal'
import { TOUR_MODULES } from '../lib/tourSteps'
import { TRAINING_MODULES } from '../lib/trainingScenarios'
import { ROLES, ROLE_LABELS, ROLE_DESCRIPTIONS, roleLabel } from '../lib/roles'

const ROLE_ICONS = { admin: Shield, leadership: LineChart, sales_rep: Briefcase, staff: User }
const ROLE_BADGE_CLASS = {
  admin: 'bg-[#06babe]/10 text-[#06babe]',
  leadership: 'bg-[#207290]/10 dark:bg-[#207290]/40 text-[#207290] dark:text-sky-200',
  sales_rep: 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400',
  staff: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
}

function TrainingProgressSection() {
  const [team, setTeam] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open || team.length) return
    setLoading(true)
    api.get('/api/training/team').then(rows => setTeam(rows || [])).catch(() => setTeam([])).finally(() => setLoading(false))
  }, [open])

  const totalTours = TOUR_MODULES.length
  const totalScenarios = TRAINING_MODULES.reduce((s, m) => s + m.scenarios.length, 0)

  return (
    <div className="mt-4 card overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="w-9 h-9 rounded-xl bg-[#06babe]/10 flex items-center justify-center flex-shrink-0">
          <GraduationCap size={16} className="text-[#06babe]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Training Progress</p>
          <p className="text-xs text-slate-400">See who's completed the CRM tour and training scenarios</p>
        </div>
        {open ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
      </button>
      {open && (
        <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4">
          {loading ? (
            <p className="text-sm text-slate-400 text-center py-4">Loading...</p>
          ) : team.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {team.map(u => {
                const tours = u.completed.filter(c => c.item_type === 'tour' && c.item_id !== 'welcome-dismissed').length
                const scenarios = u.completed.filter(c => c.item_type === 'scenario').length
                const lastActivity = u.completed.length
                  ? new Date(Math.max(...u.completed.map(c => new Date(c.completed_at).getTime())))
                  : null
                return (
                  <div key={u.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{u.name || u.email}</p>
                      <p className="text-xs text-slate-400">
                        {lastActivity ? `Last activity: ${lastActivity.toLocaleDateString()}` : 'No activity yet'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 text-xs">
                      <span className={`flex items-center gap-1 font-semibold ${tours === totalTours && totalTours > 0 ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400'}`}>
                        {tours === totalTours && totalTours > 0 && <Check size={11} />}
                        {tours}/{totalTours} tours
                      </span>
                      <span className={`flex items-center gap-1 font-semibold ${scenarios === totalScenarios && totalScenarios > 0 ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400'}`}>
                        {scenarios === totalScenarios && totalScenarios > 0 && <Check size={11} />}
                        {scenarios}/{totalScenarios} scenarios
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const EMPTY_FORM = { name: '', email: '', password: '', role: 'sales_rep' }

const SERIES_BRANDS = ['Aim Dental', 'Kings Highway']

// Sales rep app: the rep's account-number series per brand (A3 -> A3101,
// A3102, ...) and whether they can sign in at all.
function RepAppSettings({ userData, isSelf, onChanged }) {
  const [series, setSeries] = useState(SERIES_BRANDS.map(brand => ({ brand, prefix: '', first_number: 101 })))
  const [active, setActive] = useState(userData.active !== false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get(`/api/users/${userData.id}/account-series`).then(rows => {
      setSeries(SERIES_BRANDS.map(brand => {
        const r = (rows || []).find(x => x.brand === brand)
        return { brand, prefix: r ? r.prefix : '', first_number: r ? r.first_number : 101 }
      }))
    }).catch(e => setErr(e.message))
  }, [userData.id])

  const setRow = (brand, k, v) => setSeries(list => list.map(r => r.brand === brand ? { ...r, [k]: v } : r))

  const saveSeries = async () => {
    setBusy(true); setErr(''); setMsg('')
    try {
      const body = series.filter(r => r.prefix.trim()).map(r => ({ brand: r.brand, prefix: r.prefix.trim().toUpperCase(), first_number: Number(r.first_number) }))
      await api.put(`/api/users/${userData.id}/account-series`, body)
      setMsg('Series saved')
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  const toggleActive = async () => {
    const next = !active
    if (!next && !confirm(`Switch off ${userData.name || userData.email}? They won't be able to sign in. Their leads and history stay.`)) return
    setBusy(true); setErr(''); setMsg('')
    try {
      await api.put(`/api/users/${userData.id}/active`, { active: next })
      setActive(next)
      onChanged()
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Sales rep app</p>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-700 dark:text-slate-300">Active</p>
          <p className="text-xs text-slate-400">{active ? 'Can sign in' : 'Switched off: cannot sign in'}</p>
        </div>
        <button
          type="button"
          onClick={toggleActive}
          disabled={busy || isSelf}
          className={`w-12 h-7 rounded-full p-0.5 transition-colors disabled:opacity-40 ${active ? 'bg-[#06babe]' : 'bg-slate-300'}`}
          aria-label="Active"
        >
          <span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${active ? 'translate-x-5' : ''}`} />
        </button>
      </div>
      <div>
        <p className="label">Account number series</p>
        <p className="text-xs text-slate-400 mb-2">Prefix is A or KH plus the rep's digit (e.g. A3 gives A3101, A3102, ...). Leave blank if none.</p>
        <div className="space-y-2">
          {series.map(r => (
            <div key={r.brand} className="grid grid-cols-[1fr_80px_90px] gap-2 items-center">
              <span className="text-sm text-slate-600 dark:text-slate-300">{r.brand}</span>
              <input className="input" value={r.prefix} onChange={e => setRow(r.brand, 'prefix', e.target.value)} placeholder={r.brand === 'Aim Dental' ? 'A3' : 'KH3'} />
              <input className="input" type="number" min={101} max={999} value={r.first_number} onChange={e => setRow(r.brand, 'first_number', e.target.value)} title="First number" />
            </div>
          ))}
        </div>
        <button type="button" onClick={saveSeries} disabled={busy} className="btn-secondary mt-2 disabled:opacity-50">Save series</button>
      </div>
      {msg && <p className="text-sm text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">{msg}</p>}
      {err && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg">{err}</p>}
    </div>
  )
}

// A one-time link the person uses to choose their own password. Shown once: it
// is not kept anywhere it could be read again.
function SetupLink({ user }) {
  const [link, setLink] = useState(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState('')
  const name = user.name || user.email

  const make = async () => {
    setBusy(true); setErr(''); setCopied(false)
    try {
      const { token, expires_at } = await api.post(`/api/users/${user.id}/setup-link`, {})
      setLink({ url: `${window.location.origin}/set-password#${token}`, until: new Date(expires_at).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) })
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(link.url); setCopied(true); setErr('') } catch { setErr('Could not copy. Select the link and copy it yourself.') }
  }

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Let {name} choose the password</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{link ? `Send this only to ${name}. It works once, until ${link.until}.` : 'Makes a private link that works once, for 3 days. Nothing is sent for you.'}</p>
      </div>
      {link && <input className="input text-xs" readOnly value={link.url} onFocus={e => e.target.select()} aria-label="Setup link" />}
      {link
        ? <button type="button" onClick={copy} className="btn-primary w-full justify-center">{copied ? 'Copied' : 'Copy link'}</button>
        : <button type="button" onClick={make} disabled={busy} className="btn-secondary w-full justify-center disabled:opacity-50">{busy ? 'Making the link...' : 'Make a setup link'}</button>}
      {err && <p role="alert" className="text-sm text-red-600 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg">{err}</p>}
    </div>
  )
}

function UserModal({ userData, onClose, onSave, isSelf, onChanged }) {
  const [form, setForm] = useState(
    userData ? { name: userData.name || '', email: userData.email, password: '', role: userData.role } : EMPTY_FORM
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null) // added without a password: offer the link
  const isEdit = !!userData?.id

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    if (!form.name.trim()) return setError('Name is required')
    if (!form.email.trim()) return setError('Email is required')
    setSaving(true)
    setError('')
    try {
      const body = { name: form.name.trim(), email: form.email.trim(), role: form.role }
      if (form.password) body.password = form.password
      if (isEdit) {
        await api.put(`/api/users/${userData.id}`, body)
      } else {
        const added = await api.post('/api/users', body)
        if (!form.password) { setCreated(added); setSaving(false); onChanged(); return }
      }
      onSave()
    } catch (err) {
      setError(err.message)
    }
    setSaving(false)
  }

  if (created) {
    return (
      <AnimatedModal
        onClose={onClose}
        maxWidth="md"
        header={<div className="px-6 py-4"><h2 className="font-semibold text-slate-900 dark:text-slate-100">{created.name || created.email} is added</h2></div>}
        footer={<div className="px-6 py-4"><button onClick={onClose} className="btn-secondary w-full justify-center">Done</button></div>}
      >
        <div className="p-6 space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">They cannot sign in until they choose a password.</p>
          <SetupLink user={created} />
        </div>
      </AnimatedModal>
    )
  }

  return (
    <AnimatedModal
      onClose={onClose}
      maxWidth="md"
      header={
        <div className="flex items-center justify-between px-6 py-4">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">{isEdit ? 'Edit User' : 'New User'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"><X size={18} /></button>
        </div>
      }
      footer={
        <div className="flex gap-3 px-6 py-4">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 disabled:opacity-50">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create User'}
          </button>
        </div>
      }
    >
      <div className="p-6 space-y-4">
        <div>
          <label className="label">Full Name *</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Smith" />
        </div>
        <div>
          <label className="label">Email *</label>
          <input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="jane@aimdentallab.com" />
        </div>
        <div>
          <label className="label">{isEdit ? 'New Password' : 'Password'} <span className="text-slate-400 font-normal">{isEdit ? '(leave blank to keep current)' : '(leave blank to let them choose)'}</span></label>
          <input className="input" type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="At least 10 characters" />
        </div>
        <div>
          <label className="label">Role</label>
          <div className="flex flex-col gap-2">
            {ROLES.map(r => {
              const Icon = ROLE_ICONS[r]
              return (
                <label key={r} className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 cursor-pointer transition-colors ${
                  form.role === r ? 'border-[#06babe] bg-[#06babe]/5' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}>
                  <input type="radio" name="role" value={r} checked={form.role === r} onChange={() => set('role', r)} className="hidden" />
                  <Icon size={15} className={form.role === r ? 'text-[#06babe]' : 'text-slate-400'} />
                  <div>
                    <p className={`text-sm font-medium ${form.role === r ? 'text-[#057a7e]' : 'text-slate-700 dark:text-slate-300'}`}>{ROLE_LABELS[r]}</p>
                    <p className="text-xs text-slate-400">{ROLE_DESCRIPTIONS[r]}</p>
                  </div>
                </label>
              )
            })}
          </div>
        </div>
        {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg">{error}</p>}
        {isEdit && !isSelf && userData.active !== false && <SetupLink user={userData} />}
        {isEdit && userData.role === 'sales_rep' && <RepAppSettings userData={userData} isSelf={isSelf} onChanged={onChanged} />}
      </div>
    </AnimatedModal>
  )
}

function UserCard({ u, isSelf, formatDate, onEdit, onDelete }) {
  return (
    <div className={`card p-4 flex items-center gap-3 ${isSelf ? 'ring-1 ring-[#06babe]/30' : ''} ${u.active === false ? 'opacity-50' : ''}`}>
      {u.avatar ? (
        <img src={u.avatar} alt={u.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-[#06babe]/20 flex-shrink-0" />
      ) : (
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0" style={{ background: 'linear-gradient(135deg, #06babe, #207290)' }}>
          {(u.name || u.email)[0].toUpperCase()}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{u.name || '—'}</p>
          {isSelf && <span className="text-[10px] font-semibold text-[#057a7e]">You</span>}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{u.email}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${ROLE_BADGE_CLASS[u.role] || ROLE_BADGE_CLASS.staff}`}>
            {(() => { const Icon = ROLE_ICONS[u.role] || User; return <Icon size={9} /> })()}
            {roleLabel(u.role)}
          </span>
          {u.active === false && <span className="text-[10px] font-medium text-slate-500">Switched off</span>}
          <span className="text-[10px] text-slate-400">{formatDate(u.created_at)}</span>
        </div>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button onClick={() => onEdit(u)} className="tap flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors" title="Edit">
          <Pencil size={16} />
        </button>
        <button
          onClick={() => onDelete(u.id, u.name || u.email)}
          disabled={isSelf}
          className="tap flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          title={isSelf ? "Can't delete yourself" : 'Delete user'}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  )
}

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const fetchUsers = async () => {
    setLoading(true)
    const data = await api.get('/api/users').catch(() => [])
    setUsers(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchUsers() }, [])

  const handleDelete = async (id, name) => {
    if (id === currentUser?.id) return alert('You cannot delete your own account.')
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return
    await api.delete(`/api/users/${id}`).catch(console.error)
    fetchUsers()
  }

  const formatDate = (ts) => ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

  return (
    <div className="px-4 py-5 sm:p-6 max-w-4xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5 sm:mb-6">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{users.length} team member{users.length !== 1 ? 's' : ''}</p>
        </div>
        <button data-tour="users-new" onClick={() => setModal('new')} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto">
          <Plus size={16} /> New User
        </button>
      </div>

      {loading ? (
        <div className="card overflow-hidden text-center py-16 text-slate-400 text-sm">Loading users...</div>
      ) : users.length === 0 ? (
        <div className="card overflow-hidden text-center py-16">
          <p className="text-slate-400 text-sm mb-3">No users found</p>
          <button onClick={() => setModal('new')} className="btn-primary">Add first user</button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div data-tour="users-table" className="hidden md:block card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/60">
                    {['Name', 'Email', 'Role', 'Created', ''].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map(u => {
                    const isSelf = u.id === currentUser?.id
                    return (
                      <tr key={u.id} className={`hover:bg-gray-50/60 transition-colors ${isSelf ? 'bg-[#06babe]/5' : ''} ${u.active === false ? 'opacity-50' : ''}`}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            {u.avatar ? (
                              <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-[#06babe]/20 flex-shrink-0" />
                            ) : (
                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0" style={{ background: 'linear-gradient(135deg, #06babe, #207290)' }}>
                                {(u.name || u.email)[0].toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-gray-900">{u.name || '—'}</p>
                              {isSelf && <p className="text-xs text-[#057a7e]">You</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-gray-600">{u.email}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${ROLE_BADGE_CLASS[u.role] || ROLE_BADGE_CLASS.staff}`}>
                            {(() => { const Icon = ROLE_ICONS[u.role] || User; return <Icon size={10} /> })()}
                            {roleLabel(u.role)}
                          </span>
                          {u.active === false && <span className="ml-2 text-xs font-medium text-slate-500">Switched off</span>}
                        </td>
                        <td className="px-5 py-3 text-gray-400 text-xs">{formatDate(u.created_at)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2 justify-end">
                            <button onClick={() => setModal(u)} className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors" title="Edit">
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(u.id, u.name || u.email)}
                              disabled={isSelf}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              title={isSelf ? "Can't delete yourself" : 'Delete user'}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-2.5">
            {users.map(u => (
              <UserCard
                key={u.id}
                u={u}
                isSelf={u.id === currentUser?.id}
                formatDate={formatDate}
                onEdit={setModal}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </>
      )}

      <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl">
        <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
          <span className="font-semibold">Leadership</span> uses the Leadership Portal only.{' '}
          <span className="font-semibold">Sales Reps</span> use the sales rep app only (their own leads, doctors, cases and sales); set each rep's account number series by editing them.{' '}
          <span className="font-semibold">Staff</span> use the CRM only: Leads, Clients, Cases, and Pipeline, scoped to their own records.{' '}
          <span className="font-semibold">Admins</span> see everything: the Leadership Portal, the sales rep app and the whole CRM, with Reports, Automations, and this Users page.
        </p>
      </div>

      <TrainingProgressSection />

      {modal && (
        <UserModal
          userData={modal === 'new' ? null : modal}
          isSelf={modal !== 'new' && modal?.id === currentUser?.id}
          onClose={() => setModal(null)}
          onSave={() => { setModal(null); fetchUsers() }}
          onChanged={fetchUsers}
        />
      )}
    </div>
  )
}
