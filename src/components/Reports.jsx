import React, { useCallback, useEffect, useState } from 'react';
import { Phone, Flag, RefreshCw, CheckCircle2, Ban, Clock } from 'lucide-react';
import { fetchAdminReports, updateAdminReport, updateDoerBan } from '../services/api';

function fmtDate(raw) {
  if (!raw) return '—';
  try {
    return new Date(raw).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return String(raw);
  }
}

export default function Reports({ reviewerName = 'Frenvi Admin' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await fetchAdminReports();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load reports');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const setStatus = async (report, status) => {
    const id = report._id || report.id;
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const updated = await updateAdminReport(id, { status, resolvedBy: reviewerName });
      setItems((prev) => prev.map((r) => ((r._id || r.id) === id ? updated : r)));
      setNotice(`Report marked ${status}`);
    } catch (err) {
      setError(err.message || 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const quickBan = async (report, banType) => {
    if (!report.doerPhone) return;
    const days = banType === 'TEMPORARY' ? 7 : 0;
    const label = banType === 'PERMANENT' ? 'Permanently ban' : 'Temporarily ban (7 days)';
    if (!window.confirm(`${label} ${report.doerName || 'Doer'} (+91 ${report.doerPhone})?`)) return;
    const id = report._id || report.id;
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await updateDoerBan(report.doerPhone, {
        banType,
        days,
        reason: `Admin report action: ${report.reason}`
      });
      await updateAdminReport(id, { status: 'RESOLVED', resolvedBy: reviewerName });
      setNotice(`Doer +91 ${report.doerPhone} updated (${banType}) & report resolved`);
      await load();
    } catch (err) {
      setError(err.message || 'Ban action failed');
    } finally {
      setBusyId(null);
    }
  };

  const visible = items.filter((r) => filter === 'ALL' || r.status === filter);
  const openCount = items.filter((r) => r.status === 'OPEN').length;

  return (
    <section className="tab-panel active">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Reports &amp; Escalations</h2>
          <p className="panel-subtitle">
            Review reports from responses, call the poster or doer directly, and resolve or take ban action.
          </p>
        </div>
        <button className="btn btn-outline" onClick={load} type="button">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          ['ALL', `All (${items.length})`],
          ['OPEN', `Open (${openCount})`],
          ['REVIEWED', 'Reviewed'],
          ['RESOLVED', 'Resolved']
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`btn ${filter === key ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? <div className="admin-inline-error">{error}</div> : null}
      {notice ? <div className="admin-inline-ok">{notice}</div> : null}

      {loading ? (
        <div className="empty-state"><h3>Loading reports…</h3></div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Flag size={28} /></div>
          <h3>No reports in this view</h3>
          <p>When a poster reports a doer from Responses, it appears here with call buttons.</p>
        </div>
      ) : (
        <div className="queue-grid">
          {visible.map((r) => {
            const id = r._id || r.id;
            const busy = busyId === id;
            const statusColor =
              r.status === 'RESOLVED' ? '#16a34a' : r.status === 'REVIEWED' ? '#2563eb' : '#dc2626';
            return (
              <div key={id} className="queue-card">
                <div className="card-top">
                  <div className="candidate-meta">
                    <div className="meta-avatar" style={{ background: '#fef2f2', color: '#dc2626' }}>
                      <Flag size={18} />
                    </div>
                    <div>
                      <div className="meta-name">{r.reason}</div>
                      <div className="meta-phone">
                        {r.brand || 'Outlet'} · {r.role || 'Boon'} · ₹{Number(r.pay || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: 999,
                      color: '#fff',
                      background: statusColor
                    }}
                  >
                    {r.status}
                  </span>
                </div>

                {r.note ? (
                  <p className="boon-desc" style={{ marginTop: 8, background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                    “{r.note}”
                  </p>
                ) : null}

                <div className="card-chips" style={{ marginTop: 8 }}>
                  <span className="chip">Reported by: {r.reportedBy}</span>
                  <span className="chip">{fmtDate(r.createdAt)}</span>
                  {r.location ? <span className="chip">{r.location}</span> : null}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
                  <a
                    href={r.posterPhone ? `tel:+91${r.posterPhone}` : undefined}
                    className="btn btn-outline"
                    style={{ textDecoration: 'none', justifyContent: 'center' }}
                  >
                    <Phone size={15} />
                    <span>Call Poster (+91 {r.posterPhone || '—'})</span>
                  </a>
                  <a
                    href={r.doerPhone ? `tel:+91${r.doerPhone}` : undefined}
                    className="btn btn-outline"
                    style={{ textDecoration: 'none', justifyContent: 'center' }}
                  >
                    <Phone size={15} />
                    <span>Call Doer (+91 {r.doerPhone || '—'})</span>
                  </a>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  {r.status !== 'REVIEWED' && r.status !== 'RESOLVED' ? (
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busy}
                      onClick={() => setStatus(r, 'REVIEWED')}
                    >
                      <Clock size={15} />
                      Mark Reviewed
                    </button>
                  ) : null}
                  {r.status !== 'RESOLVED' ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={() => setStatus(r, 'RESOLVED')}
                    >
                      <CheckCircle2 size={15} />
                      Resolve
                    </button>
                  ) : null}
                  {r.doerPhone ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busy}
                        onClick={() => quickBan(r, 'TEMPORARY')}
                        style={{ color: '#c2410c', borderColor: '#fed7aa' }}
                      >
                        <Ban size={15} />
                        7d Ban Doer
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busy}
                        onClick={() => quickBan(r, 'PERMANENT')}
                        style={{ color: '#dc2626', borderColor: '#fecaca' }}
                      >
                        <Ban size={15} />
                        Perm Ban
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
