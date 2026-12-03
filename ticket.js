// Đọc thông tin trên ảnh vé máy bay (OCR chạy ngay trên điện thoại, cần mạng lần đầu để tải bộ đọc chữ)
'use strict';

const Ticket = (() => {
  const AIRLINES = { DL: 'Delta', AA: 'American Airlines', UA: 'United', WN: 'Southwest', AS: 'Alaska Airlines', B6: 'JetBlue', NK: 'Spirit', F9: 'Frontier', G4: 'Allegiant', SY: 'Sun Country', HA: 'Hawaiian', VN: 'Vietnam Airlines', VJ: 'Vietjet', QH: 'Bamboo Airways', AC: 'Air Canada', WS: 'WestJet', AM: 'Aeroméxico', KE: 'Korean Air', OZ: 'Asiana', JL: 'JAL', NH: 'ANA', CX: 'Cathay Pacific', EVA: 'EVA Air', BR: 'EVA Air', CI: 'China Airlines', SQ: 'Singapore Airlines', TG: 'Thai Airways', QR: 'Qatar Airways', EK: 'Emirates', BA: 'British Airways', AF: 'Air France', LH: 'Lufthansa', KL: 'KLM' };
  const NAMES = [['DELTA', 'Delta'], ['AMERICAN', 'American Airlines'], ['UNITED', 'United'], ['SOUTHWEST', 'Southwest'], ['ALASKA', 'Alaska Airlines'], ['JETBLUE', 'JetBlue'], ['SPIRIT', 'Spirit'], ['FRONTIER', 'Frontier'], ['ALLEGIANT', 'Allegiant'], ['HAWAIIAN', 'Hawaiian'], ['VIETNAM AIRLINES', 'Vietnam Airlines'], ['VIETJET', 'Vietjet'], ['BAMBOO', 'Bamboo Airways'], ['KOREAN AIR', 'Korean Air'], ['EVA AIR', 'EVA Air'], ['CATHAY', 'Cathay Pacific'], ['AIR CANADA', 'Air Canada'], ['SUN COUNTRY', 'Sun Country']];
  const AIRPORTS = { ATL: 'Atlanta', AUS: 'Austin', BNA: 'Nashville', BOS: 'Boston', BWI: 'Baltimore', CLT: 'Charlotte', DAL: 'Dallas', DCA: 'Washington', DEN: 'Denver', DFW: 'Dallas', DTW: 'Detroit', EWR: 'Newark', FLL: 'Fort Lauderdale', HNL: 'Honolulu', HOU: 'Houston', IAD: 'Washington', IAH: 'Houston', JFK: 'New York', LAS: 'Las Vegas', LAX: 'Los Angeles', LGA: 'New York', MCO: 'Orlando', MDW: 'Chicago', MIA: 'Miami', MSP: 'Minneapolis', MSY: 'New Orleans', OAK: 'Oakland', ORD: 'Chicago', PDX: 'Portland', PHL: 'Philadelphia', PHX: 'Phoenix', PIT: 'Pittsburgh', RDU: 'Raleigh', SAN: 'San Diego', SAT: 'San Antonio', SEA: 'Seattle', SFO: 'San Francisco', SJC: 'San Jose', SLC: 'Salt Lake City', SMF: 'Sacramento', SNA: 'Orange County', STL: 'St. Louis', TPA: 'Tampa', OKC: 'Oklahoma City', TUL: 'Tulsa', ELP: 'El Paso', ABQ: 'Albuquerque', ANC: 'Anchorage', GEG: 'Spokane', BOI: 'Boise', YVR: 'Vancouver', YYZ: 'Toronto', SGN: 'Ho Chi Minh City', HAN: 'Hanoi', DAD: 'Da Nang', CXR: 'Nha Trang', PQC: 'Phu Quoc', ICN: 'Seoul', NRT: 'Tokyo', HND: 'Tokyo', TPE: 'Taipei', HKG: 'Hong Kong', SIN: 'Singapore', BKK: 'Bangkok', MEX: 'Mexico City', CUN: 'Cancún' };
  const MON = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, SEPT: 9, OCT: 10, NOV: 11, DEC: 12, THG: 0 };
  const p2 = n => String(n).padStart(2, '0');

  const CITY = { DALLAS: 'DFW', SEATTLE: 'SEA', HOUSTON: 'IAH', 'NEW YORK': 'JFK', CHICAGO: 'ORD', WASHINGTON: 'IAD', 'LOS ANGELES': 'LAX', 'SAN FRANCISCO': 'SFO', 'LAS VEGAS': 'LAS', ATLANTA: 'ATL', DENVER: 'DEN', BOSTON: 'BOS', MIAMI: 'MIA', ORLANDO: 'MCO', PHOENIX: 'PHX', PORTLAND: 'PDX', AUSTIN: 'AUS', 'SAN DIEGO': 'SAN', 'SAN ANTONIO': 'SAT', 'SALT LAKE CITY': 'SLC', MINNEAPOLIS: 'MSP', DETROIT: 'DTW', NEWARK: 'EWR', NASHVILLE: 'BNA', 'NEW ORLEANS': 'MSY', HONOLULU: 'HNL', ANCHORAGE: 'ANC', TORONTO: 'YYZ', VANCOUVER: 'YVR', HANOI: 'HAN', 'HO CHI MINH CITY': 'SGN', SAIGON: 'SGN', 'DA NANG': 'DAD', SEOUL: 'ICN', TOKYO: 'NRT', TAIPEI: 'TPE', 'HONG KONG': 'HKG', SINGAPORE: 'SIN', BANGKOK: 'BKK', 'MEXICO CITY': 'MEX', CANCUN: 'CUN', 'OKLAHOMA CITY': 'OKC', TULSA: 'TUL' };
  const MONS = 'JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC';
  const STOP = new Set(['NUMBER', 'RECORD', 'MANAGE', 'BOOKING', 'TICKET', 'DETAIL', 'STATUS', 'CHANGE', 'CANCEL', 'SELECT', 'ITINER', 'FLIGHT', 'SEATTLE', 'DALLAS']);
  const isoD = d => `${d[0]}-${p2(d[1])}-${p2(d[2])}`;

  // Bỏ thanh trạng thái của điện thoại (giờ, ngày hôm nay, pin %) ở đầu ảnh chụp màn hình
  function clean(raw) {
    const lines = String(raw || '').toUpperCase().replace(/[|]/g, ' ').split(/\n+/);
    const keep = lines.filter((l, i) => !(i < 3 && (/\d{1,3}\s?%/.test(l) || /^\s*\d{1,2}:\d{2}\s*(AM|PM)?\s+(MON|TUE|WED|THU|FRI|SAT|SUN)/.test(l))));
    return ' ' + keep.join(' ').replace(/\s+/g, ' ') + ' ';
  }
  function dates(T, y0) {
    const out = [];
    const add = (i, len, d) => { if (d[1] >= 1 && d[1] <= 12 && d[2] >= 1 && d[2] <= 31) out.push({ i, end: i + len, d }); };
    for (const m of T.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(m.index, m[0].length, [+m[1], +m[2], +m[3]]);
    for (const m of T.matchAll(new RegExp(`\\b(\\d{1,2})\\s?(${MONS})[A-Z]*\\.?,?\\s?(\\d{4}|\\d{2}(?![:\\d]))?\\b`, 'g'))) add(m.index, m[0].length, [m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : y0, MON[m[2]], +m[1]]);
    for (const m of T.matchAll(new RegExp(`\\b(${MONS})[A-Z]*\\.?\\s(\\d{1,2})(?![:\\d])(?:,?\\s?(\\d{4}))?\\b`, 'g'))) add(m.index, m[0].length, [m[3] ? +m[3] : y0, MON[m[1]], +m[2]]);
    for (const m of T.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g)) add(m.index, m[0].length, [m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[1], +m[2]]);
    out.sort((a, b) => a.i - b.i);
    // bỏ ngày trùng vị trí (hai mẫu cùng bắt một chỗ)
    return out.filter((x, k) => !out.slice(0, k).some(y => x.i < y.end));
  }
  function times(T) {
    return [...T.matchAll(/\b(\d{1,2})[:.h](\d{2})\s?(AM|PM|A\.M\.|P\.M\.)?(?=\b|\s|$)/g)].map(x => {
      let h = +x[1]; const mi = +x[2]; const ap = (x[3] || '').replace(/\./g, '');
      if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0;
      return h < 24 && mi < 60 ? { i: x.index, v: `${p2(h)}:${p2(mi)}` } : null;
    }).filter(Boolean);
  }
  function flightNos(T) {
    const out = [];
    for (const m of T.matchAll(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4})\b/g)) {
      if (!AIRLINES[m[1]]) continue;
      const before = T.slice(Math.max(0, m.index - 8), m.index), after = T.slice(m.index + m[0].length, m.index + m[0].length + 3);
      if ((m[1] === 'AM' || m[1] === 'PM') && (/\d[:.]\d{2}\s?$/.test(before) || /^[:.]\d/.test(after))) continue;
      if (/^[:.]\d/.test(after)) continue;
      out.push({ i: m.index, code: m[1], num: m[2] });
    }
    return out;
  }
  function airports(T) {
    return [...T.matchAll(/\b([A-Z]{3})\b/g)].filter(x => AIRPORTS[x[1]] && !(x[1] === 'SAT' && new RegExp(`^,?\\s?(${MONS})`).test(T.slice(x.index + 3, x.index + 9).trim()))).map(x => ({ i: x.index, c: x[1] }));
  }
  function booking(T) {
    for (const m of T.matchAll(/(?:CONFIRMATION|BOOKING|RECORD LOCATOR|PNR|RESERVATION|MÃ ĐẶT CHỖ)(?:\s*(?:CODE|NUMBER|NO\.?|#))?/g)) {
      const toks = T.slice(m.index + m[0].length, m.index + m[0].length + 40).replace(/[:#.,]/g, ' ').trim().split(' ').slice(0, 4);
      for (const tk of toks) if (/^[A-Z0-9]{6}$/.test(tk) && /[A-Z]/.test(tk) && !STOP.has(tk) && !/^[A-Z]{2}\d{1,4}$/.test(tk)) return tk;
    }
    return null;
  }
  const cityCode = s => { s = s.trim().replace(/\s+/g, ' '); for (const k of Object.keys(CITY)) if (s.endsWith(k)) return CITY[k]; return null; };

  // Đọc tất cả chuyến bay trong ảnh (vé lượt đi + lượt về, email xác nhận…)
  function parseAll(raw, yearHint) {
    const T = clean(raw);
    const y0 = yearHint || new Date().getFullYear();
    const now = new Date();
    let ds = dates(T, y0);
    const notToday = ds.filter(x => !(x.d[1] === now.getMonth() + 1 && x.d[2] === now.getDate()));
    if (notToday.length) ds = notToday;
    // Gộp các ngày giống nhau đứng liền nhau
    const anchors = [];
    for (const x of ds) { const last = anchors[anchors.length - 1]; if (!last || isoD(last.d) !== isoD(x.d)) anchors.push({ ...x }); }
    // "Dallas to Seattle" ngay trước ngày → thuộc chuyến đó
    let prev = 0;
    for (const a of anchors) {
      const pre = T.slice(Math.max(prev, a.i - 50), a.i);
      const m = pre.match(/([A-Z][A-Z .]{1,24}?)\s+(?:TO|→|->)\s+([A-Z][A-Z .]{1,24}?)[\s,•·-]*(?:MON|TUE|WED|THU|FRI|SAT|SUN)?[A-Z]*[\s,•·-]*$/);
      if (m) { const f = cityCode(m[1]), t = cityCode(m[2]); if (f && t && f !== t) { a.route = [f, t]; a.i = Math.max(prev, a.i - 50) + m.index; } }
      prev = a.end;
    }
    const book = booking(T);
    const counts = {}; for (const x of airports(T)) counts[x.c] = (counts[x.c] || 0) + 1;
    const segs = [];
    const chunks = anchors.length ? anchors.map((a, k) => ({ a, text: T.slice(k === 0 ? 0 : a.i, k + 1 < anchors.length ? anchors[k + 1].i : T.length), core: T.slice(a.i, k + 1 < anchors.length ? anchors[k + 1].i : T.length) })) : [{ a: null, text: T, core: T }];
    for (const { a, text, core } of chunks) {
      const out = {};
      let ap = airports(core).map(x => x.c);
      if (new Set(ap).size < 2) ap = airports(text).map(x => x.c);
      let uniq = [...new Set(ap)];
      // Mã sân bay chỉ xuất hiện 1 lần trong cả ảnh dễ là chữ đọc nhầm (vd. SAN) → ưu tiên mã lặp lại
      const strong = uniq.filter(c => (counts[c] || 0) >= 2);
      if (strong.length >= 2) uniq = strong;
      const r = text.match(/\b([A-Z]{3})\s*(?:→|->|—|–|>|TO|✈)\s*([A-Z]{3})\b/);
      if (r && AIRPORTS[r[1]] && AIRPORTS[r[2]]) { out.from = r[1]; out.to = r[2]; }
      else if (a && a.route && !(uniq.length >= 2 && uniq.includes(a.route[0]) && uniq.includes(a.route[1]) && uniq.indexOf(a.route[0]) > uniq.indexOf(a.route[1]) && false)) { [out.from, out.to] = a.route; }
      else if (uniq.length >= 2) { out.from = uniq[0]; out.to = uniq[1]; }
      if (out.from) out.fromCity = AIRPORTS[out.from];
      if (out.to) out.toCity = AIRPORTS[out.to];
      const fn = flightNos(text)[0];
      if (fn) { out.number = `${fn.code} ${fn.num}`; out.airline = AIRLINES[fn.code]; }
      for (const [k, v] of NAMES) if (text.includes(k)) { out.airline = out.airline || v; break; }
      let m2;
      if ((m2 = text.match(/\bSEAT[\s:#.]{0,4}(\d{1,2}[A-K])\b/) || text.match(/\bGHẾ[\s:#.]{0,4}(\d{1,2}[A-K])\b/))) out.seat = m2[1];
      if ((m2 = text.match(/\bGATE[\s:#.]{0,4}([A-Z]?\d{1,3}[A-Z]?)\b/) || text.match(/\bCỬA[\s:#.]{0,4}([A-Z]?\d{1,3}[A-Z]?)\b/))) out.gate = m2[1];
      if ((m2 = text.match(/\bTERMINAL[\s:#.]{0,4}([A-Z0-9]{1,2})\b/) || text.match(/\bNHÀ GA[\s:#.]{0,4}([A-Z0-9]{1,2})\b/))) out.terminal = m2[1];
      const tm = times(text);
      if (a) {
        const d = isoD(a.d);
        if (tm[0]) out.dep = `${d}T${tm[0].v}`; else out.dep = `${d}T08:00`;
        const t2 = tm.find(x => x.v !== tm[0]?.v);
        if (t2) {
          let ad = d;
          if (t2.v < tm[0].v) { const n = new Date(a.d[0], a.d[1] - 1, a.d[2] + 1); ad = isoD([n.getFullYear(), n.getMonth() + 1, n.getDate()]); }
          out.arr = `${ad}T${t2.v}`;
        }
      }
      if (book) out.booking = book;
      const useful = (out.from ? 1 : 0) + (out.number ? 1 : 0) + (tm.length ? 1 : 0);
      if (useful >= 2 || (!anchors.length && useful)) segs.push(out);
    }
    for (let k = 1; k < segs.length; k++) {
      const p = segs[k - 1], f = segs[k];
      if (p.from && p.to && f.from === p.to && f.to && f.to !== p.from && (counts[f.to] || 0) < 2) { f.to = p.from; f.toCity = AIRPORTS[f.to]; }
    }
    const al = segs.find(f => f.airline);
    if (al) segs.forEach(f => { if (!f.airline) f.airline = al.airline; });
    // Bỏ chuyến trùng (cùng số hiệu & ngày)
    const seen = new Set();
    return segs.filter(f => { const k = `${f.number || ''}|${(f.dep || '').slice(0, 10)}|${f.from || ''}`; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  function parse(raw, yearHint) { return parseAll(raw, yearHint)[0] || {}; }

  let loading = null;
  function load() {
    if (window.Tesseract) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
      s.onload = ok; s.onerror = () => { loading = null; bad(new Error('ocr_load')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  async function read(file, yearHint) {
    await load();
    const { data } = await Tesseract.recognize(file, 'eng');
    return parseAll(data.text, yearHint);
  }

  // Đọc email/ảnh xác nhận thuê xe
  const RENTALS = ['Fox', 'Hertz', 'Avis', 'Enterprise', 'Budget', 'National', 'Alamo', 'Sixt', 'Dollar', 'Thrifty', 'Payless', 'Turo', 'Zipcar', 'Advantage', 'Ace'];
  const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
  function parseCar(raw, yearHint) {
    const y0 = yearHint || new Date().getFullYear(), now = new Date();
    const lines = String(raw || '').split(/\n+/).map(l => l.trim()).filter(Boolean)
      .filter((l, i) => !(i < 3 && (/\d{1,3}\s?%/.test(l) || /^\d{1,2}:\d{2}\s*(AM|PM)?\s+(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(l))));
    const U = ' ' + lines.join(' ').toUpperCase() + ' ';
    const out = {};
    for (const c of RENTALS) if (new RegExp(`\\b${c.toUpperCase()}\\b`).test(U)) { out.company = c; break; }
    let m = U.match(/\b([A-Z0-9]{1,3}-[A-Z0-9]{5,14}|[A-Z0-9]{8,14})\b/g);
    if (m) out.code = m.find(x => /\d/.test(x) && /[A-Z]/.test(x)) || undefined;
    if ((m = U.match(/\b(?:CONFIRMATION|RESERVATION)(?:\s*(?:CODE|NUMBER|NO\.?|#))?[\s:#]{0,4}([A-Z0-9-]{6,16})\b/)) && /\d/.test(m[1])) out.code = m[1];
    if ((m = U.match(/([A-Z][A-Z-]+(?: [A-Z0-9-]+){1,2}) OR SIMILAR/))) out.car = title(m[1].replace(/^(?:RENT A CAR|CAR) /, ''));
    const dt = s => {
      const x = s.toUpperCase().match(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)[A-Z]*\.?\s(\d{1,2})(?:,?\s(\d{4}))?[,\s]+(?:AT\s)?(\d{1,2})[:.](\d{2})\s?(AM|PM)?/)
        || s.toUpperCase().match(/\b(\d{1,2})\s(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)[A-Z]*\.?(?:,?\s(\d{4}))?[,\s]+(?:AT\s)?(\d{1,2})[:.](\d{2})\s?(AM|PM)?/);
      if (!x) return null;
      let mo, d; if (/^\d/.test(x[1])) { d = +x[1]; mo = MON[x[2]]; } else { mo = MON[x[1]]; d = +x[2]; }
      let h = +x[4]; if (x[6] === 'PM' && h < 12) h += 12; if (x[6] === 'AM' && h === 12) h = 0;
      if (mo === now.getMonth() + 1 && d === now.getDate() && !x[3]) return null;
      return `${x[3] || y0}-${p2(mo)}-${p2(d)}T${p2(h)}:${x[5]}`;
    };
    const block = re => {
      const i = lines.findIndex(l => re.test(l)); if (i < 0) return {};
      const r = {};
      for (const l of lines.slice(i + 1, i + 5)) {
        if (/^(drop-?\s?off|return|driver|pick-?\s?up)/i.test(l)) break;
        const d = dt(l); if (d) { r.at = r.at || d; continue; }
        if (!r.addr && /\d/.test(l) && /[a-z]{3}/i.test(l)) r.addr = l.replace(/\s+/g, ' ');
        else if (!r.addr && /airport|intl|terminal/i.test(l)) r.addr = l;
      }
      return r;
    };
    const pu = block(/^pick-?\s?up\b/i), dof = block(/^(drop-?\s?off|return)\b/i);
    if (pu.addr) out.pickup = pu.addr; if (pu.at) out.pickupAt = pu.at;
    if (dof.addr) out.dropoff = dof.addr; if (dof.at) out.dropoffAt = dof.at;
    const di = lines.findIndex(l => /driver details|main driver|driver name/i.test(l));
    if (di >= 0) { const n = lines.slice(di + 1, di + 4).find(l => /^[A-Za-zÀ-ỹ][A-Za-zÀ-ỹ'.-]+(?: [A-Za-zÀ-ỹ'.-]+){1,3}$/.test(l) && !/age|driver|details/i.test(l)); if (n) out.driver = n; }
    // Tổng tiền: "Total $213.21", "Already Paid $213.21" (có thể nằm ở dòng kế)
    const money = l => { const m = l.match(/\$\s?([\d,]+\.\d{2})\b/) || l.match(/\b([\d,]+\.\d{2})\s?(?:USD)?$/); return m ? m[1].replace(/,/g, '') : null; };
    for (const re of [/^(grand\s+)?total\b/i, /already paid|amount paid|total paid|total charged/i]) {
      const i = lines.findIndex(l => re.test(l) && !/per day|daily/i.test(l));
      if (i >= 0) { const v = money(lines[i]) || (lines[i + 1] ? money(lines[i + 1]) : null); if (v) { out.price = v; break; } }
    }
    return out;
  }
  async function readCar(file, yearHint) {
    await load();
    const { data } = await Tesseract.recognize(file, 'eng');
    return parseCar(data.text, yearHint);
  }

  return { parse, parseAll, parseCar, read, readCar };
})();
