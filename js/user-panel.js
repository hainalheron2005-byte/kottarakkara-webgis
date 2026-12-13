/**
 * User Panel & Open Community Spatial Space (index.html#community-points)
 * Displays all map points added by authenticated users in real time, and
 * provides an open map + form space for any logged-in user to add extra
 * points and detailed field information.
 */
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db, isFirebaseConfigured } from './firebase-config.js';

const mapEl = document.getElementById('userPanelMap');
const form = document.getElementById('upContribForm');
const alertBox = document.getElementById('upAlert');
const submitBtn = document.getElementById('upSubmitBtn');
const cancelEditBtn = document.getElementById('upCancelEditBtn');
const latInput = document.getElementById('upLat');
const lonInput = document.getElementById('upLon');
const titleInput = document.getElementById('upTitle');
const categorySelect = document.getElementById('upCategory');
const localityInput = document.getElementById('upLocality');
const descInput = document.getElementById('upDescription');

const searchInput = document.getElementById('upSearchInput');
const categoryFilter = document.getElementById('upCategoryFilter');
const mineOnlyCheckbox = document.getElementById('upMineOnly');
const pointsGrid = document.getElementById('upPointsGrid');

let currentUser = null;
let allPoints = [];
let editingId = null;
let upMap = null;
let pointsLayer = null;
let draftMarker = null;
const markersById = {};

function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

function showAlert(msg, type = 'info') {
  if (!alertBox) return;
  alertBox.textContent = msg;
  alertBox.className = `up-alert visible ${type}`;
}

function clearAlert() {
  if (!alertBox) return;
  alertBox.textContent = '';
  alertBox.className = 'up-alert';
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
}

function formatDate(ts) {
  const ms = toMillis(ts);
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleString();
}

async function initMap() {
  if (!mapEl || upMap || typeof L === 'undefined') return;
  const center = window.KTRLayers?.CENTER || [8.9935, 76.7735];
  upMap = L.map('userPanelMap', { center, zoom: 13 });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(upMap);

  try {
    const [outlineGj, wardsGj] = await Promise.all([
      window.KTRUtils.fetchJson('data/spatial/outline.geojson'),
      window.KTRUtils.fetchJson('data/spatial/wards.geojson')
    ]);
    L.geoJSON(wardsGj, { style: { color: '#145345', weight: 1, fillOpacity: 0.05 } }).addTo(upMap);
    L.geoJSON(outlineGj, { style: { color: '#111111', weight: 2.2, fillOpacity: 0 } }).addTo(upMap);
  } catch (_) {}

  pointsLayer = L.layerGroup().addTo(upMap);

  upMap.on('click', e => {
    const lat = Number(e.latlng.lat.toFixed(6));
    const lon = Number(e.latlng.lng.toFixed(6));
    if (latInput) latInput.value = String(lat);
    if (lonInput) lonInput.value = String(lon);
    if (draftMarker) upMap.removeLayer(draftMarker);
    draftMarker = L.circleMarker([lat, lon], {
      radius: 7,
      color: '#c2592b',
      fillColor: '#f6d58e',
      fillOpacity: 1,
      weight: 2.4
    }).bindTooltip('Selected point for new submission').addTo(upMap);
    showAlert(`Map point selected: ${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E`, 'info');
  });
}

function resetFormState() {
  editingId = null;
  form?.reset();
  if (submitBtn) submitBtn.textContent = 'Publish Point & Information';
  if (cancelEditBtn) cancelEditBtn.style.display = 'none';
  if (draftMarker && upMap) {
    upMap.removeLayer(draftMarker);
    draftMarker = null;
  }
}

function updateStats(visiblePoints) {
  const contributors = new Set(visiblePoints.map(p => p.uid)).size;
  const mineCount = currentUser ? visiblePoints.filter(p => p.uid === currentUser.uid).length : 0;
  const categories = new Set(visiblePoints.map(p => p.category).filter(Boolean)).size;

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(v);
  };
  setVal('upStatTotal', visiblePoints.length);
  setVal('upStatContributors', contributors);
  setVal('upStatMine', mineCount);
  setVal('upStatCategories', categories);
}

