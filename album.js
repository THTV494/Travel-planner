// ---------- Album ảnh chung của chuyến đi (Supabase Storage, bucket riêng tư) ----------
const BUCKET = 'trip-photos';
DOODLES.photos = `<rect x="9" y="20" width="42" height="30" rx="7" fill="#b9dcf2"/><path d="M21 20l3-6h12l3 6" fill="#d7ecf8"/>
    <circle cx="30" cy="35" r="9" fill="#fff8ea"/><circle cx="30" cy="35" r="4.5" fill="#6c8fb8"/><circle cx="28.5" cy="33.5" r="1.3" fill="#fff" stroke="none"/>
    <rect x="42" y="24" width="5" height="3.5" rx="1.2" fill="#f07a68" stroke-width="1.6"/>
    <g transform="rotate(14 50 45)"><rect x="41" y="34" width="17" height="20" rx="2" fill="#fff"/><rect x="43.5" y="36.5" width="12" height="11" fill="#f7cf5a" stroke-width="1.6"/></g>
    <path d="M10 12l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#f7cf5a" stroke-width="1.4"/>`;

const Album = {
  urls: {}, busy: false, status: '',
  url(p) { const x = this.urls[p]; return x && x.exp > Date.now() ? x.u : ''; },
  async sign(paths) {
    const need = [...new Set(paths)].filter(p => p && !this.url(p));
    if (!need.length || !Store.sb) return;
    for (let i = 0; i < need.length; i += 100) {
      const { data, error } = await Store.sb.storage.from(BUCKET).createSignedUrls(need.slice(i, i + 100), 6 * 3600);
      if (error) throw error;
      for (const x of data || []) if (x.signedUrl) this.urls[x.path] = { u: x.signedUrl, exp: Date.now() + 5 * 3600e3 };
    }
  },
  toBlob(file, max, q) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const sc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(b => b ? res({ b, w: c.width, h: c.height }) : rej(new Error('image')), 'image/jpeg', q);
      };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image')); };
      img.src = u;
    });
  },
  async upload(trip, files, onStep) {
    const st = Store.sb.storage.from(BUCKET);
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      onStep(i + 1, files.length);
      const f = files[i], id = uuid(), base = `${Store.family.id}/${trip.id}/${id}`;
      const full = await this.toBlob(f, 2048, 0.82), th = await this.toBlob(f, 480, 0.72);
      let r = await st.upload(base + '.jpg', full.b, { contentType: 'image/jpeg', upsert: false });
      if (r.error) throw r.error;
      r = await st.upload(base + '_t.jpg', th.b, { contentType: 'image/jpeg', upsert: false });
      if (r.error) throw r.error;
      const taken = f.lastModified ? new Date(f.lastModified) : new Date();
      Store.put('photo', { path: base + '.jpg', thumb: base + '_t.jpg', w: full.w, h: full.h, by: Store.userId, takenAt: taken.toISOString() }, { id, tripId: trip.id });
      ok++;
    }
    return ok;
  },
  async del(item) {
    await Store.sb.storage.from(BUCKET).remove([item.data.path, item.data.thumb]);
    Store.remove(item.id);
  },
};

