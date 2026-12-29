/* Set C: food keeping & preparing, cleaning, hot water (20). */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, PI = Math.PI, rnd = H.rnd, frac = H.frac, clamp = H.clamp, lerp = H.lerp;

  /* register an item with the main view moved a little closer */
  function item(o) { var c = o.view.cam, a = o.view.at, k = o.view.k || 0.86; o.view.cam = c.map(function (q, i) { return a[i] + (q - a[i]) * k; }); H.item(o); }
  /* ---------- shared helpers ---------- */
  function live(S) { return S.on && S.v > 0; }
  /* moving beads along a path with a speed that follows the slider. o: {c,size,n,sp(S),when(S),x:xray only,tex,jit,sharp,p,top} */
  function stream(K, S, pts, o) {
    var cv = K.curve(pts, o.sharp), len = cv.getLength() || 1, n = o.n || Math.max(6, Math.round(len * 5)), ph = 0, j = o.jit || 0;
    K.on(function () { ph += S.dt * (o.sp ? o.sp(S) : 1) / len; });
    var p = K.particles(n, o.c, o.size || 0.14, function (i, v) {
      if (o.x && !S.xray) return false;
      if (o.when ? !o.when(S) : !S.on) return false;
      cv.getPointAt(frac(i / n + ph), v);
      if (j) { v.x += (rnd(i) - 0.5) * j; v.y += (rnd(i + 31) - 0.5) * j; v.z += (rnd(i + 57) - 0.5) * j; }
    }, { tex: o.tex || 'spark', o: o.o == null ? 1 : o.o, p: o.p });
    if (o.top) { p.material.depthTest = false; p.renderOrder = 7; }
    return p;
  }
  /* current inside the appliance, seen in X-ray */
  function amps(K, S, pts, o) {
    o = o || {}; o.c = o.c || '#ffc400'; o.size = o.size || 0.15; o.sharp = o.sharp !== false; o.x = true; o.top = true;
    o.when = o.when || live; o.sp = o.sp || function () { return 1.1; };
    return stream(K, S, pts, o);
  }
  function liveMains(K, S, at, path, o) {
    o = o || {}; o.when = o.when || function () { return S.step === 0 || live(S); };
    return K.mains(at, path, o);
  }
  /* open-front cabinet (5 panels), base centre at the group's origin */
  function cab(K, w, h, d, t, mat, p, o) {
    o = o || {}; o.p = p; o.shell = true; var b = { p: p, shell: true, r: Math.min(0.03, t * 0.4) };
    K.box(t, h, d, mat, [-w / 2 + t / 2, h / 2, 0], b); K.box(t, h, d, mat, [w / 2 - t / 2, h / 2, 0], b);
    if (o.top !== false) K.box(w, t, d, mat, [0, h - t / 2 + 0.002, 0], b);
    K.box(w - 0.01, t, d - 0.01, mat, [0, t / 2, 0], b); K.box(w - 0.02, h - 0.02, t, mat, [0, h / 2, -d / 2 + t / 2 + 0.004], b);
  }
  /* parts taken away while X-ray is on (inner walls that would only add haze) */
  function hideX(K, S, m) { K.on(function () { m.visible = !S.xray; }); return m; }
  /* zig-zag pipe points across x between y0 and y1 */
  function serp(x0, x1, y0, y1, n, z) {
    var a = [];
    for (var i = 0; i < n; i++) { var y = lerp(y0, y1, i / (n - 1)); a.push(i % 2 ? [x1, y, z] : [x0, y, z], i % 2 ? [x0, y, z] : [x1, y, z]); }
    return a;
  }
  function flame(c, i) { var m = new T.MeshStandardMaterial({ color: c, emissive: new T.Color(c), emissiveIntensity: i || 0, roughness: 0.4 }); return m; }
  /* smooth painted metal without a clear coat (cleaner edges on big flat boxes), and the same for china */
  function skin(K, c) { return K.mesh ? new T.MeshStandardMaterial({ color: c, roughness: 0.24, metalness: 0.05 }) : null; }
  /* soft crumpled cloth bundle */
  function cloth(K, p, r, color, seed, pos) {
    var g = new T.SphereGeometry(r, 18, 14), a = g.attributes.position, v = new T.Vector3();
    for (var i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      var n = 1 + 0.2 * Math.sin(v.x / r * 4 + seed) * Math.cos(v.y / r * 3.3 + seed * 2) + 0.13 * Math.sin(v.z / r * 7 + seed * 3) + 0.08 * Math.cos(v.x / r * 9 - v.y / r * 6);
      a.setXYZ(i, v.x * n * 1.15, v.y * n * 0.8, v.z * n);
    }
    g.computeVertexNormals();
    return K.mesh(g, K.m.fabric(color), pos, { p: p });
  }
  /* closed skin through rings of points (each ring: same count of [x,y,z]) */
  function loft(K, rings, mat, pos, o) {
    var n = rings[0].length, a = [], idx = [], i, j;
    rings.forEach(function (r) { r.forEach(function (q) { a.push(q[0], q[1], q[2]); }); });
    for (i = 0; i < rings.length - 1; i++) for (j = 0; j < n; j++) { var A = i * n + j, B = i * n + (j + 1) % n, C = A + n, D = B + n; idx.push(A, C, B, B, C, D); }
    [0, rings.length - 1].forEach(function (k) {
      var c = [0, 0, 0], b = a.length / 3; rings[k].forEach(function (q) { c[0] += q[0] / n; c[1] += q[1] / n; c[2] += q[2] / n; }); a.push(c[0], c[1], c[2]);
      for (j = 0; j < n; j++) if (k) idx.push(b, (k * n) + (j + 1) % n, k * n + j); else idx.push(b, j, (j + 1) % n);
    });
    var g = new T.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals();
    var m = K.mesh(g, mat, pos, o); m.material = m.material.clone(); m.material.side = T.DoubleSide; return m;
  }
  /* a pouring stream of water between two heights */
  function pour(K, S, x, y1, y0, z, r, color, amt, o) {
    var mt = new T.MeshPhysicalMaterial({ color: color, transparent: true, opacity: 0.72, roughness: 0.05, depthWrite: false, clearcoat: 1 });
    var m = K.cyl(r * 0.75, r, 1, mt, [x, (y0 + y1) / 2, z], { p: o && o.p, seg: 14 });
    K.on(function () { var a = amt(S); m.visible = a > 0.02; m.scale.set(0.4 + a * 0.6 + 0.08 * Math.sin(S.t * 23), y1 - y0, 0.4 + a * 0.6 + 0.08 * Math.cos(S.t * 19)); });
    return m;
  }
  function smooth(S, get) { var v = null; return function () { var g = get(); if (v == null) v = g; v += (g - v) * Math.min(1, S.dt * 3.2); return v; }; }
  /* refrigerator compressor: black pot with a motor and a piston inside */
  function compressor(K, S, p, pos, r, run) {
    var g = K.group(pos, { p: p }), M = K.m;
    K.lathe([[0.01, -r * 0.95], [r * 0.7, -r * 0.9], [r, -r * 0.5], [r, r * 0.4], [r * 0.75, r * 0.85], [0.01, r]], M.black(), null, { p: g, shell: true });
    K.box(r * 2.3, r * 0.12, r * 1.2, M.iron(), [0, -r * 1.0, 0], { p: g });
    var mo = K.motor([0, -r * 0.25, 0], { p: g, r: r * 0.72, len: r * 0.6, axis: 'y', bare: true });
    K.cyl(r * 0.26, r * 0.26, r * 0.5, M.metal('#9aa0a9'), [r * 0.42, r * 0.5, 0], { p: g, rz: PI / 2, open: true, shell: true });
    var pis = K.cyl(r * 0.22, r * 0.22, r * 0.22, M.brass(), [r * 0.4, r * 0.5, 0], { p: g, rz: PI / 2 }), rod = K.box(r * 0.5, r * 0.08, r * 0.08, M.chrome(), [r * 0.15, r * 0.5, 0], { p: g });
    var a = 0;
    K.on(function () { var k = run(S); a += S.dt * k * 9; mo.run(a, k > 0.02 ? 1 : 0); pis.position.x = r * (0.42 + 0.14 * Math.cos(a)); rod.position.x = r * (0.16 + 0.14 * Math.cos(a)); g.position.y = pos[1] + Math.sin(a * 5) * 0.004 * k; });
    return g;
  }
  function apple(K, p, pos, c, r) { r = r || 0.13; K.ball(r, K.m.gloss(c || '#d5322b'), pos, { p: p, s: [1, 0.92, 1] }); K.rod([pos[0], pos[1] + r * 0.8, pos[2]], [pos[0] + 0.02, pos[1] + r * 1.25, pos[2]], 0.012, K.m.matte('#6b4522'), { p: p }); }
  function bottle(K, p, pos, h, r, c, cap) {
    K.lathe([[0.01, 0], [r, 0.01], [r, h * 0.6], [r * 0.42, h * 0.8], [r * 0.4, h * 0.94]], K.m.gloss(c), pos, { p: p, seg: 20 });
    K.cyl(r * 0.46, r * 0.46, h * 0.09, K.m.plastic(cap || '#e44'), [pos[0], pos[1] + h * 0.97, pos[2]], { p: p, seg: 16 });
  }
  function carton(K, p, pos, w, h, c) {
    K.box(w, h, w, K.m.white(), [pos[0], pos[1] + h / 2, pos[2]], { p: p, r: 0.01 });
    K.box(w * 1.01, h * 0.45, w * 1.01, K.m.plastic(c), [pos[0], pos[1] + h * 0.32, pos[2]], { p: p, r: 0.01 });
    K.extrude([[-w / 2, 0], [w / 2, 0], [0, w * 0.42]], w * 0.98, K.m.white(), [pos[0], pos[1] + h, pos[2]], { p: p, bevel: 0 });
  }
  function carrot(K, p, pos, o) {
    var g = K.group(pos, o ? Object.assign({ p: p }, o) : { p: p });
    K.lathe([[0.005, -0.42], [0.05, -0.3], [0.085, 0.1], [0.095, 0.28], [0.06, 0.34], [0.005, 0.35]], K.m.plastic('#f07c1c'), null, { p: g, seg: 18 });
    for (var i = 0; i < 4; i++) K.rod([0, 0.33, 0], [Math.cos(i * 1.6) * 0.09, 0.56, Math.sin(i * 1.6) * 0.09], 0.018, K.m.matte('#3f9a3c'), { p: g });
    return g;
  }
  function plate(K, p, r, mat, pos, o) { return K.lathe([[0.01, 0.0], [r * 0.6, 0.0], [r * 0.72, r * 0.07], [r, r * 0.16], [r * 0.99, r * 0.19], [r * 0.7, r * 0.1], [0.01, r * 0.035]], mat, pos, Object.assign({ p: p, seg: 36 }, o || {})); }
  /* many copies of one small shape: .put(i, x,y,z, sx,sy,sz, rx,ry,rz), .hide(i), .done() */
  var DU = new T.Object3D();
  function many(K, p, geom, mat, n, cast) {
    var m = new T.InstancedMesh(geom, mat, n); m.castShadow = cast !== false; m.receiveShadow = true; m.frustumCulled = false; (p || K.root).add(m);
    m.put = function (i, x, y, z, sx, sy, sz, rx, ry, rz) { DU.position.set(x, y, z); DU.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); DU.rotation.set(rx || 0, ry || 0, rz || 0); DU.updateMatrix(); m.setMatrixAt(i, DU.matrix); };
    m.hide = function (i) { m.put(i, 0, -50, 0, 0.0001); }; m.done = function () { m.instanceMatrix.needsUpdate = true; };
    for (var i = 0; i < n; i++) m.hide(i);
    return m;
  }
  /* round surface whose height is h(r 0..1, angle); call .upd() to refresh. Has a wall down to y = 0 if o.wall */
  function surf(K, p, R, mat, pos, h) {
    var nr = 14, na = 36, a = [], idx = [], i, j;
    for (i = 0; i <= nr; i++) for (j = 0; j < na; j++) { var t = j / na * 2 * PI; a.push(Math.cos(t) * R * i / nr, 0, Math.sin(t) * R * i / nr); }
    for (i = 0; i < nr; i++) for (j = 0; j < na; j++) { var A = i * na + j, B = i * na + (j + 1) % na; idx.push(A, B, A + na, B, B + na, A + na); }
    var g = new T.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals();
    var m = K.mesh(g, mat, pos, { p: p }), pa = g.attributes.position; mat.side = T.DoubleSide;
    m.upd = function () { for (var i = 0; i <= nr; i++) for (var j = 0; j < na; j++) pa.array[(i * na + j) * 3 + 1] = h(i / nr, j / na * 2 * PI); pa.needsUpdate = true; g.computeVertexNormals(); };
    return m;
  }
  /* screw (auger): a core and a helical fin along y */
  function auger(K, p, r0, r1, len, turns, mat, pos) {
    var g = K.group(pos, { p: p }), a = [], idx = [], n = turns * 24;
    K.cyl(r0 * 0.8, r0, len, mat, null, { p: g });
    for (var i = 0; i <= n; i++) { var u = i / n, t = u * turns * 2 * PI, y = (u - 0.5) * len, c = Math.cos(t), s = Math.sin(t); [[r0 * 0.7, 0.03], [r1, 0.012], [r1, -0.012], [r0 * 0.7, -0.03]].forEach(function (q) { a.push(c * q[0], y + q[1], s * q[0]); }); }
    for (i = 0; i < n; i++) for (var k = 0; k < 3; k++) { var A = i * 4 + k, B = A + 4; idx.push(A, B, A + 1, B, B + 1, A + 1); }
    var ge = new T.BufferGeometry(); ge.setIndex(idx); ge.setAttribute('position', new T.Float32BufferAttribute(a, 3)); ge.computeVertexNormals();
    var m = K.mesh(ge, mat, null, { p: g }); m.material = m.material.clone(); m.material.side = T.DoubleSide; return g;
  }
  function knob(K, p, pos, r, c) { var k = K.group(pos, { p: p }); K.cyl(r * 0.88, r, r * 0.6, K.m.plastic(c || '#2a3038'), null, { p: k, rx: PI / 2 }); K.box(r * 0.14, r * 0.6, r * 0.1, K.m.white(), [0, r * 0.45, r * 0.31], { p: k }); return k; }
  /* an irregular lump (meat, food) */
  function chunk(r) { var g = new T.SphereGeometry(r, 12, 9), a = g.attributes.position; for (var i = 0; i < a.count; i++) { var x = a.getX(i) / r, y = a.getY(i) / r, z = a.getZ(i) / r, n = 1 + 0.1 * Math.sin(x * 4 + 1) * Math.cos(z * 3) + 0.06 * Math.sin(y * 5 + x * 2), q = Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 4) + Math.pow(Math.abs(z), 4), -0.25); a.setXYZ(i, x * r * n * q, y * r * n * q * 0.8, z * r * n * q); } g.computeVertexNormals(); return g; }
  /* ribbed bendy hose made of beads: .set(points) every frame, .curve for things travelling inside */
  function hose(K, p, n, r, mat, np) {
    var b = many(K, p, new T.SphereGeometry(r, 10, 8), mat, n), pts = [], v = new T.Vector3(); for (var i = 0; i < np; i++) pts.push(new T.Vector3(0, i, 0));
    b.curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
    b.set = function (a) { for (var i = 0; i < np; i++) pts[i].set(a[i][0], a[i][1], a[i][2]); for (i = 0; i < n; i++) { b.curve.getPoint(i / (n - 1), v); b.put(i, v.x, v.y, v.z, i % 2 ? 1 : 0.86); } b.done(); };
    return b;
  }
  /* rectangle front panel (w x h, base at y 0) with a round hole */
  function holed(K, p, w, h, d, r, cy, mat, z) {
    var s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
    var c = new T.Path(); c.absarc(0, cy, r, 0, 2 * PI, true); s.holes.push(c);
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 40 }); return K.mesh(g, mat, [0, 0, z], { p: p, shell: true });
  }
  /* sheet of cloth in the x-y plane with creases; amount(u,v) 0..1 is asked for every point on .upd() */
  function sheet(K, p, w, h, nx, ny, mat, pos, amount, o) {
    var g = new T.PlaneGeometry(w, h, nx, ny), a = g.attributes.position, b = a.array.slice(); mat.side = T.DoubleSide;
    var m = K.mesh(g, mat, pos, Object.assign({ p: p }, o || {}));
    m.upd = function () { for (var i = 0; i < a.count; i++) { var x = b[i * 3], y = b[i * 3 + 1], u = x / w + 0.5, v = y / h + 0.5, z = Math.sin(x * 11 + y * 7 + Math.sin(y * 9) * 1.5) * 0.5 + Math.sin(x * 5 - y * 15 + Math.sin(x * 8) * 2) * 0.4 + Math.sin(x * 23 + y * 3) * 0.25; a.array[i * 3 + 2] = (z + (m.lift || 0)) * 0.045 * amount(u, v); } a.needsUpdate = true; g.computeVertexNormals(); };
    return m;
  }
  /* holes texture for steel drums */
  function drumMat(K) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'); x.fillStyle = '#d9dee3'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3a4048';
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 5, 0, 7); x.fill(); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 4);
    return new T.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.75, side: T.DoubleSide });
  }
  /* clothes in a turning drum: tumble when slow, pressed to the wall when fast. pin 0..1 */
  function clothes(K, p, cols, R, z) {
    var L = cols.map(function (c, i) { return cloth(K, p, 0.24 + rnd(i) * 0.05, c, i * 1.7 + 1, [0, 0, 0]); }), n = L.length;
    return function (ph, ang, pin, k) {
      L.forEach(function (m, i) {
        var u = frac(ph + i / n), rr = R - 0.2, x, y, a0 = -PI / 2;
        if (u < 0.6) { var a = a0 - 0.5 + (u / 0.6) * 2.75; x = Math.cos(a) * rr; y = Math.sin(a) * rr; } else { var f = (u - 0.6) / 0.4, a1 = a0 + 2.25; x = lerp(Math.cos(a1) * rr, Math.cos(a0 - 0.5) * rr, f); y = lerp(Math.sin(a1) * rr, Math.sin(a0 - 0.5) * rr, f * f) + Math.sin(f * PI) * 0.1; }
        if (k < 0.03) { }
        var b = ang + i / n * 2 * PI; m.position.set(lerp(x, Math.cos(b) * (R - 0.13), pin), lerp(y, Math.sin(b) * (R - 0.13), pin), z + (rnd(i + 4) - 0.5) * 0.45);
        m.rotation.set(ph * 5 * (1 - pin) + i, i * 2, lerp(ph * 9 + i, b, pin)); m.scale.set(1 - pin * 0.45, 1 + pin * 0.35, 1 + pin * 0.2);
      });
    };
  }
  function bump(o, a) { for (var k in a) o[k] = a[k]; return o; }

  /* ============================== 1. fridge ============================== */
  item({
    id: 'fridge', room: 'food', e: '🧊', n: '冰箱|Refrigerator',
    what: '一个会"搬走热量"的柜子，让食物保持在大约 4°C，坏得更慢。|A cupboard that carries heat away, keeping food at about 4°C so that it spoils more slowly.',
    how: '冰箱不是制造冷，而是把里面的热搬到外面。压缩机把制冷剂气体压紧，气体变得又热又高压；它在背后的冷凝管里散热，变成液体。液体穿过细小的毛细管后压力骤降，变得很冷，在蒸发器里吸走箱内的热，又变回气体，回到压缩机。这样一圈一圈循环，里面就冷了。|A fridge does not make cold; it moves heat from inside to outside. The compressor squeezes the refrigerant gas, which gets hot. In the condenser at the back it gives off that heat and turns liquid. After a very thin tube the pressure drops and the liquid turns icy cold; in the evaporator it soaks up heat from inside and becomes gas again. Round and round it goes, and the inside stays cold.',
    nums: [['冷藏温度|Fridge temperature', '约 2–5°C|about 2–5°C'], ['冷冻温度|Freezer temperature', '约 -18°C|about -18°C'], ['运行功率|Running power', '约 80–200 W|about 80–200 W'], ['每天用电|Energy per day', '约 0.7–1.5 度|about 0.7–1.5 kWh']],
    year: 1913, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '1913 年，弗雷德·沃尔夫（Fred W. Wolf）在芝加哥推出早期的家用电冰箱，装在冰柜上面使用。|In 1913 Fred W. Wolf in Chicago offered one of the early electric refrigerators for homes; the cooling unit sat on top of an ice box.',
    facts: ['冰箱背后或侧面摸起来温温的，那就是从食物里搬出来的热。|The back or sides of a fridge feel warm: that is the heat taken out of your food.', '开着冰箱门不会让厨房变凉，反而更热，因为马达也会放热。|Leaving the fridge door open does not cool the kitchen. It gets warmer, because the motor gives off heat too.'],
    safety: '背后和两侧要留空隙散热；不要用尖刀刮冰，以免刺穿制冷剂管。孩子绝不能躲进冰箱里玩。|Leave a gap behind and beside it so heat can escape, and never chip ice with a knife, which can pierce the refrigerant pipe. Children must never hide inside a fridge.',
    quiz: [
      ['冰箱怎样让食物变冷？|How does a fridge make food cold?', ['制造冷气|It makes cold', '把热搬到外面|It moves heat outside', '用冰块|With ice cubes'], 1, '制冷剂在里面吸热，在外面放热。|The refrigerant takes in heat inside and gives it off outside.'],
      ['压缩机做什么？|What does the compressor do?', ['把气体压紧并推动循环|Squeezes the gas and drives the loop', '点亮灯泡|Lights the lamp', '洗菜|Washes vegetables'], 0, '它是整个循环的心脏。|It is the heart of the whole loop.'],
      ['为什么背后要留空隙？|Why leave a gap behind it?', ['方便藏东西|To hide things', '让声音更大|To make it louder', '让热散出去|So heat can escape'], 2, '热散不出去，冰箱就更费电。|If heat cannot escape, the fridge uses more power.']
    ],
    wiki: ['Refrigerator', '冰箱'], media: 'refrigerator kitchen',
    ctrl: { n: '冷度档位|Cold setting', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { var t = [27, 8, 6, 4, 3, 1][v]; return [['箱内温度|Inside', t + '°C'], ['压缩机工作时间|Compressor on', ['0%', '约 25%|about 25%', '约 32%|about 32%', '约 40%|about 40%', '约 50%|about 50%', '约 65%|about 65%'][v]], ['牛奶大约能放|Milk keeps', ['几小时|a few hours', '2–3 天|2–3 days', '4 天|4 days', '5–7 天|5–7 days', '7 天|7 days', '7 天以上|over 7 days'][v]]]; },
    chain: ['电能|Electricity', '压缩|Squeezing', '搬走热|Heat moved out', '冷空气|Cold air'],
    view: { cam: [3.7, 2.9, 5.4], at: [-0.15, 1.62, -0.7] },
    steps: [
      { c: '插头把市电送进冰箱背后。黄色小点代表电流。|The plug brings mains power to the back of the fridge. The yellow dots are current.', chain: 0 },
      { c: '电流让压缩机里的马达转动，活塞把制冷剂气体压紧，气体变得很热（红色）。|Current turns the motor in the compressor. A piston squeezes the refrigerant gas until it is hot (red).', chain: 1, xray: true, cam: [2.6, 1.5, 2.2], at: [0.1, 0.55, -1.2] },
      { c: '热的制冷剂流过背后的冷凝管，把热放到厨房里，自己变成液体。|The hot refrigerant runs through the condenser pipes at the back, gives its heat to the kitchen and turns liquid.', chain: 2, xray: true, cam: [4.9, 2.4, 1.6], at: [0, 1.5, -1] },
      { c: '穿过细管后，它突然变得冰冷（蓝色），在蒸发器里吸走箱内的热。|After a thin tube it suddenly turns icy (blue) and soaks up heat from inside in the evaporator.', chain: 2, xray: true, cam: [2.8, 3.6, 3.6], at: [0, 2.3, -0.9] },
      { c: '冷空气往下沉，牛奶和蔬菜保持冰凉。开门时灯会亮，记得快点关门！|Cold air sinks and keeps milk and vegetables cool. The lamp lights when the door opens, so close it quickly!', chain: 3, cam: [3.2, 3.0, 5.5], at: [-0.42, 1.62, -0.6] }
    ],
    sound: 'hum', loud: function (S) { return S.k * (S.v ? 0.3 + S.v * 0.1 : 0); },
    build: function (K, S) {
      var M = K.m, cs0 = skin(K, '#9cc9bf'), lin = M.plastic('#f3f7f8');
      K.room('room', { wall: -2.3, paint: '#f3ead9', floor: '#c9a77d' });
      var g = K.group([0, 0.08, -0.95]);
      cab(K, 1.6, 3.05, 1.2, 0.09, cs0, g);
      K.box(1.5, 0.12, 1.1, lin, [0, 2.1, 0.02], { p: g, shell: true });
      hideX(K, S, K.box(1.42, 1.85, 0.05, lin, [0, 1.13, -0.42], { p: g })); hideX(K, S, K.box(1.42, 0.75, 0.05, lin, [0, 2.55, -0.42], { p: g }));
      [-0.65, 0.65].forEach(function (x) { K.cyl(0.07, 0.07, 0.1, M.black(), [x, -0.03, 0.45], { p: g }); });
      function door(y, h) {
        var d = K.group([-0.8, y, 0.61], { p: g });
        K.box(1.6, h, 0.13, cs0, [0.8, h / 2, 0.075], { p: d, shell: true, r: 0.05 }); hideX(K, S, K.box(1.42, h - 0.14, 0.04, lin, [0.8, h / 2, -0.005], { p: d }));
        K.rod([1.42, h > 1 ? h * 0.55 : 0.1, 0.24], [1.42, h > 1 ? h * 0.92 : h - 0.25, 0.24], 0.028, M.chrome(), { p: d });
        [h > 1 ? h * 0.55 : 0.1, h > 1 ? h * 0.92 : h - 0.25].forEach(function (yy) { K.rod([1.42, yy, 0.13], [1.42, yy, 0.24], 0.028, M.chrome(), { p: d }); });
        return d;
      }
      var top = door(2.17, 0.86), low = door(0.04, 2.08);
      K.screen(0.34, 0.16, function (c, W, Hh) { c.fillStyle = '#10202c'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#7fe6ff'; c.font = '700 150px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.v ? [27, 8, 6, 4, 3, 1][S.v] + '°C' : '--', W / 2, Hh / 2 + 6); }, [0.8, 0.62, 0.146], { p: top });
      /* door shelves */
      [0.35, 1.15].forEach(function (y, k) { K.box(1.25, 0.16, 0.2, M.glass('#d8eef6', 0.4), [0.8, y, -0.13], { p: low }); if (k) { for (var e = 0; e < 5; e++) K.ball(0.075, M.matte('#e9c39c'), [0.4 + e * 0.2, y + 0.1, -0.13], { p: low, s: [1, 1.25, 1] }); } else { bottle(K, low, [0.45, y - 0.02, -0.13], 0.62, 0.09, '#c8482f', '#fff'); bottle(K, low, [0.72, y - 0.02, -0.13], 0.55, 0.09, '#e8b321', '#2d7a3a'); carton(K, low, [1.08, y - 0.03, -0.14], 0.2, 0.46, '#3b82d6'); } });
      /* shelves and food */
      [0.72, 1.2, 1.64].forEach(function (y) { K.box(1.4, 0.025, 0.86, M.glass('#bfe3f2', 0.4), [0, y, 0.04], { p: g }); K.box(1.4, 0.05, 0.03, M.chrome(), [0, y, 0.48], { p: g }); });
      K.box(1.3, 0.42, 0.8, M.glass('#cfe9e2', 0.35), [0, 0.38, 0.06], { p: g });
      K.ball(0.2, M.matte('#6fae45'), [-0.36, 0.42, 0.15], { p: g }); K.ball(0.17, M.matte('#8cc45c'), [-0.3, 0.46, 0.22], { p: g });
      carrot(K, g, [0.12, 0.36, 0.2], { rz: 1.4 }); carrot(K, g, [0.2, 0.47, 0.12], { rz: 1.7 }); apple(K, g, [0.48, 0.36, 0.25], '#d5322b'); apple(K, g, [0.5, 0.36, -0.02], '#7db63a');
      carton(K, g, [-0.45, 0.74, 0.1], 0.24, 0.33, '#e2574c'); K.cyl(0.17, 0.17, 0.2, M.glass('#ffe1b0', 0.6), [0, 0.84, 0.15], { p: g }); K.cyl(0.18, 0.18, 0.04, M.plastic('#3a8fd0'), [0, 0.95, 0.15], { p: g }); apple(K, g, [0.42, 0.87, 0.2], '#f09a28'); apple(K, g, [0.52, 0.87, -0.06], '#f09a28');
      plate(K, g, 0.3, M.ceramic(), [-0.3, 1.22, 0.12]); K.cyl(0.2, 0.22, 0.14, M.matte('#f6dcae'), [-0.3, 1.31, 0.12], { p: g }); K.cyl(0.205, 0.205, 0.03, M.gloss('#c8324a'), [-0.3, 1.39, 0.12], { p: g });
      bottle(K, g, [0.25, 1.21, 0.1], 0.38, 0.08, '#3fa35c', '#eee'); bottle(K, g, [0.48, 1.21, 0.05], 0.38, 0.08, '#8b5a2b', '#eee');
      K.box(0.4, 0.14, 0.3, M.plastic('#f3c93f'), [-0.3, 1.73, 0.1], { p: g }); K.box(0.34, 0.12, 0.28, M.plastic('#d9e6ef'), [0.3, 1.72, 0.1], { p: g });
      /* freezer food */
      K.box(0.5, 0.2, 0.36, M.plastic('#e98fb4'), [-0.3, 2.28, 0.15], { p: g }); K.box(0.42, 0.14, 0.36, M.plastic('#5c9fd8'), [0.3, 2.25, 0.15], { p: g });
      var lampM = flame('#fff6da', 0); K.box(0.5, 0.05, 0.22, lampM, [0, 2.0, 0.2], { p: g }); var gl = K.glow([0, 1.75, 0.2], '#fff1c4', 2.2, { p: g });
      /* the refrigerant loop: compressor - condenser - thin tube - evaporator */
      function run() { return S.k * S.v / 5; }
      compressor(K, S, g, [0.32, 0.32, -0.78], 0.26, run);
      var bz = -0.72, con = serp(-0.62, 0.62, 0.75, 2.75, 9, bz), hotP = M.metal('#3b3f46');
      var A = [[0.32, 0.55, -0.78], [0.62, 0.62, bz]].concat([con[1], con[0]], con.slice(3, 4), con.slice(2, 3), [con[5], con[4]], [con[7], con[6]], [con[9], con[8]], [con[11], con[10]], [con[13], con[12]], [con[15], con[14]], [con[17], con[16]]);
      var hot = [[0.32, 0.55, -0.78], [0.62, 0.62, bz]]; for (var r = 0; r < 9; r++) { var yy = 0.75 + r * 0.24; hot.push(r % 2 ? [-0.62, yy, bz] : [0.62, yy, bz], r % 2 ? [0.62, yy, bz] : [-0.62, yy, bz]); } A = null;
      hot.push([-0.72, 2.75, bz], [-0.72, 2.85, -0.5]);
      K.tube(hot, 0.026, hotP, { p: g, sharp: true, seg: 260 });
      for (var f = 0; f < 15; f++) K.rod([-0.6 + f * 0.086, 0.7, bz - 0.03], [-0.6 + f * 0.086, 2.72, bz - 0.03], 0.007, hotP, { p: g, cast: false });
      K.coil([-0.62, 2.72, -0.3], 0.07, 0.2, 5, 0.012, M.copper(), { p: g });
      var cold = [[-0.72, 2.85, -0.5], [-0.62, 2.62, -0.3]]; for (var c2 = 0; c2 < 5; c2++) { var y2 = 2.86 - c2 * 0.12; cold.push(c2 % 2 ? [0.55, y2, -0.34] : [-0.45, y2, -0.34], c2 % 2 ? [-0.45, y2, -0.34] : [0.55, y2, -0.34]); }
      cold.push([0.7, 2.38, -0.4], [0.7, 0.7, -0.5], [0.5, 0.55, -0.72], [0.4, 0.4, -0.78]);
      K.tube(cold, 0.03, M.metal('#9fd0ee'), { p: g, sharp: true, seg: 200 });
      for (var q = 0; q < 12; q++) K.box(0.012, 0.56, 0.12, M.metal('#dfe7ee'), [-0.4 + q * 0.082, 2.62, -0.34], { p: g, cast: false, r: 0 });
      stream(K, S, hot, { c: '#ff3b1f', size: 0.17, n: 70, sharp: true, p: g, x: true, top: true, when: live, sp: function () { return S.k * S.v * 0.45; } });
      stream(K, S, cold, { c: '#1486ff', size: 0.17, n: 42, sharp: true, p: g, x: true, top: true, when: live, sp: function () { return S.k * S.v * 0.45; } });
      /* heat leaving the back, cold air sinking inside */
      K.wind([0, 0.9, -1.74], [0, 1, 0], function () { return run() * 1.1; }, { n: 26, spread: 0.6, len: 2.2, color: '#ff6a3a', fan: 0 });
      K.wind([0, 2.05, -0.95], [0, -1, 0.05], run, { n: 40, spread: 0.6, len: 1.7, color: '#2b8fff', fan: 0 });
      var fog = K.particles(30, '#d9f0ff', 0.4, function (i, v) { if (open() < 0.4 || i >= 30 * run()) return false; var u = frac(S.t * 0.22 + rnd(i)); v.set((rnd(i + 2) - 0.5) * 1.3, 1.6 - u * 1.5, -0.2 + u * 0.9 + rnd(i + 4) * 0.2); }, { o: 0.32 });
      var dv = 0, open = function () { return dv; }, ds = smooth(S, function () { return S.step === 4 ? 1 : 0; });
      K.on(function () { dv = ds(); low.rotation.y = -1.95 * dv; var on = dv > 0.1 && live(S); lampM.emissiveIntensity = on ? 1.6 : 0; gl.material.opacity = on ? 0.45 * dv : 0; });
      amps(K, S, [[0.75, 0.3, -1.05 + 0.3], [0.32, 0.3, -0.78]], { p: g });
      liveMains(K, S, [1.4, 0.62, -2.23], [[1.35, 0.15, -2.0], [1.0, 0.1, -1.95], [0.75, 0.38, -1.75]]);
      K.label('压缩机|Compressor', [0.32, 0.4, -1.5], { xray: true }); K.label('冷凝管（热）|Condenser (hot)', [0.62, 1.7, -1.7], { xray: true }); K.label('蒸发器（冷）|Evaporator (cold)', [0.1, 2.85, -1.2], { xray: true });
      K.label('冷藏室|Fridge shelves', [0.2, 1.62, -0.4], { from: 4 }); K.label('冷冻室|Freezer', [0.1, 2.95, -0.2], { to: 0 });
    }
  });

  /* ============================== 2. chest freezer ============================== */
  item({
    id: 'freezer', room: 'food', e: '❄️', n: '冷冻柜|Chest freezer',
    what: '一个从上面打开的大冰柜，把食物冻到约 -18°C，可以保存好几个月。|A big cold chest that opens at the top. It freezes food to about -18°C so it keeps for months.',
    how: '压缩机推动制冷剂在柜壁里的管子中循环，管子绕着内胆一圈一圈，把里面的热带走。厚厚的泡沫夹层挡住外面的热。冷空气比热空气重，所以就算打开上面的盖子，大部分冷气仍然留在柜子里。|A compressor pushes refrigerant through pipes wrapped round and round the inner box, carrying heat out. A thick layer of foam keeps outside heat away. Cold air is heavier than warm air, so even with the lid open most of the cold stays in the chest.',
    nums: [['冷冻温度|Temperature', '约 -18°C|about -18°C'], ['运行功率|Running power', '约 80–150 W|about 80–150 W'], ['泡沫厚度|Foam thickness', '约 5–8 cm|about 5–8 cm'], ['停电后保冷|Stays cold unplugged', '约 1–2 天（不开盖）|about 1–2 days (lid shut)']],
    year: 1925, place: ['美国格洛斯特|Gloucester, USA', 42.61, -70.66],
    hist: '1925 年前后，克拉伦斯·伯宰（Clarence Birdseye）在格洛斯特发展快速冷冻法，让冷冻食品开始普及。|Around 1925 Clarence Birdseye developed quick-freezing in Gloucester, which helped frozen food become common.',
    facts: ['冻得越快，冰晶越小，食物解冻后口感越好。|The faster food freezes, the smaller the ice crystals and the better it tastes after thawing.', '冷冻让细菌"睡着"，但没有杀死它们，所以解冻后要尽快煮。|Freezing puts germs to sleep but does not kill them, so cook food soon after thawing.'],
    safety: '孩子绝不能爬进冷冻柜，盖子关上会缺氧。湿手别碰冰冻的金属，皮肤会粘住。|Children must never climb into a freezer: with the lid shut there is no fresh air. Do not touch frozen metal with wet hands, as skin can stick.',
    quiz: [
      ['为什么盖子开在上面比较省电？|Why does a lid on top save energy?', ['冷空气重，留在下面|Cold air is heavy and stays down', '比较好看|It looks nicer', '光线比较好|The light is better'], 0, '冷气不会像开冰箱门那样流出来。|The cold does not pour out as it does from an upright door.'],
      ['泡沫夹层有什么用？|What is the foam layer for?', ['让柜子更重|To add weight', '挡住外面的热|To keep outside heat out', '装水|To hold water'], 1, '泡沫里的小气泡传热很慢。|Tiny gas bubbles in the foam pass heat very slowly.'],
      ['冷冻能杀死所有细菌吗？|Does freezing kill all germs?', ['能|Yes', '只杀死一只|Only one', '不能，只是让它们停下来|No, it only stops them'], 2, '解冻后细菌会再活动。|They wake up again when the food thaws.']
    ],
    wiki: ['Refrigerator', '冰柜'], media: 'chest freezer',
    ctrl: { n: '冷冻温度|Freezer setting', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '-6°C', '-12°C', '-18°C', '-24°C'] },
    out: function (v) { return [['柜内温度|Inside', ['27°C', '-6°C', '-12°C', '-18°C', '-24°C'][v]], ['肉大约能放|Meat keeps', ['不到 1 天|under a day', '约 1 周|about a week', '约 1 个月|about a month', '约 4–12 个月|about 4–12 months', '更久|even longer'][v]], ['每天用电|Energy per day', ['0', '约 0.4 度|about 0.4 kWh', '约 0.6 度|about 0.6 kWh', '约 0.8 度|about 0.8 kWh', '约 1.1 度|about 1.1 kWh'][v]]]; },
    chain: ['电能|Electricity', '压缩|Squeezing', '吸走热|Heat removed', '结冰|Freezing'],
    view: { cam: [1.9, 6.0, 4.2], at: [0, 1.25, -0.8] },
    steps: [
      { c: '插头把电送到柜子角落里的机器室。|The plug feeds the machine corner of the chest.', chain: 0, cam: [3.4, 2.6, 5.6], at: [0.1, 0.95, -0.8] },
      { c: '马达带动压缩机，把制冷剂气体压得又热又紧。|The motor drives the compressor, squeezing the refrigerant gas hot and tight.', chain: 1, xray: true, cam: [2.9, 1.3, 2.0], at: [0.75, 0.55, -0.8] },
      { c: '变冷的制冷剂（蓝色）绕着柜壁一圈一圈流动，把里面的热吸走。|Cold refrigerant (blue) runs round and round inside the walls and soaks up the heat.', chain: 2, xray: true, cam: [3.2, 3.2, 4.0], at: [0, 0.8, -0.8] },
      { c: '厚泡沫（黄色）挡住热；食物里的水慢慢结成冰，表面起霜。|Thick foam (yellow) blocks heat. Water in the food turns to ice, and frost forms.', chain: 3, xray: true, cam: [0.8, 3.9, 3.4], at: [-0.1, 0.8, -0.8] },
      { c: '打开盖子，冷雾留在下面不会跑光，因为冷空气比较重。|Open the lid and the cold mist stays low, because cold air is heavier.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * (S.v ? 0.3 + S.v * 0.12 : 0); },
    build: function (K, S) {
      var M = K.m, W = 2.5, D = 1.25, Hh = 1.4, cs0 = skin(K, '#f2f5f7'), lin = M.metal('#e8eef2', { roughness: 0.5, metalness: 0.4 });
      K.room('room', { wall: -2.3, paint: '#dcebf2', floor: '#b9b2a4' });
      var g = K.group([0, 0.12, -0.85]);
      /* outer skin and inner liner */
      cab(K, W, Hh, D, 0.04, cs0, g, { top: false }); K.box(W, Hh, 0.04, cs0, [0, Hh / 2, D / 2 - 0.02], { p: g, shell: true });
      var iw = W - 0.34, id = D - 0.3, ih = Hh - 0.16, foam = M.matte('#f3d98a');
      [[-1, 0], [1, 0]].forEach(function (s) { K.box(0.025, ih, id, lin, [s[0] * iw / 2, 0.16 + ih / 2, 0], { p: g, shell: true }); });
      [-1, 1].forEach(function (s) { K.box(iw, ih, 0.025, lin, [0, 0.16 + ih / 2, s * id / 2], { p: g, shell: true }); });
      K.box(iw, 0.03, id, lin, [0, 0.17, 0], { p: g, shell: true });
      /* rim */
      [-1, 1].forEach(function (s) { K.box(W, 0.05, 0.16, M.plastic('#c9d3da'), [0, Hh, s * (D / 2 - 0.08)], { p: g, shell: true }); K.box(0.18, 0.05, D - 0.3, M.plastic('#c9d3da'), [s * (W / 2 - 0.09), Hh, 0], { p: g, shell: true }); });
      /* foam shown in x-ray as a thin cut slab at the left end and bottom */
      var fo = K.group(null, { p: g }), fm = new T.MeshStandardMaterial({ color: '#f2cf6a', transparent: true, opacity: 0.55, roughness: 1 });
      K.box(0.1, ih, id, fm, [-W / 2 + 0.1, 0.16 + ih / 2, 0], { p: fo }); K.box(iw, 0.09, id, fm, [0, 0.1, 0], { p: fo }); K.onlyXray(fo);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { K.cyl(0.07, 0.07, 0.08, M.black(), [s[0] * 1.05, -0.08, s[1] * 0.45], { p: g }); });
      /* front: control strip, grille, handle */
      K.box(0.62, 0.42, 0.03, M.plastic('#39424e'), [0.86, 0.26, D / 2 + 0.005], { p: g, shell: true });
      for (var s = 0; s < 6; s++) K.box(0.5, 0.022, 0.02, M.black(), [0.86, 0.12 + s * 0.05, D / 2 + 0.024], { p: g, shell: true });
      K.screen(0.4, 0.17, function (c, w, h) { c.fillStyle = '#0d1a26'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe6ff'; c.font = '700 150px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['OFF', '-6°', '-12°', '-18°', '-24°'][S.v], w / 2, h / 2 + 6); }, [0.86, 0.66, D / 2 + 0.012], { p: g });
      var lid = K.group([0, Hh + 0.04, -D / 2], { p: g });
      K.box(W, 0.14, D, cs0, [0, 0.08, D / 2], { p: lid, shell: true, r: 0.05 }); K.box(W - 0.25, 0.05, D - 0.25, M.plastic('#dfe8ed'), [0, 0, D / 2], { p: lid, shell: true });
      K.box(0.6, 0.07, 0.09, M.chrome(), [0, 0.06, D + 0.04], { p: lid });
      /* food */ var fd = K.group([0, 0.3, 0], { p: g });
      var frostable = [];
      function fz(color) { var m = M.plastic(color, { own: true }); frostable.push([m, new T.Color(color)]); return m; }
      function tub(x, z, y, c, lidc) { K.cyl(0.19, 0.16, 0.26, fz(c), [x, y + 0.13, z], { p: fd }); K.cyl(0.2, 0.2, 0.04, M.plastic(lidc), [x, y + 0.28, z], { p: fd }); }
      K.box(0.62, 0.3, 0.5, fz('#5aa84f'), [-0.72, 0.42, -0.1], { p: fd, r: 0.09 }); K.text('豌豆', 0.4, 0.2, [-0.72, 0.575, -0.1], { p: fd, rx: -PI / 2, color: '#fff' });
      K.box(0.62, 0.5, 0.5, fz('#e8a13c'), [-0.05, 0.45, -0.16], { p: fd, r: 0.05 }); K.box(0.6, 0.32, 0.5, fz('#6b8fd6'), [0.62, 0.36, -0.14], { p: fd, r: 0.05 });
      tub(0.45, 0.02, 0.55, '#f0a6c0', '#fff'); tub(0.85, -0.05, 0.55, '#8b5a3c', '#f6e6c8'); tub(-0.78, 0.0, 0.58, '#f7e7a9', '#e2574c');
      /* fish on top */
      var fish = K.group([-0.12, 0.76, -0.1], { p: fd, ry: 0.5 }), fsm = fz('#8fa9bb'); K.ball(0.17, fsm, null, { p: fish, s: [1.9, 0.4, 0.8] }); K.extrude([[0, 0], [0.18, 0.13], [0.14, 0], [0.18, -0.13]], 0.03, fsm, [0.28, 0, 0], { p: fish, rx: -PI / 2 }); K.ball(0.02, M.black(), [-0.23, 0.05, 0.06], { p: fish });
      /* ice pops */
      [0, 1, 2].forEach(function (i) { var ip = K.group([-0.35 + i * 0.2, 0.45, 0.3], { p: fd, rx: -0.5 }); K.box(0.14, 0.32, 0.07, fz(['#ff5c5c', '#ffd34d', '#5ccf6d'][i]), [0, 0.18, 0], { p: ip, r: 0.05 }); K.box(0.04, 0.16, 0.02, M.wood('#d8b27a'), [0, 0.4, 0], { p: ip }); });
      /* machine corner + pipes */
      function run() { return S.k * S.v / 4; }
      hideX(K, S, K.box(0.5, 0.46, id, M.plastic('#dfe8ed'), [0.86, 0.38, 0], { p: g }));
      compressor(K, S, g, [0.86, 0.36, 0.02], 0.22, run);
      var loop = [[0.86, 0.6, 0.02], [1.16, 0.62, 0.02]], x0 = iw / 2 + 0.06, z0 = id / 2 + 0.06;
      for (var t = 0; t < 5; t++) { var y = 1.25 - t * 0.17; loop.push([x0, y, z0], [-x0, y, z0], [-x0, y, -z0], [x0, y, -z0]); }
      loop.push([x0, 0.5, 0], [1.0, 0.45, 0.02]);
      K.tube(loop, 0.024, M.copper(), { p: g, sharp: true, seg: 360, shell: false });
      stream(K, S, loop, { c: '#1486ff', size: 0.17, n: 130, sharp: true, p: g, x: true, top: true, when: live, sp: function () { return S.k * S.v * 0.6; } });
      var hot = [[0.86, 0.6, 0.02], [0.86, 0.75, 0.56], [0.5, 0.75, 0.585], [0.5, 0.25, 0.585], [0.25, 0.25, 0.585], [0.25, 0.75, 0.585], [0, 0.75, 0.585], [0, 0.25, 0.585], [-0.25, 0.25, 0.585], [-0.25, 0.75, 0.585]];
      stream(K, S, hot, { c: '#ff3b1f', size: 0.15, n: 30, sharp: true, p: g, x: true, top: true, when: live, sp: function () { return S.k * S.v * 0.45; } });
      K.tube(hot, 0.018, M.iron(), { p: g, sharp: true });
      K.wind([0.86, 0.35, -0.2], [0, 0, 1], function () { return run() * 0.9; }, { n: 14, spread: 0.2, len: 1.0, color: '#ff7a45' });
      /* frost and cold mist */
      var frost = K.particles(260, '#ffffff', 0.075, function (i, v) {
        if (i >= 260 * run()) return false; var f = i % 4, a = rnd(i) * 2 - 1, h = 0.2 + Math.pow(rnd(i + 9), 0.8) * 1.1;
        if (f === 0) v.set(a * iw / 2, h, -id / 2 + 0.03); else if (f === 1) v.set(-iw / 2 + 0.03, h, a * id / 2); else if (f === 2) v.set(iw / 2 - 0.03, h, a * id / 2); else v.set(a * iw / 2 * 0.9, 0.9 + rnd(i + 3) * 0.2, (rnd(i + 5) - 0.6) * id * 0.7);
      }, { p: g, o: 0.95 });
      K.particles(46, '#e6f5ff', 0.5, function (i, v) { if (i >= 46 * run()) return false; v.set((rnd(i) * 2 - 1) * 1.0 + Math.sin(S.t * 0.5 + i) * 0.1, 0.85 + rnd(i + 2) * 0.45 + Math.sin(S.t * 0.7 + i * 2) * 0.05, (rnd(i + 4) * 2 - 1) * 0.42); }, { p: g, o: 0.17 });
      var ls = smooth(S, function () { return S.step === 4 ? 1 : 0; }), wh = new T.Color('#eef7ff');
      K.on(function () { lid.rotation.x = -1.35 * ls(); var f = run() * 0.22; frostable.forEach(function (q) { q[0].color.copy(q[1]).lerp(wh, f); }); });
      amps(K, S, [[1.15, 0.3, -0.62], [0.86, 0.3, -0.2]], { p: g });
      liveMains(K, S, [1.55, 0.75, -2.23], [[1.55, 0.3, -2.05], [1.35, 0.2, -1.75], [1.15, 0.42, -1.47]]);
      K.label('压缩机|Compressor', [0.86, 0.75, -0.7], { xray: true }); K.label('绕着柜壁的冷管|Cold pipes in the wall', [-0.9, 1.35, -0.2], { xray: true }); K.label('保温泡沫|Foam insulation', [-1.15, 0.5, -0.6], { xray: true });
      K.label('冷雾|Cold mist', [1.0, 1.75, -0.1], { from: 4 });
    }
  });

  /* ============================== 3. water dispenser ============================== */
  item({
    id: 'water-dispenser', room: 'food', e: '🚰', n: '饮水机|Water dispenser',
    what: '随时提供冷水、常温水和热水的机器，上面通常倒放一大桶水。|A machine that gives cold, room-temperature or hot water at any time, usually from a big bottle turned upside down on top.',
    how: '桶里的水靠重力流下来，分成几路：一路进热水罐，电热管把水加热到约 90°C；一路进冷水罐，外面缠着制冷管，把水冷到约 8°C。罐上的温控器够热或够冷就断电。你按下水龙头，水就流出来，空气同时"咕噜"钻进桶里补上空位。|Water runs down from the bottle by gravity and splits. One branch fills the hot tank, where an electric element heats it to about 90°C. Another fills the cold tank, wrapped in refrigerant pipe, which cools it to about 8°C. Thermostats switch off when the water is hot or cold enough. When you press a tap, water flows out and air glugs up into the bottle to take its place.',
    nums: [['加热功率|Heating power', '约 400–600 W|about 400–600 W'], ['制冷功率|Cooling power', '约 70–120 W|about 70–120 W'], ['热水|Hot water', '约 85–95°C|about 85–95°C'], ['冷水|Cold water', '约 6–12°C|about 6–12°C']],
    year: 1906, place: ['美国伯克利|Berkeley, USA', 37.87, -122.27],
    hist: '1906 年，卢瑟·霍斯（Luther Haws）在伯克利做出早期的卫生饮水喷泉，后来饮水设备慢慢加入制冷和加热。|In 1906 Luther Haws in Berkeley made an early sanitary drinking fountain. Cooling and heating were added to drinking-water machines later.',
    facts: ['桶里"咕噜"的泡泡是空气进去换水。|The glugging bubbles are air going in to swap places with the water.', '热水龙头多数有儿童锁，要先推再按。|Most hot taps have a child lock: you push first, then press.'],
    safety: '热水接近 90°C，会马上烫伤，孩子要请大人帮忙；水桶和龙头要定期清洗。|The hot water is close to 90°C and scalds at once, so children should ask an adult. Clean the machine and taps regularly.',
    quiz: [
      ['水为什么会自己流下来？|Why does water run down by itself?', ['重力拉它|Gravity pulls it', '风吹它|Wind blows it', '灯照它|Light shines on it'], 0, '水桶在高处，水往低处流。|The bottle is up high and water flows down.'],
      ['热水罐里是什么在发热？|What makes heat in the hot tank?', ['冰块|Ice', '电热管|An electric element', '磁铁|A magnet'], 1, '电流通过电热管，电能变成热。|Current in the element turns electricity into heat.'],
      ['桶里的泡泡是什么？|What are the bubbles in the bottle?', ['肥皂|Soap', '糖|Sugar', '空气|Air'], 2, '空气进去补上水流走后的空位。|Air fills the space the water leaves.']
    ],
    wiki: ['Water dispenser', '飲水機'], media: 'water dispenser cooler bottle',
    ctrl: { n: '选择水温|Choose the water', min: 0, max: 3, step: 1, val: 3, names: ['关|Closed', '冰水|Cold', '常温|Room', '热水|Hot'] },
    out: function (v) { return [['出水温度|Water', ['—', '约 8°C|about 8°C', '约 27°C|about 27°C', '约 90°C|about 90°C'][v]], ['工作的部分|Working part', ['无|none', '压缩机|compressor', '只有重力|gravity only', '电热管|heating element'][v]], ['功率|Power', ['0 W', '约 90 W|about 90 W', '0 W', '约 500 W|about 500 W'][v]]]; },
    chain: ['电能|Electricity', '加热 / 制冷|Heat / cool', '水流|Water flow', '一杯水|A cup of water'],
    view: { cam: [2.6, 2.7, 5.9], at: [0, 1.8, -0.6] },
    steps: [
      { c: '电从插座进入机器，水从倒放的水桶往下流。|Power comes from the socket, and water runs down from the upturned bottle.', chain: 0 },
      { c: '右边热水罐里，电热管通电发红，把水加热。|In the hot tank on the right, the element glows and heats the water.', chain: 1, xray: true, cam: [2.4, 2.0, 2.6], at: [0.15, 1.15, -0.9] },
      { c: '左边冷水罐外面绕着冰冷的制冷管，下面的压缩机推动制冷剂循环。|The cold tank on the left is wrapped in icy pipe. The compressor below keeps the refrigerant moving.', chain: 1, xray: true, cam: [-2.4, 2.0, 3.0], at: [0, 1.1, -0.9] },
      { c: '按下水龙头，阀门打开；空气钻进水桶，咕噜咕噜。|Press the tap and a valve opens. Air glugs up into the bottle.', chain: 2, cam: [1.6, 3.6, 4.6], at: [0, 2.4, -0.6] },
      { c: '杯子接满了！蓝色是冰水，红色是热水，热水会冒蒸汽。|The cup fills up! Blue is cold and red is hot. Hot water steams.', chain: 3 }
    ],
    sound: 'water', loud: function (S) { return S.step >= 3 && S.v ? 0.7 * S.k : 0.05; },
    build: function (K, S) {
      var M = K.m, sk = M.gloss('#f4f6f8'), dk = M.plastic('#5a6675');
      K.room('room', { wall: -2.0, paint: '#e3eef0', floor: '#c7a47a' });
      var g = K.group([0, 0, -0.8]);
      K.box(1.15, 2.45, 0.55, sk, [0, 1.3, -0.28], { p: g, shell: true, r: 0.06 });
      K.box(1.15, 1.2, 0.62, sk, [0, 0.68, 0.24], { p: g, shell: true, r: 0.06 }); K.box(1.15, 0.52, 0.62, sk, [0, 2.26, 0.24], { p: g, shell: true, r: 0.06 });
      K.box(1.02, 0.78, 0.03, dk, [0, 1.65, 0.015], { p: g, shell: true });
      K.box(0.95, 0.95, 0.03, M.plastic('#dfe7ec'), [0, 0.66, 0.56], { p: g, shell: true }); K.box(0.05, 0.3, 0.05, M.chrome(), [0.38, 0.85, 0.6], { p: g });
      K.box(0.9, 0.05, 0.42, M.chrome(), [0, 1.3, 0.27], { p: g }); for (var s = 0; s < 7; s++) K.box(0.8, 0.02, 0.02, M.black(), [0, 1.33, 0.12 + s * 0.05], { p: g });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { K.cyl(0.06, 0.06, 0.1, M.black(), [q[0] * 0.48, 0.05, q[1] * 0.4 + (q[1] > 0 ? 0 : -0.05)], { p: g }); });
      var cols = ['#2b7de0', '#f0f2f4', '#e03a30'], taps = [-0.33, 0, 0.33], lev = [];
      taps.forEach(function (x, i) {
        K.cyl(0.05, 0.05, 0.18, M.white(), [x, 1.96, 0.38], { p: g }); K.cyl(0.035, 0.04, 0.08, M.chrome(), [x, 1.86, 0.38], { p: g });
        lev.push(K.box(0.17, 0.09, 0.2, M.gloss(cols[i]), [x, 2.12, 0.6], { p: g, r: 0.03 }));
      });
      var le = [K.led([-0.33, 2.36, 0.57], '#2b9bff', 0.03, { p: g }), K.led([0, 2.36, 0.57], '#35d07f', 0.03, { p: g }), K.led([0.33, 2.36, 0.57], '#ff3b30', 0.03, { p: g })];
      /* bottle */
      var bl = M.glass('#7fc4f2', 0.34);
      K.cyl(0.4, 0.46, 0.12, M.white(), [0, 2.58, 0], { p: g });
      var prof = [[0.14, 0], [0.16, 0.12], [0.3, 0.24], [0.46, 0.34], [0.47, 0.6], [0.445, 0.64], [0.47, 0.68], [0.47, 0.92], [0.445, 0.96], [0.47, 1.0], [0.47, 1.2], [0.4, 1.3], [0.01, 1.3]];
      K.lathe(prof, bl, [0, 2.5, 0], { p: g });
      var bw = K.liquid([0, 2.84, 0], 0.44, 0.9, '#6fc0f5', { p: g }); K.lathe([[0.13, 0], [0.15, 0.12], [0.28, 0.24], [0.44, 0.34]], M.water(0.5), [0, 2.5, 0], { p: g });
      /* tanks inside */
      var hot = K.group([0.27, 1.02, -0.05], { p: g }), cold = K.group([-0.28, 1.62, -0.25], { p: g }), gm = M.glass('#dfe9ef', 0.35);
      K.cyl(0.23, 0.23, 0.62, gm, null, { p: hot, open: true }); K.torus(0.23, 0.02, M.steel(), [0, 0.31, 0], { p: hot, rx: PI / 2 }); K.torus(0.23, 0.02, M.steel(), [0, -0.31, 0], { p: hot, rx: PI / 2 });
      var hw = K.liquid([0, -0.3, 0], 0.21, 0.6, '#ff8a5c', { p: hot }), el = K.coil([0, -0.06, 0], 0.12, 0.36, 5, 0.022, K.m.glow('#ff5a1f', 0), { p: hot }); el.material.metalness = 0.6;
      K.bubbles([0, -0.28, 0], 0.17, 0.52, function () { return S.v === 3 ? S.k * 0.7 : 0; }, { p: hot, n: 30, size: 0.06 });
      K.cyl(0.22, 0.22, 0.6, gm, null, { p: cold, open: true }); var cw = K.liquid([0, -0.29, 0], 0.2, 0.6, '#58b4ff', { p: cold });
      K.coil([0, 0, 0], 0.255, 0.48, 7, 0.02, M.copper(), { p: cold });
      function cr() { return S.v === 1 ? S.k : S.k * 0.35; }
      compressor(K, S, g, [-0.25, 0.42, -0.1], 0.23, function () { return S.v ? cr() : 0; });
      stream(K, S, [[-0.25, 0.65, -0.1], [-0.52, 0.9, -0.25], [-0.54, 1.4, -0.25], [-0.28, 1.42, 0.02], [-0.02, 1.5, -0.25], [-0.28, 1.6, -0.52], [-0.54, 1.68, -0.25], [-0.28, 1.78, 0.02], [-0.02, 1.86, -0.25], [-0.4, 1.0, -0.4], [-0.25, 0.65, -0.1]], { c: '#1486ff', size: 0.13, n: 36, p: g, x: true, top: true, when: live, sp: function () { return cr() * 1.2; } });
      /* water pipes */
      var pm = M.glass('#bfe4ff', 0.5), pt = [[[0, 2.5, -0.02], [-0.28, 2.2, -0.2], [-0.28, 1.9, -0.25]], [[0, 2.5, -0.02], [0.27, 2.2, -0.2], [0.27, 1.6, -0.15], [0.27, 1.3, -0.05]]];
      pt.forEach(function (q) { K.tube(q, 0.035, pm, { p: g }); });
      function flowing() { return S.step >= 3 && S.v > 0; }
      var outP = [[[-0.28, 1.95, -0.2], [-0.33, 2.12, 0.1], [-0.33, 2.05, 0.38], [-0.33, 1.9, 0.38]], [[0, 2.5, 0], [0, 2.15, 0.2], [0, 2.0, 0.38], [0, 1.9, 0.38]], [[0.27, 1.32, 0], [0.42, 1.7, 0.02], [0.33, 2.1, 0.15], [0.33, 2.0, 0.38], [0.33, 1.9, 0.38]]];
      outP.forEach(function (q, i) { K.tube(q, 0.03, pm, { p: g }); stream(K, S, q, { c: ['#3aa0ff', '#66c4ff', '#ff6a3a'][i], size: 0.12, n: 14, tex: 'drop', p: g, x: true, top: true, when: function () { return flowing() && S.v === i + 1; }, sp: function () { return 1.2; } }); });
      pt.forEach(function (q, i) { stream(K, S, q, { c: '#66c4ff', size: 0.1, n: 10, tex: 'drop', p: g, x: true, top: true, when: function () { return flowing() || S.step === 0; }, sp: function () { return 0.9; } }); });
      /* cup */
      var cup = K.group([0.33, 1.345, 0.38], { p: g }); K.lathe([[0.01, 0], [0.1, 0], [0.13, 0.32], [0.12, 0.32], [0.093, 0.02], [0.01, 0.02]], M.glass('#e4f4fb', 0.45), null, { p: cup });
      var cl = K.liquid([0, 0.02, 0], 0.107, 0.3, '#8fd0f7', { p: cup }), ph = 0, colr = [new T.Color('#8fd0f7'), new T.Color('#4aa8ff'), new T.Color('#8fd0f7'), new T.Color('#f2a07a')];
      [0, 1, 2].forEach(function (i) { pour(K, S, taps[i], 1.83, 1.4, 0.38, 0.028, ['#4aa8ff', '#8fd0f7', '#f2a98a'][i], function () { return flowing() && S.v === i + 1 && frac(ph) < 0.8 ? S.k : 0; }, { p: g }); });
      K.steam([0.33, 1.68, -0.42], function () { return flowing() && S.v === 3 ? S.k * 0.8 : 0; }, { h: 0.9, r: 0.12, n: 26, size: 0.24 });
      K.steam([0, 0, 0], function () { return 0; }, { n: 1 });
      K.bubbles([0, 2.66, 0], 0.2, 0.85, function () { return flowing() && frac(ph) < 0.8 ? 0.6 : 0; }, { p: g, n: 26, size: 0.17 });
      K.on(function () {
        if (flowing()) ph += S.dt / 6; var u = frac(ph);
        cl.set(flowing() || S.step > 2 ? Math.min(0.26, u * 0.34) + 0.01 : 0.005, 0.004, S.t); cl.mat.color.copy(colr[S.v]);
        cup.position.x += ((S.v ? taps[S.v - 1] : 0.33) - cup.position.x) * Math.min(1, S.dt * 6);
        bw.set(0.62 - 0.06 * u, flowing() ? 0.02 : 0.002, S.t); hw.set(0.55, S.v === 3 ? 0.012 : 0, S.t); cw.set(0.54, 0, S.t);
        K.heat(el, S.v === 3 ? S.k : 0);
        lev.forEach(function (b, i) { b.position.z = 0.6 - (flowing() && S.v === i + 1 ? 0.05 : 0); b.rotation.x = flowing() && S.v === i + 1 ? 0.25 : 0; le[i].set(S.on && S.v === i + 1); });
      });
      amps(K, S, [[0.35, 0.25, -0.5], [0.45, 0.6, -0.3], [0.27, 0.72, -0.05], [0.27, 0.85, -0.05]], { p: g, when: function () { return S.on && S.v === 3; } });
      amps(K, S, [[0.35, 0.25, -0.5], [-0.1, 0.3, -0.4], [-0.25, 0.4, -0.1]], { p: g, when: function () { return S.on && S.v === 1; } });
      liveMains(K, S, [1.25, 0.72, -1.93], [[1.25, 0.25, -1.75], [0.85, 0.12, -1.6], [0.45, 0.25, -1.37]]);
      K.label('热水罐|Hot tank', [0.3, 1.35, -0.7], { xray: true }); K.label('冷水罐|Cold tank', [-0.35, 1.95, -0.9], { xray: true }); K.label('压缩机|Compressor', [-0.25, 0.6, -0.8], { xray: true }); K.label('水桶|Bottle', [0.3, 3.3, -0.6]);
    }
  });

  /* ============================== 4. ice maker ============================== */
  item({
    id: 'ice-maker', room: 'food', e: '🧊', n: '制冰机|Ice maker',
    what: '放在台面上的小机器，加水后几分钟就能做出一批冰块。|A small counter-top machine that turns water into a batch of ice in minutes.',
    how: '压缩机让制冷剂循环，把一排金属小手指冷到 0°C 以下。手指泡在水盘里，水就从手指表面开始一层一层结冰。冰够厚后，水盘翻开，热的制冷剂反向流过手指，冰的内侧稍微融化，冰块"噗通"掉进篮子。感应器看到篮子满了就停机。|A compressor cools a row of metal fingers well below 0°C. The fingers dip into a tray of water and ice grows on them layer by layer. When the ice is thick enough the tray swings away, hot refrigerant is sent through the fingers, the inner skin of ice melts and the pieces drop into the basket. A sensor stops the machine when the basket is full.',
    nums: [['功率|Power', '约 100–180 W|about 100–180 W'], ['一批时间|One batch', '约 6–13 分钟|about 6–13 min'], ['一批数量|Per batch', '约 9 粒|about 9 pieces'], ['一天产量|Per day', '约 10–12 公斤|about 10–12 kg']],
    year: 1851, place: ['美国阿巴拉契科拉|Apalachicola, USA', 29.73, -84.98],
    hist: '医生约翰·戈里（John Gorrie）为了给病人降温做了制冰机，1851 年取得美国专利。|Dr John Gorrie built an ice-making machine to cool his patients and received a US patent in 1851.',
    facts: ['子弹形冰块中间有个洞，那是金属手指留下的。|Bullet ice has a hole in the middle, left by the metal finger.', '水结成冰后体积大约增加 9%，所以冰会浮在水上。|Water grows by about 9% when it freezes, which is why ice floats.'],
    safety: '只加干净的饮用水，用完把水倒掉晾干，避免发霉。搬动后要直立静置一会儿再开机。|Use only clean drinking water, and empty and dry it after use so mould cannot grow. Let it stand upright for a while after moving it.',
    quiz: [
      ['冰从哪里开始长？|Where does the ice start to grow?', ['在冷的金属手指上|On the cold metal fingers', '在盖子上|On the lid', '在插头上|On the plug'], 0, '手指最冷，水先在那里结冰。|The fingers are the coldest place, so water freezes there first.'],
      ['冰怎么掉下来？|How does the ice come off?', ['用锤子敲|A hammer hits it', '手指短暂变热|The fingers warm up briefly', '用风吹|A fan blows it'], 1, '内侧一层冰融化，冰就滑下来。|A thin inner layer melts and the ice slides off.'],
      ['冰为什么会浮？|Why does ice float?', ['它是空的|It is empty', '它怕水|It fears water', '它比同样大小的水轻|It is lighter than the same size of water'], 2, '水结冰时体积变大。|Water expands as it freezes.']
    ],
    wiki: ['Icemaker', '製冰機'], media: 'ice maker countertop ice cubes',
    ctrl: { n: '冰块大小|Ice size', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '小|Small', '中|Medium', '大|Large'] },
    out: function (v) { return [['一批时间|Batch time', ['—', '约 6 分钟|about 6 min', '约 9 分钟|about 9 min', '约 13 分钟|about 13 min'][v]], ['冰的厚度|Ice wall', ['—', '约 4 毫米|about 4 mm', '约 7 毫米|about 7 mm', '约 10 毫米|about 10 mm'][v]], ['手指温度|Fingers', ['27°C', '约 -10°C|about -10°C', '约 -12°C|about -12°C', '约 -15°C|about -15°C'][v]]]; },
    chain: ['电能|Electricity', '压缩|Squeezing', '吸走热|Heat removed', '冰块|Ice'],
    view: { cam: [2.7, 3.2, 5.2], at: [0, 1.1, -0.7] },
    steps: [
      { c: '倒入饮用水，插上电源，按下开关。|Pour in drinking water, plug in and press the switch.', chain: 0 },
      { c: '压缩机把制冷剂压紧，冷凝器和风扇把热吹到外面。|The compressor squeezes the refrigerant. A condenser and fan blow the heat outside.', chain: 1, xray: true, cam: [3.4, 2.0, 2.6], at: [0.2, 0.85, -1.0] },
      { c: '冰冷的制冷剂流进金属手指，手指泡在水里，冰一层一层长厚。|Icy refrigerant flows into the metal fingers dipped in water, and ice grows layer by layer.', chain: 2, xray: true, cam: [1.4, 2.4, 2.6], at: [0, 1.35, -0.75] },
      { c: '水盘翻开，手指短暂变热，冰块松开掉下来。|The tray swings away, the fingers warm for a moment and the ice drops off.', chain: 3, cam: [1.3, 2.7, 2.9], at: [0, 1.2, -0.6] },
      { c: '篮子装满冰块！感应器会让机器自动停下。|The basket fills with ice! A sensor stops the machine by itself.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.v ? S.k * 0.45 : 0; },
    build: function (K, S) {
      var M = K.m, sk = M.gloss('#e9edf0'), W = 2.0;
      K.room('counter', { wall: -2.0, tile: '#e6f1f4' });
      var g = K.group([0, 0.06, -0.75]);
      /* body: back tower, low front, sides; clear lid */
      K.box(W, 1.85, 0.6, sk, [0, 0.93, -0.5], { p: g, shell: true, r: 0.08 });
      K.box(W, 0.32, 1.2, sk, [0, 0.16, 0.36], { p: g, shell: true, r: 0.06 }); K.box(W, 0.75, 0.09, M.gloss('#4d6b86'), [0, 0.5, 0.94], { p: g, shell: true, r: 0.03 });
      [-1, 1].forEach(function (s) { K.extrude([[-0.95, 0], [0.4, 0], [0.4, 1.55], [-0.35, 1.55], [-0.95, 0.85]], 0.08, sk, [s * (W / 2 - 0.04), 0.1, 0.02], { p: g, ry: PI / 2, shell: true }); });
      var lid = K.group([0, 1.68, -0.34], { p: g }); K.box(W - 0.2, 0.03, 0.72, M.glass('#d3ebf6', 0.25), [0, 0, 0.36], { p: lid }); K.box(W - 0.2, 0.03, 0.98, M.glass('#d3ebf6', 0.25), [0, -0.36, 1.02], { p: lid, rx: 0.86 });
      K.box(0.4, 0.05, 0.06, M.chrome(), [0, -0.68, 1.36], { p: lid });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { K.cyl(0.07, 0.07, 0.08, M.black(), [q[0] * 0.8, -0.03, q[1] * 0.6 + 0.1], { p: g }); });
      K.screen(0.8, 0.2, function (c, w, h) { c.fillStyle = '#101a24'; c.fillRect(0, 0, w, h); c.fillStyle = live(S) ? '#6fe0ff' : '#44576a'; c.font = '700 84px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['OFF', 'S', 'M', 'L'][S.v] + (live(S) ? ' ❄' : ''), w / 2, h / 2 + 4); }, [0, 0.58, 0.99], { p: g });
      /* cold fingers on a bar */
      K.box(1.5, 0.09, 0.34, M.metal('#b8d4e4'), [0, 1.48, 0.05], { p: g }); var fm = flame('#c9d8e2', 0); fm.metalness = 0.8; fm.roughness = 0.25;
      var ices = [], iceM = new T.MeshPhysicalMaterial({ color: '#d8f1ff', transparent: true, opacity: 0.72, roughness: 0.12, clearcoat: 1, depthWrite: false }), pr = [];
      for (var i = 0; i < 9; i++) {
        var x = -0.6 + (i % 5) * 0.3 + (i > 4 ? 0.15 : 0), z = i > 4 ? 0.14 : -0.04; pr.push([x, z]);
        K.cyl(0.035, 0.03, 0.34, fm, [x, 1.28, z], { p: g, seg: 14 });
        ices.push(K.lathe([[0.01, -0.5], [0.6, -0.42], [0.95, -0.15], [1, 0.45], [0.7, 0.5]], iceM, [x, 1.24, z], { p: g, seg: 18, cast: false }));
      }
      var tray = K.group([0, 1.2, -0.18], { p: g }); K.box(1.56, 0.03, 0.52, M.plastic('#e8eef2'), [0, -0.2, 0.24], { p: tray }); [0, 1].forEach(function (s) { K.box(1.56, 0.28, 0.03, M.glass('#e8f4fa', 0.5), [0, -0.07, s * 0.5], { p: tray }); }); [-1, 1].forEach(function (s) { K.box(0.03, 0.28, 0.5, M.plastic('#e8eef2'), [s * 0.78, -0.07, 0.25], { p: tray }); });
      var tw = K.box(1.5, 0.2, 0.46, M.water(0.5), [0, -0.09, 0.25], { p: tray });
      /* basket with ice */
      var bk = K.group([0, 0.35, 0.42], { p: g }), wm = M.chrome();
      [0, 0.22, 0.44].forEach(function (y) { [[-0.8, -0.38, 0.8, -0.38], [-0.8, 0.44, 0.8, 0.44], [-0.8, -0.38, -0.8, 0.44], [0.8, -0.38, 0.8, 0.44]].forEach(function (e) { K.rod([e[0], y, e[1]], [e[2], y, e[3]], 0.014, wm, { p: bk }); }); });
      for (var b = 0; b < 11; b++) { K.rod([-0.8 + b * 0.16, 0, 0.44], [-0.8 + b * 0.16, 0.44, 0.44], 0.009, wm, { p: bk, cast: false }); }
      var pile = [], im2 = new T.MeshPhysicalMaterial({ color: '#cfeaf9', transparent: true, opacity: 0.8, roughness: 0.1, clearcoat: 1 });
      for (var j = 0; j < 46; j++) { var lay = Math.floor(j / 16); var c = K.lathe([[0.02, -0.09], [0.06, -0.08], [0.085, -0.02], [0.088, 0.09], [0.04, 0.09], [0.035, 0]], im2, [-0.68 + (j % 8) * 0.19 + rnd(j) * 0.05, 0.1 + lay * 0.15 + rnd(j + 5) * 0.04, -0.24 + (Math.floor(j / 8) % 2) * 0.34 + rnd(j + 2) * 0.14], { p: bk, seg: 14, rx: rnd(j) * 3, rz: rnd(j + 1) * 3, cast: j < 16 }); pile.push(c); }
      /* cooling machinery */
      function run() { return live(S) ? S.k : 0; }
      compressor(K, S, g, [0.55, 0.42, -0.48], 0.24, run);
      var con = serp(-0.85, -0.25, 0.25, 0.95, 6, -0.72), cp = [[0.55, 0.66, -0.48], [0.1, 0.8, -0.7]].concat([[-0.25, 0.95, -0.72], [-0.85, 0.95, -0.72], [-0.85, 0.81, -0.72], [-0.25, 0.81, -0.72], [-0.25, 0.67, -0.72], [-0.85, 0.67, -0.72], [-0.85, 0.53, -0.72], [-0.25, 0.53, -0.72], [-0.25, 0.39, -0.72], [-0.85, 0.39, -0.72], [-0.9, 1.2, -0.6]]); con = null;
      K.tube(cp, 0.026, M.copper(), { p: g, sharp: true }); for (var f = 0; f < 10; f++) K.box(0.012, 0.72, 0.12, M.metal('#cfd6dc'), [-0.82 + f * 0.06, 0.67, -0.72], { p: g, r: 0, cast: false });
      var ce = [[-0.9, 1.2, -0.6], [-0.8, 1.53, -0.1], [-0.7, 1.55, 0.12], [0.7, 1.55, 0.12], [0.7, 1.55, -0.04], [-0.6, 1.55, -0.04], [-0.6, 1.62, -0.3], [0.75, 1.5, -0.45], [0.7, 0.6, -0.5]];
      K.tube(ce, 0.024, M.copper(), { p: g, sharp: true });
      var cyc = 0, T0 = 9;
      function hotGas() { return cyc > 0.68 && cyc < 0.86; }
      stream(K, S, cp, { c: '#ff3b1f', size: 0.15, n: 34, sharp: true, p: g, x: true, top: true, when: live, sp: function () { return S.k * 1.4; } });
      var cs = stream(K, S, ce, { c: '#1486ff', size: 0.16, n: 34, sharp: true, p: g, x: true, top: true, when: live, sp: function () { return S.k * 1.4; } });
      var fan = K.blades(5, 0.05, 0.24, 0.14, 0.6, M.plastic('#2a3340'), [-0.55, 0.62, -0.55], { p: g }), fmtr = K.cyl(0.07, 0.07, 0.14, M.iron(), [-0.55, 0.62, -0.46], { p: g, rx: PI / 2 });
      K.wind([-1.0, 0.72, -1.25], [-1, 0.05, 0], function () { return run() * 0.8; }, { n: 18, spread: 0.3, len: 0.9, color: '#ff7a45' });
      for (var v2 = 0; v2 < 7; v2++) K.box(0.02, 0.035, 0.4, M.black(), [-W / 2 - 0.005, 0.4 + v2 * 0.09, -0.5], { p: g, shell: true });
      var a = 0, ph = 0.12, red = new T.Color('#ff3b1f'), blue = new T.Color('#1486ff');
      K.on(function () {
        a += S.dt * run() * 14; fan.rotation.z = a; if (run() > 0) ph += S.dt / T0;
        cyc = frac(ph); if (S.step === 2) cyc = 0.05 + Math.min(0.55, S.f * 0.6); if (S.step === 3 && !S.xray) cyc = 0.62 + S.f * 0.36 - (S.f > 0.99 ? 0 : 0);
        var grow = clamp(cyc / 0.6), tilt = H.ease((cyc - 0.6) / 0.08) * (1 - H.ease((cyc - 0.93) / 0.06)), fall = clamp((cyc - 0.8) / 0.09), R = 0.05 + grow * (0.018 + S.v * 0.022);
        tray.rotation.x = -tilt * 1.25; tray.position.y = 1.2 - tilt * 0.12; tw.visible = tilt < 0.5;
        ices.forEach(function (m, i) { m.visible = S.on && S.v > 0 && grow > 0.05 && cyc < 0.9; var fl = clamp(fall * 1.25 - (i % 3) * 0.1); m.scale.set(R, 0.3, R); m.position.y = 1.24 - fl * fl * 0.55; m.position.z = pr[i][1] + fl * 0.25; m.rotation.x = fl * 1.4; });
        fm.emissive.copy(hotGas() ? red : blue); fm.emissiveIntensity = run() * (hotGas() ? 0.45 : 0.22); cs.material.color.copy(hotGas() ? red : blue);
        var full = S.step >= 4 ? 46 : S.step === 3 ? 26 : S.step * 6; pile.forEach(function (m, i) { m.visible = i < full; var q = 0.75 + S.v * 0.13; m.scale.set(q, q, q); });
      });
      K.steam([0, 1.15, -0.35], function () { return run() * 0.35; }, { h: 0.35, r: 0.6, n: 24, size: 0.4, color: '#dff2ff', o: 0.35 });
      amps(K, S, [[0.95, 0.25, -0.72], [0.55, 0.3, -0.6]], { p: g });
      liveMains(K, S, [1.45, 0.95, -1.93], [[1.45, 0.3, -1.75], [1.25, 0.1, -1.6], [0.95, 0.3, -1.5]]);
      K.label('冷手指|Cold fingers', [0.5, 1.62, -0.6], { from: 2, to: 3 }); K.label('压缩机|Compressor', [0.6, 0.65, -1.2], { xray: true }); K.label('冷凝器 + 风扇|Condenser + fan', [-0.6, 1.0, -1.4], { xray: true }); K.label('冰篮|Ice basket', [0, 0.62, 0.15], { from: 3 }); K.label('水盘|Water tray', [-0.6, 1.1, -0.3], { from: 2, to: 2 });
    }
  });

  /* ============================== 5. blender ============================== */
  item({
    id: 'blender', room: 'food', e: '🍓', n: '果汁搅拌机|Blender',
    what: '用高速旋转的刀片，把水果、牛奶和冰块打成细滑的饮料。|Fast spinning blades turn fruit, milk and ice into a smooth drink.',
    how: '底座里的马达高速旋转，通过接头带动杯底的刀片。液体被甩向杯壁再往上爬，中间形成漩涡，把上面的水果吸下来送到刀口。每秒几百次的切打让大块越来越小，最后变成果昔。|A motor in the base spins at high speed and turns the blades through a coupling. The liquid is flung to the wall and climbs, leaving a whirlpool in the middle that pulls fruit down onto the blades. Hundreds of cuts a second make the lumps smaller and smaller until you have a smoothie.',
    nums: [['功率|Power', '约 300–1200 W|about 300–1200 W'], ['转速|Speed', '约 10,000–25,000 转/分|about 10,000–25,000 rpm'], ['杯子容量|Jug size', '约 1–2 升|about 1–2 L'], ['打一杯|One drink', '约 30–60 秒|about 30–60 s']],
    year: 1922, place: ['美国拉辛|Racine, USA', 42.73, -87.78],
    hist: '1922 年，斯蒂芬·波普拉夫斯基（Stephen Poplawski）在拉辛把旋转刀片装到杯底，做出早期的饮料搅拌机。|In 1922 Stephen Poplawski in Racine put a spinning blade at the bottom of a cup, one of the early drink blenders.',
    facts: ['先放液体再放水果，刀片才不会空转。|Pour in the liquid first, so the blades do not spin in air.', '打得太久，果昔会变温，因为刀片的能量变成了热。|Blend for too long and the drink warms up, because the blade energy turns into heat.'],
    safety: '拔掉插头后才可以碰刀片；杯盖一定要盖紧；热汤不要装满，蒸汽会把盖子顶开。|Unplug before going near the blades and hold the lid on. Do not fill it with hot soup: steam can push the lid off.',
    quiz: [
      ['中间的漩涡有什么用？|What does the whirlpool do?', ['把水果带向刀片|Brings fruit to the blades', '让杯子变冷|Cools the jug', '洗杯子|Washes the jug'], 0, '上面的水果从中间被拉下来。|Fruit at the top is drawn down through the middle.'],
      ['马达在哪里？|Where is the motor?', ['在杯盖里|In the lid', '在底座里|In the base', '在插头里|In the plug'], 1, '马达在底座，用接头带动刀片。|It sits in the base and turns the blades through a coupling.'],
      ['为什么先放液体？|Why add liquid first?', ['比较甜|It is sweeter', '比较轻|It is lighter', '让刀片能带动食物转|So the blades can move the food'], 2, '液体带着水果流动。|The liquid carries the fruit round.']
    ],
    wiki: ['Blender', '攪拌機'], media: 'kitchen blender smoothie',
    ctrl: { n: '速度档位|Speed', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { var r = [0, 6000, 9000, 13000, 17000, 21000][v]; return [['刀片转速|Blade speed', r ? '约 ' + r + ' 转/分|about ' + r + ' rpm' : '0'], ['每秒转|Turns per second', '' + Math.round(r / 60)], ['口感|Texture', ['大块|whole lumps', '粗|chunky', '有颗粒|bits left', '细滑|smooth', '很细滑|very smooth', '像丝绸|silky'][v]]]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '高速旋转|Fast spin', '切碎混合|Cut and mix'],
    view: { cam: [2.6, 2.9, 5.2], at: [0, 1.5, -0.4] },
    steps: [
      { c: '水果和牛奶放进杯子，盖紧盖子。电从插座来到底座。|Fruit and milk go into the jug, lid on tight. Power runs from the socket to the base.', chain: 0 },
      { c: '转动旋钮，电流流过底座里马达的铜线圈，产生磁场，转子飞快旋转。|Turn the knob. Current flows through the copper coils in the base, makes a magnetic field and the rotor spins fast.', chain: 1, xray: true, cam: [1.9, 1.5, 2.6], at: [0, 0.6, -0.4] },
      { c: '接头把转动传给杯底的刀片，刀片每秒转几百圈。|A coupling passes the spin to the blades in the jug: hundreds of turns every second.', chain: 2, xray: true, cam: [1.5, 2.2, 2.7], at: [0, 1.1, -0.4] },
      { c: '液体被甩向杯壁，中间出现漩涡，把水果拉下来切碎。|The liquid is flung outwards. A whirlpool forms in the middle and pulls the fruit down to be cut.', chain: 3, cam: [1.7, 3.7, 3.1], at: [0, 1.75, -0.4] },
      { c: '颜色混匀了，一杯香滑的草莓香蕉奶昔做好了！|The colour is even now: a smooth strawberry and banana shake is ready!', chain: 3, d: 9 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: -2.0, tile: '#fdf0e2', top: '#c8c2b6' });
      var g = K.group([0, 0, -0.4]), red = M.gloss('#d8433b');
      function sq(w, y) { var a = []; for (var i = 0; i < 32; i++) { var t = i / 32 * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -0.25); a.push([c * q * w, y, s * q * w]); } return a; }
      loft(K, [sq(0.6, 0.08), sq(0.64, 0.12), sq(0.62, 0.45), sq(0.5, 0.86), sq(0.44, 0.93)], red, null, { p: g, shell: true });
      loft(K, [sq(0.62, 0.02), sq(0.655, 0.06), sq(0.655, 0.14)], M.black(), null, { p: g, shell: true });
      K.cyl(0.36, 0.42, 0.1, M.black(), [0, 0.96, 0], { p: g, shell: true });
      var kn = K.group([0, 0.42, 0.63], { p: g, rx: -0.12 }); K.cyl(0.2, 0.2, 0.03, M.chrome(), null, { p: kn, rx: PI / 2 }); var kk = knob(K, kn, [0, 0, 0.05], 0.15);
      for (var i = 0; i < 6; i++) { var an = -i * 0.8; K.ball(0.014, M.white(), [Math.sin(-an) * 0.26, 0.42 + Math.cos(an) * 0.24, 0.635 - Math.cos(an) * 0.03], { p: g }); }
      /* jug */
      var gl = M.glass('#dcf0f6', 0.22), J = K.group([0, 1.0, 0], { p: g });
      K.lathe([[0.01, 0.1], [0.33, 0.1], [0.36, 0.16], [0.5, 1.6], [0.52, 1.66], [0.49, 1.66], [0.47, 1.6], [0.34, 0.2]], gl, null, { p: J });
      K.lathe([[0.3, 0], [0.4, 0], [0.4, 0.14], [0.36, 0.2]], M.black(), null, { p: J, shell: true });
      K.tube([[0.44, 1.45, 0], [0.8, 1.42, 0], [0.86, 1.1, 0], [0.78, 0.5, 0], [0.4, 0.42, 0]], 0.055, M.black(), { p: J });
      K.cyl(0.53, 0.5, 0.12, M.black(), [0, 1.7, 0], { p: J }); K.cyl(0.18, 0.2, 0.12, M.glass('#ffffff', 0.5), [0, 1.8, 0], { p: J });
      for (var k = 0; k < 5; k++) K.box(0.12, 0.012, 0.01, M.white(), [-0.05, 0.4 + k * 0.23, 0.375 + k * 0.022], { p: J, cast: false, r: 0 });
      /* drive */
      var mo = K.motor([0, 0.47, 0], { p: g, r: 0.36, len: 0.42, axis: 'y' });
      var sh = K.group([0, 0, 0], { p: g }); K.cyl(0.04, 0.04, 0.5, M.chrome(), [0, 0.95, 0], { p: sh }); K.gear(0.13, 10, 0.07, M.black(), [0, 0.98, 0], { p: sh, rx: PI / 2 });
      for (i = 0; i < 4; i++) { var b = K.group([0, 1.2, 0], { p: sh, ry: i * PI / 2 }); K.extrude([[0, -0.05], [0.24, -0.02], [0.28, 0.02], [0, 0.05]], 0.02, M.chrome(), null, { p: b, rx: PI / 2, rz: i % 2 ? 0.45 : -0.25, bevel: 0.004 }); }
      K.cyl(0.05, 0.06, 0.08, M.chrome(), [0, 1.2, 0], { p: sh });
      /* drink */
      var pr = 0, sp = 0, ca = new T.Color('#fff4ea'), cb = new T.Color('#f0809a'), lm = new T.MeshPhysicalMaterial({ color: '#fff4ea', transparent: true, opacity: 0.72, roughness: 0.25, clearcoat: 1, side: T.DoubleSide }), lh = 1.02;
      var wall = K.lathe([[0.32, 0.12], [0.345, 0.2], [0.42, 1.0]], lm, null, { p: J, cast: false }); lm = wall.material; var wm = lm;
      var tm = new T.MeshPhysicalMaterial({ color: '#fff4ea', roughness: 0.25, clearcoat: 1 }), topS = surf(K, J, 0.425, tm, null, function (r, a) { return lh + sp * (-0.42 * Math.pow(1 - r, 1.6) + 0.12 * r * r) + 0.012 * Math.sin(a * 3 + S.t * 14) * (sp + 0.1) * r; });
      var cols = ['#d8263b', '#f7dc7a', '#d8263b', '#f4a52e'], cut = [];
      for (i = 0; i < 18; i++) cut.push(i % 4 === 1 ? K.cyl(0.1, 0.1, 0.06, M.matte('#f8e7a4'), [0, 0, 0], { p: J, seg: 16 }) : K.box(0.14, 0.14, 0.14, M.gloss(cols[i % 4]), [0, 0, 0], { p: J, r: 0.045 }));
      var a = 0, w = 0;
      K.on(function () {
        var goal = S.k * S.v / 5; sp += (goal - sp) * Math.min(1, S.dt * 4); a += S.dt * goal * 38; w += S.dt * goal * 7;
        if (S.step < 2) pr = 0; else pr = clamp(pr + S.dt * goal * 0.16); if (S.step === 4 && S.v) pr = Math.max(pr, Math.min(1, 0.45 + S.v * 0.11));
        sh.rotation.y = a; mo.run(a, goal); kk.rotation.z = -S.v * 0.8;
        wm.color.copy(ca).lerp(cb, pr); tm.color.copy(wm.color); wm.opacity = 0.55 + pr * 0.4; topS.upd(); wall.scale.y = 1 + sp * 0.07;
        cut.forEach(function (m, i) {
          var z = clamp(1.15 - pr * (1.15 + rnd(i) * 0.3)); m.visible = z > 0.06; m.scale.set(z, z, z);
          var an = rnd(i) * 6.28 + w * (0.8 + rnd(i + 2) * 0.4), u = frac(rnd(i + 5) + w * 0.13), rr = lerp(0.12 + rnd(i + 7) * 0.2, 0.05 + 0.3 * Math.sin(PI * u), clamp(sp * 3)), y = lerp(0.3 + rnd(i + 3) * 0.78, 0.25 + 0.75 * (1 - u), clamp(sp * 3));
          m.position.set(Math.cos(an) * rr, y, Math.sin(an) * rr); m.rotation.set(i + w * 2, i * 2 + w, 0);
        });
      });
      K.bubbles([0, 1.2, -0.4], 0.28, 0.75, function () { return sp * 0.8; }, { n: 40, size: 0.06 });
      /* fruit on the counter */
      apple(K, null, [-1.05, 0.12, 0.35], '#d8263b', 0.14); K.ball(0.13, M.gloss('#f4a52e'), [-1.3, 0.12, 0.05]); for (i = 0; i < 2; i++) K.torus(0.4, 0.075, M.plastic('#f6d64a'), [-1.0, 0.08 + i * 0.05, -0.45 - i * 0.12], { rx: PI / 2 + 0.12, arc: 1.7, rz: 0.3 });
      amps(K, S, [[0.55, 0.2, -0.3], [0.45, 0.42, 0.2], [0, 0.42, 0.52], [-0.3, 0.45, 0.15], [-0.25, 0.47, 0]], { p: g });
      liveMains(K, S, [1.3, 0.95, -1.93], [[1.3, 0.3, -1.75], [1.15, 0.06, -1.3], [0.8, 0.08, -0.9], [0.58, 0.15, -0.65]]);
      K.label('马达|Motor', [0.3, 0.5, -0.1], { xray: true }); K.label('接头|Coupling', [-0.3, 0.98, -0.3], { xray: true }); K.label('刀片|Blades', [0.25, 1.22, -0.2], { from: 2, to: 3 }); K.label('漩涡|Whirlpool', [0, 2.0, -0.3], { from: 3, to: 3 });
    }
  });

  /* ============================== 6. hand mixer ============================== */
  item({
    id: 'mixer', room: 'food', e: '🥚', n: '打蛋器|Hand mixer',
    what: '手拿的小机器，用两根打蛋头快速搅打蛋白、奶油或面糊。|A hand-held machine whose two beaters whip egg white, cream or batter.',
    how: '马达转得很快，轴上有一条像螺丝的蜗杆，它推动两边的齿轮。这样转速变慢，但力气变大，而且两根打蛋头向相反方向转。钢丝一次次穿过奶油，把小气泡打进去，气泡被困住，奶油就变得又白又蓬松。|The motor turns fast. A screw-shaped worm on its shaft pushes a gear on each side. This makes the speed lower but the turning force bigger, and the two beaters turn in opposite directions. The wires cut through the cream again and again and beat in tiny air bubbles. The bubbles are trapped, so the cream becomes white and fluffy.',
    nums: [['功率|Power', '约 150–500 W|about 150–500 W'], ['打蛋头转速|Beater speed', '约 300–1200 转/分|about 300–1200 rpm'], ['打发奶油|Whip cream', '约 3–6 分钟|about 3–6 min'], ['奶油体积|Cream volume', '约变成 2 倍|about doubles']],
    year: 1908, place: ['美国特洛伊|Troy, USA', 40.04, -84.20],
    hist: '1908 年，赫伯特·约翰斯顿（Herbert Johnston）为面包店设计电动搅拌机，后来才有家用的小型款式。|In 1908 Herbert Johnston designed an electric mixer for bakeries. Smaller home versions came later.',
    facts: ['两根打蛋头向相反方向转，这样搅拌机不会在手里乱扭。|The two beaters turn opposite ways, so the mixer does not twist in your hand.', '打发蛋白的碗里有一点油，蛋白就很难打起来。|A little grease in the bowl can stop egg white from whipping up.'],
    safety: '插电时不要碰打蛋头，长发和衣袖要收好；换打蛋头前先拔掉插头。|Do not touch the beaters while it is plugged in, and tie back hair and sleeves. Unplug before changing beaters.',
    quiz: [
      ['奶油为什么变蓬松？|Why does cream get fluffy?', ['加了水|Water is added', '里面困住了小气泡|Tiny air bubbles are trapped', '它变热了|It gets hot'], 1, '打蛋头把空气打进奶油里。|The beaters whip air into the cream.'],
      ['蜗杆和齿轮有什么用？|What do the worm and gears do?', ['转慢一点但更有力|Slower but stronger turning', '发光|Give light', '变冷|Make cold'], 0, '马达很快但力小，齿轮把它变成慢而有力。|The motor is fast but weak; gears trade speed for force.'],
      ['两根打蛋头怎样转？|How do the two beaters turn?', ['都不转|They do not', '同一个方向|The same way', '相反方向|Opposite ways'], 2, '蜗杆两边的齿轮转向相反。|Gears on two sides of the worm turn opposite ways.']
    ],
    wiki: ['Mixer (appliance)', '攪拌機'], media: 'electric hand mixer whipping cream',
    ctrl: { n: '速度档位|Speed', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { return [['打蛋头|Beaters', v ? '约 ' + (200 + v * 180) + ' 转/分|about ' + (200 + v * 180) + ' rpm' : '0'], ['功率|Power', ['0 W', '80 W', '120 W', '180 W', '240 W', '300 W'][v]], ['奶油|Cream', ['液体|liquid', '有泡泡|bubbly', '变稠|thicker', '软尖峰|soft peaks', '硬尖峰|stiff peaks', '小心打过头|careful, too stiff'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor spin', '齿轮变力|Gears', '空气打进奶油|Air whipped in'],
    view: { cam: [2.2, 4.0, 5.2], at: [0.1, 1.62, -0.4], k: 0.95 },
    steps: [
      { c: '把奶油倒进碗里，打蛋头插进机器，接上电源。|Pour cream into the bowl, click in the beaters and plug in.', chain: 0 },
      { c: '推动开关，电流让机身里的马达高速转动。|Push the switch and current spins the motor in the body.', chain: 1, xray: true, cam: [1.9, 3.2, 3.2], at: [0.3, 2.35, -0.4] },
      { c: '马达轴上的蜗杆像螺丝一样推动两个齿轮，它们向相反方向转。|The worm on the motor shaft works like a screw and pushes two gears, which turn opposite ways.', chain: 2, xray: true, cam: [-1.7, 4.0, 2.0], at: [-0.25, 2.2, -0.4] },
      { c: '钢丝划过奶油，把空气切成许多小气泡。|The wires sweep through the cream and cut air into many tiny bubbles.', chain: 3, cam: [1.2, 3.1, 2.7], at: [-0.1, 0.95, -0.4] },
      { c: '奶油越来越高、越来越白，拉起来有小尖角就成功了！|The cream gets taller and whiter. Little peaks that stand up mean it is ready!', chain: 3, d: 9 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: -2.0, tile: '#bfe0da', top: '#8f8579' });
      var g = K.group([-0.1, 0, -0.4]), sk = M.gloss('#58b6a8');
      /* glass bowl */
      K.lathe([[0.01, 0.03], [0.38, 0.03], [0.4, 0], [0.45, 0.03], [0.75, 0.3], [0.97, 0.75], [1.02, 1.05], [1.06, 1.07], [1.05, 1.1], [0.99, 1.08], [0.94, 0.76], [0.72, 0.34], [0.42, 0.08], [0.01, 0.07]], M.glass('#9fd4ee', 0.24), null, { p: g });
      /* cream */
      var pr = 0, sp = 0, cm = new T.MeshPhysicalMaterial({ color: '#fff3dc', roughness: 0.45, clearcoat: 0.4 }), cb = K.lathe([[0.01, 0.09], [0.42, 0.1], [0.71, 0.36], [0.86, 0.58]], cm, null, { p: g }), an = 0;
      cm = cb.material; var ts = new T.MeshPhysicalMaterial({ color: '#fff3dc', roughness: 0.5, clearcoat: 0.35 });
      var top = surf(K, g, 1, ts, [0, 0, 0], function (r, a) {
        var x = Math.cos(a) * r * 0.86, z = Math.sin(a) * r * 0.86, d1 = Math.hypot(x + 0.02, z - 0.27), d2 = Math.hypot(x + 0.02, z + 0.27), h = 0.42 + pr * 0.36;
        return h + pr * (0.09 * Math.sin(d1 * 24 - an * 0.6) * Math.exp(-d1 * 2.2) + 0.09 * Math.sin(d2 * 24 + an * 0.6) * Math.exp(-d2 * 2.2) + 0.075 * Math.sin(a * 5 + r * 9 + 1.3) * r * (1 - r) * 3) + sp * 0.015 * Math.sin(a * 6 + S.t * 9) * r * (1 - pr) - 0.05 * sp * (Math.exp(-d1 * 9) + Math.exp(-d2 * 9));
      });
      var peaks = []; for (var i = 0; i < 9; i++) { var t = i / 9 * 6.28 + 0.3; peaks.push(K.lathe([[0.17, 0], [0.12, 0.05], [0.06, 0.12], [0.025, 0.19], [0.004, 0.24]], ts, [Math.cos(t) * 0.68, 0.6, Math.sin(t) * 0.62], { p: g, seg: 16, rz: 0.25 * Math.sin(i * 3), rx: 0.2 })); }
      /* mixer: body along x, nose to the left */
      var m = K.group([0, 2.3, 0], { p: g });
      function ring(x, h, w, yo) { var a = []; for (var i = 0; i < 28; i++) { var q = i / 28 * 2 * PI; a.push([x, yo + Math.sin(q) * h, Math.cos(q) * w]); } return a; }
      loft(K, [ring(-0.62, 0.06, 0.09, -0.02), ring(-0.58, 0.17, 0.24, -0.02), ring(-0.4, 0.27, 0.37, 0), ring(0.1, 0.3, 0.37, 0.02), ring(0.7, 0.28, 0.33, 0.02), ring(1.05, 0.2, 0.25, 0.02), ring(1.12, 0.08, 0.12, 0.02)], sk, null, { p: m, shell: true });
      K.torus(0.31, 0.012, M.white(), [0.1, 0.02, 0], { p: m, ry: PI / 2, shell: true }).scale.set(1.19, 0.98, 1);
      K.tube([[-0.42, 0.24, 0], [-0.38, 0.5, 0], [-0.1, 0.66, 0], [0.45, 0.66, 0], [0.85, 0.52, 0], [0.95, 0.18, 0]], 0.095, M.white(), { p: m, shell: true });
      var sw = K.box(0.18, 0.07, 0.11, M.gloss('#e85c4a'), [-0.12, 0.75, 0], { p: m, r: 0.03 });
      for (i = 0; i < 6; i++) K.box(0.02, 0.2, 0.012, M.black(), [0.55 + i * 0.07, 0.03, 0.335 - i * 0.006], { p: m, shell: true });
      /* drive train */
      var mo = K.motor([0.5, 0, 0], { p: m, r: 0.23, len: 0.5, axis: 'x' });
      var worm = K.group([-0.12, 0, 0], { p: m }); K.cyl(0.045, 0.045, 0.66, M.chrome(), null, { p: worm, rz: PI / 2 }); K.coil([-0.02, 0, 0], 0.06, 0.38, 7, 0.022, M.brass(), { p: worm, axis: 'x' });
      var ge = [], bt = [];
      [-1, 1].forEach(function (s) {
        ge.push(K.gear(0.19, 18, 0.09, M.plastic('#f3e6c8'), [-0.12, 0, s * 0.25], { p: m, rx: PI / 2 }));
        var b = K.group([-0.12, -0.2, s * 0.25], { p: m }); bt.push(b);
        K.cyl(0.03, 0.03, 1.0, M.chrome(), [0, -0.3, 0], { p: b }); K.cyl(0.06, 0.06, 0.06, M.chrome(), [0, -0.12, 0], { p: b });
        for (var w = 0; w < 4; w++) { var q = w * PI / 2; K.tube([[Math.cos(q) * 0.03, -0.6, Math.sin(q) * 0.03], [Math.cos(q) * 0.18, -0.85, Math.sin(q) * 0.18], [Math.cos(q) * 0.22, -1.2, Math.sin(q) * 0.22], [Math.cos(q) * 0.17, -1.62, Math.sin(q) * 0.17], [0, -1.72, 0]], 0.018, M.chrome(), { p: b, seg: 22, sides: 6 }); }
        K.ball(0.04, M.chrome(), [0, -1.72, 0], { p: b });
      });
      /* hand */
      var skn = M.matte('#e7b58c'), hd = K.group([0.28, 0.66, 0], { p: m });
      for (i = 0; i < 4; i++) K.torus(0.145, 0.055, skn, [-0.2 + i * 0.13, 0, 0], { p: hd, ry: PI / 2, rx: 0 });
      K.ball(0.2, skn, [0.05, 0.13, -0.05], { p: hd, s: [1.5, 0.7, 0.9] }); K.rod([0.25, 0.16, -0.05], [0.95, 0.45, -0.25], 0.12, skn, { p: hd }); K.rod([0.8, 0.39, -0.21], [1.5, 0.7, -0.42], 0.18, M.fabric('#f0b64a'), { p: hd });
      var a = 0;
      K.on(function () {
        var goal = S.k * S.v / 5; sp += (goal - sp) * Math.min(1, S.dt * 4); a += S.dt * goal * 20; an = a;
        if (S.step < 2) pr = 0.05; else pr = clamp(pr + S.dt * goal * 0.12); if (S.step === 4 && S.v) pr = Math.max(pr, 0.2 + S.v * 0.16);
        mo.run(a * 3, goal); worm.rotation.x = a * 3; ge[0].rotation.z = a; ge[1].rotation.z = -a; bt[0].rotation.y = -a; bt[1].rotation.y = a; sw.position.x = -0.12 + (S.on ? S.v * 0.03 : 0);
        var R = 0.72 + pr * 0.19; top.scale.set(R + 0.05, 1, R + 0.05); cb.scale.set(1 + 0.03 * pr, 0.75 + pr * 0.42, 1 + 0.03 * pr); top.upd();
        ts.color.setRGB(0.8, 0.6 + pr * 0.12, 0.33 + pr * 0.27); cm.color.copy(ts.color);
        peaks.forEach(function (p, i) { var u = clamp((pr - 0.35 - rnd(i) * 0.2) * 3); p.visible = u > 0.05; p.scale.set(u * 1.25, u * 1.5, u * 1.25); p.position.y = 0.44 + pr * 0.36; });
        m.position.x = Math.sin(S.t * 0.9) * 0.05 * sp; m.position.y = 2.3 ;
      });
      K.particles(40, '#ffffff', 0.07, function (i, v) { if (i >= 40 * sp) return false; var u = frac(S.t * (0.5 + rnd(i)) + rnd(i + 3)), q = rnd(i + 5) * 6.28 + S.t * 2, s = i % 2 ? 0.25 : -0.25; v.set(-0.22 + Math.cos(q) * (0.1 + u * 0.35), 0.72 + pr * 0.2 + Math.sin(u * PI) * 0.09, -0.4 + s + Math.sin(q) * (0.1 + u * 0.3)); }, { tex: 'drop', o: 0.8 });
      amps(K, S, [[1.1, 0.02, 0], [0.9, 0.45, 0], [0.3, 0.65, 0], [-0.1, 0.66, 0], [0.1, 0.3, 0.1], [0.45, 0.18, 0.1]], { p: m });
      liveMains(K, S, [1.4, 1.1, -1.93], [[1.42, 0.5, -1.6], [1.5, 0.35, -1.0], [1.45, 1.4, -0.55], [1.02, 2.3, -0.4]]);
      K.label('马达|Motor', [0.6, 2.55, -0.2], { xray: true }); K.label('蜗杆|Worm', [-0.05, 2.45, -0.4], { xray: true }); K.label('两个齿轮|Two gears', [-0.5, 2.2, 0], { xray: true }); K.label('打蛋头|Beaters', [-0.45, 1.5, 0], { from: 3 });
    }
  });

  /* ============================== 7. food processor ============================== */
  item({
    id: 'food-processor', room: 'food', e: '🥕', n: '食物料理机|Food processor',
    what: '换上不同刀盘，就能切片、刨丝、切碎或揉面的厨房机器。|A kitchen machine that slices, grates, chops or kneads when you change the blade.',
    how: '底座里的马达用一条皮带带动碗中间的轴。这样转速变慢，力量变大。轴上装着切片盘，盘上有一道刀口。你把胡萝卜推下进料口，刀口每转一圈就削下一片，薄片从盘子的缝隙掉进碗里。盖子没有锁好，安全开关就不让马达通电。|The motor in the base drives the shaft in the middle of the bowl with a belt, which makes it slower but stronger. On the shaft sits a slicing disc with one sharp edge. Push a carrot down the chute and each turn cuts one slice, which drops through the slot into the bowl. If the lid is not locked, a safety switch keeps the motor off.',
    nums: [['功率|Power', '约 400–1000 W|about 400–1000 W'], ['转速|Speed', '约 1000–2000 转/分|about 1000–2000 rpm'], ['碗容量|Bowl', '约 1.5–3.5 升|about 1.5–3.5 L'], ['切片厚度|Slice', '约 2–4 毫米|about 2–4 mm']],
    year: 1971, place: ['法国巴黎|Paris, France', 48.86, 2.35],
    hist: '法国人皮埃尔·韦尔丹（Pierre Verdan）先为餐馆做料理机，1970 年代初推出家用款，在巴黎的厨具展上受到注意。|Frenchman Pierre Verdan first made food processors for restaurants. A home version from the early 1970s drew attention at a kitchen show in Paris.',
    facts: ['换刀盘就像换工具：一台机器能做很多种活。|Changing the disc is like changing tools: one machine does many jobs.', '料理机的碗又宽又浅，适合少水的食物；搅拌机适合做饮料。|A processor has a wide bowl for food with little liquid; a blender is better for drinks.'],
    safety: '只能用推杆推食物，绝不能用手指；刀盘非常锋利，要请大人拆洗。|Only ever push food with the pusher, never with fingers. The discs are razor sharp, so an adult should wash them.',
    quiz: [
      ['怎样把胡萝卜推下去？|How do you push the carrot down?', ['用手指|With fingers', '用推杆|With the pusher', '用勺子|With a spoon'], 1, '推杆让手远离刀口。|The pusher keeps hands away from the blade.'],
      ['盖子没锁好会怎样？|What if the lid is not locked?', ['马达不会转|The motor will not run', '转得更快|It runs faster', '会播音乐|It plays music'], 0, '安全开关断开了电路。|A safety switch keeps the circuit open.'],
      ['皮带有什么用？|What does the belt do?', ['绑住碗|Ties the bowl', '擦干净|Wipes it clean', '把马达的转动传到碗里|Carries the motor spin to the bowl'], 2, '小轮带大轮，慢下来但更有力。|A small wheel turns a big one: slower but stronger.']
    ],
    wiki: ['Food processor', '食物處理器'], media: 'food processor slicing',
    ctrl: { n: '速度档位|Speed', min: 0, max: 4, step: 1, val: 2, names: ['关|Off', '1', '2', '3', '4'] },
    out: function (v) { var r = [0, 600, 1000, 1500, 2000][v]; return [['刀盘转速|Disc speed', r ? '约 ' + r + ' 转/分|about ' + r + ' rpm' : '0'], ['每秒切|Slices per second', v ? '约 ' + Math.round(r / 60) + ' 片|about ' + Math.round(r / 60) : '0'], ['功率|Power', ['0 W', '250 W', '400 W', '600 W', '800 W'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor spin', '皮带传动|Belt drive', '切片|Slicing'],
    view: { cam: [2.6, 3.4, 5.3], at: [0, 1.45, -0.5] },
    steps: [
      { c: '锁好盖子，安全开关接通，电可以流向马达。|Lock the lid. The safety switch closes and power can reach the motor.', chain: 0 },
      { c: '马达在底座的一边转动。|The motor spins at one side of the base.', chain: 1, xray: true, cam: [2.5, 1.8, 2.7], at: [0.25, 0.45, -0.5] },
      { c: '皮带把转动从小轮传到大轮，中间的轴转得慢一点，但更有力。|A belt carries the spin from a small wheel to a big one, so the centre shaft turns slower but stronger.', chain: 2, xray: true, cam: [0.8, 3.0, 2.6], at: [0.1, 0.4, -0.5] },
      { c: '胡萝卜被推杆压向旋转的刀盘，每转一圈切下一片。|The pusher presses the carrot onto the spinning disc, and each turn cuts a slice.', chain: 3, cam: [1.5, 3.2, 2.8], at: [-0.2, 1.75, -0.5] },
      { c: '薄片从刀口下面掉进碗里，几秒就切好一大碗。|The slices fall through the slot into the bowl. A bowlful takes only seconds.', chain: 3 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: -2.0, tile: '#f2efe6', top: '#8d8f92' });
      var g = K.group([0, 0, -0.5]), sk = M.gloss('#f3f1ec'), ba = -0.22;
      K.box(1.75, 0.58, 1.15, sk, [0, 0.35, 0], { p: g, shell: true, r: 0.14 }); K.box(1.77, 0.05, 1.17, M.metal('#8b949e'), [0, 0.14, 0], { p: g, shell: true, r: 0.02 });
      K.box(0.42, 0.55, 0.7, sk, [0.62, 0.85, -0.1], { p: g, shell: true, r: 0.12 });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { K.cyl(0.07, 0.08, 0.07, M.rubber(), [q[0] * 0.7, 0.035, q[1] * 0.42], { p: g }); });
      var kn = knob(K, g, [0.55, 0.38, 0.6], 0.16); K.cyl(0.19, 0.19, 0.02, M.chrome(), [0.55, 0.38, 0.575], { p: g, rx: PI / 2 }); var led = K.led([0.2, 0.38, 0.585], '#35d07f', 0.03, { p: g });
      /* bowl and lid */
      var B = K.group([ba, 0.66, 0], { p: g }), gl = M.glass('#d8ecf3', 0.22);
      K.lathe([[0.1, 0], [0.56, 0], [0.62, 0.06], [0.64, 1.0], [0.67, 1.02], [0.62, 1.02], [0.595, 0.08], [0.1, 0.04]], gl, null, { p: B }); K.torus(0.655, 0.02, M.plastic('#8fb7c6'), [0, 1.02, 0], { p: B, rx: PI / 2 });
      K.tube([[-0.6, 0.85, 0.2], [-0.92, 0.82, 0.3], [-0.94, 0.45, 0.3], [-0.62, 0.22, 0.2]], 0.055, M.plastic('#dfe6ea'), { p: B });
      K.lathe([[0.01, 1.14], [0.5, 1.12], [0.66, 1.06], [0.67, 1.02]], gl, null, { p: B });
      K.cyl(0.2, 0.2, 0.75, gl, [0.28, 1.48, 0.12], { p: B, open: true }); K.torus(0.2, 0.018, M.plastic('#8fb7c6'), [0.28, 1.855, 0.12], { p: B, rx: PI / 2 });
      var push = K.group([0.28, 2.0, 0.12], { p: B }); K.cyl(0.17, 0.17, 0.6, M.plastic('#f0b64a', { transparent: true, opacity: 0.75 }), null, { p: push }); K.cyl(0.24, 0.24, 0.05, M.plastic('#f0b64a'), [0, 0.3, 0], { p: push });
      var car = K.group([0.28, 1.3, 0.12], { p: B }), cbod = K.cyl(0.115, 0.105, 0.8, M.plastic('#f07c1c'), [0, 0, 0], { p: car, seg: 20 });
      /* drive: motor, belt, pulleys, shaft, disc */
      var mo = K.motor([0.58, 0.62, -0.1], { p: g, r: 0.23, len: 0.42, axis: 'y' }), p1 = K.group([0.58, 0.24, -0.1], { p: g }), p2 = K.group([ba, 0.24, 0], { p: g });
      K.cyl(0.1, 0.1, 0.1, M.iron(), null, { p: p1 }); K.box(0.2, 0.11, 0.02, M.white(), null, { p: p1 }); K.cyl(0.36, 0.36, 0.1, M.metal('#b8bec6'), null, { p: p2 }); for (var i = 0; i < 5; i++) K.cyl(0.07, 0.07, 0.105, M.black(), [Math.cos(i * 1.257) * 0.21, 0, Math.sin(i * 1.257) * 0.21], { p: p2, seg: 14 });
      var dx = 0.58 - ba, dz = -0.1, L = Math.hypot(dx, dz), th = Math.atan2(dz, dx), be = Math.acos((0.37 - 0.11) / L), bp = [];
      for (i = 0; i <= 20; i++) { var t = th + be + (2 * PI - 2 * be) * i / 20; bp.push([ba + Math.cos(t) * 0.37, 0.24, Math.sin(t) * 0.37]); }
      for (i = 0; i <= 8; i++) { t = th - be + 2 * be * i / 8; bp.push([0.58 + Math.cos(t) * 0.11, 0.24, -0.1 + Math.sin(t) * 0.11]); } bp.push(bp[0]);
      K.tube(bp, 0.028, M.rubber('#22262c'), { p: g, seg: 90 }); stream(K, S, bp, { c: '#ffffff', size: 0.09, n: 18, p: g, x: true, top: true, tex: 'soft', when: live, sp: function () { return S.k * S.v * 1.2; } });
      var sh = K.group([ba, 0, 0], { p: g }); K.cyl(0.05, 0.05, 1.5, M.chrome(), [0, 0.95, 0], { p: sh }); K.cyl(0.09, 0.09, 0.95, M.white(), [0, 1.15, 0], { p: sh });
      var disc = K.group([0, 1.58, 0], { p: sh }); K.extrude((function () { var a = []; for (var i = 0; i <= 40; i++) { var q = 0.28 + i / 40 * (2 * PI - 0.4); a.push([Math.cos(q) * 0.565, Math.sin(q) * 0.565]); } a.push([0.12, 0.0]); return a; })(), 0.025, M.steel(), null, { p: disc, rx: PI / 2, bevel: 0.004 });
      K.box(0.46, 0.012, 0.06, M.chrome(), [0.33, 0.035, 0.0], { p: disc, r: 0, rx: 0.25 }); K.cyl(0.1, 0.1, 0.1, M.white(), [0, 0.03, 0], { p: disc });
      /* slices */
      var sg = new T.CylinderGeometry(0.115, 0.115, 0.02, 18), sm = M.plastic('#f58a2a'), N = 150, sl = many(K, B, sg, sm, N), fl = many(K, B, sg, sm, 12), a = 0, pr = 0, ph = 0;
      K.on(function () {
        var k = S.k * S.v / 4; a += S.dt * k * 16; mo.run(a * 2.6, k); p1.rotation.y = -a * 2.6; p2.rotation.y = sh.rotation.y = -a; kn.rotation.z = -S.v * 0.7; led.set(live(S));
        var cut = S.step >= 3 ? k : 0; if (S.step < 3) { pr = 0; } else pr = pr + S.dt * k * 0.18; if (S.step === 4 && S.v) pr = Math.max(pr, 0.75);
        var u = S.step < 3 ? 0 : frac(pr * 2.2); if (pr >= 1.4 || (S.step === 4 && pr >= 1)) u = 0.94;
        car.position.y = 1.4 - u * 0.4; cbod.scale.y = 1 - u * 0.92; push.position.y = 2.1 + 0.02 - u * 0.68; cbod.visible = u < 0.93; ph += S.dt * cut * 5;
        var n = Math.floor(clamp(pr) * N); for (var i = 0; i < N; i++) { if (i >= n) { sl.hide(i); continue; } var q = rnd(i) * 6.28, lay = i / N, r = 0.14 + Math.sqrt(rnd(i + 3)) * 0.33; sl.put(i, Math.cos(q) * r, 0.08 + lay * 0.5 * (1.15 - r * 0.5), Math.sin(q) * r, 1, 1, 1, (rnd(i + 5) - 0.5) * 1.5, 0, (rnd(i + 6) - 0.5) * 1.5); } sl.done();
        for (i = 0; i < 12; i++) { if (!cut || u > 0.93) { fl.hide(i); continue; } var f = frac(ph * 0.35 + i / 12), q2 = -a * 0.3 + i * 0.5; fl.put(i, 0.28 + Math.cos(q2) * 0.2 * f, 0.86 - f * f * 0.6, 0.12 + Math.sin(q2) * 0.3 * f, 1, 1, 1, f * 7 + i, 0, f * 5); } fl.done();
      });
      carrot(K, null, [-1.35, 0.1, 0.25], { rz: 1.5, ry: 0.5 }); carrot(K, null, [-1.25, 0.1, 0.5], { rz: 1.6, ry: 0.2 }); K.ball(0.16, M.gloss('#d5402f'), [1.25, 0.14, 0.25], { s: [1, 0.86, 1] });
      amps(K, S, [[0.8, 0.25, -0.5], [0.8, 0.45, 0.3], [0.55, 0.38, 0.5], [0.42, 0.55, 0.2], [0.5, 0.65, 0]], { p: g });
      liveMains(K, S, [1.4, 1.0, -1.93], [[1.42, 0.3, -1.75], [1.3, 0.08, -1.5], [0.8, 0.2, -1.05]]);
      K.label('马达|Motor', [0.75, 0.75, -0.4], { xray: true }); K.label('皮带|Belt', [0.25, 0.25, -0.1], { xray: true }); K.label('切片盘|Slicing disc', [-0.7, 1.6, -0.1], { from: 3 }); K.label('推杆|Pusher', [0.1, 2.75, -0.3], { from: 3 });
    }
  });

  /* ============================== 8. juicer ============================== */
  item({
    id: 'juicer', room: 'food', e: '🍊', n: '榨汁机|Juicer',
    what: '把水果的汁和渣分开，得到纯果汁的机器。图中是慢速螺杆式。|A machine that separates juice from pulp. This one is a slow juicer with a screw.',
    how: '马达经过减速齿轮，带动一根粗大的螺杆慢慢旋转。水果被螺杆卷进越来越窄的空间，像拧毛巾一样把汁挤出来。果汁穿过细滤网，从前面流出；干干的果渣被推到另一个出口。另一种离心式榨汁机则用高速刨刀和旋转的滤网甩出果汁。|The motor works through reduction gears and turns a thick screw slowly. Fruit is drawn into a space that gets narrower and narrower, and the juice is squeezed out like water from a towel. Juice passes a fine sieve and runs out in front, while dry pulp is pushed out of another opening. The other type, a centrifugal juicer, shreds fruit fast and flings the juice through a spinning sieve.',
    nums: [['功率|Power', '约 150–250 W|about 150–250 W'], ['螺杆转速|Screw speed', '约 40–100 转/分|about 40–100 rpm'], ['离心式转速|Centrifugal type', '约 6000 转/分以上|over about 6,000 rpm'], ['一杯果汁|One glass', '约 3–4 个橙子|about 3–4 oranges']],
    year: 1955, place: ['美国洛代|Lodi, USA', 38.13, -121.27],
    hist: '1950 年代中期，加州洛代的一家工厂推出螺杆挤压式的家用榨汁机，是早期的"咀嚼式"榨汁机之一。|In the mid-1950s a factory in Lodi, California, brought out a home juicer with a turning cutter that chews and presses, one of the early masticating juicers.',
    facts: ['慢速榨汁转得比秒针还不太快：大约一秒一圈。|A slow juicer turns only about once a second.', '果渣里还有很多纤维，直接吃水果更有饱足感。|The pulp still holds a lot of fibre, so eating the whole fruit fills you up more.'],
    safety: '用推杆送水果，不要把手指、筷子伸进进料口；拆洗前先拔插头。|Feed fruit with the pusher. Never put fingers or chopsticks into the chute, and unplug before taking it apart.',
    quiz: [
      ['慢速榨汁机怎样取汁？|How does a slow juicer get the juice?', ['用火煮|By boiling', '螺杆挤压|A screw squeezes it', '用磁铁吸|With a magnet'], 1, '空间越来越窄，汁被挤出来。|The space gets narrower and the juice is pressed out.'],
      ['齿轮在这里做什么？|What do the gears do here?', ['变慢但更有力|Slower but stronger', '变冷|Make it cold', '变甜|Make it sweet'], 0, '马达很快，齿轮把它变慢，力气变大。|The motor is fast; the gears slow it and add force.'],
      ['滤网留下什么？|What does the sieve hold back?', ['果汁|Juice', '空气|Air', '果渣|Pulp'], 2, '果汁通过小孔，果渣过不去。|Juice passes the tiny holes, pulp cannot.']
    ],
    wiki: ['Juicer', '榨汁機'], media: 'slow juicer orange juice',
    ctrl: { n: '螺杆转速|Screw speed', min: 0, max: 100, step: 20, val: 60, unit: ' rpm' },
    out: function (v) { return [['螺杆|Screw', v + ' 转/分|' + v + ' rpm'], ['果汁流量|Juice flow', v ? '约 ' + Math.round(v * 2.5) + ' 毫升/分|about ' + Math.round(v * 2.5) + ' mL/min' : '0'], ['功率|Power', v ? '约 ' + (100 + v) + ' W|about ' + (100 + v) + ' W' : '0 W']]; },
    chain: ['电能|Electricity', '马达转动|Motor spin', '齿轮变力|Gears', '挤压出汁|Squeezing', ],
    view: { cam: [2.5, 2.9, 5.2], at: [0, 1.45, -0.4] },
    steps: [
      { c: '剥好的橙子准备好，电从插座进入底座。|Peeled oranges are ready. Power comes from the socket into the base.', chain: 0 },
      { c: '底座里的马达转得很快。|The motor in the base spins fast.', chain: 1, xray: true, cam: [1.9, 1.4, 2.6], at: [0, 0.6, -0.4] },
      { c: '小齿轮带动大齿轮，把快速变成慢而有力的转动。|Small gears turn big ones and change fast spin into slow, strong turning.', chain: 2, xray: true, cam: [1.3, 2.5, 2.3], at: [0, 0.95, -0.4] },
      { c: '螺杆把橙子往下卷，越挤越紧，果汁穿过滤网流出来。|The screw draws the orange down, squeezing tighter and tighter, and juice runs through the sieve.', chain: 3, xray: true, cam: [1.4, 2.4, 2.8], at: [0, 1.55, -0.4] },
      { c: '前面流出果汁，旁边排出果渣。新鲜橙汁好了！|Juice flows out in front and pulp comes out at the side. Fresh orange juice!', chain: 3 }
    ],
    sound: 'hum',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: -2.0, tile: '#eef3e2', top: '#d6cbb8' });
      var g = K.group([0, 0, -0.4]), sk = M.gloss('#39424e'), sil = M.metal('#c6ccd3');
      function ov(w, d, y, dz) { var a = []; for (var i = 0; i < 32; i++) { var t = i / 32 * 2 * PI; a.push([Math.cos(t) * w, y, Math.sin(t) * d + (dz || 0)]); } return a; }
      loft(K, [ov(0.62, 0.66, 0.02), ov(0.65, 0.69, 0.06), ov(0.6, 0.62, 0.2), ov(0.48, 0.5, 0.55), ov(0.46, 0.48, 1.0), ov(0.44, 0.46, 1.04)], sk, null, { p: g, shell: true }); K.torus(0.465, 0.015, sil, [0, 0.98, 0], { p: g, rx: PI / 2, shell: true });
      var swi = K.group([0, 0.55, 0.51], { p: g }); K.cyl(0.09, 0.09, 0.04, sil, null, { p: swi, rx: PI / 2 }); var led = K.led([0, 0.72, 0.5], '#35d07f', 0.025, { p: g });
      /* chamber */
      var gl = M.glass('#dfeef2', 0.24); K.cyl(0.42, 0.4, 0.85, gl, [0, 1.5, 0], { p: g, open: true }); K.torus(0.42, 0.025, sk, [0, 1.93, 0], { p: g, rx: PI / 2 }); K.lathe([[0.42, 0], [0.4, 0.1], [0.24, 0.2], [0.21, 0.24], [0.21, 0.85], [0.36, 1.0], [0.4, 1.02]], gl, [0, 1.93, 0], { p: g });
      var mesh = K.group([0, 1.45, 0], { p: g }); K.cyl(0.33, 0.27, 0.72, M.metal('#d8b25a', { transparent: true, opacity: 0.25, depthWrite: false }), null, { p: mesh, open: true }); for (var i = 0; i < 9; i++) K.torus(0.275 + i * 0.0075, 0.006, sil, [0, -0.34 + i * 0.085, 0], { p: mesh, rx: PI / 2, cast: false }); for (i = 0; i < 16; i++) { var q = i / 16 * 6.283; K.rod([Math.cos(q) * 0.27, -0.36, Math.sin(q) * 0.27], [Math.cos(q) * 0.335, 0.36, Math.sin(q) * 0.335], 0.006, sil, { p: mesh, cast: false }); }
      var sc = auger(K, g, 0.15, 0.265, 0.72, 3, M.plastic('#e8893a'), [0, 1.46, 0]);
      /* spouts */
      K.tube([[0, 1.2, 0.36], [0, 1.18, 0.56], [0, 1.08, 0.68]], 0.075, sk, { p: g }); K.tube([[-0.36, 1.18, 0], [-0.6, 1.14, 0], [-0.72, 1.02, 0]], 0.085, sk, { p: g });
      /* motor and gears */
      var mo = K.motor([0, 0.4, 0], { p: g, r: 0.32, len: 0.36, axis: 'y' }), G1 = K.gear(0.08, 10, 0.09, M.brass(), [0, 0.74, 0], { p: g, rx: PI / 2 }), G2 = K.gear(0.21, 24, 0.08, sil, [0.27, 0.74, 0], { p: g, rx: PI / 2 }), G3 = K.gear(0.09, 11, 0.1, M.brass(), [0.27, 0.87, 0], { p: g, rx: PI / 2 }), G4 = K.gear(0.2, 24, 0.09, sil, [0, 0.89, 0], { p: g, rx: PI / 2 });
      K.cyl(0.025, 0.025, 0.36, M.chrome(), [0.27, 0.8, 0], { p: g }); K.cyl(0.05, 0.05, 0.3, M.chrome(), [0, 1.02, 0], { p: g });
      /* oranges: pieces dropping, whole ones beside */
      var om = M.gloss('#f79421'), pcs = []; for (i = 0; i < 4; i++) { var o = K.group([0, 3, 0], { p: g }); K.ball(0.15, om, null, { p: o, s: [0.9, 1, 0.6] }); K.ball(0.14, M.matte('#ffc05c'), [0, 0, 0.03], { p: o, s: [0.9, 1, 0.55] }); pcs.push(o); }
      [[1.0, 0.4], [1.3, 0.15], [1.18, 0.62]].forEach(function (p) { K.ball(0.2, om, [p[0], 0.19, p[1] - 0.3]); K.ball(0.02, M.matte('#4d7a2c'), [p[0], 0.385, p[1] - 0.3]); });
      function cup(x, z, r, h) { K.lathe([[0.01, 0], [r * 0.8, 0], [r, h], [r * 0.95, h], [r * 0.76, 0.03], [0.01, 0.03]], M.glass('#e4f4fb', 0.35), [x, 0, z], { p: g }); }
      cup(0, 0.78, 0.24, 0.62); cup(-0.82, 0, 0.26, 0.6);
      var ju = K.liquid([0, 0.03, 0.78], 0.195, 0.6, '#ff9a1a', { p: g }); ju.mat.opacity = 0.9;
      var pul = many(K, g, new T.IcosahedronGeometry(0.05, 0), M.matte('#f2b04a'), 70), a = 0, pr = 0, ph = 0;
      pour(K, S, 0, 1.0, 0.2, 0.7, 0.032, '#ff9a1a', function () { return S.step >= 3 && S.v ? S.k * (0.3 + S.v / 140) : 0; }, { p: g });
      K.on(function () {
        var k = S.k * S.v / 100; a += S.dt * k * 7; mo.run(a * 7.8, k > 0 ? 1 : 0); G1.rotation.z = -a * 7.8; G2.rotation.z = a * 3; G3.rotation.z = a * 3; G4.rotation.z = -a * 1.35; sc.rotation.y = a * 1.35; led.set(live(S));
        var w = S.step >= 3 ? k : 0; pr = S.step < 3 ? 0 : S.step === 4 ? Math.max(0.55, Math.min(1, pr + S.dt * w * 0.09)) : pr + S.dt * w * 0.09; ju.set(clamp(pr) * 0.5 + 0.003, w * 0.006, S.t); ph += S.dt * (S.step >= 2 ? k : 0) * 0.45;
        pcs.forEach(function (o, i) { var u = frac(ph + i / 4), y = u < 0.35 ? lerp(3.1, 2.15, u / 0.35) : lerp(2.15, 1.35, (u - 0.35) / 0.65), sq = clamp(1.25 - u * 1.15, 0.12, 1); o.visible = S.step >= 2 && live(S); var rr = u > 0.45 ? 0.2 : 0.0, t = a * 1.35 + i; o.position.set(Math.cos(t) * rr, y, Math.sin(t) * rr); o.scale.set(sq, sq, sq); o.rotation.set(u * 5 + i, u * 3, 0); });
        for (var i = 0; i < 70; i++) { if (i < 8) { if (!w) { pul.hide(i); continue; } var f = frac(ph * 3 + i / 8); pul.put(i, -0.74 - f * 0.06, 1.0 - f * f * 0.75, (rnd(i) - 0.5) * 0.06, 1); } else if ((i - 8) / 62 < pr * 1.1) { var t2 = rnd(i) * 6.28, r2 = Math.sqrt(rnd(i + 2)) * 0.16; pul.put(i, -0.82 + Math.cos(t2) * r2, 0.07 + (i - 8) / 62 * 0.32, Math.sin(t2) * r2, 1.1, 0.8, 1, i, i * 2, 0); } else pul.hide(i); } pul.done();
      });
      /* juice through the sieve */
      K.particles(70, '#ffa126', 0.09, function (i, v) { var k = S.step >= 3 && S.v ? S.k * S.v / 100 : 0; if (i >= 90 * k) return false; var u = frac(S.t * (0.3 + 0.3 * rnd(i)) + rnd(i + 1)), t = rnd(i + 2) * 6.28, r = lerp(0.24, 0.385, clamp(u * 2.5)); v.set(Math.cos(t) * r, 1.7 - rnd(i + 3) * 0.35 - u * u * 0.55, Math.sin(t) * r - 0.4); if (v.y < 1.12) v.y = 1.12; }, { tex: 'drop' });
      amps(K, S, [[0.5, 0.12, -0.45], [0.42, 0.3, 0.2], [0, 0.52, 0.42], [-0.25, 0.42, 0.15]], { p: g });
      liveMains(K, S, [1.35, 1.0, -1.93], [[1.35, 0.3, -1.75], [1.15, 0.06, -1.4], [0.7, 0.06, -1.05], [0.5, 0.12, -0.85]]);
      K.label('马达|Motor', [0.3, 0.38, -0.1], { xray: true }); K.label('减速齿轮|Reduction gears', [0.4, 0.9, -0.3], { xray: true }); K.label('螺杆|Screw', [0.25, 1.6, -0.1], { from: 3 }); K.label('滤网|Sieve', [-0.35, 1.35, -0.2], { xray: true }); K.label('果渣|Pulp', [-0.85, 0.65, -0.3], { from: 4 }); K.label('果汁|Juice', [0.05, 0.4, 0.7], { from: 4 });
    }
  });

  /* ============================== 9. meat grinder ============================== */
  item({
    id: 'meat-grinder', room: 'food', e: '🥩', n: '绞肉机|Meat grinder',
    what: '把整块肉推过旋转的刀和带孔的钢板，变成肉末的机器。|A machine that pushes lumps of meat past a spinning knife and a plate full of holes to make mince.',
    how: '马达通过齿轮带动一根水平的螺杆。肉块从上面掉下来，螺杆像传送带一样把肉往前推，一直压到孔板上。孔板前有一把十字刀贴着旋转，肉刚挤进小孔就被切断，于是像面条一样的肉末从孔里出来。孔越小，肉末越细。|The motor turns a level screw through gears. Lumps of meat drop in from above and the screw carries them forward and presses them against a plate full of holes. A cross-shaped knife spins flat against the plate and cuts the meat as it squeezes into the holes, so mince comes out like noodles. Smaller holes make finer mince.',
    nums: [['功率|Power', '约 300–1500 W|about 300–1500 W'], ['螺杆转速|Screw speed', '约 100–200 转/分|about 100–200 rpm'], ['孔的大小|Hole size', '约 3–8 毫米|about 3–8 mm'], ['每分钟|Per minute', '约 1–2 公斤|about 1–2 kg']],
    year: 1845, place: ['德国曼海姆|Mannheim, Germany', 49.49, 8.47],
    hist: '绞肉机一般认为是德国发明家卡尔·德赖斯（Karl Drais）在 19 世纪中期前想出来的，当时用手摇；电动款后来才出现。|The meat grinder is usually credited to the German inventor Karl Drais in the first half of the 1800s. It was cranked by hand; electric ones came later.',
    facts: ['德赖斯也做出了自行车的祖先——没有踏板的"跑步机车"。|Drais also built the ancestor of the bicycle, a running machine with no pedals.', '肉先冰一下再绞，切口更干净，不会变成肉糊。|Chill the meat first: it cuts cleanly and does not turn to paste.'],
    safety: '手指绝不能伸进进料口，只用推杆；十字刀很锋利；生肉碰过的零件要马上洗净。|Never put fingers in the feed tube, only the pusher. The knife is very sharp, and parts that touched raw meat must be washed at once.',
    quiz: [
      ['什么把肉往前推？|What pushes the meat forward?', ['风|Wind', '旋转的螺杆|A turning screw', '水|Water'], 1, '螺杆的斜面把肉一直往前送。|The sloping thread keeps moving the meat along.'],
      ['孔更小，肉末会怎样？|What do smaller holes give?', ['更细|Finer mince', '更粗|Coarser mince', '更甜|Sweeter mince'], 0, '肉末的粗细跟孔一样大。|The strands are as thick as the holes.'],
      ['十字刀在哪里？|Where is the cross knife?', ['在插头里|In the plug', '在盘子上|On the dish', '紧贴孔板|Flat against the plate'], 2, '肉一进孔就被它切断。|It cuts the meat as it enters the holes.']
    ],
    wiki: ['Meat grinder', '绞肉机'], media: 'electric meat grinder mince',
    ctrl: { n: '速度档位|Speed', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '慢|Slow', '中|Medium', '快|Fast'] },
    out: function (v) { return [['螺杆转速|Screw speed', ['0', '约 80 转/分|about 80 rpm', '约 130 转/分|about 130 rpm', '约 180 转/分|about 180 rpm'][v]], ['肉末|Mince', ['0', '约 0.6 公斤/分|about 0.6 kg/min', '约 1 公斤/分|about 1 kg/min', '约 1.5 公斤/分|about 1.5 kg/min'][v]], ['功率|Power', ['0 W', '300 W', '500 W', '800 W'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor spin', '螺杆推送|Screw push', '切成肉末|Cut to mince'],
    view: { cam: [-2.7, 3.2, 5.2], at: [-0.1, 1.2, -0.3] },
    steps: [
      { c: '肉块放在托盘上，电流进入右边的机身。|Meat waits on the tray. Current enters the body on the right.', chain: 0 },
      { c: '马达转动，齿轮让它变慢、变有力。|The motor spins and gears make it slower and stronger.', chain: 1, xray: true, cam: [-0.6, 2.6, 2.7], at: [0.65, 1.05, -0.3] },
      { c: '螺杆慢慢转，像传送带一样把肉往前推。|The screw turns and carries the meat forward like a conveyor.', chain: 2, xray: true, cam: [-1.7, 2.3, 2.6], at: [-0.4, 1.25, -0.3] },
      { c: '十字刀紧贴孔板旋转，肉一进小孔就被切断。|The cross knife spins against the plate and cuts the meat as it enters the holes.', chain: 3, xray: true, cam: [-3.3, 1.9, 1.4], at: [-0.95, 1.2, -0.3] },
      { c: '肉末像面条一样从孔里出来，可以做肉丸了。|Mince comes out like noodles, ready for meatballs.', chain: 3 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: -1.9, tile: '#e9eef3', top: '#b9b4aa' });
      var g = K.group([0, 0, -0.3]), sk = M.gloss('#c43d3a'), al = M.metal('#d3d7dc'), Y = 1.2;
      K.box(1.15, 1.45, 0.95, sk, [0.72, 0.8, 0], { p: g, shell: true, r: 0.2 }); K.box(1.17, 0.14, 0.97, M.black(), [0.72, 0.13, 0], { p: g, shell: true, r: 0.05 });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { K.cyl(0.07, 0.08, 0.06, M.rubber(), [0.72 + q[0] * 0.42, 0.03, q[1] * 0.34], { p: g }); });
      K.box(0.55, 0.4, 0.03, M.plastic('#2b3038'), [0.72, 1.05, 0.48], { p: g, shell: true }); var kn = knob(K, g, [0.72, 1.05, 0.52], 0.13, '#e9edf0'), led = K.led([0.72, 0.62, 0.49], '#35d07f', 0.03, { p: g });
      for (var i = 0; i < 6; i++) K.box(0.02, 0.5, 0.4, M.black(), [1.3, 0.5, 0], { p: g, shell: true, rx: 0 }).position.z = -0.25 + i * 0.1;
      for (i = 0; i < 6; i++) K.box(0.015, 0.3, 0.03, M.black(), [1.3, 0.6, -0.2 + i * 0.08], { p: g, shell: true });
      /* metal head */
      K.cyl(0.33, 0.33, 0.95, al, [-0.34, Y, 0], { p: g, rz: PI / 2, open: true, shell: true }); K.cyl(0.4, 0.4, 0.2, al, [-0.87, Y, 0], { p: g, rz: PI / 2, open: true, shell: true }); for (i = 0; i < 10; i++) K.box(0.2, 0.05, 0.1, al, [-0.87, Y + Math.cos(i * 0.628) * 0.41, Math.sin(i * 0.628) * 0.41], { p: g, shell: true, rx: i * 0.628 });
      K.torus(0.35, 0.03, al, [-0.97, Y, 0], { p: g, ry: PI / 2, shell: true });
      K.cyl(0.25, 0.22, 0.85, al, [-0.32, Y + 0.6, 0], { p: g, open: true, shell: true });
      /* tray */
      var ty = Y + 1.02; K.box(1.35, 0.03, 0.95, al, [-0.15, ty, 0], { p: g, r: 0.012 }); [-1, 1].forEach(function (s) { K.box(1.4, 0.16, 0.03, al, [-0.15, ty + 0.07, s * 0.48], { p: g, rx: s * 0.2 }); K.box(0.03, 0.16, 0.96, al, [-0.15 + s * 0.69, ty + 0.07, 0], { p: g, rz: -s * 0.2 }); });
      K.cyl(0.21, 0.21, 0.012, M.black(), [-0.32, ty + 0.018, 0], { p: g });
      var pushr = K.group([-0.32, ty + 0.45, 0], { p: g }); K.cyl(0.17, 0.17, 0.7, M.plastic('#f1f1ee'), null, { p: pushr }); K.cyl(0.26, 0.26, 0.06, M.plastic('#f1f1ee'), [0, 0.36, 0], { p: pushr });
      /* screw, knife, plate */
      var rot = K.group([-0.36, Y, 0], { p: g }), sw = K.group(null, { p: rot, rz: PI / 2 }); auger(K, sw, 0.12, 0.29, 0.95, 4, M.metal('#e3e6ea'));
      var kf = K.group([-0.53, 0, 0], { p: rot }); for (i = 0; i < 4; i++) { var kb = K.group(null, { p: kf, rx: i * PI / 2 }); K.box(0.03, 0.27, 0.09, M.chrome(), [0, 0.15, 0], { p: kb, r: 0.008 }); }
      K.cyl(0.03, 0.03, 0.2, M.chrome(), [-0.56, 0, 0], { p: rot, rz: PI / 2 });
      var pl = K.group([-0.95, Y, 0], { p: g }); K.cyl(0.335, 0.335, 0.05, M.metal('#b9bfc7'), null, { p: pl, rz: PI / 2 }); var holes = [];
      [[1, 0], [6, 0.115], [12, 0.225]].forEach(function (r) { for (var i = 0; i < r[0]; i++) { var t = i / r[0] * 2 * PI + r[1]; holes.push([Math.sin(t) * r[1], Math.cos(t) * r[1]]); } }); holes.forEach(function (h) { K.cyl(0.038, 0.038, 0.056, M.black(), [0, h[0], h[1]], { p: pl, rz: PI / 2, seg: 14, cast: false }); });
      /* motor and gears */
      var mo = K.motor([0.8, 0.65, 0], { p: g, r: 0.28, len: 0.5, axis: 'x' }), g1 = K.gear(0.09, 10, 0.09, M.brass(), [0.38, 0.65, 0], { p: g, ry: PI / 2 }), g2 = K.gear(0.28, 28, 0.08, al, [0.38, Y - 0.18, 0], { p: g, ry: PI / 2 }), g3 = K.gear(0.1, 11, 0.09, M.brass(), [0.28, Y - 0.18, 0], { p: g, ry: PI / 2 }), g4 = null;
      K.cyl(0.05, 0.05, 0.35, M.chrome(), [0.25, Y, 0], { p: g, rz: PI / 2 }); g4 = K.gear(0.16, 16, 0.09, al, [0.27, Y + 0.06, 0], { p: g, ry: PI / 2 });
      /* meat */
      var mg = chunk(0.13), mm = M.plastic('#b2353c'), ch = many(K, g, mg, mm, 26), sg = new T.SphereGeometry(0.043, 8, 6), sm = M.plastic('#dd6d6c'), NS = holes.length, NB = 20, st = many(K, g, sg, sm, NS * NB), hp = many(K, g, new T.TorusGeometry(0.1, 0.04, 6, 12), sm, 90);
      plate(K, g, 0.72, skin(K, '#fbfaf6'), [-1.12, 0.0, 0.05]);
      var a = 0, ph = 0, pr = 0;
      K.on(function () {
        var k = S.k * S.v / 3; a += S.dt * k * 7; mo.run(a * 5, k); g1.rotation.z = a * 5; g2.rotation.z = -a * 1.6; g3.rotation.z = -a * 1.6; g4.rotation.z = a; rot.rotation.x = a; kn.rotation.z = -S.v * 0.8; led.set(live(S)); ph += S.dt * k * 0.35;
        for (var i = 0; i < 26; i++) {
          if (i < 14) { ch.put(i, -0.75 + (i % 7) * 0.2 + (i % 7 > 0 && i % 7 < 4 ? 0.62 * (i % 2 ? 0 : 0) : 0), ty + 0.13 + (rnd(i) * 0.05), (i < 7 ? 0.32 : -0.32) + (rnd(i + 1) - 0.5) * 0.08, 1 + rnd(i + 2) * 0.3, 0.8, 1, i, i * 2, 0); continue; }
          if (S.step < 2) { ch.hide(i); continue; } var u = frac(ph + (i - 14) / 12), s = 0.95; if (u < 0.4) ch.put(i, -0.32, lerp(ty + 0.1, Y + 0.18, u / 0.4), 0, s, s, s, u * 5, i, 0); else { var w = (u - 0.4) / 0.6, t = a + i * 1.3; s = lerp(0.95, 0.5, w); ch.put(i, lerp(-0.2, -0.86, w), Y + Math.cos(t) * 0.2, Math.sin(t) * 0.2, s, s, s, u * 9, i, 0); }
        } ch.done();
        var out = S.step >= 3; if (!out) pr = 0; else pr += S.dt * k * 0.25; if (S.step === 4 && S.v) pr = Math.max(pr, 0.6);
        var reach = clamp(pr * 6), f = frac(ph * 5.5);
        for (var h = 0; h < NS; h++) for (var b = 0; b < NB; b++) { var id = h * NB + b, w2 = (b + f) / NB; if (!out || w2 > reach || !live(S) && w2 > 0.25) { st.hide(id); continue; } var x = -0.98 - 0.32 * Math.sin(Math.min(1, w2 * 1.6) * PI / 2), y0 = Y + holes[h][0], y = y0 - Math.pow(w2, 2) * (y0 - 0.25 - clamp(pr) * 0.25) * 1.0; st.put(id, x + Math.sin(w2 * 9 + h) * 0.02, y, holes[h][1] * (1 - w2 * 0.3) + Math.sin(w2 * 7 + h * 2) * 0.02, 0.95 + 0.1 * rnd(id), 1.35, 1); } st.done();
        for (i = 0; i < 90; i++) { if (i / 90 >= pr * 1.1) { hp.hide(i); continue; } var q = i / 90, t3 = rnd(i) * 6.28, r3 = Math.sqrt(rnd(i + 4)) * 0.42 * (1 - q * 0.65); hp.put(i, -1.22 + Math.cos(t3) * r3, 0.08 + q * 0.42, 0.03 + Math.sin(t3) * r3, 1, 1, 1, 1.57 + (rnd(i + 6) - 0.5), (rnd(i + 7) - 0.5), rnd(i) * 6); } hp.done();
        pushr.position.y = ty + (S.step < 2 ? 0.75 : 0.28 + 0.1 * Math.sin(S.t * 2) * k);
      });
      amps(K, S, [[1.15, 0.3, -0.35], [1.1, 0.8, 0.2], [0.72, 1.05, 0.4], [0.6, 0.8, 0.25], [0.75, 0.65, 0.1]], { p: g });
      liveMains(K, S, [-0.1 + 1.5, 1.75, -1.83], [[1.42, 0.9, -1.55], [1.5, 0.2, -1.15], [1.15, 0.3, -0.75]]);
      K.label('马达|Motor', [0.95, 0.95, -0.2], { xray: true }); K.label('螺杆|Screw', [-0.25, 1.5, 0], { xray: true }); K.label('十字刀|Cross knife', [-0.85, 1.55, 0], { xray: true }); K.label('孔板|Plate with holes', [-1.0, 0.85, 0.05], { from: 3 }); 
    }
  });

  /* ============================== 10. dishwasher ============================== */
  item({
    id: 'dishwasher', room: 'food', e: '🍽️', n: '洗碗机|Dishwasher',
    what: '用热水、洗涤剂和旋转喷水臂自动洗碗的机器。|A machine that washes dishes by itself with hot water, detergent and spinning spray arms.',
    how: '机器底部先放进几升水，加热管把水加热。水泵把热水压进两根喷水臂，水从斜斜的小孔喷出来，反推力让喷水臂自己转起来，每个盘子都被冲到。脏水流回底部，经过滤网再循环。最后排掉脏水，用干净热水冲洗，再烘干。|A few litres of water run into the bottom and an element heats them. A pump presses the hot water into two spray arms. It shoots out of slanted holes, and the push makes the arms spin by themselves, so every plate is hit. Dirty water drains to the bottom, passes a filter and goes round again. At the end the dirty water is pumped out, clean hot water rinses the dishes and they dry.',
    nums: [['功率|Power', '约 1200–2000 W|about 1200–2000 W'], ['水温|Water', '约 45–70°C|about 45–70°C'], ['每次用水|Water per wash', '约 9–15 升|about 9–15 L'], ['每次用电|Energy per wash', '约 0.7–1.3 度|about 0.7–1.3 kWh']],
    year: 1886, place: ['美国谢尔比维尔|Shelbyville, USA', 39.41, -88.79],
    hist: '1886 年，约瑟芬·科克伦（Josephine Cochrane）取得洗碗机专利，用水压而不是刷子来洗，因为她不想瓷器被碰坏。|In 1886 Josephine Cochrane patented a dishwasher that used water pressure instead of brushes, because she did not want her china chipped.',
    facts: ['喷水臂没有马达，是靠喷出的水把自己推着转。|The spray arms have no motor: the jets of water push them round.', '装满再洗，通常比在水龙头下慢慢冲更省水。|A full load usually uses less water than washing under a running tap.'],
    safety: '刀尖要朝下放；洗涤剂会灼伤，别让孩子碰；刚洗完时蒸汽和碗都很烫。|Put knives in point down. Detergent can burn, so keep it from children. Steam and dishes are very hot just after washing.',
    quiz: [
      ['什么让喷水臂转动？|What turns the spray arms?', ['一个小马达|A small motor', '喷水的反推力|The push of the water jets', '风|Wind'], 1, '水往一边喷，臂就往另一边转。|Water shoots one way and the arm turns the other.'],
      ['为什么用热水？|Why use hot water?', ['融化油脂|To melt grease', '让水变蓝|To make it blue', '听起来好听|It sounds nice'], 0, '热让油脂变软，更容易冲掉。|Heat softens fat so it washes off.'],
      ['脏水先经过什么再循环？|What does the water pass before it goes round again?', ['插头|The plug', '灯泡|A lamp', '滤网|A filter'], 2, '滤网挡住饭粒和菜渣。|The filter holds back food bits.']
    ],
    wiki: ['Dishwasher', '洗碗機'], media: 'dishwasher open racks dishes',
    ctrl: { n: '洗涤程序|Programme', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '节能 50°C|Eco 50°C', '标准 60°C|Normal 60°C', '强力 70°C|Heavy 70°C'] },
    out: function (v) { return [['水温|Water', ['—', '50°C', '60°C', '70°C'][v]], ['用水|Water used', ['0', '约 9 升|about 9 L', '约 12 升|about 12 L', '约 15 升|about 15 L'][v]], ['用电|Energy', ['0', '约 0.7 度|about 0.7 kWh', '约 1 度|about 1 kWh', '约 1.4 度|about 1.4 kWh'][v]]]; },
    chain: ['电能|Electricity', '热水|Hot water', '水压|Water pressure', '干净的碗|Clean dishes'],
    view: { cam: [2.6, 3.7, 5.4], at: [0, 1.2, -0.3], k: 0.95 },
    steps: [
      { c: '碗盘放好，关上门，电进入机器。|Load the dishes, close the door, and power enters the machine.', chain: 0 },
      { c: '水流到底部，弯弯的加热管发红，把水加热。|Water collects at the bottom and the curved element glows and heats it.', chain: 1, xray: true, cam: [2.0, 1.9, 2.9], at: [0, 0.6, -0.8] },
      { c: '水泵的马达把热水压上去，送到两根喷水臂。|The pump motor pushes the hot water up to two spray arms.', chain: 2, xray: true, cam: [-2.2, 1.7, 3.2], at: [0, 0.85, -0.8] },
      { c: '水柱的反推力让喷水臂旋转，把油污从每个盘子上冲掉。|The jets push the arms round and blast the grease off every plate.', chain: 2, xray: true, cam: [2.0, 2.4, 3.6], at: [0, 1.25, -0.8] },
      { c: '打开门，热气冒出来，碗盘又干净又亮！|Open the door: warm steam rolls out and the dishes shine!', chain: 3 }
    ],
    sound: 'water', loud: function (S) { return S.v && S.step >= 2 && S.step < 4 ? S.k * (0.4 + S.v * 0.18) : 0; },
    build: function (K, S) {
      var M = K.m; K.room('room', { wall: -1.95, paint: '#e6ecea', floor: '#b79b7c' });
      var g = K.group([0, 0.06, -0.85]), W = 1.75, HH = 2.4, D = 1.5, sk = skin(K, '#d5dbe0'), inn = M.metal('#dfe4e8', { roughness: 0.4, metalness: 0.6 });
      cab(K, W, HH, D, 0.06, sk, g); K.box(W + 0.12, 0.09, D + 0.16, M.wood('#a9794c'), [0, HH + 0.05, 0.03], { p: g, shell: true });
      hideX(K, S, K.box(W - 0.14, 0.03, D - 0.1, inn, [0, 0.42, 0], { p: g })); hideX(K, S, K.box(W - 0.14, HH - 0.5, 0.02, inn, [0, 1.4, -D / 2 + 0.08], { p: g })); [-1, 1].forEach(function (s) { hideX(K, S, K.box(0.02, HH - 0.5, D - 0.1, inn, [s * (W / 2 - 0.075), 1.4, 0], { p: g })); });
      hideX(K, S, K.box(W - 0.04, 0.3, 0.05, M.black(), [0, 0.17, D / 2 - 0.08], { p: g }));
      /* door hinged at the bottom */
      var dr = K.group([0, 0.36, D / 2], { p: g }); K.box(W, HH - 0.34, 0.1, sk, [0, (HH - 0.34) / 2, 0.05], { p: dr, shell: true, r: 0.03 }); hideX(K, S, K.box(W - 0.18, HH - 0.5, 0.03, inn, [0, (HH - 0.36) / 2, -0.012], { p: dr }));
      hideX(K, S, K.box(W, 0.26, 0.03, M.plastic('#2b323b'), [0, HH - 0.5, 0.108], { p: dr })); K.rod([-0.55, HH - 0.74, 0.18], [0.55, HH - 0.74, 0.18], 0.032, M.chrome(), { p: dr }); [-0.5, 0.5].forEach(function (x) { K.rod([x, HH - 0.74, 0.1], [x, HH - 0.74, 0.18], 0.022, M.chrome(), { p: dr }); });
      K.screen(0.5, 0.15, function (c, w, h) { c.fillStyle = '#0c141c'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fe8ff'; c.font = '700 112px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(live(S) ? ['', '50°C', '60°C', '70°C'][S.v] : 'OFF', w / 2, h / 2 + 6); }, [0.4, HH - 0.5, 0.127], { p: dr });
      [-0.6, -0.42, -0.24].forEach(function (x) { K.cyl(0.05, 0.05, 0.02, M.chrome(), [x, HH - 0.5, 0.13], { p: dr, rx: PI / 2 }); });
      hideX(K, S, K.box(0.4, 0.26, 0.03, M.plastic('#c5ced6'), [0.25, 1.1, -0.035], { p: dr }));
      /* racks */
      var wm = M.metal('#8fa3b5'), dirt = skin(K, '#f4ecd9');
      function rack(y) {
        var r = K.group([0, y, 0], { p: g }), w = W / 2 - 0.14, d = D / 2 - 0.14;
        [0, 0.26].forEach(function (h) { K.rod([-w, h, d], [w, h, d], 0.014, wm, { p: r }); K.rod([-w, h, -d], [w, h, -d], 0.014, wm, { p: r }); K.rod([-w, h, -d], [-w, h, d], 0.014, wm, { p: r }); K.rod([w, h, -d], [w, h, d], 0.014, wm, { p: r }); });
        for (var i = 0; i < 9; i++) { var x = -w + i * w / 4; K.rod([x, 0, -d], [x, 0, d], 0.009, wm, { p: r, cast: false }); K.rod([x, 0, d], [x, 0.26, d], 0.009, wm, { p: r, cast: false }); }
        [-1, 1].forEach(function (s) { K.cyl(0.04, 0.04, 0.03, M.white(), [s * (w + 0.02), -0.02, 0.35], { p: r, rz: PI / 2 }); }); return r;
      }
      var r1 = rack(0.72), r2 = rack(1.55), i;
      for (i = 0; i < 7; i++) plate(K, r1, 0.36, dirt, [-0.56 + i * 0.15, 0.4, 0.28 - (i % 2) * 0.02], { rz: PI / 2 - 0.12 }).userData.dirty = true;
      for (i = 0; i < 5; i++) plate(K, r1, 0.27, i % 2 ? skin(K, '#9ed0d8') : dirt, [-0.56 + i * 0.17, 0.3, -0.34], { rz: PI / 2 - 0.12 }).userData.dirty = !(i % 2);
      K.box(0.22, 0.34, 0.5, M.glass('#c9d6df', 0.5), [0.6, 0.18, -0.1], { p: r1 }); for (i = 0; i < 7; i++) { var fx = 0.55 + (i % 2) * 0.1, fz = -0.3 + i * 0.07; K.rod([fx, 0.1, fz], [fx, 0.55, fz], 0.013, M.chrome(), { p: r1 }); K.ball(0.04, M.chrome(), [fx, 0.58, fz], { p: r1, s: [0.7, 1.4, 0.3] }); }
      function mug(x, z, c) { K.lathe([[0.13, 0], [0.15, 0.02], [0.14, 0.3], [0.01, 0.31]], M.ceramic(c), [x, 0.02, z], { p: r2, seg: 24 }); K.torus(0.075, 0.018, M.ceramic(c), [x + 0.15, 0.16, z], { p: r2 }); }
      mug(-0.5, 0.36, '#e8735c'); mug(-0.08, 0.36, '#f4c94e'); mug(0.34, 0.36, '#6fb7d8'); mug(-0.5, -0.05, '#7dc48a');
      [[-0.1, -0.05], [0.18, -0.05], [0.48, -0.05], [-0.5, -0.42], [-0.2, -0.42], [0.1, -0.42]].forEach(function (p) { K.lathe([[0.12, 0], [0.13, 0.01], [0.1, 0.4], [0.01, 0.41]], M.glass('#dff1f8', 0.4), [p[0], 0.02, p[1]], { p: r2, seg: 22 }); });
      /* spray arms + heater + pump */
      function arm(y) { var a = K.group([0, y, 0], { p: g }); K.box(1.2, 0.05, 0.13, M.metal('#b7c4cf'), null, { p: a, r: 0.02 }); K.cyl(0.09, 0.09, 0.09, M.plastic('#54606c'), null, { p: a }); for (var i = 0; i < 6; i++) K.cyl(0.018, 0.018, 0.012, M.black(), [-0.52 + i * 0.208, 0.03, 0.02], { p: a, seg: 8, cast: false }); return a; }
      var a1 = arm(0.6), a2 = arm(1.42), hm = K.m.glow('#ff5a1f', 0); hm.metalness = 0.6; var ht = K.torus(0.55, 0.026, hm, [0, 0.49, 0], { p: g, rx: PI / 2 }); ht.scale.set(1.1, 0.95, 1);
      var wat = K.box(W - 0.2, 0.1, D - 0.24, M.water(0.5), [0, 0.49, 0], { p: g }); K.cyl(0.2, 0.2, 0.03, M.metal('#7f8a94'), [0.35, 0.445, 0.3], { p: g });
      var mo = K.motor([-0.3, 0.2, -0.15], { p: g, r: 0.17, len: 0.36, axis: 'x' }), imp = K.blades(6, 0.03, 0.12, 0.1, 0.5, M.plastic('#e8b23c'), [0.08, 0.2, -0.15], { p: g, ry: PI / 2 }); K.cyl(0.17, 0.17, 0.16, M.glass('#b8c9d6', 0.35), [0.08, 0.2, -0.15], { p: g, rz: PI / 2 });
      var pg = M.glass('#a8d4ef', 0.45), pA = [[0.35, 0.44, 0.3], [0.35, 0.2, 0.2], [0.16, 0.2, -0.15]], pB = [[0.1, 0.34, -0.15], [0, 0.45, -0.05], [0, 0.6, 0]], pC = [[0.1, 0.3, -0.3], [0.1, 0.35, -0.66], [0.1, 1.35, -0.66], [0, 1.42, -0.3], [0, 1.42, 0]];
      [pA, pB, pC].forEach(function (q) { K.tube(q, 0.045, pg, { p: g }); });
      function run() { return S.v && S.on && S.step < 4 ? S.k * (0.45 + S.v * 0.18) : 0; }
      function jets() { return S.step >= 2 ? run() : 0; }
      [pA, pB, pC].forEach(function (q, i) { stream(K, S, q, { c: '#2f9dff', size: 0.13, n: [8, 6, 20][i], p: g, tex: 'drop', x: true, top: true, when: function () { return jets() > 0; }, sp: function () { return jets() * 2; } }); });
      var an = 0;
      [[a1, 0.62, 0.95, 1], [a2, 1.44, 0.75, -1.2]].forEach(function (q, qi) {
        var jp = K.particles(130, '#1a86f0', 0.095, function (i, v) { var k = jets(); if (i >= 130 * k) return false; var u = frac(S.t * 1.7 + rnd(i)), r = -0.52 + (i % 6) * 0.208, t = an * q[3] - u * 0.5 * q[3], c = Math.cos(t), s = -Math.sin(t); v.set(c * r * (1 + u * 0.12), q[1] + u * q[2] * (0.8 + k * 0.25), s * r * (1 + u * 0.12)); v.x += (rnd(i + 2) - 0.5) * u * 0.12; }, { p: g, tex: 'drop', o: 0.95 }); jp.material.depthTest = false; jp.renderOrder = 6;
      });
      K.particles(50, '#9ccff5', 0.06, function (i, v) { if (i >= 60 * jets()) return false; var u = frac(S.t * 0.9 + rnd(i)); v.set((rnd(i + 1) - 0.5) * 1.4, 2.25 - u * u * 1.7, (rnd(i + 2) - 0.5) * 1.1); }, { p: g, tex: 'drop' });
      K.bubbles([0, 0.52, -0.85], 0.6, 0.16, function () { return run() * 0.8; }, { n: 40, size: 0.09 });
      var op = smooth(S, function () { return S.step === 4 ? 1 : 0; }), pr = 0, w0 = new T.Color('#b08a48'), w1 = new T.Color('#fbfaf6');
      K.on(function () {
        an += S.dt * jets() * 5; a1.rotation.y = an; a2.rotation.y = -an * 1.2; var ma = S.t * 14; mo.run(jets() > 0 ? ma : 0, jets()); imp.rotation.z = jets() > 0 ? ma : 0;
        var o = op(); dr.rotation.x = o * PI / 2; r1.position.z = o * 0.95; r2.position.z = o * 0.55; K.heat(ht, run() > 0 ? S.k * (0.35 + S.v * 0.2) : 0); wat.visible = S.on && S.v > 0 && S.step < 4;
        if (S.step < 3) pr = 0; else pr = clamp(pr + S.dt * S.v * 0.07 * S.k); if (S.step === 4 && S.v) pr = 1; r1.children.forEach(function (m) { if (m.userData.dirty) m.material.color.copy(dirt.color); }); dirt.color.copy(w0).lerp(w1, pr);
      });
      K.steam([0, 1.6, 0.0], function () { return S.step === 4 && S.v ? 0.3 + S.v * 0.22 : 0; }, { h: 1.7, r: 0.6, n: 46, size: 0.5, o: 0.3 });
      amps(K, S, [[0.7, 0.2, -0.65], [0.2, 0.12, -0.5], [-0.3, 0.12, -0.3], [-0.3, 0.2, -0.15]], { p: g, when: function () { return run() > 0; } }); amps(K, S, [[0.7, 0.2, -0.65], [0.72, 0.4, -0.3], [0.6, 0.49, 0]], { p: g, when: function () { return run() > 0; } });
      liveMains(K, S, [1.4, 0.95, -1.88], [[1.4, 0.35, -1.7], [1.1, 0.2, -1.65], [0.7, 0.26, -1.5]]);
      K.label('加热管|Heating element', [0.55, 0.62, -0.3], { xray: true, to: 2 }); K.label('水泵|Pump', [-0.2, 0.2, -0.8], { xray: true, to: 2 }); K.label('喷水臂|Spray arm', [0.45, 1.5, -0.5], { xray: true, from: 2 }); K.label('滑出的碗架|Racks slide out', [-0.4, 1.35, 0.6], { from: 4 });
    }
  });

  /* ============================== 11. washing machine ============================== */
  item({
    id: 'washing-machine', room: 'clean', e: '🧺', n: '洗衣机|Washing machine',
    what: '用水、洗衣液和旋转的滚筒把衣服洗干净，再把水甩出去。|A turning drum washes clothes with water and detergent, then flings the water out.',
    how: '进水阀打开，水和洗衣液流进外桶。马达通过皮带带动滚筒慢慢转，筒里的凸条把衣服带到高处，再"啪"地摔下来，污垢就被敲打出来。脱水时滚筒转得飞快，衣服被压在筒壁上，水却能穿过小孔飞出去，再由水泵排走。|An inlet valve opens and water with detergent runs into the tub. The motor turns the drum slowly through a belt. Ribs in the drum carry the clothes up and let them flop down, which knocks the dirt out. For the spin the drum turns very fast: clothes are pressed against the wall, but water escapes through the holes and a pump drains it away.',
    nums: [['洗涤转速|Wash speed', '约 40–60 转/分|about 40–60 rpm'], ['脱水转速|Spin speed', '约 800–1400 转/分|about 800–1400 rpm'], ['每次用水|Water per load', '约 40–70 升|about 40–70 L'], ['功率（加热时）|Power (heating)', '约 2000 W|about 2000 W']],
    year: 1908, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '1908 年前后，芝加哥一家公司开始推出电动滚筒洗衣机，是早期的电动洗衣机之一。|Around 1908 a Chicago company brought out an electric washing machine with a drum, one of the early ones.',
    facts: ['底部装着很重的水泥块，脱水时机器才不会"走路"。|A heavy concrete block inside stops the machine from walking about during the spin.', '滚筒门是锁着的：里面有水或还在转时打不开。|The door stays locked while there is water inside or the drum is turning.'],
    safety: '开机前先看看里面有没有小孩或宠物；洗衣机不用时把门关好，洗衣球要放在孩子拿不到的地方。|Check for children or pets before starting. Keep the door shut when not in use, and detergent pods out of reach.',
    quiz: [
      ['脱水时水从哪里出去？|Where does the water go during the spin?', ['穿过滚筒的小孔|Through the holes in the drum', '从插头|Out of the plug', '变成空气|It becomes air'], 0, '衣服过不去，水可以。|Clothes cannot pass, but water can.'],
      ['洗的时候为什么转得慢？|Why does it turn slowly while washing?', ['省时间|To save time', '衣服能掉下来拍打|So clothes can drop and flop', '怕吵|It is shy'], 1, '转太快衣服就贴在筒壁，不会翻滚。|Too fast and the clothes stick to the wall and do not tumble.'],
      ['为什么有水泥块？|Why is there a concrete block?', ['装饰|Decoration', '加热|Heating', '减少震动|To reduce shaking'], 2, '重量让机器站得稳。|The weight keeps the machine steady.']
    ],
    wiki: ['Washing machine', '洗衣机'], media: 'front loading washing machine',
    ctrl: { n: '滚筒速度|Drum speed', min: 0, max: 4, step: 1, val: 2, names: ['停|Stop', '轻柔 35|Gentle 35', '洗涤 50|Wash 50', '脱水 800|Spin 800', '强力 1200|Spin 1200'] },
    out: function (v) { return [['滚筒|Drum', [0, 35, 50, 800, 1200][v] + ' 转/分|' + [0, 35, 50, 800, 1200][v] + ' rpm'], ['衣服|Clothes', ['不动|still', '轻轻翻滚|tumble gently', '举高再摔下|lifted and dropped', '贴在筒壁|pinned to the wall', '压得很紧|pressed hard'][v]], ['水|Water', ['—', '在桶里|in the tub', '在桶里|in the tub', '被甩出去|flung out', '几乎甩干|almost all out'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor spin', '滚筒翻滚|Drum tumbling', '甩掉水|Water flung out'],
    view: { cam: [2.3, 2.6, 5.5], at: [0, 1.28, -0.6] },
    steps: [
      { c: '衣服放进去，关好门。插头送来电，进水管送来水。|Clothes in, door shut. The plug brings power and the hose brings water.', chain: 0 },
      { c: '电流让底部的马达转动。|Current turns the motor at the bottom.', chain: 1, xray: true, cam: [3.6, 1.5, 1.5], at: [0, 0.85, -0.9] },
      { c: '皮带把马达的转动传给大皮带轮，带动滚筒。|A belt carries the motor spin to the big pulley, which turns the drum.', chain: 1, xray: true, cam: [3.4, 2.2, 0.9], at: [0, 1.1, -1.0] },
      { c: '衣服被带到高处再摔下来，水和泡沫把污垢冲走。|Clothes are lifted and flop down; water and suds carry the dirt away.', chain: 2, xray: true, cam: [1.0, 1.9, 4.0], at: [0, 1.3, -0.6] },
      { c: '现在把滑杆推到"脱水"：衣服贴在筒壁，水从小孔飞出去！|Now push the slider to Spin: clothes stick to the wall and water flies out of the holes!', chain: 3, d: 10 }
    ],
    sound: 'motor', loud: function (S) { return S.k * [0, 0.12, 0.18, 0.6, 0.9][S.v]; },
    build: function (K, S) {
      var M = K.m; K.room('bath', { wall: -2.0, tile: '#e3eef5' });
      var g = K.group([0, 0.08, -0.7]), W = 1.95, HH = 2.5, D = 1.5, sk = skin(K, '#f5f7f8'), cy = 1.3, R = 0.74;
      cab(K, W, HH, D, 0.05, sk, g); holed(K, g, W, HH - 0.36, 0.05, 0.62, cy, sk, D / 2 - 0.05); K.box(W, 0.36, 0.06, M.gloss('#e6ebef'), [0, HH - 0.18, D / 2 - 0.02], { p: g, shell: true });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { K.cyl(0.08, 0.09, 0.1, M.black(), [q[0] * 0.78, -0.03, q[1] * 0.55], { p: g }); });
      K.box(0.55, 0.25, 0.03, M.white(), [-0.63, HH - 0.18, D / 2 + 0.02], { p: g, shell: true }); K.box(0.2, 0.03, 0.03, M.metal(), [-0.63, HH - 0.27, D / 2 + 0.04], { p: g });
      var kn = knob(K, g, [0.02, HH - 0.18, D / 2 + 0.05], 0.13, '#c7ced5');
      K.screen(0.5, 0.18, function (c, w, h) { c.fillStyle = '#0c141c'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fe8ff'; c.font = '700 120px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(live(S) ? [0, 35, 50, 800, 1200][S.v] + ' rpm' : '--', w / 2, h / 2 + 6); }, [0.58, HH - 0.18, D / 2 + 0.02], { p: g });
      K.box(0.4, 0.26, 0.02, M.plastic('#e1e6ea'), [0.62, 0.24, D / 2 + 0.005], { p: g, shell: true });
      /* round door */
      K.torus(0.62, 0.085, M.chrome(), [0, cy, D / 2 + 0.03], { p: g }); K.torus(0.52, 0.05, M.plastic('#49535e'), [0, cy, D / 2 + 0.05], { p: g }); K.dome(0.5, M.glass('#bcd8e6', 0.2), [0, cy, D / 2 + 0.03], { p: g, rx: PI / 2 }).scale.y = 0.35; K.box(0.08, 0.24, 0.07, M.chrome(), [0.66, cy, D / 2 + 0.1], { p: g });
      K.torus(0.6, 0.05, M.rubber('#6d747c'), [0, cy, D / 2 - 0.1], { p: g });
      /* tub (see-through), drum */
      var tub = K.group([0, cy, -0.05], { p: g }); K.cyl(R + 0.1, R + 0.1, 1.05, M.plastic('#aab6c0'), null, { p: tub, rx: PI / 2, open: true, shell: true }); K.cyl(R + 0.1, R + 0.1, 0.03, M.plastic('#aab6c0'), [0, 0, -0.53], { p: tub, rx: PI / 2, shell: true });
      var dm = drumMat(K), drum = K.group([0, cy, -0.05], { p: g }), dc = K.cyl(R, R, 0.92, dm, null, { p: drum, rx: PI / 2, open: true, cast: false }); K.cyl(R, R, 0.02, M.metal('#cfd5da'), [0, 0, -0.46], { p: drum, rx: PI / 2, cast: false }); dc.receiveShadow = false;
      for (var i = 0; i < 3; i++) { var rb = K.group(null, { p: drum, rz: i * 2.094 }); K.box(0.14, 0.13, 0.85, M.plastic('#dfe5ea'), [0, -R + 0.05, 0], { p: rb, r: 0.05 }); }
      var tum = clothes(K, K.group([0, cy, -0.05], { p: g }), ['#e2574c', '#3f7fd0', '#f4c542', '#ffffff', '#58b07a', '#8a62b8'], R, 0.05);
      /* water in the tub */
      var seg = [], lv = -0.36; for (i = 0; i <= 24; i++) { var t0 = Math.asin(lv / (R + 0.04)), t = PI - t0 + (PI + 2 * t0) * i / 24; seg.push([Math.cos(t) * (R + 0.04), Math.sin(t) * (R + 0.04)]); }
      var wat = K.extrude(seg, 0.95, M.water(0.42), [0, cy, -0.05], { p: g, bevel: 0 });
      /* motor, belt, pulley, spring, block, pump */
      var mo = K.motor([0.35, 0.34, -0.3], { p: g, r: 0.2, len: 0.42, axis: 'z' }), z = -0.66, p1 = K.cyl(0.07, 0.07, 0.07, M.iron(), [0.35, 0.34, z], { p: g, rx: PI / 2 }), p2 = K.group([0, cy, z], { p: g });
      K.torus(0.5, 0.035, M.metal('#aeb6be'), null, { p: p2 }); for (i = 0; i < 5; i++) { var q = i * 1.257; K.rod([0, 0, 0], [Math.cos(q) * 0.5, Math.sin(q) * 0.5, 0], 0.035, M.metal('#aeb6be'), { p: p2 }); } K.cyl(0.07, 0.07, 0.25, M.chrome(), [0, cy, -0.6], { p: g, rx: PI / 2 });
      var dx = 0.35, dy = 0.34 - cy, L = Math.hypot(dx, dy), th = Math.atan2(dy, dx), be = Math.acos((0.54 - 0.09) / L), bp = []; for (i = 0; i <= 22; i++) { t = th + be + (2 * PI - 2 * be) * i / 22; bp.push([Math.cos(t) * 0.54, cy + Math.sin(t) * 0.54, z]); } for (i = 0; i <= 8; i++) { t = th - be + 2 * be * i / 8; bp.push([0.35 + Math.cos(t) * 0.09, 0.34 + Math.sin(t) * 0.09, z]); } bp.push(bp[0]);
      K.tube(bp, 0.022, M.rubber('#22262c'), { p: g, seg: 100 }); function rp() { return S.k * [0, 0.12, 0.17, 0.75, 1][S.v]; }
      stream(K, S, bp, { c: '#ffffff', size: 0.09, n: 22, p: g, x: true, top: true, tex: 'soft', when: live, sp: function () { return rp() * 5; } });
      [-0.55, 0.55].forEach(function (x) { K.coil([x, 2.2, -0.05], 0.05, 0.36, 7, 0.013, M.iron(), { p: g }); K.rod([x * 1.2, 0.1, 0.2], [x * 0.85, 0.75, 0.05], 0.035, M.iron(), { p: g }); });
      K.box(0.9, 0.16, 0.4, M.matte('#a7a39b'), [0, cy + 0.93, 0.15], { p: g });
      var pump = K.group([-0.45, 0.22, 0.25], { p: g }); K.cyl(0.13, 0.13, 0.15, M.plastic('#4f8fc0'), null, { p: pump }); K.tube([[0, cy - 0.84 - 0.22, -0.3], [-0.0, 0.25, -0.15], [0, 0, 0]], 0.04, M.rubber('#4a5058'), { p: pump }).position.x = 0.0;
      K.tube([[-0.45, 0.22, 0.25], [-0.75, 0.25, -0.2], [-0.8, 0.5, -0.7], [-0.95, 1.6, -1.05], [-1.35, 1.7, -1.2], [-1.4, 1.45, -1.22]], 0.045, M.plastic('#8d99a5'), { p: g });
      K.tube([[0.6, HH - 0.2, -0.75], [0.75, HH + 0.1, -0.95], [1.1, HH - 0.1, -1.15], [1.15, 2.0, -1.22]], 0.035, M.plastic('#5a87b8'), { p: g }); K.cyl(0.06, 0.06, 0.18, M.chrome(), [1.15, 1.98, -1.22], { p: g });
      var inl = [[0.6, HH - 0.2, -0.75], [0.2, HH - 0.2, -0.4], [-0.6, HH - 0.22, 0.3], [-0.5, HH - 0.5, 0.2], [-0.45, cy + 0.6, 0.1]]; K.tube(inl, 0.035, M.glass('#a8d4ef', 0.5), { p: g });
      stream(K, S, inl, { c: '#2f9dff', size: 0.13, n: 18, p: g, tex: 'drop', x: true, top: true, when: function () { return S.step >= 1 && S.step <= 2 && S.v > 0; }, sp: function () { return 1.4; } });
      stream(K, S, [[-0.45, 0.45, -0.05], [-0.45, 0.22, 0.25], [-0.75, 0.25, -0.2], [-0.8, 0.5, -0.7], [-0.95, 1.6, -1.05], [-1.35, 1.7, -1.2]], { c: '#2f9dff', size: 0.13, n: 24, p: g, tex: 'drop', x: true, top: true, when: function () { return S.on && S.v >= 3; }, sp: function () { return 1.8; } });
      var ph = 0, ang = 0, pin = 0;
      K.on(function () {
        var fast = S.v >= 3 && S.on ? 1 : 0, sp = S.k * [0, 0.28, 0.4, 0, 0][S.v]; pin += (fast - pin) * Math.min(1, S.dt * 2.2); ph += S.dt * sp * (1 - pin); ang += S.dt * S.k * [0, 3.2, 4.6, 15, 22][S.v];
        drum.rotation.z = ang; p2.rotation.z = ang; mo.run(ang * 3.1, live(S) ? S.k : 0); tum(ph, ang, pin, S.k); kn.rotation.z = -S.v * 0.8; wat.visible = S.on && pin < 0.4 && S.v > 0; g.position.x = pin > 0.5 ? Math.sin(S.t * 60) * 0.006 : 0;
      });
      /* suds and flying water */
      K.particles(46, '#ffffff', 0.12, function (i, v) { if (!S.on || S.v === 0 || pin > 0.4 || S.step < 2) return false; v.set((rnd(i) - 0.5) * 1.15, cy + lv + 0.03 + Math.sin(S.t * 3 + i) * 0.03 + rnd(i + 3) * 0.08, rnd(i + 2) * 0.95 - 0.5); }, { p: g, tex: 'drop', o: 0.9 });
      K.particles(110, '#45a8f5', 0.08, function (i, v) { if (pin < 0.5 || S.v < 3 || i >= (S.v === 4 ? 110 : 70)) return false; var u = frac(S.t * 2.2 + rnd(i)), a = rnd(i + 2) * 6.28 + ang * 0.1, r = 0.62 + u * 0.24; v.set(Math.cos(a) * r - Math.sin(a) * u * 0.2, cy + Math.sin(a) * r + Math.cos(a) * u * 0.2, (rnd(i + 4) - 0.5) * 0.9); }, { p: g, tex: 'drop', o: 0.9 });
      amps(K, S, [[0.8, 0.4, -0.7], [0.8, 2.25, -0.3], [0.1, 2.3, 0.6], [0.85, 2.1, 0.5], [0.85, 0.35, 0.1], [0.35, 0.34, -0.2]], { p: g });
      liveMains(K, S, [1.42, 0.95, -1.93], [[1.42, 0.45, -1.75], [1.2, 0.3, -1.6], [0.8, 0.48, -1.42]]);
      K.label('马达|Motor', [0.55, 0.45, -0.8], { xray: true, to: 2 }); K.label('皮带轮|Belt and pulley', [0, 1.9, -1.35], { xray: true, to: 2 }); K.label('水泥块|Concrete block', [0, 2.4, -0.4], { xray: true, from: 3 }); K.label('滚筒|Drum', [-0.6, 1.3, -0.5], { xray: true, from: 3 });
    }
  });

  /* ============================== 12. dryer ============================== */
  item({
    id: 'dryer', room: 'clean', e: '🌬️', n: '烘干机|Clothes dryer',
    what: '一边翻滚衣服，一边吹热风，把水变成水汽带走。|It tumbles clothes in hot air and carries the water away as vapour.',
    how: '风扇把房间的空气吸进来，经过发红的电热丝变成热风，吹进滚筒。热风让衣服里的水蒸发成水汽，滚筒不停翻动，让每一面都吹到。潮湿的空气先穿过绒毛滤网，再从排气管出去。现在很多机型用热泵，把热回收再用，更省电。|A fan pulls in room air. It passes glowing heater coils and blows hot into the drum. The heat turns the water in the clothes into vapour, while the drum keeps turning so every side gets air. The damp air passes a lint filter and leaves through the duct. Many modern models use a heat pump, which recycles the heat and saves power.',
    nums: [['功率（电热式）|Power (heater type)', '约 1800–3000 W|about 1800–3000 W'], ['功率（热泵式）|Power (heat pump)', '约 600–900 W|about 600–900 W'], ['热风温度|Air temperature', '约 50–75°C|about 50–75°C'], ['烘一桶|One load', '约 1–2.5 小时|about 1–2.5 h']],
    year: 1892, place: ['美国代顿|Dayton, USA', 39.76, -84.19],
    hist: '1892 年，乔治·桑普森（George T. Sampson）在代顿取得改良干衣机的专利，用炉子的热来烘衣服；电动款在 20 世纪才普及。|In 1892 George T. Sampson of Dayton patented an improved clothes dryer that used heat from a stove. Electric ones became common in the 1900s.',
    facts: ['滤网上的绒毛是衣服掉下的小纤维。|The fluff on the filter is tiny fibres shed by your clothes.', '在马来西亚，大太阳底下晒衣服是免费的烘干机！|In Malaysia the hot sun is a free clothes dryer!'],
    safety: '每次用完都要清理绒毛滤网，绒毛堆积会着火；沾了油的抹布不能烘。|Clean the lint filter after every load, because built-up lint can catch fire. Never dry cloths with oil on them.',
    quiz: [
      ['衣服里的水变成了什么？|What does the water in the clothes become?', ['冰|Ice', '水汽|Water vapour', '油|Oil'], 1, '热让水蒸发，被风带走。|Heat makes it evaporate and the air carries it off.'],
      ['为什么要清理滤网？|Why clean the filter?', ['绒毛会挡风还可能着火|Lint blocks air and can burn', '让衣服变色|To dye clothes', '让它更重|To make it heavier'], 0, '干绒毛很容易燃烧。|Dry lint burns very easily.'],
      ['哪种烘干机比较省电？|Which dryer uses less power?', ['门最大的|The one with the biggest door', '最吵的|The loudest one', '热泵式|The heat pump type'], 2, '它把热回收再用。|It uses the same heat again.']
    ],
    wiki: ['Clothes dryer', '干衣机'], media: 'tumble dryer laundry',
    ctrl: { n: '热风温度|Air heat', min: 0, max: 3, step: 1, val: 2, names: ['冷风|No heat', '低温|Low', '中温|Medium', '高温|High'] },
    out: function (v) { return [['热风|Air', ['约 28°C|about 28°C', '约 50°C|about 50°C', '约 62°C|about 62°C', '约 75°C|about 75°C'][v]], ['需要时间|Time', ['很久|very long', '约 2.5 小时|about 2.5 h', '约 1.5 小时|about 1.5 h', '约 1 小时|about 1 h'][v]], ['功率|Power', ['200 W', '1200 W', '2000 W', '2800 W'][v]]]; },
    chain: ['电能|Electricity', '电热丝发热|Heater glows', '热风|Hot air', '水汽飞走|Vapour leaves'],
    view: { cam: [2.7, 2.7, 5.4], at: [0.12, 1.3, -0.6] },
    steps: [
      { c: '湿衣服放进滚筒，接通电源。|Wet clothes go into the drum and the power is connected.', chain: 0 },
      { c: '背后的电热丝通电发红，空气经过时变热。|The heater coil at the back glows and warms the air that passes.', chain: 1, xray: true, cam: [-3.0, 1.7, 1.9], at: [-0.1, 1.0, -0.8] },
      { c: '马达带动风扇和滚筒，热风（红色）穿过翻滚的衣服。|The motor drives the fan and the drum. Hot air (red) blows through the tumbling clothes.', chain: 2, xray: true, cam: [-1.6, 2.4, 3.6], at: [0, 1.2, -0.7] },
      { c: '水变成水汽离开衣服，绒毛被滤网留住。|Water leaves the clothes as vapour, and the filter catches the lint.', chain: 3, xray: true, cam: [1.6, 1.7, 3.6], at: [0.1, 1.1, -0.5] },
      { c: '潮湿的热气从银色排气管出去，衣服又干又暖又松软。|Damp warm air leaves through the silver duct, and the clothes are dry, warm and fluffy.', chain: 3 }
    ],
    sound: 'air', loud: function (S) { return S.k * 0.45; },
    build: function (K, S) {
      var M = K.m; K.room('room', { wall: -2.0, paint: '#f0e3d4', floor: '#bca88f' });
      var g = K.group([-0.12, 0.08, -0.75]), W = 1.9, HH = 2.35, D = 1.45, sk = skin(K, '#4b5663'), cy = 1.18, R = 0.72;
      cab(K, W, HH, D, 0.05, sk, g); holed(K, g, W, HH - 0.02, 0.05, 0.56, cy, sk, D / 2 - 0.05); K.box(W, 0.06, D, M.gloss('#5d6977'), [0, HH + 0.01, 0], { p: g, shell: true });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { K.cyl(0.08, 0.09, 0.1, M.black(), [q[0] * 0.75, -0.03, q[1] * 0.52], { p: g }); });
      /* square door frame with a round window */
      var fr = K.group([0, cy, D / 2 + 0.03], { p: g }); var s = new T.Shape(), c4 = 0.7, rr = 0.16; s.moveTo(-c4 + rr, -c4); s.lineTo(c4 - rr, -c4); s.quadraticCurveTo(c4, -c4, c4, -c4 + rr); s.lineTo(c4, c4 - rr); s.quadraticCurveTo(c4, c4, c4 - rr, c4); s.lineTo(-c4 + rr, c4); s.quadraticCurveTo(-c4, c4, -c4, c4 - rr); s.lineTo(-c4, -c4 + rr); s.quadraticCurveTo(-c4, -c4, -c4 + rr, -c4); var ho = new T.Path(); ho.absarc(0, 0, 0.5, 0, 2 * PI, true); s.holes.push(ho);
      K.mesh(new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 30 }), M.metal('#c4ccd4'), [0, 0, 0], { p: fr, shell: true }); K.torus(0.5, 0.03, M.black(), [0, 0, 0.08], { p: fr }); K.cyl(0.49, 0.49, 0.02, M.glass('#c9b9a0', 0.16), [0, 0, 0.05], { p: fr, rx: PI / 2 }); K.box(0.07, 0.4, 0.07, M.black(), [0.61, 0, 0.12], { p: fr, r: 0.03 });
      var kn = knob(K, g, [-0.62, HH - 0.2, D / 2 + 0.05], 0.12, '#e4e8ec'); var leds = [0, 1, 2].map(function (i) { return K.led([0.1 + i * 0.16, HH - 0.2, D / 2 + 0.02], '#ff7a2a', 0.03, { p: g }); }); K.box(0.5, 0.14, 0.02, M.black(), [0.26, HH - 0.2, D / 2], { p: g, shell: true });
      var dg = K.group([0, cy, 0], { p: g }), drum = K.group(null, { p: dg }), dc = K.cyl(R, R, 0.98, drumMat(K), null, { p: drum, rx: PI / 2, open: true, cast: false }); dc.receiveShadow = false;
      for (var i = 0; i < 3; i++) { var rb = K.group(null, { p: drum, rz: i * 2.094 }); K.box(0.12, 0.16, 0.9, M.plastic('#cfd5da'), [0, -R + 0.06, 0], { p: rb, r: 0.05 }); }
      K.cyl(R, R, 0.02, M.metal('#cfd5da', { transparent: true, opacity: 0.5, depthWrite: false }), [0, 0, -0.5], { p: dg, rx: PI / 2 });
      var tum = clothes(K, dg, ['#f08a5d', '#6fc2c9', '#f6e3b4', '#e4577a', '#7a9be0'], R, 0.05);
      /* heater box at the back left, fan + motor at the bottom */
      var hb = K.group([-0.45, 0.62, -0.6], { p: g }); K.box(0.5, 0.95, 0.16, M.glass('#c9d2da', 0.3), [0, 0, 0], { p: hb }); var hs = []; [-0.14, 0, 0.14].forEach(function (x) { var mm = M.glow('#ff5a1f', 0); mm.metalness = 0.5; hs.push(K.coil([x, 0, 0], 0.045, 0.8, 16, 0.011, mm, { p: hb })); });
      var mo = K.motor([0.1, 0.26, -0.15], { p: g, r: 0.18, len: 0.46, axis: 'z' }), fan = K.group([0.1, 0.26, 0.32], { p: g }); for (i = 0; i < 12; i++) { var q = i / 12 * 6.283; K.box(0.02, 0.08, 0.14, M.plastic('#f3b53c'), [Math.cos(q) * 0.17, Math.sin(q) * 0.17, 0], { p: fan, rz: q }); } K.cyl(0.2, 0.2, 0.02, M.plastic('#f3b53c'), [0, 0, -0.07], { p: fan, rx: PI / 2 }); K.cyl(0.23, 0.23, 0.2, M.glass('#c9d2da', 0.25), [0.1, 0.26, 0.32], { p: g, rx: PI / 2 });
      /* drum belt */
      K.torus(R + 0.02, 0.018, M.rubber('#22262c'), [0, cy, -0.2], { p: g }); K.rod([0.6, 0.72, -0.2], [0.2, 0.18, -0.2], 0.014, M.rubber('#22262c'), { p: g }); K.rod([-0.3, 0.53, -0.2], [0.02, 0.2, -0.2], 0.014, M.rubber('#22262c'), { p: g });
      /* lint filter */
      var lf = K.group([0, 0.52, 0.55], { p: g }); K.box(0.6, 0.3, 0.02, M.glass('#ffffff', 0.35), null, { p: lf }); for (i = 0; i < 9; i++) K.rod([-0.28 + i * 0.07, -0.14, 0.01], [-0.28 + i * 0.07, 0.14, 0.01], 0.004, M.metal('#7f8a94'), { p: lf, cast: false }); var lint = [0, 1, 2, 3].map(function (i) { return K.ball(0.06, M.matte('#c9c3cf'), [-0.2 + i * 0.13, -0.05 + (i % 2) * 0.06, 0.03], { p: lf, s: [1.3, 0.7, 0.3] }); });
      /* silver duct to the wall */
      var dp = [[0.75, 0.3, -0.6], [1.15, 0.3, -0.72], [1.45, 0.55, -0.75], [1.45, 1.3, -0.8], [1.45, 1.62, -1.2]]; var du = hose(K, g, 54, 0.14, M.metal('#d3d8dd'), 5); du.set(dp); K.cyl(0.24, 0.24, 0.06, M.white(), [1.45, 1.66, -1.22], { p: g, rx: PI / 2 });
      var A = [[-0.45, 0.1, -0.68], [-0.45, 0.6, -0.6], [-0.45, 1.05, -0.6], [-0.2, 1.3, -0.5], [0.0, 1.35, 0], [0.1, 1.05, 0.45]], B = [[0.1, 1.05, 0.45], [0, 0.6, 0.58], [0.05, 0.35, 0.45], [0.1, 0.26, 0.32], [0.45, 0.22, 0.1], [0.75, 0.3, -0.6]].concat(dp.slice(1));
      stream(K, S, A, { c: '#ff4a1c', size: 0.15, n: 60, jit: 0.3, p: g, x: true, top: true, sp: function () { return S.k * 1.3; }, tex: 'soft', o: 0.75 }).material.color; var As = K.updates.length;
      stream(K, S, B, { c: '#5b93d8', size: 0.14, n: 60, jit: 0.2, p: g, x: true, top: true, sp: function () { return S.k * 1.3; }, tex: 'soft', o: 0.75 });
      var ph = 0, ang = 0; As = 0;
      K.on(function () { ph += S.dt * S.k * 0.4; ang += S.dt * S.k * 4.8; drum.rotation.z = ang; fan.rotation.z = ang * 4; mo.run(ang * 4, S.k); tum(ph, ang, 0, 1); hs.forEach(function (h) { K.heat(h, S.k * S.v / 3); }); leds.forEach(function (l, i) { l.set(S.on && S.v > i); }); kn.rotation.z = -S.v * 0.9; lint.forEach(function (l, i) { var u = S.step >= 3 ? 1 : 0.25; l.scale.set(1.3 * u, 0.7 * u, 0.3); }); });
      /* vapour from the clothes and out of the wall vent */
      K.particles(70, '#7fb6ee', 0.09, function (i, v) { var k = S.step >= 2 ? S.k * (0.25 + S.v * 0.25) : 0; if (i >= 70 * k) return false; var u = frac(S.t * 0.8 + rnd(i)), a = rnd(i + 2) * 6.28, r = 0.15 + rnd(i + 5) * 0.45; v.set(Math.cos(a) * r, cy + Math.sin(a) * r * 0.8 + u * 0.3, (rnd(i + 3) - 0.5) * 0.7 + u * 0.3); }, { p: g, tex: 'drop' });
      K.steam([1.33, 1.75, -1.75], function () { return S.step >= 3 ? S.k * (0.2 + S.v * 0.25) : 0; }, { h: 1.0, r: 0.14, n: 30, size: 0.32, o: 0.6 });
      /* basket of folded towels */
      amps(K, S, [[-0.92, 0.42, -0.65], [-0.75, 0.2, -0.62], [-0.45, 0.2, -0.6], [-0.45, 1.0, -0.6]], { p: g, when: function () { return S.on && S.v > 0; } }); amps(K, S, [[-0.92, 0.42, -0.65], [-0.75, 0.14, -0.4], [0, 0.14, -0.3], [0.1, 0.26, -0.2]], { p: g, when: function () { return S.on; } });
      liveMains(K, S, [-1.45, 0.95, -1.93], [[-1.45, 0.45, -1.75], [-1.35, 0.3, -1.6], [-1.2, 0.35, -1.45], [-1.05, 0.5, -1.4]], { when: function () { return true; } });
      K.label('电热丝|Heater', [-0.6, 1.2, -1.3], { xray: true, to: 2 }); K.label('风扇|Fan', [0.0, 0.3, -0.3], { xray: true }); K.label('绒毛滤网|Lint filter', [-0.1, 0.68, -0.1], { xray: true, from: 3 }); K.label('排气管|Duct', [1.35, 1.2, -1.5], { from: 4 });
    }
  });

  /* ============================== 13. iron ============================== */
  item({
    id: 'iron', room: 'clean', e: '👔', n: '电熨斗|Steam iron',
    what: '用热、蒸汽和重量把衣服压平的工具。|A tool that flattens clothes with heat, steam and weight.',
    how: '电流流过底板里弯成马蹄形的电热管，把金属底板加热。水从水箱一滴一滴落到热底板里，马上变成蒸汽，从小孔喷出来。热和水汽让纤维变软，再被重量压平，冷却后就保持平整。双金属片温控器太热时会弯开，断电；凉了又合上。|Current flows through a horseshoe-shaped element in the metal soleplate and heats it. Water drips from the tank onto the hot plate, flashes into steam and shoots out of small holes. Heat and moisture soften the fibres, the weight presses them flat, and they stay flat as they cool. A two-metal strip in the thermostat bends open when it is too hot and cuts the power, then closes again as it cools.',
    nums: [['功率|Power', '约 1200–2600 W|about 1200–2600 W'], ['底板温度|Soleplate', '约 110–210°C|about 110–210°C'], ['蒸汽|Steam', '约 20–50 克/分|about 20–50 g/min'], ['预热|Warm-up', '约 1–2 分钟|about 1–2 min']],
    year: 1882, place: ['美国纽约|New York, USA', 40.71, -74.01],
    hist: '1882 年，亨利·西利（Henry W. Seely）在纽约取得电熨斗专利；在那之前，人们用炭火或炉子加热铁块来烫衣服。|In 1882 Henry W. Seely of New York patented the electric flatiron. Before that, people heated lumps of iron with coals or on a stove.',
    facts: ['标签上的一点、两点、三点表示低、中、高温。|One, two or three dots on the label mean low, medium or high heat.', '熨斗发出的"咔嗒"声，就是温控器在开和关。|The click you hear is the thermostat switching on and off.'],
    safety: '底板关掉后还会烫很久！离开时一定要竖起来放好并拔插头，电线不要垂下来让孩子拉到。|The plate stays burning hot long after it is switched off. Stand it up and unplug it whenever you leave, and never let the cord hang where a child can pull it.',
    quiz: [
      ['底板为什么会热？|Why does the plate get hot?', ['电流流过电热管|Current flows through an element', '和衣服摩擦|It rubs the cloth', '太阳晒|The sun warms it'], 0, '电热管把电能变成热。|The element turns electricity into heat.'],
      ['温控器里弯曲的是什么？|What bends inside the thermostat?', ['水管|A water pipe', '两种金属贴成的片|A strip of two metals', '电线|The cord'], 1, '两种金属受热后伸长不一样，所以会弯。|The two metals grow by different amounts, so the strip bends.'],
      ['蒸汽有什么用？|What is the steam for?', ['洗衣服|To wash the clothes', '让熨斗变轻|To make the iron lighter', '让纤维变软|To soften the fibres'], 2, '软了就容易压平。|Soft fibres press flat easily.']
    ],
    wiki: ['Clothes iron', '熨斗'], media: 'electric steam iron ironing',
    ctrl: { n: '温度点数|Heat dots', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '• 低|• Low', '•• 中|•• Medium', '••• 高|••• High'] },
    out: function (v) { return [['底板温度|Soleplate', ['27°C', '约 110°C|about 110°C', '约 150°C|about 150°C', '约 200°C|about 200°C'][v]], ['适合|Good for', ['—', '尼龙|nylon', '羊毛、丝|wool, silk', '棉、麻|cotton, linen'][v]], ['蒸汽|Steam', ['无|none', '很少|very little', '中等|medium', '很多|plenty'][v]]]; },
    chain: ['电能|Electricity', '热|Heat', '蒸汽|Steam', '平整的衣服|Flat clothes'],
    view: { cam: [1.9, 3.1, 4.9], at: [0, 0.66, -0.25], k: 0.84 },
    steps: [
      { c: '皱巴巴的布铺在垫子上，电沿着电线来到熨斗。|Creased cloth lies on the pad. Power runs along the cord to the iron.', chain: 0 },
      { c: '底板里的电热管变红，整块金属底板热起来。|The element inside the soleplate glows and the whole plate gets hot.', chain: 1, xray: true, cam: [1.3, 2.9, 2.6], at: [0, 0.45, -0.2] },
      { c: '太热时双金属片弯开，断电；凉了再合上，温度就保持稳定。|When too hot, the two-metal strip bends open and cuts the power. It closes again as it cools, so the heat stays steady.', chain: 1, xray: true, cam: [0.7, 1.9, 2.0], at: [0.05, 0.5, -0.2] },
      { c: '水滴落在热底板上，瞬间变成蒸汽，从小孔喷到布上。|Water drops fall on the hot plate, flash into steam and spray onto the cloth.', chain: 2, xray: true, cam: [-1.2, 1.7, 2.6], at: [-0.1, 0.5, -0.2] },
      { c: '热、蒸汽加重量，熨斗走过的地方皱纹不见了！|Heat, steam and weight together: the creases vanish where the iron has been!', chain: 3 }
    ],
    sound: 'sizzle', loud: function (S) { return S.step >= 3 && S.v ? S.k * (0.2 + S.v * 0.2) : 0; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { wall: -2.2, paint: '#dfe8f2', top: '#b98a5c' });
      K.box(3.9, 0.09, 2.2, M.fabric('#d9d3e6'), [0, 0.045, -0.15], { r: 0.04 });
      var wr = new Float32Array(41), iron = K.group([0, 0.125, -0.2]), xs = 0;
      for (var i = 0; i < 41; i++) wr[i] = 1;
      var cl = sheet(K, null, 3.4, 1.7, 64, 32, M.fabric('#6fa8dc', { own: true, map: null, color: '#5b95d1' }), [0, 0.115, -0.2], function (u, v) { var q = clamp(u) * 40, a = Math.floor(q), b = Math.min(40, a + 1), k = lerp(wr[a], wr[b], q - a), e = clamp((Math.abs(v - 0.5) - 0.3) * 8); return 1.5 * Math.max(k, e * 0.8); }, { rx: -PI / 2 });
      cl.lift = 0.95;
      /* a printed stripe pattern so the cloth reads as cloth */
      var tc = document.createElement('canvas'); tc.width = tc.height = 128; var x2 = tc.getContext('2d'); x2.fillStyle = '#7db1de'; x2.fillRect(0, 0, 128, 128); x2.fillStyle = '#ffffff'; x2.fillRect(0, 0, 10, 128); x2.fillRect(0, 0, 128, 10); x2.fillStyle = '#2f6fae'; x2.fillRect(60, 0, 5, 128); x2.fillRect(0, 60, 128, 5); var tt = new T.CanvasTexture(tc); tt.encoding = T.sRGBEncoding; tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(8, 4); cl.material.map = tt; cl.material.color.set('#ffffff'); cl.material.needsUpdate = true;
      /* the iron: nose towards -x */
      function out(y, kx, kz, back, n) { var a = []; n = n || 36; for (var i = 0; i < n; i++) { var t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t), x = c * 0.92, w = 0.43 * Math.pow(clamp((x + 0.92) / 1.1), 0.62); if (x > 0.55) w *= Math.sqrt(clamp(1 - Math.pow((x - 0.55) / 0.4, 2))); a.push([(x) * kx + back, y, Math.sign(s) * Math.min(w, w * Math.min(1, Math.abs(s) * 6)) * kz]); } return a; }
      loft(K, [out(0, 0.98, 0.98, 0), out(0.02, 1, 1, 0), out(0.09, 1, 1, 0), out(0.1, 0.97, 0.96, 0)], M.metal('#cfd6dd', { roughness: 0.18 }), null, { p: iron, shell: true });
      loft(K, [out(0.105, 0.95, 0.93, 0.01), out(0.2, 0.95, 0.93, 0.01), out(0.34, 0.86, 0.84, 0.06), out(0.46, 0.68, 0.66, 0.16)], M.gloss('#2f7fc4'), null, { p: iron, shell: true });
      loft(K, [out(0.21, 0.5, 0.75, -0.3), out(0.37, 0.42, 0.62, -0.23), out(0.45, 0.34, 0.45, -0.18)], M.glass('#a8dcff', 0.35), null, { p: iron });
      K.tube([[-0.32, 0.42, 0], [-0.4, 0.68, 0], [-0.3, 0.9, 0], [0.1, 0.98, 0], [0.5, 0.94, 0], [0.7, 0.75, 0], [0.68, 0.42, 0]], 0.095, M.gloss('#f2f5f8'), { p: iron, shell: true }); K.box(0.55, 0.05, 0.1, M.rubber('#33404d'), [0.12, 1.06, 0], { p: iron, r: 0.02 });
      K.cyl(0.05, 0.05, 0.06, M.gloss('#f08a3c'), [-0.32, 0.98, 0], { p: iron, rz: 0.4 }); K.cyl(0.03, 0.05, 0.08, M.white(), [-0.52, 0.42, 0], { p: iron, rz: 0.9 });
      var dial = K.group([0.18, 0.5, 0], { p: iron }); K.cyl(0.18, 0.2, 0.09, M.plastic('#f2f5f8'), null, { p: dial }); K.box(0.12, 0.02, 0.03, M.gloss('#e2473a'), [-0.08, 0.05, 0], { p: dial }); var led = K.led([-0.12, 0.93, 0.09], '#ff3b30', 0.03, { p: iron });
      /* inside: horseshoe element, thermostat strip, steam chamber */
      var um = M.glow('#ff5a1f', 0); um.metalness = 0.6; var el = K.tube([[0.72, 0.06, 0.24], [0.1, 0.06, 0.27], [-0.4, 0.06, 0.14], [-0.6, 0.06, 0], [-0.4, 0.06, -0.14], [0.1, 0.06, -0.27], [0.72, 0.06, -0.24]], 0.04, um, { p: iron }); var pgl = K.glow([0, 0.12, 0], '#ff6a2a', 1.7, { p: iron });
      var strip = K.group([0.42, 0.24, 0], { p: iron }); K.box(0.1, 0.12, 0.12, M.white(), [0.03, -0.04, 0], { p: strip }); var bi = K.group(null, { p: strip }); K.box(0.42, 0.018, 0.09, M.copper(), [-0.2, 0.01, 0], { p: bi, r: 0 }); K.box(0.42, 0.018, 0.09, M.steel(), [-0.2, 0.028, 0], { p: bi, r: 0 }); K.ball(0.03, M.brass(), [-0.38, -0.01, 0], { p: bi }); K.cyl(0.03, 0.03, 0.08, M.brass(), [0.04, 0.17, 0], { p: iron }); K.box(0.16, 0.02, 0.1, M.brass(), [0.0, 0.13, 0], { p: iron, r: 0 }); var sprk = K.glow([0.04, 0.24, 0], '#fff2a0', 0.4, { p: iron });
      K.box(0.36, 0.04, 0.26, M.metal('#9aa4ae'), [-0.33, 0.12, 0], { p: iron }); K.cyl(0.014, 0.014, 0.1, M.brass(), [-0.33, 0.22, 0], { p: iron });
      K.particles(5, '#1486ff', 0.11, function (i, v) { if (!S.xray || S.step < 3 || !live(S)) return false; var u = frac(S.t * (0.5 + S.v * 0.35) + i / 5); v.set(-0.33, 0.24 - u * 0.1, 0); }, { p: iron, tex: 'drop' }).material.depthTest = false;
      var a = 0, hot = 0, heatOn = 1;
      function steaming() { return (S.step >= 3) && S.v ? S.k * (0.15 + S.v * 0.26) : 0; }
      K.on(function () {
        var mv = S.step >= 4 || S.step === 3 ? 1 : 0; hot += ((live(S) ? S.v / 3 : 0) - hot) * Math.min(1, S.dt * 1.2); if (mv) a += S.dt * 0.8;
        var x = mv ? Math.sin(a) * 0.8 : 0, tl = mv ? Math.cos(a) * 0.03 : 0; iron.position.x = x; iron.rotation.y = tl * 1.5; iron.position.z = -0.2 + Math.sin(a * 0.5) * 0.08 * mv;
        for (var i = 0; i < 41; i++) { var cx = (i / 40 - 0.5) * 3.4, d = clamp(1.15 - Math.abs(cx - x) / 0.8); if (S.step < 3) wr[i] += (1 - wr[i]) * Math.min(1, S.dt * 2); else if (d > 0) wr[i] = Math.max(0.02, wr[i] - S.dt * d * hot * 2.2); }
        cl.upd(); K.heat(el, 0); var cyc = S.step === 2 ? (frac(S.t / 4) < 0.55 ? 1 : 0) : 1; heatOn += (cyc - heatOn) * Math.min(1, S.dt * 4); K.heat(el, hot * (0.35 + 0.65 * heatOn)); bi.rotation.z = -(1 - heatOn) * 0.32; sprk.material.opacity = S.xray && live(S) && heatOn > 0.5 ? 0.7 : 0; led.set(live(S) && cyc > 0); pgl.material.opacity = S.xray ? hot * 0.12 : 0; dial.rotation.y = -S.v * 0.7;
      });
      K.particles(70, '#ffffff', 0.3, function (i, v) { var k = steaming(); if (i >= 70 * k) return false; var u = frac(S.t * (0.5 + rnd(i) * 0.4) + rnd(i + 1)), s = i % 2 ? 1 : -1, xx = -0.8 + rnd(i + 2) * 1.5; v.set(xx * (1 + u * 0.25), 0.03 + u * u * 0.8, s * (0.25 + 0.15 * rnd(i + 3) + u * 0.45)); }, { p: iron, o: 0.4 });
      amps(K, S, [[0.75, 0.6, 0], [0.62, 0.35, 0], [0.42, 0.26, 0], [0.04, 0.24, 0], [0.04, 0.14, 0], [0.5, 0.1, 0.2], [0.72, 0.06, 0.24], [0.1, 0.06, 0.27], [-0.4, 0.06, 0.14], [-0.6, 0.06, 0], [-0.4, 0.06, -0.14], [0.1, 0.06, -0.27], [0.72, 0.06, -0.24]], { p: iron, when: function () { return live(S) && heatOn > 0.5; } });
      /* cord follows the iron */
      liveMains(K, S, [1.45, 1.3, -2.13], [[1.45, 0.75, -1.95], [1.5, 0.5, -1.75]]);
      var co = hose(K, null, 90, 0.034, M.rubber('#3a3f47'), 5), cp = [[1.5, 0.5, -1.75], [1.75, 0.3, -1.3], [1.7, 0.7, -0.7], [1.2, 1.0, -0.4], [0.72, 0.9, -0.2]]; K.on(function () { cp[4][0] = iron.position.x + 0.74; cp[4][2] = iron.position.z; cp[3][0] = iron.position.x * 0.6 + 1.15; co.set(cp); });
      K.particles(12, '#ffc400', 0.15, function (i, v) { if (S.step > 0 && !live(S)) return false; co.curve.getPoint(frac(i / 12 + S.t * 0.35), v); }, { tex: 'spark', o: 1 }).material.depthTest = false;
      K.label('电热管|Heating element', [0.35, 0.2, 0.15], { xray: true, to: 1 }); K.label('双金属片|Two-metal strip', [0.2, 0.55, -0.2], { xray: true, from: 2, to: 2 }); K.label('水箱|Water tank', [-0.5, 0.65, 0], { from: 0, to: 0 }); K.label('烫平了|Smooth', [-1.2, 0.2, 0.35], { from: 4 });
    }
  });

  /* ============================== 14. garment steamer ============================== */
  item({
    id: 'garment-steamer', room: 'clean', e: '👗', n: '挂烫机|Garment steamer',
    what: '衣服挂着不用铺平，用一股热蒸汽就能除皱的机器。|It removes creases with a jet of hot steam while the clothes simply hang.',
    how: '水箱里的水慢慢流进底座的小锅炉，电热管把水烧开，变成约 100°C 的蒸汽。蒸汽自己带着压力，沿着软管往上跑，从喷头的小孔喷出来。热蒸汽钻进布里，纤维变软放松，衣服自己的重量就把皱纹拉直。|Water from the tank trickles into a small boiler in the base. A heating element boils it into steam at about 100°C. The steam pushes itself up the hose and out of the holes in the head. Hot steam gets into the cloth and relaxes the fibres, and the weight of the garment pulls the creases straight.',
    nums: [['功率|Power', '约 1500–2000 W|about 1500–2000 W'], ['蒸汽温度|Steam', '约 98–100°C|about 98–100°C'], ['蒸汽量|Steam flow', '约 25–40 克/分|about 25–40 g/min'], ['预热|Warm-up', '约 45–60 秒|about 45–60 s']],
    year: 1940, place: ['美国联合城|Union City, USA', 36.42, -89.06],
    hist: '1940 年，田纳西州联合城开始生产一款立式蒸汽机，原本用来整理帽子，后来变成服装店的常用工具。|In 1940 an upright steamer went into production in Union City, Tennessee. It was first used for shaping hats and later became a common tool in clothes shops.',
    facts: ['水变成蒸汽后体积会变大约 1600 倍，所以会自己冲出来。|Water grows about 1,600 times in volume when it turns to steam, so it rushes out by itself.', '挂烫适合丝、纱和有花边的衣服；厚棉布还是熨斗更平。|Steamers suit silk, chiffon and lace; an iron is still better for thick cotton.'],
    safety: '蒸汽看起来软，其实会严重烫伤。喷头不要对着人，也不要把衣服穿在身上烫。|Steam looks soft but burns badly. Never point the head at anyone, and never steam clothes while someone wears them.',
    quiz: [
      ['水怎么变成蒸汽？|How does the water become steam?', ['电热管把它烧开|An element boils it', '风扇吹它|A fan blows it', '把它冻住|It is frozen'], 0, '约 100°C 时水变成水汽。|At about 100°C water turns to steam.'],
      ['蒸汽为什么会跑上去？|Why does steam rush up the hose?', ['有人吸它|Someone sucks it', '体积变大产生压力|It expands and builds pressure', '软管会动|The hose moves'], 1, '蒸汽占的地方比水大很多。|Steam needs far more room than water.'],
      ['什么把皱纹拉直？|What pulls the creases straight?', ['磁铁|A magnet', '胶水|Glue', '衣服自己的重量|The weight of the clothes'], 2, '软了的纤维被重量拉直。|Softened fibres are pulled straight by weight.']
    ],
    wiki: ['Clothes steamer', '蒸汽掛燙機'], media: 'garment steamer clothes',
    ctrl: { n: '蒸汽档位|Steam level', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4'] },
    out: function (v) { return [['蒸汽量|Steam', v ? '约 ' + (12 + v * 7) + ' 克/分|about ' + (12 + v * 7) + ' g/min' : '0'], ['功率|Power', [0, 900, 1300, 1600, 2000][v] + ' W'], ['一件衬衫|One shirt', ['—', '约 6 分钟|about 6 min', '约 4 分钟|about 4 min', '约 3 分钟|about 3 min', '约 2 分钟|about 2 min'][v]]]; },
    chain: ['电能|Electricity', '热|Heat', '蒸汽|Steam', '皱纹消失|Creases vanish'],
    view: { cam: [2.3, 2.7, 6.1], at: [0.05, 1.68, -0.7], k: 0.86 },
    steps: [
      { c: '水箱装满水，电从插座进入底座。|The tank is full of water and power enters the base.', chain: 0 },
      { c: '底座里的小锅炉：电热管发红，把水烧开。|In the small boiler in the base, the element glows and boils the water.', chain: 1, xray: true, cam: [1.7, 1.7, 2.4], at: [0, 0.45, -0.7] },
      { c: '蒸汽自己带着压力，沿着软管往上跑。|Steam builds pressure and rushes up the hose by itself.', chain: 2, xray: true, cam: [2.4, 1.8, 4.2], at: [0.2, 1.1, -0.6] },
      { c: '热蒸汽从喷头喷出，钻进布里，让纤维放松。|Hot steam sprays out of the head and into the cloth, relaxing the fibres.', chain: 2, cam: [2.0, 2.6, 2.6], at: [0, 2.0, -0.9] },
      { c: '喷头走过的地方，皱纹被衣服的重量拉直了。|Where the head has passed, the weight of the shirt has pulled the creases out.', chain: 3 }
    ],
    sound: 'boil', loud: function (S) { return S.v ? S.k * (0.2 + S.v * 0.15) : 0; },
    build: function (K, S) {
      var M = K.m; K.room('room', { wall: -2.0, paint: '#efe4ea', floor: '#c4a07a' });
      var g = K.group([0, 0, -0.75]), sk = skin(K, '#8f7bc4');
      /* base with boiler, tank at the right */
      function rr(w, d, y) { var a = []; for (var i = 0; i < 32; i++) { var t = i / 32 * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c), 3.5) + Math.pow(Math.abs(s), 3.5), -1 / 3.5); a.push([c * q * w, y, s * q * d]); } return a; }
      loft(K, [rr(0.74, 0.5, 0.1), rr(0.8, 0.55, 0.16), rr(0.8, 0.55, 0.36), rr(0.7, 0.46, 0.55), rr(0.5, 0.35, 0.6)], sk, null, { p: g, shell: true });
      [-0.55, 0.55].forEach(function (x) { [-0.3, 0.3].forEach(function (z) { K.cyl(0.09, 0.09, 0.07, M.black(), [x, 0.09, z], { p: g, rx: PI / 2 }); }); });
      var tk = K.group([0.42, 0.5, 0.02], { p: g }); K.box(0.6, 0.62, 0.62, M.glass('#a9d8f5', 0.3), [0, 0.32, 0], { p: tk, r: 0.1 }); var tw = K.box(0.54, 0.45, 0.56, M.water(0.5), [0, 0.25, 0], { p: tk, r: 0.08 }); K.cyl(0.13, 0.13, 0.06, M.plastic('#6b58a3'), [0, 0.66, 0], { p: tk });
      var kn = knob(K, g, [-0.32, 0.36, 0.57], 0.13, '#f3f0fa'), led = K.led([-0.02, 0.36, 0.56], '#ff8a2a', 0.03, { p: g });
      /* boiler */
      var bo = K.group([-0.25, 0.33, 0], { p: g }); K.cyl(0.26, 0.26, 0.34, M.glass('#e6d2b8', 0.3), null, { p: bo }); [-0.17, 0.17].forEach(function (y) { K.torus(0.26, 0.018, M.brass(), [0, y, 0], { p: bo, rx: PI / 2 }); });
      var em = M.glow('#ff5a1f', 0); em.metalness = 0.5; var el = K.coil([0, -0.08, 0], 0.16, 0.12, 3, 0.024, em, { p: bo }), bw = K.liquid([0, -0.165, 0], 0.245, 0.3, '#7cc4f2', { p: bo });
      K.bubbles([0, -0.14, 0], 0.2, 0.2, function () { return live(S) ? S.k * S.v / 4 : 0; }, { p: bo, n: 40, size: 0.08 }); K.tube([[0.4, 0.5, 0], [0.38, 0.22, 0], [0.1, 0.2, 0], [0, 0.22, 0]], 0.028, M.glass('#a9d8f5', 0.6), { p: g }); stream(K, S, [[0.4, 0.52, 0], [0.38, 0.22, 0], [0.1, 0.2, 0], [0, 0.22, 0]], { c: '#1486ff', size: 0.12, n: 9, tex: 'drop', p: g, x: true, top: true, when: live, sp: function () { return S.k * S.v * 0.12; } });
      /* pole, hanger and shirt */
      K.cyl(0.035, 0.035, 2.75, M.chrome(), [-0.05, 1.95, -0.38], { p: g }); K.cyl(0.05, 0.05, 0.12, M.black(), [-0.05, 1.7, -0.38], { p: g }); K.tube([[-0.05, 3.3, -0.38], [-0.05, 3.44, -0.3], [-0.05, 3.42, -0.18], [-0.05, 3.34, -0.17]], 0.022, M.chrome(), { p: g });
      K.tube([[-0.8, 2.92, -0.17], [-0.45, 3.1, -0.17], [-0.05, 3.24, -0.17], [0.35, 3.1, -0.17], [0.7, 2.92, -0.17]], 0.035, M.wood('#b98650'), { p: g });
      var wr = new Float32Array(33); for (var i = 0; i < 33; i++) wr[i] = 1; var cm = M.matte('#f3a6b4', { own: true }), shirt = K.group([-0.05, 0, -0.15], { p: g });
      function am(v0, v1) { return function (u, v) { var q = clamp((v0 + (v1 - v0) * v - 1.2) / 1.9) * 32, a = Math.floor(q), b = Math.min(32, a + 1); return 1.7 * lerp(wr[a], wr[b], q - a); }; }
      var body = sheet(K, shirt, 1.25, 1.75, 30, 42, cm, [0, 2.17, 0], am(1.3, 3.04)), pa = body.geometry.attributes.position, pb = null;
      /* shape shoulders and hem: move the flat points once, then keep x,y */
      for (i = 0; i < pa.count; i++) { var X = pa.getX(i), Y = pa.getY(i), top = clamp((Y - 0.55) / 0.32); pa.setX(i, X * (1 - 0.0 * top)); if (Y > 0.6) pa.setY(i, Y - Math.pow(Math.abs(X) / 0.62, 1.4) * 0.2 * top + (Math.abs(X) < 0.2 ? -0.06 * (1 - Math.abs(X) / 0.2) : 0.03)); }
      var sl = [-1, 1].map(function (s) { return sheet(K, K.group([s * 0.6, 2.78, 0], { p: shirt, rz: s * 0.42 }), 0.42, 0.85, 12, 20, cm, [s * 0.1, -0.33, -0.01], am(2.0, 2.9)); });
      K.torus(0.17, 0.035, M.matte('#f7d9de'), [0, 3.02, 0], { p: shirt, rx: 1.15 }); for (i = 0; i < 6; i++) K.cyl(0.026, 0.026, 0.02, M.white(), [0, 2.85 - i * 0.26, 0.05], { p: shirt, rx: PI / 2 }); K.box(0.32, 0.34, 0.015, M.matte('#ee93a5'), [0.33, 2.55, 0.035], { p: shirt, r: 0 }); K.box(0.07, 1.62, 0.012, M.matte('#ee93a5'), [0, 2.12, 0.025], { p: shirt, r: 0, cast: false });
      /* head + hose */
      var hd = K.group([0, 2.2, 0.28], { p: g }); K.box(0.52, 0.2, 0.12, M.gloss('#8f7bc4'), [0, 0, 0], { p: hd, r: 0.05 }); K.box(0.48, 0.16, 0.03, M.chrome(), [0, 0, -0.07], { p: hd }); for (i = 0; i < 8; i++) K.cyl(0.013, 0.013, 0.012, M.black(), [-0.19 + i * 0.054, i % 2 ? 0.03 : -0.03, -0.088], { p: hd, rx: PI / 2, seg: 8, cast: false }); K.tube([[0, -0.02, 0.05], [0.04, -0.12, 0.2], [0.08, -0.4, 0.28]], 0.055, M.gloss('#f3f0fa'), { p: hd });
      var skn = M.matte('#e7b58c'); for (i = 0; i < 4; i++) K.torus(0.09, 0.036, skn, [0.045 + i * 0.012, -0.14 - i * 0.07, 0.215 + i * 0.018], { p: hd, rx: PI / 2 - 0.35 }); K.ball(0.11, skn, [0.15, -0.25, 0.25], { p: hd, s: [0.8, 1.3, 1] }); K.rod([0.18, -0.27, 0.27], [0.6, -0.5, 0.6], 0.075, skn, { p: hd }); K.rod([0.5, -0.45, 0.52], [1.0, -0.72, 0.92], 0.12, M.fabric('#5fae9b'), { p: hd });
      var hs = hose(K, g, 110, 0.05, M.plastic('#d9d5e8'), 5), hp = [[-0.25, 0.58, 0.05], [-0.95, 0.75, 0.35], [-0.75, 1.35, 0.6], [-0.1, 1.4, 0.75], [0, 1.8, 0.56]], a = 0, hx = 0, hy = 2.2;
      K.on(function () {
        var mv = S.step >= 3 ? 1 : 0; if (mv) a += S.dt * 0.55; var ty = mv ? 2.15 + 0.62 * Math.cos(a) : 2.2, tx = mv ? Math.sin(a * 5) * 0.3 - 0.05 : 0.55, k = Math.min(1, S.dt * 4); hx += (tx - hx) * k; hy += (ty - hy) * k; hd.position.set(hx, hy, mv ? 0.12 : 0.35);
        hp[4][0] = hx + 0.08; hp[4][1] = hy - 0.42; hp[4][2] = hd.position.z + 0.28; hp[3][0] = hx * 0.5; hp[3][1] = Math.min(1.5, hy - 0.6); hs.set(hp);
        for (var i = 0; i < 33; i++) { var y = 1.2 + i / 32 * 1.9; if (S.step < 3) wr[i] += (1 - wr[i]) * Math.min(1, S.dt * 2); else wr[i] = Math.max(0.05, wr[i] - S.dt * clamp(1.3 - Math.abs(y - hy) / 0.4) * S.k * S.v * 0.5); }
        body.upd(); sl[0].upd(); sl[1].upd(); K.heat(el, live(S) ? S.k * (0.4 + S.v * 0.15) : 0); bw.set(0.2, live(S) ? 0.012 * S.v / 3 : 0, S.t); kn.rotation.z = -S.v * 0.8; led.set(live(S)); tw.scale.y = 1;
      });
      K.particles(46, '#ffffff', 0.14, function (i, v) { if (!S.xray || S.step < 2 || !live(S) || i >= 46 * S.k * (0.3 + S.v * 0.18)) return false; hs.curve.getPoint(frac(rnd(i) + S.t * (0.12 + S.v * 0.06)), v); v.x += (rnd(i + 1) - 0.5) * 0.05; }, { p: g, o: 0.95 }).material.depthTest = false;
      K.particles(90, '#ffffff', 0.3, function (i, v) { var k = S.step >= 3 && S.v ? S.k * S.v / 4 : 0; if (i >= 90 * k) return false; var u = frac(S.t * (0.7 + rnd(i) * 0.5) + rnd(i + 1)); v.set(hx + (rnd(i + 2) - 0.5) * (0.45 + u * 0.7), hy + u * u * 0.75 + (rnd(i + 3) - 0.5) * 0.15, 0.03 + Math.sin(u * 3) * 0.3 * rnd(i + 4)); }, { p: g, o: 0.42 });
      amps(K, S, [[-0.6, 0.25, -0.45], [-0.6, 0.3, 0.3], [-0.32, 0.36, 0.45], [-0.3, 0.2, 0.25], [-0.25, 0.25, 0.12]], { p: g });
      liveMains(K, S, [-1.45, 0.95, -1.93], [[-1.45, 0.35, -1.75], [-1.1, 0.12, -1.55], [-0.6, 0.25, -1.25]]);
      K.label('水箱|Water tank', [0.6, 0.85, -0.4], { to: 2 }); K.label('锅炉|Boiler', [-0.35, 0.65, -0.6], { xray: true }); K.label('软管里的蒸汽|Steam in the hose', [-0.8, 1.35, -0.2], { xray: true, from: 2 }); K.label('蒸汽喷头|Steam head', hd, { from: 3 });
    }
  });

  /* ============================== 15. vacuum cleaner ============================== */
  item({
    id: 'vacuum', room: 'clean', e: '🧹', n: '吸尘器|Vacuum cleaner',
    what: '用风扇造成低气压，让外面的空气带着灰尘冲进来的机器。|A fan makes low pressure inside, and outside air rushes in carrying the dust.',
    how: '马达带动风扇飞快旋转，把机身里的空气往后推出去，里面的气压就变低。外面的空气马上从吸头冲进来，带着灰尘跑过管子。在透明的尘杯里，空气打着圈旋转，重的灰尘被甩到杯壁再掉下来；干净的空气经过滤网，从后面吹出去。|The motor spins a fan at great speed. It pushes air out of the back, so the pressure inside drops. Outside air rushes in at the floor head and carries dust along the pipe. In the clear cup the air whirls round and round: heavy dust is flung to the wall and falls, while cleaner air passes a filter and blows out at the back.',
    nums: [['功率|Power', '约 600–1800 W|about 600–1800 W'], ['马达转速|Motor speed', '约 30,000 转/分以上|over about 30,000 rpm'], ['吸力|Suction', '约 15–25 kPa|about 15–25 kPa'], ['声音|Noise', '约 65–80 分贝|about 65–80 dB']],
    year: 1901, place: ['英国伦敦|London, UK', 51.51, -0.13],
    hist: '1901 年，休伯特·塞西尔·布斯（Hubert Cecil Booth）在伦敦做出早期的动力吸尘器，机器大得要用马车拉，长管子从窗口伸进屋里。|In 1901 Hubert Cecil Booth in London built one of the early powered vacuum cleaners. It was so big that horses pulled it and hoses went in through the windows.',
    facts: ['其实不是"吸"，而是外面的气压把空气推进来。|Nothing really sucks: outside air pressure pushes the air in.', '旋风式吸尘器的原理，跟龙卷风把东西甩开有点像。|A cyclone cleaner works a bit like a whirlwind flinging things outwards.'],
    safety: '不要吸水、热灰或玻璃碎；吸头不能对着脸、头发或手。普通吸尘器吸到水会触电。|Never pick up water, hot ash or broken glass, and keep the nozzle away from faces, hair and hands. Water in an ordinary vacuum can cause a shock.',
    quiz: [
      ['灰尘为什么会进来？|Why does dust come in?', ['外面的空气把它带进来|Outside air carries it in', '磁铁吸它|A magnet pulls it', '它自己走进来|It walks in'], 0, '里面气压低，外面的空气冲进来。|Pressure is low inside, so outside air rushes in.'],
      ['尘杯里空气怎样走？|How does air move in the cup?', ['不动|It stands still', '打着圈旋转|It whirls round', '直直往下|Straight down'], 1, '旋转把重的灰尘甩到外边。|Whirling flings the heavy dust outwards.'],
      ['风扇在哪里？|Where is the fan?', ['吸头里|In the floor head', '插头里|In the plug', '机身里，马达旁边|In the body by the motor'], 2, '马达和风扇在机身后半部。|Motor and fan sit in the rear of the body.']
    ],
    wiki: ['Vacuum cleaner', '吸塵器'], media: 'canister vacuum cleaner',
    ctrl: { n: '吸力档位|Suction', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { return [['吸力|Suction', v ? '约 ' + (3 + v * 4) + ' kPa|about ' + (3 + v * 4) + ' kPa' : '0'], ['功率|Power', [0, 400, 650, 900, 1200, 1500][v] + ' W'], ['声音|Noise', ['—', '约 62 分贝|about 62 dB', '约 66 分贝|about 66 dB', '约 70 分贝|about 70 dB', '约 74 分贝|about 74 dB', '约 78 分贝|about 78 dB'][v]]]; },
    chain: ['电能|Electricity', '风扇转动|Fan spin', '低气压|Low pressure', '灰尘进尘杯|Dust in the cup'],
    view: { cam: [1.6, 3.1, 5.9], at: [0.1, 1.05, -0.35], k: 0.98 },
    steps: [
      { c: '电从插座来到机身。地上有很多灰尘。|Power reaches the body from the socket. The floor is dusty.', chain: 0 },
      { c: '马达和风扇飞快旋转，把空气从后面推出去。|The motor and fan spin at great speed and push air out of the back.', chain: 1, xray: true, cam: [2.6, 1.8, 2.4], at: [0.85, 0.5, -0.75] },
      { c: '机身里气压变低，外面的空气带着灰尘从吸头冲进来。|Pressure inside drops, and outside air rushes into the floor head with the dust.', chain: 2, xray: true, cam: [-1.9, 1.9, 3.4], at: [-0.5, 0.75, 0.1] },
      { c: '在尘杯里，空气打圈旋转，灰尘被甩到杯壁再掉下去。|In the cup the air whirls round. Dust is flung to the wall and falls down.', chain: 3, xray: true, cam: [0.9, 2.1, 2.7], at: [0.45, 0.75, -0.6] },
      { c: '吸头走过的地方变干净，滤过的空气从后面吹出来。|The floor is clean where the head has been, and filtered air blows out at the back.', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m; K.room('room', { wall: -2.2, paint: '#e4ecdf', floor: '#c79a68' });
      K.box(3.6, 0.03, 1.7, M.fabric('#7e94b8'), [-0.25, 0.015, 0.55], { r: 0.01 });
      /* canister */
      var b = K.group([0.75, 0, -0.85]), sk = M.gloss('#e2574c');
      function ring(x, h, w, y) { var a = []; for (var i = 0; i < 28; i++) { var t = i / 28 * 2 * PI; a.push([x, y + Math.sin(t) * h, Math.cos(t) * w]); } return a; }
      loft(K, [ring(0.12, 0.3, 0.3, 0.42), ring(0.18, 0.36, 0.4, 0.44), ring(0.5, 0.38, 0.44, 0.46), ring(0.85, 0.32, 0.4, 0.44), ring(1.0, 0.16, 0.22, 0.42)], sk, null, { p: b, shell: true });
      K.box(1.15, 0.12, 0.62, M.plastic('#3a424d'), [0.2, 0.16, 0], { p: b, shell: true, r: 0.05 });
      [-1, 1].forEach(function (s) { K.cyl(0.33, 0.33, 0.1, M.rubber('#2b2f36'), [0.62, 0.33, s * 0.46], { p: b, rx: PI / 2 }); K.cyl(0.2, 0.2, 0.11, M.plastic('#cfd5db'), [0.62, 0.33, s * 0.465], { p: b, rx: PI / 2 }); }); K.ball(0.09, M.rubber(), [-0.3, 0.09, 0], { p: b });
      K.tube([[0.2, 0.8, 0], [0.32, 0.98, 0], [0.62, 0.98, 0], [0.76, 0.76, 0]], 0.045, M.plastic('#3a424d'), { p: b }); for (var i = 0; i < 6; i++) K.box(0.02, 0.2, 0.035, M.black(), [0.95 - Math.abs(i - 2.5) * 0.012, 0.46, -0.16 + i * 0.065], { p: b, shell: true });
      /* cyclone cup */
      var cup = K.group([-0.18, 0.24, 0], { p: b }); K.cyl(0.3, 0.27, 0.72, M.glass('#d6ecf5', 0.28), [0, 0.36, 0], { p: cup }); K.torus(0.3, 0.03, sk, [0, 0.73, 0], { p: cup, rx: PI / 2 }); K.cyl(0.3, 0.3, 0.12, sk, [0, 0.79, 0], { p: cup }); K.cyl(0.28, 0.28, 0.05, M.plastic('#3a424d'), [0, 0, 0], { p: cup });
      K.lathe([[0.13, 0.7], [0.12, 0.45], [0.05, 0.2]], M.metal('#aeb7c0'), null, { p: cup }); K.tube([[0.0, 0.86, 0], [0.18, 0.92, 0], [0.42, 0.72, 0]], 0.08, sk, { p: cup, shell: true });
      /* motor + fan + filter */
      var mo = K.motor([0.68, 0.44, 0], { p: b, r: 0.2, len: 0.3, axis: 'x' }), fan = K.blades(9, 0.05, 0.23, 0.13, 0.9, M.plastic('#f3b53c'), [0.42, 0.44, 0], { p: b, ry: PI / 2 }), fl = K.group([0.26, 0.44, 0], { p: b }); for (i = 0; i < 9; i++) K.box(0.07, 0.42, 0.012, M.matte('#fbf7ea'), [0, 0, -0.2 + i * 0.05], { p: fl, ry: i % 2 ? 0.5 : -0.5, cast: false });
      /* wand group: handle at top right, floor head at left */
      var w = K.group([0, 0, 0]), A = [-0.95, 0.16, 0.65], B = [0.05, 2.35, 0.35]; K.rod(A, B, 0.055, M.chrome(), { p: w }); K.rod([-0.42, 1.32, 0.49], [-0.36, 1.46, 0.472], 0.075, M.black(), { p: w }); K.tube([[0.0, 2.24, 0.365], [0.08, 2.42, 0.34], [0.25, 2.6, 0.28], [0.48, 2.62, 0.22], [0.62, 2.5, 0.18]], 0.075, M.plastic('#3a424d'), { p: w });
      K.box(0.36, 0.14, 0.95, M.plastic('#3a424d'), [-1.05, 0.11, 0.68], { p: w, r: 0.06 }); K.box(0.4, 0.05, 1.0, sk, [-1.05, 0.055, 0.68], { p: w, r: 0.02 }); K.ball(0.1, M.black(), [-0.96, 0.17, 0.65], { p: w });
      var skn = M.matte('#e7b58c'); for (i = 0; i < 4; i++) K.torus(0.095, 0.04, skn, [0.24 + i * 0.075, 2.605 + (i < 2 ? i * 0.01 : 0.005), 0.28 - i * 0.02], { p: w, ry: PI / 2 }); K.ball(0.13, skn, [0.36, 2.7, 0.2], { p: w, s: [1.4, 0.7, 0.9] }); K.rod([0.45, 2.72, 0.18], [0.95, 2.95, 0.0], 0.08, skn, { p: w }); K.rod([0.85, 2.9, 0.03], [1.5, 3.2, -0.2], 0.13, M.fabric('#4a8f7b'), { p: w });
      var hs = hose(K, null, 130, 0.06, M.plastic('#565f6b'), 5), hp = [[0.62, 2.5, 0.18], [1.3, 2.1, 0.0], [1.35, 1.35, -0.2], [0.8, 1.1, -0.5], [0.42, 0.95, -0.62]], a = 0, sp = 0, dx = 0; K.tube([[0.42, 0.95, -0.62], [0.4, 0.93, -0.7], [0.42, 0.93, -0.8]], 0.075, M.black());
      /* dust on the carpet */
      var N = 220, du = new Float32Array(N); for (i = 0; i < N; i++) du[i] = 1; var dm = many(K, null, new T.IcosahedronGeometry(0.02, 0), M.matte('#f3ead2'), N, false);
      var pp = new T.Vector3(), pr = 0;
      K.on(function () {
        var k = S.k * S.v / 5; sp += (k - sp) * Math.min(1, S.dt * 4); if (S.step >= 2) a += S.dt * 1.1; dx = S.step >= 2 ? 0.35 + Math.sin(a - 1.2) * 0.62 : 0; w.position.x = dx; hp[0][0] = 0.62 + dx; hp[1][0] = 1.3 + dx * 0.4; hs.set(hp);
        var an = S.t * 26; mo.run(k ? an : 0, k ? S.k : 0); fan.rotation.z = k ? an * 1.3 : 0; if (S.step < 2) pr = 0.15; else pr = clamp(pr + S.dt * k * 0.1); if (S.step === 4 && S.v) pr = Math.max(pr, 0.6);
        for (var i = 0; i < N; i++) { var x = -1.85 + rnd(i) * 2.7, z = -0.05 + rnd(i + 3) * 1.25, d = Math.abs(x - (-1.05 + dx)); if (S.step < 2) du[i] = 1; else if (d < 0.24 && z > 0.18 && z < 1.18) du[i] = Math.max(0, du[i] - S.dt * k * 7); var q = du[i]; if (q < 0.05) dm.hide(i); else dm.put(i, x, 0.045, z, q * (0.7 + rnd(i + 5))); } dm.done();
      });
      /* air and dust going in, along wand and hose */
      var up = [[-1.05, 0.08, 0.68], [-0.95, 0.16, 0.65], [0.05, 2.35, 0.35], [0.25, 2.6, 0.28], [0.62, 2.5, 0.18]];
      stream(K, S, up, { c: '#8a5a2c', size: 0.12, n: 30, jit: 0.05, p: w, x: true, top: true, tex: 'soft', when: function () { return live(S) && S.step >= 2; }, sp: function () { return sp * 5; } });
      var ph = 0; K.on(function () { ph += S.dt * sp * 1.6; }); K.particles(34, '#8a5a2c', 0.12, function (i, v) { if (!S.xray || S.step < 2 || !live(S)) return false; hs.curve.getPoint(frac(i / 34 + ph), v); }, { o: 1 }).material.depthTest = false;
      K.particles(60, '#5aa7e8', 0.09, function (i, v) { if (S.step < 2 || i >= 60 * sp * 1.4) return false; var u = frac(S.t * 1.3 + rnd(i)), t = rnd(i + 2) * 6.28, r = (1 - u) * 0.75; v.set(-1.05 + dx + Math.cos(t) * r, 0.07 + (1 - u) * 0.15 * rnd(i + 4), 0.68 + Math.sin(t) * r * 1.1); }, { tex: 'drop' });
      /* cyclone */
      var cy = K.particles(90, '#7a4f28', 0.085, function (i, v) { if (S.step < 2 || i >= 90 * sp * 1.5) return false; var u = frac(ph * 0.4 + rnd(i)), t = -(ph * 9 + rnd(i + 2) * 6.28) - u * 14, r = 0.16 + 0.1 * Math.min(1, u * 2); v.set(Math.cos(t) * r, 0.68 - u * 0.5, Math.sin(t) * r); }, { p: cup }); cy.material.depthTest = false; cy.renderOrder = 5;
      var heap = K.ball(0.25, M.matte('#8c7a66'), [0, 0.04, 0], { p: cup, s: [1, 0.5, 1] }); K.on(function () { heap.scale.set(1, 0.15 + pr * 0.75, 1); });
      K.wind([1.72, 0.48, -0.85], [1, 0.12, 0], function () { return sp * 1.1; }, { n: 24, spread: 0.16, len: 1.0, color: '#3a9ae0', fan: 1.5 });
      amps(K, S, [[1.0, 0.25, -0.2], [0.9, 0.2, -0.1], [0.7, 0.22, 0], [0.68, 0.36, 0]], { p: b });
      liveMains(K, S, [1.4, 1.35, -2.13], [[1.45, 0.5, -1.9], [1.75, 0.06, -1.6], [1.95, 0.08, -1.2], [1.72, 0.25, -1.0]]);
      K.label('马达 + 风扇|Motor + fan', [1.3, 0.9, -0.85], { xray: true }); K.label('旋风尘杯|Cyclone cup', [0.5, 0.35, -0.5], { from: 3 }); K.label('滤网|Filter', [1.0, 0.2, -0.6], { xray: true, to: 3 }); K.label('吸头|Floor head', [-0.85, 0.3, 0.7], { from: 2, to: 2 });
    }
  });

  /* ============================== 16. robot vacuum ============================== */
  item({
    id: 'robot-vacuum', room: 'clean', e: '🤖', n: '扫地机器人|Robot vacuum',
    what: '会自己认路、扫地、吸尘，没电了还会回家充电的小机器人。|A little robot that finds its own way, sweeps, sucks up dust and goes home to charge.',
    how: '充电电池给几个小马达供电：两个轮子负责走路，边刷把墙角的灰尘扫向中间，滚刷把灰尘卷起来，风扇把灰尘吸进尘盒。顶上的激光雷达转着圈发出光，测量光碰到家具再回来的时间，电脑就画出房间地图，一行一行地走。前面和底下的传感器防止碰撞和跌下楼梯。|A rechargeable battery feeds several small motors. Two wheels drive it, a side brush sweeps dust from the edges, a roller lifts it and a fan sucks it into the bin. A spinning laser on top measures how its light bounces back from furniture, and the computer draws a map and cleans in neat rows. Sensors in front and underneath stop it bumping or falling down stairs.',
    nums: [['工作功率|Working power', '约 30–70 W|about 30–70 W'], ['电池|Battery', '约 14.4 V，2.5–5 Ah|about 14.4 V, 2.5–5 Ah'], ['一次能扫|Runs for', '约 90–180 分钟|about 90–180 min'], ['吸力|Suction', '约 2–8 kPa|about 2–8 kPa']],
    year: 2001, place: ['瑞典斯德哥尔摩|Stockholm, Sweden', 59.33, 18.07],
    hist: '瑞典一家电器公司先在 1990 年代展示了样机，2001 年推出第一批量产的家用扫地机器人，用超声波像蝙蝠一样认路。|A Swedish appliance company showed a prototype in the 1990s and in 2001 sold one of the first mass-produced robot vacuums. It found its way with ultrasound, like a bat.',
    facts: ['它的激光每秒可以量几千个点来画地图。|Its laser can measure thousands of points a second to draw the map.', '早期的机器人很多是乱走的，现在大多会规划路线。|Many early robots wandered at random. Most now plan their route.'],
    safety: '先收好电线、袜子和小积木，不然会缠住。电池鼓起来或发烫就停用，请大人处理。|Pick up cables, socks and small bricks first, or they will tangle. If the battery swells or gets hot, stop using it and tell an adult.',
    quiz: [
      ['它怎样知道房间的样子？|How does it know the shape of the room?', ['用激光或摄像头测量|It measures with a laser or camera', '问主人|It asks its owner', '看电视|It watches TV'], 0, '光反射回来，它就算出距离。|From the reflected light it works out the distance.'],
      ['边刷有什么用？|What is the side brush for?', ['打招呼|Waving hello', '把边上的灰尘扫到中间|Sweeping dust from the edge inwards', '擦窗|Cleaning windows'], 1, '圆形的身体碰不到墙角，边刷可以。|The round body cannot reach corners, but the brush can.'],
      ['电快用完时它会怎样？|What does it do when the battery is low?', ['大哭|Cries', '飞起来|Flies', '回充电座|Goes back to its dock'], 2, '它用地图找到充电座。|It uses the map to find the dock.']
    ],
    wiki: ['Robotic vacuum cleaner', '掃地機器人'], media: 'robotic vacuum cleaner',
    ctrl: { n: '清扫模式|Cleaning mode', min: 0, max: 3, step: 1, val: 2, names: ['停|Stop', '安静|Quiet', '标准|Normal', '强力|Max'] },
    out: function (v) { return [['吸力|Suction', ['0', '约 1.5 kPa|about 1.5 kPa', '约 3 kPa|about 3 kPa', '约 6 kPa|about 6 kPa'][v]], ['电池可用|Battery lasts', ['—', '约 180 分钟|about 180 min', '约 120 分钟|about 120 min', '约 70 分钟|about 70 min'][v]], ['声音|Noise', ['—', '约 55 分贝|about 55 dB', '约 62 分贝|about 62 dB', '约 70 分贝|about 70 dB'][v]]]; },
    chain: ['电能|Electricity', '电池|Battery', '激光认路|Laser mapping', '扫和吸|Sweep and suck'],
    view: { cam: [1.3, 4.2, 4.6], at: [0, 0.35, -0.15], k: 0.92 },
    steps: [
      { c: '机器人停在充电座上，电流流进它的电池。|The robot sits on its dock while current flows into its battery.', chain: 0, cam: [1.6, 2.4, 3.4], at: [0.35, 0.5, -1.2] },
      { c: '出发！电池给轮子、刷子和风扇的小马达供电。|Off it goes! The battery feeds the small motors of the wheels, brushes and fan.', chain: 1, xray: true, cam: [1.4, 2.7, 1.9], at: [0, 0.2, 0] },
      { c: '顶上的激光转着圈测量距离，电脑画出房间地图。|The laser on top spins and measures distances, and the computer draws a map of the room.', chain: 2, cam: [0.9, 5.2, 4.4], at: [0, 0.3, -0.2] },
      { c: '边刷把灰尘扫到中间，滚刷卷起来，风扇把它吸进尘盒。|The side brush sweeps dust inwards, the roller lifts it, and the fan sucks it into the bin.', chain: 3, xray: true, cam: [-1.5, 2.6, 2.2], at: [0, 0.2, 0] },
      { c: '它一行一行地走，不漏掉任何地方。地板干净了！|It goes row by row and misses nothing. The floor is clean!', chain: 3, d: 14 }
    ],
    sound: 'air', loud: function (S) { return S.step ? S.k * S.v * 0.14 : 0; },
    build: function (K, S) {
      var M = K.m; K.room('room', { wall: -2.1, paint: '#e8e2f0', floor: '#d0a271' });
      /* robot */
      var r = K.group([0, 0, 0]), R = 0.62, sk = skin(K, '#f4f6f8');
      K.lathe([[0.01, 0.06], [R - 0.05, 0.06], [R - 0.02, 0.09], [R - 0.02, 0.2], [R - 0.06, 0.25]], M.plastic('#3b434e'), null, { p: r, shell: true }); K.lathe([[R - 0.06, 0.25], [R - 0.1, 0.27], [0.01, 0.275]], sk, null, { p: r, shell: true });
      K.lathe([[R, 0.08], [R + 0.03, 0.1], [R + 0.03, 0.2], [R, 0.22]], M.plastic('#59636f'), null, { p: r, shell: true, start: -1.4, arc: 2.8 });
      var tur = K.group([0, 0.27, -0.2], { p: r }); K.cyl(0.17, 0.18, 0.09, M.plastic('#2b3038'), [0, 0.045, 0], { p: tur }); K.cyl(0.175, 0.175, 0.015, M.gloss('#e2574c'), [0, 0.095, 0], { p: tur }); var eye = K.group([0, 0.045, 0], { p: tur }); K.box(0.09, 0.05, 0.02, M.glow('#ff3344', 0.6), [0, 0, 0.17], { p: eye });
      var pb = K.led([0, 0.285, 0.25], '#37c8ff', 0.035, { p: r }); K.torus(0.075, 0.01, M.metal('#9fb0bd'), [0, 0.277, 0.25], { p: r, rx: PI / 2 });
      /* wheels, brushes, bin, battery, board */
      var wh = [-1, 1].map(function (s) { var g = K.group([s * 0.42, 0.095, 0.02], { p: r }); K.cyl(0.095, 0.095, 0.08, M.rubber('#22262c'), null, { p: g, rz: PI / 2 }); for (var i = 0; i < 8; i++) K.box(0.085, 0.02, 0.02, M.rubber('#3e454e'), [0, Math.cos(i * 0.785) * 0.095, Math.sin(i * 0.785) * 0.095], { p: g, rx: i * 0.785, cast: false }); K.cyl(0.05, 0.05, 0.12, M.metal(), [-s * 0.09, 0, 0], { p: g, rz: PI / 2 }); return g; }); K.ball(0.05, M.white(), [0, 0.05, 0.47], { p: r });
      var sb = [-1, 1].map(function (s) { var g = K.group([s * 0.42, 0.045, 0.36], { p: r }); K.cyl(0.05, 0.05, 0.03, M.plastic('#e2574c'), null, { p: g }); for (var i = 0; i < 3; i++) for (var j = -1; j < 2; j++) { var t = i * 2.094 + j * 0.13; K.rod([Math.cos(t) * 0.04, 0, Math.sin(t) * 0.04], [Math.cos(t) * 0.3, -0.03, Math.sin(t) * 0.3], 0.009, M.plastic('#2b3038'), { p: g, cast: false }); } K.cyl(0.055, 0.055, 0.09, M.metal('#b9c0c7'), [0, 0.09, 0], { p: g }); return g; });
      var ro = K.group([0, 0.09, 0.2], { p: r }); K.cyl(0.055, 0.055, 0.52, M.plastic('#4b5663'), null, { p: ro, rz: PI / 2 }); K.coil([0, 0, 0], 0.068, 0.5, 3, 0.016, M.plastic('#f0a63c'), { p: ro, axis: 'x' });
      K.box(0.62, 0.15, 0.24, M.glass('#bfe3f5', 0.4), [0, 0.16, -0.42], { p: r }); var fill = K.box(0.56, 0.1, 0.2, M.matte('#8c7a66'), [0, 0.12, -0.42], { p: r }); K.battery([-0.1, 0.15, -0.12], 0.36, { p: r }); K.battery([-0.1, 0.15, -0.01], 0.36, { p: r }); K.pcb(0.34, 0.24, [0.0, 0.225, 0.1], { p: r });
      var fan = K.blades(7, 0.02, 0.1, 0.06, 0.8, M.plastic('#f3b53c'), [0.3, 0.17, -0.25], { p: r, rx: -PI / 2 }), fm = K.motor([0.3, 0.12, -0.25], { p: r, r: 0.08, len: 0.08, axis: 'y', bare: true });
      amps(K, S, [[-0.1, 0.2, -0.06], [0.0, 0.25, 0.1], [0.3, 0.22, 0.05], [0.4, 0.1, 0.02]], { p: r, n: 7, size: 0.1 }); amps(K, S, [[0.0, 0.25, 0.1], [-0.3, 0.22, 0.2], [-0.42, 0.13, 0.36]], { p: r, n: 5, size: 0.1 }); amps(K, S, [[-0.1, 0.2, -0.06], [0.12, 0.23, -0.16], [0.3, 0.15, -0.25]], { p: r, n: 5, size: 0.1 });
      /* dock */
      var dk = K.group([0.45, 0, -1.85]); K.box(0.7, 0.75, 0.24, skin(K, '#eef1f4'), [0, 0.38, 0], { p: dk, r: 0.06 }); K.box(0.72, 0.04, 0.5, M.plastic('#59636f'), [0, 0.02, 0.3], { p: dk }); [-0.12, 0.12].forEach(function (x) { K.box(0.09, 0.03, 0.06, M.brass(), [x, 0.12, 0.135], { p: dk }); }); var dl = K.led([0, 0.62, 0.13], '#37c8ff', 0.03, { p: dk });
      liveMains(K, S, [1.4, 0.95, -2.03], [[1.4, 0.35, -1.9], [1.2, 0.05, -1.85], [0.82, 0.12, -1.85]], { when: function () { return S.step === 0; } }); K.flow([[0.8, 0.12, -1.85], [0.57, 0.12, -1.7], [0.5, 0.15, -1.35]], { when: function () { return S.step === 0; }, n: 6 });
      /* furniture: plant pot, table leg, toy blocks */
      var pot = K.group([-1.55, 0, -1.45]); K.lathe([[0.01, 0], [0.2, 0], [0.29, 0.42], [0.31, 0.44], [0.27, 0.42]], M.ceramic('#e8a05c'), null, { p: pot }); K.cyl(0.26, 0.26, 0.02, M.matte('#5b4330'), [0, 0.4, 0], { p: pot }); for (var i = 0; i < 9; i++) { var t = i * 0.7; K.ball(0.13, M.matte(i % 2 ? '#4f9d58' : '#6db968'), [Math.cos(t) * 0.16, 0.65 + (i % 3) * 0.17, Math.sin(t) * 0.16], { p: pot, s: [0.6, 1.5, 0.35], rz: -Math.cos(t) * 0.7, ry: t }); }
      /* path: rows from front to back, then loop */
      var rows = 4, X = 1.05, z0 = 0.95, dz = 0.52, P = [[0.45, 0, -1.2], [0.45, 0, -0.65]], p = [], tot = 0; for (i = 0; i < rows; i++) { var z = -0.62 + i * dz, s = i % 2 ? 1 : -1; P.push([-s * -X * -1 * -1, 0, z]); P.push([s * X * -1 * -1, 0, z]); } P = [[0.45, -1.2]]; for (i = 0; i < rows; i++) { z = -0.6 + i * dz; P.push(i % 2 ? [-X, z] : [X, z]); P.push(i % 2 ? [X, z] : [-X, z]); }
      for (i = 0; i < P.length - 1; i++) { var L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); p.push([tot, L]); tot += L; }
      function at(d) { d = clamp(d, 0, tot - 0.001); for (var i = p.length - 1; i >= 0; i--) if (d >= p[i][0]) { var u = (d - p[i][0]) / p[i][1]; return [lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u), Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])]; } }
      var trail = many(K, null, new T.CircleGeometry(0.055, 10), new T.MeshBasicMaterial({ color: '#35b6ff', transparent: true, opacity: 0.55, depthWrite: false }), 90, false);
      /* dust, laser */
      var N = 240, dm = many(K, null, new T.IcosahedronGeometry(0.022, 0), M.matte('#6f5a45'), N, false), du = new Float32Array(N).fill(1), dist = 0, ry = 0, wA = 0;
      var lm = new T.MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }), las = K.box(0.012, 0.012, 1, lm, [0, 0.32, 0], { r: 0, cast: false }), dot = K.glow([0, 0.32, 0], '#ff3b4e', 0.35), la = 0, hits = K.particles(140, '#ff3b4e', 0.075, function (i, v) { if (S.step !== 2 || !live(S)) return false; var a = i / 140 * 6.283; if (frac((la - a) / 6.283) > 0.97) return false; hit(a, v); v.y = 0.32; }, { tex: 'soft' });
      function hit(a, v) { var dx = Math.sin(a), dz = Math.cos(a), x = r.position.x, z = r.position.z, d = 9; if (dx > 0) d = Math.min(d, (1.75 - x) / dx); else if (dx < 0) d = Math.min(d, (-1.9 - x) / dx); if (dz > 0) d = Math.min(d, (1.45 - z) / dz); else if (dz < 0) d = Math.min(d, (-2.05 - z) / dz); [[-1.55, -1.45, 0.29], [0.45, -1.8, 0.33]].forEach(function (c) { var ox = c[0] - x, oz = c[1] - z, b = ox * dx + oz * dz, q = b * b - (ox * ox + oz * oz - c[2] * c[2]); if (b > 0 && q > 0) d = Math.min(d, b - Math.sqrt(q)); }); v.set(x + dx * d, 0.3, z + dz * d); return d; }
      var hv = new T.Vector3();
      K.on(function () {
        var k = S.step === 0 ? 0 : S.k * S.v / 3, go = S.step === 0 ? 0 : S.v ? S.k * (0.5 + S.v * 0.22) : 0;
        if (S.step === 0) { dist = 0; du.fill(1); } else if (S.step === 1 || S.step === 3) dist += S.dt * go * 0.45; else dist += S.dt * go * (S.step === 4 ? 1 : 0.6); if (S.step === 4 && dist < tot * 0.4 && S.v) dist = tot * 0.4; if (dist > tot + 1.5) { dist = 0; du.fill(1); }
        var q = at(dist), tx = q[0], tz = q[1], ta = S.step === 0 ? 0 : q[2], da = Math.atan2(Math.sin(ta - ry), Math.cos(ta - ry)); ry += da * Math.min(1, S.dt * 7); r.position.x = tx; r.position.z = tz; r.rotation.y = ry; wA += S.dt * go * 8;
        wh.forEach(function (w) { w.rotation.x = wA; }); sb[0].rotation.y = -wA * 1.6; sb[1].rotation.y = wA * 1.6; ro.rotation.x = -wA * 3; fan.rotation.z = wA * 5; fm.run(wA * 5, k); la += S.dt * (live(S) ? 5 : 0); eye.rotation.y = la - ry; pb.set(live(S)); dl.set(S.step === 0);
        fill.scale.y = 0.1 + 0.9 * clamp(dist / tot); fill.position.y = 0.09 + 0.045 * clamp(dist / tot);
        for (var i = 0; i < N; i++) { var x = -1.55 + rnd(i) * 3.1, z = -0.95 + rnd(i + 3) * 2.25; if (S.step && k && Math.hypot(x - tx, z - tz) < 0.56) du[i] = Math.max(0, du[i] - S.dt * 9); else if (S.step === 4 && S.v && du[i] > 0) { for (var g2 = 0; g2 < dist; g2 += 0.25) { var h = at(g2); if (Math.hypot(x - h[0], z - h[1]) < 0.5) { du[i] = 0; break; } } } if (du[i] < 0.05) dm.hide(i); else dm.put(i, x, 0.015, z, du[i] * (0.6 + rnd(i + 5))); } dm.done();
        for (i = 0; i < 90; i++) { var dd = i / 90 * tot; if (S.step < 2 || dd > dist) trail.hide(i); else { var h2 = at(dd); trail.put(i, h2[0], 0.008, h2[1], 1, 1, 1, -PI / 2); } } trail.done();
        las.visible = dot.visible = S.step >= 1 && live(S); if (las.visible) { var d = hit(la, hv); var dx = Math.sin(la), dz = Math.cos(la); las.scale.z = d; las.rotation.y = la; las.position.set(tx + dx * d / 2, 0.32, tz + dz * d / 2); dot.position.set(hv.x, 0.32, hv.z); }
      });
      K.particles(34, '#7a4f28', 0.075, function (i, v) { if (S.step < 3 || !live(S) || !S.xray) return false; var u = frac(S.t * 1.1 + rnd(i)), s = i % 2 ? 1 : -1; if (u < 0.5) { var a = u * 4; v.set(s * (0.62 - a * 0.25), 0.03, 0.45 - a * 0.1); } else { var w = (u - 0.5) * 2; v.set(s * 0.1 * (1 - w), 0.05 + Math.sin(w * 2) * 0.13, 0.22 - w * 0.6); } }, { p: r }).material.depthTest = false;
      K.label('激光雷达|Laser scanner', tur, { from: 2, to: 2 }); K.label('电池|Battery', [0, 0, 0], { from: 99 }); var lb = K.group([-0.15, 0.25, -0.05], { p: r }), l2 = K.group([0.42, 0.05, 0.42], { p: r }), l3 = K.group([0, 0.1, -0.45], { p: r }), l4 = K.group([0, 0.05, 0.22], { p: r }); K.label('电池|Battery', lb, { xray: true, to: 1 }); K.label('边刷|Side brush', l2, { from: 3, xray: true }); K.label('尘盒|Dust bin', l3, { xray: true, from: 3 }); K.label('滚刷|Roller', l4, { xray: true, from: 3 }); K.label('充电座|Dock', [0.45, 0.9, -1.8], { to: 0 });
    }
  });

  /* ============================== 17. sewing machine ============================== */
  item({
    id: 'sewing-machine', room: 'clean', e: '🧵', n: '电动缝纫机|Electric sewing machine',
    what: '用上线和底线互相扣住，把布料快速缝在一起的机器。|A machine that joins cloth quickly by locking a top thread and a bottom thread together.',
    how: '踩下踏板，马达转动，皮带带动上轴。轴上的曲柄把旋转变成针的上下运动。针带着上线穿过布，在下面留出一个小线圈；旋转的钩子勾住线圈，绕过装着底线的梭芯，两条线就扣在一起。同时，送布牙把布往后推一小步，准备下一针。|Press the pedal and the motor turns the main shaft through a belt. A crank on the shaft changes turning into the up-and-down of the needle. The needle carries the top thread through the cloth and leaves a small loop below. A turning hook catches the loop and passes it round the bobbin with the bottom thread, so the two threads lock. Meanwhile little teeth push the cloth one step on, ready for the next stitch.',
    nums: [['功率|Power', '约 70–100 W|about 70–100 W'], ['速度|Speed', '约 600–1000 针/分|about 600–1000 stitches/min'], ['针距|Stitch length', '约 0–5 毫米|about 0–5 mm'], ['线|Threads', '2 条（上线、底线）|2 (top and bobbin)']],
    year: 1889, place: ['美国伊丽莎白|Elizabeth, USA', 40.66, -74.21],
    hist: '1889 年，新泽西州伊丽莎白的一家大工厂推出早期的电动缝纫机；在那之前，缝纫机靠手摇或脚踏。|In 1889 a large factory in Elizabeth, New Jersey, brought out an early electric sewing machine. Before that, people turned them by hand or with a treadle.',
    facts: ['缝纫机针的针眼在针尖，手缝针的针眼在尾端。|A machine needle has its eye near the point; a hand needle has it at the other end.', '早期的电吊扇就是用缝纫机的马达做的。|An early ceiling fan was made with a sewing-machine motor.'],
    safety: '手指离针至少两指宽；穿线、换针前先关电源，脚离开踏板。|Keep fingers at least two finger-widths from the needle. Switch off and take your foot off the pedal before threading or changing the needle.',
    quiz: [
      ['一条线迹用几条线？|How many threads make the stitch?', ['一条|One', '两条|Two', '十条|Ten'], 1, '上线和底线扣在一起。|The top and bottom threads lock together.'],
      ['什么把布往前送？|What moves the cloth along?', ['送布牙|The feed teeth', '针|The needle', '风|Wind'], 0, '小牙齿每一针推一小步。|The small teeth push one step for each stitch.'],
      ['曲柄做什么？|What does the crank do?', ['剪线|Cuts thread', '照明|Gives light', '把旋转变成上下运动|Turns spin into up and down'], 2, '轴转一圈，针上下走一次。|One turn of the shaft moves the needle down and up once.']
    ],
    wiki: ['Sewing machine', '縫紉機'], media: 'electric sewing machine',
    ctrl: { n: '踏板力度|Pedal', min: 0, max: 5, step: 1, val: 2, names: ['放开|Released', '1', '2', '3', '4', '5'] },
    out: function (v) { return [['速度|Speed', (v * 160) + ' 针/分|' + (v * 160) + ' stitches/min'], ['一分钟能缝|Seam per minute', v ? '约 ' + (v * 40) + ' 厘米|about ' + (v * 40) + ' cm' : '0'], ['功率|Power', [0, 30, 45, 60, 75, 90][v] + ' W']]; },
    chain: ['电能|Electricity', '马达转动|Motor spin', '针上下|Needle up and down', '两线相扣|Threads lock'],
    view: { cam: [-1.7, 2.7, 5.2], at: [0.05, 1.12, -0.45], k: 0.94 },
    steps: [
      { c: '电从插座来到机器，脚踏板控制速度。|Power reaches the machine, and the foot pedal controls the speed.', chain: 0 },
      { c: '马达转动，皮带带动手轮和上轴。|The motor turns, and a belt drives the handwheel and the main shaft.', chain: 1, xray: true, cam: [2.2, 2.6, 2.9], at: [0.65, 1.2, -0.5] },
      { c: '上轴末端的曲柄把旋转变成针的上下运动。|A crank at the end of the shaft changes the turning into the up-and-down of the needle.', chain: 2, xray: true, cam: [-2.0, 2.4, 2.4], at: [-0.7, 1.4, -0.4] },
      { c: '针在布下留出线圈，旋转的钩子勾住它，让两条线扣在一起。|The needle leaves a loop under the cloth. The turning hook catches it and locks the two threads.', chain: 3, xray: true, cam: [-1.7, 1.2, 1.7], at: [-0.75, 0.45, -0.4] },
      { c: '送布牙一步一步推着布走，留下一排整齐的线迹。|The feed teeth push the cloth along step by step, leaving a neat row of stitches.', chain: 3, cam: [-1.9, 2.3, 3.6], at: [-0.35, 0.85, -0.3] }
    ],
    sound: 'motor', loud: function (S) { return S.k * S.v * 0.15; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { wall: -2.2, paint: '#f2e7dc', top: '#a9754a' });
      var g = K.group([0.05, 0, -0.55]), sk = M.gloss('#5fb7ad'), wt = M.gloss('#f7f4ec'), NX = -0.8;
      /* base, pillar, arm, head */
      K.box(2.6, 0.34, 0.95, wt, [0, 0.22, 0], { p: g, shell: true, r: 0.09 }); [-1.1, 1.1].forEach(function (x) { [-0.35, 0.35].forEach(function (z) { K.cyl(0.06, 0.07, 0.05, M.rubber(), [x, 0.025, z], { p: g }); }); });
      K.box(0.72, 1.35, 0.66, sk, [0.82, 1.0, -0.05], { p: g, shell: true, r: 0.14 }); K.box(2.2, 0.56, 0.6, sk, [0.08, 1.68, -0.05], { p: g, shell: true, r: 0.16 }); K.box(0.44, 0.8, 0.56, sk, [-0.82, 1.46, -0.05], { p: g, shell: true, r: 0.12 }); K.box(1.0, 0.24, 0.012, wt, [-0.02, 1.7, 0.252], { p: g, shell: true });
      for (var i = 0; i < 5; i++) K.torus(0.045, 0.008, M.metal('#8c98a3'), [-0.4 + i * 0.19, 1.7, 0.262], { p: g, shell: true }); K.box(0.6, 0.02, 0.5, M.chrome(), [NX, 0.4, -0.02], { p: g, shell: true, r: 0.008 });
      var d1 = knob(K, g, [0.7, 1.4, 0.3], 0.14, '#f7f4ec'), d2 = knob(K, g, [0.95, 1.05, 0.3], 0.11, '#e2574c'); K.led([0.6, 1.05, 0.29], '#ff8a2a', 0.02, { p: g });
      /* handwheel */
      var hw = K.group([1.26, 1.62, -0.05], { p: g }); K.cyl(0.3, 0.3, 0.12, wt, null, { p: hw, rz: PI / 2 }); K.torus(0.29, 0.035, M.chrome(), [0.03, 0, 0], { p: hw, ry: PI / 2 }); for (i = 0; i < 3; i++) K.cyl(0.05, 0.05, 0.125, M.plastic('#9ecfc9'), [0, Math.cos(i * 2.09) * 0.17, Math.sin(i * 2.09) * 0.17], { p: hw, rz: PI / 2 });
      /* thread spool and path */
      K.cyl(0.018, 0.018, 0.45, M.chrome(), [0.55, 2.12, -0.05], { p: g }); var sp = K.group([0.55, 2.16, -0.05], { p: g }); K.cyl(0.12, 0.12, 0.26, M.fabric('#d8345f'), null, { p: sp }); [-0.15, 0.15].forEach(function (y) { K.cyl(0.14, 0.14, 0.03, wt, [0, y, 0], { p: sp }); }); K.box(0.03, 0.26, 0.012, M.white(), [0.118, 0, 0], { p: sp });
      var thm = M.plastic('#d8345f'); K.tube([[0.43, 2.15, -0.02], [-0.3, 2.06, 0.05], [-0.62, 1.98, 0.18], [-0.68, 1.62, 0.25], [-0.72, 1.3, 0.25], [-0.78, 1.62, 0.262]], 0.009, thm, { p: g, sharp: true }); var take = K.group([-0.78, 1.7, 0.25], { p: g }); K.box(0.035, 0.24, 0.02, M.chrome(), null, { p: take });
      /* main shaft, crank, needle bar */
      var sh = K.group([0.2, 1.62, -0.05], { p: g }); K.cyl(0.04, 0.04, 2.0, M.chrome(), null, { p: sh, rz: PI / 2 }); var cr = K.group([-1.0, 0, 0], { p: sh }); K.cyl(0.17, 0.17, 0.05, M.brass(), null, { p: cr, rz: PI / 2 }); K.cyl(0.03, 0.03, 0.1, M.iron(), [-0.05, 0.13, 0], { p: cr, rz: PI / 2 });
      var con = K.box(0.03, 1, 0.05, M.iron(), [-0.86, 1.4, -0.05], { p: g }), nb = K.group([NX - 0.03, 0, -0.05], { p: g }); K.cyl(0.035, 0.035, 0.75, M.chrome(), [0, 1.12, 0], { p: nb }); K.box(0.09, 0.09, 0.09, M.steel(), [0, 0.76, 0], { p: nb }); K.cyl(0.016, 0.014, 0.3, M.chrome(), [0, 0.58, 0], { p: nb }); K.cyl(0.013, 0.001, 0.07, M.chrome(), [0, 0.4, 0], { p: nb, rz: PI }).scale.y = 1; K.rod([0.015, 0.46, 0.02], [0.03, 1.2, 0.3], 0.007, thm, { p: nb });
      /* presser foot */
      K.cyl(0.025, 0.025, 0.65, M.steel(), [NX - 0.03, 0.88, -0.15], { p: g }); [-0.06, 0.06].forEach(function (x) { K.box(0.05, 0.025, 0.26, M.chrome(), [NX - 0.03 + x, 0.475, 0.0], { p: g, r: 0.008 }); }); K.box(0.17, 0.05, 0.06, M.chrome(), [NX - 0.03, 0.52, -0.14], { p: g });
      /* motor with belt to the handwheel shaft */
      var mo = K.motor([0.82, 0.78, -0.05], { p: g, r: 0.21, len: 0.4, axis: 'x' }); K.cyl(0.055, 0.055, 0.06, M.iron(), [1.1, 0.78, -0.05], { p: g, rz: PI / 2 }); K.cyl(0.19, 0.19, 0.05, M.metal(), [1.1, 1.62, -0.05], { p: g, rz: PI / 2 });
      var bp = []; for (i = 0; i <= 16; i++) { var t = -0.16 + (PI + 0.32) * i / 16; bp.push([1.1, 1.62 + Math.sin(t) * 0.2, -0.05 + Math.cos(t) * 0.2]); } for (i = 0; i <= 8; i++) { t = PI + 0.16 + (PI - 0.32) * i / 8; bp.push([1.1, 0.78 + Math.sin(t) * 0.065, -0.05 + Math.cos(t) * 0.065]); } bp.push(bp[0]); K.tube(bp, 0.018, M.rubber('#22262c'), { p: g, seg: 90 }); stream(K, S, bp, { c: '#ffffff', size: 0.08, n: 12, p: g, x: true, top: true, tex: 'soft', when: live, sp: function () { return S.k * S.v * 0.7; } });
      /* lower shaft, hook, bobbin, feed teeth */
      K.cyl(0.03, 0.03, 1.6, M.chrome(), [0.05, 0.2, -0.05], { p: g, rz: PI / 2 }); K.rod([0.85, 0.2, -0.05], [0.85, 0.6, -0.05], 0.02, M.iron(), { p: g }); var hk = K.group([NX - 0.03, 0.235, 0.0], { p: g }); K.torus(0.12, 0.022, M.chrome(), null, { p: hk, arc: 4.9 }); K.box(0.06, 0.03, 0.03, M.chrome(), [0.12, -0.02, 0], { p: hk, rz: -0.6 }); K.cyl(0.085, 0.085, 0.06, M.fabric('#3f7fd0'), [NX - 0.03, 0.235, 0.0], { p: g, rx: PI / 2 }); K.torus(0.085, 0.012, M.metal(), [NX - 0.03, 0.235, 0.035], { p: g });
      var loop = K.torus(0.1, 0.009, thm, [NX - 0.03, 0.3, 0.03], { p: g, cast: false }), fd = K.group([NX - 0.03, 0.4, 0], { p: g }); [-0.07, 0.07].forEach(function (x) { for (var j = 0; j < 7; j++) K.box(0.035, 0.03, 0.02, M.steel(), [x, 0, -0.12 + j * 0.04], { p: fd, r: 0.004, rx: 0.5 }); });
      /* cloth with stitches moving towards the back */
      var cg = K.group([-0.35, 0.445, 0], { p: g }), cm = M.fabric('#f4d35e'), cl = K.box(1.35, 0.022, 2.1, cm, [0, 0, 0.25], { p: cg, r: 0.005 }), dots = [], NS = 24, SZ = 0.075, st = many(K, cg, new T.CapsuleGeometry ? new T.CapsuleGeometry(0.011, 0.04, 3, 6) : new T.SphereGeometry(0.012, 6, 5), thm, NS, false); K.box(1.35, 0.024, 0.12, M.fabric('#5aa9a0'), [0, 0.006, -0.72], { p: cg, r: 0 });
      var pts = many(K, cg, new T.CircleGeometry(0.055, 14), M.matte('#ffffff'), 60, false);
      /* pedal */
      var pd = K.group([1.15, 0.03, 0.75]); K.box(0.62, 0.08, 0.7, M.black(), [0, 0.04, 0], { p: pd }); var pt = K.group([0, 0.09, -0.3], { p: pd }); K.box(0.56, 0.07, 0.62, M.plastic('#4b5663'), [0, 0.03, 0.31], { p: pt }); for (i = 0; i < 5; i++) K.box(0.46, 0.02, 0.03, M.rubber(), [0, 0.07, 0.1 + i * 0.1], { p: pt }); K.tube([[1.15, 0.08, 0.4], [1.25, 0.04, 0.1], [1.4, 0.04, -0.35], [1.3, 0.2, -0.6]], 0.025, M.rubber());
      var a = 0, lampM = flame('#fff4cf', 0); K.cyl(0.07, 0.07, 0.03, lampM, [-0.66, 1.07, 0.1], { p: g }); var lg = K.glow([-0.66, 0.95, 0.1], '#fff1c4', 0.8, { p: g });
      K.on(function () {
        var k = S.k * S.v / 5, pa = a; a += S.dt * k * (S.xray ? 7 : 11); mo.run(a * 3.2, k); sh.rotation.x = a; hw.rotation.x = a; sp.rotation.y = a * 0.12; hk.rotation.z = -a * 2;
        var cy = Math.cos(a), y = 0.12 + cy * 0.13; nb.position.y = y - 0.02; var top = 1.62 + cy * 0.13, zz = Math.sin(a) * 0.13, bot = 1.38 + y - 0.12; con.scale.y = Math.max(0.05, Math.hypot(top - bot, zz)); con.position.y = (top + bot) / 2; con.position.z = -0.05 + zz / 2; con.rotation.x = Math.atan2(zz, top - bot); take.position.y = 1.72 + Math.cos(a - 1) * 0.1;
        var dn = clamp(-cy * 1.2); loop.scale.set(0.3 + dn, 0.3 + dn * 1.1, 1); loop.visible = dn > 0.05; loop.position.y = 0.36 - dn * 0.12; fd.position.y = 0.4 + clamp(cy) * 0.05; fd.position.z = -Math.sin(a) * 0.035;
        var n = a / (2 * PI), whole = Math.floor(n), fr = H.ease((n - whole - 0.0) * 2 > 1 ? 1 : (n - whole) * 2), mv = (whole + fr) * SZ;
        for (var i = 0; i < NS; i++) { var z = -0.05 - (i + frac(mv / SZ)) * SZ; if (i > whole + 8 || z < -0.8) st.hide(i); else st.put(i, NX - 0.03 + 0.35, 0.02, z, 1, 1, 1, PI / 2); } st.done();
        for (i = 0; i < 60; i++) { var gx = -0.55 + (i % 6) * 0.22, gz = frac(((i / 6) | 0) / 10 + (i % 2) * 0.05 - mv / 2.0) * 2.0 - 0.72; if (Math.abs(gx - (NX + 0.32)) < 0.08) pts.hide(i); else pts.put(i, gx, 0.0135, gz, 1, 1, 1, -PI / 2); } pts.done();
        pt.rotation.x = 0.2 - k * 0.2; lampM.emissiveIntensity = S.on ? 1.4 : 0; lg.material.opacity = S.on ? 0.35 : 0; d1.rotation.z = 0.5; d2.rotation.z = -0.8; pa = 0;
      });
      amps(K, S, [[1.22, 0.3, -0.15], [1.05, 0.35, 0.15], [0.9, 0.6, 0.12], [0.82, 0.78, 0.08]], { p: g });
      liveMains(K, S, [1.5, 1.35, -2.13], [[1.55, 0.6, -1.9], [1.6, 0.1, -1.4], [1.45, 0.2, -0.85], [1.33, 0.25, -0.65]]);
      K.label('马达|Motor', [1.0, 0.65, -0.3], { xray: true, to: 1 }); K.label('曲柄|Crank', [-0.85, 1.95, -0.4], { xray: true, from: 2, to: 2 }); K.label('旋转钩|Hook', [-0.55, 0.15, -0.3], { xray: true, from: 3 }); K.label('底线梭芯|Bobbin', [-1.05, 0.3, -0.3], { xray: true, from: 3 }); K.label('针|Needle', [-0.9, 0.85, -0.35], { from: 2 }); K.label('踏板|Pedal', [1.15, 0.35, 0.8], { to: 0 });
    }
  });
})();
