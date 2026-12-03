// Hướng dẫn thêm app vào màn hình chính – tự hiện khi mở link bằng trình duyệt
'use strict';

const Install = (() => {
  const ua = navigator.userAgent;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const inApp = /FBAN|FBAV|Instagram|Zalo|Line\/|Messenger|TikTok|Snapchat|wv\)/i.test(ua);
  const isIOSChrome = isIOS && /CriOS/.test(ua);
  const isIPad = isIOS && !/iPhone|iPod/.test(ua);

  const vi = () => LANG === 'vi';
  const L = (v, e) => (vi() ? v : e);

  // Mã mời từ link ?join=XXXX
  const params = new URLSearchParams(location.search);
  const joinCode = (params.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (joinCode) { try { localStorage.setItem('ht.joinCode', joinCode); } catch {} }
  const pendingCode = () => { try { return localStorage.getItem('ht.joinCode') || ''; } catch { return ''; } };

  // Hình minh hoạ nhỏ, vẽ bằng SVG để dùng được offline
  const shareGlyph = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
  const plusSq = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>`;
  const dots = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;

  function phoneBar(highlight) {
    // Thanh dưới của Safari iPhone (hoặc thanh trên của iPad) với nút Chia sẻ được làm nổi
    return `<div class="ig-mock ${isIPad ? 'top' : ''}">
      <span class="ig-url">thtv494.github.io</span>
      <div class="ig-tools"><span>‹</span><span>›</span><span class="${highlight ? 'ig-hl' : ''}">${shareGlyph}</span><span>▢</span><span>⧉</span></div></div>`;
  }
  const menuMock = () => `<div class="ig-menu"><div>${L('Sao chép', 'Copy')}</div><div>${L('Thêm vào Mục ưa thích', 'Add to Favorites')}</div>
    <div class="ig-hl-row">${plusSq}<b>${L('Thêm vào MH chính', 'Add to Home Screen')}</b><small>${L('(tiếng Anh: Add to Home Screen)', '')}</small></div><div>${L('Tìm trên trang', 'Find on Page')}</div></div>`;
  const addMock = () => `<div class="ig-add"><span>${L('Huỷ', 'Cancel')}</span><b>${L('Thêm vào MH chính', 'Add to Home Screen')}</b><span class="ig-hl-txt">${L('Thêm', 'Add')}</span>
    <div class="ig-app"><img src="icon-180.png" alt=""><div><b>Travel Planner</b><small>thtv494.github.io</small></div></div></div>`;

  function steps() {
    if (inApp) {
      return [
        [L('Mở bằng Safari', 'Open in Safari'), L('Bạn đang xem trong một ứng dụng khác (Zalo, Facebook…). Bấm nút <b>⋯</b> hoặc <b>⋮</b> ở góc màn hình, chọn <b>Mở bằng trình duyệt / Open in Safari</b>.', 'You are inside another app (Facebook, Zalo…). Tap <b>⋯</b> or <b>⋮</b> in the corner and choose <b>Open in Safari / Open in browser</b>.'), ''],
        [L('Rồi làm theo hướng dẫn', 'Then follow the guide'), L('Hướng dẫn này sẽ hiện lại trong Safari.', 'This guide will show again in Safari.'), ''],
      ];
    }
    if (isAndroid) {
      return [
        [L('Bấm nút menu', 'Tap the menu'), L(`Trong Chrome, bấm <b>${dots}</b> ở góc trên bên phải.`, `In Chrome, tap <b>${dots}</b> at the top right.`), ''],
        [L('Chọn “Cài đặt ứng dụng”', 'Choose “Install app”'), L('Hoặc <b>Thêm vào màn hình chính</b>.', 'Or <b>Add to Home screen</b>.'), ''],
        [L('Bấm “Cài đặt”', 'Tap “Install”'), L('Biểu tượng Travel Planner sẽ có trên màn hình chính.', 'The Travel Planner icon will appear on your home screen.'), ''],
      ];
    }
    return [
      [L('Bấm nút Chia sẻ', 'Tap the Share button'),
        isIOSChrome ? L(`Trong Chrome, bấm nút <b>${shareGlyph}</b> ở thanh địa chỉ.`, `In Chrome, tap <b>${shareGlyph}</b> in the address bar.`)
          : isIPad ? L(`Nút <b>${shareGlyph}</b> nằm ở góc trên bên phải.`, `The <b>${shareGlyph}</b> button is at the top right.`)
          : L(`Nút <b>${shareGlyph}</b> nằm ở thanh dưới cùng (hoặc bấm <b>⋯</b> trước nếu không thấy).`, `The <b>${shareGlyph}</b> button is in the bottom bar (tap <b>⋯</b> first if you can't see it).`),
        phoneBar(true)],
      [L('Chọn “Thêm vào MH chính”', 'Choose “Add to Home Screen”'),
        L('Kéo xuống nếu chưa thấy. Máy để tiếng Anh thì là <b>Add to Home Screen</b>.', 'Scroll down if you don\'t see it.'), menuMock()],
      [L('Bấm “Thêm”', 'Tap “Add”'), L('Biểu tượng Travel Planner sẽ có trên màn hình chính. Từ nay mở app từ biểu tượng đó.', 'The Travel Planner icon will appear on your home screen. Open the app from there from now on.'), addMock()],
    ];
  }

  function show(force) {
    if (isStandalone()) return;
    if (!force) { try { if (sessionStorage.getItem('ht.installSkip')) return; } catch {} }
    if (!isIOS && !isAndroid && !force) return; // máy tính: không hiện tự động
    document.querySelector('.ig-bg')?.remove();
    const code = joinCode || pendingCode();
    const el = document.createElement('div');
    el.className = 'ig-bg';
    el.innerHTML = `<div class="ig" role="dialog" aria-modal="true" aria-labelledby="ig-t">
      <div class="ig-lang"><button type="button" data-igl="vi" class="${vi() ? 'on' : ''}">🇻🇳 Tiếng Việt</button><button type="button" data-igl="en" class="${vi() ? '' : 'on'}">🇺🇸 English</button></div>
      <div class="ig-head"><img src="icon-180.png" alt="" class="ig-icon"><div><h2 id="ig-t">${L('Cài Travel Planner lên điện thoại', 'Install Travel Planner')}</h2>
        <p>${L('Miễn phí, chỉ mất 10 giây. Sau đó app mở như ứng dụng thật và dùng được cả khi không có mạng.', 'Free, takes 10 seconds. It then opens like a real app and works offline.')}</p></div></div>
      ${code ? `<div class="ig-code"><div>${L('Bạn được mời vào nhóm đi chơi. Hãy nhớ mã này:', 'You were invited to a trip group. Remember this code:')}</div><b>${esc(code)}</b>
        <small>${L('Sau khi cài, mở app từ màn hình chính và nhập mã này.', 'After installing, open the app from your home screen and enter this code.')}</small>
        <button type="button" class="ig-copy">${L('Sao chép mã', 'Copy code')}</button></div>` : ''}
      <ol class="ig-steps">${steps().map(([h, p, art], i) => `<li><span class="ig-n">${i + 1}</span><div><b>${h}</b><p>${p}</p>${art}</div></li>`).join('')}</ol>
      <button type="button" class="btn ghost block ig-later">${L('Để sau, dùng trên trình duyệt', 'Later, use in the browser')}</button>
    </div>`;
    document.body.appendChild(el);
    el.querySelectorAll('[data-igl]').forEach(x => x.onclick = () => { setLang(x.dataset.igl); show(true); if (typeof render === 'function') render(); });
    el.querySelector('.ig-later').onclick = () => { try { sessionStorage.setItem('ht.installSkip', '1'); } catch {} el.remove(); };
    const cp = el.querySelector('.ig-copy');
    if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(code); cp.textContent = L('Đã sao chép ✓', 'Copied ✓'); } catch { cp.textContent = code; } };
  }

  function inviteLink(code) {
    const base = location.origin + location.pathname.replace(/index\.html$/, '');
    return `${base}?join=${encodeURIComponent(code)}`;
  }

  async function shareInvite(code, familyName) {
    const url = inviteLink(code);
    const text = L(`Mời bạn vào nhóm "${familyName}" trên Travel Planner ✈️ Mở link bằng Safari rồi làm theo hướng dẫn. Mã nhóm: ${code}`,
      `Join "${familyName}" on Travel Planner ✈️ Open the link in Safari and follow the guide. Group code: ${code}`);
    if (navigator.share) {
      try { await navigator.share({ title: 'Travel Planner', text, url }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch { return 'failed'; }
  }

  return { show, isStandalone, pendingCode, inviteLink, shareInvite, clearCode() { try { localStorage.removeItem('ht.joinCode'); } catch {} } };
})();
