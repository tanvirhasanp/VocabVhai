import { deleteApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  computeExpiresAt,
  isRecordExpired,
  resolveRecordCategory,
  resolveWordRangeLabel,
} from './leaderboard';

const FIREBASE_CONFIG_KEY = 'gre_firebase_config_v1';
const COLLECTION_NAME = 'examHistory';

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDMrWQ3bzLCosn9ORjpoFtR0dVrxUSGmp4',
  authDomain: 'vocabvhai.firebaseapp.com',
  projectId: 'vocabvhai',
  storageBucket: 'vocabvhai.firebasestorage.app',
  messagingSenderId: '409662152418',
  appId: '1:409662152418:web:831b1870b934f64af6c8bb',
  measurementId: 'G-NJC2YGGBPY',
};

let cachedApp = null;
let cachedDb = null;
let cachedSignature = '';

function readEnvFirebaseConfig() {
  const apiKey = import.meta.env?.VITE_FIREBASE_API_KEY || '';
  const projectId = import.meta.env?.VITE_FIREBASE_PROJECT_ID || '';
  if (!apiKey || !projectId) return null;
  return {
    apiKey,
    authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId,
    storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env?.VITE_FIREBASE_APP_ID || '',
  };
}

export function loadStoredFirebaseConfig() {
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.apiKey && parsed.projectId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getActiveFirebaseConfig() {
  const localCfg = loadStoredFirebaseConfig();
  if (localCfg) return { config: localCfg, source: 'local' };
  const envCfg = readEnvFirebaseConfig();
  if (envCfg) return { config: envCfg, source: 'env' };
  return { config: DEFAULT_FIREBASE_CONFIG, source: 'default' };
}

export function getFirebaseStatus() {
  const { config, source } = getActiveFirebaseConfig();
  return {
    configured: Boolean(config?.apiKey && config?.projectId),
    source,
    projectId: config?.projectId || '',
  };
}

export async function saveStoredFirebaseConfig(config) {
  localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
  await resetFirebaseInstance();
}

export async function clearStoredFirebaseConfig() {
  localStorage.removeItem(FIREBASE_CONFIG_KEY);
  await resetFirebaseInstance();
}

async function resetFirebaseInstance() {
  cachedDb = null;
  cachedSignature = '';
  if (cachedApp) {
    try {
      await deleteApp(cachedApp);
    } catch {
      // Ignore cleanup errors
    }
    cachedApp = null;
  }
}

function getFirestoreClient() {
  const { config } = getActiveFirebaseConfig();
  if (!config?.apiKey || !config?.projectId) return null;

  const signature = `${config.apiKey}:${config.projectId}`;
  if (cachedDb && cachedSignature === signature) {
    return cachedDb;
  }

  const existing = getApps().find((a) => a.name === 'gre-vocab-app');
  if (existing) {
    cachedApp = existing;
  } else {
    cachedApp = initializeApp(config, 'gre-vocab-app');
    if (typeof window !== 'undefined' && config.measurementId) {
      isAnalyticsSupported()
        .then((supported) => {
          if (supported && cachedApp) {
            getAnalytics(cachedApp);
          }
        })
        .catch(() => {
          // Ignore analytics errors when blocked by browser extensions
        });
    }
  }
  cachedDb = getFirestore(cachedApp);
  cachedSignature = signature;
  return cachedDb;
}

/**
 * Strips undefined values and freezes so Firestore accepts the document cleanly.
 */
function serializeResultForFirestore(result) {
  const plain = JSON.parse(JSON.stringify(result));
  const submittedAtMs = new Date(plain.submittedAt).getTime() || Date.now();
  const expiresAt = plain.expiresAt || computeExpiresAt(plain.submittedAt);
  const expiresAtMs = new Date(expiresAt).getTime() || submittedAtMs + 7 * 86400000;

  return {
    ...plain,
    examCategory: resolveRecordCategory(plain),
    wordRangeLabel: resolveWordRangeLabel(plain),
    submittedAtMs,
    expiresAt,
    expiresAtMs,
    expiresAtTimestamp: Timestamp.fromMillis(expiresAtMs),
  };
}

/**
 * Saves a submitted exam result to Firebase Firestore with a 7-day expiry timestamp.
 */
export async function pushExamResultToFirebase(result) {
  const db = getFirestoreClient();
  if (!db) {
    return { synced: false, reason: 'not-configured' };
  }

  const payload = serializeResultForFirestore(result);
  await setDoc(doc(db, COLLECTION_NAME, result.id), payload);
  return { synced: true };
}

/**
 * Fetches exam history from Firebase Firestore, automatically deletes any
 * records older than 1 week (7 days), and returns the fresh active list.
 */
export async function syncAndPurgeFirebaseHistory() {
  const db = getFirestoreClient();
  if (!db) {
    return { synced: false, records: [], purgedCount: 0, reason: 'not-configured' };
  }

  const nowMs = Date.now();
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy('submittedAtMs', 'desc')
  );
  const snapshot = await getDocs(q);

  const activeRecords = [];
  const expiredRefs = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const record = {
      ...data,
      id: data.id || docSnap.id,
      expiresAt:
        data.expiresAt ||
        (data.expiresAtMs
          ? new Date(data.expiresAtMs).toISOString()
          : computeExpiresAt(data.submittedAt)),
    };

    if (isRecordExpired(record, nowMs)) {
      expiredRefs.push(docSnap.ref);
    } else {
      activeRecords.push(record);
    }
  });

  if (expiredRefs.length > 0) {
    // Firestore batches support up to 500 ops per batch
    for (let i = 0; i < expiredRefs.length; i += 450) {
      const batch = writeBatch(db);
      expiredRefs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  }

  return {
    synced: true,
    records: activeRecords,
    purgedCount: expiredRefs.length,
  };
}

