/**
 * UI HELPERS — ikon, toast, bottom sheet, cincin progres, grafik, target fase
 */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const GERAKAN = ['g1', 'g2', 'g3', 'pc'];
const KODE = { g1: 'G1', g2: 'G2', g3: 'G3', pc: 'PC' };
const NAMA_DEFAULT = { g1: 'Gerakan 1', g2: 'Gerakan 2', g3: 'Gerakan 3 · Pinggang', pc: 'Latihan Otot PC' };

/* ---------- Ikon (stroke SVG) ---------- */
const ICON_PATHS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v11h14V10"/>',
  dumbbell: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5.2 6.5-5.2s5.7 1.8 6.5 5.2"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.2 2.3 3.6 5.2"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  next: '<path d="M9 18l6-6-6-6"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  flame: '<path d="M12 2c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1-1.2 2 .9c-.3 1.2-1.3 1.8-2.5 1.6-3-.5-5.3-2.8-5.8-5.8-.2-1.2.4-2.2 1.6-2.5l.9 2z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M16 6l3 3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 3v5h5M4 13a8 8 0 0 0 14.3 4.9L20 16M20 21v-5h-5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>'
};
function icon(name, extra = '') {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICON_PATHS[name] || ''}</svg>`;
}

/* ---------- Toast ---------- */
let _toastT;
function toast(msg, type = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(_toastT);
  _toastT = setTimeout(() => { t.className = 'toast ' + type; }, 2800);
}

/* ---------- Bottom sheet ---------- */
const Sheet = {
  open(html, onMount) {
    const s = $('#sheet');
    $('#sheet-body').innerHTML = html;
    s.hidden = false; s.classList.remove('closing');
    document.body.style.overflow = 'hidden';
    s.onclick = e => { if (e.target.closest('[data-close]')) Sheet.close(); };
    const f = $('#sheet-body').querySelector('input, textarea, button');
    if (onMount) onMount($('#sheet-body'));
    setTimeout(() => f && f.focus && f.tagName !== 'BUTTON' && f.focus(), 350);
  },
  close() {
    const s = $('#sheet');
    if (s.hidden) return;
    s.classList.add('closing');
    document.body.style.overflow = '';
    setTimeout(() => { s.hidden = true; s.classList.remove('closing'); $('#sheet-body').innerHTML = ''; }, 220);
  },
  /** Dialog konfirmasi. Mengembalikan Promise<boolean>. */
  confirm({ title, text, ok = 'Ya, lanjut', danger = false }) {
    return new Promise(resolve => {
      let done = false;
      Sheet.open(`
        <div class="stack">
          <h2 id="sheet-title">${esc(title)}</h2>
          ${text ? `<p class="muted">${esc(text)}</p>` : ''}
          <div class="stack-sm mt-8">
            <button class="btn block ${danger ? 'danger' : ''}" data-ok>${esc(ok)}</button>
            <button class="btn block ghost" data-close>Batal</button>
          </div>
        </div>`, body => {
        body.querySelector('[data-ok]').onclick = () => { done = true; resolve(true); Sheet.close(); };
      });
      const obs = new MutationObserver(() => { if ($('#sheet').hidden) { obs.disconnect(); if (!done) resolve(false); } });
      obs.observe($('#sheet'), { attributes: true, attributeFilter: ['hidden'] });
    });
  }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') Sheet.close(); });

/* ---------- Tombol loading ---------- */
async function withBtn(btn, fn) {
  if (!btn) return fn();
  const html = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';
  try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = html; }
}

/* ---------- Cincin progres ---------- */
function ringSvg(size, stroke, pct, color = '#0D0D0D', track = 'rgba(13,13,13,.18)') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${c.toFixed(2)}" data-off="${off.toFixed(2)}"/>
  </svg>`;
}
/** Animasikan cincin dari 0 ke nilai target setelah render */
function animateRings(root = document) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('circle.bar[data-off]', root).forEach(c => c.setAttribute('stroke-dashoffset', c.dataset.off));
  }));
}