function AlbumPage(trip) {
  const list = Store.list('photo', trip.id).sort((a, b) => (b.data.takenAt || '').localeCompare(a.data.takenAt || ''));
  const online = !!(Store.sb && Store.family && Store.userId);
  const days = [];
  for (const p of list) { const k = (p.data.takenAt || '').slice(0, 10); const g = days[days.length - 1]; if (g && g.k === k) g.items.push(p); else days.push({ k, items: [p] }); }
  const html = `${bar(t('Photos'))}
  <main class="wrap stack">
    <div class="card al-head"><div class="grow"><b>${esc(t('%d photos', list.length))}</b><div class="small muted">${esc(t('Everyone in the group can see and download these photos.'))}</div></div>
      <label class="btn ${online ? '' : 'disabled'}">${icon('plus')} ${esc(t('Add photos'))}<input type="file" id="al-file" accept="image/*" multiple hidden ${online ? '' : 'disabled'}></label></div>
    <div class="small al-status" id="al-status">${esc(Album.status || (online ? '' : t('Connect to the internet to see shared photos.')))}</div>
    ${!list.length ? `<div class="card">${empty('image', t('No photos yet'), t('Add the first photo of the trip!'))}</div>` : ''}
    ${days.map(g => `<div><div class="list-h">${esc(g.k ? fmt.day(parseD(g.k)) : '')}</div><div class="al-grid">${g.items.map(p => {
      const u = Album.url(p.data.thumb);
      return `<button class="al-cell" data-photo="${p.id}"><img alt="" data-thumb="${esc(p.data.thumb)}" ${u ? `src="${esc(u)}"` : ''} loading="lazy"></button>`; }).join('')}</div></div>`).join('')}
  </main>`;
  return {
    html, async mount() {
      const inp = $('#al-file');
      if (inp) inp.onchange = async () => {
        const files = [...inp.files]; inp.value = ''; if (!files.length || Album.busy) return;
        Album.busy = true;
        const say = s => { Album.status = s; const el = $('#al-status'); if (el) el.textContent = s; };
        try { const n = await Album.upload(trip, files, (i, k) => say(t('Uploading %d/%d…', i, k))); say(t('Added %d photos', n)); }
        catch (e) { say(t('Upload failed') + ' — ' + String(e && (e.message || e.error) || e).slice(0, 120)); }
        finally { Album.busy = false; setTimeout(() => { if (!Album.busy) say(''); Album.status = ''; }, 4000); }
      };
      try {
        await Album.sign(list.map(p => p.data.thumb));
        document.querySelectorAll('img[data-thumb]').forEach(img => { const u = Album.url(img.dataset.thumb); if (u && img.src !== u) img.src = u; });
      } catch (e) { const el = $('#al-status'); if (el) el.textContent = t('Could not load photos') + ' — ' + String(e && e.message || e).slice(0, 120); }
    },
  };
}

async function photoViewer(trip, id) {
  let list = Store.list('photo', trip.id).sort((a, b) => (b.data.takenAt || '').localeCompare(a.data.takenAt || ''));
  let i = Math.max(0, list.findIndex(p => p.id === id));
  const el = overlay(`<div class="pv"><div class="pv-top"><button class="glass-i" data-pv="close" aria-label="Close">${icon('x')}</button><span class="grow pv-cap"></span>
    <button class="glass-i" data-pv="save" aria-label="${esc(t('Save'))}">${icon('download')}</button><button class="glass-i pv-del" data-pv="del" aria-label="${esc(t('Delete'))}">${icon('trash-2')}</button></div>
    <div class="pv-img"><img alt=""></div>
    <button class="pv-nav l" data-pv="prev" aria-label="Previous">${icon('chevron-left')}</button><button class="pv-nav r" data-pv="next" aria-label="Next">${icon('chevron-right')}</button></div>`, 'pv-bg');
  const img = $('.pv-img img', el);
  const show = async () => {
    const p = list[i]; if (!p) return el.remove();
    $('.pv-cap', el).innerHTML = `<b>${esc(memberName(p.data.by) || p.data.createdBy || '')}</b><small>${esc(p.data.takenAt ? fmt.day(new Date(p.data.takenAt)) : '')} · ${i + 1}/${list.length}</small>`;
    $('.pv-del', el).hidden = p.data.by !== Store.userId;
    $('[data-pv="prev"]', el).hidden = i === 0; $('[data-pv="next"]', el).hidden = i === list.length - 1;
    img.src = Album.url(p.data.thumb) || '';
    try { await Album.sign([p.data.path]); if (list[i] === p) img.src = Album.url(p.data.path); } catch {}
  };
  let x0 = null;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) { const j = i + (dx < 0 ? 1 : -1); if (j >= 0 && j < list.length) { i = j; show(); } } });
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-pv]'); if (!b) return;
    const k = b.dataset.pv, p = list[i];
    if (k === 'close') return el.remove();
    if (k === 'prev' && i > 0) { i--; return show(); }
    if (k === 'next' && i < list.length - 1) { i++; return show(); }
    if (k === 'save') {
      try {
        const blob = await (await fetch(Album.url(p.data.path))).blob();
        const file = new File([blob], `${(trip.data.name || 'trip').replace(/[^\w-]+/g, '_')}-${i + 1}.jpg`, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
      } catch (err) { if (!err || err.name !== 'AbortError') toast(t('Something went wrong')); }
      return;
    }
    if (k === 'del') {
      if (!b.dataset.armed) { b.dataset.armed = 1; b.style.background = 'var(--red)'; toast(t('Tap again to delete this photo')); return; }
      try { await Album.del(p); list = list.filter(x => x !== p); if (i >= list.length) i = list.length - 1; delete b.dataset.armed; b.style.background = ''; show(); }
      catch (err) { toast(t('Something went wrong')); }
    }
  });
  show();
}
