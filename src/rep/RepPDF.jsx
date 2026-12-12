// PDFs for the sales rep app: a doctor's billing summary (never an invoice)
// and the downloadable reports.
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer'
import { saveBlob } from './repApi'

const s = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 9, padding: 32, color: '#1f2937' },
  header: { backgroundColor: '#207290', padding: 14, borderRadius: 6, marginBottom: 14 },
  title: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  sub: { color: '#d7f3f4', fontSize: 9, marginTop: 3 },
  row: { flexDirection: 'row', borderBottom: '1px solid #e5e7eb', paddingVertical: 4 },
  head: { flexDirection: 'row', backgroundColor: '#f1f5f9', paddingVertical: 5 },
  th: { flex: 1, fontSize: 7.5, fontWeight: 'bold', color: '#475569', paddingHorizontal: 3 },
  td: { flex: 1, fontSize: 8, paddingHorizontal: 3 },
  total: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, fontSize: 11, fontWeight: 'bold', color: '#207290' },
  note: { marginTop: 14, fontSize: 8, color: '#64748b' },
  footer: { position: 'absolute', bottom: 18, left: 32, right: 32, fontSize: 7, color: '#94a3b8', textAlign: 'center' },
})

const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const cell = (v) => (v === null || v === undefined ? '' : String(v))

function Table({ columns, rows }) {
  return (
    <View>
      <View style={s.head} fixed>{columns.map((c) => <Text key={c.key} style={s.th}>{c.label}</Text>)}</View>
      {rows.map((r, i) => (
        <View key={i} style={s.row} wrap={false}>{columns.map((c) => <Text key={c.key} style={s.td}>{cell(r[c.key])}</Text>)}</View>
      ))}
    </View>
  )
}

function Doc({ title, sub, children, landscape }) {
  return (
    <Document>
      <Page size="LETTER" orientation={landscape ? 'landscape' : 'portrait'} style={s.page}>
        <View style={s.header}><Text style={s.title}>{title}</Text><Text style={s.sub}>{sub}</Text></View>
        {children}
        <Text style={s.footer} fixed render={({ pageNumber, totalPages }) => `Aim Dental Laboratory · page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

export async function downloadBillingSummaryPdf(data) {
  const { doctor, from, to, rows, total, label } = data
  const columns = [
    { key: 'invoice_date', label: 'Billed on' },
    { key: 'evident_case_number', label: 'Case number' },
    { key: 'patient', label: 'Patient' },
    { key: 'amount_text', label: 'Amount' },
  ]
  const doc = (
    <Doc title={label} sub={`${doctor.doctor_name}${doctor.evident_customer_code ? ` (${doctor.evident_customer_code})` : ''} · ${from} to ${to}`}>
      <Table columns={columns} rows={rows.map((r) => ({ ...r, amount_text: money(r.amount) }))} />
      <View style={s.total}><Text>Total {money(total)}</Text></View>
      <Text style={s.note}>This is a summary of what was billed, not an invoice. Official invoices come from the office.</Text>
    </Doc>
  )
  saveBlob(await pdf(doc).toBlob(), `billing-summary-${(doctor.evident_customer_code || doctor.doctor_name).replace(/[^\w-]+/g, '_')}-${from}-to-${to}.pdf`)
}

const TITLES = { leads: 'Leads', cases: 'Cases', sales: 'Sales by doctor' }
const MONEY_KEYS = new Set(['value', 'billed_value', 'booked', 'billed'])

export async function downloadReportPdf(kind, data, repName) {
  const rows = data.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, MONEY_KEYS.has(k) ? money(v) : v])))
  const doc = (
    <Doc title={TITLES[kind] || kind} sub={`${repName ? `${repName} · ` : ''}${data.from} to ${data.to} · ${data.rows.length} rows`} landscape={data.columns.length > 5}>
      <Table columns={data.columns} rows={rows} />
    </Doc>
  )
  saveBlob(await pdf(doc).toBlob(), `${kind}-${data.from}-to-${data.to}.pdf`)
}
