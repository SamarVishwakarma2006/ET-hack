import React from 'react'
import { Bell, Search } from 'lucide-react'

export default function TopBar({ title }) {
  return (
    <header className="top-bar">
      <h1 className="top-bar-title">{title}</h1>
      <div className="top-bar-actions">
        <button className="icon-btn" id="notif-btn" aria-label="Notifications">
          <Bell size={16} />
          <span className="notif-dot" />
        </button>
        <div className="top-bar-avatar" id="topbar-avatar">A</div>
      </div>
    </header>
  )
}
