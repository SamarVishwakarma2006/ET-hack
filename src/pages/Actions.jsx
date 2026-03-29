import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { TrendingUp, DollarSign, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react'

const actionsData = [
  {
    id: 1,
    date: 'Jun 14, 2025',
    action: 'Cancelled unused Adobe CC subscription',
    result: 'Subscription terminated, billing stopped',
    amountSaved: '$54.99',
  },
  {
    id: 2,
    date: 'Jun 10, 2025',
    action: 'Downgraded Slack plan to Pro',
    result: 'Reduced seats and storage usage',
    amountSaved: '$800.00',
  },
  {
    id: 3,
    date: 'Jun 8, 2025',
    action: 'Renegotiated AWS contract',
    result: 'Locked in 3-year reserved instance pricing',
    amountSaved: '$3,500.00',
  },
  {
    id: 4,
    date: 'Jun 5, 2025',
    action: 'Switched to annual payment for Salesforce',
    result: 'Applied 20% annual discount',
    amountSaved: '$5,100.00',
  },
  {
    id: 5,
    date: 'May 30, 2025',
    action: 'Removed inactive Jira users',
    result: 'Reduced seat count by 15',
    amountSaved: '$3,085.51',
  },
  {
    id: 6,
    date: 'May 25, 2025',
    action: 'Optimized cloud storage tier',
    result: 'Migrated infrequently accessed data to Glacier',
    amountSaved: '$750.00',
  },
  {
    id: 7,
    date: 'May 20, 2025',
    action: 'Blocked duplicate payment to Infosys BPO',
    result: 'Prevented duplicate transaction',
    amountSaved: '$5,500.00',
  },
  {
    id: 8,
    date: 'May 15, 2025',
    action: 'Renegotiated SaaS vendor pricing',
    result: 'Secured 15% annual discount',
    amountSaved: '$2,200.00',
  },
]

const PAGE_SIZE = 6

export default function Actions() {
  const [page, setPage] = useState(1)

  const totalPages = Math.ceil(actionsData.length / PAGE_SIZE)
  const paginated = actionsData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const totalActions = actionsData.length
  const totalSavings = actionsData.reduce((sum, a) => {
    return sum + parseFloat(a.amountSaved.replace(/[$,]/g, ''))
  }, 0)

  return (
    <div className="main-content">
      <TopBar title="Cost Saving Actions History" />
      <div className="page-content fade-in">

        {/* Summary Cards */}
        <div className="grid-2 mb-4">
          <div className="card flex items-center gap-4">
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: '#eff6ff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <TrendingUp size={22} color="var(--primary)" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>Total Actions Taken</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>
                {totalActions} Actions
                <span style={{ fontSize: 16, color: 'var(--primary)', marginLeft: 4 }}>↗</span>
              </div>
            </div>
          </div>

          <div className="card flex items-center gap-4">
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: '#f0fdf4',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <DollarSign size={22} color="var(--success)" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>Total Realized Savings</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--success)' }}>
                ${totalSavings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-wrapper mb-3">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Action</th>
                <th>Result</th>
                <th style={{ textAlign: 'right' }}>Amount Saved</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(a => (
                <tr key={a.id}>
                  <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{a.date}</td>
                  <td style={{ fontWeight: 500 }}>{a.action}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{a.result}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="flex items-center gap-2" style={{ justifyContent: 'flex-end' }}>
                      <span style={{ fontWeight: 700, color: 'var(--success)' }}>{a.amountSaved}</span>
                      <CheckCircle size={16} color="var(--success)" fill="var(--success)" style={{ color: 'white' }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-center">
          <div className="pagination">
            <button
              className="page-btn"
              id="actions-prev"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`page-btn ${page === p ? 'active' : ''}`}
                id={`actions-page-${p}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="page-btn"
              id="actions-next"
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
