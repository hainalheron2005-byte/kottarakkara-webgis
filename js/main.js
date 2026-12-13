/**
 * Main Homepage Initializer — Institutional Cards, 30-Ward Atlas Index & Smooth UI
 */
(function () {
  async function initInstitutions() {
    const grid = document.getElementById('institutionsGrid');
    if (!grid) return;
    try {
      const data = await window.KTRUtils.fetchJson('data/spatial/landmarks.json');
      grid.innerHTML = data.institutional_directory.map(inst => {
        const badgeCls = inst.verified_inside_municipality === true ? '' : 'warn';
        const badgeTxt = inst.verified_inside_municipality === true
          ? 'Verified Municipal Location'
          : inst.verified_inside_municipality;
        const imgHtml = inst.image
          ? `<img src="${encodeURI(inst.image)}" alt="${inst.name}" loading="lazy" />`
          : `<div style="height:215px;display:flex;align-items:center;justify-content:center;background:#edf3ef;color:#52635e;font-size:0.85rem;padding:1rem;text-align:center;border-bottom:1px solid #d5e0db;">No standalone photograph in workspace folder</div>`;

        return `
          <article class="card photo-card">
            ${imgHtml}
            <div class="photo-card-body">
              <div><span class="badge ${badgeCls}">${badgeTxt}</span></div>
              <h3>${inst.name}</h3>
              <p style="font-size:0.86rem;color:#52635e;"><strong>Designation:</strong> ${inst.designation}</p>
              <p style="font-size:0.84rem;color:#52635e;"><strong>Jurisdiction:</strong> ${inst.jurisdiction}</p>
              <p style="font-size:0.84rem;color:#1b2623;"><strong>Location:</strong> ${inst.location_note}</p>
              ${inst.secondary_image ? `<button type="button" class="btn btn-secondary btn-sm" style="margin-top:auto;" onclick="window.KTRModal.openImage('${inst.secondary_image}', '${inst.name} — Court Complex', 'Additional Court Complex photograph from workspace image folder.')">View Court Complex Photo</button>` : ''}
            </div>
          </article>
        `;
      }).join('');
    } catch (e) {
      grid.innerHTML = `<p>Unable to load institutions directory: ${e.message}</p>`;
    }
  }

  async function initAtlasWardSelector() {
    const sel = document.getElementById('atlasWardSelect');
    const info = document.getElementById('atlasWardInfo');
    if (!sel || !info) return;

    const ATLAS_WARDS = [
      'ALUMPARA', 'AMBALAPPURAM', 'AMMUMMAMUKKU', 'AVANOOR', 'CHANTHAMUKKU',
      'CHENTHARA', 'COLLEGE', 'E.T.C', 'EYAMKUNNU', 'GANDHI NAGAR',
      'GANDHIMUKKU', 'ICEMUKKU', 'K.S.R.T.C', 'KADALAVILA', 'KADAMKULAM',
      'KALLUVATHUKKAL', 'KIZHAKKEKKARA', 'KULASEKHARANALLOOR', 'MUSLIM STREET', 'NEELESWARAM',
      'PADINJATTINKARA', 'PALAMOODU', 'PAZHAYATHERUVU', 'PULAMON TOWN', 'RAILWAY STATION',
      'SASTHAMMUKAL', 'THOTTOM MUKKU', 'THRIKKANNAMANGAL', 'TOWN', 'VELAMKONAM'
    ];

    sel.innerHTML = ATLAS_WARDS.map((w, i) => `<option value="${i + 1}">Page ${i + 1}: ${w}</option>`).join('');

    let wardStats = [];
    try {
      wardStats = await window.KTRUtils.fetchCsv('data/tables/wards_spatial_stats.csv');
    } catch (_) {}

    function updateWardAtlas() {
      const pageNum = Number(sel.value);
      const name = ATLAS_WARDS[pageNum - 1];
      const match = wardStats.find(w => w.Ward_Name.toUpperCase() === name);
      info.innerHTML = `
        <strong>Atlas Page ${pageNum} of 30: ${name}</strong> (Scale 1:200 m in <code>ATLAS COMPLETED.pdf</code>)<br>
        ${match ? `Municipal Ward No. <strong>${match.Ward_No}</strong> | Area: <strong>${match.Area_km2} km²</strong> | Elevation: <strong>${match.Elev_Min_m}–${match.Elev_Max_m} m</strong> (mean ${match.Elev_Mean_m} m) | Mean Slope: <strong>${match.Slope_Mean_deg}°</strong>` : ''}
        <div class="download-row" style="margin-top:0.65rem;">
          <button type="button" class="btn btn-primary btn-sm" onclick="window.KTRModal.openPdf('maps/ATLAS COMPLETED.pdf#page=${pageNum}', 'Atlas Page ${pageNum}: ${name}')">Open Atlas Page ${pageNum}</button>
          ${match ? `<a class="btn btn-secondary btn-sm" href="interactive-map.html?layer=wards&ward=${encodeURIComponent(match.Ward_No)}">Locate Ward on WebGIS</a>` : ''}
        </div>
      `;
    }

    sel.addEventListener('change', updateWardAtlas);
    updateWardAtlas();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initInstitutions();
    initAtlasWardSelector();
  });
})();
