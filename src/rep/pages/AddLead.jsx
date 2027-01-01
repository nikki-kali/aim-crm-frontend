import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import repApi from '../repApi'
import { viewingRep } from '../viewingRep'
import { useAuth } from '../../hooks/useAuth'
import { Card, Field, inputClass, PrimaryButton, ErrorBox } from '../ui'

const EMPTY = { doctor_name: '', clinic_name: '', phone: '', email: '', address: '', brand: 'Aim Dental', notes: '' }

// What the rep has typed is kept on the phone until the lead is saved, so a
// sign-in that runs out mid-form doesn't lose it. The draft belongs to the rep
// who typed it (another account on the same phone never sees it), is dropped
// after a day, and is cleared on sign-out.
export const DRAFT_PREFIX = 'rep_add_lead_draft:'
const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000
function loadDraft(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (!saved || Date.now() - (saved.savedAt || 0) > DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(key)
      return EMPTY
    }
    return { ...EMPTY, ...saved.form }
  } catch { return EMPTY }
}
function saveDraft(key, form) {
  try { localStorage.setItem(key, JSON.stringify({ form, savedAt: Date.now() })) } catch {}
}
function clearDraft(key) {
  try { localStorage.removeItem(key) } catch {}
}

export default function AddLead() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const draftKey = DRAFT_PREFIX + (viewingRep()?.id || user?.id || 'unknown')
  const [form, setForm] = useState(() => loadDraft(draftKey))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(null)
  const set = (k) => (e) => setForm((f) => { const next = { ...f, [k]: e.target.value }; saveDraft(draftKey, next); return next })

  async function submit(e) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const lead = await repApi.createLead(form)
      clearDraft(draftKey)
      setSaved(lead)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <Card className="text-center space-y-3">
        <p className="text-sm r-soft">Lead saved</p>
        <p className="r-title">{saved.doctor_name}</p>
        {saved.evident_customer_code ? (
          <>
            <p className="text-sm r-soft">Account number</p>
            <p className="text-4xl font-bold tracking-tight r-link">{saved.evident_customer_code}</p>
            <p className="text-xs r-soft">The office has been emailed to set up the account in Evident.</p>
          </>
        ) : (
          <p className="text-sm r-soft">The office has been emailed. The account number will be added once your number series is set up.</p>
        )}
        <div className="flex gap-2 pt-2">
          <button onClick={() => { clearDraft(draftKey); setForm(EMPTY); setSaved(null) }} className="flex-1 r-btn2">Add another</button>
          <Link to={`/rep/leads/${saved.id}`} className="flex-1 r-btn flex items-center justify-center">Open lead</Link>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="r-back"><ChevronLeft size={18} /> Back</button>
      <h1 className="r-title">Add a lead</h1>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Doctor" required><input value={form.doctor_name} onChange={set('doctor_name')} required className={inputClass} placeholder="Dr. Jane Smith" /></Field>
        <Field label="Practice"><input value={form.clinic_name} onChange={set('clinic_name')} className={inputClass} /></Field>
        <Field label="Phone"><input type="tel" value={form.phone} onChange={set('phone')} className={inputClass} /></Field>
        <Field label="Email"><input type="email" value={form.email} onChange={set('email')} className={inputClass} /></Field>
        <Field label="Address"><input value={form.address} onChange={set('address')} className={inputClass} /></Field>
        <Field label="Brand" required>
          <div className="grid grid-cols-2 gap-2">
            {['Aim Dental', 'Kings Highway'].map((b) => (
              <button
                type="button"
                key={b}
                onClick={() => setForm((f) => ({ ...f, brand: b }))}
                className={`r-seg ${form.brand === b ? 'on' : ''}`}
              >
                {b}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Notes"><textarea value={form.notes} onChange={set('notes')} rows={3} className={inputClass} /></Field>
        <ErrorBox error={error} />
        <PrimaryButton type="submit" disabled={saving || !form.doctor_name.trim()}>{saving ? 'Saving…' : 'Save lead'}</PrimaryButton>
      </form>
    </div>
  )
}
