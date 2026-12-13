/**
 * Authenticated User Location Contributions (interactive-map.html)
 * Allows any logged-in user to click the map and publish extra points and
 * information to Firestore (`contributed_locations`), streams all community
 * points in real time, and lets authors edit/delete only their own records.
 */
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db, isFirebaseConfigured } from './firebase-config.js';

const addBtn = document.getElementById('addLocationBtn');
const panel = document.getElementById('addLocationPanel');
const closeBtn = document.getElementById('closeAddLocationBtn');
const pickBtn = document.getElementById('pickMapCoordBtn');
const form = document.getElementById('addLocationForm');
const alertEl = document.getElementById('addLocationAlert');
const latInput = document.getElementById('contribLat');
const lonInput = document.getElementById('contribLon');
const submitBtn = document.getElementById('submitLocationBtn');
const contribListEl = document.getElementById('contribMiniList');

let currentUser = null;
let pickingMode = false;
let contribLayer = null;
let pickMarker = null;
let unsubContrib = null;
let cachedItems = [];
const markersById = {};
const requestedContribId = new URLSearchParams(window.location.search).get('contrib');
let didFocusRequested = false;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

function showMsg(text, type = 'info') {
  if (!alertEl) return;
  alertEl.textContent = text;
  alertEl.className = `contrib-alert visible ${type}`;
}

function clearMsg() {
  if (!alertEl) return;
  alertEl.textContent = '';
  alertEl.className = 'contrib-alert';
}

function getLeafletMap() {
  return window.KTRMap?.getLeafletMap?.() || null;
}

function setPicking(active) {
  pickingMode = Boolean(active);
  window.KTRMap?.setPickCursor?.(pickingMode);
  if (pickBtn) {
    pickBtn.classList.toggle('active', pickingMode);
    pickBtn.textContent = pickingMode ? 'Click Map to Pick...' : 'Pick Point on Map';
  }
}

function setPanelOpen(open) {
  if (!panel) return;
  panel.classList.toggle('visible', open);
  addBtn?.classList.toggle('active', open);
  if (!open) {
    setPicking(false);
    if (pickMarker && contribLayer) {
      contribLayer.removeLayer(pickMarker);
      pickMarker = null;
    }
  } else {
    clearMsg();
    if (window.KTRMap?.is3DMode?.()) {
      window.KTRMap.switchTo2D();
    }
    setPicking(true);
  }
}

function bindMapClickOnce() {
  const map = getLeafletMap();
  if (!map || map._ktrContribBound) return;
  map._ktrContribBound = true;

  map.on('click', e => {
    if (!pickingMode) return;
    const lat = Number(e.latlng.lat.toFixed(6));
    const lon = Number(e.latlng.lng.toFixed(6));
    if (latInput) latInput.value = String(lat);
    if (lonInput) lonInput.value = String(lon);

    if (contribLayer) {
      if (pickMarker) contribLayer.removeLayer(pickMarker);
      pickMarker = L.circleMarker([lat, lon], {
        pane: 'measurePane',
        radius: 7,
        color: '#c2592b',
        fillColor: '#f6d58e',
        fillOpacity: 1,
        weight: 2.2
      }).addTo(contribLayer);
    }
    setPicking(false);
    showMsg(`Coordinates selected: ${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E`, 'info');
  });
}

