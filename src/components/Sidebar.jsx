import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Home,
  Upload,
  AlertTriangle,
  Zap,
  CheckCircle,
  BarChart2,
  Shield,
  Settings,
} from 'lucide-react'

const navItems = [
  { to: '/',            label: 'Home',        icon: Home },
  { to: '/data-upload', label: 'Data Upload',  icon: Upload },
  { to: '/anomalies',   label: 'Anomalies',    icon: AlertTriangle },
  { to: '/actions',     label: 'Actions',      icon: Zap },
  { to: '/approvals',   label: 'Approvals',    icon: CheckCircle, badge: 15 },
  { to: '/reports',     label: 'Reports',      icon: BarChart2 },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <NavLink to="/" className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Shield size={18} />
        </div>
        <span className="sidebar-brand">Kostra<span> AI</span></span>
      </NavLink>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map(({ to, label, icon: Icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              isActive ? 'active' : ''
            }
          >
            <Icon size={17} />
            {label}
            {badge && <span className="sidebar-badge">{badge}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-avatar">A</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">Admin User</div>
          <div className="sidebar-user-role">ADMIN</div>
        </div>
        <div className="sidebar-footer-icon">
          <Settings size={15} />
        </div>
      </div>
    </aside>
  )
}
