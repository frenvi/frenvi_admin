import React, { useEffect, useState } from 'react';
import { IndianRupee, RefreshCw, RotateCcw, Save } from 'lucide-react';
import { fetchPricing, savePricing, resetPricing } from '../services/api';

function blankRow(hours) {
  return {
    hours,
    feePercent: 10,
    newbiePayout: 0,
    skilledPayout: 0,
    posterPaysNewbie: 0,
    posterPaysSkilled: 0,
    feeNewbie: 0,
    feeSkilled: 0,
    active: true,
    autoCompute: true
  };
}

function recomputeRow(row) {
  const pct = Math.max(0, Math.min(99.9, Number(row.feePercent) || 0)) / 100;
  const np = Math.round(Number(row.newbiePayout) || 0);
  const sp = Math.round(Number(row.skilledPayout) || 0);
  const posterN = pct >= 1 ? np : Math.round(np / (1 - pct));
  const posterS = pct >= 1 ? sp : Math.round(sp / (1 - pct));
  return {
    ...row,
    newbiePayout: np,
    skilledPayout: sp,
    posterPaysNewbie: posterN,
    posterPaysSkilled: posterS,
    feeNewbie: Math.max(0, posterN - np),
    feeSkilled: Math.max(0, posterS - sp)
  };
}

export default function PricingPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPricing();
      setRows(
        (Array.isArray(data) ? data : []).map((r) => ({
          ...blankRow(r.hours),
          ...r,
          autoCompute: true
        }))
      );
    } catch (err) {
      setError(err.message || 'Could not load pricing');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onField = (hours, key, value) => {
    setOk('');
    setRows((prev) =>
      prev.map((r) => {
        if (Number(r.hours) !== Number(hours)) return r;
        const next = { ...r, [key]: value === '' ? '' : Number(value) };
        if (['feePercent', 'newbiePayout', 'skilledPayout'].includes(key) && next.autoCompute) {
          return recomputeRow(next);
        }
        return next;
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setOk('');
    try {
      const payload = rows.map((r) => recomputeRow({ ...r, autoCompute: true }));
      const data = await savePricing(payload);
      setRows(data.map((r) => ({ ...blankRow(r.hours), ...r, autoCompute: true })));
      setOk('Pricing saved — app will use these floors');
    } catch (err) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Restore launch pricing table (1h–9h)?')) return;
    setSaving(true);
    setError('');
    setOk('');
    try {
      const data = await resetPricing();
      setRows(data.map((r) => ({ ...blankRow(r.hours), ...r, autoCompute: true })));
      setOk('Restored launch pricing');
    } catch (err) {
      setError(err.message || 'Reset failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pricing-panel">
      <div className="pricing-head">
        <div>
          <h2 className="pricing-title">
            <IndianRupee size={18} /> Launch pricing
          </h2>
          <p className="pricing-sub">
            Floors for boon length × skill. Posters can raise worker payout, not reduce below floor.
          </p>
        </div>
        <div className="pricing-actions">
          <button type="button" className="ghost-btn" onClick={load} disabled={loading || saving}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="ghost-btn" onClick={handleReset} disabled={saving}>
            <RotateCcw size={14} /> Restore launch
          </button>
          <button type="button" className="primary-btn" onClick={handleSave} disabled={saving || loading}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save table'}
          </button>
        </div>
      </div>

      {error && <div className="pricing-banner err">{error}</div>}
      {ok && <div className="pricing-banner ok">{ok}</div>}

      <div className="pricing-table-wrap">
        <table className="pricing-table">
          <thead>
            <tr>
              <th>Hours</th>
              <th>Fee %</th>
              <th>Newbie payout</th>
              <th>Skilled payout</th>
              <th>Poster pays (N)</th>
              <th>Poster pays (S)</th>
              <th>Fee (N)</th>
              <th>Fee (S)</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="pricing-empty">
                  Loading pricing…
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr key={r.hours}>
                  <td className="pricing-hours">{r.hours}h</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      step="1"
                      value={r.feePercent}
                      onChange={(e) => onField(r.hours, 'feePercent', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={r.newbiePayout}
                      onChange={(e) => onField(r.hours, 'newbiePayout', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={r.skilledPayout}
                      onChange={(e) => onField(r.hours, 'skilledPayout', e.target.value)}
                    />
                  </td>
                  <td className="pricing-ro">₹{Number(r.posterPaysNewbie || 0).toLocaleString('en-IN')}</td>
                  <td className="pricing-ro">₹{Number(r.posterPaysSkilled || 0).toLocaleString('en-IN')}</td>
                  <td className="pricing-ro">₹{Number(r.feeNewbie || 0).toLocaleString('en-IN')}</td>
                  <td className="pricing-ro">₹{Number(r.feeSkilled || 0).toLocaleString('en-IN')}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
