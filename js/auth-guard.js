/**
 * Protected WebGIS Route Guard (index.html & interactive-map.html)
 * Maintains authentication state via Firebase onAuthStateChanged, updates live
 * user presence (lastSeenAt / isOnline / currentPage), redirects unauthenticated
 * visitors to login.html, displays user info, and handles Logout.
 */
import {
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db, isFirebaseConfigured } from './firebase-config.js';

const gateOverlay = document.getElementById('authGateOverlay');
const userNameEl = document.getElementById('authUserName');
const logoutBtn = document.getElementById('logoutBtn');
const adminNavLink = document.getElementById('adminNavLink');

let isLoggingOut = false;
let currentUid = null;
let heartbeatTimer = null;

function getCurrentPageName() {
  return window.location.pathname.split('/').pop() || 'index.html';
}

function redirectToLogin() {
  const current = getCurrentPageName();
  const target = `${current}${window.location.search || ''}`;
  window.location.replace(`login.html?next=${encodeURIComponent(target)}`);
}

async function upsertPresence(user, online) {
  if (!db || !user) return;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const pageName = getCurrentPageName();
    if (snap.exists()) {
      await updateDoc(userRef, {
        isOnline: online,
        currentPage: pageName,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        fullName: user.displayName || user.email || 'User',
        email: user.email || '',
        role: 'researcher',
        active: true,
        isOnline: online,
        currentPage: pageName,
        lastLoginAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return snap.exists() ? snap.data() : null;
  } catch (_) {
    return null;
  }
}

if (!isFirebaseConfigured() || !auth) {
  redirectToLogin();
} else {
  onAuthStateChanged(auth, async user => {
    if (!user) {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      currentUid = null;
      if (!isLoggingOut) redirectToLogin();
      return;
    }

    currentUid = user.uid;

    if (userNameEl) {
      userNameEl.textContent = user.displayName || user.email || 'Authenticated User';
      userNameEl.title = user.email || '';
    }

    if (gateOverlay) {
      gateOverlay.classList.add('hidden');
    }

    const profileData = await upsertPresence(user, true);

    if (profileData && profileData.role === 'admin') {
      adminNavLink?.removeAttribute('hidden');
    }
    if (profileData && profileData.active === false) {
      isLoggingOut = true;
      await signOut(auth);
      window.location.replace('login.html?disabled=1');
      return;
    }

    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (!document.hidden && auth.currentUser) {
        upsertPresence(auth.currentUser, true);
      }
    }, 45000);

    // Ensure Leaflet / MapLibre / Chart.js recalculate cleanly after gate hides
    window.dispatchEvent(new Event('resize'));
  });

  document.addEventListener('visibilitychange', () => {
    if (auth.currentUser && currentUid) {
      upsertPresence(auth.currentUser, !document.hidden);
    }
  });

  window.addEventListener('pagehide', () => {
    if (auth.currentUser && currentUid) {
      upsertPresence(auth.currentUser, false);
    }
  });

  logoutBtn?.addEventListener('click', async () => {
    isLoggingOut = true;
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    logoutBtn.disabled = true;
    logoutBtn.textContent = 'Logging out...';
    try {
      if (auth.currentUser) {
        await upsertPresence(auth.currentUser, false);
      }
      await signOut(auth);
      window.location.replace('login.html?loggedOut=1');
    } catch (err) {
      isLoggingOut = false;
      logoutBtn.disabled = false;
      logoutBtn.textContent = 'Logout';
      alert(`Logout failed: ${err?.message || 'Unknown error'}`);
    }
  });
}
