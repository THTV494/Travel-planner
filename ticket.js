// Đọc thông tin trên ảnh vé máy bay (OCR chạy ngay trên điện thoại, cần mạng lần đầu để tải bộ đọc chữ)
'use strict';

const Ticket = (() => {
  const AIRLINES = { DL: 'Delta', AA: 'American Airlines', UA: 'United', WN: 'Southwest', AS: 'Alaska Airlines', B6: 'JetBlue', NK: 'Spirit', F9: 'Frontier', G4: 'Allegiant', SY: 'Sun Country', HA: 'Hawaiian', VN: 'Vietnam Airlines', VJ: 'Vietjet', QH: 'Bamboo Airways', AC: 'Air Canada', WS: 'WestJet', AM: 'Aeroméxico', KE: 'Korean Air', OZ: 'Asiana', JL: 'JAL', NH: 'ANA', CX: 'Cathay Pacific', EVA: 'EVA Air', BR: 'EVA Air', CI: 'China Airlines', SQ: 'Singapore Airlines', TG: 'Thai Airways', QR: 'Qatar Airways', EK: 'Emirates', BA: 'British Airways', AF: 'Air France', LH: 'Lufthansa', KL: 'KLM' };
  const NAMES = [['DELTA', 'Delta'], ['AMERICAN', 'American Airlines'], ['UNITED', 'United'], ['SOUTHWEST', 'Southwest'], ['ALASKA', 'Alaska Airlines'], ['JETBLUE', 'JetBlue'], ['SPIRIT', 'Spirit'], ['FRONTIER', 'Frontier'], ['ALLEGIANT', 'Allegiant'], ['HAWAIIAN', 'Hawaiian'], ['VIETNAM AIRLINES', 'Vietnam Airlines'], ['VIETJET', 'Vietjet'], ['BAMBOO', 'Bamboo Airways'], ['KOREAN AIR', 'Korean Air'], ['EVA AIR', 'EVA Air'], ['CATHAY', 'Cathay Pacific'], ['AIR CANADA', 'Air Canada'], ['SUN COUNTRY', 'Sun Country']];
  const AIRPORTS = { ATL: 'Atlanta', AUS: 'Austin', BNA: 'Nashville', BOS: 'Boston', BWI: 'Baltimore', CLT: 'Charlotte', DAL: 'Dallas', DCA: 'Washington', DEN: 'Denver', DFW: 'Dallas', DTW: 'Detroit', EWR: 'Newark', FLL: 'Fort Lauderdale', HNL: 'Honolulu', HOU: 'Houston', IAD: 'Washington', IAH: 'Houston', JFK: 'New York', LAS: 'Las Vegas', LAX: 'Los Angeles', LGA: 'New York', MCO: 'Orlando', MDW: 'Chicago', MIA: 'Miami', MSP: 'Minneapolis', MSY: 'New Orleans', OAK: 'Oakland', ORD: 'Chicago', PDX: 'Portland', PHL: 'Philadelphia', PHX: 'Phoenix', PIT: 'Pittsburgh', RDU: 'Raleigh', SAN: 'San Diego', SAT: 'San Antonio', SEA: 'Seattle', SFO: 'San Francisco', SJC: 'San Jose', SLC: 'Salt Lake City', SMF: 'Sacramento', SNA: 'Orange County', STL: 'St. Louis', TPA: 'Tampa', OKC: 'Oklahoma City', TUL: 'Tulsa', ELP: 'El Paso', ABQ: 'Albuquerque', ANC: 'Anchorage', GEG: 'Spokane', BOI: 'Boise', YVR: 'Vancouver', YYZ: 'Toronto', SGN: 'Ho Chi Minh City', HAN: 'Hanoi', DAD: 'Da Nang', CXR: 'Nha Trang', PQC: 'Phu Quoc', ICN: 'Seoul', NRT: 'Tokyo', HND: 'Tokyo', TPE: 'Taipei', HKG: 'Hong Kong', SIN: 'Singapore', BKK: 'Bangkok', MEX: 'Mexico City', CUN: 'Cancún' };
  const MON = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, SEPT: 9, OCT: 10, NOV: 11, DEC: 12, THG: 0 };
  const p2 = n => String(n).padStart(2, '0');

  function parse(raw, yearHint) {
    const T = ' ' + String(raw || '').toUpperCase().replace(/[|]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const out = {};
    // Tuyến bay
    let m = T.match(/\b([A-Z]{3})\s*(?:→|->|—|–|-|>|TO|✈)\s*([A-Z]{3})\b/);
    if (m && AIRPORTS[m[1]] && AIRPORTS[m[2]]) { out.from = m[1]; out.to = m[2]; }
    if (!out.from) {
      const codes = [...T.matchAll(/\b([A-Z]{3})\b/g)].map(x => x[1]).filter(c => AIRPORTS[c]);
      const uniq = [...new Set(codes)];
      if (uniq.length >= 2) { out.from = uniq[0]; out.to = uniq[1]; }
    }
    if (out.from) out.fromCity = AIRPORTS[out.from];
    if (out.to) out.toCity = AIRPORTS[out.to];
    // Hãng & số hiệu
    m = T.match(/\b(?:FLIGHT|FLT|CHUYẾN BAY)?\s*([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4})\b/g);
    for (const s of m || []) {
      const x = s.trim().match(/([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4})$/);
      if (x && AIRLINES[x[1]]) { out.number = x[1] + ' ' + x[2]; out.airline = AIRLINES[x[1]]; break; }
    }
    for (const [k, v] of NAMES) if (T.includes(k)) { out.airline = out.airline || v; break; }
    // Mã đặt chỗ, ghế, cổng, nhà ga
    m = T.match(/(?:CONFIRMATION|BOOKING|RECORD LOCATOR|PNR|RESERVATION|MÃ ĐẶT CHỖ)(?:\s*(?:CODE|NUMBER|NO\.?|#))?[\s:#.]{0,4}([A-Z0-9]{6})\b/);
    if (m && /[A-Z]/.test(m[1])) out.booking = m[1];
    m = T.match(/\bSEAT[\s:#.]{0,4}(\d{1,2}[A-K])\b/) || T.match(/\bGHẾ[\s:#.]{0,4}(\d{1,2}[A-K])\b/);
    if (m) out.seat = m[1];
    m = T.match(/\bGATE[\s:#.]{0,4}([A-Z]?\d{1,3}[A-Z]?)\b/) || T.match(/\bCỬA[\s:#.]{0,4}([A-Z]?\d{1,3}[A-Z]?)\b/);
    if (m) out.gate = m[1];
    m = T.match(/\bTERMINAL[\s:#.]{0,4}([A-Z0-9]{1,2})\b/) || T.match(/\bNHÀ GA[\s:#.]{0,4}([A-Z0-9]{1,2})\b/);
    if (m) out.terminal = m[1];
    // Ngày
    let date = null;
    const y0 = yearHint || new Date().getFullYear();
    if ((m = T.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))) date = [+m[1], +m[2], +m[3]];
    else if ((m = T.match(/\b(\d{1,2})\s?(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)[A-Z]*\.?,?\s?(\d{2,4})?\b/))) date = [m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : y0, MON[m[2]], +m[1]];
    else if ((m = T.match(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)[A-Z]*\.?\s(\d{1,2}),?\s?(\d{4})?\b/))) date = [m[3] ? +m[3] : y0, MON[m[1]], +m[2]];
    else if ((m = T.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/))) date = [m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[1], +m[2]];
    // Giờ
    const times = [...T.matchAll(/\b(\d{1,2})[:.h](\d{2})\s?(AM|PM|A\.M\.|P\.M\.)?(?=\b|\s)/g)]
      .map(x => { let h = +x[1]; const mi = +x[2]; const ap = (x[3] || '').replace(/\./g, ''); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return h < 24 && mi < 60 ? `${p2(h)}:${p2(mi)}` : null; })
      .filter(Boolean);
    if (date && date[1] >= 1 && date[1] <= 12 && date[2] >= 1 && date[2] <= 31) {
      const d = `${date[0]}-${p2(date[1])}-${p2(date[2])}`;
      if (times[0]) out.dep = `${d}T${times[0]}`;
      if (times[1]) out.arr = `${d}T${times[1] < times[0] ? times[1] : times[1]}`;
      if (!times[0]) out.dep = `${d}T08:00`;
    }
    return out;
  }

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
    return parse(data.text, yearHint);
  }

  return { parse, read };
})();
