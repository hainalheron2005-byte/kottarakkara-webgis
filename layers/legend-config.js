/**
 * GIS Layer Manager Grouping & Active Map Legend Configuration
 * Organizes thematic, social resource, economic resource, and community layers
 * into compact collapsible categories without duplicating layer definitions.
 */
window.KTRLegendConfig = {
  ACCORDION_CATEGORIES: [
    { id: 'admin', label: 'Administrative & Location', layerIds: ['outline', 'wards'] },
    { id: 'social', label: 'Social Resources', layerIds: ['social_civic', 'social_cultural', 'schools', 'colleges'] },
    { id: 'economic', label: 'Economic Resources', layerIds: ['econ_transport', 'econ_training', 'econ_corridors'] },
    { id: 'geoscience', label: 'Geology, Geomorphology & Soil', layerIds: ['geology', 'geomorphology', 'soil'] },
    { id: 'hydro', label: 'Watershed & Drainage', layerIds: ['watershed', 'drainage'] },
    { id: 'terrain', label: 'DEM, Slope & Hillshade', layerIds: ['dem', 'slope', 'hillshade', 'contours', 'pseudocolour'] },
    { id: 'infra', label: 'Transport & Infrastructure', layerIds: ['roads_thematic', 'roads_osm', 'railway'] },
    { id: 'disaster', label: 'Disaster Susceptibility', layerIds: ['suscept_flood', 'suscept_slope'] },
    { id: 'tourism', label: 'Tourism & Heritage', layerIds: ['landmarks'] },
    { id: 'community', label: 'Community Contributed Points', layerIds: ['contributed'] }
  ],

  buildGroupedCatalog(thematic, social, economic) {
    const thematicGroups = Array.isArray(thematic?.GROUPS) ? thematic.GROUPS : [];
    const groups = [
      ...thematicGroups.slice(0, 4),
      ...(social?.GROUP ? [social.GROUP] : []),
      ...(economic?.GROUP ? [economic.GROUP] : []),
      ...thematicGroups.slice(4)
    ];

    const legends = Object.assign(
      {},
      thematic?.LEGENDS || {},
      social?.LEGENDS || {},
      economic?.LEGENDS || {}
    );

    return { groups, legends };
  },

  renderActiveLegend({ legendBody, legendCountBadge, layerState, legends }) {
    if (!legendBody) return;
    const rows = [];
    Object.entries(layerState).forEach(([id, st]) => {
      if (st.visible && legends[id]) {
        legends[id].forEach(it => {
          rows.push(
            `<div class="legend-item"><span class="legend-swatch" style="background:${it.color};"></span><span>${it.label}</span></div>`
          );
        });
      }
    });
    if (legendCountBadge) legendCountBadge.textContent = String(rows.length);
    legendBody.innerHTML = rows.length
      ? rows.join('')
      : '<span style="color:#52635e;">No active layers selected.</span>';
  }
};
