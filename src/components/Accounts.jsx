import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw, Wallet, ArrowRight, TrendingUp, Receipt,
  Ban, Clock, AlertTriangle, Landmark, HandCoins
} from 'lucide-react';
import { fetchAccounts } from '../services/api';

const PERIODS = [
  { days: 1, label: 'Today' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 0, label: 'All time' }
];

const TYPE_STYLE = {
  acceptance_fee: { color: '#2563eb', label: 'Acceptance fee' },
  no_show_penalty: { color: '#d97706', label: 'No-show penalty' },
  late_cancel_fee: { color: '#dc2626', label: 'Late cancel fee' },
  topup: { color: '#059669', label: 'Wallet top-up' },
  settlement: { color: '#7c3aed', label: 'Dues paid' }
};

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true
  });
}

const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 18 };
const sectionTitle = { margin: '26px 0 12px', fontSize: 15, fontWeight: 800, color: '#0f172a', letterSpacing: 0.2 };

function Stat({ icon: Icon, color, label, value, hint, big }) {
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#64748b', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.4 }}>
        {Icon && (
          <span style={{ width: 28, height: 28, borderRadius: 8, background: `${color}18`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={15} color={color} />
          </span>
        )}
        {label}
      </div>
      <div style={{ fontSize: big ? 32 : 26, fontWeight: 900, color, lineHeight: 1.1 }}>{value}</div>
      {hint && <div style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.4 }}>{hint}</div>}
    </div>
  );
}

