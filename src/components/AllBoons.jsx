import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, ListChecks, MapPin, Users } from 'lucide-react';
import { fetchAllBoons } from '../services/api';

/** Primary tabs first (Posted / Live / Ongoing / Expired), then the rest of the lifecycle. */
const TABS = [
  { id: 'all', label: 'Posted', color: '#0f172a' },
  { id: 'live', label: 'Live', color: '#16a34a' },
  { id: 'ongoing', label: 'Ongoing', color: '#2563eb' },
  { id: 'expired', label: 'Expired', color: '#64748b' },
  { id: 'pending', label: 'Pending review', color: '#d97706' },
  { id: 'scheduled', label: 'Scheduled', color: '#7c3aed' },
  { id: 'filled', label: 'Filled', color: '#0891b2' },
  { id: 'completed', label: 'Completed', color: '#059669' },
  { id: 'cancelled', label: 'Cancelled', color: '#dc2626' },
  { id: 'rejected', label: 'Rejected', color: '#be123c' }
];

const STAGE_STYLE = Object.fromEntries(TABS.map((t) => [t.id, t.color]));

function fmtMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

function fmtPosted(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function whenLabel(s) {
  const day = s.shiftDateIso || s.date || '';
  return `${day}${day ? ' · ' : ''}${s.startTime || ''} – ${s.endTime || ''}`;
}

export default function AllBoons() {
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('live');
  const [search, setSearch] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data, counts: c } = await fetchAllBoons();
      setRows(data);
      setCounts(c);
      setError('');
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.message || 'Could not load boons');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((s) => {
      if (tab !== 'all' && s.stage !== tab) return false;
      if (!q) return true;
      return [s.brand, s.role, s.location, s.posterName, s.posterPhone, s.designationId]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [rows, tab, search]);

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1280, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ListChecks size={22} color="#e31837" /> All Boons
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            Every boon posted — what is live right now, what is ongoing, and what has expired.
            {updatedAt && ` Updated ${updatedAt.toLocaleTimeString('en-IN')}.`}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 10,
            border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: '#0f172a'
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontWeight: 700, fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Headline counters */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
        {TABS.slice(0, 4).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              textAlign: 'left', padding: '14px 16px', borderRadius: 14, cursor: 'pointer', background: '#fff',
              border: `2px solid ${tab === t.id ? t.color : '#e2e8f0'}`,
              boxShadow: tab === t.id ? `0 4px 14px ${t.color}22` : 'none'
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.4 }}>{t.label}</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: t.color, lineHeight: 1.1, marginTop: 4 }}>
              {counts[t.id] || 0}
            </div>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 320 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, role, poster, location…"
            style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: '8px 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 800, cursor: 'pointer',
                border: `1.5px solid ${active ? t.color : '#cbd5e1'}`,
                background: active ? t.color : '#fff',
                color: active ? '#fff' : '#334155'
              }}
            >
              {t.label} ({t.id === 'all' ? counts.all || 0 : counts[t.id] || 0})
            </button>
          );
        })}
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 900 }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569' }}>
                {['Boon', 'Poster', 'Pay', 'Shift time', 'Doers', 'Posted', 'Status'].map((h) => (
                  <th key={h} style={{ padding: '11px 14px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.4, borderBottom: '1px solid #e2e8f0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>Loading boons…</td></tr>
              )}
              {!loading && visible.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>No boons in this view.</td></tr>
              )}
              {visible.map((s) => {
                const color = STAGE_STYLE[s.stage] || '#64748b';
                const need = s.workersNeeded || 1;
                const label = (TABS.find((t) => t.id === s.stage) || {}).label || s.status;
                return (
                  <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9', verticalAlign: 'top' }}>
                    <td style={{ padding: '12px 14px', minWidth: 220 }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{s.role}</div>
                      <div style={{ color: '#475569', fontWeight: 600 }}>{s.brand}</div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4, marginTop: 3, color: '#64748b', fontSize: 12 }}>
                        <MapPin size={12} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{s.location}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{s.posterName || '—'}</div>
                      <div style={{ color: '#64748b', fontSize: 12 }}>{s.posterPhone}</div>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{fmtMoney(s.pay)}</div>
                      <div style={{ color: '#64748b', fontSize: 12 }}>{s.durationHours || '—'} hrs</div>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: '#334155' }}>{whenLabel(s)}</td>
                    <td style={{ padding: '12px 14px', minWidth: 130 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 800, color: '#0f172a' }}>
                        <Users size={13} /> {s.acceptedCount || 0}/{need}
                      </div>
                      {(s.acceptedWorkers || []).map((w) => (
                        <div key={w.phone} style={{ color: '#64748b', fontSize: 12 }}>{w.name || w.phone}</div>
                      ))}
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: '#475569' }}>{fmtPosted(s.createdAt)}</td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'inline-block', padding: '4px 11px', borderRadius: 999, fontSize: 12, fontWeight: 800, color, background: `${color}18`, border: `1px solid ${color}40` }}>
                        {label}
                      </span>
                      {s.boosted && stageIsOpen(s.stage) && (
                        <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 800, color: '#d97706' }}>⚡ Boosted</span>
                      )}
                      {s.cancelledBy && (
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>by {s.cancelledBy.toLowerCase()}</div>
                      )}
                      {s.stage === 'completed' && (
                        <div style={{ fontSize: 11, color: '#475569', marginTop: 4, lineHeight: 1.35 }}>
                          Doer: {s.paymentStatus === 'CONFIRMED' ? (s.paymentMethod || 'marked') : 'waiting'}
                          <br />
                          Poster: {s.posterPaymentStatus === 'CONFIRMED' ? (s.posterPaymentMethod || 'confirmed') : (s.paymentStatus === 'CONFIRMED' ? 'waiting' : 'after doer')}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div style={{ marginTop: 10, fontSize: 12, color: '#94a3b8' }}>
        Showing {visible.length} of {rows.length} boons · auto-refreshes every 8 seconds
      </div>
    </div>
  );
}

function stageIsOpen(stage) {
  return stage === 'live' || stage === 'scheduled';
}