function renderContribMarkers(items) {
  const map = getLeafletMap();
  if (!map || !currentUser || typeof L === 'undefined') return;
  if (!contribLayer) {
    contribLayer = L.layerGroup().addTo(map);
  }
  contribLayer.clearLayers();
  Object.keys(markersById).forEach(k => delete markersById[k]);

  const visibleItems = items.filter(it => it.status === 'approved' || it.status === 'pending' || it.uid === currentUser.uid);

  if (contribListEl) {
    contribListEl.innerHTML = visibleItems.length
      ? visibleItems.slice(0, 12).map(it => `
          <button type="button" class="contrib-mini-item" data-jump-cid="${escapeHtml(it.id)}">
            <strong>${escapeHtml(it.title)}</strong>
            <span>${escapeHtml(it.category)} &bull; ${escapeHtml(it.authorName || 'User')}</span>
          </button>
        `).join('')
      : '<div style="font-size:0.74rem;color:#52635e;">No community points yet.</div>';
  }

  visibleItems.forEach(item => {
    if (typeof item.lat !== 'number' || typeof item.lon !== 'number') return;
    if ((item.status === 'hidden' || item.status === 'rejected') && item.uid !== currentUser.uid) return;

    const isMine = item.uid === currentUser.uid;
    const fillColor = isMine ? '#c2592b' : '#145345';

    const marker = L.circleMarker([item.lat, item.lon], {
      radius: 7,
      fillColor,
      color: '#ffffff',
      weight: 2,
      fillOpacity: 0.95
    });

    const deleteBtnHtml = isMine
      ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-secondary btn-sm contrib-del-btn" data-del-id="${escapeHtml(item.id)}" style="padding:0.22rem 0.55rem;font-size:0.74rem;color:#9e2a1c;">Delete My Point</button></div>`
      : '';

    marker.bindPopup(`
      <div style="min-width:210px;font-size:0.8rem;">
        <span style="display:inline-block;padding:0.12rem 0.45rem;border-radius:999px;font-size:0.68rem;font-weight:700;background:#e7f5ec;color:#145345;margin-bottom:0.35rem;">${escapeHtml(item.category)}</span>
        <h4 style="margin:0 0 0.25rem;font-size:0.92rem;color:#0f241f;">${escapeHtml(item.title)}</h4>
        ${item.locality ? `<div><strong>Locality:</strong> ${escapeHtml(item.locality)}</div>` : ''}
        ${item.description ? `<p style="margin:0.3rem 0;color:#364742;">${escapeHtml(item.description)}</p>` : ''}
        <div style="font-size:0.72rem;color:#52635e;">${item.lat.toFixed(5)}°N, ${item.lon.toFixed(5)}°E &bull; By ${escapeHtml(item.authorName || 'Authenticated User')}</div>
        ${deleteBtnHtml}
      </div>
    `);

    marker.on('popupopen', () => {
      const delBtn = document.querySelector(`.contrib-del-btn[data-del-id="${CSS.escape(item.id)}"]`);
      delBtn?.addEventListener('click', async () => {
        if (!currentUser || item.uid !== currentUser.uid) return;
        delBtn.disabled = true;
        try {
          await deleteDoc(doc(db, 'contributed_locations', item.id));
          map.closePopup();
        } catch (err) {
          alert(err?.message || 'Unable to delete point.');
        }
      });
    });

    marker.addTo(contribLayer);
    markersById[item.id] = marker;
  });

  if (requestedContribId && !didFocusRequested && markersById[requestedContribId]) {
    didFocusRequested = true;
    const targetM = markersById[requestedContribId];
    map.setView(targetM.getLatLng(), 16);
    setTimeout(() => targetM.openPopup(), 300);
  }
}

contribListEl?.addEventListener('click', e => {
  const btn = e.target.closest('[data-jump-cid]');
  if (!btn) return;
  const m = markersById[btn.dataset.jumpCid];
  const map = getLeafletMap();
  if (m && map) {
    if (window.KTRMap?.is3DMode?.()) window.KTRMap.switchTo2D();
    map.setView(m.getLatLng(), 16);
    setTimeout(() => m.openPopup(), 250);
  }
});

addBtn?.addEventListener('click', () => {
  const isOpen = panel?.classList.contains('visible');
  bindMapClickOnce();
  setPanelOpen(!isOpen);
});

closeBtn?.addEventListener('click', () => setPanelOpen(false));
pickBtn?.addEventListener('click', () => {
  bindMapClickOnce();
  setPicking(!pickingMode);
});

form?.addEventListener('submit', async e => {
  e.preventDefault();
  clearMsg();

  if (!currentUser || !db) {
    showMsg('You must be signed in with Firebase & Firestore configured to submit a location.', 'error');
    return;
  }

  const title = document.getElementById('contribTitle').value.trim();
  const category = document.getElementById('contribCategory').value;
  const locality = document.getElementById('contribLocality').value.trim();
  const description = document.getElementById('contribDescription').value.trim();
  const lat = Number(latInput.value);
  const lon = Number(lonInput.value);

  if (title.length < 2) {
    showMsg('Please enter a location title (at least 2 characters).', 'error');
    return;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 8.85 || lat > 9.15 || lon < 76.65 || lon > 76.95) {
    showMsg('Please pick or enter valid coordinates inside Kottarakkara Municipality (Lat 8.85–9.15, Lon 76.65–76.95).', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Publishing...';

  try {
    await addDoc(collection(db, 'contributed_locations'), {
      uid: currentUser.uid,
      authorName: currentUser.displayName || currentUser.email || 'Researcher',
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

    form.reset();
    if (pickMarker && contribLayer) {
      contribLayer.removeLayer(pickMarker);
      pickMarker = null;
    }
    showMsg('Published live! Visible to all logged-in users on the map and User Panel.', 'success');
  } catch (err) {
    showMsg(err?.message || 'Unable to save location. Ensure Firestore is enabled and rules are published.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Publish Location';
  }
});

if (isFirebaseConfigured() && auth && db) {
  onAuthStateChanged(auth, user => {
    currentUser = user;
    if (unsubContrib) { unsubContrib(); unsubContrib = null; }
    if (user) {
      bindMapClickOnce();
      unsubContrib = onSnapshot(collection(db, 'contributed_locations'), snap => {
        cachedItems = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderContribMarkers(cachedItems);
      });
    } else if (contribLayer) {
      contribLayer.clearLayers();
    }
  });
}
