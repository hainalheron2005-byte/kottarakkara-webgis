/**
 * Shared Chart.js & CSV Utilities
 */
window.KTRUtils = {
  charts: {},

  createChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === 'undefined') return null;
    if (this.charts[canvasId]) {
      this.charts[canvasId].destroy();
    }
    const instance = new Chart(canvas.getContext('2d'), config);
    this.charts[canvasId] = instance;
    return instance;
  },

  async fetchJson(path) {
    const res = await fetch(encodeURI(path));
    if (!res.ok) throw new Error(`Failed to fetch ${path}: ${res.status}`);
    return res.json();
  },

  async fetchCsv(path) {
    const res = await fetch(encodeURI(path));
    if (!res.ok) throw new Error(`Failed to fetch ${path}: ${res.status}`);
    const text = (await res.text()).replace(/^\uFEFF/, '').trim();
    const lines = text.split(/\r?\n/);
    if (!lines.length) return [];
    const headers = this.parseCsvRow(lines[0]);
    return lines.slice(1).filter(Boolean).map(line => {
      const vals = this.parseCsvRow(line);
      const obj = {};
      headers.forEach((h, i) => {
        obj[h.trim()] = (vals[i] || '').trim();
      });
      return obj;
    });
  },

  parseCsvRow(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else { inQuotes = !inQuotes; }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur); cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  }
};
