// Travel Planner – web app kế hoạch du lịch cho nhóm bạn đi chung
'use strict';

// ---------- Tiện ích ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const parseD = s => (!s ? null : s.length === 10 ? new Date(s + 'T00:00') : new Date(s));
const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const dayDiff = (a, b) => Math.round((sod(b) - sod(a)) / 86400000);
const pad = n => String(n).padStart(2, '0');
const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isoDT = d => `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

const fmt = {
  money(v, cur) {
    const zero = ['VND', 'JPY', 'KRW', 'TWD'].includes(cur);
    cur = 'USD';
    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: zero ? 0 : 2 }).format(v || 0); }
    catch { return (v || 0).toLocaleString() + ' ' + cur; }
  },
  day: d => d ? d.toLocaleDateString(LOCALE(), { weekday: 'short', day: 'numeric', month: 'short' }) : '',
  date: d => d ? d.toLocaleDateString(LOCALE(), { day: 'numeric', month: 'short', year: 'numeric' }) : '',
  dm: d => d ? d.toLocaleDateString(LOCALE(), { day: 'numeric', month: 'numeric' }) : '',
  wd: d => d ? d.toLocaleDateString(LOCALE(), { weekday: 'short' }) : '',
  time: d => d ? d.toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' }) : '',
  dt: d => d ? `${fmt.day(d)}, ${fmt.time(d)}` : '',
  ago(ms) {
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 60) return t('just now');
    try {
      const rtf = new Intl.RelativeTimeFormat(LOCALE(), { numeric: 'auto' });
      if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
      if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
      return rtf.format(-Math.round(s / 86400), 'day');
    } catch { return ''; }
  },
};
const CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'KRW', 'THB', 'SGD', 'GBP', 'AUD', 'CNY', 'TWD', 'HKD'];
const COLORS = ['#216bd9', '#ff7a54', '#0a9966', '#8b5cf6', '#e0457b', '#0891b2', '#d97706', '#475569'];

const CATS = {
  activity: { sightseeing: ['camera', 'Sightseeing'], food: ['utensils', 'Food'], transport: ['bus', 'Transport'], hotel: ['bed-double', 'Hotel'], shopping: ['shopping-bag', 'Shopping'], activity: ['footprints', 'Activity'], other: ['star', 'Other'] },
  expense: { flight: ['plane', 'Flights'], lodging: ['bed-double', 'Lodging'], food: ['utensils', 'Food'], transport: ['car', 'Transport'], tickets: ['ticket', 'Tickets'], shopping: ['shopping-bag', 'Shopping'], other: ['package', 'Other'] },
  pack: { documents: ['file-text', 'Documents'], clothes: ['shirt', 'Clothes'], toiletries: ['droplet', 'Toiletries'], electronics: ['zap', 'Electronics'], health: ['heart-pulse', 'Health'], other: ['package', 'Other'] },
};
const catIcon = (g, k) => (CATS[g][k] || CATS[g].other)[0];
const catName = (g, k) => t((CATS[g][k] || CATS[g].other)[1]);
const catOptions = g => Object.entries(CATS[g]).map(([v, [, l]]) => ({ v, l: t(l) }));

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg; document.body.appendChild(el);
  setTimeout(() => el.remove(), Math.max(2400, String(msg).length * 70));
}

function hashCode(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) & 0xffff; return h; }
const PALETTES = [['#3d6fe6', '#7aa7ff'], ['#f2734d', '#f9b24c'], ['#1a8066', '#66bf80'], ['#5a40a6', '#d96699'], ['#00598c', '#4db3e6']];
const ARTS = ['plane', 'mountain', 'sailboat', 'building-2', 'tent-tree', 'map'];
// ---------- Giao diện theo điểm đến ----------
const W = (o = .35) => `fill="#fff" opacity="${o}"`;
const ART = {
  seattle: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><path d="M20 120 L95 46 L170 120Z" ${W(.32)}/><path d="M80 61 L95 46 L110 61 L102 57 L95 64 L88 57Z" ${W(.9)}/>
    <g ${W(.85)}><path d="M178 34 L182 34 L186 120 L174 120Z"/><path d="M164 34 Q180 22 196 34 Q180 40 164 34Z"/><rect x="179" y="8" width="2" height="18"/><rect x="176" y="60" width="8" height="2"/></g>
    <g ${W(.55)}><path d="M8 120 L20 86 L32 120Z"/><path d="M28 120 L38 96 L48 120Z"/><path d="M196 120 L207 92 L218 120Z"/></g></svg>`,
  beach: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><circle cx="160" cy="36" r="20" ${W(.55)}/>
    <path d="M0 96 Q27 86 55 96 T110 96 T165 96 T220 96 V120 H0Z" ${W(.4)}/><path d="M0 108 Q27 100 55 108 T110 108 T165 108 T220 108 V120 H0Z" ${W(.6)}/>
    <g ${W(.8)}><path d="M58 100 Q62 70 54 44 L58 43 Q68 70 63 100Z"/><path d="M56 44 Q40 34 26 42 Q42 38 56 47Z"/><path d="M56 44 Q72 30 88 38 Q72 36 57 47Z"/><path d="M56 44 Q50 26 38 22 Q52 30 55 46Z"/><path d="M56 44 Q66 24 80 22 Q66 30 58 46Z"/></g></svg>`,
  mountain: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><path d="M30 120 L95 40 L160 120Z" ${W(.32)}/><path d="M100 120 L155 58 L210 120Z" ${W(.45)}/>
    <path d="M82 56 L95 40 L108 56 L100 52 L95 58 L90 52Z" ${W(.9)}/><g ${W(.7)}><path d="M14 120 L26 88 L38 120Z"/><path d="M180 120 L192 92 L204 120Z"/><path d="M40 120 L49 98 L58 120Z"/></g></svg>`,
  snow: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><path d="M20 120 L90 44 L160 120Z" ${W(.35)}/><path d="M110 120 L160 64 L210 120Z" ${W(.5)}/>
    <g ${W(.9)}><circle cx="40" cy="30" r="3"/><circle cx="70" cy="18" r="2"/><circle cx="130" cy="26" r="3"/><circle cx="180" cy="20" r="2.5"/><circle cx="200" cy="48" r="2"/><circle cx="20" cy="62" r="2"/><circle cx="150" cy="44" r="2"/></g></svg>`,
  city: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><g ${W(.35)}><rect x="10" y="70" width="26" height="50"/><rect x="40" y="40" width="22" height="80"/><rect x="66" y="58" width="30" height="62"/><rect x="100" y="24" width="20" height="96"/><rect x="124" y="64" width="26" height="56"/><rect x="154" y="44" width="24" height="76"/><rect x="182" y="76" width="30" height="44"/></g>
    <g ${W(.75)}><rect x="45" y="50" width="4" height="4"/><rect x="53" y="62" width="4" height="4"/><rect x="105" y="36" width="4" height="4"/><rect x="111" y="52" width="4" height="4"/><rect x="160" y="56" width="4" height="4"/><rect x="168" y="70" width="4" height="4"/></g><circle cx="190" cy="26" r="9" ${W(.6)}/></svg>`,
  sun: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><circle cx="150" cy="44" r="24" ${W(.6)}/><path d="M0 104 Q60 76 120 100 T220 92 V120 H0Z" ${W(.35)}/><path d="M0 114 Q70 96 140 112 T220 108 V120 H0Z" ${W(.55)}/></svg>`,
  travel: `<svg class="hero-art" viewBox="0 0 220 120" aria-hidden="true"><g ${W(.45)}><ellipse cx="50" cy="90" rx="34" ry="12"/><ellipse cx="74" cy="82" rx="20" ry="13"/><ellipse cx="176" cy="104" rx="36" ry="11"/></g>
    <path d="M10 70 C 70 30, 130 90, 200 40" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round" opacity=".8"/>
    <g transform="translate(150 22) rotate(-16)" ${W(.9)}><ellipse cx="22" cy="10" rx="24" ry="7"/><path d="M16 9 L4 -8 L11 -8 L28 8Z"/><path d="M16 12 L6 28 L13 28 L28 13Z"/></g></svg>`,
};
const THEMES = {
  seattle: { c: ['#1f8a78', '#5bb5ad'], d: '#16705f', icon: 'tent-tree', vi: 'Seattle mưa phùn & rừng thông', en: 'Rainy Seattle & evergreens' },
  beach: { c: ['#0aa5b8', '#5fd3c6'], d: '#08808f', icon: 'sailboat', vi: 'Biển xanh, nắng vàng', en: 'Sun, sea & sand' },
  mountain: { c: ['#2f9160', '#86c995'], d: '#22744b', icon: 'mountain', vi: 'Núi rừng mát lành', en: 'Fresh mountain air' },
  snow: { c: ['#4f86d6', '#a5c6f3'], d: '#3768b3', icon: 'cloud-snow', vi: 'Xứ tuyết', en: 'Snowy escape' },
  city: { c: ['#7b5cf0', '#c28ef0'], d: '#5d43cc', icon: 'building-2', vi: 'Thành phố sôi động', en: 'Big city lights' },
  sun: { c: ['#f0864a', '#f7c45f'], d: '#c75f24', icon: 'sun', vi: 'Nắng ấm', en: 'Sunny days' },
  travel: { c: ['#5b8cff', '#9cc3ff'], d: '#3d6fe6', icon: 'plane', vi: '', en: '' },
};
const THEME_WORDS = [
  ['seattle', 'seattle tacoma rainier bellevue redmond everett olympia "pike place"'],
  ['snow', 'snow tuyet ski aspen vail whistler hokkaido sapporo lapland iceland reykjavik tromso "lake tahoe" "mammoth"'],
  ['beach', 'bien beach island dao bay "da nang" "nha trang" "phu quoc" "quy nhon" "vung tau" "mui ne" "con dao" "ha long" hawaii honolulu maui kauai cancun bali phuket krabi miami "san diego" malibu maldives boracay cebu palawan "puerto rico" bahamas "key west" santorini mykonos okinawa jeju "gold coast"'],
  ['mountain', 'nui mountain "sa pa" sapa "da lat" dalat "ha giang" "moc chau" "tam dao" portland vancouver denver colorado banff jasper yosemite yellowstone "grand teton" glacier alaska montana utah zion alps swiss switzerland interlaken zermatt "lake louise" "great smoky" "big sur" rainforest forest'],
  ['sun', 'desert "las vegas" vegas phoenix arizona sedona "palm springs" dubai "abu dhabi" morocco marrakech egypt cairo "death valley" "joshua tree" texas austin houston dallas "san antonio" mexico'],
  ['city', 'city "new york" nyc manhattan paris london tokyo osaka kyoto seoul busan singapore "hong kong" "ha noi" hanoi "sai gon" saigon "ho chi minh" hcm bangkok chicago "los angeles" "san francisco" boston "washington dc" taipei shanghai beijing berlin rome madrid barcelona amsterdam toronto montreal sydney melbourne'],
];
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
function destTheme(seed) {
  const s = ' ' + fold(seed).replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (const [k, words] of THEME_WORDS) {
    const list = words.match(/"[^"]+"|\S+/g).map(w => w.replace(/"/g, ''));
    if (list.some(w => s.includes(' ' + w + ' '))) return { k, ...THEMES[k], art: ART[k] };
  }
  const p = PALETTES[hashCode(String(seed || '')) % PALETTES.length];
  return { k: 'travel', ...THEMES.travel, c: p, d: p[0], icon: ARTS[hashCode(String(seed || '') + 'x') % ARTS.length], art: ART.travel };
}
const tripTheme = trip => destTheme(`${trip.data.destination || ''} ${trip.data.name || ''}`);
function coverStyle(seed) { const p = destTheme(seed).c; return `background:linear-gradient(135deg,${p[0]},${p[1]})`; }
const coverArt = seed => destTheme(seed).icon;
function applyTheme(th) {
  const b = document.body;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!th) { b.classList.remove('themed'); if (meta) meta.content = '#141414'; return; }
  b.classList.add('themed');
  b.style.setProperty('--th1', th.c[0]); b.style.setProperty('--th2', th.c[1]); b.style.setProperty('--thd', th.d);
  if (meta) meta.content = th.c[0];
}

// ---------- Thành viên ----------
const member = id => Store.members.find(m => m.user_id === id);
const memberName = id => { const m = member(id); return m ? m.name : (id || ''); };
const avatar = (id, size = '') => { const m = member(id) || { name: id || '?', color: '#9aa7c7' }; return `<span class="avatar ${size}" style="background:${esc(m.color || '#5b8cff')}" title="${esc(m.name)}">${esc((m.name || '?').slice(0, 1).toUpperCase())}</span>`; };

// ---------- Truy vấn chuyến đi ----------
function tripDays(trip) {
  const s = parseD(trip.data.start), e = parseD(trip.data.end) || s;
  if (!s) return [];
  const n = Math.max(dayDiff(s, e) + 1, 1);
  return Array.from({ length: Math.min(n, 60) }, (_, i) => addDays(sod(s), i));
}
const tripPast = trip => { const e = parseD(trip.data.end || trip.data.start); return e && sod(e) < sod(new Date()); };
const tripOngoing = trip => { const s = parseD(trip.data.start); return s && s <= new Date() && !tripPast(trip); };
const spent = trip => Store.list('expense', trip.id).reduce((a, e) => a + (+e.data.amount || 0), 0);
function countdownTarget(trip) {
  const f = Store.list('flight', trip.id).map(x => ({ x, d: parseD(x.data.dep) })).filter(o => o.d && o.d > new Date()).sort((a, b) => a.d - b.d)[0];
  return f ? { date: f.d, flight: f.x } : { date: parseD(trip.data.start), flight: null };
}

// ---------- Khung trang ----------
const app = $('#app');
let route = [];
let renderQueued = false;
const keepMaps = {};  // bản đồ Leaflet giữ lại giữa các lần vẽ

function go(h) { location.hash = h; }
function back() { if (history.length > 1) history.back(); else go('#/'); }

function bar(title, right = '') {
  return `<header class="bar"><button class="btn-i" data-act="back" aria-label="Back">${icon('chevron-left')}</button><h1>${esc(title)}</h1>${right || '<span class="spacer"></span>'}</header>`;
}
const addBtn = act => `<button class="btn-i" data-act="${act}" aria-label="${esc(t('Add'))}">${icon('plus')}</button>`;
function empty(ic, title, msg = '') { return `<div class="empty">${icon(ic)}<h4>${esc(title)}</h4>${msg ? `<div class="small">${esc(msg)}</div>` : ''}</div>`; }

function syncPill() {
  const s = Store.status;
  const label = { local: t('Personal mode – data stays on this device'), offline: t('Offline – changes will sync later'), syncing: t('Syncing…'), synced: t('Synced'), error: t('Something went wrong') }[s];
  const short = { local: 'Offline', offline: 'Offline', syncing: '…', synced: t('Synced'), error: '!' }[s];
  return `<button class="sync ${s}" data-act="family" title="${esc(label)}"><i></i>${icon('users', 'sm')} ${esc(Store.family ? (s === 'synced' ? String(Store.members.length || '') : short) : t('Group'))}</button>`;
}

function render() {
  renderQueued = false;
  route = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const [a, id, sub] = route;
  let view;
  const themeTrip = Store.family && a === 'trip' ? Store.get(id) : null;
  applyTheme(themeTrip ? tripTheme(themeTrip) : null);
  if (!Store.family) view = Gate();
  else if (!a) view = Home();
  else if (a === 'trip') {
    const trip = Store.get(id);
    if (!trip) { go('#/'); return; }
    view = ({ undefined: TripView, itinerary: Itinerary, map: PlacesMap, budget: Budget, packing: Packing, flights: Flights, hotels: Hotels, cars: Cars, photos: AlbumPage }[sub] || TripView)(trip);
  } else if (a === 'group' || a === 'family') view = Group();
  else view = Home();

  // Giữ bản đồ cũ nếu vẫn ở cùng trang
  const key = location.hash;
  const oldMap = document.getElementById('map');
  app.innerHTML = view.html;
  const holder = document.getElementById('map');
  if (holder && oldMap && keepMaps[key] && oldMap !== holder) holder.replaceWith(oldMap);
  for (const k of Object.keys(keepMaps)) if (k !== key) { keepMaps[k].remove(); delete keepMaps[k]; }
  document.body.classList.toggle('on-home', !!Store.family && !a);
  document.body.classList.toggle('on-trip', !!Store.family && a === 'trip' && !sub);
  const bgTrip = Store.family && a === 'trip' ? Store.get(id) : null;
  document.body.classList.toggle('photo-bg', !!bgTrip);
  if (bgTrip) document.body.style.setProperty('--trip-photo', tripBg(bgTrip).replace(/^background:/, '')); else document.body.style.removeProperty('--trip-photo');
  if (view.mount) view.mount();
  tickCountdowns();
}
function queueRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(render);
}

// ---------- Đếm ngược ----------
function countdownHTML(trip) {
  const tg = countdownTarget(trip);
  const label = tg.flight ? t('Countdown to departure') : t('Countdown to trip');
  const route = tg.flight ? `${esc(tg.flight.data.from || '')} → ${esc(tg.flight.data.to || '')}` : '';
  return `<div data-cd="${tg.date ? tg.date.getTime() : ''}" data-trip="${trip.id}">
    <div class="cd-label"><span>${icon(tg.flight ? 'plane-takeoff' : 'hourglass', 'sm')} ${esc(label)}</span><span>${route}</span></div>
    <div class="cd"><div><b>--</b><span>${t('days')}</span></div><div><b>--</b><span>${t('hours')}</span></div><div><b>--</b><span>${t('min')}</span></div><div><b>--</b><span>${t('sec')}</span></div></div>
    <div class="cd-done" hidden></div></div>`;
}
function tickCountdowns() {
  document.querySelectorAll('[data-cd]').forEach(el => {
    const target = +el.dataset.cd;
    const left = (target - Date.now()) / 1000;
    const grid = el.querySelector('.cd'), lab = el.querySelector('.cd-label'), done = el.querySelector('.cd-done');
    if (!target || left <= 0) {
      const trip = Store.get(el.dataset.trip);
      grid.hidden = true; lab.hidden = true; done.hidden = false;
      done.innerHTML = `<b>${icon(trip && tripPast(trip) ? 'circle-check' : 'sun')} ${esc(trip && tripPast(trip) ? t('Trip completed') : trip && tripOngoing(trip) ? t('Trip in progress') : t('Have a great trip!'))}</b>`;
      return;
    }
    const v = [Math.floor(left / 86400), Math.floor(left % 86400 / 3600), Math.floor(left % 3600 / 60), Math.floor(left % 60)];
    grid.querySelectorAll('b').forEach((b, i) => { b.textContent = pad(v[i]); });
  });
}
setInterval(tickCountdowns, 1000);

// ---------- Trang chủ ----------
function startsIn(trip) {
  const s = parseD(trip.data.start), n = s ? dayDiff(new Date(), s) : 0;
  if (tripPast(trip)) return t('Trip completed');
  if (tripOngoing(trip)) return t('Trip in progress');
  return n === 0 ? t('Starts today') : n === 1 ? t('Starts tomorrow') : t('Starts in %d days', n);
}
const shortRange = d => { const o = { day: 'numeric', month: 'short' }, a = parseD(d.start), b = parseD(d.end); return a ? `${a.toLocaleDateString(LOCALE(), o)} → ${(b || a).toLocaleDateString(LOCALE(), o)}` : ''; };
let homeYear = null;
function Home() {
  const all = Store.list('trip').sort((a, b) => (a.data.start || '').localeCompare(b.data.start || ''));
  const years = [...new Set(all.map(x => (x.data.start || '').slice(0, 4)).filter(Boolean))].sort();
  if (homeYear && !years.includes(homeYear)) homeYear = null;
  const trips = homeYear ? all.filter(x => (x.data.start || '').startsWith(homeYear)) : all;
  const upcoming = trips.filter(x => !tripPast(x));
  const past = trips.filter(tripPast).reverse();
  const sec = (title, list) => list.length ? `<div class="hs-sec"><span>${esc(title)}</span><i></i></div>${list.map((x, i) => tripCard(x, i === 0 && title === t('Upcoming'))).join('')}` : '';
  const html = `
  <div class="home-pills">${syncPill()}<button class="pill" data-act="lang">${icon('globe', 'sm')} ${LANG.toUpperCase()}</button></div>
  <section class="home-sheet" id="hs">
    <div class="hs-top"><div class="hs-grip"><i></i></div>
      <div class="hs-head">${duckRig('home-duck')}<h2>${esc(t('My Trips'))}</h2></div>
      ${years.length > 1 ? `<div class="hs-years">${years.map(y => `<button type="button" class="${homeYear === y ? 'on' : ''}" data-year="${y}">${y}</button>`).join('')}</div>` : years.length ? `<div class="hs-years"><button type="button" class="on">${years[0]}</button></div>` : ''}
    </div>
    <div class="hs-body">
      ${!all.length ? `<div class="card">${empty('plane', t('No trips yet'), t('Tap + to create your first trip.'))}
        <div class="stack"><button class="btn coral block" data-act="new-trip">${icon('plus')} ${esc(t('New trip'))}</button></div></div>` : ''}
      ${sec(t('Upcoming'), upcoming)}${sec(t('Past trips'), past)}
    </div>
  </section>
  <button class="fab" data-act="new-trip" aria-label="${esc(t('New trip'))}">${icon('plus')}</button>`;
  return { html, mount: () => { homeSheet(); Globe.ensure(); Globe.pins(all); ensureBg(all); } };
}
function tripCard(trip, withCd) {
  const d = trip.data;
  return `<article class="tcard tap" data-go="#/trip/${trip.id}">
    <div class="tc-img" style="${esc(tripBg(trip))}"></div><div class="tc-shade"></div>
    <div class="tc-txt"><h3>${esc(d.name)}</h3><div>${esc(shortRange(d))}</div><div class="tc-sub">${esc(startsIn(trip))}${d.destination ? ` · ${esc(Photos.place(d.destination))}` : ''}</div></div>
    ${withCd && !tripPast(trip) ? `<div class="tc-cd">${countdownHTML(trip)}</div>` : ''}
  </article>`;
}

// ---------- Chi tiết chuyến đi ----------
function TripView(trip) {
  const d = trip.data, id = trip.id;
  const items = Store.list('activity', id);
  const packs = Store.list('pack', id);
  const tiles = [
    ['itinerary', 'Itinerary', 'list', `${items.length} ${t('activities')}`, '#216bd9'],
    ['map', 'Map', 'map', `${Store.list('place', id).length} ${t('places')}`, '#0a9966'],
    ['budget', 'Shared expenses', 'wallet', `${fmt.money(spent(trip))} ${t('spent')}`, '#ff7a54'],
    ['packing', 'Packing list', 'list-checks', `${packs.filter(p => p.data.packed).length}/${packs.length} ${t('packed')}`, '#8b5cf6'],
    ['flights', 'Transportation', 'plane', `${Store.list('flight', id).length} ${t('flights')} · ${Store.list('car', id).length} ${t('cars')}`, '#0a3d91'],
    ['hotels', 'Hotels', 'bed-double', `${Store.list('hotel', id).length} ${t('bookings')}`, '#0891b2'],
    ['photos', 'Photos', 'image', t('%d photos', Store.list('photo', id).length), '#6c8fb8'],
  ];
  const nextUp = items.filter(i => !i.data.done && parseD(i.data.start) >= sod(new Date())).sort((a, b) => a.data.start.localeCompare(b.data.start)).slice(0, 3);
  const html = `<section class="th">
    <div class="th-bg" style="${esc(tripBg(trip))}"></div><div class="th-shade"></div>
    <div class="th-top"><button class="glass-i" data-act="back" aria-label="Back">${icon('chevron-left')}</button><span class="grow"></span><button class="glass-i" data-act="trip-menu" aria-label="${esc(t('More'))}">${icon('ellipsis')}</button></div>
    <div class="th-txt"><h2>${esc(d.name)}</h2>
      <div class="th-sub">${esc(startsIn(trip))} • ${esc(t('%d-day trip', tripDays(trip).length))}</div>
      <div class="th-range">${esc(shortRange(d))}</div>
      ${d.destination ? `<div class="th-dest">${icon('map-pin', 'sm')} ${esc(d.destination)}</div>` : ''}
      ${d.createdBy ? `<div class="th-by">${esc(t('Created by %@', d.createdBy))}${d.bg && d.bg.credit ? ` · 📷 ${esc(d.bg.credit)}` : ''}</div>` : ''}
    </div>
  </section>
  <div class="wrap th-cd"><div class="card">${countdownHTML(trip)}</div></div>
  <main class="wrap stack">
    <div class="grid2">${tiles.map(([k, n, ic, sub, c]) => `<div class="tile" data-go="#/trip/${id}/${k}">
      <span class="tile-art">${doodle(k)}</span>
      <div class="name">${esc(t(n))}</div><div class="sub">${esc(sub)}</div></div>`).join('')}</div>
    ${nextUp.length ? `<div class="card"><h3>${icon('clock')} ${esc(t('Upcoming'))}</h3><div class="stack">${nextUp.map(i => `<div class="row"><span class="badge sm">${icon(catIcon('activity', i.data.cat), 'sm')}</span><div><div style="font-weight:600">${esc(i.data.title)}</div><div class="small muted">${esc(fmt.dt(parseD(i.data.start)))}</div></div></div>`).join('')}</div></div>` : ''}
    <div class="card" id="wx">${weatherHTML(trip, null)}</div>
    ${d.notes ? `<div class="card"><h3>${icon('file-text')} ${esc(t('Notes'))}</h3><div style="white-space:pre-wrap">${esc(d.notes)}</div></div>` : ''}
  </main>`;
  return { html, mount: () => { loadWeather(trip); ensureBg([trip]); } };
}

// ---------- Thời tiết ----------
const hhmm = s => { const d = s ? new Date(s) : null; return d ? d.toLocaleTimeString(LOCALE(), { hour: 'numeric', minute: '2-digit' }) : '—'; };
const compass = deg => deg == null ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
const uvLabel = u => u == null ? '' : u < 3 ? t('Low') : u < 6 ? t('Moderate') : u < 8 ? t('High') : t('Very high');
async function openWxDay(trip, date) {
  const w = await Weather.cached(trip); if (!w) return;
  const i = w.days.findIndex(x => x.date === date); if (i < 0) return;
  const x = w.days[i], [ic, name, col] = WX(x.code);
  const curH = new Date().toISOString().slice(0, 13);
  const hrs = w.hours.filter(h => h.time.slice(0, 10) === date && (isoDate(new Date()) !== date || h.time.slice(0, 13) >= `${date}T${String(new Date().getHours()).padStart(2, '0')}`));
  const nowISO = isoDate(new Date()) === date ? new Date().toISOString().slice(0, 13) : '';
  const tile = (ico, label, val, sub) => `<div class="wx-tile"><div class="wx-tl">${icon(ico, 'sm')} ${esc(label)}</div><b>${val}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  openSheet(fmt.day(parseD(date)) + ' · ' + (trip.data.destination || '').split(',')[0], `
    <div class="wx-hero"><div class="wx-place">${esc((trip.data.destination || '').split(',')[0])}</div>
      <div class="wx-big">${Math.round((x.hi + x.lo) / 2)}°</div><div>${icon(ic)} ${esc(t(name))}</div>
      <div class="wx-hl">H:${Math.round(x.hi)}°  L:${Math.round(x.lo)}°</div></div>
    ${hrs.length ? `<div class="wx-card"><div class="wx-tl">${icon('clock', 'sm')} ${esc(t('Hourly forecast'))}</div><div class="wx-hours">${hrs.map(h => { const [hic, , hcol] = WX(h.code); const hd = new Date(h.time); return `<div class="${nowISO && h.time.startsWith(nowISO) ? 'now' : ''}"><small>${esc(nowISO && h.time.startsWith(nowISO) ? t('Now') : hd.toLocaleTimeString(LOCALE(), { hour: 'numeric' }))}</small><span style="color:${hcol}">${icon(h.day === 0 && h.code <= 2 ? 'moon-star' : hic)}</span>${h.rain ? `<em>${h.rain}%</em>` : '<em></em>'}<b>${Math.round(h.temp)}°</b></div>`; }).join('')}</div></div>` : ''}
    <div class="wx-grid">
      ${tile('sun', t('Feels like'), `${Math.round(x.feelHi ?? x.hi)}°`, `${t('Low')} ${Math.round(x.feelLo ?? x.lo)}°`)}
      ${tile('cloud-rain', t('Chance of rain'), `${x.rain ?? 0}%`, x.precip != null ? `${x.precip.toFixed(2)} in` : '')}
      ${tile('navigation', t('Wind'), `${Math.round(x.wind ?? 0)} mph`, compass(x.windDir))}
      ${tile('sun', t('UV index'), `${x.uv != null ? Math.round(x.uv) : '—'}`, uvLabel(x.uv))}
      ${tile('sun', t('Sunrise'), esc(hhmm(x.sunrise)), '')}
      ${tile('moon-star', t('Sunset'), esc(hhmm(x.sunset)), '')}
      ${w.now && isoDate(new Date()) === date ? tile('droplet', t('Humidity'), `${Math.round(w.now.hum)}%`, '') : ''}
    </div>
    <div class="small muted" style="text-align:center">${esc(t('Weather data by Open-Meteo.com'))}</div>`);
}

