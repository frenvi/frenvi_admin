import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, MessageSquareText, Pencil, RefreshCw, X } from 'lucide-react';
import {
  approveBoon,
  fetchPendingBoons,
  rejectBoon,
  sendBoonFeedback,
  updateBoon
} from '../services/api';

const FEEDBACK_ISSUES = [
  { value: '', label: 'Select a common issue…' },
  { value: 'Images not good — please upload clear outlet / work photos.', label: 'Images not good' },
  { value: 'Images are blurry, dark, or cropped. Please re-upload clear photos.', label: 'Images blurry / dark' },
  { value: 'Wrong or unrelated images. Please upload photos of this outlet / role.', label: 'Wrong / unrelated images' },
  { value: 'Pay is too low for this role and hours. Please raise the amount.', label: 'Pay too low' },
  { value: 'Pay does not match the hours or workload. Please adjust pay.', label: 'Pay does not match hours' },
  { value: 'Location is unclear — add full address and landmark.', label: 'Location unclear' },
  { value: 'Location looks incorrect or outside service area. Please verify address.', label: 'Location incorrect' },
  { value: 'Role / work description is incomplete. Please add clear task details.', label: 'Role / description incomplete' },
  { value: 'Role title does not match the description. Please align both.', label: 'Role title mismatch' },
  { value: 'Date or timing is unclear. Please set a valid start and end time.', label: 'Timing unclear' },
  { value: 'Shift date is in the past or too soon. Please pick a valid date.', label: 'Invalid / past date' },
  { value: 'Shift duration is too short or unrealistic. Please set proper hours.', label: 'Shift too short / long' },
  { value: 'Outlet / brand details missing. Please complete brand and contact info.', label: 'Outlet details missing' },
  { value: 'Contact phone or WhatsApp missing. Please add a reachable number.', label: 'Contact missing' },
  { value: 'Duplicate posting — same shift already listed. Please remove duplicates.', label: 'Duplicate posting' },
  { value: 'Inappropriate or unsafe content. Please revise to meet Frenvi standards.', label: 'Inappropriate content' },
  { value: 'Personal contact or payment details in description — please remove them.', label: 'Personal info in description' },
  { value: 'Does not meet Frenvi guidelines.', label: 'Does not meet Frenvi guidelines' },
  { value: '__custom__', label: 'Other (type below)' }
];

function formatPay(pay) {
  return `₹${Number(pay || 0).toLocaleString('en-IN')}`;
}

function blankForm(boon = {}) {
  return {
    brand: boon.brand || '',
    role: boon.role || '',
    location: boon.location || '',
    pay: boon.pay != null ? String(boon.pay) : '',
    date: boon.date || '',
    startTime: boon.startTime || '',
    endTime: boon.endTime || '',
    description: boon.description || '',
    feedback: boon.adminFeedback || '',
    issueKey: ''
  };
}

