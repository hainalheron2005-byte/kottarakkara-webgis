/**
 * Educational Resource Information System (Schools & Colleges)
 * Reads Kottarakkara school & college GeoJSONs converted from ESRI Shapefiles,
 * renders clean text-and-icon academic cards and informative map popups,
 * and powers interactive markers, search, and School/College filters.
 */
(function () {
  const ICONS = {
    school: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2"/><path d="M18 5v17"/><path d="m4 6 8-4 8 4"/><path d="M6 5v17"/><circle cx="12" cy="9" r="2"/></svg>',
    college: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    book: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    compass: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    database: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>'
  };

  const NA_TEXT = 'Data not available';

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatValueHtml(val, isAvailable) {
    if (!isAvailable || !val || val === NA_TEXT) {
      return `<span class="edu-na">${NA_TEXT}</span>`;
    }
    return escapeHtml(val);
  }

  function formatSubType(raw, category) {
    if (!raw) return category === 'college' ? 'College' : 'School';
    if (raw === 'college_university') return 'College / University';
    return raw
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  function buildReliableDescription(rec) {
    if (!rec.hasName) return null;

    const hasSpecificSubType = rec.subType && rec.subType.toLowerCase() !== rec.categoryLabel.toLowerCase();
    const hasReliableInfo =
      Boolean(rec.educationLevel) ||
      hasSpecificSubType ||
      rec.hasAddress;

    if (!hasReliableInfo) return null;

    const typePhrase = hasSpecificSubType ? rec.subType : rec.categoryLabel;
    const parts = [typePhrase];

    if (rec.educationLevel) {
      parts.push(`offering ${rec.educationLevel} education`);
    }
    if (rec.hasAddress) {
      parts.push(`located at ${rec.fullAddress}`);
    }

    return `${parts.join(', ')} within Kottarakkara Municipality.`;
  }

  function normalizeRecord(props, category, coords) {
    const p = props || {};
    const id = String((category === 'college' ? p.college_id : p.school_id) || '').trim();
    const cleanName = String((category === 'college' ? p.college_na : p.school_nam) || '').trim();
    const hasName = Boolean(cleanName);

    const locality = String(p.locality || '').trim();
    const pincode = String(p.pincode || '').trim();
    const address = String(p.address || '').trim();
    const educationLevel = String(p.education_ || '').trim();
    const source = String(p.source || '').trim();

    const lat = Number(p.latitude || (coords ? coords[1] : 0));
    const lon = Number(p.longitude || (coords ? coords[0] : 0));
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);

    const locationParts = [];
    if (address && (!hasName || address.toLowerCase() !== cleanName.toLowerCase())) {
      locationParts.push(address);
    }
    if (locality && (!locationParts.length || !locationParts[0].toLowerCase().includes(locality.toLowerCase()))) {
      locationParts.push(locality);
    }
    if (pincode) {
      locationParts.push(`PIN ${pincode}`);
    }

    const hasAddress = locationParts.length > 0;
    const fullAddress = hasAddress ? locationParts.join(', ') : NA_TEXT;
    const coordString = hasCoords ? `${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E` : NA_TEXT;
    const geoLocation = hasCoords
      ? (locality ? `${locality} (${coordString})` : coordString)
      : NA_TEXT;

    const categoryLabel = category === 'college' ? 'College' : 'School';
    const subType = formatSubType(String(p.institutio || '').trim(), category);

    const record = {
      id: id || NA_TEXT,
      hasId: Boolean(id),
      category,
      categoryLabel,
      subType,
      name: hasName ? cleanName : NA_TEXT,
      hasName,
      educationLevel,
      address,
      locality,
      pincode,
      hasAddress,
      fullAddress,
      lat,
      lon,
      hasCoords,
      coordString,
      geoLocation,
      source: source || NA_TEXT,
      hasSource: Boolean(source)
    };

    record.description = buildReliableDescription(record);
    return record;
  }

  function buildPopupHtml(props, category, coords) {
    const item = normalizeRecord(props, category, coords);
    const showSubtypeBadge = item.subType && item.subType.toLowerCase() !== item.categoryLabel.toLowerCase();
    const iconSvg = ICONS[item.category];

    const extraRow = item.category === 'school'
      ? `<tr><th>Education Level</th><td>${formatValueHtml(item.educationLevel, Boolean(item.educationLevel))}</td></tr>`
      : '';

    return `
      <div class="edu-popup">
        <div class="edu-popup-head ${item.category}">
          <span class="edu-icon-badge ${item.category}">${iconSvg}</span>
          <div style="min-width:0;flex:1;">
            <div class="edu-popup-badges">
              <span class="edu-popup-badge ${item.category}">${escapeHtml(item.categoryLabel)}</span>
              ${showSubtypeBadge ? `<span class="edu-popup-badge">${escapeHtml(item.subType)}</span>` : ''}
            </div>
            <h4 class="edu-popup-title ${item.hasName ? '' : 'is-na'}">${escapeHtml(item.name)}</h4>
          </div>
        </div>
        <div class="edu-popup-body">
          ${item.description ? `<p class="edu-popup-desc">${escapeHtml(item.description)}</p>` : ''}
          <table class="edu-popup-table">
            <tr><th>Institution Type</th><td>${escapeHtml(item.categoryLabel)}${showSubtypeBadge ? ` (${escapeHtml(item.subType)})` : ''}</td></tr>
            <tr><th>Address</th><td>${formatValueHtml(item.fullAddress, item.hasAddress)}</td></tr>
            <tr><th>Location (GIS)</th><td>${formatValueHtml(item.geoLocation, item.hasCoords)}</td></tr>
            ${extraRow}
            <tr><th>Data Source</th><td>${formatValueHtml(item.source, item.hasSource)}</td></tr>
          </table>
          <div class="edu-popup-id">
            <span>GIS Record ID: <code>${escapeHtml(item.id)}</code></span>
          </div>
        </div>
      </div>
    `;
  }

  function buildCardHtml(item, idx) {
    const showSubtypeBadge = item.subType && item.subType.toLowerCase() !== item.categoryLabel.toLowerCase();
    const iconSvg = ICONS[item.category];
    const extraMetaHtml = item.category === 'school'
      ? `<li class="edu-meta-item"><span class="edu-meta-icon">${ICONS.book}</span><span class="edu-meta-text"><strong>Education Level:</strong> ${formatValueHtml(item.educationLevel, Boolean(item.educationLevel))}</span></li>`
      : '';

    return `
      <article class="edu-card ${item.category}" data-inst-key="${escapeHtml(item.category + '_' + item.id)}">
        <div class="edu-card-head">
          <div class="edu-head-left">
            <span class="edu-icon-badge ${item.category}">${iconSvg}</span>
            <div class="edu-badges-wrap">
              <span class="edu-type-pill ${item.category}">${escapeHtml(item.categoryLabel)}</span>
              ${showSubtypeBadge ? `<span class="edu-subtype-pill">${escapeHtml(item.subType)}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="edu-card-body">
          <h4 class="edu-card-title ${item.hasName ? '' : 'is-na'}">${escapeHtml(item.name)}</h4>
          ${item.description ? `<p class="edu-card-desc">${escapeHtml(item.description)}</p>` : ''}
          <ul class="edu-meta-list">
            <li class="edu-meta-item">
              <span class="edu-meta-icon">${ICONS.pin}</span>
              <span class="edu-meta-text"><strong>Address:</strong> ${formatValueHtml(item.fullAddress, item.hasAddress)}</span>
            </li>
            <li class="edu-meta-item">
              <span class="edu-meta-icon">${ICONS.compass}</span>
              <span class="edu-meta-text"><strong>Location:</strong> ${formatValueHtml(item.geoLocation, item.hasCoords)}</span>
            </li>
            ${extraMetaHtml}
            <li class="edu-meta-item">
              <span class="edu-meta-icon">${ICONS.database}</span>
              <span class="edu-meta-text"><strong>Source:</strong> ${formatValueHtml(item.source, item.hasSource)}</span>
            </li>
          </ul>
          <div class="edu-card-id">
            <span>GIS Record ID: <code>${escapeHtml(item.id)}</code></span>
          </div>
          <div class="edu-card-footer">
            <button type="button" class="btn btn-primary btn-sm" data-focus-idx="${idx}">Locate on Map</button>
            <a class="btn btn-secondary btn-sm" href="interactive-map.html?layer=${item.category === 'college' ? 'colleges' : 'schools'}&inst=${encodeURIComponent(item.id)}">Open in WebGIS</a>
          </div>
        </div>
      </article>
    `;
  }

  function computeDisplayCoords(entries) {
    const groups = new Map();
    entries.forEach(entry => {
      const key = `${entry.item.lat.toFixed(6)},${entry.item.lon.toFixed(6)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(entry);
    });

    const displayPositions = new Map();
    groups.forEach(list => {
      if (list.length === 1) {
        const e = list[0];
        displayPositions.set(e.key, [e.item.lat, e.item.lon]);
      } else {
        const radius = 0.00011; // ~12 m radial separation so overlapping points are individually clickable
        list.forEach((e, i) => {
          const angle = (2 * Math.PI * i) / list.length;
          displayPositions.set(e.key, [
            e.item.lat + radius * Math.sin(angle),
            e.item.lon + radius * Math.cos(angle)
          ]);
        });
      }
    });
    return displayPositions;
  }

  window.KTREducation = {
    POPUP_OPTIONS: { className: 'edu-leaflet-popup', maxWidth: 345, minWidth: 260, autoPanPadding: [24, 24] },
    normalizeRecord,
    buildPopupHtml
  };

  // Initialize Educational Resource Information System Section on index.html
  document.addEventListener('DOMContentLoaded', async () => {
    const cardsGrid = document.getElementById('eduCardsGrid');
    const mapEl = document.getElementById('eduInteractiveMap');
    const searchInput = document.getElementById('eduSearchInput');
    const resetBtn = document.getElementById('eduResetBtn');
    const countLabel = document.getElementById('eduResultsCount');
    const filterButtons = document.querySelectorAll('.edu-filter-btn[data-edu-filter]');

    if (!cardsGrid || !mapEl) return;

    let activeType = 'ALL';
    let allItems = [];
    let eduMap = null;
    let markerGroup = null;
    const markersByKey = {};

    function highlightCard(instKey, scrollIntoCardGrid) {
      cardsGrid.querySelectorAll('.edu-card.is-active').forEach(el => el.classList.remove('is-active'));
      const safeKey = (window.CSS && typeof window.CSS.escape === 'function')
        ? window.CSS.escape(instKey)
        : instKey.replace(/["\\]/g, '\\$&');
      const cardEl = cardsGrid.querySelector(`.edu-card[data-inst-key="${safeKey}"]`);
      if (cardEl) {
        cardEl.classList.add('is-active');
        if (scrollIntoCardGrid) {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }

    try {
      const [schoolsGj, collegesGj, outlineGj] = await Promise.all([
        window.KTRUtils.fetchJson('data/spatial/schools.geojson'),
        window.KTRUtils.fetchJson('data/spatial/colleges.geojson'),
        window.KTRUtils.fetchJson('data/spatial/outline.geojson')
      ]);

      allItems = [
        ...collegesGj.features.map((f, idx) => {
          const item = normalizeRecord(f.properties, 'college', f.geometry.coordinates);
          return {
            key: `college_${item.id}_${idx}`,
            cardKey: `college_${item.id}`,
            item,
            rawProps: f.properties,
            coords: f.geometry.coordinates
          };
        }),
        ...schoolsGj.features.map((f, idx) => {
          const item = normalizeRecord(f.properties, 'school', f.geometry.coordinates);
          return {
            key: `school_${item.id}_${idx}`,
            cardKey: `school_${item.id}`,
            item,
            rawProps: f.properties,
            coords: f.geometry.coordinates
          };
        })
      ];

      // Initialize Leaflet Interactive Map for Schools & Colleges
      if (typeof L !== 'undefined') {
        eduMap = L.map('eduInteractiveMap', { center: window.KTRLayers.CENTER, zoom: 13 });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(eduMap);
        L.geoJSON(outlineGj, { style: { color: '#111111', weight: 2.2, fillOpacity: 0.03 } }).addTo(eduMap);
        markerGroup = L.layerGroup().addTo(eduMap);
      }

      function applyFilters() {
        const q = (searchInput ? searchInput.value : '').trim().toLowerCase();

        if (resetBtn) {
          resetBtn.style.display = (activeType !== 'ALL' || q !== '') ? 'inline-flex' : 'none';
        }

        const filtered = allItems.filter(({ item }) => {
          const typeOk = activeType === 'ALL' || item.category === activeType;
          const qOk =
            !q ||
            (item.hasName && item.name.toLowerCase().includes(q)) ||
            (item.hasAddress && item.fullAddress.toLowerCase().includes(q)) ||
            item.subType.toLowerCase().includes(q) ||
            item.categoryLabel.toLowerCase().includes(q) ||
            item.educationLevel.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q);
          return typeOk && qOk;
        });

        if (countLabel) {
          const sCount = filtered.filter(x => x.item.category === 'school').length;
          const cCount = filtered.filter(x => x.item.category === 'college').length;
          countLabel.textContent = `Showing ${filtered.length} institutions (${sCount} Schools, ${cCount} Colleges)`;
        }

        // Render Information Cards
        if (!filtered.length) {
          cardsGrid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;">No matching schools or colleges found for the current search or filter.</div>';
        } else {
          cardsGrid.innerHTML = filtered.map((entry, idx) => buildCardHtml(entry.item, idx)).join('');
          cardsGrid.querySelectorAll('[data-focus-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
              const entry = filtered[Number(btn.dataset.focusIdx)];
              if (!entry || !eduMap) return;
              highlightCard(entry.cardKey, false);
              mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              const m = markersByKey[entry.key];
              if (m) {
                eduMap.setView(m.getLatLng(), 16);
                setTimeout(() => m.openPopup(), 250);
              }
            });
          });
        }

        // Render Interactive Markers
        if (markerGroup) {
          markerGroup.clearLayers();
          Object.keys(markersByKey).forEach(k => delete markersByKey[k]);
          const displayCoords = computeDisplayCoords(filtered);

          filtered.forEach(entry => {
            const { item, rawProps, coords, key, cardKey } = entry;
            const isCol = item.category === 'college';
            const pos = displayCoords.get(key) || [item.lat, item.lon];

            const marker = L.circleMarker(pos, {
              radius: isCol ? 8 : 6.5,
              fillColor: isCol ? '#6a1b9a' : '#0277bd',
              color: '#ffffff',
              weight: 1.8,
              fillOpacity: 0.94
            });

            marker.bindPopup(buildPopupHtml(rawProps, item.category, coords), window.KTREducation.POPUP_OPTIONS);
            const tooltipName = item.hasName ? item.name : `${item.categoryLabel} (${NA_TEXT})`;
            marker.bindTooltip(`${tooltipName} • ${item.categoryLabel}`, { direction: 'top', offset: [0, -6] });
            marker.on('click', () => highlightCard(cardKey, true));
            marker.addTo(markerGroup);
            markersByKey[key] = marker;
          });
        }
      }

      filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
          activeType = btn.dataset.eduFilter;
          filterButtons.forEach(b => b.classList.toggle('active', b === btn));
          applyFilters();
        });
      });

      searchInput?.addEventListener('input', applyFilters);
      resetBtn?.addEventListener('click', () => {
        activeType = 'ALL';
        filterButtons.forEach(b => b.classList.toggle('active', b.dataset.eduFilter === 'ALL'));
        if (searchInput) searchInput.value = '';
        applyFilters();
      });

      applyFilters();
    } catch (err) {
      cardsGrid.innerHTML = `<div class="card" style="grid-column:1/-1;">Unable to load educational institutions: ${escapeHtml(err.message)}</div>`;
    }
  });
})();
