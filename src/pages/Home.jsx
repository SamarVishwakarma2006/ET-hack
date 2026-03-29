import React from 'react'
import TopBar from '../components/TopBar'
import { TrendingUp, CheckCircle, Eye, Wrench } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const savingsBreakdown = [
  { label: 'Duplicate', pct: 50, amount: '₹4,62,000', color: '#93c5fd' },
  { label: 'SaaS',      pct: 30, amount: '₹1,70,000', color: '#6ee7b7' },
  { label: 'Cloud',     pct: 27, amount: '₹22,000',   color: '#34d399' },
  { label: 'Fraud',     pct: 0,  amount: '₹2,000',    color: '#fca5a5' },
]

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className="main-content">
      <TopBar title="Dashboard" />
      <div className="page-content fade-in">
        {/* Hero savings card */}
        <div className="stat-hero mb-4">
          <div className="stat-hero-label">Total Savings</div>
          <div className="stat-hero-value">₹61,70,000</div>
          <div className="stat-hero-sub">
            <TrendingUp size={14} />
            +₹4,62,000 today
          </div>
        </div>

        {/* Anomaly Feed + Action Summary */}
        <div className="grid-2 mb-4">
          {/* Anomaly Feed */}
          <div className="card">
            <h2 className="font-bold mb-3" style={{ fontSize: 15 }}>Anomaly Feed</h2>
            <div className="flex items-center gap-3">
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500 }}>
                  Duplicate Payment: Infosys BPO
                </div>
                <div className="text-sm text-muted">(₹4,62,000)</div>
              </div>
              <button
                className="btn btn-outline btn-sm"
                id="anomaly-view-btn"
                onClick={() => navigate('/anomalies')}
              >
                <Eye size={13} />
                View
              </button>
              <button
                className="btn btn-success btn-sm"
                id="anomaly-fix-btn"
                onClick={() => navigate('/anomalies')}
              >
                <Wrench size={13} />
                Fix
              </button>
            </div>
          </div>

          {/* Action Summary */}
          <div className="card">
            <h2 className="font-bold mb-1" style={{ fontSize: 15 }}>Action Summary</h2>
            <div className="text-sm text-muted mb-3">Recent wins earned on:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="flex items-center gap-2" style={{ fontSize: 13 }}>
                <CheckCircle size={15} color="var(--success)" />
                Blocked duplicate payment for Infosys BPO (₹4,62,000)
              </div>
              <div className="flex items-center gap-2" style={{ fontSize: 13 }}>
                <CheckCircle size={15} color="var(--success)" />
                Optimized AWS Cloud usage
              </div>
            </div>
          </div>
        </div>

        {/* Savings Breakdown */}
        <div className="card">
          <h2 className="font-bold mb-4" style={{ fontSize: 15 }}>Savings Breakdown</h2>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
            {savingsBreakdown.map(({ label, pct, amount, color }) => (
              <div key={label} className="savings-bar-wrapper">
                {/* Bar */}
                <div
                  style={{
                    width: '100%',
                    height: `${Math.max(pct * 2, 4)}px`,
                    background: color,
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.8s ease',
                    minHeight: 4,
                  }}
                />
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {label}
                  <span style={{ float: 'right', color: 'var(--text-muted)' }}>{pct}%</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{amount}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
