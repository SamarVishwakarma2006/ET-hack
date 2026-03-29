import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { HelpCircle } from 'lucide-react'
import useStore from '../store/useStore'

export default function Approvals() {
  const { approvalQueue, approveAction, rejectAction, metrics } = useStore()
  const [visible, setVisible] = useState(6)

  const visibleQueue = approvalQueue.slice(0, visible)

  return (
    <div className="main-content">
      <TopBar title="Pending Savings Approvals Queue" />
      <div className="page-content fade-in">

        <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20, fontWeight: 500 }}>
          {approvalQueue.length} Pending Action{approvalQueue.length !== 1 ? 's' : ''} · Approve to execute AI-recommended savings
        </div>

        {visibleQueue.length === 0 ? (
          <div className="card text-center" style={{ padding: '48px' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>🎉</div>
            <div className="font-bold" style={{ fontSize: 16, marginBottom: 8 }}>All caught up!</div>
            <div style={{ color: 'var(--text-secondary)' }}>No pending approvals. Run a scan to detect new anomalies.</div>
          </div>
        ) : (
          <div className="approval-grid">
            {visibleQueue.map(a => (
              <ApprovalCard key={a.id} data={a} onApprove={approveAction} onReject={rejectAction} />
            ))}
          </div>
        )}

        {approvalQueue.length > visible && (
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <button className="btn btn-outline" id="load-more-btn" style={{ width: '100%', maxWidth: 400 }}
              onClick={() => setVisible(v => v + 3)}>
              Load More
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 mt-6" style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
          <HelpCircle size={14} />
          Approve actions to prevent duplicate charges, cancel unused subscriptions, and block fraud payments.
        </div>
      </div>
    </div>
  )
}

function ApprovalCard({ data, onApprove, onReject }) {
  const [done, setDone] = useState(false)
  const [result, setResult] = useState(null)

  if (done) {
    return (
      <div className="approval-card" id={`approval-${data.id}`} style={{ opacity: 0.7 }}>
        <div className="approval-card-title">{data.vendor}</div>
        <div style={{ marginTop: 12 }}>
          <span className={`badge ${result === 'approved' ? 'badge-success' : 'badge-danger'}`}>
            {result === 'approved' ? '✓ Approved' : '✕ Rejected'}
          </span>
        </div>
      </div>
    )
  }

  const handleApprove = async () => {
    await onApprove(data.id)
    setResult('approved')
    setDone(true)
  }

  const handleReject = async () => {
    await onReject(data.id)
    setResult('rejected')
    setDone(true)
  }

  const actionLabel = data.action_type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

  return (
    <div className="approval-card" id={`approval-${data.id}`}>
      <div className="approval-card-title">{data.vendor}</div>
      <div className="approval-detail">Proposed Action:</div>
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>{actionLabel}</div>
      <div className="approval-detail">Estimated Savings:</div>
      <div className="approval-amount">₹{data.savings_inr?.toLocaleString('en-IN')}/action</div>
      <div className="approval-detail">Reason:</div>
      <div className="approval-reason">{data.details || 'AI-recommended action based on anomaly detection.'}</div>

      <div className="flex gap-2" style={{ marginTop: 14 }}>
        <button className="btn btn-primary" id={`approve-${data.id}`} style={{ flex: 1, justifyContent: 'center' }}
          onClick={handleApprove}>
          Approve
        </button>
        <button className="btn" id={`reject-${data.id}`}
          style={{ flex: 1, justifyContent: 'center', background: '#9ca3af', color: 'white', fontWeight: 600 }}
          onClick={handleReject}>
          Reject
        </button>
      </div>

      <div className="approval-card-footer">
        {data.action_source === 'auto' ? '🤖 Auto-detected' : '👤 Manual review'} · {new Date(data.created_at).toLocaleDateString('en-IN')}
      </div>
    </div>
  )
}
