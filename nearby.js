// ---------- Gợi ý địa điểm quanh điểm đến (OpenStreetMap Overpass + Wikipedia, miễn phí) ----------
// [key, tên, emoji, màu, bộ lọc Overpass | 'wiki', loại khi lưu]
const NEAR_CATS = [
  ['see', 'Must-see', '🌟', '#f59e0b', 'wiki', 'sightseeing'],
  ['food', 'Restaurant', '🍽️', '#f97316', '[amenity=restaurant]', 'food'],
  ['cafe', 'Cafe', '☕', '#b45309', '[amenity=cafe]', 'food'],
  ['bakery', 'Bakery', '🥐', '#d97706', '[shop=bakery]', 'food'],
  ['bar', 'Bar & Party', '🍸', '#db2777', '[amenity~"^(bar|pub|nightclub)$"]', 'activity'],
  ['brew', 'Brewery', '🍺', '#ca8a04', '[craft=brewery];nwr(around:R)[microbrewery=yes]', 'food'],
  ['museum', 'Museum', '🏛️', '#be185d', '[tourism~"^(museum|gallery)$"]', 'sightseeing'],
  ['park', 'Park', '🌳', '#16a34a', '[leisure=park][name]', 'sightseeing'],
  ['fun', 'Amusement & Kids', '🎡', '#e11d48', '[tourism~"^(theme_park|zoo|aquarium)$"];nwr(around:R)[leisure~"^(water_park|amusement_arcade)$"]', 'activity'],
  ['shop', 'Shopping', '🛍️', '#eab308', '[shop~"^(mall|department_store|outlet)$"]', 'shopping'],
  ['market', 'Food Market', '🛒', '#65a30d', '[shop~"^(supermarket|greengrocer)$"];nwr(around:R)[amenity=marketplace]', 'shopping'],
  ['gas', 'Gas Station', '⛽', '#57534e', '[amenity=fuel]', 'transport'],
  ['ev', 'EV Charger', '🔌', '#0891b2', '[amenity=charging_station]', 'transport'],
  ['parking', 'Parking', '🅿️', '#2563eb', '[amenity=parking][access!=private]', 'transport'],
  ['pharmacy', 'Pharmacy', '💊', '#dc2626', '[amenity=pharmacy]', 'other'],
  ['hospital', 'Hospital', '🏥', '#ef4444', '[amenity~"^(hospital|clinic)$"]', 'other'],
  ['atm', 'ATM & Bank', '🏧', '#475569', '[amenity~"^(atm|bank)$"]', 'other'],
  ['laundry', 'Laundry', '🧺', '#64748b', '[shop~"^(laundry|dry_cleaning)$"]', 'other'],
];
const Near = { cat: null, res: {}, busy: false, err: '', center: null };
const kmBetween = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const distText = km => LANG === 'vi' ? (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`) : (km < 0.3 ? `${Math.round(km * 3281)} ft` : `${(km * 0.621).toFixed(1)} mi`);

async function nearCenter(trip) {
  const st = keepMaps[location.hash];
  if (st && st.map && st.moved) { const c = st.map.getCenter(); return [c.lat, c.lng]; }
  const d = trip.data;
  if (d.lat != null) return [d.lat, d.lon];
  const r = (await searchPlaces(d.city || d.destination || d.name))[0];
  if (r) { Store.put('trip', { lat: r.lat, lon: r.lon }, { id: trip.id }); return [r.lat, r.lon]; }
  return null;
}
// Gửi cùng lúc tới nhiều máy chủ Overpass, lấy cái trả lời trước; mỗi cái tối đa 14 giây
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function overpass(q) {
  const ctrls = [];
  const one = async host => {
    const c = new AbortController(); ctrls.push(c); const tm = setTimeout(() => c.abort(), 14000);
    try {
      const r = await fetch(host, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: c.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); if (j.remark && !(j.elements || []).length && /error|timed out/i.test(j.remark)) throw new Error(j.remark);
      return j;
    } finally { clearTimeout(tm); }
  };
  try { return await Promise.any(OVERPASS.map(one)); }
  finally { ctrls.forEach(c => c.abort()); }
}
// Dự phòng: Photon tìm theo loại địa điểm (nhanh, ít kết quả hơn)
const PHOTON_TAG = { food: ['restaurant', 'amenity:restaurant'], cafe: ['cafe', 'amenity:cafe'], bakery: ['bakery', 'shop:bakery'], bar: ['bar', 'amenity:bar'], brew: ['brewery', 'craft:brewery'], museum: ['museum', 'tourism:museum'], park: ['park', 'leisure:park'], fun: ['zoo', 'tourism:zoo'], shop: ['mall', 'shop:mall'], market: ['supermarket', 'shop:supermarket'], gas: ['gas station', 'amenity:fuel'], ev: ['charging station', 'amenity:charging_station'], parking: ['parking', 'amenity:parking'], pharmacy: ['pharmacy', 'amenity:pharmacy'], hospital: ['hospital', 'amenity:hospital'], atm: ['atm', 'amenity:atm'], laundry: ['laundry', 'shop:laundry'] };
async function photonNear(key, c) {
  const [q, tag] = PHOTON_TAG[key] || []; if (!q) return [];
  const j = await (await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${c[0]}&lon=${c[1]}&osm_tag=${tag}&limit=30&location_bias_scale=0.1`)).json();
  return (j.features || []).map(f => { const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
    return { name: p.name || t(NEAR_CATS.find(x => x[0] === key)[1]), sub: [p.housenumber, p.street, p.city].filter(Boolean).join(' '), lat, lon, km: kmBetween(c, [lat, lon]) }; })
    .filter(r => r.km < 40).sort((a, b) => a.km - b.km);
}
async function nearFetch(key, c) {
  const cat = NEAR_CATS.find(x => x[0] === key);
  if (cat[4] === 'wiki') {
    const u = `https://${LANG === 'vi' ? 'vi' : 'en'}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${c[0]}|${c[1]}&ggsradius=10000&ggslimit=50&prop=pageimages|coordinates|description&piprop=thumbnail&pithumbsize=160`;
    let pages = Object.values(((await (await fetch(u)).json()).query || {}).pages || {});
    if (LANG === 'vi' && pages.length < 8) {
      const u2 = u.replace('vi.wikipedia', 'en.wikipedia');
      pages = pages.concat(Object.values(((await (await fetch(u2)).json()).query || {}).pages || {}));
    }
    const bad = /\b(school|church|district|neighborhood|county|station|company|corporation|street|avenue|highway|route|bridge over|cemetery|census)\b|trường|giáo xứ|quận|phường/i;
    return pages.filter(p => p.coordinates && !bad.test((p.description || '') + ' ' + p.title))
      .map(p => ({ name: p.title, sub: p.description || '', lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, img: p.thumbnail && p.thumbnail.source, km: kmBetween(c, [p.coordinates[0].lat, p.coordinates[0].lon]) }))
      .filter((x, i, arr) => arr.findIndex(y => kmBetween([x.lat, x.lon], [y.lat, y.lon]) < 0.15) === i)
      .sort((a, b) => (!!b.img - !!a.img) || a.km - b.km).slice(0, 30);
  }
  for (const R of [4000, 20000]) {
    const parts = cat[4].split(';').map(s => (s.startsWith('nwr') ? s : `nwr(around:R)${s}`).replace(/R\)/, `${R})`) + ';').join('');
    let j;
    try { j = await overpass(`[out:json][timeout:12];(${parts});out center tags 60;`); }
    catch (e) { const alt = await photonNear(key, c).catch(() => []); if (alt.length) return alt.slice(0, 40); throw e; }
    const out = (j.elements || []).map(e => {
      const g = e.tags || {}, lat = e.lat ?? (e.center && e.center.lat), lon = e.lon ?? (e.center && e.center.lon);
      if (lat == null || !g.name && !['gas', 'ev', 'parking', 'atm'].includes(key)) return null;
      const addr = [g['addr:housenumber'], g['addr:street'], g['addr:city']].filter(Boolean).join(' ');
      const kind = (g.cuisine || g.brand || g.operator || '').replace(/[_;]/g, ' ').replace(/^./, s => s.toUpperCase());
      return { name: g.name || g.brand || g.operator || t(cat[1]), sub: [kind, addr].filter(Boolean).join(' · '), lat, lon, km: kmBetween(c, [lat, lon]), web: g.website || g['contact:website'] || '', phone: g.phone || g['contact:phone'] || '' };
    }).filter(Boolean);
    const seen = new Set();
    const uniq = out.sort((a, b) => a.km - b.km).filter(x => { const k = x.name + Math.round(x.lat * 1e3); return !seen.has(k) && seen.add(k); });
    if (uniq.length >= 6 || R === 20000) return uniq.slice(0, 40);
  }
  return [];
}

