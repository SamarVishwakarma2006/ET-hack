import React, { useState, useRef } from 'react'
import TopBar from '../components/TopBar'
import { Upload, FileText, CheckCircle, X, AlertCircle, CloudUpload } from 'lucide-react'

const sampleFiles = [
  { name: 'transactions_oct24.csv', size: '2.4 MB', status: 'success', date: 'Oct 28, 2024' },
  { name: 'infosys_invoices.xlsx',  size: '1.1 MB', status: 'success', date: 'Oct 27, 2024' },
  { name: 'aws_billing.csv',         size: '890 KB', status: 'error',   date: 'Oct 25, 2024' },
]

export default function DataUpload() {
  const [dragging, setDragging] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState(sampleFiles)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }

  const handleFiles = (files) => {
    setUploading(true)
    setTimeout(() => {
      const newFiles = files.map(f => ({
        name: f.name,
        size: `${(f.size / 1024).toFixed(0)} KB`,
        status: 'success',
        date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      }))
      setUploadedFiles(prev => [...newFiles, ...prev])
      setUploading(false)
    }, 1800)
  }

  const removeFile = (idx) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== idx))
  }

  return (
    <div className="main-content">
      <TopBar title="Data Upload" />
      <div className="page-content fade-in">

        {/* Upload Zone */}
        <div
          className={`upload-zone mb-6 ${dragging ? 'dragging' : ''}`}
          id="upload-zone"
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".csv,.xlsx,.xls,.pdf"
            style={{ display: 'none' }}
            onChange={(e) => handleFiles(Array.from(e.target.files))}
            id="file-input"
          />
          <div className="upload-zone-icon">
            <CloudUpload size={26} />
          </div>
          {uploading ? (
            <div>
              <div className="font-semibold mb-2" style={{ fontSize: 15 }}>Uploading…</div>
              <div className="text-sm text-muted">Processing your file, please wait</div>
            </div>
          ) : (
            <div>
              <div className="font-semibold mb-2" style={{ fontSize: 15 }}>
                Drop files here or <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>browse</span>
              </div>
              <div className="text-sm text-muted">Supports CSV, XLSX, XLS, PDF — max 50 MB</div>
            </div>
          )}
        </div>

        {/* Supported formats */}
        <div className="grid-3 mb-6">
          {[
            { icon: FileText, label: 'CSV Files', desc: 'Transaction exports', color: '#2563eb' },
            { icon: FileText, label: 'Excel Files', desc: 'Invoices & billing',  color: '#16a34a' },
            { icon: FileText, label: 'PDF Files', desc: 'Scanned documents',    color: '#dc2626' },
          ].map(({ icon: Icon, label, desc, color }) => (
            <div className="card-sm flex items-center gap-3" key={label}>
              <div style={{
                width: 40, height: 40, borderRadius: 8,
                background: `${color}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Icon size={18} color={color} />
              </div>
              <div>
                <div className="font-semibold" style={{ fontSize: 13 }}>{label}</div>
                <div className="text-sm text-muted">{desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Uploaded files */}
        <div className="card">
          <h2 className="font-bold mb-4" style={{ fontSize: 15 }}>Recent Uploads</h2>
          {uploadedFiles.length === 0 ? (
            <div className="text-center text-muted" style={{ padding: '24px 0' }}>
              No files uploaded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {uploadedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3"
                  style={{
                    padding: '12px 14px',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    background: 'var(--border-light)',
                  }}
                >
                  <FileText size={18} color={file.status === 'error' ? 'var(--danger)' : 'var(--primary)'} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold" style={{ fontSize: 13 }}>{file.name}</div>
                    <div className="text-sm text-muted">{file.size} · {file.date}</div>
                  </div>
                  {file.status === 'success' ? (
                    <CheckCircle size={17} color="var(--success)" />
                  ) : (
                    <AlertCircle size={17} color="var(--danger)" />
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    id={`remove-file-${idx}`}
                    onClick={() => removeFile(idx)}
                    style={{ padding: '4px 8px', border: 'none' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
