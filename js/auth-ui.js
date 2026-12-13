/**
 * Firebase Authentication UI Controller (login.html)
 * Handles Sign In, User Registration, Password Reset, Form Validation,
 * Friendly Error Mapping, and Session Redirection via onAuthStateChanged.
 */
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db, isFirebaseConfigured } from './firebase-config.js';

const alertBox = document.getElementById('authAlert');
const tabLoginBtn = document.getElementById('tabLoginBtn');
const tabRegisterBtn = document.getElementById('tabRegisterBtn');

const loginView = document.getElementById('loginView');
const registerView = document.getElementById('registerView');
const resetView = document.getElementById('resetView');

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const resetForm = document.getElementById('resetForm');

let isRegisteringRedirect = false;

function getSafeRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  if (!next) return 'index.html';
  // Prevent open redirects: only allow relative internal WebGIS pages
  if (/^(index\.html|interactive-map\.html|admin\.html)(\?.*)?$/i.test(next)) {
    return next;
  }
  return 'index.html';
}

function showAlert(message, type = 'error') {
  if (!alertBox) return;
  alertBox.textContent = message;
  alertBox.className = `auth-alert visible ${type}`;
}

function clearAlert() {
  if (!alertBox) return;
  alertBox.textContent = '';
  alertBox.className = 'auth-alert';
}

function switchView(viewName) {
  clearAlert();
  loginView?.classList.toggle('active', viewName === 'login');
  registerView?.classList.toggle('active', viewName === 'register');
  resetView?.classList.toggle('active', viewName === 'reset');

  const isReg = viewName === 'register';
  tabLoginBtn?.classList.toggle('active', !isReg);
  tabRegisterBtn?.classList.toggle('active', isReg);
  tabLoginBtn?.setAttribute('aria-selected', !isReg ? 'true' : 'false');
  tabRegisterBtn?.setAttribute('aria-selected', isReg ? 'true' : 'false');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mapFirebaseError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email is already registered. Please sign in or reset your password.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please wait a few minutes or use Forgot Password.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase. Check your internet connection and retry.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in your Firebase Authentication Console.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact the portal administrator.';
    case 'auth/invalid-api-key':
    case 'auth/configuration-not-found':
      return 'Invalid Firebase project configuration. Check js/firebase-config.js against your Firebase Console.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

function setLoading(btn, loading, busyText, idleText) {
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading ? busyText : idleText;
}

// Navigation between Login / Register / Reset views
tabLoginBtn?.addEventListener('click', () => switchView('login'));
tabRegisterBtn?.addEventListener('click', () => switchView('register'));
document.getElementById('goToRegisterLink')?.addEventListener('click', () => switchView('register'));
document.getElementById('goToLoginFromReg')?.addEventListener('click', () => switchView('login'));
document.getElementById('forgotPasswordLink')?.addEventListener('click', () => switchView('reset'));
document.getElementById('goToLoginFromReset')?.addEventListener('click', () => switchView('login'));

// Password visibility toggles
document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.togglePw);
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
  });
});

// Check URL flags (e.g., loggedOut=1)
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('loggedOut') === '1') {
  showAlert('You have been logged out securely.', 'info');
}
if (urlParams.get('disabled') === '1') {
  showAlert('This account has been disabled by an administrator.', 'error');
}

// Guard if Firebase project config has not been pasted into env.js / js/firebase-config.js yet
if (!isFirebaseConfigured() || !auth) {
  showAlert(
    'Firebase configuration pending: paste your existing Firebase project config into env.js (or js/firebase-config.js) to connect Login, Registration, and Password Reset.',
    'info'
  );
} else {
  setPersistence(auth, browserLocalPersistence).catch(() => {});

  // Redirect already-authenticated users directly to homepage (or requested page)
  onAuthStateChanged(auth, user => {
    if (user && !isRegisteringRedirect) {
      window.location.replace(getSafeRedirectTarget());
    }
  });
}

