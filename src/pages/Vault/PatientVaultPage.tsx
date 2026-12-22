import React, { useState } from 'react';
import {
  Search,
  FolderLock,
  Clock,
  FileText,
  Image as ImageIcon,
  Send,
  Upload,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';

export const PatientVaultPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [vaultData, setVaultData] = useState<any>(null);

  // Send report state
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [manualFileUrl, setManualFileUrl] = useState('');
  const [sending, setSending] = useState(false);

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = username.trim().replace(/^@/, '');
    if (!clean) {
      toast.error('Please enter patient username');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getPatientVault(clean);
      setVaultData(res);
      toast.success('24-Hour Patient Vault unlocked!');
    } catch (err: any) {
      setVaultData(null);
      setErrorMsg(err.message || 'Cannot access patient vault');
    } finally {
      setLoading(false);
    }
  };

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultData?.patient?.userName) return;
    if (!reportTitle.trim()) {
      toast.error('Please enter a report title');
      return;
    }
    if (!selectedFile && !manualFileUrl.trim()) {
      toast.error('Please select a PDF/Image file or enter a file URL');
      return;
    }

    setSending(true);
    try {
      let fileUrl = manualFileUrl.trim();
      let fileType = 'application/pdf';

      if (selectedFile) {
        const uploaded = await api.uploadFileToS3(selectedFile);
        fileUrl = uploaded.url;
        fileType = uploaded.fileType;
      } else if (/\.(png|jpg|jpeg|webp)$/i.test(fileUrl)) {
        fileType = 'image/jpeg';
      }

      const res = await api.sendReportToVault({
        username: vaultData.patient.userName,
        title: reportTitle.trim(),
        description: reportDesc.trim(),
        fileUrl,
        fileType,
        date: reportDate,
      });

      if (res.success) {
        toast.success(res.message || 'Report sent to patient for approval!');
        setReportTitle('');
        setReportDesc('');
        setSelectedFile(null);
        setManualFileUrl('');
        handleLookup();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to send report');
    } finally {
      setSending(false);
    }
  };

  const formatRemaining = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m remaining`;
  };

  return (
    <div className="page-container">
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 800 }}>
          Patient Vault Access &amp; Report Delivery
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Enter patient username to access their Prescription Vault (valid for 24 hours from Hospital Circle token generation) and send medical reports for approval.
        </p>
      </div>

      {/* Username Lookup */}
      <div className="panel" style={{ padding: '20px', marginBottom: '20px' }}>
        <form onSubmit={handleLookup} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="Enter patient username (e.g. toufik)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary" style={{ gap: '8px' }}>
            <FolderLock size={16} />
            <span>{loading ? 'Verifying...' : 'Access 24h Vault'}</span>
          </button>
        </form>

        {errorMsg && (
          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            <AlertTriangle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {vaultData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          {/* Left: Patient Info & Permanent Vault */}
          <div className="panel" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '14px',
                borderBottom: '1px solid var(--border-color)',
                marginBottom: '16px',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800 }}>
                  {vaultData.patient?.name} (@{vaultData.patient?.userName})
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Token: <strong>{vaultData.ticket?.ticketNumber}</strong> • Dr. {vaultData.ticket?.doctorName}
                </p>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  color: '#10b981',
                  padding: '6px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                <Clock size={13} />
                {formatRemaining(vaultData.remainingMinutes || 0)}
              </span>
            </div>

            <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>
              Patient Vault Records ({vaultData.prescriptions?.length || 0})
            </h4>

            {(!vaultData.prescriptions || vaultData.prescriptions.length === 0) ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No medical records stored in this patient's vault yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {vaultData.prescriptions.map((rec: any) => {
                  const isPdf = (rec.fileType || '').includes('pdf') || (rec.fileUrl || '').toLowerCase().includes('.pdf');
                  return (
                    <div
                      key={rec._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        {isPdf ? <FileText size={20} color="#ef4444" /> : <ImageIcon size={20} color="#0ea5e9" />}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '13px' }}>{rec.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {rec.doctorHospitalName ? `${rec.doctorHospitalName} • ` : ''}{rec.date}
                          </div>
                        </div>
                      </div>
                      <a
                        href={rec.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ gap: '4px' }}
                      >
                        <span>View</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Send Report to Patient Vault */}
          <div className="panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '4px' }}>
              Send Report to Patient Vault
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Sent like a message to @{vaultData.patient?.userName}. Once the patient approves it, the report stays permanently in their Vault.
            </p>

            <form onSubmit={handleSendReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label className="form-label">Report Title *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. CBC Blood Test Report / X-Ray"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">Report Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Upload Report File (PDF / Image)</label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 14px',
                    border: '1px dashed var(--primary-400)',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  <Upload size={16} />
                  <span>{selectedFile ? selectedFile.name : 'Choose PDF or Image file...'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              {!selectedFile && (
                <div>
                  <label className="form-label">Or Paste Report File URL</label>
                  <input
                    type="url"
                    className="form-input"
                    placeholder="https://..."
                    value={manualFileUrl}
                    onChange={(e) => setManualFileUrl(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label className="form-label">Doctor / Lab Note (Optional)</label>
                <textarea
                  rows={2}
                  className="form-input"
                  placeholder="e.g. All values are normal. Follow up after 7 days."
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                />
              </div>

              <button type="submit" disabled={sending} className="btn btn-primary" style={{ gap: '8px' }}>
                <Send size={15} />
                <span>{sending ? 'Sending...' : 'Send Report for Patient Approval'}</span>
              </button>
            </form>

            {/* Sent Reports History */}
            {vaultData.sentReports?.length > 0 && (
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '10px' }}>
                  Sent Reports Status
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {vaultData.sentReports.map((sr: any) => (
                    <div
                      key={sr._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '12px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: 'var(--bg-app)',
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{sr.title}</span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: 700,
                          color:
                            sr.status === 'approved'
                              ? '#10b981'
                              : sr.status === 'rejected'
                              ? '#ef4444'
                              : '#f59e0b',
                        }}
                      >
                        {sr.status === 'approved' ? (
                          <CheckCircle2 size={13} />
                        ) : sr.status === 'rejected' ? (
                          <XCircle size={13} />
                        ) : (
                          <Clock size={13} />
                        )}
                        {sr.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
