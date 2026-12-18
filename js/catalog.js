// Yuvam - esya katalogu. Her esya three.js ile kodla modellenir (harici model dosyasi yok, tamamen ucretsiz).
// Esya yerel koordinat: merkez x=0,z=0, taban y=0, on yuz +z yonunde.
(function () {
  const T = THREE, PI = Math.PI;
  const YV = window.YV = { metals: [], env: null };

  // ---------- Renk paletleri ----------
  const PAL = YV.PAL = {
    fab: [['Gri', '#8c9096'], ['Açık gri', '#c4c6c8'], ['Bej', '#cdbba1'], ['Krem', '#e8dfcf'], ['Antrasit', '#4a4d52'], ['Lacivert', '#2f3b5c'], ['Zümrüt', '#2f6b57'], ['Hardal', '#c99a2e'], ['Kiremit', '#b5573b'], ['Pudra', '#d9aaa6'], ['Bordo', '#6e2633'], ['Petrol', '#1f5560'], ['Adaçayı', '#93a58c'], ['Taba deri', '#8b5a36'], ['Siyah deri', '#2b2725'], ['Beyaz', '#f1efea']],
    wood: [['Meşe', '#c49a6c'], ['Açık meşe', '#d8b98e'], ['Ceviz', '#6b4a33'], ['Sonoma', '#b8956a'], ['Venge', '#4a3426'], ['Beyaz', '#f2f0ea'], ['Siyah', '#2a2a2a'], ['Antrasit', '#3b3f45'], ['Hasır', '#c9a46a']],
    lam: [['Parlak beyaz', '#f4f4f2'], ['Kaşmir', '#d6cbb8'], ['Açık gri', '#c9cbcc'], ['Antrasit', '#41454b'], ['Adaçayı', '#9aab95'], ['Zeytin', '#6d6f4b'], ['Lacivert', '#283a57'], ['Bordo', '#6b2a35'], ['Ceviz', '#6b4a33'], ['Meşe', '#c49a6c'], ['Siyah mat', '#262626'], ['Toz pembe', '#d8b0aa']],
    met: [['Krom', '#d9dde2'], ['Inox', '#b9bec4'], ['Siyah mat', '#2a2a2a'], ['Altın', '#d1a84f'], ['Bakır', '#b87333'], ['Füme', '#5b5e63'], ['Beyaz', '#eeeeee']],
    stone: [['Beyaz mermer', '#ecebe7'], ['Calacatta', '#f1ece3'], ['Siyah granit', '#2b2b2d'], ['Gri kuvars', '#9a9a9a'], ['Bej traverten', '#d8c7a8'], ['Beton', '#8f8c87'], ['Masif ahşap', '#a8774a'], ['Yeşil mermer', '#2f5a4b'], ['Bordo mermer', '#6a3b36']],
    app: [['Inox', '#c3c7cb'], ['Beyaz', '#f2f2f2'], ['Siyah', '#1f1f21'], ['Krem (retro)', '#efe3c4'], ['Kırmızı (retro)', '#b8302c'], ['Mint (retro)', '#a9d6c4'], ['Pastel mavi', '#a9c2dc']],
    col: [['Beyaz', '#f4f4f2'], ['Siyah', '#222222'], ['Gri', '#8c9096'], ['Bej', '#cdbba1'], ['Kiremit', '#b5573b'], ['Hardal', '#c99a2e'], ['Zümrüt', '#2f6b57'], ['Lacivert', '#2f3b5c'], ['Pudra', '#d9aaa6'], ['Mor', '#5e4a7a'], ['Turkuaz', '#2a9d9b'], ['Bordo', '#6e2633'], ['Krem', '#efe5d0'], ['Kahve', '#6b4a33']],
    pot: [['Beyaz', '#f0eeea'], ['Terrakota', '#b8653f'], ['Antrasit', '#3e4045'], ['Hasır', '#c9a46a'], ['Siyah', '#222222'], ['Yeşil', '#4f6b52']],
    plant: [['Yeşil', '#3f7a3a'], ['Koyu yeşil', '#2d5a2b'], ['Açık yeşil', '#6fa04a'], ['Gri yeşil', '#7d9473']],
    porc: [['Beyaz', '#f7f7f5'], ['Siyah mat', '#2a2a2a'], ['Gri', '#a9abad'], ['Bej', '#ddd2c0']]
  };

  // ---------- Malzeme ----------
  const mc = new Map();
  function mat(t, c, ex) {
    const k = t + c + (ex ? JSON.stringify(ex) : '');
    let m = mc.get(k); if (m) return m;
    const p = { color: c, roughness: .75, metalness: 0 };
    if (t === 'fab') p.roughness = .95;
    if (t === 'wood') p.roughness = .62;
    if (t === 'lam') p.roughness = .38;
    if (t === 'stone') p.roughness = .22;
    if (t === 'porc') p.roughness = .12;
    if (t === 'met') { p.roughness = .22; p.metalness = .85; }
    if (t === 'app') { p.roughness = .28; p.metalness = (c === '#c3c7cb') ? .75 : .15; }
    if (t === 'glass') { p.transparent = true; p.opacity = .28; p.roughness = .04; p.metalness = .3; p.depthWrite = false; }
    if (t === 'mirror') { p.roughness = .02; p.metalness = 1; }
    Object.assign(p, ex || {});
    m = new T.MeshStandardMaterial(p);
    if (p.metalness > .3) { m.envMap = YV.env; m.envMapIntensity = YV.envI || 1; YV.metals.push(m); }
    mc.set(k, m); return m;
  }
  YV.mat = mat;
  const lampM = on => mat('lamp', '#fff6e0', { emissive: '#ffd9a0', emissiveIntensity: on ? 1.1 : 0, roughness: .5 });
  const blk = () => mat('p', '#18181a', { roughness: .4 });
  const porc = (c = '#f7f7f5') => mat('porc', c);

  // ---------- Kanvas dokulari ----------
  const tc = new Map();
  function ctex(k, w, h, draw, rep) {
    let t = tc.get(k); if (t) return t;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    t = new T.CanvasTexture(c); t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    tc.set(k, t); return t;
  }
  YV.ctex = ctex;
  function rnd(seed) { let s = (Math.abs(seed | 0) % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  YV.rnd = rnd;

  // ---------- Geometri yardimcilari ----------
  const gc = new Map();
  const G = (k, f) => { let g = gc.get(k); if (!g) { g = f(); gc.set(k, g); } return g; };
  const r3 = v => Math.round(v * 1000) / 1000;
  function box(g, m, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    const me = new T.Mesh(G('b' + r3(w) + ',' + r3(h) + ',' + r3(d), () => new T.BoxGeometry(w, h, d)), m);
    me.position.set(x, y + h / 2, z); if (ry) me.rotation.y = ry; g.add(me); return me;
  }
  function rrect(s, hw, hh, cr) {
    s.moveTo(-hw + cr, -hh); s.lineTo(hw - cr, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    s.lineTo(hw, hh - cr); s.quadraticCurveTo(hw, hh, hw - cr, hh); s.lineTo(-hw + cr, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - cr); s.lineTo(-hw, -hh + cr); s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  }
  function rbox(g, m, w, h, d, x = 0, y = 0, z = 0, r = .04) {
    r = Math.max(.004, Math.min(r, w * .45, h * .45, d * .45));
    const geo = G('r' + r3(w) + ',' + r3(h) + ',' + r3(d) + ',' + r3(r), () => {
      const bs = r * .5, bt = r, s = new T.Shape();
      rrect(s, w / 2 - bs, h / 2 - bs, Math.min(r * .5, w / 2 - bs - .001, h / 2 - bs - .001));
      const dep = Math.max(.002, d - 2 * bt);
      const gg = new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 2, curveSegments: 3 });
      gg.translate(0, 0, -dep / 2); return gg;
    });
    const me = new T.Mesh(geo, m); me.position.set(x, y + h / 2, z); g.add(me); return me;
  }
  function cyl(g, m, rt, rb, h, x = 0, y = 0, z = 0, s = 24) {
    const me = new T.Mesh(G('c' + r3(rt) + ',' + r3(rb) + ',' + r3(h) + ',' + s, () => new T.CylinderGeometry(rt, rb, h, s)), m);
    me.position.set(x, y + h / 2, z); g.add(me); return me;
  }
  function sph(g, m, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const me = new T.Mesh(G('s' + r3(r), () => new T.SphereGeometry(r, 20, 14)), m);
    me.position.set(x, y, z); me.scale.set(sx, sy, sz); g.add(me); return me;
  }
  function tor(g, m, R, r, x, y, z, arc = PI * 2, rx = 0, ry = 0, rz = 0) {
    const me = new T.Mesh(G('t' + r3(R) + ',' + r3(r) + ',' + r3(arc), () => new T.TorusGeometry(R, r, 8, 32, arc)), m);
    me.position.set(x, y, z); me.rotation.set(rx, ry, rz); g.add(me); return me;
  }
  function plane(g, m, w, h, x, y, z, ry = 0) {
    const me = new T.Mesh(G('p' + r3(w) + ',' + r3(h), () => new T.PlaneGeometry(w, h)), m);
    me.position.set(x, y, z); me.rotation.y = ry; g.add(me); return me;
  }
  // yatay silindir (x ekseni boyunca)
  function cylX(g, m, r, len, x, y, z, s = 16) { const c = cyl(g, m, r, r, len, x, 0, z, s); c.rotation.z = PI / 2; c.position.y = y; return c; }
  function cylZ(g, m, r, len, x, y, z, s = 16) { const c = cyl(g, m, r, r, len, x, 0, z, s); c.rotation.x = PI / 2; c.position.y = y; return c; }
  function legs(g, m, w, d, h, i = .05, r = .022, sq) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (w / 2 - i), z = sz * (d / 2 - i);
      sq ? box(g, m, r * 2, h, r * 2, x, 0, z) : cyl(g, m, r, r * .7, h, x, 0, z, 10);
    }
  }
  YV.geo = { box, rbox, cyl, sph, tor, plane };

  // ---------- Resim / ekran / hali dokulari ----------
  const ARTPAL = [['#e9e1d3', '#c0673f', '#2f3b5c', '#d0a33c', '#1d1d1d'], ['#f1ece3', '#2f6b57', '#a9c8dc', '#c08d86', '#243042'], ['#efe6da', '#b5573b', '#7d8f7a', '#e2b75e', '#3a2e2a'], ['#f4f1ec', '#26324a', '#d9aaa6', '#9aab95', '#c99a2e']];
  function artTex(style, seed) {
    return ctex('art' + style + seed, 256, 256, (x, W, H) => {
      const R = rnd(seed * 97 + 13), P = ARTPAL[seed % ARTPAL.length];
      x.fillStyle = P[0]; x.fillRect(0, 0, W, H);
      if (style === 'Manzara') {
        const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f3c9a0'); g.addColorStop(.6, '#f7e6cf'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.fillStyle = '#f0a46a'; x.beginPath(); x.arc(W * .68, H * .42, 26, 0, 7); x.fill();
        [['#8c9aa6', .55], ['#5e7184', .68], ['#34495e', .82]].forEach(([c, b], i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let k = 0; k <= 8; k++) x.lineTo(k * W / 8, H * b - R() * 60 + i * 10); x.lineTo(W, H); x.fill(); });
      } else if (style === 'Geometrik') {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          x.fillStyle = P[1 + Math.floor(R() * 4)]; const s = W / 4, a = i * s, b = j * s, k = Math.floor(R() * 4);
          x.beginPath(); if (k < 2) { x.arc(a + (k ? s : 0), b + s, s, k ? PI : -PI / 2, k ? PI * 1.5 : 0); x.lineTo(a + (k ? s : 0), b + s); } else { x.moveTo(a, b); x.lineTo(a + s, b + (k - 2) * s); x.lineTo(a, b + s); } x.fill();
        }
      } else if (style === 'Çizgi') {
        x.strokeStyle = '#1d1d1d'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 200);
        for (let i = 0; i < 9; i++) x.bezierCurveTo(R() * W, R() * H, R() * W, R() * H, 30 + R() * 200, 30 + R() * 200); x.stroke();
        x.fillStyle = P[1]; x.globalAlpha = .7; x.beginPath(); x.arc(150, 90, 30, 0, 7); x.fill();
      } else if (style === 'Botanik') {
        for (let i = 0; i < 9; i++) {
          x.save(); x.translate(40 + R() * 176, 60 + R() * 150); x.rotate(R() * 6); x.fillStyle = ['#4d6b45', '#7d9473', '#2f5a3b'][i % 3];
          x.beginPath(); x.ellipse(0, 0, 14, 44, 0, 0, 7); x.fill(); x.strokeStyle = P[0]; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -40); x.lineTo(0, 40); x.stroke(); x.restore();
        }
      } else {
        for (let i = 0; i < 7; i++) { x.globalAlpha = .85; x.fillStyle = P[1 + i % 4]; x.beginPath(); x.ellipse(R() * W, R() * H, 20 + R() * 70, 20 + R() * 60, R() * 3, 0, 7); x.fill(); }
        x.globalAlpha = 1; x.strokeStyle = P[4]; x.lineWidth = 4; x.beginPath(); x.moveTo(0, H * R()); x.quadraticCurveTo(W / 2, H * R(), W, H * R()); x.stroke();
      }
    });
  }
  YV.artTex = artTex;
  function scrTex() {
    return ctex('tv', 256, 144, (x, W, H) => {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b5f8c'); g.addColorStop(.55, '#f0a46a'); g.addColorStop(.56, '#203a4f'); g.addColorStop(1, '#0d1b28'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#ffd39a'; x.beginPath(); x.arc(W * .7, H * .5, 16, PI, 0); x.fill();
      x.fillStyle = '#0d1b28'; x.beginPath(); x.moveTo(0, H * .56); x.lineTo(60, H * .35); x.lineTo(110, H * .56); x.fill();
    });
  }
  const RUGS = ['Klasik', 'Düz', 'Çizgili', 'Geometrik', 'Kilim', 'Shaggy'];
  function rugTex(p, a, b) {
    return ctex('rug' + p + a + b, 256, 256, (x, W, H) => {
      x.fillStyle = a; x.fillRect(0, 0, W, H);
      x.fillStyle = b; x.strokeStyle = b;
      if (p === 'Düz') { x.lineWidth = 8; x.strokeRect(14, 14, W - 28, H - 28); }
      else if (p === 'Çizgili') { for (let i = 0; i < 9; i++) x.fillRect(0, 10 + i * 28, W, 10); }
      else if (p === 'Geometrik') { for (let i = -1; i < 6; i++) for (let j = -1; j < 6; j++) { x.beginPath(); x.moveTo(i * 52 + 26, j * 52); x.lineTo(i * 52 + 52, j * 52 + 26); x.lineTo(i * 52 + 26, j * 52 + 52); x.lineTo(i * 52, j * 52 + 26); x.closePath(); x.lineWidth = 4; x.stroke(); } }
      else if (p === 'Kilim') { for (let r = 0; r < 6; r++) { x.fillStyle = r % 2 ? b : '#d9c7a4'; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i * 32, r * 44 + (i % 2 ? 10 : 34)); x.lineTo(W, r * 44 + 44); x.lineTo(0, r * 44 + 44); x.fill(); } x.lineWidth = 10; x.strokeStyle = b; x.strokeRect(5, 5, W - 10, H - 10); }
      else if (p === 'Shaggy') { const R = rnd(7); for (let i = 0; i < 3000; i++) { x.fillStyle = R() > .5 ? b : 'rgba(255,255,255,.15)'; x.globalAlpha = .25; x.fillRect(R() * W, R() * H, 2, 5); } }
      else { x.lineWidth = 12; x.strokeRect(10, 10, W - 20, H - 20); x.lineWidth = 3; x.strokeRect(32, 32, W - 64, H - 64); x.beginPath(); x.ellipse(W / 2, H / 2, 60, 80, 0, 0, 7); x.fill(); x.fillStyle = a; x.beginPath(); x.ellipse(W / 2, H / 2, 34, 50, 0, 0, 7); x.fill(); x.fillStyle = b; for (const [u, v] of [[50, 50], [206, 50], [50, 206], [206, 206]]) { x.beginPath(); x.arc(u, v, 14, 0, 7); x.fill(); } }
    });
  }

  // ---------- Musluk modelleri ----------
  const FAUCETS = ['Klasik', 'Spiral', 'Kare', 'Şelale'];
  function faucet(g, m, x, y, z, st) {
    if (st === 'Spiral') {
      cyl(g, m, .03, .035, .04, x, y, z); cyl(g, m, .012, .012, .42, x, y, z);
      for (let i = 0; i < 6; i++) tor(g, m, .028, .006, x, y + .1 + i * .035, z, PI * 2, PI / 2);
      tor(g, m, .11, .012, x, y + .42, z + .11, PI, 0, PI / 2); cyl(g, m, .022, .018, .08, x, y + .34, z + .22);
      box(g, m, .015, .012, .08, x + .045, y + .06, z);
    } else if (st === 'Kare') {
      box(g, m, .04, .3, .04, x, y, z); box(g, m, .04, .03, .2, x, y + .27, z + .1); box(g, m, .01, .1, .02, x + .03, y + .2, z);
    } else if (st === 'Şelale') {
      box(g, m, .06, .14, .05, x, y, z); box(g, m, .06, .012, .16, x, y + .13, z + .1); box(g, m, .012, .012, .06, x + .045, y + .1, z);
    } else {
      cyl(g, m, .03, .035, .03, x, y, z); cyl(g, m, .013, .013, .28, x, y, z);
      tor(g, m, .08, .013, x, y + .28, z + .08, PI, 0, PI / 2); cyl(g, m, .016, .014, .04, x, y + .2, z + .16);
      box(g, m, .015, .012, .09, x + .05, y + .06, z + .01);
    }
  }

  // ---------- Kitaplar ----------
  const BOOKC = ['#6e2633', '#2f3b5c', '#c99a2e', '#2f6b57', '#e8dfcf', '#b5573b', '#4a4d52', '#d9aaa6'];
  function books(g, x0, x1, y, z, d, seed, hmax = .28) {
    const R = rnd(seed); let x = x0;
    while (x < x1 - .03) {
      if (R() < .12) { x += .05 + R() * .1; continue; }
      const bw = .02 + R() * .03, bh = hmax * (.65 + R() * .35);
      box(g, mat('fab', BOOKC[Math.floor(R() * BOOKC.length)], { roughness: .8 }), bw, bh, d * (.7 + R() * .25), x + bw / 2, y, z); x += bw + .003;
    }
  }

  // ---------- Bitki yapraklari ----------
  function leafy(g, m, cx, cy, cz, n, len, wid, spread, up, seed) {
    const R = rnd(seed);
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2 + R() * .5, e = up + R() * .4, L = len * (.7 + R() * .4);
      const lf = sph(g, m, .5, 0, 0, 0, wid, .02, L);
      const dx = Math.sin(a) * Math.cos(e), dz = Math.cos(a) * Math.cos(e), dy = Math.sin(e);
      lf.position.set(cx + dx * L * spread, cy + dy * L * .5, cz + dz * L * spread);
      lf.rotation.set(0, a, 0); lf.rotateX(-e);
    }
  }

  // ================= ESYA YAPICILARI =================
  function sofa(g, o, st = {}) {
    const { w, d, h, m } = o, F = m[0], Lg = m[1] || F;
    const lh = st.lh ?? .12, aw = st.aw ?? .2, ah = st.ah ?? .62, bd = .22;
    const ns = st.n || Math.max(1, Math.round((w - 2 * aw) / .72));
    if (lh > .02) legs(g, Lg, w - aw * .5, d, lh, .06, st.lr || .022, st.sq);
    rbox(g, F, w, .2, d, 0, lh, 0, .03);
    const iw = w - 2 * aw, cw = iw / ns, sy = lh + .2;
    for (let i = 0; i < ns; i++) {
      const x = -iw / 2 + cw * (i + .5);
      rbox(g, F, cw - .015, .14, d - bd - .02, x, sy, bd / 2, .06);
      if (!st.nb) rbox(g, F, cw - .03, Math.min(.44, h - sy - .06), .17, x, sy + .12, -d / 2 + bd + .08, .07);
    }
    rbox(g, F, iw + .01, h - lh - .2, bd, 0, sy, -d / 2 + bd / 2, .04);
    if (st.round) for (const s of [-1, 1]) { rbox(g, F, aw, ah - lh - aw / 2, d, s * (w / 2 - aw / 2), lh, 0, .02); cylZ(g, F, aw / 2, d, s * (w / 2 - aw / 2), ah - aw / 2, 0, 20); }
    else for (const s of [-1, 1]) rbox(g, F, aw, (st.ah ?? ah) - lh, d, s * (w / 2 - aw / 2), lh, 0, st.ra ?? .05);
    if (st.tuft) { const tm = mat('fab', '#00000040', { color: '#000', transparent: true, opacity: .25 }); for (let i = 0; i < Math.floor(iw / .16); i++) for (let j = 0; j < 3; j++) sph(g, tm, .012, -iw / 2 + .08 + i * .16 + (j % 2) * .08, sy + .12 + j * .13, -d / 2 + bd + .002); }
    if (st.pil) { const pm = mat('fab', st.pil); for (const s of [-1, 1]) { const p = rbox(g, pm, .4, .38, .12, s * (iw / 2 - .25), sy + .1, -d / 2 + bd + .2, .06); p.rotation.x = -.25; p.rotation.y = s * .15; } }
  }
  function koseL(g, o) {
    const { w, d, h, m } = o, md = .95, sub = new T.Group(); g.add(sub);
    sofa(sub, { w, d: md, h, m }, { pil: '#e8dfcf' }); sub.position.z = -d / 2 + md / 2;
    const ex = d - md, cw = .95, x = w / 2 - .2 - cw / 2, z = -d / 2 + md + ex / 2;
    rbox(g, m[0], cw + .2, .2, ex, w / 2 - (cw + .2) / 2, .12, z, .03);
    rbox(g, m[0], cw - .02, .14, ex + .1, x, .32, z - .05, .06);
    rbox(g, m[0], .2, .5, ex, w / 2 - .1, .12, z, .05);
    for (const sx of [w / 2 - .06, w / 2 - cw - .1]) cyl(g, m[1], .022, .016, .12, sx, 0, d / 2 - .06, 10);
  }
  function berjer(g, o) {
    const { w, d, h, m } = o;
    legs(g, m[1], w - .04, d, .2, .06, .02);
    rbox(g, m[0], w, .18, d, 0, .2, 0, .03); rbox(g, m[0], w - .22, .12, d - .2, 0, .38, .07, .05);
    rbox(g, m[0], w - .16, h - .38, .16, 0, .38, -d / 2 + .08, .05);
    for (const s of [-1, 1]) { rbox(g, m[0], .12, .27, d - .1, s * (w / 2 - .06), .38, .05, .04); rbox(g, m[0], .1, .42, .32, s * (w / 2 - .05), h - .5, -d / 2 + .2, .04); }
  }
  function chair(g, o, st = 'ahsap') {
    const { w, d, h, m } = o, sh = .46;
    if (st === 'metal') {
      for (const sx of [-1, 1]) { box(g, m[1], .02, sh, .02, sx * (w / 2 - .03), 0, d / 2 - .04); box(g, m[1], .02, h, .02, sx * (w / 2 - .03), 0, -d / 2 + .04); }
      box(g, m[0], w, .03, d, 0, sh, 0); box(g, m[0], w - .04, .2, .03, 0, h - .25, -d / 2 + .04);
    } else if (st === 'doseme') {
      legs(g, m[1], w, d, sh - .06, .04, .018); rbox(g, m[0], w, .09, d, 0, sh - .07, 0, .03);
      const b = rbox(g, m[0], w - .02, h - sh + .02, .07, 0, sh - .02, -d / 2 + .05, .03); b.rotation.x = -.08;
    } else {
      legs(g, m[0], w, d, sh - .03, .04, .018, true); box(g, m[0], w, .03, d, 0, sh - .03, 0);
      for (const sx of [-1, 1]) box(g, m[0], .035, h - sh, .03, sx * (w / 2 - .04), sh, -d / 2 + .04);
      box(g, m[0], w - .04, .08, .025, 0, h - .1, -d / 2 + .04); box(g, m[0], w - .04, .04, .02, 0, h - .3, -d / 2 + .04);
      if (m[1]) rbox(g, m[1], w - .06, .04, d - .08, 0, sh, .01, .015);
    }
  }
  function table(g, o, st = {}) {
    const { w, d, h, m } = o, th = st.th || .04;
    if (st.round) {
      cyl(g, m[0], w / 2, w / 2, th, 0, h - th, 0, 48);
      if (st.ped) { cyl(g, m[1], .05, .06, h - th, 0, 0, 0); cyl(g, m[1], w * .22, w * .25, .03, 0, 0, 0, 32); }
      else for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; cyl(g, m[1], .018, .014, h - th, Math.sin(a) * w * .32, 0, Math.cos(a) * w * .32, 8); }
      if (st.shelf) cyl(g, m[0], w * .4, w * .4, .02, 0, .14, 0, 32);
    } else {
      box(g, m[0], w, th, d, 0, h - th, 0);
      if (st.sled) for (const sx of [-1, 1]) { box(g, m[1], .03, h - th, .03, sx * (w / 2 - .15), 0, d / 2 - .1); box(g, m[1], .03, h - th, .03, sx * (w / 2 - .15), 0, -d / 2 + .1); box(g, m[1], .03, .03, d - .2, sx * (w / 2 - .15), 0, 0); box(g, m[1], .03, .03, d - .2, sx * (w / 2 - .15), h - th - .03, 0); }
      else legs(g, m[1], w, d, h - th, st.li ?? .06, st.lr ?? .022, st.sq);
      if (st.shelf) box(g, m[0], w - .1, .02, d - .1, 0, .12, 0);
    }
  }
  function tv(g, o, wall) {
    const { w, h, m } = o, sh = w * 9 / 16, y0 = wall ? 0 : h - sh - .01;
    box(g, m[0], w, sh, .035, 0, y0, 0);
    const on = (o.o['Ekran'] || 'Açık') === 'Açık';
    plane(g, on ? mat('scr', '#111', { map: scrTex(), emissive: '#ffffff', emissiveMap: scrTex(), emissiveIntensity: .85, roughness: .3 }) : mat('p', '#0b0b0c', { roughness: .15, metalness: .4 }), w - .025, sh - .025, 0, y0 + sh / 2, .0185);
    if (!wall) { for (const s of [-1, 1]) { box(g, m[0], .03, y0 + .01, .03, s * (w / 2 - .12), 0, 0); box(g, m[0], .04, .015, .22, s * (w / 2 - .12), 0, 0); } }
    else box(g, blk(), .3, .2, .03, 0, sh / 2 - .1, -.03);
  }
  function cabinet(g, o, st = {}) {
    const { w, d, h, m } = o, lh = st.lh ?? .1, M = m[0], H2 = m[1] || mat('met', '#b9bec4');
    if (lh > 0) { if (st.plinth) box(g, blk(), w - .04, lh, d - .06, 0, 0, -.02); else legs(g, m[2] || H2, w - .04, d - .04, lh, .04, .015); }
    box(g, M, w, h - lh, d, 0, lh, 0);
    const line = mat('p', '#000', { transparent: true, opacity: .35 });
    const cols = st.cols || Math.max(1, Math.round(w / .5)), rows = st.rows || 1;
    for (let i = 1; i < cols; i++) box(g, line, .006, h - lh - .01, .004, -w / 2 + w / cols * i, lh + .005, d / 2);
    for (let j = 1; j < rows; j++) box(g, line, w - .01, .006, .004, 0, lh + (h - lh) / rows * j, d / 2);
    if (!st.nohandle) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const cx = -w / 2 + w / cols * (i + .5), cy = lh + (h - lh) / rows * (j + .5);
      if (rows > 1 || st.hbar) box(g, H2, Math.min(.16, w / cols * .5), .015, .02, cx, rows > 1 ? lh + (h - lh) / rows * (j + 1) - .06 : cy, d / 2 + .01);
      else box(g, H2, .015, Math.min(.2, (h - lh) * .3), .02, cx + (i % 2 ? -1 : 1) * (w / cols / 2 - .05), cy, d / 2 + .01);
    }
  }
  function bed(g, o, st = {}) {
    const { w, d, h, m } = o, hb = .08;
    box(g, m[1], w, .3, d - hb, 0, .05, hb / 2);
    legs(g, m[1], w - .04, d - hb, .05, .06, .025, true);
    rbox(g, mat('fab', '#f4f2ee'), w - .06, .22, d - hb - .08, 0, .35, hb / 2, .05);
    rbox(g, m[2], w - .0, .05, (d - hb) * .62, 0, .55, d / 2 - (d - hb) * .31 - .02, .025);
    rbox(g, m[2], w - .02, .04, .5, 0, .51, d / 2 - .25, .02);
    const np = w > 1.1 ? 2 : 1;
    for (let i = 0; i < np; i++) rbox(g, mat('fab', '#fbfaf7'), w / np - .12, .14, .4, np === 2 ? (i ? 1 : -1) * w / 4 : 0, .55, -d / 2 + hb + .28, .06);
    if (st.kap) { rbox(g, m[0], w + .1, h - .2, .14, 0, .2, -d / 2 + .07, .05); const tm = mat('p', '#000', { transparent: true, opacity: .25 }); for (let i = 0; i < Math.floor(w / .18); i++) for (let j = 0; j < 4; j++) sph(g, tm, .012, -w / 2 + .12 + i * .18 + (j % 2) * .09, .7 + j * .15, -d / 2 + .145); }
    else { box(g, m[0], w + .06, h, hb, 0, 0, -d / 2 + hb / 2); rbox(g, m[0], w - .1, h - .45, .06, 0, .45, -d / 2 + hb + .02, .03); }
  }

  // ================= KATALOG =================
  const L = [];
  const I = (id, n, c, w, d, h, s, f, x) => L.push(Object.assign({ id, n, c, w, d, h, s, f }, x || {}));
  const Fb = (c = '#8c9096', n = 'Kumaş') => [n, 'fab', c], Wd = (c = '#6b4a33', n = 'Ahşap') => [n, 'wood', c], Mt = (c = '#2a2a2a', n = 'Metal') => [n, 'met', c];
  const St = (c, n = 'Tezgah') => [n, 'stone', c], Lm = (c, n = 'Gövde') => [n, 'lam', c], Ap = (c = '#c3c7cb') => ['Renk', 'app', c], Pt = (c = '#f0eeea') => ['Saksı', 'pot', c], Cl = (c, n = 'Renk') => [n, 'col', c], Pl = (c = '#3f7a3a') => ['Yaprak', 'plant', c], Pc = (c = '#f7f7f5') => ['Seramik', 'porc', c];

  // ----- OTURMA -----
  I('kanepe3', 'Üçlü kanepe', 'salon', 2.2, .95, .82, [Fb(), Wd('#3a2c22', 'Ayak')], (g, o) => sofa(g, o, { pil: '#e8dfcf' }));
  I('kanepe2', 'İkili kanepe', 'salon', 1.6, .92, .82, [Fb('#cdbba1'), Wd('#3a2c22', 'Ayak')], (g, o) => sofa(g, o, { n: 2 }));
  I('koseL', 'Köşe koltuk (L)', 'salon', 2.8, 1.7, .82, [Fb('#4a4d52'), Wd('#2a2a2a', 'Ayak')], koseL);
  I('chester', 'Chester kanepe', 'salon', 2.1, .9, .76, [Fb('#8b5a36', 'Deri'), Wd('#3a2c22', 'Ayak')], (g, o) => sofa(g, o, { n: 3, ah: .76, round: true, nb: true, tuft: true, aw: .22, lh: .1 }));
  I('iskandinav', 'İskandinav kanepe', 'salon', 2.0, .85, .8, [Fb('#e8dfcf'), Wd('#c49a6c', 'Ayak')], (g, o) => sofa(g, o, { n: 3, aw: .1, ah: .55, lh: .2, ra: .02, lr: .025 }));
  I('kadife', 'Kadife kanepe', 'salon', 2.0, .95, .78, [Fb('#2f6b57', 'Kadife'), Mt('#d1a84f', 'Ayak')], (g, o) => sofa(g, o, { n: 2, round: true, aw: .26, ah: .6, lh: .1 }));
  I('modulerU', 'Modüler oturma grubu', 'salon', 3.2, 1.0, .72, [Fb('#c4c6c8'), Wd('#2a2a2a', 'Ayak')], (g, o) => sofa(g, o, { n: 4, aw: .28, ah: .55, lh: .03, pil: '#c99a2e' }));
  I('berjer', 'Berjer (kulaklı)', 'salon', .82, .85, 1.05, [Fb('#c99a2e'), Wd('#6b4a33', 'Ayak')], berjer);
  I('tekli', 'Tekli koltuk', 'salon', .9, .88, .8, [Fb('#2f3b5c'), Wd('#3a2c22', 'Ayak')], (g, o) => sofa(g, o, { n: 1, aw: .16 }));
  I('tvkoltuk', 'TV koltuğu (relax)', 'salon', .95, .98, 1.02, [Fb('#4a4d52'), Wd('#2a2a2a', 'Ayak')], (g, o) => sofa(g, o, { n: 1, aw: .22, ah: .62, lh: .03 }));
  I('sallanan', 'Sallanan sandalye', 'salon', .65, .9, .95, [Wd('#6b4a33'), Fb('#cdbba1', 'Minder')], (g, o) => {
    const { w, d, h, m } = o, arc = .8;
    for (const s of [-1, 1]) tor(g, m[0], 1.0, .018, s * (w / 2 - .05), 1.02, 0, arc, 0, PI / 2, -PI / 2 - arc / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .03, .36, .03, sx * (w / 2 - .05), .04, sz * .22);
    box(g, m[0], w, .03, .5, 0, .4, .02); rbox(g, m[1], w - .08, .05, .46, 0, .43, .03, .02);
    const bk = new T.Group(); g.add(bk); bk.position.set(0, .43, -.24); bk.rotation.x = -.2;
    for (let i = 0; i < 5; i++) box(bk, m[0], .04, .5, .02, -.2 + i * .1, 0, 0); box(bk, m[0], w - .04, .06, .03, 0, .48, 0);
    for (const s of [-1, 1]) box(g, m[0], .04, .03, .5, s * (w / 2 - .03), .62, .02);
  });
  I('armut', 'Armut koltuk', 'salon', .8, .8, .75, [Fb('#b5573b')], (g, o) => { sph(g, o.m[0], .5, 0, o.h * .38, .05, o.w, o.h * .75, o.d * .95); sph(g, o.m[0], .5, 0, o.h * .6, -o.d * .22, o.w * .8, o.h * .8, o.d * .45); });
  I('puf', 'Puf', 'salon', .5, .5, .42, [Fb('#d9aaa6')], (g, o) => { cyl(g, o.m[0], o.w / 2, o.w / 2, o.h - .02, 0, 0, 0, 32); cyl(g, o.m[0], o.w / 2 - .02, o.w / 2, .03, 0, o.h - .03, 0, 32); });
  I('puf2', 'Dikdörtgen puf', 'salon', .9, .5, .42, [Fb('#2f3b5c'), Wd('#c49a6c', 'Ayak')], (g, o) => { legs(g, o.m[1], o.w, o.d, .1, .06, .02); rbox(g, o.m[0], o.w, o.h - .1, o.d, 0, .1, 0, .05); });

  // ----- SEHPA -----
  I('sehpa', 'Orta sehpa (ahşap)', 'salon', 1.1, .6, .42, [Wd('#c49a6c'), Wd('#2a2a2a', 'Ayak')], (g, o) => table(g, o, { shelf: true, sq: true, lr: .02 }));
  I('sehpaMermer', 'Mermer orta sehpa', 'salon', .9, .9, .38, [St('#ecebe7', 'Tabla'), Mt('#d1a84f', 'Ayak')], (g, o) => table(g, o, { round: true, ped: true, th: .03 }));
  I('sehpaCam', 'Cam orta sehpa', 'salon', 1.1, .6, .4, [['Cam', 'glass', '#cfe6ef'], Mt('#2a2a2a', 'Çerçeve')], (g, o) => { table(g, o, { sled: true, th: .012 }); });
  I('zigon', 'Zigon sehpa (2\'li)', 'salon', .9, .6, .45, [Wd('#6b4a33'), Mt('#2a2a2a', 'Ayak')], (g, o) => {
    const a = new T.Group(); g.add(a); a.position.x = -.12; table(a, { w: .5, d: .5, h: o.h, m: o.m }, { round: true });
    const b = new T.Group(); g.add(b); b.position.set(.22, 0, .06); table(b, { w: .4, d: .4, h: o.h - .08, m: o.m }, { round: true });
  });
  I('yansehpa', 'Yan sehpa', 'salon', .45, .45, .55, [Mt('#d1a84f'), St('#ecebe7', 'Tabla')], (g, o) => { cyl(g, o.m[1], o.w / 2, o.w / 2, .02, 0, o.h - .02, 0, 32); cyl(g, o.m[0], .012, .012, o.h - .02, 0, 0, 0); cyl(g, o.m[0], .16, .17, .015, 0, 0, 0, 32); }, { fl: 's' });

  // ----- TV & UNITE -----
  for (const [id, n, w] of [['tv43', 'TV 43"', .97], ['tv55', 'TV 55"', 1.23], ['tv65', 'TV 65"', 1.45], ['tv75', 'TV 75"', 1.68]])
    I(id, n, 'tv', w, .22, w * 9 / 16 + .08, [['Çerçeve', 'p', '#18181a']], (g, o) => tv(g, o, false), { fl: 's', o: { 'Ekran': ['Açık', 'Kapalı'] } });
  I('tvDuvar', 'Duvara asılı TV 65"', 'tv', 1.45, .05, .82, [['Çerçeve', 'p', '#18181a']], (g, o) => tv(g, o, true), { fl: 'w', y: 1.05, o: { 'Ekran': ['Açık', 'Kapalı'] } });
  I('tvunite', 'TV ünitesi (modern)', 'tv', 1.8, .4, .48, [Lm('#f4f4f2', 'Kapak'), Wd('#c49a6c', 'Ayak')], (g, o) => { cabinet(g, { ...o, m: [o.m[0], mat('met', '#b9bec4'), o.m[1]] }, { cols: 3, lh: .1, nohandle: true }); box(g, o.m[1], o.w, .025, o.d + .01, 0, o.h, 0); }, { fl: 'w' });
  I('tvasma', 'Asma TV ünitesi', 'tv', 1.8, .36, .32, [Lm('#41454b', 'Kapak'), Wd('#c49a6c', 'Raf')], (g, o) => { cabinet(g, o, { cols: 4, lh: 0, nohandle: true }); box(g, o.m[1], .7, .02, .25, .45, o.h + .35, -.05); }, { fl: 'w', y: .35 });
  I('tvsistem', 'TV duvar sistemi', 'tv', 2.6, .4, 2.0, [Lm('#f4f4f2', 'Kapak'), Wd('#6b4a33', 'Ahşap')], (g, o) => {
    const { w, d, h, m } = o;
    cabinet(g, { w: w - 1, d, h: .45, m: [m[0]] }, { cols: 3, lh: .05, plinth: true, nohandle: true });
    for (const s of [-1, 1]) { const t = new T.Group(); g.add(t); t.position.x = s * (w / 2 - .25); box(t, m[1], .5, h, d, 0, 0, 0); for (let i = 1; i < 5; i++) { box(t, m[0], .46, .02, d - .02, 0, i * .38, .01); books(t, -.22, .2, i * .38 + .02, .02, d * .7, i * 7 + s * 3 + 9, .25); } }
    box(g, m[1], w - 1, .04, d - .04, 0, h - .3, 0); box(g, m[1], w - 1, .3, .02, 0, h - .3, -d / 2 + .01);
  }, { fl: 'w' });
  I('kitaplik', 'Kitaplık', 'tv', .9, .35, 2.0, [Wd('#c49a6c'), Wd('#c49a6c', 'Raf')], (g, o) => {
    const { w, d, h, m } = o; for (const s of [-1, 1]) box(g, m[0], .025, h, d, s * (w / 2 - .0125), 0, 0); box(g, m[0], w, .025, d, 0, h - .025, 0); box(g, m[0], w, .02, .01, 0, 0, -d / 2 + .005); box(g, m[0], w - .05, .008, .008, 0, 0, -d / 2);
    for (let i = 0; i < 5; i++) { box(g, m[1], w - .05, .022, d - .01, 0, .05 + i * .39, 0); books(g, -w / 2 + .04, w / 2 - .04, .072 + i * .39, .01, d * .8, i * 31 + 5, .27); }
  }, { fl: 'w' });
  I('vitrin', 'Vitrin (camlı)', 'tv', 1.0, .42, 1.9, [Wd('#6b4a33'), Mt('#d1a84f', 'Kulp')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .1, d, 0, 0, 0); box(g, m[0], w, .05, d, 0, h - .05, 0); for (const s of [-1, 1]) box(g, m[0], .04, h, d, s * (w / 2 - .02), 0, 0); box(g, m[0], w, h, .02, 0, 0, -d / 2 + .01);
    for (let i = 0; i < 4; i++) { box(g, mat('glass', '#cfe6ef'), w - .08, .01, d - .04, 0, .1 + i * .42, 0); for (let k = 0; k < 4; k++) cyl(g, porc(), .07, .06, .015, -w / 2 + .17 + k * .22, .11 + i * .42, -d / 2 + .12, 20).rotation.x = -1.3; }
    box(g, mat('glass', '#cfe6ef'), w - .08, h - .15, .01, 0, .1, d / 2 - .01); box(g, m[0], .02, h - .15, .02, 0, .1, d / 2); box(g, m[1], .015, .12, .02, -.04, h / 2, d / 2 + .01); box(g, m[1], .015, .12, .02, .04, h / 2, d / 2 + .01);
  }, { fl: 'w' });
  I('raf', 'Duvar rafı (yüzer)', 'tv', 1.0, .22, .04, [Wd('#c49a6c')], (g, o) => { box(g, o.m[0], o.w, o.h, o.d, 0, 0, 0); books(g, -o.w / 2 + .05, -o.w / 2 + .35, o.h, 0, .16, 77, .22); cyl(g, porc('#b8653f'), .05, .04, .18, .15, o.h, 0); sph(g, mat('plant', '#3f7a3a'), .08, .35, o.h + .1, 0); cyl(g, porc('#f0eeea'), .05, .05, .07, .35, o.h, 0); }, { fl: 'w', y: 1.4 });
  I('somine', 'Elektrikli şömine', 'tv', 1.3, .3, 1.05, [St('#ecebe7', 'Çerçeve')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, h, d, 0, 0, 0); box(g, m[0], w + .1, .06, d + .06, 0, h, 0.02);
    box(g, mat('p', '#121212'), w - .4, h - .45, .02, 0, .2, d / 2);
    plane(g, mat('fire', '#000', { emissive: '#ff8a3a', emissiveIntensity: 1.2 }), w - .5, .25, 0, .4, d / 2 + .012);
    for (let i = 0; i < 3; i++) cylX(g, mat('wood', '#4a3426'), .035, .35, -.2 + i * .2, .28, d / 2 + .02);
    g.userData.light = [0, .5, d / 2 + .3, '#ff9a4a', .5];
  }, { fl: 'w', l: 1 });

  // ----- YEMEK -----
  I('masa4', 'Yemek masası (4 kişilik)', 'yemek', 1.2, .8, .75, [Wd('#c49a6c'), Wd('#c49a6c', 'Ayak')], (g, o) => table(g, o, { sq: true, lr: .025 }));
  I('masa6', 'Yemek masası (6 kişilik)', 'yemek', 1.8, .9, .75, [Wd('#6b4a33'), Wd('#6b4a33', 'Ayak')], (g, o) => table(g, o, { sq: true, lr: .03 }));
  I('masaYuv', 'Yuvarlak yemek masası', 'yemek', 1.1, 1.1, .75, [Wd('#f2f0ea'), Wd('#c49a6c', 'Ayak')], (g, o) => table(g, o, { round: true, ped: true }));
  I('masaMermer', 'Mermer yemek masası', 'yemek', 2.0, 1.0, .75, [St('#ecebe7', 'Tabla'), Mt('#2a2a2a', 'Ayak')], (g, o) => table(g, o, { sled: true, th: .03 }));
  I('sandalye', 'Sandalye (ahşap)', 'yemek', .45, .5, .88, [Wd('#c49a6c'), Fb('#e8dfcf', 'Minder')], (g, o) => chair(g, o, 'ahsap'));
  I('sandalyeD', 'Sandalye (döşemeli)', 'yemek', .48, .55, .92, [Fb('#cdbba1'), Wd('#3a2c22', 'Ayak')], (g, o) => chair(g, o, 'doseme'));
  I('sandalyeM', 'Sandalye (metal)', 'yemek', .44, .5, .85, [Wd('#c49a6c', 'Oturak'), Mt('#2a2a2a')], (g, o) => chair(g, o, 'metal'));
  I('bank', 'Yemek bankı', 'yemek', 1.4, .38, .46, [Wd('#c49a6c')], (g, o) => { box(g, o.m[0], o.w, .04, o.d, 0, o.h - .04, 0); for (const s of [-1, 1]) box(g, o.m[0], .04, o.h - .04, o.d - .04, s * (o.w / 2 - .12), 0, 0); });
  I('bufe', 'Büfe / konsol', 'yemek', 1.6, .45, .8, [Lm('#f4f4f2', 'Kapak'), Wd('#c49a6c', 'Gövde'), Mt('#d1a84f', 'Kulp')], (g, o) => { cabinet(g, { ...o, m: [o.m[0], o.m[2], o.m[1]] }, { cols: 4, lh: .18 }); box(g, o.m[1], o.w + .02, .03, o.d + .01, 0, o.h, 0); }, { fl: 'w' });
  function dining(g, o, nch, rt) {
    const { w, d, m } = o, tw = nch === 6 ? 1.8 : 1.2, td = nch === 6 ? .9 : .8;
    table(g, { w: tw, d: td, h: .75, m: [m[0], m[0]] }, { sq: true, lr: .025 });
    const per = nch / 2, sp = tw / per;
    for (const s of [-1, 1]) for (let i = 0; i < per; i++) { const c = new T.Group(); g.add(c); chair(c, { w: .46, d: .52, h: .9, m: [m[1], m[0]] }, 'doseme'); c.position.set(-tw / 2 + sp * (i + .5), 0, s * (td / 2 + .12)); c.rotation.y = s > 0 ? PI : 0; }
  }
  I('takim4', 'Yemek takımı (4 kişilik)', 'yemek', 1.2, 1.7, .9, [Wd('#c49a6c'), Fb('#cdbba1', 'Sandalye')], (g, o) => dining(g, o, 4));
  I('takim6', 'Yemek takımı (6 kişilik)', 'yemek', 1.8, 1.8, .9, [Wd('#6b4a33'), Fb('#4a4d52', 'Sandalye')], (g, o) => dining(g, o, 6));

  // ----- YATAK ODASI -----
  I('yatak160', 'Çift kişilik yatak (160)', 'yatak', 1.66, 2.1, 1.05, [Fb('#cdbba1', 'Başlık'), Wd('#c49a6c', 'Baza'), Cl('#f4f4f2', 'Nevresim')], (g, o) => bed(g, o));
  I('yatak180', 'King yatak (180)', 'yatak', 1.86, 2.12, 1.2, [Fb('#4a4d52', 'Başlık'), Fb('#4a4d52', 'Baza'), Cl('#efe5d0', 'Nevresim')], (g, o) => bed(g, o, { kap: true }));
  I('yatakKap', 'Kapitone başlıklı yatak', 'yatak', 1.7, 2.1, 1.25, [Fb('#d9aaa6', 'Başlık'), Fb('#d9aaa6', 'Baza'), Cl('#f4f4f2', 'Nevresim')], (g, o) => bed(g, o, { kap: true }));
  I('yatak90', 'Tek kişilik yatak (90)', 'yatak', .96, 2.0, .9, [Wd('#f2f0ea', 'Başlık'), Wd('#f2f0ea', 'Baza'), Cl('#2a9d9b', 'Nevresim')], (g, o) => bed(g, o));
  I('ranza', 'Ranza', 'yatak', 1.0, 2.0, 1.65, [Wd('#f2f0ea'), Cl('#2f3b5c', 'Nevresim 1'), Cl('#c99a2e', 'Nevresim 2')], (g, o) => {
    const { w, d, h, m } = o; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .05, h, .05, sx * (w / 2 - .025), 0, sz * (d / 2 - .025));
    for (const [y, c] of [[.2, m[1]], [1.05, m[2]]]) { box(g, m[0], w, .06, d, 0, y, 0); rbox(g, mat('fab', '#f4f2ee'), w - .1, .15, d - .1, 0, y + .06, 0, .04); rbox(g, c, w - .08, .04, d * .6, 0, y + .2, d * .18, .02); rbox(g, mat('fab', '#fbfaf7'), w - .3, .1, .35, 0, y + .21, -d / 2 + .25, .05); }
    for (const sx of [-1, 1]) box(g, m[0], .03, .2, d - .1, sx * (w / 2 - .02), 1.3, 0); for (let i = 0; i < 4; i++) box(g, m[0], .3, .03, .03, w / 2 - .2, .4 + i * .3, d / 2 + .02);
  });
  I('besik', 'Bebek beşiği', 'yatak', .7, 1.25, .95, [Wd('#f2f0ea'), Cl('#d9aaa6', 'Nevresim')], (g, o) => {
    const { w, d, h, m } = o; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .04, h, .04, sx * (w / 2 - .02), 0, sz * (d / 2 - .02));
    box(g, m[0], w, .04, d, 0, .3, 0); rbox(g, m[1], w - .08, .1, d - .08, 0, .34, 0, .03);
    for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) box(g, m[0], .02, h - .4, .02, -w / 2 + .1 + i * (w - .2) / 5, .34, sz * (d / 2 - .02));
    for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) box(g, m[0], .02, h - .4, .02, sx * (w / 2 - .02), .34, -d / 2 + .1 + i * (d - .2) / 9);
    for (const sx of [-1, 1]) box(g, m[0], .04, .03, d, sx * (w / 2 - .02), h - .06, 0);
  });
  I('komodin', 'Komodin', 'yatak', .5, .4, .5, [Lm('#c49a6c'), Mt('#d1a84f', 'Kulp')], (g, o) => { cabinet(g, o, { cols: 1, rows: 2, lh: .12 }); }, { fl: 'w' });
  I('sifonyer', 'Şifonyer (aynalı)', 'yatak', 1.0, .45, .85, [Lm('#f4f4f2'), Mt('#d1a84f', 'Kulp')], (g, o) => { cabinet(g, o, { cols: 2, rows: 3, lh: .1 }); if (o.o['Ayna'] !== 'Yok') { box(g, o.m[0], .82, .82, .03, 0, o.h + .02, -o.d / 2 + .03); plane(g, mat('mirror', '#e8edf0'), .74, .74, 0, o.h + .43, -o.d / 2 + .046); } }, { fl: 'w', o: { 'Ayna': ['Var', 'Yok'] } });
  I('gardirop2', 'Gardırop (2 kapaklı)', 'yatak', 1.0, .6, 2.1, [Lm('#f4f4f2'), Mt('#b9bec4', 'Kulp')], (g, o) => cabinet(g, o, { cols: 2, lh: .08, plinth: true }), { fl: 'w' });
  I('gardirop3', 'Gardırop (3 kapaklı)', 'yatak', 1.5, .6, 2.2, [Lm('#c49a6c'), Mt('#2a2a2a', 'Kulp')], (g, o) => cabinet(g, o, { cols: 3, lh: .08, plinth: true }), { fl: 'w' });
  I('gardiropS', 'Sürgülü gardırop (aynalı)', 'yatak', 2.2, .65, 2.3, [Lm('#41454b'), Mt('#b9bec4', 'Profil')], (g, o) => {
    const { w, d, h, m } = o; box(g, blk(), w - .04, .08, d - .06, 0, 0, -.02); box(g, m[0], w, h - .08, d - .04, 0, .08, -.02);
    box(g, m[0], w / 2, h - .12, .02, -w / 4, .1, d / 2 - .02); plane(g, mat('mirror', '#e8edf0'), w / 2 - .08, h - .2, w / 4 - .02, .14 + (h - .2) / 2, d / 2 - .005);
    box(g, m[1], .02, h - .12, .03, w / 2 - .01, .1, d / 2 - .01); box(g, m[1], .02, h - .12, .03, 0, .1, d / 2 - .01); box(g, m[1], .02, h - .12, .03, -w / 2 + .01, .1, d / 2 - .03);
  }, { fl: 'w' });
  I('makyaj', 'Makyaj masası', 'yatak', 1.0, .45, .76, [Wd('#f2f0ea'), Fb('#d9aaa6', 'Tabure')], (g, o) => {
    const { w, d, h, m } = o; table(g, { w, d, h, m: [m[0], mat('met', '#d1a84f')] }, { lr: .015 }); box(g, m[0], w - .1, .12, d - .05, 0, h - .16, 0);
    tor(g, mat('met', '#d1a84f'), .3, .012, 0, h + .35, -d / 2 + .05); cyl(g, mat('mirror', '#e8edf0'), .3, .3, .01, 0, h + .35, -d / 2 + .05, 40).rotation.x = PI / 2;
    cyl(g, m[1], .2, .2, .45, 0, 0, d / 2 + .25, 24);
  }, { fl: 'w' });
  I('boyayna', 'Boy aynası', 'yatak', .6, .4, 1.7, [Wd('#c49a6c', 'Çerçeve')], (g, o) => { const p = new T.Group(); g.add(p); p.position.z = -.1; p.rotation.x = -.12; box(p, o.m[0], o.w, o.h, .04, 0, 0, 0); plane(p, mat('mirror', '#e8edf0'), o.w - .08, o.h - .08, 0, o.h / 2, .021); box(g, o.m[0], .03, 1.2, .03, 0, 0, -.25).rotation.x = .35; });
  I('calisma', 'Çalışma masası', 'yatak', 1.2, .6, .75, [Wd('#f2f0ea'), Mt('#2a2a2a', 'Ayak')], (g, o) => {
    const { w, d, h, m } = o; table(g, o, { sq: true, lr: .02 }); const cb = new T.Group(); g.add(cb); cb.position.x = w / 2 - .25; cabinet(cb, { w: .4, d: d - .05, h: .6, m: [m[0], m[1]] }, { cols: 1, rows: 3, lh: 0 });
    if (o.o['Bilgisayar'] !== 'Yok') { box(g, blk(), .6, .36, .03, 0, h + .12, -d / 2 + .15); plane(g, mat('scr', '#111', { map: scrTex(), emissive: '#fff', emissiveMap: scrTex(), emissiveIntensity: .7 }), .57, .33, 0, h + .3, -d / 2 + .1655); box(g, blk(), .05, .12, .05, 0, h, -d / 2 + .13); box(g, blk(), .42, .015, .14, 0, h, .05); }
  }, { fl: 'w', o: { 'Bilgisayar': ['Var', 'Yok'] } });
  I('ofis', 'Ofis sandalyesi', 'yatak', .6, .6, 1.05, [Fb('#2b2725'), Mt('#2a2a2a', 'Ayak')], (g, o) => {
    const { m } = o; for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; const b = box(g, m[1], .03, .03, .3, Math.sin(a) * .14, .05, Math.cos(a) * .14); b.rotation.y = a; sph(g, blk(), .025, Math.sin(a) * .28, .025, Math.cos(a) * .28); }
    cyl(g, m[1], .025, .025, .35, 0, .08, 0); rbox(g, m[0], .5, .08, .48, 0, .43, .02, .03); const b = rbox(g, m[0], .46, .58, .07, 0, .55, -.24, .03); b.rotation.x = -.12;
    for (const s of [-1, 1]) box(g, m[1], .03, .2, .2, s * .26, .5, 0);
  });

  // ----- MUTFAK -----
  function counter(g, o, st = {}) {
    const { w, d, h, m } = o, top = m[1], K = m[0], H2 = m[2] || mat('met', '#b9bec4');
    box(g, blk(), w - .02, .1, d - .08, 0, 0, -.04);
    box(g, K, w, h - .14, d - .02, 0, .1, -.01);
    const line = mat('p', '#000', { transparent: true, opacity: .35 }), n = Math.max(1, Math.round(w / .6));
    for (let i = 1; i < n; i++) box(g, line, .006, h - .15, .004, -w / 2 + w / n * i, .1, d / 2 - .02);
    for (let i = 0; i < n; i++) box(g, H2, Math.min(.2, w / n * .5), .015, .02, -w / 2 + w / n * (i + .5), h - .14 - .07, d / 2 - .01);
    box(g, top, w + .01, .04, d + .02, 0, h - .04, 0);
    if (st.sink != null) {
      const sx = st.sink, sw = st.dbl ? .78 : .5, sm = mat('met', o.o['Eviye'] === 'Siyah granit' ? '#2b2b2d' : o.o['Eviye'] === 'Beyaz seramik' ? '#f2f2f2' : '#b9bec4', o.o['Eviye'] === 'Inox' || !o.o['Eviye'] ? {} : { metalness: .05, roughness: .3 });
      box(g, sm, sw, .006, .44, sx, h, .03);
      const inner = mat('p', '#3a3d42', { roughness: .3, metalness: .5 });
      if (st.dbl) { box(g, inner, .33, .007, .36, sx - .19, h, .04); box(g, inner, .33, .007, .36, sx + .19, h, .04); } else box(g, inner, .42, .007, .36, sx, h, .04);
      faucet(g, H2, sx, h, -d / 2 + .1, o.o['Musluk'] || 'Klasik');
    }
    if (st.hob != null) {
      const hx = st.hob, ind = st.ind; box(g, mat('p', '#0e0e10', { roughness: .1, metalness: .3 }), .58, .008, .5, hx, h, 0);
      for (const [a, b, r] of [[-.14, -.12, .07], [.14, -.12, .05], [-.14, .12, .05], [.14, .12, .085]]) {
        if (ind) tor(g, mat('p', '#8a8d92'), r, .004, hx + a, h + .009, b, PI * 2, PI / 2);
        else { cyl(g, mat('met', '#2a2a2a'), r * .7, r * .7, .02, hx + a, h + .008, b, 16); box(g, mat('met', '#1a1a1a'), r * 2.4, .012, .012, hx + a, h + .025, b); box(g, mat('met', '#1a1a1a'), .012, .012, r * 2.4, hx + a, h + .025, b); }
      }
      box(g, mat('p', '#0e0e10', { roughness: .1, metalness: .3 }), .58, .45, .01, hx, .25, d / 2 - .015); box(g, H2, .5, .02, .03, hx, .65, d / 2);
    }
  }
  const TOPS = [['tezgahMermer', 'Alt dolap + mermer tezgah', '#f4f4f2', '#ecebe7'], ['tezgahGranit', 'Alt dolap + siyah granit tezgah', '#41454b', '#2b2b2d'], ['tezgahAhsap', 'Alt dolap + masif ahşap tezgah', '#9aab95', '#a8774a'], ['tezgahKuvars', 'Alt dolap + gri kuvars tezgah', '#283a57', '#9a9a9a'], ['tezgahBeton', 'Alt dolap + beton tezgah', '#262626', '#8f8c87'], ['tezgahTraverten', 'Alt dolap + traverten tezgah', '#d6cbb8', '#d8c7a8'], ['tezgahYesil', 'Alt dolap + yeşil mermer tezgah', '#f4f4f2', '#2f5a4b']];
  for (const [id, n, k, t] of TOPS) I(id, n, 'mutfak', 1.2, .62, .9, [Lm(k, 'Kapak'), St(t), Mt('#b9bec4', 'Kulp')], (g, o) => counter(g, o), { fl: 'wr' });
  const SINKS = [['eviyeKlasik', 'Eviyeli tezgah + krom musluk', 'Klasik', '#d9dde2', 'Inox'], ['eviyeSpiral', 'Eviyeli tezgah + spiral musluk', 'Spiral', '#2a2a2a', 'Siyah granit'], ['eviyeAltin', 'Eviyeli tezgah + altın musluk', 'Klasik', '#d1a84f', 'Beyaz seramik'], ['eviyeKare', 'Eviyeli tezgah + kare musluk', 'Kare', '#b9bec4', 'Inox'], ['eviyeSelale', 'Eviyeli tezgah + bakır şelale musluk', 'Şelale', '#b87333', 'Siyah granit']];
  for (const [id, n, fs, fc, ev] of SINKS) I(id, n, 'mutfak', 1.0, .62, .9, [Lm('#f4f4f2', 'Kapak'), St('#ecebe7'), Mt(fc, 'Musluk')], (g, o) => counter(g, o, { sink: 0 }), { fl: 'wr', o: { 'Musluk': FAUCETS, 'Eviye': ['Inox', 'Siyah granit', 'Beyaz seramik'] }, od: { 'Musluk': fs, 'Eviye': ev } });
  I('eviyeCift', 'Çift gözlü eviye modülü', 'mutfak', 1.2, .62, .9, [Lm('#41454b', 'Kapak'), St('#2b2b2d'), Mt('#d9dde2', 'Musluk')], (g, o) => counter(g, o, { sink: 0, dbl: true }), { fl: 'wr', o: { 'Musluk': FAUCETS, 'Eviye': ['Inox', 'Siyah granit', 'Beyaz seramik'] } });
  I('ocakGaz', 'Ocaklı modül + fırın (gazlı)', 'mutfak', .9, .62, .9, [Lm('#f4f4f2', 'Kapak'), St('#ecebe7'), Mt('#b9bec4', 'Kulp')], (g, o) => counter(g, o, { hob: 0 }), { fl: 'wr' });
  I('ocakInd', 'Ocaklı modül + fırın (indüksiyon)', 'mutfak', .9, .62, .9, [Lm('#41454b', 'Kapak'), St('#2b2b2d'), Mt('#b9bec4', 'Kulp')], (g, o) => counter(g, o, { hob: 0, ind: true }), { fl: 'wr' });
  I('mutfakSet', 'Hazır mutfak seti (düz)', 'mutfak', 3.0, .62, .9, [Lm('#f4f4f2', 'Kapak'), St('#ecebe7'), Mt('#b9bec4', 'Kulp / musluk')], (g, o) => {
    const { w, m } = o, n = Math.max(3, Math.round(w / .6)), sx = -w / 2 + w / n * (Math.floor(n * .3) + .5), hx = -w / 2 + w / n * (Math.floor(n * .72) + .5);
    counter(g, o, { sink: sx, hob: hx });
    if (o.o['Üst dolap'] !== 'Yok') {
      const u = new T.Group(); g.add(u); u.position.set(0, 1.45, -o.d / 2 + .175);
      const lw = hx - .45 + w / 2, rw = w / 2 - hx - .45;
      if (lw > .2) { const a = new T.Group(); u.add(a); a.position.x = -w / 2 + lw / 2; cabinet(a, { w: lw, d: .35, h: .7, m: [m[0], m[2]] }, { lh: 0, hbar: true }); }
      if (rw > .2) { const b = new T.Group(); u.add(b); b.position.x = w / 2 - rw / 2; cabinet(b, { w: rw, d: .35, h: .7, m: [m[0], m[2]] }, { lh: 0, hbar: true }); }
      box(u, mat('met', '#b9bec4'), .9, .1, .5, hx, .05, .07); box(u, mat('met', '#b9bec4'), .3, .6, .25, hx, .15, -.05);
    }
  }, { fl: 'wr', o: { 'Musluk': FAUCETS, 'Üst dolap': ['Var', 'Yok'], 'Eviye': ['Inox', 'Siyah granit', 'Beyaz seramik'] } });
  I('mutfakSetK', 'Hazır mutfak seti (antrasit)', 'mutfak', 3.0, .62, .9, [Lm('#41454b', 'Kapak'), St('#c49a6c'), Mt('#2a2a2a', 'Kulp / musluk')], (g, o) => L.find(x => x.id === 'mutfakSet').f(g, o), { fl: 'wr', o: { 'Musluk': FAUCETS, 'Üst dolap': ['Var', 'Yok'], 'Eviye': ['Inox', 'Siyah granit', 'Beyaz seramik'] }, od: { 'Musluk': 'Spiral', 'Eviye': 'Siyah granit' } });
  I('mutfakSetY', 'Hazır mutfak seti (adaçayı)', 'mutfak', 3.0, .62, .9, [Lm('#9aab95', 'Kapak'), St('#f1ece3'), Mt('#d1a84f', 'Kulp / musluk')], (g, o) => L.find(x => x.id === 'mutfakSet').f(g, o), { fl: 'wr', o: { 'Musluk': FAUCETS, 'Üst dolap': ['Var', 'Yok'], 'Eviye': ['Inox', 'Siyah granit', 'Beyaz seramik'] }, od: { 'Eviye': 'Beyaz seramik' } });
  I('firinKolon', 'Ankastre fırın kolonu', 'mutfak', .6, .6, 2.15, [Lm('#f4f4f2', 'Kapak'), Mt('#b9bec4', 'Kulp')], (g, o) => {
    const { w, d, h, m } = o; cabinet(g, { w, d, h, m }, { cols: 1, rows: 1, lh: .1, plinth: true, nohandle: true });
    const gl = mat('p', '#0e0e10', { roughness: .1, metalness: .3 }); box(g, gl, w - .04, .58, .01, 0, .75, d / 2); box(g, m[1], .45, .02, .03, 0, 1.28, d / 2 + .01);
    box(g, gl, w - .04, .38, .01, 0, 1.4, d / 2); box(g, m[1], .02, .25, .03, -.2, 1.47, d / 2 + .01);
  }, { fl: 'w' });
  I('ustDolap', 'Üst dolap', 'mutfak', 1.2, .35, .7, [Lm('#f4f4f2', 'Kapak'), Mt('#b9bec4', 'Kulp')], (g, o) => cabinet(g, o, { lh: 0, hbar: true }), { fl: 'wr', y: 1.45 });
  I('ustCamli', 'Camlı üst dolap', 'mutfak', 1.2, .35, .7, [Wd('#f2f0ea', 'Çerçeve')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, h, d - .02, 0, 0, -.01); const n = Math.max(1, Math.round(w / .5));
    for (let i = 0; i < n; i++) { const x = -w / 2 + w / n * (i + .5); box(g, mat('glass', '#cfe6ef'), w / n - .1, h - .1, .01, x, .05, d / 2); box(g, m[0], w / n - .02, .05, .02, x, 0, d / 2); box(g, m[0], w / n - .02, .05, .02, x, h - .05, d / 2); for (let k = 0; k < 3; k++) cyl(g, porc(), .09, .08, .02, x - .05 + k * .05, .36, .02, 20).rotation.x = -1.2; }
    box(g, mat('p', '#f4f1ea'), w - .04, .015, d - .06, 0, .33, -.01);
  }, { fl: 'wr', y: 1.45 });
  I('acikRaf', 'Açık mutfak rafı', 'mutfak', 1.0, .25, .04, [Wd('#a8774a')], (g, o) => { box(g, o.m[0], o.w, o.h, o.d, 0, 0, 0); for (let i = 0; i < 4; i++) { cyl(g, mat('glass', '#e9f2f2', { opacity: .5 }), .045, .045, .16, -.35 + i * .13, o.h, 0); cyl(g, mat('wood', ['#c99a2e', '#6b4a33', '#b5573b', '#e8dfcf'][i]), .04, .04, .1, -.35 + i * .13, o.h, 0); } cyl(g, porc(), .12, .1, .03, .3, o.h, 0); }, { fl: 'w', y: 1.5 });
  I('davlumbaz', 'Davlumbaz (aspiratör)', 'mutfak', .9, .5, .9, [Mt('#b9bec4', 'Gövde')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, .08, d, 0, 0, 0); cyl(g, m[0], .2, w * .6, .14, 0, .08, -.05, 4).rotation.y = PI / 4; box(g, m[0], .3, h - .2, .25, 0, .2, -d / 2 + .125); box(g, blk(), w - .1, .005, d - .1, 0, -.004, 0); }, { fl: 'w', y: 1.55 });
  I('buzdolabi', 'Buzdolabı', 'mutfak', .7, .7, 1.86, [Ap(), Mt('#b9bec4', 'Kulp')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, h, d, 0, 0, 0, .02); box(g, mat('p', '#000', { transparent: true, opacity: .4 }), w - .01, .008, .004, 0, h * .62, d / 2); box(g, m[1], .025, .35, .03, w / 2 - .06, h * .62 + .1, d / 2 + .015); box(g, m[1], .025, .3, .03, w / 2 - .06, h * .62 - .4, d / 2 + .015); }, { fl: 'w' });
  I('buzdolabiSBS', 'Gardırop tipi buzdolabı', 'mutfak', .91, .72, 1.78, [Ap('#1f1f21'), Mt('#b9bec4', 'Kulp')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, h, d, 0, 0, 0, .02); box(g, mat('p', '#000', { transparent: true, opacity: .4 }), .008, h - .02, .004, 0, .01, d / 2); for (const s of [-1, 1]) box(g, m[1], .025, .9, .03, s * .05, .6, d / 2 + .015); box(g, mat('p', '#2a2c30'), .18, .28, .01, -w / 4, 1.05, d / 2 + .002); }, { fl: 'w' });
  I('buzdolabiRetro', 'Retro buzdolabı', 'mutfak', .62, .68, 1.53, [Ap('#a9d6c4'), Mt('#d9dde2', 'Kulp')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, h, d, 0, 0, 0, .08); box(g, m[1], .04, .2, .05, -w / 2 + .1, h * .78, d / 2); box(g, m[1], .04, .3, .05, -w / 2 + .1, h * .4, d / 2); box(g, mat('p', '#000', { transparent: true, opacity: .4 }), w - .04, .008, .004, 0, h * .7, d / 2 + .002); box(g, m[1], .2, .03, .01, w / 2 - .15, h * .9, d / 2 + .002); }, { fl: 'w' });
  I('bulasik', 'Bulaşık makinesi', 'mutfak', .6, .6, .85, [Ap(), Mt('#b9bec4', 'Kulp')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, h, d, 0, 0, 0); box(g, mat('p', '#222'), w - .02, .08, .01, 0, h - .1, d / 2); box(g, m[1], .4, .02, .03, 0, h - .16, d / 2 + .01); }, { fl: 'w' });
  I('ada', 'Mutfak adası', 'mutfak', 1.8, 1.0, .92, [Lm('#283a57', 'Gövde'), St('#ecebe7'), Mt('#d1a84f', 'Kulp')], (g, o) => {
    const { w, d, h, m } = o, sub = new T.Group(); g.add(sub); sub.position.z = -d / 2 + .31; counter(sub, { w, d: .62, h, m, o: o.o }, o.o['Ocak'] === 'Var' ? { hob: 0 } : {});
    box(g, m[1], w + .02, .04, d, 0, h - .04, 0); for (const s of [-1, 1]) box(g, m[1], .04, h - .04, d - .62, s * (w / 2 - .01), 0, d / 2 - (d - .62) / 2);
  }, { o: { 'Ocak': ['Yok', 'Var'] } });
  I('barSandalye', 'Bar sandalyesi', 'mutfak', .42, .42, 1.0, [Fb('#8b5a36', 'Oturak'), Mt('#2a2a2a', 'Ayak')], (g, o) => { const { m } = o; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = box(g, m[1], .025, .76, .025, sx * .15, 0, sz * .15); l.rotation.set(sz * .08, 0, -sx * .08); } tor(g, m[1], .17, .01, 0, .3, 0, PI * 2, PI / 2); rbox(g, m[0], .38, .06, .36, 0, .74, 0, .025); rbox(g, m[0], .36, .2, .05, 0, .8, -.17, .02); });
  I('mikrodalga', 'Mikrodalga', 'mutfak', .5, .38, .3, [Ap('#1f1f21')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, h, d, 0, 0, 0, .015); box(g, mat('p', '#0b0b0c', { roughness: .1 }), w * .68, h - .06, .005, -w * .13, .03, d / 2); box(g, mat('p', '#444'), w * .2, h - .06, .005, w * .37, .03, d / 2); }, { fl: 's' });
  I('kahve', 'Kahve makinesi', 'mutfak', .3, .38, .38, [Ap('#b8302c')], (g, o) => { const { m } = o; rbox(g, m[0], .3, .38, .2, 0, 0, -.09, .03); rbox(g, m[0], .3, .08, .38, 0, .3, 0, .03); box(g, m[0], .3, .03, .36, 0, 0, 0); cyl(g, porc(), .04, .035, .07, 0, .03, .1); }, { fl: 's' });
  I('caydanlik', 'Çaydanlık takımı', 'mutfak', .25, .25, .38, [Mt('#d9dde2')], (g, o) => { const { m } = o; cyl(g, m[0], .1, .12, .16, 0, 0, 0, 24); cyl(g, m[0], .065, .08, .12, 0, .16, 0, 24); sph(g, m[0], .015, 0, .3, 0); tor(g, mat('p', '#1a1a1a'), .07, .01, 0, .22, 0, PI, 0, PI / 2); }, { fl: 's' });
  I('meyve', 'Meyve kasesi', 'mutfak', .3, .3, .14, [Wd('#a8774a', 'Kase')], (g, o) => { cyl(g, o.m[0], .15, .08, .07, 0, 0, 0, 24); const R = rnd(4); for (let i = 0; i < 6; i++) sph(g, mat('p', ['#c0392b', '#e67e22', '#f1c40f', '#7cb342'][i % 4], { roughness: .4 }), .04, (R() - .5) * .14, .09 + R() * .04, (R() - .5) * .14); }, { fl: 's' });

  // ----- BANYO -----
  I('klozet', 'Klozet', 'banyo', .38, .65, .78, [Pc()], (g, o) => {
    const P = o.m[0], d = o.d; const a = cyl(g, P, .12, .15, .3, 0, 0, .04, 24); a.scale.z = 1.4; const b = cyl(g, P, .19, .15, .1, 0, .3, .06, 28); b.scale.z = 1.3;
    const s = tor(g, P, .15, .028, 0, .42, .07, PI * 2, PI / 2); s.scale.y = 1.3; box(g, P, .36, .38, .17, 0, .4, -d / 2 + .085); box(g, P, .38, .03, .19, 0, .78, -d / 2 + .09); cyl(g, mat('met', '#d9dde2'), .02, .02, .01, 0, .81, -d / 2 + .09);
  }, { fl: 'w' });
  I('asmaKlozet', 'Asma klozet (gömme rezervuar)', 'banyo', .36, .55, 1.15, [Pc(), Mt('#d9dde2', 'Kumanda')], (g, o) => { const P = o.m[0]; const b = rbox(g, P, .36, .18, .5, 0, .25, .02, .08); rbox(g, P, .35, .03, .48, 0, .43, .03, .03); box(g, o.m[1], .24, .16, .015, 0, 1.0, -o.d / 2 + .008); }, { fl: 'w' });
  const LAV = [['lavabo', 'Lavabo dolabı (beyaz)', '#f4f4f2', '#d9dde2', 'Klasik'], ['lavaboAhsap', 'Lavabo dolabı (ahşap)', '#a8774a', '#2a2a2a', 'Kare'], ['lavaboAnt', 'Lavabo dolabı (antrasit)', '#41454b', '#d1a84f', 'Şelale']];
  for (const [id, n, k, mm, fs] of LAV) I(id, n, 'banyo', .8, .46, .5, [Lm(k, 'Dolap'), Mt(mm, 'Musluk'), Pc()], (g, o) => { const { w, d, h, m } = o; cabinet(g, { w, d, h, m: [m[0], m[1]] }, { cols: 2, lh: 0, nohandle: true }); rbox(g, m[2], w + .02, .12, d + .02, 0, h, 0, .02); box(g, mat('porc', '#e4e8ea'), w - .2, .005, d - .16, 0, h + .12, .03); faucet(g, m[1], 0, h + .12, -d / 2 + .06, o.o['Musluk'] || fs); }, { fl: 'w', y: .35, o: { 'Musluk': FAUCETS }, od: { 'Musluk': fs } });
  I('ayakliLavabo', 'Ayaklı lavabo', 'banyo', .55, .45, .85, [Pc(), Mt('#d9dde2', 'Musluk')], (g, o) => { const { m } = o; const p = cyl(g, m[0], .08, .12, .7, 0, 0, -.05, 20); p.scale.z = .8; rbox(g, m[0], .55, .15, .45, 0, .7, 0, .05); box(g, mat('porc', '#e4e8ea'), .4, .005, .3, 0, .85, .03); faucet(g, m[1], 0, .85, -.17, 'Klasik'); }, { fl: 'w' });
  I('aynaIsikli', 'Işıklı banyo aynası', 'banyo', .8, .04, .8, [Mt('#2a2a2a', 'Çerçeve')], (g, o) => { const { w, h, m } = o; box(g, m[0], w, h, .03, 0, 0, 0); plane(g, mat('mirror', '#e8edf0'), w - .04, h - .04, 0, h / 2, .016); const lm = lampM(true); for (const [a, b, c, e] of [[w - .12, .012, 0, .06], [w - .12, .012, 0, h - .07]]) box(g, lm, a, b, .004, c, e, .019); }, { fl: 'w', y: 1.15 });
  I('dolapAyna', 'Aynalı banyo dolabı', 'banyo', .7, .15, .7, [Lm('#f4f4f2')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, h, d, 0, 0, 0); plane(g, mat('mirror', '#e8edf0'), w / 2 - .02, h - .04, -w / 4, h / 2, d / 2 + .002); plane(g, mat('mirror', '#e8edf0'), w / 2 - .02, h - .04, w / 4, h / 2, d / 2 + .002); }, { fl: 'w', y: 1.2 });
  I('kuvet', 'Küvet', 'banyo', 1.7, .75, .58, [Pc(), Mt('#d9dde2', 'Musluk')], (g, o) => { const { w, d, h, m } = o, t = .08; box(g, m[0], w, h, t, 0, 0, d / 2 - t / 2); box(g, m[0], w, h, t, 0, 0, -d / 2 + t / 2); box(g, m[0], t, h, d, w / 2 - t / 2, 0, 0); box(g, m[0], t, h, d, -w / 2 + t / 2, 0, 0); box(g, m[0], w, .2, d, 0, 0, 0); box(g, mat('glass', '#bfe3ef', { opacity: .55 }), w - .2, .01, d - .2, 0, .4, 0); faucet(g, m[1], -w / 2 + .25, h, -d / 2 + .05, 'Klasik'); }, { fl: 'w' });
  I('dus', 'Duşakabin (kare)', 'banyo', .9, .9, 2.0, [Mt('#d9dde2', 'Profil'), Pc()], (g, o) => { const { w, d, h, m } = o, gm = mat('glass', '#cfe6ef'); box(g, m[1], w, .06, d, 0, 0, 0); box(g, gm, w, h - .06, .01, 0, .06, d / 2 - .01); box(g, gm, .01, h - .06, d, w / 2 - .01, .06, 0); box(g, m[0], w, .03, .03, 0, h - .03, d / 2 - .01); box(g, m[0], .03, .03, d, w / 2 - .01, h - .03, 0); box(g, m[0], .02, 1.0, .02, -w / 2 + .1, 1.0, -d / 2 + .03); cyl(g, m[0], .1, .1, .015, -w / 2 + .2, 1.95, -d / 2 + .15); box(g, m[0], .015, .015, .15, -w / 2 + .2, 1.97, -d / 2 + .07); }, { fl: 'w' });
  I('walkin', 'Walk-in duş', 'banyo', 1.2, .9, 2.0, [Mt('#2a2a2a', 'Profil'), Pc('#a9abad')], (g, o) => { const { w, d, h, m } = o; box(g, m[1], w, .03, d, 0, 0, 0); box(g, mat('glass', '#cfe6ef'), .01, h - .03, d, 0, .03, 0); box(g, m[0], .02, .02, .9, 0, h - .1, -d / 2 + .45); cyl(g, m[0], .15, .15, .01, -w / 4, 2.0, 0, 32); box(g, m[0], .015, .3, .015, -w / 4, 2.0, -d / 2 + .02); }, { fl: 'w' });
  I('havlupan', 'Havlupan', 'banyo', .5, .08, .9, [Mt('#d9dde2')], (g, o) => { const { w, h, m } = o; for (const s of [-1, 1]) cyl(g, m[0], .015, .015, h, s * (w / 2 - .02), 0, 0, 10); for (let i = 0; i < 8; i++) cylX(g, m[0], .01, w - .04, 0, .06 + i * (h - .1) / 7, 0, 8); box(g, mat('fab', '#efe5d0'), w - .1, .45, .02, 0, .3, .03); }, { fl: 'w', y: .35 });
  I('camasir', 'Çamaşır makinesi', 'banyo', .6, .6, .85, [Ap('#f2f2f2')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, h, d, 0, 0, 0); tor(g, mat('met', '#b9bec4'), .19, .025, 0, .42, d / 2 + .01); cyl(g, mat('glass', '#5a6b78', { opacity: .7 }), .17, .17, .01, 0, .42, d / 2, 32).rotation.x = PI / 2; box(g, mat('p', '#d0d3d6'), w - .04, .1, .01, 0, h - .13, d / 2); cyl(g, mat('met', '#b9bec4'), .03, .03, .02, w / 4, h - .08, d / 2 + .01).rotation.x = PI / 2; }, { fl: 'w' });
  I('kurutma', 'Kurutma makinesi', 'banyo', .6, .6, .85, [Ap('#f2f2f2')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, h, d, 0, 0, 0); tor(g, mat('met', '#2a2a2a'), .2, .02, 0, .42, d / 2 + .01); cyl(g, mat('p', '#2a2c30'), .18, .18, .01, 0, .42, d / 2, 32).rotation.x = PI / 2; box(g, mat('p', '#2a2c30'), w - .04, .1, .01, 0, h - .13, d / 2); }, { fl: 'w' });
  I('kirli', 'Kirli sepeti', 'banyo', .4, .4, .6, [Fb('#c9a46a', 'Hasır')], (g, o) => { cyl(g, o.m[0], .2, .17, .58, 0, 0, 0, 20); cyl(g, o.m[0], .21, .21, .03, 0, .58, 0, 20); });
  I('banyoBoy', 'Banyo boy dolabı', 'banyo', .4, .35, 1.7, [Lm('#f4f4f2'), Mt('#d9dde2', 'Kulp')], (g, o) => cabinet(g, o, { cols: 1, rows: 2, lh: .1 }), { fl: 'w' });

  // ----- EK LAVABOLAR & BANYO -----
  const basin = (g, P, w, d, x, y, z) => { rbox(g, P, w, .12, d, x, y, z, .03); box(g, mat('porc', '#e4e8ea'), w - .08, .005, d - .08, x, y + .121, z + .01); cyl(g, mat('met', '#9a9ea3'), .02, .02, .006, x, y + .122, z + .02, 10); };
  const bowl = (g, P, r, x, y, z, sq) => { if (sq) { rbox(g, P, r * 2, .14, r * 1.5, x, y, z, .03); box(g, mat('porc', '#e4e8ea'), r * 2 - .05, .005, r * 1.5 - .05, x, y + .141, z); } else { const b = cyl(g, P, r, r * .7, .14, x, y, z, 28); cyl(g, mat('porc', '#e4e8ea'), r - .02, r - .02, .005, x, y + .137, z, 28); } };
  for (const [id, n, k, mm, fs] of [['lavaboMese', 'Lavabo dolabı (açık meşe)', '#d8b98e', '#2a2a2a', 'Kare'], ['lavaboAdacayi', 'Lavabo dolabı (adaçayı)', '#9aab95', '#d1a84f', 'Klasik'], ['lavaboLacivert', 'Lavabo dolabı (lacivert)', '#283a57', '#d1a84f', 'Spiral'], ['lavaboSiyah', 'Lavabo dolabı (siyah mat)', '#262626', '#2a2a2a', 'Şelale'], ['lavaboBordo', 'Lavabo dolabı (bordo)', '#6b2a35', '#d1a84f', 'Klasik']])
    I(id, n, 'banyo', .8, .46, .5, [Lm(k, 'Dolap'), Mt(mm, 'Musluk'), Pc()], (g, o) => { const { w, d, h, m } = o; cabinet(g, { w, d, h, m: [m[0], m[1]] }, { cols: 1, rows: 2, lh: 0 }); basin(g, m[2], w + .02, d + .02, 0, h, 0); faucet(g, m[1], 0, h + .12, -d / 2 + .06, o.o['Musluk'] || fs); }, { fl: 'w', y: .35, o: { 'Musluk': FAUCETS }, od: { 'Musluk': fs } });
  I('lavaboCift', 'Çift lavabolu dolap', 'banyo', 1.4, .5, .5, [Lm('#f4f4f2', 'Dolap'), Mt('#d9dde2', 'Musluk'), Pc()], (g, o) => {
    const { w, d, h, m } = o; cabinet(g, { w, d, h, m: [m[0], m[1]] }, { cols: 4, lh: 0 }); rbox(g, m[2], w + .02, .1, d + .02, 0, h, 0, .02);
    for (const s of [-1, 1]) { box(g, mat('porc', '#e4e8ea'), w / 2 - .25, .005, d - .18, s * w / 4, h + .101, .03); faucet(g, m[1], s * w / 4, h + .1, -d / 2 + .06, o.o['Musluk'] || 'Kare'); }
  }, { fl: 'w', y: .35, o: { 'Musluk': FAUCETS } });
  I('lavaboCanak', 'Çanak lavabo + ahşap tezgah', 'banyo', 1.0, .5, .9, [Wd('#a8774a', 'Tezgah'), Pc(), Mt('#2a2a2a', 'Musluk')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .06, d, 0, h - .2, 0); box(g, m[0], w, .03, d - .05, 0, .25, 0); for (const s of [-1, 1]) box(g, mat('met', m[2].color.getStyle()), .03, h - .2, d - .05, s * (w / 2 - .02), 0, 0);
    bowl(g, m[1], .2, 0, h - .14, .03, o.o['Çanak'] === 'Kare'); const f = new T.Group(); g.add(f); f.position.set(0, h - .14, -d / 2 + .06); cyl(f, m[2], .015, .015, .32, 0, 0, 0, 10); cylZ(f, m[2], .012, .16, 0, .3, .08, 8);
    for (const x of [-.25, .2]) box(g, mat('fab', '#efe5d0'), .25, .08, .3, x, .28, 0);
  }, { fl: 'w', o: { 'Çanak': ['Yuvarlak', 'Kare'] } });
  I('lavaboMermer', 'Mermer konsol lavabo (ayaklı)', 'banyo', 1.0, .5, .85, [St('#ecebe7', 'Mermer'), Mt('#d1a84f', 'Ayak / musluk'), Pc()], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .1, d, 0, h - .1, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, m[1], .015, .015, h - .1, sx * (w / 2 - .06), 0, sz * (d / 2 - .06), 8);
    box(g, m[1], w - .12, .02, .02, 0, .2, d / 2 - .06); box(g, m[1], w - .12, .02, .02, 0, .2, -d / 2 + .06); box(g, mat('porc', '#e4e8ea'), w - .3, .005, d - .18, 0, h + .001, .03); faucet(g, m[1], 0, h, -d / 2 + .06, o.o['Musluk'] || 'Spiral');
    tor(g, m[1], .12, .008, w / 2 + .01, h - .2, 0, PI, 0, PI / 2, 0);
  }, { fl: 'w', o: { 'Musluk': FAUCETS } });
  I('lavaboMini', 'Küçük lavabo (misafir WC)', 'banyo', .45, .3, .85, [Pc(), Mt('#d9dde2', 'Musluk')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, .14, d, 0, h - .14, 0, .03); box(g, mat('porc', '#e4e8ea'), w - .08, .005, d - .1, 0, h + .001, .02); cyl(g, m[0], .04, .04, h - .5, 0, .35, -d / 2 + .05, 12); faucet(g, m[1], 0, h, -d / 2 + .05, 'Kare'); }, { fl: 'w' });
  I('lavaboKose', 'Köşe lavabo', 'banyo', .45, .45, .85, [Pc(), Mt('#d9dde2', 'Musluk')], (g, o) => { const { w, h, m } = o; const c = cyl(g, m[0], w * .7, w * .7, .14, -w / 2, h - .14, -w / 2, 4); c.rotation.y = PI / 4; c.scale.set(1, 1, 1); cyl(g, mat('porc', '#e4e8ea'), w * .45, w * .45, .005, -w / 2 + .14, h + .001, -w / 2 + .14, 20); faucet(g, m[1], -w / 2 + .06, h, -w / 2 + .06, 'Klasik'); }, { fl: 'w' });
  I('lavaboRetro', 'Retro ayaklı lavabo dolabı', 'banyo', .8, .48, .85, [Lm('#9aab95', 'Dolap'), St('#f1ece3', 'Tezgah'), Mt('#d1a84f', 'Musluk')], (g, o) => {
    const { w, d, h, m } = o; legs(g, m[2], w - .04, d - .04, .15, .04, .015); box(g, m[0], w, h - .2, d, 0, .15, 0); for (const s of [-1, 1]) box(g, mat('lam', '#000', { transparent: true, opacity: .12 }), w / 2 - .06, h - .32, .005, s * w / 4, .21, d / 2 + .002); for (const s of [-1, 1]) sph(g, m[2], .015, s * .05, h - .3, d / 2 + .01);
    box(g, m[1], w + .02, .05, d + .02, 0, h - .05, 0); bowl(g, porc(), .17, 0, h - .05, .03); faucet(g, m[2], 0, h, -d / 2 + .06, 'Spiral');
  }, { fl: 'w' });
  I('lavaboAyakli2', 'Tam ayaklı lavabo (monoblok)', 'banyo', .45, .4, .85, [Pc()], (g, o) => { const { w, d, h, m } = o; const c = cyl(g, m[0], w / 2, w * .32, h, 0, 0, 0, 28); c.scale.z = d / w; cyl(g, mat('porc', '#e4e8ea'), w / 2 - .03, w / 2 - .03, .005, 0, h + .001, 0, 28).scale.z = d / w; faucet(g, mat('met', '#d9dde2'), 0, h, -d / 2 + .05, 'Kare'); }, { fl: 'w' });
  I('kuvetAyakli', 'Ayaklı küvet (klasik)', 'banyo', 1.7, .8, .75, [Pc(), Mt('#d1a84f', 'Ayak / musluk')], (g, o) => {
    const { w, d, h, m } = o; const b = rbox(g, m[0], w, h - .12, d, 0, .12, 0, .3); for (const sx of [-1, 1]) for (const sz of [-1, 1]) sph(g, m[1], .05, sx * (w / 2 - .25), .06, sz * (d / 2 - .15), 1, 1.2, 1);
    box(g, mat('porc', '#e4e8ea'), w - .16, .005, d - .14, 0, h + .001, 0); box(g, mat('water', '#bfe3ee', { transparent: true, opacity: .6 }), w - .2, .005, d - .18, 0, h - .07, 0);
    cyl(g, m[1], .015, .015, h + .2, -w / 2 - .05, 0, 0, 8); cylX(g, m[1], .012, .15, -w / 2 + .02, h + .2, 0, 8);
  });
  I('jakuzi', 'Köşe jakuzi', 'banyo', 1.5, 1.5, .6, [Pc(), Mt('#d9dde2', 'Musluk')], (g, o) => {
    const { w, d, h, m } = o; const S = new T.Shape(); S.moveTo(0, 0); S.lineTo(w, 0); S.lineTo(w, d * .35); S.quadraticCurveTo(w * .8, d * .8, w * .35, d); S.lineTo(0, d); S.lineTo(0, 0);
    const ge = G('jk' + r3(w) + r3(d) + r3(h), () => { const e = new T.ExtrudeGeometry(S, { depth: h, bevelEnabled: false }); e.rotateX(-PI / 2); e.translate(-w / 2, 0, d / 2); return e; }); const me = new T.Mesh(ge, m[0]); g.add(me);
    const w2 = new T.Mesh(G('jkw' + r3(w) + r3(d), () => { const S2 = new T.Shape(); S2.moveTo(.1, .1); S2.lineTo(w - .1, .1); S2.lineTo(w - .1, d * .35); S2.quadraticCurveTo(w * .78, d * .72, w * .35, d - .1); S2.lineTo(.1, d - .1); const e = new T.ShapeGeometry(S2); e.rotateX(-PI / 2); e.translate(-w / 2, 0, d / 2); return e; }), mat('water', '#9fd3e6', { transparent: true, opacity: .75 })); w2.position.y = h + .002; g.add(w2);
    for (let i = 0; i < 4; i++) cyl(g, m[1], .025, .025, .01, -w / 2 + .3 + i * .25, h + .003, -d / 2 + .2, 10);
  });
  I('dusTekne', 'Duş teknesi + sürgülü cam', 'banyo', 1.2, .8, 2.0, [Pc('#f7f7f5'), Mt('#d9dde2', 'Profil')], (g, o) => {
    const { w, d, h, m } = o, Gm = mat('glass', '#cfe6ef'); box(g, m[0], w, .05, d, 0, 0, 0); box(g, mat('met', '#9a9ea3'), .12, .006, .12, 0, .05, 0);
    box(g, Gm, w * .55, h - .1, .01, -w * .22, .05, d / 2 - .02); box(g, Gm, w * .55, h - .1, .01, w * .22, .05, d / 2 - .05); box(g, m[1], w, .03, .03, 0, h - .05, d / 2 - .035); box(g, Gm, .01, h - .05, d, w / 2 - .01, .05, 0);
    cyl(g, m[1], .12, .12, .01, -w / 4, h - .15, -d / 2 + .2, 20); box(g, m[1], .02, .02, .2, -w / 4, h - .1, -d / 2 + .1);
  });
  I('dusSet', 'Yağmurlama duş seti (duvar)', 'banyo', .35, .4, 2.1, [Mt('#2a2a2a')], (g, o) => { const { h, d, m } = o; cyl(g, m[0], .012, .012, h - 1, 0, 1, -d / 2 + .03, 8); cylZ(g, m[0], .012, .35, 0, h - .02, -d / 2 + .2, 8); cyl(g, m[0], .15, .15, .012, 0, h - .05, -d / 2 + .3, 24); box(g, m[0], .2, .08, .05, 0, 1.05, -d / 2 + .03); }, { fl: 'w' });
  I('bide', 'Bide', 'banyo', .36, .55, .4, [Pc(), Mt('#d9dde2', 'Musluk')], (g, o) => { const { d, h, m } = o; const b = rbox(g, m[0], .36, h, .5, 0, 0, .02, .1); box(g, mat('porc', '#e4e8ea'), .26, .005, .34, 0, h + .001, .05); faucet(g, m[1], 0, h, -d / 2 + .08, 'Klasik'); }, { fl: 'w' });
  I('aynaOval', 'Oval ayna (çerçeveli)', 'banyo', .6, .04, .9, [Mt('#d1a84f', 'Çerçeve')], (g, o) => { const { w, h, m } = o; const f = cyl(g, m[0], w / 2, w / 2, .025, 0, h / 2, 0, 40); f.rotation.x = PI / 2; f.scale.set(1, 1, h / w); f.position.y = h / 2; const mi = cyl(g, mat('mirror', '#e8edf0'), w / 2 - .025, w / 2 - .025, .028, 0, h / 2, 0, 40); mi.rotation.x = PI / 2; mi.scale.set(1, 1, h / w); mi.position.set(0, h / 2, .002); }, { fl: 'w', y: 1.1 });
  I('aynaKemer', 'Kemerli ayna', 'banyo', .6, .04, 1.0, [Mt('#2a2a2a', 'Çerçeve')], (g, o) => { const { w, h, m } = o; box(g, m[0], w, h - w / 2, .025, 0, 0, 0); const t = cyl(g, m[0], w / 2, w / 2, .025, 0, 0, 0, 32); t.rotation.x = PI / 2; t.position.y = h - w / 2; plane(g, mat('mirror', '#e8edf0'), w - .04, h - w / 2, 0, (h - w / 2) / 2 + .02, .013); const c = cyl(g, mat('mirror', '#e8edf0'), w / 2 - .02, w / 2 - .02, .027, 0, 0, 0, 32); c.rotation.x = PI / 2; c.position.set(0, h - w / 2, .002); }, { fl: 'w', y: 1.0 });
  I('banyoRaf', 'Banyo rafı (3 katlı)', 'banyo', .6, .2, .7, [Mt('#2a2a2a'), Wd('#c49a6c', 'Raf')], (g, o) => { const { w, d, h, m } = o; for (let i = 0; i < 3; i++) box(g, m[1], w, .025, d, 0, i * (h - .03) / 2, 0); for (const s of [-1, 1]) box(g, m[0], .015, h, .015, s * (w / 2 - .01), 0, d / 2 - .01); box(g, mat('fab', '#efe5d0'), .25, .12, .15, -.12, .025, 0); cyl(g, porc('#2f3b5c'), .04, .04, .15, .15, (h - .03) / 2 + .025, 0, 14); }, { fl: 'w', y: 1.2 });
  I('havluAskisi', 'Ayaklı havluluk', 'banyo', .5, .3, 1.5, [Mt('#2a2a2a'), Fb('#efe5d0', 'Havlu')], (g, o) => { const { w, d, h, m } = o; for (const s of [-1, 1]) { box(g, m[0], .02, h, .02, s * (w / 2 - .01), 0, 0); box(g, m[0], .02, .02, d, s * (w / 2 - .01), 0, 0); } for (const y of [h * .45, h * .7, h - .02]) cylX(g, m[0], .01, w, 0, y, 0, 8); box(g, m[1], w - .1, .5, .03, 0, h * .7 - .48, .02); }, {});
  I('banyoPaspas', 'Banyo paspası', 'banyo', .8, .5, .015, [Fb('#e8dfcf')], (g, o) => { rbox(g, o.m[0], o.w, .015, o.d, 0, 0, 0, .007); }, { fl: 'f' });
  I('aksesuar', 'Banyo aksesuar seti', 'banyo', .32, .12, .2, [Pc('#f7f7f5'), Mt('#d1a84f', 'Metal')], (g, o) => { const { m } = o; cyl(g, m[0], .035, .035, .18, -.1, 0, 0, 16); cyl(g, m[1], .008, .008, .04, -.1, .18, 0, 8); cyl(g, m[0], .04, .035, .1, .02, 0, 0, 16); cyl(g, porc('#b9c4c9'), .035, .035, .09, .02, .1, 0, 16); box(g, m[0], .1, .02, .07, .12, 0, 0); }, { fl: 's' });
  I('wcRulo', 'Tuvalet kağıtlığı + fırça', 'banyo', .3, .15, .75, [Mt('#2a2a2a')], (g, o) => { const { m, h } = o; box(g, m[0], .2, .02, .15, 0, 0, 0); cyl(g, m[0], .01, .01, h, 0, 0, -.05, 8); for (const y of [h * .55, h * .85]) { cylX(g, m[0], .008, .14, .07, y, -.05, 8); cylX(g, mat('fab', '#fbfaf7'), .055, .1, .08, y - .06, -.03, 16); } cyl(g, m[0], .045, .045, .15, -.06, .02, 0, 14); }, {});
  I('camasirDolap', 'Çamaşır makinesi dolabı', 'banyo', .7, .65, 1.9, [Lm('#f4f4f2'), Ap('#f2f2f2')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], .02, h, d, -w / 2 + .01, 0, 0); box(g, m[0], .02, h, d, w / 2 - .01, 0, 0); box(g, m[0], w, .02, d, 0, h - .02, 0); box(g, m[0], w, .02, d, 0, .9, 0); box(g, m[0], w, .02, d, 0, 1.4, 0); box(g, m[1], w - .08, .85, d - .05, 0, 0, 0); tor(g, mat('met', '#b9bec4'), .18, .022, 0, .42, d / 2 - .02); box(g, m[1], w - .08, .48, d - .05, 0, .92, 0); for (let i = 0; i < 3; i++) box(g, mat('fab', ['#efe5d0', '#a9c2dc', '#d9aaa6'][i]), .18, .2, .3, -.2 + i * .2, 1.42, 0); }, { fl: 'w' });

  // ----- AYDINLATMA -----
  I('lambaderArk', 'Lambader (ark)', 'isik', 1.3, .4, 1.95, [St('#ecebe7', 'Taban'), Mt('#d9dde2', 'Gövde')], (g, o) => {
    const { w, h, m } = o, x0 = -w / 2 + .18, R = (w - .36) / 2, yt = h - R - .02, on = o.o['Işık'] !== 'Kapalı';
    box(g, m[0], .3, .08, .3, x0, 0, 0); cyl(g, m[1], .015, .015, yt - .08, x0, .08, 0, 10);
    tor(g, m[1], R, .015, x0 + R, yt, 0, PI); cyl(g, m[1], .008, .008, .12, x0 + 2 * R, yt - .12, 0, 6);
    sph(g, m[1], .2, x0 + 2 * R, yt - .14, 0, 1, .55, 1); sph(g, lampM(on), .06, x0 + 2 * R, yt - .2, 0);
    g.userData.light = on ? [x0 + 2 * R, yt - .3, 0, '#ffd6a0', .7] : null;
  }, { l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('lambaderTri', 'Lambader (üç ayaklı)', 'isik', .55, .55, 1.6, [Fb('#e8dfcf', 'Abajur'), Wd('#c49a6c', 'Ayak')], (g, o) => { const { m } = o; for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2, l = box(g, m[1], .03, 1.3, .03, Math.sin(a) * .12, 0, Math.cos(a) * .12); l.rotation.set(Math.cos(a) * .12, 0, -Math.sin(a) * .12); } cyl(g, m[0], .2, .24, .32, 0, 1.25, 0, 28); sph(g, lampM(o.o['Işık'] !== 'Kapalı'), .05, 0, 1.33, 0); g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, 1.35, 0, '#ffd6a0', .6] : null; }, { l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('lambaderGlob', 'Lambader (opal küre)', 'isik', .35, .35, 1.6, [Mt('#d1a84f')], (g, o) => { cyl(g, o.m[0], .15, .16, .02, 0, 0, 0, 24); cyl(g, o.m[0], .012, .012, 1.4, 0, .02, 0); sph(g, mat('opal', '#fffaf0', { emissive: '#ffe3b8', emissiveIntensity: o.o['Işık'] !== 'Kapalı' ? .9 : 0, transparent: true, opacity: .95 }), .16, 0, 1.44, 0); g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, 1.44, 0, '#ffe0b0', .6] : null; }, { l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('abajur', 'Abajur', 'isik', .35, .35, .55, [Fb('#efe5d0', 'Abajur'), Pc('#b8653f')], (g, o) => { const { m } = o; sph(g, m[1], .11, 0, .12, 0, 1, 1.1, 1); cyl(g, mat('met', '#d1a84f'), .01, .01, .15, 0, .23, 0); cyl(g, m[0], .12, .17, .2, 0, .35, 0, 28); g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, .4, 0, '#ffd0a0', .35] : null; sph(g, lampM(o.o['Işık'] !== 'Kapalı'), .035, 0, .4, 0); }, { fl: 's', l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('mantar', 'Mantar masa lambası', 'isik', .3, .3, .4, [Cl('#efe5d0', 'Renk')], (g, o) => { cyl(g, o.m[0], .1, .11, .02, 0, 0, 0); cyl(g, o.m[0], .025, .03, .26, 0, .02, 0); sph(g, o.m[0], .15, 0, .28, 0, 1, .55, 1); g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, .25, 0, '#ffd0a0', .3] : null; }, { fl: 's', l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('sarkit', 'Sarkıt lamba', 'isik', .4, .4, 1.0, [Mt('#2a2a2a', 'Abajur')], (g, o) => { const { h, m } = o; cyl(g, m[0], .05, .05, .02, 0, h - .02, 0); cyl(g, blk(), .004, .004, h - .3, 0, .3, 0, 6); const c = cyl(g, m[0], .04, .2, .22, 0, .08, 0, 28); c.material = m[0]; sph(g, lampM(o.o['Işık'] !== 'Kapalı'), .05, 0, .1, 0); g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, 0, 0, '#ffd6a0', .6] : null; }, { fl: 'c', l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('sarkit3', 'Üçlü sarkıt (ada üstü)', 'isik', 1.3, .3, 1.0, [Mt('#d1a84f', 'Abajur')], (g, o) => { const { w, h, m } = o; box(g, m[0], w, .02, .06, 0, h - .02, 0); for (let i = -1; i <= 1; i++) { cyl(g, blk(), .004, .004, h - .3, i * w / 3, .3, 0, 6); cyl(g, m[0], .03, .14, .2, i * w / 3, .1, 0, 24); sph(g, lampM(o.o['Işık'] !== 'Kapalı'), .04, i * w / 3, .12, 0); } g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, 0, 0, '#ffd6a0', .8] : null; }, { fl: 'c', l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('avizeKristal', 'Kristal avize', 'isik', .75, .75, .9, [Mt('#d1a84f', 'Gövde')], (g, o) => { const { h, m } = o, on = o.o['Işık'] !== 'Kapalı', cr = mat('glass', '#ffffff', { opacity: .55, emissive: '#fff3dd', emissiveIntensity: on ? .4 : 0 }); cyl(g, m[0], .01, .01, .4, 0, h - .4, 0); tor(g, m[0], .3, .012, 0, .3, 0, PI * 2, PI / 2); tor(g, m[0], .18, .01, 0, .15, 0, PI * 2, PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; cyl(g, mat('p', '#fff'), .012, .012, .06, Math.sin(a) * .3, .31, Math.cos(a) * .3, 8); sph(g, lampM(on), .022, Math.sin(a) * .3, .4, Math.cos(a) * .3, 1, 1.4, 1); for (let k = 0; k < 3; k++) sph(g, cr, .018, Math.sin(a + .2) * .28, .24 - k * .05, Math.cos(a + .2) * .28); } for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; sph(g, cr, .02, Math.sin(a) * .17, .08, Math.cos(a) * .17); } sph(g, cr, .05, 0, .0, 0, 1, 1.5, 1); g.userData.light = on ? [0, .3, 0, '#ffe2b5', .8] : null; }, { fl: 'c', l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('avizeHalka', 'Modern halka avize', 'isik', .8, .8, .7, [Mt('#2a2a2a', 'Gövde')], (g, o) => { const { h, m } = o, on = o.o['Işık'] !== 'Kapalı', lm = mat('led', '#fff', { emissive: '#fff4e0', emissiveIntensity: on ? 1 : 0 }); for (const [r, y, t] of [[.38, .1, .3], [.26, .2, -.3]]) { const a = tor(g, m[0], r, .02, 0, y, 0, PI * 2, PI / 2 + t); tor(g, lm, r, .012, 0, y - .015, 0, PI * 2, PI / 2 + t); } for (const s of [-1, 1]) cyl(g, blk(), .003, .003, h - .15, s * .25, .15, 0, 6); g.userData.light = on ? [0, .2, 0, '#fff0d8', .8] : null; }, { fl: 'c', l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('aplik', 'Duvar apliği', 'isik', .2, .2, .3, [Mt('#d1a84f')], (g, o) => { const { m } = o; box(g, m[0], .1, .14, .02, 0, .05, -.09); box(g, m[0], .02, .02, .1, 0, .1, -.04); cyl(g, mat('glass', '#fff', { opacity: .7, emissive: '#ffe0b0', emissiveIntensity: o.o['Işık'] !== 'Kapalı' ? .8 : 0 }), .06, .08, .16, 0, .06, .02, 20); g.userData.light = o.o['Işık'] !== 'Kapalı' ? [0, .15, .1, '#ffd6a0', .35] : null; }, { fl: 'w', y: 1.65, l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });

  // ----- DEKOR -----
  const rug = (g, o, round) => { const t = rugTex(o.o['Desen'] || 'Klasik', o.m[0].color.getHexString(), o.m[1].color.getHexString()); const rm = mat('rug', '#fff', { map: t, roughness: 1, color: '#ffffff' }); if (round) cyl(g, rm, o.w / 2, o.w / 2, .012, 0, 0, 0, 48); else box(g, rm, o.w, .012, o.d, 0, 0, 0); };
  const rugC = (k, a, b) => [Cl(a, 'Zemin rengi'), Cl(b, 'Desen rengi')];
  I('hali', 'Halı 200×300', 'dekor', 2.0, 3.0, .012, rugC('', '#6e2633', '#efe5d0'), (g, o) => rug(g, o), { fl: 'f', o: { 'Desen': RUGS } });
  I('hali2', 'Halı 160×230', 'dekor', 1.6, 2.3, .012, rugC('', '#cdbba1', '#4a4d52'), (g, o) => rug(g, o), { fl: 'f', o: { 'Desen': RUGS }, od: { 'Desen': 'Geometrik' } });
  I('haliYuv', 'Yuvarlak halı', 'dekor', 2.0, 2.0, .012, rugC('', '#8c9096', '#f4f4f2'), (g, o) => rug(g, o, true), { fl: 'f', o: { 'Desen': RUGS }, od: { 'Desen': 'Düz' } });
  I('yolluk', 'Yolluk (kilim)', 'dekor', .8, 3.0, .012, rugC('', '#b5573b', '#2f3b5c'), (g, o) => rug(g, o), { fl: 'f', o: { 'Desen': RUGS }, od: { 'Desen': 'Kilim' } });
  I('shaggy', 'Shaggy halı', 'dekor', 1.6, 2.3, .02, rugC('', '#f4f4f2', '#cdbba1'), (g, o) => rug(g, o), { fl: 'f', o: { 'Desen': RUGS }, od: { 'Desen': 'Shaggy' } });
  const pot = (g, m, r, h) => { cyl(g, m, r, r * .78, h, 0, 0, 0, 24); cyl(g, mat('p', '#3b2a1e', { roughness: 1 }), r * .95, r * .95, .01, 0, h - .03, 0, 20); };
  I('saksi', 'Saksı bitki (küçük)', 'dekor', .3, .3, .45, [Pt('#b8653f'), Pl()], (g, o) => { pot(g, o.m[0], .12, .18); sph(g, o.m[1], .16, 0, .3, 0, 1, .9, 1); sph(g, o.m[1], .1, .07, .38, .03); }, { fl: 's' });
  I('monstera', 'Monstera', 'dekor', .9, .9, 1.2, [Pt('#f0eeea'), Pl('#2d5a2b')], (g, o) => { pot(g, o.m[0], .2, .35); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; cyl(g, mat('plant', '#4f7a3a'), .008, .008, .5 + (i % 3) * .15, Math.sin(a) * .08, .35, Math.cos(a) * .08, 6).rotation.set(Math.cos(a) * .4, 0, -Math.sin(a) * .4); } leafy(g, o.m[1], 0, .8, 0, 11, .4, .32, .55, .25, 3); }, {});
  I('areka', 'Areka palmiyesi', 'dekor', .9, .9, 1.7, [Pt('#c9a46a'), Pl('#6fa04a')], (g, o) => { pot(g, o.m[0], .22, .4); for (let i = 0; i < 5; i++) cyl(g, mat('plant', '#7a8a4a'), .012, .012, 1.0, (i - 2) * .03, .4, (i % 2) * .03, 6); leafy(g, o.m[1], 0, 1.3, 0, 16, .7, .08, .7, .1, 9); leafy(g, o.m[1], 0, 1.05, 0, 10, .55, .07, .6, .3, 2); }, {});
  I('zeytin', 'Zeytin ağacı (saksıda)', 'dekor', .8, .8, 1.8, [Pt('#3e4045'), Pl('#7d9473')], (g, o) => { pot(g, o.m[0], .22, .45); const tr = cyl(g, mat('wood', '#6b5a48'), .035, .05, 1.0, 0, .4, 0, 8); tr.rotation.z = .06; const R = rnd(11); for (let i = 0; i < 9; i++) sph(g, o.m[1], .2, (R() - .5) * .5, 1.3 + R() * .4, (R() - .5) * .5, 1, .7, 1); }, {});
  I('kaucuk', 'Kauçuk / ficus', 'dekor', .7, .7, 1.5, [Pt('#f0eeea'), Pl('#1f3d22')], (g, o) => { pot(g, o.m[0], .18, .36); cyl(g, mat('plant', '#4a3a2a'), .02, .025, 1.0, 0, .36, 0, 8); leafy(g, o.m[1], 0, 1.25, 0, 10, .25, .12, .6, .1, 4); leafy(g, o.m[1], 0, .95, 0, 8, .25, .12, .6, .2, 5); leafy(g, o.m[1], 0, .7, 0, 6, .22, .11, .6, .3, 6); }, {});
  I('kaktus', 'Kaktüs', 'dekor', .35, .35, .95, [Pt('#b8653f'), Pl('#4f7a3a')], (g, o) => { pot(g, o.m[0], .14, .25); cyl(g, o.m[1], .07, .08, .6, 0, .25, 0, 12); sph(g, o.m[1], .07, 0, .85, 0); for (const [s, y] of [[1, .5], [-1, .62]]) { cylX(g, o.m[1], .04, .12, s * .1, y, 0, 10); cyl(g, o.m[1], .04, .04, .2, s * .16, y, 0, 10); sph(g, o.m[1], .04, s * .16, y + .2, 0); } }, {});
  I('cicek', 'Çiçek vazosu', 'dekor', .25, .25, .5, [Pc('#2f3b5c'), Cl('#d9aaa6', 'Çiçek')], (g, o) => { cyl(g, o.m[0], .06, .09, .25, 0, 0, 0, 20); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; cyl(g, mat('plant', '#4f7a3a'), .004, .004, .22, Math.sin(a) * .03, .25, Math.cos(a) * .03, 5); sph(g, o.m[1], .035, Math.sin(a) * .06, .48 + (i % 2) * .03, Math.cos(a) * .06); } }, { fl: 's' });
  for (const [id, n, w, h, st] of [['tablo', 'Tablo (soyut)', 1.0, .7, 'Soyut'], ['tabloManzara', 'Tablo (manzara)', 1.4, .8, 'Manzara'], ['tabloDikey', 'Tablo (botanik, dikey)', .6, .9, 'Botanik'], ['tabloCizgi', 'Tablo (çizgi sanat)', .5, .7, 'Çizgi'], ['tabloGeo', 'Tablo (geometrik)', .8, .8, 'Geometrik']])
    I(id, n, 'dekor', w, .04, h, [Wd('#2a2a2a', 'Çerçeve')], (g, o) => { const { w, h, m } = o, s = o.o['Stil'] || st; box(g, m[0], w, h, .03, 0, 0, 0); plane(g, mat('art', '#fff', { map: artTex(s, (o.o['Varyasyon'] | 0) + id.length), roughness: .9 }), w - .06, h - .06, 0, h / 2, .0155); }, { fl: 'w', y: 1.3, o: { 'Stil': ['Soyut', 'Manzara', 'Botanik', 'Çizgi', 'Geometrik'], 'Varyasyon': ['0', '1', '2', '3'] }, od: { 'Stil': st } });
  I('tablo3', 'Üçlü tablo seti', 'dekor', 1.6, .04, .6, [Wd('#c49a6c', 'Çerçeve')], (g, o) => { const { h, m } = o, s = o.o['Stil'] || 'Geometrik'; for (let i = -1; i <= 1; i++) { box(g, m[0], .48, h, .03, i * .55, 0, 0); plane(g, mat('art', '#fff', { map: artTex(s, i + 2 + (o.o['Varyasyon'] | 0) * 3), roughness: .9 }), .44, h - .04, i * .55, h / 2, .0155); } }, { fl: 'w', y: 1.35, o: { 'Stil': ['Geometrik', 'Soyut', 'Manzara', 'Botanik', 'Çizgi'], 'Varyasyon': ['0', '1', '2', '3'] } });
  I('saat', 'Duvar saati', 'dekor', .4, .04, .4, [Mt('#2a2a2a', 'Çerçeve')], (g, o) => { const c = new T.Group(); g.add(c); c.position.y = .2; c.rotation.x = PI / 2; cyl(c, o.m[0], .2, .2, .03, 0, -.015, 0, 40); cyl(c, porc('#fbfaf7'), .185, .185, .032, 0, -.016, 0, 40); box(g, blk(), .008, .12, .004, 0, .2, .018).rotation.z = .9; box(g, blk(), .008, .16, .004, .0, .2, .02).rotation.z = -.4; for (let i = 0; i < 12; i++) box(g, blk(), .006, .02, .003, Math.sin(i / 12 * PI * 2) * .16, .19 + Math.cos(i / 12 * PI * 2) * .16, .017); }, { fl: 'w', y: 1.75 });
  I('aynaYuv', 'Yuvarlak ayna', 'dekor', .7, .04, .7, [Mt('#d1a84f', 'Çerçeve')], (g, o) => { const r = o.w / 2; tor(g, o.m[0], r - .015, .015, 0, r, 0); const c = cyl(g, mat('mirror', '#e8edf0'), r - .02, r - .02, .01, 0, r - .005, 0, 48); c.rotation.x = PI / 2; c.position.y = r; }, { fl: 'w', y: 1.3 });
  I('perde', 'Perde (fon + tül)', 'dekor', 2.4, .15, 2.45, [Fb('#cdbba1', 'Fon'), Mt('#2a2a2a', 'Korniş')], (g, o) => { const { w, h, m } = o; cylX(g, m[1], .015, w + .1, 0, h, 0); const fw = Math.min(.6, w * .25); for (const s of [-1, 1]) for (let i = 0; i < Math.round(fw / .07); i++) cyl(g, m[0], .045, .045, h - .02, s * (w / 2 - .035 - i * .07), 0, (i % 2) * .03 - .015, 8); if (o.o['Tül'] !== 'Yok') box(g, mat('glass', '#ffffff', { opacity: .45, roughness: .9, metalness: 0 }), w - 2 * fw, h - .05, .01, 0, .02, -.04); }, { fl: 'wr', y: .15, o: { 'Tül': ['Var', 'Yok'] } });
  I('vazo', 'Dekoratif vazo', 'dekor', .2, .2, .35, [Pc('#b8653f')], (g, o) => { const m = o.m[0]; sph(g, m, .09, 0, .12, 0, 1, 1.3, 1); cyl(g, m, .04, .05, .14, 0, .2, 0, 16); }, { fl: 's' });
  I('kitaplar', 'Kitap yığını', 'dekor', .3, .22, .15, [Cl('#2f3b5c')], (g, o) => { const R = rnd(5); let y = 0; for (let i = 0; i < 4; i++) { const t = .03 + R() * .015; box(g, i ? mat('fab', BOOKC[i * 2]) : o.m[0], .26 - i * .02, t, .2 - i * .01, (R() - .5) * .02, y, 0, (R() - .5) * .3); y += t; } }, { fl: 's' });
  I('mumluk', 'Mum seti', 'dekor', .25, .12, .25, [Cl('#efe5d0', 'Mum')], (g, o) => { [[-.07, .2], [0, .14], [.07, .1]].forEach(([x, h]) => { cyl(g, o.m[0], .03, .03, h, x, 0, 0, 16); sph(g, mat('flame', '#000', { emissive: '#ffb347', emissiveIntensity: 1.3 }), .008, x, h + .015, 0, 1, 2, 1); }); }, { fl: 's' });

  // ----- ANTRE & BALKON -----
  I('portmanto', 'Portmanto (askılık)', 'antre', .5, .5, 1.8, [Wd('#c49a6c')], (g, o) => { const m = o.m[0]; for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2, l = box(g, m, .03, .4, .03, Math.sin(a) * .15, 0, Math.cos(a) * .15); l.rotation.set(Math.cos(a) * .5, 0, -Math.sin(a) * .5); } cyl(g, m, .025, .03, 1.75, 0, .1, 0, 10); for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; const k = cyl(g, m, .012, .012, .14, Math.sin(a) * .06, 1.65, Math.cos(a) * .06, 6); k.rotation.set(Math.cos(a) * .9, 0, -Math.sin(a) * .9); } sph(g, mat('fab', '#2f3b5c'), .15, .12, 1.3, .05, .6, 2.2, .5); });
  I('ayakkabilik', 'Ayakkabılık', 'antre', .9, .35, 1.0, [Lm('#f4f4f2'), Mt('#2a2a2a', 'Kulp')], (g, o) => { cabinet(g, o, { cols: 2, rows: 2, lh: .08 }); box(g, mat('wood', '#c49a6c'), o.w + .02, .025, o.d + .02, 0, o.h, 0); }, { fl: 'w' });
  I('vestiyer', 'Vestiyer (aynalı)', 'antre', 1.0, .4, 1.95, [Wd('#c49a6c'), Fb('#4a4d52', 'Minder')], (g, o) => { const { w, d, h, m } = o; cabinet(g, { w, d, h: .45, m: [m[0]] }, { cols: 2, lh: .05, nohandle: true }); rbox(g, m[1], w - .04, .06, d - .04, 0, .45, 0, .02); box(g, m[0], w, h - .55, .03, 0, .55, -d / 2 + .015); for (let i = 0; i < 4; i++) cyl(g, mat('met', '#2a2a2a'), .01, .01, .08, -.3 + i * .2, 1.6, -d / 2 + .06, 6).rotation.x = PI / 2; plane(g, mat('mirror', '#e8edf0'), .5, .7, 0, 1.15, -d / 2 + .031); }, { fl: 'w' });
  I('konsolAyna', 'Antre konsolu', 'antre', 1.1, .35, .8, [Wd('#2a2a2a'), Mt('#d1a84f', 'Ayak')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, .12, d, 0, h - .12, 0); for (const s of [-1, 1]) { box(g, m[1], .02, h - .12, .02, s * (w / 2 - .05), 0, d / 2 - .05); box(g, m[1], .02, h - .12, .02, s * (w / 2 - .05), 0, -d / 2 + .05); } box(g, m[1], w - .1, .02, .02, 0, .15, d / 2 - .05); }, { fl: 'w' });
  I('paspas', 'Kapı paspası', 'antre', .9, .6, .015, rugC('', '#6b4a33', '#cdbba1'), (g, o) => rug(g, o), { fl: 'f', o: { 'Desen': RUGS }, od: { 'Desen': 'Düz' } });
  I('bistro', 'Balkon masa seti', 'antre', 1.3, .8, .85, [Mt('#2a2a2a'), Wd('#a8774a', 'Ahşap')], (g, o) => { const { m } = o; const t = new T.Group(); g.add(t); table(t, { w: .6, d: .6, h: .72, m: [m[1], m[0]] }, { round: true, ped: true, th: .025 }); for (const s of [-1, 1]) { const c = new T.Group(); g.add(c); c.position.x = s * .5; c.rotation.y = -s * PI / 2; chair(c, { w: .42, d: .45, h: .85, m: [m[1], m[0]] }, 'metal'); } });
  I('yumurta', 'Yumurta salıncak', 'antre', 1.0, 1.0, 2.0, [Fb('#efe5d0', 'Minder'), Mt('#2a2a2a', 'Gövde')], (g, o) => { const { m } = o; cyl(g, m[1], .35, .4, .04, 0, 0, 0, 24); cyl(g, m[1], .02, .02, 1.9, 0, .04, -.38, 8); box(g, m[1], .03, .03, .45, 0, 1.92, -.18); const e = sph(g, mat('wood', '#c9a46a', { roughness: .9 }), .5, 0, 1.15, 0, .8, 1.25, .75); const c = sph(g, m[0], .5, 0, .9, .1, .62, .3, .55); cyl(g, m[1], .005, .005, .35, 0, 1.6, 0, 4); }, {});
  I('sezlong', 'Şezlong', 'antre', .65, 1.9, .8, [Wd('#a8774a'), Fb('#f4f4f2', 'Minder')], (g, o) => { const { m } = o; box(g, m[0], .6, .08, 1.3, 0, .25, .3); legs(g, m[0], .6, 1.8, .25, .05, .025, true); rbox(g, m[1], .56, .06, 1.25, 0, .33, .3, .02); const b = new T.Group(); g.add(b); b.position.set(0, .33, -.35); b.rotation.x = -.85; box(b, m[0], .6, .05, .6, 0, 0, -.3); rbox(b, m[1], .56, .06, .58, 0, .05, -.3, .02); });
  I('cicaklik', 'Uzun çiçeklik', 'antre', 1.0, .3, .7, [Pt('#3e4045'), Cl('#c0392b', 'Çiçek')], (g, o) => { const { w, m } = o; box(g, m[0], w, .4, .3, 0, 0, 0); const R = rnd(8); for (let i = 0; i < 14; i++) { const x = (R() - .5) * (w - .1), z = (R() - .5) * .2; cyl(g, mat('plant', '#4f7a3a'), .005, .005, .25, x, .4, z, 5); sph(g, i % 3 ? o.m[1] : mat('plant', '#3f7a3a'), .045, x, .66 + R() * .05, z); } });
  I('balkonKoltuk', 'Rattan balkon koltuğu', 'antre', 1.4, .75, .75, [Wd('#c9a46a', 'Rattan'), Fb('#f4f4f2', 'Minder')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, .35, d, 0, .05, 0, .04); rbox(g, m[0], w, h - .05, .1, 0, .05, -d / 2 + .05, .04); for (const s of [-1, 1]) rbox(g, m[0], .1, .55, d, s * (w / 2 - .05), .05, 0, .04); rbox(g, m[1], w - .22, .1, d - .14, 0, .4, .04, .04); for (const s of [-1, 1]) rbox(g, m[1], .45, .35, .1, s * .28, .48, -d / 2 + .16, .05); legs(g, m[0], w, d, .05, .05, .02); });

  // ----- DIGER -----
  I('klima', 'Klima (iç ünite)', 'diger', .9, .22, .3, [Ap('#f2f2f2')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, h, d, 0, 0, 0, .04); box(g, mat('p', '#c7cacc'), w - .08, .03, .02, 0, .04, d / 2 - .02); box(g, mat('p', '#3a9ad9', { emissive: '#3a9ad9', emissiveIntensity: .6 }), .02, .01, .005, w / 2 - .08, .2, d / 2); }, { fl: 'w', y: 2.05 });
  I('radyator', 'Panel radyatör (petek)', 'diger', 1.0, .1, .6, [Ap('#f2f2f2')], (g, o) => { const { w, h, m } = o; box(g, m[0], w, h, .08, 0, 0, 0); for (let i = 0; i < Math.floor(w / .05); i++) box(g, mat('p', '#000', { transparent: true, opacity: .12 }), .006, h - .1, .003, -w / 2 + .025 + i * .05, .05, .041); box(g, m[0], w, .02, .1, 0, h - .02, 0); }, { fl: 'wr', y: .12 });
  I('kombi', 'Kombi', 'diger', .42, .3, .7, [Ap('#f2f2f2')], (g, o) => { const { w, d, h, m } = o; rbox(g, m[0], w, h, d, 0, 0, 0, .03); box(g, mat('p', '#2a2c30'), .2, .06, .01, 0, .15, d / 2); for (let i = 0; i < 3; i++) cyl(g, mat('met', '#b9bec4'), .012, .012, .25, -.1 + i * .1, -.25, 0, 8); }, { fl: 'w', y: 1.5 });
  I('piyano', 'Duvar piyanosu', 'diger', 1.5, .6, 1.25, [Wd('#1a1a1a', 'Gövde')], (g, o) => { const { w, d, h, m } = o, P = mat('piano', m[0].color.getStyle(), { roughness: .08 }); box(g, P, w, h, .35, 0, 0, -d / 2 + .175); box(g, P, w, .05, .3, 0, .68, -d / 2 + .5); box(g, porc('#f7f5ef'), w - .16, .02, .15, 0, .73, -d / 2 + .42); for (let i = 0; i < 36; i++) if ([1, 3, 6, 8, 10].includes(i % 12)) box(g, blk(), .012, .015, .09, -w / 2 + .1 + i * (w - .2) / 36, .75, -d / 2 + .39); for (const s of [-1, 1]) box(g, P, .04, .65, .05, s * (w / 2 - .04), 0, -d / 2 + .5); const b = new T.Group(); g.add(b); b.position.z = d / 2 - .02; table(b, { w: .6, d: .32, h: .48, m: [P, P] }, { sq: true }); }, { fl: 'w' });
  I('akvaryum', 'Akvaryum (dolaplı)', 'diger', 1.0, .4, 1.3, [Lm('#262626', 'Dolap')], (g, o) => { const { w, d, h, m } = o; cabinet(g, { w, d, h: .7, m: [m[0]] }, { cols: 2, lh: 0, nohandle: true }); box(g, mat('glass', '#d5eef5', { opacity: .25 }), w, h - .75, d, 0, .7, 0); box(g, mat('water', '#2f86a6', { transparent: true, opacity: .45, emissive: '#1d6a87', emissiveIntensity: .4 }), w - .02, h - .85, d - .02, 0, .71, 0); box(g, mat('p', '#d8c7a8'), w - .02, .05, d - .02, 0, .71, 0); box(g, m[0], w, .05, d, 0, h - .05, 0); const R = rnd(3); for (let i = 0; i < 7; i++) sph(g, mat('p', ['#f39c12', '#e74c3c', '#f1c40f'][i % 3], { emissive: '#552200', emissiveIntensity: .2 }), .02, (R() - .5) * .8, .85 + R() * .3, (R() - .5) * .25, 1.6, 1, .5); for (let i = 0; i < 5; i++) cyl(g, mat('plant', '#3f7a3a'), .01, .01, .25 + R() * .15, (R() - .5) * .8, .75, (R() - .5) * .2, 5); }, { fl: 'w' });
  I('kosu', 'Koşu bandı', 'diger', .8, 1.8, 1.35, [Ap('#1f1f21')], (g, o) => { const { w, d, h, m } = o; box(g, m[0], w, .18, d, 0, 0, .1); box(g, mat('p', '#2a2a2a'), w - .2, .02, d - .3, 0, .18, .15); for (const s of [-1, 1]) { const p = box(g, m[0], .06, 1.15, .06, s * (w / 2 - .05), .1, -d / 2 + .25); p.rotation.x = -.2; } box(g, m[0], w, .1, .3, 0, h - .1, -d / 2 + .1); box(g, mat('p', '#3a9ad9', { emissive: '#3a9ad9', emissiveIntensity: .4 }), .3, .08, .01, 0, h - .09, -d / 2 + .26); });
  I('kedi', 'Kedi tırmalama ağacı', 'diger', .5, .5, 1.3, [Fb('#cdbba1')], (g, o) => { const m = o.m[0]; box(g, m, .5, .05, .5, 0, 0, 0); cyl(g, mat('wood', '#c9a46a', { roughness: 1 }), .05, .05, 1.2, -.1, .05, -.1, 12); cyl(g, mat('wood', '#c9a46a', { roughness: 1 }), .05, .05, .7, .12, .05, .12, 12); box(g, m, .4, .04, .35, -.05, .75, 0); cyl(g, m, .2, .2, .1, -.1, 1.2, -.1, 20); });


  // ----- AGAC & BITKI, BAHCE & CIT, KIS BAHCESI -----
  const leafM = c => mat('plant', c, { roughness: .92 });
  const barkM = c => mat('wood', c, { roughness: .95 });
  // dusuk poligonlu kure (yaprak kumeleri icin): r=1, olcek = yaricap
  function blob(g, m, x, y, z, sx, sy = sx, sz = sx) {
    const me = new T.Mesh(G('blob', () => new T.SphereGeometry(1, 10, 7)), m);
    me.position.set(x, y, z); me.scale.set(sx, sy, sz); g.add(me); return me;
  }
  function crown(g, m, cx, cy, cz, r, n, seed, sy = .85) {
    const R = rnd(seed); blob(g, m, cx, cy, cz, r * .82, r * .82 * sy, r * .82);
    for (let i = 0; i < n; i++) {
      const a = R() * PI * 2, e = (R() - .35) * 1.3, rr = r * (.42 + R() * .28);
      blob(g, m, cx + Math.cos(a) * Math.cos(e) * r * .62, cy + Math.sin(e) * r * .55 * sy, cz + Math.sin(a) * Math.cos(e) * r * .62, rr, rr * sy, rr);
    }
  }
  // ucgen alin (beşik cati / kulube) : d yonunde ucgen, w boyunca uzar
  function gable(g, m, w, d, rh, y) {
    const ge = G('gb' + r3(w) + ',' + r3(d) + ',' + r3(rh), () => {
      const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rh); s.lineTo(-d / 2, 0);
      const e = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); e.translate(0, 0, -w / 2); e.rotateY(PI / 2); return e;
    });
    const me = new T.Mesh(ge, m); me.position.y = y; g.add(me); return me;
  }
  // iki egimli cati plakasi; y = saçak yuksekligi, p = egim (rad)
  function roof2(g, m, w, d, y, p = .5, ov = .15) {
    const hd = d / 2 + ov, L = hd / Math.cos(p) + .02, rise = Math.tan(p) * hd;
    for (const s of [-1, 1]) { const r = box(g, m, w + ov * 2, .05, L, 0, 0, 0); r.position.set(0, y + rise / 2, s * hd / 2); r.rotation.x = s * p; }
    return rise;
  }
  const potBase = (g, m, r, h) => { cyl(g, m, r, r * .78, h, 0, 0, 0, 18); cyl(g, mat('p', '#3b2a1e', { roughness: 1 }), r * .93, r * .93, .01, 0, h - .03, 0, 18); };
  const TRK = c => ['Gövde', 'wood', c], LF = (c, n = 'Yaprak') => [n, 'plant', c];

  // --- Agaclar ---
  I('agacYuvarlak', 'Yuvarlak taçlı ağaç (ıhlamur)', 'agac', 3, 3, 5, [TRK('#5b4636'), LF('#4f7f3a')], (g, o) => {
    const { w, h, m } = o, k = w / 3, th = h * .4, r = Math.min(w / 2, (h - th) / 2 + .2);
    cyl(g, barkM(m[0].color.getStyle()), .09 * k, .16 * k, th + r * .4, 0, 0, 0, 10); crown(g, leafM(m[1].color.getStyle()), 0, h - r * .95, 0, r, 9, 3);
  });
  I('agacCam', 'Çam ağacı', 'agac', 2.4, 2.4, 6, [TRK('#4a3426'), LF('#2d5a2b')], (g, o) => {
    const { w, h, m } = o, L = leafM(m[1].color.getStyle()); cyl(g, barkM(m[0].color.getStyle()), .06, .14, h * .3, 0, 0, 0, 8);
    const n = 5; for (let i = 0; i < n; i++) { const t = i / n, rr = w / 2 * (1 - t * .78), hh = h * .34; cyl(g, L, 0, rr, hh, 0, h * .14 + t * (h * .86 - hh * .55), 0, 10); }
  });
  I('agacServi', 'Servi (selvi)', 'agac', .9, .9, 4.5, [TRK('#4a3426'), LF('#2f4f2a')], (g, o) => {
    const { w, h, m } = o, L = leafM(m[1].color.getStyle()); cyl(g, barkM(m[0].color.getStyle()), .04, .08, .5, 0, 0, 0, 8);
    blob(g, L, 0, h * .48 + .1, 0, w / 2, h * .46, w / 2); cyl(g, L, 0, w * .3, h * .25, 0, h * .75, 0, 10);
  });
  I('agacZeytin', 'Zeytin ağacı', 'agac', 2.6, 2.6, 3.4, [TRK('#6e6256'), LF('#7d9473')], (g, o) => {
    const { w, h, m } = o, B = barkM(m[0].color.getStyle()), L = leafM(m[1].color.getStyle()), k = w / 2.6;
    const t1 = cyl(g, B, .07 * k, .2 * k, h * .45, 0, 0, 0, 9); t1.rotation.z = .12;
    for (const [a, l] of [[.6, .9], [-.7, 1], [2.4, .8]]) { const b = cyl(g, B, .04 * k, .08 * k, l * k, 0, 0, 0, 7); b.position.set(Math.cos(a) * .25 * k, h * .42 + .3 * k, Math.sin(a) * .25 * k); b.rotation.set(Math.sin(a) * .6, 0, -Math.cos(a) * .6); }
    const R = rnd(11); for (let i = 0; i < 8; i++) { const a = R() * PI * 2, d = R() * w * .3; blob(g, L, Math.cos(a) * d, h * .72 + R() * h * .18, Math.sin(a) * d, w * (.16 + R() * .08), w * .1, w * (.16 + R() * .08)); }
  });
  I('agacMeyve', 'Meyve ağacı (elma)', 'agac', 2.6, 2.6, 3.6, [TRK('#5b4636'), LF('#4a7f35'), Cl('#c0392b', 'Meyve')], (g, o) => {
    const { w, h, m } = o, r = w / 2 * .92; cyl(g, barkM(m[0].color.getStyle()), .07, .13, h * .5, 0, 0, 0, 9);
    crown(g, leafM(m[1].color.getStyle()), 0, h - r * .9, 0, r, 8, 21);
    const R = rnd(5); for (let i = 0; i < 26; i++) { const a = R() * PI * 2, e = (R() - .4) * 1.4; sph(g, m[2], .045, Math.cos(a) * Math.cos(e) * r * .98, h - r * .9 + Math.sin(e) * r * .8, Math.sin(a) * Math.cos(e) * r * .98); }
  }, { o: { 'Meyve': ['Elma', 'Portakal', 'Erik'] } });
  I('agacPalmiye', 'Palmiye', 'agac', 3, 3, 5, [TRK('#8a7357'), LF('#4e7d32')], (g, o) => {
    const { w, h, m } = o, B = barkM(m[0].color.getStyle()), L = leafM(m[1].color.getStyle()), n = 9, th = h * .86;
    let x = 0; for (let i = 0; i < n; i++) { const y = i * th / n, nx = Math.sin(i / n * 1.2) * .35; const s = cyl(g, B, .11 - i * .004, .14 - i * .004, th / n + .02, x, y, 0, 9); s.rotation.z = -(nx - x) / (th / n); x = nx; }
    for (let i = 0; i < 10; i++) { const f = new T.Group(); g.add(f); f.position.set(x, th, 0); f.rotation.y = i / 10 * PI * 2; f.rotateX(-(.15 + (i % 2) * .3)); const Lf = w / 2; blob(f, L, 0, 0, Lf / 2, .2, .02, Lf / 2); }
    for (let i = 0; i < 4; i++) sph(g, barkM('#6b4a2a'), .07, x + Math.cos(i * 1.6) * .1, th - .1, Math.sin(i * 1.6) * .1);
  });
  I('agacHus', 'Huş ağacı', 'agac', 2, 2, 6, [TRK('#e8e4dc'), LF('#8ab35a')], (g, o) => {
    const { w, h, m } = o, B = mat('wood', m[0].color.getStyle(), { roughness: .8 }), L = leafM(m[1].color.getStyle());
    cyl(g, B, .06, .12, h * .8, 0, 0, 0, 10); const R = rnd(7); for (let i = 0; i < 9; i++) box(g, blk(), .1, .02, .02, (R() - .5) * .04, .4 + R() * h * .5, .09, R() * PI);
    crown(g, L, 0, h * .68, 0, w * .42, 7, 61, 1.5);
  });
  I('agacAkcaagac', 'Japon akçaağacı (kızıl)', 'agac', 2.2, 2.2, 2.4, [TRK('#4a3426'), LF('#a8322a')], (g, o) => {
    const { w, h, m } = o, B = barkM(m[0].color.getStyle()), L = leafM(m[1].color.getStyle()), R = rnd(9);
    for (const a of [0, 2.1, 4.2]) { const b = cyl(g, B, .025, .06, h * .55, 0, 0, 0, 7); b.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); }
    for (let i = 0; i < 9; i++) { const a = R() * PI * 2, d = R() * w * .32; blob(g, L, Math.cos(a) * d, h * .62 + R() * h * .25, Math.sin(a) * d, w * (.18 + R() * .1), h * .09, w * (.18 + R() * .1)); }
  });
  I('agacManolya', 'Manolya (çiçekli)', 'agac', 2.8, 2.8, 4, [TRK('#5b4636'), LF('#f2c6d6', 'Çiçek')], (g, o) => {
    const { w, h, m } = o, r = w / 2 * .9; cyl(g, barkM(m[0].color.getStyle()), .07, .13, h * .5, 0, 0, 0, 9);
    crown(g, leafM('#5d8a3e'), 0, h - r * .9, 0, r * .9, 6, 31); const R = rnd(13), F = leafM(m[1].color.getStyle());
    for (let i = 0; i < 40; i++) { const a = R() * PI * 2, e = (R() - .3) * 1.4; blob(g, F, Math.cos(a) * Math.cos(e) * r * .95, h - r * .9 + Math.sin(e) * r * .75, Math.sin(a) * Math.cos(e) * r * .95, .09); }
  });
  I('kutuk', 'Ağaç fidanı (yeni dikilmiş)', 'agac', .8, .8, 2.2, [TRK('#6b4a33'), LF('#5d8a3e')], (g, o) => {
    const { h, w, m } = o; cyl(g, barkM(m[0].color.getStyle()), .025, .035, h * .6, 0, 0, 0, 7); cyl(g, barkM('#c49a6c'), .015, .015, h * .5, .07, 0, 0, 6);
    crown(g, leafM(m[1].color.getStyle()), 0, h - w * .35, 0, w * .38, 5, 41); cyl(g, mat('p', '#4a3524', { roughness: 1 }), .35, .38, .04, 0, 0, 0, 16);
  });

  // --- Cali, cit bitkisi, cicek ---
  I('cali', 'Yuvarlak çalı', 'agac', 1, 1, .9, [LF('#3f7a3a')], (g, o) => { const { w, h, m } = o; crown(g, leafM(m[0].color.getStyle()), 0, h * .5, 0, w / 2, 6, 51, h / w * 1.05); });
  I('citBitki', 'Çit bitkisi (şimşir, uzatılabilir)', 'agac', 2, .6, 1.2, [LF('#355f2e')], (g, o) => {
    const { w, d, h, m } = o, L = leafM(m[0].color.getStyle()); rbox(g, L, w, h - .08, d, 0, 0, 0, .1);
    const n = Math.max(2, Math.round(w / .35)), R = rnd(n); for (let i = 0; i < n; i++) blob(g, L, -w / 2 + (i + .5) * w / n, h - .12, (R() - .5) * d * .3, w / n * .75, .12, d * .45);
  });
  I('topiari', 'Top şimşir (saksılı)', 'agac', .5, .5, 1.1, [Pt('#3e4045'), LF('#355f2e')], (g, o) => { const { w, h, m } = o; potBase(g, m[0], w / 2 * .8, .4); cyl(g, barkM('#5b4636'), .02, .02, .3, 0, .38, 0, 6); blob(g, leafM(m[1].color.getStyle()), 0, h - w / 2 * .95, 0, w / 2 * .95); });
  I('spiralTuja', 'Spiral tuja (saksılı)', 'agac', .6, .6, 1.8, [Pt('#b8653f'), LF('#2d5a2b')], (g, o) => { const { w, h, m } = o, L = leafM(m[1].color.getStyle()); potBase(g, m[0], w / 2 * .75, .45); for (let i = 0; i < 4; i++) { const r = w / 2 * (1 - i * .2); blob(g, L, 0, .55 + i * (h - .65) / 4 + r * .3, 0, r, r * .55, r); } });
  I('gul', 'Gül fidanı', 'agac', .7, .7, .9, [LF('#3c6b35'), Cl('#c0392b', 'Çiçek')], (g, o) => {
    const { w, h, m } = o; crown(g, leafM(m[0].color.getStyle()), 0, h * .5, 0, w / 2, 5, 61, 1.1); const R = rnd(4);
    for (let i = 0; i < 16; i++) { const a = R() * PI * 2, e = (R() - .2) * 1.3; sph(g, m[1], .045, Math.cos(a) * Math.cos(e) * w * .48, h * .5 + Math.sin(e) * h * .45, Math.sin(a) * Math.cos(e) * w * .48); }
  });
  I('lavanta', 'Lavanta tarhı', 'agac', 1.2, .5, .55, [Cl('#7d5ba6', 'Çiçek')], (g, o) => {
    const { w, d, h, m } = o, L = leafM('#7d9473'), n = Math.max(2, Math.round(w / .3)), R = rnd(8);
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n; blob(g, L, x, h * .25, 0, w / n * .5, h * .25, d * .45); for (let j = 0; j < 9; j++) blob(g, m[0], x + (R() - .5) * w / n * .8, h * .55 + R() * h * .35, (R() - .5) * d * .7, .02, .07, .02); }
  });
  I('ortanca', 'Ortanca', 'agac', .9, .9, .9, [Cl('#7a9ad9', 'Çiçek')], (g, o) => {
    const { w, h, m } = o; crown(g, leafM('#3f7a3a'), 0, h * .45, 0, w / 2, 5, 71, 1); const R = rnd(14);
    for (let i = 0; i < 10; i++) { const a = R() * PI * 2, e = R() * 1.1; blob(g, m[0], Math.cos(a) * Math.cos(e) * w * .42, h * .45 + Math.sin(e) * h * .45, Math.sin(a) * Math.cos(e) * w * .42, .11); }
  });
  I('cicekTarh', 'Çiçek tarhı (karışık)', 'agac', 1.6, .8, .45, [St('#b9b2a6', 'Kenar')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .22, .08, 0, 0, d / 2 - .04); box(g, m[0], w, .22, .08, 0, 0, -d / 2 + .04); box(g, m[0], .08, .22, d, w / 2 - .04, 0, 0); box(g, m[0], .08, .22, d, -w / 2 + .04, 0, 0);
    box(g, mat('p', '#4a3524', { roughness: 1 }), w - .16, .18, d - .16, 0, 0, 0); const R = rnd(3), C = ['#c0392b', '#f1c40f', '#e67e22', '#ffffff', '#9b59b6', '#e88fb0'];
    for (let i = 0; i < Math.round(w * d * 40); i++) { const x = (R() - .5) * (w - .25), z = (R() - .5) * (d - .25); blob(g, leafM('#3f7a3a'), x, .22, z, .06, .08, .06); sph(g, mat('col', C[i % 6]), .03, x, .22 + .05 + R() * (h - .3), z); }
  });
  I('bambu', 'Bambu kümesi', 'agac', .8, .8, 2.6, [LF('#8fae4a', 'Gövde')], (g, o) => {
    const { w, h, m } = o, R = rnd(17), L = leafM('#5d8a3e');
    for (let i = 0; i < 12; i++) { const a = R() * PI * 2, d = R() * w * .35, x = Math.cos(a) * d, z = Math.sin(a) * d, hh = h * (.7 + R() * .3); const s = cyl(g, m[0], .015, .02, hh, x, 0, z, 6); s.rotation.set((R() - .5) * .12, 0, (R() - .5) * .12); for (let j = 0; j < 3; j++) blob(g, L, x + (R() - .5) * .3, hh * (.6 + j * .14), z + (R() - .5) * .3, .16, .03, .06); }
  });
  I('sarmasik', 'Duvar sarmaşığı', 'agac', 1.6, .12, 2.2, [LF('#3f6f35')], (g, o) => {
    const { w, h, m } = o, L = leafM(m[0].color.getStyle()), R = rnd(23);
    for (let i = 0; i < Math.round(w * h * 22); i++) { const y = Math.pow(R(), .7) * h, sp = w * (.25 + .75 * (1 - y / h * .4)); blob(g, L, (R() - .5) * sp, y, .02 + R() * .05, .07 + R() * .05, .07, .02); }
  }, { fl: 'w' });
  I('cimAlan', 'Çim parçası (rulo çim)', 'agac', 2, 2, .03, [LF('#5d8c3c', 'Çim')], (g, o) => { box(g, leafM(o.m[0].color.getStyle()), o.w, .03, o.d, 0, 0, 0); }, { fl: 'f' });

  // --- Citler & kapilar (genisligi olculerden uzatilabilir) ---
  const posts = (w, step) => { const n = Math.max(1, Math.ceil(w / step)); return Array.from({ length: n + 1 }, (_, i) => -w / 2 + i * w / n); };
  I('citAhsap', 'Ahşap bahçe çiti (yatay)', 'bahce', 2, .08, 1.0, [Wd('#8a6240')], (g, o) => {
    const { w, h, m } = o; for (const x of posts(w, 1.8)) box(g, m[0], .09, h, .09, x, 0, 0);
    const n = Math.max(3, Math.round(h / .17)); for (let i = 0; i < n; i++) box(g, m[0], w, h / n - .03, .025, 0, .05 + i * (h - .05) / n, .055);
  });
  I('citCubuk', 'Çubuklu çit (beyaz)', 'bahce', 2, .06, .9, [Wd('#f2f0ea')], (g, o) => {
    const { w, h, m } = o; for (const x of posts(w, 2)) box(g, m[0], .08, h + .05, .08, x, 0, 0);
    for (const y of [h * .25, h * .7]) box(g, m[0], w, .07, .025, 0, y, .04);
    const n = Math.floor(w / .14); for (let i = 0; i < n; i++) { const x = -w / 2 + .07 + i * w / n; box(g, m[0], .08, h - .08, .02, x, .03, .065); cyl(g, m[0], 0, .057, .08, x, h - .05, .065, 4).rotation.y = PI / 4; }
  });
  I('citFerforje', 'Ferforje metal çit', 'bahce', 2, .05, 1.2, [Mt('#2a2a2a')], (g, o) => {
    const { w, h, m } = o; for (const x of posts(w, 2.2)) { box(g, m[0], .07, h + .05, .07, x, 0, 0); sph(g, m[0], .05, x, h + .09, 0); }
    for (const y of [.1, h - .12]) box(g, m[0], w, .03, .03, 0, y, 0);
    const n = Math.floor(w / .12); for (let i = 0; i < n; i++) { const x = -w / 2 + .06 + i * w / n; cyl(g, m[0], .008, .008, h - .05, x, .05, 0, 6); cyl(g, m[0], 0, .02, .07, x, h, 0, 4); }
  });
  I('citPanel', 'Panel tel çit', 'bahce', 2.5, .05, 1.5, [Mt('#2f5a3a')], (g, o) => {
    const { w, h, m } = o; for (const x of posts(w, 2.5)) box(g, m[0], .06, h + .05, .04, x, 0, 0);
    const n = Math.floor(w / .2); for (let i = 0; i <= n; i++) box(g, m[0], .006, h - .04, .006, -w / 2 + i * w / n, .02, .02);
    const k = Math.round(h / .2); for (let j = 0; j <= k; j++) box(g, m[0], w, .006, .006, 0, .02 + j * (h - .05) / k, .025);
  });
  I('citDuvar', 'Bahçe duvarı (taş + demir)', 'bahce', 2.5, .3, 1.7, [St('#b9b2a6', 'Duvar'), Mt('#2a2a2a', 'Demir')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .6, d, 0, 0, 0); box(g, m[0], w + .04, .06, d + .06, 0, .6, 0);
    for (const x of posts(w, 2.5)) { box(g, m[0], .38, h, .38, x, 0, 0); box(g, m[0], .44, .06, .44, x, h, 0); }
    const n = Math.floor(w / .13); for (let i = 0; i < n; i++) cyl(g, m[1], .009, .009, h - .72, -w / 2 + .07 + i * w / n, .66, 0, 6);
    box(g, m[1], w, .03, .03, 0, h - .12, 0);
  });
  I('citKompozit', 'Kompozit çit (antrasit)', 'bahce', 1.8, .08, 1.8, [Lm('#3b3f45', 'Lata'), Mt('#2a2a2a', 'Dikme')], (g, o) => {
    const { w, h, m } = o; for (const x of posts(w, 1.8)) box(g, m[1], .07, h, .07, x, 0, 0);
    const n = Math.round(h / .15); for (let i = 0; i < n; i++) box(g, m[0], w - .02, h / n - .012, .02, 0, i * h / n, 0);
  });
  I('citBambu', 'Bambu / hasır paravan çit', 'bahce', 1.8, .05, 1.8, [Wd('#c9a46a')], (g, o) => {
    const { w, h, m } = o; const n = Math.floor(w / .035); for (let i = 0; i < n; i++) cyl(g, m[0], .016, .016, h, -w / 2 + .017 + i * w / n, 0, 0, 6);
    for (const y of [.25, h - .3]) box(g, mat('wood', '#6b4a33'), w, .03, .05, 0, y, 0);
  });
  I('bahceKapi', 'Bahçe kapısı (ahşap)', 'bahce', 1.1, .1, 1.2, [Wd('#8a6240'), Mt('#2a2a2a', 'Menteşe')], (g, o) => {
    const { w, h, m } = o; for (const s of [-1, 1]) box(g, m[0], .1, h + .15, .1, s * (w / 2 - .05), 0, 0);
    const lw = w - .14; const n = Math.floor(lw / .11); for (let i = 0; i < n; i++) box(g, m[0], .09, h - .12, .025, -lw / 2 + .055 + i * lw / n, .08, .03);
    for (const y of [.2, h - .25]) box(g, m[0], lw, .08, .03, 0, y, .06); const b = box(g, m[0], Math.hypot(lw, h - .45), .07, .03, 0, 0, .06); b.position.y = h / 2 - .05; b.rotation.z = Math.atan2(h - .45, lw);
    box(g, m[1], .08, .04, .04, lw / 2 - .1, h * .6, .09);
  });
  I('bahceKapiCift', 'Araç kapısı (çift kanat)', 'bahce', 3.6, .1, 1.6, [Mt('#2a2a2a')], (g, o) => {
    const { w, h, m } = o; for (const s of [-1, 1]) box(g, m[0], .14, h + .2, .14, s * (w / 2 - .07), 0, 0);
    const lw = w - .3; box(g, m[0], lw, .05, .04, 0, .1, 0); box(g, m[0], .04, h - .1, .04, 0, .1, 0);
    for (let i = 0; i <= 2; i++) box(g, m[0], lw, .04, .04, 0, .1 + i * (h - .15) / 2, 0);
    const n = Math.floor(lw / .12); for (let i = 0; i < n; i++) { const x = -lw / 2 + .06 + i * lw / n; const hh = h - .1 - Math.abs(Math.sin((x + lw / 2) / (lw / 2) * PI / 2 * 2)) * .0; cyl(g, m[0], .01, .01, hh, x, .1, 0, 6); }
  });

  // --- Bahce yapilari ---
  I('pergola', 'Pergola (ahşap)', 'bahce', 3, 3, 2.5, [Wd('#a8774a')], (g, o) => {
    const { w, d, h, m } = o; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .12, h, .12, sx * (w / 2 - .1), 0, sz * (d / 2 - .1));
    for (const sz of [-1, 1]) box(g, m[0], w + .3, .2, .07, 0, h - .2, sz * (d / 2 - .1));
    const n = Math.max(3, Math.round(w / .4)); for (let i = 0; i < n; i++) box(g, m[0], .05, .14, d + .3, -w / 2 + (i + .5) * w / n, h, 0);
  });
  I('pergolaBio', 'Bioklimatik pergola (alüminyum)', 'bahce', 4, 3, 2.6, [Mt('#3b3f45')], (g, o) => {
    const { w, d, h, m } = o; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .15, h, .15, sx * (w / 2 - .08), 0, sz * (d / 2 - .08));
    box(g, m[0], w, .22, .15, 0, h - .22, d / 2 - .08); box(g, m[0], w, .22, .15, 0, h - .22, -d / 2 + .08); box(g, m[0], .15, .22, d, w / 2 - .08, h - .22, 0); box(g, m[0], .15, .22, d, -w / 2 + .08, h - .22, 0);
    const n = Math.round(w / .2); for (let i = 0; i < n; i++) { const b = box(g, mat('met', '#c9cbcc', { metalness: .4, roughness: .4 }), .17, .02, d - .3, -w / 2 + .15 + i * (w - .3) / n + .1, h - .12, 0); b.rotation.z = .5; }
  });
  I('cardak', 'Çardak (altıgen kameriye)', 'bahce', 3.2, 3.2, 3.1, [Wd('#8a6240'), ['Çatı', 'wood', '#5b3a2a']], (g, o) => {
    const { w, d, h, m } = o, R = Math.min(w, d) / 2 - .1, P = [...Array(6)].map((_, i) => [Math.cos(i * PI / 3 + PI / 6) * R, Math.sin(i * PI / 3 + PI / 6) * R]);
    cyl(g, m[0], R + .1, R + .1, .12, 0, 0, 0, 6).rotation.y = PI / 6 + PI / 2; for (const [x, z] of P) box(g, m[0], .1, h * .68, .1, x, .12, z);
    for (let i = 0; i < 6; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % 6]; if (i === 1) continue; box(g, m[0], Math.hypot(x2 - x1, z2 - z1), .06, .05, (x1 + x2) / 2, .85, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1)); box(g, m[0], Math.hypot(x2 - x1, z2 - z1), .05, .45, (x1 + x2) / 2 * .85, .42, (z1 + z2) / 2 * .85, -Math.atan2(z2 - z1, x2 - x1)); }
    const rf = cyl(g, m[1], 0, R + .4, h * .3, 0, h * .7, 0, 6); rf.rotation.y = PI / 6 + PI / 2; cyl(g, m[1], .03, .06, .25, 0, h - .05, 0, 6);
  });
  I('kamelya', 'Kamelya (oturmalı çardak)', 'bahce', 3.2, 2.4, 2.8, [Wd('#a8774a'), ['Çatı', 'wood', '#6b3a2a'], Fb('#c9b48f', 'Minder')], (g, o) => {
    const { w, d, h, m } = o, eh = h * .72; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .12, eh, .12, sx * (w / 2 - .1), 0, sz * (d / 2 - .1));
    box(g, m[0], w, .1, d, 0, 0, 0); roof2(g, m[1], w, d, eh, Math.atan2(h - eh, d / 2 + .2), .2); gable(g, m[0], w - .2, d - .2, (h - eh) * .85, eh);
    for (const s of [-1, 1]) { box(g, m[0], w - .4, .06, .45, 0, .45, s * (d / 2 - .35)); box(g, m[0], w - .4, .45, .05, 0, .5, s * (d / 2 - .13)); rbox(g, m[2], w - .5, .07, .4, 0, .51, s * (d / 2 - .35), .03); }
    box(g, m[0], w * .5, .05, .7, 0, .72, 0); legs(g, m[0], w * .45, .6, .72, .05, .03, true);
  });
  I('depo', 'Bahçe kulübesi (alet deposu)', 'bahce', 2.2, 1.8, 2.3, [Wd('#7a5a3a', 'Duvar'), ['Çatı', 'wood', '#3b3f45'], Wd('#f2f0ea', 'Kapı')], (g, o) => {
    const { w, d, h, m } = o, eh = h * .75; box(g, m[0], w, eh, d, 0, 0, 0); gable(g, m[0], w, d, h - eh - .05, eh);
    roof2(g, m[1], w, d, eh, Math.atan2(h - eh, d / 2 + .15), .15); box(g, m[2], .9, 1.85, .03, 0, .05, d / 2 + .01);
    box(g, mat('glass', '#cfe6ef'), .5, .4, .02, w / 2 - .45, 1.1, d / 2 + .01); box(g, mat('met', '#d9dde2'), .04, .12, .04, .35, 1, d / 2 + .04);
  });
  I('garajCatı', 'Araba gölgeliği (carport)', 'bahce', 3.2, 5.5, 2.5, [Mt('#3b3f45'), ['Çatı', 'p', '#cfd3d6']], (g, o) => {
    const { w, d, h, m } = o; for (const sx of [-1, 1]) for (const z of [-d / 2 + .1, 0, d / 2 - .1]) box(g, m[0], .1, h, .1, sx * (w / 2 - .1), 0, z);
    box(g, m[0], w, .15, d, 0, h - .15, 0); box(g, m[1], w + .2, .03, d + .2, 0, h, 0);
  });
  I('mangal', 'Tuğla barbekü (bacalı)', 'bahce', 1.8, .7, 2.1, [St('#a65a3a', 'Tuğla'), St('#8f8c87', 'Tezgah')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .85, d, 0, 0, 0); box(g, m[1], w + .06, .06, d + .06, 0, .85, 0);
    box(g, m[0], w * .5, .55, d, 0, .91, 0); box(g, blk(), w * .42, .45, .02, 0, .93, d / 2 + .001); for (let i = 0; i < 8; i++) box(g, mat('met', '#5b5e63'), .01, .01, d - .08, -w * .2 + i * w * .4 / 7, 1.05, 0);
    const c = cyl(g, m[0], w * .12, w * .25, h - 1.46, 0, 1.46, 0, 4); c.rotation.y = PI / 4; c.scale.z = d / (w * .5) * 1.2; box(g, blk(), .5, .25, .2, -w * .3, .2, d / 2 - .08);
  });
  I('mangalKomur', 'Kömürlü mangal (ayaklı)', 'bahce', .8, .4, .85, [Mt('#2a2a2a')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, .18, d, 0, h - .18, 0); legs(g, m[0], w, d, h - .18, .04, .015, true);
    for (let i = 0; i < 10; i++) box(g, mat('met', '#9a9a9a'), .006, .006, d - .02, -w / 2 + .05 + i * (w - .1) / 9, h + .005, 0); box(g, m[0], w - .1, .015, d - .05, 0, .2, 0);
  });
  I('havuz', 'Yüzme havuzu', 'bahce', 6, 3, .1, [St('#e8e2d4', 'Kenar taşı'), ['Su', 'p', '#3aa3c7']], (g, o) => {
    const { w, d, m } = o, b = .3; box(g, m[0], w, .06, b, 0, 0, d / 2 - b / 2); box(g, m[0], w, .06, b, 0, 0, -d / 2 + b / 2); box(g, m[0], b, .06, d, w / 2 - b / 2, 0, 0); box(g, m[0], b, .06, d, -w / 2 + b / 2, 0, 0);
    box(g, mat('p', '#2b7fa6'), w - b * 2, .005, d - b * 2, 0, 0, 0); box(g, mat('water', m[1].color.getStyle(), { transparent: true, opacity: .82, roughness: .04, metalness: .1 }), w - b * 2, .01, d - b * 2, 0, .035, 0);
    const M = mat('met', '#d9dde2'); for (const s of [-1, 1]) { tor(g, M, .15, .015, w / 2 - b - .05 + .15, .2, s * .25, PI, 0, PI / 2, 0); cyl(g, M, .015, .015, .2, w / 2 - b - .05, 0, s * .25, 8); }
  }, { fl: 'f' });
  I('susHavuz', 'Süs havuzu (nilüferli)', 'bahce', 1.8, 1.8, .3, [St('#9a958c', 'Taş')], (g, o) => {
    const { w, h, m } = o, r = w / 2; const ring = cyl(g, m[0], r, r + .05, h, 0, 0, 0, 24); ring.scale.z = o.d / w;
    const wt = cyl(g, mat('water', '#2f6f73', { transparent: true, opacity: .85, roughness: .05 }), r - .12, r - .12, .01, 0, h + .002, 0, 24); wt.scale.z = o.d / w;
    const R = rnd(2); for (let i = 0; i < 5; i++) { const a = R() * PI * 2, dd = R() * (r - .3); cyl(g, leafM('#4a7f35'), .1, .1, .01, Math.cos(a) * dd, h + .006, Math.sin(a) * dd * o.d / w, 10); if (i % 2) sph(g, mat('col', '#f2c6d6'), .04, Math.cos(a) * dd, h + .03, Math.sin(a) * dd * o.d / w); }
  });
  I('cesme', 'Bahçe çeşmesi (fıskiyeli)', 'bahce', 1.4, 1.4, 1.5, [St('#d8cfbf', 'Taş')], (g, o) => {
    const { w, h, m } = o, W = mat('water', '#7fc6dd', { transparent: true, opacity: .7, roughness: .05 }); cyl(g, m[0], w / 2, w / 2 + .03, .4, 0, 0, 0, 24); cyl(g, W, w / 2 - .08, w / 2 - .08, .01, 0, .36, 0, 24);
    cyl(g, m[0], .1, .14, h * .55, 0, .4, 0, 12); cyl(g, m[0], w * .25, w * .12, .15, 0, .4 + h * .5, 0, 18); cyl(g, W, w * .23, w * .23, .01, 0, .53 + h * .5, 0, 18);
    cyl(g, m[0], .05, .07, h * .25, 0, .55 + h * .5, 0, 10); cyl(g, W, .01, .05, h - .55 - h * .5 - h * .25 + .05, 0, .55 + h * .75, 0, 8);
  });
  I('tasYolu', 'Basamak taşları (yol)', 'bahce', 2.4, .6, .04, [St('#a9a398', 'Taş')], (g, o) => {
    const { w, d, m } = o, n = Math.max(2, Math.round(w / .55)), R = rnd(n); for (let i = 0; i < n; i++) { const c = cyl(g, m[0], .22, .23, .04, -w / 2 + (i + .5) * w / n, 0, (R() - .5) * (d - .45), 9); c.scale.set(1 + R() * .3, 1, .8 + R() * .3); c.rotation.y = R() * 3; }
  }, { fl: 'f' });
  I('sebzeTarh', 'Sebze tarhı (yükseltilmiş)', 'bahce', 2, 1, .4, [Wd('#8a6240')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w, h, .05, 0, 0, d / 2 - .025); box(g, m[0], w, h, .05, 0, 0, -d / 2 + .025); box(g, m[0], .05, h, d, w / 2 - .025, 0, 0); box(g, m[0], .05, h, d, -w / 2 + .025, 0, 0);
    box(g, mat('p', '#4a3524', { roughness: 1 }), w - .1, h - .05, d - .1, 0, 0, 0); const R = rnd(6), L = leafM('#4f8a35');
    for (let r = 0; r < 3; r++) for (let i = 0; i < Math.floor(w / .25); i++) { blob(g, L, -w / 2 + .18 + i * .25, h + .04, -d / 2 + .2 + r * (d - .4) / 2, .08, .06 + R() * .05, .08); if ((i + r) % 3 === 0) sph(g, mat('col', '#c0392b'), .035, -w / 2 + .18 + i * .25 + .05, h + .05, -d / 2 + .2 + r * (d - .4) / 2 + .04); }
  });
  I('salincakBahce', 'Bahçe salıncağı (3 kişilik)', 'bahce', 2.1, 1.4, 2.0, [Mt('#3b3f45'), Fb('#e8dfcf', 'Minder'), Fb('#c99a2e', 'Tente')], (g, o) => {
    const { w, d, h, m } = o; for (const s of [-1, 1]) for (const z of [-1, 1]) { const l = box(g, m[0], .05, h / Math.cos(.3), .05, s * (w / 2 - .05), 0, z * d * .25); l.rotation.x = -z * .3; l.position.y = h / 2 - .02; l.position.z = z * d * .23; }
    box(g, m[0], w, .06, .06, 0, h - .06, 0); const sw = new T.Group(); g.add(sw); sw.position.y = .45;
    for (const s of [-1, 1]) cyl(sw, m[0], .008, .008, h - .55, s * (w / 2 - .3), .05, 0, 6); rbox(sw, m[1], w - .5, .14, .55, 0, 0, .05, .05); const b = rbox(sw, m[1], w - .5, .55, .14, 0, .1, -.22, .05); b.rotation.x = -.15;
    const t = box(g, m[2], w + .1, .03, d * .8, 0, h + .05, 0); t.rotation.x = .1;
  });
  I('hamak', 'Hamak (ayaklı)', 'bahce', 3.2, 1.1, 1.3, [Wd('#a8774a'), Fb('#e2c98d', 'Hamak')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[0], w * .7, .08, .1, 0, 0, 0); for (const s of [-1, 1]) { box(g, m[0], .1, .08, d, s * w * .33, 0, 0); const a = box(g, m[0], .08, h * 1.15, .08, 0, 0, 0); a.position.set(s * (w * .35 + h * .2), h * .55, 0); a.rotation.z = s * -.6; }
    blob(g, m[1], 0, h * .55, 0, w * .32, .12, d * .32);
  });
  I('semsiye', 'Bahçe şemsiyesi', 'bahce', 2.7, 2.7, 2.4, [Fb('#f2ede3', 'Bez'), Mt('#2a2a2a', 'Direk')], (g, o) => {
    const { w, h, m } = o; cyl(g, m[1], .25, .28, .06, 0, 0, 0, 16); cyl(g, m[1], .02, .02, h - .1, 0, 0, 0, 8);
    cyl(g, mat('fab', m[0].color.getStyle(), { side: T.DoubleSide }), 0, w / 2, .45, 0, h - .5, 0, 8); cyl(g, m[1], .02, .02, .1, 0, h - .08, 0, 8);
  });
  I('semsiyeYan', 'Yandan direkli şemsiye (gölgelik)', 'bahce', 3, 3, 2.6, [Fb('#3b3f45', 'Bez'), Mt('#2a2a2a', 'Direk')], (g, o) => {
    const { w, d, h, m } = o; box(g, m[1], .6, .1, .6, -w / 2 + .3, 0, -d / 2 + .3); const p = cyl(g, m[1], .03, .035, h, -w / 2 + .3, .1, -d / 2 + .3, 8);
    const a = box(g, m[1], Math.hypot(w, d) * .5, .04, .04, 0, 0, 0); a.position.set(-w * .1, h, -d * .1); a.rotation.y = -PI / 4;
    const c = cyl(g, mat('fab', m[0].color.getStyle(), { side: T.DoubleSide }), 0, Math.min(w, d) / 2, .4, 0, h - .3, 0, 4); c.rotation.y = PI / 4;
  });
  I('bahceMasa', 'Bahçe masası seti (6 kişilik)', 'bahce', 2.4, 2.0, .9, [Wd('#a8774a', 'Masa'), Mt('#2a2a2a', 'Sandalye'), Fb('#e8dfcf', 'Minder')], (g, o) => {
    const { w, d, m } = o, tw = w - .5, td = Math.max(.8, d - 1.1); box(g, m[0], tw, .04, td, 0, .72, 0); legs(g, m[0], tw, td, .72, .08, .035, true);
    const per = Math.max(1, Math.round(tw / .7)); for (const s of [-1, 1]) for (let i = 0; i < per; i++) { const x = -tw / 2 + (i + .5) * tw / per, z = s * (td / 2 + .3); const c = new T.Group(); g.add(c); c.position.set(x, 0, z); c.rotation.y = s > 0 ? PI : 0; legs(c, m[1], .46, .46, .44, .03, .012, true); box(c, m[1], .46, .03, .46, 0, .44, 0); rbox(c, m[2], .42, .05, .42, 0, .47, 0, .02); box(c, m[1], .46, .45, .03, 0, .47, -.22); }
  });
  I('kuyu', 'Dekoratif kuyu', 'bahce', 1.3, 1.3, 2.1, [St('#9a958c', 'Taş'), Wd('#6b4a33')], (g, o) => {
    const { w, h, m } = o; cyl(g, m[0], w / 2 - .1, w / 2 - .05, .75, 0, 0, 0, 16); cyl(g, blk(), w / 2 - .25, w / 2 - .25, .01, 0, .72, 0, 16);
    for (const s of [-1, 1]) box(g, m[1], .08, h * .72, .08, s * (w / 2 - .12), .5, 0); cylX(g, m[1], .04, w - .2, 0, 1.2, 0, 8); roof2(g, m[1], w - .1, .9, h * .72 + .3, .7, .05);
    cyl(g, mat('wood', '#8a6240'), .1, .09, .15, .12, .95, 0, 10);
  });
  I('kopekKulube', 'Köpek kulübesi', 'bahce', .9, 1.1, 1.0, [Wd('#a8774a'), ['Çatı', 'wood', '#6b3a2a']], (g, o) => {
    const { w, d, h, m } = o, eh = h * .62; box(g, m[0], w, eh, d, 0, 0, 0); gable(g, m[0], d, w, h - eh - .03, eh).rotation.y = PI / 2;
    const p = Math.atan2(h - eh, w / 2 + .08); for (const s of [-1, 1]) { const r = box(g, m[1], (w / 2 + .1) / Math.cos(p), .04, d + .15, 0, 0, 0); r.position.set(s * (w / 4 + .02), eh + (h - eh) / 2 - .02, 0); r.rotation.z = -s * p; }
    const dr = cyl(g, blk(), .2, .2, .02, 0, 0, d / 2 + .001, 16); dr.rotation.x = PI / 2; dr.position.y = .35; box(g, blk(), .4, .35, .02, 0, 0, d / 2 + .001);
  });
  I('araba', 'Otomobil', 'bahce', 1.8, 4.4, 1.45, [Cl('#2f3b5c', 'Renk')], (g, o) => {
    const { w, d, h, m } = o, P = mat('app', m[0].color.getStyle(), { roughness: .25, metalness: .5 }), Gl = mat('glass', '#20282f', { opacity: .75 });
    rbox(g, P, w, h * .42, d, 0, h * .14, 0, .12); rbox(g, Gl, w - .12, h * .36, d * .48, 0, h * .55, -d * .05, .1); rbox(g, P, w - .14, .05, d * .44, 0, h * .9, -d * .05, .03);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = cylX(g, mat('p', '#1a1a1a', { roughness: .9 }), h * .23, .24, sx * (w / 2 - .12), h * .23, sz * d * .32, 20); cylX(g, mat('met', '#c9cbcc'), h * .13, .25, sx * (w / 2 - .12), h * .23, sz * d * .32, 14); }
    for (const sx of [-1, 1]) { box(g, mat('lamp', '#fff', { emissive: '#ffffff', emissiveIntensity: .4 }), .3, .08, .02, sx * (w / 2 - .25), h * .42, d / 2); box(g, mat('lamp', '#c0392b', { emissive: '#c0392b', emissiveIntensity: .5 }), .3, .08, .02, sx * (w / 2 - .25), h * .45, -d / 2); }
  });
  I('postaKutusu', 'Posta kutusu (direkli)', 'bahce', .4, .5, 1.25, [Mt('#2f5a3a')], (g, o) => { const { h, m } = o; cyl(g, mat('wood', '#6b4a33'), .04, .04, h - .25, 0, 0, 0, 8); box(g, m[0], .26, .18, .45, 0, h - .3, 0); cylZ(g, m[0], .13, .45, 0, h - .12, 0, 16); box(g, mat('col', '#c0392b'), .02, .18, .04, .14, h - .15, .15); });
  I('kaydirak', 'Çocuk kaydırağı', 'bahce', .8, 2.6, 1.6, [Cl('#3a9ad9', 'Kaydırak'), Cl('#f1c40f', 'Merdiven')], (g, o) => {
    const { w, d, h, m } = o; for (const s of [-1, 1]) { const r = box(g, m[1], .05, h * 1.15, .05, s * (w / 2 - .05), 0, 0); r.position.set(s * (w / 2 - .05), h * .55, -d / 2 + .25); r.rotation.x = .2; }
    for (let i = 1; i < 5; i++) box(g, m[1], w - .1, .03, .06, 0, i * h / 5, -d / 2 + .38 - i * h / 5 * .2);
    box(g, m[1], w, .05, .4, 0, h, -d / 2 + .5); const L = Math.hypot(d - .7, h); const s = box(g, m[0], w - .1, .04, L, 0, 0, 0); s.position.set(0, h / 2, .35 / 2 + (-d / 2 + .7 + d / 2) / 2 - .15); s.rotation.x = Math.atan2(h, d - .7);
    for (const sx of [-1, 1]) { const e = box(g, m[0], .04, .12, L, 0, 0, 0); e.position.set(sx * (w / 2 - .07), h / 2 + .06, s.position.z); e.rotation.x = s.rotation.x; }
  });
  I('bahceAplik', 'Bahçe aydınlatma kazığı', 'bahce', .18, .18, .7, [Mt('#2a2a2a')], (g, o) => {
    const { h, m } = o, on = o.o['Işık'] !== 'Kapalı'; cyl(g, m[0], .04, .05, h - .15, 0, 0, 0, 10); cyl(g, lampM(on), .07, .07, .12, 0, h - .15, 0, 12); cyl(g, m[0], .09, .09, .03, 0, h - .03, 0, 12);
    g.userData.light = on ? [0, h - .1, 0, '#ffd6a0', .35] : null;
  }, { l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('bahceFener', 'Bahçe direk lambası (klasik)', 'bahce', .4, .4, 2.4, [Mt('#2a2a2a')], (g, o) => {
    const { h, m } = o, on = o.o['Işık'] !== 'Kapalı'; cyl(g, m[0], .1, .13, .3, 0, 0, 0, 10); cyl(g, m[0], .035, .045, h - .7, 0, .3, 0, 10);
    cyl(g, m[0], .05, .13, .06, 0, h - .42, 0, 8); cyl(g, lampM(on), .1, .08, .28, 0, h - .36, 0, 8); cyl(g, m[0], .02, .16, .12, 0, h - .1, 0, 8);
    g.userData.light = on ? [0, h - .25, 0, '#ffd6a0', .55] : null;
  }, { l: 1, o: { 'Işık': ['Açık', 'Kapalı'] } });
  I('trambolin', 'Trambolin', 'bahce', 3, 3, .8, [Cl('#2f5a3a', 'Kenar')], (g, o) => {
    const { w, h, m } = o, r = w / 2; cyl(g, mat('p', '#1a1a1a'), r - .2, r - .2, .01, 0, h - .05, 0, 24); tor(g, m[0], r - .1, .07, 0, h - .04, 0, PI * 2, PI / 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; cyl(g, mat('met', '#b9bec4'), .025, .025, h - .05, Math.cos(a) * (r - .1), 0, Math.sin(a) * (r - .1), 8); }
  });

  // --- Kis bahcesi ---
  const RT = (c = '#b08850') => ['Rattan', 'wood', c];
  function rattanSofa(g, o) {
    const { w, d, h, m } = o, Rm = mat('wood', m[0].color.getStyle(), { roughness: 1 }); rbox(g, Rm, w, .36, d, 0, .04, 0, .05); legs(g, Rm, w, d, .05, .05, .025);
    rbox(g, Rm, w, h - .04, .12, 0, .04, -d / 2 + .06, .05); for (const s of [-1, 1]) rbox(g, Rm, .12, h * .78, d, s * (w / 2 - .06), .04, 0, .05);
    const n = Math.max(1, Math.round((w - .24) / .7)), cw = (w - .24) / n; for (let i = 0; i < n; i++) { rbox(g, m[1], cw - .02, .12, d - .2, -w / 2 + .12 + cw * (i + .5), .4, .05, .05); const b = rbox(g, m[1], cw - .05, .4, .13, -w / 2 + .12 + cw * (i + .5), .48, -d / 2 + .2, .06); b.rotation.x = -.15; }
  }
  I('kbKanepe', 'Rattan kanepe (kış bahçesi)', 'kisbahce', 2.0, .85, .8, [RT(), Fb('#e8dfcf', 'Minder')], rattanSofa);
  I('kbKoltuk', 'Rattan koltuk', 'kisbahce', .85, .8, .8, [RT(), Fb('#e8dfcf', 'Minder')], rattanSofa);
  I('kbKoseTakim', 'Rattan köşe takımı (L)', 'kisbahce', 2.4, 2.0, .8, [RT('#5b5048'), Fb('#cfd3d6', 'Minder')], (g, o) => {
    const { w, d, m } = o; const a = new T.Group(); g.add(a); a.position.z = -d / 2 + .425; rattanSofa(a, { w, d: .85, h: .8, m }); const b = new T.Group(); g.add(b); b.position.set(-w / 2 + .425, 0, .425); b.rotation.y = PI / 2; rattanSofa(b, { w: d - .85, d: .85, h: .8, m });
    box(g, mat('wood', m[0].color.getStyle(), { roughness: 1 }), .9, .35, .6, .3, 0, .4); box(g, mat('glass', '#cfe6ef'), .9, .01, .6, .3, .36, .4);
  });
  I('kbSehpa', 'Rattan sehpa (cam üstlü)', 'kisbahce', .9, .6, .4, [RT()], (g, o) => { const { w, d, h, m } = o; rbox(g, mat('wood', m[0].color.getStyle(), { roughness: 1 }), w, h - .02, d, 0, 0, 0, .04); box(g, mat('glass', '#cfe6ef', { opacity: .4 }), w, .01, d, 0, h - .01, 0); }, { fl: '' });
  I('kbAsmaSaksi', 'Asma saksı (sarkan bitki)', 'kisbahce', .45, .45, .9, [Pt('#f0eeea'), LF('#4f8a35')], (g, o) => {
    const { w, h, m } = o, L = leafM(m[1].color.getStyle()), r = w * .35; for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2, c = cyl(g, mat('fab', '#d9c7a0'), .004, .004, h * .55, Math.cos(a) * r * .5, h * .42, Math.sin(a) * r * .5, 4); c.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); }
    sph(g, m[0], r, 0, h * .38, 0, 1, .8, 1); crown(g, L, 0, h * .45, 0, r * 1.05, 4, 81, .6); const R = rnd(81); for (let i = 0; i < 10; i++) { const a = R() * PI * 2; for (let j = 0; j < 4; j++) blob(g, L, Math.cos(a) * r * (1 + j * .05), h * .38 - j * .1 - R() * .05, Math.sin(a) * r * (1 + j * .05), .035, .05, .02); }
  }, { fl: 'c' });
  I('kbFicus', 'Saksıda ficus (büyük)', 'kisbahce', .8, .8, 2.0, [Pt('#3e4045'), LF('#2f5a2b')], (g, o) => { const { w, h, m } = o; potBase(g, m[0], w * .3, .5); cyl(g, barkM('#8a7357'), .025, .035, h * .5, 0, .48, 0, 8); crown(g, leafM(m[1].color.getStyle()), 0, h - w * .42, 0, w * .45, 8, 91, 1.1); });
  I('kbStrelitzia', 'Saksıda starliçe (cennet kuşu)', 'kisbahce', .9, .9, 1.7, [Pt('#f0eeea'), LF('#3f6f35')], (g, o) => {
    const { w, h, m } = o, L = leafM(m[1].color.getStyle()); potBase(g, m[0], w * .28, .45); const R = rnd(4);
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + R() * .3, t = .25 + R() * .25, sl = (h - .5) * (.5 + R() * .3); const s = new T.Group(); g.add(s); s.position.y = .43; s.rotation.y = a; s.rotateX(t); cyl(s, mat('plant', '#5d7f3e'), .01, .012, sl, 0, 0, 0, 5); const lf = blob(s, L, 0, sl + .22, 0, .12, .25, .015); }
  });
  I('kbLimon', 'Saksıda limon ağacı', 'kisbahce', .8, .8, 1.7, [Pt('#b8653f'), LF('#3f7a3a')], (g, o) => {
    const { w, h, m } = o, r = w * .42; potBase(g, m[0], w * .3, .45); cyl(g, barkM('#6b4a33'), .02, .03, h * .45, 0, .43, 0, 7); crown(g, leafM(m[1].color.getStyle()), 0, h - r, 0, r, 6, 95);
    const R = rnd(95); for (let i = 0; i < 12; i++) { const a = R() * PI * 2, e = (R() - .4) * 1.2; sph(g, mat('col', '#f4d03f'), .035, Math.cos(a) * Math.cos(e) * r, h - r + Math.sin(e) * r * .8, Math.sin(a) * Math.cos(e) * r, 1, 1.25, 1); }
  });
  I('kbZeytin', 'Saksıda zeytin ağacı', 'kisbahce', .8, .8, 1.6, [Pt('#d8cfbf'), LF('#7d9473')], (g, o) => { const { w, h, m } = o; potBase(g, m[0], w * .32, .5); const t = cyl(g, barkM('#6e6256'), .025, .045, h * .45, 0, .48, 0, 7); t.rotation.z = .08; crown(g, leafM(m[1].color.getStyle()), .04, h - w * .38, 0, w * .4, 7, 97, .7); });
  I('kbKaktus', 'Saksıda kaktüs (uzun)', 'kisbahce', .5, .5, 1.4, [Pt('#b8653f'), LF('#4f7a3a', 'Kaktüs')], (g, o) => { const { h, m } = o, K = leafM(m[1].color.getStyle()); potBase(g, m[0], .18, .3); cyl(g, K, .08, .09, h - .42, 0, .28, 0, 10); sph(g, K, .08, 0, h - .14, 0); for (const s of [-1, 1]) { cylX(g, K, .05, .14, s * .13, .7 + s * .1, 0, 8); cyl(g, K, .05, .05, .3, s * .19, .7 + s * .1, 0, 8); sph(g, K, .05, s * .19, 1 + s * .1, 0); } });
  I('kbBitkiRaf', 'Merdiven tipi bitki rafı', 'kisbahce', 1.0, .5, 1.4, [Wd('#c49a6c'), Pt('#f0eeea')], (g, o) => {
    const { w, d, h, m } = o; for (const s of [-1, 1]) { const l = box(g, m[0], .04, h * 1.05, .04, 0, 0, 0); l.position.set(s * (w / 2 - .02), h / 2, 0); l.rotation.x = .3; }
    const R = rnd(33); for (let i = 0; i < 3; i++) { const y = .3 + i * (h - .35) / 2.2, z = d / 2 - .12 - i * .14; box(g, m[0], w, .025, .24, 0, y, z); for (let j = 0; j < 3; j++) { const x = -w / 2 + .17 + j * (w - .34) / 2; cyl(g, m[1], .07, .055, .12, x, y + .025, z, 12); crown(g, leafM(['#3f7a3a', '#5d8a3e', '#2d5a2b'][(i + j) % 3]), x, y + .2, z, .09, 3, i * 7 + j, 1); } }
  });
  I('kbDikeyBahce', 'Dikey bitki duvarı', 'kisbahce', 1.6, .15, 2.0, [Wd('#3b3f45', 'Çerçeve')], (g, o) => {
    const { w, h, m } = o; box(g, m[0], w, h, .05, 0, 0, -.05); const R = rnd(41), C = ['#2d5a2b', '#3f7a3a', '#5d8a3e', '#6fa04a', '#4f7f3a'];
    for (let i = 0; i < Math.round(w * h * 28); i++) blob(g, leafM(C[i % 5]), (R() - .5) * (w - .08), .05 + R() * (h - .1), .02 + R() * .04, .07 + R() * .05, .06 + R() * .04, .03);
  }, { fl: 'w' });
  I('kbSoba', 'Döküm soba (bacalı)', 'kisbahce', .55, .5, 2.4, [Mt('#1f1f21')], (g, o) => {
    const { w, d, h, m } = o; legs(g, m[0], w, d, .15, .05, .025); rbox(g, m[0], w, .65, d, 0, .15, 0, .03); box(g, mat('glass', '#ff8a3d', { emissive: '#ff6a1a', emissiveIntensity: .8, opacity: .8 }), w * .55, .3, .01, 0, .3, d / 2 + .002);
    cyl(g, m[0], .07, .07, h - .8, 0, .8, -d * .15, 14); g.userData.light = [0, .45, d / 2 + .2, '#ff9a4a', .35];
  }, { l: 1 });
  I('kbSera', 'Mini sera dolabı (camlı)', 'kisbahce', .8, .5, 1.6, [Mt('#2a2a2a')], (g, o) => {
    const { w, d, h, m } = o; box(g, mat('glass', '#d5eef5'), w, h, d, 0, 0, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, m[0], .025, h, .025, sx * (w / 2 - .012), 0, sz * (d / 2 - .012));
    for (let i = 0; i < 3; i++) { const y = .15 + i * h / 3.2; box(g, m[0], w - .02, .015, d - .02, 0, y, 0); for (let j = 0; j < 3; j++) { cyl(g, mat('pot', '#b8653f'), .06, .045, .1, -w / 2 + .15 + j * (w - .3) / 2, y + .015, 0, 10); crown(g, leafM('#4f8a35'), -w / 2 + .15 + j * (w - .3) / 2, y + .18, 0, .08, 3, i * 9 + j, 1); } }
  }, { fl: 'w' });
  I('kbSalincak', 'Rattan asma koltuk (tavandan)', 'kisbahce', .9, .8, 1.9, [RT('#c9a46a'), Fb('#f4f4f2', 'Minder')], (g, o) => {
    const { h, m } = o, Rm = mat('wood', m[0].color.getStyle(), { roughness: 1 }); cyl(g, mat('met', '#2a2a2a'), .01, .01, h * .45, 0, h * .55, 0, 6);
    const e = sph(g, Rm, .45, 0, .75, 0, 1, 1.25, .95); e.material = mat('wood', m[0].color.getStyle(), { roughness: 1, side: T.DoubleSide }); rbox(g, m[1], .6, .12, .5, 0, .35, .08, .05);
  }, { fl: 'c' });

  // Gercek modeli olan turlerin basit (kodla cizilmis) karsiliklarini katalogdan cikar
  const DROP = 'kanepe2 chester iskandinav kadife berjer tekli tvkoltuk sallanan armut puf puf2 sehpa sehpaMermer sehpaCam zigon yansehpa masaYuv sandalye sandalyeD sandalyeM monstera areka zeytin kaucuk kaktus cicek vazo saksi saat mumluk caydanlik meyve kedi kosu'.split(' ');
  for (let i = L.length - 1; i >= 0; i--) if (DROP.includes(L[i].id)) L.splice(i, 1);
  const rn = { kanepe3: 'Modern üçlü kanepe', koseL: 'Modern köşe koltuk (L)', modulerU: 'Modern modüler oturma grubu' };
  for (const x of L) if (rn[x.id]) x.n = rn[x.id];

  // Gercek modeller (Poly Haven, CC0): yapici yerine glb dosyasi
  for (const [id, n, c, w, d, h, f] of (window.MODELS || [])) {
    L.unshift({ id: 'm_' + id, glb: id, n, c, w, d, h, s: [['Renk tonu', 'tint', '#ffffff']], fl: f.replace(/[lb]/g, ''), l: f.includes('l') ? 1 : 0, cord: f.includes('b'), y: { ornate_mirror_01: 1.0, industrial_wall_lamp: 1.7, wall_clock: 1.8, fancy_picture_frame_01: 1.3, hanging_picture_frame_01: 1.15, hanging_picture_frame_02: 1.3 }[id] || 0, o: f.includes('l') ? Object.assign({ 'Işık': ['Açık', 'Kapalı'] }, f.includes('b') ? { 'Kablo': ['30 cm', '60 cm', '90 cm', '120 cm'] } : {}) : undefined, od: f.includes('b') ? { 'Kablo': '60 cm' } : undefined, f: null });
  }
  // gercek modeller her kategoride once gelsin (unshift sirayi ters cevirdi)
  L.sort((a, b) => (a.glb ? 0 : 1) - (b.glb ? 0 : 1));
  PAL.tint = [['Orijinal', '#ffffff'], ['Sıcak', '#ffe9d2'], ['Soğuk', '#dde8ff'], ['Koyu', '#8a8a8a'], ['Kırmızı', '#ffb3a8'], ['Yeşil', '#c9e8c0'], ['Mavi', '#b8cdf2'], ['Altın', '#ffe2a0']];

  YV.CATS = [['salon', 'Oturma'], ['tv', 'TV & dolap'], ['yemek', 'Yemek'], ['yatak', 'Yatak & çalışma'], ['mutfak', 'Mutfak'], ['banyo', 'Banyo'], ['isik', 'Aydınlatma'], ['dekor', 'Dekor & bitki'], ['antre', 'Antre & balkon'], ['bahce', 'Bahçe & çit'], ['agac', 'Ağaç & bitki'], ['kisbahce', 'Kış bahçesi'], ['diger', 'Diğer']];
  YV.ITEMS = L; YV.byId = Object.fromEntries(L.map(x => [x.id, x]));
  YV.FAUCETS = FAUCETS;
})();