// 1. Login Handler
loginForm?.addEventListener('submit', async e => {
  e.preventDefault();
  clearAlert();

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!isValidEmail(email)) {
    showAlert('Please enter a valid email address.', 'error');
    return;
  }
  if (!password) {
    showAlert('Please enter your password.', 'error');
    return;
  }

  if (!isFirebaseConfigured() || !auth) {
    showAlert('Please add your existing Firebase project configuration to js/firebase-config.js first.', 'error');
    return;
  }

  const btn = document.getElementById('loginSubmitBtn');
  setLoading(btn, true, 'Signing in...', 'Login to WebGIS');
  isRegisteringRedirect = true;

  try {
    await setPersistence(auth, browserLocalPersistence);
    const cred = await signInWithEmailAndPassword(auth, email, password);

    if (db && cred.user) {
      try {
        const userRef = doc(db, 'users', cred.user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          await updateDoc(userRef, {
            fullName: snap.data().fullName || cred.user.displayName || cred.user.email || 'User',
            email: cred.user.email,
            isOnline: true,
            currentPage: 'index.html',
            lastLoginAt: serverTimestamp(),
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } else {
          await setDoc(userRef, {
            uid: cred.user.uid,
            fullName: cred.user.displayName || cred.user.email || 'User',
            email: cred.user.email,
            role: 'researcher',
            active: true,
            isOnline: true,
            currentPage: 'index.html',
            lastLoginAt: serverTimestamp(),
            lastSeenAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      } catch (_) {}
    }

    showAlert('Sign in successful! Opening Kottarakkara WebGIS...', 'success');
    window.location.replace(getSafeRedirectTarget());
  } catch (err) {
    isRegisteringRedirect = false;
    showAlert(mapFirebaseError(err), 'error');
    setLoading(btn, false, 'Signing in...', 'Login to WebGIS');
  }
});

// 2. User Registration Handler
registerForm?.addEventListener('submit', async e => {
  e.preventDefault();
  clearAlert();

  const fullName = document.getElementById('regFullName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;

  if (fullName.length < 2) {
    showAlert('Please enter your full name (at least 2 characters).', 'error');
    return;
  }
  if (!isValidEmail(email)) {
    showAlert('Please enter a valid email address.', 'error');
    return;
  }
  if (password.length < 6) {
    showAlert('Password must be at least 6 characters long.', 'error');
    return;
  }
  if (password !== confirmPassword) {
    showAlert('Password and Confirm Password do not match.', 'error');
    return;
  }

  if (!isFirebaseConfigured() || !auth) {
    showAlert('Please add your existing Firebase project configuration to js/firebase-config.js first.', 'error');
    return;
  }

  const btn = document.getElementById('registerSubmitBtn');
  setLoading(btn, true, 'Creating account...', 'Register & Enter WebGIS');
  isRegisteringRedirect = true;

  try {
    await setPersistence(auth, browserLocalPersistence);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: fullName });

    // Store non-sensitive user profile & login presence metadata in Firestore (NEVER store passwords)
    if (db) {
      try {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          fullName,
          email: cred.user.email,
          role: 'researcher',
          active: true,
          isOnline: true,
          currentPage: 'index.html',
          lastLoginAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true });
      } catch (_) {
        // Proceed cleanly even if Firestore is not enabled in the Firebase project
      }
    }

    showAlert('Registration successful! Redirecting to Kottarakkara Municipality WebGIS...', 'success');
    setTimeout(() => {
      window.location.replace('index.html');
    }, 1000);
  } catch (err) {
    isRegisteringRedirect = false;
    showAlert(mapFirebaseError(err), 'error');
    setLoading(btn, false, 'Creating account...', 'Register & Enter WebGIS');
  }
});

// 3. Forgot Password Handler
resetForm?.addEventListener('submit', async e => {
  e.preventDefault();
  clearAlert();

  const email = document.getElementById('resetEmail').value.trim();
  if (!isValidEmail(email)) {
    showAlert('Please enter your registered email address.', 'error');
    return;
  }

  if (!isFirebaseConfigured() || !auth) {
    showAlert('Please add your existing Firebase project configuration to js/firebase-config.js first.', 'error');
    return;
  }

  const btn = document.getElementById('resetSubmitBtn');
  setLoading(btn, true, 'Sending reset link...', 'Send Password Reset Link');

  try {
    await sendPasswordResetEmail(auth, email);
    showAlert(`Password reset email sent to ${email}. Please check your inbox and spam folder.`, 'success');
    resetForm.reset();
  } catch (err) {
    showAlert(mapFirebaseError(err), 'error');
  } finally {
    setLoading(btn, false, 'Sending reset link...', 'Send Password Reset Link');
  }
});
