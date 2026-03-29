import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { BarChart2, FileText, TrendingUp, AlertTriangle, Download, Calendar, Filter } from 'lucide-react'

const reportTypes = [
  {
    id: 1,
    icon: BarChart2,
    label: 'Cost Savings Report',
    desc: 'Comprehensive breakdown of all savings achieved via AI-recommended actions.',
    iconBg: '#eff6ff',
    iconColor: '#2563eb',
    period: 'Monthly',
    items: 28,
  },
  {
    id: 2,
    icon: AlertTriangle,
    label: 'Anomaly Summary Report',
    desc: 'A full log of detected anomalies, their severity, status, and resolutions.',
    iconBg: '#fff7ed',
    iconColor: '#ea580c',
    period: 'Weekly',
    items: 45,
  },
  {
    id: 3,
    icon: TrendingUp,
    label: 'Spend Trend Analysis',
    desc: 'Month-over-month spend trends per vendor, category, and business unit.',
    iconBg: '#f0fdf4',
    iconColor: '#16a34a',
    period: 'Monthly',
    items: 12,
  },
  {
    id: 4,
    icon: FileText,
    label: 'Vendor Invoice Audit',
    desc: 'Automated audit of vendor invoices for discrepancies and overcharges.',
    iconBg: '#f5f3ff',
    iconColor: '#7c3aed',
    period: 'Quarterly',
    items: 7,
  },
  {
    id: 5,
    icon: FileText,
    label: 'Approval Actions Log',
    desc: 'Detailed log of all approved and rejected AI-recommended cost actions.',
    iconBg: '#fef2f2',
    iconColor: '#dc2626',
    period: 'Weekly',
    items: 84,
  },
  {
    id: 6,
    icon: BarChart2,
    label: 'SaaS Subscription Report',
    desc: 'Overview of active SaaS tools, license utilization, and renewal dates.',
    iconBg: '#fffbeb',
    iconColor: '#d97706',
    period: 'Monthly',
    items: 19,
  },
]

const recentReports = [
  { name: 'Cost_Savings_Report_Oct24.pdf',   date: 'Oct 28, 2024', size: '1.2 MB' },
  { name: 'Anomaly_Summary_Oct24.pdf',        date: 'Oct 25, 2024', size: '843 KB' },
  { name: 'Spend_Trend_Analysis_Q3_2024.pdf', date: 'Oct 01, 2024', size: '2.4 MB' },
]

export default function Reports() {
  const [generating, setGenerating] = useState(null)

  const handleGenerate = (id) => {
    setGenerating(id)
    setTimeout(() => setGenerating(null), 2000)
  }

  return (
    <div className="main-content">
      <TopBar title="Reports" />
      <div className="page-content fade-in">

        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-bold" style={{ fontSize: 16 }}>Available Reports</h2>
            <div className="text-sm text-muted mt-2">Generate and download AI-powered financial reports</div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-outline btn-sm" id="filter-reports-btn">
              <Filter size={13} />
              Filter
            </button>
            <button className="btn btn-outline btn-sm" id="calendar-btn">
              <Calendar size={13} />
              Date Range
            </button>
          </div>
        </div>

        {/* Report Cards Grid */}
        <div className="grid-3 mb-6">
          {reportTypes.map(r => (
            <div className="report-card" key={r.id} id={`report-card-${r.id}`}>
              <div
                className="report-card-icon"
                style={{ background: r.iconBg, color: r.iconColor }}
              >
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
                  className={`btn btn-primary btn-sm`}
                  id={`generate-report-${r.id}`}
                  onClick={() => handleGenerate(r.id)}
                  disabled={generating === r.id}
                >
                  {generating === r.id ? (
                    'Generating…'
                  ) : (
                    <>
                      <Download size={12} />
                      Generate
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Reports */}
        <div className="card">
          <h2 className="font-bold mb-4" style={{ fontSize: 15 }}>Recent Reports</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentReports.map((r, i) => (
              <div
                key={i}
                className="flex items-center gap-3"
                style={{
                  padding: '12px 14px',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  background: 'var(--border-light)',
                }}
              >
                <FileText size={18} color="var(--danger)" />
                <div style={{ flex: 1 }}>
                  <div className="font-semibold" style={{ fontSize: 13 }}>{r.name}</div>
                  <div className="text-sm text-muted">{r.date} · {r.size}</div>
                </div>
                <button
                  className="btn btn-outline btn-sm"
                  id={`download-${i}`}
                >
                  <Download size={12} />
                  Download
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
