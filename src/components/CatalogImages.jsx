import React, { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import {
  fetchCatalog,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  createCatalogCategory,
  updateCatalogCategory,
  deleteCatalogCategory
} from '../services/api';

const TABS = [
  { id: 'userTypes', label: 'Who are you', kind: 'userType', noun: 'profile' },
  { id: 'industries', label: 'Industries', kind: 'industry', noun: 'industry' },
  { id: 'designations', label: 'Designations', kind: 'designation', noun: 'designation' }
];

function fileToDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(file);
  });
}

function ItemCard({ title, subtitle, meta, photo, onEdit, onDelete, onPickImage, busy, extra }) {
  return (
    <div className="catalog-card">
      <div className="catalog-card-media">
        {photo ? <img src={photo} alt={title} loading="lazy" /> : <div className="catalog-card-empty">No image</div>}
      </div>
      <div className="catalog-card-body">
        <div className="catalog-card-title">{title}</div>
        {subtitle ? <div className="catalog-card-sub">{subtitle}</div> : null}
        {meta ? <div className="catalog-card-meta">{meta}</div> : null}
        <div className="catalog-card-actions">
          <label className={`catalog-upload-btn ${busy ? 'is-busy' : ''}`}>
            <ImagePlus size={14} />
            <span>{busy ? 'Working…' : 'Image'}</span>
            <input type="file" accept="image/*" disabled={busy} onChange={onPickImage} hidden />
          </label>
          {extra}
          <button type="button" className="catalog-mini-btn" onClick={onEdit} disabled={busy}>
            <Pencil size={13} /> Edit
          </button>
          <button type="button" className="catalog-mini-btn danger" onClick={onDelete} disabled={busy}>
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/** Shared add/edit dialog for every catalog kind (+ tasks). */
function EditorModal({ editor, industries, userTypes, onClose, onSave, saving }) {
  const { mode, type, item } = editor; // type: userType | industry | designation | category
  const [form, setForm] = useState(() => ({
    title: item?.title || item?.name || '',
    desc: item?.desc || '',
    icon: item?.icon || '',
    status: item?.status || '',
    count: item?.count ?? 0,
    industryId: item?.industryId || (industries[0] && industries[0].id) || '',
    userTypes: Array.isArray(item?.userTypes) ? item.userTypes : []
  }));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(item?.photo || '');
  const [localErr, setLocalErr] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const label = {
    userType: 'Who-are-you profile',
    industry: 'Industry',
    designation: 'Designation',
    category: 'Task'
  }[type];

  const pickFile = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 6 * 1024 * 1024) {
      setLocalErr('Image must be under 6 MB');
      return;
    }
    setLocalErr('');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const toggleUserType = (id) =>
    set(
      'userTypes',
      form.userTypes.includes(id) ? form.userTypes.filter((x) => x !== id) : [...form.userTypes, id]
    );

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setLocalErr(type === 'category' ? 'Task name is required' : 'Title is required');
      return;
    }
    if (type === 'designation' && !form.industryId) {
      setLocalErr('Pick an industry');
      return;
    }
    setLocalErr('');
    const payload = { ...form, title: form.title.trim() };
    if (type === 'category') payload.name = payload.title;
    if (file) payload.photoDataUri = await fileToDataUri(file);
    onSave(payload);
  };

  return (
    <div className="catalog-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="catalog-modal" onSubmit={submit}>
        <div className="catalog-modal-head">
          <h3>
            {mode === 'create' ? 'Add' : 'Edit'} {label}
          </h3>
          <button type="button" className="catalog-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="catalog-modal-body">
          <div className="catalog-form-photo">
            <div className="catalog-form-photo-box">
              {preview ? <img src={preview} alt="" /> : <span>No image</span>}
            </div>
            <label className="catalog-upload-btn catalog-upload-inline">
              <ImagePlus size={14} />
              <span>{preview ? 'Change image' : 'Upload image'}</span>
              <input type="file" accept="image/*" onChange={pickFile} hidden />
            </label>
          </div>

          <label className="catalog-field">
            <span>{type === 'category' ? 'Task name' : 'Title'}</span>
            <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={120} autoFocus />
          </label>

          {type !== 'industry' && (
            <label className="catalog-field">
              <span>Description</span>
              <textarea
                rows={2}
                value={form.desc}
                onChange={(e) => set('desc', e.target.value)}
                maxLength={type === 'designation' ? 300 : 200}
              />
            </label>
          )}

          {type !== 'category' && (
            <label className="catalog-field">
              <span>Icon (emoji, optional)</span>
              <input value={form.icon} onChange={(e) => set('icon', e.target.value)} maxLength={8} />
            </label>
          )}

          {type === 'industry' && (
            <div className="catalog-field-row">
              <label className="catalog-field">
                <span>Status label (optional)</span>
                <input value={form.status} onChange={(e) => set('status', e.target.value)} maxLength={60} />
              </label>
              <label className="catalog-field">
                <span>Count</span>
                <input
                  type="number"
                  min="0"
                  value={form.count}
                  onChange={(e) => set('count', e.target.value)}
                />
              </label>
            </div>
          )}

          {type === 'designation' && (
            <>
              <label className="catalog-field">
                <span>Industry</span>
                <select value={form.industryId} onChange={(e) => set('industryId', e.target.value)}>
                  {industries.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.title}
                    </option>
                  ))}
                </select>
              </label>
              <div className="catalog-field">
                <span>Shown to (leave empty = everyone)</span>
                <div className="catalog-chip-row">
                  {userTypes.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      className={`catalog-chip ${form.userTypes.includes(u.id) ? 'on' : ''}`}
                      onClick={() => toggleUserType(u.id)}
                    >
                      {u.title}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {localErr && <div className="pricing-banner err">{localErr}</div>}
        </div>

        <div className="catalog-modal-foot">
          <button type="button" className="ghost-btn" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="catalog-save-btn" disabled={saving}>
            {saving ? 'Saving…' : mode === 'create' ? 'Add' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CatalogImages() {
  const [tab, setTab] = useState('userTypes');
  const [catalog, setCatalog] = useState({ userTypes: [], industries: [], designations: [] });
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [q, setQ] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [expanded, setExpanded] = useState({});
  const [editor, setEditor] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchCatalog();
      setCatalog({
        userTypes: data.userTypes || [],
        industries: data.industries || [],
        designations: data.designations || []
      });
    } catch (err) {
      setError(err.message || 'Could not load catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const tabInfo = TABS.find((t) => t.id === tab);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const match = (text) => !needle || String(text || '').toLowerCase().includes(needle);
    if (tab === 'userTypes') {
      return (catalog.userTypes || []).filter((u) => match(u.title) || match(u.id));
    }
    if (tab === 'industries') {
      return (catalog.industries || []).filter((u) => match(u.title) || match(u.id));
    }
    return (catalog.designations || []).filter(
      (d) =>
        (!industryFilter || d.industryId === industryFilter) &&
        (match(d.title) || match(d.id) || match(d.industry))
    );
  }, [catalog, tab, q, industryFilter]);

  const flash = (msg) => {
    setOk(msg);
    setError('');
  };

  const run = async (key, fn, successMsg) => {
    setBusyKey(key);
    setError('');
    setOk('');
    try {
      await fn();
      if (successMsg) flash(successMsg);
      await load();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setBusyKey('');
    }
  };

  const quickImage = async (e, { kind, id, designationId, categoryId, name }) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Image must be under 6 MB');
      return;
    }
    const key = categoryId ? `category:${designationId}:${categoryId}` : `${kind}:${id}`;
    await run(
      key,
      async () => {
        const photoDataUri = await fileToDataUri(file);
        if (categoryId) await updateCatalogCategory(designationId, categoryId, { photoDataUri });
        else await updateCatalogItem(kind, id, { photoDataUri });
      },
      `Updated image for ${name}`
    );
  };

  const confirmDelete = async (kind, item) => {
    const name = item.title || item.name || item.id;
    if (kind === 'industry') {
      const n = (catalog.designations || []).filter((d) => d.industryId === item.id).length;
      if (n > 0) {
        const all = window.confirm(
          `"${name}" still has ${n} designation${n === 1 ? '' : 's'}.\n\nDelete the industry AND all its designations (and their tasks)? This cannot be undone.`
        );
        if (!all) return;
        await run(`industry:${item.id}`, () => deleteCatalogItem(kind, item.id, { cascade: true }), `Deleted ${name} and its designations`);
        return;
      }
    }
    if (!window.confirm(`Delete "${name}"? It will disappear from the app. This cannot be undone.`)) return;
    await run(`${kind}:${item.id}`, () => deleteCatalogItem(kind, item.id), `Deleted ${name}`);
  };

  const saveEditor = async (payload) => {
    const { mode, type, item, designationId } = editor;
    setSaving(true);
    setError('');
    setOk('');
    try {
      if (type === 'category') {
        if (mode === 'create') {
          await createCatalogCategory({ designationId, name: payload.name, desc: payload.desc, photoDataUri: payload.photoDataUri });
        } else {
          await updateCatalogCategory(designationId, item.id, {
            name: payload.name,
            desc: payload.desc,
            photoDataUri: payload.photoDataUri
          });
        }
      } else {
        const fields = { title: payload.title, desc: payload.desc, icon: payload.icon, photoDataUri: payload.photoDataUri };
        if (type === 'industry') {
          fields.status = payload.status;
          fields.count = Number(payload.count) || 0;
        }
        if (type === 'designation') {
          fields.industryId = payload.industryId;
          fields.userTypes = payload.userTypes;
        }
        if (type === 'industry') delete fields.desc;
        if (mode === 'create') await createCatalogItem({ kind: type, ...fields });
        else await updateCatalogItem(type, item.id, fields);
      }
      flash(mode === 'create' ? 'Added — live in the app on next refresh' : 'Saved — live in the app on next refresh');
      setEditor(null);
      await load();
    } catch (err) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const typeTitle = (id) => (catalog.userTypes.find((u) => u.id === id) || {}).title || id;

  return (
    <div className="pricing-panel catalog-panel">
      <div className="pricing-head">
        <div>
          <h2 className="pricing-title">
            <ImagePlus size={18} /> Catalog manager
          </h2>
          <p className="pricing-sub">
            Add, edit, delete and re-image Who-are-you profiles, industries, designations and their tasks. The app picks
            up changes the next time it syncs the catalog (reopen the app).
          </p>
        </div>
        <div className="pricing-actions">
          <button type="button" className="ghost-btn" onClick={load} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className="catalog-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`catalog-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="catalog-toolbar">
        <div className="catalog-search">
          <Search size={14} />
          <input type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {tab === 'designations' && (
          <select className="catalog-select" value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)}>
            <option value="">All industries</option>
            {catalog.industries.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className="catalog-save-btn"
          onClick={() => setEditor({ mode: 'create', type: tabInfo.kind, item: null })}
          disabled={tab === 'designations' && !catalog.industries.length}
          title={tab === 'designations' && !catalog.industries.length ? 'Add an industry first' : undefined}
        >
          <Plus size={15} /> Add {tabInfo.noun}
        </button>
      </div>

      {error && <div className="pricing-banner err">{error}</div>}
      {ok && <div className="pricing-banner ok">{ok}</div>}

      {loading && <div className="pricing-empty">Loading catalog…</div>}

      {!loading && tab !== 'designations' && (
        <div className="catalog-grid">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              title={`${item.icon ? item.icon + ' ' : ''}${item.title || item.id}`}
              subtitle={tab === 'industries' ? item.status || '' : item.desc || ''}
              meta={
                tab === 'industries'
                  ? `${(catalog.designations || []).filter((d) => d.industryId === item.id).length} designations`
                  : null
              }
              photo={item.photo}
              busy={busyKey === `${tabInfo.kind}:${item.id}`}
              onEdit={() => setEditor({ mode: 'edit', type: tabInfo.kind, item })}
              onDelete={() => confirmDelete(tabInfo.kind, item)}
              onPickImage={(e) => quickImage(e, { kind: tabInfo.kind, id: item.id, name: item.title })}
            />
          ))}
          {!filtered.length && <div className="pricing-empty">Nothing here yet — use “Add {tabInfo.noun}”.</div>}
        </div>
      )}

      {!loading && tab === 'designations' && (
        <div className="catalog-grid">
          {filtered.map((d) => {
            const open = !!expanded[d.id];
            const cats = Array.isArray(d.categories) ? d.categories : [];
            return (
              <React.Fragment key={d.id}>
                <ItemCard
                  title={`${d.icon ? d.icon + ' ' : ''}${d.title || d.id}`}
                  subtitle={d.industry || ''}
                  meta={
                    d.userTypes && d.userTypes.length
                      ? `For: ${d.userTypes.map(typeTitle).join(', ')}`
                      : 'For: everyone'
                  }
                  photo={d.photo || d.fallbackPhoto}
                  busy={busyKey === `designation:${d.id}`}
                  onEdit={() => setEditor({ mode: 'edit', type: 'designation', item: d })}
                  onDelete={() => confirmDelete('designation', d)}
                  onPickImage={(e) => quickImage(e, { kind: 'designation', id: d.id, name: d.title })}
                  extra={
                    <button
                      type="button"
                      className={`catalog-mini-btn catalog-tasks-btn ${open ? 'on' : ''}`}
                      onClick={() => setExpanded((prev) => ({ ...prev, [d.id]: !prev[d.id] }))}
                    >
                      {open ? 'Hide tasks' : `Tasks (${cats.length})`}
                    </button>
                  }
                />

                {open && (
                  <div className="catalog-tasks-panel">
                    <div className="catalog-tasks-head">Tasks · {d.title || d.id}</div>
                    <div className="catalog-grid catalog-grid-nested">
                      {cats.map((c) => (
                        <ItemCard
                          key={c.id}
                          title={c.name || c.id}
                          subtitle={c.desc || ''}
                          photo={c.photo}
                          busy={busyKey === `category:${d.id}:${c.id}`}
                          onEdit={() => setEditor({ mode: 'edit', type: 'category', item: c, designationId: d.id })}
                          onDelete={async () => {
                            if (!window.confirm(`Delete task "${c.name || c.id}"?`)) return;
                            await run(
                              `category:${d.id}:${c.id}`,
                              () => deleteCatalogCategory(d.id, c.id),
                              `Deleted task ${c.name || c.id}`
                            );
                          }}
                          onPickImage={(e) =>
                            quickImage(e, {
                              designationId: d.id,
                              categoryId: c.id,
                              name: c.name || c.id
                            })
                          }
                        />
                      ))}
                      <button
                        type="button"
                        className="catalog-add-tile"
                        onClick={() => setEditor({ mode: 'create', type: 'category', item: null, designationId: d.id })}
                      >
                        <Plus size={18} />
                        <span>Add task</span>
                      </button>
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
          {!filtered.length && <div className="pricing-empty">No designations match.</div>}
        </div>
      )}
      {editor && (
        <EditorModal
          key={`${editor.type}:${editor.mode}:${editor.item ? editor.item.id : 'new'}`}
          editor={editor}
          industries={catalog.industries}
          userTypes={catalog.userTypes}
          saving={saving}
          onClose={() => !saving && setEditor(null)}
          onSave={saveEditor}
        />
      )}
    </div>
  );
}
