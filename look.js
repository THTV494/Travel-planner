// Giao diện: vịt nhảy, ảnh nền chuyến đi, lịch chọn ngày, quả địa cầu ở trang chủ
'use strict';

// ---------- Vịt nhảy hip hop (ghép từ nhiều lớp ảnh) ----------
function duckRig(cls = '') {
  const leg = (x, c) => `<g class="${c}"><rect x="${x - 7}" y="368" width="14" height="52" rx="6" fill="#f5b52e" stroke="#141414" stroke-width="4"/>
    <path d="M-24 8 C-24 -6 24 -6 24 8 L15 3 L8 10 L0 3 L-8 10 L-15 3 Z" transform="translate(${x} 422) scale(1.5)" fill="#f5b52e" stroke="#141414" stroke-width="4" stroke-linejoin="round"/></g>`;
  return `<svg class="duck-rig ${cls}" viewBox="0 0 400 460" aria-hidden="true">
  <ellipse class="dk-shadow" cx="192" cy="440" rx="84" ry="9" fill="rgba(0,0,0,.22)"/>
  <g class="dk-notes"><text x="318" y="150">♪</text><text x="24" y="120">♫</text></g>
  <g class="dk-sway">
    ${leg(160, 'dk-legL')}${leg(226, 'dk-legR')}
    <g class="dk-bounce">
      <g class="dk-body"><image href="duck-body.png" width="400" height="400"/></g>
      <g class="dk-head"><image href="duck-head.png" width="400" height="400"/>
        <g class="dk-beak"><image href="duck-beak.png" width="400" height="400"/></g>
        <g class="dk-lid"><ellipse cx="90" cy="150" rx="22" ry="25" fill="#fff"/><path d="M70 153 Q90 165 110 153" stroke="#141414" stroke-width="6" fill="none" stroke-linecap="round"/>
          <ellipse cx="209" cy="150" rx="29" ry="28" fill="#fff"/><path d="M184 153 Q209 167 234 153" stroke="#141414" stroke-width="6" fill="none" stroke-linecap="round"/></g>
      </g>
    </g>
  </g></svg>`;
}

// ---------- Ảnh nền ----------
const GRADS = {
  sunrise: ['#d946ef', '#f97316', 'Sunrise'], sunset: ['#f2b84b', '#e8643c', 'Sunset'], sea: ['#3b5bfd', '#5ac8fa', 'Sea'],
  island: ['#e0c43c', '#5fd0b0', 'Island'], desert: ['#f0954a', '#f6d35a', 'Desert'], snow: ['#63e0f8', '#4f7cf7', 'Snow'],
  grove: ['#ecb06b', '#d4e04a', 'Grove'], road: ['#c4b8b4', '#4f4746', 'Road'], mountain: ['#a8733f', '#3f5a8a', 'Mountain'],
  dusk: ['#8b3cf0', '#e06a6a', 'Dusk'], peach: ['#e9a06e', '#d9566b', 'Peach'], night: ['#1e2a5a', '#6a4cc2', 'Night'],
};
function bgCSS(bg, seed) {
  if (bg && bg.img) return `background:#333 url("${bg.img}") center/cover no-repeat`;
  if (bg && bg.grad && GRADS[bg.grad]) { const g = GRADS[bg.grad]; return `background:linear-gradient(180deg,${g[0]},${g[1]})`; }
  const p = destTheme(seed || '').c; return `background:linear-gradient(160deg,${p[0]},${p[1]})`;
}
const tripBg = trip => bgCSS(trip.data.bg, trip.data.destination || trip.data.name);

