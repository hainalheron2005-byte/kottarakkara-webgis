/**
 * Economic Resources Layer Data, Symbols & Map Builder
 * Connects verified railway transit, skill/livelihood/banking training centres,
 * and commercial arterial corridors from existing municipal GIS datasets.
 */
window.KTREconomicResources = {
  GROUP: {
    id: 'economic',
    label: 'Economic Resources',
    layers: [
      { id: 'econ_transport', name: 'Rail & Transit Hub (Kottarakkara Station)', type: 'landmarks_subset', resourceGroup: 'economic', filterIds: ['railway-station'], url: 'data/spatial/landmarks.json', color: '#5d4037', defaultOn: false },
      { id: 'econ_training', name: 'Skill, Banking & Livelihood Centres', type: 'econ_training', resourceGroup: 'economic', url: 'data/spatial/colleges.geojson', color: '#ef6c00', defaultOn: false },
      { id: 'econ_corridors', name: 'Commercial Arterial Roads (SH-1 & District)', type: 'geojson', resourceGroup: 'economic', url: 'data/spatial/roads_thematic.geojson', color: '#c62828', defaultOn: false }
    ]
  },

  TRAINING_SUBTYPES: new Set([
    'research_institute',
    'training centre',
    'government training centre',
    'professional institute'
  ]),

  LEGENDS: {
    econ_transport: [{ color: '#5d4037', label: 'Economic Resources: Railway Transit Hub (KKZ)' }],
    econ_training: [{ color: '#ef6c00', label: 'Economic Resources: Skill, Banking & Livelihood Centres' }],
    econ_corridors: [{ color: '#c62828', label: 'Economic Resources: SH-1 & District Commercial Roads' }]
  },

  async buildTrainingLayer(spec, fetchCached, pointImages) {
    const gj = await fetchCached(spec.url);
    const grp = L.layerGroup();

    gj.features
      .filter(f => this.TRAINING_SUBTYPES.has((f.properties?.institutio || '').toLowerCase()))
      .forEach(f => {
        const p = f.properties || {};
        const coords = f.geometry?.coordinates || [p.longitude, p.latitude];
        const subType = (p.institutio || 'Training Centre')
          .replace(/_/g, ' ')
          .replace(/\b\w/g, ch => ch.toUpperCase());

        const m = L.circleMarker([coords[1], coords[0]], {
          radius: 7,
          fillColor: spec.color || '#ef6c00',
          color: '#ffffff',
          weight: 1.8,
          fillOpacity: 0.94
        }).bindPopup(pointImages.buildPointPopupHtml({
          pointId: p.college_id || '',
          title: p.college_na || 'Economic / Skill Centre',
          category: `Economic Resource • ${subType}`,
          badgeColor: spec.color || '#ef6c00',
          description: `${subType} recorded in Kottarakkara Municipality workspace GIS dataset.`,
          details: [
            {
              label: 'Address / Locality',
              value: [p.address, p.locality, p.pincode ? `PIN ${p.pincode}` : ''].filter(Boolean).join(', ') || 'Kottarakkara Municipality'
            },
            { label: 'Data Source', value: p.source || 'Workspace GIS' },
            { label: 'Record ID', value: p.college_id || '' }
          ],
          lat: coords[1],
          lon: coords[0]
        }), { maxWidth: 310, minWidth: 245, autoPanPaddingTopLeft: [18, 22], autoPanPaddingBottomRight: [18, 56] });

        grp.addLayer(m);
      });

    return grp;
  }
};
