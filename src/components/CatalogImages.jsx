import React, { useEffect, useMemo, useState } from 'react';
import { ImagePlus, RefreshCw, Search } from 'lucide-react';
import { fetchCatalog, updateCatalogPhoto } from '../services/api';

const TABS = [
  { id: 'userTypes', label: 'Who are you' },
  { id: 'industries', label: 'Industries' },
  { id: 'designations', label: 'Designations' }
];

function fileToDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(file);
  });
}

function PhotoCard({
  title,
  subtitle,
  photo,
  busy,
  onPick
}) {
  return (
    <div className="catalog-card">
      <div className="catalog-card-media">
        {photo ? (
          <img src={photo} alt={title} loading="lazy" />
        ) : (
          <div className="catalog-card-empty">No image</div>
        )}
      </div>
      <div className="catalog-card-body">
        <div className="catalog-card-title">{title}</div>
        {subtitle ? <div className="catalog-card-sub">{subtitle}</div> : null}
        <label className={`catalog-upload-btn ${busy ? 'is-busy' : ''}`}>
          <ImagePlus size={14} />
          <span>{busy ? 'Uploading…' : 'Update image'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={onPick}
            hidden
          />
        </label>
      </div>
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
  const [expanded, setExpanded] = useState({});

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
      (d) => match(d.title) || match(d.id) || match(d.industry)
    );
  }, [catalog, tab, q]);

  const upload = async ({ kind, id, categoryId, file }) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Image must be under 6 MB');
      return;
    }
    const key = categoryId ? `${kind}:${id}:${categoryId}` : `${kind}:${id}`;
    setBusyKey(key);
    setError('');
    setOk('');
    try {
      const photoDataUri = await fileToDataUri(file);
      const data = await updateCatalogPhoto({ kind, id, categoryId, photoDataUri });
      setOk(`Updated image for ${data?.title || id}`);
      await load();
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="pricing-panel catalog-panel">
      <div className="pricing-head">
        <div>
          <h2 className="pricing-title">
            <ImagePlus size={18} /> Catalog images
          </h2>
          <p className="pricing-sub">
            Update Who-are-you, industry, designation, and task images. Changes go live in the app after refresh.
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

      <div className="catalog-search">
        <Search size={14} />
        <input
          type="search"
          placeholder="Search…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {error && <div className="pricing-banner err">{error}</div>}
      {ok && <div className="pricing-banner ok">{ok}</div>}

      {loading && <div className="pricing-empty">Loading catalog…</div>}

      {!loading && tab !== 'designations' && (
        <div className="catalog-grid">
          {filtered.map((item) => (
            <PhotoCard
              key={item.id}
              title={item.title || item.id}
              subtitle={item.desc || item.id}
              photo={item.photo}
              busy={busyKey === `userType:${item.id}` || busyKey === `industry:${item.id}`}
              onPick={async (e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                await upload({
                  kind: tab === 'userTypes' ? 'userType' : 'industry',
                  id: item.id,
                  file
                });
              }}
            />
          ))}
          {!filtered.length && <div className="pricing-empty">No items match</div>}
        </div>
      )}

      {!loading && tab === 'designations' && (
        <div className="catalog-desig-list">
          {filtered.map((d) => {
            const open = !!expanded[d.id];
            const cats = Array.isArray(d.categories) ? d.categories : [];
            return (
              <div className="catalog-desig-row" key={d.id}>
                <div className="catalog-desig-main">
                  <PhotoCard
                    title={d.title || d.id}
                    subtitle={[d.industry, d.id].filter(Boolean).join(' · ')}
                    photo={d.photo || d.fallbackPhoto}
                    busy={busyKey === `designation:${d.id}`}
                    onPick={async (e) => {
                      const file = e.target.files && e.target.files[0];
                      e.target.value = '';
                      await upload({ kind: 'designation', id: d.id, file });
                    }}
                  />
                  {cats.length > 0 && (
                    <button
                      type="button"
                      className="ghost-btn catalog-expand-btn"
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [d.id]: !prev[d.id] }))
                      }
                    >
                      {open ? 'Hide task images' : `Task images (${cats.length})`}
                    </button>
                  )}
                </div>
                {open && cats.length > 0 && (
                  <div className="catalog-grid catalog-grid-nested">
                    {cats.map((c) => (
                      <PhotoCard
                        key={c.id}
                        title={c.name || c.id}
                        subtitle={c.desc || 'Task / category'}
                        photo={c.photo}
                        busy={busyKey === `category:${d.id}:${c.id}`}
                        onPick={async (e) => {
                          const file = e.target.files && e.target.files[0];
                          e.target.value = '';
                          await upload({
                            kind: 'category',
                            id: d.id,
                            categoryId: c.id,
                            file
                          });
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {!filtered.length && <div className="pricing-empty">No designations match</div>}
        </div>
      )}
    </div>
  );
}
