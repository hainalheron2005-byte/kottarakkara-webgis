/**
 * Demographic & 30-Ward GIS Spatial Table Controller
 */
(function () {
  const inspector = document.getElementById('demoInspector');
  const wardTableBody = document.getElementById('wardTableBody');
  const wardSearch = document.getElementById('wardSearchInput');
  if (!inspector) return;

  let allWards = [];

  function setDetail(title, text) {
    inspector.innerHTML = `
      <h4>${title}</h4>
      <p style="font-size:0.9rem;color:#dcebe5;">${text}</p>
    `;
  }

  function renderWardRows(rows) {
    if (!wardTableBody) return;
    if (!rows.length) {
      wardTableBody.innerHTML = '<tr><td colspan="7">No matching wards found.</td></tr>';
      return;
    }
    wardTableBody.innerHTML = rows
      .map(w => `
        <tr>
          <td><strong>${w.Ward_No}</strong></td>
          <td>${w.Ward_Name}</td>
          <td>${w.Area_km2}</td>
          <td>${w.Elev_Min_m}–${w.Elev_Max_m} m</td>
          <td>${w.Elev_Mean_m} m</td>
          <td>${w.Slope_Mean_deg}°</td>
          <td><a href="interactive-map.html?layer=wards&ward=${encodeURIComponent(w.Ward_No)}" class="btn btn-secondary btn-sm">Zoom</a></td>
        </tr>
      `)
      .join('');
  }

  Promise.all([
    window.KTRUtils.fetchJson('data/demographic/kottarakkara_demographics.json'),
    window.KTRUtils.fetchCsv('data/tables/wards_spatial_stats.csv')
  ])
    .then(([demoData, wardRows]) => {
      allWards = wardRows.sort((a, b) => Number(a.Ward_No) - Number(b.Ward_No));
      renderWardRows(allWards);
      window.KTRDemoCharts.renderAll(demoData, allWards, setDetail);

      const gapList = document.getElementById('demoDataGaps');
      if (gapList && demoData.data_gaps) {
        gapList.innerHTML = demoData.data_gaps
          .map(g => `<li><strong>${g.indicator}:</strong> <em>${g.status}</em> — ${g.explanation}</li>`)
          .join('');
      }

      if (wardSearch) {
        wardSearch.addEventListener('input', () => {
          const q = wardSearch.value.trim().toLowerCase();
          const filtered = allWards.filter(w =>
            w.Ward_Name.toLowerCase().includes(q) || String(w.Ward_No) === q
          );
          renderWardRows(filtered);
        });
      }
    })
    .catch(err => {
      setDetail('Error Loading Demographic Datasets', err.message);
    });
})();