const Photos = {
  mem: {},
  place: q => String(q || '').split(',')[0].trim(),
  thumb: url => url.replace(/\/(\d+)px-/, '/330px-'),
  async lead(q) {
    q = this.place(q); if (!q) return null;
    const k = 'lead:' + q.toLowerCase(); if (k in this.mem) return this.mem[k];
    try {
      const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=1280&titles=${encodeURIComponent(q)}`;
      const j = await (await fetch(u)).json();
      const p = Object.values((j.query && j.query.pages) || {})[0];
      let r = p && p.thumbnail && !/\.svg/i.test(p.thumbnail.source) ? { img: p.thumbnail.source, credit: 'Wikipedia' } : null;
      if (!r) r = (await this.search(q))[0] || null;
      return (this.mem[k] = r);
    } catch { return null; }
  },
  async search(q) {
    q = String(q || '').trim(); if (!q) return [];
    const k = 's:' + q.toLowerCase(); if (this.mem[k]) return this.mem[k];
    const run = async s => {
      const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=${encodeURIComponent(s + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|size|extmetadata&iiextmetadatafilter=Artist&iiurlwidth=1280`;
      const j = await (await fetch(u)).json();
      return Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index).map(p => {
        const ii = p.imageinfo && p.imageinfo[0];
        if (!ii || !ii.thumburl || ii.width < 900 || ii.height > ii.width * 1.6) return null;
        const artist = ((ii.extmetadata && ii.extmetadata.Artist && ii.extmetadata.Artist.value) || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        return { img: ii.thumburl, credit: artist.slice(0, 32) || 'Wikimedia' };
      }).filter(Boolean);
    };
    let out = [];
    try { out = await run(q + ' skyline'); if (out.length < 12) out = out.concat(await run(q)); } catch {}
    const seen = new Set(); out = out.filter(x => !seen.has(x.img) && seen.add(x.img)).slice(0, 30);
    if (out.length) this.mem[k] = out;
    return out;
  },
};

// Chuyến đi chưa có ảnh nền: tự lấy ảnh biểu tượng của điểm đến (một lần)
const bgTried = new Set();
async function ensureBg(trips) {
  for (const trip of trips) {
    const d = trip.data;
    if (d.bg || bgTried.has(trip.id) || !(d.destination || d.name)) continue;
    bgTried.add(trip.id);
    const r = await Photos.lead(d.destination || d.name);
    const cur = Store.get(trip.id);
    if (r && cur && !cur.data.bg) Store.put('trip', { ...cur.data, bg: r }, { id: trip.id, tripId: null });
  }
}

// ---------- Lớp phủ (chồng lên sheet khác) ----------
function overlay(html, cls = '') {
  const el = document.createElement('div');
  el.className = 'sheet-bg over ' + cls;
  el.innerHTML = html;
  document.body.appendChild(el);
  return el;
}

// ---------- Lịch chọn ngày đi – ngày về ----------
function pickRange(start, end) {
  return new Promise(res => {
    let s = parseD(start), e = parseD(end);
    const today = sod(new Date());
    const first = new Date(Math.min(today, s || today)); first.setDate(1);
    const months = Array.from({ length: 24 }, (_, i) => new Date(first.getFullYear(), first.getMonth() + i, 1));
    const wd = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE(), { weekday: 'short' }));
    const mh = m => {
      const lead = (m.getDay() + 6) % 7, n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      let cells = '<i></i>'.repeat(lead);
      for (let d = 1; d <= n; d++) { const x = new Date(m.getFullYear(), m.getMonth(), d); cells += `<button type="button" class="rp-d${+x === +today ? ' today' : ''}${x < today ? ' past' : ''}" data-d="${isoDate(x)}"><span>${d}</span></button>`; }
      return `<div class="rp-m" data-m="${m.getFullYear()}-${m.getMonth()}"><h4>${esc(m.toLocaleDateString(LOCALE(), { month: 'long', year: 'numeric' }))}</h4><div class="rp-g">${cells}</div></div>`;
    };
    const el = overlay(`<div class="sheet rp" role="dialog" aria-modal="true">
      <div class="rp-h"><button type="button" class="pillbtn" data-x>${esc(t('Cancel'))}</button><b class="rp-t"></b><button type="button" class="pillbtn coral" data-ok>${esc(t('Confirm'))}</button></div>
      <div class="rp-wd">${wd.map(w => `<span>${esc(w)}</span>`).join('')}</div>
      <div class="rp-b">${months.map(mh).join('')}</div></div>`);
    const short = d => d.toLocaleDateString(LOCALE(), { day: 'numeric', month: 'short' });
    const paint = () => {
      el.querySelector('.rp-t').textContent = s ? `${short(s)} → ${e ? short(e) : '…'}` : t('Choose dates');
      el.querySelectorAll('.rp-d').forEach(b => {
        const x = parseD(b.dataset.d);
        const isS = s && +x === +s, isE = e && +x === +e, mid = s && e && x > s && x < e;
        b.className = `rp-d${+x === +today ? ' today' : ''}${x < today ? ' past' : ''}${isS ? ' s' : ''}${isE ? ' e' : ''}${mid ? ' in' : ''}${isS && e && +e !== +s ? ' hasE' : ''}`;
      });
    };
    paint();
    const done = v => { el.remove(); res(v); };
    el.addEventListener('click', ev => {
      if (ev.target === el || ev.target.closest('[data-x]')) return done(null);
      if (ev.target.closest('[data-ok]')) { if (!s) return done(null); return done([isoDate(s), isoDate(e || s)]); }
      const b = ev.target.closest('[data-d]'); if (!b) return;
      const x = parseD(b.dataset.d);
      if (!s || e) { s = x; e = null; } else if (x < s) { s = x; } else { e = x; }
      paint();
    });
    const tgt = s || today;
    const m = el.querySelector(`[data-m="${tgt.getFullYear()}-${tgt.getMonth()}"]`);
    if (m) requestAnimationFrame(() => { el.querySelector('.rp-b').scrollTop = m.offsetTop - 8; });
  });
}