function nearHTML(trip) {
  const list = Near.cat ? Near.res[Near.cat] : null;
  const cat = NEAR_CATS.find(x => x[0] === Near.cat);
  const saved = new Set(Store.list('place', trip.id).map(p => p.data.name + '|' + (+p.data.lat).toFixed(4)));
  return `<div class="card near"><h3>${icon('sparkles')} ${esc(t('Suggestions nearby'))}</h3>
    <div class="near-chips">${NEAR_CATS.map(([k, l, e, col]) => `<button class="near-chip ${Near.cat === k ? 'on' : ''}" data-near="${k}" style="--c:${col}"><span>${e}</span>${esc(t(l))}</button>`).join('')}</div>
    ${Near.busy ? `<div class="small muted near-msg"><span class="spin"></span> ${esc(t('Looking around…'))}</div>` : ''}
    ${Near.err ? `<div class="small near-msg" style="color:var(--red)">${esc(Near.err)}</div>` : ''}
    ${!Near.cat ? `<div class="small muted near-msg">${esc(t('Pick a type to see places around your destination. Move the map to look somewhere else.'))}</div>` : ''}
    ${list && !list.length && !Near.busy ? `<div class="small muted near-msg">${esc(t('Nothing found nearby.'))}</div>` : ''}
    ${list && list.length ? `<div class="list plain near-list">${list.map((r, i) => {
      const isSaved = saved.has(r.name + '|' + (+r.lat).toFixed(4));
      return `<div class="li">
        ${r.img ? `<img class="near-img" src="${esc(r.img)}" alt="" loading="lazy">` : `<span class="near-dot" style="--c:${cat[3]}">${cat[2]}</span>`}
        <div class="grow tap" data-near-go="${i}"><div class="title">${esc(r.name)}</div><div class="sub">${esc(distText(r.km))}${r.sub ? ' · ' + esc(r.sub.slice(0, 70)) : ''}</div></div>
        <a class="btn-i" href="https://maps.apple.com/?daddr=${r.lat},${r.lon}&q=${encodeURIComponent(r.name)}" target="_blank" rel="noopener" aria-label="${esc(t('Directions'))}">${icon('navigation', 'sm')}</a>
        <button class="btn-i ${isSaved ? 'near-saved' : ''}" data-near-save="${i}" aria-label="${esc(t('Save'))}" ${isSaved ? 'disabled' : ''}>${icon(isSaved ? 'check' : 'plus', 'sm')}</button></div>`; }).join('')}</div>` : ''}
  </div>`;
}
function nearPins() {
  const st = keepMaps[location.hash]; if (!st || !window.L) return;
  if (!st.near) { st.near = L.layerGroup().addTo(st.map); st.map.on('dragstart zoomstart', () => { st.moved = true; }); }
  st.near.clearLayers(); st.nearMk = [];
  const list = Near.cat && Near.res[Near.cat]; if (!list) return;
  const cat = NEAR_CATS.find(x => x[0] === Near.cat);
  list.forEach(r => st.nearMk.push(L.marker([r.lat, r.lon], { icon: L.divIcon({ className: '', html: `<div class="near-pin" style="--c:${cat[3]}">${cat[2]}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }) }).bindPopup(`<b>${esc(r.name)}</b><br>${esc(distText(r.km))}`).addTo(st.near)));
  if (list.length) { st.map.fitBounds(list.slice(0, 15).map(r => [r.lat, r.lon]).concat(Near.center ? [Near.center] : []), { padding: [30, 30], maxZoom: 15 }); }
}
async function nearPick(trip, key) {
  if (Near.cat === key && !Near.busy) { Near.cat = null; render(); return; }
  Near.cat = key; Near.err = '';
  const st = keepMaps[location.hash];
  const c = await nearCenter(trip).catch(() => null);
  if (!c) { Near.err = t('Add a destination to the trip first.'); render(); return; }
  const ck = key + '@' + c[0].toFixed(2) + ',' + c[1].toFixed(2);
  if (Near.res[ck]) { Near.res[key] = Near.res[ck]; Near.center = c; render(); return; }
  Near.busy = true; delete Near.res[key]; render();
  try { Near.res[key] = Near.res[ck] = await nearFetch(key, c); Near.center = c; if (st) st.moved = false; }
  catch (e) { Near.err = t('Could not load suggestions. Check your connection and try again.'); }
  Near.busy = false;
  if (Near.cat === key) render();
}
function nearSave(trip, i) {
  const r = Near.res[Near.cat][i], cat = NEAR_CATS.find(x => x[0] === Near.cat);
  Store.put('place', { name: r.name, address: r.sub || '', lat: r.lat, lon: r.lon, cat: cat[5], visited: false }, { tripId: trip.id });
  toast(t('Saved to your places'));
}
function nearGo(i) {
  const st = keepMaps[location.hash], m = st && st.nearMk && st.nearMk[i];
  if (m) { st.map.setView(m.getLatLng(), 16); m.openPopup(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
}
