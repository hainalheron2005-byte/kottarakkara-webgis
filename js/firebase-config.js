/**
 * Firebase Configuration & Modular SDK (v11.6.0) Initialization
 * --------------------------------------------------------------------------
 * Reads values from window.__ENV__ (defined in env.js) or direct values below.
 * Copy your existing Firebase Web App config from:
 * Firebase Console -> Project Settings -> General -> Your apps -> SDK setup.
 *
 * IMPORTANT: Never place private service-account credentials or Admin SDK
 * keys in frontend files.
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const env = (typeof window !== 'undefined' && window.__ENV__) ? window.__ENV__ : {};

export const firebaseConfig = {
  apiKey: env.FIREBASE_API_KEY || 'YOUR_FIREBASE_API_KEY',
  authDomain: env.FIREBASE_AUTH_DOMAIN || 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: env.FIREBASE_PROJECT_ID || 'YOUR_PROJECT_ID',
  storageBucket: env.FIREBASE_STORAGE_BUCKET || 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || 'YOUR_MESSAGING_SENDER_ID',
  appId: env.FIREBASE_APP_ID || 'YOUR_APP_ID'
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.authDomain &&
    !firebaseConfig.authDomain.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_') &&
    firebaseConfig.appId &&
    !firebaseConfig.appId.startsWith('YOUR_')
  );
}

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured()) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
