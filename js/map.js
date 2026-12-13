/**
 * Full-Screen Interactive WebGIS (Leaflet 2D + MapLibre GL JS 3D Terrain)
 * Supports layer toggling, opacity, basemaps, search, measurement, live DEM profile,
 * coordinate readout, compass, legend, and URL deep-linking.
 */
(function () {
  const L_MAP_EL = document.getElementById('leafletMap');
  const ML_MAP_EL = document.getElementById('maplibreMap');
  if (!L_MAP_EL) return;

  const CENTER = window.KTRLayers.CENTER;
  const BOUNDS = window.KTRLayers.RASTER_BOUNDS;
  const params = new URLSearchParams(window.location.search);

  let currentMode = params.get('mode') === '3d' ? '3d' : '2d';
  let activeBasemap = 'osm';
  let map = null;
  let mlMap = null;
  let mlLoaded = false;
  let demGrid = null;
  let profileChart = null;

  const layerState = {};     // id -> { visible, opacity, spec, leafletLayer }
  const dataCache = {};      // url -> parsed json
  const searchIndex = [];    // { label, category, lat, lon, bounds, layerId }

  const hasLeaflet = typeof L !== 'undefined';

  // 1. Initialize Leaflet 2D Map (if library loaded)
  const BASEMAPS = hasLeaflet ? {
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '&copy; Esri World Imagery' }),
    topo: L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '&copy; Esri Topo' }),
    clean: L.tileLayer('', { maxZoom: 19 })
  } : {};

  if (hasLeaflet) {
    map = L.map('leafletMap', {
      center: CENTER,
      zoom: window.KTRLayers.DEFAULT_ZOOM,
      zoomControl: true
    });
    const rasterPane = map.createPane('rasterPane');
    rasterPane.style.zIndex = '250';
    const measurePane = map.createPane('measurePane');
    measurePane.style.zIndex = '620';
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
    BASEMAPS.osm.addTo(map);
  } else {
    L_MAP_EL.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#dcebe5;padding:2rem;text-align:center;"><div><h3>Interactive Map Libraries Require Network Access on First Load</h3><p style="margin-top:0.5rem;opacity:0.85;">Leaflet / MapLibre GL JS scripts load from unpkg.com CDN. Connect to the internet or host on GitHub Pages to view live 2D/3D map tiles.</p></div></div>';
  }

  // Basemap selector
  const basemapSel = document.getElementById('basemapSelect');
  if (basemapSel) {
    basemapSel.addEventListener('change', () => {
      if (map) Object.values(BASEMAPS).forEach(b => map.removeLayer(b));
      activeBasemap = basemapSel.value;
      if (map && BASEMAPS[activeBasemap]) BASEMAPS[activeBasemap].addTo(map);
      if (mlMap && mlLoaded) syncMapLibreBasemap();
    });
  }

  // Coordinate & Live Elevation Readout
  const coordOut = document.getElementById('coordReadout');
  function sampleDemAt(lon, lat) {
    if (!demGrid) return { elev: null, slope: null };
    const b = demGrid.bounds;
    if (lon < b.west || lon > b.east || lat < b.south || lat > b.north) return { elev: null, slope: null };
    const c = Math.round(((lon - b.west) / (b.east - b.west)) * (demGrid.width - 1));
    const r = Math.round(((b.north - lat) / (b.north - b.south)) * (demGrid.height - 1));
    const idx = r * demGrid.width + c;
    return { elev: demGrid.elevation[idx], slope: demGrid.slope[idx] };
  }

  if (map) {
    map.on('mousemove', e => {
      if (!coordOut) return;
      const { lat, lng } = e.latlng;
      const s = sampleDemAt(lng, lat);
      const elevTxt = s.elev !== null ? `Elev: ${s.elev} m | Slope: ${s.slope ?? '—'}°` : 'Outside DEM';
      coordOut.textContent = `Lat: ${lat.toFixed(5)}°N  Lon: ${lng.toFixed(5)}°E  |  ${elevTxt}`;
    });
  }

  // 2. Build Dark Accordion GIS Layer Manager (10 Organised Categories)
  const sidebarBody = document.getElementById('layerGroupsContainer');
  const legendBody = document.getElementById('legendContainer');
  const legendPanel = document.getElementById('legendPanel');
  const toggleLegendBtn = document.getElementById('toggleLegendBtn');
  const legendCountBadge = document.getElementById('legendCountBadge');
  const legendToggleInd = document.getElementById('legendToggleInd');
  const mapStageEl = document.querySelector('.map-stage');
  const activeLayerCountEl = document.getElementById('activeLayerCount');

  function setLegendCollapsed(collapsed) {
    if (!legendPanel) return;
    legendPanel.classList.toggle('collapsed', collapsed);
    if (toggleLegendBtn) toggleLegendBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    if (legendToggleInd) legendToggleInd.textContent = collapsed ? '+' : '−';
  }

  toggleLegendBtn?.addEventListener('click', () => {
    const isCollapsed = legendPanel?.classList.contains('collapsed');
    setLegendCollapsed(!isCollapsed);
  });

  const requestedLayer = params.get('layer');
  const requestedFocus = params.get('focus');
  const requestedWard = params.get('ward');
  const requestedInst = params.get('inst');

  // Index existing layer specs from window.KTRLayers.GROUPS without altering or duplicating them
  const specById = {};
  window.KTRLayers.GROUPS.forEach(g => {
    g.layers.forEach(spec => {
      specById[spec.id] = spec;
    });
  });

  const ACCORDION_CATEGORIES = [
    { id: 'admin', label: 'Administrative & Location', layerIds: ['outline', 'wards'] },
    { id: 'geoscience', label: 'Geology, Geomorphology & Soil', layerIds: ['geology', 'geomorphology', 'soil'] },
    { id: 'hydro', label: 'Watershed & Drainage', layerIds: ['watershed', 'drainage'] },
    { id: 'terrain', label: 'DEM, Slope & Hillshade', layerIds: ['dem', 'slope', 'hillshade'] },
    { id: 'infra', label: 'Transport & Public Institutions', layerIds: ['roads_thematic', 'roads_osm', 'railway', 'schools', 'colleges'] },
    { id: 'disaster', label: 'Disaster Susceptibility', layerIds: ['suscept_flood', 'suscept_slope'] },
    { id: 'lulc', label: 'Land Use & Land Cover', layerIds: [], emptyNote: 'No standalone LULC GIS layer in current workspace.' },
    { id: 'socioecon', label: 'Social & Economic Resources', layerIds: [], emptyNote: 'No standalone socio-economic layer in workspace (see Schools, Colleges & Wards).' },
    { id: 'tourism', label: 'Tourism & Heritage', layerIds: ['landmarks'] },
    { id: 'other', label: 'Other Available GIS Layers', layerIds: ['contours', 'pseudocolour'] }
  ];

  // Ensure any future layer added to KTRLayers.GROUPS is also included under Other Available GIS Layers
  const mappedIds = new Set(ACCORDION_CATEGORIES.flatMap(c => c.layerIds));
  Object.keys(specById).forEach(id => {
    if (!mappedIds.has(id)) {
      ACCORDION_CATEGORIES[ACCORDION_CATEGORIES.length - 1].layerIds.push(id);
    }
  });

  const groupElements = [];

  function setGroupExpanded(grpEl, expanded) {
    grpEl.classList.toggle('closed', !expanded);
    const hdr = grpEl.querySelector('.layer-group-header');
    const ind = grpEl.querySelector('.group-expand-ind');
    if (hdr) hdr.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (ind) ind.textContent = expanded ? '−' : '+';
  }

  function updateGroupActiveBadges() {
    let totalActive = 0;
    Object.values(layerState).forEach(st => { if (st.visible) totalActive++; });
    if (activeLayerCountEl) {
      activeLayerCountEl.textContent = `${totalActive} active`;
    }

    groupElements.forEach(({ el, layerIds }) => {
      const count = layerIds.filter(id => layerState[id]?.visible).length;
      const badge = el.querySelector('.group-active-badge');
      if (badge) {
        badge.textContent = count > 0 ? `${count}` : '';
        badge.style.display = count > 0 ? 'inline-block' : 'none';
      }
    });
  }

  ACCORDION_CATEGORIES.forEach(cat => {
    const specs = cat.layerIds.map(id => specById[id]).filter(Boolean);
    const grpEl = document.createElement('div');
    grpEl.className = 'layer-group closed';
    grpEl.dataset.catId = cat.id;

    grpEl.innerHTML = `
      <button type="button" class="layer-group-header" aria-expanded="false">
        <span class="group-header-left">
          <span class="group-arrow" aria-hidden="true">▸</span>
          <span class="group-title">${cat.label}</span>
        </span>
        <span class="group-header-right">
          <span class="group-active-badge" style="display:none;" title="Active layers in this category"></span>
          <span class="group-expand-ind" aria-hidden="true">+</span>
        </span>
      </button>
      <div class="layer-group-body"></div>
    `;

    grpEl.querySelector('.layer-group-header').addEventListener('click', () => {
      const willOpen = grpEl.classList.contains('closed');
      setGroupExpanded(grpEl, willOpen);
    });

    const bodyEl = grpEl.querySelector('.layer-group-body');

    if (!specs.length) {
      const note = document.createElement('div');
      note.className = 'layer-empty-note';
      note.textContent = cat.emptyNote || 'No datasets in this category.';
      bodyEl.appendChild(note);
    } else {
      specs.forEach(spec => {
        const startOn = spec.defaultOn || spec.id === requestedLayer;
        const defaultOpacity = spec.id === 'hillshade' ? 0.55 : (spec.id === 'dem' ? 0.78 : 0.85);
        const defaultPct = `${Math.round(defaultOpacity * 100)}%`;
        layerState[spec.id] = { visible: startOn, opacity: defaultOpacity, spec, leafletLayer: null };

        const wrap = document.createElement('div');
        wrap.className = 'layer-item-wrap';
        wrap.dataset.layerId = spec.id;
        wrap.dataset.layerSearch = `${spec.name} ${spec.id} ${cat.label}`.toLowerCase();

        wrap.innerHTML = `
          <div class="layer-row">
            <label>
              <input type="checkbox" data-layer-id="${spec.id}" ${startOn ? 'checked' : ''} />
              <span class="layer-swatch" style="background:${spec.color};"></span>
              <span class="layer-name-txt">${spec.name}</span>
            </label>
            <button type="button" class="layer-opt-btn" title="Layer opacity settings" aria-label="Opacity settings for ${spec.name}" aria-expanded="false">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
            </button>
          </div>
          <div class="layer-options-drawer">
            <span>Opacity</span>
            <input type="range" class="opacity-range" min="0.1" max="1" step="0.05" value="${defaultOpacity}" title="Layer Opacity" data-op-id="${spec.id}" />
            <span class="opacity-val">${defaultPct}</span>
          </div>
        `;

        const chk = wrap.querySelector('input[type="checkbox"]');
        const optBtn = wrap.querySelector('.layer-opt-btn');
        const drawer = wrap.querySelector('.layer-options-drawer');
        const range = wrap.querySelector('.opacity-range');
        const valSpan = wrap.querySelector('.opacity-val');

        chk.addEventListener('change', e => toggleLayer(spec.id, e.target.checked));
        optBtn.addEventListener('click', () => {
          const isOpen = drawer.classList.toggle('open');
          optBtn.classList.toggle('open', isOpen);
          optBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
        range.addEventListener('input', e => {
          const op = Number(e.target.value);
          if (valSpan) valSpan.textContent = `${Math.round(op * 100)}%`;
          setLayerOpacity(spec.id, op);
        });

        bodyEl.appendChild(wrap);
      });
    }

    sidebarBody.appendChild(grpEl);
    groupElements.push({ el: grpEl, label: cat.label, layerIds: specs.map(s => s.id) });
  });

  const emptySearchMsg = document.createElement('div');
  emptySearchMsg.className = 'layer-search-empty';
  emptySearchMsg.style.display = 'none';
  emptySearchMsg.textContent = 'No matching GIS datasets found.';
  sidebarBody.appendChild(emptySearchMsg);

  updateGroupActiveBadges();

  async function fetchCached(url) {
    if (!dataCache[url]) dataCache[url] = await window.KTRUtils.fetchJson(url);
    return dataCache[url];
  }

  async function buildLeafletLayer(id) {
    const st = layerState[id];
    const spec = st.spec;
    if (st.leafletLayer) return st.leafletLayer;

    if (spec.type === 'raster') {
      st.leafletLayer = L.imageOverlay(encodeURI(spec.url), BOUNDS, {
        opacity: st.opacity,
        pane: 'rasterPane',
        className: id === 'hillshade' ? 'hillshade-blend' : ''
      });
    } else if (spec.type === 'landmarks') {
      const data = await fetchCached(spec.url);
      const grp = L.layerGroup();
      data.verified_points.forEach(pt => {
        const m = L.circleMarker([pt.lat, pt.lon], {
          radius: 8, fillColor: '#d49a2a', color: '#1b2623', weight: 2, fillOpacity: 0.95
        }).bindPopup(`
          <strong>${pt.name}</strong><br>
          <em>${pt.category}</em><br>
          <small>${pt.verified_status}</small><br>
          <p style="margin:0.35rem 0;">${pt.description}</p>
          ${pt.image ? `<img src="${encodeURI(pt.image)}" style="width:180px;border-radius:6px;margin-top:4px;" />` : ''}
        `);
        m._ktrId = pt.id;
        grp.addLayer(m);
      });
      st.leafletLayer = grp;
    } else if (spec.type === 'derived_flood' || spec.type === 'derived_slope') {
      if (!demGrid) demGrid = await fetchCached('data/rasters/dem_grid.json');
      const grp = L.layerGroup();
      const b = demGrid.bounds;
      for (let r = 0; r < demGrid.height; r += 2) {
        const lat = b.north - (r / (demGrid.height - 1)) * (b.north - b.south);
        for (let c = 0; c < demGrid.width; c += 2) {
          const idx = r * demGrid.width + c;
          const z = demGrid.elevation[idx], slp = demGrid.slope[idx];
          if (z === null) continue;
          const lon = b.west + (c / (demGrid.width - 1)) * (b.east - b.west);
          if (spec.type === 'derived_flood' && z <= 32) {
            L.circleMarker([lat, lon], { radius: 4, stroke: false, fillColor: '#0277bd', fillOpacity: 0.55 })
              .bindPopup(`<strong>Lowland Waterlogging Susceptibility (DEM ≤ 32 m)</strong><br>Elevation: ${z} m | Slope: ${slp}°`).addTo(grp);
          } else if (spec.type === 'derived_slope' && slp !== null && slp >= 15) {
            L.circleMarker([lat, lon], { radius: 4, stroke: false, fillColor: '#d84315', fillOpacity: 0.72 })
              .bindPopup(`<strong>Steep Slope Susceptibility (≥ 15°)</strong><br>Slope: ${slp}° | Elevation: ${z} m`).addTo(grp);
          }
        }
      }
      st.leafletLayer = grp;
    } else {
      const gj = await fetchCached(spec.url);
      st.leafletLayer = L.geoJSON(gj, {
        style: feat => window.KTRLayers.styleFeature(id, feat),
        pointToLayer: (feat, latlng) => L.circleMarker(latlng, {
          radius: id === 'colleges' ? 6.5 : 4.5,
          fillColor: spec.color,
          color: '#ffffff',
          weight: 1.3,
          fillOpacity: 0.92
        }),
        onEachFeature: (feat, lyr) => {
          const isEdu = id === 'schools' || id === 'colleges';
          const opts = isEdu && window.KTREducation ? window.KTREducation.POPUP_OPTIONS : undefined;
          lyr.bindPopup(window.KTRLayers.popupHtml(id, feat.properties, feat.geometry?.coordinates), opts);
        }
      });
    }
    return st.leafletLayer;
  }

  async function toggleLayer(id, show) {
    const st = layerState[id];
    if (!st) return;
    st.visible = show;
    const chk = document.querySelector(`input[data-layer-id="${id}"]`);
    if (chk && chk.checked !== show) chk.checked = show;
    updateGroupActiveBadges();
    if (map) {
      if (show) {
        const lyr = await buildLeafletLayer(id);
        if (lyr && !map.hasLayer(lyr)) lyr.addTo(map);
        if (id === 'dem' && typeof lyr?.bringToBack === 'function') lyr.bringToBack();
        if (id === 'hillshade' && typeof lyr?.bringToFront === 'function') lyr.bringToFront();
      } else if (st.leafletLayer && map.hasLayer(st.leafletLayer)) {
        map.removeLayer(st.leafletLayer);
      }
    }
    updateLegend();
    if (mlMap && mlLoaded) syncMapLibreVectors();
  }

  function setLayerOpacity(id, op) {
    const st = layerState[id];
    if (!st) return;
    st.opacity = op;
    if (st.leafletLayer) {
      if (typeof st.leafletLayer.setOpacity === 'function') st.leafletLayer.setOpacity(op);
      else if (typeof st.leafletLayer.setStyle === 'function') st.leafletLayer.setStyle({ opacity: op, fillOpacity: Math.min(0.85, op * 0.6) });
    }
    if (id === 'dem' && mlMap && mlLoaded && mlMap.getLayer('ml-dem')) {
      mlMap.setPaintProperty('ml-dem', 'raster-opacity', op);
    }
  }

  function updateLegend() {
    if (!legendBody) return;
    const rows = [];
    Object.entries(layerState).forEach(([id, st]) => {
      if (st.visible && window.KTRLayers.LEGENDS[id]) {
        window.KTRLayers.LEGENDS[id].forEach(it => {
          rows.push(`<div class="legend-item"><span class="legend-swatch" style="background:${it.color};"></span><span>${it.label}</span></div>`);
        });
      }
    });
    if (legendCountBadge) legendCountBadge.textContent = String(rows.length);
    legendBody.innerHTML = rows.length ? rows.join('') : '<span style="color:#52635e;">No active layers selected.</span>';
  }

  // 3. Build Search Index (Wards + Schools + Colleges + Verified Landmarks)
  async function initSearchIndex() {
    try {
      const [wards, schools, colleges, landmarks] = await Promise.all([
        fetchCached('data/spatial/wards.geojson'),
        fetchCached('data/spatial/schools.geojson'),
        fetchCached('data/spatial/colleges.geojson'),
        fetchCached('data/spatial/landmarks.json')
      ]);

      wards.features.forEach(w => {
        const b = hasLeaflet ? L.geoJSON(w).getBounds() : null;
        const c = b ? b.getCenter() : { lat: CENTER[0], lng: CENTER[1] };
        searchIndex.push({
          label: `Ward ${w.properties.Ward_No}: ${w.properties.Ward_Name}`,
          category: 'Municipal Ward',
          lat: c.lat, lon: c.lng, bounds: b, layerId: 'wards',
          wardNo: String(w.properties.Ward_No)
        });
      });

      schools.features.forEach(s => {
        const rec = window.KTREducation ? window.KTREducation.normalizeRecord(s.properties, 'school', s.geometry.coordinates) : null;
        searchIndex.push({
          instId: s.properties.school_id,
          label: rec ? rec.name : (s.properties.school_nam || 'Unnamed School'),
          category: 'School',
          lat: s.geometry.coordinates[1],
          lon: s.geometry.coordinates[0],
          layerId: 'schools',
          popupHtml: window.KTRLayers.popupHtml('schools', s.properties, s.geometry.coordinates),
          popupOpts: window.KTREducation?.POPUP_OPTIONS
        });
      });

      colleges.features.forEach(c => {
        const rec = window.KTREducation ? window.KTREducation.normalizeRecord(c.properties, 'college', c.geometry.coordinates) : null;
        searchIndex.push({
          instId: c.properties.college_id,
          label: rec ? rec.name : (c.properties.college_na || 'Unnamed College'),
          category: 'College / Training',
          lat: c.geometry.coordinates[1],
          lon: c.geometry.coordinates[0],
          layerId: 'colleges',
          popupHtml: window.KTRLayers.popupHtml('colleges', c.properties, c.geometry.coordinates),
          popupOpts: window.KTREducation?.POPUP_OPTIONS
        });
      });

      landmarks.verified_points.forEach(pt => {
        searchIndex.push({
          id: pt.id,
          label: pt.name,
          category: pt.category,
          lat: pt.lat, lon: pt.lon,
          layerId: 'landmarks'
        });
      });

      // Handle URL deep-linking (?ward=... or ?focus=... or ?inst=...)
      if (requestedWard) {
        const hit = searchIndex.find(x => x.wardNo === requestedWard);
        if (hit) focusResult(hit);
      } else if (requestedFocus) {
        const hit = searchIndex.find(x => x.id === requestedFocus);
        if (hit) focusResult(hit);
      } else if (requestedInst) {
        const hit = searchIndex.find(x => x.instId === requestedInst && (!requestedLayer || x.layerId === requestedLayer));
        if (hit) focusResult(hit);
      }
    } catch (e) { console.warn('Search index error:', e); }
  }

  function focusResult(item) {
    const chk = document.querySelector(`input[data-layer-id="${item.layerId}"]`);
    if (chk && !chk.checked) {
      chk.checked = true;
      toggleLayer(item.layerId, true);
    }
    if (currentMode === '2d' && map) {
      if (item.bounds) map.fitBounds(item.bounds, { maxZoom: 16 });
      else map.setView([item.lat, item.lon], 16);
      const html = item.popupHtml || `<strong>${item.label}</strong><br><small>${item.category}</small>`;
      L.popup(item.popupOpts || {}).setLatLng([item.lat, item.lon]).setContent(html).openOn(map);
    } else if (mlMap) {
      mlMap.flyTo({ center: [item.lon, item.lat], zoom: 15.8, pitch: 58 });
    }
  }

  const searchInput = document.getElementById('mapSearchInput');
  const searchResults = document.getElementById('mapSearchResults');

  function filterLayerManager(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      let anyVisible = false;
      groupElements.forEach(({ el }) => {
        el.classList.remove('search-hidden');
        el.querySelectorAll('.layer-item-wrap').forEach(w => w.classList.remove('search-hidden'));
        setGroupExpanded(el, false);
        anyVisible = true;
      });
      emptySearchMsg.style.display = anyVisible ? 'none' : 'block';
      return 0;
    }

    let matchedLayers = 0;
    groupElements.forEach(({ el, label }) => {
      const catMatches = label.toLowerCase().includes(q);
      const items = Array.from(el.querySelectorAll('.layer-item-wrap'));
      let groupHasMatch = false;

      items.forEach(w => {
        const spec = layerState[w.dataset.layerId]?.spec;
        const nameMatch = spec && (spec.name.toLowerCase().includes(q) || spec.id.toLowerCase().includes(q));
        const showItem = catMatches || nameMatch;
        w.classList.toggle('search-hidden', !showItem);
        if (showItem) {
          groupHasMatch = true;
          matchedLayers++;
        }
      });

      const showGroup = groupHasMatch || (catMatches && items.length === 0);
      el.classList.toggle('search-hidden', !showGroup);
      setGroupExpanded(el, showGroup);
    });

    emptySearchMsg.style.display = matchedLayers === 0 && !groupElements.some(g => !g.el.classList.contains('search-hidden')) ? 'block' : 'none';
    return matchedLayers;
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      filterLayerManager(q);

      if (!searchResults) return;
      if (q.length < 2) {
        searchResults.style.display = 'none';
        return;
      }

      const featureHits = searchIndex.filter(x => x.label.toLowerCase().includes(q)).slice(0, 10);
      if (!featureHits.length) {
        searchResults.style.display = 'none';
        return;
      }

      searchResults.innerHTML =
        `<div class="search-results-heading">Map Features (Jump &amp; Inspect)</div>` +
        featureHits.map((h, i) => `<div class="search-result-item" data-idx="${i}"><strong>${h.label}</strong><br><small style="color:#8fdcc8;">${h.category}</small></div>`).join('');
      searchResults.style.display = 'block';
      searchResults.querySelectorAll('.search-result-item[data-idx]').forEach(el => {
        el.addEventListener('click', () => {
          const item = featureHits[Number(el.dataset.idx)];
          focusResult(item);
          searchResults.style.display = 'none';
        });
      });
    });

    document.addEventListener('click', e => {
      if (searchResults && !e.target.closest('.search-box-wrap')) {
        searchResults.style.display = 'none';
      }
    });
  }

  // 4. Measurement & Live Elevation Profile Tool
  let measureMode = null; // null | 'distance' | 'area' | 'profile'
  let measurePts = [];
  const measureGrp = hasLeaflet && map ? L.layerGroup().addTo(map) : null;
  const measurePanel = document.getElementById('measurePanel');
  const measureTitle = document.getElementById('measureTitle');
  const measureOutput = document.getElementById('measureOutput');
  const undoMeasureBtn = document.getElementById('undoMeasureBtn');
  const profWrap = document.getElementById('profileCanvasWrap');

  function haversineMeters(a, b) {
    const R = 6371000;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLon = (b.lng - a.lng) * Math.PI / 180;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  function planarAreaSqM(pts) {
    if (pts.length < 3) return 0;
    const lat0 = pts[0].lat * Math.PI / 180;
    const mLat = 111132.92;
    const mLon = 111412.84 * Math.cos(lat0);
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      const xi = pts[i].lng * mLon, yi = pts[i].lat * mLat;
      const xj = pts[j].lng * mLon, yj = pts[j].lat * mLat;
      area += (xi * yj - xj * yi);
    }
    return Math.abs(area) / 2;
  }

  function clearProfileChart() {
    if (profileChart) {
      profileChart.destroy();
      profileChart = null;
    }
    if (profWrap) profWrap.style.display = 'none';
  }

  function formatDist(meters) {
    return meters >= 1000 ? `${(meters / 1000).toFixed(3)} km (${Math.round(meters)} m)` : `${meters.toFixed(1)} m`;
  }

  async function renderMeasurement() {
    if (!measureGrp) return;
    measureGrp.clearLayers();
    if (undoMeasureBtn) undoMeasureBtn.disabled = measurePts.length === 0;

    measurePts.forEach((p, idx) => {
      L.circleMarker(p, {
        pane: 'measurePane',
        radius: idx === 0 ? 6 : 5,
        color: measureMode === 'area' ? '#145345' : '#c2592b',
        fillColor: idx === 0 ? '#f6d58e' : '#ffffff',
        fillOpacity: 1,
        weight: 2.2
      }).addTo(measureGrp);
    });

    if (!measureMode) return;

    if (measurePts.length === 0) {
      clearProfileChart();
      const promptMap = {
        distance: 'Click points on the 2D map to measure distance.',
        area: 'Click 3 or more points on the 2D map to measure polygon area.',
        profile: 'Click 2 or more points inside Kottarakkara to plot an elevation profile.'
      };
      if (measureOutput) measureOutput.textContent = promptMap[measureMode] || 'Click points on the 2D map.';
      return;
    }

    if (measureMode === 'distance' || measureMode === 'profile') {
      if (measurePts.length === 1) {
        clearProfileChart();
        const p0 = measurePts[0];
        if (measureMode === 'profile') {
          if (!demGrid) {
            try { demGrid = await fetchCached('data/rasters/dem_grid.json'); } catch (_) {}
          }
          const s0 = sampleDemAt(p0.lng, p0.lat);
          const elevTxt = s0.elev !== null ? `<strong>${s0.elev} m</strong> (slope ${s0.slope ?? '—'}°)` : 'Outside DEM bounds';
          measureOutput.innerHTML = `Start point set (${p0.lat.toFixed(5)}°N, ${p0.lng.toFixed(5)}°E) &bull; Elev: ${elevTxt}.<br><small style="color:#52635e;">Click next point(s) on the map to generate transect.</small>`;
        } else {
          measureOutput.innerHTML = `Start point placed (${p0.lat.toFixed(5)}°N, ${p0.lng.toFixed(5)}°E).<br><small style="color:#52635e;">Click next point(s) on the map to measure distance.</small>`;
        }
        return;
      }

      L.polyline(measurePts, { pane: 'measurePane', color: '#c2592b', weight: 3.2, dashArray: '6,4' }).addTo(measureGrp);
      let dist = 0;
      let lastSeg = 0;
      for (let i = 0; i < measurePts.length - 1; i++) {
        lastSeg = haversineMeters(measurePts[i], measurePts[i + 1]);
        dist += lastSeg;
      }

      if (measureMode === 'distance') {
        measureOutput.innerHTML = `
          <div class="measure-stats-grid">
            <div class="measure-stat-box"><span>Total Distance</span><strong>${formatDist(dist)}</strong></div>
            <div class="measure-stat-box"><span>Last Segment (${measurePts.length} pts)</span><strong>${formatDist(lastSeg)}</strong></div>
          </div>`;
        return;
      }

      // Live Elevation Profile
      if (!demGrid) {
        try { demGrid = await fetchCached('data/rasters/dem_grid.json'); } catch (_) {}
      }
      if (!demGrid) {
        measureOutput.innerHTML = `<strong>Distance:</strong> ${formatDist(dist)}<br><span style="color:#8a4f24;">DEM elevation grid unavailable.</span>`;
        return;
      }

      const samples = [];
      const labels = [];
      const steps = 50;
      for (let s = 0; s <= steps; s++) {
        const targetD = (s / steps) * dist;
        let walked = 0, ptLat = measurePts[0].lat, ptLng = measurePts[0].lng;
        for (let i = 0; i < measurePts.length - 1; i++) {
          const seg = haversineMeters(measurePts[i], measurePts[i + 1]);
          if (walked + seg >= targetD || i === measurePts.length - 2) {
            const u = seg > 0 ? Math.min(1, Math.max(0, (targetD - walked) / seg)) : 0;
            ptLat = measurePts[i].lat + u * (measurePts[i + 1].lat - measurePts[i].lat);
            ptLng = measurePts[i].lng + u * (measurePts[i + 1].lng - measurePts[i].lng);
            break;
          }
          walked += seg;
        }
        const res = sampleDemAt(ptLng, ptLat);
        samples.push(res.elev);
        labels.push(targetD >= 1000 ? `${(targetD / 1000).toFixed(2)}km` : `${Math.round(targetD)}m`);
      }

      const validElevs = samples.filter(v => v !== null && v !== undefined);
      if (!validElevs.length) {
        clearProfileChart();
        measureOutput.innerHTML = `<strong>Distance:</strong> ${formatDist(dist)}<br><span style="color:#8a4f24;">Transect is outside the Kottarakkara DEM raster (draw inside the municipality boundary).</span>`;
        return;
      }

      const minZ = Math.min(...validElevs);
      const maxZ = Math.max(...validElevs);
      const netDiff = validElevs[validElevs.length - 1] - validElevs[0];
      let gain = 0;
      for (let i = 1; i < validElevs.length; i++) {
        if (validElevs[i] > validElevs[i - 1]) gain += (validElevs[i] - validElevs[i - 1]);
      }

      measureOutput.innerHTML = `
        <div class="measure-stats-grid">
          <div class="measure-stat-box"><span>Transect Length</span><strong>${formatDist(dist)}</strong></div>
          <div class="measure-stat-box"><span>Elevation Range</span><strong>${minZ}–${maxZ} m</strong></div>
          <div class="measure-stat-box"><span>Elevation Gain</span><strong>+${Math.round(gain)} m</strong></div>
          <div class="measure-stat-box"><span>Net Change</span><strong>${netDiff >= 0 ? '+' : ''}${Math.round(netDiff)} m</strong></div>
        </div>`;

      if (profWrap) profWrap.style.display = 'block';
      if (profileChart) profileChart.destroy();
      const ctx = document.getElementById('liveProfileCanvas')?.getContext('2d');
      if (ctx && typeof Chart !== 'undefined') {
        profileChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [{
              label: 'Elevation (m)',
              data: samples,
              borderColor: '#c2592b',
              backgroundColor: 'rgba(194,89,43,0.18)',
              fill: true,
              tension: 0.25,
              pointRadius: 0,
              pointHitRadius: 6,
              spanGaps: true
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { maxTicksLimit: 5, font: { size: 9 } } },
              y: { title: { display: true, text: 'm MSL', font: { size: 9 } }, ticks: { font: { size: 9 } } }
            }
          }
        });
      }
    } else if (measureMode === 'area') {
      if (measurePts.length === 1) {
        measureOutput.innerHTML = `1st vertex placed.<br><small style="color:#52635e;">Click at least 2 more points on the map to measure area.</small>`;
        return;
      }
      if (measurePts.length === 2) {
        L.polyline(measurePts, { pane: 'measurePane', color: '#145345', weight: 2.5, dashArray: '5,4' }).addTo(measureGrp);
        const edge = haversineMeters(measurePts[0], measurePts[1]);
        measureOutput.innerHTML = `2 vertices placed (Edge: <strong>${formatDist(edge)}</strong>).<br><small style="color:#52635e;">Click a 3rd point to close polygon area.</small>`;
        return;
      }

      L.polygon(measurePts, { pane: 'measurePane', color: '#145345', weight: 2.5, fillColor: '#2f9e8f', fillOpacity: 0.28 }).addTo(measureGrp);
      const sqm = planarAreaSqM(measurePts);
      let perim = 0;
      for (let i = 0; i < measurePts.length; i++) {
        perim += haversineMeters(measurePts[i], measurePts[(i + 1) % measurePts.length]);
      }
      measureOutput.innerHTML = `
        <div class="measure-stats-grid">
          <div class="measure-stat-box"><span>Polygon Area</span><strong>${(sqm / 1e6).toFixed(4)} km²</strong></div>
          <div class="measure-stat-box"><span>Hectares / sq m</span><strong>${(sqm / 10000).toFixed(2)} ha (${Math.round(sqm).toLocaleString()} m²)</strong></div>
          <div class="measure-stat-box"><span>Perimeter</span><strong>${formatDist(perim)}</strong></div>
          <div class="measure-stat-box"><span>Vertices</span><strong>${measurePts.length} points</strong></div>
        </div>`;
    }
  }

  function setMeasureMode(mode) {
    measureMode = measureMode === mode ? null : mode;
    measurePts = [];
    clearProfileChart();
    measureGrp?.clearLayers();
    if (map && measureMode) map.closePopup();
    L_MAP_EL.classList.toggle('is-measuring', Boolean(measureMode));
    document.querySelectorAll('[data-measure]').forEach(b => b.classList.toggle('active', b.dataset.measure === measureMode));
    if (measurePanel) measurePanel.classList.toggle('visible', Boolean(measureMode));
    if (measureTitle) {
      const titles = {
        distance: 'Measure Distance',
        area: 'Measure Area',
        profile: 'Live Elevation Profile (DEM)'
      };
      measureTitle.textContent = titles[measureMode] || 'Measurement & Profile Tool';
    }
    renderMeasurement();
  }

  document.querySelectorAll('[data-measure]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentMode !== '2d') switchMode('2d');
      setMeasureMode(btn.dataset.measure);
    });
  });

  undoMeasureBtn?.addEventListener('click', () => {
    if (!measurePts.length) return;
    measurePts.pop();
    renderMeasurement();
  });

  document.getElementById('clearMeasureBtn')?.addEventListener('click', () => {
    measurePts = [];
    renderMeasurement();
  });

  document.getElementById('closeMeasureBtn')?.addEventListener('click', () => {
    setMeasureMode(null);
  });

  if (map) {
    map.on('click', e => {
      if (!measureMode || !measureGrp) return;
      measurePts.push(e.latlng);
      renderMeasurement();
    });
  }

  // 5. MapLibre GL JS 3D Terrain Mode (with Locally Generated Terrain-RGB DEM Tiles!)
  function getMapLibreStyle() {
    return {
      version: 8,
      sources: {
        osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19 },
        sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19 },
        'ktr-dem': {
          type: 'raster-dem',
          tiles: ['data/rasters/terrain-rgb/{z}/{x}/{y}.png'],
          tileSize: 256,
          minzoom: 12,
          maxzoom: 14,
          bounds: [BOUNDS[0][1], BOUNDS[0][0], BOUNDS[1][1], BOUNDS[1][0]],
          encoding: 'mapbox'
        }
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#182c25' } },
        { id: 'osm-layer', type: 'raster', source: 'osm', layout: { visibility: activeBasemap === 'osm' ? 'visible' : 'none' } },
        { id: 'sat-layer', type: 'raster', source: 'sat', layout: { visibility: activeBasemap === 'satellite' ? 'visible' : 'none' } },
        {
          id: 'ktr-hillshade',
          type: 'hillshade',
          source: 'ktr-dem',
          paint: { 'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#0b1814' }
        }
      ],
      terrain: { source: 'ktr-dem', exaggeration: 3.5 }
    };
  }

  function syncMapLibreBasemap() {
    if (!mlMap || !mlLoaded) return;
    mlMap.setLayoutProperty('osm-layer', 'visibility', activeBasemap === 'osm' ? 'visible' : 'none');
    mlMap.setLayoutProperty('sat-layer', 'visibility', activeBasemap === 'satellite' ? 'visible' : 'none');
  }

  async function syncMapLibreVectors() {
    if (!mlMap || !mlLoaded) return;

    // Sync DEM hypsometric raster overlay & Hillshade visibility in 3D mode
    const demSt = layerState.dem;
    if (demSt) {
      const demVis = demSt.visible ? 'visible' : 'none';
      if (!mlMap.getSource('ml-dem-img')) {
        mlMap.addSource('ml-dem-img', {
          type: 'image',
          url: encodeURI(demSt.spec.url),
          coordinates: [
            [BOUNDS[0][1], BOUNDS[1][0]],
            [BOUNDS[1][1], BOUNDS[1][0]],
            [BOUNDS[1][1], BOUNDS[0][0]],
            [BOUNDS[0][1], BOUNDS[0][0]]
          ]
        });
        mlMap.addLayer({
          id: 'ml-dem',
          type: 'raster',
          source: 'ml-dem-img',
          paint: { 'raster-opacity': demSt.opacity },
          layout: { visibility: demVis }
        }, 'ktr-hillshade');
      } else {
        mlMap.setLayoutProperty('ml-dem', 'visibility', demVis);
        mlMap.setPaintProperty('ml-dem', 'raster-opacity', demSt.opacity);
      }
    }

    const hsSt = layerState.hillshade;
    if (hsSt && mlMap.getLayer('ktr-hillshade')) {
      mlMap.setLayoutProperty('ktr-hillshade', 'visibility', hsSt.visible ? 'visible' : 'none');
    }

    const vectorSpecs = [
      { id: 'wards', type: 'fill', paint: { 'fill-color': '#2f9e8f', 'fill-opacity': 0.22, 'fill-outline-color': '#ffffff' } },
      { id: 'outline', type: 'line', paint: { 'line-color': '#f6d58e', 'line-width': 3 } },
      { id: 'drainage', type: 'line', paint: { 'line-color': '#38bdf8', 'line-width': 2.2 } },
      { id: 'roads_thematic', type: 'line', paint: { 'line-color': '#ef4444', 'line-width': 2.5 } },
      { id: 'contours', type: 'line', paint: { 'line-color': '#fb923c', 'line-width': 1.2 } },
      { id: 'railway', type: 'line', paint: { 'line-color': '#111111', 'line-width': 2.5, 'line-dasharray': [2, 2] } }
    ];
    for (const vs of vectorSpecs) {
      const st = layerState[vs.id];
      const vis = st && st.visible ? 'visible' : 'none';
      if (!mlMap.getSource(vs.id)) {
        const gj = await fetchCached(st.spec.url);
        mlMap.addSource(vs.id, { type: 'geojson', data: gj });
        mlMap.addLayer({ id: `ml-${vs.id}`, type: vs.type, source: vs.id, paint: vs.paint, layout: { visibility: vis } });
      } else {
        mlMap.setLayoutProperty(`ml-${vs.id}`, 'visibility', vis);
      }
    }
  }

  function initMapLibre() {
    if (mlMap || typeof maplibregl === 'undefined') return;
    mlMap = new maplibregl.Map({
      container: 'maplibreMap',
      style: getMapLibreStyle(),
      center: [CENTER[1], CENTER[0]],
      zoom: 13.2,
      pitch: 55,
      bearing: -22,
      maxPitch: 80
    });

    mlMap.on('load', () => {
      mlLoaded = true;
      syncMapLibreVectors();
    });

    mlMap.on('rotate', () => {
      const arrow = document.getElementById('compassArrow');
      if (arrow) arrow.style.transform = `rotate(${-mlMap.getBearing()}deg)`;
    });

    mlMap.on('mousemove', e => {
      if (!coordOut || currentMode !== '3d') return;
      const { lng, lat } = e.lngLat;
      const s = sampleDemAt(lng, lat);
      coordOut.textContent = `3D View | Lat: ${lat.toFixed(5)}°N  Lon: ${lng.toFixed(5)}°E | Elev: ${s.elev ?? '—'} m`;
    });
  }

  // 3D Controls (Pitch, Bearing, Exaggeration)
  const pitchRange = document.getElementById('pitchRange');
  const bearingRange = document.getElementById('bearingRange');
  const exagRange = document.getElementById('exagRange');

  pitchRange?.addEventListener('input', () => {
    document.getElementById('pitchVal').textContent = `${pitchRange.value}°`;
    if (mlMap) mlMap.setPitch(Number(pitchRange.value));
  });
  bearingRange?.addEventListener('input', () => {
    document.getElementById('bearingVal').textContent = `${bearingRange.value}°`;
    if (mlMap) mlMap.setBearing(Number(bearingRange.value));
  });
  exagRange?.addEventListener('input', () => {
    document.getElementById('exagVal').textContent = `${exagRange.value}x`;
    if (mlMap && mlLoaded) mlMap.setTerrain({ source: 'ktr-dem', exaggeration: Number(exagRange.value) });
  });

  function switchMode(mode) {
    currentMode = mode;
    mapStageEl?.classList.toggle('mode-3d', mode === '3d');
    document.getElementById('mode2dBtn')?.classList.toggle('active', mode === '2d');
    document.getElementById('mode3dBtn')?.classList.toggle('active', mode === '3d');
    document.getElementById('controls3d')?.classList.toggle('visible', mode === '3d');
    L_MAP_EL.classList.toggle('hidden', mode === '3d');
    ML_MAP_EL.classList.toggle('hidden', mode !== '3d');
    if (mode === '3d') {
      setMeasureMode(null);
      setLegendCollapsed(true);
      initMapLibre();
      setTimeout(() => mlMap && mlMap.resize(), 100);
    } else {
      setTimeout(() => map && map.invalidateSize(), 100);
    }
  }

  document.getElementById('mode2dBtn')?.addEventListener('click', () => switchMode('2d'));
  document.getElementById('mode3dBtn')?.addEventListener('click', () => switchMode('3d'));

  function toggleSidebarPanel() {
    const sb = document.getElementById('layerSidebar');
    if (!sb) return;
    const collapsed = sb.classList.toggle('collapsed');
    document.getElementById('toggleSidebarBtn')?.classList.toggle('active', !collapsed);
    setTimeout(() => { map?.invalidateSize(); mlMap?.resize(); }, 260);
  }

  document.getElementById('toggleSidebarBtn')?.addEventListener('click', toggleSidebarPanel);
  document.getElementById('collapseSidebarBtn')?.addEventListener('click', toggleSidebarPanel);

  document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  document.getElementById('resetViewBtn')?.addEventListener('click', () => {
    if (currentMode === '2d') map.setView(CENTER, window.KTRLayers.DEFAULT_ZOOM);
    else if (mlMap) mlMap.flyTo({ center: [CENTER[1], CENTER[0]], zoom: 13.2, pitch: 55, bearing: -22 });
  });

  document.getElementById('compassWidget')?.addEventListener('click', () => {
    if (mlMap && currentMode === '3d') {
      mlMap.easeTo({ bearing: 0 });
      if (bearingRange) { bearingRange.value = 0; document.getElementById('bearingVal').textContent = '0°'; }
    }
  });

  // Boot initial layers
  (async function boot() {
    try { demGrid = await fetchCached('data/rasters/dem_grid.json'); } catch (_) {}
    for (const [id, st] of Object.entries(layerState)) {
      if (st.visible) await toggleLayer(id, true);
    }
    await initSearchIndex();
    if (currentMode === '3d') switchMode('3d');
  })();

  window.KTRMap = {
    getLeafletMap: () => map,
    is3DMode: () => currentMode === '3d',
    switchTo2D: () => { if (currentMode !== '2d') switchMode('2d'); },
    setPickCursor: active => L_MAP_EL.classList.toggle('is-measuring', Boolean(active))
  };
})();
