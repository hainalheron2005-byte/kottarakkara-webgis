/**
 * Thematic Physical, Hydrological, Terrain, Infrastructure & Hazard Layer Definitions
 */
window.KTRThematicLayers = {
  CENTER: [8.9935, 76.7735],
  DEFAULT_ZOOM: 13,
  RASTER_BOUNDS: [[8.9670807, 76.7473625], [9.0154207, 76.8056931]],

  GEOMORPH_COLORS: {
    'Lower Plateau (Lateritic) - Dissected': '#7eb8da',
    'Valley Fill': '#e3c78f',
    'Residual Mount': '#b894c8',
    'Linear ridge(Lower Plateau)': '#ea8598'
  },

  GEOLOGY_COLORS: {
    'Migmatite Complex': '#b8e0b4',
    'Khondalite Group of rocks': '#f3a69b',
    'Sand and Silt': '#c9b7e2'
  },

  DRAINAGE_COLORS: {
    1: '#9cc8e8',
    2: '#5599d6',
    3: '#1f6bb3',
    4: '#0b3a6e'
  },

  ROAD_COLORS: {
    'STATE HIGHWAY': '#c62828',
    'DISTRICT ROAD': '#ef6c00',
    'VILLAGE ROAD': '#8d6e63',
    'CART TRACK IN PLAINS': '#a1887f'
  },

  WATERSHED_COLORS: {
    'KALLADA': '#2b8cbe',
    'ITHIKKARA': '#2ca25f'
  },

  GROUPS: [
    {
      id: 'admin',
      label: 'Administrative & Location',
      layers: [
        { id: 'outline', name: 'Municipality Boundary', type: 'geojson', url: 'data/spatial/outline.geojson', color: '#111111', defaultOn: true },
        { id: 'wards', name: '30 Municipal Wards', type: 'geojson', url: 'data/spatial/wards.geojson', color: '#145345', defaultOn: true },
        { id: 'landmarks', name: 'Verified Heritage & Civic Landmarks', type: 'landmarks', url: 'data/spatial/landmarks.json', color: '#d49a2a', defaultOn: true }
      ]
    },
    {
      id: 'geoscience',
      label: 'Geology, Geomorphology & Soil',
      layers: [
        { id: 'geology', name: 'Geology Units', type: 'geojson', url: 'data/spatial/geology.geojson', color: '#74c476', defaultOn: false },
        { id: 'geomorphology', name: 'Geomorphology Units', type: 'geojson', url: 'data/spatial/geomorphology.geojson', color: '#7eb8da', defaultOn: false },
        { id: 'soil', name: 'Soil Type (Laterite)', type: 'geojson', url: 'data/spatial/soil.geojson', color: '#b5653b', defaultOn: false }
      ]
    },
    {
      id: 'hydro',
      label: 'Watershed & Drainage',
      layers: [
        { id: 'watershed', name: 'Watershed Sub-Basins (Kallada / Ithikkara)', type: 'geojson', url: 'data/spatial/watershed.geojson', color: '#2b8cbe', defaultOn: false },
        { id: 'drainage', name: 'Drainage Network (1st–4th Order)', type: 'geojson', url: 'data/spatial/drainage.geojson', color: '#156594', defaultOn: true }
      ]
    },
    {
      id: 'terrain',
      label: 'DEM, Slope, Contours & Hillshade',
      layers: [
        { id: 'dem', name: 'Digital Elevation Model (17–124 m)', type: 'raster', url: 'data/rasters/dem_hypsometric.png', color: '#56a856', defaultOn: true },
        { id: 'slope', name: 'Slope Gradient (0°–34.26°)', type: 'raster', url: 'data/rasters/slope.png', color: '#e86e2c', defaultOn: false },
        { id: 'hillshade', name: 'Hillshade Relief (315°/45°)', type: 'raster', url: 'data/rasters/hillshade.png', color: '#777777', defaultOn: true },
        { id: 'pseudocolour', name: 'Pseudocolour Elevation', type: 'raster', url: 'data/rasters/pseudocolour.png', color: '#fdae61', defaultOn: false },
        { id: 'contours', name: 'Contours (50 m & 100 m)', type: 'geojson', url: 'data/spatial/contours.geojson', color: '#8c3b19', defaultOn: false }
      ]
    },
    {
      id: 'infra',
      label: 'Transport & Infrastructure',
      layers: [
        { id: 'roads_thematic', name: 'Thematic Major Roads', type: 'geojson', url: 'data/spatial/roads_thematic.geojson', color: '#c62828', defaultOn: true },
        { id: 'roads_osm', name: 'All Local Roads (OSM, 688 segs)', type: 'geojson', url: 'data/spatial/roads_osm.geojson', color: '#78909c', defaultOn: false },
        { id: 'railway', name: 'Kollam–Sengottai Railway', type: 'geojson', url: 'data/spatial/railway.geojson', color: '#222222', defaultOn: true }
      ]
    },
    {
      id: 'community',
      label: 'Community Contributed Points',
      layers: [
        { id: 'contributed', name: 'User-Added Map Points & Photos', type: 'contributed', url: '', color: '#c2592b', defaultOn: true }
      ]
    },
    {
      id: 'disaster',
      label: 'Disaster Susceptibility (GIS-Derived)',
      layers: [
        { id: 'suscept_flood', name: 'Low-Lying Valley Waterlogging Zone (<35 m)', type: 'derived_flood', color: '#0277bd', defaultOn: false },
        { id: 'suscept_slope', name: 'Steeper Slope Watch Zones (>15°)', type: 'derived_slope', color: '#d84315', defaultOn: false }
      ]
    }
  ],

  LEGENDS: {
    outline: [{ color: '#111111', label: 'Municipality Boundary (17.747 km²)' }],
    wards: [{ color: '#145345', label: '30 Municipal Wards (click for terrain & area stats)' }],
    landmarks: [{ color: '#d49a2a', label: 'Verified Heritage & Civic Landmarks (with photos)' }],
    contributed: [{ color: '#c2592b', label: 'Community Contributed Map Points (User Added)' }],
    geology: [
      { color: '#b8e0b4', label: 'Migmatite Complex (14.892 km²)' },
      { color: '#f3a69b', label: 'Khondalite Group (2.150 km²)' },
      { color: '#c9b7e2', label: 'Sand and Silt (0.705 km²)' }
    ],
    geomorphology: [
      { color: '#7eb8da', label: 'Lower Plateau Lateritic (15.235 km²)' },
      { color: '#e3c78f', label: 'Valley Fill (2.327 km²)' },
      { color: '#b894c8', label: 'Residual Mount (0.125 km²)' },
      { color: '#ea8598', label: 'Linear Ridge (0.101 km²)' }
    ],
    soil: [{ color: '#b5653b', label: 'Laterite Soil (Municipality-wide)' }],
    drainage: [
      { color: '#9cc8e8', label: '1st Order (24 segs, 11.96 km)' },
      { color: '#5599d6', label: '2nd Order (14 segs, 8.89 km)' },
      { color: '#1f6bb3', label: '3rd Order (9 segs, 5.00 km)' },
      { color: '#0b3a6e', label: '4th Order (2 segs, 1.47 km)' }
    ],
    watershed: [
      { color: '#2b8cbe', label: 'Kallada Sub-Basins (7K45a, 7K45b)' },
      { color: '#2ca25f', label: 'Ithikkara Sub-Basins (6I2e, 6I2g, 6I2h)' }
    ],
    dem: [
      { color: '#1a5e3a', label: '17–35 m (Lowland Valleys)' },
      { color: '#e8d466', label: '55–80 m (Mid Plateau)' },
      { color: '#873a2a', label: '95–124 m (Highlands)' }
    ],
    slope: [
      { color: '#2db2a0', label: '0°–5° (Gentle)' },
      { color: '#f5cc42', label: '10°–20° (Moderate)' },
      { color: '#a81c1c', label: '20°–34.26° (Steep)' }
    ],
    contours: [{ color: '#8c3b19', label: '50 m & 100 m Elevation Contours' }],
    hillshade: [{ color: '#888888', label: '315° Azimuth / 45° Altitude Shaded Relief' }],
    pseudocolour: [
      { color: '#2b83ba', label: 'Low (17 m)' },
      { color: '#ffffbf', label: 'Mid (70 m)' },
      { color: '#d7191c', label: 'High (124 m)' }
    ],
    roads_thematic: [
      { color: '#c62828', label: 'State Highway (7.08 km)' },
      { color: '#ef6c00', label: 'District Road (17.41 km)' },
      { color: '#8d6e63', label: 'Village Road & Cart Track (1.90 km)' }
    ],
    roads_osm: [{ color: '#78909c', label: 'OSM Local Roads (688 segments)' }],
    railway: [{ color: '#222222', label: 'Kollam–Sengottai Railway Line' }],
    suscept_flood: [{ color: '#0277bd', label: 'GIS-Derived Waterlogging Zone (Valley Fill / <35 m)' }],
    suscept_slope: [{ color: '#d84315', label: 'GIS-Derived Steep Slope Zone (>15°)' }]
  },

  styleFeature(layerId, feature) {
    const p = feature.properties || {};
    switch (layerId) {
      case 'outline':
        return { color: '#111111', weight: 2.8, fillOpacity: 0 };
      case 'wards':
        return { color: '#145345', weight: 1.4, fillColor: '#2f9e8f', fillOpacity: 0.12 };
      case 'geology': {
        const c = this.GEOLOGY_COLORS[p.NAME] || '#cccccc';
        return { color: '#334', weight: 1, fillColor: c, fillOpacity: 0.62 };
      }
      case 'geomorphology': {
        const c = this.GEOMORPH_COLORS[p.NAME] || '#cccccc';
        return { color: '#334', weight: 1, fillColor: c, fillOpacity: 0.65 };
      }
      case 'soil':
        return { color: '#7a3e20', weight: 1.5, fillColor: '#c97a4b', fillOpacity: 0.32 };
      case 'watershed': {
        const c = this.WATERSHED_COLORS[p.WSNAME] || '#3a86a8';
        return { color: '#1b3b4b', weight: 1.8, fillColor: c, fillOpacity: 0.28 };
      }
      case 'drainage': {
        const ord = Number(p.ORDER1) || 1;
        return { color: this.DRAINAGE_COLORS[ord] || '#156594', weight: 1 + ord * 0.9, opacity: 0.95 };
      }
      case 'contours':
        return { color: Number(p.ELEV) >= 100 ? '#7a1c1c' : '#b85d28', weight: Number(p.ELEV) >= 100 ? 2 : 1.3, opacity: 0.9 };
      case 'roads_thematic':
      case 'econ_corridors':
        return { color: this.ROAD_COLORS[p.NAME] || '#ef6c00', weight: p.NAME === 'STATE HIGHWAY' ? 3.5 : 2.2, opacity: 0.92 };
      case 'roads_osm':
        return { color: p.highway_cl === 'NH744' ? '#b71c1c' : '#546e7a', weight: p.highway_cl === 'NH744' ? 3 : 1.3, opacity: 0.85 };
      case 'railway':
        return { color: '#111111', weight: 3, dashArray: '6, 5', opacity: 0.95 };
      default:
        return { color: '#145345', weight: 2, fillOpacity: 0.25 };
    }
  },

  DESCRIPTION_CACHE: {},

  setDescription(themeKey, data) {
    if (themeKey && data) this.DESCRIPTION_CACHE[themeKey] = data;
  },

  async preloadDescriptions() {
    const mapFiles = {
      geology: 'descriptions/geology.json',
      geomorphology: 'descriptions/geomorphology.json',
      drainage: 'descriptions/drainage.json',
      soil: 'descriptions/soil.json',
      roads: 'descriptions/road-networks.json'
    };
    await Promise.all(Object.entries(mapFiles).map(async ([k, url]) => {
      if (this.DESCRIPTION_CACHE[k]) return;
      try {
        const res = await fetch(encodeURI(url));
        if (res.ok) this.DESCRIPTION_CACHE[k] = await res.json();
      } catch (_) {}
    }));
  },

  getFeatureNarrative(layerId, p) {
    if (!p) return null;
    if (layerId === 'geology') {
      return this.DESCRIPTION_CACHE.geology?.units?.[p.NAME] || null;
    }
    if (layerId === 'geomorphology') {
      return this.DESCRIPTION_CACHE.geomorphology?.units?.[p.NAME] || null;
    }
    if (layerId === 'soil') {
      return this.DESCRIPTION_CACHE.soil?.units?.[p.SOIL] || null;
    }
    if (layerId === 'drainage') {
      return this.DESCRIPTION_CACHE.drainage?.units?.[String(p.ORDER1)] || null;
    }
    if (layerId === 'roads_thematic' || layerId === 'econ_corridors') {
      return this.DESCRIPTION_CACHE.roads?.units?.[p.NAME] || null;
    }
    if (layerId === 'roads_osm') {
      return this.DESCRIPTION_CACHE.roads?.units?.[p.highway_cl] || null;
    }
    return null;
  },

  popupHtml(layerId, p, coords) {
    if (!p) return '';
    const unit = this.getFeatureNarrative(layerId, p);
    const fmtUnitHtml = (title, metaLines, u) => {
      const extras = u ? `
        <div style="margin-top:0.35rem;padding-top:0.35rem;border-top:1px solid #d5e2dc;font-size:0.75rem;line-height:1.42;color:#2c3b37;">
          ${u.characteristics ? `<div><strong>Characteristics:</strong> ${u.characteristics}</div>` : ''}
          ${u.distribution ? `<div style="margin-top:0.18rem;"><strong>Distribution:</strong> ${u.distribution}</div>` : ''}
          ${u.importance ? `<div style="margin-top:0.18rem;"><strong>Importance:</strong> ${u.importance}</div>` : ''}
        </div>` : '';
      return `<div style="max-width:270px;font-size:0.79rem;"><strong style="color:#0f241f;">${title}</strong><div style="margin-top:0.18rem;">${metaLines}</div>${extras}</div>`;
    };

    switch (layerId) {
      case 'wards':
        return `<strong>Ward ${p.Ward_No}: ${p.Ward_Name}</strong><br>LSGD: ${p.LSGD} (${p.Lsgd_Type})<br>Area: <strong>${p.area_km2 || '—'} km²</strong><br>Elevation: ${p.elev_min_m || '—'}–${p.elev_max_m || '—'} m (mean ${p.elev_mean_m || '—'} m)<br>Mean Slope: ${p.slope_mean_deg || '—'}° (max ${p.slope_max_deg || '—'}°)`;
      case 'geology':
        return fmtUnitHtml(
          `Geology: ${p.NAME}`,
          `Rock Group: ${p.ROCK_GROUP}${unit?.areaKm2 ? `<br>Area: <strong>${unit.areaKm2}</strong> (${unit.sharePct})` : ''}`,
          unit
        );
      case 'geomorphology':
        return fmtUnitHtml(
          `${p.NAME}`,
          `Class: ${p.TYPE1} / ${p.TYPE2}${unit?.areaKm2 ? `<br>Area: <strong>${unit.areaKm2}</strong> (${unit.sharePct})` : ''}`,
          unit
        );
      case 'soil':
        return fmtUnitHtml(
          `Soil Class: ${p.SOIL}`,
          `Coverage: <strong>${unit?.areaKm2 || '17.747 km²'}</strong> (${unit?.sharePct || '100%'})`,
          unit
        );
      case 'drainage':
        return fmtUnitHtml(
          `Stream Segment &bull; Strahler Order ${p.ORDER1}`,
          unit ? `${unit.segmentCount} (${unit.totalLength}, ${unit.sharePct} of network)` : `Order ${p.ORDER1}`,
          unit
        );
      case 'watershed':
        return `<strong>Watershed: ${p.WSNAME}</strong><br>Sub-Watershed Code: ${p.WSCODE}<br>NRIS Code: ${p.NRIS}<br>Basin Polygon Area: ${Number(p.AREA).toFixed(2)} km²`;
      case 'contours':
        return `<strong>Elevation Contour</strong><br>Value: <strong>${p.ELEV} m</strong>`;
      case 'roads_thematic':
      case 'econ_corridors':
        return fmtUnitHtml(
          `${p.NAME}`,
          `Segment Length: <strong>${p.Length} km</strong>${unit?.lengthKm ? ` &bull; Class Total: ${unit.lengthKm} (${unit.sharePct})` : ''}`,
          unit
        );
      case 'roads_osm':
        return fmtUnitHtml(
          `${p.road_name || 'Local Road'}`,
          `Type: ${p.road_type || '—'} | Class: ${p.highway_cl || 'Unclassified'} | Surface: ${p.surface || 'Not recorded'}`,
          unit
        );
      case 'railway':
        return `<strong>Railway: ${p.name || 'Kollam - Chenkotta Line'}</strong><br>OSM ID: ${p.osm_id}`;
      case 'schools':
        return window.KTREducation
          ? window.KTREducation.buildPopupHtml(p, 'school', coords)
          : `<strong>${p.school_nam || 'School'}</strong>`;
      case 'colleges':
        return window.KTREducation
          ? window.KTREducation.buildPopupHtml(p, 'college', coords)
          : `<strong>${p.college_na || 'College'}</strong>`;
      default:
        return Object.entries(p).slice(0, 6).map(([k, v]) => `<strong>${k}:</strong> ${v}`).join('<br>');
    }
  }
};