function renderPoints() {
  if (!pointsGrid) return;

  const visibleAll = allPoints.filter(p => p.status === 'approved' || p.status === 'pending' || (currentUser && p.uid === currentUser.uid));
  updateStats(visibleAll);

  const q = (searchInput?.value || '').trim().toLowerCase();
  const cat = categoryFilter ? categoryFilter.value : 'ALL';
  const mineOnly = Boolean(mineOnlyCheckbox?.checked);

  const filtered = visibleAll.filter(p => {
    if (p.status === 'hidden' || p.status === 'rejected') {
      if (!currentUser || p.uid !== currentUser.uid) return false;
    }
    const catOk = cat === 'ALL' || p.category === cat;
    const mineOk = !mineOnly || (currentUser && p.uid === currentUser.uid);
    const qOk = !q ||
      (p.title || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.locality || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.authorName || '').toLowerCase().includes(q);
    return catOk && mineOk && qOk;
  });

  if (pointsLayer) {
    pointsLayer.clearLayers();
    Object.keys(markersById).forEach(k => delete markersById[k]);

    filtered.forEach(pt => {
      if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number') return;
      const isMine = currentUser && pt.uid === currentUser.uid;
      const marker = L.circleMarker([pt.lat, pt.lon], {
        radius: 7,
        fillColor: isMine ? '#c2592b' : '#145345',
        color: '#ffffff',
        weight: 2,
        fillOpacity: 0.95
      });

      marker.bindPopup(`
        <div style="min-width:210px;font-size:0.8rem;">
          <span style="display:inline-block;padding:0.12rem 0.45rem;border-radius:999px;font-size:0.68rem;font-weight:700;background:#e7f5ec;color:#145345;margin-bottom:0.35rem;">${escapeHtml(pt.category)}</span>
          <h4 style="margin:0 0 0.25rem;font-size:0.92rem;color:#0f241f;">${escapeHtml(pt.title)}</h4>
          ${pt.locality ? `<div><strong>Locality:</strong> ${escapeHtml(pt.locality)}</div>` : ''}
          ${pt.description ? `<p style="margin:0.3rem 0;color:#364742;">${escapeHtml(pt.description)}</p>` : ''}
          <div style="font-size:0.72rem;color:#52635e;">${pt.lat.toFixed(5)}°N, ${pt.lon.toFixed(5)}°E &bull; Added by ${escapeHtml(pt.authorName || 'User')}</div>
        </div>
      `);
      marker.bindTooltip(`${pt.title} (${pt.category})`, { direction: 'top', offset: [0, -6] });
      marker.addTo(pointsLayer);
      markersById[pt.id] = marker;
    });
  }

  if (!filtered.length) {
    pointsGrid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;color:#52635e;">No user-contributed points match your current filter. Click on the map above to add the first point!</div>';
    return;
  }

  pointsGrid.innerHTML = filtered.map(pt => {
    const isMine = currentUser && pt.uid === currentUser.uid;
    return `
      <article class="up-point-card ${isMine ? 'is-mine' : ''}">
        <div class="up-point-head">
          <span class="badge ${isMine ? 'warn' : ''}">${escapeHtml(pt.category)}</span>
          ${isMine ? '<span class="badge">Your Contribution</span>' : ''}
        </div>
        <h4 class="up-point-title">${escapeHtml(pt.title)}</h4>
        ${pt.description ? `<p class="up-point-desc">${escapeHtml(pt.description)}</p>` : ''}
        <ul class="up-point-meta">
          <li><strong>Added By:</strong> ${escapeHtml(pt.authorName || 'Authenticated User')}</li>
          <li><strong>Ward / Locality:</strong> ${escapeHtml(pt.locality || 'Not specified')}</li>
          <li><strong>Coordinates:</strong> ${Number(pt.lat).toFixed(5)}°N, ${Number(pt.lon).toFixed(5)}°E</li>
          <li><strong>Posted:</strong> ${escapeHtml(formatDate(pt.createdAt))}</li>
        </ul>
        <div class="up-point-actions">
          <button type="button" class="btn btn-primary btn-sm" data-up-locate="${escapeHtml(pt.id)}">Locate on Map</button>
          <a class="btn btn-secondary btn-sm" href="interactive-map.html?contrib=${encodeURIComponent(pt.id)}">Open WebGIS</a>
          ${isMine ? `<button type="button" class="btn btn-secondary btn-sm" data-up-edit="${escapeHtml(pt.id)}">Edit</button>` : ''}
          ${isMine ? `<button type="button" class="btn btn-secondary btn-sm" data-up-del="${escapeHtml(pt.id)}" style="color:#9e2a1c;">Delete</button>` : ''}
        </div>
      </article>
    `;
  }).join('');
}

