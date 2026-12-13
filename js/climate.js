/**
 * Climate & Weather Section Controller
 */
(function () {
  const inspector = document.getElementById('climateInspector');
  const monthPills = document.getElementById('climateMonthPills');
  if (!inspector) return;

  let climateData = null;

  function showMonth(idx) {
    if (!climateData) return;
    const m = climateData.months[idx];
    const total = climateData.annual_summary.total_rainfall_mm;
    const pct = ((m.rainfall_mm / total) * 100).toFixed(1);
    const range = (m.temp_max_c - m.temp_min_c).toFixed(1);

    document.querySelectorAll('#climateMonthPills button').forEach((b, i) => {
      b.classList.toggle('active', i === idx);
    });

    inspector.innerHTML = `
      <h4>${m.month} — ${m.season}</h4>
      <div style="display:flex;flex-wrap:wrap;gap:1.25rem;margin:0.5rem 0;font-size:0.92rem;">
        <span><strong>Rainfall:</strong> ${m.rainfall_mm} mm (${pct}% of annual 2,517 mm)</span>
        <span><strong>Mean Max:</strong> ${m.temp_max_c} °C</span>
        <span><strong>Mean Min:</strong> ${m.temp_min_c} °C</span>
        <span><strong>Diurnal Range:</strong> ${range} °C</span>
      </div>
      <p style="font-size:0.88rem;color:#dcebe5;">${m.notes}</p>
    `;
  }

  function showSeason(idx) {
    if (!climateData) return;
    const s = climateData.seasons[idx];
    inspector.innerHTML = `
      <h4>Seasonal Regime: ${s.name}</h4>
      <p style="font-size:0.92rem;margin:0.4rem 0;">
        <strong>Seasonal Rainfall:</strong> ${s.rainfall_mm} mm &nbsp;|&nbsp;
        <strong>Annual Contribution:</strong> ${s.share_pct}%
      </p>
      <p style="font-size:0.86rem;color:#dcebe5;">
        Source: ${climateData.data_source} (${climateData.reference_period}). Click any individual month pill or chart bar for monthly breakdown.
      </p>
    `;
  }

  window.KTRUtils.fetchJson('data/climate/kottarakkara_climate.json')
    .then(data => {
      climateData = data;
      const srcEl = document.getElementById('climateSourceNote');
      if (srcEl) {
        srcEl.innerHTML = `
          <strong>Reference Link Status:</strong> Provided link <code>${data.reference_link}</code> — ${data.reference_link_status}<br>
          <strong>Active Dataset:</strong> ${data.data_source} | <strong>Period:</strong> ${data.reference_period} | <strong>Köppen Class:</strong> ${data.koppen_classification} | <strong>Units:</strong> ${data.units.rainfall}, ${data.units.temperature}
        `;
      }

      if (monthPills) {
        monthPills.innerHTML = data.months
          .map((m, i) => `<button type="button" class="tab-btn ${i === 5 ? 'active' : ''}" data-month="${i}">${m.short}</button>`)
          .join('');
        monthPills.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', () => showMonth(Number(btn.dataset.month)));
        });
      }

      window.KTRClimateCharts.renderAll(data, showMonth, showSeason);
      showMonth(5); // Default focus: June (Peak Southwest Monsoon)
    })
    .catch(err => {
      inspector.innerHTML = `<h4>Unable to load climate dataset</h4><p>${err.message}</p>`;
    });
})();