// ---------- Chọn ảnh nền ----------
function pickBg(query, cur) {
  return new Promise(res => {
    let tab = cur && cur.grad ? 'colors' : 'images';
    const el = overlay(`<div class="sheet bgp" role="dialog" aria-modal="true">
      <div class="rp-h"><button type="button" class="pillbtn dark" data-x>${esc(t('Cancel'))}</button><b>${esc(t('Choose background'))}</b>
        <label class="pillbtn dark round" aria-label="${esc(t('Choose photo'))}">${icon('plus')}<input type="file" accept="image/*" hidden></label></div>
      <div class="bgp-seg"><button type="button" data-tab="images">${esc(t('Images'))}</button><button type="button" data-tab="colors">${esc(t('Colors'))}</button></div>
      <label class="bgp-q">${icon('search', 'sm')}<input type="search" enterkeyhint="search" value="${esc(Photos.place(query))}" placeholder="${esc(t('Search photos'))}"></label>
      <div class="bgp-b"></div></div>`, 'dark');
    const body = el.querySelector('.bgp-b'), input = el.querySelector('.bgp-q input');
    let list = [];
    const draw = async () => {
      el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
      el.querySelector('.bgp-q').hidden = tab !== 'images';
      if (tab === 'colors') {
        body.innerHTML = `<div class="bgp-g">${Object.entries(GRADS).map(([k, g]) => `<button type="button" class="bgp-i" data-grad="${k}" style="background:linear-gradient(180deg,${g[0]},${g[1]})"><span>${esc(t(g[2]))}</span></button>`).join('')}</div>`;
        return;
      }
      const q = input.value.trim();
      if (!q) { body.innerHTML = `<div class="bgp-msg">${esc(t('Type a place to see photos'))}</div>`; return; }
      body.innerHTML = `<div class="bgp-msg">${esc(t('Loading photos…'))}</div>`;
      const lead = await Photos.lead(q);
      list = await Photos.search(q);
      if (lead && !list.some(x => x.img === lead.img)) list = [lead, ...list];
      if (tab !== 'images') return;
      body.innerHTML = list.length ? `<div class="bgp-g">${list.map((p, i) => `<button type="button" class="bgp-i" data-p="${i}" style="background-image:url(&quot;${esc(Photos.thumb(p.img))}&quot;)"><span>${esc(p.credit)}</span></button>`).join('')}</div>`
        : `<div class="bgp-msg">${esc(navigator.onLine ? t('No photos found') : t('Photos need internet'))}</div>`;
    };
    const done = v => { el.remove(); res(v); };
    el.addEventListener('click', ev => {
      if (ev.target === el || ev.target.closest('[data-x]')) return done(null);
      const tb = ev.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; return draw(); }
      const g = ev.target.closest('[data-grad]'); if (g) return done({ grad: g.dataset.grad });
      const p = ev.target.closest('[data-p]'); if (p) return done(list[+p.dataset.p]);
    });
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); draw(); } });
    input.addEventListener('search', draw);
    el.querySelector('input[type=file]').onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      const img = await shrinkImage(f, 1000);
      if (img) done({ img, credit: '' });
    };
    draw();
  });
}

