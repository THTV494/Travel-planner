// Lưu trữ offline (IndexedDB) + đồng bộ với Supabase cho cả nhóm.
// Mỗi thứ (chuyến đi, hoạt động, khoản chi…) là một "item": {id, kind, trip_id, data, deleted, updated_at}
// Ghi vào máy trước, đẩy lên máy chủ khi có mạng. Xung đột: bản sửa sau cùng thắng.

const DB_NAME = 'hanh-trinh';
const idb = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this._db = r.result; res(r.result); };
      r.onerror = () => rej(r.error);
    });
  },
  async get(key) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const r = db.transaction('kv').objectStore('kv').get(key);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async set(key, val) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  },
};

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() :
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
  }));

const Store = {
  items: {},          // id -> item
  pending: new Set(), // id chưa đẩy lên
  family: null,       // {id, name, code}
  me: { name: '', color: '#216bd9' },
  members: [],
  locations: [],
  lastPull: null,
  status: 'local',    // local | offline | syncing | synced | error
  sb: null,
  userId: null,
  listeners: new Set(),
  _saveTimer: null,
  _channel: null,

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
  emit() { for (const fn of this.listeners) fn(); },

  async load() {
    try {
      const saved = await idb.get('state');
      if (saved) {
        this.items = saved.items || {};
        this.pending = new Set(saved.pending || []);
        this.family = saved.family || null;
        this.me = saved.me || this.me;
        this.lastPull = saved.lastPull || null;
        this.members = saved.members || [];
        this.locations = saved.locations || [];
      }
    } catch (e) { console.warn('IDB load failed', e); }
  },

  persist() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      idb.set('state', {
        items: this.items, pending: [...this.pending], family: this.family, me: this.me,
        lastPull: this.lastPull, members: this.members, locations: this.locations,
      }).catch(e => console.warn('IDB save failed', e));
    }, 150);
  },

  // ---- Truy vấn ----
  list(kind, tripId) {
    return Object.values(this.items).filter(i => !i.deleted && i.kind === kind && (tripId === undefined || i.trip_id === tripId));
  },
  get(id) { const i = this.items[id]; return i && !i.deleted ? i : null; },

  // ---- Ghi ----
  put(kind, data, { id, tripId, owner } = {}) {
    const old = id ? this.items[id] : null;
    const item = {
      id: id || uuid(),
      kind,
      owner: owner !== undefined ? owner : (old ? old.owner || null : null),
      trip_id: tripId !== undefined ? tripId : (old ? old.trip_id : null),
      data: { ...(old ? old.data : {}), ...data },
      deleted: false,
      updated_at: new Date().toISOString(),
    };
    if (!old || !old.data.createdBy) item.data.createdBy = item.data.createdBy || this.me.name || '';
    this.items[item.id] = item;
    this.pending.add(item.id);
    this.persist(); this.emit(); this.push();
    return item;
  },
  remove(id) {
    const old = this.items[id];
    if (!old) return;
    const now = new Date().toISOString();
    const mark = it => { this.items[it.id] = { ...it, deleted: true, updated_at: now }; this.pending.add(it.id); };
    mark(old);
    if (old.kind === 'trip') Object.values(this.items).filter(i => i.trip_id === id && !i.deleted).forEach(mark);
    this.persist(); this.emit(); this.push();
  },

  // ---- Đồng bộ ----
  get configured() { return !!(window.HT_CONFIG && HT_CONFIG.supabaseUrl && HT_CONFIG.supabaseKey && window.supabase); },

  async init() {
    await this.load();
    window.addEventListener('online', () => this.sync());
    window.addEventListener('offline', () => this.setStatus());
    if (!this.configured) { this.setStatus(); return; }
    this.sb = supabase.createClient(HT_CONFIG.supabaseUrl, HT_CONFIG.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'ht.auth' },
    });
    this.sync();
  },

  setStatus(s) {
    if (s) this.status = s;
    else if (!this.configured || !this.family) this.status = 'local';
    else if (!navigator.onLine) this.status = 'offline';
    this.emit();
  },

  async ensureUser() {
    if (!this.sb) throw new Error('not_configured');
    const { data } = await this.sb.auth.getSession();
    if (data.session) { this.userId = data.session.user.id; return this.userId; }
    const r = await this.sb.auth.signInAnonymously();
    if (r.error) throw r.error;
    this.userId = r.data.user.id;
    return this.userId;
  },

  async createFamily(name, memberName) {
    await this.ensureUser();
    const { data, error } = await this.sb.rpc('create_family', { p_name: name, p_member: memberName, p_color: this.me.color });
    if (error) throw error;
    return this._joined(data, memberName);
  },

  async joinFamily(code, memberName) {
    await this.ensureUser();
    const c = code.trim().toUpperCase();
    const { data, error } = await this.sb.rpc('join_group', { p_code: c, p_member: memberName, p_color: this.me.color });
    if (error) throw error;
    this.adminCode = data.is_admin ? c : '';
    return this._joined(data, memberName);
  },

  _joined(fam, memberName) {
    const row = Array.isArray(fam) ? fam[0] : fam;
    this.family = { id: row.id, name: row.name, code: row.code };
    this.me.name = memberName;
    // Mỗi nhóm có dữ liệu riêng: bắt đầu sạch rồi tải dữ liệu của nhóm về
    if (this._channel) { this.sb.removeChannel(this._channel); this._channel = null; }
    this.members = []; this.locations = [];
    this.items = {};
    this.pending.clear();
    this.lastPull = null;
    this.persist();
    this.sync();
    return this.family;
  },

  get adminCode() { try { return localStorage.getItem('ht.adminCode') || ''; } catch { return ''; } },
  set adminCode(v) { try { if (v) localStorage.setItem('ht.adminCode', v); else localStorage.removeItem('ht.adminCode'); } catch {} },
  online: new Set(),

  async removeMember(uid) {
    const { error } = await this.sb.rpc('remove_member', { p_family: this.family.id, p_admin: this.adminCode, p_user: uid });
    if (error) throw error;
    this.members = this.members.filter(m => m.user_id !== uid);
    this.locations = this.locations.filter(l => l.user_id !== uid);
    this.persist(); this.emit();
  },

  async publicGroupName() {
    if (!this.sb || !navigator.onLine) return null;
    const { data, error } = await this.sb.rpc('group_name');
    if (error) return null;
    return data;
  },

  async renameGroup(adminName, name) {
    const { data, error } = await this.sb.rpc('rename_group', { p_family: this.family.id, p_admin: adminName, p_name: name });
    if (error) throw error;
    this.family.name = data;
    this.persist(); this.emit();
    return data;
  },

  async verifyAdmin(name) {
    const { data, error } = await this.sb.rpc('verify_admin', { p_family: this.family.id, p_admin: name });
    if (error) throw error;
    return data === true;
  },

  async changeCode(adminName, code) {
    const { data, error } = await this.sb.rpc('change_group_code', { p_family: this.family.id, p_admin: adminName, p_code: code });
    if (error) throw error;
    this.family.code = data;
    this.persist(); this.emit();
    return data;
  },

  setPresence(on) {
    if (!this._channel) return;
    (on ? this._channel.track({ at: Date.now() }) : this._channel.untrack()).catch(() => {});
  },

  async leaveFamily() {
    try {
      if (this.sb && this.userId && this.family) {
        await this.sb.from('locations').delete().eq('user_id', this.userId);
        await this.sb.from('members').delete().eq('family_id', this.family.id).eq('user_id', this.userId);
      }
    } catch (e) { console.warn(e); }
    if (this._channel) { this.sb.removeChannel(this._channel); this._channel = null; }
    this.family = null; this.adminCode = ""; this.online = new Set(); this.members = []; this.locations = []; this.pending.clear(); this.lastPull = null;
    this.items = {};
    this.persist(); this.setStatus();
  },

  async sync() {
    if (!this.sb || !this.family) { this.setStatus(); return; }
    if (!navigator.onLine) { this.setStatus('offline'); return; }
    if (this._syncing) { this._again = true; return; }
    this._syncing = true;
    this.setStatus('syncing');
    try {
      await this.ensureUser();
      await this.push(true);
      await this.pull();
      await this.loadPeople();
      this.subscribe();
      this.lastError = '';
      this._healed = false;
      this.setStatus('synced');
    } catch (e) {
      console.warn('sync failed', e);
      this.lastError = [e && e.code, e && (e.message || e.error_description || e.msg), e && e.details, e && e.hint].filter(Boolean).join(' · ').slice(0, 300) || String(e);
      // Tự sửa: phiên đăng nhập hỏng hoặc mất quyền thành viên → đăng nhập lại và vào lại nhóm bằng mã đã lưu
      if (!this._healed && navigator.onLine && /JWT|jwt|401|403|42501|PGRST30|row-level|permission|not_member|session/i.test(this.lastError + ' ' + (e && e.status))) {
        this._healed = true;
        try {
          if (/JWT|jwt|401|session|PGRST30/i.test(this.lastError + ' ' + (e && e.status))) { await this.sb.auth.signOut().catch(() => {}); this.userId = null; }
          await this.ensureUser();
          const r = await this.sb.rpc('join_group', { p_code: this.adminCode || this.family.code, p_member: this.me.name || 'Bạn', p_color: this.me.color });
          if (!r.error) { this._again = true; return; }
          if (/removed/.test(r.error.message || '')) { this.kicked = true; await this.leaveFamily(); return; }
        } catch (e2) { console.warn('heal failed', e2); }
      }
      this.setStatus(navigator.onLine ? 'error' : 'offline');
    } finally {
      this._syncing = false;
      if (this._again) { this._again = false; this.sync(); }
    }
  },

  async push(inSync) {
    if (!this.sb || !this.family || !navigator.onLine || !this.userId) return;
    if (!this.pending.size) return;
    if (this._pushing) { this._pushAgain = true; return; }
    this._pushing = true;
    try {
      const ids = [...this.pending];
      const rows = ids.map(id => this.items[id]).filter(Boolean).map(i => ({
        id: i.id, family_id: this.family.id, kind: i.kind, trip_id: i.trip_id,
        data: i.data, deleted: i.deleted, updated_at: i.updated_at, ...(i.owner ? { owner: i.owner } : {}),
      }));
      for (let k = 0; k < rows.length; k += 50) {
        const { error } = await this.sb.from('items').upsert(rows.slice(k, k + 50));
        if (error) throw error;
      }
      ids.forEach(id => { if (this.items[id] && rows.find(r => r.id === id && r.updated_at === this.items[id].updated_at)) this.pending.delete(id); });
      this.persist();
      if (!inSync) this.setStatus('synced');
    } catch (e) {
      if (!inSync) { console.warn('push failed', e); this.setStatus(navigator.onLine ? 'error' : 'offline'); }
      else throw e;
    } finally {
      this._pushing = false;
      if (this._pushAgain) { this._pushAgain = false; this.push(); }
    }
  },

  merge(row) {
    const cur = this.items[row.id];
    if (cur && this.pending.has(row.id) && cur.updated_at > row.updated_at) return false;
    if (cur && cur.updated_at >= row.updated_at && !this.pending.has(row.id)) return false;
    this.items[row.id] = { id: row.id, kind: row.kind, trip_id: row.trip_id, owner: row.owner || null, data: row.data || {}, deleted: row.deleted, updated_at: row.updated_at };
    this.pending.delete(row.id);
    return true;
  },

  async pull() {
    let from = 0, changed = false, newest = this.lastPull;
    for (;;) {
      let q = this.sb.from('items').select('*').eq('family_id', this.family.id).order('updated_at').range(from, from + 499);
      if (this.lastPull) q = q.gt('updated_at', this.lastPull);
      const { data, error } = await q;
      if (error) throw error;
      for (const row of data) { if (this.merge(row)) changed = true; if (!newest || row.updated_at > newest) newest = row.updated_at; }
      if (data.length < 500) break;
      from += 500;
    }
    this.lastPull = newest;
    if (changed) { this.persist(); this.emit(); }
  },

  async loadPeople() {
    const [m, l] = await Promise.all([
      this.sb.from('members').select('*').eq('family_id', this.family.id),
      this.sb.from('locations').select('*').eq('family_id', this.family.id),
    ]);
    if (m.error) throw m.error;
    if (l.error) throw l.error;
    if (this.userId && !m.data.some(x => x.user_id === this.userId)) throw new Error('not_member');
    this.members = m.data;
    this.locations = l.data;
    const fam = await this.sb.from('families').select('*').eq('id', this.family.id).maybeSingle();
    if (fam.data) this.family = { id: fam.data.id, name: fam.data.name, code: fam.data.code };
    this.persist(); this.emit();
  },

  subscribe() {
    if (this._channel || !this.family) return;
    const f = `family_id=eq.${this.family.id}`;
    this._channel = this.sb.channel('family-' + this.family.id, { config: { presence: { key: this.userId || 'x' } } })
      .on('presence', { event: 'sync' }, () => {
        const st = this._channel ? this._channel.presenceState() : {};
        this.online = new Set(Object.keys(st));
        this.emit();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: f }, p => {
        if (p.new && p.new.id && this.merge(p.new)) {
          if (!this.lastPull || p.new.updated_at > this.lastPull) this.lastPull = p.new.updated_at;
          this.persist(); this.emit();
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'locations', filter: f }, p => {
        if (p.eventType === 'DELETE') this.locations = this.locations.filter(x => x.user_id !== (p.old && p.old.user_id));
        else this.locations = [...this.locations.filter(x => x.user_id !== p.new.user_id), p.new];
        this.persist(); this.emit();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: f }, () => this.loadPeople().catch(() => {}))
      .subscribe(status => {
        if (status === 'SUBSCRIBED' && document.visibilityState === 'visible') this._channel.track({ at: Date.now() }).catch(() => {});
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.sb.removeChannel(this._channel); this._channel = null;
        }
      });
  },

  // ---- Vị trí ----
  _watch: null,
  _lastSent: 0,
  myLocation: null,
  get sharing() { try { return localStorage.getItem('ht.shareLoc') === '1'; } catch { return false; } },
  setSharing(on) {
    try { localStorage.setItem('ht.shareLoc', on ? '1' : '0'); } catch {}
    if (on) this.startLocation(); else this.stopLocation();
    this.emit();
  },
  startLocation(onError) {
    if (this._watch !== null || !navigator.geolocation) return;
    this._watch = navigator.geolocation.watchPosition(pos => {
      this.myLocation = { lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, at: Date.now() };
      this.emit();
      if (Date.now() - this._lastSent > 30000) this.sendLocation();
    }, err => {
      this.stopLocation();
      try { localStorage.setItem('ht.shareLoc', '0'); } catch {}
      if (onError) onError(err);
      this.locationError = err.code === 1 ? 'denied' : 'error';
      this.emit();
    }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 30000 });
  },
  stopLocation() {
    if (this._watch !== null) navigator.geolocation.clearWatch(this._watch);
    this._watch = null;
  },
  async sendLocation() {
    if (!this.sb || !this.family || !this.userId || !this.myLocation || !navigator.onLine) return;
    this._lastSent = Date.now();
    const row = {
      user_id: this.userId, family_id: this.family.id, name: this.me.name, color: this.me.color,
      lat: this.myLocation.lat, lon: this.myLocation.lon, accuracy: this.myLocation.accuracy,
      updated_at: new Date().toISOString(),
    };
    const { error } = await this.sb.from('locations').upsert(row);
    if (!error) { this.locations = [...this.locations.filter(x => x.user_id !== row.user_id), row]; this.emit(); }
  },

  async updateMe(name, color) {
    this.me = { name, color };
    this.persist(); this.emit();
    if (this.sb && this.family && this.userId) {
      await this.sb.from('members').update({ name, color }).eq('family_id', this.family.id).eq('user_id', this.userId);
      this.loadPeople().catch(() => {});
    }
  },
};

