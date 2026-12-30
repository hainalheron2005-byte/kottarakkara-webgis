/**
 * Social Resources Layer Data, Symbols & Map Builder
 * Covers civic/governance institutions, cultural heritage centres,
 * schools (40), and colleges/training institutes (12) from verified workspace datasets.
 */
window.KTRSocialResources = {
  GROUP: {
    id: 'social',
    label: 'Social Resources',
    layers: [
      { id: 'social_civic', name: 'Civic & Governance Centres (Municipality, KILA)', type: 'landmarks_subset', resourceGroup: 'social', filterIds: ['kottarakkara-municipality', 'kila-etc'], url: 'data/spatial/landmarks.json', color: '#00897b', defaultOn: false },
      { id: 'social_cultural', name: 'Cultural & Heritage Sites (Museums & Temple)', type: 'landmarks_subset', resourceGroup: 'social', filterIds: ['thampuran-museum', 'kathakali-museum', 'mahaganapathi-temple'], url: 'data/spatial/landmarks.json', color: '#d49a2a', defaultOn: false },
      { id: 'schools', name: 'Schools (40 Locations)', type: 'geojson', resourceGroup: 'social', url: 'data/spatial/schools.geojson', color: '#0288d1', defaultOn: false },
      { id: 'colleges', name: 'Colleges & Training Centres (12)', type: 'geojson', resourceGroup: 'social', url: 'data/spatial/colleges.geojson', color: '#7b1fa2', defaultOn: false }
    ]
  },

  POINTS: [
    {
      id: 'kottarakkara-municipality',
      name: 'Kottarakkara Municipality',
      category: 'Civic & Administrative Institution',
      ward: 'Ward 26 - Town Core (LSGD HQ)',
      lat: 8.99803,
      lon: 76.76971,
      symbolColor: '#00897b',
      description: 'Urban Local Body headquarters governing the 30 wards (17.75 km²) of Kottarakkara Municipality, upgraded from Grama Panchayat on 14 January 2015.'
    },
    {
      id: 'kila-etc',
      name: 'Kerala Institute of Local Administration (KILA)',
      category: 'Civic & Socio-Economic Training',
      ward: 'Ward 18 - E.T.C',
      lat: 8.98477,
      lon: 76.76567,
      symbolColor: '#00897b',
      description: 'Regional campus of Kerala Institute of Local Administration (CHRD / ETC) at ETC P.O., Kottarakkara (691531), conducting local governance and capacity-building programmes.'
    },
    {
      id: 'thampuran-museum',
      name: 'Kottarakkara Thampuran Museum',
      category: 'Social & Cultural Heritage',
      ward: 'Town / Chenthara Core',
      lat: 9.00156,
      lon: 76.76999,
      symbolColor: '#d49a2a',
      description: 'Heritage museum dedicated to Kottarakkara Thampuran, originator of Ramanattam (precursor to Kathakali), preserving classical costumes, crowns, and manuscripts.'
    },
    {
      id: 'kathakali-museum',
      name: 'Kathakali Museum',
      category: 'Social & Cultural Heritage',
      ward: 'Town / Chenthara Core',
      lat: 9.00142,
      lon: 76.77014,
      symbolColor: '#d49a2a',
      description: 'Classical Kathakali heritage gallery and museum entrance celebrating Kottarakkara\'s Ramanattam performing arts tradition.'
    },
    {
      id: 'mahaganapathi-temple',
      name: 'Kottarakkara Sree Mahaganapathy Temple',
      category: 'Social & Cultural Heritage',
      ward: 'Town / Padinjattinkara Core',
      lat: 9.00088,
      lon: 76.77008,
      symbolColor: '#d49a2a',
      description: 'Historic Mahadeva and Mahaganapathy shrine renowned across Kerala for Unniyappam offerings and its illuminated temple pond.'
    }
  ],

  LEGENDS: {
    social_civic: [{ color: '#00897b', label: 'Social Resources: Civic & Governance (Municipality, KILA)' }],
    social_cultural: [{ color: '#d49a2a', label: 'Social Resources: Museums & Cultural Heritage' }],
    schools: [{ color: '#0288d1', label: 'Schools (40 features)' }],
    colleges: [{ color: '#7b1fa2', label: 'Colleges & Training Centres (12)' }]
  }
};