const WX = c => c === 0 ? ['sun', 'Clear', '#f59e0b'] : c <= 2 ? ['cloud-sun', 'Partly cloudy', '#f59e0b'] : c === 3 ? ['cloud', 'Cloudy', '#64748b']
  : c <= 48 ? ['cloud-fog', 'Fog', '#64748b'] : c <= 57 ? ['cloud-drizzle', 'Drizzle', '#3b82f6'] : c <= 67 ? ['cloud-rain', 'Rain', '#2563eb']
  : c <= 77 || c === 85 || c === 86 ? ['cloud-snow', 'Snow', '#60a5fa'] : c <= 82 ? ['cloud-rain', 'Showers', '#2563eb'] : ['cloud-lightning', 'Thunderstorm', '#7c3aed'];
function weatherHTML(trip, w, loading) {
  const head = `<h3>${icon('cloud-sun')} ${esc(t('Weather'))}<span class="grow"></span>${trip.data.lat != null ? `<button class="btn-i" data-act="wx-refresh" aria-label="${esc(t('Refresh'))}" style="color:var(--blue2)">${loading ? '…' : icon('refresh-cw', 'sm')}</button>` : ''}</h3>`;
  if (trip.data.lat == null) return head + `<div class="small muted">${esc(t('Set the destination to see the weather.'))}</div>`;
  if (!w) return head + `<div class="small muted">${esc(loading ? t('Syncing…') : t('Weather unavailable') + '. ' + t('Connect to the internet to load the forecast.'))}</div>`;
  const today = isoDate(new Date());
  const all = w.days.filter(x => x.date >= today);
  const inTrip = all.filter(x => x.date >= trip.data.start && x.date <= (trip.data.end || trip.data.start));
  const days = inTrip.length ? inTrip : all.slice(0, 7);
  const n = w.now;
  return head + (n ? `<div class="wx-now tap" data-wxday="${today}"><span style="color:${WX(n.code)[2]}">${icon(WX(n.code)[0], 'lg')}</span><div class="grow"><div class="wx-now-t">${Math.round(n.temp)}°F</div><div class="small muted">${esc(t(WX(n.code)[1]))} · ${esc(t('Feels like %@', Math.round(n.feel) + '°'))}</div></div>${icon('chevron-right', 'sm')}</div>` : '')
    + `<div class="small muted" style="margin:-4px 0 8px">${esc(inTrip.length ? t('Forecast for your trip') : t('Forecast for the next days'))} · ${esc(trip.data.destination || '')} · ${esc(t('Tap a day for details'))}</div>
    <div class="wx">${days.map(x => { const [ic, , col] = WX(x.code); const dd = parseD(x.date); return `<div class="tap" data-wxday="${x.date}"><div style="font-weight:600">${esc(fmt.wd(dd))}</div><div class="muted" style="font-size:11px">${esc(fmt.dm(dd))}</div><span style="color:${col}">${icon(ic)}</span><b>${Math.round(x.hi)}°</b><span class="muted">${Math.round(x.lo)}°</span>${x.rain ? `<div style="color:#2563eb;font-size:11px">${x.rain}%</div>` : ''}</div>`; }).join('')}</div>
    <div class="small muted" style="margin-top:6px">${esc(t('Updated %@', fmt.ago(w.at)))}</div>`;
}
async function loadWeather(trip, force) {
  const box = $('#wx'); if (!box) return;
  let w = await Weather.cached(trip);
  if ($('#wx')) $('#wx').innerHTML = weatherHTML(trip, w, !w || force);
  if (trip.data.lat == null || (!force && w && Date.now() - w.at < 3 * 3600e3) || !navigator.onLine) { if ($('#wx')) $('#wx').innerHTML = weatherHTML(trip, w); return; }
  try { w = await Weather.refresh(trip); } catch {}
  if ($('#wx')) $('#wx').innerHTML = weatherHTML(trip, w);
}