// ---------- Tạo / sửa chuyến đi ----------
function tripForm(trip) {
  const d = trip ? trip.data : {};
  const st = {
    start: d.start || isoDate(addDays(new Date(), 14)), end: d.end || isoDate(addDays(new Date(), 17)),
    bg: d.bg || null, auto: !d.bg, lat: d.lat, lon: d.lon,
  };
  closeSheet();
  sheetEl = document.createElement('div');
  sheetEl.className = 'sheet-bg';
  sheetEl.innerHTML = `<div class="sheet te" role="dialog" aria-modal="true">
    <div class="te-bg"></div><div class="te-shade"></div>
    <div class="te-h"><button type="button" class="pillbtn glass" data-x>${esc(t('Cancel'))}</button><button type="button" class="pillbtn coral" data-save>${esc(trip ? t('Save') : t('Create trip'))}</button></div>
    <div class="te-body">
      <input class="te-name" value="${esc(d.name || '')}" placeholder="${esc(t('Trip name'))}" autocomplete="off" enterkeyhint="next">
      <label class="te-dest">${icon('map-pin', 'sm')}<input value="${esc(d.destination || '')}" placeholder="${esc(t('Where to? (e.g. Seattle)'))}" autocomplete="off" enterkeyhint="done"></label>
      <div class="te-days"></div><div class="te-range"></div>
      <div class="te-acts"><button type="button" data-dates>${icon('calendar-range')}<span>${esc(t('Change dates'))}</span></button><i></i><button type="button" data-bg>${icon('image')}<span>${esc(t('Background'))}</span></button></div>
      <textarea class="te-notes" rows="2" placeholder="${esc(t('Notes (optional)'))}">${esc(d.notes || '')}</textarea>
      <div class="te-credit"></div>
    </div></div>`;
  document.body.appendChild(sheetEl);
  document.body.style.overflow = 'hidden';
  const s = sheetEl;
  const nameI = $('.te-name', s), destI = $('.te-dest input', s);
  const seed = () => destI.value.trim() || nameI.value.trim();
  const long = x => parseD(x).toLocaleDateString(LOCALE(), { day: 'numeric', month: 'short', year: 'numeric' });
  const paint = () => {
    $('.te-bg', s).setAttribute('style', bgCSS(st.bg, seed()));
    $('.te-days', s).textContent = t('%d days', dayDiff(parseD(st.start), parseD(st.end)) + 1);
    $('.te-range', s).textContent = `${long(st.start)} → ${long(st.end)}`;
    $('.te-credit', s).textContent = st.bg && st.bg.credit ? '📷 ' + st.bg.credit : '';
  };
  paint();
  let timer = null;
  const lookup = () => {
    clearTimeout(timer);
    paint();
    if (!st.auto) return;
    timer = setTimeout(async () => {
      const q = seed(); if (!q) return;
      const r = await Photos.lead(q);
      if (r && st.auto && seed() === q && sheetEl === s) { st.bg = r; paint(); }
    }, 650);
  };
  destI.addEventListener('input', () => { st.lat = st.lon = null; lookup(); });
  nameI.addEventListener('input', () => { if (!destI.value.trim()) lookup(); });
  nameI.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); destI.focus(); } });
  destI.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); destI.blur(); } });
  s.addEventListener('click', async ev => {
    if (ev.target === s || ev.target.closest('[data-x]')) return closeSheet();
    if (ev.target.closest('[data-dates]')) { const r = await pickRange(st.start, st.end); if (r) { [st.start, st.end] = r; paint(); } return; }
    if (ev.target.closest('[data-bg]')) { const r = await pickBg(seed(), st.bg); if (r) { st.bg = r; st.auto = false; paint(); } return; }
    const sv = ev.target.closest('[data-save]');
    if (sv) {
      const name = nameI.value.trim() || Photos.place(destI.value);
      if (!name) { nameI.focus(); nameI.classList.add('bad'); return; }
      sv.disabled = true;
      const dest = destI.value.trim();
      let { lat, lon } = st;
      if (dest && (lat == null || dest !== d.destination)) { try { const r = (await searchPlaces(dest))[0]; if (r) { lat = r.lat; lon = r.lon; } } catch {} }
      if (!dest) { lat = null; lon = null; }
      if (st.auto && !st.bg && seed()) { try { st.bg = await Photos.lead(seed()); } catch {} }
      const saved = Store.put('trip', { ...d, name, destination: dest, start: st.start, end: st.end, notes: $('.te-notes', s).value.trim(), currency: 'USD', lat: lat ?? null, lon: lon ?? null, bg: st.bg || null }, { id: trip && trip.id, tripId: null });
      closeSheet();
      if (!trip) go('#/trip/' + saved.id);
    }
  });
  if (!trip) setTimeout(() => nameI.focus(), 250);
}