pointsGrid?.addEventListener('click', async e => {
  const locBtn = e.target.closest('[data-up-locate]');
  if (locBtn) {
    const id = locBtn.dataset.upLocate;
    const m = markersById[id];
    if (m && upMap) {
      mapEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      upMap.setView(m.getLatLng(), 16);
      setTimeout(() => m.openPopup(), 250);
    }
    return;
  }

  const editBtn = e.target.closest('[data-up-edit]');
  if (editBtn) {
    const pt = allPoints.find(p => p.id === editBtn.dataset.upEdit);
    if (!pt || !currentUser || pt.uid !== currentUser.uid) return;
    editingId = pt.id;
    if (titleInput) titleInput.value = pt.title || '';
    if (categorySelect) categorySelect.value = pt.category || 'Public Facility';
    if (localityInput) localityInput.value = pt.locality || '';
    if (descInput) descInput.value = pt.description || '';
    if (latInput) latInput.value = String(pt.lat);
    if (lonInput) lonInput.value = String(pt.lon);
    if (submitBtn) submitBtn.textContent = 'Save Point Changes';
    if (cancelEditBtn) cancelEditBtn.style.display = 'inline-flex';
    form?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showAlert(`Editing "${pt.title}". Update details and click Save Point Changes.`, 'info');
    return;
  }

  const delBtn = e.target.closest('[data-up-del]');
  if (delBtn) {
    const id = delBtn.dataset.upDel;
    const pt = allPoints.find(p => p.id === id);
    if (!pt || !currentUser || pt.uid !== currentUser.uid) return;
    delBtn.disabled = true;
    try {
      await deleteDoc(doc(db, 'contributed_locations', id));
      if (editingId === id) resetFormState();
      showAlert('Your contributed point was deleted.', 'info');
    } catch (err) {
      delBtn.disabled = false;
      showAlert(err?.message || 'Unable to delete point.', 'error');
    }
  }
});

cancelEditBtn?.addEventListener('click', () => {
  resetFormState();
  clearAlert();
});

form?.addEventListener('submit', async e => {
  e.preventDefault();
  clearAlert();

  if (!currentUser || !db) {
    showAlert('Sign in with Firebase configured to submit community points.', 'error');
    return;
  }

  const title = (titleInput?.value || '').trim();
  const category = categorySelect?.value || 'Public Facility';
  const locality = (localityInput?.value || '').trim();
  const description = (descInput?.value || '').trim();
  const lat = Number(latInput?.value);
  const lon = Number(lonInput?.value);

  if (title.length < 2) {
    showAlert('Please enter a location title (at least 2 characters).', 'error');
    return;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 8.85 || lat > 9.15 || lon < 76.65 || lon > 76.95) {
    showAlert('Click a point inside Kottarakkara on the map (Lat 8.85–9.15, Lon 76.65–76.95).', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = editingId ? 'Saving...' : 'Publishing...';

  try {
    if (editingId) {
      await updateDoc(doc(db, 'contributed_locations', editingId), {
        title,
        category,
        locality,
        description,
        lat,
        lon,
        updatedAt: serverTimestamp()
      });
      resetFormState();
      showAlert('Point information updated successfully.', 'success');
    } else {
      await addDoc(collection(db, 'contributed_locations'), {
        uid: currentUser.uid,
        authorName: currentUser.displayName || currentUser.email || 'Authenticated User',
        authorEmail: currentUser.email || '',
        title,
        category,
        locality,
        description,
        lat,
        lon,
        status: 'approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      resetFormState();
      showAlert('Extra point and information published! Now visible to all logged-in users and on the Interactive Map.', 'success');
    }
  } catch (err) {
    showAlert(err?.message || 'Unable to publish point. Verify Firestore is enabled and rules are published.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = editingId ? 'Save Point Changes' : 'Publish Point & Information';
  }
});

searchInput?.addEventListener('input', renderPoints);
categoryFilter?.addEventListener('change', renderPoints);
mineOnlyCheckbox?.addEventListener('change', renderPoints);

document.addEventListener('DOMContentLoaded', () => {
  initMap();
});

if (isFirebaseConfigured() && auth && db) {
  let unsub = null;
  onAuthStateChanged(auth, user => {
    currentUser = user;
    if (unsub) { unsub(); unsub = null; }
    if (user) {
      initMap();
      unsub = onSnapshot(collection(db, 'contributed_locations'), snap => {
        allPoints = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        allPoints.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        renderPoints();
      }, () => {
        if (pointsGrid) {
          pointsGrid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;color:#52635e;">Unable to read community points. Verify Firestore rules are published.</div>';
        }
      });
    }
  });
}