// ---- Thời tiết (Open-Meteo, lưu lại để xem offline) ----
const Weather = {
  // Độ F, mph, inch (người dùng ở Mỹ)
  async refresh(trip) {
    const d = trip.data;
    if (d.lat == null || d.lon == null) return;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}` +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_direction_10m_dominant' +
      '&hourly=temperature_2m,weather_code,precipitation_probability,is_day' +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day' +
      '&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto&forecast_days=16';
    const r = await fetch(url);
    if (!r.ok) throw new Error('weather');
    const j = await r.json();
    const D = j.daily, H = j.hourly || { time: [] };
    const days = D.time.map((date, i) => ({
      date, code: D.weather_code[i], hi: D.temperature_2m_max[i], lo: D.temperature_2m_min[i],
      rain: D.precipitation_probability_max ? D.precipitation_probability_max[i] : null,
      precip: D.precipitation_sum ? D.precipitation_sum[i] : null,
      feelHi: D.apparent_temperature_max ? D.apparent_temperature_max[i] : null,
      feelLo: D.apparent_temperature_min ? D.apparent_temperature_min[i] : null,
      sunrise: D.sunrise ? D.sunrise[i] : null, sunset: D.sunset ? D.sunset[i] : null,
      uv: D.uv_index_max ? D.uv_index_max[i] : null,
      wind: D.wind_speed_10m_max ? D.wind_speed_10m_max[i] : null, windDir: D.wind_direction_10m_dominant ? D.wind_direction_10m_dominant[i] : null,
    })).filter(x => x.code != null);
    const hours = H.time.map((time, i) => ({ time, temp: H.temperature_2m[i], code: H.weather_code[i], rain: H.precipitation_probability ? H.precipitation_probability[i] : null, day: H.is_day ? H.is_day[i] : 1 })).filter(x => x.temp != null);
    const c = j.current || null;
    const now = c ? { temp: c.temperature_2m, feel: c.apparent_temperature, hum: c.relative_humidity_2m, code: c.weather_code, wind: c.wind_speed_10m, day: c.is_day } : null;
    const all = (await idb.get('weather')) || {};
    all[trip.id] = { v: 2, days, hours, now, tz: j.timezone, at: Date.now(), lat: d.lat, lon: d.lon };
    await idb.set('weather', all);
    return all[trip.id];
  },
  async cached(trip) {
    const all = (await idb.get('weather')) || {};
    const w = all[trip.id];
    return w && w.v === 2 && w.lat === trip.data.lat && w.lon === trip.data.lon ? w : null;
  },
};

// ---- Tìm địa điểm (OpenStreetMap Nominatim, cần mạng) ----
// Tìm địa điểm cả tên chỗ (khách sạn, cabin…) lẫn địa chỉ: Photon trước, Nominatim sau
async function searchAny(q, near) {
  const out = [];
  try {
    const j = await (await fetch('https://photon.komoot.io/api/?limit=6&q=' + encodeURIComponent(q) + (near && near.lat != null ? `&lat=${near.lat}&lon=${near.lon}` : ''))).json();
    for (const f of j.features || []) {
      const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
      const city = p.city || p.town || p.village || p.district || p.county || '';
      const street = [p.housenumber, p.street].filter(Boolean).join(' ');
      const name = p.name || street || city;
      const address = [p.name && street ? street : '', city !== name ? city : '', p.state, p.country].filter(Boolean).join(', ');
      out.push({ name, address, lat, lon, city, state: p.state || p.country || '' });
    }
  } catch {}
  try { for (const r of await searchPlaces(q)) out.push(r); } catch {}
  const seen = new Set();
  return out.filter(r => { const k = r.lat.toFixed(3) + ',' + r.lon.toFixed(3); return !seen.has(k) && seen.add(k); }).slice(0, 6);
}

async function searchPlaces(q, near) {
  let url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&q=' + encodeURIComponent(q) +
    '&accept-language=' + (LANG === 'vi' ? 'vi,en' : 'en');
  if (near && near.lat != null) {
    const d = 0.6;
    url += `&viewbox=${near.lon - d},${near.lat + d},${near.lon + d},${near.lat - d}`;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error('search');
  const j = await r.json();
  return j.map(x => ({
    name: x.name || x.display_name.split(',')[0],
    address: x.display_name,
    lat: +x.lat, lon: +x.lon,
    city: x.address ? (x.address.city || x.address.town || x.address.village || x.address.hamlet || x.address.county || '') : '',
    state: x.address ? (x.address.state || x.address.country || '') : '',
  }));
}
