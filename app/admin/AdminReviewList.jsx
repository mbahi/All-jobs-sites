'use client';

import { useState } from 'react';

const buttonStyle = { padding: '8px 12px', borderRadius: 6, border: 'none', background: '#4f7cff', color: '#fff', cursor: 'pointer', fontSize: 13 };
const textareaStyle = { width: '100%', minHeight: 160, padding: 10, borderRadius: 6, border: '1px solid #333', background: '#1a1d23', color: '#e6e8eb', fontFamily: 'inherit' };

const STATUS_COLORS = {
  pending_payment: '#6b7280', queued: '#e0a030', admin_review: '#4f7cff',
  approved: '#3ec28f', delivered: '#3ec28f', rejected: '#e37373',
};

export default function AdminReviewList({ requests }) {
  const [drafts, setDrafts] = useState({});
  const [statusMsg, setStatusMsg] = useState({});

  async function save(id, patch) {
    setStatusMsg((s) => ({ ...s, [id]: 'Saving…' }));
    const res = await fetch(`/api/admin/revamp/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch),
    });
    const data = await res.json();
    setStatusMsg((s) => ({ ...s, [id]: res.ok ? 'Saved.' : `Error: ${data.error}` }));
  }

  const queued = requests.filter((r) => ['queued', 'admin_review'].includes(r.status));
  const others = requests.filter((r) => !['queued', 'admin_review'].includes(r.status));

  return (
    <>
      <h2 style={{ fontSize: 14, color: '#9aa1ac', marginBottom: 12 }}>Needs review ({queued.length})</h2>
      {queued.map((r) => (
        <div key={r.id} style={{ border: '1px solid #333', borderRadius: 8, padding: 16, marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>
            <b>Target role:</b> {r.target_role} · <span style={{ color: STATUS_COLORS[r.status] }}>{r.status}</span>
          </div>
          <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>
            Original CV ({r.cv_uploads?.file_name}):
            <div style={{ maxHeight: 120, overflow: 'auto', background: '#14171c', padding: 8, borderRadius: 4, marginTop: 4, whiteSpace: 'pre-wrap' }}>
              {r.cv_uploads?.raw_text}
            </div>
          </div>
          <label style={{ fontSize: 12, color: '#9aa1ac', display: 'block', marginBottom: 4 }}>Draft revamped CV (paste/write the revamp here)</label>
          <textarea
            style={textareaStyle}
            defaultValue={r.draft_text || ''}
            onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button onClick={() => save(r.id, { draftText: drafts[r.id] ?? r.draft_text, status: 'admin_review' })} style={buttonStyle}>Save draft</button>
            <button onClick={() => save(r.id, { draftText: drafts[r.id] ?? r.draft_text, status: 'delivered' })} style={{ ...buttonStyle, background: '#3ec28f' }}>Approve & deliver</button>
            <button onClick={() => save(r.id, { status: 'rejected' })} style={{ ...buttonStyle, background: '#e37373' }}>Reject</button>
          </div>
          {statusMsg[r.id] && <div style={{ fontSize: 12, color: '#9aa1ac', marginTop: 8 }}>{statusMsg[r.id]}</div>}
        </div>
      ))}
      {queued.length === 0 && <p style={{ color: '#6b7280' }}>Nothing waiting on review.</p>}

      <h2 style={{ fontSize: 14, color: '#9aa1ac', marginTop: 24, marginBottom: 12 }}>All requests</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ textAlign: 'left', color: '#9aa1ac' }}>
            <th style={{ padding: '4px 8px' }}>Target role</th>
            <th style={{ padding: '4px 8px' }}>Status</th>
            <th style={{ padding: '4px 8px' }}>Payment</th>
          </tr>
        </thead>
        <tbody>
          {others.map((r) => (
            <tr key={r.id} style={{ borderTop: '1px solid #262a33' }}>
              <td style={{ padding: '6px 8px' }}>{r.target_role}</td>
              <td style={{ padding: '6px 8px', color: STATUS_COLORS[r.status] }}>{r.status}</td>
              <td style={{ padding: '6px 8px' }}>{r.payment_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
