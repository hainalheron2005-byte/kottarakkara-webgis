# A WebGIS Based Micro Level Resource Management: A Case Study of Kottarakkara Municipality

An MSc Geography and Disaster Management academic WebGIS portal for **Kottarakkara Municipality** (Kollam District, Kerala, India).  
All original GIS datasets, QGIS project files, PDF maps, GeoTIFF rasters, and photographs in the workspace are preserved **100% unmodified**, with web-ready WGS84 (`EPSG:4326`) derivatives, Terrain-RGB tiles, and tabular CSV/JSON datasets stored separately under `data/`.

---

## 1. Project Architecture

```
kottarakkara/
├── index.html                          # Multi-section Research Portal Homepage
├── interactive-map.html                # Dedicated Full-Screen Interactive 2D/3D WebGIS
├── README.md                           # Architecture, inventory & maintenance guide
│
├── css/
│   ├── style.css                       # Core geographical theme, dashboards & layout
│   ├── map-style.css                   # Full-screen WebGIS, sidebar & 3D controls
│   └── responsive.css                  # Desktop, laptop, tablet & mobile breakpoints
│
├── js/
│   ├── main.js                         # Homepage initializers (Institutions, 30-Ward Atlas)
│   ├── navigation.js                   # Sticky navbar scrollspy, drawer, PDF/image modal
│   ├── layers.js                       # Unified layer catalog, symbology, legends & popups
│   ├── thematic.js                     # Thematic explorer, Atlas, Watershed & Disaster maps
│   ├── climate.js                      # Climate dashboard & month inspector
│   ├── demographics.js                 # Demographic inspector & 30-ward spatial table
│   ├── charts.js                       # Chart.js helpers & CSV parser
│   ├── downloads.js                    # Free GIS Data Download Centre
│   └── map.js                          # Full-screen Leaflet 2D + MapLibre GL JS 3D engine
│
├── charts/
│   ├── climate-charts.js               # Rainfall, temperature, seasonal pie & % charts
│   └── demographic-charts.js           # Gender, literacy, SC/ST & 30-ward terrain charts
│
├── data/
│   ├── spatial/                        # Web-ready WGS84 (EPSG:4326) GeoJSONs & landmarks.json
│   ├── rasters/                        # PNG overlays, dem_grid.json & Terrain-RGB tiles (z12–14)
│   ├── climate/kottarakkara_climate.json
│   ├── demographic/kottarakkara_demographics.json
│   ├── tables/                         # 8 downloadable CSV tables
│   └── archives/                       # Complete multi-file ESRI Shapefile .zip bundles
│
├── maps/                               # Original 12 QGIS PDF map exports (untouched)
├── kottarakkara images/                # Original 15 photographs + KTR geology PDF (untouched)
├── digital elevation model/            # Original DEM GeoTIFF (untouched)
├── hillshade/                          # Original Hillshade GeoTIFF (untouched)
├── pseudocolour/                       # Original Pseudocolour GeoTIFF (untouched)
├── slope final/                        # Original Slope GeoTIFF (untouched)
└── *.geojson / *.shp / QGIS.qgz        # Original root GIS datasets (EPSG:32643 & CRS84)
```

---

## 2. Original Dataset Mapping & Identified Gaps

