/**
 * Point-to-Photograph Registry & Popup Media Builder
 * Connects verified Kottarakkara Municipality photographs in assets/images/
 * to their corresponding GIS point features and user-contributed map points.
 */
window.KTRPointImages = {
  POINT_IMAGE_MAP: {
    'thampuran-museum': {
      image: 'assets/images/thampuran-museum.jpg',
      caption: 'Kottarakkara Thampuran Museum'
    },
    'kathakali-museum': {
      image: 'assets/images/kathakali-museum.jpeg',
      caption: 'Kathakali Museum'
    },
    'kottarakkara-municipality': {
      image: 'assets/images/municipality.jpeg',
      caption: 'Kottarakkara Municipality'
    },
    'kila-etc': {
      image: 'assets/images/kila.jpeg',
      caption: 'Kerala Institute of Local Administration (KILA)'
    },
    'overture_08338736-30dd-428b-a034-d6964a883958': {
      image: 'assets/images/kila.jpeg',
      caption: 'Kerala Institute of Local Administration (KILA)'
    },
    'mahaganapathi-temple': {
      image: 'assets/images/ganapathi-temple.jpeg',
      caption: 'Kottarakkara Sree Mahaganapathy Temple'
    },
    'railway-station': {
      image: 'assets/images/railway-station.jpeg',
      caption: 'Kottarakkara Railway Station (KKZ)'
    }
  },

  resolvePointImage(pointId, explicitImage = '') {
    const direct = String(explicitImage || '').trim();
    if (direct) return direct;
    const key = String(pointId || '').trim();
    return (key && this.POINT_IMAGE_MAP[key]?.image) || '';
  },

  buildPointPopupHtml({
    pointId = '',
    title,
    category,
    badgeColor = '#145345',
    description = '',
    details = [],
    lat = null,
    lon = null,
    image = '',
    extraHtml = ''
  }) {
    const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);

    const placeholderSvg = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
    const cleanImg = this.resolvePointImage(pointId, image);
    const imgSrc = cleanImg.startsWith('data:image/') ? cleanImg : encodeURI(cleanImg);

    const placeholderHtml = `
      <div class="map-point-placeholder" style="${cleanImg ? 'display:none;' : 'display:flex;'}">
        ${placeholderSvg}
        <span>No photograph available for this point</span>
      </div>`;

    const mediaHtml = cleanImg
      ? `<div class="map-point-photo-wrap">
           <img src="${esc(imgSrc)}" alt="${esc(title)}" class="map-point-photo" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" />
           ${placeholderHtml}
         </div>`
      : `<div class="map-point-photo-wrap">${placeholderHtml}</div>`;

    const detailsHtml = (details || [])
      .filter(d => d && d.value)
      .map(d => `<div class="map-point-detail"><strong>${esc(d.label)}:</strong> ${esc(d.value)}</div>`)
      .join('');

    const coordLine = (Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)))
      ? `<div class="map-point-detail"><strong>Coordinates:</strong> ${Number(lat).toFixed(5)}°N, ${Number(lon).toFixed(5)}°E</div>`
      : '';

    return `
      <div class="map-point-popup">
        ${mediaHtml}
        <div class="map-point-body">
          <span class="map-point-badge" style="background:${esc(badgeColor)};">${esc(category || 'GIS Point')}</span>
          <h4 class="map-point-title">${esc(title)}</h4>
          ${description ? `<p class="map-point-desc">${esc(description)}</p>` : ''}
          <div class="map-point-details">
            ${detailsHtml}
            ${coordLine}
          </div>
          ${extraHtml || ''}
        </div>
      </div>
    `;
  },

  compressImageFile(file, maxDim = 760, maxChars = 220000) {
    return new Promise((resolve, reject) => {
      if (!file) { resolve(''); return; }
      if (!file.type || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file (JPEG, PNG, or WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected photograph.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          let quality = 0.78;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > maxChars && quality > 0.35) {
            quality -= 0.12;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          if (dataUrl.length > maxChars) {
            reject(new Error('Photograph is too large after compression. Please choose a smaller image.'));
            return;
          }
          resolve(dataUrl);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }
};
