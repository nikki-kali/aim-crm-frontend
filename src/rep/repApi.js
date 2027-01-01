// The sales rep app's calls to the backend (/api/rep, plus the existing lead
// notes/history and feedback endpoints).
import api from '../lib/api'
import { viewingRep } from './viewingRep'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function qs(params = {}) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

// An address under /api/rep. An admin says which rep's data it is about.
const rep = (path, params) => `/api/rep${path}${qs({ ...params, rep_id: viewingRep()?.id })}`

// Fetches a file with the sign-in token in the header (never in the URL) and
// saves it.
async function downloadFile(path, fallbackName) {
  const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${api.getToken()}` } })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Download failed')
  }
  const name = (res.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1] || fallbackName
  saveBlob(await res.blob(), name)
}

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const repApi = {
  home: () => api.get(rep('/home')),
  leads: (params) => api.get(rep(`/leads`, params)),
  lead: (id) => api.get(rep(`/leads/${id}`)),
  createLead: (body) => api.post(rep('/leads'), body),
  setLeadStatus: (id, status) => api.put(rep(`/leads/${id}/status`), { status }),
  leadActivities: (id) => api.get(`/api/leads/${id}/activities`),
  addLeadNote: (id, text) => api.post(`/api/leads/${id}/notes`, { text }),
  doctors: () => api.get(rep('/doctors')),
  doctorCases: (id) => api.get(rep(`/doctors/${id}/cases`)),
  sales: (from, to) => api.get(rep(`/sales`, { from, to })),
  billing: (clientId, from, to) => api.get(rep(`/doctors/${clientId}/billing`, { from, to })),
  requestInvoiceCopy: (body) => api.post(rep('/invoice-requests'), body),
  report: (kind, params) => api.get(rep(`/reports/${kind}`, params)),
  reportCsvUrl: (kind, params) => rep(`/reports/${kind}`, { ...params, format: 'csv' }),
  downloadReportCsv: (kind, params) => downloadFile(repApi.reportCsvUrl(kind, params), `${kind}.csv`),
  sendFeedback: (body) => api.post('/api/feedback', body),
}

export default repApi
