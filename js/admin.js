/**
 * ADMIN — dasbor, pendaftar (ACC), daftar & detail peserta, pengaturan
 */
const Admin = (() => {
  const A = { users: Store.get('adm_users'), dash: Store.get('adm_dash'), q: '', filter: 'SEMUA', limit: 25 };

  function setPending(n) {
    App.S.pendingCount = n;
    const a = document.querySelector('#nav a[href="#/admin/pendaftar"]');
    if (a) { const b = a.querySelector('.badge'); if (b) b.remove(); if (n) a.insertAdjacentHTML('beforeend', `<span class="badge">${n}</span>`); }
  }

  async function loadUsers(force) {
    if (A.users && !force) return A.users;
    const r = await api('adminUsers', {}, { silent: !!A.users });
    if (r.success) { A.users = r.users; Store.set('adm_users', r.users); setPending(r.users.filter(u => u.status === 'MENUNGGU').length); }
    else toast(r.message, 'err');
    return A.users;
  }

  const TAHAP = {
    BERJALAN: ['Berjalan', 'y'], TERTINGGAL: ['Tertinggal', 'bad'], SELESAI: ['Selesai 14 hari', 'ok'], BELUM_MULAI: ['Belum mulai', 'mute']
  };
  const STATUS = { MENUNGGU: ['Menunggu ACC', 'warn'], AKTIF: ['Aktif', 'ok'], DITOLAK: ['Ditolak', 'bad'], NONAKTIF: ['Nonaktif', 'mute'] };
  const pill = ([t, c]) => `<span class="pill ${c}">${t}</span>`;

  /* ======================= DASBOR ======================= */
  async function dashboard() {
    const draw = d => {
      const k = d.kartu;
      setPending(k.menunggu);
      const el = App.mount(`
        <div class="row-between head rise" style="--i:0">
          <div><div class="eyebrow">Admin</div><h1>Dasbor</h1></div>
          <button class="icon-btn" id="rf" aria-label="Segarkan">${icon('refresh')}</button>
        </div>
        <div class="stack">
          <div class="stats rise" style="--i:1">
            <div class="card stat"><span class="num">${k.total}</span><span class="lbl">Total peserta</span></div>
            <div class="card yellow stat"><span class="num">${k.aktif}</span><span class="lbl">Sedang berjalan</span></div>
            <a class="card stat" href="#/admin/pendaftar" style="text-decoration:none;color:inherit"><span class="num yellow">${k.menunggu}</span><span class="lbl">Menunggu ACC ›</span></a>
            <div class="card stat"><span class="num" style="color:var(--ok)">${k.kepatuhan}%</span><span class="lbl">Rata-rata kepatuhan</span></div>
            <div class="card stat"><span class="num">${k.selesaiBulanIni}</span><span class="lbl">Tuntas bulan ini</span></div>
          </div>
          <div class="grid-dash">
            <div class="card rise" style="--i:2"><div class="card-title">Kepatuhan harian · 14 hari</div><div class="chart-box tall mt-16"><canvas id="cTren" role="img" aria-label="Grafik tren kepatuhan harian"></canvas></div></div>
            <div class="card rise" style="--i:3"><div class="card-title">Gerakan paling sering terlewat</div><div class="chart-box mt-16"><canvas id="cMiss" role="img" aria-label="Grafik gerakan terlewat"></canvas></div><p class="tiny faint mt-8">Persentase hari terlewat, 30 hari terakhir.</p></div>
            <div class="card rise" style="--i:4"><div class="card-title">Corong penyelesaian</div><div class="chart-box mt-16"><canvas id="cFun" role="img" aria-label="Grafik corong penyelesaian"></canvas></div><p class="tiny faint mt-8">*Tuntas = periode selesai dengan ≥10 hari lengkap.</p></div>
            <div class="card rise" style="--i:5"><div class="card-title">Pendaftar baru per minggu</div><div class="chart-box mt-16"><canvas id="cWeek" role="img" aria-label="Grafik pendaftar per minggu"></canvas></div></div>
          </div>
        </div>`, { wide: true, anim: 'fade' });
      $('#rf', el).onclick = async e => { const r = await withBtn(e.currentTarget, () => api('adminDashboard')); if (r.success) { A.dash = r; Store.set('adm_dash', r); App._back = false; draw(r); } };
      Charts.ready(() => {
        Charts.make($('#cTren'), {
          type: 'line',
          data: { labels: d.tren.map(t => fmtTglPendek(t.tanggal)), datasets: [{ data: d.tren.map(t => t.persen), borderColor: '#FFC700', backgroundColor: 'rgba(255,199,0,.12)', fill: true, tension: .35, pointRadius: 3, pointBackgroundColor: '#FFC700', spanGaps: true }] },
          options: barOpts(100, '%')
        });
        Charts.make($('#cMiss'), {
          type: 'bar',
          data: { labels: d.terlewat.map(t => KODE[t.gerakan]), datasets: [{ data: d.terlewat.map(t => t.persen), backgroundColor: '#FFC700', borderRadius: 6, maxBarThickness: 26 }] },
          options: Object.assign(barOpts(100, '%'), { indexAxis: 'y', scales: { x: { beginAtZero: true, max: 100, grid: { color: '#222' }, ticks: { callback: v => v + '%' } }, y: { grid: { display: false } } } })
        });
        Charts.make($('#cFun'), {
          type: 'bar',
          data: { labels: d.corong.map(c => c.label), datasets: [{ data: d.corong.map(c => c.jumlah), backgroundColor: ['#FFC700', '#E0AF00', '#B38C00', '#22C55E'], borderRadius: 6, maxBarThickness: 44 }] },
          options: barOpts()
        });
        Charts.make($('#cWeek'), {
          type: 'bar',
          data: { labels: d.mingguan.map(w => w.label.split('-').reverse().join('/')), datasets: [{ data: d.mingguan.map(w => w.jumlah), backgroundColor: '#5C4A00', hoverBackgroundColor: '#FFC700', borderRadius: 6, maxBarThickness: 28 }] },
          options: barOpts()
        });
      });
    };

    const path = App.current;
    if (A.dash) draw(A.dash);
    else App.mount(`<div class="stack"><div class="sk" style="height:56px"></div><div class="stats">${'<div class="sk" style="height:86px"></div>'.repeat(4)}</div><div class="sk" style="height:300px"></div></div>`, { wide: true, anim: 'fade' });
    const r = await api('adminDashboard', {}, { silent: !!A.dash });
    if (!r.success) return toast(r.message, 'err');
    const changed = JSON.stringify(r) !== JSON.stringify(A.dash);
    A.dash = r; Store.set('adm_dash', r);
    if (App.current === path && changed) { App._back = false; draw(r); }
  }

  /* ======================= PENDAFTAR ======================= */
  async function pendaftar() {
    const path = App.current;
    const draw = () => {
      const list = (A.users || []).filter(u => u.status === 'MENUNGGU');
      const el = App.mount(`
        <div class="head rise" style="--i:0"><div><div class="eyebrow">${list.length} menunggu</div><h1>Pendaftar</h1></div></div>
        ${list.length ? `
        <div class="row-between rise" style="--i:1;margin-bottom:12px">
          <label class="row small" style="font-weight:600;white-space:nowrap"><input type="checkbox" class="cbx" id="all"> Pilih semua</label>
          <div class="row"><button class="btn sm ghost" id="tolakSel" disabled>Tolak</button><button class="btn sm ok" id="accSel" disabled>ACC</button></div>
        </div>
        <div class="stack-sm">${list.map((u, i) => `
          <div class="pending-card rise" style="--i:${Math.min(i + 2, 10)}" data-id="${esc(u.user_id)}">
            <div class="row">
              <input type="checkbox" class="cbx sel" aria-label="Pilih ${esc(u.nama)}" value="${esc(u.user_id)}">
              <div class="avatar">${esc(initials(u.nama))}</div>
              <div class="grow"><div style="font-weight:700">${esc(u.nama)}</div><div class="tiny muted">${esc(u.usia)} th · ${esc(u.kota)} · daftar ${fmtTglPendek(u.tgl_daftar)}</div></div>
              <a class="icon-btn" href="${waLink(u.no_wa)}" target="_blank" rel="noopener" aria-label="Chat WA ${esc(u.nama)}">${icon('wa')}</a>
            </div>
            <div class="tiny muted">+${esc(u.no_wa)} · ${esc(u.email)}</div>
            <div class="grid-2"><button class="btn sm ghost" data-act="DITOLAK">Tolak</button><button class="btn sm ok" data-act="AKTIF">${icon('check')} ACC</button></div>
          </div>`).join('')}</div>`
        : `<div class="empty rise">${icon('inbox')}<p>Tidak ada pendaftar yang menunggu.</p></div>`}`);

      const sel = () => $$('.sel:checked', el).map(c => c.value);
      const upd = () => { const n = sel().length; const a = $('#accSel', el), t = $('#tolakSel', el); if (a) { a.disabled = t.disabled = !n; a.textContent = n ? `ACC ${n}` : 'ACC'; } };
      $$('.sel', el).forEach(c => c.onchange = upd);
      const all = $('#all', el); if (all) all.onchange = () => { $$('.sel', el).forEach(c => c.checked = all.checked); upd(); };

      const act = async (ids, status, btn) => {
        if (status === 'DITOLAK' && !(await Sheet.confirm({ title: `Tolak ${ids.length} pendaftar?`, text: 'Mereka tidak bisa masuk ke aplikasi.', ok: 'Tolak', danger: true }))) return;
        const r = await withBtn(btn, () => api('adminSetStatus', { ids, status }));
        if (!r.success) return toast(r.message, 'err');
        A.users.forEach(u => { if (ids.indexOf(u.user_id) >= 0) u.status = status; });
        Store.set('adm_users', A.users); A.dash = null;
        toast(status === 'AKTIF' ? `${ids.length} peserta di-ACC` : `${ids.length} pendaftar ditolak`, 'ok');
        if (status === 'AKTIF') vibrate(40);
        App._back = false; draw();
      };
      $$('[data-act]', el).forEach(b => b.onclick = () => act([b.closest('[data-id]').dataset.id], b.dataset.act, b));
      if ($('#accSel', el)) {
        $('#accSel', el).onclick = e => act(sel(), 'AKTIF', e.currentTarget);
        $('#tolakSel', el).onclick = e => act(sel(), 'DITOLAK', e.currentTarget);
      }
    };
    if (A.users) draw(); else App.mount(`<div class="sk" style="height:56px;margin-bottom:16px"></div>${skeleton(4, 130)}`, { anim: 'fade' });
    const before = JSON.stringify(A.users);
    await loadUsers(true);
    if (App.current === path && JSON.stringify(A.users) !== before) { App._back = false; draw(); }
  }

  /* ======================= DAFTAR PESERTA ======================= */
  const FILTERS = [['SEMUA', 'Semua'], ['BERJALAN', 'Berjalan'], ['TERTINGGAL', 'Tertinggal'], ['SELESAI', 'Selesai'], ['BELUM_MULAI', 'Belum mulai'], ['NONAKTIF', 'Nonaktif'], ['DITOLAK', 'Ditolak']];

  function filtered() {
    const q = A.q.toLowerCase();
    return (A.users || []).filter(u => u.status !== 'MENUNGGU').filter(u => {
      if (A.filter === 'NONAKTIF' || A.filter === 'DITOLAK') { if (u.status !== A.filter) return false; }
      else if (A.filter !== 'SEMUA') { if (u.status !== 'AKTIF' || u.tahap !== A.filter) return false; }
      if (!q) return true;
      return (u.nama + ' ' + u.no_wa + ' ' + u.kota + ' ' + u.email).toLowerCase().indexOf(q) >= 0;
    });
  }

  async function peserta() {
    const path = App.current;
    const draw = () => {
      const el = App.mount(`
        <div class="row-between head rise" style="--i:0">
          <div><div class="eyebrow">${(A.users || []).filter(u => u.status !== 'MENUNGGU').length} terdaftar</div><h1>Peserta</h1></div>
          <button class="icon-btn" id="csv" aria-label="Unduh CSV">${icon('download')}</button>
        </div>
        <div class="stack">
          <div class="search rise" style="--i:1">${icon('search')}<input class="input" id="q" type="search" placeholder="Cari nama, WA, kota…" value="${esc(A.q)}" aria-label="Cari peserta"></div>
          <div class="chips rise" style="--i:2" id="flt">${FILTERS.map(([k, l]) => `<button data-f="${k}" class="${A.filter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <div class="stack-sm" id="list"></div>
        </div>`, { wide: true });
      const list = $('#list', el);
      const paint = () => {
        const rows = filtered(), show = rows.slice(0, A.limit);
        list.innerHTML = rows.length ? show.map((u, i) => {
          const st = u.status !== 'AKTIF' ? pill(STATUS[u.status]) : pill(TAHAP[u.tahap] || TAHAP.BELUM_MULAI);
          return `<a class="person rise" style="--i:${Math.min(i, 8)}" href="#/admin/peserta/${esc(u.user_id)}">
            <div class="avatar">${esc(initials(u.nama))}</div>
            <div class="grow">
              <div class="row-between"><span class="nm">${esc(u.nama)}</span>${st}</div>
              <div class="meta">${u.periode_ke ? `P${u.periode_ke} · Hari ${u.hari_ke}/14 · ${u.kepatuhan}% · streak ${u.streak}` : esc(u.kota)} · aktif ${relTgl(u.terakhir, Peserta.today())}</div>
              ${u.periode_ke ? `<div class="mini-bar"><i style="width:${u.kepatuhan}%"></i></div>` : ''}
            </div></a>`;
        }).join('') + (rows.length > A.limit ? `<button class="btn ghost block" id="more">Muat lagi (${rows.length - A.limit})</button>` : '')
          : `<div class="empty">${icon('users')}<p>Tidak ada peserta yang cocok.</p></div>`;
        const m = $('#more', list); if (m) m.onclick = () => { A.limit += 25; paint(); };
      };
      let tq;
      $('#q', el).oninput = e => { clearTimeout(tq); tq = setTimeout(() => { A.q = e.target.value.trim(); A.limit = 25; paint(); }, 180); };
      $$('#flt button', el).forEach(b => b.onclick = () => { A.filter = b.dataset.f; A.limit = 25; $$('#flt button', el).forEach(x => x.classList.toggle('on', x === b)); paint(); });
      $('#csv', el).onclick = () => exportCsv(filtered());
      paint();
    };
    if (A.users) draw(); else App.mount(`<div class="sk" style="height:56px;margin-bottom:16px"></div>${skeleton(6, 76)}`, { anim: 'fade', wide: true });
    const before = JSON.stringify(A.users);
    await loadUsers(true);
    if (App.current === path && JSON.stringify(A.users) !== before && !document.activeElement.matches('input')) { App._back = false; draw(); }
  }

  function exportCsv(rows) {
    const cols = ['nama', 'no_wa', 'email', 'usia', 'kota', 'status', 'tahap', 'periode_ke', 'hari_ke', 'kepatuhan', 'streak', 'terakhir', 'tgl_daftar'];
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const csv = '﻿' + [cols.join(',')].concat(rows.map(r => cols.map(c => q(r[c])).join(','))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'peserta-4rah-' + Peserta.today() + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    toast(rows.length + ' baris diunduh', 'ok');
  }

  /* ======================= DETAIL PESERTA ======================= */
  async function detail({ id }, pid) {
    const path = App.current;
    if (!pid) App.mount(`<div class="sk" style="height:56px;margin-bottom:16px"></div><div class="sk" style="height:120px;margin-bottom:14px"></div>${skeleton(2, 220)}`, { anim: 'fade', wide: true });
    const r = await api('adminUserDetail', { user_id: id, periode_id: pid });
    if (App.current !== path) return;
    if (!r.success) { toast(r.message, 'err'); return App.go('/admin/peserta', true); }
    const u = r.user;
    const tgl = Peserta.today();
    const statusAct = u.status === 'AKTIF' ? ['NONAKTIF', 'Nonaktifkan'] : ['AKTIF', u.status === 'MENUNGGU' ? 'ACC peserta' : 'Aktifkan'];
    const el = App.mount(`
      <div class="head rise" style="--i:0">
        <a class="icon-btn" href="#/admin/peserta" aria-label="Kembali">${icon('back')}</a>
        <div class="grow"><div class="eyebrow">Detail peserta</div><h1 style="font-size:28px">${esc(u.nama)}</h1></div>
      </div>
      <div class="stack">
        <div class="card rise" style="--i:1">
          <div class="row-between wrap">
            <div class="row"><div class="avatar" style="width:52px;height:52px">${esc(initials(u.nama))}</div>
              <div><div class="small">+${esc(u.no_wa)} · ${esc(u.email)}</div><div class="tiny muted">${esc(u.usia)} th · ${esc(u.kota)} · daftar ${fmtTgl(u.tgl_daftar)}</div></div></div>
            <div class="row">${pill(STATUS[u.status])}<span class="pill mute">${u.mode_target === 'SEPARUH' ? 'Target separuh' : 'Target standar'}</span>${u.sandi_default ? '<span class="pill warn">sandi 1234</span>' : ''}</div>
          </div>
          <div class="row wrap mt-16">
            <a class="btn sm ghost" href="${waLink(u.no_wa, 'Assalamualaikum ' + u.nama.split(' ')[0] + ', ')}" target="_blank" rel="noopener">${icon('wa')} Chat WA</a>
            <button class="btn sm ghost" id="edit">${icon('edit')} Edit</button>
            <button class="btn sm ghost" id="reset">${icon('key')} Reset sandi</button>
            <button class="btn sm ${statusAct[0] === 'AKTIF' ? 'ok' : 'ghost'}" id="st">${statusAct[1]}</button>
            <button class="btn sm danger" id="del">${icon('trash')} Hapus</button>
          </div>
        </div>
        <div id="riw">${r.periode ? Peserta.riwayatHtml(r.periodeList, r, r.periode.periode_id, tgl, { noHead: true }) : `<div class="empty card">${icon('calendar')}<p>Peserta ini belum memulai program.</p></div>`}</div>
      </div>`, { wide: true, anim: pid ? 'fade' : 'slide' });

    if (r.periode) {
      Peserta.bindRiwayat($('#riw', el), r, tgl);
      $$('#perChips button', el).forEach(b => b.onclick = () => detail({ id }, b.dataset.p));
    }
    const refreshUser = nu => { const i = (A.users || []).findIndex(x => x.user_id === nu.user_id); if (i >= 0) Object.assign(A.users[i], nu); A.dash = null; };

    $('#st', el).onclick = async e => {
      const [s] = statusAct;
      if (s === 'NONAKTIF' && !(await Sheet.confirm({ title: 'Nonaktifkan peserta?', text: 'Peserta tidak bisa masuk sampai diaktifkan lagi.', ok: 'Nonaktifkan', danger: true }))) return;
      const x = await withBtn(e.currentTarget, () => api('adminSetStatus', { ids: [id], status: s }));
      if (!x.success) return toast(x.message, 'err');
      refreshUser({ user_id: id, status: s }); toast(x.message, 'ok'); App._back = false; detail({ id }, r.periode && r.periode.periode_id);
    };
    $('#reset', el).onclick = async e => {
      if (!(await Sheet.confirm({ title: 'Reset sandi?', text: `Sandi ${u.nama} akan kembali menjadi 1234.`, ok: 'Reset sandi' }))) return;
      const x = await api('adminResetSandi', { user_id: id });
      toast(x.message, x.success ? 'ok' : 'err');
      if (x.success) { App._back = false; detail({ id }, r.periode && r.periode.periode_id); }
    };
    $('#del', el).onclick = async () => {
      if (!(await Sheet.confirm({ title: 'Hapus peserta?', text: `Semua data ${u.nama}, termasuk riwayat latihan, akan dihapus permanen.`, ok: 'Hapus permanen', danger: true }))) return;
      const x = await api('adminDeleteUser', { user_id: id });
      if (!x.success) return toast(x.message, 'err');
      A.users = (A.users || []).filter(y => y.user_id !== id); Store.set('adm_users', A.users); A.dash = null;
      toast('Peserta dihapus', 'ok'); App.go('/admin/peserta');
    };
    $('#edit', el).onclick = () => Sheet.open(`<form class="stack" id="fe" novalidate>
        <h2 id="sheet-title">Edit peserta</h2>
        <div class="field"><label for="e-nama">Nama</label><input id="e-nama" class="input" value="${esc(u.nama)}"></div>
        <div class="field"><label for="e-wa">Nomor WA</label><input id="e-wa" class="input" type="tel" value="${esc(u.no_wa)}"></div>
        <div class="field"><label for="e-email">Email</label><input id="e-email" class="input" type="email" value="${esc(u.email)}"></div>
        <div class="grid-2"><div class="field"><label for="e-usia">Usia</label><input id="e-usia" class="input" type="number" value="${esc(u.usia)}"></div>
        <div class="field"><label for="e-kota">Kota</label><input id="e-kota" class="input" value="${esc(u.kota)}"></div></div>
        <div class="field"><label>Target</label><div class="seg" id="e-mode"><button type="button" data-m="STANDAR" class="${u.mode_target !== 'SEPARUH' ? 'on' : ''}">Standar</button><button type="button" data-m="SEPARUH" class="${u.mode_target === 'SEPARUH' ? 'on' : ''}">Separuh</button></div></div>
        <div class="err" id="e-err"></div>
        <button class="btn block" type="submit">Simpan</button>
        <button class="btn block ghost" type="button" data-close>Batal</button>
      </form>`, body => {
      $$('#e-mode button', body).forEach(b => b.onclick = () => { $$('#e-mode button', body).forEach(x => x.classList.toggle('on', x === b)); });
      $('#fe', body).onsubmit = async e => {
        e.preventDefault();
        const d = { user_id: id, nama: $('#e-nama', body).value, no_wa: $('#e-wa', body).value, email: $('#e-email', body).value, usia: $('#e-usia', body).value, kota: $('#e-kota', body).value, mode_target: $('#e-mode .on', body).dataset.m };
        const x = await withBtn(e.submitter, () => api('adminUpdateUser', d));
        if (!x.success) { $('#e-err', body).textContent = x.message; return; }
        refreshUser(x.user); Sheet.close(); toast('Data peserta tersimpan', 'ok');
        setTimeout(() => { App._back = false; detail({ id }, r.periode && r.periode.periode_id); }, 240);
      };
    });
  }

  /* ======================= PENGATURAN ======================= */
  const KONTEN_LABEL = [
    ['g1_nama', 'Nama Gerakan 1'], ['g1_langkah', 'Langkah Gerakan 1 (satu baris = satu langkah)'], ['g1_tips', 'Tips Gerakan 1'],
    ['g2_nama', 'Nama Gerakan 2'], ['g2_langkah', 'Langkah Gerakan 2'], ['g2_tips', 'Tips Gerakan 2'],
    ['g3_nama', 'Nama Gerakan 3'], ['g3_langkah', 'Langkah Gerakan 3'], ['g3_tips', 'Peringatan Gerakan 3'],
    ['pc_nama', 'Nama Latihan PC'], ['pc_langkah', 'Langkah Latihan PC'], ['pc_tips', 'Tips Latihan PC'],
    ['keamanan', 'Tips & keamanan (satu baris = satu poin)'], ['kutipan', 'Kutipan (format: teks|penulis)']
  ];
  const TCOLS = [['g1_set', 'G1 set'], ['g1_rep', 'G1 rep'], ['g2_set', 'G2 set'], ['g2_rep', 'G2 rep'], ['g3_set', 'G3 set'], ['g3_rep', 'G3 rep'], ['g3_tahan', 'G3 tahan (dtk)'], ['pc_min', 'PC min (mnt)'], ['pc_max', 'PC maks (mnt)']];

  async function pengaturan() {
    const path = App.current;
    App.mount(`<div class="sk" style="height:56px;margin-bottom:16px"></div>${skeleton(3, 160)}`, { anim: 'fade', wide: true });
    const b = await api('bootstrap');
    if (App.current !== path) return;
    if (!b.success) return toast(b.message, 'err');
    const tgt = b.target, kon = b.konten || {};
    const el = App.mount(`
      <div class="head rise" style="--i:0"><div><div class="eyebrow">Admin</div><h1>Pengaturan</h1></div></div>
      <div class="stack">
        <a class="person rise" style="--i:1" href="#/profil"><div class="avatar">${esc(initials(App.S.user.nama))}</div><div class="grow"><div class="nm">${esc(App.S.user.nama)}</div><div class="meta">Akun admin · ganti sandi & keluar</div></div>${icon('next', 'style="width:20px;height:20px;color:var(--faint)"')}</a>
        <div class="card rise" style="--i:2">
          <div class="card-title">Target per fase</div>
          <p class="small muted mt-8">Angka standar. Peserta mode "Separuh" otomatis mendapat setengah repetisi & durasi PC.</p>
          <div class="tbl-wrap mt-16"><table class="tbl"><thead><tr><th>Fase</th><th>Hari</th>${TCOLS.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead>
            <tbody>${tgt.map((r, i) => `<tr><td><b class="yellow">${r.fase}</b></td><td class="small">${r.hari_dari}–${r.hari_sampai}</td>${TCOLS.map(c => `<td><input class="input sm" style="width:64px" type="number" min="0" data-i="${i}" data-k="${c[0]}" value="${r[c[0]]}" aria-label="Fase ${r.fase} ${c[1]}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
          <button class="btn sm mt-16" id="saveT">Simpan target</button>
        </div>
        <div class="card stack rise" style="--i:3">
          <div class="card-title">Konten panduan</div>
          ${KONTEN_LABEL.map(([k, l]) => `<div class="field"><label for="k-${k}">${l}</label>${/_nama$/.test(k) ? `<input id="k-${k}" class="input" data-k="${k}" value="${esc(kon[k] || '')}">` : `<textarea id="k-${k}" class="input" data-k="${k}" rows="4">${esc(kon[k] || '')}</textarea>`}</div>`).join('')}
          <button class="btn block" id="saveK">Simpan konten</button>
        </div>
      </div>`, { wide: true });

    $('#saveT', el).onclick = async e => {
      const rows = tgt.map(r => Object.assign({}, r));
      $$('input[data-i]', el).forEach(inp => { rows[Number(inp.dataset.i)][inp.dataset.k] = Number(inp.value) || 0; });
      const x = await withBtn(e.currentTarget, () => api('adminSaveTarget', { rows }));
      toast(x.success ? 'Target tersimpan' : x.message, x.success ? 'ok' : 'err');
    };
    $('#saveK', el).onclick = async e => {
      const items = {};
      $$('[data-k]', el).forEach(f => { if (!f.dataset.i) items[f.dataset.k] = f.value; });
      const x = await withBtn(e.currentTarget, () => api('adminSaveKonten', { items }));
      toast(x.success ? 'Konten tersimpan' : x.message, x.success ? 'ok' : 'err');
    };
  }

  return {
    reset() { A.users = null; A.dash = null; A.q = ''; A.filter = 'SEMUA'; A.limit = 25; },
    routes(app) {
      app.route('/admin', dashboard, { admin: true });
      app.route('/admin/pendaftar', pendaftar, { admin: true });
      app.route('/admin/peserta', peserta, { admin: true });
      app.route('/admin/peserta/:id', p => detail(p), { admin: true });
      app.route('/admin/pengaturan', pengaturan, { admin: true });
    }
  };
})();