// ---------- Lịch trình ----------
let selDay = null;
function Itinerary(trip) {
  const days = tripDays(trip);
  const items = Store.list('activity', trip.id).sort((a, b) => (a.data.start || '').localeCompare(b.data.start || ''));
  const dayKey = d => isoDate(d);
  const show = selDay ? days.filter(d => dayKey(d) === selDay) : days;
  const outside = items.filter(i => !days.some(d => dayKey(d) === (i.data.start || '').slice(0, 10)));
  const row = i => {
    const s = parseD(i.data.start), e = parseD(i.data.end);
    return `<div class="li tap ${i.data.done ? 'done' : ''}" data-edit="${i.id}">
      <div style="width:52px;color:var(--blue);font-weight:700;font-size:14px">${esc(fmt.time(s))}${e ? `<div class="small muted" style="font-weight:400">${esc(fmt.time(e))}</div>` : ''}</div>
      <span class="badge sm">${icon(catIcon('activity', i.data.cat), 'sm')}</span>
      <div class="grow"><div class="title">${esc(i.data.title)}</div>${i.data.location ? `<a class="sub loc-link" href="${esc(appleMaps(i.data.location, i.data.address, i.data.lat, i.data.lon, trip))}" target="_blank" rel="noopener">${icon('map-pin', 'sm')} ${esc(i.data.location)}${i.data.address ? `<span class="loc-addr">${esc(i.data.address.split(',').slice(1, 4).join(',').trim())}</span>` : ''}</a>` : ''}${i.data.notes ? `<div class="sub">${esc(i.data.notes)}</div>` : ''}</div>
      ${i.data.location ? `<a class="btn-i dir-btn" href="${esc(appleMaps(i.data.location, i.data.address, i.data.lat, i.data.lon, trip))}" target="_blank" rel="noopener" aria-label="${esc(t('Directions'))}">${icon('navigation', 'sm')}</a>` : ''}
      <button class="tick ${i.data.done ? 'on' : ''}" data-toggle="${i.id}" aria-label="${esc(t('Done'))}">${i.data.done ? icon('check', 'sm') : ''}</button></div>`;
  };
  const html = `${bar(t('Itinerary'), addBtn('add-activity'))}
  <nav class="days"><button class="${!selDay ? 'on' : ''}" data-day="">${esc(t('Everything'))}<small>${days.length} ${esc(t('days'))}</small></button>
    ${days.map((d, i) => `<button class="${selDay === dayKey(d) ? 'on' : ''}" data-day="${dayKey(d)}">${esc(t('Day %d', i + 1))}<small>${esc(fmt.dm(d))}</small></button>`).join('')}</nav>
  <main class="wrap">
    ${show.map(d => { const di = days.indexOf(d); const list = items.filter(i => (i.data.start || '').slice(0, 10) === dayKey(d));
      return `<div class="list-h"><b>${esc(t('Day %d', di + 1))}</b> ${esc(fmt.day(d))}</div><div class="list">${list.map(row).join('') || `<div class="li sub">${esc(t('Nothing planned for this day'))}</div>`}
        <div class="li add-li" data-add-day="${dayKey(d)}">${icon('plus', 'sm')} ${esc(t('New activity'))}</div></div>`; }).join('')}
    ${!selDay && outside.length ? `<div class="list-h"><b>${esc(t('Other'))}</b></div><div class="list">${outside.map(row).join('')}</div>` : ''}
  </main>`;
  return { html };
}
function appleMaps(name, address, lat, lon, trip) {
  if (lat != null && lon != null) return `https://maps.apple.com/?daddr=${lat},${lon}&q=${encodeURIComponent(name || address || '')}`;
  const near = trip && trip.data.lat != null ? `&sll=${trip.data.lat},${trip.data.lon}` : '';
  return `https://maps.apple.com/?daddr=${encodeURIComponent(address || name || '')}${near}`;
}
function activityForm(trip, item, day) {
  const d = item ? item.data : {};
  const start = d.start || `${day || trip.data.start || isoDate(new Date())}T09:00`;
  openForm({
    title: item ? t('Edit activity') : t('New activity'),
    values: { title: d.title, cat: d.cat || 'sightseeing', start, end: d.end || isoDT(new Date(parseD(start).getTime() + 3600e3)), location: { text: d.location || '', address: d.address || '', lat: d.lat ?? null, lon: d.lon ?? null }, notes: d.notes },
    fields: [
      { k: 'title', l: 'Title', req: true }, { k: 'cat', l: 'Category', type: 'select', opts: catOptions('activity') },
      { k: 'start', l: 'Start', type: 'datetime-local' }, { k: 'end', l: 'End', type: 'datetime-local' },
      { k: 'location', l: 'Location', type: 'place', full: true, near: trip.data, ac: { name: 'location' } }, { k: 'notes', l: 'Notes', type: 'textarea' },
    ],
    onSave: v => {
      const L0 = v.location || {};
      const changed = L0.text !== (d.location || '');
      const loc = { location: L0.text || '', address: L0.text ? (changed && L0.lat == null ? '' : L0.address || '') : '', lat: L0.text ? L0.lat ?? null : null, lon: L0.text ? L0.lon ?? null : null };
      if (v.end && v.end < v.start) v.end = v.start;
      Store.put('activity', { ...v, ...loc }, { id: item && item.id, tripId: trip.id });
    },
    onDelete: item && (() => Store.remove(item.id)),
  });
}

// ---------- Bản đồ địa điểm ----------
function PlacesMap(trip) {
  const places = Store.list('place', trip.id).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const html = `${bar(t('Map'), addBtn('add-place'))}
  <main class="wrap stack">
    <div id="map" class="map"></div>
    ${places.length ? `<div class="list">${places.map(p => `<div class="li">
      <span class="badge sm" style="${p.data.visited ? 'color:var(--green)' : ''}">${icon(catIcon('activity', p.data.cat), 'sm')}</span>
      <div class="grow tap" data-focus="${p.id}"><div class="title">${esc(p.data.name)} <a class="apple-link" href="https://maps.apple.com/?q=${encodeURIComponent(p.data.name)}&ll=${p.data.lat},${p.data.lon}" target="_blank" rel="noopener">${esc(t('Apple Maps'))} ›</a></div><div class="sub">${esc((p.data.address || '').split(',').slice(0, 3).join(','))}</div></div>
      <a class="btn-i" href="https://maps.apple.com/?daddr=${p.data.lat},${p.data.lon}&q=${encodeURIComponent(p.data.name)}" target="_blank" rel="noopener" aria-label="${esc(t('Directions'))}">${icon('navigation', 'sm')}</a>
      <button class="tick ${p.data.visited ? 'on' : ''}" data-visit="${p.id}" aria-label="${esc(t('Visited'))}">${p.data.visited ? icon('check', 'sm') : ''}</button>
      <button class="btn-i" data-del-place="${p.id}" aria-label="${esc(t('Delete'))}" style="color:var(--mute)">${icon('trash-2', 'sm')}</button></div>`).join('')}</div>`
      : `<div class="card">${empty('map-pin', t('No places yet'), t('Search and save places to see them on the map.'))}</div>`}
    ${nearHTML(trip)}
  </main>`;
  return {
    html, mount() {
      const pts = places.map(p => ({ lat: p.data.lat, lon: p.data.lon, label: p.data.name, color: p.data.visited ? '#0a9966' : '#216bd9', ic: catIcon('activity', p.data.cat), id: p.id }))
        .concat(Store.list('activity', trip.id).filter(a => a.data.lat != null).map(a => ({ lat: a.data.lat, lon: a.data.lon, label: `${a.data.title} · ${a.data.location}`, color: '#8b5cf6', ic: catIcon('activity', a.data.cat) })))
        .concat(Store.list('hotel', trip.id).filter(h => h.data.lat != null).map(h => ({ lat: h.data.lat, lon: h.data.lon, label: h.data.name, color: '#ff7a54', ic: 'bed-double' })));
      drawMap(pts, trip.data.lat != null ? [trip.data.lat, trip.data.lon] : null);
      nearPins();
    },
  };
}
function pinIcon(color, ic) { return L.divIcon({ className: '', html: `<div class="pin" style="background:${color}">${icon(ic, 'sm')}</div>`, iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] }); }
function drawMap(points, center, people) {
  const key = location.hash;
  const el = document.getElementById('map');
  if (!el || !window.L) { if (el) el.innerHTML = `<div class="empty small">${esc(t('Connect to the internet to load the forecast.').replace(/.*/, 'Map unavailable offline'))}</div>`; return; }
  let st = keepMaps[key];
  if (!st || st.el !== el) {
    const map = L.map(el, { zoomControl: false, attributionControl: true }).setView(center || [39.5, -98.35], center ? 12 : 3);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    st = keepMaps[key] = { el, map, layer: L.layerGroup().addTo(map), fitted: false, markers: {}, remove() { map.remove(); } };
  }
  st.layer.clearLayers(); st.markers = {};
  const all = [];
  points.forEach(p => {
    if (p.lat == null) return;
    const m = L.marker([p.lat, p.lon], { icon: pinIcon(p.color, p.ic) }).bindPopup(esc(p.label)).addTo(st.layer);
    if (p.id) st.markers[p.id] = m;
    all.push([p.lat, p.lon]);
  });
  (people || []).forEach(p => {
    const m = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: `<div class="person-pin" style="background:${esc(p.color)}">${esc(p.initial)}</div>`, iconSize: [38, 38], iconAnchor: [19, 19] }) })
      .bindPopup(`<b>${esc(p.name)}</b><br>${esc(p.when)}`).addTo(st.layer);
    if (p.id) st.markers[p.id] = m;
    all.push([p.lat, p.lon]);
  });
  if (!st.fitted && all.length) { st.map.fitBounds(all, { padding: [40, 40], maxZoom: 14 }); st.fitted = true; }
  setTimeout(() => st.map.invalidateSize(), 50);
}
function placeSearchSheet(trip) {
  const s = openSheet(t('Add place'), `
    <form class="row" id="ps-form"><input id="ps-q" type="search" placeholder="${esc(t('Search for a place'))}" style="flex:1;border:1px solid var(--line);border-radius:10px;padding:12px;font-size:16px;background:var(--card)" autofocus><button class="btn" type="submit">${icon('search')}</button></form>
    <label class="field"><span>${esc(t('Category'))}</span><select id="ps-cat">${catOptions('activity').map(o => `<option value="${o.v}">${esc(o.l)}</option>`).join('')}</select></label>
    <div class="small muted">${esc(t('Searching needs an internet connection. Saved places stay available offline.'))}</div>
    <div id="ps-res"></div>`);
  $('#ps-form', s).onsubmit = async e => {
    e.preventDefault();
    const q = $('#ps-q', s).value.trim(); if (!q) return;
    const box = $('#ps-res', s); box.innerHTML = `<div class="empty">…</div>`;
    try {
      const res = await searchPlaces(q, trip.data.lat != null ? { lat: trip.data.lat, lon: trip.data.lon } : null);
      box.innerHTML = res.length ? `<div class="small muted" style="margin-bottom:6px">${esc(t('Tap a result to save it.'))}</div><div class="list">${res.map((r, i) => `<div class="li tap" data-i="${i}"><span class="badge sm">${icon('map-pin', 'sm')}</span><div class="grow"><div class="title">${esc(r.name)}</div><div class="sub">${esc(r.address)}</div></div>${icon('plus')}</div>`).join('')}</div>` : `<div class="empty">${esc(t('No results'))}</div>`;
      box.querySelectorAll('[data-i]').forEach(el => el.onclick = () => {
        const r = res[+el.dataset.i];
        Store.put('place', { name: r.name, address: r.address, lat: r.lat, lon: r.lon, cat: $('#ps-cat', s).value, visited: false }, { tripId: trip.id });
        closeSheet();
      });
    } catch { box.innerHTML = `<div class="empty">${esc(t('Offline – changes will sync later').split('–')[0])}</div>`; }
  };
}

