import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Download, LogOut, Bug, Lightbulb, MessageSquare } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../components/Toast'
import DateRangePicker, { presetRange } from '../DateRangePicker'
import { Card, Field, inputClass, PrimaryButton, SecondaryButton } from '../ui'
import { STATUSES } from './Leads'
import { VIEW_PATHS, viewsFor } from '../../leadership/access'
import { viewingRep } from '../viewingRep'
import { saveView } from '../../leadership/device'

const KINDS = [
  ['leads', 'Leads'],
  ['cases', 'Doctors & cases'],
  ['sales', 'Sales'],
]
const STEPS = ['Case Received', 'In Production', 'Ready to Ship', 'Shipped']
const FEEDBACK_TYPES = [
  ['bug', 'Bug', Bug],
  ['feature', 'Idea', Lightbulb],
  ['general', 'Other', MessageSquare],
]

function Reports() {
  const toast = useToast()
  const { user } = useAuth()
  const [kind, setKind] = useState('leads')
  const [range, setRange] = useState(presetRange('thisMonth'))
  const [filters, setFilters] = useState({ status: '', brand: '', doctor_id: '', step: '' })
  const [busy, setBusy] = useState('')
  const doctors = useLoad(() => (kind === 'cases' ? repApi.doctors() : Promise.resolve([])), [kind])
  const setF = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))

  const params = () => ({
    from: range.from,
    to: range.to,
    ...(kind === 'leads' ? { status: filters.status, brand: filters.brand } : {}),
    ...(kind === 'cases' ? { doctor_id: filters.doctor_id, step: filters.step } : {}),
  })

  async function download(format) {
    setBusy(format)
    try {
      if (format === 'csv') await repApi.downloadReportCsv(kind, params())
      else {
        const data = await repApi.report(kind, params())
        const { downloadReportPdf } = await import('../RepPDF')
        await downloadReportPdf(kind, data, viewingRep()?.name || user?.name)
      }
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <Card className="space-y-3">
      <p className="r-label">Reports</p>
      <div className="grid grid-cols-3 gap-2">
        {KINDS.map(([k, label]) => (
          <button key={k} onClick={() => setKind(k)} className={`r-seg ${kind === k ? 'on' : ''}`}>{label}</button>
        ))}
      </div>
      <DateRangePicker value={range} onChange={setRange} />
      <p className="text-xs r-soft">{kind === 'leads' ? 'Leads added in these dates.' : kind === 'cases' ? 'Cases booked in these dates.' : 'Booked and billed per doctor, from the CRM.'}</p>
      {kind === 'leads' && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Status">
            <select value={filters.status} onChange={setF('status')} className={inputClass}>
              <option value="">All</option>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Brand">
            <select value={filters.brand} onChange={setF('brand')} className={inputClass}>
              <option value="">Both</option>
              <option>Aim Dental</option>
              <option>Kings Highway</option>
            </select>
          </Field>
        </div>
      )}
      {kind === 'cases' && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Doctor">
            <select value={filters.doctor_id} onChange={setF('doctor_id')} className={inputClass}>
              <option value="">All my doctors</option>
              {(doctors.data || []).map((d) => <option key={d.id} value={d.id}>{d.doctor_name}</option>)}
            </select>
          </Field>
          <Field label="Step">
            <select value={filters.step} onChange={setF('step')} className={inputClass}>
              <option value="">Any</option>
              {STEPS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        </div>
      )}
      <div className="flex gap-2">
        <SecondaryButton disabled={!!busy} onClick={() => download('pdf')} className="flex-1 flex items-center justify-center gap-1"><Download size={16} /> {busy === 'pdf' ? 'Making…' : 'PDF'}</SecondaryButton>
        <SecondaryButton disabled={!!busy} onClick={() => download('csv')} className="flex-1 flex items-center justify-center gap-1"><Download size={16} /> {busy === 'csv' ? 'Getting…' : 'CSV'}</SecondaryButton>
      </div>
    </Card>
  )
}

function Feedback() {
  const toast = useToast()
  const [type, setType] = useState('bug')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  async function send(e) {
    e.preventDefault()
    setSending(true)
    try {
      await repApi.sendFeedback({ type, subject: subject.trim(), message: message.trim() })
      setSubject('')
      setMessage('')
      toast('Thanks! Your feedback was sent.')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <Card>
      <p className="r-label mb-3">Send feedback about the app</p>
      <form onSubmit={send} className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {FEEDBACK_TYPES.map(([k, label, Icon]) => (
            <button type="button" key={k} onClick={() => setType(k)} className={`flex items-center justify-center gap-1 r-seg ${type === k ? 'on' : ''}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
        <Field label="Subject" required><input value={subject} onChange={(e) => setSubject(e.target.value)} required className={inputClass} /></Field>
        <Field label="Message" required><textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={4} className={inputClass} /></Field>
        <PrimaryButton type="submit" disabled={sending || !subject.trim() || !message.trim()}>{sending ? 'Sending…' : 'Send feedback'}</PrimaryButton>
      </form>
    </Card>
  )
}

export default function More() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const others = viewsFor(user).filter((v) => v !== 'rep')
  return (
    <div className="space-y-4">
      <Reports />
      <Feedback />
      {others.length > 0 && (
        <Card>
          <p className="r-label">Change view</p>
          {others.map((v) => (
            <button key={v} onClick={() => { saveView(v); navigate(VIEW_PATHS[v]) }} className="mt-1 flex w-full min-h-[44px] items-center gap-2 text-sm font-semibold"><ArrowLeftRight size={16} /> {{ lead: 'Leadership', crm: 'CRM' }[v]}</button>
          ))}
        </Card>
      )}
      <Card>
        <p className="text-sm r-soft">Signed in as <span className="font-semibold">{user?.name || user?.email}</span></p>
        <button onClick={() => { signOut(); navigate('/login') }} className="mt-3 flex items-center gap-2 text-sm font-semibold r-red"><LogOut size={16} /> Sign out</button>
      </Card>
    </div>
  )
}
