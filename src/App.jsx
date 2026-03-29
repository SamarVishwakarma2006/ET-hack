import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Home from './pages/Home'
import DataUpload from './pages/DataUpload'
import Anomalies from './pages/Anomalies'
import Actions from './pages/Actions'
import Approvals from './pages/Approvals'
import Reports from './pages/Reports'
import useStore from './store/useStore'

export default function App() {
  const { startPolling, stopPolling, checkBackendHealth } = useStore()

  useEffect(() => {
    // Check if backend is alive, then start 3-second polling
    checkBackendHealth()
    startPolling(3000)
    return () => stopPolling()
  }, [])

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar />
        <Routes>
          <Route path="/"            element={<Home />} />
          <Route path="/data-upload" element={<DataUpload />} />
          <Route path="/anomalies"   element={<Anomalies />} />
          <Route path="/actions"     element={<Actions />} />
          <Route path="/approvals"   element={<Approvals />} />
          <Route path="/reports"     element={<Reports />} />
          <Route path="*"            element={<Home />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