export default function Accounts() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('ledger');
  const [ledgerFilter, setLedgerFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchAccounts(days));
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load accounts');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const s = data?.summary;
  const ledger = useMemo(() => {
    const rows = data?.ledger || [];
    return ledgerFilter === 'all' ? rows : rows.filter((r) => r.type === ledgerFilter);
  }, [data, ledgerFilter]);

  const maxDaily = useMemo(
    () => Math.max(1, ...(data?.daily || []).map((d) => Math.max(d.gross, d.frenvi))),
    [data]
  );

  const platformPct = s && s.posterPaid > 0 ? Math.round((s.frenviFromBoons / s.posterPaid) * 100) : 0;

  return (
    <div style={{ padding: '20px 24px 40px', maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={22} color="#e31837" /> Accounts
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            Where every rupee goes — what posters paid, what doers earned and what Frenvi kept.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: 999, padding: 4 }}>
            {PERIODS.map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => setDays(p.days)}
                style={{
                  padding: '7px 14px', borderRadius: 999, border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: 12.5,
                  background: days === p.days ? '#0f172a' : 'transparent',
                  color: days === p.days ? '#fff' : '#475569'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: '#0f172a' }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontWeight: 700, fontSize: 13 }}>
          {error}
        </div>
      )}
      {!s && loading && <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading accounts…</div>}

      {s && (
        <>
          {/* 1. Money flow */}
          <h3 style={sectionTitle}>1 · Money flow on completed boons ({data.period.label})</h3>
          <div style={{ ...card, padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 180px' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Posters paid</div>
                <div style={{ fontSize: 34, fontWeight: 900, color: '#0f172a' }}>{inr(s.posterPaid)}</div>
                <div style={{ fontSize: 12.5, color: '#64748b' }}>{s.completedBoons} completed boons · {s.completedSlots} doer slots</div>
              </div>
              <ArrowRight size={26} color="#94a3b8" />
              <div style={{ flex: '1 1 180px' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Doers earned</div>
                <div style={{ fontSize: 34, fontWeight: 900, color: '#16a34a' }}>{inr(s.doerEarned)}</div>
                <div style={{ fontSize: 12.5, color: '#64748b' }}>Cash {inr(s.cashPaid)} · UPI {inr(s.upiPaid)}{s.unpaidCompleted ? ` · not confirmed ${inr(s.unpaidCompleted)}` : ''}</div>
              </div>
              <span style={{ fontSize: 26, color: '#94a3b8', fontWeight: 800 }}>+</span>
              <div style={{ flex: '1 1 180px' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Frenvi fee</div>
                <div style={{ fontSize: 34, fontWeight: 900, color: '#e31837' }}>{inr(s.frenviFromBoons)}</div>
                <div style={{ fontSize: 12.5, color: '#64748b' }}>{platformPct}% of what posters paid</div>
              </div>
            </div>
            <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', marginTop: 18, background: '#e2e8f0' }}>
              <div style={{ width: `${s.posterPaid ? (s.doerEarned / s.posterPaid) * 100 : 0}%`, background: '#16a34a' }} />
              <div style={{ width: `${s.posterPaid ? (s.frenviFromBoons / s.posterPaid) * 100 : 0}%`, background: '#e31837' }} />
            </div>
            <div style={{ display: 'flex', gap: 18, marginTop: 8, fontSize: 12, color: '#475569', fontWeight: 700 }}>
              <span><span style={{ color: '#16a34a' }}>●</span> Doers</span>
              <span><span style={{ color: '#e31837' }}>●</span> Frenvi</span>
              {s.pipeline.boons > 0 && (
                <span style={{ marginLeft: 'auto', color: '#2563eb' }}>
                  Coming up: {s.pipeline.boons} accepted boon{s.pipeline.boons > 1 ? 's' : ''} worth {inr(s.pipeline.gross)} (doers {inr(s.pipeline.doerPay)})
                </span>
              )}
            </div>
          </div>

          {/* 2. Frenvi income */}
          <h3 style={sectionTitle}>2 · How much Frenvi earned</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            <Stat big icon={TrendingUp} color="#e31837" label="Total Frenvi income" value={inr(s.frenviRevenue)} hint="Acceptance fees + penalties + late-cancel fees" />
            <Stat icon={Receipt} color="#2563eb" label="Acceptance fees" value={inr(s.acceptanceFees)} hint="Charged to the doer when they accept a boon" />
            <Stat icon={Clock} color="#d97706" label="No-show penalties" value={inr(s.noShowPenalties)} hint={`${s.noShowCount} doer${s.noShowCount === 1 ? '' : 's'} missed an accepted boon (50%)`} />
            <Stat icon={Ban} color="#dc2626" label="Late-cancel fees" value={inr(s.lateCancelFees)} hint={`${s.lateCancelCount} poster${s.lateCancelCount === 1 ? '' : 's'} cancelled within 30 min of start`} />
          </div>

          {/* 3. Cost of cancelled / deleted / expired */}
          <h3 style={sectionTitle}>3 · Cancelled, deleted &amp; expired boons</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
            <Stat icon={Ban} color="#dc2626" label="Cancelled by poster" value={s.cancelled.count} hint={`Boon value ${inr(s.cancelled.value)} · ${s.cancelled.withDoers} had a doer accepted`} />
            <Stat icon={AlertTriangle} color="#b45309" label="Deleted late (₹ fee charged)" value={`${s.lateCancelCount} · ${inr(s.lateCancelFees)}`} hint="Posters who deleted a boon after the free 30-min window" />
            <Stat icon={Clock} color="#64748b" label="Expired, never completed" value={s.expired.count} hint={`Lost boon value ${inr(s.expired.value)}`} />
          </div>

          {/* 4. Wallets & dues */}
          <h3 style={sectionTitle}>4 · Wallets &amp; money still to collect</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            <Stat icon={Landmark} color="#059669" label="Wallet top-ups" value={inr(s.walletTopups)} hint={`${s.topupCount} top-up${s.topupCount === 1 ? '' : 's'} paid in`} />
            <Stat icon={HandCoins} color="#7c3aed" label="Dues collected" value={inr(s.settlementsCollected)} hint="Pending fees and penalties users have paid" />
            <Stat icon={Wallet} color="#0891b2" label="Held in user wallets" value={inr(s.walletLiability)} hint="Current balance across all users (right now)" />
            <Stat icon={AlertTriangle} color="#e31837" label="Still to collect" value={inr(s.dues.total)} hint={`Doer fees ${inr(s.dues.taskFees)} · poster fees ${inr(s.dues.posterPenalties)} (right now)`} />
          </div>

          {/* 5. Daily chart */}
          <h3 style={sectionTitle}>5 · Day by day</h3>
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 170, overflowX: 'auto', paddingBottom: 4 }}>
              {data.daily.map((d) => (
                <div key={d.date} style={{ flex: '1 0 34px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }} title={`${d.date}\nPosters paid ${inr(d.gross)}\nFrenvi income ${inr(d.frenvi)}`}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 130 }}>
                    <div style={{ width: 11, borderRadius: '4px 4px 0 0', background: '#cbd5e1', height: `${(d.gross / maxDaily) * 100}%`, minHeight: d.gross ? 3 : 0 }} />
                    <div style={{ width: 11, borderRadius: '4px 4px 0 0', background: '#e31837', height: `${(d.frenvi / maxDaily) * 100}%`, minHeight: d.frenvi ? 3 : 0 }} />
                  </div>
                  <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 6, fontWeight: 700 }}>{d.date.slice(8)}/{d.date.slice(5, 7)}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 18, marginTop: 8, fontSize: 12, color: '#475569', fontWeight: 700 }}>
              <span><span style={{ color: '#cbd5e1' }}>●</span> Posters paid (completed boons)</span>
              <span><span style={{ color: '#e31837' }}>●</span> Frenvi income</span>
            </div>
          </div>

          {/* 6. Transactions */}
          <h3 style={sectionTitle}>6 · All transactions ({s.transactions})</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {[{ id: 'ledger', label: 'Money in / fees' }, { id: 'boons', label: 'Completed boons' }].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id)}
                style={{
                  padding: '8px 16px', borderRadius: 999, fontWeight: 800, fontSize: 12.5, cursor: 'pointer',
                  border: `1.5px solid ${view === t.id ? '#0f172a' : '#cbd5e1'}`,
                  background: view === t.id ? '#0f172a' : '#fff', color: view === t.id ? '#fff' : '#334155'
                }}
              >
                {t.label}
              </button>
            ))}
            {view === 'ledger' && (
              <select
                value={ledgerFilter}
                onChange={(e) => setLedgerFilter(e.target.value)}
                style={{ marginLeft: 'auto', padding: '8px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontWeight: 700, fontSize: 13 }}
              >
                <option value="all">All types</option>
                {Object.entries(TYPE_STYLE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            )}
          </div>

          <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              {view === 'ledger' ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 760 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569' }}>
                      {['When', 'Type', 'Who', 'Boon', 'Amount'].map((h) => (
                        <th key={h} style={{ padding: '11px 14px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.4, borderBottom: '1px solid #e2e8f0', textAlign: h === 'Amount' ? 'right' : 'left' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.length === 0 && (
                      <tr><td colSpan={5} style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>No transactions in this period.</td></tr>
                    )}
                    {ledger.map((e, i) => {
                      const st = TYPE_STYLE[e.type] || { color: '#64748b' };
                      const income = !['topup', 'settlement'].includes(e.type);
                      return (
                        <tr key={`${e.shiftId}-${e.at}-${i}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '11px 14px', whiteSpace: 'nowrap', color: '#475569' }}>{fmtDate(e.at)}</td>
                          <td style={{ padding: '11px 14px', whiteSpace: 'nowrap' }}>
                            <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, color: st.color, background: `${st.color}18`, border: `1px solid ${st.color}40` }}>{e.label}</span>
                          </td>
                          <td style={{ padding: '11px 14px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{e.who.name || '—'}</div>
                            <div style={{ color: '#94a3b8', fontSize: 12 }}>{e.party} · {e.who.phone}</div>
                          </td>
                          <td style={{ padding: '11px 14px', color: '#334155' }}>
                            {e.brand && e.brand !== 'Frenvi' ? <>{e.role || '—'}<div style={{ color: '#94a3b8', fontSize: 12 }}>{e.brand}</div></> : '—'}
                          </td>
                          <td style={{ padding: '11px 14px', textAlign: 'right', fontWeight: 900, whiteSpace: 'nowrap', color: income ? '#e31837' : '#059669' }}>
                            {income ? '+' : ''}{inr(e.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 880 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', color: '#475569' }}>
                      {['Completed', 'Boon', 'Poster', 'Doer', 'Poster paid', 'Doer earned', 'Frenvi fee', 'Doer marked', 'Poster confirmed'].map((h, i) => (
                        <th key={h} style={{ padding: '11px 14px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.4, borderBottom: '1px solid #e2e8f0', textAlign: i >= 4 && i <= 6 ? 'right' : 'left' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.boons.length === 0 && (
                      <tr><td colSpan={9} style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>No completed boons in this period.</td></tr>
                    )}
                    {data.boons.map((b) => (
                      <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '11px 14px', whiteSpace: 'nowrap', color: '#475569' }}>{fmtDate(b.at)}</td>
                        <td style={{ padding: '11px 14px' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a' }}>{b.role}</div>
                          <div style={{ color: '#94a3b8', fontSize: 12 }}>{b.brand}</div>
                        </td>
                        <td style={{ padding: '11px 14px' }}>
                          <div style={{ fontWeight: 700 }}>{b.poster.name || '—'}</div>
                          <div style={{ color: '#94a3b8', fontSize: 12 }}>{b.poster.phone}</div>
                        </td>
                        <td style={{ padding: '11px 14px' }}>{b.doers.join(', ') || '—'}</td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', fontWeight: 800 }}>{inr(b.posterPaid)}</td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', fontWeight: 800, color: '#16a34a' }}>{inr(b.doerEarned)}</td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', fontWeight: 800, color: '#e31837' }}>{inr(b.frenviFee)}</td>
                        <td style={{ padding: '11px 14px' }}>{b.doerConfirmed ? (b.doerMethod || b.method || 'Marked') : <span style={{ color: '#94a3b8' }}>Waiting for doer</span>}</td>
                        <td style={{ padding: '11px 14px' }}>{b.posterConfirmed ? (b.posterMethod || 'Confirmed') : <span style={{ color: '#94a3b8' }}>{b.doerConfirmed ? 'Waiting for poster' : 'After doer marks'}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#94a3b8' }}>
            Updated {new Date(data.generatedAt).toLocaleTimeString('en-IN')} · refreshes every 30 seconds · phone numbers are masked
          </div>
        </>
      )}
    </div>
  );
}