// ---------- Ngân sách ----------
function splitOf(e) {
  const ids = Store.members.map(m => m.user_id);
  const sp = Array.isArray(e.data.split) && e.data.split.length ? e.data.split : ids;
  return sp.length ? sp : [e.data.paidBy || '?'];
}
// Chia theo cent: phần cent lẻ tính cho người trả (nếu có trong nhóm chia), không bị lệch 0.01
function shareCents(e) {
  const amt = Math.round((+e.data.amount || 0) * 100), payer = e.data.paidBy || '?', sp = [...new Set(splitOf(e))];
  const base = Math.floor(amt / sp.length); let rest = amt - base * sp.length;
  const order = sp.includes(payer) ? [payer, ...sp.filter(x => x !== payer)] : sp;
  const out = {};
  for (const id of order) { out[id] = base + (rest > 0 ? 1 : 0); if (rest > 0) rest--; }
  return out;
}
function balances(ex) {
  const bal = {};
  for (const m of Store.members) bal[m.user_id] = { paid: 0, share: 0 };
  for (const e of ex) {
    const payer = e.data.paidBy || '?';
    (bal[payer] ||= { paid: 0, share: 0 }).paid += Math.round((+e.data.amount || 0) * 100);
    for (const [id, c] of Object.entries(shareCents(e))) (bal[id] ||= { paid: 0, share: 0 }).share += c;
  }
  for (const b of Object.values(bal)) { b.paid /= 100; b.share /= 100; }
  return bal;
}
// Ai nợ ai: mỗi người trả lại đúng người đã trả cho mình, hai người nợ qua lại thì trừ nhau
function settleUp(ex) {
  const owe = {};
  for (const e of ex) {
    const payer = e.data.paidBy || '?';
    for (const [id, c] of Object.entries(shareCents(e))) {
      if (id === payer || !c) continue;
      const k = id < payer ? id + '|' + payer : payer + '|' + id;
      owe[k] = (owe[k] || 0) + (id < payer ? c : -c);
    }
  }
  return Object.entries(owe).filter(([, c]) => c).map(([k, c]) => { const [a, b] = k.split('|'); return c > 0 ? [a, b, c / 100] : [b, a, -c / 100]; })
    .sort((x, y) => y[2] - x[2]);
}
function Budget(trip) {
  const ex = Store.list('expense', trip.id).sort((a, b) => (b.data.date || '').localeCompare(a.data.date || ''));
  const total = spent(trip);
  const bal = balances(ex);
  const rows = Object.entries(bal).filter(([, b]) => b.paid || b.share);
  const settle = settleUp(ex);
  const byCat = Object.keys(CATS.expense).map(k => [k, ex.filter(e => (e.data.cat || 'other') === k).reduce((a, e) => a + (+e.data.amount || 0), 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const html = `${bar(t('Shared expenses'), addBtn('add-expense'))}
  <main class="wrap stack">
    <div class="card on-blue" style="background:linear-gradient(135deg,var(--blue2),color-mix(in srgb,var(--blue2) 60%,#fff));color:#fff">
      <div class="small" style="opacity:.85">${esc(t('Group total'))}</div><div style="font-size:30px;font-weight:800">${esc(fmt.money(total))}</div>
      <div class="small" style="opacity:.85">${esc(t('%d expenses', ex.length))}</div>
    </div>
    ${rows.length ? `<div class="card"><h3>${icon('users')} ${esc(t('Who paid what'))}</h3><div class="list plain">${rows.map(([id, b]) => { const n = b.paid - b.share; return `<div class="li">${avatar(id)}<div class="grow"><div class="title">${esc(memberName(id))}</div><div class="sub">${esc(t('Paid %@', fmt.money(b.paid)))} · ${esc(t('Share %@', fmt.money(b.share)))}</div></div><b class="nowrap" style="color:${Math.abs(n) < 0.01 ? 'var(--muted)' : n > 0 ? 'var(--green)' : 'var(--red)'}">${Math.abs(n) < 0.01 ? '✓' : (n > 0 ? '+' : '−') + esc(fmt.money(Math.abs(n)))}</b></div>`; }).join('')}</div></div>` : ''}
    ${settle.length ? `<div class="card"><h3>${icon('wallet')} ${esc(t('Settle up'))}</h3><div class="stack">${settle.map(([from, to, x]) => `<div class="row settle">${avatar(from, 'sm')}<span class="grow"><b>${esc(memberName(from))}</b> ${esc(t('pays'))} <b>${esc(memberName(to))}</b></span><b class="nowrap">${esc(fmt.money(x))}</b></div>`).join('')}</div></div>` : ''}
    ${byCat.length ? `<div class="card"><h3>${esc(t('By category'))}</h3><div class="stack">${byCat.map(([k, v]) => `<div><div class="row small"><span class="grow">${icon(catIcon('expense', k), 'sm')} ${esc(catName('expense', k))}</span><b>${esc(fmt.money(v))}</b></div><div class="prog" style="margin-top:5px"><i style="width:${v / total * 100}%;background:var(--coral)"></i></div></div>`).join('')}</div></div>` : ''}
    <div class="list-h" style="margin-bottom:-6px">${esc(t('Expenses'))}</div>
    <div class="list">${ex.map(e => `<div class="li tap" data-edit="${e.id}"><span class="badge sm" style="color:var(--coral);background:color-mix(in srgb,var(--coral) 14%,transparent)">${icon(catIcon('expense', e.data.cat), 'sm')}</span>
      <div class="grow"><div class="title">${esc(e.data.title)}</div><div class="sub">${esc(fmt.day(parseD(e.data.date)))}${e.data.paidBy ? ' · ' + esc(t('%@ paid', memberName(e.data.paidBy))) : ''} · ${esc(t('split %d ways', splitOf(e).length))}</div></div><b class="nowrap">${esc(fmt.money(+e.data.amount))}</b></div>`).join('') || `<div class="li sub">${esc(t('No expenses yet'))}</div>`}</div>
  </main>`;
  return { html };
}
function expenseForm(trip, item) {
  const d = item ? item.data : {};
  const ids = Store.members.map(m => m.user_id);
  const payerDefault = d.paidBy && member(d.paidBy) ? d.paidBy : Store.userId;
  openForm({
    title: item ? t('Edit expense') : t('New expense'),
    values: { title: d.title, amount: d.amount, cat: d.cat || 'food', date: d.date || (tripOngoing(trip) ? isoDate(new Date()) : trip.data.start), paidBy: payerDefault, split: Array.isArray(d.split) && d.split.length ? d.split : ids, note: d.note },
    fields: [
      { k: 'title', l: 'Title', req: true }, { k: 'amount', l: `${t('Amount')} (USD)`, type: 'number', req: true, raw: true, money: true },
      { k: 'paidBy', l: 'Paid by', type: 'select', opts: Store.members.map(m => ({ v: m.user_id, l: m.name })) },
      { k: 'split', l: 'Split between', type: 'people' },
      { row: [{ k: 'cat', l: 'Category', type: 'select', opts: catOptions('expense') }, { k: 'date', l: 'Date', type: 'date' }] },
      { k: 'note', l: 'Notes', type: 'textarea' },
    ],
    onSave: v => Store.put('expense', { ...v, amount: +v.amount || 0, split: v.split.length ? v.split : ids }, { id: item && item.id, tripId: trip.id }),
    onDelete: item && (() => Store.remove(item.id)),
  });
}

// ---------- Đồ cần mang ----------
const SUGGEST = [['Passport / ID card', 1, 'documents'], ['Printed tickets', 1, 'documents'], ['Credit card & cash', 1, 'documents'], ['T-shirts', 4, 'clothes'], ['Trousers', 2, 'clothes'], ['Underwear', 4, 'clothes'], ['Pyjamas', 1, 'clothes'], ['Jacket', 1, 'clothes'], ['Toothbrush & toothpaste', 1, 'toiletries'], ['Sunscreen', 1, 'toiletries'], ['Phone charger', 1, 'electronics'], ['Power bank', 1, 'electronics'], ['Travel adapter', 1, 'electronics'], ['Personal medicine', 1, 'health'], ['Face masks', 5, 'health']];
function addSuggestions(trip) {
  const owner = packTab === 'mine' ? Store.userId : null;
  const have = new Set(Store.list('pack', trip.id).filter(p => (p.owner || null) === owner).map(p => p.data.name.toLowerCase()));
  SUGGEST.forEach(([n, q, c]) => { const name = t(n); if (!have.has(name.toLowerCase()) && !have.has(n.toLowerCase()) && !have.has((VI[n] || '').toLowerCase())) Store.put('pack', { name, qty: q, cat: c, packed: false }, { tripId: trip.id, owner }); });
}
let hidePacked = false;
let packTab = 'group';
function Packing(trip) {
  const everything = Store.list('pack', trip.id);
  const mineAll = everything.filter(p => p.owner && p.owner === Store.userId);
  const groupAll = everything.filter(p => !p.owner);
  const all = packTab === 'mine' ? mineAll : groupAll;
  const done = all.filter(p => p.data.packed).length;
  const pct = all.length ? Math.round(done / all.length * 100) : 0;
  const html = `${bar(t('Packing list'))}
  <main class="wrap stack">
    <div class="seg"><button class="${packTab === 'group' ? 'on' : ''}" data-packtab="group">${icon('users', 'sm')} ${esc(t('Group reminders'))} <small>${groupAll.length}</small></button><button class="${packTab === 'mine' ? 'on' : ''}" data-packtab="mine">🔒 ${esc(t('My checklist'))} <small>${mineAll.length}</small></button></div>
    <div class="small muted" style="margin-top:-6px">${esc(packTab === 'mine' ? t('Only you can see this list.') : t('Everyone in the group sees this list.'))}</div>
    <div class="card"><div class="row"><b class="grow">${done}/${all.length} ${esc(t('packed'))}</b><b style="color:var(--blue2)">${pct}%</b></div>
      <div class="prog" style="margin:8px 0 12px"><i style="width:${pct}%;${pct === 100 ? 'background:var(--green)' : ''}"></i></div>
      <label class="row small"><input type="checkbox" id="hide-packed" ${hidePacked ? 'checked' : ''} style="width:20px;height:20px"> ${esc(t('Hide packed items'))}</label></div>
    <form class="card row" id="quick-add" style="padding:10px">
      <input name="name" placeholder="${esc(t('New item'))}" style="flex:1;border:0;background:none;font-size:16px;padding:8px" autocomplete="off">
      <select name="cat" style="border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--card);max-width:40%">${catOptions('pack').map(o => `<option value="${o.v}">${esc(o.l)}</option>`).join('')}</select>
      <button class="btn" style="min-height:40px;padding:8px 12px" type="submit">${icon('plus')}</button></form>
    ${!all.length ? `<div class="card">${empty('package', t('Your packing list is empty'))}</div>` : ''}
    ${Object.keys(CATS.pack).map(c => { const list = all.filter(p => (p.data.cat || 'other') === c && !(hidePacked && p.data.packed)).sort((a, b) => a.data.name.localeCompare(b.data.name));
      return list.length ? `<div><div class="list-h">${icon(catIcon('pack', c), 'sm')} ${esc(catName('pack', c))}</div><div class="list">${list.map(p => `<div class="li ${p.data.packed ? 'done' : ''}">
        <button class="tick ${p.data.packed ? 'on' : ''}" data-pack="${p.id}" aria-label="${esc(t('packed'))}">${p.data.packed ? icon('check', 'sm') : ''}</button>
        <div class="grow title tap" data-edit="${p.id}">${esc(p.data.name)}${p.data.who ? ` <span class="sub">· ${esc(p.data.who)}</span>` : ''}</div>
        <span class="muted nowrap">×${+p.data.qty || 1}</span></div>`).join('')}</div></div>` : ''; }).join('')}
    <button class="btn ghost block" data-act="suggest">${icon('wand-sparkles')} ${esc(t('Add suggested items'))}</button>
  </main>`;
  return {
    html, mount() {
      $('#quick-add').onsubmit = e => {
        e.preventDefault();
        const f = e.target, name = f.name.value.trim(); if (!name) return;
        Store.put('pack', { name, qty: 1, cat: f.cat.value, packed: false }, { tripId: trip.id, owner: packTab === 'mine' ? Store.userId : null });
        setTimeout(() => { const i = $('#quick-add input'); if (i) i.focus(); }, 60);
      };
      $('#hide-packed').onchange = e => { hidePacked = e.target.checked; render(); };
    },
  };
}
function packForm(trip, item) {
  const d = item.data;
  openForm({
    title: t('Edit'), values: { name: d.name, qty: d.qty || 1, cat: d.cat || 'other', who: d.who || '' },
    fields: [{ k: 'name', l: 'Name', req: true }, { k: 'qty', l: 'Quantity', type: 'number' }, { k: 'cat', l: 'Category', type: 'select', opts: catOptions('pack') }, { k: 'who', l: 'Your name', label2: LANG === 'vi' ? 'Của ai' : 'For whom' }],
    onSave: v => Store.put('pack', { ...v, qty: +v.qty || 1 }, { id: item.id }),
    onDelete: () => Store.remove(item.id),
  });
}

// ---------- Vé máy bay ----------
function boardingPass(f) {
  const d = f.data, dep = parseD(d.dep), arr = parseD(d.arr);
  const mins = dep && arr ? Math.max(0, Math.round((arr - dep) / 60000)) : 0;
  return `<article class="card flush tap" data-view-flight="${f.id}" style="${arr && arr < new Date() ? 'opacity:.6' : ''}">
    <div class="bp-top"><span>${icon('plane', 'sm')} ${esc(d.airline || t('Flights'))}</span><span>${esc(d.number || '')}</span></div>
    <div class="bp-route">
      <div><div class="bp-code">${esc((d.from || '—').toUpperCase())}</div><div class="small muted">${esc(d.fromCity || '')}</div><b>${esc(fmt.time(dep))}</b></div>
      <div class="bp-mid"><div style="color:var(--blue2)">${icon('plane', 'sm')}</div><div class="dash"></div>${mins ? `${Math.floor(mins / 60)}h${pad(mins % 60)}` : ''}</div>
      <div style="text-align:right"><div class="bp-code">${esc((d.to || '—').toUpperCase())}</div><div class="small muted">${esc(d.toCity || '')}</div><b>${esc(fmt.time(arr))}</b></div>
    </div>
    <div class="small muted" style="padding:0 16px;font-weight:600">${esc(fmt.day(dep))}</div>
    <div class="bp-tear"></div>
    <div class="bp-info"><div><small>${esc(t('Booking code'))}</small><b>${esc(d.booking || '—')}</b></div><div><small>${esc(t('Seat'))}</small><b>${esc(d.seat || '—')}</b></div><div><small>${esc(t('Terminal'))}</small><b>${esc(d.terminal || '—')}</b></div><div><small>${esc(t('Gate'))}</small><b>${esc(d.gate || '—')}</b></div></div>
    ${(d.who && d.who.length) || d.passenger ? `<div class="bp-who">${(d.who || []).map(id => `<span class="who-chip">${avatar(id, 'sm')}${esc(memberName(id))}</span>`).join('')}${d.passenger ? `<span class="who-chip">${icon('users', 'sm')} ${esc(d.passenger)}</span>` : ''}</div>` : ''}
    ${d.photo ? `<div class="small" style="padding:0 16px 14px;color:var(--blue2)">${icon('image', 'sm')} ${esc(t('Ticket photo'))}</div>` : ''}
  </article>`;
}
function flightCard(f) {
  const d = f.data, dep = parseD(d.dep), arr = parseD(d.arr);
  const th = destTheme(d.toCity || d.to || '');
  const past = arr && arr < new Date();
  const days = dep ? dayDiff(new Date(), dep) : null;
  return `<article class="fl-card tap ${past ? 'past' : ''}" data-view-flight="${f.id}">
    <div class="fl-thumb" style="background:linear-gradient(135deg,${th.c[0]},${th.c[1]})">${th.art}<b>${esc((d.to || '').toUpperCase())}</b></div>
    <div class="fl-body">
      <div class="fl-route">${esc(d.fromCity || d.from || '—')} <span class="fl-arrow">→</span> ${esc(d.toCity || d.to || '—')}</div>
      <div class="fl-when">${esc(fmt.day(dep))} · ${esc(fmt.time(dep))}${arr ? ' – ' + esc(fmt.time(arr)) : ''}</div>
      <div class="fl-meta">${d.airline ? `<span class="fl-chip">${icon('plane', 'sm')} ${esc(d.airline)} ${esc(d.number || '')}</span>` : ''}${!past && days != null && days >= 0 ? `<span class="fl-chip yellow">${esc(days === 0 ? t('Today') : t('in %d days', days))}</span>` : ''}</div>
      ${(d.who || []).length ? `<div class="fl-who">${d.who.map(id => avatar(id, 'sm')).join('')}<span>${esc(d.who.map(memberName).join(', '))}</span></div>` : ''}
    </div></article>`;
}
let trTab = 'flight';
function Flights(trip) {
  const list = Store.list('flight', trip.id).sort((a, b) => (a.data.dep || '').localeCompare(b.data.dep || ''));
  const cars = Store.list('car', trip.id).sort((a, b) => (a.data.pickupAt || '').localeCompare(b.data.pickupAt || ''));
  const mine = list.filter(f => (f.data.who || []).includes(Store.userId));
  const up = list.filter(f => { const a = parseD(f.data.arr || f.data.dep); return !a || a >= new Date(); });
  const past = list.filter(f => !up.includes(f));
  const isCar = trTab === 'car';
  return { html: `${bar(t('Transportation'), addBtn('add-transport'))}
  <section class="fl-hero">${duckRig('fl-duck')}<div><div class="fl-hero-t">${esc(t('%d flights', list.length))}${cars.length ? ` · ${esc(t('%d cars', cars.length))}` : ''}</div><div class="fl-hero-s">${esc(t('%d with you on board', mine.length))}</div></div></section>
  <main class="wrap stack fl-wrap">
    <div class="fl-actions two">
      <button class="fl-big ${!isCar ? 'on' : ''}" data-trtab="flight">${icon('plane')}<b>${esc(t('Flights'))}</b><small>${esc(t('%d flights', list.length))}</small></button>
      <button class="fl-big ${isCar ? 'on' : ''}" data-trtab="car">${icon('car')}<b>${esc(t('Car rental'))}</b><small>${esc(t('%d cars', cars.length))}</small></button></div>
    ${isCar ? (cars.length ? cars.map(carCard).join('') : `<div class="card">${empty('car', t('No car rentals yet'), t('Tap + to add a car rental. You can snap the booking email.'))}</div>`)
      : `${up.length ? `<div class="sec-title">${esc(t('Upcoming flights'))}</div>${up.map(flightCard).join('')}` : ''}
    ${!list.length ? `<div class="card">${empty('plane', t('No flights yet'), t('Tap + to add a flight. You can snap your ticket.'))}</div>` : ''}
    ${past.length ? `<div class="sec-title">${esc(t('Past flights'))}</div>${past.map(flightCard).join('')}` : ''}`}
  </main>` };
}
function flightForm(trip, item) {
  const d = item ? item.data : {};
  const dep = d.dep || `${trip.data.start || isoDate(new Date())}T08:00`;
  openForm({
    title: item ? t('Edit flight') : t('New flight'),
    values: { ...d, who: Array.isArray(d.who) ? d.who : (item ? [] : [Store.userId]), dep, arr: d.arr || isoDT(new Date(parseD(dep).getTime() + 2 * 3600e3)) },
    fields: [
      { k: 'photo', l: 'Ticket photo', label2: t('Ticket photo – auto-fills the details below'), type: 'image', onImage: (file, s) => readTicket(file, s, trip) },
      { k: 'airline', l: 'Airline' }, { k: 'number', l: 'Flight number', up: true },
      { row: [{ k: 'from', l: 'From', ph: 'SGN', up: true }, { k: 'to', l: 'To', ph: 'HAN', up: true }] },
      { row: [{ k: 'fromCity', l: 'City' }, { k: 'toCity', l: 'City' }] },
      { k: 'dep', l: 'Departure', type: 'datetime-local' }, { k: 'arr', l: 'Arrival', type: 'datetime-local' },
      { row: [{ k: 'booking', l: 'Booking code', up: true }, { k: 'seat', l: 'Seat', up: true }] },
      { row: [{ k: 'terminal', l: 'Terminal' }, { k: 'gate', l: 'Gate' }] },
      { k: 'who', l: 'Who is on this flight', type: 'people' }, { k: 'notes', l: 'Notes', type: 'textarea' },
    ],
    onSave: v => Store.put('flight', v, { id: item && item.id, tripId: trip.id }),
    onDelete: item && (() => Store.remove(item.id)),
  });
}
const sameFlight = (trip, f) => Store.list('flight', trip.id).find(x => (x.data.dep || '').slice(0, 10) === (f.dep || '').slice(0, 10) && x.data.from === f.from && x.data.to === f.to);
async function readTicket(file, s, trip) {
  const prev = $('#f_photo_prev', s);
  prev.querySelectorAll('.ocr-status').forEach(x => x.remove());
  const st = document.createElement('div');
  st.className = 'ocr-status'; st.innerHTML = `<span class="spin"></span> ${esc(t('Reading your ticket…'))}`;
  prev.appendChild(st);
  try {
    const yr = (trip.data.start || '').slice(0, 4);
    const all = await Ticket.read(file, yr ? +yr : undefined);
    const r = all[0] || {};
    const filled = [];
    for (const k of ['airline', 'number', 'from', 'to', 'fromCity', 'toCity', 'dep', 'arr', 'booking', 'seat', 'terminal', 'gate']) {
      const el = $('#f_' + k, s); if (!el) continue;
      el.value = r[k] || (['dep', 'arr'].includes(k) ? el.value : '');
      el.classList.toggle('ocr-filled', !!r[k]);
      if (r[k]) filled.push(k);
    }
    const more = all.slice(1);
    const label = f => `${f.number || f.airline || ''} ${f.from || ''}→${f.to || ''} · ${fmt.dt(parseD(f.dep))}`;
    st.innerHTML = (filled.length ? `${icon('check', 'sm')} ${esc(t('Filled %d fields from the ticket. Please check them.', filled.length))}` : esc(t('Could not read the ticket. Please type the details.')))
      + more.map((f, k) => sameFlight(trip, f)
        ? `<div class="ocr-more">${icon('check', 'sm')} ${esc(t('Also on this ticket (already added)'))}: <b>${esc(label(f))}</b></div>`
        : `<div class="ocr-more">${esc(t('Also on this ticket'))}: <b>${esc(label(f))}</b> <button type="button" class="btn coral" data-more="${k}">${icon('plus', 'sm')} ${esc(t('Add this flight too'))}</button></div>`).join('');
    st.querySelectorAll('[data-more]').forEach(b => b.onclick = () => {
      const f = more[+b.dataset.more];
      const who = [...s.querySelectorAll('#f_who input:checked')].map(i => i.value);
      Store.put('flight', { ...f, who }, { tripId: trip.id });
      b.outerHTML = `<span style="color:var(--green)">${icon('check', 'sm')} ${esc(t('Added'))}</span>`;
    });
    if (filled.length) $('.sheet', document.body)?.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    console.warn(err);
    st.textContent = navigator.onLine ? t('Could not read the ticket. Please type the details.') : t('Reading tickets needs internet the first time.');
  }
}
function viewFlight(trip, f) {
  const s = openSheet(f.data.number || t('Flights'), `${boardingPass(f)}${f.data.photo ? `<img class="photo" src="${esc(f.data.photo)}" alt="">` : ''}${f.data.notes ? `<div class="card" style="white-space:pre-wrap">${esc(f.data.notes)}</div>` : ''}<button class="btn block" id="vf-edit">${icon('pencil')} ${esc(t('Edit'))}</button>`);
  $('#vf-edit', s).onclick = () => { closeSheet(); flightForm(trip, f); };
}

// ---------- Khách sạn ----------
function Hotels(trip) {
  const cur = 'USD';
  const list = Store.list('hotel', trip.id).sort((a, b) => (a.data.checkIn || '').localeCompare(b.data.checkIn || ''));
  const card = h => { const d = h.data, ci = parseD(d.checkIn), co = parseD(d.checkOut); const nights = ci && co ? Math.max(0, dayDiff(ci, co)) : 0;
    return `<article class="card flush">
      <div class="cover tap" data-edit="${h.id}" style="${d.photo ? `background:url('${esc(d.photo)}') center/cover` : coverStyle(d.name + 'hotel')}">${d.photo ? '' : `<span class="art">${icon('bed-double')}</span>`}<div><h3>${esc(d.name)}</h3>${d.room ? `<div class="small">${esc(d.room)}</div>` : ''}</div></div>
      <div style="padding:14px" class="stack">
        <div class="row"><div class="grow"><div class="small muted">${esc(t('Check-in'))}</div><b>${esc(fmt.day(ci))}</b><div class="small muted">${esc(fmt.time(ci))}</div></div>
          <div style="text-align:center;color:var(--blue2)">${icon('moon-star')}<div class="small muted">${esc(t('%d nights', nights))}</div></div>
          <div class="grow" style="text-align:right"><div class="small muted">${esc(t('Check-out'))}</div><b>${esc(fmt.day(co))}</b><div class="small muted">${esc(fmt.time(co))}</div></div></div>
        ${d.address ? `<div class="small muted">${icon('map-pin', 'sm')} ${esc(d.address)}</div>` : ''}
        <div class="row">${d.code ? `<div class="grow"><div class="small muted">${esc(t('Confirmation code'))}</div><b style="font-family:ui-monospace,monospace">${esc(d.code)}</b></div>` : '<span class="grow"></span>'}${+d.price ? `<b style="color:var(--blue)">${esc(fmt.money(+d.price, cur))}</b>` : ''}</div>
        <div class="btn-row">${d.phone ? `<a class="btn ghost" href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}">${icon('phone', 'sm')} ${esc(d.phone)}</a>` : ''}
          ${d.address || d.lat != null ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://maps.apple.com/?${d.lat != null ? `daddr=${d.lat},${d.lon}` : 'daddr=' + encodeURIComponent(d.name + ', ' + d.address)}">${icon('navigation', 'sm')} ${esc(t('Directions'))}</a>` : ''}</div>
      </div></article>`; };
  return { html: `${bar(t('Hotels'), addBtn('add-hotel'))}<main class="wrap stack">${list.map(card).join('') || `<div class="card">${empty('bed-double', t('No bookings yet'), t('Keep your hotel confirmations in one place.'))}<button class="btn coral block" data-act="add-hotel">${icon('plus')} ${esc(t('New booking'))}</button></div>`}</main>` };
}
function hotelForm(trip, item) {
  const d = item ? item.data : {};
  openForm({
    title: item ? t('Edit booking') : t('New booking'),
    values: { ...d, checkIn: d.checkIn || `${trip.data.start || isoDate(new Date())}T14:00`, checkOut: d.checkOut || `${trip.data.end || trip.data.start || isoDate(new Date())}T12:00`, addExpense: !item },
    fields: [
      { k: 'name', l: 'Hotel name', req: true, ac: { name: 'name', address: 'address' }, near: trip.data }, { k: 'address', l: 'Address', ac: { address: 'address' }, near: trip.data }, { k: 'room', l: 'Room type' },
      { k: 'checkIn', l: 'Check-in', type: 'datetime-local' }, { k: 'checkOut', l: 'Check-out', type: 'datetime-local' },
      { row: [{ k: 'code', l: 'Confirmation code', up: true }, { k: 'phone', l: 'Phone', type: 'tel' }] },
      { k: 'price', l: `${t('Price')} (${'USD'})`, type: 'number', raw: true, money: true },
      ...(item ? [] : [{ k: 'addExpense', l: 'Add to expenses', type: 'check' }]),
      { k: 'notes', l: 'Notes', type: 'textarea' }, { k: 'photo', l: 'Booking photo', type: 'image' },
    ],
    onSave: async v => {
      const { addExpense, ...data } = v;
      data.price = +data.price || 0;
      const changed = !item || item.data.address !== data.address || item.data.name !== data.name;
      const h = Store.put('hotel', data, { id: item && item.id, tripId: trip.id });
      if (addExpense && data.price > 0) Store.put('expense', { title: data.name, amount: data.price, cat: 'lodging', date: (data.checkIn || '').slice(0, 10), paidBy: Store.me.name }, { tripId: trip.id });
      if (changed && data.lat == null && navigator.onLine) {
        try { const r = (await searchPlaces(data.address ? `${data.name}, ${data.address}` : data.name))[0] || (data.address ? (await searchPlaces(data.address))[0] : null);
          if (r) Store.put('hotel', { lat: r.lat, lon: r.lon }, { id: h.id }); } catch {}
      }
    },
    onDelete: item && (() => Store.remove(item.id)),
  });
}

const carDir = addr => addr ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://maps.apple.com/?daddr=${encodeURIComponent(addr)}">${icon('navigation', 'sm')} ${esc(t('Directions'))}</a>` : '';
function carCard(c) { const d = c.data, pu = parseD(d.pickupAt), dr = parseD(d.dropoffAt);
    const days = pu && dr ? Math.max(1, Math.ceil((dr - pu) / 864e5)) : 0;
    return `<article class="card flush">
      <div class="cover tap" data-edit="${c.id}" style="${coverStyle((d.company || '') + 'car')}"><span class="art">${icon('car')}</span><div><h3>${esc(d.company || t('Car rental'))}</h3>${d.car ? `<div class="small">${esc(d.car)}</div>` : ''}</div></div>
      <div style="padding:14px" class="stack">
        <div class="row"><div class="grow"><div class="small muted">${esc(t('Pick-up'))}</div><b>${esc(fmt.day(pu))}</b><div class="small muted">${esc(fmt.time(pu))}</div></div>
          <div style="text-align:center;color:var(--blue2)">${icon('car')}<div class="small muted">${days ? esc(t('%d days', days)) : ''}</div></div>
          <div class="grow" style="text-align:right"><div class="small muted">${esc(t('Drop-off'))}</div><b>${esc(fmt.day(dr))}</b><div class="small muted">${esc(fmt.time(dr))}</div></div></div>
        ${d.pickup ? `<div class="small">${icon('map-pin', 'sm')} <b>${esc(t('Pick-up'))}:</b> ${esc(d.pickup)}</div>` : ''}
        ${d.dropoff && d.dropoff !== d.pickup ? `<div class="small">${icon('map-pin', 'sm')} <b>${esc(t('Drop-off'))}:</b> ${esc(d.dropoff)}</div>` : ''}
        <div class="row">${d.code ? `<div class="grow"><div class="small muted">${esc(t('Confirmation code'))}</div><b style="font-family:ui-monospace,monospace">${esc(d.code)}</b></div>` : '<span class="grow"></span>'}${+d.price ? `<b style="color:var(--blue)">${esc(fmt.money(+d.price))}</b>` : ''}</div>
        ${d.driver ? `<div class="small muted">${icon('users', 'sm')} ${esc(t('Driver'))}: <b>${esc(d.driver)}</b></div>` : ''}
        ${(d.who || []).length ? `<div class="row" style="gap:4px">${d.who.map(id => avatar(id, 'sm')).join('')}</div>` : ''}
        <div class="btn-row">${carDir(d.pickup)}${d.phone ? `<a class="btn ghost" href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}">${icon('phone', 'sm')} ${esc(d.phone)}</a>` : ''}</div>
      </div></article>`; }
const Cars = trip => Flights(trip);
function carForm(trip, item) {
  const d = item ? item.data : {};
  const s0 = trip.data.start || isoDate(new Date()), e0 = trip.data.end || s0;
  openForm({
    title: item ? t('Edit car rental') : t('Add car rental'),
    values: { ...d, pickupAt: d.pickupAt || `${s0}T10:00`, dropoffAt: d.dropoffAt || `${e0}T10:00`, who: Array.isArray(d.who) ? d.who : (item ? [] : [Store.userId]), addExpense: !item },
    fields: [
      { k: 'photo', l: 'Booking photo', label2: t('Confirmation photo – auto-fills the details below'), type: 'image', onImage: (file, s) => readCarPhoto(file, s, trip) },
      { row: [{ k: 'company', l: 'Company', req: true }, { k: 'code', l: 'Confirmation code', up: true }] },
      { k: 'car', l: 'Car' },
      { k: 'pickup', l: 'Pick-up address', ac: { address: 'pickup' }, near: trip.data }, { k: 'pickupAt', l: 'Pick-up time', type: 'datetime-local' },
      { k: 'dropoff', l: 'Drop-off address', ac: { address: 'dropoff' }, near: trip.data }, { k: 'dropoffAt', l: 'Drop-off time', type: 'datetime-local' },
      { row: [{ k: 'driver', l: 'Driver' }, { k: 'phone', l: 'Phone', type: 'tel' }] },
      { k: 'price', l: `${t('Price')} (USD)`, type: 'number', money: true },
      ...(item ? [] : [{ k: 'addExpense', l: 'Add to expenses', type: 'check' }]),
      { k: 'who', l: 'Who is riding', type: 'people' }, { k: 'notes', l: 'Notes', type: 'textarea' },
    ],
    onSave: v => {
      const { addExpense, ...data } = v;
      data.price = +data.price || 0;
      if (!data.dropoff) data.dropoff = data.pickup;
      Store.put('car', data, { id: item && item.id, tripId: trip.id });
      if (addExpense && data.price > 0) Store.put('expense', { title: `${data.company} – ${t('Car rental')}`, amount: data.price, cat: 'transport', date: (data.pickupAt || '').slice(0, 10), paidBy: Store.userId, split: Store.members.map(m => m.user_id) }, { tripId: trip.id });
    },
    onDelete: item && (() => Store.remove(item.id)),
  });
}
async function readCarPhoto(file, s, trip) {
  const prev = $('#f_photo_prev', s);
  prev.querySelectorAll('.ocr-status').forEach(x => x.remove());
  const st = document.createElement('div');
  st.className = 'ocr-status'; st.innerHTML = `<span class="spin"></span> ${esc(t('Reading your booking…'))}`;
  prev.appendChild(st);
  try {
    const yr = (trip.data.start || '').slice(0, 4);
    const r = await Ticket.readCar(file, yr ? +yr : undefined);
    let n = 0;
    for (const [k, v] of Object.entries(r)) { const el = $('#f_' + k, s); if (el && v) { el.value = el.matches('[data-money]') ? moneyText(v) : v; el.classList.add('ocr-filled'); n++; } }
    st.innerHTML = n ? `${icon('check', 'sm')} ${esc(t('Filled %d fields from the ticket. Please check them.', n))}` : esc(t('Could not read the booking. Please type the details.'));
  } catch (err) {
    console.warn(err);
    st.textContent = navigator.onLine ? t('Could not read the booking. Please type the details.') : t('Reading tickets needs internet the first time.');
  }
}

// ---------- Chuyến đi: tạo / sửa ----------

// ---------- Màn hình chào: cần mã nhóm ----------
const HELLO_ART = `<svg class="hello-art" viewBox="0 0 360 200" aria-hidden="true">
  <circle cx="292" cy="54" r="30" fill="#ffd166"/>
  <g fill="#fff" opacity=".95"><ellipse cx="70" cy="70" rx="42" ry="16"/><ellipse cx="98" cy="60" rx="26" ry="18"/><ellipse cx="240" cy="120" rx="46" ry="15"/><ellipse cx="266" cy="110" rx="24" ry="16"/></g>
  <path d="M30 168 C 110 120, 200 190, 330 140" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".9"/>
  <g transform="translate(150 62) rotate(-14)">
    <ellipse cx="40" cy="20" rx="44" ry="13" fill="#fff"/>
    <path d="M30 18 L6 -14 L18 -14 L52 16Z" fill="#ff8a65"/><path d="M30 24 L10 52 L22 52 L52 26Z" fill="#ff8a65"/>
    <path d="M-2 18 L-10 2 L0 2 L10 16Z" fill="#ff8a65"/>
    <circle cx="58" cy="17" r="3.2" fill="#5b8cff"/><circle cx="68" cy="17" r="3.2" fill="#5b8cff"/><circle cx="48" cy="17" r="3.2" fill="#5b8cff"/>
    <path d="M78 20 Q86 20 84 14" fill="none" stroke="#5b8cff" stroke-width="2.4" stroke-linecap="round"/>
  </g>
</svg>`;
const groupName = () => { try { return localStorage.getItem('ht.groupName') || (window.HT_CONFIG && HT_CONFIG.groupName) || 'Travel Planner'; } catch { return (window.HT_CONFIG && HT_CONFIG.groupName) || 'Travel Planner'; } };
// Hai ngôn ngữ cùng lúc: ngôn ngữ đang chọn ở trên, ngôn ngữ kia nhỏ bên dưới
const bi = (vi, en) => esc(LANG === 'vi' ? vi : en);
const biText = (vi, en) => LANG === 'vi' ? vi : en;
function Gate() {
  const code = Install.pendingCode();
  const html = `<section class="hello">
    ${duckRig('hello-duck')}
    <div class="kicker">${icon('plane-takeoff', 'sm')} Travel Planner</div>
    <h1 id="g-name">${esc(groupName())}</h1>
    <p>${bi('Cùng nhau lên kế hoạch cho chuyến đi', 'Plan the trip together')}</p>
  </section>
  <main class="wrap stack gate">
    ${!Store.configured ? `<div class="card">${empty('wifi-off', t('Sync is not set up yet.'))}</div>` : `
    <div class="card stack">
      <h3 class="bi-h">${icon('ticket')} <span>${bi('Mã truy cập', 'Access code')}</span></h3>
      <div class="small muted bi-p">${bi('Hỏi người tổ chức chuyến đi để lấy mã.', 'Ask the trip organiser for the code.')}</div>
      <input id="g-code" class="code-input" inputmode="numeric" autocomplete="one-time-code" spellcheck="false" maxlength="10" placeholder="••••••" value="${esc(code)}" aria-label="${esc(biText('Mã truy cập', 'Access code'))}">
      <label class="field"><span class="bi-l">${bi('Tên của bạn', 'Your name')}</span><input id="g-me" value="${esc(Store.me.name)}" placeholder="${esc(LANG === 'vi' ? 'ví dụ: Lan' : 'e.g. Lan')}" autocomplete="given-name"></label>
      <button class="btn coral block big" data-act="g-join">${icon('sparkles', 'sm')} ${esc(biText('Vào thôi!', "Let's go!"))}</button>
    </div>
    <div class="lang-pick" role="group" aria-label="Language"><button class="${LANG === 'vi' ? 'on' : ''}" data-setlang="vi">🇻🇳 Tiếng Việt</button><button class="${LANG === 'en' ? 'on' : ''}" data-setlang="en">🇺🇸 English</button></div>`}
  </main>`;
  return { html, mount() {
    const i = $('#g-code'); if (i) i.oninput = () => { i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    Store.publicGroupName().then(n => { if (n && $('#g-name')) { $('#g-name').textContent = n; try { localStorage.setItem('ht.groupName', n); } catch {} } }).catch(() => {});
  } };
}

// ---------- Trang nhóm ----------
const dot = on => `<i class="dot ${on ? 'on' : ''}"></i>`;
function Group() {
  const g = Store.family;
  const locs = Store.locations;
  const people = Store.members.map(m => ({ ...m, loc: locs.find(l => l.user_id === m.user_id) }));
  const html = `${bar(t('Group'), `<span class="spacer"></span>`)}
  <section class="hero compact"><div class="row"><span class="grow"><div class="small" style="opacity:.85">${esc(t('Your group'))}</div><h2 style="margin:2px 0 0">${esc(g.name)}</h2></span>${syncPill()}</div></section>
  <main class="wrap stack">
    ${Store.status === 'error' ? `<div class="card stack" style="border:2px solid var(--red)"><b style="color:var(--red)">${icon('wifi-off', 'sm')} ${esc(t('Not synced – others cannot see your changes yet'))}</b><div class="small muted" style="word-break:break-word">${esc(Store.lastError || '')}</div><button class="btn block" data-act="resync">${icon('refresh-cw', 'sm')} ${esc(t('Try again'))}</button></div>` : ''}
    <div class="list-h">${esc(t('Members'))} · ${people.length} <span class="online-n">${dot(true)} ${esc(t('%d online', people.filter(p => Store.online.has(p.user_id)).length))}</span></div>
    <div class="list">${people.map(p => { const on = Store.online.has(p.user_id); return `<div class="li tap" data-person="${p.user_id}"><span class="av-wrap">${avatar(p.user_id)}${dot(on)}</span>
      <div class="grow"><div class="title">${esc(p.name)}${p.user_id === Store.userId ? ` <span class="sub">(${esc(t('you'))})</span>` : ''}</div><div class="sub">${on ? `<span style="color:var(--green);font-weight:700">${esc(t('Online'))}</span>` : esc(t('Offline'))} · ${p.loc ? icon('map-pin', 'sm') + ' ' + esc(fmt.ago(new Date(p.loc.updated_at).getTime())) : esc(t('No location yet'))}</div></div>
      ${p.user_id === Store.userId ? `<button class="btn-i" data-act="edit-me" style="color:var(--blue2)">${icon('pencil', 'sm')}</button>` : Store.adminCode ? `<button class="btn-i" data-act="kick" data-uid="${p.user_id}" style="color:var(--red)" aria-label="${esc(t('Remove'))}">${icon('x', 'sm')}</button>` : (p.loc ? icon('map-pin', 'sm') : '')}</div>`; }).join('')}</div>
    <div class="sec-title" id="map-title">${esc(t('Where is everyone?'))}</div>
    <div id="map" class="map tall"></div>
    <div class="card"><label class="row"><span class="grow"><b>${esc(t('Share my location'))}</b><div class="small muted">${esc(t('Your location is shared only while the app is open.'))}</div>${Store.locationError === 'denied' ? `<div class="small" style="color:var(--red)">${esc(t('Location access denied'))}</div>` : ''}</span>
      <input type="checkbox" class="switch" id="share-loc" ${Store.sharing ? 'checked' : ''}></label></div>
    <div class="card stack"><div class="small muted">${esc(t('Access code'))}</div><div class="code-box">${esc(g.code)}</div>
      <div class="small muted">${esc(t('Send this code to friends so they can join the trip.'))}</div>
      <div class="btn-row"><button class="btn coral" data-act="invite">${icon('share-2', 'sm')} ${esc(t('Invite friends'))}</button><button class="btn ghost" data-act="copy-code">${icon('copy', 'sm')} ${esc(t('Copy'))}</button></div></div>
    <div class="card stack"><h3>${icon('settings')} ${esc(t('Settings'))}</h3>
      <div class="btn-row"><button class="btn ${LANG === 'vi' ? '' : 'ghost'}" data-setlang="vi">Tiếng Việt</button><button class="btn ${LANG === 'en' ? '' : 'ghost'}" data-setlang="en">English</button></div>
      <button class="btn ghost block" data-act="admin">${icon('star', 'sm')} ${esc(Store.adminCode ? t('Admin settings') : t('Admin login'))}</button>
      <div class="small muted">${esc(t('Weather data by Open-Meteo.com'))} · Map © OpenStreetMap</div></div>
    <button class="btn danger block" data-act="fam-leave">${icon('log-out')} ${esc(t('Leave group'))}</button>
  </main>`;
  return {
    html, mount() {
      const share = $('#share-loc');
      if (share) share.onchange = e => Store.setSharing(e.target.checked);
      const pts = Store.locations.filter(l => l.lat != null && Store.members.some(m => m.user_id === l.user_id)).map(l => {
        const m = Store.members.find(x => x.user_id === l.user_id) || l;
        return { id: l.user_id, lat: l.lat, lon: l.lon, name: m.name, color: m.color || '#5b8cff', initial: (m.name || '?').slice(0, 1).toUpperCase(), when: fmt.ago(new Date(l.updated_at).getTime()) };
      });
      drawMap([], null, pts);
    },
  };
}
async function enterGroup(create, nameOrCode, me, btn) {
  if (btn) btn.disabled = true;
  try {
    if (!Store.me.color || Store.me.color === '#216bd9') Store.me.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    await Store.joinFamily(nameOrCode, me);
    Install.clearCode();
    closeSheet();
    go('#/');
    render();
    toast(t('Welcome to %@!', Store.family.name));
  } catch (err) {
    console.error(err);
    const m = String((err && err.message) || '');
    toast(m.includes('code_not_found') ? biText('Sai mã truy cập', 'Wrong access code') : !navigator.onLine ? biText('Cần có mạng để vào nhóm', 'You need internet to join') : biText('Có lỗi, thử lại nhé', 'Something went wrong') + (m ? ' — ' + m.slice(0, 120) : ''));
    if (btn) btn.disabled = false;
  }
}

// ---------- Quyền admin: đổi mã truy cập ----------
function adminSheet() {
  const s = openSheet(t('Admin'), `<div class="stack" id="adm">
    <div class="small muted">${esc(t('Enter the admin code to manage the group.'))}</div>
    <label class="field"><span>${esc(t('Admin code'))}</span><input id="adm-name" class="code-input" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="10"></label>
    <button class="btn block" id="adm-check">${icon('star', 'sm')} ${esc(t('Unlock'))}</button></div>`);
  const name = $('#adm-name', s);
  if (Store.adminCode) { name.value = Store.adminCode; setTimeout(() => $('#adm-check', s).click(), 0); } else setTimeout(() => name.focus(), 50);
  $('#adm-check', s).onclick = async e => {
    const btn = e.currentTarget, admin = name.value.trim();
    if (!admin) return name.focus();
    if (!navigator.onLine) return toast(t('You need internet to join a group.'));
    btn.disabled = true;
    let ok = false;
    try { ok = await Store.verifyAdmin(admin); } catch (err) { console.error(err); toast(t('Something went wrong')); btn.disabled = false; return; }
    if (!ok) { btn.disabled = false; Store.adminCode = ''; name.value = ''; name.style.outline = '2px solid var(--red)'; return toast(t('Wrong admin code')); }
    if (!Store.adminCode) { Store.adminCode = admin; setTimeout(render, 0); }
    $('#adm', s).innerHTML = `<div class="chip light" style="align-self:start">${icon('check', 'sm')} ${esc(t('Admin unlocked'))}</div>
      <label class="field"><span>${esc(t('Group name'))}</span><input id="adm-gname" value="${esc(Store.family.name)}" maxlength="60"></label>
      <button class="btn block" id="adm-rename">${icon('pencil', 'sm')} ${esc(t('Rename group'))}</button>
      <hr class="sep">
      <div class="small muted">${esc(t('Current code'))}: <b>${esc(Store.family.code)}</b></div>
      <label class="field"><span>${esc(t('New access code (4–10 digits)'))}</span><input id="adm-code" class="code-input" inputmode="numeric" maxlength="10" autocomplete="off"></label>
      <button class="btn coral block" id="adm-save">${esc(t('Change code'))}</button>
      <div class="small muted">${esc(t('People already in the group stay in. New people need the new code.'))}</div>`;
    $('#adm-rename', s).onclick = async ev => {
      const n = $('#adm-gname', s).value.trim();
      if (!n) return $('#adm-gname', s).focus();
      ev.currentTarget.disabled = true;
      try { await Store.renameGroup(admin, n); try { localStorage.setItem('ht.groupName', n); } catch {} toast(t('Group renamed')); render(); }
      catch (err) { console.error(err); toast(t('Something went wrong') + ' — ' + String(err && err.message || '').slice(0, 100)); }
      ev.currentTarget.disabled = false;
    };
    const ci = $('#adm-code', s);
    ci.oninput = () => { ci.value = ci.value.replace(/\D/g, ''); };
    ci.focus();
    $('#adm-save', s).onclick = async ev => {
      const c = ci.value.trim();
      if (!/^\d{4,10}$/.test(c)) { ci.style.borderColor = 'var(--red)'; return toast(t('New access code (4–10 digits)')); }
      ev.currentTarget.disabled = true;
      try { await Store.changeCode(admin, c); closeSheet(); render(); toast(t('Access code changed to %@', c)); }
      catch (err) { console.error(err); ev.currentTarget.disabled = false; const m = String(err && err.message || ''); toast(m.includes('code_taken') ? t('This code is already used') : m.includes('not_admin') ? t('Wrong admin code') : t('Something went wrong')); }
    };
  };
}

// ---------- Form chung ----------
let sheetEl = null;
function openSheet(title, inner, { onSave, saveLabel } = {}) {
  closeSheet();
  sheetEl = document.createElement('div');
  sheetEl.className = 'sheet-bg';
  sheetEl.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-h"><button class="btn-i" data-x>${esc(onSave ? t('Cancel') : t('Close'))}</button><h2>${esc(title)}</h2>${onSave ? `<button class="btn-i" data-save style="font-weight:700">${esc(saveLabel || t('Save'))}</button>` : '<span style="width:64px"></span>'}</div><div class="sheet-b">${inner}</div></div>`;
  sheetEl.addEventListener('click', e => { if (e.target === sheetEl || e.target.closest('[data-x]')) closeSheet(); });
  document.body.appendChild(sheetEl);
  document.body.style.overflow = 'hidden';
  return sheetEl;
}
function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; document.body.style.overflow = ''; } }

function fieldHTML(f, v) {
  const label = f.label2 || t(f.l);
  const val = v ?? '';
  const id = 'f_' + f.k;
  switch (f.type) {
    case 'select': return `<label class="field"><span>${esc(label)}</span><select id="${id}">${f.opts.map(o => `<option value="${esc(o.v)}" ${o.v === val ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></label>`;
    case 'textarea': return `<label class="field"><span>${esc(label)}</span><textarea id="${id}">${esc(val)}</textarea></label>`;
    case 'people': return `<div class="field"><span>${esc(label)}</span><div class="people-pick" id="${id}">${Store.members.map(m => `<label class="pp"><input type="checkbox" value="${esc(m.user_id)}" ${(val || []).includes(m.user_id) ? 'checked' : ''}>${avatar(m.user_id, 'sm')}<span>${esc(m.name)}</span></label>`).join('') || `<span class="small muted">${esc(t('No members yet'))}</span>`}</div></div>`;
    case 'check': return `<label class="check"><input type="checkbox" id="${id}" ${val ? 'checked' : ''}><span>${esc(label)}</span></label>`;
    case 'image': return `<div class="field"><span>${esc(label)}</span><div id="${id}_prev">${val ? `<img class="photo" src="${esc(val)}" alt="">` : ''}</div>
      <div class="btn-row"><label class="btn ghost">${icon('camera', 'sm')} ${esc(t('Choose photo'))}<input type="file" accept="image/*" id="${id}" hidden></label>${val ? `<button type="button" class="btn danger" data-clear="${f.k}">${esc(t('Remove photo'))}</button>` : ''}</div></div>`;
    case 'place': return `<div class="field"><span>${esc(label)}</span><div class="row"><input id="${id}" value="${esc(val.text || '')}" style="flex:1" autocomplete="off" placeholder="${esc(t('Type a place to see suggestions'))}" enterkeyhint="search"><button type="button" class="btn ghost" data-place-search="${f.k}" style="min-height:46px">${icon('search', 'sm')}</button></div><div id="${id}_res" class="small"></div></div>`;
    default: return `<label class="field"><span>${esc(label)}</span><input id="${id}" type="${f.type === 'number' ? 'text' : (f.type || 'text')}" ${f.money ? 'inputmode="numeric" data-money placeholder="$0.00" autocomplete="off"' : f.type === 'number' ? 'inputmode="decimal" autocomplete="off"' : ''} value="${esc(f.money ? moneyText(val) : val)}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.up ? 'autocapitalize="characters"' : ''}></label>`;
  }
}
function openForm({ title, fields, values, onSave, onDelete }) {
  const vals = { ...values };
  const flat = fields.flatMap(f => f.row || [f]);
  const inner = fields.map(f => f.row ? `<div class="two">${f.row.map(x => fieldHTML(x, vals[x.k])).join('')}</div>` : fieldHTML(f, vals[f.k])).join('')
    + (onDelete ? `<button type="button" class="btn danger block" data-delete>${icon('trash-2')} ${esc(t('Delete'))}</button>` : '');
  const s = openSheet(title, inner, { onSave: true });
  const read = () => {
    const out = {};
    for (const f of flat) {
      const el = $('#f_' + f.k, s);
      if (f.type === 'check') out[f.k] = el.checked;
      else if (f.type === 'people') out[f.k] = [...el.querySelectorAll('input:checked')].map(i => i.value);
      else if (f.type === 'image') out[f.k] = vals[f.k] || null;
      else if (f.type === 'place') out[f.k] = { ...vals[f.k], text: el.value.trim() };
      else out[f.k] = f.up ? el.value.trim().toUpperCase() : (f.type === 'number' ? numVal(el.value) : el.value.trim());
    }
    if (vals.__geo) { out.lat = vals.__geo.lat; out.lon = vals.__geo.lon; }
    return out;
  };
  // Ảnh
  flat.filter(f => f.type === 'image').forEach(f => {
    $('#f_' + f.k, s).onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      vals[f.k] = await shrinkImage(file);
      $(`#f_${f.k}_prev`, s).innerHTML = `<img class="photo" src="${vals[f.k]}" alt="">`;
      if (f.onImage) f.onImage(file, s);
    };
  });
  s.querySelectorAll('[data-clear]').forEach(b => b.onclick = () => { vals[b.dataset.clear] = null; $(`#f_${b.dataset.clear}_prev`, s).innerHTML = ''; b.remove(); });
  // Gõ tên / địa chỉ: hiện danh sách gợi ý để chọn
  flat.filter(f => f.ac).forEach(f => {
    const input = $('#f_' + f.k, s); if (!input) return;
    input.setAttribute('autocomplete', 'off');
    const box = document.createElement('div'); box.className = 'te-sug ac-sug'; box.hidden = true;
    input.closest('.field').after(box);
    let timer = null, res = [];
    input.addEventListener('input', () => {
      clearTimeout(timer); const q = input.value.trim();
      if (q.length < 3) { box.hidden = true; return; }
      timer = setTimeout(async () => {
        try { res = await searchAny(q, f.near); } catch { res = []; }
        if (input.value.trim() !== q) return;
        box.innerHTML = res.map((r, i) => `<button type="button" data-ac="${i}">${icon('map-pin', 'sm')}<span><b>${esc(r.name)}</b><small>${esc(r.address)}</small></span></button>`).join('');
        box.hidden = !res.length;
      }, 600);
    });
    input.addEventListener('blur', () => setTimeout(() => { box.hidden = true; }, 250));
    box.addEventListener('mousedown', e => e.preventDefault());
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-ac]'); if (!b) return;
      const r = res[+b.dataset.ac];
      const full = /^\d/.test(r.name) || !r.address ? [r.name, r.address].filter(Boolean).join(', ') : r.address;
      for (const [src, dst] of Object.entries(f.ac)) { const el = $('#f_' + dst, s); if (el) el.value = src === 'name' ? r.name : full; }
      if (f.type === 'place') { vals[f.k] = { text: r.name, address: full, lat: r.lat, lon: r.lon }; const rb = $(`#f_${f.k}_res`, s); if (rb) rb.innerHTML = `<span style="color:var(--green)">${icon('check', 'sm')} ${esc(full)}</span>`; }
      else vals.__geo = { lat: r.lat, lon: r.lon, k: f.k };
      box.hidden = true; input.blur();
    });
  });
  // Tìm điểm đến
  s.querySelectorAll('[data-place-search]').forEach(b => {
    const k = b.dataset.placeSearch, input = $('#f_' + k, s), box = $(`#f_${k}_res`, s);
    const run = async () => {
      const q = input.value.trim(); if (!q) return;
      box.innerHTML = '…';
      try {
        const fdef = flat.find(x => x.k === k) || {};
        const res = (await searchPlaces(q, fdef.near)).slice(0, 6);
        box.innerHTML = res.length ? `<div class="list">${res.map((r, i) => `<div class="li tap" data-r="${i}">${icon('map-pin', 'sm')}<div class="grow"><b>${esc(r.name)}</b><div class="sub">${esc(r.address)}</div></div></div>`).join('')}</div>` : esc(t('No results'));
        box.querySelectorAll('[data-r]').forEach(el => el.onclick = () => {
          const r = res[+el.dataset.r];
          const short = r.address.split(',').map(x => x.trim()).filter((x, i, a) => i === 0 || i === a.length - 1).join(', ');
          if (fdef.full) { input.value = r.name; vals[k] = { text: r.name, address: r.address, lat: r.lat, lon: r.lon }; }
          else { input.value = short; vals[k] = { text: short, lat: r.lat, lon: r.lon }; }
          box.innerHTML = `<span style="color:var(--green)">${icon('check', 'sm')} ${esc(short)}</span>`;
        });
      } catch { box.innerHTML = esc(t('Offline – changes will sync later').split('–')[0]); }
    };
    b.onclick = run;
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); run(); } };
    input.oninput = () => { vals[k] = { text: input.value, lat: null, lon: null }; };
  });
  $('[data-save]', s).onclick = async () => {
    const v = read();
    const missing = flat.find(f => f.req && f.type !== 'people' && !String(v[f.k] ?? '').trim());
    if (missing) { const el = $('#f_' + missing.k, s); el.focus(); el.style.outline = '2px solid var(--red)'; return; }
    $('[data-save]', s).disabled = true;
    try { await onSave(v); } catch (e) { console.error(e); toast(t('Something went wrong')); }
    closeSheet();
  };
  const del = $('[data-delete]', s);
  if (del) del.onclick = () => {
    if (del.dataset.armed) { onDelete(); closeSheet(); if (route[0] === 'trip' && !Store.get(route[1])) go('#/'); }
    else { del.dataset.armed = '1'; del.innerHTML = `${icon('trash-2')} ${esc(t('Delete'))}?`; del.style.background = 'var(--red)'; del.style.color = '#fff'; }
  };
  const first = s.querySelector('input:not([type=file]):not([type=checkbox])');
  if (first && !values[flat[0].k]) setTimeout(() => first.focus(), 250);
}
// "213,21" hay "213.21" hay "$1,213.21" -> "213.21" / "1213.21"
// Ô tiền: gõ số, tự hiện dạng $2,018.53 (2 số cuối là cent)
function moneyText(v) {
  const n = +numVal(v); if (v === '' || v == null || !isFinite(n) || (!n && !String(v).trim())) return '';
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
document.addEventListener('input', e => {
  const el = e.target; if (!el.matches || !el.matches('input[data-money]')) return;
  const dg = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
  el.value = dg ? '$' + (+dg / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
  el.setSelectionRange(el.value.length, el.value.length);
});
function numVal(s) {
  s = String(s || '').replace(/[^\d.,-]/g, '');
  return s.includes('.') && s.includes(',') ? s.replace(/,/g, '') : s.replace(',', '.');
}

function shrinkImage(file, max = 1400) {
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const sc = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}

// ---------- Mẫu ----------
function sampleTrip() {
  const vi = LANG === 'vi', s = addDays(sod(new Date()), 10);
  const at = (o, h, m = 0) => { const d = addDays(s, o); d.setHours(h, m); return isoDT(d); };
  const trip = Store.put('trip', { name: vi ? 'Đà Nẵng – Hội An' : 'Da Nang – Hoi An', destination: vi ? 'Đà Nẵng, Việt Nam' : 'Da Nang, Vietnam', start: isoDate(s), end: isoDate(addDays(s, 3)), budget: 12000000, currency: 'VND', lat: 16.0544, lon: 108.2022, notes: '' });
  const id = trip.id;
  [[vi ? 'Bay đến Đà Nẵng' : 'Fly to Da Nang', at(0, 7, 30), 'Tân Sơn Nhất', 'transport'], [vi ? 'Nhận phòng khách sạn' : 'Hotel check-in', at(0, 14), 'Mỹ Khê', 'hotel'], [vi ? 'Tắm biển Mỹ Khê' : 'Swim at My Khe', at(0, 16), 'Mỹ Khê', 'activity'], [vi ? 'Bà Nà Hills & Cầu Vàng' : 'Ba Na Hills & Golden Bridge', at(1, 8), 'Bà Nà', 'sightseeing'], [vi ? 'Ăn mì Quảng' : 'Mi Quang noodles', at(1, 19), 'Hải Châu', 'food'], [vi ? 'Phố cổ Hội An' : 'Hoi An Ancient Town', at(2, 15), 'Hội An', 'sightseeing'], [vi ? 'Bay về' : 'Fly home', at(3, 18), 'Sân bay Đà Nẵng', 'transport']]
    .forEach(([title, start, location, cat]) => Store.put('activity', { title, start, location, cat, done: false }, { tripId: id }));
  [['Bãi biển Mỹ Khê', 16.06, 108.247, 'activity'], ['Cầu Vàng – Bà Nà Hills', 15.995, 107.9966, 'sightseeing'], ['Phố cổ Hội An', 15.8801, 108.338, 'sightseeing'], ['Cầu Rồng', 16.0612, 108.227, 'sightseeing']]
    .forEach(([name, lat, lon, cat]) => Store.put('place', { name, address: '', lat, lon, cat, visited: false }, { tripId: id }));
  [[vi ? 'Vé máy bay khứ hồi' : 'Return flights', 3200000, 'flight'], [vi ? 'Khách sạn 3 đêm' : 'Hotel 3 nights', 2700000, 'lodging'], [vi ? 'Vé Bà Nà' : 'Ba Na tickets', 900000, 'tickets']]
    .forEach(([title, amount, cat]) => Store.put('expense', { title, amount, cat, date: isoDate(new Date()) }, { tripId: id }));
  Store.put('flight', { airline: 'Vietnam Airlines', number: 'VN 112', from: 'SGN', fromCity: 'TP. Hồ Chí Minh', to: 'DAD', toCity: 'Đà Nẵng', dep: at(0, 7, 30), arr: at(0, 8, 50), booking: 'ABC123', seat: '14A', terminal: 'T1' }, { tripId: id });
  Store.put('flight', { airline: 'Vietnam Airlines', number: 'VN 135', from: 'DAD', fromCity: 'Đà Nẵng', to: 'SGN', toCity: 'TP. Hồ Chí Minh', dep: at(3, 18), arr: at(3, 19, 25), booking: 'ABC123', seat: '20C' }, { tripId: id });
  Store.put('hotel', { name: 'Ocean Breeze Hotel', address: 'Võ Nguyên Giáp, Mỹ Khê, Đà Nẵng', checkIn: at(0, 14), checkOut: at(3, 12), code: 'HB-889201', phone: '0236 555 0123', price: 2700000, room: 'Deluxe Ocean View', lat: 16.061, lon: 108.246 }, { tripId: id });
  addSuggestions(trip);
}

// ---------- Sự kiện ----------
document.addEventListener('click', async e => {
  if (e.target.closest('a[href]')) return;
  const el = e.target.closest('[data-near],[data-near-save],[data-near-go],[data-trtab],[data-photo],[data-act],[data-packtab],[data-wxday],[data-person],[data-go],[data-edit],[data-toggle],[data-day],[data-add-day],[data-visit],[data-del-place],[data-focus],[data-pack],[data-view-flight],[data-setlang],[data-focus-person],[data-year]');
  if (!el || el.closest('.sheet')) return;
  const trip = route[0] === 'trip' ? Store.get(route[1]) : null;
  const sub = route[2];
  const ds = el.dataset;
  if (ds.year) { homeYear = homeYear === ds.year ? null : ds.year; return render(); }
  if (ds.go) return go(ds.go);
  if (ds.photo) return photoViewer(trip, ds.photo);
  if (ds.near) return nearPick(trip, ds.near);
  if (ds.nearSave) return nearSave(trip, +ds.nearSave);
  if (ds.nearGo) return nearGo(+ds.nearGo);
  if (ds.trtab) { trTab = ds.trtab; return render(); }
  if (ds.setlang) { setLang(ds.setlang); return render(); }
  if (ds.day !== undefined) { selDay = ds.day || null; return render(); }
  if (ds.addDay) return activityForm(trip, null, ds.addDay);
  if (ds.toggle) { e.stopPropagation(); const i = Store.get(ds.toggle); return Store.put('activity', { done: !i.data.done }, { id: i.id }); }
  if (ds.pack) { const i = Store.get(ds.pack); return Store.put('pack', { packed: !i.data.packed }, { id: i.id }); }
  if (ds.visit) { const i = Store.get(ds.visit); return Store.put('place', { visited: !i.data.visited }, { id: i.id }); }
  if (ds.delPlace) { if (el.dataset.armed) Store.remove(ds.delPlace); else { el.dataset.armed = 1; el.style.color = 'var(--red)'; toast(t('Delete') + '?'); } return; }
  if (ds.packtab) { packTab = ds.packtab; return render(); }
  if (ds.wxday) { const tr = Store.get(route[1]); if (tr) openWxDay(tr, ds.wxday); return; }
  if (ds.person && !e.target.closest('[data-act]')) {
    const st = keepMaps[location.hash], m = st && st.markers[ds.person];
    if (!m) return toast(t('%@ has not shared a location yet', memberName(ds.person)));
    $('#map-title').scrollIntoView({ behavior: 'smooth' });
    st.map.setView(m.getLatLng(), 15); m.openPopup(); return;
  }
  if (ds.focus || ds.focusPerson) { const st = keepMaps[location.hash], m = st && st.markers[ds.focus || ds.focusPerson]; if (m) { st.map.setView(m.getLatLng(), 15); m.openPopup(); window.scrollTo({ top: 0, behavior: 'smooth' }); } return; }
  if (ds.viewFlight) return viewFlight(trip, Store.get(ds.viewFlight));
  if (ds.edit) {
    const it = Store.get(ds.edit); if (!it) return;
    return ({ activity: activityForm, expense: expenseForm, pack: packForm, hotel: hotelForm, flight: flightForm, car: carForm }[it.kind])(trip, it);
  }
  switch (ds.act) {
    case 'back': return back();
    case 'lang': setLang(LANG === 'vi' ? 'en' : 'vi'); return render();
    case 'family': return go('#/group');
    case 'new-trip': return tripForm(null);
    case 'edit-trip': return tripForm(trip);
    case 'trip-menu': return tripMenu(trip);
    case 'del-trip': if (el.dataset.armed) { Store.remove(trip.id); go('#/'); } else { el.dataset.armed = 1; el.style.background = 'var(--red)'; el.style.color = '#fff'; el.innerHTML = `${icon('trash-2')} ${esc(t('Delete this trip?'))}`; toast(t('All plans, tickets and expenses of this trip will be deleted.')); } return;
    case 'sample': return sampleTrip();
    case 'wx-refresh': return loadWeather(trip, true);
    case 'add-activity': return activityForm(trip, null, selDay);
    case 'add-place': return placeSearchSheet(trip);
    case 'add-expense': return expenseForm(trip, null);
    case 'add-flight': return flightForm(trip, null);
    case 'add-hotel': return hotelForm(trip, null);
    case 'add-car': return carForm(trip, null);
    case 'add-transport': {
      const m = overlay(`<div class="tmenu" role="menu"><button type="button" data-m="flight">${icon('plane')}<span>${esc(t('Add flight'))}</span></button><button type="button" data-m="car">${icon('car')}<span>${esc(t('Add car rental'))}</span></button></div>`, 'menu');
      m.addEventListener('click', ev => { const b = ev.target.closest('[data-m]'); m.remove(); if (!b) return; trTab = b.dataset.m; render(); (b.dataset.m === 'car' ? carForm : flightForm)(trip, null); });
      return;
    }
    case 'suggest': return addSuggestions(trip);
    case 'install': return Install.show(true);
    case 'invite': { const r = await Install.shareInvite(Store.family.code, Store.family.name); if (r === 'copied') toast(t('Invite link copied')); return; }
    case 'copy-code': try { await navigator.clipboard.writeText(Store.family.code); toast(t('Copied')); } catch { toast(Store.family.code); } return;
    case 'g-join': {
      const code = $('#g-code').value.trim(), me = $('#g-me').value.trim();
      if (code.length < 4) return $('#g-code').focus();
      if (!me) return $('#g-me').focus();
      return enterGroup(false, code, me, el);
    }
    case 'admin': return adminSheet();
    case 'kick': {
      if (!el.dataset.armed) { el.dataset.armed = 1; el.innerHTML = `<b style="font-size:13px">${esc(t('Remove?'))}</b>`; toast(t('Tap again to remove %@ from the group', memberName(el.dataset.uid))); return; }
      try { await Store.removeMember(el.dataset.uid); toast(t('Removed')); } catch (err) { toast(t('Something went wrong') + ' — ' + String(err && err.message || '').slice(0, 100)); }
      return render();
    }
    case 'resync': toast(t('Syncing…')); await Store.sync(); render(); toast(Store.status === 'synced' ? t('Synced') : (Store.lastError || t('Something went wrong'))); return;
    case 'fam-leave':
      if (el.dataset.armed) { Store.setSharing(false); await Store.leaveFamily(); go('#/'); render(); }
      else { el.dataset.armed = 1; el.style.background = 'var(--red)'; el.style.color = '#fff'; el.innerHTML = esc(t('Leave this group?')); toast(t('You will need the code again to come back.')); }
      return;
    case 'edit-me':
      return openForm({ title: t('Your name'), values: { name: Store.me.name, color: Store.me.color }, fields: [{ k: 'name', l: 'Your name', req: true }, { k: 'color', l: 'Color', type: 'select', opts: COLORS.map((c, i) => ({ v: c, l: ['Xanh dương', 'Cam', 'Xanh lá', 'Tím', 'Hồng', 'Xanh ngọc', 'Vàng', 'Xám'][i] })) }], onSave: v => Store.updateMe(v.name, v.color) });
  }
});
window.addEventListener('hashchange', () => { selDay = null; closeSheet(); window.scrollTo(0, 0); render(); });

// ---------- Khởi động ----------
(async () => {
  setLang(LANG);
  Store.on(() => {
    if (Store.kicked) { Store.kicked = false; toast(t('You were removed from the group by the admin')); }
    if (!sheetEl) queueRender(); else Store._dirty = true;
  });
  const obs = new MutationObserver(() => { if (!sheetEl && Store._dirty) { Store._dirty = false; queueRender(); } });
  obs.observe(document.body, { childList: true });
  await Store.init();
  render();
  if (!Store.family) Install.show();
  if (Store.sharing && Store.family) Store.startLocation();
  document.addEventListener('visibilitychange', () => {
    Store.setPresence(document.visibilityState === 'visible');
    if (document.visibilityState === 'visible') { Store.sync(); if (Store.sharing && Store.family) { Store.startLocation(); Store._lastSent = 0; } }
    else Store.stopLocation();
  });
  if ('serviceWorker' in navigator) {
    // Có bản mới thì tự tải lại, không cần tắt app mở lại
    const hadCtrl = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl && !reloaded && !document.querySelector('.sheet-bg')) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
