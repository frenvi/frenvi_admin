import React, { useEffect, useState } from 'react';
import { ShieldAlert, Ban, Clock, CheckCircle2, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { fetchDoerMonitor, updateDoerBan } from '../services/api';

export default function DoerMonitor() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | flagged | banned
  const [banTarget, setBanTarget] = useState(null); // { row, mode: 'TEMPORARY' | 'PERMANENT' }
  const [durationDays, setDurationDays] = useState('3');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDoerMonitor();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load doer monitor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openBanModal = (row, mode) => {
    setBanTarget({ row, mode });
    setDurationDays('3');
    setReason(
      mode === 'TEMPORARY'
        ? `Accepted ${row.acceptedCount} boons, completed ${row.completedCount} (${row.notDoneCount} missed/cancelled)`
        : `Repeated no-shows (${row.notDoneCount} of ${row.acceptedCount} boons not completed)`
    );
  };

  const confirmBan = async () => {
    if (!banTarget) return;
    setSaving(true);
    try {
      const payload = {
        banType: banTarget.mode,
        reason: reason.trim()
      };
      if (banTarget.mode === 'TEMPORARY') {
        const d = Math.max(1, Math.round(Number(durationDays) || 1));
        payload.durationDays = d;
      }
      const res = await updateDoerBan(banTarget.row.phone, payload);
      setMsg(res.message || 'Ban updated');
      setTimeout(() => setMsg(''), 3500);
      setBanTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Could not update ban');
    } finally {
      setSaving(false);
    }
  };

  const handleUnban = async (row) => {
    setSaving(true);
    try {
      const res = await updateDoerBan(row.phone, { banType: 'NONE' });
      setMsg(res.message || 'Ban removed');
      setTimeout(() => setMsg(''), 3500);
      await load();
    } catch (err) {
      setError(err.message || 'Could not remove ban');
    } finally {
      setSaving(false);
    }
  };

  const filtered = rows.filter((r) => {
    if (filter === 'flagged' && !(r.notDoneCount > 0)) return false;
    if (filter === 'banned' && r.banType === 'NONE') return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!String(r.name || '').toLowerCase().includes(q) && !String(r.phone || '').includes(q)) {
        return false;
      }
    }
    return true;
  });

  const totalFlagged = rows.filter((r) => r.notDoneCount > 0).length;
  const totalBanned = rows.filter((r) => r.banType !== 'NONE').length;

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={22} color="#e31837" /> Doer Reliability &amp; Ban Monitor
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            Track boons accepted vs completed vs not done. Temporarily or permanently ban unreliable doers.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px',
            borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff',
            fontWeight: 700, fontSize: 13, cursor: 'pointer', color: '#0f172a'
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {msg && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontWeight: 700, fontSize: 13 }}>
          {msg}
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontWeight: 700, fontSize: 13 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doer name or phone…"
            style={{
              width: '100%', padding: '9px 12px 9px 36px', borderRadius: 10,
              border: '1px solid #cbd5e1', fontSize: 13, outline: 'none', boxSizing: 'border-box'
            }}
          />
        </div>
        {[
          { id: 'all', label: `All Doers (${rows.length})` },
          { id: 'flagged', label: `Missed / Not Done (${totalFlagged})` },
          { id: 'banned', label: `Banned (${totalBanned})` }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            style={{
              padding: '8px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: filter === f.id ? '1.5px solid #0f172a' : '1px solid #cbd5e1',
              background: filter === f.id ? '#0f172a' : '#fff',
              color: filter === f.id ? '#fff' : '#334155'
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 16px rgba(15,23,42,0.04)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.5px' }}>
                <th style={{ padding: '12px 14px' }}>Doer</th>
                <th style={{ padding: '12px 10px' }}>Accepted</th>
                <th style={{ padding: '12px 10px' }}>Completed</th>
                <th style={{ padding: '12px 10px' }}>Not Done / Missed</th>
                <th style={{ padding: '12px 10px' }}>Rate</th>
                <th style={{ padding: '12px 10px' }}>Status</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>Loading doer stats…</td></tr>
              ) : !filtered.length ? (
                <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>No doers match this filter.</td></tr>
              ) : filtered.map((r) => {
                const isTemp = r.banType === 'TEMPORARY';
                const isPerm = r.banType === 'PERMANENT';
                const isBanned = isTemp || isPerm;
                return (
                  <tr key={r.phone} style={{ borderBottom: '1px solid #f1f5f9', background: isBanned ? '#fff5f5' : '#fff' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{r.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>+91 {r.phone}{r.grade ? ` · ${r.grade}` : ''}</div>
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: 800, color: '#0f172a' }}>{r.acceptedCount}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 800, color: '#059669' }}>{r.completedCount}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 800, color: r.notDoneCount > 0 ? '#dc2626' : '#64748b' }}>
                      {r.notDoneCount}
                      {r.cancelledCount > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', marginLeft: 4 }}>
                          ({r.cancelledCount} cancelled)
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: 999, fontSize: 11, fontWeight: 800,
                        background: r.completionRate >= 80 ? '#ecfdf5' : r.completionRate >= 50 ? '#fffbeb' : '#fef2f2',
                        color: r.completionRate >= 80 ? '#047857' : r.completionRate >= 50 ? '#b45309' : '#b91c1c'
                      }}>
                        {r.completionRate}%
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      {isPerm ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 9px', borderRadius: 999, background: '#991b1b', color: '#fff', fontSize: 11, fontWeight: 800 }}>
                          <Ban size={12} /> Permanent Ban
                        </span>
                      ) : isTemp ? (
                        <div>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 9px', borderRadius: 999, background: '#ea580c', color: '#fff', fontSize: 11, fontWeight: 800 }}>
                            <Clock size={12} /> Temp Ban
                          </span>
                          {r.banUntil && (
                            <div style={{ fontSize: 11, color: '#9a3412', marginTop: 3 }}>
                              Until {new Date(r.banUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 9px', borderRadius: 999, background: '#ecfdf5', color: '#047857', fontSize: 11, fontWeight: 800 }}>
                          <CheckCircle2 size={12} /> Active
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {isBanned ? (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleUnban(r)}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 5,
                              padding: '6px 11px', borderRadius: 8, border: 'none',
                              background: '#059669', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer'
                            }}
                          >
                            <ShieldCheck size={14} /> Remove Ban
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => openBanModal(r, 'TEMPORARY')}
                              style={{
                                padding: '6px 10px', borderRadius: 8, border: '1px solid #fdba74',
                                background: '#fff7ed', color: '#c2410c', fontSize: 12, fontWeight: 700, cursor: 'pointer'
                              }}
                            >
                              Temp Ban
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => openBanModal(r, 'PERMANENT')}
                              style={{
                                padding: '6px 10px', borderRadius: 8, border: 'none',
                                background: '#dc2626', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer'
                              }}
                            >
                              Permanent Ban
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {banTarget && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
          }}
          onClick={() => !saving && setBanTarget(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: 18, padding: 22, width: '100%', maxWidth: 420, boxShadow: '0 24px 60px rgba(15,23,42,0.28)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
              {banTarget.mode === 'TEMPORARY' ? 'Temporary Ban' : 'Permanent Ban'} — {banTarget.row.name}
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              +91 {banTarget.row.phone} · Accepted {banTarget.row.acceptedCount}, Completed {banTarget.row.completedCount}, Not Done {banTarget.row.notDoneCount}
            </p>

            {banTarget.mode === 'TEMPORARY' && (
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Ban duration (days)
                </label>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  {[1, 3, 7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDurationDays(String(d))}
                      style={{
                        padding: '5px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                        border: Number(durationDays) === d ? '1.5px solid #0f172a' : '1px solid #cbd5e1',
                        background: Number(durationDays) === d ? '#0f172a' : '#fff',
                        color: Number(durationDays) === d ? '#fff' : '#334155'
                      }}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14, fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
            )}

            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                Reason (shown to user)
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={saving}
                onClick={() => setBanTarget(null)}
                style={{ padding: '9px 16px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={confirmBan}
                style={{
                  padding: '9px 16px', borderRadius: 10, border: 'none',
                  background: banTarget.mode === 'TEMPORARY' ? '#ea580c' : '#dc2626',
                  color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer'
                }}
              >
                {saving ? 'Saving…' : banTarget.mode === 'TEMPORARY' ? `Ban for ${durationDays || 1} days` : 'Confirm Permanent Ban'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