// ---------- Menu "…" của chuyến đi ----------
function tripMenu(trip) {
  const items = [
    ['edit', 'pencil', 'Edit name & place'], ['dates', 'calendar-range', 'Change dates'], ['bg', 'image', 'Change background'],
    ['share', 'share-2', 'Invite friends'], ['dup', 'copy', 'Duplicate trip'], ['del', 'trash-2', 'Delete trip'],
  ];
  const el = overlay(`<div class="tmenu" role="menu">${items.map(([k, ic, l]) => `<button type="button" data-m="${k}" class="${k === 'del' ? 'danger' : ''}">${icon(ic)}<span>${esc(t(l))}</span></button>`).join('')}</div>`, 'menu');
  el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-m]');
    if (!b) return el.remove();
    const k = b.dataset.m, d = trip.data;
    if (k === 'del' && !b.dataset.armed) { b.dataset.armed = 1; b.querySelector('span').textContent = t('Delete this trip?'); toast(t('All plans, tickets and expenses of this trip will be deleted.')); return; }
    el.remove();
    if (k === 'edit') return tripForm(trip);
    if (k === 'dates') { const r = await pickRange(d.start, d.end); if (r) Store.put('trip', { ...Store.get(trip.id).data, start: r[0], end: r[1] }, { id: trip.id, tripId: null }); return; }
    if (k === 'bg') { const r = await pickBg(d.destination || d.name, d.bg); if (r) Store.put('trip', { ...Store.get(trip.id).data, bg: r }, { id: trip.id, tripId: null }); return; }
    if (k === 'share') { const r = await Install.shareInvite(Store.family.code, Store.family.name); if (r === 'copied') toast(t('Invite link copied')); return; }
    if (k === 'dup') { const c = Store.put('trip', { ...d, name: `${d.name} (${t('copy')})` }, { tripId: null }); go('#/trip/' + c.id); return; }
    if (k === 'del') { Store.remove(trip.id); go('#/'); }
  });
}

// ---------- Quả địa cầu ở trang chủ ----------
function loadAsset(src) {
  return new Promise((res, rej) => {
    if (src.endsWith('.css')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = src; l.onload = res; l.onerror = rej; document.head.appendChild(l); return; }
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const Globe = {
  el: null, map: null, loading: null, markers: [],
  home: { center: [-98, 36], zoom: 1.25 },
  ensure() {
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.id = 'globe';
      this.el.innerHTML = `<div id="globe-map"></div><div class="gl-ctl"><button type="button" data-g="home" aria-label="Globe">${icon('globe')}</button><i></i><button type="button" data-g="me" aria-label="Me">${icon('navigation')}</button></div>`;
      document.body.prepend(this.el);
      this.el.addEventListener('click', ev => {
        const b = ev.target.closest('[data-g]'); if (!b || !this.map) return;
        if (b.dataset.g === 'home') this.map.flyTo({ ...this.home, bearing: 0, pitch: 0, duration: 1600 });
        else navigator.geolocation && navigator.geolocation.getCurrentPosition(p => this.map.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 10, duration: 2200 }), () => toast(t('Location is off')));
      });
    }
    if (this.loading) return this.loading;
    this.loading = Promise.all([loadAsset('vendor/maplibre-gl.css'), loadAsset('vendor/maplibre-gl.js')]).then(() => {
      try {
        this.map = new maplibregl.Map({
          container: 'globe-map', ...this.home, attributionControl: { compact: true }, maxPitch: 60,
          style: {
            version: 8, projection: { type: 'globe' },
            sources: {
              sat: { type: 'raster', tiles: [ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19, attribution: 'Esri, Maxar, Earthstar Geographics' },
              lbl: { type: 'raster', tiles: [ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19 },
            },
            layers: [{ id: 'sat', type: 'raster', source: 'sat' }, { id: 'lbl', type: 'raster', source: 'lbl' }],
            sky: { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] },
          },
        });
        this.map.on('load', () => this.pins(this._trips || []));
      } catch (e) { console.warn('globe', e); this.el.classList.add('flat'); }
    }).catch(() => this.el.classList.add('flat'));
    return this.loading;
  },
  pins(trips) {
    this._trips = trips;
    if (!this.map) return;
    this.markers.forEach(m => m.remove()); this.markers = [];
    for (const tr of trips) {
      if (tr.data.lat == null || tr.data.lon == null) continue;
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'gpin';
      el.innerHTML = `<span style="${esc(tripBg(tr))}"></span><b>${esc(tr.data.name)}</b>`;
      el.onclick = () => go('#/trip/' + tr.id);
      this.markers.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([tr.data.lon, tr.data.lat]).addTo(this.map));
    }
  },
  resize() { if (this.map) this.map.resize(); },
};

