/**
 * APP — state, router (hash), navigasi, halaman masuk/daftar/menunggu
 */
const App = {
  S: { token: null, user: null, boot: null },
  _hist: [],
  routes: [],

  init() {
    this.S.token = Store.get('token');
    this.S.user = Store.get('user');
    if (this.S.user) this.S.boot = Store.get('boot_' + this.S.user.user_id);

    this.route('/masuk', () => this.viewMasuk(), { publik: true });
    this.route('/daftar', () => this.viewDaftar(), { publik: true });
    this.route('/menunggu', () => this.viewMenunggu(), { menunggu: true });
    Peserta.routes(this);
    Admin.routes(this);

    window.addEventListener('hashchange', () => this.render());
    window.addEventListener('online', () => toast('Kembali online', 'ok'));
    window.addEventListener('offline', () => toast('Anda sedang offline', 'err'));
    this.render();
  },

  route(pattern, fn, opt = {}) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    this.routes.push({ re, keys, fn, opt, pattern });
  },

  go(path, replace = false) {
    const h = '#' + path;
    if (replace) { history.replaceState(null, '', h); this.render(); }
    else if (location.hash === h) this.render();
    else location.hash = h;
  },

  home() {
    const u = this.S.user;
    if (!u || !this.S.token) return '/masuk';
    if (u.status !== 'AKTIF') return '/menunggu';
    return u.role === 'ADMIN' ? '/admin' : '/beranda';
  },

  async render() {
    const path = (location.hash || '').replace(/^#/, '') || this.home();
    let match = null, params = {};
    for (const r of this.routes) {
      const m = path.match(r.re);
      if (m) { match = r; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); break; }
    }
    if (!match) return this.go(this.home(), true);

    const u = this.S.user, logged = !!(u && this.S.token);
    const o = match.opt;
    if (o.publik && logged) return this.go(this.home(), true);
    if (!o.publik && !logged) return this.go('/masuk', true);
    if (logged && !o.publik) {
      if (u.status !== 'AKTIF' && !o.menunggu) return this.go('/menunggu', true);
      if (u.status === 'AKTIF' && o.menunggu) return this.go(this.home(), true);
      if (o.admin && u.role !== 'ADMIN') return this.go(this.home(), true);
      if (o.peserta && u.role === 'ADMIN') return this.go(this.home(), true);
    }

    // arah animasi: maju / mundur
    const prev = this._hist[this._hist.length - 2];
    let back = false;
    if (prev === path) { this._hist.pop(); back = true; } else if (this._hist[this._hist.length - 1] !== path) this._hist.push(path);
    if (this._hist.length > 30) this._hist.shift();
    this._back = back;

    Charts.destroyAll();
    Timer.stopAll();
    Sheet.close();
    this.current = path;
    this.renderNav(o);
    await match.fn(params);
  },

  /** Pasang HTML halaman dengan animasi masuk. */
  mount(html, { wide = false, nav = true, anim = 'slide' } = {}) {
    const v = $('#view');
    v.className = 'view' + (wide ? ' wide' : '') + (nav ? '' : ' no-nav');
    v.innerHTML = `<div class="page ${anim === 'fade' ? 'fade' : (this._back ? 'back' : '')}">${html}</div>`;
    window.scrollTo({ top: 0 });
    animateRings(v);
    return v.firstElementChild;
  },

  renderNav(o) {
    const nav = $('#nav'), app = $('#app');
    const u = this.S.user;
    const show = u && this.S.token && u.status === 'AKTIF' && !o.publik && !o.menunggu && !o.noNav;
    nav.hidden = !show;
    app.classList.toggle('has-nav', !!show);
    if (!show) return;
    const items = u.role === 'ADMIN'
      ? [['/admin', 'chart', 'Dasbor'], ['/admin/pendaftar', 'inbox', 'Pendaftar'], ['/admin/peserta', 'users', 'Peserta'], ['/admin/pengaturan', 'gear', 'Pengaturan']]
      : [['/beranda', 'home', 'Beranda'], ['/latihan', 'dumbbell', 'Latihan'], ['/riwayat', 'chart', 'Riwayat'], ['/profil', 'user', 'Profil']];
    const cur = this.current;
    const isOn = p => cur === p || (p !== '/admin' && cur.indexOf(p + '/') === 0) || (p === '/latihan' && cur.indexOf('/gerakan/') === 0);
    const badge = this.S.pendingCount ? `<span class="badge">${this.S.pendingCount}</span>` : '';
    nav.style.setProperty('--n', items.length);
    nav.innerHTML = `<div class="brand"><span>4RAH</span> TRACKER</div>` + items.map(([p, ic, l]) =>
      `<a href="#${p}" class="${isOn(p) ? 'on' : ''}" ${isOn(p) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${l}</span>${p === '/admin/pendaftar' ? badge : ''}</a>`).join('');
  },

  setSession(token, user) {
    this.S.token = token; this.S.user = user;
    Store.set('token', token); Store.set('user', user);
  },
  setUser(user) { this.S.user = user; Store.set('user', user); },

  logout(msg) {
    const had = !!this.S.token;
    Store.clearAll();
    this.S = { token: null, user: null, boot: null };
    Admin.reset();
    this._hist = [];
    if (had && msg) toast(msg, 'err');
    this.go('/masuk', true);
  },

  /** Ambil data awal peserta. Pakai cache dulu agar tampil instan. */
  async loadBoot(force = false) {
    if (this.S.boot && !force) return this.S.boot;
    const r = await api('bootstrap');
    if (r.success) {
      this.S.boot = r;
      this.setUser(r.user);
      Store.set('boot_' + r.user.user_id, r);
      return r;
    }
    if (!this.S.boot) toast(r.message || 'Gagal memuat data', 'err');
    return this.S.boot;
  },
  saveBoot() { if (this.S.boot && this.S.user) Store.set('boot_' + this.S.user.user_id, this.S.boot); },

  /* ======================= HALAMAN AUTH ======================= */
  viewMasuk() {
    const el = this.mount(`
      <div class="auth">
        <div class="rise" style="--i:0">
          <div class="stripe"></div>
          <div class="logo"><span>4RAH</span><br>TRACKER</div>
          <p class="tag">Program Strong Tanpa Obat · Latihan 14 Hari</p>
        </div>
        <form id="f-masuk" class="stack rise" style="--i:1" novalidate>
          <div class="field">
            <label for="wa">Nomor WhatsApp</label>
            <input id="wa" class="input" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" required>
          </div>
          <div class="field">
            <label for="pw">Sandi</label>
            <input id="pw" class="input" type="password" autocomplete="current-password" placeholder="Sandi awal: 1234" required>
          </div>
          <div class="err" id="err" role="alert"></div>
          <button class="btn block" type="submit">Masuk ${icon('next')}</button>
        </form>
        <div class="stack-sm center rise" style="--i:2">
          <p class="muted small">Belum punya akun? <a href="#/daftar">Daftar sekarang</a></p>
          <button class="link-btn small" id="lupa" type="button">Lupa sandi?</button>
        </div>
      </div>`, { nav: false, anim: 'fade' });

    $('#lupa', el).onclick = () => {
      const wa = CONFIG.WA_ADMIN;
      Sheet.open(`<div class="stack">
        <h2 id="sheet-title">Lupa sandi?</h2>
        <p class="muted">Hubungi admin 4Rah untuk mereset sandi. Setelah direset, sandi Anda kembali menjadi <b class="yellow">1234</b>.</p>
        ${wa ? `<a class="btn block" href="${waLink(wa, 'Assalamualaikum admin, saya lupa sandi 4Rah Tracker. Nomor WA saya: ')}" target="_blank" rel="noopener">${icon('wa')} Chat admin</a>` : ''}
        <button class="btn block ghost" data-close>Tutup</button></div>`);
    };

    $('#f-masuk', el).onsubmit = async e => {
      e.preventDefault();
      const btn = e.submitter || $('button[type=submit]', el);
      const no_wa = $('#wa', el).value.trim(), password = $('#pw', el).value;
      $('#err', el).textContent = '';
      if (!no_wa || !password) { $('#err', el).textContent = 'Isi nomor WA dan sandi.'; return; }
      const r = await withBtn(btn, () => api('login', { no_wa, password }));
      if (!r.success) { $('#err', el).textContent = r.message; vibrate(80); return; }
      this.setSession(r.token, r.user);
      this.S.boot = Store.get('boot_' + r.user.user_id);
      toast('Selamat datang, ' + r.user.nama.split(' ')[0] + '!', 'ok');
      this.go(this.home(), true);
    };
  },

  viewDaftar() {
    const el = this.mount(`
      <div class="head rise" style="--i:0">
        <a class="icon-btn" href="#/masuk" aria-label="Kembali">${icon('back')}</a>
        <div><div class="eyebrow">Buat akun</div><h1>Daftar Peserta</h1></div>
      </div>
      <form id="f-daftar" class="stack rise" style="--i:1" novalidate>
        <div class="field"><label for="nama">Nama lengkap</label><input id="nama" class="input" autocomplete="name" required maxlength="80"></div>
        <div class="field"><label for="wa">Nomor WhatsApp</label><input id="wa" class="input" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" required><span class="help">Nomor ini dipakai untuk masuk.</span></div>
        <div class="field"><label for="email">Email</label><input id="email" class="input" type="email" inputmode="email" autocomplete="email" required></div>
        <div class="grid-2">
          <div class="field"><label for="usia">Usia</label><input id="usia" class="input" type="number" inputmode="numeric" min="18" max="99" required></div>
          <div class="field"><label for="kota">Kota</label><input id="kota" class="input" autocomplete="address-level2" required maxlength="60"></div>
        </div>
        <div class="note">${icon('info')}<span>Setelah daftar, akun perlu disetujui admin. Sandi awal Anda <b class="yellow">1234</b> — bisa diganti di Profil.</span></div>
        <div class="err" id="err" role="alert"></div>
        <button class="btn block" type="submit">Kirim Pendaftaran</button>
      </form>`, { nav: false });

    $('#f-daftar', el).onsubmit = async e => {
      e.preventDefault();
      const d = { nama: $('#nama', el).value.trim(), no_wa: $('#wa', el).value.trim(), email: $('#email', el).value.trim(), usia: $('#usia', el).value, kota: $('#kota', el).value.trim() };
      const err = $('#err', el);
      if (!d.nama || !d.no_wa || !d.email || !d.usia || !d.kota) { err.textContent = 'Semua kolom wajib diisi.'; return; }
      err.textContent = '';
      const r = await withBtn(e.submitter, () => api('register', d));
      if (!r.success) { err.textContent = r.message; vibrate(80); return; }
      this.mount(`
        <div class="auth center">
          <div class="rise" style="--i:0;display:flex;justify-content:center"><div class="avatar" style="width:84px;height:84px;border-radius:24px;background:var(--yellow);color:#0D0D0D">${icon('check', 'style="width:44px;height:44px"')}</div></div>
          <div class="stack-sm rise" style="--i:1"><h1>Pendaftaran Terkirim</h1><p class="muted">${esc(r.message)}</p></div>
          <a class="btn block rise" style="--i:2" href="#/masuk">Ke halaman masuk</a>
        </div>`, { nav: false, anim: 'fade' });
    };
  },

  viewMenunggu() {
    const u = this.S.user;
    const ditolak = u.status === 'DITOLAK' || u.status === 'NONAKTIF';
    const el = this.mount(`
      <div class="auth center">
        <div class="rise" style="--i:0;display:flex;justify-content:center">
          <div class="avatar" style="width:84px;height:84px;border-radius:24px">${icon(ditolak ? 'alert' : 'timer', 'style="width:42px;height:42px"')}</div>
        </div>
        <div class="stack-sm rise" style="--i:1">
          <h1>${ditolak ? 'Akun Tidak Aktif' : 'Menunggu Persetujuan'}</h1>
          <p class="muted">${ditolak ? 'Akun Anda belum bisa dipakai. Silakan hubungi admin 4Rah.' : `Halo ${esc(u.nama.split(' ')[0])}, pendaftaran Anda sedang dicek admin. Setelah disetujui, Anda bisa langsung mulai program 14 hari.`}</p>
        </div>
        <div class="stack-sm rise" style="--i:2">
          <button class="btn block" id="cek">${icon('refresh')} Cek status</button>
          ${CONFIG.WA_ADMIN ? `<a class="btn block ghost" href="${waLink(CONFIG.WA_ADMIN, 'Assalamualaikum admin, saya sudah daftar 4Rah Tracker atas nama ' + u.nama)}" target="_blank" rel="noopener">${icon('wa')} Chat admin</a>` : ''}
          <button class="link-btn" id="out">Keluar</button>
        </div>
      </div>`, { nav: false, anim: 'fade' });
    $('#out', el).onclick = () => this.logout();
    $('#cek', el).onclick = async e => {
      const r = await withBtn(e.currentTarget, () => api('me'));
      if (!r.success) return toast(r.message, 'err');
      this.setUser(r.user);
      if (r.user.status === 'AKTIF') { toast('Akun Anda sudah aktif!', 'ok'); confetti(); this.go(this.home(), true); }
      else toast('Masih menunggu persetujuan admin.');
    };
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
