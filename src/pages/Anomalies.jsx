import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { Search, Eye, ChevronLeft, ChevronRight, AlertTriangle, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const allAnomalies = [
  {
    id: 1,
    type: 'Duplicate',
    typeClass: 'badge-danger',
    vendor: 'Amazon',
    vendorLogo: '🛒',
    amount: '₹1,500.00',
    explanation: 'Identical transaction detected within 5 minutes of previous purchase.',
    severity: 'High',
  },
  {
    id: 2,
    type: 'Overcharge',
    typeClass: 'badge-orange',
    vendor: 'Adobe Creative Cloud',
    vendorLogo: '🎨',
    amount: '₹4,500.00',
    explanation: 'Amount exceeds average monthly subscription by 20%.',
    severity: 'Medium',
  },
  {
    id: 3,
    type: 'Unusual Activity',
    typeClass: 'badge-warning',
    vendor: 'Uber',
    vendorLogo: '🚗',
    amount: '₹850.00',
    explanation: 'Late-night ride from a new location not recognized as frequent.',
    severity: 'Low',
  },
  {
    id: 4,
    type: 'Subscription Renewal',
    typeClass: 'badge-primary',
    vendor: 'Netflix',
    vendorLogo: '🎬',
    amount: '₹649.00',
    explanation: 'Price increase detected for standard plan.',
    severity: 'Low',
  },
  {
    id: 5,
    type: 'Currency Conversion',
    typeClass: 'badge-purple',
    vendor: 'PayPal',
    vendorLogo: '💳',
    amount: '₹12,340.50',
    explanation: 'High currency conversion fee applied for transaction.',
    severity: 'Medium',
  },
  {
    id: 6,
    type: 'Duplicate',
    typeClass: 'badge-danger',
    vendor: 'Infosys BPO',
    vendorLogo: '🏢',
    amount: '₹4,62,000.00',
    explanation: 'Duplicate payment to Infosys BPO flagged — identical invoice number.',
    severity: 'High',
  },
]

const PAGE_SIZE = 5

export default function Anomalies() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('All')
  const [type, setType] = useState('All')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)

  const filtered = allAnomalies.filter(a => {
    const matchSeverity = severity === 'All' || a.severity === severity
    const matchType = type === 'All' || a.type.toLowerCase().includes(type.toLowerCase())
    const matchSearch = search === '' ||
      a.vendor.toLowerCase().includes(search.toLowerCase()) ||
      a.type.toLowerCase().includes(search.toLowerCase())
    return matchSeverity && matchType && matchSearch
  })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (selected) {
    return <AnomalyDetail anomaly={selected} onBack={() => setSelected(null)} />
  }

  return (
    <div className="main-content">
      <TopBar title="Detected Financial Anomalies" />
      <div className="page-content fade-in">
        {/* Filters */}
        <div className="flex items-center gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
          <select
            className="form-select"
            style={{ width: 160 }}
            value={severity}
            onChange={e => { setSeverity(e.target.value); setPage(1) }}
            id="severity-filter"
          >
            <option value="All">Severity: All</option>
            <option value="High">Severity: High</option>
            <option value="Medium">Severity: Medium</option>
            <option value="Low">Severity: Low</option>
          </select>
          <select
            className="form-select"
            style={{ width: 180 }}
            value={type}
            onChange={e => { setType(e.target.value); setPage(1) }}
            id="type-filter"
          >
            <option value="All">Type: All</option>
            <option value="Duplicate">Duplicate</option>
            <option value="Overcharge">Overcharge</option>
            <option value="Unusual">Unusual Activity</option>
            <option value="Subscription">Subscription Renewal</option>
            <option value="Currency">Currency Conversion</option>
          </select>
          <div className="search-wrapper ml-auto" style={{ width: 240 }}>
            <Search className="search-icon" size={14} />
            <input
              className="form-input"
              placeholder="Search anomalies…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              id="anomaly-search"
            />
          </div>
        </div>

        {/* Table */}
        <div className="table-wrapper mb-3">
          <table>
            <thead>
              <tr>
                <th>Anomaly Type</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>AI-Generated Explanation</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 0' }}>
                    No anomalies match your filters.
                  </td>
                </tr>
              ) : paginated.map(a => (
                <tr key={a.id}>
                  <td>
                    <span className={`badge ${a.typeClass}`}>
                      {a.type === 'Duplicate' && <AlertTriangle size={10} />}
                      {a.type}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span style={{ fontSize: 18 }}>{a.vendorLogo}</span>
                      <span style={{ fontWeight: 500 }}>{a.vendor}</span>
                    </div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{a.amount}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: 300 }}>{a.explanation}</td>
                  <td>
                    <button
                      className="btn btn-primary btn-sm"
                      id={`review-btn-${a.id}`}
                      onClick={() => setSelected(a)}
                    >
                      <Eye size={13} />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">
            Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} items
          </span>
          <div className="pagination">
            <button
              className="page-btn"
              id="page-prev"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`page-btn ${page === p ? 'active' : ''}`}
                id={`page-${p}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="page-btn"
              id="page-next"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---- Anomaly Detail Page ---- */
function AnomalyDetail({ anomaly, onBack }) {
  const [action, setAction] = useState(null)

  return (
    <div className="main-content">
      <TopBar title="Anomaly Detailed Investigation" />
      <div className="page-content fade-in">
        <div className="card">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--danger)', marginBottom: 4 }}>
                {anomaly.type} — {anomaly.amount}
              </h2>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>
                {anomaly.vendor}
              </div>
            </div>
            <span style={{
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600,
              color: 'var(--danger)', background: '#fef2f2', padding: '5px 12px',
              borderRadius: 20, border: '1px solid #fecaca',
            }}>
              <span className="status-dot red" />
              Open Issue
            </span>
          </div>

          <div className="grid-2 gap-4 mb-4" style={{ gridTemplateColumns: '1fr 220px' }}>
            <div>
              {/* AI Insights */}
              <div className="insight-box mb-4">
                <div className="insight-box-header">
                  💡 AI Insights
                </div>
                <p>
                  Our AI detected {anomaly.type.toLowerCase()} of {anomaly.amount} to {anomaly.vendor}.{' '}
                  {anomaly.explanation} This transaction was flagged because it matches a payment
                  made on October 26, 2024, for the exact same amount and vendor. The invoice number is identical.
                </p>
              </div>

              {/* Root Cause */}
              <div>
                <h3 style={{ fontWeight: 700, marginBottom: 10, fontSize: 15 }}>Root Cause</h3>
                <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <li style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Identical invoice number (INV-23456) processed twice.
                  </li>
                  <li style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Vendor's billing system generated a duplicate charge.
                  </li>
                  <li style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Payment system failed to flag the second attempt initially.
                  </li>
                </ul>
              </div>
            </div>

            {/* Recommended Actions */}
            <div className="card-sm" style={{ alignSelf: 'start' }}>
              <h3 style={{ fontWeight: 700, marginBottom: 14, fontSize: 14 }}>Recommended Actions</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  className="btn btn-danger w-full"
                  id="request-refund-btn"
                  onClick={() => setAction('Request Refund')}
                  style={{ justifyContent: 'center' }}
                >
                  Request Refund
                </button>
                <button
                  className="btn btn-outline w-full"
                  id="block-payment-btn"
                  onClick={() => setAction('Block Payment')}
                  style={{ justifyContent: 'center' }}
                >
                  Block Payment
                </button>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
                Last action taken:{' '}
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {action || 'None'}
                </span>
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
