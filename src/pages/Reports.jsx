import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { BarChart2, FileText, TrendingUp, AlertTriangle, Download, Calendar, Filter, RefreshCw } from 'lucide-react'
import useStore from '../store/useStore'

export default function Reports() {
  const { metrics, anomalies, actions, runScan, isScanning, resetAll } = useStore()
  const [generating, setGenerating] = useState(null)

  const reportTypes = [
    {
      id: 1, icon: BarChart2, label: 'Cost Savings Report',
      desc: 'Breakdown of all savings achieved via AI-recommended actions.',
      iconBg: '#eff6ff', iconColor: '#2563eb', period: 'Monthly',
      items: actions.filter(a => a.status === 'executed').length,
    },
    {
      id: 2, icon: AlertTriangle, label: 'Anomaly Summary Report',
      desc: 'Full log of detected anomalies, severity, status, and resolutions.',
      iconBg: '#fff7ed', iconColor: '#ea580c', period: 'Weekly',
      items: anomalies.length,
    },
    {
      id: 3, icon: TrendingUp, label: 'Spend Trend Analysis',
      desc: 'Month-over-month spend trends per vendor and category.',
      iconBg: '#f0fdf4', iconColor: '#16a34a', period: 'Monthly',
      items: [...new Set(anomalies.map(a => a.vendor))].length,
    },
    {
      id: 4, icon: FileText, label: 'Vendor Invoice Audit',
      desc: 'Automated audit of vendor transactions for anomalies.',
      iconBg: '#f5f3ff', iconColor: '#7c3aed', period: 'Quarterly',
      items: [...new Set(anomalies.map(a => a.vendor))].length,
    },
    {
      id: 5, icon: FileText, label: 'Approval Actions Log',
      desc: 'Detailed log of all approved and rejected AI-recommended actions.',
      iconBg: '#fef2f2', iconColor: '#dc2626', period: 'Weekly',
      items: actions.length,
    },
    {
      id: 6, icon: BarChart2, label: 'ML Model Score Report',
      desc: 'Confidence scores and model attribution for all flagged anomalies.',
      iconBg: '#fffbeb', iconColor: '#d97706', period: 'Monthly',
      items: anomalies.filter(a => a.confidence > 0.7).length,
    },
  ]

  const handleGenerate = (id) => {
    setGenerating(id)
    // Simulate report generation (in production: call /api/reports)
    const data = reportTypes.find(r => r.id === id)
    const csvContent = id === 2
      ? ['anomaly_id,type,vendor,amount,severity,confidence,status',
         ...anomalies.map(a => `${a.anomaly_id},${a.type},${a.vendor},${a.affected_amount_inr},${a.severity},${a.confidence},${a.status}`)
        ].join('\n')
      : ['id,vendor,action,savings,status',
         ...actions.map(a => `${a.id},${a.vendor},${a.action_type},${a.savings_inr},${a.status}`)
        ].join('\n')

    setTimeout(() => {
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${data.label.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`
      link.click()
      URL.revokeObjectURL(url)
      setGenerating(null)
    }, 1500)
  }

  return (
    <div className="main-content">
      <TopBar title="Reports" />
      <div className="page-content fade-in">

        {/* Live Metrics Summary */}
        <div className="card mb-6">
          <h2 className="font-bold mb-4" style={{ fontSize: 15 }}>📊 Live System Summary</h2>
          <div className="grid-3">
            {[
              { label: 'Total Detected Exposure', value: `₹${Math.round(metrics.total_savings_inr || 0).toLocaleString('en-IN')}`, color: 'var(--danger)' },
              { label: 'Anomalies Detected', value: metrics.anomalies_detected || 0, color: 'var(--warning)' },
              { label: 'Actions Executed', value: metrics.actions_taken || 0, color: 'var(--success)' },
              { label: 'Pending Approvals', value: metrics.pending_approvals || 0, color: 'var(--primary)' },
              { label: 'High Severity', value: metrics.high_severity || 0, color: 'var(--danger)' },
              { label: 'Recovered (₹)', value: `₹${Math.round(metrics.recovered_inr || 0).toLocaleString('en-IN')}`, color: 'var(--success)' },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ padding: '12px 0' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <button className="btn btn-primary btn-sm" id="rescan-btn" onClick={runScan} disabled={isScanning}>
              <RefreshCw size={13} />
              {isScanning ? 'Scanning…' : 'Re-run Scan'}
            </button>
            <button className="btn btn-outline btn-sm" id="reset-btn" onClick={resetAll}>
              Reset Demo Data
            </button>
          </div>
        </div>

        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-bold" style={{ fontSize: 16 }}>Available Reports</h2>
            <div className="text-sm text-muted mt-2">Generate and download AI-powered financial reports (CSV)</div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-outline btn-sm" id="filter-reports-btn"><Filter size={13} /> Filter</button>
            <button className="btn btn-outline btn-sm" id="calendar-btn"><Calendar size={13} /> Date Range</button>
          </div>
        </div>

        {/* Report Cards */}
        <div className="grid-3">
          {reportTypes.map(r => (
            <div className="report-card" key={r.id} id={`report-card-${r.id}`}>
              <div className="report-card-icon" style={{ background: r.iconBg, color: r.iconColor }}>
                <r.icon size={22} />
              </div>
              <div className="report-card-title">{r.label}</div>
              <div className="report-card-desc">{r.desc}</div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="badge badge-primary" style={{ fontSize: 11 }}>{r.period}</span>
                  <span className="text-sm text-muted">{r.items} records</span>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  id={`generate-report-${r.id}`}
                  onClick={() => handleGenerate(r.id)}
                  disabled={generating === r.id}
                >
                  {generating === r.id ? 'Generating…' : <><Download size={12} /> Generate</>}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
