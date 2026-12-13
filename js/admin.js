import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db, isFirebaseConfigured } from './firebase-config.js';

const gate = document.getElementById('authGateOverlay');
const tableBody = document.getElementById('usersTableBody');
const onlineStrip = document.getElementById('onlineUsersStrip');
const contribTableBody = document.getElementById('contribTableBody');
const contribFilter = document.getElementById('contribStatusFilter');
const searchInput = document.getElementById('userSearch');
const presenceFilter = document.getElementById('presenceFilter');
const roleFilter = document.getElementById('roleFilter');
const alertBox = document.getElementById('adminAlert');
const restrictedBox = document.getElementById('adminRestrictedBox');
const dashboardContent = document.getElementById('adminDashboardContent');

const ONLINE_WINDOW_MS = 120 * 1000; // 2 minutes heartbeat window

let users = [];
let contributions = [];
let unsubUsers = null;
let unsubContrib = null;

function showAlert(message, type = 'success') {
  if (!alertBox) return;
  alertBox.textContent = message;
  alertBox.className = `admin-alert visible ${type}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  })[char]);
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
}

function formatTime(ts) {
  const ms = toMillis(ts);
  if (!ms) return 'Not recorded';
  return new Date(ms).toLocaleString();
}

function isUserOnlineNow(user) {
  if (!user || user.isOnline !== true) return false;
  const lastSeenMs = toMillis(user.lastSeenAt);
  if (!lastSeenMs) return false;
  return (Date.now() - lastSeenMs) <= ONLINE_WINDOW_MS;
}

function isToday(ts) {
  const ms = toMillis(ts);
  if (!ms) return false;
  const d = new Date(ms);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
}

function renderUsers() {
  const search = (searchInput?.value || '').trim().toLowerCase();
  const role = roleFilter ? roleFilter.value : 'all';
  const pres = presenceFilter ? presenceFilter.value : 'all';

  const onlineUsers = users.filter(isUserOnlineNow);
  const todayCount = users.filter(u => isToday(u.lastLoginAt) || isToday(u.lastSeenAt)).length;

  document.getElementById('onlineUsersCount').textContent = String(onlineUsers.length);
  document.getElementById('todayLoginsCount').textContent = String(todayCount);
  document.getElementById('totalUsers').textContent = String(users.length);

  if (onlineStrip) {
    onlineStrip.innerHTML = onlineUsers.length
      ? onlineUsers.map(u => `
          <span class="online-user-chip">
            <span class="online-dot-live" style="margin-right:0;" aria-hidden="true"></span>
            ${escapeHtml(u.fullName || u.email)}
            <small>&bull; ${escapeHtml(u.currentPage || 'index.html')}</small>
          </span>
        `).join('')
      : '<span style="color:#71827d;font-size:0.84rem;">No users are presently online.</span>';
  }

  const filtered = users.filter(user => {
    const online = isUserOnlineNow(user);
    const matchesSearch = !search || `${user.fullName} ${user.email} ${user.currentPage || ''}`.toLowerCase().includes(search);
    const matchesRole = role === 'all' || user.role === role;
    const matchesPres = pres === 'all' || (pres === 'online' ? online : !online);
    return matchesSearch && matchesRole && matchesPres;
  });

  if (!filtered.length) {
    tableBody.innerHTML = '<tr><td colspan="6" class="admin-loading">No users match the current filters.</td></tr>';
    return;
  }

  tableBody.innerHTML = filtered.map(user => {
    const online = isUserOnlineNow(user);
    return `
      <tr>
        <td>
          <div class="admin-user">
            <strong>${escapeHtml(user.fullName || 'Unnamed user')}</strong>
            <span>${escapeHtml(user.email)}</span>
          </div>
        </td>
        <td>
          <span class="admin-badge ${online ? 'online' : 'offline'}">${online ? 'Online Now' : 'Offline'}</span>
          <div style="font-size:0.73rem;color:#60736d;margin-top:0.2rem;">${online ? `Viewing: ${escapeHtml(user.currentPage || 'index.html')}` : (user.currentPage ? `Last page: ${escapeHtml(user.currentPage)}` : '—')}</div>
        </td>
        <td style="font-size:0.78rem;color:#314942;">${escapeHtml(formatTime(user.lastLoginAt))}</td>
        <td style="font-size:0.78rem;color:#314942;">${escapeHtml(formatTime(user.lastSeenAt))}</td>
        <td>
          <span class="admin-badge ${user.role === 'admin' ? 'admin' : ''}">${escapeHtml(user.role || 'researcher')}</span>
          <span class="admin-badge ${user.active === false ? 'disabled' : ''}">${user.active === false ? 'Disabled' : 'Active'}</span>
        </td>
        <td>
          <button type="button" class="admin-action" data-action="role" data-uid="${escapeHtml(user.uid)}">${user.role === 'admin' ? 'Make researcher' : 'Make admin'}</button>
          <button type="button" class="admin-action ${user.active === false ? '' : 'danger'}" data-action="active" data-uid="${escapeHtml(user.uid)}">${user.active === false ? 'Enable' : 'Disable'}</button>
        </td>
      </tr>
    `;
  }).join('');
}

function renderContributions() {
  if (!contribTableBody) return;
  document.getElementById('totalContribPoints').textContent = String(contributions.length);

  const status = contribFilter ? contribFilter.value : 'all';
  const filtered = contributions.filter(c => status === 'all' || c.status === status);
  if (!filtered.length) {
    contribTableBody.innerHTML = '<tr><td colspan="5" class="admin-loading">No contributed locations match this filter.</td></tr>';
    return;
  }

  contribTableBody.innerHTML = filtered.map(c => {
    const isVis = c.status === 'approved';
    const badgeCls = isVis ? 'online' : (c.status === 'hidden' || c.status === 'rejected' ? 'disabled' : 'admin');
    return `
      <tr>
        <td>
          <div class="admin-user">
            <strong>${escapeHtml(c.title)}</strong>
            <span>By ${escapeHtml(c.authorName || c.uid)}${c.locality ? ' &bull; ' + escapeHtml(c.locality) : ''}</span>
          </div>
        </td>
        <td>
          <div class="admin-user">
            <strong>${escapeHtml(c.category)}</strong>
            <span>${Number(c.lat).toFixed(5)}°N, ${Number(c.lon).toFixed(5)}°E</span>
          </div>
        </td>
        <td style="max-width:260px;font-size:0.78rem;color:#314942;">${escapeHtml(c.description || '—')}</td>
        <td><span class="admin-badge ${badgeCls}">${escapeHtml(isVis ? 'Visible' : (c.status || 'pending'))}</span></td>
        <td>
          ${isVis
            ? `<button type="button" class="admin-action danger" data-contrib-action="hidden" data-cid="${escapeHtml(c.id)}">Hide</button>`
            : `<button type="button" class="admin-action" data-contrib-action="approved" data-cid="${escapeHtml(c.id)}">Show on Map</button>`}
          <button type="button" class="admin-action danger" data-contrib-delete="${escapeHtml(c.id)}">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

function startRealtimeStreams() {
  if (unsubUsers) unsubUsers();
  if (unsubContrib) unsubContrib();

  unsubUsers = onSnapshot(collection(db, 'users'), snapshot => {
    users = snapshot.docs.map(item => ({ uid: item.id, ...item.data() }));
    users.sort((a, b) => {
      const ao = isUserOnlineNow(a) ? 1 : 0;
      const bo = isUserOnlineNow(b) ? 1 : 0;
      if (ao !== bo) return bo - ao;
      return toMillis(b.lastSeenAt) - toMillis(a.lastSeenAt);
    });
    renderUsers();
  }, err => {
    showAlert(err.message || 'Unable to stream live user presence.', 'error');
  });

  unsubContrib = onSnapshot(collection(db, 'contributed_locations'), snapshot => {
    contributions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    contributions.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    renderContributions();
  }, () => {
    if (contribTableBody) {
      contribTableBody.innerHTML = '<tr><td colspan="5" class="admin-loading">No contributed locations available yet.</td></tr>';
    }
  });
}

if (!isFirebaseConfigured() || !auth || !db) {
  showAlert('Firebase configuration is missing. Set env.js and reload.', 'error');
  gate?.classList.add('hidden');
} else {
  onAuthStateChanged(auth, async user => {
    if (!user) {
      window.location.replace('login.html?next=admin.html');
      return;
    }

    try {
      const profile = await getDoc(doc(db, 'users', user.uid));
      const isAllowedAdmin = profile.exists() && profile.data().role === 'admin' && profile.data().active !== false;
      gate?.classList.add('hidden');

      if (!isAllowedAdmin) {
        if (dashboardContent) dashboardContent.style.display = 'none';
        if (restrictedBox) restrictedBox.style.display = 'block';
        const uidEl = document.getElementById('currentUserUidDisplay');
        if (uidEl) uidEl.textContent = user.uid;
        return;
      }

      if (restrictedBox) restrictedBox.style.display = 'none';
      if (dashboardContent) dashboardContent.style.display = 'block';
      startRealtimeStreams();
    } catch (error) {
      gate?.classList.add('hidden');
      showAlert(error.message || 'Unable to verify administrator privileges.', 'error');
    }
  });

  // Re-evaluate 2-minute online heartbeat threshold every 20s
  setInterval(() => {
    if (users.length) renderUsers();
  }, 20000);
}

searchInput?.addEventListener('input', renderUsers);
presenceFilter?.addEventListener('change', renderUsers);
roleFilter?.addEventListener('change', renderUsers);
contribFilter?.addEventListener('change', renderContributions);

tableBody?.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const uid = button.dataset.uid;
  const action = button.dataset.action;
  const user = users.find(item => item.uid === uid);
  if (!user) return;

  button.disabled = true;
  try {
    if (action === 'role') {
      await updateDoc(doc(db, 'users', uid), {
        role: user.role === 'admin' ? 'researcher' : 'admin',
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        active: user.active === false,
        updatedAt: serverTimestamp()
      });
    }
    showAlert('User permissions updated successfully.');
  } catch (error) {
    showAlert(error.message || 'Unable to update user.', 'error');
  } finally {
    button.disabled = false;
  }
});