/**
 * Subscribes to real-time live updates from Firebase Firestore `examHistory`.
 * Automatically filters out and purges records older than 7 days.
 * Returns an unsubscribe function.
 */
export function subscribeToLiveFirebaseHistory(onData, onError) {
  const db = getFirestoreClient();
  if (!db) return () => {};

  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy('submittedAtMs', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const nowMs = Date.now();
      const activeRecords = [];
      const expiredRefs = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const record = {
          ...data,
          id: data.id || docSnap.id,
          expiresAt:
            data.expiresAt ||
            (data.expiresAtMs
              ? new Date(data.expiresAtMs).toISOString()
              : computeExpiresAt(data.submittedAt)),
        };

        if (isRecordExpired(record, nowMs)) {
          expiredRefs.push(docSnap.ref);
        } else {
          activeRecords.push(record);
        }
      });

      if (expiredRefs.length > 0) {
        for (let i = 0; i < expiredRefs.length; i += 450) {
          const batch = writeBatch(db);
          expiredRefs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
          batch.commit().catch(() => {
            // Ignore background cleanup errors
          });
        }
      }

      onData?.({
        records: activeRecords,
        purgedCount: expiredRefs.length,
      });
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Deletes a single exam result document from Firebase Firestore `examHistory`.
 */
export async function deleteExamResultFromFirebase(resultId) {
  const db = getFirestoreClient();
  if (!db || !resultId) return { deleted: false };

  await deleteDoc(doc(db, COLLECTION_NAME, resultId));
  return { deleted: true };
}

/**
 * Deletes all stored documents in Firebase examHistory (used when user clicks Clear History).
 */
export async function clearFirebaseHistoryCollection() {
  const db = getFirestoreClient();
  if (!db) return { cleared: false };

  const snapshot = await getDocs(collection(db, COLLECTION_NAME));
  const refs = snapshot.docs.map((d) => d.ref);
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
  return { cleared: true, count: refs.length };
}
