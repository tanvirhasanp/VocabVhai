import React, { useState } from 'react';
import { Cloud, CloudOff, RefreshCw, Save, Trash2, CheckCircle2 } from 'lucide-react';
import {
  clearStoredFirebaseConfig,
  getActiveFirebaseConfig,
  saveStoredFirebaseConfig,
} from '../utils/firebaseHistory';

export default function FirebaseSettingsCard({
  firebaseStatus,
  isSyncing,
  syncInfo,
  onSyncFirebase,
  onConfigChanged,
}) {
  const initialCfg = getActiveFirebaseConfig().config || {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
  };

  const [form, setForm] = useState(initialCfg);
  const [pasteBox, setPasteBox] = useState('');
  const [notice, setNotice] = useState('');

  const handleParseSnippet = () => {
    const text = pasteBox.trim();
    if (!text) return;

    const extractField = (key) => {
      const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
      const match = text.match(regex);
      return match ? match[1] : '';
    };

    const parsed = {
      apiKey: extractField('apiKey') || form.apiKey,
      authDomain: extractField('authDomain') || form.authDomain,
      projectId: extractField('projectId') || form.projectId,
      storageBucket: extractField('storageBucket') || form.storageBucket,
      messagingSenderId: extractField('messagingSenderId') || form.messagingSenderId,
      appId: extractField('appId') || form.appId,
    };

    if (!parsed.apiKey || !parsed.projectId) {
      setNotice('Could not find apiKey and projectId in pasted config.');
      return;
    }

    setForm(parsed);
    setPasteBox('');
    setNotice('Parsed Firebase config! Click "Save & Connect Firebase" below.');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.apiKey.trim() || !form.projectId.trim()) {
      setNotice('API Key and Project ID are required.');
      return;
    }

    await saveStoredFirebaseConfig({
      apiKey: form.apiKey.trim(),
      authDomain: form.authDomain.trim(),
      projectId: form.projectId.trim(),
      storageBucket: form.storageBucket.trim(),
      messagingSenderId: form.messagingSenderId.trim(),
      appId: form.appId.trim(),
    });
    setNotice('Firebase configuration saved! Syncing exam history...');
    await onConfigChanged?.();
  };

  const handleClear = async () => {
    await clearStoredFirebaseConfig();
    setForm({
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: '',
    });
    setNotice('Cleared local Firebase configuration.');
    await onConfigChanged?.();
  };

  return (
    <div className="card stack">
      <div className="row-between">
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            4. Firebase Cloud History &amp; 7-Day Auto-Retention
          </h2>
          <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            Save all exam history and category leaderboards to Firebase Firestore.
            Records automatically expire and purge after <strong>7 days (1 week)</strong>.
          </p>
        </div>

        <span
          className={`pill ${
            firebaseStatus?.configured ? 'pill-success' : ''
          }`}
        >
          {firebaseStatus?.configured ? (
            <>
              <Cloud size={13} /> Connected ({firebaseStatus.projectId})
            </>
          ) : (
            <>
              <CloudOff size={13} /> Not Connected
            </>
          )}
        </span>
      </div>

      {notice && (
        <div className="alert alert-info">
          <CheckCircle2 size={16} />
          <span>{notice}</span>
        </div>
      )}

      {syncInfo && (
        <div className="alert alert-success">
          <CheckCircle2 size={16} />
          <span>{syncInfo}</span>
        </div>
      )}

      <div className="card-muted stack">
        <label className="field-label">
          Quick Paste Firebase Config (JSON or JS snippet from Firebase Console)
        </label>
        <div className="row-gap">
          <textarea
            className="textarea mono"
            rows={3}
            placeholder='{ apiKey: "...", authDomain: "...", projectId: "...", appId: "..." }'
            value={pasteBox}
            onChange={(e) => setPasteBox(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm"
            disabled={!pasteBox.trim()}
            onClick={handleParseSnippet}
          >
            Auto-Fill Fields
          </button>
        </div>
      </div>

      <form className="stack" onSubmit={handleSave}>
        <div className="form-grid">
          <div className="field">
            <label className="field-label">API Key</label>
            <input
              className="input mono"
              placeholder="AIzaSy..."
              value={form.apiKey}
              onChange={(e) => setForm((p) => ({ ...p, apiKey: e.target.value }))}
            />
          </div>
          <div className="field">
            <label className="field-label">Project ID</label>
            <input
              className="input mono"
              placeholder="your-project-id"
              value={form.projectId}
              onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))}
            />
          </div>
          <div className="field">
            <label className="field-label">Auth Domain</label>
            <input
              className="input mono"
              placeholder="your-project.firebaseapp.com"
              value={form.authDomain}
              onChange={(e) => setForm((p) => ({ ...p, authDomain: e.target.value }))}
            />
          </div>
          <div className="field">
            <label className="field-label">Storage Bucket</label>
            <input
              className="input mono"
              placeholder="your-project.appspot.com"
              value={form.storageBucket}
              onChange={(e) => setForm((p) => ({ ...p, storageBucket: e.target.value }))}
            />
          </div>
          <div className="field">
            <label className="field-label">Messaging Sender ID</label>
            <input
              className="input mono"
              placeholder="1234567890"
              value={form.messagingSenderId}
              onChange={(e) =>
                setForm((p) => ({ ...p, messagingSenderId: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label className="field-label">App ID</label>
            <input
              className="input mono"
              placeholder="1:1234567890:web:abc123"
              value={form.appId}
              onChange={(e) => setForm((p) => ({ ...p, appId: e.target.value }))}
            />
          </div>
        </div>

        <div className="row-between">
          <div className="row-gap">
            {firebaseStatus?.configured && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={isSyncing}
                onClick={onSyncFirebase}
              >
                <RefreshCw size={14} />
                {isSyncing ? 'Syncing...' : 'Sync & Purge (>7d)'}
              </button>
            )}
            {firebaseStatus?.source === 'local' && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleClear}
              >
                <Trash2 size={14} />
                Remove Local Config
              </button>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-sm">
            <Save size={14} />
            Save &amp; Connect Firebase
          </button>
        </div>
      </form>

      <div className="alert alert-info" style={{ fontSize: 12.5 }}>
        <span>
          <strong>Firebase Setup Note:</strong> Collection used is{' '}
          <code>examHistory</code>. Every saved document sets{' '}
          <code>expiresAtTimestamp</code> to 7 days after submission—you can also enable
          Firestore TTL on field <code>expiresAtTimestamp</code> in Firebase Console, and
          this app automatically deletes expired records (&gt;7 days) on every sync. On
          Netlify, you can alternatively set <code>VITE_FIREBASE_API_KEY</code>,{' '}
          <code>VITE_FIREBASE_PROJECT_ID</code>, etc. in Site Environment Variables.
        </span>
      </div>
    </div>
  );
}
