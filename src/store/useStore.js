/**
 * Zustand global store — single source of truth for all real-time data.
 * Polls backend every 3 seconds when AI is active.
 */
import { create } from 'zustand'
import {
  fetchAnomalies,
  fetchActions,
  fetchApprovalQueue,
  fetchMetrics,
  approveAction as apiApprove,
  rejectAction as apiReject,
  uploadFiles as apiUpload,
  triggerScan as apiScan,
  resetDatabase as apiReset,
  checkHealth,
} from '../services/api'

let _pollTimer = null

const useStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────
  anomalies: [],
  actions: [],
  approvalQueue: [],
  metrics: {
    total_savings_inr: 0,
    anomalies_detected: 0,
    actions_taken: 0,
    pending_approvals: 0,
    high_severity: 0,
    medium_severity: 0,
    low_severity: 0,
    recovered_inr: 0,
  },
  isLoading: false,
  isScanning: false,
  isOnline: false,
  lastUpdated: null,
  error: null,

  // ── Actions ────────────────────────────────────────────────────────────

  refreshAll: async () => {
    try {
      const [anomalies, actions, approvalQueue, metrics] = await Promise.all([
        fetchAnomalies(),
        fetchActions(),
        fetchApprovalQueue(),
        fetchMetrics(),
      ])
      set({
        anomalies,
        actions,
        approvalQueue,
        metrics,
        lastUpdated: new Date(),
        error: null,
        isOnline: true,
      })
    } catch (err) {
      set({ error: err.message, isOnline: false })
    }
  },

  checkBackendHealth: async () => {
    try {
      await checkHealth()
      set({ isOnline: true })
    } catch {
      set({ isOnline: false })
    }
  },

  uploadAndScan: async (files) => {
    set({ isScanning: true, error: null })
    try {
      const result = await apiUpload(files)
      await get().refreshAll()
      return result
    } catch (err) {
      set({ error: err.response?.data?.detail || err.message })
      throw err
    } finally {
      set({ isScanning: false })
    }
  },

  runScan: async () => {
    set({ isScanning: true, error: null })
    try {
      const result = await apiScan()
      await get().refreshAll()
      return result
    } catch (err) {
      set({ error: err.response?.data?.detail || err.message })
      throw err
    } finally {
      set({ isScanning: false })
    }
  },

  approveAction: async (id) => {
    try {
      await apiApprove(id)
      await get().refreshAll()
    } catch (err) {
      set({ error: err.message })
    }
  },

  rejectAction: async (id) => {
    try {
      await apiReject(id)
      await get().refreshAll()
    } catch (err) {
      set({ error: err.message })
    }
  },

  resetAll: async () => {
    try {
      await apiReset()
      await get().refreshAll()
    } catch (err) {
      set({ error: err.message })
    }
  },

  // ── Polling ────────────────────────────────────────────────────────────

  startPolling: (intervalMs = 3000) => {
    if (_pollTimer) return
    get().refreshAll()
    _pollTimer = setInterval(() => get().refreshAll(), intervalMs)
  },

  stopPolling: () => {
    if (_pollTimer) {
      clearInterval(_pollTimer)
      _pollTimer = null
    }
  },
}))

export default useStore
