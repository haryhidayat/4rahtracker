/**
 * API & PENYIMPANAN LOKAL
 * Semua permintaan ke GAS lewat POST text/plain (menghindari CORS preflight).
 */
const Store = {
  get(k, def = null) {
    try { const v = localStorage.getItem('4rah_' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
  },
  set(k, v) { try { localStorage.setItem('4rah_' + k, JSON.stringify(v)); } catch (e) { /* abaikan */ } },
  del(k) { try { localStorage.removeItem('4rah_' + k); } catch (e) { /* abaikan */ } },
  clearAll() {
    try { Object.keys(localStorage).filter(k => k.indexOf('4rah_') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { /* abaikan */ }
  }
};

let _pending = 0;
function busy(on) {
  _pending += on ? 1 : -1;
  if (_pending < 0) _pending = 0;
  document.getElementById('topbar').classList.toggle('on', _pending > 0);
}

/**
 * Panggil aksi backend.
 * @returns {Promise<object>} hasil {success, ...}. Tidak pernah throw.
 */
async function api(action, data = {}, opts = {}) {
  if (!opts.silent) busy(true);
  try {
    const res = await fetch(CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, data, token: Store.get('token') })
    });
    const out = await res.json();
    if (!out.success && out.code === 'AUTH') {
      App.logout(out.message);
    }
    return out;
  } catch (err) {
    return { success: false, offline: true, message: navigator.onLine ? 'Gagal terhubung ke server. Coba lagi.' : 'Anda sedang offline.' };
  } finally {
    if (!opts.silent) busy(false);
  }
}
