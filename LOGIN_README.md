# Firebase Authentication Setup Guide — Kottarakkara Municipality WebGIS

This document explains the login, registration, password reset, and route-protection setup added to the **Kottarakkara Municipality WebGIS** portal.

---

## 1. Authentication Files

| File | Purpose |
|---|---|
| `login.html` | Login, Create Account (Registration), and Forgot Password interface (`KOTTARAKKARA MUNICIPALITY WEBGIS`). |
| `css/auth.css` | Responsive styles for `login.html`, the session verification overlay (`#authGateOverlay`), and header user/Logout controls. |
| `js/firebase-config.js` | Initializes Firebase Modular SDK (`v11.6.0`) using your existing Firebase project's `firebaseConfig`. |
| `js/auth-ui.js` | Handles Login, Registration, Password Reset, input validation, Firebase error messages, and authenticated redirects. |
| `js/auth-guard.js` | Protects `index.html` and `interactive-map.html` with `onAuthStateChanged`, preserves sessions on refresh, and powers the Logout button. |
| `firestore.rules` | Cloud Firestore security rules restricting `/users/{userId}` records strictly to the signed-in owner (passwords are never stored). |

---

## 2. Connect Your Existing Firebase Project

1. Open [Firebase Console](https://console.firebase.google.com/) and select your existing project.
2. Go to **Project Settings** (gear icon) → **General** → **Your apps** → select (or register) your **Web app (`</>`)**.
3. Copy your `firebaseConfig` object (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
4. Open `js/firebase-config.js` and replace the placeholder values inside `firebaseConfig`:

```js
export const firebaseConfig = {
  apiKey: "YOUR_REAL_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

> **Security Note:** Never put private Firebase Admin SDK / service-account JSON credentials in frontend JavaScript files.

---

## 3. Enable Sign-In & Authorized Domains

1. In Firebase Console, open **Build → Authentication → Sign-in method**.
2. Ensure **Email/Password** is **Enabled** and saved.
3. Open **Authentication → Settings → Authorized domains** and make sure your hosting domains are listed:
   - `localhost` and `127.0.0.1` (for local testing)
   - Your production domain (e.g., `<username>.github.io` if hosted on GitHub Pages)

---

## 4. Firestore Security Rules (Optional User Profiles)

When a new user registers, `js/auth-ui.js` saves basic profile metadata (`uid`, `fullName`, `email`, `role`, `createdAt`, `updatedAt`) to `users/{uid}` in Cloud Firestore if enabled—**passwords are never stored**.

If you use Cloud Firestore:
1. Open **Build → Firestore Database → Rules** in Firebase Console.
2. Paste the contents of `firestore.rules` and click **Publish**.

---

## 5. How Access Control & Flows Work

- **Unauthenticated Access:** Opening `index.html` or `interactive-map.html` while signed out redirects immediately to `login.html?next=...`.
- **Login:** Signs in with `signInWithEmailAndPassword` and `browserLocalPersistence`, then redirects to `index.html` (or the requested page).
- **Registration:** Validates Full Name, Email, Password (min 6 chars), and Confirm Password; creates the Firebase user, updates `displayName`, and redirects to `index.html`.
- **Forgot Password:** Sends a Firebase reset email via `sendPasswordResetEmail`.
- **Session Persistence & Logout:** `onAuthStateChanged` preserves login across browser refreshes; clicking **Logout** in the header calls `signOut` and returns to `login.html`.
