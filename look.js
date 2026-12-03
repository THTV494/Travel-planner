// Giao diện: vịt nhảy, ảnh nền chuyến đi, lịch chọn ngày, quả địa cầu ở trang chủ
'use strict';

// ---------- Vịt nhảy hip hop (ghép từ nhiều lớp ảnh) ----------
function duckRig(cls = '') {
  const leg = (x, c) => `<g class="${c}"><rect x="${x - 7}" y="368" width="14" height="52" rx="6" fill="#f5b52e" stroke="#141414" stroke-width="4"/>
    <path d="M-24 8 C-24 -6 24 -6 24 8 L15 3 L8 10 L0 3 L-8 10 L-15 3 Z" transform="translate(${x} 422) scale(1.5)" fill="#f5b52e" stroke="#141414" stroke-width="4" stroke-linejoin="round"/></g>`;
  return `<svg class="duck-rig ${cls}" viewBox="0 0 400 460" aria-hidden="true">
  <ellipse class="dk-shadow" cx="192" cy="440" rx="84" ry="9" fill="rgba(0,0,0,.22)"/>
  <g class="dk-notes"><text x="318" y="150">♪</text><text x="24" y="120">♫</text></g>
  <g class="dk-spin"><g class="dk-sway">
    ${leg(160, 'dk-legL')}${leg(226, 'dk-legR')}
    <g class="dk-bounce">
      <g class="dk-body"><image href="duck-torso.png" width="400" height="400"/></g>
      <g class="dk-armL"><image href="duck-armL.png" width="400" height="400"/></g><g class="dk-armR"><image href="duck-armR.png" width="400" height="400"/></g>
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

// Ảnh nền: chỉ ảnh phong cảnh của thành phố (không lấy ảnh người)
const NOT_SCENE = /portrait|headshot|selfie|\bface\b|\bmask|people|person|\bman\b|\bwoman\b|\bboy\b|\bgirl\b|minister|president|politician|mayor|governor|actor|actress|singer|player|athlete|press|conference|interview|meeting|speech|protest|court|trial|wedding|ceremony|award|signing|visit|official|\bmr\b|\bmrs\b|\bms\b|\bdr\b|logo|flag|coat.of.arms|seal|emblem|map|karte|carte|mapa|locator|location|route|railway|\brail|metro|subway|\bline\b|\bplan\b|atlas|relief|topograph|satellite|district|province|county|boundar|admin|division|montage|collage|diagram|chart|poster|cover|document|\d{3,}x\d{3,}/i;
const wq = async (host, params) => {
  const u = `https://${host}/w/api.php?action=query&format=json&origin=*&` + Object.entries(params).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  return (await fetch(u)).json();
};
const Photos = {
  mem: {},
  place: q => String(q || '').split(',')[0].trim(),
  thumb: url => url.replace(/\/(\d+)px-/, '/330px-'),
  scene: (name, w, h) => /\.jpe?g$/i.test(String(name || '')) && !NOT_SCENE.test(decodeURIComponent(String(name || '')).replace(/[_-]/g, ' ')) && (!w || w >= h * 1.15),
  // Tên thành phố (tiếng Việt hay tiếng Anh) -> bài Wikipedia tiếng Anh về địa danh đó
  async resolve(q) {
    const k = 'r:' + q.toLowerCase(); if (k in this.mem) return this.mem[k];
    let title = null;
    try {
      if (/[^\x00-\x7f]/.test(q)) {
        const j = await wq('vi.wikipedia.org', { generator: 'search', gsrsearch: q, gsrlimit: 3, prop: 'langlinks|coordinates', lllang: 'en' });
        const ps = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index);
        const p = ps.find(x => x.coordinates && x.langlinks) || ps.find(x => x.langlinks);
        if (p) title = p.langlinks[0]['*'];
      }
      if (!title) {
        const j = await wq('en.wikipedia.org', { generator: 'search', gsrsearch: q, gsrlimit: 3, prop: 'coordinates' });
        const ps = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index);
        const p = ps.find(x => x.coordinates); if (p) title = p.title;
      }
    } catch {}
    return (this.mem[k] = title);
  },
  async lead(q) {
    const parts = String(q || '').split(',').map(x => x.trim()).filter(Boolean);
    const r = await this.leadOne(parts[0]);
    return r || (parts[1] ? this.leadOne(parts[1]) : null);
  },
  async leadOne(q) {
    q = this.place(q); if (!q) return null;
    const k = 'lead:' + q.toLowerCase(); if (k in this.mem) return this.mem[k];
    try {
      const title = await this.resolve(q);
      let r = null;
      if (title) {
        const j = await wq('en.wikipedia.org', { redirects: 1, prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: 1280, titles: title });
        const p = Object.values((j.query && j.query.pages) || {})[0];
        const th = p && p.thumbnail;
        if (th && !/\.svg/i.test(th.source) && this.scene(p.pageimage, th.width, th.height)) r = { img: th.source, credit: 'Wikipedia' };
      }
      if (!r) r = (await this.search(q))[0] || null;
      return (this.mem[k] = r);
    } catch { return null; }
  },
  async search(q) {
    q = String(q || '').trim(); if (!q) return [];
    const k = 's:' + q.toLowerCase(); if (this.mem[k]) return this.mem[k];
    const name = (await this.resolve(this.place(q))) || q;
    const run = async s => {
      const j = await wq('commons.wikimedia.org', { generator: 'search', gsrnamespace: 6, gsrlimit: 40, gsrsearch: s + ' filetype:bitmap', prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiextmetadatafilter: 'Artist', iiurlwidth: 1280 });
      return Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index).map(p => {
        const ii = p.imageinfo && p.imageinfo[0];
        if (!ii || !ii.thumburl || ii.width < 1000 || !this.scene(p.title, ii.width, ii.height)) return null;
        const artist = ((ii.extmetadata && ii.extmetadata.Artist && ii.extmetadata.Artist.value) || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        return { img: ii.thumburl, credit: artist.slice(0, 32) || 'Wikimedia' };
      }).filter(Boolean);
    };
    let out = [];
    for (const s of [`intitle:"${name}" skyline`, `intitle:"${name}" panorama`, `intitle:"${name}" view`, `"${name}" landscape`]) {
      try { out = out.concat(await run(s)); } catch {}
      if (out.length >= 18) break;
    }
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
    const r = await Photos.lead(d.city || d.destination || d.name);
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
    bg: d.bg || null, auto: !d.bg, lat: d.lat, lon: d.lon, photoQ: d.city || null,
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
      <div class="te-sug" hidden></div>
      <div class="te-days"></div><div class="te-range"></div>
      <div class="te-acts"><button type="button" data-dates>${icon('calendar-range')}<span>${esc(t('Change dates'))}</span></button><i></i><button type="button" data-bg>${icon('image')}<span>${esc(t('Background'))}</span></button></div>
      <textarea class="te-notes" rows="2" placeholder="${esc(t('Notes (optional)'))}">${esc(d.notes || '')}</textarea>
      <div class="te-credit"></div>
    </div></div>`;
  document.body.appendChild(sheetEl);
  document.body.style.overflow = 'hidden';
  const s = sheetEl;
  const nameI = $('.te-name', s), destI = $('.te-dest input', s);
  const seed = () => st.photoQ || destI.value.trim() || nameI.value.trim();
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
  const sug = $('.te-sug', s);
  let sTimer = null, sRes = [];
  const suggest = () => {
    clearTimeout(sTimer);
    const q = destI.value.trim();
    if (q.length < 3) { sug.hidden = true; return; }
    sTimer = setTimeout(async () => {
      try { sRes = await searchAny(q); } catch { sRes = []; }
      if (destI.value.trim() !== q) return;
      sug.innerHTML = sRes.map((r, i) => `<button type="button" data-sug="${i}">${icon('map-pin', 'sm')}<span><b>${esc(r.name)}</b><small>${esc(r.address)}</small></span></button>`).join('');
      sug.hidden = !sRes.length;
    }, 600);
  };
  sug.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sug]'); if (!b) return;
    const r = sRes[+b.dataset.sug];
    destI.value = r.name;
    st.lat = r.lat; st.lon = r.lon; st.city = r.city || '';
    st.photoQ = r.city ? `${r.city}${r.state ? ', ' + r.state : ''}` : (r.state || r.name);
    sug.hidden = true; destI.blur();
    lookup();
  });
  destI.addEventListener('input', () => { st.lat = st.lon = null; st.photoQ = null; lookup(); suggest(); });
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
      if (dest && lat == null) { try { const r = (await searchPlaces(dest))[0]; if (r) { lat = r.lat; lon = r.lon; } } catch {} }
      if (!dest) { lat = null; lon = null; }
      if (st.auto && !st.bg && seed()) { try { st.bg = await Photos.lead(seed()); } catch {} }
      const saved = Store.put('trip', { ...d, name, destination: dest, start: st.start, end: st.end, notes: $('.te-notes', s).value.trim(), currency: 'USD', lat: lat ?? null, lon: lon ?? null, city: st.photoQ || d.city || null, bg: st.bg || null }, { id: trip && trip.id, tripId: null });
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

// ---------- Icon vẽ tay kiểu sketch cho các hạng mục ----------
const DOODLE_STROKE = 'stroke="#4b3d38" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const DOODLES = {
  itinerary: `<path d="M10 16 L24 11 L40 17 L54 12 L54 48 L40 53 L24 47 L10 52 Z" fill="#f6e3c4"/><path d="M24 11 L24 47 M40 17 L40 53" fill="none"/>
    <path d="M15 42 C22 36 26 41 31 33 S40 27 44 26" fill="none" stroke="#e0614f" stroke-dasharray="3 4"/>
    <path d="M46 13c-5 0-8 4-6 9l6 9 6-9c2-5-1-9-6-9z" fill="#f07a68"/><circle cx="46" cy="20" r="2.2" fill="#fff"/>`,
  map: `<circle cx="31" cy="34" r="20" fill="#a9c8ec"/>
    <path d="M17 28c5-3 9 1 12-1s4 6 0 9-6 6-3 10c-4 1-9-4-10-9" fill="#93cf86"/>
    <path d="M36 16c3 3 1 6 4 8s7 1 8 5c-3 2-6 1-8 4s1 7-3 9c-2-3-5-5-3-9s-4-6-2-10" fill="#93cf86"/>
    <path d="M49 6c-4 0-6.5 3-5 7l5 7 5-7c1.5-4-1-7-5-7z" fill="#f07a68"/><circle cx="49" cy="11.5" r="1.8" fill="#fff"/>`,
  budget: `<rect x="8" y="22" width="42" height="30" rx="7" fill="#f3b8a6"/><path d="M8 29h36a6 6 0 0 1 6 6" fill="none"/>
    <rect x="36" y="32" width="18" height="12" rx="4" fill="#fbd9cd"/><circle cx="43" cy="38" r="2" fill="#4b3d38"/>
    <circle cx="48" cy="15" r="8" fill="#f7cf5a"/><path d="M48 10.5v9M51 12.3c-1-1.6-5.5-1.6-5.5.6s5.5 1 5.5 3.3-4.4 2.3-5.6.6" fill="none" stroke-width="1.8"/>
    <circle cx="16" cy="13" r="2" fill="#f7cf5a" stroke-width="1.6"/>`,
  packing: `<path d="M25 19v-6h14v6" fill="none"/><rect x="15" y="19" width="34" height="33" rx="7" fill="#f4a3b4"/>
    <path d="M24 25v21M32 25v21M40 25v21" fill="none" stroke="#b85a70" stroke-width="2"/>
    <circle cx="22" cy="55.5" r="2.8" fill="#4b3d38"/><circle cx="42" cy="55.5" r="2.8" fill="#4b3d38"/>
    <path d="M52 10l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#f7cf5a" stroke-width="1.4"/>`,
  flights: `<path d="M6 46v-6c0-3 2-5 5-5h5l7-9h16c3 0 5 1 6 3l5 10c3 0 5 2 5 5v2c0 2-1 3-3 3H9c-2 0-3-1-3-3z" fill="#8fd3c7"/>
    <path d="M26 30h12l4 8H21z" fill="#e8f7ff"/><path d="M32 30v8" fill="none"/>
    <circle cx="18" cy="49" r="5.5" fill="#4b3d38"/><circle cx="18" cy="49" r="1.8" fill="#fff" stroke="none"/>
    <circle cx="44" cy="49" r="5.5" fill="#4b3d38"/><circle cx="44" cy="49" r="1.8" fill="#fff" stroke="none"/>
    <path d="M8 22c6-8 14-11 22-11" fill="none" stroke-dasharray="2.5 4" stroke-width="1.8"/>
    <g transform="translate(34 2) scale(1.05)"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" fill="#f6e3c4" stroke-width="1.9"/></g>`,
  hotels: `<rect x="14" y="22" width="32" height="30" rx="2" fill="#f2c08f"/><rect x="15" y="12" width="30" height="10" rx="2.5" fill="#f7dcb8"/>
    <text x="30" y="19.6" font-size="7" font-weight="800" text-anchor="middle" fill="#4b3d38" stroke="none" font-family="system-ui,sans-serif">HOTEL</text>
    <g fill="#fff8ea" stroke-width="1.8"><rect x="18" y="27" width="5" height="5" rx="1"/><rect x="27.5" y="27" width="5" height="5" rx="1"/><rect x="37" y="27" width="5" height="5" rx="1"/><rect x="18" y="36" width="5" height="5" rx="1"/><rect x="37" y="36" width="5" height="5" rx="1"/></g>
    <path d="M26 52v-9h8v9" fill="#c98a55"/><path d="M46 52c-1-5 3-7 5-5 1-4 6-3 6 1 2 0 3 3 1 4z" fill="#9ad08a"/><path d="M6 53h53" fill="none"/>`,
};
const doodle = k => `<svg class="doodle" viewBox="0 0 64 64" aria-hidden="true"><g ${DOODLE_STROKE}>${DOODLES[k] || ''}</g></svg>`;
