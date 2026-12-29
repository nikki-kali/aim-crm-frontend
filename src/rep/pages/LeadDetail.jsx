import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Phone, Mail, MapPin } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { useToast } from '../../components/Toast'
import { Card, Loading, ErrorBox, StatusPill, inputClass, PrimaryButton } from '../ui'
import { STATUSES } from './Leads'

export default function LeadDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const lead = useLoad(() => repApi.lead(id), [id])
  const notes = useLoad(() => repApi.leadActivities(id), [id])
  const [pending, setPending] = useState(null) // status waiting for confirmation (Won)
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)

  const l = lead.data
  const locked = Boolean(l?.won_confirmed_at)

  async function changeStatus(status) {
    if (status === l.status) return
    if (status === 'Won' && pending !== 'Won') { setPending('Won'); return }
    setSaving(true)
    try {
      const hadCode = l.evident_customer_code
      const updated = await repApi.setLeadStatus(id, status)
      setPending(null)
      lead.reload()
      notes.reload()
      if (!hadCode && updated.evident_customer_code) toast(`Account number ${updated.evident_customer_code} assigned. The office has been emailed.`)
      else toast(`Status: ${updated.display_status}`)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function addNote(e) {
    e.preventDefault()
    if (!note.trim()) return
    setSavingNote(true)
    try {
      await repApi.addLeadNote(id, note.trim())
      setNote('')
      notes.reload()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSavingNote(false)
    }
  }

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="r-back"><ChevronLeft size={18} /> Back</button>
      {lead.loading && <Loading />}
      <ErrorBox error={lead.error} onRetry={lead.reload} />
      {l && (
        <>
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="r-title">{l.doctor_name}</h1>
                {l.clinic_name && <p className="text-sm r-soft">{l.clinic_name}</p>}
                <p className="text-xs r-soft mt-0.5">{l.brand}</p>
              </div>
              <StatusPill status={l.status} display={l.display_status} />
            </div>
            <p className="mt-3 text-sm">
              <span className="r-soft">Account number: </span>
              {l.evident_customer_code
                ? <span className="font-semibold r-link">{l.evident_customer_code}</span>
                : <span className="r-soft">not yet (added when the lead moves past Lead)</span>}
            </p>
            <div className="mt-3 space-y-2 text-sm">
              {l.phone && <a href={`tel:${l.phone}`} className="flex items-center gap-2 r-link"><Phone size={16} /> {l.phone}</a>}
              {l.email && <a href={`mailto:${l.email}`} className="flex items-center gap-2 r-link break-all"><Mail size={16} /> {l.email}</a>}
              {l.address && (
                <a href={`https://maps.google.com/?q=${encodeURIComponent(l.address)}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 r-link">
                  <MapPin size={16} /> {l.address}
                </a>
              )}
            </div>
          </Card>

          <Card>
            <p className="r-label mb-2">Status</p>
            {locked ? (
              <p className="text-sm r-soft">
                Their first case is booked, so this lead is Won.{' '}
                {l.converted_to_client_id && <Link to={`/rep/doctors/${l.converted_to_client_id}`} className="r-link font-semibold">See the doctor</Link>}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      disabled={saving}
                      onClick={() => changeStatus(s)}
                      className={`r-seg ${l.status === s ? 'on' : pending === s ? 'ask' : ''}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {pending === 'Won' && (
                  <div className="mt-3 r-note tone-amber">
                    It counts once the first case books in Evident. Until then it shows as "Won – waiting for first case".
                    <div className="flex gap-2 mt-2">
                      <button disabled={saving} onClick={() => changeStatus('Won')} className="r-btn px-4">Mark Won</button>
                      <button onClick={() => setPending(null)} className="r-btn2 px-4">Cancel</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>

          <Card>
            <p className="r-label mb-2">Notes</p>
            <form onSubmit={addNote} className="space-y-2">
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Add a note" className={inputClass} />
              <PrimaryButton type="submit" disabled={savingNote || !note.trim()}>{savingNote ? 'Saving…' : 'Save note'}</PrimaryButton>
            </form>
            {l.notes && <p className="mt-3 text-sm r-soft whitespace-pre-wrap border-l-2 border-[color:var(--r-line)] pl-3">{l.notes}</p>}
            <div className="mt-3 space-y-3">
              {notes.loading && <Loading />}
              {(notes.data || []).map((a) => (
                <div key={a.id} className="text-sm">
                  <p className="r-ink whitespace-pre-wrap">{a.description}</p>
                  <p className="text-xs r-soft">{new Date(a.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}{a.created_by_name ? ` · ${a.created_by_name}` : ''}</p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