contribTableBody?.addEventListener('click', async event => {
  const actBtn = event.target.closest('[data-contrib-action]');
  if (actBtn) {
    const cid = actBtn.dataset.cid;
    const nextStatus = actBtn.dataset.contribAction;
    actBtn.disabled = true;
    try {
      await updateDoc(doc(db, 'contributed_locations', cid), {
        status: nextStatus,
        updatedAt: serverTimestamp()
      });
      showAlert(`Location updated to ${nextStatus}.`);
    } catch (error) {
      showAlert(error.message || 'Unable to update location status.', 'error');
    } finally {
      actBtn.disabled = false;
    }
    return;
  }

  const delBtn = event.target.closest('[data-contrib-delete]');
  if (delBtn) {
    const cid = delBtn.dataset.contribDelete;
    delBtn.disabled = true;
    try {
      await deleteDoc(doc(db, 'contributed_locations', cid));
      showAlert('Location removed permanently.');
    } catch (error) {
      showAlert(error.message || 'Unable to delete location.', 'error');
    } finally {
      delBtn.disabled = false;
    }
  }
});

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  if (unsubUsers) unsubUsers();
  if (unsubContrib) unsubContrib();
  try {
    if (auth.currentUser && db) {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        isOnline: false,
        lastSeenAt: serverTimestamp()
      });
    }
  } catch (_) {}
  await signOut(auth);
  window.location.replace('login.html?loggedOut=1');
});
