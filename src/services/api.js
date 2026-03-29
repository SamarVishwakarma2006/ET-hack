/**
 * Axios API service layer — all backend calls go through here.
 * Base URL reads from Vite env (VITE_API_URL) with fallback to localhost.
 */
import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// ── Anomalies ──────────────────────────────────────────────────────────────

export const fetchAnomalies = (params = {}) =>
  api.get('/anomalies', { params }).then(r => r.data)

export const fetchAnomaly = (id) =>
  api.get(`/anomalies/${id}`).then(r => r.data)

// ── Actions ────────────────────────────────────────────────────────────────

export const fetchActions = (params = {}) =>
  api.get('/actions', { params }).then(r => r.data)

export const fetchApprovalQueue = () =>
  api.get('/approval-queue').then(r => r.data)

export const approveAction = (id, notes = '') =>
  api.post(`/approve/${id}`, { notes }).then(r => r.data)

export const rejectAction = (id, notes = '') =>
  api.post(`/reject/${id}`, { notes }).then(r => r.data)

// ── Metrics ────────────────────────────────────────────────────────────────

export const fetchMetrics = () =>
  api.get('/metrics').then(r => r.data)

// ── Upload & Scan ──────────────────────────────────────────────────────────

export const uploadFiles = (files) => {
  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)
}

export const triggerScan = () =>
  api.post('/scan').then(r => r.data)

// ── Reset (demo helper) ────────────────────────────────────────────────────

export const resetDatabase = () =>
  api.delete('/reset').then(r => r.data)

// ── Health ─────────────────────────────────────────────────────────────────

export const checkHealth = () =>
  api.get('/health').then(r => r.data)

export default api
