/**
 * Free GIS Data Download Centre — Complete Verified Workspace File Inventory
 */
(function () {
  const tbody = document.getElementById('downloadTableBody');
  const searchInput = document.getElementById('downloadSearch');
  const catFilter = document.getElementById('downloadCategoryFilter');
  const countBadge = document.getElementById('downloadCountBadge');
  if (!tbody) return;

  const DOWNLOAD_ITEMS = [
    // Thematic & Atlas PDFs
    { name: 'Location Map of Kottarakkara Municipality', category: 'PDF Map', format: 'PDF', size: '718 KB', path: 'maps/LOCATION MAP KTR COMPLETED.pdf', desc: 'Keralam & Kollam inset location map with 30 municipal wards.' },
    { name: 'Administrative Divisions Map', category: 'PDF Map', format: 'PDF', size: '455 KB', path: 'maps/KTR ADMINISTRATIVE COPLETED.pdf', desc: 'Boundary map labeling all 30 administrative wards.' },
    { name: 'Kottarakkara Geology Map', category: 'PDF Map', format: 'PDF', size: '77 KB', path: 'kottarakkara images/KTR geology completed.pdf', desc: 'Geologic units: Migmatite, Khondalite, Sand and Silt.' },
    { name: 'Kottarakkara Geomorphology Map', category: 'PDF Map', format: 'PDF', size: '97 KB', path: 'maps/KTR Geomorphology completed.pdf', desc: 'Lower Plateau, Valley Fill, Residual Mount, Linear Ridge.' },
    { name: 'Kottarakkara Drainage Map', category: 'PDF Map', format: 'PDF', size: '87 KB', path: 'maps/ktr drainage completed.pdf', desc: 'Strahler stream orders (1st–4th Order) across municipality.' },
    { name: 'Kottarakkara Building Data Map', category: 'PDF Map', format: 'PDF', size: '881 KB', path: 'maps/BUILDING DATA COMPLETED.pdf', desc: 'Spatial distribution of built-up structures.' },
    { name: 'Kottarakkara Major Roads Map', category: 'PDF Map', format: 'PDF', size: '91 KB', path: 'maps/ktr roads completed.pdf', desc: 'Arterial road network radiating from Kottarakkara town hub.' },
    { name: 'Digital Elevation Model (DEM) Map', category: 'PDF Map', format: 'PDF', size: '421 KB', path: 'maps/DEM KTR COMPLETED.pdf', desc: 'OpenTopography 30 m elevation map (17–124 m).' },
    { name: 'Slope Map of Kottarakkara', category: 'PDF Map', format: 'PDF', size: '1.20 MB', path: 'maps/KTR SLOPE MAP EDITED COMPLETED.pdf', desc: 'Terrain slope classification (0°–34.26°).' },
    { name: 'Contour Map of Kottarakkara', category: 'PDF Map', format: 'PDF', size: '155 KB', path: 'maps/KTR CONTOUR MAP COMPLETED.pdf', desc: '50 m and 100 m topographic contours.' },
    { name: 'Hillshade Relief Map', category: 'PDF Map', format: 'PDF', size: '1.04 MB', path: 'maps/KTR HILLSHADE COMPLETED.pdf', desc: 'Shaded topographic relief visualization.' },
    { name: 'Topographic Elevation Profile Map', category: 'PDF Map', format: 'PDF', size: '621 KB', path: 'maps/ELEVATION PROFILE KTR COMPLETED.pdf', desc: '4 West–East cross-sectional elevation profiles (A-A1 to D-D1).' },
    { name: 'Kottarakkara 30-Ward Satellite Atlas', category: 'PDF Map', format: 'PDF (30 Pages)', size: '21.3 MB', path: 'maps/ATLAS COMPLETED.pdf', desc: '1:200m scale satellite atlas for all 30 wards (Alumpara–Velamkonam).' },

    // Web-Ready WGS84 GeoJSONs
    { name: 'Municipal Outline (WGS84 Web-Ready)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '39 KB', path: 'data/spatial/outline.geojson', desc: 'Outer boundary of Kottarakkara Municipality (17.747 km²) in EPSG:4326.' },
    { name: '30 Municipal Wards + Terrain Stats (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '348 KB', path: 'data/spatial/wards.geojson', desc: '30 ward polygons enriched with area, DEM & slope stats (EPSG:4326).' },
    { name: 'Geology Units (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '214 KB', path: 'data/spatial/geology.geojson', desc: 'Migmatite Complex, Khondalite Group, Sand & Silt in EPSG:4326.' },
    { name: 'Geomorphology Units (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '256 KB', path: 'data/spatial/geomorphology.geojson', desc: 'Dissected lateritic plateau, valley fills, residual mounts (EPSG:4326).' },
    { name: 'Soil Layer (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '198 KB', path: 'data/spatial/soil.geojson', desc: 'Laterite Soil coverage polygon in EPSG:4326.' },
    { name: 'Drainage Network (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '33 KB', path: 'data/spatial/drainage.geojson', desc: '49 stream segments with Strahler ORDER1 (1–4) in EPSG:4326.' },
    { name: 'Watershed Boundaries (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '205 KB', path: 'data/spatial/watershed.geojson', desc: '5 Kallada & Ithikkara sub-watersheds with WSCODE & NRIS codes.' },
    { name: 'Topographic Contours (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '132 KB', path: 'data/spatial/contours.geojson', desc: '35 contour lines at 50 m & 100 m elevations (EPSG:4326).' },
    { name: 'Thematic Major Roads (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '28 KB', path: 'data/spatial/roads_thematic.geojson', desc: '58 State Highway, District, Village & Cart Track segments (EPSG:4326).' },
    { name: 'OSM Full Road Network (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '275 KB', path: 'data/spatial/roads_osm.geojson', desc: '688 road segments converted from kottarakkara road.shp.' },
    { name: 'Schools Point Dataset (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '11 KB', path: 'data/spatial/schools.geojson', desc: '40 schools converted from kottarakkara school.shp (EPSG:4326).' },
    { name: 'Colleges & Training Centres (WGS84)', category: 'GeoJSON (WGS84)', format: 'GeoJSON', size: '4 KB', path: 'data/spatial/colleges.geojson', desc: '12 higher-education/training centres converted from shapefile.' },
    { name: 'Railway Line (Original CRS84)', category: 'GeoJSON (Original)', format: 'GeoJSON', size: '1.1 KB', path: 'railway.geojson', desc: 'Kollam–Chenkotta railway alignment inside municipality.' },

    // Original EPSG:32643 GeoJSONs & Complete Shapefile ZIPs
    { name: 'Complete School Shapefile Bundle (6 files)', category: 'Shapefile ZIP', format: 'ZIP (.shp/.dbf/.prj...)', size: '5.6 KB', path: 'data/archives/kottarakkara_school_shp.zip', desc: 'Complete ESRI Shapefile archive in UTM Zone 43N (EPSG:32643).' },
    { name: 'Complete College Shapefile Bundle (6 files)', category: 'Shapefile ZIP', format: 'ZIP (.shp/.dbf/.prj...)', size: '3.4 KB', path: 'data/archives/kottarakkara_college_shp.zip', desc: 'Complete ESRI Shapefile archive in UTM Zone 43N (EPSG:32643).' },
    { name: 'Complete Road Shapefile Bundle (6 files)', category: 'Shapefile ZIP', format: 'ZIP (.shp/.dbf/.prj...)', size: '109 KB', path: 'data/archives/kottarakkara_road_shp.zip', desc: 'Complete 688-segment OSM road shapefile archive (EPSG:32643).' },
    { name: 'Original Municipal Wards (EPSG:32643)', category: 'GeoJSON (Original)', format: 'GeoJSON', size: '370 KB', path: 'kottarakkara ward.geojson', desc: 'Unmodified original QGIS GeoJSON in UTM Zone 43N.' },
    { name: 'Original Contour Lines (EPSG:32643)', category: 'GeoJSON (Original)', format: 'GeoJSON', size: '144 KB', path: 'contoiur.geojson', desc: 'Unmodified original contour GeoJSON (preserving original filename).' },
    { name: 'Original QGIS Project Archive', category: 'QGIS Project', format: 'QGZ', size: '404 KB', path: 'QGIS.qgz', desc: 'Original QGIS project workspace file.' },

    // GeoTIFF Rasters
    { name: 'Digital Elevation Model (DEM Raster)', category: 'Raster GeoTIFF', format: 'GeoTIFF', size: '72 KB', path: 'digital elevation model/digital elevation model.tif', desc: '16-bit OpenTopography DEM raster (17–124 m, EPSG:32643).' },
    { name: 'Slope Raster (Degrees)', category: 'Raster GeoTIFF', format: 'GeoTIFF', size: '143 KB', path: 'slope final/slope final.tif', desc: '32-bit float slope raster (0°–34.26°, EPSG:32643).' },
    { name: 'Hillshade Source GeoTIFF', category: 'Raster GeoTIFF', format: 'GeoTIFF', size: '72 KB', path: 'hillshade/hillshade.tif', desc: 'Original GeoTIFF stored in hillshade folder (EPSG:32643).' },
    { name: 'Pseudocolour Terrain GeoTIFF', category: 'Raster GeoTIFF', format: 'GeoTIFF', size: '71 KB', path: 'pseudocolour/pseudocolour.tif', desc: 'WGS84 terrain GeoTIFF (1 arc-sec resolution).' },

    // Tabular CSV & JSON Datasets
    { name: '30-Ward Spatial & Terrain Statistics', category: 'CSV / JSON Table', format: 'CSV', size: '2 KB', path: 'data/tables/wards_spatial_stats.csv', desc: 'Area (km²), min/mean/max elevation & slope for all 30 wards.' },
    { name: 'Schools Attribute & Coordinate Directory', category: 'CSV / JSON Table', format: 'CSV', size: '3 KB', path: 'data/tables/schools.csv', desc: 'Tabular attribute export of all 40 school points.' },
    { name: 'Colleges & Institutes Directory', category: 'CSV / JSON Table', format: 'CSV', size: '1.5 KB', path: 'data/tables/colleges.csv', desc: 'Tabular attribute export of all 12 college/training points.' },
    { name: 'Drainage Order & Density Summary', category: 'CSV / JSON Table', format: 'CSV', size: '0.5 KB', path: 'data/tables/drainage_summary.csv', desc: 'Stream count and length by Strahler order (27.31 km total).' },
    { name: 'Thematic Road Classification Summary', category: 'CSV / JSON Table', format: 'CSV', size: '0.4 KB', path: 'data/tables/roads_summary.csv', desc: 'Length breakdown of State Highways, District & Village roads.' },
    { name: 'Geology, Geomorphology & Soil Area Table', category: 'CSV / JSON Table', format: 'CSV', size: '0.8 KB', path: 'data/tables/geology_geomorphology_stats.csv', desc: 'Computed GIS area (km²) and percentage shares by unit.' },
    { name: 'Monthly Climate Dataset (Rainfall & Temp)', category: 'CSV / JSON Table', format: 'CSV', size: '0.7 KB', path: 'data/tables/climate_monthly.csv', desc: '12-month climatological normals for Kottarakkara (Köppen Am).' },
    { name: 'Census 2011 & Municipal Area Summary', category: 'CSV / JSON Table', format: 'CSV', size: '0.9 KB', path: 'data/tables/demographics_2011.csv', desc: 'Population, literacy, sex ratio, SC/ST & area table.' },
    { name: 'Climate JSON Dataset', category: 'CSV / JSON Table', format: 'JSON', size: '3.2 KB', path: 'data/climate/kottarakkara_climate.json', desc: 'Structured climate dataset powering interactive charts.' },
    { name: 'Demographics JSON Dataset', category: 'CSV / JSON Table', format: 'JSON', size: '1.8 KB', path: 'data/demographic/kottarakkara_demographics.json', desc: 'Structured demographic profile and data-gap documentation.' }
  ];

  function renderTable() {
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const cat = catFilter ? catFilter.value : 'ALL';
    const rows = DOWNLOAD_ITEMS.filter(item => {
      const catOk = cat === 'ALL' || item.category === cat;
      const qOk = !q || item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.format.toLowerCase().includes(q);
      return catOk && qOk;
    });

    if (countBadge) countBadge.textContent = `${rows.length} of ${DOWNLOAD_ITEMS.length} files shown`;

    tbody.innerHTML = rows.map(item => `
      <tr>
        <td><strong>${item.name}</strong><br><small style="color:#52635e;">${item.desc}</small></td>
        <td><span class="badge">${item.category}</span></td>
        <td><code>${item.format}</code></td>
        <td>${item.size}</td>
        <td>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
            <a class="btn btn-primary btn-sm" href="${encodeURI(item.path)}" download>Download</a>
            ${item.format.startsWith('PDF') ? `<button type="button" class="btn btn-secondary btn-sm" onclick="window.KTRModal.openPdf('${item.path.replace(/'/g, "\\'")}', '${item.name.replace(/'/g, "\\'")}')">Preview</button>` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  }

  if (searchInput) searchInput.addEventListener('input', renderTable);
  if (catFilter) catFilter.addEventListener('change', renderTable);
  renderTable();
})();
