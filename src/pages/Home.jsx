import React, { useEffect, useRef } from 'react'
import TopBar from '../components/TopBar'
import { TrendingUp, CheckCircle, Eye, Wrench, Zap, AlertTriangle, Activity } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore'

function AnimatedCounter({ target, prefix = '₹', suffix = '' }) {
  const ref = useRef(null)
  const prevRef = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const start = prevRef.current
    const end = target
    const duration = 1200
    const step = (end - start) / (duration / 16)
    let current = start
    const timer = setInterval(() => {
      current += step
      if ((step > 0 && current >= end) || (step < 0 && current <= end)) {
        current = end
        clearInterval(timer)
      }
      prevRef.current = current
      el.textContent = prefix + Math.round(current).toLocaleString('en-IN') + suffix
    }, 16)
    return () => clearInterval(timer)
  }, [target, prefix, suffix])

  return <span ref={ref}>{prefix}0</span>
}

export default function Home() {
  const navigate = useNavigate()
  const { metrics, anomalies, actions, isScanning, isOnline, lastUpdated, runScan } = useStore()

  const savingsBreakdown = [
    {
      label: 'Duplicate',
      amount: anomalies.filter(a => a.type === 'duplicate_payment').reduce((s, a) => s + (a.savings_inr || 0), 0),
      color: '#93c5fd',
    },
    {
      label: 'SaaS',
      amount: anomalies.filter(a => ['unused_subscription', 'churn_risk'].includes(a.type)).reduce((s, a) => s + (a.savings_inr || 0), 0),
      color: '#6ee7b7',
    },
    {
      label: 'Cloud',
      amount: anomalies.filter(a => ['idle_cloud_resource', 'cloud_anomaly'].includes(a.type)).reduce((s, a) => s + (a.savings_inr || 0), 0),
      color: '#34d399',
    },
    {
      label: 'Fraud',
      amount: anomalies.filter(a => a.type === 'fraud_detected').reduce((s, a) => s + (a.savings_inr || 0), 0),
      color: '#fca5a5',
    },
    {
      label: 'Vendor',
      amount: anomalies.filter(a => ['vendor_anomaly', 'sla_breach'].includes(a.type)).reduce((s, a) => s + (a.savings_inr || 0), 0),
      color: '#c4b5fd',
    },
  ]
  const maxBreakdownAmt = Math.max(...savingsBreakdown.map(b => b.amount), 1)

  const recentAnomalies = anomalies.slice(0, 3)
  const recentActions = actions.slice(0, 3)

  return (
    <div className="main-content">
      <TopBar title="Dashboard" />
      <div className="page-content fade-in">

        {/* AI Status Bar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          background: isOnline ? '#f0fdf4' : '#fff7ed',
          border: `1px solid ${isOnline ? '#bbf7d0' : '#fed7aa'}`,
          borderRadius: 10, padding: '10px 18px', marginBottom: 20,
          fontSize: 13, fontWeight: 600,
          color: isOnline ? '#16a34a' : '#d97706',
        }}>
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: isOnline ? '#16a34a' : '#d97706',
            display: 'inline-block',
            animation: 'pulse 2s infinite',
          }} />
          {isOnline
            ? `🤖 AI Active — Last scan: ${lastUpdated ? lastUpdated.toLocaleTimeString() : 'never'}`
            : '⚠️ Backend Offline — Start the FastAPI server to enable live AI detection'}
          {isOnline && (
            <button
              className="btn btn-primary btn-sm"
              style={{ marginLeft: 'auto' }}
              id="run-scan-btn"
              onClick={runScan}
              disabled={isScanning}
            >
              <Zap size={13} />
              {isScanning ? 'Scanning…' : 'Run Scan'}
            </button>
          )}
        </div>

        {/* Hero savings card */}
        <div className="stat-hero mb-4">
          <div className="stat-hero-label">Total Detected Exposure</div>
          <div className="stat-hero-value">
            <AnimatedCounter target={metrics.total_savings_inr || 0} />
          </div>
          <div className="stat-hero-sub">
            <TrendingUp size={14} />
            {metrics.anomalies_detected} anomalies · {metrics.actions_taken} actions taken
          </div>
        </div>

        {/* Stat grid */}
        <div className="grid-3 mb-4">
          {[
            { label: 'Anomalies Detected', value: metrics.anomalies_detected, color: 'var(--danger)', icon: AlertTriangle },
            { label: 'Actions Taken', value: metrics.actions_taken, color: 'var(--success)', icon: CheckCircle },
            { label: 'Pending Approvals', value: metrics.pending_approvals, color: 'var(--warning)', icon: Activity },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className="card flex items-center gap-4">
              <div style={{
                width: 44, height: 44, borderRadius: 10,
                background: `${color}18`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon size={22} color={color} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' }}>{value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Anomaly Feed + Action Summary */}
        <div className="grid-2 mb-4">
          <div className="card">
            <h2 className="font-bold mb-3" style={{ fontSize: 15 }}>Live Anomaly Feed</h2>
            {recentAnomalies.length === 0 ? (
              <div className="text-sm text-muted" style={{ padding: '12px 0' }}>
                No anomalies yet. Upload data or run a scan.
              </div>
            ) : recentAnomalies.map(a => (
              <div key={a.anomaly_id} className="flex items-center gap-3" style={{ marginBottom: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>
                    {a.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}: {a.vendor}
                  </div>
                  <div className="text-sm text-muted">(₹{a.affected_amount_inr?.toLocaleString('en-IN')})</div>
                </div>
                <span className={`badge ${a.severity === 'HIGH' ? 'badge-danger' : a.severity === 'MEDIUM' ? 'badge-warning' : 'badge-primary'}`}>
                  {a.severity}
                </span>
                <button
                  className="btn btn-primary btn-sm"
                  id={`dash-view-${a.anomaly_id}`}
                  onClick={() => navigate('/anomalies')}
                >
                  <Eye size={13} /> View
                </button>
              </div>
            ))}
          </div>

          <div className="card">
            <h2 className="font-bold mb-1" style={{ fontSize: 15 }}>Action Summary</h2>
            <div className="text-sm text-muted mb-3">Recent AI-executed actions:</div>
            {recentActions.length === 0 ? (
              <div className="text-sm text-muted">No actions yet.</div>
            ) : recentActions.map(a => (
              <div key={a.id} className="flex items-center gap-2" style={{ fontSize: 13, marginBottom: 8 }}>
                <CheckCircle size={15} color="var(--success)" />
                <span style={{ fontWeight: 500 }}>
                  {a.action_source === 'auto' ? '🤖' : '👤'} {a.action_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </span>
                <span className="text-muted" style={{ marginLeft: 'auto' }}>₹{a.savings_inr?.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Savings Breakdown */}
        <div className="card">
          <h2 className="font-bold mb-4" style={{ fontSize: 15 }}>Savings Breakdown by Category</h2>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
            {savingsBreakdown.map(({ label, amount, color }) => {
              const pct = maxBreakdownAmt > 0 ? (amount / maxBreakdownAmt) * 100 : 0
              return (
                <div key={label} className="savings-bar-wrapper">
                  <div style={{
                    width: '100%',
                    height: `${Math.max(pct * 1.2, 4)}px`,
                    background: color,
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.8s ease',
                    minHeight: 4,
                  }} />
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {label}
                    <span style={{ float: 'right', color: 'var(--text-muted)' }}>{Math.round(pct)}%</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>₹{Math.round(amount).toLocaleString('en-IN')}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
