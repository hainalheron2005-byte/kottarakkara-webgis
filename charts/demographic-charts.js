/**
 * Demographic & Ward GIS Chart Builders (Chart.js)
 */
window.KTRDemoCharts = {
  renderAll(demoData, wardRows, onSelectDetail) {
    const s = demoData.summary;

    // 1. Population Gender Composition Pie
    window.KTRUtils.createChart('demoGenderPie', {
      type: 'doughnut',
      data: {
        labels: ['Female Population (15,713)', 'Male Population (14,075)'],
        datasets: [{
          data: [s.female_population, s.male_population],
          backgroundColor: ['#145345', '#d49a2a'],
          borderColor: '#ffffff',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => {
          if (!els.length) return;
          const isFemale = els[0].index === 0;
          onSelectDetail(
            isFemale ? 'Female Population — Census 2011' : 'Male Population — Census 2011',
            isFemale
              ? `15,713 females (52.75% of 29,788 total population). Overall sex ratio is 1,116 females per 1,000 males (above Kerala state average 1,084).`
              : `14,075 males (47.25% of 29,788 total population). Child sex ratio (0–6 age group) stands at 981 females per 1,000 males.`
          );
        },
        plugins: { legend: { position: 'bottom' } }
      }
    });

    // 2. Literacy Rate Comparison Bar
    window.KTRUtils.createChart('demoLiteracyBar', {
      type: 'bar',
      data: {
        labels: ['Overall Literacy (7+)', 'Male Literacy', 'Female Literacy'],
        datasets: [{
          label: 'Literacy Rate (%) — Census 2011',
          data: [s.literacy_rate_7plus_pct, s.male_literacy_pct, s.female_literacy_pct],
          backgroundColor: ['#156594', '#145345', '#2f9e8f'],
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => {
          if (!els.length) return;
          const idx = els[0].index;
          const msgs = [
            ['Overall Effective Literacy (96.37%)', 'Kottarakkara Census Town recorded 96.37% effective literacy (population aged 7+ years) in Census 2011.'],
            ['Male Literacy (97.43%)', 'Male literacy stands at 97.43% (Census 2011), reflecting strong educational infrastructure (40 schools & 12 colleges/training institutes mapped in the municipality).'],
            ['Female Literacy (95.44%)', 'Female literacy reaches 95.44% (Census 2011), yielding a narrow 1.99 percentage-point gender literacy gap.']
          ];
          onSelectDetail(msgs[idx][0], msgs[idx][1]);
        },
        plugins: { legend: { display: false } },
        scales: { y: { min: 85, max: 100, title: { display: true, text: 'Literacy (%)' } } }
      }
    });

    // 3. Social Group Share (SC / ST / Other)
    const scEst = Math.round((s.sc_pct / 100) * s.total_population);
    const stEst = Math.round((s.st_pct / 100) * s.total_population);
    const genEst = s.total_population - scEst - stEst;
    window.KTRUtils.createChart('demoSocialPie', {
      type: 'pie',
      data: {
        labels: [`General / Others (${(100 - s.sc_pct - s.st_pct).toFixed(2)}%)`, `Scheduled Castes (${s.sc_pct}%)`, `Scheduled Tribes (${s.st_pct}%)`],
        datasets: [{
          data: [genEst, scEst, stEst],
          backgroundColor: ['#2f9e8f', '#c2592b', '#6d597a'],
          borderColor: '#fff',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => {
          if (!els.length) return;
          const notes = [
            ['General & Other Communities (85.53%)', 'Represents the remaining ~25,478 residents under Census 2011 Kottarakkara CT classification.'],
            ['Scheduled Caste Population (14.21%)', 'Accounts for 14.21% (~4,233 persons) of total population in Census 2011, an important indicator for targeted municipal welfare & ward resource allocation.'],
            ['Scheduled Tribe Population (0.26%)', 'Accounts for 0.26% (~77 persons) of total population in Census 2011.']
          ];
          onSelectDetail(notes[els[0].index][0], notes[els[0].index][1]);
        },
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } }
      }
    });

    // 4. All 30 Municipal Wards — Verified GIS Area (km2) & Mean Elevation (m)
    if (wardRows && wardRows.length) {
      const sorted = [...wardRows].sort((a, b) => Number(a.Ward_No) - Number(b.Ward_No));
      window.KTRUtils.createChart('demoWardsBar', {
        type: 'bar',
        data: {
          labels: sorted.map(w => `W${w.Ward_No} ${w.Ward_Name}`),
          datasets: [
            {
              label: 'Ward Area (km²)',
              data: sorted.map(w => Number(w.Area_km2)),
              backgroundColor: '#145345',
              yAxisID: 'y'
            },
            {
              label: 'Mean Elevation (m)',
              data: sorted.map(w => Number(w.Elev_Mean_m)),
              type: 'line',
              borderColor: '#c2592b',
              backgroundColor: '#c2592b',
              tension: 0.25,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (_, els) => {
            if (!els.length) return;
            const w = sorted[els[0].index];
            onSelectDetail(
              `Ward ${w.Ward_No}: ${w.Ward_Name}`,
              `GIS Area: ${w.Area_km2} km² | Elevation Range: ${w.Elev_Min_m}–${w.Elev_Max_m} m (mean ${w.Elev_Mean_m} m) | Mean Slope: ${w.Slope_Mean_deg}° (max ${w.Slope_Max_deg}°). Ward-wise population counts are not available in Census 2011 CT records (prior to 2015 municipal delimitation).`
            );
          },
          scales: {
            x: { ticks: { maxRotation: 60, minRotation: 45, font: { size: 10 } } },
            y: { beginAtZero: true, title: { display: true, text: 'Area (km²)' } },
            y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Mean Elev (m)' } }
          }
        }
      });
    }
  }
};
