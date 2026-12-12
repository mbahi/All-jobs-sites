'use client';

import { useState } from 'react';

const buttonStyle = { padding: '10px 12px', borderRadius: 6, border: 'none', background: '#4f7cff', color: '#fff', cursor: 'pointer', fontSize: 14 };
const smallButtonStyle = { ...buttonStyle, padding: '6px 10px', fontSize: 12, background: '#2a2e37' };
const cardStyle = { border: '1px solid #333', borderRadius: 8, padding: 16, marginBottom: 12 };

const STATUS_LABELS = {
  pending_payment: 'Awaiting payment', queued: 'Queued for review', admin_review: 'Being revamped',
  approved: 'Approved', delivered: 'Delivered', rejected: 'Not accepted',
};

export default function DashboardClient({ initialRevampRequests }) {
  const [uploadStatus, setUploadStatus] = useState(null);
  const [cvUploadId, setCvUploadId] = useState(null);
  const [matches, setMatches] = useState(null);
  const [revampRequests, setRevampRequests] = useState(initialRevampRequests);
  const [targetRole, setTargetRole] = useState('');
  const [revampStatus, setRevampStatus] = useState(null);

  async function handleUpload(e) {
    e.preventDefault();
    const file = e.target.elements.file.files[0];
    if (!file) return;
    setUploadStatus('Reading and matching your CV…');
    setMatches(null);
    const body = new FormData();
    body.append('file', file);
    try {
      const res = await fetch('/api/cv/upload', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) { setUploadStatus(`Error: ${data.error}`); return; }
      setCvUploadId(data.cvUploadId);
      setMatches(data.topMatches);
      setUploadStatus(`Scored against ${data.totalListingsScored} recent listings.`);
    } catch (err) {
      setUploadStatus(`Error: ${err.message}`);
    }
  }

  async function requestRevamp(e) {
    e.preventDefault();
    if (!cvUploadId) { setRevampStatus('Upload a CV first.'); return; }
    setRevampStatus('Setting up payment…');
    try {
      const res = await fetch('/api/revamp/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cvUploadId, targetRole }),
      });
      const data = await res.json();
      if (!res.ok) { setRevampStatus(`Error: ${data.error}`); return; }
      window.location.href = data.authorizationUrl;
    } catch (err) {
      setRevampStatus(`Error: ${err.message}`);
    }
  }

  return (
    <div style={{ maxWidth: 640, margin: '40px auto', padding: 24 }}>
      <h1 style={{ fontSize: 20, marginBottom: 24 }}>Job Match NG</h1>

      <div style={cardStyle}>
        <div style={{ marginBottom: 8, fontSize: 14 }}>Upload your CV (PDF or .docx)</div>
        <form onSubmit={handleUpload} style={{ display: 'flex', gap: 8 }}>
          <input type="file" name="file" accept=".pdf,.docx" required style={{ flex: 1, fontSize: 13 }} />
          <button type="submit" style={buttonStyle}>Match</button>
        </form>
        {uploadStatus && <div style={{ fontSize: 12, color: '#9aa1ac', marginTop: 8 }}>{uploadStatus}</div>}
      </div>

      {matches && (
        <div style={cardStyle}>
          <div style={{ marginBottom: 8, fontSize: 14 }}>Top matches</div>
          {matches.length === 0 && <p style={{ color: '#9aa1ac', fontSize: 13 }}>No job listings to match against yet.</p>}
          {matches.map((m) => (
            <div key={m.id} style={{ borderTop: '1px solid #262a33', padding: '8px 0' }}>
              <div style={{ fontSize: 13 }}><b>{m.title}</b> — {m.company} ({m.location})</div>
              <div style={{ fontSize: 12, color: m.score >= 0.5 ? '#3ec28f' : '#e0a030' }}>
                {(m.score * 100).toFixed(0)}% match{m.matched_terms.length ? ` — ${m.matched_terms.slice(0, 6).join(', ')}` : ''}
              </div>
              <a href={m.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#4f7cff' }}>View listing</a>
            </div>
          ))}
          {matches.every((m) => m.score < 0.4) && matches.length > 0 && (
            <p style={{ fontSize: 13, color: '#e0a030', marginTop: 12 }}>
              Your CV isn't matching well against current listings — a revamp might help.
            </p>
          )}
        </div>
      )}

      <div style={cardStyle}>
        <div style={{ marginBottom: 8, fontSize: 14 }}>Request a paid CV revamp</div>
        <form onSubmit={requestRevamp} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text" placeholder="Target role (e.g. Senior Accountant)" value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)} required
            style={{ flex: 1, padding: '10px 12px', borderRadius: 6, border: '1px solid #333', background: '#1a1d23', color: '#e6e8eb' }}
          />
          <button type="submit" style={buttonStyle}>Pay & request</button>
        </form>
        {revampStatus && <div style={{ fontSize: 12, color: '#9aa1ac', marginTop: 8 }}>{revampStatus}</div>}
      </div>

      {revampRequests.length > 0 && (
        <div style={cardStyle}>
          <div style={{ marginBottom: 8, fontSize: 14 }}>Your revamp requests</div>
          {revampRequests.map((r) => (
            <div key={r.id} style={{ borderTop: '1px solid #262a33', padding: '8px 0' }}>
              <div style={{ fontSize: 13 }}><b>{r.target_role}</b> — {STATUS_LABELS[r.status]}</div>
              {r.status === 'delivered' && r.draft_text && (
                <div style={{ maxHeight: 200, overflow: 'auto', background: '#14171c', padding: 8, borderRadius: 4, marginTop: 4, whiteSpace: 'pre-wrap', fontSize: 12 }}>
                  {r.draft_text}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
