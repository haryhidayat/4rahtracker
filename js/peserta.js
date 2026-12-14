/**
 * PESERTA — beranda, latihan, panduan gerakan + timer, riwayat, profil
 */
const Peserta = (() => {

  /* ---------- Util tanggal (zona Asia/Jakarta) ---------- */
  function today() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function dayIdx(mulai, tgl) {
    const a = mulai.split('-').map(Number), b = tgl.split('-').map(Number);
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000) + 1;
  }
  function hariKe(p) { return p ? dayIdx(p.tgl_mulai, today()) : 0; }

  function konten(k, def = '') { const b = App.S.boot; return (b && b.konten && b.konten[k]) || def; }
  function namaG(g) { return konten(g + '_nama', NAMA_DEFAULT[g]); }
  function logOf(logs, h) { return (logs || []).find(l => l.hari_ke === h); }
  function doneCount(l) { return l ? GERAKAN.filter(g => l[g]).length : 0; }

  function summarize(p, logs) {
    const hk = Math.min(hariKe(p), 14);
    let selesai = 0, lengkap = 0;
    for (let h = 1; h <= hk; h++) { const n = doneCount(logOf(logs, h)); selesai += n; if (n === 4) lengkap++; }
    let streak = 0, h = hk;
    if (doneCount(logOf(logs, h)) < 4) h--;
    while (h >= 1 && doneCount(logOf(logs, h)) === 4) { streak++; h--; }
    return { hk, selesai, lengkap, streak, kepatuhan: hk ? Math.round(selesai / (hk * 4) * 100) : 0 };
  }

  function quoteHtml() {
    const [q, by] = konten('kutipan', 'Bukan soal seberapa berat latihannya hari ini. Soal apakah besok kamu masih mau lanjut.|AWAL RAHMAN').split('|');
    return `<div class="quote">“${esc(q)}”${by ? `<b>— ${esc(by)}</b>` : ''}</div>`;
  }

  /** Ambil boot: tampilkan cache dulu, segarkan diam-diam di belakang. */
  async function withBoot(renderFn) {
    const path = App.current;
    if (App.S.boot) {
      renderFn(App.S.boot);
      const r = await api('bootstrap', {}, { silent: true });
      if (r.success && App.current === path) {
        const changed = JSON.stringify(r.logs) !== JSON.stringify(App.S.boot.logs) || JSON.stringify(r.periode) !== JSON.stringify(App.S.boot.periode) || JSON.stringify(r.konten) !== JSON.stringify(App.S.boot.konten);
        App.S.boot = r; App.setUser(r.user); App.saveBoot();
        if (changed && !document.activeElement.matches('textarea,input')) { App._back = false; renderFn(r, true); }
      }
    } else {
      App.mount(`<div class="stack"><div class="sk" style="height:52px"></div><div class="sk" style="height:132px"></div>${skeleton(4, 72)}</div>`, { anim: 'fade' });
      const b = await App.loadBoot(true);
      if (App.current !== path) return;
      if (b) renderFn(b);
      else App.mount(`<div class="empty">${icon('alert')}<p>Gagal memuat data.</p><button class="btn sm" onclick="App.render()">Coba lagi</button></div>`);
    }
  }

  /* ---------- Toggle gerakan (optimistic) ---------- */
  async function toggle(g, nilai, extra = {}) {
    const b = App.S.boot, p = b.periode, h = hariKe(p);
    if (!p || h < 1 || h > 14) return;
    let l = logOf(b.logs, h);
    if (!l) { l = { hari_ke: h, tanggal: today(), g1: false, g2: false, g3: false, pc: false, catatan: '', pc_detik: 0 }; b.logs.push(l); }
    const before = Object.assign({}, l);
    l[g] = nilai;
    if (extra.pc_detik) l.pc_detik = extra.pc_detik;
    App.saveBoot();
    vibrate(nilai ? 30 : 15);
    if (nilai && doneCount(l) === 4) { confetti(); toast('Mantap! Semua gerakan hari ini selesai.', 'ok'); }
    const r = await api('toggle', Object.assign({ gerakan: g, nilai, periode_id: p.periode_id }, extra), { silent: true });
    if (!r.success) {
      Object.assign(l, before); App.saveBoot();
      toast(r.message || 'Gagal menyimpan', 'err');
      return false;
    }
    Object.assign(l, r.log); App.saveBoot();
    return true;
  }

  /* ---------- Peringatan keamanan (sekali per hari) ---------- */
  function safetyOnce(then) {
    const key = 'aman_' + today();
    if (Store.get(key)) return then();
    const items = konten('keamanan', '').split('\n').filter(Boolean);
    Sheet.open(`<div class="stack">
      <div class="row">${icon('shield', 'style="width:26px;height:26px;color:var(--yellow)"')}<h2 id="sheet-title">Sebelum Latihan</h2></div>
      <ul class="checklist">${items.map(t => `<li>${icon('check')}<span>${esc(t)}</span></li>`).join('')}</ul>
      <button class="btn block" data-ok>Siap, mulai!</button>
    </div>`, body => {
      body.querySelector('[data-ok]').onclick = () => { Store.set(key, 1); Sheet.close(); setTimeout(then, 230); };
    });
  }

  /* ======================= BERANDA ======================= */
  function beranda() { withBoot(renderBeranda); }

  function renderBeranda(b) {
    const u = App.S.user, p = b.periode, nama = esc((u.nama || '').split(' ')[0]);
    const banner = u.sandi_default ? `<a href="#/profil" class="note rise" style="--i:0;text-decoration:none">${icon('key')}<span>Sandi Anda masih <b>1234</b>. Ketuk di sini untuk menggantinya agar akun lebih aman.</span></a>` : '';
    const header = `<div class="row-between rise" style="--i:0">
        <div><div class="muted small">Assalamualaikum,</div><h2 style="font-size:26px">${nama}</h2></div>
        ${p && hariKe(p) <= 14 ? `<span class="chip">${icon('flame', 'style="color:var(--yellow)"')} <span id="streak">${summarize(p, b.logs).streak}</span> hari</span>` : ''}
      </div>`;

    // Belum mulai program
    if (!p) {
      const el = App.mount(`<div class="stack">${header}${banner}
        <div class="hero rise" style="--i:1;flex-direction:column;align-items:flex-start;gap:10px">
          <div class="eyebrow">Program 14 Hari</div>
          <h1>3 Gerakan Kunci + Otot PC</h1>
          <p style="font-size:14px;font-weight:500">Latihan sedikit demi sedikit, konsisten tiap hari. Target naik bertahap setiap beberapa hari.</p>
        </div>
        <div class="card rise" style="--i:2"><div class="card-title">Cara pakai</div>
          <ul class="checklist mt-8">
            <li>${icon('check')}<span>Baca panduan tiap gerakan di menu Latihan.</span></li>
            <li>${icon('check')}<span>Ikuti target sesuai fase harinya.</span></li>
            <li>${icon('check')}<span>Centang setiap gerakan setelah selesai.</span></li>
            <li>${icon('check')}<span>Kelewat satu hari? Lanjut saja besoknya — jangan berhenti.</span></li>
          </ul></div>
        <button class="btn block rise" style="--i:3" id="mulai">${icon('play')} Mulai Hari 1</button>
        ${quoteHtml()}</div>`);
      $('#mulai', el).onclick = e => mulaiPeriode(e.currentTarget);
      return;
    }

    const h = hariKe(p);
    // Periode selesai
    if (h > 14) {
      const s = summarize(p, b.logs);
      const el = App.mount(`<div class="stack">${header}${banner}
        <div class="hero rise" style="--i:1">
          <div class="ring">${ringSvg(96, 10, s.kepatuhan / 100)}<div class="ring-label" style="font-size:26px">${s.kepatuhan}%</div></div>
          <div class="stack-sm"><div class="eyebrow">Periode ${p.periode_ke} selesai</div><h1>14 Hari Tuntas!</h1></div>
        </div>
        <div class="stats rise" style="--i:2">
          <div class="card stat"><span class="num yellow">${s.lengkap}</span><span class="lbl">Hari lengkap (4/4)</span></div>
          <div class="card stat"><span class="num">${s.selesai}</span><span class="lbl">Total gerakan</span></div>
        </div>
        <p class="muted small rise" style="--i:3">Mau lanjut? Mulai periode baru — riwayat periode ${p.periode_ke} tetap tersimpan di menu Riwayat.</p>
        <button class="btn block rise" style="--i:4" id="mulai">${icon('refresh')} Mulai Periode ${p.periode_ke + 1}</button>
        <a class="btn block ghost rise" style="--i:5" href="#/riwayat">Lihat riwayat</a>
        ${quoteHtml()}</div>`);
      $('#mulai', el).onclick = e => mulaiPeriode(e.currentTarget);
      return;
    }

    // Program berjalan
    const t = targetFor(b.target, h, p.mode_target);
    const l = logOf(b.logs, h) || {};
    const n = doneCount(l);
    const kemarin = h > 1 && doneCount(logOf(b.logs, h - 1)) === 0 && h > 1;
    const el = App.mount(`<div class="stack">${header}${banner}
      <div class="hero rise" style="--i:1">
        <div class="ring" id="ring">${ringSvg(96, 10, h / 14)}<div class="ring-label" style="font-size:28px">${h}/14</div></div>
        <div class="stack-sm" style="gap:4px">
          <div class="eyebrow">Fase ${t.fase} · Hari ${t.hari_dari}–${t.hari_sampai}${p.mode_target === 'SEPARUH' ? ' · Separuh' : ''}</div>
          <h1>Hari ke-${h}</h1>
          <div style="font-size:13px;font-weight:600"><span id="dc">${n}</span> dari 4 gerakan selesai</div>
        </div>
      </div>
      ${kemarin ? `<div class="note rise" style="--i:2">${icon('info')}<span>Kemarin terlewat? Tidak apa-apa — lanjut saja hari ini. Yang penting jangan berhenti.</span></div>` : ''}
      <div class="row-between rise" style="--i:2"><h2>Target Hari Ini</h2><span class="tiny muted">Ketuk untuk centang</span></div>
      <div class="stack-sm" id="moves">
        ${GERAKAN.map((g, i) => `
          <div class="move-split rise" style="--i:${3 + i}">
            <button class="move ${l[g] ? 'done' : ''}" data-g="${g}" aria-pressed="${!!l[g]}">
              <span class="code">${KODE[g]}</span>
              <span class="grow stack-sm" style="gap:0"><span class="name">${esc(namaG(g))}</span><span class="tgt">${esc(targetText(t, g))}</span></span>
              <span class="check">${icon('check', 'stroke="#0D0D0D" stroke-width="3"')}</span>
            </button>
            <a class="open" href="#/gerakan/${g}" aria-label="Panduan ${esc(namaG(g))}">${icon(g === 'pc' ? 'timer' : 'next')}</a>
          </div>`).join('')}
      </div>
      <div class="field rise" style="--i:7">
        <div class="row-between"><label for="cat">Catatan hari ini</label><span class="tiny faint" id="cat-st"></span></div>
        <textarea id="cat" class="input" maxlength="500" placeholder="Bagaimana rasanya latihan hari ini?">${esc(l.catatan || '')}</textarea>
      </div>
      <a href="#/latihan" class="btn block rise" style="--i:8">${icon('dumbbell')} Mulai Latihan</a>
      ${quoteHtml()}
    </div>`);

    $$('.move', el).forEach(btn => btn.onclick = async () => {
      const g = btn.dataset.g;
      const cur = logOf(App.S.boot.logs, h) || {};
      const val = !cur[g];
      const apply = v => {
        btn.classList.toggle('done', v); btn.setAttribute('aria-pressed', v);
        const ll = logOf(App.S.boot.logs, h);
        $('#dc', el).textContent = doneCount(ll);
        const st = $('#streak'); if (st) st.textContent = summarize(App.S.boot.periode, App.S.boot.logs).streak;
      };
      const go = async () => { const job = toggle(g, val); apply(val); const ok = await job; if (ok === false) apply(!val); };
      if (val) safetyOnce(go); else go();
    });

    // catatan: simpan otomatis
    const ta = $('#cat', el), st = $('#cat-st', el);
    let tm = null, last = ta.value;
    const save = async () => {
      clearTimeout(tm);
      if (ta.value === last) return;
      const v = ta.value; st.textContent = 'Menyimpan…';
      const r = await api('saveCatatan', { catatan: v, periode_id: p.periode_id }, { silent: true });
      if (r.success) {
        last = v; st.textContent = 'Tersimpan ✓';
        let ll = logOf(App.S.boot.logs, h);
        if (!ll) App.S.boot.logs.push(r.log); else ll.catatan = v;
        App.saveBoot();
      } else st.textContent = 'Gagal menyimpan';
    };
    ta.oninput = () => { st.textContent = ''; clearTimeout(tm); tm = setTimeout(save, 1200); };
    ta.onblur = save;
  }

  async function mulaiPeriode(btn) {
    const ok = await Sheet.confirm({ title: 'Mulai program?', text: 'Hari ini akan jadi Hari 1. Program berjalan 14 hari berturut-turut.', ok: 'Mulai sekarang' });
    if (!ok) return;
    const r = await withBtn(btn, () => api('startPeriode'));
    if (!r.success) return toast(r.message, 'err');
    await App.loadBoot(true);
    toast('Bismillah, Hari 1 dimulai!', 'ok');
    App._back = false;
    renderBeranda(App.S.boot);
  }

  /* ======================= LATIHAN ======================= */
  function latihan() { withBoot(renderLatihan); }

  function renderLatihan(b) {
    const p = b.periode, h = hariKe(p), jalan = p && h >= 1 && h <= 14;
    const t = targetFor(b.target, jalan ? h : 1, p ? p.mode_target : App.S.user.mode_target);
    const l = (jalan && logOf(b.logs, h)) || {};
    const aman = konten('keamanan', '').split('\n').filter(Boolean);
    App.mount(`<div class="stack">
      <div class="head rise" style="--i:0;margin-bottom:0"><div><div class="eyebrow">${jalan ? `Hari ${h} · Fase ${t.fase}` : 'Panduan'}</div><h1>Latihan</h1></div></div>
      <p class="muted small rise" style="--i:1">Urutan: Gerakan 1 → 2 → 3 → Otot PC. Istirahat 30–45 detik di antara set.</p>
      <div class="stack-sm">
        ${GERAKAN.map((g, i) => `
          <a class="move rise ${l[g] ? 'done' : ''}" style="--i:${2 + i};text-decoration:none" href="#/gerakan/${g}">
            <span class="code">${KODE[g]}</span>
            <span class="grow stack-sm" style="gap:0"><span class="name">${esc(namaG(g))}</span><span class="tgt">${esc(targetText(t, g))}</span></span>
            ${l[g] ? `<span class="check on">${icon('check', 'stroke="#0D0D0D" stroke-width="3"')}</span>` : `<span class="go">${icon(g === 'pc' ? 'timer' : 'next')}</span>`}
          </a>`).join('')}
      </div>
      <div class="card rise" style="--i:6">
        <div class="row">${icon('shield', 'style="width:22px;height:22px;color:var(--yellow)"')}<div class="card-title">Tips & Keamanan</div></div>
        <ul class="checklist mt-16">${aman.map(x => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>
      </div>
      <div class="note rise" style="--i:7">${icon('info')}<span>Kalau target terasa ringan, lebih baik tambah beban (dumbbell kecil atau botol air terisi) daripada asal menambah repetisi.</span></div>
    </div>`);
  }

  /* ======================= DETAIL GERAKAN ======================= */
  function gerakan({ g }) {
    if (GERAKAN.indexOf(g) < 0) return App.go('/latihan', true);
    withBoot((b, refresh) => { if (!refresh) renderGerakan(b, g); });
  }

  function renderGerakan(b, g) {
    const p = b.periode, h = hariKe(p), jalan = p && h >= 1 && h <= 14;
    const t = targetFor(b.target, jalan ? h : 1, p ? p.mode_target : App.S.user.mode_target);
    const l = (jalan && logOf(b.logs, h)) || {};
    const langkah = konten(g + '_langkah', '').split('\n').filter(Boolean);
    const tips = konten(g + '_tips', '');
    const sudah = !!l[g];

    const doneBar = jalan ? `<div id="donebar">${doneBarHtml(sudah, g)}</div>` : `<div class="note">${icon('info')}<span>${p ? 'Periode sudah selesai. Mulai periode baru di Beranda untuk mencentang lagi.' : 'Mulai program di Beranda untuk mulai mencentang latihan.'}</span></div>`;

    const trainer = g === 'pc' ? pcHtml(t) : setHtml(t, g);

    const el = App.mount(`<div class="stack">
      <div class="head rise" style="--i:0;margin-bottom:0">
        <a class="icon-btn" href="#/latihan" aria-label="Kembali">${icon('back')}</a>
        <div class="grow"><div class="eyebrow">${jalan ? `Hari ${h} · Fase ${t.fase}` : 'Panduan'}</div><h1 style="font-size:28px">${esc(namaG(g))}</h1></div>
      </div>
      <div class="row wrap rise" style="--i:1"><span class="chip y">${icon('dumbbell')} ${esc(targetText(t, g))}</span></div>
      ${jalan ? `<div class="card rise" style="--i:2">${trainer}</div>` : ''}
      <div class="rise" style="--i:3">${doneBar}</div>
      <div class="card rise" style="--i:4"><div class="card-title">Cara gerak</div><ol class="steps mt-16">${langkah.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
      ${tips ? `<div class="note ${g === 'g3' ? 'warn' : ''} rise" style="--i:5">${icon(g === 'g3' ? 'alert' : 'info')}<span>${esc(tips)}</span></div>` : ''}
      ${nextLink(g)}
    </div>`);

    if (jalan) {
      bindDoneBar(el, g, h);
      if (g === 'pc') bindPc(el, t, h); else bindSets(el, t, g, h);
    }
  }

  function nextLink(g) {
    const i = GERAKAN.indexOf(g);
    if (i === GERAKAN.length - 1) return `<a class="btn block ghost" href="#/beranda">${icon('home')} Kembali ke Beranda</a>`;
    const n = GERAKAN[i + 1];
    return `<a class="btn block ghost" href="#/gerakan/${n}">Lanjut: ${esc(namaG(n))} ${icon('next')}</a>`;
  }

  function doneBarHtml(sudah, g) {
    return sudah
      ? `<div class="row-between card" style="border:1.5px solid var(--ok)"><span class="row" style="font-weight:700">${icon('check', 'style="color:var(--ok);width:22px;height:22px"')} Selesai hari ini</span><button class="link-btn small" data-undo>Batalkan</button></div>`
      : `<button class="btn block ok" data-done>${icon('check')} Tandai ${KODE[g]} selesai</button>`;
  }

  function bindDoneBar(el, g, h) {
    const box = $('#donebar', el);
    const rebind = () => {
      const l = logOf(App.S.boot.logs, h) || {};
      box.innerHTML = doneBarHtml(!!l[g], g);
      const d = $('[data-done]', box), u = $('[data-undo]', box);
      if (d) d.onclick = () => safetyOnce(async () => { box.innerHTML = doneBarHtml(true, g); bindLater(); await mark(true); });
      if (u) u.onclick = async () => { box.innerHTML = doneBarHtml(false, g); bindLater(); await mark(false); };
    };
    const bindLater = () => setTimeout(rebind, 0);
    const mark = async (v, extra) => { const ok = await toggle(g, v, extra); if (ok === false) rebind(); };
    el._markDone = async extra => { await mark(true, extra); rebind(); };
    rebind();
  }

  /* ---------- Set tracker (G1–G3) ---------- */
  function setHtml(t, g) {
    const sets = t[g].set;
    return `<div class="timer">
      <div class="sets" id="sets">${Array.from({ length: sets }, () => '<i></i>').join('')}</div>
      <div class="tring" id="tr">
        ${ringBig()}
        <div class="big"><b id="tn">1</b><small id="ts">dari ${sets} set · ${t[g].rep} repetisi</small></div>
      </div>
      <div class="field" style="width:100%"><label>Istirahat antar-set</label>
        <div class="seg" style="--n:3" id="restSeg"><button data-s="30">30 dtk</button><button data-s="40" class="on">40 dtk</button><button data-s="45">45 dtk</button></div>
      </div>
      <button class="btn block" id="setBtn">${icon('check')} Set 1 selesai</button>
      ${g === 'g3' ? `<p class="tiny muted center">Tahan ${t.g3.tahan} detik di setiap repetisi.</p>` : ''}
    </div>`;
  }

  function ringBig() {
    const r = 124, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="${r}" fill="#161616" stroke="#262626" stroke-width="16"/>
      <circle id="tb" cx="140" cy="140" r="${r}" fill="none" stroke="#FFC700" stroke-width="16" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${c.toFixed(2)}" style="transition:stroke .3s"/></svg>`;
  }

  function bindSets(el, t, g, h) {
    const total = t[g].set;
    const key = 'set_' + today() + '_' + g;
    let doneSets = Store.get(key, 0), rest = 40, resting = null;
    const btn = $('#setBtn', el), tn = $('#tn', el), ts = $('#ts', el), tb = $('#tb', el);
    $$('#restSeg button', el).forEach(b => b.onclick = () => { $$('#restSeg button', el).forEach(x => x.classList.remove('on')); b.classList.add('on'); rest = Number(b.dataset.s); });

    const paint = () => {
      $$('#sets i', el).forEach((i, k) => i.classList.toggle('on', k < doneSets));
      const c = Number(tb.getAttribute('stroke-dasharray'));
      tb.setAttribute('stroke', '#FFC700');
      tb.setAttribute('stroke-dashoffset', (c * (1 - doneSets / total)).toFixed(2));
      if (doneSets >= total) {
        tn.textContent = '✓'; ts.textContent = 'semua set selesai';
        btn.innerHTML = `${icon('reset')} Ulang hitungan set`; btn.className = 'btn block ghost';
      } else {
        tn.textContent = doneSets + 1; ts.textContent = `dari ${total} set · ${t[g].rep} repetisi`;
        btn.innerHTML = `${icon('check')} Set ${doneSets + 1} selesai`; btn.className = 'btn block';
      }
    };

    btn.onclick = () => {
      if (resting) { resting.stop(); resting = null; paint(); return; }
      if (doneSets >= total) { doneSets = 0; Store.set(key, 0); paint(); return; }
      doneSets++; Store.set(key, doneSets); vibrate(30);
      if (doneSets >= total) {
        paint();
        const l = logOf(App.S.boot.logs, h) || {};
        if (!l[g]) safetyOnce(() => el._markDone && el._markDone());
        return;
      }
      $$('#sets i', el).forEach((i, k) => i.classList.toggle('on', k < doneSets));
      ts.textContent = 'istirahat · tarik napas';
      tb.setAttribute('stroke', '#22C55E');
      btn.innerHTML = `Lewati istirahat ${icon('next')}`; btn.className = 'btn block ghost';
      resting = Timer.rest({ ring: tb, num: tn }, rest, () => { resting = null; toast(`Ayo, set ${doneSets + 1}!`); paint(); });
    };
    paint();
  }

  /* ---------- Timer otot PC ---------- */
  function pcHtml(t) {
    return `<div class="timer">
      <div class="phase"><span id="ph" class="on">TAHAN</span><span id="pr" class="rel">LEPAS</span></div>
      <div class="tring" id="tr">${ringBig()}<div class="big"><b id="tn">6</b><small id="ts">detik · kencangkan</small></div></div>
      <div class="grid-2" style="width:100%">
        <div class="stat card" style="background:var(--surface-2)"><span class="lbl">Sisa waktu</span><span class="num yellow" id="tt">${Timer.mmss(t.pc.detik)}</span></div>
        <div class="stat card" style="background:var(--surface-2)"><span class="lbl">Siklus selesai</span><span class="num" id="tc">0</span></div>
      </div>
      <div class="field" style="width:100%"><label>Lama tahan per kontraksi</label>
        <div class="seg" style="--n:3" id="holdSeg"><button data-s="5">5 dtk</button><button data-s="6" class="on">6 dtk</button><button data-s="7">7 dtk</button></div>
      </div>
      <div class="ctrl">
        <button class="icon-btn" id="pReset" aria-label="Ulang dari awal">${icon('reset')}</button>
        <button class="btn" id="pGo">${icon('play')} Mulai</button>
      </div>
      <p class="tiny muted center">Napas tetap normal. Kencangkan hanya otot PC — perut, paha, dan bokong tetap rileks.</p>
    </div>`;
  }

  function bindPc(el, t, h) {
    const hold0 = Store.get('pc_hold', 6);
    $$('#holdSeg button', el).forEach(b => b.classList.toggle('on', Number(b.dataset.s) === hold0));
    const go = $('#pGo', el);
    const tm = Timer.pc(
      { ring: $('#tb', el), num: $('#tn', el), sub: $('#ts', el), total: $('#tt', el), cycles: $('#tc', el), phaseHold: $('#ph', el), phaseRel: $('#pr', el), wrap: $('#tr', el) },
      {
        totalSec: t.pc.detik, holdSec: hold0,
        onState: s => {
          if (s === 'run') go.innerHTML = `${icon('pause')} Jeda`;
          else if (s === 'done') { go.innerHTML = `${icon('check')} Selesai`; go.disabled = true; }
          else { go.innerHTML = `${icon('play')} ${s === 'pause' ? 'Lanjut' : 'Mulai'}`; go.disabled = false; }
          $$('#holdSeg button', el).forEach(b => b.disabled = s === 'run');
        },
        onFinish: detik => {
          const l = logOf(App.S.boot.logs, h) || {};
          if (!l.pc && el._markDone) el._markDone({ pc_detik: detik });
          else toast('Latihan PC selesai!', 'ok');
        }
      });
    go.onclick = () => { if (tm.running()) tm.pause(); else safetyOnce(() => tm.start()); };
    $('#pReset', el).onclick = () => tm.reset();
    $$('#holdSeg button', el).forEach(b => b.onclick = () => {
      if (tm.running()) return;
      $$('#holdSeg button', el).forEach(x => x.classList.remove('on')); b.classList.add('on');
      Store.set('pc_hold', Number(b.dataset.s)); tm.setHold(Number(b.dataset.s));
    });
  }

  /* ======================= RIWAYAT ======================= */
  const riwCache = {};
  function riwayat() { withBoot((b, refresh) => { if (!refresh) renderRiwayat(b); }); }

  async function renderRiwayat(b, pid) {
    if (!b.periode) {
      App.mount(`<div class="head"><div><div class="eyebrow">Progres</div><h1>Riwayat</h1></div></div>
        <div class="empty">${icon('calendar')}<p>Belum ada riwayat. Mulai program di Beranda dulu.</p><a class="btn sm" href="#/beranda">Ke Beranda</a></div>`);
      return;
    }
    pid = pid || b.periode.periode_id;
    const isCur = pid === b.periode.periode_id;
    let data = riwCache[pid];
    if (isCur && data) data = Object.assign({}, data, { logs: b.logs, periode: b.periode });
    if (!data) {
      App.mount(`<div class="head"><div><div class="eyebrow">Progres</div><h1>Riwayat</h1></div></div>
        <div class="stack"><div class="sk" style="height:44px"></div><div class="sk" style="height:96px"></div><div class="sk" style="height:360px"></div></div>`, { anim: 'fade' });
      const r = await api('riwayat', { periode_id: pid });
      if (!r.success) return toast(r.message, 'err');
      riwCache[pid] = r;
      data = isCur ? Object.assign({}, r, { logs: b.logs, periode: b.periode }) : r;
      if (App.current !== '/riwayat') return;
    }
    App.mount(riwayatHtml(b.periodeList, data, pid, today()), { anim: 'fade' });
    bindRiwayat($('#view'), data, today());
    $$('#perChips button').forEach(btn => btn.onclick = () => renderRiwayat(b, btn.dataset.p));
  }

  /** Dipakai juga oleh halaman detail peserta di admin. */
  function riwayatHtml(periodeList, data, pid, tgl, opt = {}) {
    const p = data.periode, logs = data.logs || [];
    const hk = dayIdx(p.tgl_mulai, tgl);
    let selesai = 0, lengkap = 0;
    const upto = Math.min(hk, 14);
    for (let h = 1; h <= upto; h++) { const n = doneCount(logOf(logs, h)); selesai += n; if (n === 4) lengkap++; }
    const kep = upto ? Math.round(selesai / (upto * 4) * 100) : 0;
    const catatan = logs.filter(l => l.catatan).sort((a, b) => b.hari_ke - a.hari_ke);
    const rows = Array.from({ length: 14 }, (_, i) => {
      const h = i + 1, l = logOf(logs, h) || {};
      return `<div class="d ${h === hk ? 'today' : ''}">H${h}</div>` + GERAKAN.map(g => {
        const cls = l[g] ? 'on' : (h > hk ? 'fut' : (h === hk ? '' : 'miss'));
        return `<div class="c ${cls}" title="Hari ${h} ${KODE[g]}"></div>`;
      }).join('');
    }).join('');

    return `${opt.noHead ? '' : `<div class="head rise" style="--i:0"><div><div class="eyebrow">Progres</div><h1>Riwayat</h1></div></div>`}
      <div class="stack">
        ${periodeList.length > 1 ? `<div class="chips" id="perChips">${periodeList.slice().reverse().map(x => `<button data-p="${esc(x.periode_id)}" class="${x.periode_id === pid ? 'on' : ''}">Periode ${x.periode_ke}</button>`).join('')}</div>` : ''}
        <p class="tiny muted">Periode ${p.periode_ke} · ${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_selesai)}${p.mode_target === 'SEPARUH' ? ' · target separuh' : ''}</p>
        <div class="stats three rise" style="--i:1">
          <div class="card yellow stat"><span class="num">${kep}%</span><span class="lbl">Kepatuhan</span></div>
          <div class="card stat"><span class="num">${lengkap}<span class="muted" style="font-size:18px">/${upto}</span></span><span class="lbl">Hari lengkap</span></div>
          <div class="card stat"><span class="num">${selesai}</span><span class="lbl">Dicentang</span></div>
        </div>
        <div class="card rise" style="--i:2">
          <div class="card-title">Gerakan per hari</div>
          <div class="chart-box mt-16"><canvas id="cDay" aria-label="Grafik jumlah gerakan per hari" role="img"></canvas></div>
        </div>
        <div class="card rise" style="--i:3">
          <div class="card-title">Kepatuhan per gerakan</div>
          <div class="chart-box mt-16" style="height:180px"><canvas id="cMove" aria-label="Grafik kepatuhan per gerakan" role="img"></canvas></div>
        </div>
        ${(data.ringkas || []).length > 1 ? `<div class="card rise" style="--i:4"><div class="card-title">Antar periode</div><div class="chart-box mt-16" style="height:180px"><canvas id="cPer" role="img" aria-label="Grafik kepatuhan antar periode"></canvas></div></div>` : ''}
        <div class="card rise" style="--i:5">
          <div class="card-title">Lembar pantau 14 hari</div>
          <div class="days mt-16"><div></div>${GERAKAN.map(g => `<div class="h">${KODE[g]}</div>`).join('')}${rows}</div>
          <div class="legend mt-16"><span><i style="background:var(--yellow)"></i>Selesai</span><span><i style="background:rgba(239,68,68,.25)"></i>Terlewat</span><span><i style="border:1px dashed #444"></i>Belum</span></div>
        </div>
        <div class="card rise" style="--i:6">
          <div class="card-title">Catatan</div>
          ${catatan.length ? `<div class="stack-sm mt-16">${catatan.map(l => `<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="tiny yellow" style="font-weight:700">HARI ${l.hari_ke} · ${fmtTglPendek(l.tanggal)}</div><div class="small" style="white-space:pre-wrap;color:var(--text-2)">${esc(l.catatan)}</div></div>`).join('')}</div>` : '<p class="muted small mt-8">Belum ada catatan.</p>'}
        </div>
      </div>`;
  }

  function bindRiwayat(root, data, tgl) {
    const p = data.periode, logs = data.logs || [];
    const hk = Math.min(dayIdx(p.tgl_mulai, tgl), 14);
    Charts.ready(() => {
      const days = Array.from({ length: 14 }, (_, i) => i + 1);
      Charts.make($('#cDay', root), {
        type: 'bar',
        data: { labels: days.map(d => 'H' + d), datasets: [{ data: days.map(d => d <= hk ? doneCount(logOf(logs, d)) : null), backgroundColor: days.map(d => doneCount(logOf(logs, d)) === 4 ? '#FFC700' : '#5C4A00'), borderRadius: 6, maxBarThickness: 22 }] },
        options: barOpts(4)
      });
      const pct = GERAKAN.map(g => { let n = 0; for (let h = 1; h <= hk; h++) if ((logOf(logs, h) || {})[g]) n++; return hk ? Math.round(n / hk * 100) : 0; });
      Charts.make($('#cMove', root), {
        type: 'bar',
        data: { labels: GERAKAN.map(g => KODE[g]), datasets: [{ data: pct, backgroundColor: '#FFC700', borderRadius: 6, maxBarThickness: 26 }] },
        options: Object.assign(barOpts(100, '%'), { indexAxis: 'y', scales: { x: { beginAtZero: true, max: 100, grid: { color: '#222' }, ticks: { callback: v => v + '%' } }, y: { grid: { display: false } } } })
      });
      if ($('#cPer', root)) {
        const rk = data.ringkas;
        Charts.make($('#cPer', root), {
          type: 'line',
          data: { labels: rk.map(r => 'P' + r.periode_ke), datasets: [{ data: rk.map(r => r.kepatuhan), borderColor: '#FFC700', backgroundColor: '#FFC700', pointRadius: 5, tension: .3 }] },
          options: barOpts(100, '%')
        });
      }
    });
  }

  /* ======================= PROFIL ======================= */
  function profil() {
    const u = App.S.user, admin = u.role === 'ADMIN';
    const el = App.mount(`<div class="stack">
      <div class="head rise" style="--i:0;margin-bottom:0">
        ${admin ? `<a class="icon-btn" href="#/admin/pengaturan" aria-label="Kembali">${icon('back')}</a>` : ''}
        <div><div class="eyebrow">Akun</div><h1>Profil</h1></div>
      </div>
      <div class="card row rise" style="--i:1">
        <div class="avatar" style="width:56px;height:56px;font-size:22px;border-radius:16px">${esc(initials(u.nama))}</div>
        <div class="grow"><div style="font-weight:700;font-size:17px">${esc(u.nama)}</div><div class="small muted">+${esc(u.no_wa)} · ${admin ? 'Admin' : 'Peserta'}</div></div>
      </div>
      ${admin ? '' : `<div class="card rise" style="--i:2">
        <div class="card-title">Target latihan</div>
        <p class="small muted mt-8">Usia 50+ atau baru mulai olahraga? Pilih <b>Separuh</b> — repetisi dan durasi PC jadi setengah.</p>
        <div class="seg mt-16" id="mode"><button data-m="STANDAR" class="${u.mode_target !== 'SEPARUH' ? 'on' : ''}">Standar</button><button data-m="SEPARUH" class="${u.mode_target === 'SEPARUH' ? 'on' : ''}">Separuh</button></div>
      </div>`}
      <form class="card stack rise" style="--i:3" id="fp" novalidate>
        <div class="card-title">Data diri</div>
        <div class="field"><label for="nama">Nama</label><input id="nama" class="input" value="${esc(u.nama)}" maxlength="80"></div>
        <div class="field"><label for="email">Email</label><input id="email" class="input" type="email" value="${esc(u.email)}"></div>
        <div class="grid-2">
          <div class="field"><label for="usia">Usia</label><input id="usia" class="input" type="number" inputmode="numeric" value="${esc(u.usia)}"></div>
          <div class="field"><label for="kota">Kota</label><input id="kota" class="input" value="${esc(u.kota)}" maxlength="60"></div>
        </div>
        <div class="field"><label>Nomor WA (untuk masuk)</label><input class="input" value="+${esc(u.no_wa)}" disabled><span class="help">Untuk mengganti nomor WA, hubungi admin.</span></div>
        <button class="btn block" type="submit">Simpan</button>
      </form>
      <button class="btn block ghost rise" style="--i:4" id="pw">${icon('key')} Ganti sandi${u.sandi_default ? ' <span class="pill bad">masih 1234</span>' : ''}</button>
      <button class="btn block danger rise" style="--i:5" id="out">${icon('logout')} Keluar</button>
    </div>`);

    $$('#mode button', el).forEach(b => b.onclick = async () => {
      if (b.classList.contains('on')) return;
      const prev = $('#mode .on', el);
      $$('#mode button', el).forEach(x => x.classList.remove('on')); b.classList.add('on');
      const r = await api('setMode', { mode: b.dataset.m });
      if (!r.success) { b.classList.remove('on'); prev.classList.add('on'); return toast(r.message, 'err'); }
      App.setUser(Object.assign(App.S.user, { mode_target: r.mode }));
      if (App.S.boot && App.S.boot.periode && !App.S.boot.periode.selesai) App.S.boot.periode.mode_target = r.mode;
      App.saveBoot();
      toast('Target diubah ke ' + (r.mode === 'SEPARUH' ? 'Separuh' : 'Standar'), 'ok');
    });

    $('#fp', el).onsubmit = async e => {
      e.preventDefault();
      const d = { nama: $('#nama', el).value.trim(), email: $('#email', el).value.trim(), usia: $('#usia', el).value, kota: $('#kota', el).value.trim() };
      const r = await withBtn(e.submitter, () => api('updateProfil', d));
      if (!r.success) return toast(r.message, 'err');
      App.setUser(r.user); toast('Profil tersimpan', 'ok');
    };

    $('#pw', el).onclick = () => Sheet.open(`<form class="stack" id="fpw" novalidate>
        <h2 id="sheet-title">Ganti sandi</h2>
        <div class="field"><label for="lama">Sandi lama</label><input id="lama" class="input" type="password" autocomplete="current-password"></div>
        <div class="field"><label for="baru">Sandi baru</label><input id="baru" class="input" type="password" autocomplete="new-password"><span class="help">4–40 karakter. Jangan pakai 1234.</span></div>
        <div class="err" id="perr"></div>
        <button class="btn block" type="submit">Simpan sandi</button>
        <button class="btn block ghost" type="button" data-close>Batal</button>
      </form>`, body => {
      $('#fpw', body).onsubmit = async e => {
        e.preventDefault();
        const lama = $('#lama', body).value, baru = $('#baru', body).value;
        if (baru === '1234') { $('#perr', body).textContent = 'Pilih sandi selain 1234.'; return; }
        const r = await withBtn(e.submitter, () => api('gantiSandi', { lama, baru }));
        if (!r.success) { $('#perr', body).textContent = r.message; return; }
        App.setUser(Object.assign(App.S.user, { sandi_default: false }));
        Sheet.close(); toast('Sandi berhasil diganti', 'ok');
        setTimeout(() => App.render(), 260);
      };
    });

    $('#out', el).onclick = async () => {
      if (await Sheet.confirm({ title: 'Keluar?', text: 'Anda perlu masuk lagi dengan nomor WA dan sandi.', ok: 'Keluar', danger: true })) App.logout();
    };
  }

  return {
    routes(app) {
      app.route('/beranda', beranda, { peserta: true });
      app.route('/latihan', latihan, { peserta: true });
      app.route('/gerakan/:g', gerakan, { peserta: true });
      app.route('/riwayat', riwayat, { peserta: true });
      app.route('/profil', profil, {});
    },
    riwayatHtml, bindRiwayat, today, dayIdx
  };
})();
