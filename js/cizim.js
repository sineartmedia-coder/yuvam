// Yuvam - Kendi evini ciz (plan duzenleyici)
// Olculer metre. Oda: {id,n,t,x,z,w,d}. Kapi/gecis/pencere: {k,x,z,ax,w}
// k: in (kapi) | dbl (cift kapi) | glass (balkon kapisi) | main (giris) | open (kapisiz gecis) | win (pencere)
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const TYPES = [
    ['salon', 'Salon', 5, 4], ['yatak', 'Yatak odası', 3.6, 3.4], ['mutfak', 'Mutfak', 3, 2.6], ['banyo', 'Banyo', 2.4, 2],
    ['antre', 'Antre', 2, 2], ['koridor', 'Koridor', 1.4, 4], ['balkon', 'Balkon', 3.6, 1.4], ['kiler', 'Kiler', 1.4, 1.4], ['bahce', 'Bahçe', 6, 5],
    ['calisma', 'Çalışma odası', 3, 3], ['cocuk', 'Çocuk odası', 3.4, 3.2], ['yemek', 'Yemek odası', 3.6, 3.4], ['giyinme', 'Giyinme odası', 2, 2],
    ['wc', 'Misafir WC', 1.4, 1.6], ['camasir', 'Çamaşır odası', 1.8, 1.6], ['kisbahce', 'Kış bahçesi', 4, 3], ['garaj', 'Garaj', 3.4, 6], ['teras', 'Teras', 4, 3]
  ];
  const TN = Object.fromEntries(TYPES.map(t => [t[0], t[1]]));
  const FK = [
    ['in', 'Kapı', .9], ['dbl', 'Çift kapı', 1.4], ['open', 'Kapısız geçiş', 1.2],
    ['win', 'Pencere', 1.4], ['glass', 'Balkon kapısı', 1.6], ['main', 'Giriş kapısı', 1], ['garaj', 'Garaj kapısı', 2.6]
  ];
  const FN = Object.fromEntries(FK.map(f => [f[0], f[1]])), FW = Object.fromEntries(FK.map(f => [f[0], f[2]]));
  const FC = { in: '#b9824f', dbl: '#b9824f', glass: '#5aa9e6', main: '#ff6a3d', open: '#9aa7bd', win: '#5aa9e6', garaj: '#6b7280' };
  const GRID = .05, eq = (a, b) => Math.abs(a - b) < .011, r2 = v => Math.round(v * 100) / 100, sn = v => r2(Math.round(v / GRID) * GRID);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = v => (Math.round(v * 100) / 100).toString().replace('.', ',');

  let movingSt = null, placeK = null, P = null, sel = null, hist = [], hi = 0, V = { s: 60, vx: -1, vy: -1 }, svg, root, op = null, ptrs = new Map(), pinch = null, saveT, built = false, menu = null;
  const api = () => window.YVAPI;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const grp = r => r.g || r.id;
  const partsOf = r => P.rooms.filter(o => o.g === r.id);
  const mainOf = r => r.g ? (P.rooms.find(o => o.id === r.g) || r) : r;
  // ayni odanin parcalari arasindaki ortak kenarlar (duvarsiz)
  function sharedSegs() {
    const out = [];
    for (let i = 0; i < P.rooms.length; i++) for (let j = i + 1; j < P.rooms.length; j++) {
      const a = P.rooms[i], b = P.rooms[j]; if (grp(a) !== grp(b)) continue;
      for (const [p, q] of [[a, b], [b, a]]) {
        if (eq(p.x + p.w, q.x)) { const s = Math.max(p.z, q.z), t = Math.min(p.z + p.d, q.z + q.d); if (t - s > .05) out.push([q.x, s, q.x, t]); }
        if (eq(p.z + p.d, q.z)) { const s = Math.max(p.x, q.x), t = Math.min(p.x + p.w, q.x + q.w); if (t - s > .05) out.push([s, q.z, t, q.z]); }
      }
    }
    return out;
  }

  // ---------- Kayit ----------
  // ---------- Katlar ----------
  function sync() { P.floors[P.cur] = { rooms: P.rooms, f: P.f, cols: P.cols }; }
  function load(i) { P.cur = i; const fl = P.floors[i]; P.rooms = fl.rooms; P.f = fl.f; P.cols = fl.cols; }
  const flName = i => i ? i + '. kat' : 'Zemin kat';
  function floorRec(fl) {
    const tmp = { rooms: P.rooms, f: P.f, cols: P.cols }; P.rooms = fl.rooms; P.f = fl.f; P.cols = fl.cols;
    const ok = P.f.filter(f => onWall(f));
    const o = {
      r: P.rooms.map(r => { const m = mainOf(r), a = [r.id, m.n, m.t, r2(r.x), r2(r.z), r2(r.w), r2(r.d)]; if (r.g) a.push(r.g); return a; }),
      c: P.cols.filter(c => !c.st).map(c => [r2(c.x), r2(c.z), r2(c.w), r2(c.d)]),
      s: P.cols.filter(c => c.st).map(c => c.sp ? [r2(c.x), r2(c.z), r2(c.w), r2(c.d), c.st, 'spiral'] : [r2(c.x), r2(c.z), r2(c.w), r2(c.d), c.st]),
      d: ok.filter(f => f.k !== 'open' && f.k !== 'win').map(f => [r2(f.x), r2(f.z), f.ax, r2(f.w), f.k]),
      o: sharedSegs().map(s => s.map(r2)).concat(ok.filter(f => f.k === 'open').map(f => f.ax === 'x' ? [r2(f.x - f.w / 2), r2(f.z), r2(f.x + f.w / 2), r2(f.z)] : [r2(f.x), r2(f.z - f.w / 2), r2(f.x), r2(f.z + f.w / 2)])),
      w: ok.filter(f => f.k === 'win').map(f => [r2(f.x), r2(f.z), f.ax, r2(f.w)])
    };
    P.rooms = tmp.rooms; P.f = tmp.f; P.cols = tmp.cols; return o;
  }
  function store() {
    sync();
    const L = api().get(api().CUSTK) || [], all = P.floors.flatMap(f => f.rooms).filter(r => !r.g);
    const yat = all.filter(r => r.t === 'yatak').length, sal = all.some(r => r.t === 'salon') ? 1 : 0;
    const rec = Object.assign({ id: P.id, name: P.name, n: P.name, k: yat + '+' + sal, f: ['Kendi çizimin'].concat(P.floors.length > 1 ? [P.floors.length + ' katlı'] : []) }, floorRec(P.floors[0]), { up: P.floors.slice(1).map(floorRec), upd: Date.now() });
    const i = L.findIndex(x => x.id === P.id); if (i >= 0) L[i] = rec; else L.push(rec);
    api().put(api().CUSTK, L);
  }
  function parseFloor(c) {
    const f = [];
    (c.d || []).forEach(d => f.push({ k: d[4] || 'in', x: d[0], z: d[1], ax: d[2], w: d[3] }));
    (c.o || []).forEach(o => { const isX = Math.abs(o[1] - o[3]) < .01; f.push(isX ? { k: 'open', x: r2((o[0] + o[2]) / 2), z: o[1], ax: 'x', w: r2(Math.abs(o[2] - o[0])) } : { k: 'open', x: o[0], z: r2((o[1] + o[3]) / 2), ax: 'z', w: r2(Math.abs(o[3] - o[1])) }); });
    (c.w || []).forEach(w => f.push({ k: 'win', x: w[0], z: w[1], ax: w[2], w: w[3] }));
    const rooms = (c.r || []).map(r => { const o = { id: r[0], n: r[1], t: r[2], x: r[3], z: r[4], w: r[5], d: r[6] }; if (r[7]) o.g = r[7]; return o; });
    const tmp = P; P = { rooms }; const ss = sharedSegs().map(s => s.map(r2).join(',')); P = tmp;
    const f2 = f.filter(x => x.k !== 'open' || !ss.includes((x.ax === 'x' ? [r2(x.x - x.w / 2), x.z, r2(x.x + x.w / 2), x.z] : [x.x, r2(x.z - x.w / 2), x.x, r2(x.z + x.w / 2)]).map(r2).join(',')));
    const cols = (c.c || []).map(k => ({ x: k[0], z: k[1], w: k[2], d: k[3] })).concat((c.s || []).map(k => ({ x: k[0], z: k[1], w: k[2], d: k[3], sp: k[5] === 'spiral' ? 1 : undefined, st: k[4] || 'N' })));
    return { rooms, f: f2, cols };
  }
  function fromRec(c) {
    const floors = [parseFloor(c), ...(c.up || []).map(parseFloor)];
    return { id: c.id, name: c.name || c.n || 'Evimiz', floors, cur: 0, rooms: floors[0].rooms, f: floors[0].f, cols: floors[0].cols };
  }
  const snap = () => { sync(); return JSON.stringify({ floors: P.floors, cur: P.cur, name: P.name }); };
  function commit() {
    const s = snap(); if (hist[hi] === s) return;
    hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 80) hist.shift(); hi = hist.length - 1;
    clearTimeout(saveT); saveT = setTimeout(store, 300); updUndo();
  }
  function undo(d) {
    const n = hi + d; if (n < 0 || n >= hist.length) return; hi = n;
    const o = JSON.parse(hist[hi]); P.floors = o.floors; P.name = o.name; load(Math.min(o.cur, P.floors.length - 1)); renderFloors(); $('#peName').value = P.name;
    sel = null; store(); render(); panel(); updUndo();
  }
  function updUndo() { $('#peUndo').disabled = hi <= 0; $('#peRedo').disabled = hi >= hist.length - 1; }

  // ---------- Geometri ----------
  // Bir cizgi (ax, c) uzerindeki oda kenarlarinin birlesimi
  function lineIv(ax, c) {
    const iv = [];
    for (const r of P.rooms) {
      if (ax === 'x') { if (eq(r.z, c) || eq(r.z + r.d, c)) iv.push([r.x, r.x + r.w]); }
      else if (eq(r.x, c) || eq(r.x + r.w, c)) iv.push([r.z, r.z + r.d]);
    }
    iv.sort((a, b) => a[0] - b[0]); const out = [];
    for (const v of iv) { const l = out[out.length - 1]; if (l && v[0] <= l[1] + .011) l[1] = Math.max(l[1], v[1]); else out.push(v.slice()); }
    return out;
  }
  function onWall(f) {
    const c = f.ax === 'x' ? f.z : f.x, p = f.ax === 'x' ? f.x : f.z;
    return lineIv(f.ax, c).some(v => p - f.w / 2 >= v[0] - .011 && p + f.w / 2 <= v[1] + .011);
  }
  const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > .02 && Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z) > .02;
  const overlapR = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > -.01 && Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z) > -.01;
  const clash = (r, skip) => P.rooms.some(o => o !== r && !(skip && skip.includes(o)) && overlap(r, o));
  function bounds() {
    if (!P.rooms.length) return { x0: 0, z0: 0, x1: 6, z1: 5 };
    return { x0: Math.min(...P.rooms.map(r => r.x)), z0: Math.min(...P.rooms.map(r => r.z)), x1: Math.max(...P.rooms.map(r => r.x + r.w)), z1: Math.max(...P.rooms.map(r => r.z + r.d)) };
  }
  // kenar yakalama: deger v, aday kenarlar
  function edgeSnap(v, cands, tol) { let best = v, bd = tol; for (const c of cands) { const d = Math.abs(c - v); if (d < bd) { bd = d; best = c; } } return best; }
  function edgesOf(skip, axis) { const o = []; for (const r of P.rooms) { if (skip.includes(r)) continue; if (axis === 'x') o.push(r.x, r.x + r.w); else o.push(r.z, r.z + r.d); } return o; }

  // ---------- Gorunum ----------
  function fit() {
    const b = bounds(), W = svg.clientWidth || innerWidth, Hh = svg.clientHeight || innerHeight;
    const padT = 70, padB = 150, padS = 24;
    const s = Math.min((W - padS * 2) / (b.x1 - b.x0 + 2), (Hh - padT - padB) / (b.z1 - b.z0 + 2));
    V.s = clamp(s, 12, 160);
    V.vx = (b.x0 + b.x1) / 2 - W / 2 / V.s; V.vy = (b.z0 + b.z1) / 2 - (Hh + padT - padB) / 2 / V.s;
  }
  function toW(e) { const rc = svg.getBoundingClientRect(); return { x: V.vx + (e.clientX - rc.left) / V.s, z: V.vy + (e.clientY - rc.top) / V.s, sx: e.clientX, sy: e.clientY }; }

  function render() {
    const W = svg.clientWidth || innerWidth, Hh = svg.clientHeight || innerHeight, s = V.s, px = 1 / s;
    svg.setAttribute('viewBox', `${V.vx} ${V.vy} ${W / s} ${Hh / s}`);
    let g = '';
    // izgara
    const gx0 = Math.floor(V.vx), gx1 = Math.ceil(V.vx + W / s), gz0 = Math.floor(V.vy), gz1 = Math.ceil(V.vy + Hh / s);
    const step = s < 30 ? 1 : .5;
    for (let x = Math.floor(gx0 / step) * step; x <= gx1; x += step) g += `<line x1="${x}" y1="${gz0}" x2="${x}" y2="${gz1}" class="g${Math.abs(x % 1) < .01 ? '1' : ''}"/>`;
    for (let z = Math.floor(gz0 / step) * step; z <= gz1; z += step) g += `<line x1="${gx0}" y1="${z}" x2="${gx1}" y2="${z}" class="g${Math.abs(z % 1) < .01 ? '1' : ''}"/>`;
    g = `<g stroke-width="${px}">${g}</g>`;
    // odalar
    const RC = api().RC;
    for (const r of P.rooms) {
      const on = sel && sel.r && (sel.r === r || (!sel.r.g && r.g === sel.r.id));
      g += `<rect x="${r.x}" y="${r.z}" width="${r.w}" height="${r.d}" fill="${RC[r.t] || '#eee'}" class="rm${on ? ' on' : ''}" stroke-width="${(on ? 4 : 3) * px}"/>`;
      const fs = Math.min(clamp(Math.min(r.w, r.d) * .2, 11 * px, 15 * px), r.w * .92 / Math.max(4, r.n.length * .58), r.d * .3);
      if (r.g) continue;
      g += `<text x="${r.x + r.w / 2}" y="${r.z + r.d / 2 - fs * .2}" font-size="${fs}" class="rn">${esc(r.n)}</text><text x="${r.x + r.w / 2}" y="${r.z + r.d / 2 + fs * 1.05}" font-size="${fs * .82}" class="rd">${fmt(r.w)} × ${fmt(r.d)} m</text>`;
    }
    // parcalar arasi dikis (duvar yok)
    for (const s of sharedSegs()) { const r = P.rooms.find(o => (s[0] === s[2] ? (eq(o.x, s[0]) || eq(o.x + o.w, s[0])) : (eq(o.z, s[1]) || eq(o.z + o.d, s[1])))); g += `<line x1="${s[0]}" y1="${s[1]}" x2="${s[2]}" y2="${s[3]}" stroke="${RC[r ? r.t : 'salon'] || '#eee'}" stroke-width="${6 * px}" stroke-dasharray="${2 * px} ${3 * px}"/>`; }
    // kolonlar
    // alt kat golgesi ve merdiven bosluklari
    if (P.cur > 0) {
      const lo = P.floors[P.cur - 1];
      for (const r of lo.rooms) g += `<rect x="${r.x}" y="${r.z}" width="${r.w}" height="${r.d}" fill="none" stroke="#7c879c" stroke-width="${1.5 * px}" stroke-dasharray="${5 * px} ${4 * px}" opacity=".8" pointer-events="none"/>`;
      for (const s of lo.cols.filter(c => c.st)) g += `<rect x="${s.x}" y="${s.z}" width="${s.w}" height="${s.d}" fill="#2b2a28" opacity=".55"/><text x="${s.x + s.w / 2}" y="${s.z + s.d / 2}" font-size="${Math.min(11 * px, s.w * .22)}" class="mt" fill="#fff" style="fill:#fff">Merdiven boşluğu</text>`;
    }
    for (const c of P.cols.filter(c => c.st && c.sp)) {
      const on = sel && sel.c === c, cx = c.x + c.w / 2, cz = c.z + c.d / 2, r = Math.min(c.w, c.d) / 2;
      g += `<circle cx="${cx}" cy="${cz}" r="${r}" fill="#dcc6a6" stroke="${on ? '#ff6a3d' : '#6b4a33'}" stroke-width="${(on ? 3 : 1.5) * px}"/>`;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g += `<line x1="${cx}" y1="${cz}" x2="${cx + Math.cos(a) * r}" y2="${cz + Math.sin(a) * r}" stroke="#8a6a4a" stroke-width="${px}"/>`; }
      g += `<circle cx="${cx}" cy="${cz}" r="${r * .12}" fill="#1f2b4d"/><path d="M${cx + r * .6} ${cz} A${r * .6} ${r * .6} 0 1 1 ${cx} ${cz - r * .6}" stroke="#1f2b4d" stroke-width="${2.5 * px}" fill="none"/>`;
    }
    for (const c of P.cols.filter(c => c.st && !c.sp)) {
      const on = sel && sel.c === c, along = c.st === 'N' || c.st === 'S', n = 10;
      g += `<rect x="${c.x}" y="${c.z}" width="${c.w}" height="${c.d}" fill="#dcc6a6" stroke="${on ? '#ff6a3d' : '#6b4a33'}" stroke-width="${(on ? 3 : 1.5) * px}"/>`;
      for (let k = 1; k < n; k++) g += along ? `<line x1="${c.x}" x2="${c.x + c.w}" y1="${c.z + c.d * k / n}" y2="${c.z + c.d * k / n}" stroke="#8a6a4a" stroke-width="${px}"/>` : `<line y1="${c.z}" y2="${c.z + c.d}" x1="${c.x + c.w * k / n}" x2="${c.x + c.w * k / n}" stroke="#8a6a4a" stroke-width="${px}"/>`;
      const cx = c.x + c.w / 2, cz = c.z + c.d / 2, v = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[c.st], hl = (along ? c.d : c.w) / 2 - .15, ah = Math.min(.25, (along ? c.w : c.d) * .3);
      const tx = cx + v[0] * hl, tz = cz + v[1] * hl;
      g += `<line x1="${cx - v[0] * hl}" y1="${cz - v[1] * hl}" x2="${tx}" y2="${tz}" stroke="#1f2b4d" stroke-width="${2.5 * px}"/><path d="M${tx} ${tz} L${tx - v[0] * ah - v[1] * ah} ${tz - v[1] * ah - v[0] * ah} M${tx} ${tz} L${tx - v[0] * ah + v[1] * ah} ${tz - v[1] * ah + v[0] * ah}" stroke="#1f2b4d" stroke-width="${2.5 * px}" fill="none" stroke-linecap="round"/>`;
    }
    for (const c of P.cols.filter(c => !c.st)) g += `<rect x="${c.x}" y="${c.z}" width="${c.w}" height="${c.d}" fill="#4a5168" stroke="${sel && sel.c === c ? '#ff6a3d' : '#1f2b4d'}" stroke-width="${(sel && sel.c === c ? 3 : 1.5) * px}"/>`;
    // kapi/gecis/pencere
    for (const f of P.f) {
      const ok = onWall(f), on = sel && sel.f === f, h = f.w / 2;
      const [x1, y1, x2, y2] = f.ax === 'x' ? [f.x - h, f.z, f.x + h, f.z] : [f.x, f.z - h, f.x, f.z + h];
      const col = ok ? FC[f.k] : '#e5484d', sw = (f.k === 'win' ? 7 : 9) * px;
      g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="${sw + 4 * px}" stroke-linecap="butt"/>`;
      g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${sw}"${f.k === 'open' ? ` stroke-dasharray="${6 * px} ${4 * px}"` : ''}${f.k === 'win' ? ' opacity=".9"' : ''}/>`;
      if (on) g += `<rect x="${Math.min(x1, x2) - 9 * px}" y="${Math.min(y1, y2) - 9 * px}" width="${Math.abs(x2 - x1) + 18 * px}" height="${Math.abs(y2 - y1) + 18 * px}" rx="${6 * px}" fill="none" stroke="#1f2b4d" stroke-width="${2.5 * px}" stroke-dasharray="${5 * px} ${3 * px}"/>`;
      if (f.k === 'main') g += `<text x="${f.x}" y="${f.z - 12 * px}" font-size="${11 * px}" class="mt" stroke="#fff" stroke-width="${3 * px}" paint-order="stroke">GİRİŞ</text>`;
    }
    // secili oda tutamaclari
    const hs = sel && (sel.r || sel.c); if (hs) for (const hd of handles(hs)) g += `<circle cx="${hd.x}" cy="${hd.z}" r="${11 * px}" class="hd" stroke-width="${3 * px}"/><path d="${hd.ax === 'x' ? `M${hd.x - 5 * px} ${hd.z}h${10 * px}` : `M${hd.x} ${hd.z - 5 * px}v${10 * px}`}" stroke="#fff" stroke-width="${2.5 * px}" stroke-linecap="round"/>`;
    root.innerHTML = g;
  }
  function handles(r) {
    const o = Math.min(r.w, r.d) * V.s < 70 ? 16 / V.s : 0; // kucuk nesnede noktalar disarida
    return [
      { side: 'W', ax: 'x', x: r.x - o, z: r.z + r.d / 2 }, { side: 'E', ax: 'x', x: r.x + r.w + o, z: r.z + r.d / 2 },
      { side: 'N', ax: 'z', x: r.x + r.w / 2, z: r.z - o }, { side: 'S', ax: 'z', x: r.x + r.w / 2, z: r.z + r.d + o }
    ];
  }

  // ---------- Isabet testi ----------
  function hit(p) {
    const tol = 16 / V.s;
    const hs = sel && (sel.r || sel.c); if (hs) for (const hd of handles(hs)) if (Math.hypot(hd.x - p.x, hd.z - p.z) < Math.min(22, Math.max(12, Math.min(hs.w, hs.d) * V.s * .45 + 8)) / V.s) return sel.c ? { t: 'chandle', c: sel.c, side: hd.side } : { t: 'handle', r: sel.r, side: hd.side };
    const inCol = P.cols.slice().reverse().find(c => p.x > c.x && p.x < c.x + c.w && p.z > c.z && p.z < c.z + c.d);
    if (inCol) return { t: 'col', c: inCol };
    let bf = null, bd = tol;
    for (const f of P.f) {
      const h = f.w / 2, d = f.ax === 'x' ? Math.hypot(Math.max(0, Math.abs(p.x - f.x) - h), p.z - f.z) : Math.hypot(p.x - f.x, Math.max(0, Math.abs(p.z - f.z) - h));
      if (d < bd) { bd = d; bf = f; }
    }
    if (bf) return { t: 'feat', f: bf };
    const pad = 6 / V.s, col = P.cols.find(c => p.x > c.x - pad && p.x < c.x + c.w + pad && p.z > c.z - pad && p.z < c.z + c.d + pad);
    if (col) return { t: 'col', c: col };
    // duvar
    const wt = (placeK ? 40 : 13) / V.s; let wall = null, wd = wt;
    for (const r of P.rooms) {
      const L = [['x', r.z, r.x, r.x + r.w], ['x', r.z + r.d, r.x, r.x + r.w], ['z', r.x, r.z, r.z + r.d], ['z', r.x + r.w, r.z, r.z + r.d]];
      for (const [ax, c, a, b] of L) {
        const pc = ax === 'x' ? p.z : p.x, pp = ax === 'x' ? p.x : p.z;
        if (pp < a - .01 || pp > b + .01) continue; const d = Math.abs(pc - c);
        if (d < wd) { wd = d; wall = { ax, c, pos: pp }; }
      }
    }
    const room = P.rooms.find(r => p.x > r.x && p.x < r.x + r.w && p.z > r.z && p.z < r.z + r.d) || null;
    if (room || wall) return { t: 'room', r: room, wall };
    return null;
  }

  // ---------- Islemler ----------
  function boundaryFeats(r) {
    return P.f.filter(f => {
      if (f.ax === 'x') return (eq(f.z, r.z) || eq(f.z, r.z + r.d)) && f.x > r.x - .01 && f.x < r.x + r.w + .01;
      return (eq(f.x, r.x) || eq(f.x, r.x + r.w)) && f.z > r.z - .01 && f.z < r.z + r.d + .01;
    });
  }
  function startMove(r, p) {
    const set = r.g ? [r] : [r, ...partsOf(r)], fs = new Set(); set.forEach(o => boundaryFeats(o).forEach(f => fs.add(f)));
    const cs = r.g ? [] : P.cols.filter(c => set.some(o => c.x + c.w / 2 > o.x && c.x + c.w / 2 < o.x + o.w && c.z + c.d / 2 > o.z && c.z + c.d / 2 < o.z + o.d));
    op = { t: 'move', r, set: set.map(o => ({ o, x: o.x, z: o.z })), p0: p, x0: r.x, z0: r.z, feats: [...fs].map(f => ({ f, x: f.x, z: f.z })), cols: cs.map(c => ({ c, x: c.x, z: c.z })), moved: true };
  }
  function doMove(p) {
    const r = op.r, tol = Math.max(.2, 12 / V.s);
    let nx = sn(op.x0 + p.x - op.p0.x), nz = sn(op.z0 + p.z - op.p0.z);
    const others = op.set.map(s => s.o), ex = edgesOf(others, 'x'), ez = edgesOf(others, 'z');
    const sx1 = edgeSnap(nx, ex, tol), sx2 = edgeSnap(nx + r.w, ex, tol) - r.w; nx = Math.abs(sx1 - nx) <= Math.abs(sx2 - nx) ? sx1 : sx2;
    const sz1 = edgeSnap(nz, ez, tol), sz2 = edgeSnap(nz + r.d, ez, tol) - r.d; nz = Math.abs(sz1 - nz) <= Math.abs(sz2 - nz) ? sz1 : sz2;
    nx = r2(nx); nz = r2(nz);
    const px = r.x, pz = r.z, test = (x, z) => { const dx = x - op.x0, dz = z - op.z0; for (const s of op.set) { s.o.x = r2(s.x + dx); s.o.z = r2(s.z + dz); } return !op.set.some(s => clash(s.o, others)); };
    if (!test(nx, nz)) { if (!test(nx, pz)) { if (!test(px, nz)) test(px, pz); } }
    const dx = r.x - op.x0, dz = r.z - op.z0;
    for (const o of op.cols) { o.c.x = r2(o.x + dx); o.c.z = r2(o.z + dz); }
    for (const o of op.feats) { o.f.x = r2(o.x + dx); o.f.z = r2(o.z + dz); }
  }
  function startResize(r, side) {
    const ax = side === 'W' || side === 'E' ? 'x' : 'z';
    const c = side === 'W' ? r.x : side === 'E' ? r.x + r.w : side === 'N' ? r.z : r.z + r.d;
    // ayni duvari paylasan komsular da birlikte hareket eder
    const link = [{ r, side }];
    for (const o of P.rooms) {
      if (o === r) continue;
      if (ax === 'x') {
        const ov = Math.min(r.z + r.d, o.z + o.d) - Math.max(r.z, o.z); if (ov < .05) continue;
        if (side === 'E' && eq(o.x, c)) link.push({ r: o, side: 'W' }); if (side === 'W' && eq(o.x + o.w, c)) link.push({ r: o, side: 'E' });
      } else {
        const ov = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x); if (ov < .05) continue;
        if (side === 'S' && eq(o.z, c)) link.push({ r: o, side: 'N' }); if (side === 'N' && eq(o.z + o.d, c)) link.push({ r: o, side: 'S' });
      }
    }
    const feats = P.f.filter(f => f.ax === (ax === 'x' ? 'z' : 'x') && eq(ax === 'x' ? f.x : f.z, c));
    op = { t: 'resize', ax, c, link: link.map(l => ({ ...l, x: l.r.x, z: l.r.z, w: l.r.w, d: l.r.d })), feats: feats.map(f => ({ f })), moved: true };
  }
  function doResize(p) {
    const tol = Math.max(.2, 12 / V.s), rs = op.link.map(l => l.r);
    let c = sn(op.ax === 'x' ? p.x : p.z); c = r2(edgeSnap(c, edgesOf(rs, op.ax), tol));
    const save = op.link.map(l => ({ l, x: l.r.x, z: l.r.z, w: l.r.w, d: l.r.d }));
    let ok = true;
    for (const l of op.link) {
      const r = l.r;
      r.x = l.x; r.z = l.z; r.w = l.w; r.d = l.d;
      if (l.side === 'E') r.w = r2(c - l.x); else if (l.side === 'W') { r.x = c; r.w = r2(l.x + l.w - c); }
      else if (l.side === 'S') r.d = r2(c - l.z); else { r.z = c; r.d = r2(l.z + l.d - c); }
      if (r.w < .6 || r.d < .6) ok = false;
    }
    if (ok) for (const l of op.link) if (clash(l.r, rs)) ok = false;
    if (!ok) { for (const s of save) Object.assign(s.l.r, { x: s.x, z: s.z, w: s.w, d: s.d }); return; }
    for (const o of op.feats) { if (op.ax === 'x') o.f.x = c; else o.f.z = c; }
  }
  function startCol(c, p) { op = { t: 'cmove', c, p0: p, x0: c.x, z0: c.z, moved: false }; }
  function doCol(p) {
    const c = op.c, tol = Math.max(.12, 10 / V.s), ex = edgesOf([], 'x'), ez = edgesOf([], 'z');
    let nx = sn(op.x0 + p.x - op.p0.x), nz = sn(op.z0 + p.z - op.p0.z);
    const a1 = edgeSnap(nx, ex, tol), a2 = edgeSnap(nx + c.w, ex, tol) - c.w; nx = Math.abs(a1 - nx) <= Math.abs(a2 - nx) ? a1 : a2;
    const b1 = edgeSnap(nz, ez, tol), b2 = edgeSnap(nz + c.d, ez, tol) - c.d; nz = Math.abs(b1 - nz) <= Math.abs(b2 - nz) ? b1 : b2;
    c.x = r2(nx); c.z = r2(nz);
  }
  function doColSize(p) {
    const c = op.c, s = op.side, tol = Math.max(.12, 10 / V.s);
    let v = sn(s === 'W' || s === 'E' ? p.x : p.z); v = r2(edgeSnap(v, edgesOf([], s === 'W' || s === 'E' ? 'x' : 'z'), tol));
    if (s === 'E') c.w = r2(Math.max(.1, v - c.x)); else if (s === 'W') { const x1 = c.x + c.w; c.x = Math.min(v, x1 - .1); c.w = r2(x1 - c.x); }
    else if (s === 'S') c.d = r2(Math.max(.1, v - c.z)); else { const z1 = c.z + c.d; c.z = Math.min(v, z1 - .1); c.d = r2(z1 - c.z); }
  }
  function placeStair(k, p) {
    if (k === 'stmv') { const c = movingSt; movingSt = null; if (!c) return; c.x = sn(p.x - c.w / 2); c.z = sn(p.z - c.d / 2); sel = { c }; commit(); render(); panel(); toast('Merdiven taşındı'); return; }
    const sp = k === 'spiral', w = sp ? 1.6 : 1, d = sp ? 1.6 : 3;
    const c = { x: sn(p.x - w / 2), z: sn(p.z - d / 2), w, d, st: 'N' }; if (sp) c.sp = 1;
    P.cols.push(c); sel = { c }; commit(); render(); panel();
    toast(P.cur === P.floors.length - 1 ? 'Merdiven eklendi. Üst kat yok: üstteki “+ Kat ekle” ile kat aç, merdiven oraya çıkar.' : 'Merdiven eklendi. Üst katta aynı yerde boşluk açıldı.');
  }
  function stairPicker() {
    const B2 = $('#peSheet');
    B2.innerHTML = `<div class="pr"><b class="pf">Hangi merdiven?</b><button class="btn" id="peCancel">Vazgeç</button></div><div class="pt big"><button data-k="stair"><i style="background:#b58a5e"></i>Düz merdiven (1 × 3 m)</button><button data-k="spiral"><i style="background:#6b4a33;border-radius:50%"></i>Döner merdiven (Ø 1,6 m)</button></div><p class="pn">Seç, sonra planda merdivenin olacağı yere dokun.</p>`;
    $('#peCancel').onclick = () => { setPlace(null); panel(); };
    B2.querySelectorAll('.pt button').forEach(b => b.onclick = () => setPlace(b.dataset.k));
  }
  function addCol(stair) {
    const r = sel && sel.r, W = svg.clientWidth, Hh = svg.clientHeight;
    const cx = r ? r.x + r.w / 2 : V.vx + W / 2 / V.s, cz = r ? r.z + r.d / 2 : V.vy + Hh / 2 / V.s;
    const w = stair ? 1 : .4, d = stair ? 3 : .4;
    const c = { x: sn(cx - w / 2), z: sn(cz - d / 2), w, d }; if (stair) c.st = 'N';
    P.cols.push(c); sel = { c }; commit(); render(); panel();
    toast(stair ? 'Merdiveni duvara yasla. Ok yukarı çıkış yönü; üst katta aynı yerde merdiven boşluğu açılır.' : 'Kolonu sürükle; duvara ve köşeye yapışır. Turuncu noktalardan boyutlandır.');
  }
  function renderFloors() {
    const el = $('#peFl'); if (!el) return;
    const n = P.floors.length, sub = i => n < 2 ? '' : i === 0 ? 'alt kat' : i === n - 1 ? 'üst kat' : 'ara kat';
    el.innerHTML = P.floors.map((f, i) => `<button data-i="${i}" class="${i === P.cur ? 'on' : ''}"><b>${flName(i)}</b>${sub(i) ? '<small>' + sub(i) + '</small>' : ''}</button>`).join('') + '<button data-i="add" class="add"><b>+ Kat ekle</b></button>';
  }
  function switchFloor(i) { setPlace(null); sync(); load(i); sel = null; closeMenuP(); renderFloors(); render(); panel(); }
  function addFloor() {
    const top = P.floors[P.floors.length - 1], hasSt = top.cols.some(c => c.st);
    dlg('Yeni kat ekle', `<p>${flName(P.floors.length)} nasıl başlasın?</p>${hasSt ? '' : '<p class="pn">Not: Üst kata çıkmak için alttaki kata bir merdiven ekleyeceksin (“+ Merdiven”).</p>'}`, [['Vazgeç', null], ['Boş kat', () => addFloorK('bos')], ['Teras katı', () => addFloorK('teras')], ['Alttakinin kopyası', () => addFloorK('kopya')]]);
  }
  function addFloorK(kind) {
    sync(); const top = P.floors[P.floors.length - 1];
    if (kind !== 'kopya') {
      const rs = top.rooms.filter(r => r.t !== 'bahce'); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of rs) { x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x + r.w); z0 = Math.min(z0, r.z); z1 = Math.max(z1, r.z + r.d); }
      const rooms = kind === 'teras' && rs.length ? [{ id: 'r' + Date.now().toString(36), n: 'Teras', t: 'teras', x: x0, z: z0, w: r2(x1 - x0), d: r2(z1 - z0) }] : [];
      P.floors.push({ rooms, f: [], cols: [] }); load(P.floors.length - 1); sel = null; commit(); renderFloors(); render(); panel();
      toast(kind === 'teras' ? 'Teras katı eklendi. İstersen içine oda çizebilirsin.' : flName(P.cur) + ' eklendi. Kesik çizgiler alttaki kat; “+ Oda ekle” ile odaları çiz.'); return;
    }
    const rooms = top.rooms.filter(r => r.t !== 'bahce').map(r => ({ ...r })), f = top.f.filter(x => x.k === 'win').map(x => ({ ...x }));
    P.floors.push({ rooms, f, cols: [] }); load(P.floors.length - 1); sel = null; commit(); renderFloors(); render(); panel();
    toast(flName(P.cur) + ' eklendi: alttaki katın odaları kopyalandı. Değiştir, kapıları ekle; alt kata “+ Merdiven” koymayı unutma.');
  }
  function delFloor() {
    if (!P.cur) return;
    dlg(flName(P.cur) + ' silinsin mi?', '<p>Bu kattaki odalar, kapılar ve merdivenler silinir.</p>', [['Vazgeç', null], ['Katı sil', () => { sync(); P.floors.splice(P.cur, 1); load(Math.min(P.cur, P.floors.length - 1)); sel = null; commit(); renderFloors(); render(); panel(); }]]);
  }
  function addPart(r) {
    const w = r2(clamp(Math.min(2, r.w * .5), .6, 3)), d = r2(clamp(Math.min(1.5, r.d * .5), .6, 3)), p = { id: r.id + '_p' + (partsOf(r).length + 1), n: r.n, t: r.t, x: 0, z: 0, w, d, g: r.id };
    const all = [r, ...partsOf(r)], cands = [];
    for (const o of all) cands.push([o.x + o.w, o.z], [o.x, o.z + o.d], [o.x + o.w - w, o.z + o.d], [o.x - w, o.z], [o.x, o.z - d], [o.x + o.w, o.z + o.d - d], [o.x - w, o.z + o.d - d], [o.x + o.w - w, o.z - d]);
    for (const [x, z] of cands) { p.x = r2(x); p.z = r2(z); if (!clash(p)) { P.rooms.push(p); sel = { r: p }; commit(); render(); panel(); ensureVisible(p); toast('Çıkıntı eklendi. Sürükleyip odanın istediğin kenarına yapıştır, noktalardan boyutlandır.'); return; } }
    toast('Odanın etrafında boş yer yok; önce yandaki odayı kaydır');
  }
  function startFeat(f, p) { op = { t: 'feat', f, p0: p, x0: f.x, z0: f.z, moved: false }; }
  function doFeat(p) {
    const f = op.f, c = f.ax === 'x' ? f.z : f.x, iv = lineIv(f.ax, c), h = f.w / 2;
    let pos = sn((f.ax === 'x' ? op.x0 : op.z0) + (f.ax === 'x' ? p.x - op.p0.x : p.z - op.p0.z));
    const seg = iv.find(v => pos >= v[0] - .3 && pos <= v[1] + .3) || iv[0];
    if (seg) pos = clamp(pos, seg[0] + h, seg[1] - h);
    if (f.ax === 'x') f.x = r2(pos); else f.z = r2(pos);
  }
  function addFeat(k, wall) {
    const iv = lineIv(wall.ax, wall.c), seg = iv.find(v => wall.pos >= v[0] - .02 && wall.pos <= v[1] + .02);
    if (!seg) return;
    let w = FW[k]; if (k === 'open') w = Math.min(seg[1] - seg[0], Math.max(1.2, w)); w = Math.min(w, r2(seg[1] - seg[0] - .1));
    if (w < .4) { toast('Bu duvar çok kısa'); return; }
    const pos = r2(clamp(sn(wall.pos), seg[0] + w / 2, seg[1] - w / 2));
    if (k === 'main') P.f = P.f.filter(f => f.k !== 'main');
    const f = wall.ax === 'x' ? { k, x: pos, z: r2(wall.c), ax: 'x', w: r2(w) } : { k, x: r2(wall.c), z: pos, ax: 'z', w: r2(w) };
    P.f.push(f); sel = { f }; commit(); render(); panel();
  }
  function newId(t) { let i = 1, id = t; while (P.rooms.some(r => r.id === id)) id = t + (++i); return id; }
  function newName(t) { const base = TN[t] || 'Oda', n = P.rooms.filter(r => r.t === t && !r.g).length; return n ? base + ' ' + (n + 1) : base; }
  function addRoom(t) {
    const d = TYPES.find(x => x[0] === t), r = { id: newId(t), n: newName(t), t, x: 0, z: 0, w: d[2], d: d[3] };
    const ref = (sel && sel.r) || null, b = bounds();
    const cands = [];
    if (ref) cands.push([ref.x + ref.w, ref.z], [ref.x, ref.z + ref.d], [ref.x - r.w, ref.z], [ref.x, ref.z - r.d]);
    if (P.rooms.length) cands.push([b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1 - r.d], [b.x0 - r.w, b.z0]); else cands.push([0, 0]);
    let placed = false;
    for (const [x, z] of cands) { r.x = r2(x); r.z = r2(z); if (!clash(r)) { placed = true; break; } }
    if (!placed) { r.x = r2(b.x1 + .5); r.z = r2(b.z0); }
    P.rooms.push(r); sel = { r }; commit(); render(); panel(); ensureVisible(r);
  }
  function ensureVisible(r) {
    const W = svg.clientWidth, Hh = svg.clientHeight, m = 20 / V.s, x0 = V.vx + m, x1 = V.vx + W / V.s - m, z0 = V.vy + 70 / V.s, z1 = V.vy + (Hh - 150) / V.s;
    if (r.x < x0 || r.x + r.w > x1 || r.z < z0 || r.z + r.d > z1) { fit(); render(); }
  }
  function splitRoom(r) {
    const vert = r.w >= r.d, a = { ...r }, b = { ...r, id: newId(r.t), n: newName(r.t) };
    if (vert) { a.w = sn(r.w / 2); b.x = r2(r.x + a.w); b.w = r2(r.w - a.w); } else { a.d = sn(r.d / 2); b.z = r2(r.z + a.d); b.d = r2(r.d - a.d); }
    Object.assign(r, a); P.rooms.push(b);
    const w = Math.min(.9, (vert ? r.d : r.w) - .2);
    if (w >= .5) P.f.push(vert ? { k: 'in', x: b.x, z: r2(r.z + Math.min(r.d / 2, .8)), ax: 'z', w } : { k: 'in', x: r2(r.x + Math.min(r.w / 2, .8)), z: b.z, ax: 'x', w });
    sel = { r: b }; commit(); render(); panel(); toast('Oda ikiye bölündü, arasına kapı kondu. Duvarı kenar noktasından kaydırabilirsin.');
  }
  function delRoom(r) {
    P.rooms = P.rooms.filter(o => o !== r && o.g !== r.id); P.f = P.f.filter(f => onWall(f)); sel = null; commit(); render(); panel();
  }

  // ---------- Isaretci ----------
  function down(e) {
    if (menu) closeMenuP();
    svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { op = null; const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s: V.s, vx: V.vx, vy: V.vy }; return; }
    if (ptrs.size > 2) return;
    const p = toW(e), h = hit(p);
    if (h && h.t === 'handle') startResize(h.r, h.side);
    else if (h && h.t === 'chandle') op = { t: 'csize', c: h.c, side: h.side, moved: true };
    else if (h && h.t === 'col') { sel = { c: h.c }; startCol(h.c, p); render(); panel(); }
    else if (h && h.t === 'feat') { sel = { f: h.f }; startFeat(h.f, p); render(); panel(); }
    else if (h && h.t === 'room') op = { t: 'pend', h, p0: p, moved: false };
    else op = { t: 'pan', p0: p, sx: e.clientX, sy: e.clientY, vx: V.vx, vy: V.vy, moved: false };
  }
  function move(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, rc = svg.getBoundingClientRect();
      const ns = clamp(pinch.s * d / pinch.d, 12, 220), wx = pinch.vx + (pinch.mx - rc.left) / pinch.s, wz = pinch.vy + (pinch.my - rc.top) / pinch.s;
      V.s = ns; V.vx = wx - (mx - rc.left) / ns; V.vy = wz - (my - rc.top) / ns; render(); return;
    }
    if (!op) return;
    const p = toW(e);
    if (op.t === 'pan') { if (Math.hypot(e.clientX - op.sx, e.clientY - op.sy) > 6) op.moved = true; V.vx = op.vx - (e.clientX - op.sx) / V.s; V.vy = op.vy - (e.clientY - op.sy) / V.s; render(); return; }
    if (op.t === 'pend') {
      if (Math.hypot(p.x - op.p0.x, p.z - op.p0.z) * V.s < 7) return;
      const r = op.h.r; if (!r) { op = { t: 'pan', p0: op.p0, sx: e.clientX, sy: e.clientY, vx: V.vx, vy: V.vy, moved: true }; return; }
      sel = { r }; startMove(r, op.p0); panel();
    }
    if (op.t === 'move') doMove(p);
    else if (op.t === 'resize') doResize(p);
    else if (op.t === 'cmove') { if (Math.hypot(p.x - op.p0.x, p.z - op.p0.z) * V.s > 4) op.moved = true; if (op.moved) doCol(p); }
    else if (op.t === 'csize') doColSize(p);
    else if (op.t === 'feat') { if (Math.hypot(p.x - op.p0.x, p.z - op.p0.z) * V.s > 4) op.moved = true; if (op.moved) doFeat(p); }
    render(); if (sel && sel.r) panelDims();
  }
  function up(e) {
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) pinch = null; op = null; return; }
    if (!op) return;
    const o = op; op = null;
    if (placeK && !o.moved && (o.t === 'pend' || o.t === 'pan') && /^(stair|spiral|stmv)$/.test(placeK)) { const k = placeK; setPlace(null); placeStair(k, o.p0); return; }
    if (placeK && !o.moved && (o.t === 'pend' || o.t === 'pan')) {
      const h = hit(o.p0), k = placeK;
      if (h && h.wall) { setPlace(null); addFeat(k, h.wall); toast(FN[k] + ' eklendi. Sürükleyerek duvar boyunca kaydırabilirsin.'); } else toast('Duvarın üstüne dokun (odaların kenar çizgileri)');
      return;
    }
    if (o.t === 'pend') {
      if (o.h.wall && (!o.h.r || !sel || sel.r !== o.h.r || true)) { openWallMenu(o.h.wall, e.clientX, e.clientY, o.h.r); return; }
      sel = o.h.r ? { r: o.h.r } : null; render(); panel(); return;
    }
    if (o.t === 'pan') { if (!o.moved) { sel = null; render(); panel(); } return; }
    if (o.moved) { commit(); panel(); }
  }
  function wheel(e) {
    e.preventDefault(); const rc = svg.getBoundingClientRect(), wx = V.vx + (e.clientX - rc.left) / V.s, wz = V.vy + (e.clientY - rc.top) / V.s;
    V.s = clamp(V.s * Math.exp(-e.deltaY * .0015), 12, 220); V.vx = wx - (e.clientX - rc.left) / V.s; V.vy = wz - (e.clientY - rc.top) / V.s; render();
  }

  // ---------- Duvar menusu ----------
  function openWallMenu(wall, cx, cy, room) {
    closeMenuP();
    const m = document.createElement('div'); m.className = 'pmenu'; menu = m;
    m.innerHTML = `<p>Bu duvara ekle</p>${FK.map(f => `<button data-k="${f[0]}"><i style="background:${FC[f[0]]}"></i>${f[1]}</button>`).join('')}${room ? `<button data-k="_room" class="sub2">“${esc(room.n)}” odasını seç</button>` : ''}`;
    $('#pe').appendChild(m);
    const W = innerWidth, Hh = innerHeight, mw = m.offsetWidth, mh = m.offsetHeight;
    m.style.left = clamp(cx - mw / 2, 8, W - mw - 8) + 'px'; m.style.top = clamp(cy + 14, 60, Hh - mh - 8) + 'px';
    m.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return; closeMenuP();
      if (b.dataset.k === '_room') { sel = { r: room }; render(); panel(); return; }
      addFeat(b.dataset.k, wall);
    };
    sel = null; render(); panel();
  }
  function closeMenuP() { if (menu) { menu.remove(); menu = null; } }

  // ---------- Alt panel ----------
  function panel() {
    const B = $('#peSheet');
    if (sel && sel.c && sel.c.st) {
      const c = sel.c;
      B.innerHTML = `<div class="pr"><b class="pf">Merdiven</b><button class="btn warn" id="peCDel">Sil</button><button class="btn dk" id="peOk" aria-label="Tamam">✓</button></div>
        <div class="pt"><button id="peStMv" class="on">📍 Yerini seç</button><button data-sp="0" class="${c.sp ? '' : 'on'}">Düz</button><button data-sp="1" class="${c.sp ? 'on' : ''}">Döner</button></div>
        ${c.sp ? '' : `<div class="pt">${[['N', '↑ Yukarı'], ['S', '↓ Aşağı'], ['W', '← Sola'], ['E', '→ Sağa']].map(d => `<button data-d="${d[0]}" class="${d[0] === c.st ? 'on' : ''}">Çıkış ${d[1]}</button>`).join('')}</div>`}
        <div class="pr dims"><label>En <input id="peCW" type="number" inputmode="decimal" step="0.1" min="0.6" value="${c.w}"> m</label><label>Boy <input id="peCD" type="number" inputmode="decimal" step="0.1" min="1" value="${c.d}"> m</label></div>
        <p class="pn">Bu kattan üst kata çıkar; üst katta aynı yere merdiven boşluğu açılır. 3D'de merdivene dokununca kat değişir.</p>`;
      $('#peCDel').onclick = () => { P.cols = P.cols.filter(x => x !== c); sel = null; commit(); render(); panel(); };
      $('#peOk').onclick = () => { sel = null; render(); panel(); };

      $('#peStMv').onclick = () => { movingSt = c; setPlace('stmv'); };
      B.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { const sp = b.dataset.sp === '1'; if (!!c.sp === sp) return; const cx = c.x + c.w / 2, cz = c.z + c.d / 2; if (sp) { c.sp = 1; c.w = c.d = 1.6; } else { delete c.sp; const al = c.st === 'N' || c.st === 'S'; c.w = al ? 1 : 3; c.d = al ? 3 : 1; } c.x = sn(cx - c.w / 2); c.z = sn(cz - c.d / 2); commit(); render(); panel(); });
      B.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const was = c.st === 'N' || c.st === 'S', now = b.dataset.d === 'N' || b.dataset.d === 'S'; if (was !== now) { const t = c.w; c.w = c.d; c.d = t; } c.st = b.dataset.d; commit(); render(); panel(); });
      const cd = (k, el) => { const v = r2(parseFloat(String(el.value).replace(',', '.'))); if (v >= .5 && v <= 10) { c[k] = v; commit(); render(); } };
      $('#peCW').onchange = () => cd('w', $('#peCW')); $('#peCD').onchange = () => cd('d', $('#peCD'));
      B.hidden = false; return;
    }
    if (sel && sel.c) {
      const c = sel.c;
      B.innerHTML = `<div class="pr"><b class="pf">Kolon</b><button class="btn warn" id="peCDel">Sil</button><button class="btn dk" id="peOk" aria-label="Tamam">✓</button></div>
        <div class="pr dims"><label>En <input id="peCW" type="number" inputmode="decimal" step="0.05" min="0.1" value="${c.w}"> m</label><label>Boy <input id="peCD" type="number" inputmode="decimal" step="0.05" min="0.1" value="${c.d}"> m</label></div>
        <p class="pn">Kolon tavana kadar çıkar. Duvar kenarına koyarsan duvar çıkıntısı (girinti) olarak da kullanabilirsin.</p>`;
      $('#peCDel').onclick = () => { P.cols = P.cols.filter(x => x !== c); sel = null; commit(); render(); panel(); };
      $('#peOk').onclick = () => { sel = null; render(); panel(); };
      const cd = (k, el) => { const v = r2(parseFloat(String(el.value).replace(',', '.'))); if (v >= .1 && v <= 10) { c[k] = v; commit(); render(); } };
      $('#peCW').onchange = () => cd('w', $('#peCW')); $('#peCD').onchange = () => cd('d', $('#peCD'));
      B.hidden = false; return;
    }
    if (sel && sel.r && sel.r.g) {
      const r = sel.r, m = mainOf(r);
      B.innerHTML = `<div class="pr"><b class="pf">${esc(m.n)} · çıkıntı</b><button class="btn" id="peMain">Ana oda</button><button class="btn warn" id="peDel">Sil</button><button class="btn dk" id="peOk" aria-label="Tamam">✓</button></div>
        <div class="pr dims"><label>Genişlik <input id="peW" type="number" inputmode="decimal" step="0.1" min="0.6" value="${r.w}"> m</label><label>Derinlik <input id="peD" type="number" inputmode="decimal" step="0.1" min="0.6" value="${r.d}"> m</label></div>
        <p class="pn">Bu parça ${esc(m.n)} odasının devamı; arada duvar olmaz. Böylece L şekli ya da çıkıntı yaparsın.</p>`;
      $('#peMain').onclick = () => { sel = { r: m }; render(); panel(); };
      $('#peDel').onclick = () => { P.rooms = P.rooms.filter(o => o !== r); P.f = P.f.filter(f => onWall(f)); sel = { r: m }; commit(); render(); panel(); };
      $('#peOk').onclick = () => { sel = null; render(); panel(); };
      const dim = (k, el) => { const v = r2(parseFloat(String(el.value).replace(',', '.'))); if (!(v >= .6 && v <= 30)) { panelDims(); return; } const o = r[k]; r[k] = v; if (clash(r)) { r[k] = o; toast('Yanındaki odaya çarpıyor'); panelDims(); return; } commit(); render(); };
      $('#peW').onchange = () => dim('w', $('#peW')); $('#peD').onchange = () => dim('d', $('#peD'));
      B.hidden = false; return;
    }
    if (sel && sel.r) {
      const r = sel.r;
      B.innerHTML = `<div class="pr"><input id="peRn" value="${esc(r.n)}" aria-label="Oda adı" maxlength="24"><button class="btn pri" id="peFeat2">+ Kapı / Pencere</button><button class="btn" id="pePart" title="L şekli / çıkıntı">+ Çıkıntı (L)</button><button class="btn" id="peSplit" title="İkiye böl">İkiye böl</button><button class="btn warn" id="peDel">Sil</button><button class="btn dk" id="peOk" aria-label="Tamam">✓</button></div>
        <div class="pt">${TYPES.map(t => `<button data-t="${t[0]}" class="${t[0] === r.t ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
        <div class="pr dims"><label>Genişlik <input id="peW" type="number" inputmode="decimal" step="0.1" min="0.6" value="${r.w}"> m</label><label>Derinlik <input id="peD" type="number" inputmode="decimal" step="0.1" min="0.6" value="${r.d}"> m</label></div>`;
      $('#peRn').onchange = () => { r.n = $('#peRn').value.trim() || TN[r.t]; partsOf(r).forEach(p => p.n = r.n); commit(); render(); };
      $('#peSplit').onclick = () => splitRoom(r);
      $('#pePart').onclick = () => addPart(r);
      $('#peFeat2').onclick = featPicker;
      $('#peDel').onclick = () => delRoom(r);
      $('#peOk').onclick = () => { sel = null; render(); panel(); };
      B.querySelectorAll('.pt button').forEach(b => b.onclick = () => { const old = TN[r.t]; r.t = b.dataset.t; if (r.n === old || /^(Salon|Yatak odası|Mutfak|Banyo|Antre|Koridor|Balkon|Kiler|Bahçe)( \d+)?$/.test(r.n)) r.n = newName(r.t); partsOf(r).forEach(p => { p.t = r.t; p.n = r.n; }); commit(); render(); panel(); });
      const dim = (k, el) => { const v = r2(parseFloat(String(el.value).replace(',', '.'))); if (!(v >= .6 && v <= 30)) { panelDims(); return; } const o = r[k]; r[k] = v; if (clash(r)) { r[k] = o; toast('Yanındaki odaya çarpıyor; önce onu kaydır'); panelDims(); return; } boundaryFeats(r); P.f = P.f.slice(); commit(); render(); };
      $('#peW').onchange = () => dim('w', $('#peW')); $('#peD').onchange = () => dim('d', $('#peD'));
      B.hidden = false;
    } else if (sel && sel.f) {
      const f = sel.f;
      B.innerHTML = `<div class="pr"><b class="pf">${FN[f.k]}</b><label class="fw">Genişlik <input id="peFW" type="number" inputmode="decimal" step="0.1" min="0.4" value="${f.w}"> m</label><button class="btn warn" id="peFDel">Sil</button><button class="btn dk" id="peOk" aria-label="Tamam">✓</button></div>
        <div class="pt">${FK.map(k => `<button data-k="${k[0]}" class="${k[0] === f.k ? 'on' : ''}">${k[1]}</button>`).join('')}</div>
        <p class="pn">Sürükleyerek duvar boyunca kaydır.${onWall(f) ? '' : ' <b style="color:#e5484d">Bu öğe bir duvarın üstünde değil, kaydedilmez.</b>'}</p>`;
      $('#peFDel').onclick = () => { P.f = P.f.filter(x => x !== f); sel = null; commit(); render(); panel(); };
      $('#peOk').onclick = () => { sel = null; render(); panel(); };
      $('#peFW').onchange = () => {
        const v = r2(parseFloat(String($('#peFW').value).replace(',', '.'))); if (!(v >= .4 && v <= 12)) return;
        const o = f.w; f.w = v; if (!onWall(f)) { f.w = o; toast('Duvar bu kadar uzun değil'); $('#peFW').value = o; return; } commit(); render();
      };
      B.querySelectorAll('.pt button').forEach(b => b.onclick = () => { if (b.dataset.k === 'main') P.f = P.f.filter(x => x === f || x.k !== 'main'); f.k = b.dataset.k; commit(); render(); panel(); });
      B.hidden = false;
    } else {
      B.innerHTML = `<div class="pr"><button class="btn pri" id="peAdd">+ Oda ekle</button><button class="btn pri" id="peFeat">+ Kapı / Pencere</button><button class="btn" id="peCol">+ Kolon</button><button class="btn" id="peSt">+ Merdiven</button>${P.cur ? '<button class="btn warn" id="peFlDel">Katı sil</button>' : ''}<span class="pn">Odaya dokun: seç · sürükle: taşı · iki parmak: yakınlaştır</span></div>`;
      $('#peFeat').onclick = featPicker;
      $('#peCol').onclick = () => addCol(false); $('#peSt').onclick = stairPicker; if ($('#peFlDel')) $('#peFlDel').onclick = delFloor;
      $('#peAdd').onclick = () => {
        const B2 = $('#peSheet');
        B2.innerHTML = `<div class="pr"><b class="pf">Hangi oda?</b><button class="btn" id="peCancel">Vazgeç</button></div><div class="pt big">${TYPES.map(t => `<button data-t="${t[0]}"><i style="background:${api().RC[t[0]]}"></i>${t[1]}</button>`).join('')}</div>`;
        $('#peCancel').onclick = panel;
        B2.querySelectorAll('.pt button').forEach(b => b.onclick = () => addRoom(b.dataset.t));
      };
      B.hidden = false;
    }
  }
  function featPicker() {
    const B2 = $('#peSheet');
    B2.innerHTML = `<div class="pr"><b class="pf">Ne ekleyelim?</b><button class="btn" id="peCancel">Vazgeç</button></div><div class="pt big">${FK.map(f => `<button data-k="${f[0]}"><i style="background:${FC[f[0]]}"></i>${f[1]}</button>`).join('')}</div><p class="pn">Seç, sonra planda eklemek istediğin duvara dokun.</p>`;
    $('#peCancel').onclick = () => { setPlace(null); panel(); };
    B2.querySelectorAll('.pt button').forEach(b => b.onclick = () => setPlace(b.dataset.k));
  }
  function setPlace(k) {
    placeK = k; $('#pe').classList.toggle('placing', !!k); sel = null; render();
    const B = $('#peSheet');
    if (k && /^(stair|spiral|stmv)$/.test(k)) { B.innerHTML = `<div class="pr"><b class="pf">${k === 'stmv' ? 'Merdivenin yeni yerine dokun' : (k === 'spiral' ? 'Döner merdiven' : 'Merdiven') + ': yerine dokun'}</b><button class="btn" id="peCancel">Vazgeç</button></div><p class="pn">Planda merdivenin ortası olacak noktaya dokun. Sonra sürükleyerek de kaydırabilirsin.</p>`; $('#peCancel').onclick = () => { movingSt = null; setPlace(null); panel(); }; B.hidden = false; return; }
    if (k) { B.innerHTML = `<div class="pr"><b class="pf">${FN[k]}: şimdi bir duvara dokun</b><button class="btn" id="peCancel">Vazgeç</button></div><p class="pn">Turuncu çizgiler duvarlar. İki oda arasındaki duvara kapı, dış duvara pencere ya da giriş kapısı koyabilirsin.</p>`; $('#peCancel').onclick = () => { setPlace(null); panel(); }; }
  }
  function panelDims() { const w = $('#peW'), d = $('#peD'); if (w && sel && sel.r && document.activeElement !== w) w.value = sel.r.w; if (d && sel && sel.r && document.activeElement !== d) d.value = sel.r.d; }
  function toast(t) { const el = $('#peToast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }

  // ---------- Kontrol ve 3D ----------
  function check() {
    sync(); const cur = P.cur, out = [];
    P.floors.forEach((fl, i) => { load(i); const pre = P.floors.length > 1 ? flName(i) + ': ' : ''; checkFloor(i).forEach(w => out.push(pre + w)); });
    load(cur); return out;
  }
  function checkFloor(fi) {
    const warn = [], ok = P.f.filter(onWall), bad = P.f.length - ok.length;
    if (!P.rooms.length) return [fi ? 'Bu katta oda yok.' : 'Hiç oda yok. Önce “Oda ekle” ile odaları yerleştir.'];
    const inR = (x, z) => P.rooms.find(r => x > r.x - .01 && x < r.x + r.w + .01 && z > r.z - .01 && z < r.z + r.d + .01);
    const below = fi ? P.floors[fi - 1].cols.filter(c => c.st) : [];
    if (fi && !below.length) warn.push('Bu kata çıkan merdiven yok. Alt kata “+ Merdiven” ekle.');
    for (const s of below) { const v = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[s.st], hl = (s.st === 'N' || s.st === 'S' ? s.d : s.w) / 2 + .4; if (!inR(s.x + s.w / 2 + v[0] * hl, s.z + s.d / 2 + v[1] * hl)) warn.push('Merdivenin çıktığı yerde oda yok; merdivenin önüne bir oda ya da koridor koy.'); }
    if (P.cols.some(c => c.st) && fi === P.floors.length - 1) warn.push('Merdiven var ama üstte kat yok. Üstteki “+ Kat” ile kat ekle.');
    const main = fi ? null : ok.find(f => f.k === 'main');
    if (!fi && !main) warn.push('Giriş kapısı yok. Dış duvara dokunup “Giriş kapısı” ekle.');
    // baglanti: kapi ve gecislerden odalar arasi
    const at = (f, r) => f.ax === 'x' ? (eq(f.z, r.z) || eq(f.z, r.z + r.d)) && f.x > r.x - .01 && f.x < r.x + r.w + .01 : (eq(f.x, r.x) || eq(f.x, r.x + r.w)) && f.z > r.z - .01 && f.z < r.z + r.d + .01;
    const bs = below[0], start = main ? P.rooms.find(r => at(main, r)) : bs ? (inR(bs.x + bs.w / 2, bs.z + bs.d / 2) || P.rooms.find(r => overlapR(r, bs)) || P.rooms[0]) : (P.rooms.find(r => r.t === 'antre') || P.rooms.find(r => r.t === 'salon') || P.rooms[0]);
    if (start) {
      const seen = new Set([start]), q = [start];
      while (q.length) {
        const r = q.shift();
        for (const o of P.rooms) if (!seen.has(o) && o !== r && grp(o) === grp(r)) { seen.add(o); q.push(o); }
        for (const f of ok) { if (f.k === 'win' || f.k === 'main' || !at(f, r)) continue; for (const o of P.rooms) if (!seen.has(o) && o !== r && at(f, o)) { seen.add(o); q.push(o); } }
      }
      const un = P.rooms.filter(r => !seen.has(r) && !r.g);
      if (un.length) warn.push('Şu odalara girilemiyor (kapı ya da geçiş yok): ' + un.map(r => r.n).join(', ') + '. İki oda arasındaki duvara dokunup kapı ekle.');
    }
    if (bad) warn.push(bad + ' kapı/pencere bir duvarın üstünde değil (kırmızı); kaydedilmeyecek.');
    return warn;
  }
  function go3d() {
    closeMenuP();
    const w = check();
    if (!P.floors[0].rooms.length) { toast('Zemin katta hiç oda yok'); return; }
    const finish = () => { store(); api().saved(P.id); location.hash = P.cur && P.rooms.length ? P.id + '-k' + P.cur : P.id; };
    if (!w.length) return finish();
    dlg('Kontrol', w.map(x => `<p>• ${esc(x)}</p>`).join(''), [['Düzelt', null], ['Yine de 3D\'de aç', finish]]);
  }
  function dlg(title, html, btns) {
    const d = document.createElement('div'); d.className = 'dlg'; d.innerHTML = `<div class="dlgc"><h3>${esc(title)}</h3><div class="pdb">${html}</div><div class="row">${btns.map((b, i) => `<button class="btn ${i === btns.length - 1 ? 'pri' : ''}" data-i="${i}">${esc(b[0])}</button>`).join('')}</div></div>`;
    $('#pe').appendChild(d);
    d.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { d.remove(); const fn = btns[+b.dataset.i][1]; if (fn) fn(); } else if (e.target === d && btns[0][1] === null) d.remove(); };
    return d;
  }

  // ---------- Baslangic ----------
  function startDialog() {
    const T = api().plans();
    const d = dlg('Nasıl başlayalım?', `<p class="pn">Evine en çok benzeyen daireyi seç, sonra odaları kendi evine göre değiştir. Ya da boş sayfadan başla.</p>
      <div class="ptl"><button data-key="" class="pti"><div class="blank">+</div><b>Boş sayfa</b><span>Sadece salonla başla</span></button>${T.map(t => `<button data-key="${t.key}" class="pti">${api().miniPlan(t.plan)}<b>${esc(t.k)}</b><span>${esc(t.n)}</span></button>`).join('')}</div>`, [['Vazgeç', () => { location.hash = ''; }]]);
    d.querySelector('.ptl').onclick = e => {
      const b = e.target.closest('button[data-key]'); if (!b) return; d.remove();
      const k = b.dataset.key;
      P.cols = [];
      if (!k) { P.rooms = [{ id: 'salon', n: 'Salon', t: 'salon', x: 0, z: 0, w: 5, d: 4 }]; P.f = []; }
      else {
        const t = T.find(x => x.key === k).plan;
        P.rooms = t.rooms.map(r => ({ id: r.id, n: r.n, t: r.t, x: r.x, z: r.z, w: r.w, d: r.d }));
        P.f = t.doors.map(d => ({ k: d.k, x: d.x, z: d.z, ax: d.ax, w: d.w }))
          .concat(t.open.map(o => { const isX = Math.abs(o[1] - o[3]) < .01; return isX ? { k: 'open', x: r2((o[0] + o[2]) / 2), z: o[1], ax: 'x', w: r2(Math.abs(o[2] - o[0])) } : { k: 'open', x: o[0], z: r2((o[1] + o[3]) / 2), ax: 'z', w: r2(Math.abs(o[3] - o[1])) }; }))
          .concat(api().autoWin(k).map(w => ({ k: 'win', ...w })));
        P.name = 'Evimiz (' + T.find(x => x.key === k).k + ')';
        $('#peName').value = P.name;
      }
      P.floors = []; P.cur = 0; sync(); renderFloors();
      hist = []; hi = -1; commit(); store(); history.replaceState(null, '', '#ciz-' + P.id);
      fit(); render(); panel();
      toast('Odaya dokunup sürükle, kenar noktalarından boyutlandır');
    };
  }

  // ---------- Kur ----------
  function build() {
    if (built) return; built = true;
    const pe = $('#pe');
    pe.innerHTML = `<svg id="peSvg" xmlns="http://www.w3.org/2000/svg"><g id="peRoot"></g></svg>
      <div class="ptop"><button class="tb" id="peBack" aria-label="Geri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button>
      <input id="peName" class="pname" maxlength="30" aria-label="Evin adı" placeholder="Evin adı">
      <button class="tb" id="peUndo" aria-label="Geri al"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg></button>
      <button class="tb" id="peRedo" aria-label="Yinele"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></svg></button>
      <button class="tb" id="peFit" aria-label="Sığdır"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
      <button class="tb go" id="pe3d">3D'de aç</button></div>
      <div id="peFl" class="pfl"></div><div id="peSheet"></div><div id="peToast"></div>`;
    svg = $('#peSvg'); root = $('#peRoot');
    svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('wheel', wheel, { passive: false });
    $('#peBack').onclick = () => { store(); location.hash = ''; };
    $('#peUndo').onclick = () => undo(-1); $('#peRedo').onclick = () => undo(1);
    $('#peFit').onclick = () => { fit(); render(); };
    $('#pe3d').onclick = go3d;
    $('#peFl').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i === 'add') addFloor(); else switchFloor(+b.dataset.i); };
    $('#peName').onchange = () => { P.name = $('#peName').value.trim() || 'Evimiz'; commit(); };
    addEventListener('resize', () => { if (!$('#pe').hidden) render(); });
    addEventListener('keydown', e => {
      if ($('#pe').hidden || /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(e.shiftKey ? 1 : -1); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); if (sel.r) delRoom(sel.r); else if (sel.c) { P.cols = P.cols.filter(x => x !== sel.c); sel = null; commit(); render(); panel(); } else { P.f = P.f.filter(x => x !== sel.f); sel = null; commit(); render(); panel(); } }
      if (e.key === 'Escape') { sel = null; closeMenuP(); render(); panel(); }
    });
  }
  window.YVCiz = {
    open(id) {
      build(); $('#pe').hidden = false; placeK = null; $('#pe').classList.remove('placing'); sel = null; op = null; ptrs.clear(); pinch = null; closeMenuP();
      const L = api().get(api().CUSTK) || [], rec = id && L.find(x => x.id === id);
      if (rec) { P = fromRec(rec); }
      else P = { id: 'ev-' + Date.now().toString(36), name: 'Evimiz', rooms: [], f: [], cols: [] };
      if (!P.cols) P.cols = [];
      if (!P.floors) { P.floors = []; P.cur = 0; sync(); }
      renderFloors();
      $('#peName').value = P.name;
      hist = [snap()]; hi = 0; updUndo();
      requestAnimationFrame(() => { fit(); render(); panel(); if (!rec) startDialog(); });
    },
    close() { const pe = $('#pe'); if (pe && !pe.hidden) { if (P && P.rooms.length) store(); pe.hidden = true; closeMenuP(); pe.querySelectorAll('.dlg').forEach(d => d.remove()); } }
  };
})();