export default function BoonApprovals({ reviewerName = 'Frenvi Admin' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankForm());

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await fetchPendingBoons();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load pending boons');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  const editingBoon = useMemo(
    () => items.find((b) => String(b.id || b._id) === String(editingId)) || null,
    [items, editingId]
  );

  const openEditor = (boon) => {
    const id = boon.id || boon._id;
    setEditingId(id);
    setForm(blankForm(boon));
    setNotice('');
    setError('');
  };

  const closeEditor = () => {
    setEditingId(null);
    setForm(blankForm());
  };

  const onField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const payloadFromForm = () => ({
    reviewedBy: reviewerName,
    brand: form.brand.trim(),
    role: form.role.trim(),
    location: form.location.trim(),
    pay: Number(form.pay),
    date: form.date.trim(),
    startTime: form.startTime.trim(),
    endTime: form.endTime.trim(),
    description: form.description.trim()
  });

  const onIssueSelect = (value) => {
    if (!value) {
      onField('issueKey', '');
      return;
    }
    if (value === '__custom__') {
      setForm((prev) => ({ ...prev, issueKey: value }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      issueKey: value,
      feedback: value
    }));
  };

  const onSendFeedback = async () => {
    if (!editingId) return;
    const feedback = form.feedback.trim();
    if (feedback.length < 4) {
      setError('Select an issue or write feedback so the poster knows what to fix');
      return;
    }
    setBusyId(editingId);
    setError('');
    try {
      // Applies field edits + sets NEEDS_CHANGES (not rejected)
      await sendBoonFeedback(editingId, {
        ...payloadFromForm(),
        feedback,
        reviewedBy: reviewerName
      });
      setItems((prev) => prev.filter((b) => String(b.id || b._id) !== String(editingId)));
      closeEditor();
      setNotice('Feedback sent — Needs changes (poster can edit & resubmit). Not rejected.');
    } catch (err) {
      setError(err.message || 'Could not send feedback');
    } finally {
      setBusyId(null);
    }
  };

  const onApprove = async (boon) => {
    const id = boon.id || boon._id;
    if (!id) return;
    setBusyId(id);
    setError('');
    try {
      if (String(editingId) === String(id)) {
        await updateBoon(id, payloadFromForm());
      }
      await approveBoon(id, reviewerName);
      setItems((prev) => prev.filter((b) => String(b.id || b._id) !== String(id)));
      if (String(editingId) === String(id)) closeEditor();
      setNotice('Boon approved and now live');
    } catch (err) {
      setError(err.message || 'Approve failed');
    } finally {
      setBusyId(null);
    }
  };

  const onReject = async (boon) => {
    const id = boon.id || boon._id;
    if (!id) return;
    // Must reject from the open editor with typed feedback — otherwise the app
    // only got the default "Does not meet Frenvi guidelines" message.
    if (String(editingId) !== String(id)) {
      openEditor(boon);
      setError('Write feedback in Feedback to poster, then tap Reject again');
      return;
    }
    const reason = form.feedback.trim();
    if (reason.length < 4) {
      setError('Write clear feedback before rejecting — the poster sees this in the app');
      return;
    }
    setBusyId(id);
    setError('');
    try {
      await rejectBoon(id, reviewerName, reason);
      setItems((prev) => prev.filter((b) => String(b.id || b._id) !== String(id)));
      closeEditor();
      setNotice('Boon rejected — your feedback was sent to the poster');
    } catch (err) {
      setError(err.message || 'Reject failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="tab-panel active">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Boon approvals</h2>
          <p className="panel-subtitle">
            Edit details, send feedback to posters, or approve to make a boon live.
          </p>
        </div>
        <button className="btn btn-outline" onClick={load} type="button">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error ? <div className="admin-inline-error">{error}</div> : null}
      {notice ? <div className="admin-inline-ok">{notice}</div> : null}

      <div className="boon-review-layout">
        <div className="queue-grid">
          {loading ? (
            <div className="empty-state">
              <h3>Loading pending boons…</h3>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✅</div>
              <h3>No boons waiting for review</h3>
              <p>When a poster submits or resubmits a boon, it appears here.</p>
            </div>
          ) : (
            items.map((boon) => {
              const id = boon.id || boon._id;
              const busy = String(busyId) === String(id);
              const selected = String(editingId) === String(id);
              const imgSrc = boon.photo || boon.outletPhoto || '';
              return (
                <div key={id} className={`queue-card ${selected ? 'is-selected' : ''}`}>
                  <div className="card-top">
                    <div className="candidate-meta">
                      <div className="meta-avatar" style={{ overflow: 'hidden', padding: 0 }}>
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={boon.brand || 'Outlet'}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          '🏪'
                        )}
                      </div>
                      <div>
                        <div className="meta-name">{boon.brand || 'Outlet'}</div>
                        <div className="meta-phone">
                          {boon.posterName || 'Poster'} · +91 {boon.posterPhone || '—'}
                        </div>
                      </div>
                    </div>
                    <div className="wait-timer">
                      <span>Under review</span>
                    </div>
                  </div>

                  {imgSrc ? (
                    <div
                      style={{
                        marginBottom: 10,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid rgba(0,0,0,0.08)',
                        background: '#f8fafc',
                        cursor: 'pointer'
                      }}
                      onClick={() => openEditor(boon)}
                      title="Click to inspect in Review & Edit"
                    >
                      <img
                        src={imgSrc}
                        alt={`${boon.brand || 'Outlet'} photo`}
                        style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  ) : null}

                  <div className="designation-badge">{boon.role || 'Open boon'}</div>

                  <div className="card-chips">
                    <span className="chip">{boon.location || 'Location pending'}</span>
                    <span className="chip">
                      {boon.date || 'Today'} · {boon.startTime || '—'}–{boon.endTime || '—'}
                    </span>
                    <span className="chip">{formatPay(boon.pay)}</span>
                  </div>

                  {boon.description ? (
                    <p className="boon-desc">{boon.description}</p>
                  ) : null}

                  <div className="boon-card-actions">
                    <button
                      className="btn btn-outline"
                      type="button"
                      disabled={busy}
                      onClick={() => openEditor(boon)}
                    >
                      <Pencil size={16} />
                      Edit / Feedback
                    </button>
                    <button
                      className="btn btn-primary"
                      type="button"
                      disabled={busy}
                      onClick={() => onApprove(boon)}
                    >
                      <Check size={16} />
                      <span>{busy && !selected ? 'Saving…' : 'Approve'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <aside className={`boon-editor ${editingBoon ? 'is-open' : ''}`}>
          {editingBoon ? (
            <>
              <div className="boon-editor-head">
                <div>
                  <h3>Review &amp; edit</h3>
                  <p>Changes save to the boon. Feedback is shown to the poster in the app.</p>
                </div>
                <button className="btn btn-outline" type="button" onClick={closeEditor}>
                  Close
                </button>
              </div>

              {(editingBoon.photo || editingBoon.outletPhoto) ? (
                <div style={{ marginBottom: 14 }}>
                  <a
                    href={editingBoon.photo || editingBoon.outletPhoto}
                    target="_blank"
                    rel="noreferrer"
                    title="Open full image in new tab"
                    style={{ display: 'block', borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)' }}
                  >
                    <img
                      src={editingBoon.photo || editingBoon.outletPhoto}
                      alt={`${editingBoon.brand || 'Outlet'} photo`}
                      style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }}
                    />
                  </a>
                </div>
              ) : null}

              <div className="boon-editor-grid">
                <label>
                  <span>Brand / outlet</span>
                  <input value={form.brand} onChange={(e) => onField('brand', e.target.value)} />
                </label>
                <label>
                  <span>Role</span>
                  <input value={form.role} onChange={(e) => onField('role', e.target.value)} />
                </label>
                <label className="span-2">
                  <span>Location</span>
                  <input value={form.location} onChange={(e) => onField('location', e.target.value)} />
                </label>
                <label>
                  <span>Pay (₹)</span>
                  <input
                    type="number"
                    min="50"
                    value={form.pay}
                    onChange={(e) => onField('pay', e.target.value)}
                  />
                </label>
                <label>
                  <span>Date label</span>
                  <input value={form.date} onChange={(e) => onField('date', e.target.value)} />
                </label>
                <label>
                  <span>Start</span>
                  <input value={form.startTime} onChange={(e) => onField('startTime', e.target.value)} />
                </label>
                <label>
                  <span>End</span>
                  <input value={form.endTime} onChange={(e) => onField('endTime', e.target.value)} />
                </label>
                <label className="span-2">
                  <span>Description</span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => onField('description', e.target.value)}
                  />
                </label>
                <label className="span-2">
                  <span>Issue (easy select)</span>
                  <select
                    className="boon-issue-select"
                    value={form.issueKey || ''}
                    onChange={(e) => onIssueSelect(e.target.value)}
                  >
                    {FEEDBACK_ISSUES.map((opt) => (
                      <option key={opt.value || 'blank'} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="span-2">
                  <span>Feedback to poster</span>
                  <textarea
                    rows={4}
                    placeholder="Select an issue above, or type custom feedback here."
                    value={form.feedback}
                    onChange={(e) => onField('feedback', e.target.value)}
                  />
                </label>
              </div>

              <div className="boon-editor-actions boon-editor-actions--main">
                <button
                  className="btn btn-outline"
                  type="button"
                  disabled={String(busyId) === String(editingId)}
                  onClick={onSendFeedback}
                  title="Ask poster to fix — status becomes Needs changes (not rejected)"
                >
                  <MessageSquareText size={16} />
                  Send feedback
                </button>
                <button
                  className="btn btn-outline btn-reject"
                  type="button"
                  disabled={String(busyId) === String(editingId)}
                  onClick={() => onReject(editingBoon)}
                  title="Hard reject — poster sees Not approved"
                >
                  <X size={16} />
                  Reject
                </button>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={String(busyId) === String(editingId)}
                  onClick={() => onApprove(editingBoon)}
                >
                  <Check size={16} />
                  Accept
                </button>
              </div>
            </>
          ) : (
            <div className="boon-editor-empty">
              <Pencil size={22} />
              <h3>Select a boon</h3>
              <p>Open Edit / Feedback to correct details or message the poster.</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
