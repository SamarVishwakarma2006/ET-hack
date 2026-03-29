import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { TrendingUp, DollarSign, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import useStore from '../store/useStore'

const PAGE_SIZE = 6

export default function Actions() {
  const { actions } = useStore()
  const [page, setPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(actions.length / PAGE_SIZE))
  const paginated = actions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const executed = actions.filter(a => a.status === 'executed')
  const totalSavings = executed.reduce((s, a) => s + (a.savings_inr || 0), 0)

  return (
    <div className="main-content">
      <TopBar title="Cost Saving Actions History" />
      <div className="page-content fade-in">

        <div className="grid-2 mb-4">
          <div className="card flex items-center gap-4">
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={22} color="var(--primary)" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>Total Actions</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>
                {actions.length} <span style={{ fontSize: 16, color: 'var(--primary)' }}>↗</span>
              </div>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DollarSign size={22} color="var(--success)" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>Realized Savings</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--success)' }}>
                ₹{Math.round(totalSavings).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        <div className="table-wrapper mb-3">
          <table>
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Action</th>
                <th>Source</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Savings (₹)</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 0' }}>
                    No actions yet. Upload data and run a scan.
                  </td>
                </tr>
              ) : paginated.map(a => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 500 }}>{a.vendor}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {a.action_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </td>
                  <td>
                    <span className={`badge ${a.action_source === 'auto' ? 'badge-primary' : 'badge-warning'}`}>
                      {a.action_source === 'auto' ? '🤖 Auto' : '👤 Manual'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${a.status === 'executed' ? 'badge-success' : a.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`}>
                      {a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="flex items-center gap-2" style={{ justifyContent: 'flex-end' }}>
                      <span style={{ fontWeight: 700, color: 'var(--success)' }}>
                        ₹{a.savings_inr?.toLocaleString('en-IN')}
                      </span>
                      {a.status === 'executed' && <CheckCircle size={16} color="var(--success)" />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-center">
          <div className="pagination">
            <button className="page-btn" id="actions-prev" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} id={`actions-page-${p}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" id="actions-next" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