// ---------- Ngăn kéo "Chuyến đi của tôi" ----------
let homeSnap = 'half';
function homeSheet() {
  const sh = $('#hs'); if (!sh) return;
  const H = () => sh.offsetHeight;
  const pos = k => k === 'up' ? 0 : k === 'half' ? Math.round(H() * 0.46) : H() - sh.querySelector('.hs-top').offsetHeight - 6;
  const set = (k, anim = true) => { homeSnap = k; sh.style.transition = anim ? '' : 'none'; sh.style.transform = `translateY(${pos(k)}px)`; sh.dataset.snap = k; };
  set(homeSnap, false);
  let y0 = null, base = 0, last = 0, t0 = 0, dragging = false;
  const body = sh.querySelector('.hs-body');
  const start = (y, ev) => { y0 = y; last = y; t0 = Date.now(); base = pos(homeSnap); dragging = false; };
  const move = (y, ev) => {
    if (y0 == null) return;
    const dy = y - y0;
    if (!dragging) {
      const fromBody = ev && ev.target && ev.target.closest && ev.target.closest('.hs-body');
      if (Math.abs(dy) < 6) return;
      if (fromBody && homeSnap === 'up' && (dy < 0 || body.scrollTop > 0)) { y0 = null; return; }
      dragging = true;
    }
    if (ev && ev.cancelable) ev.preventDefault();
    last = y;
    sh.style.transition = 'none';
    sh.style.transform = `translateY(${Math.max(0, base + dy)}px)`;
  };
  const end = () => {
    if (y0 == null) return;
    const dy = last - y0, v = dy / Math.max(1, Date.now() - t0);
    y0 = null;
    if (!dragging) return;
    sh._dragAt = Date.now();
    const cur = base + dy, order = ['up', 'half', 'down'];
    let k;
    if (Math.abs(v) > 0.5) { const i = order.indexOf(homeSnap) + (v > 0 ? 1 : -1); k = order[Math.max(0, Math.min(2, i))]; }
    else k = order.reduce((a, b) => Math.abs(pos(b) - cur) < Math.abs(pos(a) - cur) ? b : a);
    set(k);
  };
  sh.addEventListener('click', e => { if (Date.now() - (sh._dragAt || 0) < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  sh._set = set;
  sh.addEventListener('touchstart', e => start(e.touches[0].clientY, e), { passive: true });
  sh.addEventListener('touchmove', e => move(e.touches[0].clientY, e), { passive: false });
  sh.addEventListener('touchend', end);
  const grip = sh.querySelector('.hs-top');
  grip.addEventListener('mousedown', e => { start(e.clientY, e); const mm = ev => move(ev.clientY, ev), mu = () => { end(); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); }; addEventListener('mousemove', mm); addEventListener('mouseup', mu); });
  sh.querySelector('.hs-grip').addEventListener('click', () => set(homeSnap === 'up' ? 'down' : homeSnap === 'down' ? 'half' : 'up'));
}
window.addEventListener('resize', () => { const sh = $('#hs'); if (sh && sh._set) sh._set(homeSnap, false); Globe.resize(); });