| Section | PDF Map | Spatial / Raster Dataset | Notes / Identified Gaps |
|---|---|---|---|
| **Location & Wards** | `maps/LOCATION MAP KTR COMPLETED.pdf`, `maps/KTR ADMINISTRATIVE COPLETED.pdf` | `kottarakkara outline.geojson`, `kottarakkara ward.geojson` → `data/spatial/wards.geojson` | 30 wards; total GIS area = `17.747 km²`. |
| **Geology** | `kottarakkara images/KTR geology completed.pdf` | `geology.geojson` → `data/spatial/geology.geojson` | PDF was placed inside the image folder in original workspace. |
| **Geomorphology** | `maps/KTR Geomorphology completed.pdf` | `geomorphology.geojson` → `data/spatial/geomorphology.geojson` | Lower Plateau (85.65%), Valley Fill (13.08%), Residual Mount, Linear Ridge. |
| **Drainage & Watershed** | `maps/ktr drainage completed.pdf` | `drainage.geojson`, `watershed.geojson` → `data/spatial/` | 49 stream segments (`27.311 km`, density `1.539 km/km²`); 5 Kallada/Ithikkara sub-basins. |
| **Soil** | *Not present in `maps/`* | `soil.geojson` → `data/spatial/soil.geojson` | Laterite Soil polygon; missing PDF is noted transparently on site. |
| **Buildings** | `maps/BUILDING DATA COMPLETED.pdf` | *Vector shapefile/GeoJSON not present* | Missing building polygon vector dataset is clearly documented. |
| **Roads & Rail** | `maps/ktr roads completed.pdf` | `road.geojson`, `kottarakkara road.shp`, `railway.geojson` | Thematic (58 segs, `26.39 km`) + OSM (`688` segs) + railway (`2` segs). |
| **Schools & Colleges** | *Not present in `maps/`* | `kottarakkara school.shp` (40), `kottarakkara college.shp` (12) | Tabulated in `data/tables/schools.csv` & `colleges.csv` + zipped shapefiles. |
| **Terrain & Atlas** | `DEM KTR COMPLETED.pdf`, `KTR SLOPE MAP EDITED COMPLETED.pdf`, `KTR CONTOUR MAP COMPLETED.pdf`, `KTR HILLSHADE COMPLETED.pdf`, `ELEVATION PROFILE KTR COMPLETED.pdf`, `ATLAS COMPLETED.pdf` | `digital elevation model.tif`, `slope final.tif`, `hillshade.tif`, `pseudocolour.tif`, `contoiur.geojson` | Converted to `dem_grid.json`, PNG overlays & Mapbox Terrain-RGB tiles (`z12–14`) for 3D terrain. |
| **Disaster Management** | *No pre-existing hazard PDF/shapefile in folder* | Derived from `dem_grid.json`, `slope final.tif`, `geomorphology.geojson`, `drainage.geojson` | Clearly labelled as GIS-derived susceptibility indicators, distinct from recorded events. |
| **Climate & Demographics** | External baseline sources | `data/climate/kottarakkara_climate.json`, `data/demographic/kottarakkara_demographics.json` | Direct retrieval of `https://share.google/Djp8TQb43bmXWVMRA` was unavailable offline; verified Climate-Data.org / Census 2011 figures used and missing post-2015 ward-wise population flagged. |

---

## 3. Firebase Environment and Administration

1. Copy `.env.example` values into `env.js`, or replace `env.js` during deployment with a generated environment file. `env.js` must define `window.__ENV__` before any module script loads.
2. Add the deployed domain to **Firebase Console → Authentication → Settings → Authorized domains**.
3. Enable **Email/Password** authentication and deploy `firestore.rules`.
4. Open `admin.html` after manually setting one existing user profile's `role` field to `admin` in Firestore. From that panel, other users can be promoted, disabled, or restored.

The Firebase Web API key and project identifiers are public configuration, not server secrets. Keep service-account keys and private credentials out of this static project.

---

## 4. Running & Updating Locally

1. **Serve over HTTP** (required so browser `fetch()` loads local GeoJSON, CSV, JSON, and Terrain-RGB tiles without `file://` CORS restrictions):
   - VS Code **Live Server** extension, or
   - Any static HTTP server pointed at `kottarakkara/` (e.g., `npx serve .` or `python -m http.server 8080`), then open `http://localhost:8080/index.html`.
2. **Updating Data Independently**:
   - **Climate figures**: edit `data/climate/kottarakkara_climate.json` and `data/tables/climate_monthly.csv`.
   - **Demographics**: edit `data/demographic/kottarakkara_demographics.json` and `data/tables/demographics_2011.csv`.
   - **Landmarks / Institutions**: edit `data/spatial/landmarks.json`.
   - **Layer styling / popups**: edit `js/layers.js`.
   - **GitHub Pages**: Push the entire `kottarakkara/` folder to a GitHub repository and enable GitHub Pages on the root branch (`/`). All URLs use relative paths.
