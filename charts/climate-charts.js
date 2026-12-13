/**
 * Climate Dashboard Chart Builders (Chart.js)
 * Data source: data/climate/kottarakkara_climate.json
 */
window.KTRClimateCharts = {
  renderAll(climateData, onMonthSelect, onSeasonSelect) {
    const months = climateData.months;
    const labels = months.map(m => m.short);

    // 1. Monthly Rainfall Bar Chart
    window.KTRUtils.createChart('climateRainBarChart', {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Average Rainfall (mm)',
          data: months.map(m => m.rainfall_mm),
          backgroundColor: months.map(m =>
            m.rainfall_mm >= 300 ? '#156594' : m.rainfall_mm >= 150 ? '#2f9e8f' : '#d49a2a'
          ),
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => { if (els.length) onMonthSelect(els[0].index); },
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, title: { display: true, text: 'Rainfall (mm)' } } }
      }
    });

    // 2. Monthly Temperature Max/Min Bar Chart
    window.KTRUtils.createChart('climateTempBarChart', {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Mean Daily Max (°C)',
            data: months.map(m => m.temp_max_c),
            backgroundColor: '#c2592b',
            borderRadius: 4
          },
          {
            label: 'Mean Daily Min (°C)',
            data: months.map(m => m.temp_min_c),
            backgroundColor: '#3a86a8',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => { if (els.length) onMonthSelect(els[0].index); },
        scales: { y: { min: 18, max: 36, title: { display: true, text: 'Temperature (°C)' } } }
      }
    });

    // 3. Seasonal Rainfall Pie Chart
    const seasons = climateData.seasons;
    window.KTRUtils.createChart('climateSeasonPieChart', {
      type: 'pie',
      data: {
        labels: seasons.map(s => s.name),
        datasets: [{
          data: seasons.map(s => s.rainfall_mm),
          backgroundColor: seasons.map(s => s.color),
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => { if (els.length) onSeasonSelect(els[0].index); },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } }
        }
      }
    });

    // 4. Monthly Rainfall Share Distribution Chart
    const total = climateData.annual_summary.total_rainfall_mm;
    window.KTRUtils.createChart('climateDistLineChart', {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Share of Annual Rainfall (%)',
          data: months.map(m => +((m.rainfall_mm / total) * 100).toFixed(1)),
          borderColor: '#145345',
          backgroundColor: 'rgba(20, 83, 69, 0.16)',
          fill: true,
          tension: 0.32,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, els) => { if (els.length) onMonthSelect(els[0].index); },
        scales: { y: { beginAtZero: true, title: { display: true, text: 'Annual Share (%)' } } }
      }
    });
  }
};
