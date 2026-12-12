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
  if (reached < 0) return <span className="text-xs text-slate-500">{step || 'Unknown'}</span>
  return (
    <div>
      <div className="flex gap-1">{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= reached ? 'bg-[#06babe]' : 'bg-slate-200'}`} />)}</div>
      <p className="text-xs text-slate-600 mt-1">{step}</p>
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
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm font-semibold text-[#207290]"><ChevronLeft size={18} /> Back</button>
      {doctors.loading && <Loading />}
      <ErrorBox error={doctors.error} onRetry={doctors.reload} />
      {doctors.data && !doctor && <ErrorBox error={{ message: 'This doctor is not on your list.' }} />}
      {doctor && (
        <>
          <Card>
            <h1 className="text-lg font-bold text-slate-800">{doctor.doctor_name}</h1>
            <p className="text-sm text-slate-500">{[doctor.clinic_name, doctor.brand].filter(Boolean).join(' · ')}</p>
            {doctor.evident_customer_code && <p className="text-sm mt-1">Account <span className="font-mono font-semibold text-[#207290]">{doctor.evident_customer_code}</span></p>}
            <div className="mt-2 space-y-1.5 text-sm">
              {doctor.phone && <a href={`tel:${doctor.phone}`} className="flex items-center gap-2 text-[#207290]"><Phone size={16} /> {doctor.phone}</a>}
              {doctor.email && <a href={`mailto:${doctor.email}`} className="flex items-center gap-2 text-[#207290] break-all"><Mail size={16} /> {doctor.email}</a>}
            </div>
          </Card>

          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Cases</p>
            {cases.loading && <Loading />}
            <ErrorBox error={cases.error} onRetry={cases.reload} />
            {cases.data && cases.data.length === 0 && <p className="text-sm text-slate-500">No cases yet.</p>}
            <div className="divide-y divide-slate-100">
              {(cases.data || []).map((c) => (
                <div key={c.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800">#{c.evident_case_number || '—'} <span className="font-normal text-slate-500">{c.patient}</span></p>
                    <p className="text-sm text-slate-700">{money(c.value)}</p>
                  </div>
                  <p className="text-xs text-slate-500 mb-1.5">{[c.product, c.booked_on && `booked ${c.booked_on}`, c.ship_date && `ships ${c.ship_date}`].filter(Boolean).join(' · ')}</p>
                  {c.on_hold && <p className="flex items-center gap-1 text-xs font-semibold text-amber-700 mb-1"><PauseCircle size={14} /> On hold</p>}
                  <CaseSteps step={c.step} />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Billing summary (not an invoice)</p>
            <DateRangePicker value={range} onChange={(r) => { setRange(r); setSent(false) }} />
            {billing.loading && <Loading />}
            <ErrorBox error={billing.error} onRetry={billing.reload} />
            {billing.data && (
              <>
                {billing.data.rows.length === 0 ? (
                  <p className="text-sm text-slate-500">Nothing billed in these dates.</p>
                ) : (
                  <div className="text-sm divide-y divide-slate-100">
                    {billing.data.rows.map((r, i) => (
                      <div key={i} className="flex justify-between py-1.5">
                        <span className="text-slate-600">{r.invoice_date} · #{r.evident_case_number} {r.patient}</span>
                        <span className="text-slate-800">{money(r.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 font-bold text-[#207290]"><span>Total</span><span>{money(billing.data.total)}</span></div>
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
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Request invoice copy</p>
            <p className="text-sm text-slate-600">Asks the office to send {doctor.doctor_name} the official invoices from Evident for {range.from} to {range.to}.</p>
            {sent ? (
              <p className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3">Sent to the office. They'll send the official invoices from Evident.</p>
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
