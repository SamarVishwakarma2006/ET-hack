import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { Search, Eye, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import useStore from '../store/useStore'

const PAGE_SIZE = 8

const TYPE_LABELS = {
  duplicate_payment: 'Duplicate',
  unused_subscription: 'Unused Sub',
  idle_cloud_resource: 'Idle Cloud',
  sla_breach: 'SLA Breach',
  fraud_detected: 'Fraud',
  churn_risk: 'Churn Risk',
  cloud_anomaly: 'Cloud Anomaly',
  vendor_anomaly: 'Vendor Anomaly',
}

const TYPE_BADGE = {
  duplicate_payment: 'badge-danger',
  unused_subscription: 'badge-warning',
  idle_cloud_resource: 'badge-orange',
  sla_breach: 'badge-orange',
  fraud_detected: 'badge-danger',
  churn_risk: 'badge-warning',
  cloud_anomaly: 'badge-purple',
  vendor_anomaly: 'badge-primary',
}

export default function Anomalies() {
  const { anomalies, isOnline } = useStore()
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('All')
  const [type, setType] = useState('All')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)

  const filtered = anomalies.filter(a => {
    const matchSeverity = severity === 'All' || a.severity === severity
    const matchType = type === 'All' || a.type === type
    const matchSearch = !search ||
      a.vendor.toLowerCase().includes(search.toLowerCase()) ||
      a.type.toLowerCase().includes(search.toLowerCase())
    return matchSeverity && matchType && matchSearch
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (selected) {
    return <AnomalyDetail anomaly={selected} onBack={() => setSelected(null)} />
  }

  return (
    <div className="main-content">
      <TopBar title="Detected Financial Anomalies" />
      <div className="page-content fade-in">

        {!isOnline && (
          <div className="card mb-4" style={{ background: 'var(--warning-bg)', border: '1px solid #fde68a' }}>
            <div style={{ fontSize: 13, color: 'var(--warning)', fontWeight: 600 }}>
              ⚠️ Backend offline — showing {anomalies.length > 0 ? 'cached' : 'no'} data. Start the FastAPI server to enable live detection.
            </div>
          </div>
        )}

        {/* Severity summary */}
        {anomalies.length > 0 && (
          <div className="grid-3 mb-4">
            {[
              { label: 'High Severity', key: 'HIGH', color: 'var(--danger)', badge: 'badge-danger' },
              { label: 'Medium Severity', key: 'MEDIUM', color: 'var(--warning)', badge: 'badge-warning' },
              { label: 'Low Severity', key: 'LOW', color: 'var(--primary)', badge: 'badge-primary' },
            ].map(({ label, key, color, badge }) => (
              <div key={key} className="card-sm flex items-center gap-3" style={{ cursor: 'pointer' }}
                onClick={() => { setSeverity(severity === key ? 'All' : key); setPage(1) }}>
                <div style={{ fontSize: 22, fontWeight: 800, color }}>{anomalies.filter(a => a.severity === key).length}</div>
                <div>
                  <span className={`badge ${badge}`}>{label}</span>
                  <div className="text-sm text-muted mt-1">Click to filter</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
          <select className="form-select" style={{ width: 160 }} value={severity}
            onChange={e => { setSeverity(e.target.value); setPage(1) }} id="severity-filter">
            <option value="All">Severity: All</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select className="form-select" style={{ width: 185 }} value={type}
            onChange={e => { setType(e.target.value); setPage(1) }} id="type-filter">
            <option value="All">Type: All</option>
            {Object.entries(TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <div className="search-wrapper ml-auto" style={{ width: 240 }}>
            <Search className="search-icon" size={14} />
            <input className="form-input" placeholder="Search anomalies…" value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }} id="anomaly-search" />
          </div>
        </div>

        {/* Table */}
        <div className="table-wrapper mb-3">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Vendor</th>
                <th>Amount (₹)</th>
                <th>Severity</th>
                <th>Confidence</th>
                <th>AI Explanation</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 0' }}>
                    {anomalies.length === 0 ? 'No anomalies yet. Upload data and run a scan.' : 'No anomalies match your filters.'}
                  </td>
                </tr>
              ) : paginated.map(a => (
                <tr key={a.anomaly_id}>
                  <td>
                    <span className={`badge ${TYPE_BADGE[a.type] || 'badge-primary'}`}>
                      {a.type === 'duplicate_payment' && <AlertTriangle size={10} />}
                      {TYPE_LABELS[a.type] || a.type}
                    </span>
                  </td>
                  <td style={{ fontWeight: 500 }}>{a.vendor}</td>
                  <td style={{ fontWeight: 600 }}>₹{a.affected_amount_inr?.toLocaleString('en-IN')}</td>
                  <td>
                    <span className={`badge ${a.severity === 'HIGH' ? 'badge-danger' : a.severity === 'MEDIUM' ? 'badge-warning' : 'badge-primary'}`}>
                      {a.severity}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600, color: a.confidence > 0.8 ? 'var(--danger)' : a.confidence > 0.6 ? 'var(--warning)' : 'var(--primary)' }}>
                      {(a.confidence * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: 260, fontSize: 12.5 }}>
                    {a.llm_explanation
                      ? a.llm_explanation.slice(0, 90) + (a.llm_explanation.length > 90 ? '…' : '')
                      : '—'}
                  </td>
                  <td>
                    <button className="btn btn-primary btn-sm" id={`review-btn-${a.anomaly_id}`}
                      onClick={() => setSelected(a)}>
                      <Eye size={13} /> Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">
            {filtered.length > 0 ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length}` : '0 results'}
          </span>
          <div className="pagination">
            <button className="page-btn" id="page-prev" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} id={`page-${p}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" id="page-next" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function AnomalyDetail({ anomaly: a, onBack }) {
  const [localAction, setLocalAction] = useState(null)
  const { approveAction, rejectAction } = useStore()

  return (
    <div className="main-content">
      <TopBar title="Anomaly Detailed Investigation" />
      <div className="page-content fade-in">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--danger)', marginBottom: 4 }}>
                {TYPE_LABELS[a.type] || a.type} — ₹{a.affected_amount_inr?.toLocaleString('en-IN')}
              </h2>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>{a.vendor}</div>
            </div>
            <span style={{
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600,
              color: 'var(--danger)', background: '#fef2f2', padding: '5px 12px',
              borderRadius: 20, border: '1px solid #fecaca',
            }}>
              <span className="status-dot red" />
              Open Issue · {(a.confidence * 100).toFixed(0)}% confidence
            </span>
          </div>

          <div className="grid-2 gap-4 mb-4" style={{ gridTemplateColumns: '1fr 220px' }}>
            <div>
              <div className="insight-box mb-4">
                <div className="insight-box-header">💡 AI Explanation</div>
                <p>{a.llm_explanation || 'No explanation generated yet. Re-run the scan to generate AI insights.'}</p>
              </div>
              {a.evidence_records?.length > 0 && (
                <div>
                  <h3 style={{ fontWeight: 700, marginBottom: 10, fontSize: 15 }}>Evidence Records</h3>
                  <div style={{ background: 'var(--border-light)', borderRadius: 8, padding: 12, fontSize: 12, fontFamily: 'monospace', overflowX: 'auto' }}>
                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {JSON.stringify(a.evidence_records?.slice(0, 2), null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
            <div className="card-sm" style={{ alignSelf: 'start' }}>
              <h3 style={{ fontWeight: 700, marginBottom: 14, fontSize: 14 }}>Recommended Actions</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(a.recommended_actions || []).map((action, i) => (
                  <button key={i} className={`btn btn-sm w-full ${i === 0 ? 'btn-danger' : 'btn-outline'}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => setLocalAction(action)}
                    id={`rec-action-${i}`}>
                    {action}
                  </button>
                ))}
              </div>
              {localAction && (
                <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 12, fontWeight: 600 }}>
                  ✅ Selected: {localAction}
                </div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 12 }}>
                Detected: {new Date(a.detected_at).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <button className="btn btn-ghost btn-sm" id="back-btn" onClick={onBack}>
            ← Back to Anomalies
          </button>
        </div>
      </div>
    </div>
  )
}
