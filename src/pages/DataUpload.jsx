import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import { Upload, FileText, CheckCircle, X, AlertCircle, CloudUpload, Zap } from 'lucide-react'
import { useRef } from 'react'
import useStore from '../store/useStore'

export default function DataUpload() {
  const [dragging, setDragging] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState([])
  const fileRef = useRef(null)
  const { uploadAndScan, isScanning, error } = useStore()
  const [result, setResult] = useState(null)
  const [isResetting, setIsResetting] = useState(false)

  const handleReset = async () => {
    if (!window.confirm("Are you sure you want to delete all uploaded data and clear the database?")) return;
    setIsResetting(true);
    try {
      await fetch('http://localhost:8000/api/reset', { method: 'DELETE' });
      setUploadedFiles([]);
      setResult(null);
      alert("Database and uploaded files successfully deleted from the server.");
    } catch (e) {
      console.error(e);
      alert("Failed to reset database.");
    } finally {
      setIsResetting(false);
    }
  }

  const handleFiles = async (files) => {
    const fileArr = Array.from(files)
    const localFiles = fileArr.map(f => ({
      name: f.name,
      size: `${(f.size / 1024).toFixed(0)} KB`,
      status: 'uploading',
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    }))
    setUploadedFiles(prev => [...localFiles, ...prev])

    try {
      const res = await uploadAndScan(fileArr)
      setResult(res)
      setUploadedFiles(prev =>
        prev.map((f, i) =>
          i < localFiles.length ? { ...f, status: 'success' } : f
        )
      )
    } catch (err) {
      setUploadedFiles(prev =>
        prev.map((f, i) =>
          i < localFiles.length ? { ...f, status: 'error' } : f
        )
      )
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const removeFile = (idx) => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))

  return (
    <div className="main-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TopBar title="Data Upload" />
        <button 
          onClick={handleReset} 
          disabled={isResetting}
          style={{ 
            marginRight: 24, 
            padding: '8px 16px', 
            background: 'var(--danger-bg)', 
            color: 'var(--danger)', 
            border: '1px solid #fecaca', 
            borderRadius: 8, 
            fontWeight: 600,
            cursor: isResetting ? 'not-allowed' : 'pointer',
            opacity: isResetting ? 0.7 : 1
          }}
        >
          {isResetting ? "Deleting..." : "Delete All Uploaded Data"}
        </button>
      </div>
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
            accept=".csv,.json"
            style={{ display: 'none' }}
            onChange={(e) => handleFiles(e.target.files)}
            id="file-input"
          />
          <div className="upload-zone-icon">
            <CloudUpload size={26} />
          </div>
          {isScanning ? (
            <div>
              <div className="font-semibold mb-2" style={{ fontSize: 15 }}>
                <span style={{ animation: 'pulse 1s infinite', display: 'inline-block' }}>🤖</span>
                {' '}AI Pipeline Running…
              </div>
              <div className="text-sm text-muted">Ingestion → Detection → Decision → Action</div>
            </div>
          ) : (
            <div>
              <div className="font-semibold mb-2" style={{ fontSize: 15 }}>
                Drop files here or <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>browse</span>
              </div>
              <div className="text-sm text-muted">Supports CSV, JSON — max 50 MB</div>
            </div>
          )}
        </div>

        {/* Pipeline stages */}
        {isScanning && (
          <div className="card mb-6 fade-in">
            <h2 className="font-bold mb-4" style={{ fontSize: 14 }}>🔄 Pipeline Progress</h2>
            <div style={{ display: 'flex', gap: 0, alignItems: 'center' }}>
              {['Ingestion', 'Detection', 'Decision (LLM)', 'Action'].map((step, i) => (
                <React.Fragment key={step}>
                  <div style={{
                    flex: 1, padding: '8px 12px', borderRadius: 8,
                    background: 'var(--primary-bg)', border: '1px solid var(--primary)',
                    textAlign: 'center', fontSize: 12.5, fontWeight: 600, color: 'var(--primary)',
                    animation: 'pulse 1.5s infinite',
                    animationDelay: `${i * 0.3}s`,
                  }}>
                    {step}
                  </div>
                  {i < 3 && <div style={{ width: 20, height: 2, background: 'var(--border)', flexShrink: 0 }} />}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Result summary */}
        {result && !isScanning && (
          <div className="card mb-6 fade-in" style={{ background: 'var(--success-bg)', border: '1px solid #bbf7d0' }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--success)' }}>
              ✅ Pipeline Complete
            </div>
            <div style={{ fontSize: 13.5 }}>
              <strong>{result.transactions_ingested}</strong> transactions ingested → {' '}
              <strong>{result.message}</strong>
            </div>
          </div>
        )}

        {error && (
          <div className="card mb-6" style={{ background: 'var(--danger-bg)', border: '1px solid #fecaca' }}>
            <div style={{ fontWeight: 600, color: 'var(--danger)', fontSize: 13.5 }}>
              ❌ Error: {error}
            </div>
            <div className="text-sm text-muted mt-2">Is the backend server running on port 8000?</div>
          </div>
        )}

        {/* Supported formats */}
        <div className="grid-3 mb-6">
          {[
            { label: 'CSV Files', desc: 'Transaction exports', color: '#2563eb' },
            { label: 'JSON Files', desc: 'API/system exports', color: '#16a34a' },
            { label: 'Sample Data', desc: 'Use backend/data/sample_transactions.csv', color: '#7c3aed' },
          ].map(({ label, desc, color }) => (
            <div className="card-sm flex items-center gap-3" key={label}>
              <div style={{
                width: 40, height: 40, borderRadius: 8,
                background: `${color}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <FileText size={18} color={color} />
              </div>
              <div>
                <div className="font-semibold" style={{ fontSize: 13 }}>{label}</div>
                <div className="text-sm text-muted">{desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Uploaded files */}
        {uploadedFiles.length > 0 && (
          <div className="card">
            <h2 className="font-bold mb-4" style={{ fontSize: 15 }}>Uploaded Files</h2>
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
                  {file.status === 'uploading' && (
                    <span className="badge badge-primary" style={{ animation: 'pulse 1s infinite' }}>Uploading…</span>
                  )}
                  {file.status === 'success' && <CheckCircle size={17} color="var(--success)" />}
                  {file.status === 'error' && <AlertCircle size={17} color="var(--danger)" />}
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
          </div>
        )}
      </div>
    </div>
  )
}
