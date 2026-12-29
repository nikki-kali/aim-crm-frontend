import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Phone, Mail, PauseCircle, Download, Send } from 'lucide-react'
import repApi, { saveBlob } from '../repApi'
import useLoad from '../useLoad'
import { useToast } from '../../components/Toast'
import DateRangePicker, { presetRange } from '../DateRangePicker'
import { Card, Loading, ErrorBox, inputClass, money, SecondaryButton, PrimaryButton } from '../ui'

const STEPS = ['Case Received', 'In Production', 'Ready to Ship', 'Shipped']

function CaseSteps({ step }) {
  const reached = step === 'Closed' ? STEPS.length - 1 : STEPS.indexOf(step)
  if (reached < 0) return <span className="text-xs r-soft">{step || 'Unknown'}</span>
  return (
    <div>
      <div className="flex gap-1">{STEPS.map((s, i) => <span key={s} className={`r-step ${i <= reached ? 'on' : ''}`} />)}</div>
      <p className="text-xs r-soft mt-1">{step}</p>
    </div>
  )
}

function csvOf(rows) {
  const f = (v) => { const t = v === null || v === undefined ? '' : String(v); return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  const lines = [['Billed on', 'Case number', 'Patient', 'Amount'].join(',')]
  for (const r of rows) lines.push([r.invoice_date, r.evident_case_number, r.patient, r.amount].map(f).join(','))
  return lines.join('\r\n') + '\r\n'
}

export default function DoctorDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const doctors = useLoad(() => repApi.doctors())
  const cases = useLoad(() => repApi.doctorCases(id), [id])
  const doctor = (doctors.data || []).find((d) => d.id === id)

  const [range, setRange] = useState(presetRange('thisMonth'))
  const billing = useLoad(() => repApi.billing(id, range.from, range.to), [id, range.from, range.to])
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function requestCopy() {
    setSending(true)
    try {
      await repApi.requestInvoiceCopy({ client_id: id, from: range.from, to: range.to, note })
      setSent(true)
      setNote('')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSending(false)
    }
  }

  async function pdf() {
    try {
      const { downloadBillingSummaryPdf } = await import('../RepPDF')
      await downloadBillingSummaryPdf(billing.data)
    } catch (err) { toast(err.message, 'error') }
  }

  function csv() {
    const b = billing.data
    saveBlob(new Blob([csvOf(b.rows)], { type: 'text/csv' }), `billing-summary-${b.doctor.evident_customer_code || 'doctor'}-${b.from}-to-${b.to}.csv`)
  }

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="r-back"><ChevronLeft size={18} /> Back</button>
      {doctors.loading && <Loading />}
      <ErrorBox error={doctors.error} onRetry={doctors.reload} />
      {doctors.data && !doctor && <ErrorBox error={{ message: 'This doctor is not on your list.' }} />}
      {doctor && (
        <>
          <Card>
            <h1 className="r-title">{doctor.doctor_name}</h1>
            <p className="text-sm r-soft">{[doctor.clinic_name, doctor.brand].filter(Boolean).join(' · ')}</p>
            {doctor.evident_customer_code && <p className="text-sm mt-1">Account <span className="font-semibold r-link">{doctor.evident_customer_code}</span></p>}
            <div className="mt-2 space-y-1.5 text-sm">
              {doctor.phone && <a href={`tel:${doctor.phone}`} className="flex items-center gap-2 r-link"><Phone size={16} /> {doctor.phone}</a>}
              {doctor.email && <a href={`mailto:${doctor.email}`} className="flex items-center gap-2 r-link break-all"><Mail size={16} /> {doctor.email}</a>}
            </div>
          </Card>

          <Card>
            <p className="r-label mb-2">Cases</p>
            {cases.loading && <Loading />}
            <ErrorBox error={cases.error} onRetry={cases.reload} />
            {cases.data && cases.data.length === 0 && <p className="text-sm r-soft">No cases yet.</p>}
            <div className="r-list">
              {(cases.data || []).map((c) => (
                <div key={c.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold r-ink">#{c.evident_case_number || '—'} <span className="font-normal r-soft">{c.patient}</span></p>
                    <p className="text-sm r-ink">{money(c.value)}</p>
                  </div>
                  <p className="text-xs r-soft mb-1.5">{[c.product, c.booked_on && `booked ${c.booked_on}`, c.ship_date && `ships ${c.ship_date}`].filter(Boolean).join(' · ')}</p>
                  {c.on_hold && <p className="flex items-center gap-1 text-xs font-semibold r-amber mb-1"><PauseCircle size={14} /> On hold</p>}
                  <CaseSteps step={c.step} />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="r-label">Billing summary (not an invoice)</p>
            <DateRangePicker value={range} onChange={(r) => { setRange(r); setSent(false) }} />
            {billing.loading && <Loading />}
            <ErrorBox error={billing.error} onRetry={billing.reload} />
            {billing.data && (
              <>
                {billing.data.rows.length === 0 ? (
                  <p className="text-sm r-soft">Nothing billed in these dates.</p>
                ) : (
                  <div className="text-sm r-list">
                    {billing.data.rows.map((r, i) => (
                      <div key={i} className="flex justify-between py-1.5">
                        <span className="r-soft">{r.invoice_date} · #{r.evident_case_number} {r.patient}</span>
                        <span className="r-ink">{money(r.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 font-bold r-link"><span>Total</span><span>{money(billing.data.total)}</span></div>
                  </div>
                )}
                <div className="flex gap-2">
                  <SecondaryButton onClick={pdf} className="flex-1 flex items-center justify-center gap-1"><Download size={16} /> PDF</SecondaryButton>
                  <SecondaryButton onClick={csv} className="flex-1 flex items-center justify-center gap-1"><Download size={16} /> CSV</SecondaryButton>
                </div>
              </>
            )}
          </Card>

          <Card className="space-y-3">
            <p className="r-label">Request invoice copy</p>
            <p className="text-sm r-soft">Asks the office to send {doctor.doctor_name} the official invoices from Evident for {range.from} to {range.to}.</p>
            {sent ? (
              <p className="r-note tone-green">Sent to the office. They'll send the official invoices from Evident.</p>
            ) : (
              <>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Note for the office (optional)" className={inputClass} />
                <PrimaryButton onClick={requestCopy} disabled={sending} className="flex items-center justify-center gap-2"><Send size={16} /> {sending ? 'Sending…' : 'Request invoice copy'}</PrimaryButton>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