/* ---------- Target fase ---------- */
function targetFor(targetRows, hari, mode) {
  const rows = targetRows || [];
  const h = Math.max(1, Math.min(14, hari || 1));
  const r = rows.find(x => h >= x.hari_dari && h <= x.hari_sampai) || rows[0];
  if (!r) return null;
  const half = mode === 'SEPARUH';
  const rep = n => half ? Math.ceil(n / 2) : n;
  const pmin = half ? Math.ceil(r.pc_min / 2) : r.pc_min, pmax = half ? Math.ceil(r.pc_max / 2) : r.pc_max;
  return {
    fase: r.fase, hari_dari: r.hari_dari, hari_sampai: r.hari_sampai,
    g1: { set: r.g1_set, rep: rep(r.g1_rep) },
    g2: { set: r.g2_set, rep: rep(r.g2_rep) },
    g3: { set: r.g3_set, rep: rep(r.g3_rep), tahan: r.g3_tahan },
    pc: { min: pmin, max: pmax, detik: Math.round((pmin + pmax) / 2 * 60) }
  };
}
function targetText(t, g) {
  if (!t) return '';
  if (g === 'g1') return `${t.g1.set} set × ${t.g1.rep} repetisi`;
  if (g === 'g2') return `${t.g2.set} set × ${t.g2.rep} (kanan + kiri)`;
  if (g === 'g3') return `${t.g3.set} set × ${t.g3.rep} · tahan ${t.g3.tahan} dtk`;
  if (g === 'pc') return `±${t.pc.min === t.pc.max ? t.pc.min : t.pc.min + '–' + t.pc.max} menit · tahan 5–7 dtk`;
  return '';
}

/* ---------- Tanggal ---------- */
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function fmtTgl(s) {
  if (!s) return '-';
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
}
function fmtTglPendek(s) {
  if (!s) return '-';
  const [, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return `${d} ${BULAN[m - 1]}`;
}
function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) + n * 86400000);
  return t.toISOString().slice(0, 10);
}
function relTgl(s, today) {
  if (!s) return 'belum pernah';
  const d = s.slice(0, 10);
  if (d === today) return 'hari ini';
  if (d === addDays(today, -1)) return 'kemarin';
  return fmtTglPendek(d);
}
function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
function waLink(no, text = '') { return `https://wa.me/${String(no).replace(/\D/g, '')}${text ? '?text=' + encodeURIComponent(text) : ''}`; }

/* ---------- Grafik (Chart.js) ---------- */
const Charts = {
  list: [],
  destroyAll() { this.list.forEach(c => { try { c.destroy(); } catch (e) { /* abaikan */ } }); this.list = []; },
  make(canvas, config) {
    if (!window.Chart || !canvas) return null;
    Chart.defaults.color = '#B3B3B3';
    Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
    Chart.defaults.font.size = 12;
    Chart.defaults.borderColor = '#262626';
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = '#F5F5F5';
    Chart.defaults.plugins.tooltip.titleColor = '#0D0D0D';
    Chart.defaults.plugins.tooltip.bodyColor = '#0D0D0D';
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 10;
    Chart.defaults.plugins.tooltip.displayColors = false;
    Chart.defaults.animation.duration = 700;
    const c = new Chart(canvas, config);
    this.list.push(c);
    return c;
  },
  /** Jalankan setelah Chart.js termuat */
  ready(fn) {
    if (window.Chart) return fn();
    let n = 0;
    const t = setInterval(() => { if (window.Chart || ++n > 50) { clearInterval(t); if (window.Chart) fn(); } }, 100);
  }
};
const barOpts = (max, suffix = '') => ({
  responsive: true, maintainAspectRatio: false,
  scales: {
    x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } },
    y: { beginAtZero: true, max, grid: { color: '#222' }, ticks: { callback: v => v + suffix, maxTicksLimit: 5 } }
  },
  plugins: { tooltip: { callbacks: { label: c => c.formattedValue + suffix } } }
});

/* ---------- Konfeti (selesai semua gerakan) ---------- */
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#FFC700', '#FFFFFF', '#22C55E', '#FFD84D'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * .4 + 's';
    p.style.animationDuration = 1.2 + Math.random() * .8 + 's';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* abaikan */ } }

function skeleton(n = 3, h = 72) {
  return `<div class="stack">${Array.from({ length: n }, () => `<div class="sk" style="height:${h}px"></div>`).join('')}</div>`;
}
