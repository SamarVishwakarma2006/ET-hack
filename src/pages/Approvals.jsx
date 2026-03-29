import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { HelpCircle } from 'lucide-react'

const initialApprovals = [
  {
    id: 1,
    vendor: 'Amazon Web Services',
    proposedAction: 'Activate Vendor Savings Plan for EC2 Instances',
    amount: '$1,450.00 / month estimated savings',
    reason: 'AI Anomaly Detection. Underutilized resources detected. Switching to a reserved instance could save approximately $450/month.',
    flagged: 'Sep 9, 2025 at 04:30pm',
    status: 'pending',
  },
  {
    id: 2,
    vendor: 'Slack Technologies',
    proposedAction: 'Consolidate Inactive User Licenses',
    amount: '$55.00 / month potential reduction',
    reason: "AI detected an unusual spike in user licenses. Recommendation to consolidate 12 inactive accounts for the 'Sales' team.",
    flagged: 'Sep 8, 2025 at 03:13pm',
    status: 'pending',
  },
  {
    id: 3,
    vendor: 'Zoom Video Communications',
    proposedAction: 'Downgrade to Pro Plan from Business Plan',
    amount: '$220.80 / month saving',
    reason: 'AI detected recurring fee for a deprecated plan that is no longer utilized by the organization.',
    flagged: 'Sep 7, 2025 at 01:00pm',
    status: 'pending',
  },
  {
    id: 4,
    vendor: 'Zoom Video Communications',
    proposedAction: 'Downgrade to Pro Plan from Business Plan',
    amount: '$220.80 / month saving',
    reason: 'AI detected recurring fee for a deprecated plan that is no longer utilized by the organization.',
    flagged: 'Sep 7, 2025 at 01:00pm',
    status: 'pending',
  },
  {
    id: 5,
    vendor: 'Google Workspace',
    proposedAction: 'Switch to Annual Billing',
    amount: '$3,456.00 upfront payment, 15% annual discount',
    reason: 'AI analysis suggests switching from monthly to annual billing will result in significant long-term savings.',
    flagged: 'Sep 6, 2025 at 07:00am',
    status: 'pending',
  },
  {
    id: 6,
    vendor: 'Microsoft Azure',
    proposedAction: 'Reserved Instance Purchase for VM Fleet',
    amount: '$890.00 / month savings',
    reason: 'Consistently high utilization detected across VM fleet. Reserved instances offer 40% savings over on-demand pricing.',
    flagged: 'Sep 5, 2025 at 10:15am',
    status: 'pending',
  },
]

export default function Approvals() {
  const [approvals, setApprovals] = useState(initialApprovals)
  const [visible, setVisible] = useState(5)

  const pending = approvals.filter(a => a.status === 'pending')
  const resolved = approvals.filter(a => a.status !== 'pending')

  const handleAction = (id, action) => {
    setApprovals(prev =>
      prev.map(a => a.id === id ? { ...a, status: action } : a)
    )
  }

  const visiblePending = pending.slice(0, visible)

  return (
    <div className="main-content">
      <TopBar title="Pending Savings Approvals Queue" />
      <div className="page-content fade-in">

        {/* Count */}
        <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20, fontWeight: 500 }}>
          {pending.length} Pending Action{pending.length !== 1 ? 's' : ''}
        </div>

        {/* Approval Grid */}
        {visiblePending.length === 0 ? (
          <div className="card text-center" style={{ padding: '48px' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>🎉</div>
            <div className="font-bold" style={{ fontSize: 16, marginBottom: 8 }}>All caught up!</div>
            <div className="text-secondary">No pending approvals at this time.</div>
          </div>
        ) : (
          <div className="approval-grid">
            {visiblePending.map(a => (
              <ApprovalCard key={a.id} data={a} onAction={handleAction} />
            ))}
          </div>
        )}

        {/* Load More */}
        {pending.length > visible && (
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <button
              className="btn btn-outline"
              id="load-more-btn"
              style={{ width: '100%', maxWidth: 400 }}
              onClick={() => setVisible(v => v + 3)}
            >
              Load More
            </button>
          </div>
        )}

        {/* Resolved Section */}
        {resolved.length > 0 && (
          <div style={{ marginTop: 32 }}>
            <h2 className="font-bold mb-4" style={{ fontSize: 15, color: 'var(--text-secondary)' }}>
              Resolved Approvals
            </h2>
            <div className="approval-grid">
              {resolved.map(a => (
                <div
                  key={a.id}
                  className="approval-card"
                  style={{ opacity: 0.7, border: '1px solid var(--border)' }}
                >
                  <div className="approval-card-title">{a.vendor}</div>
                  <div className="approval-detail">
                    <strong>Proposed Action:</strong><br />{a.proposedAction}
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <span className={`badge ${a.status === 'approved' ? 'badge-success' : 'badge-danger'}`}>
                      {a.status === 'approved' ? '✓ Approved' : '✕ Rejected'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Help */}
        <div className="flex items-center gap-2 mt-6" style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
          <HelpCircle size={14} />
          Help & Support
        </div>
      </div>
    </div>
  )
}

function ApprovalCard({ data, onAction }) {
  return (
    <div className="approval-card" id={`approval-${data.id}`}>
      <div className="approval-card-title">{data.vendor}</div>
      <div className="approval-detail">Proposed Action:</div>
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>{data.proposedAction}</div>
      <div className="approval-detail">Amount:</div>
      <div className="approval-amount">{data.amount}</div>
      <div className="approval-detail">Reason:</div>
      <div className="approval-reason">{data.reason}</div>

      <div className="flex gap-2">
        <button
          className="btn btn-primary"
          id={`approve-${data.id}`}
          style={{ flex: 1, justifyContent: 'center' }}
          onClick={() => onAction(data.id, 'approved')}
        >
          Approve
        </button>
        <button
          className="btn"
          id={`reject-${data.id}`}
          style={{
            flex: 1, justifyContent: 'center',
            background: '#9ca3af', color: 'white', fontWeight: 600,
          }}
          onClick={() => onAction(data.id, 'rejected')}
        >
          Reject
        </button>
      </div>

      <div className="approval-card-footer">Flagged: {data.flagged}</div>
    </div>
  )
}
