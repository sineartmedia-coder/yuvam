// Yuvam - ana uygulama: bina sayfasi, 3D duzenleyici, FPS gezinme
{
  const PI = Math.PI, H = 2.7, T = .07, TX = .12, DH = 2.1, EYE = 1.62, CUT = 1.15;
  const $ = s => document.querySelector(s);
  // Onbellekte eski sayfa kalmissa (yeni kod + eski sayfa) bir kez tazele
  if (!$('#bMenu') || !$('#bFull') || !$('#bAdd')) {
    try { if (!sessionStorage.getItem('yv-rl')) { sessionStorage.setItem('yv-rl', '1'); location.replace(location.pathname + '?r=' + Date.now() + location.hash); } } catch (e) { }
    throw new Error('Yuvam: sayfa eski, tazeleniyor');
  }
  try { sessionStorage.removeItem('yv-rl'); } catch (e) { }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = v => Math.round(v * 100) / 100;

  // ---------- Kayit ----------
  const mem = {}; let LS = null;
  try { localStorage.setItem('yv__', '1'); localStorage.removeItem('yv__'); LS = localStorage; } catch (e) { }
  const get = k => { try { const v = LS ? LS.getItem(k) : mem[k]; return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const put = (k, v) => { const s = JSON.stringify(v); mem[k] = s; try { LS && LS.setItem(k, s); } catch (e) { } };

  // ---------- Daireler ----------
  const APTS = [];
  BUILDING.forEach((f, fi) => f.a.forEach(a => APTS.push({ id: 'daire-' + a.no, no: a.no, kat: f.k, fi, p: a.p, m: a.m || 0 })));
  const aptById = Object.fromEntries(APTS.map(a => [a.id, a]));
  // Kullanicinin cizdigi evler (js/cizim.js ile)
  const CUSTK = 'yv-evler';
  let CUST = [];
  function registerCustom() {
    for (const k of Object.keys(aptById)) if (aptById[k].custom) delete aptById[k];
    for (const k of Object.keys(PLANS)) if (k.startsWith('U_')) delete PLANS[k];
    CUST = (get(CUSTK) || []).filter(c => c && c.id && c.r && c.r.length);
    for (const c of CUST) {
      const fl = [c, ...(c.up || [])], n = fl.filter(f => f.r && f.r.length).length;
      fl.forEach((f, i) => {
        if (!f.r || !f.r.length) return;
        const id = i ? c.id + '-k' + i : c.id;
        PLANS['U_' + id] = i ? { ...f, n: c.name, k: c.k, f: c.f, sd: fl[i - 1].s || [] } : c;
        aptById[id] = { id, custom: true, house: c.id, fl: i, nfl: n, title: c.name || 'Evimiz', kat: n > 1 ? (i ? i + '. kat' : 'Zemin kat') : 'Kendi çizdiğin ev', p: 'U_' + id, m: 0, fi: i };
      });
    }
  }
  registerCustom();
  const aptName = a => a.custom ? a.title + (a.nfl > 1 ? ' · ' + (a.fl ? a.fl + '. kat' : 'Zemin') : '') : 'Daire ' + a.no;
  function getPlan(a) {
    const P = PLANS[a.p];
    const rooms = P.r.map(r => ({ id: r[0], n: r[1], t: r[2], x: r[3], z: r[4], w: r[5], d: r[6], g: r[7] || null }));
    const cols = (P.c || []).map(c => ({ x: c[0], z: c[1], w: c[2], d: c[3] }));
    const stairs = (P.s || []).map(s => ({ x: s[0], z: s[1], w: s[2], d: s[3], dir: s[4] || 'N', sp: s[5] === 'spiral' })), sdown = (P.sd || []).map(s => ({ x: s[0], z: s[1], w: s[2], d: s[3], dir: s[4] || 'N' }));
    const doors = P.d.map(d => ({ x: d[0], z: d[1], ax: d[2], w: d[3], k: d[4] || 'in' }));
    let open = P.o.map(o => o.slice());
    if (a.m) {
      const W = Math.max(...rooms.map(r => r.x + r.w)), f = v => +(W - v).toFixed(3);
      rooms.forEach(r => r.x = +(W - r.x - r.w).toFixed(3)); doors.forEach(d => d.x = f(d.x));
      open = open.map(o => [f(o[0]), o[1], f(o[2]), o[3]]);
    }
    const b = { x0: Math.min(...rooms.map(r => r.x)), z0: Math.min(...rooms.map(r => r.z)), x1: Math.max(...rooms.map(r => r.x + r.w)), z1: Math.max(...rooms.map(r => r.z + r.d)) };
    const area = rooms.filter(r => !['balkon', 'bahce', 'teras'].includes(r.t)).reduce((s, r) => s + r.w * r.d, 0);
    let win = null;
    if (P.w) win = P.w.map(w => {
      const x = w[0], z = w[1], ax = w[2], ww = w[3];
      const touch = rooms.filter(r => ax === 'x' ? (eq(r.z, z) || eq(r.z + r.d, z)) && x > r.x - .01 && x < r.x + r.w + .01 : (eq(r.x, x) || eq(r.x + r.w, x)) && z > r.z - .01 && z < r.z + r.d + .01);
      const rt = (touch.find(r => r.t !== 'balkon') || touch[0] || { t: 'salon' }).t;
      return { x, z, ax, w: ww, sill: rt === 'banyo' ? 1.5 : rt === 'mutfak' ? 1.1 : .85 };
    });
    return { ...P, rooms, doors, open, b, area, win, cols, stairs, sdown };
  }

  // ---------- Duvar kenarlari ----------
  const eq = (a, b) => Math.abs(a - b) < .01;
  function complement(a, b, iv) {
    const s = iv.slice().sort((p, q) => p[0] - q[0]), out = []; let c = a;
    for (const [x, y] of s) { if (x > c + .01) out.push([c, x]); c = Math.max(c, y); }
    if (b > c + .01) out.push([c, b]); return out;
  }
  function edges(plan) {
    const E = [];
    for (const r of plan.rooms) {
      E.push({ r, side: 'N', ax: 'x', c: r.z, a: r.x, b: r.x + r.w, n: 1 });
      E.push({ r, side: 'S', ax: 'x', c: r.z + r.d, a: r.x, b: r.x + r.w, n: -1 });
      E.push({ r, side: 'W', ax: 'z', c: r.x, a: r.z, b: r.z + r.d, n: 1 });
      E.push({ r, side: 'E', ax: 'z', c: r.x + r.w, a: r.z, b: r.z + r.d, n: -1 });
    }
    for (const e of E) {
      e.nb = [];
      for (const f of E) {
        if (f.r === e.r || f.ax !== e.ax || !eq(f.c, e.c) || f.n === e.n) continue;
        const s = Math.max(e.a, f.a), t = Math.min(e.b, f.b); if (t - s > .01) e.nb.push([s, t, f.r]);
      }
      e.fe = [];
      for (const d of plan.doors) {
        if (d.ax !== e.ax) continue;
        const dc = e.ax === 'x' ? d.z : d.x, dp = e.ax === 'x' ? d.x : d.z; if (!eq(dc, e.c)) continue;
        const s = dp - d.w / 2, t = dp + d.w / 2; if (t > e.a + .01 && s < e.b - .01) e.fe.push({ k: 'door', s, t, d });
      }
      for (const o of plan.open) {
        const isX = eq(o[1], o[3]); if ((isX ? 'x' : 'z') !== e.ax) continue;
        const oc = isX ? o[1] : o[0]; if (!eq(oc, e.c)) continue;
        const s = isX ? Math.min(o[0], o[2]) : Math.min(o[1], o[3]), t = isX ? Math.max(o[0], o[2]) : Math.max(o[1], o[3]);
        if (t > e.a + .01 && s < e.b - .01) e.fe.push({ k: 'open', s, t });
      }
      e.ext = complement(e.a, e.b, e.nb);
    }
    if (plan.win) for (const e of E) for (const w of plan.win) {
      if (w.ax !== e.ax || !eq(e.ax === 'x' ? w.z : w.x, e.c)) continue;
      const p = e.ax === 'x' ? w.x : w.z, s = p - w.w / 2, t = p + w.w / 2;
      if (t > e.a + .01 && s < e.b - .01) e.fe.push({ k: 'win', s, t, sill: w.sill, top: 2.25 });
    }
    if (!plan.win) for (const e of E) {
      const wt = { salon: 2.2, yatak: 1.6, mutfak: 1.3, banyo: .7, calisma: 1.6, cocuk: 1.6, yemek: 2.0, camasir: .7, wc: .6 }[e.r.t]; if (!wt) continue;
      for (const [s, t] of e.ext) {
        const L = t - s; if (L < 1.2 || e.fe.some(f => f.t > s && f.s < t)) continue;
        const sill = e.r.t === 'banyo' || e.r.t === 'wc' || e.r.t === 'camasir' ? 1.5 : e.r.t === 'mutfak' ? 1.1 : .85;
        const mids = e.r.t === 'salon' && L > 4.6 ? [s + L / 4, s + 3 * L / 4] : [(s + t) / 2], ww = Math.min(wt, L / mids.length - .6);
        for (const m of mids) e.fe.push({ k: 'win', s: m - ww / 2, t: m + ww / 2, sill, top: 2.25 });
      }
    }
    for (const e of E) {
      const pts = new Set([e.a, e.b]);
      e.nb.forEach(n => { pts.add(n[0]); pts.add(n[1]); });
      e.fe.forEach(f => { pts.add(clamp(f.s, e.a, e.b)); pts.add(clamp(f.t, e.a, e.b)); });
      const P = [...pts].sort((p, q) => p - q), out = [];
      for (let i = 0; i < P.length - 1; i++) {
        const s = P[i], t = P[i + 1]; if (t - s < .005) continue; const m = (s + t) / 2;
        const f = e.fe.find(f => m > f.s && m < f.t) || null, ext = !e.nb.some(n => m > n[0] && m < n[1]);
        const last = out[out.length - 1];
        if (last && last.f === f && last.ext === ext) last.t = t; else out.push({ s, t, f, ext });
      }
      e.pieces = out;
    }
    return E;
  }

  // ---------- Renkler, zeminler, kaplamalar ----------
  const PAINTS = [['Kar beyazı', '#f7f6f2'], ['Kırık beyaz', '#efe9df'], ['Fildişi', '#f1e7d0'], ['Vanilya', '#f3e3b9'], ['Kum beji', '#ddcdb2'], ['Latte', '#c7ad8e'], ['Sütlü kahve', '#a7876a'], ['Taş grisi', '#c9c6bf'], ['Gümüş gri', '#b5b8bb'], ['Kurşun gri', '#7b7f84'], ['Antrasit', '#43474d'], ['Gece mavisi', '#26324a'], ['Petrol mavisi', '#1f5560'], ['Buz mavisi', '#cfe0e8'], ['Gökyüzü', '#a9c8dc'], ['Nane', '#cfe6d8'], ['Adaçayı', '#a9b8a0'], ['Zeytin', '#77784f'], ['Orman yeşili', '#2f4f3e'], ['Toz pembe', '#e8c4bd'], ['Gül kurusu', '#c08d86'], ['Lavanta', '#cfc4dc'], ['Şeftali', '#f1c5a6'], ['Limon', '#efe08a'], ['Hardal', '#d0a33c'], ['Terrakota', '#c0673f'], ['Kiremit', '#9c4a33'], ['Bordo', '#6e2633'],
    ['İnci beyazı', '#f4f1ea'], ['Pamuk', '#faf7f0'], ['Krem', '#f3ead6'], ['Bisküvi', '#e6d3b3'], ['Kum taşı', '#d4bf9c'], ['Camel', '#b88b5e'], ['Kakao', '#7a5a45'], ['Çikolata', '#4e3629'],
    ['Greige', '#cfc7b8'], ['Mantar', '#a89c8c'], ['Beton gri', '#9a9893'], ['Füme', '#5c5f63'], ['Kömür', '#2e3033'], ['Siyah', '#1e1f21'],
    ['Pudra mavisi', '#c4d3e0'], ['Bebek mavisi', '#bcd7ea'], ['Çelik mavisi', '#7f97ad'], ['İndigo', '#3a4a7a'], ['Lacivert', '#1f2a44'], ['Turkuaz', '#4fa3a5'], ['Okyanus', '#2f7a8a'],
    ['Mint yeşili', '#bfe3cf'], ['Fıstık yeşili', '#c9d8a0'], ['Çağla', '#a8c08a'], ['Küf yeşili', '#7f8c6a'], ['Zümrüt', '#2f6b57'], ['Avokado', '#5d6b3a'],
    ['Pembe şeker', '#f3cfd6'], ['Somon', '#e8a593'], ['Mercan', '#e07a62'], ['Vişne', '#8a2e3b'], ['Erik', '#5e3a4e'], ['Leylak', '#b9a3c9'], ['Mor', '#6a4f86'],
    ['Kayısı', '#f0b27a'], ['Bal', '#e2b05a'], ['Safran', '#e0a030'], ['Tarçın', '#a35d3a'], ['Kum sarısı', '#ecd9a0']];
  const sh = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = v => Math.max(0, Math.min(255, v * f | 0)); return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`; };
  function planks(x, W, base, rows, R, gap = 'rgba(0,0,0,.28)') {
    const ph = W / rows;
    for (let r = 0; r < rows; r++) {
      let off = -R() * W * .6;
      while (off < W) {
        const L = W * (.35 + R() * .5); x.fillStyle = sh(base, .86 + R() * .26); x.fillRect(off, r * ph, L, ph);
        x.strokeStyle = 'rgba(0,0,0,.07)'; x.lineWidth = 1.5;
        for (let k = 0; k < 6; k++) { x.beginPath(); const y = r * ph + R() * ph; x.moveTo(off, y); x.bezierCurveTo(off + L * .3, y + R() * 8 - 4, off + L * .6, y + R() * 8 - 4, off + L, y + R() * 4 - 2); x.stroke(); }
        x.fillStyle = gap; x.fillRect(off, r * ph, 2, ph); off += L;
      }
      x.fillStyle = gap; x.fillRect(0, r * ph, W, 2);
    }
  }
  function tiles(x, W, n, base, grout, R, v = .05) {
    const s = W / n; x.fillStyle = grout; x.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = sh(base, 1 - v + R() * v * 2); x.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); }
  }
  function noise(x, W, base, R, amt = 2500, a = .06) {
    x.fillStyle = base; x.fillRect(0, 0, W, W);
    for (let i = 0; i < amt; i++) { x.fillStyle = R() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; const s = 1 + R() * 3; x.fillRect(R() * W, R() * W, s, s); }
  }
  function veins(x, W, R, col = 'rgba(90,90,95,.18)') {
    x.strokeStyle = col;
    for (let i = 0; i < 9; i++) { x.lineWidth = .5 + R() * 2.5; x.beginPath(); let px = R() * W, py = 0; x.moveTo(px, py); for (let k = 0; k < 6; k++) { const nx = px + (R() - .3) * 140, ny = py + W / 5; x.quadraticCurveTo(px + (R() - .5) * 90, (py + ny) / 2, nx, ny); px = nx; py = ny; } x.stroke(); }
  }
  const FLOORS = [
    ['parke', 'Meşe parke', 1, .6, (x, W, R) => planks(x, W, '#c49a6c', 5, R)],
    ['parkeAcik', 'Açık meşe parke', 1, .6, (x, W, R) => planks(x, W, '#dcc29c', 5, R)],
    ['parkeCeviz', 'Ceviz parke', 1, .55, (x, W, R) => planks(x, W, '#6b4a33', 5, R)],
    ['balik', 'Balıksırtı parke', .8, .55, (x, W, R) => {
      const cw = 64, rh = 32;
      for (let k = 0; k < W / cw; k++) { const dir = k % 2 ? 1 : -1; for (let r = -2; r < W / rh + 2; r++) { const x0 = k * cw, y0 = r * rh; x.fillStyle = sh('#b88a5c', .85 + R() * .3); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + cw, y0 + dir * rh); x.lineTo(x0 + cw, y0 + dir * rh + rh); x.lineTo(x0, y0 + rh); x.closePath(); x.fill(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1.5; x.stroke(); } }
    }],
    ['laminat', 'Gri laminat', 1, .5, (x, W, R) => planks(x, W, '#9a948c', 5, R)],
    ['serBeyaz', 'Beyaz seramik 60×60', 1.2, .2, (x, W, R) => tiles(x, W, 2, '#efeeea', '#cfcac2', R, .02)],
    ['serGri', 'Gri seramik 60×60', 1.2, .25, (x, W, R) => { tiles(x, W, 2, '#a3a19d', '#7f7d79', R, .04); }],
    ['serBej', 'Bej seramik 60×60', 1.2, .25, (x, W, R) => tiles(x, W, 2, '#d9ccb6', '#b8ab95', R, .03)],
    ['mermer', 'Beyaz mermer', 1.2, .12, (x, W, R) => { tiles(x, W, 2, '#ecebe7', '#d6d3cc', R, .01); veins(x, W, R); }],
    ['mermerSiyah', 'Siyah mermer', 1.2, .12, (x, W, R) => { tiles(x, W, 2, '#26262a', '#18181a', R, .03); veins(x, W, R, 'rgba(230,230,235,.22)'); }],
    ['dama', 'Siyah-beyaz dama', .8, .2, (x, W) => { const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#222' : '#eeeae2'; x.fillRect(i * s, j * s, s, s); } }],
    ['karo', 'Desenli karo', .8, .3, (x, W) => {
      const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const a = i * s, b = j * s; x.fillStyle = '#efe9dc'; x.fillRect(a, b, s, s); x.fillStyle = '#2f3b5c';
        for (const [u, v] of [[a, b], [a + s, b], [a, b + s], [a + s, b + s]]) { x.beginPath(); x.arc(u, v, s * .32, 0, 7); x.fill(); }
        x.fillStyle = '#c0673f'; x.beginPath(); x.moveTo(a + s / 2, b + s * .25); x.lineTo(a + s * .75, b + s / 2); x.lineTo(a + s / 2, b + s * .75); x.lineTo(a + s * .25, b + s / 2); x.fill();
        x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeRect(a, b, s, s);
      }
    }],
    ['hali', 'Halıfleks', 1, 1, (x, W, R) => noise(x, W, '#8c8f93', R, 9000, .08)],
    ['beton', 'Parlak beton', 2, .35, (x, W, R) => { noise(x, W, '#a19d97', R, 4000, .05); }],
    ['deck', 'Ahşap deck', 1, .7, (x, W, R) => planks(x, W, '#9b6a45', 6, R, 'rgba(0,0,0,.55)')],
    ['cim', 'Çim', 1.5, .95, (x, W, R) => { noise(x, W, '#5d8c3c', R, 16000, .2); }],
    ['tasYol', 'Taş döşeme', 1.2, .8, (x, W, R) => tiles(x, W, 3, '#b9b2a6', '#8f897f', R, .05)],
    ['parkeBeyaz', 'Beyaz yağlı meşe', 1, .6, (x, W, R) => planks(x, W, '#e6d8c2', 5, R, 'rgba(0,0,0,.18)')],
    ['parkeGri', 'Gri meşe parke', 1, .6, (x, W, R) => planks(x, W, '#a59d92', 5, R)],
    ['parkeBal', 'Bal rengi parke', 1, .55, (x, W, R) => planks(x, W, '#c98f4f', 5, R)],
    ['parkeTik', 'Tik (teak) parke', 1, .5, (x, W, R) => planks(x, W, '#9a6a3f', 5, R)],
    ['parkeVenge', 'Venge parke', 1, .5, (x, W, R) => planks(x, W, '#4a3426', 5, R)],
    ['parkeGenis', 'Geniş tahta (rustik)', 1.6, .65, (x, W, R) => planks(x, W, '#b8895a', 4, R, 'rgba(0,0,0,.4)')],
    ['sevron', 'Chevron (balık kılçığı) parke', .8, .55, (x, W, R) => { x.fillStyle = '#6b4a33'; x.fillRect(0, 0, W, W); const n = 4, cw = W / n, rh = W / 8; for (let k = 0; k < n; k++) for (let r = -1; r < 10; r++) { const x0 = k * cw, y0 = r * rh, d = k % 2 ? 1 : -1; x.fillStyle = sh('#c49a6c', .85 + R() * .3); x.beginPath(); x.moveTo(x0, y0 + (d > 0 ? 0 : cw / 2)); x.lineTo(x0 + cw, y0 + (d > 0 ? cw / 2 : 0)); x.lineTo(x0 + cw, y0 + (d > 0 ? cw / 2 : 0) + rh - 2); x.lineTo(x0, y0 + (d > 0 ? 0 : cw / 2) + rh - 2); x.fill(); } }],
    ['vinil', 'Ahşap görünümlü vinil (SPC)', 1.2, .45, (x, W, R) => planks(x, W, '#bfa585', 4, R, 'rgba(0,0,0,.15)')],
    ['laminatBeyaz', 'Beyaz laminat', 1, .45, (x, W, R) => planks(x, W, '#e9e4dc', 5, R, 'rgba(0,0,0,.12)')],
    ['laminatAntrasit', 'Antrasit laminat', 1, .45, (x, W, R) => planks(x, W, '#5b5853', 5, R)],
    ['serAhsap', 'Ahşap görünümlü seramik', 1.2, .3, (x, W, R) => planks(x, W, '#a7825d', 4, R, 'rgba(0,0,0,.35)')],
    ['serAntrasit', 'Antrasit seramik 60×60', 1.2, .25, (x, W, R) => tiles(x, W, 2, '#4a4b4d', '#2e2f31', R, .04)],
    ['serBuyuk', 'Büyük ebat seramik 120×120', 2.4, .15, (x, W, R) => { tiles(x, W, 2, '#e6e3dc', '#cbc6bd', R, .01); veins(x, W, R, 'rgba(0,0,0,.05)'); }],
    ['serKucuk', 'Küçük kare seramik 20×20', .8, .25, (x, W, R) => tiles(x, W, 4, '#f2f0ec', '#c9c4bb', R, .02)],
    ['altigenZemin', 'Altıgen seramik', .6, .25, (x, W, R) => { x.fillStyle = '#9b958c'; x.fillRect(0, 0, W, W); const r = W / 8, h = r * Math.sqrt(3) / 2; for (let i = -1; i < 7; i++) for (let j = -1; j < 10; j++) { const cx = i * r * 1.5, cy = j * h * 2 + (i % 2 ? h : 0); x.fillStyle = sh(R() > .7 ? '#3e3f42' : '#ecebe7', .95 + R() * .05); x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(cx + (r - 3) * Math.cos(k * PI / 3), cy + (r - 3) * Math.sin(k * PI / 3)); x.fill(); } }],
    ['cimentoKaro', 'Çimento karo (desenli)', .8, .4, (x, W) => { const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i * s, b = j * s; x.fillStyle = '#ece6d8'; x.fillRect(a, b, s, s); x.fillStyle = '#3f4a5c'; x.beginPath(); x.moveTo(a + s / 2, b); x.lineTo(a + s, b + s / 2); x.lineTo(a + s / 2, b + s); x.lineTo(a, b + s / 2); x.fill(); x.fillStyle = '#ece6d8'; x.beginPath(); x.arc(a + s / 2, b + s / 2, s * .28, 0, 7); x.fill(); x.fillStyle = '#c9a46a'; for (const [u, v] of [[a, b], [a + s, b], [a, b + s], [a + s, b + s]]) { x.beginPath(); x.arc(u, v, s * .14, 0, 7); x.fill(); } x.strokeStyle = 'rgba(0,0,0,.2)'; x.strokeRect(a, b, s, s); } }],
    ['terrazzo', 'Terrazzo', 1.2, .3, (x, W, R) => { x.fillStyle = '#ebe7df'; x.fillRect(0, 0, W, W); for (let i = 0; i < 700; i++) { x.fillStyle = ['#8f8a82', '#c9b9a0', '#5b5853', '#b8653f', '#d9d4cc', '#2f3b5c'][(R() * 6) | 0]; x.beginPath(); const u = R() * W, v = R() * W, r = 2 + R() * 7; x.moveTo(u + r, v); for (let k = 1; k < 5; k++) x.lineTo(u + Math.cos(k * 1.3 + R()) * r, v + Math.sin(k * 1.3 + R()) * r); x.fill(); } }],
    ['traverten', 'Traverten', 1.2, .5, (x, W, R) => { tiles(x, W, 2, '#d8c7a8', '#c4b190', R, .03); x.strokeStyle = 'rgba(120,95,60,.16)'; for (let i = 0; i < 40; i++) { x.lineWidth = 1 + R() * 2; const y = R() * W; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y + (R() - .5) * 8); x.stroke(); } }],
    ['kayrak', 'Kayrak taşı (arduvaz)', 1.2, .6, (x, W, R) => { tiles(x, W, 3, '#4c5054', '#2d3033', R, .1); for (let i = 0; i < 1500; i++) { x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(R() * W, R() * W, 2 + R() * 8, 1); } }],
    ['mermerGri', 'Gri mermer', 1.2, .12, (x, W, R) => { tiles(x, W, 2, '#b8b6b2', '#a09e9a', R, .02); veins(x, W, R, 'rgba(255,255,255,.3)'); }],
    ['mermerBej', 'Bej mermer (krem marfil)', 1.2, .12, (x, W, R) => { tiles(x, W, 2, '#e8dcc6', '#d3c6ad', R, .02); veins(x, W, R, 'rgba(150,120,80,.18)'); }],
    ['epoksi', 'Epoksi (parlak beyaz)', 2, .08, (x, W, R) => noise(x, W, '#ecebe8', R, 1500, .03)],
    ['mantar', 'Mantar (cork)', .8, .9, (x, W, R) => { noise(x, W, '#b78f5f', R, 14000, .14); }],
    ['haliBej', 'Bej halıfleks', 1, 1, (x, W, R) => noise(x, W, '#c9b9a0', R, 9000, .08)],
    ['haliAntrasit', 'Antrasit halıfleks', 1, 1, (x, W, R) => noise(x, W, '#4a4d52', R, 9000, .08)],
    ['haliMavi', 'Mavi halıfleks (çocuk)', 1, 1, (x, W, R) => noise(x, W, '#6f8fb3', R, 9000, .08)],
    ['kaucuk', 'Kauçuk oyun zemini', .6, .9, (x, W, R) => { const s = W / 2; [['#c0392b', 0, 0], ['#2f7ab8', s, 0], ['#f1c40f', 0, s], ['#27ae60', s, s]].forEach(([c, a, b]) => { x.fillStyle = c; x.fillRect(a, b, s, s); }); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(s - 1, 0, 2, W); x.fillRect(0, s - 1, W, 2); }],
    ['deckGri', 'Kompozit deck (gri)', 1, .7, (x, W, R) => planks(x, W, '#7d7a75', 6, R, 'rgba(0,0,0,.55)')],
    ['kilitTas', 'Kilit taşı (parke taşı)', .8, .9, (x, W, R) => { x.fillStyle = '#6f6a63'; x.fillRect(0, 0, W, W); const h = W / 8, w = W / 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const ox = i * w + (j % 2 ? w / 2 : 0); x.fillStyle = sh('#a39b90', .85 + R() * .25); x.fillRect(ox + 3, j * h + 3, w - 6, h - 6); } }],
    ['tuglaZemin', 'Tuğla döşeme', .9, .9, (x, W, R) => { x.fillStyle = '#9a9086'; x.fillRect(0, 0, W, W); const h = W / 8, w = W / 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const ox = i * w + (j % 2 ? w / 2 : 0); x.fillStyle = sh('#a4553a', .8 + R() * .3); x.fillRect(ox + 3, j * h + 3, w - 6, h - 6); } }],
    ['cakil', 'Çakıl taşı', .8, 1, (x, W, R) => { x.fillStyle = '#8a8378'; x.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { x.fillStyle = sh(['#cfc7b8', '#a39b90', '#e2dccf', '#8f877b'][(R() * 4) | 0], .9 + R() * .2); x.beginPath(); x.ellipse(R() * W, R() * W, 3 + R() * 6, 2 + R() * 5, R() * 3, 0, 7); x.fill(); } }],
    ['kayrakBahce', 'Doğal taş (kayrak döşeme)', 1.6, .85, (x, W, R) => { x.fillStyle = '#6b665e'; x.fillRect(0, 0, W, W); for (let i = 0; i < 26; i++) { const u = R() * W, v = R() * W, r = 40 + R() * 50; x.fillStyle = sh(['#a59d90', '#b8ad9a', '#8e877b', '#c2b8a5'][i % 4], .9 + R() * .15); x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2; x.lineTo(u + Math.cos(a) * r * (.7 + R() * .4), v + Math.sin(a) * r * (.7 + R() * .4)); } x.fill(); } }],
    ['toprak', 'Toprak', 1.2, 1, (x, W, R) => noise(x, W, '#6b5038', R, 14000, .12)],
    ['kum', 'Kum', 1.2, 1, (x, W, R) => noise(x, W, '#d9c79f', R, 14000, .07)],
  ];
  const FLOOR = Object.fromEntries(FLOORS.map(f => [f[0], f]));
  const FINS = [
    ['boya', 'Düz boya'],
    ['fayans', 'Fayans 30×60', 1.2, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#c9c9c9'; for (let i = 0; i <= 2; i++) x.fillRect(i * W / 2 - 1.5, 0, 3, W); for (let j = 0; j <= 4; j++) x.fillRect(0, j * W / 4 - 1.5, W, 3); }],
    ['metro', 'Metro fayans', .6, (x, W) => { x.fillStyle = '#cfcfcf'; x.fillRect(0, 0, W, W); const h = W / 8, w = W / 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const ox = i * w + (j % 2 ? w / 2 : 0); const g = x.createLinearGradient(0, j * h, 0, j * h + h); g.addColorStop(0, '#fff'); g.addColorStop(1, '#f0f0f0'); x.fillStyle = g; x.fillRect(ox + 2, j * h + 2, w - 4, h - 4); } }],
    ['tugla', 'Tuğla', 1, (x, W, R) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, W, W); const h = W / 15, w = W / 4.6; for (let j = 0; j < 15; j++) for (let i = -1; i < 6; i++) { const ox = i * w + (j % 2 ? w / 2 : 0); x.fillStyle = sh('#ffffff', .72 + R() * .25); x.fillRect(ox + 3, j * h + 3, w - 6, h - 6); } }],
    ['lambri', 'Ahşap lambri', 1, (x, W, R) => { for (let i = 0; i < 10; i++) { x.fillStyle = sh('#ffffff', .86 + R() * .12); x.fillRect(i * W / 10, 0, W / 10, W); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i * W / 10, 0, 3, W); x.strokeStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 5; k++) { x.beginPath(); const xx = i * W / 10 + R() * W / 10; x.moveTo(xx, 0); x.bezierCurveTo(xx + 5, W / 3, xx - 5, W * .66, xx, W); x.stroke(); } } }],
    ['cizgili', 'Çizgili duvar kağıdı', .8, (x, W) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e2e2e2' : '#ffffff'; x.fillRect(i * W / 8, 0, W / 8, W); } }],
    ['desen', 'Desenli duvar kağıdı', .5, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#d6d6d6'; for (const [u, v] of [[W / 4, W / 4], [W * .75, W * .75]]) { x.beginPath(); x.moveTo(u, v - 40); x.quadraticCurveTo(u + 34, v, u, v + 40); x.quadraticCurveTo(u - 34, v, u, v - 40); x.fill(); x.beginPath(); x.arc(u, v - 52, 6, 0, 7); x.arc(u, v + 52, 6, 0, 7); x.fill(); } }],
    ['beton', 'Brüt beton', 2, (x, W, R) => { noise(x, W, '#e6e6e6', R, 6000, .07); x.fillStyle = 'rgba(0,0,0,.18)'; for (const [u, v] of [[W / 6, W / 4], [W * .66, W / 4], [W / 6, W * .75], [W * .66, W * .75]]) { x.beginPath(); x.arc(u, v, 5, 0, 7); x.fill(); } x.fillRect(0, W / 2, W, 2); }],
    ['tas', 'Taş kaplama', 1.2, (x, W, R) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, W, W); let y = 0; while (y < W) { const h = 30 + R() * 40; let xx = -R() * 60; while (xx < W) { const w = 50 + R() * 110; x.fillStyle = sh('#ffffff', .7 + R() * .28); x.fillRect(xx + 3, y + 3, w - 6, h - 6); xx += w; } y += h; } }],
    ['dalga3d', '3D dalga panel', .6, (x, W) => { for (let i = 0; i < W; i++) { const v = .78 + .22 * Math.sin(i / W * PI * 8); x.fillStyle = sh('#ffffff', v); x.fillRect(i, 0, 1, W); } }, 0, .8],
    ['karo3d', '3D kare panel', .5, (x, W) => { const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i * s, b = j * s, g = x.createLinearGradient(a, b, a + s, b + s); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bdbdbd'); x.fillStyle = g; x.fillRect(a, b, s, s); x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.moveTo(a + s, b); x.lineTo(a + s, b + s); x.lineTo(a, b + s); x.lineTo(a + s * .1, b + s * .9); x.lineTo(a + s * .9, b + s * .9); x.lineTo(a + s * .9, b + s * .1); x.fill(); } }, 0, .8],
    ['ucgen3d', '3D üçgen panel', .5, (x, W) => { const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i * s, b = j * s; [[0, .98], [1, .78], [2, .88], [3, .7]].forEach(([k, v]) => { x.fillStyle = sh('#ffffff', v); x.beginPath(); x.moveTo(a + s / 2, b + s / 2); const P = [[a, b], [a + s, b], [a + s, b + s], [a, b + s]]; x.lineTo(...P[k]); x.lineTo(...P[(k + 1) % 4]); x.fill(); }); } }, 0, .8],
    ['lata', 'Ahşap çıta panel (akustik)', .5, (x, W, R) => { x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, W, W); const n = 12; for (let i = 0; i < n; i++) { const g = x.createLinearGradient(i * W / n, 0, (i + 1) * W / n, 0); const c = sh('#b07a4a', .9 + R() * .2); g.addColorStop(0, c); g.addColorStop(.5, sh('#c18b5a', 1)); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(i * W / n + 4, 0, W / n - 8, W); } }, 1, .7],
    ['lataBeyaz', 'Boyalı çıta panel', .5, (x, W) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, W, W); const n = 12; for (let i = 0; i < n; i++) { x.fillStyle = '#ffffff'; x.fillRect(i * W / n + 4, 0, W / n - 8, W); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(i * W / n + W / n - 10, 0, 6, W); } }, 0, .8],
    ['ahsapDuvar', 'Ahşap duvar kaplaması', 1.2, (x, W, R) => { x.save(); x.translate(W, 0); x.rotate(PI / 2); planks(x, W, '#a8774a', 6, R); x.restore(); }, 1, .7],
    ['ahsapKoyu', 'Ceviz duvar kaplaması', 1.2, (x, W, R) => { x.save(); x.translate(W, 0); x.rotate(PI / 2); planks(x, W, '#5e4030', 6, R); x.restore(); }, 1, .6],
    ['kirmiziTugla', 'Kırmızı tuğla', 1, (x, W, R) => { x.fillStyle = '#b9b0a3'; x.fillRect(0, 0, W, W); const h = W / 15, w = W / 4.6; for (let j = 0; j < 15; j++) for (let i = -1; i < 6; i++) { const ox = i * w + (j % 2 ? w / 2 : 0); x.fillStyle = sh('#a4553a', .75 + R() * .35); x.fillRect(ox + 3, j * h + 3, w - 6, h - 6); } }, 1, .95],
    ['eskiTugla', 'Eskitme tuğla', 1, (x, W, R) => { x.fillStyle = '#d2cbc0'; x.fillRect(0, 0, W, W); const h = W / 15, w = W / 4.6; for (let j = 0; j < 15; j++) for (let i = -1; i < 6; i++) { const ox = i * w + (j % 2 ? w / 2 : 0); x.fillStyle = sh(['#a86a4a', '#8e5a44', '#b98466', '#7a4b3a', '#c9a58a'][(R() * 5) | 0], .85 + R() * .2); x.fillRect(ox + 3, j * h + 3, w - 6, h - 6); x.fillStyle = 'rgba(255,255,255,' + (R() * .25) + ')'; x.fillRect(ox + 3, j * h + 3, w - 6, h - 6); } }, 1, .95],
    ['kultur', 'Kültür taşı', 1.2, (x, W, R) => { x.fillStyle = '#4a4744'; x.fillRect(0, 0, W, W); let y = 0; while (y < W) { const h = 18 + R() * 22; let xx = -R() * 80; while (xx < W) { const w = 60 + R() * 120; x.fillStyle = sh(['#a39a8c', '#8a8378', '#b8ad9a', '#7d766c', '#c2b8a5'][(R() * 5) | 0], .85 + R() * .25); x.fillRect(xx + 2, y + 2, w - 4, h - 3); xx += w; } y += h; } }, 1, .95],
    ['mermerDuvar', 'Mermer duvar', 1.6, (x, W, R) => { tiles(x, W, 2, '#f1efea', '#e0ddd6', R, .01); veins(x, W, R, 'rgba(120,115,110,.22)'); }, 1, .15],
    ['mermerYesil', 'Yeşil mermer duvar', 1.6, (x, W, R) => { tiles(x, W, 2, '#2f5a4b', '#24463b', R, .03); veins(x, W, R, 'rgba(230,240,235,.25)'); }, 1, .15],
    ['traverten', 'Traverten duvar', 1.4, (x, W, R) => { noise(x, W, '#d8c7a8', R, 5000, .05); x.strokeStyle = 'rgba(120,95,60,.18)'; for (let i = 0; i < 40; i++) { x.lineWidth = 1 + R() * 2; const y = R() * W; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y + (R() - .5) * 8); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, W / 2, W, 2); x.fillRect(0, 0, W, 2); }, 1, .5],
    ['mikroBeton', 'Mikro beton / Venedik sıva', 2, (x, W, R) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, W); for (let i = 0; i < 90; i++) { const r = 30 + R() * 90, g = x.createRadialGradient(R() * W, R() * W, 0, R() * W, R() * W, r); x.fillStyle = 'rgba(0,0,0,' + (R() * .05) + ')'; x.beginPath(); x.arc(R() * W, R() * W, r, 0, 7); x.fill(); } }, 0, .6],
    ['keten', 'Keten dokulu duvar kağıdı', .4, (x, W, R) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, W); for (let i = 0; i < W; i += 2) { x.fillStyle = 'rgba(0,0,0,' + (R() * .06) + ')'; x.fillRect(i, 0, 1, W); x.fillStyle = 'rgba(0,0,0,' + (R() * .05) + ')'; x.fillRect(0, i, W, 1); } }],
    ['ince', 'İnce çizgili duvar kağıdı', .5, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#d4d4d4'; for (let i = 0; i < 16; i++) x.fillRect(i * W / 16, 0, 3, W); }],
    ['kareli', 'Kareli (ekose) duvar kağıdı', .5, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 4; i++) { x.fillRect(i * W / 4, 0, W / 10, W); x.fillRect(0, i * W / 4, W, W / 10); } x.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 4; i++) { x.fillRect(i * W / 4 + W / 6, 0, 3, W); x.fillRect(0, i * W / 4 + W / 6, W, 3); } }],
    ['puanli', 'Puantiyeli duvar kağıdı', .4, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#cfcfcf'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.arc((i + (j % 2) * .5) * W / 6 + W / 12, j * W / 6 + W / 12, 9, 0, 7); x.fill(); } }],
    ['geometrik', 'Geometrik duvar kağıdı', .5, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.strokeStyle = '#bdbdbd'; x.lineWidth = 4; const s = W / 4; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(i * s, j * s - s / 2); x.lineTo(i * s + s / 2, j * s); x.lineTo(i * s, j * s + s / 2); x.lineTo(i * s - s / 2, j * s); x.closePath(); x.stroke(); } }],
    ['altigenKagit', 'Altıgen desen duvar kağıdı', .5, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.strokeStyle = '#c8c8c8'; x.lineWidth = 3; const r = W / 8, h = r * Math.sqrt(3); for (let i = -1; i < 6; i++) for (let j = -1; j < 6; j++) { const cx = i * r * 3 + (j % 2 ? r * 1.5 : 0), cy = j * h / 2 * 1.0; x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(cx + r * Math.cos(k * PI / 3), cy + r * Math.sin(k * PI / 3)); x.closePath(); x.stroke(); } }],
    ['damask', 'Damask (klasik) duvar kağıdı', .6, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#d2d2d2'; for (const [u, v] of [[W / 4, W / 4], [W * .75, W * .75], [W * .75, -W / 4], [W / 4, W * 1.25], [-W / 4, W * .75], [W * 1.25, W / 4], [W * .75, W * 1.75], [-W / 4, -W / 4]]) { x.save(); x.translate(u, v); for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * PI / 4); x.beginPath(); x.ellipse(0, -48, 13, 34, 0, 0, 7); x.fill(); x.restore(); } x.beginPath(); x.moveTo(0, -105); x.lineTo(22, -80); x.lineTo(0, -60); x.lineTo(-22, -80); x.fill(); x.beginPath(); x.moveTo(0, 105); x.lineTo(22, 80); x.lineTo(0, 60); x.lineTo(-22, 80); x.fill(); x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill(); x.restore(); } }],
    ['cicekli', 'Çiçekli duvar kağıdı', .5, (x, W, R) => { x.fillStyle = '#fbf8f2'; x.fillRect(0, 0, W, W); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const u = (i + (j % 2) * .5) * W / 3 + 30, v = j * W / 3 + 60, c = ['#e8a0a8', '#f2c46d', '#a9c2dc'][(i + j) % 3]; x.strokeStyle = '#8aa77a'; x.lineWidth = 3; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + 20, v + 40, u - 5, v + 80); x.stroke(); x.fillStyle = '#8aa77a'; x.beginPath(); x.ellipse(u + 14, v + 46, 12, 5, .6, 0, 7); x.fill(); x.fillStyle = c; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(u + Math.cos(k * 1.256) * 13, v + Math.sin(k * 1.256) * 13, 10, 0, 7); x.fill(); } x.fillStyle = '#f6e3a1'; x.beginPath(); x.arc(u, v, 7, 0, 7); x.fill(); } }, 1],
    ['yaprak', 'Tropik yaprak duvar kağıdı', .9, (x, W, R) => { x.fillStyle = '#f3efe6'; x.fillRect(0, 0, W, W); for (let i = 0; i < 14; i++) { const u = R() * W, v = R() * W, a = R() * PI * 2, L = 70 + R() * 70; x.save(); x.translate(u, v); x.rotate(a); x.fillStyle = ['#2f5a3a', '#3f7a4a', '#4f8a55', '#2a4a33'][i % 4]; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .5, -L * .35, L, 0); x.quadraticCurveTo(L * .5, L * .35, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(L, 0); x.stroke(); x.restore(); } }, 1],
    ['yildiz', 'Çocuk odası (yıldızlı)', .5, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#d4d4d4'; const star = (u, v, r) => { x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * .45 : r, a = k * PI / 5 - PI / 2; x.lineTo(u + Math.cos(a) * rr, v + Math.sin(a) * rr); } x.fill(); }; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) star((i + (j % 2) * .5) * W / 4 + 40, j * W / 4 + 60, 22); }],
    ['bulut', 'Çocuk odası (bulutlu)', .8, (x, W) => { x.fillStyle = '#cfe3f2'; x.fillRect(0, 0, W, W); x.fillStyle = '#ffffff'; for (const [u, v] of [[100, 120], [360, 90], [240, 300], [440, 400], [60, 420]]) { for (const [a, b, r] of [[0, 0, 28], [30, -14, 34], [64, 0, 26], [32, 10, 30]]) { x.beginPath(); x.arc(u + a, v + b, r, 0, 7); x.fill(); } } }, 1],
    ['altigen', 'Altıgen fayans', .5, (x, W, R) => { x.fillStyle = '#bdbdbd'; x.fillRect(0, 0, W, W); const r = W / 8, h = r * Math.sqrt(3) / 2; for (let i = -1; i < 7; i++) for (let j = -1; j < 10; j++) { const cx = i * r * 1.5 * 1, cy = j * h * 2 + (i % 2 ? h : 0); x.fillStyle = sh('#ffffff', .93 + R() * .07); x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(cx + (r - 3) * Math.cos(k * PI / 3), cy + (r - 3) * Math.sin(k * PI / 3)); x.fill(); } }, 0, .25],
    ['zellige', 'Zellige (el yapımı fayans)', .4, (x, W, R) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, W, W); const n = 5, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = x.createRadialGradient(i * s + s * .4, j * s + s * .4, 2, i * s + s / 2, j * s + s / 2, s * .7); const v = .8 + R() * .2; g.addColorStop(0, sh('#ffffff', v + .1)); g.addColorStop(1, sh('#ffffff', v - .12)); x.fillStyle = g; x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } }, 0, .18],
    ['balikFayans', 'Balıksırtı fayans', .5, (x, W, R) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, W, W); const cw = 64, rh = 32; for (let k = 0; k < W / cw; k++) { const dir = k % 2 ? 1 : -1; for (let r = -2; r < W / rh + 2; r++) { const x0 = k * cw, y0 = r * rh; x.fillStyle = sh('#ffffff', .9 + R() * .1); x.beginPath(); x.moveTo(x0 + 2, y0 + (dir > 0 ? 0 : cw) + 2); x.lineTo(x0 + cw - 2, y0 + (dir > 0 ? cw : 0) + 2); x.lineTo(x0 + cw - 2, y0 + (dir > 0 ? cw : 0) + rh - 2); x.lineTo(x0 + 2, y0 + (dir > 0 ? 0 : cw) + rh - 2); x.fill(); } } }, 0, .25],
    ['mozaik', 'Cam mozaik', .3, (x, W, R) => { x.fillStyle = '#e0e0e0'; x.fillRect(0, 0, W, W); const n = 16, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = sh(['#5aa3b8', '#7fc0cf', '#3d8aa3', '#a7d6df'][(R() * 4) | 0], .9 + R() * .15); x.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); } }, 1, .1],
    ['buyukFayans', 'Büyük ebat fayans 60×120', 2.4, (x, W, R) => { x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, W, W); for (const [a, b] of [[0, 0], [W / 2, 0]]) { x.fillStyle = '#ffffff'; x.fillRect(a + 1.5, b + 1.5, W / 2 - 3, W - 3); } veins(x, W, R, 'rgba(0,0,0,.05)'); }, 0, .2],
    ['kartonpiyer', 'Klasik çerçeveli (pervaz) duvar', 1.4, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); for (const [a, b, w, h] of [[40, 40, W - 80, W * .45], [40, W * .55, W - 80, W * .4]]) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 8; x.strokeRect(a, b, w, h); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.strokeRect(a + 5, b + 5, w - 10, h - 10); } }],
  ];
  const FIN = Object.fromEntries(FINS.map(f => [f[0], f]));
  const TEMPS = [['sicak', 'Sıcak beyaz', '#ffcf9a'], ['dogal', 'Doğal beyaz', '#fff0da'], ['soguk', 'Soğuk beyaz', '#e1ecff'], ['renk', 'Renkli', null]];
  const FIXT = [['avize', 'Avize'], ['plafonyer', 'Plafonyer'], ['panel', 'LED panel'], ['spot', 'Gömme spot'], ['sarkit', 'Sarkıt'], ['yok', 'Yok']];
  const DOORST = [['duz', 'Düz'], ['panel', 'Klasik panel'], ['camli', 'Camlı'], ['citali', 'Çıtalı modern']];
  const DOORC = [['Beyaz', '#f2f0ea'], ['Krem', '#ece3d0'], ['Açık meşe', '#d8b98e'], ['Meşe', '#c49a6c'], ['Ceviz', '#6b4a33'], ['Venge', '#4a3426'], ['Antrasit', '#41454b'], ['Siyah', '#262626'], ['Adaçayı', '#9aab95'], ['Lacivert', '#283a57']];
  const WINC = [['Beyaz', '#f4f4f2'], ['Antrasit', '#3b3f45'], ['Siyah', '#232323'], ['Altın meşe', '#a86f3c'], ['Ceviz', '#6b4a33']];

  // ---------- Durum ----------
  let apt = null, plan = null, st = null, EDGES = [], hist = [], hi = -1;
  function defState(p) {
    const rooms = {};
    p.rooms.forEach(r => { const d = RDEF[r.t] || RDEF.salon; rooms[r.id] = { wall: d.wall, fin: d.fin, floor: d.floor, ceil: '#fbfaf7', lt: { type: d.lt, temp: 'sicak', col: '#ffb8d0', br: 70, on: true } }; });
    return { v: 1, rooms, walls: {}, door: { style: 'panel', col: '#f2f0ea', handle: '#d9dde2', main: '#5b4636', win: '#f4f4f2', base: '#f2f0ea' }, items: [], day: true, cut: true };
  }
  const key = () => 'yv:' + apt.id;
  let saveT = 0;
  function commit(skipHist) {
    if (!skipHist) { hist = hist.slice(0, hi + 1); hist.push(JSON.stringify(st)); if (hist.length > 80) hist.shift(); hi = hist.length - 1; }
    clearTimeout(saveT); saveT = setTimeout(() => put(key(), st), 250); updUndo();
  }
  function updUndo() { $('#bUndo').disabled = hi <= 0; $('#bRedo').disabled = hi >= hist.length - 1; }
  function undo(d) { const n = hi + d; if (n < 0 || n >= hist.length) return; hi = n; st = JSON.parse(hist[hi]); selItem = null; refreshAll(); commit(true); }

  // ---------- 3D ----------
  const V3 = () => new THREE.Vector3();
  let R, scene, cam, ctl, hemi, sun, gStatic, gItems, gLights, gLabels, gHi, clock, helper = null, ground, below, ready3d = false, need = true;
  let mode = 'plan', selItem = null, selRoom = null, selWall = null, wallTarget = 'wall';
  let COL = [];
  const cv = $('#cv');

  function init3d() {
    if (ready3d) return true;
    if (!window.THREE || !THREE.OrbitControls) { $('#loading').textContent = '3D kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.'; return false; }
    R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(55, 1, .05, 250);
    ctl = new THREE.OrbitControls(cam, cv);
    ctl.enableDamping = true; ctl.dampingFactor = .12; ctl.maxPolarAngle = 1.48; ctl.minDistance = 1.5; ctl.maxDistance = 36; ctl.screenSpacePanning = false;
    hemi = new THREE.HemisphereLight('#ffffff', '#b9b2a8', .72); sun = new THREE.DirectionalLight('#fff4e0', .45); sun.position.set(6, 14, 4);
    scene.add(hemi, sun, sun.target);
    const pm = new THREE.PMREMGenerator(R), es = new THREE.Scene();
    const cols = ['#d8d4cc', '#bdb8b0', '#ffffff', '#5d5a56', '#cfcac2', '#e6e2da'];
    es.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), cols.map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }))));
    YV.env = pm.fromScene(es, .04).texture; YV.metals.forEach(m => { m.envMap = YV.env; m.needsUpdate = true; });
    gStatic = new THREE.Group(); gItems = new THREE.Group(); gLights = new THREE.Group(); gLabels = new THREE.Group(); gHi = new THREE.Group();
    scene.add(gStatic, gItems, gLights, gLabels, gHi);
    ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#9aa58f', roughness: 1 })); ground.rotation.x = -PI / 2; scene.add(ground);
    below = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#d9d2c4', roughness: 1 })); scene.add(below);
    clock = new THREE.Clock();
    new ResizeObserver(resize).observe($('#view'));
    ctl.addEventListener('change', () => need = true);
    bindPointer(); loop(); ready3d = true; $('#loading').hidden = true; return true;
  }
  function resize() { const v = $('#view'), w = v.clientWidth, h = v.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); need = true; }

  // ---------- Malzemeler ----------
  const MATS = new Map();
  function texOf(kind, id) {
    const f = kind === 'f' ? FLOOR[id] : FIN[id];
    return YV.ctex(kind + id, 512, 512, (x, W) => (kind === 'f' ? f[4] : f[3])(x, W, YV.rnd(id.length * 31 + 7)), true);
  }
  function wallMat(col, fin) {
    const k = 'w' + col + fin; let m = MATS.get(k); if (m) return m;
    m = new THREE.MeshStandardMaterial({ color: FIN[fin] && FIN[fin][4] ? '#ffffff' : col, roughness: FIN[fin] && FIN[fin][5] != null ? FIN[fin][5] : fin === 'fayans' || fin === 'metro' ? .25 : .92, map: FIN[fin] && FIN[fin][3] ? texOf('w', fin) : null });
    m.userData.S = FIN[fin] && FIN[fin][2] || 1; MATS.set(k, m); return m;
  }
  function floorMat(id) {
    const k = 'f' + id; let m = MATS.get(k); if (m) return m;
    const f = FLOOR[id] || FLOOR.parke; m = new THREE.MeshStandardMaterial({ map: texOf('f', f[0]), roughness: f[3] }); m.userData.S = f[2]; MATS.set(k, m); return m;
  }
  const simple = (c, o = {}) => { const k = 's' + c + JSON.stringify(o); let m = MATS.get(k); if (!m) { m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o)); MATS.set(k, m); } return m; };
  const capM = () => simple('#3a3d42', { roughness: 1 });

  function worldUV(g, S, plane) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (plane) uv.setXY(i, p.getX(i) / S, p.getZ(i) / S);
      else uv.setXY(i, (p.getX(i) + p.getZ(i)) / S, p.getY(i) / S);
    }
    uv.needsUpdate = true;
  }
  function addBox(parent, mat, x0, x1, y0, y1, z0, z1, ud, S) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (S) worldUV(g, S);
    const me = new THREE.Mesh(g, mat); me.userData = Object.assign({ tmp: 1 }, ud || {}); parent.add(me); return me;
  }
  // kenar boyunca kutu: u ekseni duvar boyunca, v dik
  function edgeBox(parent, e, s, t, y0, y1, v0, v1, mat, ud, S) {
    return e.ax === 'x' ? addBox(parent, mat, s, t, y0, y1, Math.min(v0, v1), Math.max(v0, v1), ud, S) : addBox(parent, mat, Math.min(v0, v1), Math.max(v0, v1), y0, y1, s, t, ud, S);
  }
  function colRect(e, s, t, v0, v1) { if (e.ax === 'x') COL.push([s, Math.min(v0, v1), t, Math.max(v0, v1)]); else COL.push([Math.min(v0, v1), s, Math.max(v0, v1), t]); }

  // ---------- Sabit yapi (duvar, zemin, kapi, pencere, isik) ----------
  function wallOf(r, side) { const o = st.walls[r.id + ':' + side]; const rs = st.rooms[r.id]; return { col: o?.col || rs.wall, fin: o?.fin || rs.fin }; }
  function buildStatic() {
    gStatic.traverse(o => { if (o.geometry && o.userData.tmp) o.geometry.dispose(); });
    gStatic.clear(); gLights.clear(); gLabels.clear(); gLabels.visible = true; COL = []; DOORS = [];
    const cutH = mode === 'plan' && st.cut ? CUT : H;
    const glass = YV.mat('glass', '#cfe6ef'), glassRail = glass, winM = YV.mat('lam', st.door.win), baseM = YV.mat('lam', st.door.base), facade = simple(st.facade || '#e8e1d4', { roughness: .95 });
    EDGES = edges(plan);
    for (const e of EDGES) {
      const r = e.r, balc = ['balkon', 'bahce', 'teras'].includes(r.t), gard = r.t === 'bahce', wint = r.t === 'kisbahce', wl = wallOf(r, e.side), wm = wallMat(wl.col, wl.fin), mats = [wm, wm, capM(), wm, wm, wm];
      const kk = r.id + ':' + e.side;
      for (const p of e.pieces) {
        if (p.f && p.f.k === 'open') continue;
        let s = p.s, t = p.t;
        if (gard && p.ext) { // bahce citi
          const rh = Math.min(.9, cutH), wd = YV.mat('lam', '#8a6a4a');
          edgeBox(gStatic, e, s, t, 0, rh, e.c - .02, e.c + .02, wd);
          for (let u = s; u <= t + .001; u += 1.2) edgeBox(gStatic, e, Math.max(s, u - .04), Math.min(t, u + .04), 0, Math.min(1.0, cutH), e.c - .05, e.c + .05, wd);
          colRect(e, s, t, e.c - .05, e.c + .05); continue;
        }
        if (wint && p.ext && (!p.f || p.f.k === 'win')) { // kis bahcesi: cam duvar
          const top = Math.min(H, cutH), kb = Math.min(.35, cutH);
          let so = s, to = t; if (e.ax === 'x') { if (eq(so, e.a)) so -= TX; if (eq(to, e.b)) to += TX; }
          edgeBox(gStatic, e, so, to, -.3, kb, e.c - e.n * TX, e.c + e.n * T, [facade, facade, capM(), facade, facade, facade]);
          if (top > kb) {
            edgeBox(gStatic, e, s, t, kb, top, e.c - .01, e.c + .01, glass);
            const n = Math.max(1, Math.round((t - s) / 1.1));
            for (let k = 0; k <= n; k++) { const u = s + (t - s) * k / n; edgeBox(gStatic, e, Math.max(s, u - .03), Math.min(t, u + .03), kb, top, e.c - .04, e.c + .04, winM); }
            if (top >= H) edgeBox(gStatic, e, s, t, H - .08, H, e.c - .05, e.c + .05, winM);
          }
          colRect(e, s, t, e.c - .1, e.c + .1); continue;
        }
        if (balc && p.ext) { // korkuluk
          const rh = Math.min(1.0, cutH);
          edgeBox(gStatic, e, s, t, 0, rh, e.c - .01, e.c + .01, glass);
          edgeBox(gStatic, e, s, t, rh - .04, rh, e.c - .03, e.c + .03, YV.mat('met', '#3b3f45'));
          edgeBox(gStatic, e, s, t, -.25, .06, e.c - .12 * e.n, e.c, facade);
          colRect(e, s, t, e.c - .05, e.c + .05); continue;
        }
        const ranges = !p.f ? [[0, H]] : p.f.k === 'door' ? [[DH, H]] : [[0, p.f.sill], [p.f.top, H]];
        let si = s, ti = t;
        if (e.ax === 'z') { if (eq(si, e.a)) si += T; if (eq(ti, e.b)) ti -= T; }
        for (const [y0, y1r] of ranges) {
          const y1 = Math.min(y1r, cutH); if (y1 - y0 < .01) continue;
          edgeBox(gStatic, e, si, ti, y0, y1, e.c, e.c + e.n * T, mats, { wall: kk, room: r.id }, wm.userData.S);
          if (y0 === 0 && !balc) edgeBox(gStatic, e, si, ti, 0, .08, e.c + e.n * T, e.c + e.n * (T + .012), baseM);
          if (p.ext && !balc) {
            let so = s, to = t; if (e.ax === 'x') { if (eq(so, e.a)) so -= TX; if (eq(to, e.b)) to += TX; }
            edgeBox(gStatic, e, so, to, y0 === 0 ? -.3 : y0, y1, e.c, e.c - e.n * TX, [facade, facade, capM(), facade, facade, facade]);
          }
        }
        if (!p.f || p.f.k === 'win') colRect(e, s, t, e.c - .1, e.c + .1);
        if (p.f && p.f.k === 'win' && p.ext && !balc) { // pencere
          const f = p.f, top = Math.min(f.top, cutH);
          if (top > f.sill) {
            edgeBox(gStatic, e, f.s, f.t, f.sill, top, e.c - .01, e.c + .01, glass);
            for (const [a, b] of [[f.s, f.s + .06], [f.t - .06, f.t]]) edgeBox(gStatic, e, a, b, f.sill, top, e.c - .05, e.c + .05, winM);
            edgeBox(gStatic, e, f.s, f.t, f.sill, f.sill + .06, e.c - .05, e.c + .05, winM);
            if (f.top <= cutH) edgeBox(gStatic, e, f.s, f.t, f.top - .06, f.top, e.c - .05, e.c + .05, winM);
            if (f.t - f.s > 1.1) edgeBox(gStatic, e, (f.s + f.t) / 2 - .03, (f.s + f.t) / 2 + .03, f.sill, top, e.c - .05, e.c + .05, winM);
            edgeBox(gStatic, e, f.s - .05, f.t + .05, f.sill - .03, f.sill, e.c, e.c + e.n * (T + .16), YV.mat('stone', '#ecebe7'));
          }
        }
      }
    }
    // zemin, tavan, etiket
    const pa = plan.b;
    for (const r of plan.rooms) {
      const rs = st.rooms[r.id], fm = floorMat(rs.floor);
      const g = new THREE.PlaneGeometry(r.w, r.d); g.rotateX(-PI / 2); g.translate(r.x + r.w / 2, 0, r.z + r.d / 2); worldUV(g, fm.userData.S, true);
      const fl = new THREE.Mesh(g, fm); fl.userData = { tmp: 1, room: r.id }; gStatic.add(fl);
      const cg = new THREE.PlaneGeometry(r.w, r.d); cg.rotateX(PI / 2); cg.translate(r.x + r.w / 2, H, r.z + r.d / 2);
      const ce = new THREE.Mesh(cg, simple(rs.ceil, { roughness: 1 })); ce.userData = { tmp: 1, ceil: 1 }; ce.visible = cutH >= H && r.t !== 'bahce' && r.t !== 'teras'; if (r.t === 'kisbahce') ce.material = YV.mat('glass', '#d5eef5'); gStatic.add(ce);
      if (!r.g) { fixture(r, rs, cutH < H); label(r); }
    }
    for (const c of plan.cols || []) {
      const rr = plan.rooms.find(r => c.x + c.w / 2 > r.x && c.x + c.w / 2 < r.x + r.w && c.z + c.d / 2 > r.z && c.z + c.d / 2 < r.z + r.d), col = rr ? st.rooms[rr.id].wall : '#efe9df';
      addBox(gStatic, simple(col, { roughness: .95 }), c.x, c.x + c.w, 0, cutH, c.z, c.z + c.d, { tmp: 1 });
      COL.push([c.x, c.z, c.x + c.w, c.z + c.d]);
    }
    // merdivenler: yukari cikan basamaklar, ustten inen bosluk
    const stM = YV.mat('lam', '#b58a5e'), rail = YV.mat('met', '#3b3f45'), FH = H + .3;
    (plan.stairs || []).forEach((s, si) => {
      if (s.sp) { // doner merdiven
        const cx = s.x + s.w / 2, cz = s.z + s.d / 2, Rr = Math.min(s.w, s.d) / 2, n = 16, a0 = { N: -PI / 2, E: 0, S: PI / 2, W: PI }[s.dir] || 0;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, Math.min(FH, cutH), 12), rail); pole.position.set(cx, Math.min(FH, cutH) / 2, cz); pole.userData = { tmp: 1, stair: si, up: 1 }; gStatic.add(pole);
        const sg = new THREE.BoxGeometry(Rr - .05, .05, Rr * 2 * PI * .85 / n * .55 + .05);
        for (let k = 0; k < n; k++) { const y = (k + 1) * FH / n; if (y - .05 > cutH) break; const a = a0 + PI + k / n * PI * 2 * .85; const m = new THREE.Mesh(sg, stM); m.position.set(cx + Math.cos(a) * Rr / 2, y - .025, cz + Math.sin(a) * Rr / 2); m.rotation.y = -a; m.userData = { stair: si, up: 1 }; m.castShadow = true; gStatic.add(m);
          const pst = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .9, 6), rail); pst.position.set(cx + Math.cos(a) * (Rr - .04), y + .45, cz + Math.sin(a) * (Rr - .04)); pst.userData = { tmp: 1, stair: si, up: 1 }; if (y + .9 <= cutH + .01) gStatic.add(pst); }
        COL.push([s.x, s.z, s.x + s.w, s.z + s.d]); return;
      }
      const n = 15, along = s.dir === 'N' || s.dir === 'S', L = along ? s.d : s.w, run = L / n;
      for (let k = 0; k < n; k++) {
        const y1 = Math.min((k + 1) * FH / n, cutH); if (k * FH / n >= cutH) break;
        let a0, a1;
        if (s.dir === 'N') { a1 = s.z + s.d - k * run; a0 = a1 - run; } else if (s.dir === 'S') { a0 = s.z + k * run; a1 = a0 + run; }
        else if (s.dir === 'W') { a1 = s.x + s.w - k * run; a0 = a1 - run; } else { a0 = s.x + k * run; a1 = a0 + run; }
        const top = Math.max(.02, y1 - .05);
        if (along) addBox(gStatic, stM, s.x, s.x + s.w, top, y1, a0, a1, { stair: si, up: 1 }); else addBox(gStatic, stM, a0, a1, top, y1, s.z, s.z + s.d, { stair: si, up: 1 });
        if (along) addBox(gStatic, simple('#efe9df'), s.x, s.x + s.w, 0, top, a0, a1, { stair: si, up: 1 }); else addBox(gStatic, simple('#efe9df'), a0, a1, 0, top, s.z, s.z + s.d, { stair: si, up: 1 });
      }
      COL.push([s.x, s.z, s.x + s.w, s.z + s.d]);
    });
    (plan.sdown || []).forEach((s, si) => {
      addBox(gStatic, simple('#2b2a28', { roughness: 1 }), s.x, s.x + s.w, .005, .02, s.z, s.z + s.d, { stair: si, up: 0 });
      const rh = Math.min(1, cutH), ex = { N: 'z0', S: 'z1', W: 'x0', E: 'x1' }[s.dir];
      const sides = { z0: [s.x, s.x + s.w, s.z - .02, s.z + .02], z1: [s.x, s.x + s.w, s.z + s.d - .02, s.z + s.d + .02], x0: [s.x - .02, s.x + .02, s.z, s.z + s.d], x1: [s.x + s.w - .02, s.x + s.w + .02, s.z, s.z + s.d] };
      for (const k of Object.keys(sides)) { if (k === ex) continue; const q = sides[k]; addBox(gStatic, glassRail, q[0], q[1], 0, rh, q[2], q[3], { stair: si, up: 0 }); addBox(gStatic, rail, q[0] - .01, q[1] + .01, rh - .04, rh, q[2] - .01, q[3] + .01); }
      COL.push([s.x, s.z, s.x + s.w, s.z + s.d]);
    });
    addBox(gStatic, simple('#bfb8aa', { roughness: 1 }), pa.x0 - .15, pa.x1 + .15, -.32, -.02, pa.z0 - .15, pa.z1 + .15);
    if (apt.custom && apt.fi === (apt.nfl || 1) - 1 && cutH >= H) buildRoof(facade);
    plan.doors.forEach((d, i) => door(d, cutH, i));
    const fi = apt.fi; ground.position.y = -fi * 3 - .32;
    below.visible = fi > 0; below.scale.set(pa.x1 - pa.x0 + .3, fi * 3, pa.z1 - pa.z0 + .3); below.position.set((pa.x0 + pa.x1) / 2, -fi * 1.5 - .32, (pa.z0 + pa.z1) / 2);
    applyDay(); highlight(); need = true;
  }
  const ROOFS = [['kirma', 'Kırma çatı'], ['besik', 'Beşik çatı'], ['duz', 'Düz çatı (teras)'], ['yok', 'Çatısız']];
  const ROOFC = [['Kiremit', '#9c4a33'], ['Koyu kiremit', '#6e3426'], ['Antrasit', '#3b3f45'], ['Kahverengi', '#5b4636'], ['Yeşil', '#3f5a45'], ['Gri', '#8a8d90'], ['Bakır', '#a8653a']];
  const FACC = [['Kırık beyaz', '#e8e1d4'], ['Beyaz', '#f4f2ee'], ['Krem', '#efe2c4'], ['Kum', '#d8c3a0'], ['Taş grisi', '#b9b4ab'], ['Antrasit', '#4a4d52'], ['Terrakota', '#c0673f'], ['Somon', '#e3a98f'], ['Sarı', '#e8cf8a'], ['Adaçayı', '#a9b8a0'], ['Mavi', '#a9c2d6'], ['Tuğla', '#9c4a33']];
  function buildRoof(facade) {
    const rs = plan.rooms.filter(r => !['bahce', 'teras', 'balkon'].includes(r.t)); if (!rs.length) return;
    const type = st.roof || 'kirma'; if (type === 'yok') return;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of rs) { x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x + r.w); z0 = Math.min(z0, r.z); z1 = Math.max(z1, r.z + r.d); }
    x0 -= TX; x1 += TX; z0 -= TX; z1 += TX;
    const rc = st.roofCol || '#9c4a33', ud = { tmp: 1, ceil: 1, roof: 1 }; gLabels.visible = false;
    if (type === 'duz') {
      addBox(gStatic, simple('#bfb8aa', { roughness: 1 }), x0, x1, H, H + .25, z0, z1, ud);
      for (const q of [[x0, x1, z0, z0 + .15], [x0, x1, z1 - .15, z1], [x0, x0 + .15, z0, z1], [x1 - .15, x1, z0, z1]]) addBox(gStatic, facade, q[0], q[1], H + .25, H + .75, q[2], q[3], ud);
      return;
    }
    const o = .45, p = type === 'besik' ? .55 : .48, tp = Math.tan(p), alongX = x1 - x0 >= z1 - z0;
    const u0 = (alongX ? x0 : z0) - o, u1 = (alongX ? x1 : z1) + o, v0 = (alongX ? z0 : x0) - o, v1 = (alongX ? z1 : x1) + o, vm = (v0 + v1) / 2, S = v1 - v0;
    const ey = H + .05 - tp * o, ry = ey + tp * S / 2, hp = type === 'kirma' ? Math.min(S / 2, (u1 - u0) / 2) : 0;
    const P = (u, y, v) => alongX ? [u, y, v] : [v, y, u];
    const A = P(u0, ey, v0), B = P(u1, ey, v0), C = P(u1, ey, v1), Dd = P(u0, ey, v1), R1 = P(u0 + hp, ry, vm), R2 = P(u1 - hp, ry, vm);
    const tri = [A, B, R2, A, R2, R1, C, Dd, R1, C, R1, R2];
    if (type === 'kirma') tri.push(Dd, A, R1, B, C, R2);
    const mk = (pts, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.userData = ud; me.castShadow = true; gStatic.add(me); };
    mk(tri, simple(rc, { roughness: .8, side: THREE.DoubleSide, flatShading: true }));
    if (type === 'besik') { // alinlar
      const w0 = alongX ? x0 : z0, w1 = alongX ? x1 : z1, a0 = alongX ? z0 : x0, a1 = alongX ? z1 : x1, gy = H + .05 - .02, top = gy + tp * (a1 - a0) / 2;
      mk([P(w0, gy, a0), P(w0, gy, a1), P(w0, top, (a0 + a1) / 2), P(w1, gy, a1), P(w1, gy, a0), P(w1, top, (a0 + a1) / 2)], simple(facade.color.getStyle(), { roughness: .95, side: THREE.DoubleSide }));
    }
    // sacak alti / tavan doseme
    addBox(gStatic, simple('#f2efe8', { roughness: 1 }), x0, x1, H, H + .05, z0, z1, ud);
  }
  function label(r) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.font = '700 46px "Plus Jakarta Sans",sans-serif'; const t1 = r.n, t2 = (r.w * r.d).toFixed(1).replace('.', ',') + ' m²';
    const w = Math.max(x.measureText(t1).width, 200) + 50; x.fillStyle = 'rgba(31,43,77,.85)'; x.beginPath(); x.roundRect ? x.roundRect((512 - w) / 2, 8, w, 112, 26) : x.rect((512 - w) / 2, 8, w, 112); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(t1, 256, 60); x.font = '500 34px "Plus Jakarta Sans",sans-serif'; x.fillStyle = '#ffb59c'; x.fillText(t2, 256, 104);
    const tx = new THREE.CanvasTexture(c); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
    const sw = Math.min(2.4, Math.max(1.2, Math.min(r.w, r.d) * .8)); sp.scale.set(sw, sw / 4, 1); sp.position.set(r.x + r.w / 2, CUT + .3, r.z + r.d / 2); sp.renderOrder = 10; sp.userData.r = r.id; gLabels.add(sp);
  }
  function lightCol(lt) { if (lt.temp === 'renk') return lt.col; return (TEMPS.find(t => t[0] === lt.temp) || TEMPS[0])[2]; }
  function fixture(r, rs, hide) {
    const lt = rs.lt; if (lt.type === 'yok') return;
    const cx = r.x + r.w / 2, cz = r.z + r.d / 2, col = lightCol(lt), on = lt.on;
    const g = new THREE.Group(); g.visible = !hide; gStatic.add(g);
    const em = simple('#ffffff', { emissive: col, emissiveIntensity: on ? 1 : 0, roughness: .4 }), fr = simple('#f4f4f2', { roughness: .5 }), mt = YV.mat('met', '#d1a84f');
    const B = YV.geo;
    if (lt.type === 'plafonyer') { B.cyl(g, fr, .25, .25, .02, cx, H - .02, cz, 32); B.cyl(g, em, .23, .2, .06, cx, H - .08, cz, 32); }
    else if (lt.type === 'panel') { B.box(g, fr, .62, .02, .62, cx, H - .02, cz); B.box(g, em, .58, .01, .58, cx, H - .03, cz); }
    else if (lt.type === 'spot') { const nx = r.w > 3 ? 3 : 2, nz = r.d > 3 ? 3 : 2; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x + r.w * (i + .5) / nx, z = r.z + r.d * (j + .5) / nz; B.cyl(g, fr, .05, .05, .008, x, H - .008, z, 16); B.cyl(g, em, .035, .035, .004, x, H - .012, z, 16); } }
    else if (lt.type === 'sarkit') { const n = r.w > 3.2 || r.d > 3.2 ? 3 : 1, alongX = r.w >= r.d; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .45, x = cx + (alongX ? o : 0), z = cz + (alongX ? 0 : o); B.cyl(g, YV.mat('p', '#222'), .004, .004, .9, x, H - .9, z, 6); B.cyl(g, YV.mat('met', '#2a2a2a'), .03, .14, .18, x, H - 1.05, z, 24); B.sph(g, em, .045, x, H - 1.03, z); } }
    else { // avize
      B.cyl(g, mt, .06, .06, .03, cx, H - .03, cz, 16); B.cyl(g, mt, .01, .01, .45, cx, H - .48, cz, 8); B.sph(g, mt, .07, cx, H - .55, cz);
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, x = cx + Math.sin(a) * .32, z = cz + Math.cos(a) * .32; const arm = B.box(g, mt, .3, .012, .012, cx + Math.sin(a) * .16, H - .56, cz + Math.cos(a) * .16); arm.rotation.y = a - PI / 2; B.cyl(g, mt, .025, .02, .05, x, H - .56, z, 12); B.cyl(g, simple('#f6efe2', { emissive: col, emissiveIntensity: on ? .5 : 0, roughness: .9, side: THREE.DoubleSide }), .06, .09, .12, x, H - .52, z, 20); B.sph(g, em, .025, x, H - .48, z); }
    }
    if (on && !st.day) {
      const L = new THREE.PointLight(col, .9 * lt.br / 70, Math.hypot(r.w, r.d) * 1.5 + 1.5, 1.3);
      L.position.set(cx, H - .45, cz); gLights.add(L);
    }
  }
  function leaf(lw, lh, style, col, hcol) {
    const g = new THREE.Group(), M = YV.mat('lam', col), th = .04, B = YV.geo.box;
    if (style === 'camli') {
      B(g, M, .12, lh, th, .06, 0, 0); B(g, M, .12, lh, th, lw - .06, 0, 0); B(g, M, lw, .14, th, lw / 2, 0, 0); B(g, M, lw, .12, th, lw / 2, lh - .12, 0); B(g, M, lw, .1, th, lw / 2, .85, 0);
      B(g, YV.mat('glass', '#dfeef2', { opacity: .45 }), lw - .24, lh - 1.07, .01, lw / 2, .95, 0); B(g, M, lw - .24, .71, .02, lw / 2, .14, 0);
    } else {
      B(g, M, lw, lh, th, lw / 2, 0, 0);
      if (style === 'panel') { const pm = YV.mat('lam', col, { roughness: .55 }); for (const zz of [-1, 1]) for (const [y0, hh] of [[.15, .7], [1.0, lh - 1.15]]) B(g, pm, lw - .22, hh, .014, lw / 2, y0, zz * (th / 2 + .004)); }
      if (style === 'citali') { const ln = YV.mat('p', '#000', { transparent: true, opacity: .2 }); for (const zz of [-1, 1]) for (let y = .25; y < lh - .1; y += .25) B(g, ln, lw - .02, .008, .004, lw / 2, y, zz * (th / 2 + .002)); }
    }
    const HM = YV.mat('met', hcol);
    for (const zz of [-1, 1]) { YV.geo.cyl(g, HM, .025, .025, .012, lw - .08, 1.0, zz * (th / 2 + .006), 16).rotation.x = PI / 2; const lv = B(g, HM, .13, .018, .018, lw - .13, .99, zz * (th / 2 + .04)); }
    return g;
  }
  let DOORS = [];
  const doorOpen = (i, d) => d.k === 'main' ? false : st.dopen && i in st.dopen ? st.dopen[i] : true;
  function toggleDoor(i) {
    const D = DOORS.find(x => x.i === i); if (!D) return;
    if (D.d.k === 'main') { toast('Bu, dairenin çelik giriş kapısı; dışarısı apartman merdiveni. Rengini Ev sekmesinden değiştirebilirsin.'); return; }
    D.open = !D.open; st.dopen = st.dopen || {}; st.dopen[i] = D.open; need = true; commit(true);
  }
  function nearDoor() {
    let b = null, bd = 2.2;
    for (const D of DOORS) { if (D.d.k === 'main') continue; const dd = Math.hypot(D.d.x - cam.position.x, D.d.z - cam.position.z); if (dd < bd) { bd = dd; b = D; } }
    return b;
  }
  function animDoors(dt) {
    for (const D of DOORS) for (const p of D.pv) {
      const t = p.userData.closed - (D.open ? PI / 2 : 0), dl = t - p.rotation.y;
      if (Math.abs(dl) > .002) { p.rotation.y += dl * Math.min(1, dt * 7); need = true; } else p.rotation.y = t;
    }
  }
  function door(d, cutH, di) {
    const g = new THREE.Group(), s = (d.ax === 'x' ? d.x : d.z) - d.w / 2, c = d.ax === 'x' ? d.z : d.x;
    g.userData.door = 1;
    if (d.ax === 'x') g.position.set(s, 0, c); else { g.position.set(c, 0, s); g.rotation.y = -PI / 2; }
    const main = d.k === 'main', gl = d.k === 'glass', th = main ? T + TX + .04 : 2 * T + .04, fm = gl ? YV.mat('lam', st.door.win) : YV.mat('lam', main ? st.door.main : st.door.col), B = YV.geo.box;
    const fh = Math.min(DH, cutH);
    B(g, fm, .05, fh, th, .025, 0, main ? -TX / 2 * (d.ax === 'x' ? 1 : 1) * 0 : 0); B(g, fm, .05, fh, th, d.w - .025, 0, 0);
    if (DH <= cutH) B(g, fm, d.w, .06, th, d.w / 2, DH - .06, 0);
    if (gl) {
      const gm = YV.mat('glass', '#cfe6ef'), hw = d.w / 2 + .05;
      for (const [x0, zz] of [[.04, -.03], [.08, .03]]) { const p = new THREE.Group(); g.add(p); p.position.set(x0, 0, zz); B(p, fm, hw, .05, .04, hw / 2, 0, 0); if (DH - .06 <= cutH) B(p, fm, hw, .05, .04, hw / 2, DH - .11, 0); B(p, fm, .05, fh - .06, .04, .025, 0, 0); B(p, fm, .05, fh - .06, .04, hw - .025, 0, 0); B(p, gm, hw - .1, Math.min(DH - .16, cutH - .05), .01, hw / 2, .05, 0); }
    } else if (d.k === 'garaj') {
      const gm = YV.mat('lam', st.door.garage || '#3b3f45'), ph = Math.min(DH - .02, cutH), n = 6;
      B(g, gm, d.w - .1, ph, .04, d.w / 2, 0, 0);
      for (let k = 1; k < n; k++) if (k * (DH / n) < ph) B(g, YV.mat('p', '#000', { transparent: true, opacity: .25 }), d.w - .1, .012, .045, d.w / 2, k * DH / n, 0);
    } else if (d.k !== 'open') {
      const lh = Math.min(DH - .07, cutH);
      const D = { i: di, d, pv: [], open: doorOpen(di, d), rect: d.ax === 'x' ? [s, c - .1, s + d.w, c + .1] : [c - .1, s, c + .1, s + d.w] }; DOORS.push(D);
      const mk = (lw, x, closed, col) => { const l = leaf(lw, DH - .07, main ? 'panel' : st.door.style, col, st.door.handle); if (lh < DH - .07) l.scale.y = lh / (DH - .07); const p = new THREE.Group(); p.position.set(x, 0, 0); p.userData.closed = closed; p.rotation.y = closed - (D.open ? PI / 2 : 0); p.add(l); g.add(p); D.pv.push(p); };
      if (main) mk(d.w - .1, .05, 0, st.door.main);
      else if (d.k === 'dbl') { const lw = (d.w - .1) / 2; mk(lw, .07, 0, st.door.col); mk(lw, d.w - .07, PI, st.door.col); }
      else mk(d.w - .1, .07, 0, st.door.col);
    }
    const hasLeaf = DOORS.some(D => D.i === di); g.traverse(o => { if (o.isMesh) { o.userData.door = 1; if (hasLeaf) o.userData.di = di; } });
    gStatic.add(g);
  }
  function applyDay() {
    const d = st.day;
    scene.background = new THREE.Color(d ? '#cfe0ee' : '#0b1222');
    hemi.intensity = d ? .72 : .07; sun.intensity = d ? .45 : 0;
    ground.material.color.set(d ? '#9aa58f' : '#121a24');
    YV.envI = d ? 1 : .3; YV.metals.forEach(m => m.envMapIntensity = YV.envI);
    need = true;
  }

  // ---------- Esyalar ----------
  const MC = new Map();
  let loaderG = null;
  function loadModel(id) {
    if (MC.has(id)) { const v = MC.get(id); return v instanceof Promise ? v : Promise.resolve(v); }
    if (!loaderG) loaderG = new THREE.GLTFLoader();
    const p = new Promise((res, rej) => loaderG.load('models/' + id + '.glb', g => {
      const s = g.scene;
      s.traverse(o => {
        if (!o.isMesh) return; const m = o.material; if (!m) return;
        if (/bulb|glass|lamp|light|globe/i.test(m.name || '')) { o.userData.glow = 1; if (/glass/i.test(m.name)) { m.transparent = true; m.opacity = Math.min(m.opacity, .55); m.depthWrite = false; } }
        if (m.metalness > .3) { m.envMap = YV.env; m.envMapIntensity = YV.envI || 1; YV.metals.push(m); }
      });
      const b = new THREE.Box3().setFromObject(s), c = b.getCenter(V3()), size = b.getSize(V3());
      s.position.set(-c.x, -b.min.y, -c.z);
      const wrap = new THREE.Group(); wrap.add(s);
      const v = { wrap, size }; MC.set(id, v); res(v);
    }, undefined, err => { MC.delete(id); rej(err); }));
    MC.set(id, p); return p;
  }
  const isReady = id => { const v = MC.get(id); return v && !(v instanceof Promise) ? v : null; };
  function dims(it) {
    const d = YV.byId[it.id]; if (!d) return { w: .5, d: .5, h: .5 };
    if (d.glb) { const v = isReady(d.glb), sc = it.s || 1; const z = v ? v.size : { x: d.w, y: d.h, z: d.d }; return { w: z.x * sc, d: z.z * sc, h: z.y * sc }; }
    return { w: it.w ?? d.w, d: it.d ?? d.d, h: it.h ?? d.h };
  }
  const optsOf = (it, d) => { const o = {}; if (d.o) for (const k in d.o) o[k] = (it.o && it.o[k]) ?? (d.od && d.od[k]) ?? d.o[k][0]; return o; };
  let uidN = 1;
  const newUid = () => 'i' + Date.now().toString(36) + (uidN++);
  function cordLen(it) { const o = optsOf(it, YV.byId[it.id]); return parseFloat(o['Kablo'] || '60') / 100; }
  function buildItem(it) {
    const d = YV.byId[it.id], g = new THREE.Group(); g.userData.uid = it.uid; if (!d) return g;
    const o = optsOf(it, d);
    if (d.glb) {
      const v = isReady(d.glb);
      if (v) {
        const m = v.wrap.clone(true), sc = it.s || 1; m.scale.setScalar(sc);
        const tint = it.c && it.c[0] && it.c[0] !== '#ffffff' ? new THREE.Color(it.c[0]) : null, on = o['Işık'] !== 'Kapalı';
        m.traverse(x => {
          if (!x.isMesh) return;
          if (tint) { x.material = x.material.clone(); x.material.color.multiply(tint); }
          if (d.l && x.userData.glow) { x.material = x.material.clone(); x.material.emissive = new THREE.Color('#ffd9a0'); x.material.emissiveIntensity = on ? 1.2 : 0; }
        });
        g.add(m);
        if (d.cord) YV.geo.cyl(g, YV.mat('p', '#1a1a1a'), .004, .004, cordLen(it), 0, v.size.y * sc - .01, 0, 6);
        if (d.l && on) g.userData.light = [0, (d.fl.includes('c') ? .3 : .6) * v.size.y * sc, d.fl.includes('w') ? .15 : 0, '#ffd6a0', d.fl.includes('c') ? .8 : .45];
      } else {
        YV.geo.box(g, YV.mat('ph', '#ff6a3d', { transparent: true, opacity: .25, depthWrite: false }), d.w, d.h, d.d, 0, 0, 0);
        loadModel(d.glb).then(() => { const cur = st && st.items.find(x => x.uid === it.uid); if (cur) { fixY(cur); rebuildItem(cur.uid); } }).catch(() => toast('Model yüklenemedi: ' + d.n));
      }
    } else {
      const dm = dims(it), mats = d.s.map((s, i) => YV.mat(s[1], (it.c && it.c[i]) || s[2]));
      d.f(g, { w: dm.w, d: dm.d, h: dm.h, m: mats, o, uid: it.uid });
    }
    g.position.set(it.x, it.y || 0, it.z); g.rotation.y = it.r || 0;
    return g;
  }
  let lampCount = 0;
  function addLamp(g) {
    const L = g.userData.light; if (!L || st.day || lampCount >= 10) return; lampCount++;
    const p = new THREE.PointLight(L[3], L[4], 4.5, 1.6); p.position.set(L[0], L[1], L[2]); p.userData.lamp = 1; g.add(p);
  }
  function refreshItems() {
    gItems.clear(); lampCount = 0;
    for (const it of st.items) { const g = buildItem(it); addLamp(g); gItems.add(g); }
    attachHelper(); need = true;
  }
  function rebuildItem(uid) {
    const it = st.items.find(x => x.uid === uid); const old = gItems.children.find(g => g.userData.uid === uid);
    if (old) { old.traverse(o => { if (o.isPointLight) lampCount--; }); gItems.remove(old); }
    if (!it) { attachHelper(); need = true; return; }
    const g = buildItem(it); addLamp(g); gItems.add(g); if (selItem === uid) attachHelper(); need = true;
  }
  function itemObj(uid) { return gItems.children.find(g => g.userData.uid === uid); }
  function attachHelper() {
    if (helper) { scene.remove(helper); helper = null; }
    const g = selItem && itemObj(selItem); if (!g) return;
    helper = new THREE.BoxHelper(g, 0xff6a3d); helper.material.depthTest = false; helper.renderOrder = 20; scene.add(helper);
  }
  function syncItem(it) { const g = itemObj(it.uid); if (g) { g.position.set(it.x, it.y || 0, it.z); g.rotation.y = it.r || 0; } if (helper) helper.update(); need = true; }

  // ---------- Yerlestirme yardimcilari ----------
  const roomAt = (x, z) => plan.rooms.find(r => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
  function nearestRoom(x, z) { let b = null, bd = 1e9; for (const r of plan.rooms) { const dx = clamp(x, r.x, r.x + r.w) - x, dz = clamp(z, r.z, r.z + r.d) - z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; b = r; } } return b; }
  function inOBB(it, x, z, pad = 0) { const { w, d } = dims(it), dx = x - it.x, dz = z - it.z, c = Math.cos(it.r || 0), s = Math.sin(it.r || 0); return Math.abs(dx * c - dz * s) <= w / 2 + pad && Math.abs(dx * s + dz * c) <= d / 2 + pad; }
  function stackY(it) {
    let y = 0;
    for (const o of st.items) {
      if (o === it) continue; const od = YV.byId[o.id]; if (!od || od.fl?.includes('f') || od.fl?.includes('c')) continue;
      const top = (o.y || 0) + dims(o).h; if (top > 2.2 || top <= y) continue;
      if (inOBB(o, it.x, it.z)) y = top;
    }
    return y;
  }
  function placeSide(it, r, side, u) {
    const { w, d } = dims(it), o = T + d / 2 + .01;
    const cu = (lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(u, lo, hi);
    if (side === 'N') { it.x = cu(r.x + T + w / 2, r.x + r.w - T - w / 2); it.z = r.z + o; it.r = 0; }
    if (side === 'S') { it.x = cu(r.x + T + w / 2, r.x + r.w - T - w / 2); it.z = r.z + r.d - o; it.r = PI; }
    if (side === 'W') { it.z = cu(r.z + T + w / 2, r.z + r.d - T - w / 2); it.x = r.x + o; it.r = PI / 2; }
    if (side === 'E') { it.z = cu(r.z + T + w / 2, r.z + r.d - T - w / 2); it.x = r.x + r.w - o; it.r = -PI / 2; }
  }
  function snapWall(it, x, z) {
    const r = roomAt(x, z) || nearestRoom(x, z);
    const ds = [['N', z - r.z], ['S', r.z + r.d - z], ['W', x - r.x], ['E', r.x + r.w - x]].sort((a, b) => a[1] - b[1]);
    const side = ds[0][0]; placeSide(it, r, side, side === 'N' || side === 'S' ? x : z);
  }
  function fixY(it) {
    const d = YV.byId[it.id]; if (!d) return; const fl = d.fl || '';
    if (fl.includes('c')) it.y = H - dims(it).h - (d.cord ? cordLen(it) : 0);
    else if (fl.includes('s')) it.y = stackY(it);
  }
  // esyayi bulundugu odanin icinde tut (duvara girmesin)
  function keepIn(it) {
    const d = YV.byId[it.id]; if (!d) return; const fl = d.fl || '';
    if (fl.includes('w') && (it.y || 0) > .1) return;
    const r = roomAt(it.x, it.z) || nearestRoom(it.x, it.z), dm = dims(it), c = Math.abs(Math.cos(it.r || 0)), s = Math.abs(Math.sin(it.r || 0));
    const ex = c * dm.w / 2 + s * dm.d / 2, ez = s * dm.w / 2 + c * dm.d / 2, m = T + .01;
    const fit = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi);
    it.x = fit(it.x, r.x + m + ex, r.x + r.w - m - ex); it.z = fit(it.z, r.z + m + ez, r.z + r.d - m - ez);
  }
  function placeFix(it) {
    const d = YV.byId[it.id], fl = d.fl || '';
    if (fl.includes('w') && (it.y || 0) > .1) snapWall(it, it.x, it.z); else keepIn(it);
    if (fl.includes('s')) it.y = stackY(it);
  }
  const isMob = () => matchMedia('(max-width:899px), (max-height:520px)').matches;
  function openMenu(t) { if (t) setTab(t); if (isMob()) { $('#ed').classList.add('mopen'); $('#hint').hidden = true; } }
  function closeMenu() { $('#ed').classList.remove('mopen'); }
  const closeSheet = closeMenu;
  let roomBar = false;
  function addItem(id, at, quiet) {
    const d = YV.byId[id]; if (!d) return;
    const it = { uid: newUid(), id, x: 0, z: 0, r: 0, y: d.y || 0 };
    let p = at;
    if (!p) {
      if (mode === 'walk') { p = { x: cam.position.x - Math.sin(yaw) * 1.4, z: cam.position.z - Math.cos(yaw) * 1.4 }; }
      else {
        let r = (selRoom && plan.rooms.find(r => r.id === selRoom)) || roomAt(ctl.target.x, ctl.target.z) || nearestRoom(ctl.target.x, ctl.target.z);
        const m = 2 * T + .05, fits = r => (d.w + m <= r.w && d.d + m <= r.d) || (d.d + m <= r.w && d.w + m <= r.d);
        if (!(d.fl || '').includes('w') && !fits(r)) { const ok = plan.rooms.filter(x => !['balkon', 'bahce', 'teras'].includes(x.t) && fits(x)).sort((a, b) => (b.t === 'salon') - (a.t === 'salon') || b.w * b.d - a.w * a.d)[0]; if (ok) r = ok; }
        if (!(d.w + m <= r.w && d.d + m <= r.d)) it.r = PI / 2;
        p = { x: r.x + r.w / 2, z: r.z + r.d / 2 };
      }
    }
    it.x = p.x; it.z = p.z;
    if (mode === 'walk') it.r = yaw + PI;
    if (d.glb) loadModel(d.glb).then(() => { const cur = st.items.find(x => x.uid === it.uid); if (cur) { if ((d.fl || '').includes('w') && !(cdrag && cdrag.it === cur)) snapWall(cur, cur.x, cur.z); else keepIn(cur); syncItem(cur); } });
    if ((d.fl || '').includes('w') && !quiet) snapWall(it, it.x, it.z); else placeFix(it);
    fixY(it);
    st.items.push(it); rebuildItem(it.uid); select(it.uid);
    if (quiet) return it;
    commit(); closeSheet();
    toast(d.n + ' eklendi');
    return it;
  }

  // ---------- Etkilesim ----------
  let ray, ndc, drag = null, down = null, groundPlane;
  function setRay(e) { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); }
  function rootItem(o) { while (o && !o.userData.uid) o = o.parent; return o; }
  function floorHit(y = 0) { groundPlane.constant = -y; const p = V3(); return ray.ray.intersectPlane(groundPlane, p) ? p : null; }
  // gezerken: isin once bir duvara carparsa esya duvarin bu tarafinda kalir
  function dropPoint() {
    const p = floorHit(0); if (!p || mode !== 'walk') return p;
    const w = ray.intersectObjects(gStatic.children, true).find(h => h.object.userData.wall);
    if (w && w.distance < ray.ray.origin.distanceTo(p)) { const d = ray.ray.direction; return new THREE.Vector3(w.point.x - d.x * .35, 0, w.point.z - d.z * .35); }
    return p;
  }
  function bindPointer() {
    ray = new THREE.Raycaster(); ndc = new THREE.Vector2(); groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    cv.addEventListener('pointerdown', e => {
      if ($('#ed').classList.contains('mopen')) { closeMenu(); e.stopImmediatePropagation(); down = null; return; }
      cv.focus({ preventScroll: true });
      down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      if (drag) return;
      const locked = document.pointerLockElement === cv;
      if (locked) { ndc.set(0, 0); ray.setFromCamera(ndc, cam); } else setRay(e);
      const hit = ray.intersectObjects(gItems.children, true)[0];
      const g = hit && rootItem(hit.object), it = g && st.items.find(x => x.uid === g.userData.uid);
      // planda her esya surukelenir; gezerken sadece secili esya (yoksa bakis)
      if (it && (mode === 'plan' || (it.uid === selItem && hit.distance < 7))) {
        if (mode === 'plan') select(it.uid);
        const p = floorHit(0); drag = { it, ox: p ? it.x - p.x : 0, oz: p ? it.z - p.z : 0, moved: false };
        ctl.enabled = false; try { if (!locked) cv.setPointerCapture(e.pointerId); } catch (er) { }
        return;
      }
      if (mode === 'walk') lookStart(e);
    }, true);
    cv.addEventListener('pointermove', e => {
      const locked = document.pointerLockElement === cv;
      if (!drag || (!locked && e.pointerId !== down?.id)) { if (mode === 'walk') lookMove(e); return; }
      if (locked) { lookMove(e); drag.moved = true; ndc.set(0, 0); ray.setFromCamera(ndc, cam); }
      else { if (!drag.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4) return; drag.moved = true; setRay(e); }
      const p = dropPoint(); if (!p) return;
      const it = drag.it;
      let x = p.x + drag.ox, z = p.z + drag.oz;
      if (st.grid !== false) { x = Math.round(x * 20) / 20; z = Math.round(z * 20) / 20; }
      const b = plan.b; x = clamp(x, b.x0, b.x1); z = clamp(z, b.z0, b.z1);
      it.x = x; it.z = z; placeFix(it);
      syncItem(it);
    });
    const up = e => {
      if (drag) { if (drag.moved) commit(); drag = null; ctl.enabled = mode === 'plan'; down = null; renderSel(); if (tab === 'sec') renderPanel(); return; }
      if (mode === 'walk') { const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; lookEnd(e); if (!moved && down) tapPick(e); down = null; return; }
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 600) tapPick(e);
      down = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { if (drag) { if (drag.moved) commit(); drag = null; ctl.enabled = mode === 'plan'; } lookEnd(e); down = null; });
    cv.addEventListener('dblclick', e => { if (mode === 'plan' && selItem) rotSel(PI / 2); });
  }
  function tapPick(e) {
    if (document.pointerLockElement === cv) ndc.set(0, 0), ray.setFromCamera(ndc, cam); else setRay(e);
    const vis = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
    const hits = ray.intersectObjects([gItems, gStatic], true).filter(h => vis(h.object) && !h.object.userData.ceil);
    const h = hits[0];
    const walk = mode === 'walk';
    if (!h) { select(null); if (walk) closeSheet(); return; }
    const it = rootItem(h.object);
    if (it && it.parent === gItems) { select(it.userData.uid); if (!isMob()) setTab('sec'); else toast('Seçildi: sürükleyerek taşı, düğmelerle çevir'); return; }
    const ud = h.object.userData;
    if (ud.wall) { selItem = null; selRoom = ud.room; selWall = ud.wall; wallTarget = 'wall'; roomBar = true; highlight(); attachHelper(); renderSel(); if (!isMob()) setTab('oda'); else if (tab === 'oda') renderPanel(); return; }
    if (ud.room) { if (walk) { select(null); closeSheet(); return; } selItem = null; selRoom = (plan.rooms.find(r => r.id === ud.room) || {}).g || ud.room; selWall = null; roomBar = true; highlight(); attachHelper(); renderSel(); if (!isMob()) setTab('oda'); else if (tab === 'oda') renderPanel(); return; }
    if (ud.stair != null) { goFloor(ud.up ? 1 : -1, ud.stair); return; }
    if (ud.door) { if (ud.di != null) toggleDoor(ud.di); else { select(null); if (!isMob()) setTab('ev'); } return; }
    select(null);
  }
  function select(uid) {
    selItem = uid; roomBar = false; if (uid) { const it = st.items.find(x => x.uid === uid); const r = it && roomAt(it.x, it.z); if (r) selRoom = r.id; selWall = null; }
    attachHelper(); highlight(); renderSel(); if (tab === 'sec' || (uid && tab !== 'esya')) renderPanel(); else updDot();
  }
  function highlight() {
    gHi.clear();
    if (!selRoom || !plan) return; const r = plan.rooms.find(r => r.id === selRoom); if (!r) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w - .02, r.d - .02), new THREE.MeshBasicMaterial({ color: '#ff6a3d', transparent: true, opacity: selItem ? 0 : .14, depthWrite: false }));
    m.rotation.x = -PI / 2; m.position.set(r.x + r.w / 2, .015, r.z + r.d / 2); gHi.add(m);
    if (selWall) { const [rid, side] = selWall.split(':'), e = EDGES.find(e => e.r.id === rid && e.side === side); if (e) { const hm = new THREE.MeshBasicMaterial({ color: '#ff6a3d', transparent: true, opacity: .5, depthTest: false }); const L = e.b - e.a, bx = new THREE.Mesh(new THREE.BoxGeometry(e.ax === 'x' ? L : .05, .05, e.ax === 'x' ? .05 : L), hm); bx.position.set(e.ax === 'x' ? (e.a + e.b) / 2 : e.c + e.n * .12, .03, e.ax === 'x' ? e.c + e.n * .12 : (e.a + e.b) / 2); bx.renderOrder = 15; gHi.add(bx); } }
    need = true;
  }
  const selIt = () => st.items.find(x => x.uid === selItem);
  function rotSel(a) { const it = selIt(); if (!it) return; it.r = ((it.r || 0) + a) % (PI * 2); keepIn(it); syncItem(it); commit(); }
  function distSel(v) {
    const it = selIt(); if (!it) return;
    const dx = it.x - cam.position.x, dz = it.z - cam.position.z, l = Math.hypot(dx, dz) || 1;
    if (v < 0 && l < .8) return;
    it.x += dx / l * .3 * v; it.z += dz / l * .3 * v; placeFix(it); syncItem(it); commit();
  }
  function delSel() { const i = st.items.findIndex(x => x.uid === selItem); if (i < 0) return; st.items.splice(i, 1); const u = selItem; selItem = null; rebuildItem(u); commit(); renderSel(); renderPanel(); }
  function dupSel() { const it = selIt(); if (!it) return; const n = JSON.parse(JSON.stringify(it)); n.uid = newUid(); n.x += .3; n.z += .3; const d = YV.byId[n.id]; if ((d.fl || '').includes('w')) snapWall(n, n.x, n.z); else keepIn(n); st.items.push(n); rebuildItem(n.uid); select(n.uid); commit(); }

  // ---------- Gezinme (FPS) ----------
  let yaw = 0, pitch = 0, vel = { x: 0, z: 0 }, keys = {}, joy = { x: 0, y: 0 }, look = null;
  function enterWalk() {
    mode = 'walk'; selWall = null; ctl.enabled = false; $('#ed').classList.add('walk');
    const r = plan.rooms.find(r => r.t === 'salon') || plan.rooms[0];
    const ant = plan.rooms.find(r => r.t === 'antre') || r;
    cam.position.set(ant.x + ant.w / 2, EYE, ant.z + ant.d / 2);
    // antreden iceri acilan en genis gecise ya da kapiya bak
    let tx = r.x + r.w / 2, tz = r.z + r.d / 2, best = 0;
    for (const e of EDGES) if (e.r === ant) for (const p of e.pieces) {
      if (!p.f || p.f.k === 'win' || (p.f.k === 'door' && p.f.d.k === 'main')) continue;
      const L = p.t - p.s + (p.f.k === 'open' ? 1 : 0); if (L <= best) continue; best = L;
      const m = (p.s + p.t) / 2; if (e.ax === 'x') { tx = m; tz = e.c; } else { tx = e.c; tz = m; }
    }
    yaw = Math.atan2(-(tx - cam.position.x), -(tz - cam.position.z)); pitch = -.05;
    cam.fov = 70; cam.updateProjectionMatrix();
    $('#joy').hidden = false; $('#cross').hidden = false; $('#hint').hidden = false; closeMenu();
    $('#hint').innerHTML = matchMedia('(pointer:coarse)').matches ? 'Sol daireyle yürü, ekranı sürükleyerek bak. Kapıya dokununca açılır. “Eşya ekle”den eşyayı basılı tutup ekrana sürükle. Eşyaya dokununca seçilir, parmağınla taşırsın.' : '<span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> yürü · sürükle veya tıkla ve fareyle bak · <span class="kbd">E</span> veya tıkla: kapı aç/kapa · eşyayı listeden sahneye sürükle · eşyaya tıkla, sonra sürükle · <span class="kbd">Esc</span> fareyi bırak';
    clearTimeout(enterWalk.t); enterWalk.t = setTimeout(() => { $('#hint').hidden = true; }, 12000);
    setSeg(); buildStatic(); gLabels.visible = false; attachHelper(); highlight(); need = true;
  }
  function exitWalk() {
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { }
    mode = 'plan'; $('#ed').classList.remove('walk'); closeMenu(); ctl.enabled = true; $('#joy').hidden = true; $('#cross').hidden = true; $('#hint').hidden = true;
    cam.fov = 55; cam.updateProjectionMatrix(); gLabels.visible = true; setSeg(); buildStatic(); framePlan(); attachHelper();
  }
  function framePlan() {
    const b = plan.b, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, s = Math.max(b.x1 - b.x0, b.z1 - b.z0) * clamp(1 / (cam.aspect || 1), 1, 1.9) * (isMob() ? 1.1 : 1);
    ctl.target.set(cx, 0, cz); cam.position.set(cx, s * 1.05 + 2, cz + s * .8 + 1); ctl.update(); need = true;
  }
  function lookStart(e) {
    if (e.target !== cv) return;
    if (!matchMedia('(pointer:coarse)').matches && e.pointerType === 'mouse' && !document.pointerLockElement) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (er) { } }
    look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function lookMove(e) {
    if (document.pointerLockElement === cv) { yaw -= e.movementX * .0025; pitch = clamp(pitch - e.movementY * .0025, -1.35, 1.35); return; }
    if (!look || e.pointerId !== look.id) return;
    yaw -= (e.clientX - look.x) * .005; pitch = clamp(pitch - (e.clientY - look.y) * .005, -1.35, 1.35); look.x = e.clientX; look.y = e.clientY;
  }
  function lookEnd(e) { if (look && (!e || e.pointerId === look.id)) look = null; }
  function collide(p) {
    const rad = .22;
    for (let k = 0; k < 2; k++) {
      for (const c of COL.concat(DOORS.filter(D => !D.open && D.pv.length).map(D => D.rect))) {
        const qx = clamp(p.x, c[0], c[2]), qz = clamp(p.z, c[1], c[3]), dx = p.x - qx, dz = p.z - qz, dd = dx * dx + dz * dz;
        if (dd >= rad * rad) continue;
        if (dd < 1e-8) { const l = p.x - c[0], rr = c[2] - p.x, t = p.z - c[1], b = c[3] - p.z, m = Math.min(l, rr, t, b); if (m === l) p.x = c[0] - rad; else if (m === rr) p.x = c[2] + rad; else if (m === t) p.z = c[1] - rad; else p.z = c[3] + rad; }
        else { const dl = Math.sqrt(dd); p.x = qx + dx / dl * rad; p.z = qz + dz / dl * rad; }
      }
      for (const it of st.items) {
        const d = YV.byId[it.id]; if (!d) continue; const fl = d.fl || ''; if (fl.includes('f') || fl.includes('c') || (it.y || 0) > 1.0) continue;
        const dm = dims(it); if (dm.h < .3) continue;
        const c = Math.cos(it.r || 0), s = Math.sin(it.r || 0), dx = p.x - it.x, dz = p.z - it.z;
        let lx = dx * c - dz * s, lz = dx * s + dz * c; const hw = dm.w / 2, hd = dm.d / 2;
        const qx = clamp(lx, -hw, hw), qz = clamp(lz, -hd, hd); let ex = lx - qx, ez = lz - qz; const dd = ex * ex + ez * ez;
        if (dd >= rad * rad) continue;
        if (dd < 1e-8) { const m = Math.min(hw - Math.abs(lx), hd - Math.abs(lz)); if (m === hw - Math.abs(lx)) lx = Math.sign(lx || 1) * (hw + rad); else lz = Math.sign(lz || 1) * (hd + rad); }
        else { const dl = Math.sqrt(dd); lx = qx + ex / dl * rad; lz = qz + ez / dl * rad; }
        p.x = it.x + lx * c + lz * s; p.z = it.z - lx * s + lz * c;
      }
    }
  }
  function stepWalk(dt) {
    let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
    let s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
    if (keys.arrowleft || keys.q) yaw += dt * 1.8; if (keys.arrowright) yaw -= dt * 1.8;
    const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
    const sp = keys.shift ? 3.6 : 1.8;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const tx = (fx * f + rx * s) * sp, tz = (fz * f + rz * s) * sp, k = 1 - Math.exp(-dt * 9);
    vel.x += (tx - vel.x) * k; vel.z += (tz - vel.z) * k;
    const p = { x: cam.position.x + vel.x * dt, z: cam.position.z + vel.z * dt };
    collide(p); const b = plan.b; p.x = clamp(p.x, b.x0 - .5, b.x1 + .5); p.z = clamp(p.z, b.z0 - .5, b.z1 + .5);
    const bob = Math.hypot(vel.x, vel.z) > .2 ? Math.sin(performance.now() / 160) * .012 : 0;
    cam.position.set(p.x, EYE + bob, p.z); cam.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  function bindJoy() {
    const J = $('#joy'), K = $('#knob'); let jid = null, cx = 0, cy = 0;
    J.addEventListener('pointerdown', e => { jid = e.pointerId; const r = J.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; J.setPointerCapture(e.pointerId); mv(e); e.stopPropagation(); });
    const mv = e => { if (e.pointerId !== jid) return; let dx = (e.clientX - cx) / 55, dy = (e.clientY - cy) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; K.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; };
    J.addEventListener('pointermove', mv);
    const end = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; K.style.transform = ''; };
    J.addEventListener('pointerup', end); J.addEventListener('pointercancel', end);
  }

  // ---------- Dongu ----------
  function loop() {
    requestAnimationFrame(loop);
    if ($('#ed').hidden) return;
    const dt = Math.min(.05, clock.getDelta()); animDoors(dt);
    if (mode === 'walk') { stepWalk(dt); need = true; } else if (ctl.update()) need = true;
    if (need) { R.render(scene, cam); need = false; }
    pumpThumbs();
  }

  // ---------- Kucuk resimler (kodla cizilen esyalar icin) ----------
  const thumbs = new Map(), tq = [];
  let trt = null, tscene = null, tcam = null;
  function thumbSrc(d) { if (d.glb) return 'thumbs/' + d.glb + '.webp'; if (thumbs.has(d.id)) return thumbs.get(d.id); if (!tq.includes(d.id)) tq.push(d.id); return ''; }
  function pumpThumbs() {
    if (!tq.length || !R) return;
    if (!trt) { trt = new THREE.WebGLRenderTarget(160, 160); tscene = new THREE.Scene(); tscene.add(new THREE.HemisphereLight('#fff', '#9a948c', .9)); const dl = new THREE.DirectionalLight('#fff', .6); dl.position.set(2, 4, 3); tscene.add(dl); tcam = new THREE.PerspectiveCamera(30, 1, .01, 50); }
    for (let n = 0; n < 3 && tq.length; n++) {
      const id = tq.shift(), d = YV.byId[id]; if (!d) continue;
      const g = buildItem({ uid: 't', id, x: 0, z: 0, r: 0, y: 0 }); tscene.add(g);
      const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V3()), s = b.getSize(V3()), m = Math.max(s.x, s.y, s.z);
      tcam.position.set(c.x + m * 1.25, c.y + m * .9, c.z + m * 1.9); tcam.lookAt(c);
      const bg = scene.background; R.setRenderTarget(trt); R.setClearColor(0xf1ece4, 1); R.clear(); R.render(tscene, tcam);
      const px = new Uint8Array(160 * 160 * 4); R.readRenderTargetPixels(trt, 0, 0, 160, 160, px); R.setRenderTarget(null); R.setClearColor(0x000000, 1);
      const c2 = document.createElement('canvas'); c2.width = c2.height = 160; const x = c2.getContext('2d'), im = x.createImageData(160, 160);
      for (let y = 0; y < 160; y++) im.data.set(px.subarray((159 - y) * 640, (160 - y) * 640), y * 640);
      x.putImageData(im, 0, 0); const url = c2.toDataURL('image/jpeg', .85); thumbs.set(id, url); tscene.remove(g);
      document.querySelectorAll(`img[data-th="${id}"]`).forEach(i => i.src = url);
      need = true;
    }
  }

  // ---------- Ornek dosama ----------
  const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' }, ADJ = { N: ['W', 'E'], S: ['W', 'E'], W: ['N', 'S'], E: ['N', 'S'] };
  function runs(rid, allowWin) {
    const out = { N: [], S: [], W: [], E: [] };
    for (const e of EDGES.filter(e => e.r.id === rid)) for (const p of e.pieces) {
      if (p.f && !(allowWin && p.f.k === 'win')) continue; if ((e.r.t === 'balkon' || e.r.t === 'teras') && p.ext) continue;
      const L = out[e.side], last = L[L.length - 1]; if (last && Math.abs(last[1] - p.s) < .01) last[1] = p.t; else L.push([p.s, p.t]);
    }
    return out;
  }
  function bestRun(rid, need, sides = ['N', 'S', 'W', 'E']) {
    for (const allow of [false, true]) { let best = null; const R = runs(rid, allow); for (const s of sides) for (const [a, b] of R[s]) { const L = b - a - 2 * T; if (L >= need && (!best || L > best.L)) best = { side: s, a, b, L }; } if (best) { best.win = allow; return best; } }
    return null;
  }
  function put1(id, r, run, du = 0, extra = {}) {
    const d = YV.byId[id]; if (!d) return null;
    const it = Object.assign({ uid: newUid(), id, x: 0, z: 0, r: 0, y: d.y || 0 }, extra);
    if (run) placeSide(it, r, run.side, (run.a + run.b) / 2 + du); else { it.x = r.x + r.w / 2; it.z = r.z + r.d / 2; }
    st.items.push(it); return it;
  }
  function diningSet(x, z, rot, tid, cid, n) {
    const td = YV.byId[tid], c = Math.cos(rot), s = Math.sin(rot);
    st.items.push({ uid: newUid(), id: tid, x, z, r: rot, y: 0 });
    const per = n / 2, sp = td.w / per;
    for (const sd of [-1, 1]) for (let i = 0; i < per; i++) { const lx = -td.w / 2 + sp * (i + .5), lz = sd * (td.d / 2 + .25); st.items.push({ uid: newUid(), id: cid, x: x + lx * c + lz * s, z: z - lx * s + lz * c, r: rot + (sd > 0 ? PI : 0), y: 0 }); }
  }
  const inward = (it, side, v) => { if (side === 'N') it.z += v; if (side === 'S') it.z -= v; if (side === 'W') it.x += v; if (side === 'E') it.x -= v; };
  function furnishRoom(r) {
    st.items = st.items.filter(it => roomAt(it.x, it.z) !== r);
    const A = r.w * r.d;
    if (r.t === 'salon') {
      const big = A > 19 && bestRun(r.id, 2.9);
      const sofaId = big ? 'm_sofa_03' : 'm_sofa_02', sw = big ? 2.75 : 1.85, run = bestRun(r.id, sw);
      const sofa = put1(sofaId, r, run);
      if (run) {
        const opp = bestRun(r.id, 1.9, [OPP[run.side]]) || bestRun(r.id, 1.4, [OPP[run.side]]);
        if (opp) { put1('m_modern_wooden_cabinet', r, opp, 0, { s: .8 }); put1('tv55', r, opp, 0, { y: .55 }); }
        const mid = { x: r.x + r.w / 2, z: r.z + r.d / 2 }, rug = put1('hali2', r, null); rug.r = sofa.r;
        const sv = sofa ? (run.side === 'N' || run.side === 'S' ? 'z' : 'x') : 'z';
        rug.x = sv === 'z' ? sofa.x : (sofa.x + mid.x) / 2; rug.z = sv === 'z' ? (sofa.z + mid.z) / 2 + (run.side === 'N' ? .4 : run.side === 'S' ? -.4 : 0) : sofa.z;
        if (sv === 'x') rug.x += run.side === 'W' ? .4 : -.4;
        const ct = put1('m_modern_coffee_table_01', r, null); ct.x = rug.x; ct.z = rug.z; ct.r = sofa.r;
        if (big) { rug.x += 0; }
        const sd = put1('m_side_table_01', r, run, -(sw / 2 + .4)); const lp = put1('m_industrial_pipe_lamp', r, run, -(sw / 2 + .4)); inward(lp, run.side, .05); lp.y = .56;
        const adj = bestRun(r.id, .9, ADJ[run.side]); if (adj) { const ch = put1('m_modern_arm_chair_01', r, adj, (adj.b - adj.a) / 2 - .8 - T); inward(ch, adj.side, .2); }
      }
      const pl = put1('m_potted_plant_02', r, null); pl.x = r.x + .5; pl.z = r.z + .5;
      if (A > 24) { const far = (r.w > r.d); const x = far ? (sofa && sofa.x < r.x + r.w / 2 ? r.x + r.w - 1.3 : r.x + 1.3) : r.x + r.w / 2, z = far ? r.z + r.d / 2 : (sofa && sofa.z < r.z + r.d / 2 ? r.z + r.d - 1.4 : r.z + 1.4); diningSet(x, z, far ? PI / 2 : 0, 'masaMermer', 'm_dining_chair_02', 6); }
      const tbl = put1('tablo3', r, bestRun(r.id, 1.6)); if (tbl) tbl.y = 1.35;
    } else if (r.t === 'yatak') {
      const kid = /Çocuk/.test(r.n), work = /Çalışma/.test(r.n);
      if (work) {
        const run = bestRun(r.id, 1.3); put1('calisma', r, run); const ch = put1('m_modern_arm_chair_01', r, null);
        if (run) { placeSide(ch, r, run.side, (run.a + run.b) / 2); inward(ch, run.side, .7); ch.r += PI; }
        const a2 = bestRun(r.id, 1.0, run ? [OPP[run.side]] : undefined); put1('m_wooden_display_shelves_01', r, a2);
        put1('hali2', r, null);
      } else {
        const bw = kid ? .96 : 1.66, run = bestRun(r.id, bw + (kid ? .5 : 1.1));
        const bed = put1(kid ? 'yatak90' : 'yatak160', r, run, kid ? -(run ? run.L / 2 - .6 : 0) : 0);
        if (run) {
          if (!kid) { put1('m_painted_wooden_nightstand', r, run, -(bw / 2 + .3)); put1('m_painted_wooden_nightstand', r, run, bw / 2 + .3); }
          else put1('m_ClassicNightstand_01', r, run, -(run.L / 2 - .6) + .8);
          const rug = put1(kid ? 'haliYuv' : 'hali', r, null); placeSide(rug, r, run.side, bed.x * (run.side === 'N' || run.side === 'S' ? 1 : 0) + bed.z * (run.side === 'W' || run.side === 'E' ? 1 : 0)); inward(rug, run.side, kid ? 1.4 : 1.1); rug.r = bed.r; rug.y = 0;
          if (kid) { const rr = rug; rr.x = r.x + r.w / 2; rr.z = r.z + r.d / 2; }
          const ad = bestRun(r.id, 1.5, ADJ[run.side]) || bestRun(r.id, 1.0, ADJ[run.side]);
          if (ad) put1(ad.L >= 2.2 && !kid ? 'gardiropS' : ad.L >= 1.5 ? 'gardirop3' : 'gardirop2', r, ad);
          const op = bestRun(r.id, 1.0, [OPP[run.side]]);
          if (op) put1(kid ? 'calisma' : 'sifonyer', r, op);
        }
        const lt = put1('m_modern_ceiling_lamp_01', r, null); fixY(lt); if (!kid) { lt.x = bed.x; lt.z = bed.z; inward(lt, run ? run.side : 'N', 0); }
      }
    } else if (r.t === 'mutfak') {
      const k = installKitchen(r), run = k && k.run, L = k ? k.L : 2;
      if (A > 8 && run) { const t = { x: 0, z: 0, r: 0, id: 'masa4' }; placeSide(t, r, run.side, (run.a + run.b) / 2); inward(t, run.side, 1.55); diningSet(t.x, t.z, run.side === 'N' || run.side === 'S' ? 0 : PI / 2, 'masa4', 'm_painted_wooden_chair_01', 2); }
      const cl = put1('m_tea_set_01', r, null); if (run) { placeSide(cl, r, run.side, (run.a + run.b) / 2 - L / 2 + .5); fixY(cl); }
    } else if (r.t === 'banyo') {
      installBath(r);
    } else if (r.t === 'antre' || r.t === 'koridor') {
      const run = bestRun(r.id, .9); if (run) { put1(r.t === 'antre' ? 'ayakkabilik' : 'm_ClassicConsole_01', r, run); if (r.t === 'antre') { const m = put1('m_ornate_mirror_01', r, run); m.y = 1.15; } }
      const yl = put1(r.t === 'koridor' ? 'yolluk' : 'paspas', r, null); yl.r = r.w > r.d ? PI / 2 : 0;
    } else if (['balkon', 'bahce', 'teras'].includes(r.t) || r.t === 'kisbahce') {
      put1('m_outdoor_table_chair_set_01', r, null);
      const run = bestRun(r.id, .9); if (run) put1('m_planter_box_01', r, run, run.L / 2 - .6);
    } else if (r.t === 'kiler') { const run = bestRun(r.id, 1.0); put1('m_steel_frame_shelves_02', r, run); }
    for (const it of st.items) if (roomAt(it.x, it.z) === r || !roomAt(it.x, it.z)) { const d = YV.byId[it.id]; if (d && (d.fl || '').includes('c')) fixY(it); }
  }
  // daireler hazir mutfak dolabi ve banyo takimiyla gelir
  function installKitchen(r) {
    const run = bestRun(r.id, 1.8);
    if (!run) { const s = bestRun(r.id, .95); if (s) put1('eviyeKlasik', r, s, 0, { w: Math.min(1.2, s.L - .05) }); return null; }
    const L = Math.min(run.L - .05, 3.9);
    if (L >= 2.4) {
      put1('mutfakSet', r, run, -.38, { w: L - .76 }); put1('buzdolabi', r, run, L / 2 - .38);
      if (!run.win) put1('ustDolap', r, run, -.38, { w: L - .76 });
    } else { put1('eviyeKlasik', r, run, -(L / 2 - .5)); put1('ocakGaz', r, run, -L / 2 + 1.45); }
    return { run, L };
  }
  function installBath(r) {
    const A = r.w * r.d, run = bestRun(r.id, 1.0); if (!run) return;
    put1('lavabo', r, run, -(run.L / 2 - .5)); put1('aynaIsikli', r, run, -(run.L / 2 - .5));
    let wcDone = false; if (run.L > 1.7) { put1('klozet', r, run, run.L / 2 - .35); wcDone = true; }
    const op = bestRun(r.id, 1.7, [OPP[run.side]]);
    if (op) put1('kuvet', r, op); else { const o2 = bestRun(r.id, .9, [OPP[run.side], ...ADJ[run.side]]); if (o2) put1('dus', r, o2, -(o2.L / 2 - .45)); }
    if (!wcDone) { const w2 = bestRun(r.id, .6, ADJ[run.side]); if (w2) put1('klozet', r, w2, w2.L / 2 - .35); }
    const ad = bestRun(r.id, .65, ADJ[run.side]); if (ad && A > 4.5) put1('camasir', r, ad, -(ad.L / 2 - .32));
    const hv = bestRun(r.id, .5, ADJ[run.side]); if (hv && A > 5) put1('havlupan', r, hv, 0);
  }
  function installFixtures(onlyEmpty) {
    for (const r of plan.rooms) {
      if ((r.t !== 'mutfak' && r.t !== 'banyo') || r.g) continue;
      if (onlyEmpty && st.items.some(it => roomAt(it.x, it.z) === r)) continue;
      if (r.t === 'mutfak') installKitchen(r); else installBath(r);
    }
    st.v = 2;
  }
  function preloadThen(fn) {
    const ids = [...new Set(st.items.map(i => YV.byId[i.id]?.glb).filter(Boolean))];
    Promise.allSettled(ids.map(loadModel)).then(fn);
  }
  function furnish(which) {
    const rooms = which === 'all' ? plan.rooms : plan.rooms.filter(r => r.id === which);
    const need = new Set(['sofa_03', 'dining_chair_02', 'painted_wooden_chair_01', 'side_table_01', 'industrial_pipe_lamp', 'sofa_02', 'modern_wooden_cabinet', 'modern_coffee_table_01', 'modern_arm_chair_01', 'potted_plant_02', 'painted_wooden_nightstand', 'ClassicNightstand_01', 'modern_ceiling_lamp_01', 'tea_set_01', 'ClassicConsole_01', 'ornate_mirror_01', 'outdoor_table_chair_set_01', 'planter_box_01', 'steel_frame_shelves_02', 'wooden_display_shelves_01']);
    toast('Eşyalar yükleniyor…');
    Promise.allSettled([...need].map(loadModel)).then(() => { rooms.forEach(furnishRoom); refreshItems(); commit(); renderPanel(); toast('Örnek döşeme hazır. Her şeyi taşıyıp değiştirebilirsin.'); });
  }

  // ---------- Arayuz ----------
  let tab = 'esya', cat = 'salon', q = '';
  const I = {
    rotL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 4v6h6"/><path d="M5 15a8 8 0 1 0 2-8.5L4 10"/></svg>',
    rotR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 4v6h-6"/><path d="M19 15a8 8 0 1 1-2-8.5L20 10"/></svg>',
    dup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    wall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 3v18M8 8h12v8H8z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    near: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 4v14M6 12l6 6 6-6"/></svg>',
    far: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 20V6M6 12l6-6 6 6"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12l5 5 9-10"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
  };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }
  function setTab(t) { tab = t; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); renderPanel(); }
  function updDot() { $('#selDot').hidden = !selItem; }
  function sw(act, list, cur, custom = true) {
    const c = (cur || '').toLowerCase(), nm = (list.find(l => l[1].toLowerCase() === c) || [cur])[0];
    return `<div class="sw">${list.map(([n, v]) => `<button data-a="${act}" data-v="${v}" title="${esc(n)}" aria-label="${esc(n)}" style="background:${v}" class="${v.toLowerCase() === c ? 'on' : ''}"></button>`).join('')}${custom ? `<label class="cc" title="Özel renk">${I.plus}<input type="color" data-i="${act}" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#ffffff'}" aria-label="Özel renk"></label>` : ''}</div><div class="swn">${esc(nm)}</div>`;
  }
  const chips = (act, list, cur, img) => `<div class="chips">${list.map(([v, n]) => `<button data-a="${act}" data-v="${v}" class="${v === cur ? 'on' : ''}">${img ? `<img alt="" src="${img(v)}">` : ''}${esc(n)}</button>`).join('')}</div>`;
  const texURL = (k, id) => { try { return texOf(k, id).image.toDataURL('image/jpeg', .6); } catch (e) { return ''; } };
  const TU = {};
  const tUrl = (k, id) => TU[k + id] || (TU[k + id] = texURL(k, id));

  function renderPanel() {
    updDot(); const P = $('#pbody'); if (!st) return;
    if (tab === 'esya') {
      const items = YV.ITEMS.filter(d => q ? d.n.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')) : d.c === cat);
      P.innerHTML = `<input class="srch" id="srch" type="search" placeholder="Eşya ara: koltuk, avize, musluk…" value="${esc(q)}" data-i="q" autocomplete="off">
        <p class="note" style="margin:-2px 0 10px">Dokun: önüne eklenir · Basılı tut ve sürükle: istediğin yere bırak</p>${q ? '' : `<div class="catbar">${YV.CATS.map(([k, n]) => `<button data-a="cat" data-v="${k}" class="${k === cat ? 'on' : ''}">${n}</button>`).join('')}</div>`}
        <div class="grid">${items.map(d => `<button class="it" data-a="add" data-v="${d.id}" title="${esc(d.n)}"><span class="th"><img data-th="${d.id}" alt="" draggable="false" loading="lazy" src="${thumbSrc(d)}"></span><b>${esc(d.n)}</b><small>${d.glb ? 'Gerçek model · ' : ''}${Math.round(d.w * 100)}×${Math.round(d.d * 100)} cm</small></button>`).join('') || '<p class="note">Sonuç yok.</p>'}</div>
        <p class="note" style="margin-top:14px">Gerçek modeller Poly Haven'dan (CC0, ücretsiz lisans).</p>`;
      return;
    }
    if (tab === 'sec') {
      const it = selIt(); if (!it) { P.innerHTML = `<p class="ph">Seçili eşya yok</p><p class="sub">3D görünümde bir eşyaya dokunun. Sürükleyerek taşıyabilir, çift tıklayarak çevirebilirsiniz.</p>`; return; }
      const d = YV.byId[it.id], dm = dims(it), o = optsOf(it, d), r = roomAt(it.x, it.z);
      let h = `<p class="ph">${esc(d.n)}</p><p class="sub">${r ? esc(r.n) + ' · ' : ''}${Math.round(dm.w * 100)} × ${Math.round(dm.d * 100)} × ${Math.round(dm.h * 100)} cm${d.glb ? ' · Gerçek 3D model' : ''}</p>
      <div class="row" style="margin-bottom:16px"><button class="btn" data-a="rot" data-v="-15">${I.rotL}15°</button><button class="btn" data-a="rot" data-v="15">${I.rotR}15°</button><button class="btn" data-a="rot" data-v="90">90°</button><button class="btn" data-a="snap">${I.wall}Duvara yasla</button><button class="btn" data-a="dup">${I.dup}Kopyala</button><button class="btn warn" data-a="del">${I.del}Sil</button></div>`;
      d.s.forEach((s, i) => { const cur = (it.c && it.c[i]) || s[2]; h += `<div class="sec"><h3>${esc(s[0])}</h3>${sw('ic:' + i, YV.PAL[s[1]] || YV.PAL.col, cur)}</div>`; });
      if (d.o) h += `<div class="sec"><h3>Seçenekler</h3><div class="sel">${Object.entries(d.o).map(([k, vs]) => `<label>${esc(k)}<select data-i="io:${esc(k)}">${vs.map(v => `<option ${v === o[k] ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`).join('')}</div></div>`;
      if (d.glb) h += `<div class="sec"><h3>Boyut <small>%${Math.round((it.s || 1) * 100)}</small></h3><input type="range" min="0.5" max="1.6" step="0.05" value="${it.s || 1}" data-i="isc" aria-label="Boyut ölçeği"></div>`;
      else h += `<div class="sec"><h3>Ölçüler <small>cm</small></h3><div class="num"><label>Genişlik<input type="number" inputmode="numeric" data-i="iw" value="${Math.round(dm.w * 100)}" min="10" max="600"></label><label>Derinlik<input type="number" inputmode="numeric" data-i="id" value="${Math.round(dm.d * 100)}" min="2" max="400"></label><label>Yükseklik<input type="number" inputmode="numeric" data-i="ih" value="${Math.round(dm.h * 100)}" min="1" max="270"></label></div></div>`;
      if (!(d.fl || '').includes('c')) h += `<div class="sec"><h3>Yerden yükseklik <small>${Math.round((it.y || 0) * 100)} cm</small></h3><input type="range" min="0" max="2.4" step="0.01" value="${it.y || 0}" data-i="iy" aria-label="Yerden yükseklik"></div>`;
      P.innerHTML = h; return;
    }
    if (tab === 'oda') {
      if (!selRoom) { P.innerHTML = `<p class="ph">Oda seçin</p><p class="sub">3D görünümde bir zemine ya da duvara dokunun veya listeden seçin.</p><div class="list">${plan.rooms.map(r => `<button data-a="room" data-v="${r.id}">${esc(r.n)}<span>${(r.w * r.d).toFixed(1).replace('.', ',')} m²</span></button>`).join('')}</div>`; return; }
      const r = plan.rooms.find(r => r.id === selRoom), rs = st.rooms[r.id], wl = selWall && wallTarget === 'wall' ? wallOf(r, selWall.split(':')[1]) : { col: rs.wall, fin: rs.fin };
      const sideN = { N: 'kuzey', S: 'güney', W: 'batı', E: 'doğu' };
      let h = `<p class="ph">${esc(r.n)}</p><p class="sub">${(r.w * r.d).toFixed(1).replace('.', ',')} m² · ${r.w.toFixed(1).replace('.', ',')} × ${r.d.toFixed(1).replace('.', ',')} m <button class="btn" style="min-height:32px;padding:0 10px;margin-left:6px" data-a="room" data-v="">Diğer odalar</button></p>`;
      if (selWall) h += `<div class="sec"><h3>Boyanacak yer</h3>${chips('tgt', [['wall', 'Sadece bu duvar (' + sideN[selWall.split(':')[1]] + ')'], ['room', 'Odanın tüm duvarları']], wallTarget)}${st.walls[selWall] ? '<button class="btn" style="margin-top:8px" data-a="rmwall">Vurgu duvarını kaldır</button>' : ''}</div>`;
      else h += `<p class="note" style="margin-top:-6px;margin-bottom:12px">Tek bir duvara farklı renk vermek için 3D görünümde o duvara dokunun.</p>`;
      h += `<div class="sec"><h3>Duvar boyası</h3>${sw('wc', PAINTS, wl.col)}</div>
      <div class="sec"><h3>Duvar kaplaması</h3>${chips('wf', FINS.map(f => [f[0], f[1]]), wl.fin, v => v === 'boya' ? 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><rect width="28" height="28" fill="${wl.col}"/></svg>`) : tUrl('w', v))}</div>
      <div class="sec"><h3>Zemin</h3>${chips('fl', FLOORS.map(f => [f[0], f[1]]), rs.floor, v => tUrl('f', v))}</div>
      <div class="sec"><h3>Tavan rengi</h3>${sw('ce', [['Beyaz', '#fbfaf7'], ['Kırık beyaz', '#efe9df'], ['Gri', '#c9c6bf'], ['Açık mavi', '#dfe9f0'], ['Antrasit', '#43474d'], ['Ahşap', '#a8774a']], rs.ceil)}</div>
      <div class="sec"><h3>Tavan aydınlatması</h3>${chips('lt', FIXT, rs.lt.type)}</div>`;
      if (rs.lt.type !== 'yok') h += `<div class="sec"><h3>Işık rengi</h3>${chips('lc', TEMPS.map(t => [t[0], t[1]]), rs.lt.temp)}${rs.lt.temp === 'renk' ? `<div style="margin-top:8px">${sw('lcc', [['Pembe', '#ffb8d0'], ['Mor', '#c9a8ff'], ['Mavi', '#a8c8ff'], ['Yeşil', '#b8ffc9'], ['Turuncu', '#ffb87a'], ['Kırmızı', '#ff8a7a']], rs.lt.col)}</div>` : ''}</div>
      <div class="sec"><h3>Parlaklık <small>%${rs.lt.br}</small></h3><input type="range" min="10" max="150" step="5" value="${rs.lt.br}" data-i="br" aria-label="Parlaklık"><div class="row" style="margin-top:8px"><button class="btn ${rs.lt.on ? 'dk' : ''}" data-a="lon">${rs.lt.on ? 'Işık açık' : 'Işık kapalı'}</button>${st.day ? '<span class="note">Işıkların etkisini görmek için gece moduna geçin.</span>' : ''}</div></div>`;
      h += `<div class="sec"><h3>Hızlı işlemler</h3><div class="row"><button class="btn pri" data-a="furnish" data-v="${r.id}">Bu odayı örnek döşe</button><button class="btn warn" data-a="clearRoom" data-v="${r.id}">Odadaki eşyaları kaldır</button></div><p class="note" style="margin-top:6px">Örnek döşeme odadaki mevcut eşyaların yerine geçer. Geri al ile dönebilirsiniz.</p></div>`;
      P.innerHTML = h; return;
    }
    // ev
    const cnt = {}; st.items.forEach(it => { const d = YV.byId[it.id]; if (d) cnt[d.n] = (cnt[d.n] || 0) + 1; });
    P.innerHTML = `<p class="ph">${esc(aptName(apt))} · ${esc(plan.k)}</p><p class="sub">${esc(apt.kat)} · ${esc(plan.n)} · yaklaşık ${Math.round(plan.area)} m² net · ${plan.rooms.length} alan</p>
      <div class="sec"><h3>Görünüm</h3><div class="row"><button class="btn ${st.day ? 'dk' : ''}" data-a="day" data-v="1">Gündüz</button><button class="btn ${!st.day ? 'dk' : ''}" data-a="day" data-v="0">Gece</button><button class="btn" data-a="allL" data-v="1">Tüm ışıkları aç</button><button class="btn" data-a="allL" data-v="0">Tümünü kapat</button></div></div>
      <div class="sec"><h3>Dış cephe rengi</h3>${sw('fac', FACC, st.facade || '#e8e1d4')}</div>
      ${apt.custom ? `<div class="sec"><h3>Çatı</h3>${apt.fi === (apt.nfl || 1) - 1 ? chips('roof', ROOFS, st.roof || 'kirma') + '<div style="margin-top:8px">' + sw('rfc', ROOFC, st.roofCol || '#9c4a33', false) + '</div><p class="note" style="margin-top:6px">Çatıyı görmek için üstteki <b>duvar yüksekliği</b> düğmesiyle duvarları tam boy yapın.</p>' : '<p class="note">Çatı en üst katta ayarlanır.</p>'}</div>
      <div class="sec"><h3>Garaj kapısı rengi</h3>${sw('gd', [['Antrasit', '#3b3f45'], ['Beyaz', '#efefef'], ['Ahşap', '#8a6240'], ['Siyah', '#1f1f1f'], ['Gri', '#8a8d90']], st.door.garage || '#3b3f45', false)}</div>` : ''}
      <div class="sec"><h3>İç kapı modeli</h3>${chips('dst', DOORST, st.door.style)}</div>
      <div class="sec"><h3>İç kapı rengi</h3>${sw('dc', DOORC, st.door.col)}</div>
      <div class="sec"><h3>Kapı kolu</h3>${sw('dh', YV.PAL.met, st.door.handle)}</div>
      <div class="sec"><h3>Çelik kapı (giriş) rengi</h3>${sw('dm', [['Ceviz', '#5b4636'], ['Antrasit', '#3b3f45'], ['Siyah', '#1f1f1f'], ['Beyaz', '#efefef'], ['Bordo', '#5a2330'], ['Lacivert', '#24324d'], ['Yeşil', '#2f4f3e']], st.door.main)}</div>
      <div class="sec"><h3>Pencere doğraması</h3>${sw('dw', WINC, st.door.win)}</div>
      <div class="sec"><h3>Süpürgelik</h3>${sw('db', DOORC, st.door.base)}</div>
      <div class="sec"><h3>Hızlı işlemler</h3><div class="row"><button class="btn pri" data-a="furnish" data-v="all">Tüm daireyi örnek döşe</button><button class="btn warn" data-a="clearAll">Tüm eşyaları kaldır</button><button class="btn warn" data-a="reset">Daireyi sıfırla</button></div></div>
      <div class="sec"><h3>Paylaş</h3><p class="note">Tasarım bu telefonda otomatik kaydedilir. Arkadaşına ya da eşine göstermek için link gönder: linke dokunan kendi telefonunda aynı evi açar.</p><div class="row" style="margin-top:8px"><button class="btn pri" data-a="shareL">🔗 Paylaşım linki gönder</button></div><div class="row" style="margin-top:8px">${apt.custom ? '' : '<button class="btn" data-a="share">Kod olarak al</button><button class="btn" data-a="import">Kod yükle</button>'}</div></div>
      <div class="sec"><h3>Eşya listesi <small>${st.items.length} parça</small></h3>${st.items.length ? `<table class="shop">${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<tr><td>${esc(n)}</td><td>${c} adet</td></tr>`).join('')}</table>` : '<p class="note">Henüz eşya yok.</p>'}</div>
      <p class="note">Gerçek 3D modeller: Poly Haven (polyhaven.com), CC0 lisanslı.</p>`;
  }
  function renderSel() {
    const b = $('#selbar'), it = selIt();
    if (!it) {
      const r = roomBar && selRoom && plan.rooms.find(r => r.id === selRoom);
      if (!r) { b.hidden = true; return; }
      b.innerHTML = `<span class="nm">${esc(r.n)}${selWall ? ' · duvar' : ''}</span><button class="w" data-a="paint">${I.wall}${selWall ? 'Duvarı boya' : 'Boya / zemin / ışık'}</button><button data-a="desel" aria-label="Kapat">${I.ok}</button>`;
      b.hidden = false; return;
    }
    const d = YV.byId[it.id], w = mode === 'walk';
    b.innerHTML = `<span class="nm">${esc(d.n)}</span><button data-a="rot" data-v="-45" aria-label="Sola çevir">${I.rotL}</button><button data-a="rot" data-v="45" aria-label="Sağa çevir">${I.rotR}</button>${w ? `<button data-a="dist" data-v="-1" aria-label="Yaklaştır" title="Yaklaştır">${I.near}</button><button data-a="dist" data-v="1" aria-label="Uzaklaştır" title="Uzaklaştır">${I.far}</button>` : `<button data-a="dup" aria-label="Kopyala">${I.dup}</button>`}<button data-a="opt" aria-label="Ayarlar">${I.gear}</button><button class="del" data-a="del" aria-label="Sil">${I.del}</button>${w ? `<button data-a="desel" aria-label="Bitti" title="Bitti">${I.ok}</button>` : ''}`;
    b.hidden = false;
  }
  function roomSet(fn) { const rs = st.rooms[selRoom]; fn(rs); }
  function act(a, v) {
    const [A, P2] = a.split(':');
    switch (A) {
      case 'cat': cat = v; renderPanel(); return;
      case 'add': addItem(v); return;
      case 'rot': rotSel(+v * PI / 180); return;
      case 'dup': dupSel(); return;
      case 'del': delSel(); return;
      case 'opt': openMenu('sec'); return;
      case 'paint': openMenu('oda'); return;
      case 'dist': distSel(+v); return;
      case 'desel': selItem = null; roomBar = false; selWall = null; attachHelper(); highlight(); renderSel(); updDot(); return;
      case 'snap': { const it = selIt(); if (it) { snapWall(it, it.x, it.z); syncItem(it); commit(); } return; }
      case 'ic': { const it = selIt(); if (!it) return; it.c = it.c || []; it.c[+P2] = v; rebuildItem(it.uid); commit(); renderPanel(); return; }
      case 'room': selRoom = v || null; selWall = null; selItem = null; attachHelper(); highlight(); renderSel(); renderPanel(); return;
      case 'tgt': wallTarget = v; renderPanel(); return;
      case 'rmwall': delete st.walls[selWall]; buildStatic(); commit(); renderPanel(); return;
      case 'wc': case 'wf': {
        const field = A === 'wc' ? 'col' : 'fin';
        if (selWall && wallTarget === 'wall') { st.walls[selWall] = Object.assign({}, st.walls[selWall], { [field]: v }); }
        else { roomSet(rs => rs[A === 'wc' ? 'wall' : 'fin'] = v); Object.keys(st.walls).filter(k => k.startsWith(selRoom + ':')).forEach(k => { delete st.walls[k][field]; if (!Object.keys(st.walls[k]).length) delete st.walls[k]; }); }
        buildStatic(); commit(); renderPanel(); return;
      }
      case 'fl': roomSet(rs => rs.floor = v); break;
      case 'ce': roomSet(rs => rs.ceil = v); break;
      case 'lt': roomSet(rs => rs.lt.type = v); break;
      case 'lc': roomSet(rs => rs.lt.temp = v); break;
      case 'lcc': roomSet(rs => rs.lt.col = v); break;
      case 'lon': roomSet(rs => rs.lt.on = !rs.lt.on); break;
      case 'dst': st.door.style = v; break;
      case 'fac': st.facade = v; break;
      case 'roof': st.roof = v; break;
      case 'rfc': st.roofCol = v; break;
      case 'gd': st.door.garage = v; break;
      case 'dc': st.door.col = v; break;
      case 'dh': st.door.handle = v; break;
      case 'dm': st.door.main = v; break;
      case 'dw': st.door.win = v; break;
      case 'db': st.door.base = v; break;
      case 'day': st.day = v === '1'; buildStatic(); refreshItems(); commit(); renderPanel(); setDayBtn(); return;
      case 'allL': Object.values(st.rooms).forEach(rs => rs.lt.on = v === '1'); break;
      case 'furnish': furnish(v); return;
      case 'clearRoom': { const r = plan.rooms.find(r => r.id === v); st.items = st.items.filter(it => roomAt(it.x, it.z) !== r); selItem = null; refreshItems(); commit(); renderSel(); renderPanel(); return; }
      case 'clearAll': dialog('Tüm eşyalar kaldırılsın mı?', '<p>Dairedeki bütün eşyalar silinecek. Geri al düğmesiyle geri getirebilirsiniz.</p>', [['Vazgeç'], ['Kaldır', 'warn', () => { st.items = []; selItem = null; refreshItems(); commit(); renderSel(); renderPanel(); }]]); return;
      case 'reset': dialog('Daire sıfırlansın mı?', '<p>Boyalar, zeminler, ışıklar ve eşyalar ilk haline döner.</p>', [['Vazgeç'], ['Sıfırla', 'warn', () => { st = defState(plan); selItem = null; installFixtures(false); refreshAll(); commit(); }]]); return;
      case 'shareL': shareLink(apt.id); return;
      case 'share': { const code = 'YUVAM1.' + apt.id + '.' + btoa(unescape(encodeURIComponent(JSON.stringify(st)))); dialog('Paylaşım kodu', `<p class="note">Bu kodu eşinize gönderin. O da kendi telefonunda aynı daireyi açıp Ev sekmesinden “Kod yükle” ile yapıştırsın.</p><textarea id="codeT" readonly>${esc(code)}</textarea>`, [['Kapat'], ['Kopyala', 'pri', () => { navigator.clipboard?.writeText(code).then(() => toast('Kod kopyalandı'), () => toast('Kopyalanamadı, metni elle seçin')); return false; }]]); setTimeout(() => $('#codeT')?.select(), 50); return; }
      case 'import': dialog('Kod yükle', '<p class="note">Paylaşım kodunu buraya yapıştırın.</p><textarea id="codeI" placeholder="YUVAM1.daire-…"></textarea>', [['Vazgeç'], ['Yükle', 'pri', () => {
        const t = $('#codeI').value.trim(), m = t.match(/^YUVAM1\.(daire-\d+)\.(.+)$/s);
        if (!m || !aptById[m[1]]) { toast('Kod geçersiz'); return false; }
        try { const s = JSON.parse(decodeURIComponent(escape(atob(m[2].replace(/\s/g, ''))))); put('yv:' + m[1], s); if (m[1] === apt.id) { st = s; refreshAll(); commit(); } else location.hash = m[1]; toast('Tasarım yüklendi'); } catch (e) { toast('Kod okunamadı'); return false; }
      }]]); return;
    }
    buildStatic(); commit(); renderPanel();
  }
  function inp(k, v, done) {
    const [A, P2] = k.split(':');
    if (A === 'q') { q = v; const pos = $('#srch')?.selectionStart; renderPanel(); const s = $('#srch'); if (s) { s.focus(); try { s.setSelectionRange(pos, pos); } catch (e) { } } return; }
    const it = selIt();
    if (A === 'ic' && it) { it.c = it.c || []; it.c[+P2] = v; rebuildItem(it.uid); if (done) { commit(); renderPanel(); } return; }
    if (A === 'io' && it) { it.o = it.o || {}; it.o[P2] = v; fixY(it); rebuildItem(it.uid); commit(); renderPanel(); return; }
    if ((A === 'iw' || A === 'id' || A === 'ih') && it && done) { const n = clamp(+v / 100, .02, 6); if (!isFinite(n)) return; it[A === 'iw' ? 'w' : A === 'id' ? 'd' : 'h'] = n; const d = YV.byId[it.id]; if ((d.fl || '').includes('w')) { const r = roomAt(it.x, it.z); if (r) snapWall(it, it.x, it.z); } rebuildItem(it.uid); commit(); renderPanel(); return; }
    if (A === 'iy' && it) { it.y = +v; syncItem(it); const h3 = $('#pbody [data-i="iy"]')?.previousElementSibling?.querySelector('small'); if (h3) h3.textContent = Math.round(it.y * 100) + ' cm'; if (done) commit(); return; }
    if (A === 'isc' && it) { it.s = +v; fixY(it); rebuildItem(it.uid); const s = $('#pbody [data-i="isc"]')?.previousElementSibling?.querySelector('small'); if (s) s.textContent = '%' + Math.round(it.s * 100); if (done) commit(); return; }
    if (A === 'br' && selRoom) { st.rooms[selRoom].lt.br = +v; const s = $('#pbody [data-i="br"]')?.previousElementSibling?.querySelector('small'); if (s) s.textContent = '%' + v; buildStatic(); if (done) commit(); return; }
    if (['wc', 'ce', 'lcc', 'dc', 'dh', 'dm', 'dw', 'db'].includes(A)) { if (done) act(A, v); return; }
  }

  function dialog(title, body, btns) {
    const D = $('#dlg'), In = $('#dlgIn');
    In.innerHTML = `<h3>${esc(title)}</h3>${body}<div class="row">${btns.map((b, i) => `<button class="btn ${b[1] || ''}" data-k="${i}">${esc(b[0])}</button>`).join('')}</div>`;
    D.hidden = false;
    In.querySelectorAll('[data-k]').forEach(el => el.onclick = () => { const b = btns[+el.dataset.k]; const r = b[2] ? b[2]() : true; if (r !== false) D.hidden = true; });
    D.onclick = e => { if (e.target === D) D.hidden = true; };
  }

  function setSeg() { $('#mPlan').classList.toggle('on', mode === 'plan'); $('#mWalk').classList.toggle('on', mode === 'walk'); renderSel(); $('#bCut').hidden = mode !== 'plan'; }
  function setDayBtn() { $('#bDay').classList.toggle('on', !st.day); $('#bDay').title = st.day ? 'Geceye geç' : 'Gündüze geç'; }
  function refreshAll() { buildStatic(); refreshItems(); renderPanel(); renderSel(); setDayBtn(); $('#bCut').classList.toggle('on', !st.cut); }

  // ---------- Ana sayfa ----------
  const RC = { salon: '#f6d7c3', mutfak: '#f9e7b5', yatak: '#d8e3f2', banyo: '#cfe9ea', antre: '#ece6dc', koridor: '#ece6dc', kiler: '#e3e0da', balkon: '#dfead2', bahce: '#c8e0ad', teras: '#dfe3d2', kisbahce: '#d3ecd8', garaj: '#dcdcdc', calisma: '#e6dcef', cocuk: '#d6ecf7', yemek: '#f6e2cf', giyinme: '#efe3d6', camasir: '#d9eef0', wc: '#cfe9ea' };
  function miniPlan(p) {
    const b = p.b, pad = .3, W = b.x1 - b.x0 + pad * 2, D = b.z1 - b.z0 + pad * 2;
    return `<svg viewBox="${b.x0 - pad} ${b.z0 - pad} ${W} ${D}" aria-hidden="true">${p.rooms.map(r => `<rect x="${r.x}" y="${r.z}" width="${r.w}" height="${r.d}" fill="${RC[r.t]}" stroke="#1f2b4d" stroke-width=".09"/>`).join('')}
      ${p.doors.map(d => d.ax === 'x' ? `<line x1="${d.x - d.w / 2}" x2="${d.x + d.w / 2}" y1="${d.z}" y2="${d.z}" stroke="${d.k === 'main' ? '#ff6a3d' : '#fff'}" stroke-width=".16"/>` : `<line y1="${d.z - d.w / 2}" y2="${d.z + d.w / 2}" x1="${d.x}" x2="${d.x}" stroke="${d.k === 'main' ? '#ff6a3d' : '#fff'}" stroke-width=".16"/>`).join('')}
      ${p.open.map(o => `<line x1="${o[0]}" y1="${o[1]}" x2="${o[2]}" y2="${o[3]}" stroke="${RC.salon}" stroke-width=".14"/>`).join('')}
      ${p.rooms.filter(r => r.w >= 1.8 && r.d >= 1.3).map(r => `<text x="${r.x + r.w / 2}" y="${r.z + r.d / 2 + .15}" font-size=".42" text-anchor="middle" fill="#1f2b4d" font-family="Plus Jakarta Sans,sans-serif" font-weight="600">${esc(r.n.split(' ')[0])}</text>`).join('')}</svg>`;
  }
  function renderHome() {
    const S = $('#bld'), nf = BUILDING.length, fh = 62, x0 = 120, bw = 290, base = 392;
    let s = `<defs><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a8"/><stop offset="1" stop-color="#ffc56a"/></linearGradient></defs>
      <circle cx="455" cy="70" r="26" fill="#ffd27a" opacity=".9"/><rect x="0" y="${base}" width="520" height="28" fill="#2c3a63"/>
      <g fill="#3d6b4f"><circle cx="64" cy="${base - 46}" r="34"/><circle cx="88" cy="${base - 70}" r="26"/><circle cx="470" cy="${base - 40}" r="30"/></g><g fill="#5a4636"><rect x="70" y="${base - 30}" width="8" height="30"/><rect x="466" y="${base - 20}" width="8" height="20"/></g>`;
    s += `<rect x="${x0 - 8}" y="${base - nf * fh - 22}" width="${bw + 16}" height="16" fill="#c0673f"/><rect x="${x0 + 30}" y="${base - nf * fh - 46}" width="60" height="26" fill="#d9cfbf"/>`;
    BUILDING.forEach((f, i) => {
      const y = base - (i + 1) * fh, saved = f.a.some(a => get('yv:daire-' + a.no)?.items?.length);
      s += `<g class="fl" tabindex="0" role="link" aria-label="${esc(f.k)}" data-f="${i}"><rect x="${x0}" y="${y}" width="${bw}" height="${fh}" fill="${i % 2 ? '#efe7da' : '#e6dccb'}"/>`;
      f.a.forEach((a, j) => {
        const ax = x0 + j * bw / 2, has = get('yv:daire-' + a.no)?.items?.length;
        for (let k = 0; k < 3; k++) { const wx = ax + 16 + k * 44, glow = has || (!i && false); s += `<rect x="${wx}" y="${y + 12}" width="30" height="34" rx="2" fill="${has ? 'url(#gw)' : '#8fb1d4'}" stroke="#fff" stroke-width="3"/>`; }
        if (i > 0) s += `<rect x="${ax + 10}" y="${y + 46}" width="${bw / 2 - 20}" height="9" fill="none" stroke="#1f2b4d" stroke-width="2"/>`;
      });
      s += `<rect class="bandhl" x="${x0 - 3}" y="${y + 1}" width="${bw + 6}" height="${fh - 2}" fill="none" stroke="#ff6a3d" stroke-width="4" opacity="0" rx="4"/>
        <text x="${x0 - 14}" y="${y + fh / 2 + 6}" text-anchor="end" fill="#fff" font-size="16" font-weight="700" font-family="Plus Jakarta Sans,sans-serif">${i ? i + '. kat' : 'Zemin'}</text></g>`;
    });
    s += `<rect x="${x0 + bw / 2 - 22}" y="${base - 48}" width="44" height="48" fill="#5b4636"/><rect x="${x0 + bw / 2 - 40}" y="${base - 54}" width="80" height="8" fill="#1f2b4d"/>`;
    S.innerHTML = s;
    S.querySelectorAll('.fl').forEach(g => { const go = () => document.getElementById('kat-' + g.dataset.f).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); g.onclick = go; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    $('#floors').innerHTML = customSection() + BUILDING.map((f, i) => ({ f, i })).reverse().map(({ f, i }) => `<section class="floor" id="kat-${i}"><h2>${esc(f.k)}<small>${f.a.length} daire</small></h2><div class="apts">${f.a.map(a => {
      const A = aptById['daire-' + a.no], p = getPlan(A), sv = get('yv:' + A.id);
      return `<a class="apt" href="#${A.id}" style="color:inherit;text-decoration:none">${miniPlan(p)}<div><h3><span class="k">${esc(p.k)}</span>Daire ${a.no}</h3><div class="meta">${esc(p.n)} · ~${Math.round(p.area)} m²${a.m ? ' · ayna plan' : ''}</div><div class="tags">${p.f.map(t => `<span>${esc(t)}</span>`).join('')}</div>${sv ? `<div class="saved">Tasarımın kayıtlı · ${sv.items?.length || 0} eşya</div>` : ''}</div></a>`;
    }).join('')}</div></section>`).join('');
  }

  // ---------- Paylasim linki ----------
  const b64u = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const ub64u = t => { t = t.replace(/[^A-Za-z0-9_-]/g, '').replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function zipS(str) {
    const u = new TextEncoder().encode(str);
    if (!window.CompressionStream) return '0' + b64u(u);
    const cs = new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return '1' + b64u(new Uint8Array(await new Response(cs).arrayBuffer()));
  }
  async function unzipS(t) {
    const u = ub64u(t.slice(1)); if (t[0] === '0') return new TextDecoder().decode(u);
    const ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(ds).text();
  }
  function sharePack(id) {
    const a = aptById[id]; if (!a) return null;
    if (apt && st) put(key(), st);
    if (a.custom) {
      const c = CUST.find(c => c.id === a.house); if (!c) return null; const S = {};
      for (const k of Object.keys(aptById).filter(k => aptById[k].house === c.id)) { const v = get('yv:' + k); if (v) S[k.slice(c.id.length)] = v; }
      return { v: 1, t: 'ev', h: c, s: S };
    }
    return { v: 1, t: 'daire', id, s: get('yv:' + id) || null };
  }
  async function shareLink(id) {
    const p = sharePack(id); if (!p) { toast('Paylaşılacak tasarım bulunamadı'); return; }
    let url; try { url = location.origin + location.pathname + '#al=' + await zipS(JSON.stringify(p)); } catch (e) { toast('Link oluşturulamadı'); return; }
    const name = p.t === 'ev' ? (p.h.name || 'Evimiz') : aptName(aptById[id]);
    const copy = () => { navigator.clipboard?.writeText(url).then(() => toast('Link kopyalandı'), () => toast('Kopyalanamadı, metni elle seç')); return false; };
    const opts = [['Kapat'], ['Kopyala', 'pri', copy]];
    if (navigator.share) opts.push(['Gönder (WhatsApp…)', 'pri', () => { navigator.share({ title: 'Yuvam · ' + name, text: name + ' — Yuvam’da tasarladığım ev. Linke dokun, kendi telefonunda aç:', url }).catch(() => { }); return false; }]);
    dialog('Paylaşım linki', '<p class="note">Bu linki WhatsApp’tan ya da mesajla gönder. Linke dokunan kişi evi kendi telefonuna kopyalayıp görür, gezer ve değiştirebilir. Senin tasarımın değişmez.</p><p class="note">Sonradan değişiklik yaparsan yeni bir link gönder.</p><textarea id="codeT" readonly>' + esc(url) + '</textarea>', opts);
  }
  async function receiveShare(code) {
    history.replaceState(null, '', location.pathname + location.search); route();
    let p; try { p = JSON.parse(await unzipS(code)); } catch (e) { toast('Link açılamadı (eksik kopyalanmış olabilir)'); return; }
    if (p && p.t === 'ev' && p.h && p.h.r) {
      const nm = p.h.name || 'Evimiz', nfl = 1 + (p.h.up || []).filter(f => f.r && f.r.length).length, same = (get(CUSTK) || []).some(x => x.id === p.h.id);
      dialog('Sana bir ev gönderildi', '<p><b>' + esc(nm) + '</b>' + (nfl > 1 ? ' · ' + nfl + ' katlı' : '') + '</p><p class="note">Evlerim listene kopyalanır; açıp gezebilir, istediğin gibi değiştirebilirsin. Gönderenin tasarımı değişmez.</p>' + (same ? '<p class="note">Bu evin bir kopyası zaten sende var; yeni bir kopya daha eklenecek.</p>' : ''), [['Vazgeç'], ['Evlerime ekle ve aç', 'pri', () => {
        const nid = 'ev-' + Date.now().toString(36), nn = same ? nm + ' (yeni)' : nm, rec = Object.assign({}, p.h, { id: nid, name: nn, n: nn });
        const L = get(CUSTK) || []; L.push(rec); put(CUSTK, L);
        for (const [suf, v] of Object.entries(p.s || {})) if (/^(-k\d+)?$/.test(suf) && v && typeof v === 'object') put('yv:' + nid + suf, v);
        registerCustom(); location.hash = nid;
      }]]);
    } else if (p && p.t === 'daire' && aptById[p.id]) {
      const has = get('yv:' + p.id);
      dialog('Sana bir tasarım gönderildi', '<p><b>' + esc(aptName(aptById[p.id])) + '</b></p>' + (has ? '<p class="note">Bu dairede senin de bir tasarımın var; açarsan gelen tasarım onun yerine geçer.</p>' : ''), [['Vazgeç'], ['Aç', 'pri', () => { if (p.s && typeof p.s === 'object') put('yv:' + p.id, p.s); location.hash = p.id; }]]);
    } else toast('Link tanınmadı');
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-share]'); if (b) { e.preventDefault(); shareLink(b.dataset.share); } });
  function customSection() {
    const cards = CUST.map(c => {
      const A = aptById[c.id], p = getPlan(A), sv = get('yv:' + c.id);
      return `<div class="apt own"><a href="#${c.id}" style="color:inherit;text-decoration:none;display:contents">${miniPlan(p)}<div><h3><span class="k">${esc(p.k)}</span>${esc(c.name || 'Evimiz')}</h3><div class="meta">Kendi çizdiğin ev${A.nfl > 1 ? ' · ' + A.nfl + ' katlı' : ''} · ~${Math.round(p.area)} m² · ${p.rooms.length} alan</div>${sv ? `<div class="saved">Tasarımın kayıtlı · ${sv.items?.length || 0} eşya</div>` : ''}</div></a><div class="ownb"><a class="btn dk" href="#${c.id}">3D'de aç</a><a class="btn" href="#ciz-${c.id}">Planı düzenle</a><button class="btn" data-share="${c.id}">Paylaş</button><button class="btn warn" data-del="${c.id}">Sil</button></div></div>`;
    }).join('');
    return `<section class="floor" id="kendi"><h2>Kendi evimiz<small>evinizi kendiniz çizin</small></h2><div class="apts">${cards}<a class="apt newh" href="#ciz"><div class="plus">+</div><div><h3>Kendi evini çiz</h3><div class="meta">Odaları yerleştir, kapı ve pencereleri ekle; sonra 3D'de boya, döşe ve gez. Hazır bir daireden başlayabilirsin.</div></div></a></div></section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-del]'); if (!b) return;
    const c = CUST.find(c => c.id === b.dataset.del); if (!c) return;
    if (!confirm('"' + (c.name || 'Evimiz') + '" silinsin mi? Planı ve içindeki tasarım silinir.')) return;
    put(CUSTK, (get(CUSTK) || []).filter(x => x.id !== c.id)); for (const k of Object.keys(aptById).filter(k => aptById[k].house === c.id)) { try { LS && LS.removeItem('yv:' + k); } catch (er) { } delete mem['yv:' + k]; }
    registerCustom(); renderHome();
  });
  window.YVAPI = {
    get, put, esc, miniPlan, RC, CUSTK,
    plans: () => Object.keys(PLANS).filter(k => !k.startsWith('U_')).map(k => ({ key: k, n: PLANS[k].n, k: PLANS[k].k, plan: getPlan({ p: k, m: 0 }) })),
    autoWin(key) {
      const p = getPlan({ p: key, m: 0 }), out = [], seen = new Set();
      for (const e of edges(p)) for (const f of e.fe) if (f.k === 'win') {
        const m = +((f.s + f.t) / 2).toFixed(2), w = { x: e.ax === 'x' ? m : e.c, z: e.ax === 'x' ? e.c : m, ax: e.ax, w: +(f.t - f.s).toFixed(2) }, k = w.x + ',' + w.z + ',' + w.ax;
        if (!seen.has(k)) { seen.add(k); out.push(w); }
      }
      return out;
    },
    saved(id) { registerCustom(); for (const k of Object.keys(aptById).filter(k => aptById[k].house === id)) { const s = get('yv:' + k); if (s) { s.v = 1; put('yv:' + k, s); } } }
  };

  // ---------- Yonlendirme ----------
  function openApt(id) {
    if (!aptById[id] && id.startsWith('ev-')) registerCustom();
    const km = $('#katMenu'); if (km) km.remove();
    const a = aptById[id]; if (!a) { location.hash = ''; return; }
    $('#home').hidden = true; $('#ed').hidden = false; document.documentElement.classList.add('ined'); document.title = aptName(a) + ' · Yuvam';
    if (!init3d()) return;
    apt = a; plan = getPlan(a);
    st = get(key()) || defState(plan);
    plan.rooms.forEach(r => { if (!st.rooms[r.id]) st.rooms[r.id] = defState(plan).rooms[r.id]; });
    plan.rooms.forEach(r => { if (r.g && st.rooms[r.g]) st.rooms[r.id] = st.rooms[r.g]; });
    hist = [JSON.stringify(st)]; hi = 0; updUndo();
    selItem = selRoom = selWall = null; mode = 'plan'; tab = 'esya'; q = '';
    $('#tName').textContent = aptName(a) + ' · ' + plan.k; $('#tSub').textContent = a.kat + ' · ' + plan.n;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === 'esya'));
    $('#ed').classList.remove('walk'); $('#joy').hidden = $('#cross').hidden = $('#hint').hidden = true;
    ctl.enabled = true; cam.fov = 55; cam.updateProjectionMatrix(); setSeg();
    resize(); refreshAll(); framePlan(); gLabels.visible = true;
    if (!(st.v >= 2)) { installFixtures(true); refreshItems(); hist = [JSON.stringify(st)]; hi = 0; updUndo(); put(key(), st); }
    preloadThen(() => { st.items.forEach(fixYIfCeil); refreshItems(); });
    $('#bKat').hidden = !(a.custom && a.nfl > 1); $('#bKat').querySelector('span').textContent = a.fl ? a.fl + '. kat' : 'Zemin';
    if (arrive) { const ar = arrive; arrive = null; if (ar.walk) { enterWalk(); cam.position.set(ar.x, EYE, ar.z); yaw = Math.atan2(-ar.dx, -ar.dz); pitch = -.05; need = true; } }
  }
  // ---------- Katlar ----------
  let arrive = null;
  const floorId = (a, i) => i ? a.house + '-k' + i : a.house;
  function goFloor(d, si) {
    const a = apt; if (!a || !a.house) return;
    const tid = floorId(a, a.fl + d); if (!aptById[tid]) { toast(d > 0 ? 'Üstte kat yok. Planı düzenle ekranından kat ekleyebilirsin.' : 'Altta kat yok'); return; }
    const s = d > 0 ? plan.stairs[si] : plan.sdown[si]; if (!s) return;
    const cx = s.x + s.w / 2, cz = s.z + s.d / 2, v = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[s.dir];
    const hl = (s.dir === 'N' || s.dir === 'S' ? s.d : s.w) / 2 + .55;
    // yukari: ust uctan ileri; asagi: alt uctan geri
    const k = d > 0 ? 1 : -1, x = cx + v[0] * hl * k, z = cz + v[1] * hl * k;
    arrive = { x, z, dx: v[0] * k, dz: v[1] * k, walk: mode === 'walk' };
    toast(d > 0 ? 'Üst kata çıkılıyor…' : 'Alt kata iniliyor…');
    location.hash = tid;
  }
  function fixYIfCeil(it) { const d = YV.byId[it.id]; if (d && (d.fl || '').includes('c')) fixY(it); }
  function route() {
    const h = location.hash.slice(1);
    if (h.startsWith('al=')) { receiveShare(h.slice(3)); return; }
    if (window.YVCiz) YVCiz.close();
    if (/^ciz(-|$)/.test(h) && window.YVCiz) { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { } if (st && apt) put(key(), st); apt = null; $('#ed').hidden = true; $('#home').hidden = true; closeMenu(); document.documentElement.classList.add('ined'); document.title = 'Evini çiz · Yuvam'; YVCiz.open(h.slice(4)); }
    else if (aptById[h]) openApt(h);
    else { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { } if (st && apt) put(key(), st); apt = null; $('#ed').hidden = true; $('#home').hidden = false; document.documentElement.classList.remove('ined'); closeMenu(); document.title = 'Yuvam'; renderHome(); }
  }

  // ---------- Olaylar ----------
  $('#bBack').onclick = () => { location.hash = ''; };
  $('#mPlan').onclick = () => { if (mode === 'walk') exitWalk(); };
  $('#mWalk').onclick = () => { if (mode === 'plan') enterWalk(); };
  $('#bUndo').onclick = () => undo(-1); $('#bRedo').onclick = () => undo(1);
  $('#bCut').onclick = () => { st.cut = !st.cut; $('#bCut').classList.toggle('on', !st.cut); buildStatic(); commit(); };
  $('#bDay').onclick = () => act('day', st.day ? '0' : '1');
  $('#grip').onclick = closeMenu;
  $('#bAdd').onclick = () => openMenu('esya');
  $('#bKat').onclick = e => {
    e.stopPropagation(); const old = $('#katMenu'); if (old) { old.remove(); return; }
    const m = document.createElement('div'); m.id = 'katMenu'; m.className = 'katm';
    const fl = Object.values(aptById).filter(x => x.house === apt.house).sort((p, q) => q.fl - p.fl);
    m.innerHTML = fl.map(x => `<button data-id="${x.id}" class="${x.id === apt.id ? 'on' : ''}">${x.fl ? x.fl + '. kat' : 'Zemin kat'}</button>`).join('');
    const r = $('#bKat').getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = (r.bottom + 6) + 'px'; document.body.appendChild(m);
    m.onclick = ev => { const b = ev.target.closest('button'); m.remove(); if (b && b.dataset.id !== apt.id) location.hash = b.dataset.id; };
    setTimeout(() => addEventListener('pointerdown', function off(ev) { if (!m.contains(ev.target)) { m.remove(); removeEventListener('pointerdown', off, true); } }, true), 0);
  };
  $('#bMenu').onclick = () => { if ($('#ed').classList.contains('mopen')) closeMenu(); else openMenu(); };
  // tam ekran
  const fsRoot = document.documentElement, fsReq = fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen, fsCur = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!fsReq || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('#bFull').hidden = true;
  $('#bFull').onclick = () => {
    try {
      if (fsCur()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const p = fsReq.call(fsRoot, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => toast('Tam ekran açılamadı')); }
    } catch (er) { toast('Bu tarayıcı tam ekranı desteklemiyor'); }
  };
  const fsSync = () => $('#bFull').classList.toggle('on', !!fsCur());
  document.addEventListener('fullscreenchange', fsSync); document.addEventListener('webkitfullscreenchange', fsSync);
  let rotTip = false;
  addEventListener('orientationchange', () => setTimeout(() => { if (!rotTip && !$('#ed').hidden && !fsCur() && !$('#bFull').hidden && innerWidth > innerHeight) { rotTip = true; toast('Tam ekran için üstteki ⤢ düğmesine bas'); } }, 400));
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.t); };
  const pb = $('#pbody');
  let noClick = false;
  pb.addEventListener('click', e => { if (noClick) return; const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
  pb.addEventListener('contextmenu', e => { if (e.target.closest('.it')) e.preventDefault(); });
  pb.addEventListener('dragstart', e => e.preventDefault());
  let cdrag = null;
  pb.addEventListener('pointerdown', e => {
    const b = e.target.closest('.it[data-a=add]'); if (!b || e.button > 0) return;
    cdrag = { id: b.dataset.v, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, mouse: e.pointerType === 'mouse', el: b };
    if (!cdrag.mouse) cdrag.t = setTimeout(() => { if (cdrag && !cdrag.on) startCDrag(); }, 320);
  });
  function startCDrag() {
    cdrag.on = true; cdrag.el.classList.add('lift');
    try { cdrag.el.releasePointerCapture(cdrag.pid); } catch (er) { }
    try { navigator.vibrate && navigator.vibrate(12); } catch (er) { }
    closeSheet(); $('#hint').hidden = true;
    moveCDrag(cdrag.x, cdrag.y);
  }
  function moveCDrag(x, y) {
    const el = document.elementFromPoint(x, y); if (el !== cv) return;
    setRay({ clientX: x, clientY: y }); const p = dropPoint(); if (!p) return;
    if (mode === 'walk' && Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 8) return;
    if (!cdrag.it) { cdrag.it = addItem(cdrag.id, { x: p.x, z: p.z }, true); return; }
    const it = cdrag.it; it.x = p.x; it.z = p.z; placeFix(it); syncItem(it);
  }
  addEventListener('pointermove', e => {
    if (!cdrag || e.pointerId !== cdrag.pid) return; cdrag.x = e.clientX; cdrag.y = e.clientY;
    if (!cdrag.on) {
      const dist = Math.hypot(e.clientX - cdrag.sx, e.clientY - cdrag.sy);
      const dx = Math.abs(e.clientX - cdrag.sx), dy = Math.abs(e.clientY - cdrag.sy);
      if (cdrag.mouse ? dist > 8 : (dx > 14 && dx > dy * 1.3)) startCDrag(); else if (!cdrag.mouse && dist > 12) { clearTimeout(cdrag.t); cdrag = null; }
      return;
    }
    moveCDrag(e.clientX, e.clientY);
  });
  const endCDrag = e => {
    if (!cdrag || e.pointerId !== cdrag.pid) return; clearTimeout(cdrag.t); cdrag.el.classList.remove('lift');
    if (cdrag.on) {
      noClick = true; setTimeout(() => noClick = false, 60);
      if (cdrag.it) { commit(); toast(YV.byId[cdrag.it.id].n + ' yerleştirildi. Sürükleyerek taşıyabilirsin.'); }
    }
    cdrag = null;
  };
  addEventListener('pointerup', endCDrag); addEventListener('pointercancel', endCDrag);
  pb.addEventListener('touchmove', e => { if (cdrag && cdrag.on) e.preventDefault(); }, { passive: false });
  pb.addEventListener('input', e => { const b = e.target.closest('[data-i]'); if (b && b.type !== 'number' && b.tagName !== 'SELECT') inp(b.dataset.i, b.value, false); });
  pb.addEventListener('change', e => { const b = e.target.closest('[data-i]'); if (b && b.dataset.i !== 'q') inp(b.dataset.i, b.value, true); });
  $('#selbar').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
  addEventListener('keydown', e => {
    if ($('#ed').hidden || e.target.closest?.('input,textarea,select')) return;
    const k = e.key.toLowerCase(); keys[k] = true;
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(e.shiftKey ? 1 : -1); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); undo(1); return; }
    if (mode === 'plan' && selItem) {
      if (k === 'delete' || k === 'backspace') { e.preventDefault(); delSel(); }
      else if (k === 'r') rotSel(e.shiftKey ? -PI / 12 : PI / 12);
      else if (k.startsWith('arrow')) { e.preventDefault(); const it = selIt(), s = e.shiftKey ? .2 : .05; if (k === 'arrowleft') it.x -= s; if (k === 'arrowright') it.x += s; if (k === 'arrowup') it.z -= s; if (k === 'arrowdown') it.z += s; syncItem(it); clearTimeout(act.n); act.n = setTimeout(commit, 400); }
      else if (k === 'escape') select(null);
    }
    if (mode === 'walk' && k.startsWith('arrow')) e.preventDefault();
    if (mode === 'walk' && k === 'e' && !e.repeat) { const D = nearDoor(); if (D) toggleDoor(D.i); }
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (e.key === 'Shift') keys.shift = false; });
  addEventListener('blur', () => { keys = {}; });
  bindJoy();
  addEventListener('hashchange', route);
  addEventListener('pagehide', () => { if (st && apt) put(key(), st); });
  addEventListener('claude:export', e => { if (st && e.detail?.setRows) e.detail.setRows('#pbody', st.items.map(it => ({ 'Eşya': YV.byId[it.id]?.n || it.id, 'Oda': roomAt(it.x, it.z)?.n || '' }))); });

  // ---------- Baslat ----------
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => { if (st && apt) mem[key()] = JSON.stringify(st); return { mem: LS ? {} : mem }; });
  const start = data => { if (data && data.mem) Object.assign(mem, data.mem); route(); };
  hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
