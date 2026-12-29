/* Set D: bathroom gadgets, media and digital (20). */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360;
  var PI = Math.PI, rnd = H.rnd, frac = H.frac, clamp = H.clamp, ease = H.ease, lerp = H.lerp;
  var UP = new T.Vector3(0, 1, 0), SKIN = '#e9b792';
  function live(S) { return S.on && S.v > 0; }

  /* n flat ribbons of hair; fn(i, u 0..1, vec, S) places the point u along strand i */
  function strands(K, n, seg, w, color, fn, o) {
    o = o || {};
    var pos = new Float32Array(n * (seg + 1) * 6), col = new Float32Array(pos.length), idx = [], c = new T.Color(color), v = new T.Vector3();
    var sd = o.side || [1, 0, 0];
    for (var i = 0; i < n; i++) for (var j = 0; j <= seg; j++) {
      var b = (i * (seg + 1) + j) * 2, q = 0.7 + rnd(i * 3 + 1) * 0.65;
      for (var e = 0; e < 2; e++) { col[(b + e) * 3] = c.r * q; col[(b + e) * 3 + 1] = c.g * q; col[(b + e) * 3 + 2] = c.b * q; }
      if (j < seg) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    var g = new T.BufferGeometry(); g.setIndex(idx);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.computeVertexNormals();
    var m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1, side: T.DoubleSide }));
    m.frustumCulled = false; m.castShadow = true; (o.p || K.root).add(m);
    K.on(function (S) {
      for (var i = 0; i < n; i++) for (var j = 0; j <= seg; j++) {
        var u = j / seg, b = (i * (seg + 1) + j) * 6, ww = w * (u > 0.8 ? 1 - (u - 0.8) * 3.5 : 1);
        fn(i, u, v, S);
        pos[b] = v.x - sd[0] * ww; pos[b + 1] = v.y - sd[1] * ww; pos[b + 2] = v.z - sd[2] * ww;
        pos[b + 3] = v.x + sd[0] * ww; pos[b + 4] = v.y + sd[1] * ww; pos[b + 5] = v.z + sd[2] * ww;
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    });
    return m;
  }
  /* many short straight hairs: list = [{p:Vector3, d:Vector3}], set(i, len) */
  function stubble(K, list, r, color, p) {
    var g = new T.CylinderGeometry(r * 0.6, r, 1, 5); g.translate(0, 0.5, 0);
    var im = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: color, roughness: 0.6 }), list.length);
    im.frustumCulled = false; im.castShadow = true; (p || K.root).add(im);
    var m = new T.Matrix4(), s = new T.Vector3(), qs = list.map(function (h) { return new T.Quaternion().setFromUnitVectors(UP, h.d); });
    return { set: function (i, len) { s.set(1, Math.max(0.001, len), 1); m.compose(list[i].p, qs[i], s); im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; } };
  }
  /* a hand wrapped round something of radius R whose length is the local y axis; arm goes to `arm` */
  function grip(K, pos, R, arm, o) {
    o = o || {}; var g = K.group(pos, o), k = o.k || 1, sk = K.m.matte(SKIN);
    for (var i = 0; i < 4; i++) {
      var y = (i - 1.5) * 0.19 * k;
      var f = K.torus(R + 0.05 * k, 0.088 * k, sk, [0, y, 0], { p: g, rx: PI / 2, arc: 3.7 - i * 0.12, shell: true });
      var a = 3.7 - i * 0.12; K.ball(0.09 * k, sk, [Math.cos(a) * (R + 0.05 * k), y, Math.sin(a) * (R + 0.05 * k)], { p: g, shell: true });
    }
    K.ball(0.32 * k, sk, [R * 0.75 + 0.05, 0, -R * 0.55], { p: g, s: [0.75, 1.2, 1], shell: true });
    K.tube([[R + 0.1, 0.05, -R * 0.4], [R * 0.9, 0.42 * k, R * 0.5], [R * 0.2, 0.55 * k, R + 0.05]], 0.095 * k, sk, { p: g, shell: true });
    K.rod([R * 0.75 + 0.1, 0, -R * 0.6], arm, 0.2 * k, sk, { p: g, shell: true });
    return g;
  }
  /* a bendy cable from A to D (Vector3s that may move): pull B and C give the curve; also carries current beads */
  function cord(K, r, A, B, C, D, o) {
    o = o || {}; var N = 26, Q = 7, pos = new Float32Array((N + 1) * Q * 3), nor = new Float32Array(pos.length), idx = [], i, j;
    for (i = 0; i < N; i++) for (j = 0; j < Q; j++) { var a = i * Q + j, b = i * Q + (j + 1) % Q; idx.push(a, b, a + Q, b, b + Q, a + Q); }
    var g = new T.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    var m = new T.Mesh(g, new T.MeshStandardMaterial({ color: o.color || '#3a3f47', roughness: 0.8, side: T.DoubleSide })); m.frustumCulled = false; m.castShadow = true; (o.p || K.root).add(m);
    var p = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), bi = new T.Vector3(), ref = new T.Vector3(0.13, 0.2, 0.97).normalize();
    function at(u, v) { var w = 1 - u; return v.set(0, 0, 0).addScaledVector(A, w * w * w).addScaledVector(B, 3 * w * w * u).addScaledVector(C, 3 * w * u * u).addScaledVector(D, u * u * u); }
    K.on(function () {
      for (var i = 0; i <= N; i++) {
        at(Math.min(1, i / N + 0.01), t); at(Math.max(0, i / N - 0.01), p); t.sub(p).normalize(); at(i / N, p);
        n.crossVectors(t, ref).normalize(); bi.crossVectors(t, n);
        for (var j = 0; j < Q; j++) { var c = Math.cos(j / Q * 6.2832), s = Math.sin(j / Q * 6.2832), k = (i * Q + j) * 3, nx = n.x * c + bi.x * s, ny = n.y * c + bi.y * s, nz = n.z * c + bi.z * s; pos[k] = p.x + nx * r; pos[k + 1] = p.y + ny * r; pos[k + 2] = p.z + nz * r; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    });
    var ph = 0; K.on(function (S) { ph += S.dt * (o.speed || 0.25); });
    if (o.flow !== false) { var f = K.particles(o.n || 9, o.fc || '#ffc400', 0.16, function (i, v, S) { if (o.when ? !o.when(S) : !S.on) return false; at(frac(i / (o.n || 9) + ph), v); }, { tex: 'spark', o: 1, p: o.p }); f.material.depthTest = false; f.renderOrder = 8; }
    return m;
  }
  /* a friendly mannequin head facing +z */
  function head(K, pos, r, o) {
    o = o || {}; var g = K.group(pos, o), sk = K.m.matte(o.skin || SKIN), dk = K.m.matte('#5a3a2c');
    K.ball(r, sk, null, { p: g, s: [0.86, 1.1, 0.95] });
    K.ball(r * 0.13, sk, [0, -r * 0.08, r * 0.95], { p: g, s: [0.8, 1.2, 1] });
    [-1, 1].forEach(function (s) {
      K.ball(r * 0.19, sk, [s * r * 0.86, -r * 0.05, 0], { p: g, s: [0.45, 1, 0.8] });
      K.torus(r * 0.13, r * 0.022, dk, [s * r * 0.33, r * 0.1, r * 0.87], { p: g, arc: PI, rz: PI, ry: s * 0.3 });
      K.torus(r * 0.17, r * 0.022, dk, [s * r * 0.34, r * 0.3, r * 0.82], { p: g, arc: 1.8, rz: 0.67, ry: s * 0.3 });
      K.ball(r * 0.13, K.m.matte('#eea08c'), [s * r * 0.5, -r * 0.22, r * 0.73], { p: g, s: [1, 0.7, 0.3], ry: s * 0.6 });
    });
    K.torus(r * 0.2, r * 0.028, K.m.matte('#c4574f'), [0, -r * 0.36, r * 0.82], { p: g, arc: 2.2, rz: PI + 0.47, rx: 0.3 });
    if (o.neck !== false) K.cyl(r * 0.36, r * 0.42, r * 1.0, sk, [0, -r * 1.35, -r * 0.08], { p: g });
    return g;
  }

  /* ================= hair dryer ================= */
  H.item({
    id: 'hair-dryer', room: 'bath', e: '💨', n: '吹风机|Hair dryer',
    what: '用热风把湿头发里的水吹走的手持电器。|A hand-held appliance that uses warm moving air to carry the water out of wet hair.',
    how: '小马达带动风扇，从后面吸进空气。空气穿过通电发红的电热丝，变成热风，从风嘴吹出。热让水更快蒸发，风把湿气带走，头发就干了。风一停，温控开关会切断电热丝，避免过热。|A small motor spins a fan that sucks air in at the back. The air passes over glowing heating wire and leaves the nozzle hot. Heat makes the water evaporate faster and the wind carries the damp air away. If the airflow is blocked, a thermal switch cuts the heater before it gets too hot.',
    nums: [['功率|Power', '1000–2200 W'], ['出风温度|Air temperature', '约 60–100°C|about 60–100°C'], ['吹 10 分钟耗电|10 minutes uses', '约 0.3 度|about 0.3 kWh']],
    year: 1890, place: ['法国巴黎|Paris, France', 48.86, 2.35],
    hist: '法国发型师亚历山大·戈德弗鲁瓦（Alexandre Godefroy）做出早期的吹发机，体积很大，客人要坐在下面。手持式在 20 世纪初才出现。|French hairdresser Alexandre Godefroy made one of the first hair-drying machines. It was large and customers sat under it. Hand-held dryers came in the early 1900s.',
    facts: ['大部分电都用来发热，马达只用很少一部分。|Nearly all the power makes heat. The motor uses only a small share.', '冷风档能让发型定型，因为头发降温时会“记住”形状。|The cool shot helps set a style, because hair keeps its shape as it cools.'],
    safety: '绝不能在浴缸、装满水的洗手盆旁或手湿时使用；进风口不要被头发或毛巾堵住。用完拔插头。|Never use it near a full bath or basin or with wet hands. Keep hair and towels away from the air inlet, and unplug it after use.',
    quiz: [
      ['热风里的热从哪里来？|Where does the heat come from?', ['电热丝|The heating wire', '风扇叶|The fan blades', '头发|The hair'], 0, '电流通过电热丝，电变成热。|Current through the wire turns electricity into heat.'],
      ['风的作用是什么？|What does the wind do?', ['给头发上色|Colours the hair', '带走水蒸气|Carries water vapour away', '让水结冰|Freezes the water'], 1, '湿空气被吹走，水才能继续蒸发。|Moving the damp air away lets more water evaporate.'],
      ['为什么不能堵住进风口？|Why must the inlet stay clear?', ['会变安静|It gets quiet', '会变冷|It gets cold', '会过热|It overheats'], 2, '没有风带走热量，里面会越来越烫。|Without air to carry heat away, the inside gets hotter and hotter.']
    ],
    wiki: ['Hair dryer', '吹风机'], media: 'hair dryer',
    ctrl: { n: '档位|Setting', min: 0, max: 3, step: 1, val: 3, names: ['关|Off', '冷风|Cool', '温风|Warm', '热风|Hot'] },
    out: function (v) { return [['功率|Power', [0, 80, 900, 1800][v] + ' W'], ['出风温度|Air', ['室温|room', '约 30°C|about 30°C', '约 60°C|about 60°C', '约 90°C|about 90°C'][v]], ['吹干约需|Dry in about', ['—', '20 分钟|20 min', '10 分钟|10 min', '6 分钟|6 min'][v]]]; },
    chain: ['电能|Electricity', '转动|Rotation', '热|Heat', '热风|Hot air'],
    view: { cam: [1.5, 2.9, 7.1], at: [0, 1.7, 0] },
    steps: [
      { c: '电从墙上插座沿着电线，进入吹风机的手柄。|Electricity leaves the wall socket and runs along the cord into the handle.', chain: 0, cam: [1.5, 2.4, 7.4], at: [-0.05, 1.55, -0.4] },
      { c: '推开开关，电流让小马达转动，风扇从后面把空气吸进来。|Slide the switch and current spins the small motor. Its fan sucks air in at the back.', chain: 1, xray: true, cam: [-2.6, 3.5, 4.4], at: [-1.1, 2.2, 0] },
      { c: '电流也通过电热丝，电热丝发红发烫。|Current also runs through the heating wire, which glows red hot.', chain: 2, xray: true, cam: [0.3, 3.2, 4.2], at: [-0.7, 2.25, 0] },
      { c: '空气穿过电热丝变热，从风嘴冲出来。|Air rushes over the wire, heats up and shoots out of the nozzle.', chain: 3, xray: true, cam: [0.8, 3, 6.2], at: [-0.3, 2.1, 0] },
      { c: '热风把头发里的水变成水汽带走，头发飘起来，慢慢变干。|The hot wind turns the water in the hair into vapour and carries it off. The hair flies up and dries.', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m; K.room('bath');
      var g = K.group([-0.98, 2.35, 0]); g.rotation.y = PI / 2;
      var red = M.gloss('#d94f6b');
      K.lathe([[0.4, -0.98], [0.5, -0.94], [0.57, -0.75], [0.58, -0.35], [0.5, 0.25], [0.41, 0.75], [0.4, 0.92]], red, null, { p: g, rx: PI / 2, shell: true });
      K.torus(0.405, 0.03, M.chrome(), [0, 0, 0.9], { p: g, shell: true });
      var noz = K.lathe([[0.39, 0.86], [0.37, 1.0], [0.34, 1.34], [0.3, 1.34]], M.black(), null, { p: g, rx: PI / 2, shell: true }); noz.scale.z = 0.72;
      K.grille(0.42, [0, 0, -0.97], { p: g, spokes: 18, ry: PI, dome: 0.06 });
      K.torus(0.44, 0.045, M.chrome(), [0, 0, -0.96], { p: g });
      /* handle, switch, stand */
      K.lathe([[0.17, 0], [0.2, 0.05], [0.205, 0.5], [0.23, 1.2], [0.28, 1.65]], red, [0, -2.12, -0.3], { p: g, shell: true });
      K.box(0.05, 0.42, 0.16, M.black(), [-0.21, -1.05, -0.3], { p: g });
      var sw = K.box(0.06, 0.13, 0.13, M.white(), [-0.24, -1.05, -0.3], { p: g });
      K.cyl(0.62, 0.68, 0.09, M.white(), [-1.28, 0.045, 0]); K.cyl(0.25, 0.3, 0.26, M.white(), [-1.28, 0.2, 0], { open: true });
      /* inside: fan, motor, mica cross, heating wire */
      var fan = K.blades(7, 0.08, 0.45, 0.34, 0.75, M.plastic('#5aa7d8'), [0, 0, -0.74], { p: g });
      K.cyl(0.13, 0.13, 0.14, M.black(), [0, 0, -0.74], { p: g, rx: PI / 2 });
      var mo = K.motor([0, 0, -0.42], { p: g, r: 0.23, len: 0.34 });
      K.box(0.68, 0.02, 0.8, M.matte('#d8c7a0'), [0, 0, 0.34], { p: g, r: 0 }); K.box(0.02, 0.68, 0.8, M.matte('#d8c7a0'), [0, 0, 0.34], { p: g, r: 0 });
      var hm = M.glow('#ff5a1f', 0);
      var c1 = K.coil([0, 0, 0.34], 0.31, 0.72, 8, 0.02, hm, { p: g, axis: 'z' }), c2 = K.coil([0, 0, 0.34], 0.19, 0.72, 8, 0.016, hm, { p: g, axis: 'z' });
      var red2 = K.glow([0, 0, 0.34], '#ff5a1f', 1.7, { p: g });
      K.box(0.12, 0.07, 0.16, M.steel(), [0.12, 0.05, 0.08], { p: g });
      K.flow([[0, -2.0, -0.3], [0, -0.5, -0.3], [0, -0.25, -0.42], [0, 0, -0.42]], { p: g, size: 0.13, when: live });
      K.flow([[0, -0.5, -0.3], [0, -0.42, 0], [0.31, 0, 0.0], [0, 0.31, 0.2], [-0.31, 0, 0.4], [0, -0.31, 0.55], [0.31, 0, 0.7]], { p: g, size: 0.13, when: function (S) { return S.on && S.v > 1; } });
      K.mains([0.15, 1.05, -2.94], [[0.12, 0.35, -2.6], [-0.5, 0.05, -1.9], [-1.2, 0.05, -1.1], [-1.28, 0.1, -0.35], [-1.28, 0.24, 0]]);
      /* head facing the wind, hair streaming back */
      var hd = head(K, [1.02, 2.25, 0], 0.5, { ry: -PI / 2 });
      K.lathe([[0.0, 0], [0.62, 0.0], [0.66, 0.5], [0.55, 0.95], [0.24, 1.15]], M.fabric('#6fa8a0'), [1.05, 0.36, 0]);
      K.cyl(0.5, 0.6, 0.38, M.white(), [1.05, 0.19, 0]);
      K.dome(0.5, M.matte('#4a2c1c'), [1.07, 2.32, 0], { rz: -0.45 }).scale.set(0.98, 1.06, 0.93);
      var flow = 0;
      strands(K, 90, 12, 0.03, '#5a3420', function (i, u, v, S) {
        var a = rnd(i) * 2.6 - 1.3, h = rnd(i + 50), r = 0.47, k = flow * (0.75 + 0.35 * rnd(i + 9));
        var x0 = 1.1 + Math.cos(a) * r * (0.6 + h * 0.3), z0 = Math.sin(a) * r * 0.95, y0 = 2.72 - h * 0.45, L = 1.15 + rnd(i + 3) * 0.5;
        var fl = Math.sin(S.t * 9 + i * 1.7 - u * 6) * 0.11 * k * u;
        var bend = Math.sin(Math.min(1, u * 2.2) * 1.2);
        v.set(x0 + 0.16 * bend + u * u * L * 0.55 * k, y0 - L * u * (1 - 0.62 * k) + fl, z0 * (1 + 0.2 * u) + fl * 0.6);
      }, { side: [0.4, 0.3, 0.85] });
      /* water leaving */
      K.particles(30, '#4aa6e8', 0.1, function (i, v, S) {
        if (!live(S)) return false;
        var u = frac(S.t * (0.25 + S.v * 0.12) + rnd(i)); if (rnd(i + 7) > S.v / 3 + 0.2) return false;
        v.set(1.45 + rnd(i + 1) * 0.4 + u * 0.7, 2.5 - rnd(i + 2) * 1.0 + u * 0.5, (rnd(i + 3) - 0.5) * 0.8);
      }, { tex: 'drop' });
      var w1 = K.wind([-2.3, 2.35, 0], [1, 0, 0], function (S) { return S.k * (S.v ? 0.4 + S.v * 0.2 : 0); }, { n: 16, spread: 0.45, len: 0.6, fan: -0.3 });
      var w2 = K.wind([0.2, 2.35, 0], [1, 0.02, 0], function (S) { return S.k * (S.v ? 0.5 + S.v * 0.22 : 0); }, { n: 40, spread: 0.26, len: 1.6, fan: 2 });
      var cols = [new T.Color('#2f9be8'), new T.Color('#2f9be8'), new T.Color('#f08a3c'), new T.Color('#f0452c')], ang = 0, heat = 0;
      K.on(function () {
        var sp = [0, 0.6, 0.8, 1][S.v] * S.k; flow += (sp - flow) * Math.min(1, S.dt * 4 + (S.force ? 0.15 : 0));
        ang += S.dt * sp * 16; fan.rotation.z = ang; mo.run(ang, sp);
        var hot = [0, 0, 0.55, 1][S.v] * S.k; heat += (hot - heat) * Math.min(1, S.dt * 3);
        K.heat(c1, heat); red2.material.opacity = S.xray ? heat * 0.55 : 0;
        w2.material.color.copy(cols[S.v]); sw.position.y = -1.17 + S.v * 0.08;
      });
      K.label('风扇|Fan', [-1.72, 2.9, 0.2], { xray: true, from: 1 }); K.label('电热丝|Heating wire', [-0.6, 2.75, 0.2], { xray: true });
      K.label('马达|Motor', [-1.4, 2.05, 0.3], { xray: true }); K.label('热风|Hot air', [0.35, 2.75, 0.2], { from: 4 }); K.label('开关|Switch', [-1.28, 1.3, 0.3], { to: 1 });
    }
  });

  /* ================= hair straightener ================= */
  H.item({
    id: 'hair-straightener', room: 'bath', e: '💇', n: '直发夹|Hair straightener',
    what: '两片发热的板夹住头发，把弯曲的头发压直。|Two hot plates that press a lock of hair and make it straight.',
    how: '电流通过板后面的陶瓷发热片，发热片很快变烫，把热传给光滑的夹板。温度传感器不断量温度，电路板据此通电或断电，让温度保持稳定。头发里有很多小小的“氢键”，受热会松开；头发被拉直后变凉，氢键在新位置重新连上。|Current flows through ceramic heaters behind the plates and they quickly heat the smooth plates. A sensor keeps checking the temperature and the circuit switches the heaters on and off to hold it steady. Hair is held in shape by many tiny hydrogen bonds. Heat loosens them, and as the hair cools straight they join up again in the new shape.',
    nums: [['温度|Temperature', '120–230°C'], ['功率|Power', '25–60 W'], ['预热|Warm-up', '约 30–60 秒|about 30–60 s']],
    year: 1872, place: ['法国巴黎|Paris, France', 48.86, 2.35],
    hist: '发型师马塞尔·格拉托（Marcel Grateau）在巴黎推广用火烤热的发钳做造型，是今天电夹板的前身。|Hairdresser Marcel Grateau made heated styling irons popular in Paris. They are the ancestors of today’s electric irons.',
    facts: ['洗头或遇到潮湿天气，直发又会变弯，因为水也能松开氢键。|Washing or damp weather brings the curls back, because water loosens the bonds too.', '太烫会伤头发：细软的头发用较低温度就够了。|Too much heat damages hair. Fine hair needs only a low setting.'],
    safety: '夹板可热过 200°C，会立刻烫伤；用完放在耐热垫上，远离幼儿，等完全凉了才收起来。头发要先干透。|The plates can pass 200°C and burn at once. Rest it on a heat-proof mat away from small children and store it only when cold. Hair must be dry first.',
    quiz: [
      ['什么部分发热？|Which part makes the heat?', ['陶瓷发热片|The ceramic heaters', '电线|The cord', '塑料外壳|The plastic case'], 0, '发热片贴在夹板后面。|They sit right behind the plates.'],
      ['头发为什么会变直？|Why does the hair turn straight?', ['被剪短了|It is cut', '热松开氢键，冷却后定型|Heat loosens bonds, cooling sets them', '涂了胶水|It is glued'], 1, '冷却后氢键在直的位置重新连上。|On cooling, the bonds re-form in the straight shape.'],
      ['什么会让头发又变弯？|What brings the curls back?', ['光|Light', '声音|Sound', '水和潮湿|Water and damp'], 2, '水会再次松开氢键。|Water loosens the bonds again.']
    ],
    wiki: ['Hair iron', '电发夹'], media: 'hair straightener flat iron',
    ctrl: { n: '温度|Temperature', min: 100, max: 220, step: 20, val: 180, unit: '°C' },
    out: function (v) { return [['夹板温度|Plates', v + '°C'], ['拉直效果|Straightening', v < 120 ? '几乎没有|almost none' : v < 160 ? '一点点|a little' : v < 200 ? '很直|very straight' : '笔直|dead straight'], ['适合|Suits', v < 140 ? '太低|too cool' : v < 180 ? '细软发|fine hair' : v < 210 ? '一般头发|normal hair' : '粗硬发，小心伤发|thick hair, may damage']]; },
    chain: ['电能|Electricity', '热|Heat', '氢键松开|Bonds loosen', '直发|Straight hair'],
    view: { cam: [1.8, 2.7, 6.9], at: [0, 1.9, 0] },
    steps: [
      { c: '插上电，电流沿着电线进入夹板的手柄。头发还是弯弯的。|Plugged in, current runs along the cord into the handle. The hair is still wavy.', chain: 0, cam: [1.6, 2.5, 7.4], at: [0, 1.85, -0.3] },
      { c: '电路板把电送到夹板后面的陶瓷发热片，发热片变烫。|The circuit board sends current to the ceramic heaters behind the plates, and they heat up.', chain: 1, xray: true, cam: [2.6, 4.0, 4.8], at: [0.1, 2.3, 0] },
      { c: '传感器量温度：不够热就通电，够热就断电，温度保持稳定。|A sensor checks the heat: too cool, power on; hot enough, power off. The temperature stays steady.', chain: 1, xray: true, cam: [0.3, 3.4, 4.6], at: [0.1, 2.2, 0] },
      { c: '夹住头发往下滑，热让头发里的氢键松开。|The plates close on the hair and glide down. Heat loosens the hydrogen bonds in the hair.', chain: 2, cam: [2.4, 2.6, 5.2], at: [0.7, 1.9, 0] },
      { c: '滑过的地方变凉后就定型：上面直，下面还没夹到，仍是弯的。|Hair that has cooled keeps its new shape: straight above, still wavy below where the plates have not been.', chain: 3 }
    ],
    sound: 'heat',
    build: function (K, S) {
      var M = K.m; K.room('bath', { tile: '#f3e8ee' });
      /* salon stand */
      K.box(1.3, 0.09, 1.1, M.gloss('#39404e'), [-1.1, 0.045, -0.45]); K.cyl(0.05, 0.05, 3.7, M.chrome(), [-1.45, 1.85, -0.6]);
      K.rod([-1.45, 3.62, -0.6], [1.3, 3.62, 0], 0.045, M.chrome()); K.box(1.2, 0.2, 0.2, M.gloss('#e07a9a'), [0.9, 3.55, 0.02], { r: 0.08 });
      var tong = K.group([-1.55, 2.9, 0]);
      K.box(0.26, 0.2, 0.5, M.black(), [0.1, 0, -0.5], { p: tong });
      var body = M.gloss('#8a5fc7'), arms = [], heaters = [], halo = [];
      [1, -1].forEach(function (s) {
        var a = K.group(null, { p: tong });
        K.extrude([[-0.05, -0.1], [0.2, -0.13], [1.5, -0.13], [3.2, -0.13], [3.3, -0.08], [3.28, 0.08], [3.05, 0.17], [1.5, 0.2], [0.2, 0.15], [-0.05, 0.1]], 0.46, body, [0, s * 0.19, 0], { p: a, rx: s < 0 ? PI : 0, shell: true, bevel: 0.05 });
        K.box(1.35, 0.04, 0.42, M.gloss('#d9a78c'), [2.48, s * 0.045, 0], { p: a });
        var hm = M.glow('#ff5a1f', 0), h = K.box(1.15, 0.05, 0.26, hm, [2.48, s * 0.1, 0], { p: a }); heaters.push(h);
        halo.push(K.glow([2.48, s * 0.12, 0], '#ff5a1f', 1.1, { p: a }));
        K.tube([[0.4, s * 0.2, 0.08], [1.2, s * 0.22, 0.08], [1.9, s * 0.14, 0.05]], 0.018, M.rubber('#c33'), { p: a }); K.tube([[0.4, s * 0.2, -0.08], [1.2, s * 0.22, -0.08], [1.9, s * 0.14, -0.05]], 0.018, M.rubber('#224'), { p: a });
        arms.push(a);
        K.flow([[0.1, s * 0.12, 0.08], [1.2, s * 0.22, 0.08], [1.9, s * 0.14, 0.05], [3.0, s * 0.12, 0]], { p: a, size: 0.13 });
      });
      K.ball(0.06, M.glow('#2bc4ff', 0.7), [2.48, 0.16, 0], { p: arms[0] });
      K.cyl(0.2, 0.2, 0.52, M.chrome(), [0.0, 0, 0], { p: tong, rx: PI / 2 });
      var pc = K.pcb(0.8, 0.3, [0.85, 0.24, 0], { p: arms[0] });
      K.screen(0.62, 0.2, function (x, W, Hh, S) { x.fillStyle = '#10151f'; x.fillRect(0, 0, W, Hh); x.fillStyle = S.on ? '#7dfcc3' : '#33423d'; x.font = '700 130px system-ui'; x.textAlign = 'center'; x.fillText(S.on ? Math.round(25 + (S.v - 25) * S.k) + '°C' : '--', W / 2, Hh * 0.82); }, [1.1, 0.2, 0.29], { p: arms[0] });
      K.led([1.6, 0.2, 0.28], '#ff4a3a', 0.035, { p: arms[0] });
      var cord = [[-1.5, 0.1, -2.2], [-1.75, 0.06, -1.2], [-1.75, 0.6, -0.55], [-1.75, 1.6, -0.3]];
      K.mains([-0.55, 1.15, -2.94], [[-0.7, 0.4, -2.7]].concat(cord));
      /* last bit of cord follows the tong */
      var lead = K.rod([-1.75, 1.6, -0.3], [-1.75, 2.9, -0.3], 0.035, M.rubber('#3a4047'));
      var y = 2.9, u = 0, close = 0;
      strands(K, 60, 34, 0.022, '#7a4526', function (i, q, v, S) {
        var hy = 3.5 - q * 3.15, x = 0.42 + (i / 59) * 0.96, z = (rnd(i) - 0.5) * 0.24;
        var eff = clamp((S.v - 105) / 85), done = clamp((hy - y) * 5 + 0.5) * S.k * eff, wav = (1 - done) * clamp((3.5 - hy) * 1.6);
        var pinch = Math.exp(-Math.pow((hy - y) * 4, 2)) * close;
        v.set(x + Math.sin(hy * 7.5 + rnd(i + 2) * 0.9) * 0.15 * wav * (1 - pinch) + (x - 0.9) * 0.25 * wav, hy, (z + Math.cos(hy * 7.5 + rnd(i + 4)) * 0.13 * wav) * (1 - pinch * 0.9));
      }, { side: [1, 0, 0.2] });
      K.steam([0.9, 0, 0.1], function (S) { return S.step >= 3 ? clamp((S.v - 130) / 90) * 0.5 : 0; }, { n: 16, h: 0.7, r: 0.3, size: 0.3, p: tong2() });
      function tong2() { var g = K.group([0, 2.9, 0]); K.on(function () { g.position.y = y; }); return g; }
      K.on(function () {
        var run = S.step >= 3 && S.on;
        if (run) u = frac(u + S.dt * 0.16); else u = 0;
        var tgt = run ? (u < 0.88 ? lerp(3.1, 0.75, ease(u / 0.88)) : lerp(0.75, 3.1, ease((u - 0.88) / 0.12))) : 2.4;
        y += (tgt - y) * Math.min(1, S.dt * 7); close += ((run && u < 0.86 ? 1 : 0) - close) * Math.min(1, S.dt * 8);
        tong.position.y = y; arms[0].rotation.z = 0.1 * (1 - close); arms[1].rotation.z = -0.1 * (1 - close);
        lead.scale.y = Math.max(0.05, y - 1.6); lead.position.y = 1.6 + (y - 1.6) / 2;
        var k = S.k * (S.v - 60) / 160, cyc = S.step === 2 ? 0.7 + 0.3 * Math.sign(Math.sin(S.t * 2.5)) : 1;
        heaters.forEach(function (h) { K.heat(h, k * cyc); }); halo.forEach(function (h) { h.material.opacity = S.xray ? k * 0.35 * cyc : 0; });
      });
      K.label('夹板|Plates', heaters[1], { to: 0 }); K.label('发热片|Ceramic heater', heaters[1], { xray: true }); K.label('电路板|Circuit board', pc, { xray: true });
      K.label('已拉直|Straight', [1.5, 3.2, 0.1], { from: 4 }); K.label('还没夹|Still wavy', [1.55, 0.6, 0.1], { from: 4 });
    }
  });

  /* ================= shaver ================= */
  H.item({
    id: 'shaver', room: 'bath', e: '🪒', n: '电动剃须刀|Electric shaver',
    what: '用高速转动的小刀片剪掉胡子，刀片藏在薄薄的金属网后面，不直接碰到皮肤。|It snips whiskers with fast spinning blades hidden behind a thin metal guard, so the blades never touch the skin.',
    how: '电池推动小马达，马达通过齿轮同时带动三个刀头。胡子穿过刀网的细缝伸进去，里面的刀片转过来，像剪刀一样把它剪断。刀头会浮动，贴着脸的弯曲。胡渣留在刀头里，要定时清理。|A battery drives a small motor, which turns three cutters at once through gears. Whiskers poke through narrow slots in the guard and the spinning blades cut them against the slot edges, like scissors. The heads float to follow the curves of the face. The clippings stay inside and must be emptied.',
    nums: [['马达转速|Motor speed', '约 5000–9000 转/分|about 5000–9000 rpm'], ['功率|Power', '约 3–10 W|about 3–10 W'], ['充一次可用|One charge', '约 40–60 分钟|about 40–60 min'], ['刀网厚度|Guard thickness', '约 0.1 mm|about 0.1 mm']],
    year: 1939, place: ['荷兰埃因霍温|Eindhoven, Netherlands', 51.44, 5.47],
    hist: '工程师亚历山大·霍洛维茨（Alexandre Horowitz）设计出旋转刀头的电动剃须刀。往复式的电动剃须刀则在约十年前由美国人雅各布·希克发明。|Engineer Alexandre Horowitz designed a shaver with a rotating cutter. The American Jacob Schick had made a back-and-forth electric shaver about ten years earlier.',
    facts: ['胡子一天大约长 0.3–0.4 毫米。|Whiskers grow about 0.3–0.4 mm a day.', '刀片和刀网互相摩擦，用久了会一起磨合得更贴。|The blades and guard wear against each other and fit better over time.'],
    safety: '刀网破了就不要用，会割伤皮肤；不要几个人共用。只有标明可水洗的机型才能冲水，充电时不要碰水。|Do not use it with a broken guard, because it can cut skin, and do not share it. Rinse only models marked washable, and never while charging.',
    quiz: [
      ['为什么刀片不会割到脸？|Why don’t the blades cut the face?', ['前面有刀网|There is a guard in front', '刀片是橡皮|They are rubber', '刀片不会动|They do not move'], 0, '只有胡子能穿过细缝。|Only whiskers fit through the slots.'],
      ['一个马达怎样带动三个刀头？|How does one motor turn three heads?', ['用水|With water', '用齿轮|With gears', '用磁带|With tape'], 1, '中间的齿轮推动旁边三个齿轮。|The middle gear turns the three around it.'],
      ['胡渣到哪里去了？|Where do the clippings go?', ['变成气体|Turn to gas', '进到电池|Into the battery', '留在刀头里|Stay inside the head'], 2, '所以刀头要定时清理。|That is why the head needs cleaning.']
    ],
    wiki: ['Electric shaver', '电动剃须刀'], media: 'rotary electric shaver',
    ctrl: { n: '转速|Speed', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '轻柔|Gentle', '标准|Normal', '强力|Turbo'] },
    out: function (v) { return [['转速|Speed', ['0', '5000', '7000', '9000'][v] + ' 转/分|' + ['0', '5000', '7000', '9000'][v] + ' rpm'], ['剪胡子|Cutting', ['停|stopped', '慢|slow', '快|quick', '很快|very quick'][v]], ['电池可用|Battery lasts', ['—', '60 分钟|60 min', '50 分钟|50 min', '40 分钟|40 min'][v]]]; },
    chain: ['电池|Battery', '转动|Rotation', '齿轮|Gears', '剪断胡子|Cutting'],
    view: { cam: [-2.0, 2.9, 6.9], at: [0.05, 1.85, 0] },
    steps: [
      { c: '剃须刀靠里面的充电电池工作。脸颊上长了短短的胡子。|The shaver runs on a rechargeable battery inside. The cheek has short whiskers.', chain: 0 },
      { c: '按下开关，电从电池流到马达，马达开始飞转。|Press the switch and current flows from the battery to the motor, which starts to whirl.', chain: 1, xray: true, cam: [-1.8, 3.6, 4.6], at: [-0.6, 1.9, 0] },
      { c: '中间的齿轮带动三个小齿轮，三个刀头一起转。|The centre gear drives three small gears, so all three cutters spin together.', chain: 2, xray: true, cam: [1.6, 3.6, 3.6], at: [0.1, 1.9, 0] },
      { c: '胡子钻进刀网的细缝，被里面的刀片剪断。|Whiskers slip through the slots and the blades inside cut them off.', chain: 3, cam: [-1.7, 3.2, 3.9], at: [0.7, 1.95, 0] },
      { c: '刀头滑过的地方变光滑，胡渣留在刀头里。|Skin is smooth where the head has passed. The clippings stay in the head.', chain: 3 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m; K.room('bath', { tile: '#e3ecf4' });
      var cx = 2.75, cy = 1.85, R = 1.75, ky = 1.25;
      K.ball(R, M.matte(SKIN, { roughness: 0.7 }), [cx, cy, 0], { s: [1, ky, 1] });
      var list = [], ys = [];
      for (var i = 0; i < 190; i++) {
        var b = (rnd(i) - 0.5) * 1.75, a = (rnd(i + 31) - 0.5) * 1.5, n = new T.Vector3(-Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
        var p = new T.Vector3(cx + n.x * R, cy + n.y * R * ky, n.z * R); n.y /= ky; n.normalize(); n.x += (rnd(i + 5) - 0.5) * 0.5; n.y -= 0.25; list.push({ p: p, d: n.normalize() }); ys.push(p);
      }
      var hr = stubble(K, list, 0.016, '#2e221c'), len = list.map(function () { return 1; });
      var piv = K.group([-0.4, 0, 0]), g = K.group([0.4, 1.9, 0], { p: piv }), turn = 0;
      var navy = M.gloss('#27406e'), sil = M.metal('#c9d0d8');
      /* local +y points at the face */
      K.lathe([[0, -2.35], [0.2, -2.33], [0.27, -2.2], [0.3, -1.6], [0.27, -1.0], [0.34, -0.6], [0.28, -0.42], [0.24, -0.36]], navy, null, { p: g, shell: true });
      K.lathe([[0.275, -1.9], [0.315, -1.88], [0.315, -1.55], [0.29, -1.2], [0.27, -1.18]], M.rubber('#1f2937'), null, { p: g, shell: true, arc: 4 });
      K.torus(0.31, 0.025, sil, [0, -0.52, 0], { p: g, rx: PI / 2, shell: true });
      var btn = K.cyl(0.11, 0.11, 0.05, sil, [0, -0.95, 0.29], { p: g, rx: PI / 2 }); K.led([0, -0.72, 0.31], '#37d67a', 0.03, { p: g }).set(true);
      var hd = K.group([0, -0.12, 0], { p: g });
      K.lathe([[0.22, -0.26], [0.42, -0.16], [0.62, -0.02], [0.64, 0.05], [0.58, 0.09]], M.gloss('#39404e'), null, { p: hd, shell: true });
      var tri = []; for (var q = 0; q < 3; q++) tri.push([Math.cos(q * 2.094 + 0.52) * 0.31, Math.sin(q * 2.094 + 0.52) * 0.31]);
      var cut = [], gears = [];
      tri.forEach(function (t) {
        var h = K.group([t[0], 0.1, t[1]], { p: hd });
        K.cyl(0.285, 0.27, 0.1, sil, [0, 0, 0], { p: h, open: true }); K.torus(0.275, 0.022, M.chrome(), [0, 0.06, 0], { p: h, rx: PI / 2 });
        K.cyl(0.26, 0.26, 0.02, M.black(), [0, -0.03, 0], { p: h, shell: true });
        for (var s = 0; s < 26; s++) { var a = s / 26 * PI * 2; K.box(0.13, 0.012, 0.022, M.chrome(), [Math.cos(a) * 0.19, 0.075, Math.sin(a) * 0.19], { p: h, ry: -a + 0.35, r: 0, cast: false }); }
        K.cyl(0.115, 0.12, 0.03, sil, [0, 0.075, 0], { p: h });
        var c = K.group([0, 0.03, 0], { p: h }); for (s = 0; s < 9; s++) { a = s / 9 * PI * 2; K.box(0.13, 0.05, 0.02, M.glow('#ffd76a', 0.35), [Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18], { p: c, ry: -a, rx: 0.4, r: 0, cast: false }); }
        cut.push(c);
        var gg = K.group([t[0], -0.12, t[1]], { p: hd, rx: PI / 2 }); gears.push(K.gear(0.17, 14, 0.06, M.plastic('#f4f0e2'), null, { p: gg })); K.rod([t[0], -0.12, t[1]], [t[0], 0.1, t[1]], 0.02, M.chrome(), { p: hd });
      });
      var sg = K.group([0, -0.12, 0], { p: hd, rx: PI / 2 }), sun = K.gear(0.15, 12, 0.07, M.brass(), null, { p: sg });
      var mo = K.motor([0, -0.72, 0], { p: g, r: 0.2, len: 0.42, axis: 'y', shaft: 0.35 });
      var bg = K.group([0, -1.62, 0], { p: g, rz: PI / 2 }); K.battery([0, 0, 0], 1.0, { p: bg }); K.pcb(0.34, 0.5, [0, -1.02, -0.17], { p: g, rx: PI / 2 });
      K.flow([[0, -1.1, 0.12], [0.12, -1.0, 0.16], [0.12, -0.9, 0.1], [0, -0.7, 0]], { p: g, size: 0.12, n: 7, when: live });
      grip(K, [0, -1.55, 0], 0.3, [0.35, -2.1, -0.9], { p: g, ry: PI * 0.92, k: 0.95 });
      K.particles(22, '#3a2a20', 0.05, function (i, v, S) { if (!live(S) || S.step < 3) return false; var u = frac(S.t * 0.9 + rnd(i)); v.set(g.position.x - 0.42 - rnd(i + 2) * 0.12, g.position.y - 0.45 - u * 1.3, (rnd(i + 1) - 0.5) * 0.8); }, {});
      var ph = 0, ang = 0;
      K.on(function () {
        var sp = S.k * S.v / 3, work = S.step >= 3 && S.v > 0;
        if (work) { var o = ph; ph = frac(ph + S.dt * (0.06 + 0.05 * S.v)); if (ph < o) len.forEach(function (_, i) { len[i] = 1; }); } else if (S.step < 3) { ph = 0; len.forEach(function (_, i) { len[i] = 1; }); }
        var yy = work ? 3.05 - 2.4 * ph : 2.0, dy = (yy - cy) / (R * ky), sx = cx - R * Math.sqrt(Math.max(0, 1 - dy * dy)), gap = S.step < 3 ? 0.45 : 0.0;
        var slope = Math.asin(clamp(dy, -1, 1)) * 0.75;
        turn += ((S.step === 0 ? -1.0 : 0) - turn) * (S.force ? 1 : Math.min(1, S.dt * 3)); piv.rotation.y = turn; g.position.set(sx - gap + 0.4, yy, 0); g.rotation.z = -PI / 2 + -slope + (S.step < 3 ? 0.12 : 0);
        for (var i = 0; i < len.length; i++) { if (work && Math.abs(ys[i].z) < 0.62 && ys[i].y > yy - 0.3 && ys[i].y < yy + 0.45 + (ph > 0.05 ? 3 : 0)) len[i] = 0.12; hr.set(i, 0.17 * len[i] * (0.7 + rnd(i) * 0.5)); }
        ang += S.dt * sp * 14; mo.run(ang, sp); sun.rotation.z = ang * 0.6; gears.forEach(function (x, i) { x.rotation.z = -ang * 0.5 + i; }); cut.forEach(function (c) { c.rotation.y = ang * 0.5; });
      });
      K.label('刀头|Cutter heads', cut[1], { to: 0 }); K.label('电池|Battery', bg, { xray: true }); K.label('马达|Motor', mo.g, { xray: true }); K.label('齿轮|Gears', sg, { xray: true, from: 2 }); K.label('胡子|Whiskers', [1.05, 1.1, 0.5], { from: 3 });
    }
  });

  /* ================= hair clipper ================= */
  H.item({
    id: 'hair-clipper', room: 'bath', e: '💈', n: '电动理发器|Hair clipper',
    what: '两排梳子一样的刀齿左右快速滑动，把头发剪成一样长。|Two comb-shaped blades slide side to side very fast and trim hair to one even length.',
    how: '这里画的是电磁式理发器：交流电每秒改变方向 50 次，线圈就一次次吸住又放开铁臂，弹簧把它拉回来。铁臂前端带着上刀片左右摆动，和不动的下刀片一起像许多把小剪刀。套上限位梳，刀片离头皮多远，头发就留多长。|This one is a magnetic clipper. Mains current changes direction 50 times a second, so a coil keeps pulling and releasing an iron arm while a spring pulls it back. The arm swings the top blade side to side over a fixed lower blade, like a row of tiny scissors. A guide comb holds the blade away from the scalp and sets the length left.',
    nums: [['刀片摆动|Blade strokes', '约 100 次/秒|about 100 a second'], ['功率|Power', '约 5–15 W|about 5–15 W'], ['限位梳|Guide combs', '约 3–25 mm|about 3–25 mm']],
    year: 1919, place: ['美国伊利诺伊州斯特灵|Sterling, Illinois, USA', 41.79, -89.7],
    hist: '利奥·沃尔（Leo J. Wahl）在这个小镇改良出把电磁马达装在手里的电动理发器，理发店很快开始使用。|In this small town Leo J. Wahl developed an electric clipper with the magnetic motor held in the hand, and barber shops soon took it up.',
    facts: ['嗡嗡声就是线圈和铁臂每秒振动约 100 次发出的。|The buzz is the coil and arm shaking about 100 times a second.', '滴一两滴油，刀片会更顺、更凉。|A drop or two of oil keeps the blades smooth and cool.'],
    safety: '使用前检查刀齿有没有断；不要在湿头发或湿地板上使用插电机型。上油和清理刀片前先拔插头。|Check for broken teeth before use. Do not use a mains model on wet hair or a wet floor, and unplug it before oiling or cleaning the blades.',
    quiz: [
      ['什么让铁臂来回动？|What moves the iron arm?', ['线圈的磁力和弹簧|Magnetic pull and a spring', '风|Wind', '水|Water'], 0, '线圈吸，弹簧拉回。|The coil pulls, the spring returns it.'],
      ['头发留多长由什么决定？|What sets the hair length?', ['电线长短|Cord length', '限位梳|The guide comb', '声音大小|How loud it is'], 1, '梳子让刀片离开头皮一段距离。|The comb keeps the blade a fixed distance from the scalp.'],
      ['刀片像什么一样工作？|The blades work like…', ['勺子|a spoon', '海绵|a sponge', '许多把小剪刀|many small scissors'], 2, '一片不动，一片滑动，把头发剪断。|One stays still and one slides, snipping hair between them.']
    ],
    wiki: ['Hair clipper', '电动理发剪'], media: 'electric hair clipper',
    ctrl: { n: '留发长度|Hair length left', min: 3, max: 21, step: 3, val: 6, unit: ' mm' },
    out: function (v) { return [['留下|Left', v + ' mm'], ['发型|Look', v <= 3 ? '很短的平头|very short buzz' : v <= 9 ? '清爽短发|neat and short' : v <= 15 ? '中短发|medium short' : '只修一点|a light trim'], ['刀片|Blade', '约 100 次/秒|about 100 a second']]; },
    chain: ['交流电|AC power', '磁力|Magnetic pull', '摆动|Swinging', '剪发|Cutting'],
    view: { cam: [1.5, 3.3, 7.0], at: [-0.05, 1.7, 0] },
    steps: [
      { c: '电沿着电线进入理发器。小朋友的头发长得太长啦！|Electricity runs along the cord into the clipper. This hair has grown far too long!', chain: 0 },
      { c: '交流电通过线圈，线圈变成一会儿强一会儿弱的电磁铁。|Alternating current goes through the coil and makes a magnet that grows strong and weak again and again.', chain: 1, xray: true, cam: [0.5, 5.0, 4.2], at: [-0.5, 2.6, 0] },
      { c: '线圈吸住铁臂又放开，弹簧把它拉回来，铁臂就左右摆动。|The coil pulls the iron arm and lets go, the spring pulls it back, and the arm swings side to side.', chain: 2, xray: true, cam: [-0.4, 5.6, 2.9], at: [-0.4, 2.6, 0] },
      { c: '上刀片在下刀片上滑来滑去，把夹在齿缝里的头发剪断。|The top blade slides over the fixed one and snips the hair caught between the teeth.', chain: 3, cam: [3.3, 3.6, 4.0], at: [0.4, 2.0, 0] },
      { c: '推过去的地方都一样长。换一档限位梳，看看留下的长度怎么变。|Everywhere it has passed is one even length. Change the guide setting and watch the length left behind.', chain: 3 }
    ],
    sound: 'motor', loud: function (S) { return S.k * 0.6; },
    build: function (K, S) {
      var M = K.m; K.room('bath', { tile: '#e8f1e6' });
      var C = [0.3, 1.32, 0], R = 0.92;
      var hd = head(K, C, R, { neck: false });
      K.lathe([[1.55, 0], [1.35, 0.25], [0.7, 0.5], [0.42, 0.62], [0.36, 0.6]], M.gloss('#3f7fc4'), [C[0], 0, 0]);
      K.torus(0.4, 0.06, M.white(), [C[0], 0.6, 0], { rx: PI / 2 });
      var list = [], az = [];
      for (var i = 0; i < 950; i++) {
        var th = Math.acos(1 - rnd(i) * 0.92), ph = rnd(i + 0.37) * 6.283, n = new T.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
        if (n.z > 0.35 && n.y < 0.62) continue;
        if (n.y < 0.3 && Math.abs(n.x) > 0.8 && n.z > -0.1) continue;
        list.push({ p: new T.Vector3(C[0] + n.x * R * 0.85, C[1] + n.y * R * 1.09, n.z * R * 0.94), d: new T.Vector3(n.x + (rnd(i + 3) - 0.5) * 0.3, n.y + 0.1, n.z + (rnd(i + 8) - 0.5) * 0.3).normalize() }); az.push(n);
      }
      var hr = stubble(K, list, 0.03, '#34231a'), len = list.map(function () { return 1; });
      /* clipper on a pivot at the centre of the head; local: x = push direction, y = away from scalp */
      var pv = K.group(C), lift = K.group([0, 1.2, 0], { p: pv }), c = K.group([0.1, 0, 0], { p: lift, rz: -0.42 });
      var body = M.gloss('#c8433f');
      K.extrude([[-1.95, 0.02], [-1.9, -0.17], [-1.5, -0.24], [-0.7, -0.2], [-0.25, -0.1], [-0.2, 0.12], [-0.6, 0.28], [-1.3, 0.3], [-1.85, 0.22]], 0.66, body, null, { p: c, shell: true, bevel: 0.1 });
      K.box(0.5, 0.03, 0.4, M.chrome(), [-1.2, 0.33, 0], { p: c, r: 0.01, shell: true });
      K.box(0.2, 0.08, 0.1, M.black(), [-0.75, 0.3, 0.12], { p: c });
      var bl = K.group([-0.1, -0.02, 0], { p: c }), top = K.group([0, 0.06, 0], { p: bl });
      K.box(0.32, 0.04, 0.72, M.steel(), [-0.06, 0, 0], { p: bl, r: 0.01 }); K.box(0.26, 0.04, 0.6, M.metal('#e8c25c'), [-0.08, 0, 0], { p: top, r: 0.01 });
      for (var t = 0; t < 14; t++) { K.box(0.16, 0.035, 0.026, M.steel(), [0.17, 0, -0.33 + t * 0.0508], { p: bl, r: 0 }); if (t < 12) K.box(0.13, 0.035, 0.026, M.metal('#e8c25c'), [0.1, 0, -0.28 + t * 0.0508], { p: top, r: 0 }); }
      /* guide comb */
      var comb = K.group([0, 0, 0], { p: bl }); for (t = 0; t < 7; t++) K.box(0.5, 0.03, 0.03, M.plastic('#3b4048'), [0.02, -0.08, -0.33 + t * 0.11], { p: comb, r: 0.01 });
      /* inside: E-core coil, arm, spring */
      var core = K.group([-1.2, 0.02, -0.12], { p: c }); K.box(0.6, 0.3, 0.1, M.iron(), [0, 0, -0.12], { p: core }); [-0.24, 0, 0.24].forEach(function (x) { K.box(0.1, 0.3, 0.2, M.iron(), [x, 0, 0], { p: core }); });
      var cm = M.copper({ own: true }); for (t = 0; t < 5; t++) K.coil([0, 0, -0.05 + t * 0.03], 0.13 + (t % 2) * 0.02, 0.05, 2, 0.017, cm, { p: core, axis: 'z' });
      var arm = K.group([-1.62, 0.04, 0.16], { p: c }); K.box(1.42, 0.12, 0.05, M.metal('#dfe5ec'), [0.72, 0, 0], { p: arm }); K.box(0.6, 0.26, 0.07, M.iron(), [0.42, 0, 0], { p: arm }); K.cyl(0.05, 0.05, 0.34, M.brass(), null, { p: arm });
      var sp = K.coil([-0.62, 0.04, 0.24], 0.05, 0.14, 5, 0.012, M.chrome(), { p: c, axis: 'z' }); K.coil([-0.62, 0.04, 0.06], 0.05, 0.14, 5, 0.012, M.chrome(), { p: c, axis: 'z' });
      var fl = K.field([0, 0, 0.12], 0.36, { p: core, when: function (S) { return S.on && S.xray; } }); fl.rotation.x = PI / 2;
      K.flow([[-1.9, 0.05, 0], [-1.6, 0.05, -0.1], [-1.33, 0.05, -0.05], [-1.2, 0.18, 0], [-1.07, 0.05, 0.03], [-1.2, -0.1, 0]], { p: c, size: 0.12, n: 8 });
      grip(K, [-1.35, 0.02, 0], 0.36, [0.2, -0.1, -1.6], { p: c, rz: PI / 2, ry: 0, k: 0.85 });
      K.mains([-1.4, 0.75, -2.94], [[-1.45, 0.2, -2.6], [-1.6, 0.1, -2.0]]);
      var cD = new T.Vector3(-1.7, 2.7, 0); cord(K, 0.035, new T.Vector3(-1.6, 0.1, -2.0), new T.Vector3(-2.0, 0.1, -0.6), new T.Vector3(-2.3, 1.2, -0.3), cD);
      K.on(function () { cD.set(-1.93, 0.05, 0); c.updateWorldMatrix(true, false); c.localToWorld(cD); });
      var u = 0, sw = 0;
      K.on(function () {
        var work = S.step >= 3; if (work) { var o = u; u = frac(u + S.dt * 0.13); if (u < o) len.fill(1); } else { u = 0; len.fill(1); }
        var a = work ? lerp(0.62, -1.15, Math.min(1, u / 0.85)) : 0.35, L = S.v / 21 * 0.42 + 0.03;
        pv.rotation.z += (a - pv.rotation.z) * (S.step >= 3 ? Math.min(1, S.dt * 8 + (S.force ? 0.4 : 0)) : 1);
        lift.position.y = work ? R * 1.06 + L + 0.07 : 1.78; comb.scale.y = 1; comb.position.y = -L * 0.35;
        for (var i = 0; i < len.length; i++) { var q = Math.atan2(-az[i].x, az[i].y); if (work && Math.abs(az[i].z) < 0.42 && q > pv.rotation.z - 0.02) len[i] = 0; hr.set(i, len[i] ? 0.5 * (0.85 + rnd(i) * 0.3) : L); }
        sw += S.dt * 26; var s = Math.sin(sw) * S.k; arm.rotation.y = s * 0.035; top.position.z = -s * 0.045; cm.emissive.set('#ff7a18'); cm.emissiveIntensity = S.k * Math.abs(s) * 0.8;
      });
      K.particles(60, '#34231a', 0.07, function (i, v, S) {
        if (S.step < 3 || u > 0.85) return false; var q = frac(S.t * 0.8 + rnd(i)), a = pv.rotation.z;
        v.set(C[0] - Math.sin(a) * 1.35 + (rnd(i + 1) - 0.3) * 0.9 * q, C[1] + Math.cos(a) * 1.35 + 0.35 * q - 2.6 * q * q, (rnd(i + 2) - 0.5) * 0.9 + q * 0.5);
      }, {});
      K.label('线圈|Coil', core, { xray: true }); K.label('铁臂|Iron arm', arm, { xray: true }); K.label('刀片|Blades', bl, { from: 0 }); K.label('剪好了|Trimmed', [-0.45, 2.45, 0.4], { from: 4 });
    }
  });

  /* ================= toothbrush ================= */
  H.item({
    id: 'toothbrush', room: 'bath', e: '🪥', n: '电动牙刷|Electric toothbrush',
    what: '刷头自己快速来回转动，帮你把牙菌斑刷掉。|Its head turns back and forth by itself to sweep plaque off your teeth.',
    how: '牙刷和底座都包得严严的，没有露出的金属。底座里的线圈产生变化的磁场，隔着塑料在牙刷底部的线圈里感应出电，慢慢充满电池。刷牙时，电池带动马达，凸轮把“一直转”变成“来回摆”，推动刷头。|Brush and base are both sealed, with no bare metal. A coil in the base makes a changing magnetic field that creates current in a second coil inside the brush, through the plastic, and slowly fills the battery. When you brush, the battery runs a motor and a cam turns steady spinning into the head’s back-and-forth swing.',
    nums: [['刷头摆动|Swings', '约 5000–9000 次/分|about 5000–9000 a minute'], ['刷牙时间|Brush for', '2 分钟|2 minutes'], ['充电功率|Charging power', '约 1–2 W|about 1–2 W'], ['换刷头|New head', '约每 3 个月|about every 3 months']],
    year: 1954, place: ['瑞士日内瓦|Geneva, Switzerland', 46.2, 6.14],
    hist: '菲利普-居伊·沃格（Philippe-Guy Woog）发明了早期成功的电动牙刷，最初是给手脚不方便的人和戴牙套的人用的。|Philippe-Guy Woog invented an early successful electric toothbrush, first meant for people with limited hand movement or with braces.',
    facts: ['这种隔着塑料的充电方式，和手机无线充电的道理一样。|Charging through the plastic works the same way as wireless phone charging.', '不用用力压：轻轻贴着牙齿慢慢移动就好。|No need to press hard: just rest it on each tooth and move slowly.'],
    safety: '牙刷可以防水，但充电底座插着电，要放在远离洗手盆和浴缸、不会掉进水里的地方。外壳裂开就停用。|The brush is waterproof but the plugged-in base is mains powered: keep it where it cannot fall into a basin or bath. Stop using a cracked brush.',
    quiz: [
      ['底座怎样给牙刷充电？|How does the base charge the brush?', ['用磁场|With a magnetic field', '用热水|With hot water', '用光|With light'], 0, '两个线圈隔着塑料传送能量。|Two coils pass energy through the plastic.'],
      ['为什么牙刷底部没有金属接点？|Why has it no metal contacts?', ['太贵|Too costly', '怕潮湿，密封更安全|It is wet, so sealed is safer', '好看|Looks'], 1, '密封能防水、防锈、防触电。|A sealed case keeps out water, rust and shocks.'],
      ['每次应该刷多久？|How long should you brush?', ['10 秒|10 seconds', '30 分钟|30 minutes', '2 分钟|2 minutes'], 2, '很多电动牙刷会计时提醒。|Many electric brushes time it for you.']
    ],
    wiki: ['Electric toothbrush', '电动牙刷'], media: 'electric toothbrush',
    ctrl: { n: '模式|Mode', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '敏感|Gentle', '标准|Clean', '强力|Deep'] },
    out: function (v) { return [['摆动|Swings', ['0', '5000', '7500', '8800'][v] + ' 次/分|' + ['0', '5000', '7500', '8800'][v] + ' a minute'], ['牙菌斑|Plaque', ['没变化|no change', '慢慢变少|clears slowly', '变少|clears', '很快变少|clears fast'][v]], ['电池可用|Battery lasts', ['—', '约 3 周|about 3 weeks', '约 2 周|about 2 weeks', '约 10 天|about 10 days'][v]]]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '电池|Battery', '摆动|Swinging', '干净牙齿|Clean teeth'],
    view: { cam: [-2.7, 3.7, 6.7], at: [0.05, 1.75, 0] },
    steps: [
      { c: '充电底座插在墙上，牙刷站在底座上。电还没有直接碰到牙刷。|The charging base is plugged in and the brush stands on it. No bare metal touches between them.', chain: 0, cam: [-2.0, 2.9, 6.6], at: [0.05, 1.7, -0.2] },
      { c: '底座里的线圈产生变化的磁场，让牙刷底部的线圈也有了电。|A coil in the base makes a changing magnetic field, which creates current in the coil at the bottom of the brush.', chain: 1, xray: true, cam: [-1.6, 1.8, 3.4], at: [-0.5, 0.65, 0] },
      { c: '电存进电池。按下开关，电池就带动马达转。|The energy is stored in the battery. Press the switch and the battery spins the motor.', chain: 2, xray: true, cam: [-2.0, 2.4, 4.0], at: [-0.45, 1.45, 0] },
      { c: '凸轮推拉细杆，把转动变成来回摆动，送到刷头。|A cam pushes and pulls a thin rod, changing spinning into a swing that reaches the head.', chain: 3, xray: true, cam: [-1.8, 3.2, 3.9], at: [-0.3, 2.2, 0] },
      { c: '刷毛来回扫过牙齿，黄色的牙菌斑一点点消失，牙齿变白。|The bristles sweep to and fro and the yellow plaque slowly disappears, leaving clean teeth.', chain: 4, cam: [-3.2, 3.9, 4.6], at: [0.3, 2.5, 0] }
    ],
    sound: 'motor', loud: function (S) { return S.step >= 2 ? S.v / 3 * 0.7 : 0; },
    build: function (K, S) {
      var M = K.m; K.room('bath', { tile: '#dff0f0' });
      var bx = -0.55, wh = M.white(), mint = M.gloss('#36b3a8');
      /* charging base with its coil */
      var base = K.group([bx, 0, 0]);
      K.lathe([[0.0, 0.0], [0.62, 0.0], [0.66, 0.06], [0.6, 0.2], [0.42, 0.26], [0, 0.26]], wh, null, { p: base, shell: true });
      K.cyl(0.125, 0.135, 0.34, wh, [0, 0.4, 0], { p: base, shell: true });
      var c1 = M.copper({ own: true }), c2 = M.copper({ own: true });
      K.cyl(0.06, 0.06, 0.42, M.iron(), [0, 0.36, 0], { p: base }); [0.075, 0.1].forEach(function (r) { K.coil([0, 0.33, 0], r, 0.24, 9, 0.013, c1, { p: base }); }); K.pcb(0.6, 0.4, [0, 0.07, 0.12], { p: base });
      /* brush */
      var b = K.group([bx, 0.27, 0]);
      K.lathe([[0.16, 0.0], [0.29, 0.02], [0.31, 0.12], [0.3, 0.7], [0.27, 1.2], [0.25, 1.5], [0.17, 1.62], [0.11, 1.66]], wh, null, { p: b, shell: true });
      K.lathe([[0.312, 0.3], [0.318, 0.34], [0.292, 1.12], [0.27, 1.3], [0.255, 1.3]], mint, null, { p: b, shell: true, start: -0.9, arc: 1.8 });
      for (var i = 0; i < 6; i++) K.torus(0.312 - i * 0.004, 0.012, M.plastic('#2a978d'), [0, 0.42 + i * 0.08, 0], { p: b, rx: PI / 2, shell: true });
      K.cyl(0.09, 0.09, 0.04, M.plastic('#ffffff'), [0, 1.0, 0.285], { p: b, rx: PI / 2, shell: true }); K.led([0, 1.2, 0.275], '#37d67a', 0.025, { p: b }).set(true);
      K.lathe([[0.12, 1.66], [0.125, 1.75], [0.075, 2.1], [0.07, 2.45], [0.085, 2.62]], wh, null, { p: b, shell: true });
      K.torus(0.122, 0.02, mint, [0, 1.74, 0], { p: b, rx: PI / 2, shell: true });
      /* inside */
      [0.17, 0.205].forEach(function (r) { K.coil([0, 0.16, 0], r, 0.2, 7, 0.014, c2, { p: b }); });
      var bg = K.group([-0.03, 0.72, 0], { p: b, rz: PI / 2 }); K.battery([0, 0, 0], 0.78, { p: bg }); K.pcb(0.22, 0.8, [0, 0.8, 0.19], { p: b, rx: PI / 2 });
      var mo = K.motor([0, 1.28, 0], { p: b, r: 0.17, len: 0.24, axis: 'y' });
      var cam = K.group([0, 1.5, 0], { p: b }); K.cyl(0.09, 0.09, 0.05, M.brass(), null, { p: cam }); K.ball(0.035, M.glow('#ff3b6b', 0.5), [0.07, 0.04, 0], { p: cam });
      var rod = K.group(null, { p: b }); K.rod([0.02, 1.55, 0], [0.02, 2.62, 0], 0.022, M.chrome(), { p: rod }); K.box(0.12, 0.04, 0.12, M.brass(), [0, 1.56, 0], { p: rod });
      var hd = K.group([0, 2.72, 0], { p: b }); K.ball(0.13, wh, null, { p: hd, s: [0.9, 1.1, 1.1], shell: true });
      var disc = K.group([0.13, 0, 0], { p: hd }); K.cyl(0.225, 0.225, 0.07, wh, null, { p: disc, rz: PI / 2 });
      for (i = 0; i < 46; i++) { var a = i * 2.4, r = 0.2 * Math.sqrt((i + 0.5) / 46); K.cyl(0.02, 0.022, 0.24, M.matte(r > 0.15 ? '#36b3a8' : i % 2 ? '#ffffff' : '#7cc4f0'), [0.15, Math.cos(a) * r, Math.sin(a) * r], { p: disc, rz: PI / 2, seg: 6, cast: false }); }
      /* teeth model on a stand */
      var tx = 0.42, gum = M.gloss('#ea7f86'), zs = [-0.95, -0.32, 0.32, 0.95];
      K.cyl(0.5, 0.62, 0.12, M.gloss('#39404e'), [0.75, 0.06, 0]); K.cyl(0.09, 0.11, 2.0, M.chrome(), [0.75, 1.1, 0]);
      K.box(0.72, 0.62, 2.7, gum, [0.78, 2.3, 0], { r: 0.2 });
      var plaque = [], ptM = [];
      zs.forEach(function (z, q) {
        var t = K.group([0.72, 2.55, z]);
        K.lathe([[0.2, 0], [0.27, 0.2], [0.3, 0.5], [0.28, 0.66], [0.2, 0.74], [0, 0.71]], M.ceramic('#fffdf6'), null, { p: t }).scale.z = 0.98;
        [[0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12]].forEach(function (c) { K.ball(0.11, M.ceramic('#fffdf6'), [c[0], 0.68, c[1]], { p: t }); });
        for (var k = 0; k < 9; k++) { var m = new T.MeshStandardMaterial({ color: '#d9b53a', roughness: 0.8, transparent: true, opacity: 0.9 }), an = (rnd(k + q * 9) - 0.5) * 1.7, y = 0.1 + rnd(k + q * 9 + 40) * 0.5; K.ball(0.09, m, [-Math.cos(an) * 0.275, y, Math.sin(an) * 0.275], { p: t, s: [0.35, 0.45 + rnd(k) * 0.4, 0.75], ry: -an, cast: false }); ptM.push(m); plaque.push(z + Math.sin(an) * 0.27); }
      });
      K.mains([0.9, 1.0, -2.94], [[0.85, 0.3, -2.6], [0.3, 0.05, -1.6], [-0.2, 0.05, -0.9], [bx, 0.08, -0.55], [bx, 0.08, -0.1]]);
      K.flow([[0, -0.0, 0.1], [0.1, 0.12, 0.1], [0, 0.35, 0.18], [0, 0.6, 0.2]], { p: b, size: 0.12, n: 6 });
      K.flow([[0, 0.6, 0.2], [0, 1.1, 0.2], [0, 1.25, 0.05]], { p: b, size: 0.12, n: 5, when: function (S) { return S.step >= 2 && S.v > 0; } });
      K.field([bx, 0.42, 0], 0.5, { tall: 1.0, when: function (S) { return S.on && S.xray && S.step < 3; } });
      var hnd = grip(K, [0, 0.72, 0], 0.32, [0.5, -0.7, 1.5], { p: b, ry: 2.2, k: 0.8 });
      /* foam */
      K.particles(46, '#ffffff', 0.14, function (i, v, S) { if (S.step < 4 || S.v < 1 || rnd(i) > S.v / 3 + 0.15) return false; var u = frac(S.t * 0.4 + rnd(i + 1)); v.set(tx - 0.04 - u * 0.12, b.position.y + 2.72 + 0.2 - u * 0.75, b.position.z + (rnd(i + 2) - 0.5) * 0.7); }, { tex: 'drop' });
      var ang = 0, ph = 0, cl = ptM.map(function () { return 1; });
      K.on(function () {
        var run = S.step >= 2 ? S.k * S.v / 3 : 0; ang += S.dt * run * 22;
        mo.run(ang, run); cam.rotation.y = ang; rod.position.y = Math.sin(ang) * 0.035; disc.rotation.x = Math.sin(ang) * 0.55 * (run > 0 ? 1 : 0);
        c1.emissive.set('#ff7a18'); c2.emissive.set('#ff7a18'); c1.emissiveIntensity = S.k * 0.5 * Math.abs(Math.sin(S.t * 6)); c2.emissiveIntensity = c1.emissiveIntensity * 0.8;
        var work = S.step >= 4; hnd.visible = work; ph += S.dt * (work ? 0.55 : 0); var z = work ? -Math.sin(ph - 0.9) * 0.95 : 0;
        b.position.set(bx + (work ? 0.26 : 0), 0.27 + (work ? 0.02 : 0), z);
        if (work && ph > 12.57) { ph = 0; cl.fill(1); }
        if (!work) { ph = 0; cl.fill(1); }
        for (var i = 0; i < cl.length; i++) { if (work && Math.abs(plaque[i] - z) < 0.3) cl[i] = Math.max(0, cl[i] - S.dt * run * 1.6); ptM[i].opacity = cl[i] * 0.95; }
      });
      K.label('底座线圈|Base coil', [bx - 0.1, 0.25, 0.1], { xray: true }); K.label('牙刷线圈|Brush coil', [bx + 0.25, 0.75, 0.1], { xray: true }); K.label('电池|Battery', bg, { xray: true, from: 2 }); K.label('马达|Motor', mo.g, { xray: true, from: 2 }); K.label('凸轮|Cam', cam, { xray: true, from: 3 }); K.label('牙菌斑|Plaque', [0.45, 3.5, 0.95], { from: 4 });
    }
  });

  /* ================= massage gun ================= */
  H.item({
    id: 'massage-gun', room: 'bath', e: '🔫', n: '筋膜枪|Massage gun',
    what: '按摩头快速前后敲打，帮助紧绷的肌肉放松。|A soft head taps in and out quickly to help tight muscles relax.',
    how: '手柄里的电池给无刷马达供电。马达的轴上有一个偏心轮，转一圈，连杆就推出去再拉回来一次，把转动变成直线的来回运动。推杆前面的软头就一下一下敲在肌肉上，热起来的肌肉会觉得松一些。|A battery in the handle powers a brushless motor. An off-centre pin on the shaft pushes a connecting rod out and back once per turn, changing rotation into straight back-and-forth motion. The soft head on the piston taps the muscle again and again, which can leave it feeling warmer and looser.',
    nums: [['敲打次数|Taps', '约 1200–3200 次/分|about 1200–3200 a minute'], ['冲程|Stroke', '约 6–14 mm|about 6–14 mm'], ['每个部位|Per muscle', '最多约 1–2 分钟|about 1–2 minutes at most']],
    year: 2007, place: ['美国洛杉矶|Los Angeles, USA', 34.05, -118.24],
    hist: '脊椎按摩师杰森·沃斯兰（Jason Wersland）受伤后，用电动工具改装出早期的筋膜枪来放松自己的肌肉。大约十年后这类产品才流行起来。|After an injury, chiropractor Jason Wersland adapted a power tool into an early massage gun for his own muscles. The product type became popular about ten years later.',
    facts: ['它的偏心轮和连杆，与汽车引擎里的曲轴是同一种机构，只是方向相反。|Its crank and rod are the same mechanism as in a car engine, only working the other way round.', '软头越小，力量越集中；大圆球头比较温和。|A small head concentrates the force; a big round head is gentler.'],
    safety: '不要用在脖子前面、头、脊椎、骨头突出处或受伤的地方。孩子不要使用；有疾病或怀孕的人先问医生。|Never use it on the front of the neck, head, spine, bony spots or injuries. It is not for children. Anyone ill or pregnant should ask a doctor first.',
    quiz: [
      ['什么把转动变成前后运动？|What turns spinning into in-and-out motion?', ['偏心轮和连杆|A crank and rod', '磁带|A tape', '弹簧床|A mattress'], 0, '每转一圈推拉一次。|One push and pull per turn.'],
      ['电从哪里来？|Where does its power come from?', ['太阳|The sun', '手柄里的电池|The battery in the handle', '肌肉|The muscle'], 1, '所以可以不插电使用。|That is why it works without a cord.'],
      ['哪里不可以用？|Where must you not use it?', ['大腿|Thigh', '小腿肚|Calf', '脖子前面|Front of the neck'], 2, '那里有重要的血管。|Important blood vessels run there.']
    ],
    wiki: ['Massage gun', '筋膜枪'], media: 'percussive massage gun',
    ctrl: { n: '力度档位|Speed level', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { var n = v ? 1200 + (v - 1) * 500 : 0; return [['敲打|Taps', n + ' 次/分|' + n + ' a minute'], ['感觉|Feels', ['停|stopped', '很轻|very light', '轻|light', '适中|medium', '强|strong', '很强|very strong'][v]], ['功率|Power', [0, 8, 12, 18, 25, 35][v] + ' W']]; },
    chain: ['电池|Battery', '转动|Rotation', '前后推动|Push and pull', '肌肉放松|Relaxed muscle'],
    view: { cam: [0.7, 3.0, 7.0], at: [0.2, 1.75, 0] },
    steps: [
      { c: '筋膜枪的手柄里装着充电电池，软头对着小腿的肌肉。|A rechargeable battery sits in the handle. The soft head points at the calf muscle.', chain: 0 },
      { c: '打开开关，电从手柄的电池流上去，马达转起来。|Switch it on and current flows up from the battery in the handle to spin the motor.', chain: 1, xray: true, cam: [-1.2, 3.0, 5.2], at: [-0.75, 1.75, 0] },
      { c: '偏心轮每转一圈，连杆就把推杆推出去又拉回来。|Each turn of the off-centre pin makes the rod push the piston out and pull it back.', chain: 2, xray: true, cam: [-0.7, 3.0, 3.6], at: [-0.5, 2.55, 0] },
      { c: '软头一下一下敲在肌肉上，震动传进肌肉里。|The soft head taps the muscle and the vibration travels inside.', chain: 3, xray: true, cam: [0.9, 3.2, 4.8], at: [0.75, 2.3, 0] },
      { c: '档位越高，敲得越快。从低档开始，慢慢移动，不要久按一个地方。|A higher level taps faster. Start low, keep moving, and do not stay on one spot.', chain: 3 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m; K.room('room', { paint: '#e4ebf2' });
      K.box(4.4, 0.1, 2.0, M.fabric('#5b8fa8'), [0, 0.05, 0.1], { r: 0.05, cast: false });
      var by = 2.55, dark = M.black(), g = K.group([-0.95, by, 0]);
      /* body: barrel along x, handle, stand foot */
      K.lathe([[0, -0.7], [0.36, -0.68], [0.47, -0.55], [0.5, -0.1], [0.44, 0.35], [0.3, 0.6], [0.24, 0.72]], M.gloss('#30394a'), null, { p: g, rz: -PI / 2, shell: true });
      K.torus(0.475, 0.03, M.metal('#ff8a3c'), [-0.42, 0, 0], { p: g, ry: PI / 2, shell: true }); K.torus(0.26, 0.035, M.chrome(), [0.7, 0, 0], { p: g, ry: PI / 2, shell: true });
      for (var i = 0; i < 6; i++) K.box(0.02, 0.05, 0.3, M.matte('#11151c'), [-0.71, -0.2 + i * 0.08, 0], { p: g, shell: true });
      K.lathe([[0.2, 0], [0.29, 0.03], [0.29, 0.25], [0.24, 0.7], [0.25, 1.4], [0.33, 1.8]], M.rubber('#3a4354'), [-0.12, -2.05, 0], { p: g, shell: true });
      for (i = 0; i < 7; i++) K.torus(0.255, 0.014, M.rubber('#232a36'), [-0.12, -1.55 + i * 0.13, 0], { p: g, rx: PI / 2, shell: true });
      K.lathe([[0, 0.1], [0.75, 0.1], [0.78, 0.18], [0.7, 0.28], [0.33, 0.42], [0.33, 0.6]], M.gloss('#30394a'), [-1.07, 0, 0], {});
      for (i = 0; i < 5; i++) { (function (i) { var l = K.led([-0.24 + i * 0.1, 0.12, 0.49], '#ff8a3c', 0.026, { p: g }); K.on(function (S) { l.set(S.on && S.v > i); }); })(i); }
      K.cyl(0.08, 0.08, 0.04, M.chrome(), [-0.04, -0.12, 0.49], { p: g, rx: PI / 2, shell: true });
      /* inside */
      var bt = K.group([-0.12, -1.2, 0], { p: g, rz: PI / 2 }); [[0, 0.1], [0, -0.1]].forEach(function (z) { K.battery([0, z[0], z[1]], 1.15, { p: bt }).scale.set(1, 0.55, 0.55); });
      K.pcb(0.34, 0.5, [-0.12, -0.62, 0.05], { p: g, rx: PI / 2 });
      var mo = K.motor([-0.3, 0, -0.16], { p: g, r: 0.31, len: 0.24, shaft: 0.12 });
      var cr = K.group([-0.3, 0, 0.1], { p: g }); K.cyl(0.24, 0.24, 0.06, M.metal('#e0b24a'), null, { p: cr, rx: PI / 2 }); K.box(0.2, 0.3, 0.065, M.iron(), [-0.12, 0, 0], { p: cr }); K.cyl(0.05, 0.05, 0.16, M.glow('#ff3b6b', 0.5), [0.15, 0, 0.08], { p: cr, rx: PI / 2 });
      var pist = K.group([0, 0, 0], { p: g });
      K.cyl(0.07, 0.07, 0.95, M.chrome(), [0.4, 0, 0.0], { p: pist, rz: PI / 2 }); K.cyl(0.1, 0.1, 0.1, M.brass(), [-0.02, 0, 0.05], { p: pist, rx: PI / 2 });
      K.cyl(0.11, 0.16, 0.16, dark, [0.92, 0, 0], { p: pist, rz: PI / 2 }); K.ball(0.3, M.rubber('#4c5563'), [1.2, 0, 0], { p: pist });
      var con = K.box(1, 0.09, 0.05, M.steel(), [0, 0, 0.17], { p: g });
      K.cyl(0.13, 0.13, 0.4, M.metal(), [0.5, 0, 0], { p: g, rz: PI / 2, open: true });
      K.flow([[-0.12, -1.7, 0.12], [-0.12, -0.6, 0.12], [-0.2, -0.2, 0.05], [-0.3, 0, -0.1]], { p: g, size: 0.14, when: live });
      /* a lower leg, muscle bundles inside */
      var ax = 1.42, arm = K.group([ax, 0, 0]);
      var skinGeo = [[0.27, 0.12], [0.26, 0.35], [0.25, 0.6], [0.3, 1.0], [0.42, 1.45], [0.58, 2.0], [0.66, 2.45], [0.62, 2.85], [0.5, 3.2], [0.47, 3.4], [0.52, 3.6], [0.6, 4.0], [0.66, 4.5]];
      var sk = K.lathe(skinGeo, M.matte(SKIN), null, { p: arm, shell: true, seg: 40 }), sp = sk.geometry.attributes.position, base = sp.array.slice();
      K.lathe([[0.7, 3.75], [0.74, 3.78], [0.8, 4.6]], M.fabric('#3f7fc4'), null, { p: arm, shell: true });
      K.ball(0.3, M.matte(SKIN), [0, 0.27, 0.42], { p: arm, s: [0.95, 0.62, 1.9], shell: true }); for (i = 0; i < 5; i++) K.ball(0.085 - i * 0.006, M.matte(SKIN), [-0.2 + i * 0.1, 0.2, 0.96 - i * i * 0.012], { p: arm, shell: true });
      K.ball(0.16, M.matte('#e2a883'), [0, 3.42, 0.4], { p: arm, s: [1.2, 1, 0.5], shell: true });
      K.cyl(0.1, 0.09, 2.9, M.matte('#f4ecd8'), [0.1, 1.85, 0.05], { p: arm }); K.ball(0.2, M.matte('#f4ecd8'), [0.05, 3.4, 0.05], { p: arm }); K.ball(0.14, M.matte('#f4ecd8'), [0.08, 0.36, 0.05], { p: arm }); K.cyl(0.13, 0.12, 1.0, M.matte('#f4ecd8'), [0.05, 4.0, 0], { p: arm }); 
      var fib = []; for (i = 0; i < 16; i++) { var an = i / 16 * PI * 2, q = i % 2 ? 0.3 : 0.2, m = new T.MeshStandardMaterial({ color: '#c93a3a', roughness: 0.5, emissive: '#ff5a3c', emissiveIntensity: 0 }); var f = K.tube([[Math.cos(an) * 0.08, 1.15, Math.sin(an) * 0.08], [Math.cos(an) * q * 0.9, 1.7, Math.sin(an) * q * 0.9], [Math.cos(an) * q * 1.25, 2.4, Math.sin(an) * q * 1.25], [Math.cos(an) * q * 0.8, 3.0, Math.sin(an) * q * 0.8], [Math.cos(an) * 0.08, 3.4, Math.sin(an) * 0.08]], 0.075, m, { p: arm, cast: false }); fib.push(f); }
      K.waves([0.7, by, 0], { axis: 'x', color: '#ff8a3c', r0: 0.1, r1: 0.65, move: [1.0, 0, 0], n: 4, speed: 1.3, when: live });
      var ang = 0, warm = 0, hit = 0;
      K.on(function () {
        var sp1 = S.k * S.v; ang += S.dt * (sp1 ? 4 + sp1 * 3.2 : 0); mo.run(ang, clamp(sp1 / 3));
        cr.rotation.z = ang; var px = -0.3 + Math.cos(ang) * 0.15, py = Math.sin(ang) * 0.15, ex = Math.cos(ang) * 0.15; pist.position.x = ex;
        var dx = (-0.02 + ex) + 0.28 - px, dy = -py, L = Math.hypot(dx, dy); con.position.x = px + dx / 2; con.position.y = py + dy / 2; con.scale.x = L; con.rotation.z = Math.atan2(dy, dx);
        /* dent and ripple in the skin and muscle */
        hit = live(S) ? (0.5 + 0.5 * Math.cos(ang)) : 0; var tip = -0.95 + 1.5 + ex, surf = ax - 0.66, dent = Math.max(0, tip - surf + 0.02);
        for (var i = 0; i < sp.count; i++) { var x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], d = Math.hypot(y - by, z), w = x < 0 ? Math.exp(-d * d * 7) : 0, rp = sp1 > 0 && x < 0.2 ? Math.sin(d * 11 - ang) * 0.02 * Math.exp(-d * 1.4) : 0; sp.array[i * 3] = x + dent * w - rp; }
        sp.needsUpdate = true; warm += ((live(S) ? 1 : 0) - warm) * Math.min(1, S.dt * 0.6);
        fib.forEach(function (f, i) { f.position.x = Math.sin(ang - i * 0.4) * 0.015 * clamp(sp1); f.material.emissiveIntensity = warm * 0.12 * S.v / 3 + 0.02; });
      });
      K.label('电池|Battery', bt, { xray: true }); K.label('马达|Motor', [-1.45, 3.0, 0], { xray: true }); K.label('偏心轮|Crank', cr, { xray: true, from: 2 }); K.label('推杆|Piston', [-0.3, 2.85, 0.1], { xray: true, from: 2 }); K.label('肌肉|Muscle', [1.3, 1.9, 0.4], { from: 0 }); K.label('软头|Soft head', pist, { to: 0 });
    }
  });

  /* ================= bathroom scale ================= */
  H.item({
    id: 'bathroom-scale', room: 'bath', e: '⚖️', n: '电子体重秤|Digital bathroom scale',
    what: '站上去，四个角的感应器把你的重量变成数字。|Stand on it and sensors in the four corners turn your weight into a number.',
    how: '玻璃板的重量压在四只脚上，每只脚里有一条金属梁，会弯一点点，肉眼看不见。梁上贴着应变片，被拉长时电阻变大。电路板量出这微小的电压变化，把四只脚的结果加起来，算出公斤数，显示在屏幕上。|The glass plate rests on four feet. In each one a metal beam bends by an amount too small to see. A strain gauge stuck on the beam is stretched and its electrical resistance rises. The circuit measures that tiny voltage change, adds up the four feet and shows the kilograms.',
    nums: [['应变片变化|Gauge change', '约 0.1%|about 0.1%'], ['最大称重|Maximum', '约 150–180 kg|about 150–180 kg'], ['精度|Reading steps', '约 0.1 kg|about 0.1 kg'], ['电池可用|Battery lasts', '约 1 年|about 1 year']],
    year: 1938, place: ['美国剑桥|Cambridge, USA', 42.37, -71.11],
    hist: '麻省理工学院的阿瑟·鲁格（Arthur Ruge）和加州的爱德华·西蒙斯（Edward Simmons）几乎同时各自发明了贴片式电阻应变片，后来的电子秤都靠它。|Arthur Ruge at MIT and Edward Simmons in California separately invented the bonded strain gauge at about the same time. Electronic scales depend on it.',
    facts: ['放在地毯上会不准，因为秤脚陷下去了。|On a carpet it reads wrong, because the feet sink in.', '早上和晚上的体重可以差 1 公斤左右，主要是水和食物。|Your weight can differ by about 1 kg between morning and night, mostly water and food.'],
    safety: '玻璃面湿了很滑，要擦干再站上去；不要跳，也不要站在边上，会翻倒。纽扣电池要远离幼儿，吞下去很危险。|Wet glass is slippery, so dry it first. Do not jump or stand on the edge, because it can tip. Keep button batteries from small children: swallowing one is very dangerous.',
    quiz: [
      ['什么感觉到重量？|What senses the weight?', ['四只脚里的应变片|Strain gauges in the feet', '玻璃的颜色|The glass colour', '一个弹簧闹钟|An alarm clock'], 0, '金属梁弯一点点，应变片就感觉到。|The beam bends slightly and the gauge feels it.'],
      ['金属梁弯曲时，应变片的什么会变？|When the beam bends, what changes in the gauge?', ['味道|Its smell', '电阻|Its resistance', '重量|Its weight'], 1, '拉长变细，电更难通过。|Longer and thinner wire is harder for current to pass.'],
      ['为什么要放在硬地板上？|Why use a hard floor?', ['好看|Looks nice', '更暖|Warmer', '秤脚才不会陷下去|So the feet do not sink'], 2, '陷下去会量不准。|Sinking feet spoil the reading.']
    ],
    wiki: ['Weighing scale', '体重计'], media: 'digital bathroom scale',
    ctrl: { n: '体重|Weight', min: 0, max: 100, step: 5, val: 30, unit: ' kg' },
    out: function (v) { return [['显示|Display', v.toFixed(1) + ' kg'], ['每只脚承受|Each foot carries', (v / 4).toFixed(1) + ' kg'], ['信号|Signal', '约 ' + (v * 0.03).toFixed(1) + ' mV|about ' + (v * 0.03).toFixed(1) + ' mV']]; },
    chain: ['重量|Weight', '金属弯曲|Bending metal', '电信号|Electric signal', '数字|Number'],
    view: { cam: [1.7, 4.3, 5.6], at: [0, 1.15, 0] },
    steps: [
      { c: '体重秤平放在地板上，靠一颗小电池工作。先站上去！|The scale lies flat on the floor and runs on a small battery. Step on!', chain: 0, cam: [2.0, 4.6, 5.6], at: [0, 1.1, 0] },
      { c: '重量通过玻璃板往下压，分到四只脚上。|Your weight presses down through the glass and is shared by the four feet.', chain: 0, xray: true, cam: [3.0, 2.6, 5.8], at: [0, 0.75, 0] },
      { c: '脚里的金属梁弯了一点点（图里放大了），贴在上面的应变片被拉长。|The metal beam in each foot bends slightly (drawn bigger here) and stretches the strain gauge on it.', chain: 1, xray: true, cam: [1.75, 1.2, 3.4], at: [0.75, 0.25, 0.7] },
      { c: '应变片的电阻变了，信号沿着电线传到电路板，电路板把四个信号加起来。|The gauge’s resistance changes. The signals travel along wires to the circuit board, which adds the four together.', chain: 2, xray: true, cam: [0.4, 4.6, 3.6], at: [0, 0.3, 0.1] },
      { c: '屏幕显示公斤数。动一动滑块，看看不同的体重。|The display shows the kilograms. Move the slider to try different weights.', chain: 3, cam: [1.0, 4.4, 5.4], at: [0, 1.05, 0.1] }
    ],
    sound: 'beep', loud: function (S) { return S.step === 4 ? 0.4 : 0; },
    build: function (K, S) {
      var M = K.m; K.room('bath', { tile: '#e9eef2' });
      var W = 2.7, D = 2.3, sc = K.group([0, 0, 0.1]);
      K.box(W + 0.9, 0.03, D + 0.5, M.fabric('#cfe0dc'), [0, 0.0, 0.1], { cast: false });
      var plate = K.group([0, 0.36, 0], { p: sc });
      K.box(W, 0.09, D, M.gloss('#26324a'), null, { p: plate, r: 0.04, shell: true }); K.box(W * 0.97, 0.02, D * 0.96, M.glass('#bfe0ff', 0.25), [0, 0.055, 0], { p: plate, shell: true });
      [-1, 1].forEach(function (s) { K.box(0.52, 0.012, 1.25, M.steel(), [s * 0.5, 0.062, -0.32], { p: plate, r: 0.004, shell: true }); });
      var view = K.group([0, 0.075, 0.78], { p: plate });
      K.box(1.05, 0.02, 0.48, M.black(), null, { p: view });
      var shown = 0, st = 0;
      K.screen(0.96, 0.4, function (x, w, h, S) { x.fillStyle = '#0b2030'; x.fillRect(0, 0, w, h); x.fillStyle = '#7de8ff'; x.font = '700 160px system-ui,sans-serif'; x.textAlign = 'right'; x.fillText(shown.toFixed(1), w * 0.74, h * 0.78); x.font = '700 70px system-ui'; x.textAlign = 'left'; x.fillText('kg', w * 0.78, h * 0.78); }, [0, 0.014, 0], { p: view, rx: -PI / 2 });
      /* four load cells */
      var beams = [], arrows = [], gm = [];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        var f = K.group([q[0] * (W / 2 - 0.42), 0, q[1] * (D / 2 - 0.36)], { p: sc });
        K.cyl(0.24, 0.27, 0.09, M.rubber(), [0, 0.045, 0], { p: f }); K.cyl(0.05, 0.05, 0.08, M.steel(), [-0.2, 0.12, 0], { p: f });
        /* bending beam: a flexible strip fixed at one end */
        var bg = new T.BoxGeometry(0.62, 0.05, 0.24, 14, 1, 1), bm = new T.Mesh(bg, M.steel()); bm.position.set(0.05, 0.19, 0); bm.castShadow = true; f.add(bm);
        var gg = new T.MeshStandardMaterial({ color: '#f0a43a', emissive: '#ff8a1c', emissiveIntensity: 0, roughness: 0.4 }), sg = new T.BoxGeometry(0.28, 0.016, 0.16, 8, 1, 1), sm = new T.Mesh(sg, gg); sm.position.set(0.05, 0.225, 0); f.add(sm); gm.push(gg);
        for (var z = -2; z <= 2; z++) K.rod([-0.06, 0.24, z * 0.028], [0.16, 0.24, z * 0.028], 0.006, M.brass(), { p: f, cast: false });
        var post = K.cyl(0.05, 0.05, 0.12, M.steel(), [0.3, 0.27, 0], { p: f });
        beams.push([bg, bg.attributes.position.array.slice(), sg, sg.attributes.position.array.slice(), post]);
        arrows.push(K.onlyXray(K.group(null, { p: f }))); K.arrow([0.3, 1.0, 0], [0.3, 0.36, 0], '#ff4d4d', 0.035, { p: arrows[arrows.length - 1] });
        K.tube([[f.position.x, 0.24, f.position.z], [f.position.x * 0.5, 0.14, f.position.z * 0.7], [0, 0.14, -0.3]], 0.014, M.rubber(q[0] > 0 ? '#c33' : '#26c'), { p: sc });
        K.flow([[f.position.x, 0.24, f.position.z], [f.position.x * 0.5, 0.14, f.position.z * 0.7], [0, 0.14, -0.3]], { p: sc, size: 0.14, sharp: false, color: '#37b6ff', when: function (S) { return S.step >= 3 && S.v > 0; } });
      });
      var pc = K.pcb(0.85, 0.55, [0, 0.15, -0.45], { p: sc }); K.cyl(0.16, 0.16, 0.05, M.chrome(), [0.62, 0.15, -0.55], { p: sc }); K.text('+ 3V', 0.24, 0.1, [0.62, 0.18, -0.55], { p: sc, rx: -PI / 2 });
      K.flow([[0.62, 0.2, -0.55], [0.3, 0.2, -0.45]], { p: sc, size: 0.12, n: 4 });
      /* the person standing on it: size follows the weight */
      var man = K.group([0, 0.43, -0.22]), mat = M.fabric('#4b74b8'), top = M.fabric('#f0a23c'), sk = M.matte(SKIN);
      [-1, 1].forEach(function (s) {
        K.ball(0.17, sk, [s * 0.24, 0.09, 0.08], { p: man, s: [0.75, 0.55, 1.5], shell: true }); K.cyl(0.13, 0.1, 0.5, sk, [s * 0.22, 0.38, 0], { p: man, shell: true }); K.cyl(0.21, 0.16, 0.55, mat, [s * 0.2, 0.85, 0], { p: man, shell: true });
        K.tube([[s * 0.32, 1.85, 0], [s * 0.52, 1.5, 0.02], [s * 0.5, 1.12, 0.08]], 0.085, top, { p: man, shell: true }); K.ball(0.1, sk, [s * 0.5, 1.06, 0.09], { p: man, shell: true });
      });
      K.lathe([[0.36, 1.0], [0.39, 1.15], [0.35, 1.6], [0.36, 1.85], [0.2, 1.98], [0, 2.0]], top, null, { p: man, shell: true }); K.lathe([[0, 0.98], [0.37, 0.98], [0.39, 1.16], [0.38, 1.2]], mat, null, { p: man, shell: true });
      var hh = head(K, [0, 2.32, 0], 0.32, { p: man }); K.shell(hh); K.dome(0.32, M.matte('#2c2320'), [0, 2.36, -0.02], { p: man, rx: -0.3, shell: true });
      var sz = 0;
      K.on(function () {
        var w = S.v; st = clamp(S.f * 4); shown += ((S.on ? w : 0) - shown) * Math.min(1, S.dt * 3 + (S.force ? 0.4 : 0));
        var h = w > 0 ? 0.6 + 0.5 * Math.pow(w / 100, 0.7) : 0; sz += (h - sz) * Math.min(1, S.dt * 6 + (S.force ? 0.5 : 0)); man.visible = sz > 0.05;
        var fat = 0.85 + w / 100 * 0.35; man.scale.set(sz * fat, sz, sz * fat); man.position.y = S.on ? 0.43 : 0.43 + 0.0;
        var k = shown / 100 * 0.09 * (0.96 + 0.04 * Math.sin(S.t * 3)); plate.position.y = 0.36 - k * 0.6;
        beams.forEach(function (b) {
          [[b[0], b[1], 0], [b[2], b[3], 0]].forEach(function (g) { var p = g[0].attributes.position; for (var i = 0; i < p.count; i++) { var x = g[1][i * 3] + 0.31; p.array[i * 3 + 1] = g[1][i * 3 + 1] - k * 2.2 * x * x; } p.needsUpdate = true; });
          b[4].position.y = 0.27 - k * 0.8;
        });
        gm.forEach(function (m) { m.emissiveIntensity = shown / 100 * 1.2; });
        arrows.forEach(function (a) { a.scale.y = 0.55 + shown / 100 * 0.7; });
      });
      K.label('金属梁|Metal beam', [1.0, 0.2, 1.0], { xray: true }); K.label('应变片|Strain gauge', [1.0, 0.42, 0.85], { xray: true, from: 2 }); K.label('电路板|Circuit board', pc, { xray: true, from: 3 }); K.label('显示屏|Display', [-0.75, 0.5, 0.95], { from: 4 });
    }
  });

  /* ================= blood pressure monitor ================= */
  H.item({
    id: 'bp-monitor', room: 'bath', e: '🩺', n: '电子血压计|Blood pressure monitor',
    what: '臂带充气再慢慢放气，量出血液推着血管的力量。|A cuff inflates and slowly deflates to measure how hard blood pushes on your arteries.',
    how: '小气泵把空气打进臂带，紧到把手臂的动脉压住，血暂时流不过去。然后阀门慢慢放气，血开始一下一下冲过去，血管壁跟着跳动，臂带里的气压也轻轻抖动。压力传感器感觉到这些抖动，芯片算出高压、低压和心跳。|A small pump fills the cuff until it squeezes the artery shut for a moment. A valve then lets the air out slowly. Blood starts to spurt through with each heartbeat, the artery wall throbs and the air in the cuff trembles. A pressure sensor feels the trembling and a chip works out the upper and lower pressures and the pulse.',
    nums: [['理想血压（成人）|Healthy adult', '低于约 120/80 mmHg|below about 120/80 mmHg'], ['臂带充气|Cuff pressure', '约 160–200 mmHg|about 160–200 mmHg'], ['量一次|One reading', '约 30–60 秒|about 30–60 s']],
    year: 1896, place: ['意大利都灵|Turin, Italy', 45.07, 7.69],
    hist: '医生希皮奥内·里瓦-罗奇（Scipione Riva-Rocci）发明了绕在上臂的充气臂带和水银柱血压计。电子自动款在 20 世纪 70–80 年代才进入家庭。|Doctor Scipione Riva-Rocci invented the inflatable arm cuff with a mercury column. Automatic electronic models reached homes in the 1970s and 80s.',
    facts: ['紧张、走路、喝咖啡都会让血压暂时升高。|Nerves, walking and coffee all raise blood pressure for a while.', '毫米汞柱（mmHg）这个单位来自以前的水银柱。|The unit mmHg comes from the old column of mercury.'],
    safety: '量之前坐着休息 5 分钟，臂带和心脏一样高。数字只作参考，不能自己诊断或停药；一直偏高或不舒服要看医生。|Sit and rest five minutes first, with the cuff level with your heart. Readings are a guide only: do not diagnose yourself or stop medicine. See a doctor if they stay high or you feel unwell.',
    quiz: [
      ['臂带里装的是什么？|What fills the cuff?', ['空气|Air', '水|Water', '血|Blood'], 0, '小气泵把空气打进去。|A small pump pushes air in.'],
      ['什么时候机器感觉到脉搏的抖动？|When does the machine feel the pulse?', ['关机时|When off', '慢慢放气时|While slowly deflating', '换电池时|While changing batteries'], 1, '血重新冲过动脉，臂带就轻轻抖动。|As blood pushes through again, the cuff trembles.'],
      ['量血压前应该怎样？|What should you do before measuring?', ['跑步|Run', '喝咖啡|Drink coffee', '安静坐 5 分钟|Sit quietly for 5 minutes'], 2, '这样数字才可靠。|Then the numbers are reliable.']
    ],
    wiki: ['Sphygmomanometer', '血压计'], media: 'digital blood pressure monitor',
    ctrl: { n: '量之前在做什么|Just before measuring', min: 0, max: 2, step: 1, val: 0, names: ['坐着休息|Resting', '刚走完路|After walking', '刚跑完步|After running'] },
    out: function (v) { return [['高压 / 低压|Upper / lower', ['114/74', '126/78', '148/80'][v] + ' mmHg'], ['心跳|Pulse', ['68', '92', '128'][v] + ' 次/分|' + ['68', '92', '128'][v] + ' bpm'], ['建议|Advice', ['现在量很合适|good time to measure', '先休息一下|rest first', '休息 5 分钟再量|rest 5 minutes first'][v]]]; },
    chain: ['电池|Battery', '气泵|Air pump', '臂带压力|Cuff pressure', '脉搏信号|Pulse signal', '读数|Reading'],
    view: { cam: [1.2, 4.0, 6.3], at: [0, 0.75, 0] },
    steps: [
      { c: '手臂放在桌上，臂带绑在上臂，软管连着血压计。|The arm rests on the table with the cuff round the upper arm. A soft tube joins it to the monitor.', chain: 0 },
      { c: '按下按钮，电池让小气泵转动，空气从软管打进臂带。|Press the button and the batteries run a small pump that pushes air down the tube into the cuff.', chain: 1, xray: true, cam: [0.7, 3.8, 4.6], at: [0.1, 0.75, 0.6] },
      { c: '臂带鼓起来，把动脉压扁，血流停住一会儿。|The cuff swells and presses the artery flat. The blood stops for a moment.', chain: 2, xray: true, cam: [-0.6, 3.9, 3.7], at: [-0.35, 1.35, -1.0] },
      { c: '阀门慢慢放气，血一下一下冲过去，臂带跟着抖动，传感器记下来。|The valve lets air out slowly. Blood spurts through, the cuff trembles with it, and the sensor records every beat.', chain: 3, xray: true, d: 9, cam: [-0.2, 4.4, 5.6], at: [0, 1.0, -0.3] },
      { c: '芯片算出高压、低压和心跳，显示在屏幕上。|The chip works out the upper and lower pressures and the pulse and shows them.', chain: 4, cam: [0.9, 3.4, 5.0], at: [0.1, 0.8, 0.4] }
    ],
    sound: 'motor', loud: function (S) { return S.step === 1 || S.step === 2 ? 0.45 * S.k : 0; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#d9b88c', paint: '#e2eef0' });
      var hi = [114, 126, 148], lo = [74, 78, 80], bpm = [68, 92, 128], P = 0, ph = 0, beat = 0;
      /* monitor */
      var mn = K.group([0.1, 0, 1.0], {}), tilt = 0.42;
      K.extrude([[-0.85, 0], [0.85, 0], [0.85, 0.22], [-0.85, 1.0]], 2.3, M.white(), [0, 0.03, 0], { p: mn, ry: PI / 2 + PI, shell: true, bevel: 0.05 });
      var face = K.group([0, 0.67, 0.02], { p: mn, rx: -PI / 2 + 0.43 });
      K.box(1.42, 1.32, 0.03, M.gloss('#2d4a63'), [-0.33, 0.02, 0.05], { p: face, r: 0.02, shell: true });
      var btn = K.cyl(0.2, 0.2, 0.06, M.gloss('#2f8fe0'), [0.77, -0.35, 0.05], { p: face, rx: PI / 2, shell: true }); K.torus(0.09, 0.016, M.white(), [0.77, -0.35, 0.09], { p: face, shell: true }); K.cyl(0.12, 0.12, 0.05, M.plastic('#cfd8e0'), [0.77, 0.15, 0.05], { p: face, rx: PI / 2, shell: true });
      K.screen(1.26, 1.16, function (x, w, h, S) {
        x.fillStyle = '#cfe0cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d2b22'; x.textAlign = 'right'; x.font = '700 150px system-ui,sans-serif';
        var fin = S.step >= 4; if (!S.on) { x.fillText('--', w * 0.72, 150); return; }
        x.fillText(fin ? hi[S.v] : Math.round(P), w * 0.72, 145); if (fin) { x.fillText(lo[S.v], w * 0.72, 290); }
        x.font = '600 38px system-ui'; x.textAlign = 'left'; x.fillText('mmHg', w * 0.75, 60); 
        x.fillStyle = beat > 0.4 ? '#d6293e' : '#7d9483'; x.font = '700 80px system-ui'; x.fillText('♥', 40, 410); x.fillStyle = '#1d2b22'; if (fin) { x.font = '700 90px system-ui'; x.fillText(bpm[S.v], 150, 415); x.font = '600 38px system-ui'; x.fillText('bpm', 320, 410); }
        else { x.strokeStyle = '#1d2b22'; x.lineWidth = 6; x.beginPath(); for (var i = 0; i <= 40; i++) { var t = S.t - (40 - i) * 0.05, a = S.step === 3 ? Math.pow(Math.max(0, Math.sin(t * bpm[S.v] / 60 * PI * 2)), 6) : 0; x[i ? 'lineTo' : 'moveTo'](150 + i * 8, 400 - a * 90); } x.stroke(); x.fillRect(24, h - 24 - P / 200 * (h - 60), 20, P / 200 * (h - 60)); }
      }, [-0.33, 0.02, 0.072], { p: face });
      /* inside the monitor */
      var pump = K.motor([-0.55, 0.32, 0.25], { p: mn, r: 0.2, len: 0.45, axis: 'x' }); var pb = K.group([-0.12, 0.32, 0.25], { p: mn }); K.box(0.3, 0.36, 0.36, M.plastic('#3f6fb8'), null, { p: pb }); var diaph = K.cyl(0.13, 0.13, 0.08, M.rubber('#e9a23b'), [0, 0.22, 0], { p: pb });
      var valve = K.group([0.3, 0.28, -0.35], { p: mn }); K.cyl(0.12, 0.12, 0.28, M.brass(), null, { p: valve }); K.coil([0, 0, 0], 0.14, 0.2, 6, 0.018, M.copper(), { p: valve });
      var sens = K.group([0.62, 0.22, -0.3], { p: mn }); K.box(0.3, 0.12, 0.3, M.black(), null, { p: sens }); K.cyl(0.05, 0.05, 0.16, M.chrome(), [0, 0.12, 0], { p: sens }); K.pcb(1.0, 0.5, [0.55, 0.12, 0.42], { p: mn });
      for (var i = 0; i < 3; i++) K.battery([-0.62, 0.22, -0.72 + i * 0.27], 0.72, { p: mn });
      K.tube([[-0.12, 0.5, 0.25], [0.1, 0.55, 0.0], [0.3, 0.42, -0.35], [0.62, 0.38, -0.3]], 0.035, M.rubber('#9aa7b4'), { p: mn }); K.tube([[0.3, 0.42, -0.35], [0.3, 0.5, -0.7], [0.1, 0.45, -1.1]], 0.035, M.rubber('#9aa7b4'), { p: mn });
      K.flow([[-0.6, 0.25, -0.6], [-0.95, 0.25, -0.3], [-0.9, 0.3, 0.2], [-0.55, 0.32, 0.25]], { p: mn, size: 0.14, when: function (S) { return S.step === 1 || S.step === 2; } });
      K.flow([[0.62, 0.35, -0.3], [0.8, 0.2, 0.1], [0.55, 0.2, 0.42]], { p: mn, size: 0.13, color: '#37b6ff', when: function (S) { return S.step >= 3; } });
      /* arm along x at the back, cuff round it */
      var ay = 0.95, az = -1.15, sk = M.matte(SKIN), arm = K.group([0, ay, az]);
      K.box(3.9, 0.36, 0.9, M.fabric('#7ba7b8'), [0, 0.18, az], { r: 0.14 });
      K.lathe([[0.2, -1.95], [0.21, -1.7], [0.3, -1.1], [0.35, -0.75], [0.33, -0.4], [0.4, 0.1], [0.46, 0.8], [0.52, 1.5], [0.56, 2.3]], sk, [0, -0.08, 0], { p: arm, rz: -PI / 2, shell: true });
      K.lathe([[0.55, 1.35], [0.6, 1.4], [0.64, 2.35]], M.fabric('#4b74b8'), [0, -0.08, 0], { p: arm, rz: -PI / 2, shell: true });
      /* hand on the left */
      K.ball(0.27, sk, [-2.0, -0.1, 0], { p: arm, s: [1.1, 0.55, 1], shell: true }); for (i = 0; i < 4; i++) K.rod([-2.15, -0.1, -0.18 + i * 0.12], [-2.5 + Math.abs(i - 1.5) * 0.05, -0.16, -0.22 + i * 0.14], 0.06, sk, { p: arm, shell: true });
      var cuff = K.group([0.45, -0.06, 0], { p: arm }), cm = M.fabric('#34507a');
      var cl = K.lathe([[0.45, -0.62], [0.53, -0.58], [0.58, -0.3], [0.59, 0], [0.58, 0.3], [0.55, 0.58], [0.47, 0.62]], cm, null, { p: cuff, rz: -PI / 2, shell: true }); K.torus(0.595, 0.02, M.white(), [0, 0, 0], { p: cuff, ry: PI / 2, shell: true });
      var airm = new T.MeshBasicMaterial({ color: '#5bb8ff', transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, toneMapped: false }); var bag = K.mesh(new T.CylinderGeometry(0.5, 0.5, 1.05, 36, 1, true), airm, null, { p: cuff, rz: PI / 2 }); K.onlyXray(bag);
      /* bones and artery (narrows under the cuff) */
      K.cyl(0.09, 0.09, 1.9, M.matte('#f4ecd8'), [1.15, -0.16, -0.1], { p: arm, rz: PI / 2 }); [-0.07, 0.07].forEach(function (z) { K.cyl(0.055, 0.055, 1.75, M.matte('#f4ecd8'), [-0.95, -0.16, z - 0.05], { p: arm, rz: PI / 2 }); }); K.ball(0.13, M.matte('#f4ecd8'), [0.1, -0.16, -0.06], { p: arm });
      var ag = new T.CylinderGeometry(0.1, 0.1, 4.0, 14, 60, true), am = new T.MeshStandardMaterial({ color: '#e23b44', roughness: 0.4, transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide, emissive: '#a01020', emissiveIntensity: 0.3 }), art = new T.Mesh(ag, am), ab = ag.attributes.position.array.slice(); art.rotation.z = PI / 2; art.position.set(0.2, 0.1, 0.12); arm.add(art); K.onlyXray(art);
      var open = 1, bp = 0;
      K.particles(70, '#ff2036', 0.11, function (i, v, S) { if (!S.xray) return false; var u = frac(rnd(i) - bp), x = 2.1 - 4.0 * (1 - u); if (x < 0.95 - rnd(i + 3) * 0.15 && open < 0.12) { if (x > -0.2) return false; } var q = x > -0.1 && x < 1.0 ? open : 1; v.set(x, 0.1 + (rnd(i + 1) - 0.5) * 0.13 * q, 0.12 + (rnd(i + 2) - 0.5) * 0.13); }, { tex: 'drop', p: arm });
      /* air tube to the cuff */
      cord(K, 0.045, new T.Vector3(0.2, 0.45, -0.1), new T.Vector3(0.1, 0.5, -0.6), new T.Vector3(1.3, 0.3, -0.2), new T.Vector3(0.75, 0.75, -0.58), { color: '#76869a', fc: '#5bb8ff', when: function (S) { return S.step === 1 || S.step === 2; }, n: 8 });
      K.on(function () {
        var tgt = S.step === 1 ? 40 + 60 * S.f : S.step === 2 ? 170 : S.step === 3 ? lerp(165, 55, clamp(S.f * 1.05)) : 0;
        P += (tgt - P) * Math.min(1, S.dt * 2.5 + (S.force ? 0.3 : 0)); if (S.step === 0) P = 0;
        ph += S.dt * bpm[S.v] / 60; beat = Math.pow(Math.max(0, Math.sin(ph * PI * 2)), 4); var br = P > lo[S.v] && P < hi[S.v] + 6 ? 1 : 0;
        open = P > hi[S.v] ? 0.06 : P > lo[S.v] ? 0.15 + 0.85 * beat : 1 + beat * 0.08; bp += S.dt * (0.08 + beat * 0.45) * (bpm[S.v] / 80) * (P > hi[S.v] ? 0 : 1);
        var s = 1 + P / 200 * 0.22 + br * beat * 0.035; cuff.scale.set(1, s, s); airm.opacity = 0.08 + P / 200 * 0.3; 
        var p = ag.attributes.position; for (var i = 0; i < p.count; i++) { var x = 0.2 - ab[i * 3 + 1], q = lerp(1, open, Math.exp(-Math.pow((x - 0.45) / 0.42, 4))); p.array[i * 3] = ab[i * 3] * q; p.array[i * 3 + 2] = ab[i * 3 + 2] * (1 + (1 - q) * 0.35); } p.needsUpdate = true;
        var run = S.step === 1 || S.step === 2 ? S.k : 0; pump.run(S.t * 14 * run, run); diaph.position.y = 0.22 + Math.sin(S.t * 14) * 0.025 * run; valve.scale.y = S.step === 3 ? 0.85 : 1; btn.position.z = S.step === 1 && S.f < 0.15 ? 0.03 : 0.05;
      });
      K.label('臂带|Cuff', [0.45, 1.65, -1.1], { to: 3 }); K.label('动脉|Artery', [-0.75, 1.15, -1.0], { xray: true, from: 2 }); K.label('气泵|Pump', pump.g, { xray: true }); K.label('阀门|Valve', valve, { xray: true, from: 3 }); K.label('压力传感器|Pressure sensor', sens, { xray: true, from: 3 }); K.label('软管|Air tube', [0.85, 0.4, -0.35], { to: 1 });
    }
  });
  /* moving pictures for a TV: ch 0 beach, 1 football, 2 fish, 3 rocket */
  function tvPic(x, w, h, t, ch) {
    var i, a, g;
    ch = ((ch % 4) + 4) % 4;
    if (ch === 0) {
      g = x.createLinearGradient(0, 0, 0, h * 0.6); g.addColorStop(0, '#3fa9f5'); g.addColorStop(1, '#ffe2a8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(w * 0.72, h * 0.3, h * 0.12, 0, 7); x.fill();
      x.fillStyle = '#1687b8'; x.fillRect(0, h * 0.55, w, h * 0.3);
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; for (i = 0; i < 5; i++) { x.beginPath(); for (a = 0; a <= w; a += 12) x.lineTo(a, h * (0.6 + i * 0.05) + Math.sin(a * 0.03 + t * 2 + i) * 4); x.stroke(); }
      a = w * (0.1 + frac(t * 0.05) * 0.7); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(a, h * 0.54); x.lineTo(a, h * 0.28); x.lineTo(a + w * 0.09, h * 0.54); x.fill(); x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(a - w * 0.06, h * 0.56); x.lineTo(a + w * 0.11, h * 0.56); x.lineTo(a + w * 0.07, h * 0.62); x.lineTo(a - w * 0.03, h * 0.62); x.fill();
      x.fillStyle = '#f0d39a'; x.fillRect(0, h * 0.84, w, h); x.fillStyle = '#7a4a22'; x.fillRect(w * 0.13, h * 0.4, w * 0.02, h * 0.5); x.fillStyle = '#2f9e4f'; for (i = 0; i < 6; i++) { x.save(); x.translate(w * 0.14, h * 0.4); x.rotate(i * 1.05 + Math.sin(t) * 0.06); x.beginPath(); x.ellipse(w * 0.07, 0, w * 0.075, h * 0.03, 0, 0, 7); x.fill(); x.restore(); }
    } else if (ch === 1) {
      for (i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3aa655' : '#2f934a'; x.fillRect(i * w / 8, 0, w / 8 + 1, h); }
      x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(w * 0.05, h * 0.08, w * 0.9, h * 0.84); x.beginPath(); x.moveTo(w / 2, h * 0.08); x.lineTo(w / 2, h * 0.92); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, h * 0.17, 0, 7); x.stroke();
      for (i = 0; i < 10; i++) { a = w * (0.12 + 0.76 * rnd(i + 2)) + Math.sin(t * (0.8 + rnd(i)) + i) * w * 0.06; g = h * (0.2 + 0.6 * rnd(i + 9)) + Math.cos(t * 0.9 + i * 2) * h * 0.07; x.fillStyle = i % 2 ? '#e23b3b' : '#ffd23b'; x.beginPath(); x.arc(a, g, h * 0.045, 0, 7); x.fill(); x.fillStyle = '#5b3a24'; x.beginPath(); x.arc(a, g - h * 0.02, h * 0.024, 0, 7); x.fill(); }
      x.fillStyle = '#fff'; x.beginPath(); x.arc(w * (0.5 + 0.36 * Math.sin(t * 0.9)), h * (0.5 + 0.28 * Math.sin(t * 1.3)), h * 0.025, 0, 7); x.fill();
    } else if (ch === 2) {
      g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#29b6e8'); g.addColorStop(1, '#07396b'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e2bf7c'; x.fillRect(0, h * 0.88, w, h); for (i = 0; i < 9; i++) { x.strokeStyle = i % 2 ? '#ff6f91' : '#35c27a'; x.lineWidth = 12; x.beginPath(); x.moveTo(w * i / 8.5, h * 0.92); x.quadraticCurveTo(w * i / 8.5 + Math.sin(t + i) * 26, h * 0.8, w * i / 8.5 + Math.sin(t + i) * 14, h * (0.62 + rnd(i) * 0.14)); x.stroke(); }
      for (i = 0; i < 7; i++) { var d = i % 2 ? 1 : -1; a = frac(rnd(i) + t * (0.05 + rnd(i + 1) * 0.05) * d) * w * 1.2 - w * 0.1; g = h * (0.15 + rnd(i + 5) * 0.55) + Math.sin(t * 2 + i) * 8; var z = h * (0.05 + rnd(i + 8) * 0.06); x.fillStyle = ['#ff9f1c', '#ffe14d', '#ff5d8f', '#b388ff'][i % 4]; x.beginPath(); x.ellipse(a, g, z * 1.5, z, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(a - d * z * 1.2, g); x.lineTo(a - d * z * 2.3, g - z * 0.9); x.lineTo(a - d * z * 2.3, g + z * 0.9); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a + d * z * 0.8, g - z * 0.2, z * 0.27, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(a + d * z * 0.85, g - z * 0.2, z * 0.14, 0, 7); x.fill(); }
    } else {
      x.fillStyle = '#0c1440'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (i = 0; i < 60; i++) { var sy = frac(rnd(i + 4) + t * 0.12) * h; x.fillRect(rnd(i) * w, sy, 3, 3 + 7 * rnd(i + 1)); }
      x.fillStyle = '#e8d9a8'; x.beginPath(); x.arc(w * 0.82, h * 0.25, h * 0.13, 0, 7); x.fill(); x.fillStyle = '#4fb0ff'; x.beginPath(); x.arc(w * 0.12, h * 1.05, h * 0.42, 0, 7); x.fill();
      a = w * 0.5 + Math.sin(t) * w * 0.05; g = h * 0.48; x.fillStyle = '#ff8a1c'; x.beginPath(); x.moveTo(a - h * 0.05, g + h * 0.2); x.lineTo(a + h * 0.05, g + h * 0.2); x.lineTo(a, g + h * (0.36 + 0.05 * Math.sin(t * 30))); x.fill();
      x.fillStyle = '#e23b3b'; x.beginPath(); x.moveTo(a - h * 0.13, g + h * 0.22); x.lineTo(a + h * 0.13, g + h * 0.22); x.lineTo(a, g); x.fill(); x.fillStyle = '#f4f6fa'; x.beginPath(); x.ellipse(a, g, h * 0.075, h * 0.22, 0, 0, 7); x.fill(); x.fillStyle = '#39a0e8'; x.beginPath(); x.arc(a, g - h * 0.06, h * 0.035, 0, 7); x.fill();
    }
  }

  /* ================= TV ================= */
  H.item({
    id: 'tv', room: 'media', e: '📺', n: '电视机|Television',
    what: '把收到的信号变成会动的画面和声音。|It turns a signal into moving pictures and sound.',
    how: '最里面是一整片白色 LED 背光灯。灯光穿过扩散板变得均匀，再射向液晶板。液晶板有几百万个小点（像素），每个像素分成红、绿、蓝三个小格，像小百叶窗一样决定放多少光过去。主板每秒更新画面几十次，眼睛就觉得画面在动。|Deep inside is a sheet of white LEDs. A diffuser evens out their light and sends it to the liquid crystal panel, which has millions of dots called pixels. Each pixel has a red, a green and a blue cell that act like tiny blinds and let more or less light through. The main board redraws the picture dozens of times a second, so your eyes see movement.',
    nums: [['4K 像素|4K pixels', '约 830 万|about 8.3 million'], ['画面更新|Redraws', '每秒 50–120 次|50–120 a second'], ['功率（55 寸）|Power (55 in)', '约 60–150 W|about 60–150 W'], ['待机|Standby', '约 0.5 W|about 0.5 W']],
    year: 1926, place: ['英国伦敦|London, UK', 51.51, -0.13],
    hist: '约翰·洛吉·贝尔德（John Logie Baird）在伦敦公开展示了会动的电视画面。当时用转动的圆盘扫描，画面又小又模糊。|John Logie Baird gave a public demonstration of moving television pictures in London. It scanned with spinning discs and the picture was small and blurry.',
    facts: ['凑近看白色画面，其实只有红、绿、蓝三种光点。|Look very closely at a white picture: it is only red, green and blue dots.', 'OLED 电视没有背光，每个像素自己发光。|OLED TVs have no backlight. Every pixel makes its own light.'],
    safety: '电视要固定在墙上或稳固的柜子上，翻倒会压伤孩子；不要攀爬电视柜。背后通风孔不要盖住，打雷时最好拔掉插头和天线。|Fix the TV to the wall or a steady cabinet: a falling TV can badly hurt a child, so never climb the cabinet. Keep the vents clear and unplug mains and aerial in a thunderstorm.',
    quiz: [
      ['每个像素由哪三种颜色组成？|Which three colours make a pixel?', ['红、绿、蓝|Red, green, blue', '黄、黑、白|Yellow, black, white', '紫、橙、灰|Purple, orange, grey'], 0, '三种光混合能变出几百万种颜色。|Mixing these lights gives millions of colours.'],
      ['液晶电视的光从哪里来？|Where does an LCD TV’s light come from?', ['太阳|The sun', '后面的 LED 背光|The LED backlight', '遥控器|The remote'], 1, '液晶自己不发光，只负责遮光或透光。|Liquid crystal makes no light. It only blocks it or lets it through.'],
      ['画面为什么看起来会动？|Why does the picture seem to move?', ['屏幕在摇|The screen shakes', '有风|There is wind', '很快地换一张张图|Still pictures change very fast'], 2, '每秒几十张，眼睛就连成动作。|Dozens a second blend into motion.']
    ],
    wiki: ['Television set', '电视机'], media: 'flat screen television',
    ctrl: { n: '背光亮度|Backlight', min: 0, max: 100, step: 10, val: 80, unit: '%' },
    out: function (v) { return [['功率|Power', v ? Math.round(25 + v * 0.95) + ' W' : '约 20 W|about 20 W'], ['画面|Picture', v === 0 ? '全黑|black' : v < 40 ? '暗，适合晚上|dim, good at night' : v < 80 ? '舒服|comfortable' : '很亮|very bright'], ['看 4 小时|4 hours use', ((25 + v * 0.95) * 4 / 1000).toFixed(2) + ' 度|' + ((25 + v * 0.95) * 4 / 1000).toFixed(2) + ' kWh']]; },
    chain: ['电能|Electricity', 'LED 白光|White LED light', '红绿蓝像素|RGB pixels', '画面|Picture'],
    view: { cam: [1.3, 2.4, 6.9], at: [0, 1.75, 0] },
    steps: [
      { c: '电视插上电，天线或网线送来节目信号，屏幕还是黑的。|The TV is plugged in and the aerial or internet cable brings the programme signal. The screen is still dark.', chain: 0 },
      { c: '把电视一层层拉开：最后面是电源板和主板，电先到这里。|Pull the TV apart into layers. At the back are the power board and the main board, where the electricity goes first.', chain: 0, xray: true, cam: [6.2, 3.9, 4.4], at: [0.1, 1.8, 0.6] },
      { c: '整片 LED 灯亮起来，白光穿过扩散板，变成均匀的一大片光。|The sheet of LEDs lights up. Its white light passes through the diffuser and becomes one even glow.', chain: 1, xray: true, cam: [5.4, 3.2, 5.4], at: [0, 1.85, 0.9] },
      { c: '放大看液晶板：每个像素有红、绿、蓝三个小窗，开多大就透多少光。|Zoom in on the panel: every pixel has a red, a green and a blue window that opens more or less to let light through.', chain: 2, cam: [1.0, 2.3, 5.4], at: [0.35, 1.7, 0.3] },
      { c: '几百万个像素每秒更新几十次，合成会动的彩色画面。|Millions of pixels, redrawn dozens of times a second, join into a moving colour picture.', chain: 3 }
    ],
    sound: 'music', loud: function (S) { return S.step >= 3 ? 0.35 * S.k : 0; },
    build: function (K, S) {
      var M = K.m; K.room('room', { paint: '#dfe6ee' });
      var W = 3.7, HH = 2.14, cy = 2.05;
      K.box(3.9, 0.7, 0.95, M.wood('#b98a58'), [0, 0.45, -0.3]); K.box(3.9, 0.06, 1.0, M.wood('#9c7044'), [0, 0.82, -0.3]); [-0.97, 0.97].forEach(function (x) { K.box(1.86, 0.52, 0.04, M.gloss('#f4f1ea'), [x, 0.45, 0.19]); K.cyl(0.03, 0.03, 0.05, M.brass(), [x * 0.2, 0.45, 0.22], { rx: PI / 2 }); }); [-1.7, 1.7].forEach(function (x) { K.cyl(0.05, 0.04, 0.12, M.black(), [x, 0.06, -0.1]); });
      [-1.1, 1.1].forEach(function (s) { K.rod([s, 0.98, -0.2], [s, 0.86, 0.12], 0.03, M.metal('#555b66')); K.rod([s, 0.98, -0.2], [s, 0.86, -0.55], 0.03, M.metal('#555b66')); });
      /* layers from back (0) to front (4) */
      var L = []; for (var i = 0; i < 5; i++) L.push(K.group([0, cy, -0.3 + i * 0.05]));
      K.box(W, HH, 0.08, M.matte('#22262e'), [0, 0, -0.03], { p: L[0], r: 0.03 }); K.box(W * 0.55, HH * 0.55, 0.14, M.matte('#1b1e25'), [0, -0.3, -0.1], { p: L[0] });
      var bds = K.group(null, { p: L[0] }); K.pcb(1.1, 0.85, [-0.65, -0.15, 0.05], { p: bds, rx: PI / 2 }); K.pcb(1.25, 0.95, [0.75, -0.05, 0.05], { p: bds, rx: PI / 2 }); K.box(0.32, 0.32, 0.06, M.metal('#9aa3ad'), [0.6, -0.05, 0.12], { p: L[0] });
      [-1.45, 1.45].forEach(function (x) { K.cyl(0.16, 0.16, 0.05, M.black(), [x, -0.75, 0.04], { p: L[0], rx: PI / 2 }); K.torus(0.15, 0.02, M.chrome(), [x, -0.75, 0.07], { p: L[0] }); });
      K.box(W * 0.98, HH * 0.97, 0.03, M.matte('#e9ebee'), null, { p: L[1], r: 0 }); var led = M.glow('#fff6dc', 0.1), halos = [];
      for (i = 0; i < 60; i++) { var lx = -1.65 + (i % 10) * 0.367, ly = -0.84 + Math.floor(i / 10) * 0.336; K.cyl(0.06, 0.07, 0.03, led, [lx, ly, 0.03], { p: L[1], rx: PI / 2, seg: 14, cast: false }); if (i % 2 === (Math.floor(i / 10) % 2)) halos.push(K.glow([lx, ly, 0.06], '#ffffff', 0.55, { p: L[1] })); }
      var dif = M.glow('#ffffff', 0); dif.transparent = true; dif.opacity = 0.75; dif.color.set('#cfd6de'); K.box(W * 0.98, HH * 0.97, 0.025, dif, null, { p: L[2], r: 0 });
      var pic = function (x, w, h, S) { tvPic(x, w, h, S.t, S.step === 3 ? 2 : Math.floor(S.t / 5)); x.fillStyle = 'rgba(0,0,0,' + (S.on ? 1 - Math.pow(S.v / 100, 0.6) * S.k : 1) + ')'; x.fillRect(0, 0, w, h); };
      K.screen(W * 0.965, HH * 0.94, pic, [0, 0, 0.02], { p: L[3] });
      K.box(W + 0.02, 0.05, 0.1, M.black(), [0, HH / 2, 0], { p: L[4] }); K.box(W + 0.02, 0.09, 0.1, M.black(), [0, -HH / 2 + 0.02, 0], { p: L[4] }); [-1, 1].forEach(function (s) { K.box(0.05, HH, 0.1, M.black(), [s * W / 2, 0, 0], { p: L[4] }); });
      K.box(W, HH, 0.012, M.glass('#dfe9f5', 0.07), [0, 0, 0.035], { p: L[4], r: 0 }); var pl = K.led([0, -HH / 2 + 0.02, 0.06], '#ff3b30', 0.018, { p: L[4] }); K.on(function (S) { pl.set(!S.on); });
      K.flow([[0, -0.9, 0.1], [-0.65, -0.55, 0.1], [-0.65, 0, 0.1], [0.4, 0.2, 0.1], [0.75, 0, 0.12]], { p: L[0], size: 0.16, when: function (S) { return S.on && S.xray; } });
      K.particles(70, '#ffe9a0', 0.12, function (i, v, S) { if (e < 0.4 || !S.on || S.step < 2 || rnd(i + 5) > S.v / 100) return false; var u = frac(S.t * 0.5 + rnd(i)); v.set((rnd(i + 1) - 0.5) * 3.4, cy + (rnd(i + 2) - 0.5) * 1.9, lerp(L[1].position.z, L[3].position.z, u)); }, { tex: 'spark' });
      /* magnifier with pixels */
      var mag = K.group([1.0, 1.35, 0.95]);
      K.screen(1.24, 1.24, function (x, w, h, S) {
        x.fillStyle = '#05070b'; x.fillRect(0, 0, w, h); var n = 4, c = w / n, b = S.k * Math.pow(S.v / 100, 0.6);
        for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { var t = S.t * 0.7 + i * 0.7 + j * 1.1, q = [0.5 + 0.5 * Math.sin(t), 0.5 + 0.5 * Math.sin(t * 0.8 + 2), 0.55 + 0.45 * Math.sin(t * 1.2 + 4)]; for (var k = 0; k < 3; k++) { var o = q[k] * b; x.fillStyle = ['#3a0d10', '#0b2e14', '#0c1a40'][k]; x.fillRect(i * c + 7 + k * (c - 10) / 3, j * c + 8, (c - 10) / 3 - 6, c - 16); x.globalAlpha = o; x.fillStyle = ['#ff3b3b', '#35e35b', '#3f7bff'][k]; x.fillRect(i * c + 7 + k * (c - 10) / 3, j * c + 8, (c - 10) / 3 - 6, c - 16); x.globalAlpha = 1; } }
      }, null, { p: mag }).geometry = new T.CircleGeometry(0.62, 48);
      K.torus(0.64, 0.05, M.chrome(), null, { p: mag }); K.rod([0.46, -0.46, 0], [0.86, -0.86, 0], 0.075, M.wood('#7c4a28'), { p: mag }); K.cyl(0.64, 0.64, 0.02, M.glass('#ffffff', 0.08), [0, 0, 0.04], { p: mag, rx: PI / 2 });
      var glowm = K.glow([0, cy, 0.35], '#bcd8ff', 5.2);
      K.mains([-1.55, 1.25, -2.94], [[-1.6, 0.95, -2.5], [-1.3, 0.92, -1.6], [-0.7, 0.93, -0.95], [-0.6, 1.2, -0.5]]);
      var e = 0;
      K.on(function () {
        var tgt = S.step === 1 || S.step === 2 ? 1 : 0; e += (tgt - e) * (S.force ? 1 : Math.min(1, S.dt * 2.2));
        for (var i = 0; i < 5; i++) L[i].position.z = -0.3 + i * 0.05 + e * i * 0.56;
        bds.visible = e > 0.05; var b = S.k * S.v / 100; led.emissiveIntensity = 0.1 + b * 1.6; halos.forEach(function (h) { h.material.opacity = e * b * 0.8; }); dif.emissiveIntensity = b * 0.75; glowm.material.opacity = e < 0.05 && S.step > 3 ? b * 0.12 : 0; mag.visible = S.step === 3;
      });
      K.label('主板|Main board', [0.9, 2.2, -0.2], { from: 1, to: 1 }); K.label('电源板|Power board', [-0.75, 1.6, -0.2], { from: 1, to: 1 });
      K.label('LED 背光|LED backlight', L[1], { from: 2, to: 2 }); K.label('扩散板|Diffuser', [1.2, 2.9, 1.0], { from: 2, to: 2 }); K.label('液晶板|LCD panel', [1.4, 3.0, 1.8], { from: 1, to: 2 }); K.label('像素|Pixels', [1.0, 2.1, 0.95], { from: 3, to: 3 });
    }
  });

  /* ================= remote ================= */
  H.item({
    id: 'remote', room: 'media', e: '🎛️', n: '遥控器|Remote control',
    what: '按一下，就用看不见的红外光告诉电视要做什么。|Press a button and it tells the TV what to do with invisible infrared light.',
    how: '每个按键下面有一小块导电橡胶。按下去，它把电路板上断开的两条线接通。芯片认出是哪个键，就让前端的红外 LED 按一套暗号快速闪烁：长、短代表 1 和 0。电视上的接收眼看到暗号，查出意思，就换台或调音量。|Under each button is a small conducting rubber pad. Pressing it joins two broken tracks on the circuit board. A chip works out which key it was and makes the infrared LED at the front blink a secret code very fast, with long and short gaps for 1 and 0. The TV’s receiver sees the code, looks up its meaning and changes the channel or the volume.',
    nums: [['红外光波长|Infrared wavelength', '约 940 nm|about 940 nm'], ['闪烁频率|Blinking rate', '约 3.8 万次/秒|about 38,000 a second'], ['可用距离|Range', '约 8–10 m|about 8–10 m'], ['电池可用|Batteries last', '约 1–2 年|about 1–2 years']],
    year: 1956, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '工程师罗伯特·阿德勒（Robert Adler）设计的无线遥控器上市，用小锤敲金属棒发出超声波。红外线遥控在 20 世纪 70–80 年代才普及。|A wireless remote designed by engineer Robert Adler went on sale. Small hammers struck metal rods to make ultrasound. Infrared remotes spread in the 1970s and 80s.',
    facts: ['用手机相机对着遥控器前端再按键，很多手机能看到紫白色的闪光。|Point a phone camera at the front of a remote and press a key: many phones show a purple-white blink.', '红外光像普通光一样会反弹，对着墙按有时也有用。|Infrared bounces like ordinary light, so aiming at a wall sometimes works too.'],
    safety: '长期不用就取出电池，免得漏液。漏出的白色粉末不要用手碰。电池盖要盖紧，小电池不能让幼儿放进嘴里。|Take the batteries out if it will not be used for long, because they can leak. Do not touch the white powder, keep the cover shut, and never let small children put batteries in their mouths.',
    quiz: [
      ['遥控器用什么传消息？|What carries the message?', ['红外光|Infrared light', '风|Wind', '气味|Smell'], 0, '眼睛看不见，但电视看得见。|Your eyes cannot see it, but the TV can.'],
      ['不同按键有什么不同？|How do the keys differ?', ['颜色的味道|Their taste', '闪烁的暗号不同|Each has its own blink code', '电池不同|Different batteries'], 1, '每个键有自己的 1 和 0。|Each key has its own pattern of 1s and 0s.'],
      ['人站在中间挡住，会怎样？|What if someone stands in the way?', ['更快|It works faster', '电视会关机|The TV turns off', '电视可能收不到|The TV may not get the signal'], 2, '红外光穿不过身体。|Infrared cannot pass through a body.']
    ],
    wiki: ['Remote control', '遥控器'], media: 'television remote control',
    ctrl: { n: '按哪个台|Channel key', min: 1, max: 4, step: 1, val: 3, names: ['1 海滩|1 Beach', '2 足球|2 Football', '3 海底|3 Undersea', '4 太空|4 Space'] },
    out: function (v) { return [['暗号|Code', ['0001', '0010', '0011', '0100'][v - 1]], ['电视台|Channel', ['1 海滩|1 Beach', '2 足球|2 Football', '3 海底|3 Undersea', '4 太空|4 Space'][v - 1]], ['需时|Time taken', '约 0.1 秒|about 0.1 s']]; },
    chain: ['电池|Battery', '按键接通|Key contact', '红外暗号|Infrared code', '电视换台|TV changes'],
    view: { cam: [1.9, 4.2, 7.0], at: [0, 1.65, -0.5] },
    steps: [
      { c: '遥控器装着两颗小电池，前端对着电视。|The remote holds two small batteries and its front end points at the TV.', chain: 0 },
      { c: '手指按下按键，橡胶垫压到电路板，把断开的线路接通。|A finger presses a key. The rubber pad touches the circuit board and closes the gap.', chain: 1, xray: true, cam: [1.4, 3.8, 3.6], at: [-0.4, 1.05, 0.4] },
      { c: '芯片认出按键，让前端的红外 LED 快速闪出暗号。|The chip recognises the key and makes the infrared LED at the front blink its code.', chain: 2, xray: true, cam: [1.7, 3.9, 3.2], at: [-0.3, 1.5, -0.4] },
      { c: '看不见的红外光一闪一闪飞向电视的接收眼（紫色是画出来给你看的）。|Invisible infrared flashes fly to the TV’s receiver (drawn in purple so you can see them).', chain: 2, cam: [3.2, 3.9, 6.0], at: [0.1, 1.7, -0.8] },
      { c: '电视读懂暗号，马上换台。动滑块试试别的台！|The TV reads the code and changes channel at once. Move the slider to try another!', chain: 3 }
    ],
    sound: 'click',
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#c79a68', paint: '#e6e2f0' });
      var code = [[0, 0, 0, 1], [0, 0, 1, 0], [0, 0, 1, 1], [0, 1, 0, 0]], cur = 1, press = 0;
      /* TV at the back */
      var tv = K.group([0.55, 2.55, -2.3]); K.box(2.75, 1.66, 0.14, M.black(), null, { p: tv }); K.box(0.9, 0.05, 0.6, M.black(), [0, -1.35 - 0.0, 0.1], { p: tv }); K.box(0.3, 0.6, 0.08, M.black(), [0, -1.05, -0.02], { p: tv });
      K.box(3.2, 1.14, 1.0, M.wood('#8c6239'), [0.55, 0.57, -2.3]);
      K.screen(2.6, 1.46, function (x, w, h, S) { tvPic(x, w, h, S.t, cur - 1); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(w - 95, 12, 80, 74); x.fillStyle = '#7dfc9b'; x.font = '700 64px system-ui'; x.textAlign = 'center'; x.fillText(cur, w - 55, 72); }, [0, 0.03, 0.075], { p: tv });
      var eye = K.ball(0.055, M.glow('#7a1220', 0.4), [0, -0.77, 0.08], { p: tv }), eg = K.glow([0, -0.77, 0.12], '#c56bff', 0.9, { p: tv });
      /* the remote, tilted on a stand */
      var rm = K.group([-0.45, 1.12, 0.75]); rm.rotation.set(-0.95, -0.12, 0);
      var Wd = 1.0, Ln = 2.9;
      K.box(Wd, Ln, 0.24, M.black(), [0, 0, 0], { p: rm, r: 0.11, shell: true }); K.box(Wd * 0.9, Ln * 0.95, 0.02, M.gloss('#343b48'), [0, 0, 0.12], { p: rm, r: 0.009, shell: true });
      K.extrude([[-0.55, 0], [0.55, 0], [0.38, 0.75], [-0.38, 0.75]], 0.1, M.wood('#a87848'), [-0.45, 0.02, 0.35], { rx: -0.2 }); K.box(1.2, 0.09, 1.0, M.wood('#a87848'), [-0.45, 0.045, 0.7]);
      var keys = {}, kx = [-0.28, 0, 0.28];
      function key(nm, x, y, c, r, shape) { var g = K.group([x, y, 0.15], { p: rm }); (shape === 'box' ? K.box(r * 2.2, r * 1.3, 0.07, M.rubber(c), null, { p: g, r: 0.03 }) : K.cyl(r, r * 1.05, 0.07, M.rubber(c), null, { p: g, rx: PI / 2 })); if (nm) K.text(nm, r * 1.5, r * 1.1, [0, 0, 0.042], { p: g, color: '#ffffff' }); K.cyl(r * 0.5, r * 0.5, 0.03, M.matte('#111'), [0, 0, -0.06], { p: g, rx: PI / 2 }); return g; }
      key('⏻', -0.28, 1.2, '#e0383e', 0.1); key('', 0.28, 1.2, '#5a6475', 0.1);
      for (var i = 1; i <= 9; i++) keys[i] = key('' + i, kx[(i - 1) % 3], 0.88 - Math.floor((i - 1) / 3) * 0.27, '#6b7688', 0.105);
      K.torus(0.29, 0.065, M.rubber('#6b7688'), [0, -0.28, 0.14], { p: rm }); key('OK', 0, -0.28, '#3f8fe0', 0.13); [[-0.3, '+'], [0.3, '▲']].forEach(function (q) { key(q[1], q[0], -0.8, '#6b7688', 0.1); key(q[1] === '+' ? '−' : '▼', q[0], -1.08, '#6b7688', 0.1); }); ['#e0383e', '#3cb55a', '#f0c23b'].forEach(function (c, i) { key('', kx[i], -1.3, c, 0.055, 'box'); });
      /* inside */
      var pg = K.group([0, 0.1, -0.02], { p: rm, rx: PI / 2 }); K.pcb(0.86, 2.6, null, { p: pg });
      for (i = 1; i <= 9; i++) K.torus(0.06, 0.012, M.brass(), [kx[(i - 1) % 3], 0.88 - Math.floor((i - 1) / 3) * 0.27, 0.01], { p: rm });
      var bt = K.group([0, -0.72, -0.17], { p: rm, rz: PI / 2 }); [-0.17, 0.17].forEach(function (y) { K.battery([0, y, 0], 1.0, { p: bt }).scale.set(1, 0.8, 0.8); });
      var im = M.glow('#b04dff', 0.1); var led = K.group([0, 1.47, 0], { p: rm }); K.cyl(0.09, 0.09, 0.14, im, null, { p: led }); K.dome(0.09, im, [0, 0.07, 0], { p: led }); [-0.04, 0.04].forEach(function (x) { K.rod([x, -0.07, 0], [x, -0.26, 0], 0.012, M.chrome(), { p: led }); }); var lg = K.glow([0, 0.12, 0], '#c56bff', 1.0, { p: led });
      K.flow([[0.17, -0.25, -0.1], [0.36, 0, 0.02], [0.3, 0.6, 0.02], [0, 0.6, 0.02], [0, 1.4, 0.0]], { p: rm, size: 0.13, when: function (S) { return S.on && S.xray; } });
      /* finger */
      var fin = K.group([0, 0, 0], { p: rm }), sk = M.matte(SKIN); K.tube([[0, 0, 0.13], [0.28, -0.16, 0.42], [0.72, -0.42, 0.5]], 0.115, sk, { p: fin, shell: true }); K.ball(0.115, sk, [0, 0, 0.13], { p: fin, shell: true }); K.ball(0.36, sk, [1.0, -0.62, 0.36], { p: fin, s: [1.15, 0.95, 0.6], shell: true }); [0, 1, 2].forEach(function (i) { K.tube([[0.8, -0.62 - i * 0.17, 0.42], [0.55, -0.62 - i * 0.18, 0.5], [0.52, -0.62 - i * 0.18, 0.3]], 0.1, sk, { p: fin, shell: true }); K.ball(0.1, sk, [0.52, -0.62 - i * 0.18, 0.3], { p: fin, shell: true }); }); K.rod([1.15, -0.7, 0.36], [2.3, -1.6, 0.6], 0.22, sk, { p: fin, shell: true }); K.ball(0.06, M.matte('#f9ddcb'), [0.03, 0.02, 0.215], { p: fin, s: [1.2, 0.9, 0.5], shell: true });
      /* infrared pulses: groups of beads that follow the code */
      var A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), on = 0;
      K.particles(168, '#a83cff', 0.17, function (i, v, S) {
        if (!S.on || S.step < 2 || !on) return false; var s = Math.floor(i / 21) , bit = s % 4, k = i % 21, c = code[S.v - 1][bit], len = c ? 0.095 : 0.04; var u = frac(s / 8 - S.t * -0.45 + (k % 3) * len / 3); if (u < 0.02) return false;
        var sp = 0.05 + u * 0.35, a = Math.floor(k / 3) * 0.9; v.copy(A).lerp(B, u); v.x += Math.cos(a) * sp * (k > 2 ? 1 : 0); v.y += Math.sin(a) * sp * (k > 2 ? 1 : 0);
      }, { tex: 'soft', o: 0.85 });
      /* code card */
      var card = K.group([1.25, 0.42, 0.55], { rx: -0.35, ry: -0.2 }); K.box(1.35, 0.78, 0.05, M.white(), null, { p: card });
      K.screen(1.25, 0.68, function (x, w, h, S) { x.fillStyle = '#1b1430'; x.fillRect(0, 0, w, h); var c = code[S.v - 1], u = frac(S.t * 0.9); x.strokeStyle = '#c98bff'; x.lineWidth = 9; x.beginPath(); var p = 30, y0 = h * 0.72, y1 = h * 0.42; x.moveTo(p, y0); for (var i = 0; i < 4; i++) { var l = c[i] ? 72 : 30; x.lineTo(p, y1); x.lineTo(p + l, y1); x.lineTo(p + l, y0); x.lineTo(p + 113, y0); p += 113; } x.stroke(); x.fillStyle = '#fff'; x.font = '700 80px system-ui'; x.textAlign = 'center'; for (i = 0; i < 4; i++) { x.fillStyle = S.on && Math.floor(u * 4) === i ? '#ffd23b' : '#fff'; x.fillText(c[i], 72 + i * 113, h * 0.34); } }, [0, 0, 0.03], { p: card });
      K.on(function () {
        press = S.on ? (frac(S.t * 0.45) < 0.55 || S.step < 3 ? 1 : 0.2) : 0; on = S.on; if (S.step >= 4) cur = S.v; else if (S.step < 3) cur = S.v === 1 ? 2 : 1;
        for (var i = 1; i <= 9; i++) keys[i].position.z += ((i === S.v ? 0.15 - 0.045 * press : 0.15) - keys[i].position.z) * 0.5;
        var kp = keys[S.v].position; fin.position.set(kp.x, kp.y, kp.z - 0.02 + (S.on ? (1 - press) * 0.1 : 0.5));
        led.getWorldPosition(A); eye.getWorldPosition(B); var bit = code[S.v - 1][Math.floor(frac(S.t * 0.9) * 4)], f = S.on && S.step >= 2 && frac(S.t * 3.6) < (bit ? 0.75 : 0.35) ? 1 : 0; im.emissiveIntensity = 0.1 + f * 1.6; lg.material.opacity = f * 0.9; eg.material.opacity = S.step >= 3 ? f * 0.9 : 0;
      });
      K.label('电池|Batteries', bt, { xray: true }); K.label('电路板|Circuit board', [-0.9, 1.3, 0.4], { xray: true }); K.label('红外 LED|Infrared LED', led, { from: 2, to: 3 }); K.label('接收眼|Receiver', eye, { from: 3 }); K.label('暗号|Code', [1.25, 0.95, 0.5], { from: 2 });
    }
  });

  /* ================= speaker ================= */
  H.item({
    id: 'speaker', room: 'media', e: '🔊', n: '音箱|Loudspeaker',
    what: '把电的“波浪”变成纸盆的抖动，再变成我们听见的声音。|It turns electrical waves into the shaking of a paper cone, and so into sound you hear.',
    how: '放大器送来不断变方向的电流，流进粘在纸盆后面的音圈。音圈套在强磁铁的缝里，电流一正一反，音圈就被推出去、拉回来，带着纸盆前后动。纸盆推挤空气，形成一密一疏的声波。大喇叭负责低音，小喇叭负责高音，分频器把声音分给它们。|An amplifier sends a current that keeps changing direction into the voice coil glued behind the cone. The coil sits in the gap of a strong magnet. As the current swaps direction the coil is pushed out and pulled back, taking the cone with it. The cone squeezes and stretches the air into sound waves. The big driver plays low notes, the small one high notes, and a crossover circuit shares the music between them.',
    nums: [['听得到的范围|Hearing range', '约 20–20 000 Hz|about 20–20,000 Hz'], ['声音速度|Speed of sound', '约 340 m/s|about 340 m/s'], ['家用响度|Home listening', '约 60–80 dB|about 60–80 dB']],
    year: 1925, place: ['美国斯克内克塔迪|Schenectady, USA', 42.81, -73.94],
    hist: '切斯特·赖斯（Chester Rice）和爱德华·凯洛格（Edward Kellogg）发表了现代动圈式喇叭的设计，今天的喇叭大多仍是这个原理。|Chester Rice and Edward Kellogg published the design of the modern moving-coil loudspeaker. Most speakers still work this way.',
    facts: ['喇叭反过来就是麦克风：声音推动线圈，线圈产生电。|Run backwards, a speaker is a microphone: sound moves the coil and the coil makes current.', '低音的纸盆动得慢而大，高音的动得快而小。|For low notes the cone moves slowly and far; for high notes, fast and just a little.'],
    safety: '音量太大、听太久会永久伤害听力；说话要用喊的才听见，就是太响了。不要用手指压纸盆。|Loud sound for a long time damages hearing for good. If you must shout to be heard, it is too loud. Do not press the cones with your fingers.',
    quiz: [
      ['什么在前后推动空气？|What pushes the air to and fro?', ['纸盆|The cone', '木箱|The wooden box', '电线|The wire'], 0, '纸盆动，空气就跟着一密一疏。|As the cone moves, the air is squeezed and stretched.'],
      ['音圈为什么会动？|Why does the voice coil move?', ['有风|Wind', '电流和磁铁互相作用|Its current reacts with the magnet', '重力|Gravity'], 1, '电流变方向，推力也变方向。|When the current reverses, so does the push.'],
      ['大喇叭主要负责什么？|What does the big driver mainly play?', ['高音|High notes', '灯光|Light', '低音|Low notes'], 2, '大纸盆能推动很多空气。|A big cone can move a lot of air.']
    ],
    wiki: ['Loudspeaker', '扬声器'], media: 'loudspeaker',
    ctrl: { n: '音量|Volume', min: 0, max: 10, step: 1, val: 5 },
    out: function (v) { return [['响度|Loudness', v ? '约 ' + (45 + v * 5) + ' dB|about ' + (45 + v * 5) + ' dB' : '0'], ['纸盆移动|Cone moves', v ? (v * 0.4).toFixed(1) + ' mm' : '0 mm'], ['听多久安全|Safe to listen', v < 7 ? '很久|for long' : v < 9 ? '几小时|a few hours' : '请调小声|please turn down']]; },
    chain: ['电信号|Electric signal', '磁力推拉|Magnetic push-pull', '纸盆振动|Cone vibration', '声波|Sound waves'],
    view: { cam: [3.6, 2.9, 7.0], at: [0.1, 1.55, 0.3] },
    steps: [
      { c: '电和音乐信号从后面的线进入音箱。|Power and the music signal enter the box through the cables at the back.', chain: 0 },
      { c: '分频器把信号分开：低音给大喇叭，高音给小喇叭。|The crossover splits the signal: low notes to the big driver, high notes to the small one.', chain: 0, xray: true, cam: [5.2, 3.0, 3.6], at: [-0.1, 1.4, 0] },
      { c: '电流进入音圈，一正一反。磁铁把音圈推出去，又拉回来。|Current runs through the voice coil, first one way, then the other. The magnet pushes it out and pulls it back.', chain: 1, xray: true, cam: [4.2, 1.9, 2.0], at: [0.05, 1.1, 0.35] },
      { c: '音圈带着纸盆前后振动，动作很快，这里放慢给你看。|The coil shakes the cone back and forth. It is really very fast: here it is slowed down.', chain: 2, xray: true, cam: [4.0, 2.2, 4.0], at: [0.1, 1.2, 0.6] },
      { c: '纸盆推挤空气，一密一疏的声波传到你的耳朵。|The cone squeezes the air, and waves of bunched and spread-out air travel to your ears.', chain: 3, cam: [4.6, 2.7, 6.0], at: [0.2, 1.45, 0.9] }
    ],
    sound: 'music',
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#a9794c', paint: '#e9e4da' });
      var g = K.group([-0.25, 0, -0.2]);
      K.box(2.0, 3.15, 1.5, M.wood('#8a5a34'), [0, 1.66, -0.1], { p: g, r: 0.07, shell: true }); K.box(1.86, 3.0, 0.05, M.black(), [0, 1.66, 0.66], { p: g, r: 0.02, shell: true });
      [[-0.75, -0.6], [0.75, -0.6], [-0.75, 0.45], [0.75, 0.45]].forEach(function (q) { K.cyl(0.09, 0.07, 0.1, M.rubber(), [q[0], 0.05, q[1]], { p: g }); });
      function driver(y, R, depth, col) {
        var d = K.group([0, y, 0.68], { p: g }), mv = K.group(null, { p: d });
        K.torus(R * 1.06, R * 0.07, M.metal('#aab2bd'), [0, 0, 0.02], { p: d }); for (var i = 0; i < 6; i++) { var a = i * 1.047; K.cyl(0.03, 0.03, 0.03, M.chrome(), [Math.cos(a) * R * 1.06, Math.sin(a) * R * 1.06, 0.07], { p: d, rx: PI / 2, seg: 6 }); K.rod([Math.cos(a) * R * 1.0, Math.sin(a) * R * 1.0, -0.02], [Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, -depth], R * 0.05, M.iron(), { p: d }); }
        K.torus(R * 0.9, R * 0.1, M.rubber('#22252b'), [0, 0, 0.01], { p: d });
        var cone = K.lathe([[R * 0.26, -depth * 0.62], [R * 0.45, -depth * 0.4], [R * 0.86, 0]], M.matte(col), null, { p: mv, rx: PI / 2 });
        K.ball(R * 0.29, M.gloss('#2a2f38'), [0, 0, -depth * 0.55], { p: mv, s: [1, 1, 0.6] });
        K.cyl(R * 0.255, R * 0.255, depth * 0.55, M.matte('#e8dcc0'), [0, 0, -depth * 0.85], { p: mv, rx: PI / 2, open: true });
        var cm = M.copper({ own: true }); K.coil([0, 0, -depth * 1.03], R * 0.275, depth * 0.26, 9, R * 0.018, cm, { p: mv, axis: 'z' });
        K.lathe([[R * 0.26, 0], [R * 0.34, 0.02], [R * 0.4, -0.02], [R * 0.47, 0.02], [R * 0.53, 0]], M.matte('#e0b64a'), [0, 0, -depth * 0.76], { p: d, rx: PI / 2 });
        /* magnet: ring behind + pole through the coil */
        K.lathe([[R * 0.32, 0], [R * 0.62, 0], [R * 0.62, depth * 0.12], [R * 0.32, depth * 0.12]], M.metal('#c9ced6'), [0, 0, -depth * 1.1], { p: d, rx: PI / 2 });
        K.lathe([[R * 0.34, 0], [R * 0.6, 0], [R * 0.6, depth * 0.3], [R * 0.34, depth * 0.3]], M.plastic('#d8433f'), [0, 0, -depth * 1.4], { p: d, rx: PI / 2, arc: PI * 1.25, start: PI * 0.6 });
        K.cyl(R * 0.62, R * 0.62, depth * 0.12, M.metal('#c9ced6'), [0, 0, -depth * 1.47], { p: d, rx: PI / 2 }); K.cyl(R * 0.21, R * 0.21, depth * 0.55, M.plastic('#3b72d9'), [0, 0, -depth * 1.18], { p: d, rx: PI / 2 });
        return { g: d, mv: mv, cm: cm };
      }
      var wo = driver(1.12, 0.66, 0.6, '#4c5563'), tw = driver(2.48, 0.32, 0.32, '#e4d6b4');
      K.cyl(0.13, 0.13, 0.05, M.matte('#050608'), [0.68, 1.95, 0.68], { p: g, rx: PI / 2 }); K.torus(0.14, 0.025, M.metal(), [0.68, 1.95, 0.7], { p: g });
      K.torus(0.05, 0.012, M.chrome(), [-0.72, 1.95, 0.7], { p: g }); K.led([-0.72, 1.95, 0.7], '#37d67a', 0.03, { p: g }).set(true);
      /* crossover board: coils and capacitors */
      var xo = K.group([0.1, 0.24, -0.35], { p: g }); K.pcb(1.3, 0.7, null, { p: xo }); K.coil([-0.4, 0.17, 0.12], 0.15, 0.2, 7, 0.022, M.copper(), { p: xo }); K.coil([0.42, 0.13, -0.15], 0.1, 0.14, 7, 0.018, M.copper(), { p: xo }); K.cyl(0.08, 0.08, 0.32, M.gloss('#e0a02c'), [0.1, 0.12, 0.22], { p: xo, rz: PI / 2 });
      function alt(col) { return { p: g, size: 0.15, color: col, when: live }; }
      var f1 = [[0.3, 0.3, -0.35], [0.75, 0.5, -0.3], [0.7, 1.1, -0.2], [0.2, 1.12, 0.02]], f2 = [[-0.3, 0.3, -0.3], [-0.75, 0.7, -0.3], [-0.72, 2.3, -0.1], [-0.12, 2.48, 0.32]];
      K.tube(f1, 0.022, M.rubber('#c33'), { p: g }); K.tube(f2, 0.022, M.rubber('#26c'), { p: g }); K.flow(f1, alt('#ff9d00')); K.flow(f2, alt('#37b6ff'));
      K.mains([1.45, 0.85, -2.94], [[1.4, 0.2, -2.7], [0.9, 0.05, -1.9], [0.2, 0.06, -1.4], [-0.2, 0.3, -1.05]]);
      /* air: dots pushed into bunches */
      var ph = 0, amp = 0;
      K.particles(480, '#1f6fd0', 0.11, function (i, v, S) {
        if (amp < 0.01 || S.step < 3) return false; var z0 = 0.62 + (Math.floor(i / 24) / 20) * 2.6, a = (i % 24) / 24 * 6.283 + Math.floor(i / 24) * 0.7, r = Math.sqrt(rnd(i)) * (0.55 + (z0 - 0.6) * 0.32); if ((z0 - 0.6) / 2.6 > 0.35 + amp) return false;
        v.set(-0.25 + Math.cos(a) * r, 1.15 + Math.sin(a) * r, z0 + Math.sin((z0 - 0.62) * 7 - ph) * 0.17 * Math.min(1, amp * 1.5));
      }, { o: 0.9 });
      K.waves([-0.25, 1.12, 0.6], { axis: 'z', r0: 0.5, r1: 1.7, move: [0, 0, 2.6], n: 5, speed: 0.55, color: '#8b5cf6', when: function (S) { return live(S) && S.step >= 3; } });
      K.waves([-0.25, 2.48, 0.6], { axis: 'z', r0: 0.2, r1: 0.75, move: [0, 0.2, 1.7], n: 5, speed: 0.9, color: '#e8508a', when: function (S) { return live(S) && S.step >= 3; } });
      K.on(function () {
        amp = S.k * S.v / 10; ph += S.dt * 7; var s = Math.sin(ph), h = Math.sin(ph * 2.7); wo.mv.position.z = s * 0.11 * amp; tw.mv.position.z = h * 0.03 * amp;
        [[wo.cm, s], [tw.cm, h]].forEach(function (q) { q[0].emissive.set(q[1] > 0 ? '#ff7a18' : '#2f7bff'); q[0].emissiveIntensity = Math.abs(q[1]) * Math.min(1, amp * 2) * 0.9; });
      });
      K.label('磁铁|Magnet', [0.3, 1.6, -0.1], { xray: true, from: 1 }); K.label('音圈|Voice coil', [0.0, 1.25, -0.02], { xray: true, from: 2 }); K.label('纸盆|Cone', [0.35, 0.7, 0.6], { from: 2 }); K.label('分频器|Crossover', xo, { xray: true, to: 1 }); K.label('低音喇叭|Woofer', [-0.25, 0.7, 0.6], { to: 1 }); K.label('高音喇叭|Tweeter', [-0.25, 2.85, 0.6], { to: 1 });
    }
  });

  /* ================= earbuds ================= */
  H.item({
    id: 'earbuds', room: 'media', e: '🎧', n: '无线耳机|Wireless earbuds',
    what: '不用线，用无线电从手机接收音乐，在耳朵里播放。|They receive music from a phone by radio, with no wires, and play it in your ears.',
    how: '手机把音乐变成 1 和 0，用蓝牙无线电发出去。耳机里的天线收到后，芯片把它变回声音信号，推动小小的发声单元。降噪时，外面的麦克风先听到噪音，芯片立刻做出一个“上下相反”的声波，两个波碰在一起互相抵消，噪音就变小。|The phone turns music into 1s and 0s and sends them by Bluetooth radio. The bud’s antenna picks them up and a chip turns them back into a signal for a tiny driver. For noise cancelling, a microphone outside hears the noise first and the chip instantly makes an upside-down copy of the wave. When the two meet they cancel and the noise shrinks.',
    nums: [['无线电频率|Radio frequency', '2.4 GHz'], ['一只重量|One bud weighs', '约 4–6 g|about 4–6 g'], ['充一次可听|One charge', '约 5–8 小时|about 5–8 hours'], ['电池|Battery', '约 50 mAh|about 50 mAh']],
    year: 1994, place: ['瑞典隆德|Lund, Sweden', 55.7, 13.19],
    hist: '隆德的工程师开始研究短距离无线连接，后来发展成“蓝牙”。完全没有线的耳机大约在 2015 年前后才流行。|Engineers in Lund began work on a short-range radio link that grew into Bluetooth. Fully wire-free earbuds became popular around 2015.',
    facts: ['降噪最擅长飞机、冷气那种持续的低沉声，说话声比较难消掉。|Noise cancelling is best at steady low sounds such as planes and air-cons. Voices are harder.', '充电盒里有更大的电池，可以帮耳机再充几次。|The case holds a bigger battery that can recharge the buds several times.'],
    safety: '音量不要超过六成，每次不要听太久。走路、骑车过马路时不要开降噪。耳机里有锂电池，不要压扁、不要弄湿充电，也别让幼儿放进嘴里。|Keep the volume under about 60% and take breaks. Never use noise cancelling near traffic. Buds hold lithium cells: do not crush them or charge them wet, and keep them out of small children’s mouths.',
    quiz: [
      ['音乐怎样从手机到耳机？|How does music reach the buds?', ['用无线电|By radio', '用细线|By a thin wire', '用水|By water'], 0, '蓝牙就是一种短距离无线电。|Bluetooth is a short-range radio.'],
      ['降噪靠什么？|How does noise cancelling work?', ['塞棉花|Cotton wool', '做出相反的声波|Making an opposite wave', '把声音冻住|Freezing the sound'], 1, '波峰碰到波谷，就互相抵消。|A peak meeting a dip cancels out.'],
      ['什么时候不应该开降噪？|When should it be off?', ['坐飞机|On a plane', '在家看书|Reading at home', '过马路|Crossing the road'], 2, '要听得到车声才安全。|You need to hear the traffic.']
    ],
    wiki: ['Headphones', '耳机'], media: 'wireless earbuds charging case',
    ctrl: { n: '降噪强度|Noise cancelling', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '弱|Low', '中|Medium', '强|High', '最强|Max'] },
    out: function (v) { return [['耳朵里的噪音|Noise in the ear', ['没变|unchanged', '少一点|a bit less', '少一半|about half', '很小|small', '几乎没有|almost gone'][v]], ['噪音减少|Reduced by', ['0', '约 10', '约 20', '约 28', '约 35'][v] + ' dB|' + ['0', 'about 10', 'about 20', 'about 28', 'about 35'][v] + ' dB'], ['电池可用|Battery lasts', ['8', '7', '6.5', '6', '5.5'][v] + ' 小时|' + ['8', '7', '6.5', '6', '5.5'][v] + ' h']]; },
    chain: ['电池|Battery', '无线电|Radio', '芯片|Chip', '声音|Sound'],
    view: { cam: [0.9, 3.0, 7.4], at: [0, 1.7, 0] },
    steps: [
      { c: '充电盒给耳机充好电。拿出来的耳机放大给你看。|The case has charged the buds. One is taken out and drawn very large.', chain: 0 },
      { c: '手机用无线电把音乐发出来，耳机里的天线收到。|The phone sends the music by radio and the antenna inside the bud picks it up.', chain: 1, xray: true, cam: [1.2, 2.6, 5.2], at: [0.3, 1.45, 0] },
      { c: '芯片把数字变成电流，小小的线圈推动振膜，发出声音。|The chip turns the numbers into current, and a tiny coil moves a thin membrane to make sound.', chain: 2, xray: true, cam: [1.4, 2.4, 3.6], at: [-0.15, 1.6, 0] },
      { c: '外面的麦克风听到噪音（红），芯片做出相反的声波（蓝）。|The microphone hears outside noise (red) and the chip makes the opposite wave (blue).', chain: 2, xray: true, cam: [0.1, 2.9, 6.0], at: [-0.1, 1.95, -0.2] },
      { c: '红波加蓝波几乎变平（绿），噪音小了，音乐更清楚。拉动滑块看看。|Red plus blue comes out almost flat (green). The noise shrinks and the music is clear. Try the slider.', chain: 3 }
    ],
    sound: 'music', loud: function (S) { return S.step >= 2 ? 0.5 * S.k : 0; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#d7b48a', paint: '#dbe7ea' });
      var wh = M.gloss('#f7f8fa'), gr = M.rubber('#4a5160');
      function bud(p, full) {
        K.lathe([[0, -0.36], [0.26, -0.33], [0.43, -0.16], [0.46, 0.04], [0.38, 0.24], [0.26, 0.36], [0.22, 0.42]], wh, null, { p: p, rz: -PI / 2, shell: full });
        K.lathe([[0.2, 0.38], [0.21, 0.5], [0.33, 0.54], [0.36, 0.66], [0.27, 0.84], [0.14, 0.9], [0.13, 0.86]], M.rubber('#8f9bb0'), null, { p: p, rz: -PI / 2, shell: full });
        K.lathe([[0, -1.32], [0.12, -1.3], [0.16, -1.2], [0.16, -0.3], [0.17, 0.02], [0.1, 0.14]], wh, [-0.2, 0, 0.0], { p: p, shell: full });
        K.torus(0.15, 0.012, M.chrome(), [-0.2, -1.22, 0], { p: p, rx: PI / 2, shell: full }); K.box(0.14, 0.05, 0.02, gr, [-0.2, -0.45, 0.155], { p: p, shell: full }); K.box(0.02, 0.2, 0.09, M.matte('#22262e'), [-0.34, 0.15, 0.1], { p: p, shell: full });
      }
      var b = K.group([-0.35, 2.05, 0.1], { ry: -0.35 }); bud(b, true); b.scale.setScalar(1.15);
      K.cyl(0.42, 0.46, 0.06, M.glass('#cfe8f5', 0.5), [-0.55, 0.03, 0.1]); K.cyl(0.05, 0.05, 0.52, M.glass('#cfe8f5', 0.5), [-0.57, 0.3, 0.02]);
      /* inside: driver, battery, chip, mics, antenna */
      var drv = K.group([0.2, 0, 0], { p: b }); K.cyl(0.24, 0.24, 0.05, M.metal('#c9ced6'), [-0.08, 0, 0], { p: drv, rz: PI / 2 }); K.cyl(0.12, 0.12, 0.09, M.plastic('#d8433f'), [-0.03, 0, 0], { p: drv, rz: PI / 2 });
      var mem = K.group(null, { p: drv }), cm = M.copper({ own: true }); K.coil([0.02, 0, 0], 0.14, 0.05, 5, 0.012, cm, { p: mem, axis: 'x' }); K.lathe([[0, 0.05], [0.13, 0.03], [0.18, 0.06], [0.24, 0.02]], M.glass('#ffd98a', 0.8), [0.04, 0, 0], { p: mem, rz: -PI / 2 });
      var bat = K.group([-0.14, 0.06, 0], { p: b }); K.cyl(0.24, 0.24, 0.14, M.metal('#aeb7c2'), null, { p: bat, rz: PI / 2 }); K.torus(0.24, 0.02, M.gloss('#2f8f5b'), null, { p: bat, ry: PI / 2 }); 
      var pc = K.pcb(0.22, 0.62, [-0.2, -0.62, 0.02], { p: b, rx: PI / 2 }); var chip = K.box(0.14, 0.14, 0.05, M.glow('#33507a', 0.1), [-0.2, -0.55, 0.08], { p: b });
      var mic1 = K.cyl(0.05, 0.05, 0.05, M.brass(), [-0.33, 0.15, 0.1], { p: b, rz: PI / 2 }), mic2 = K.cyl(0.05, 0.05, 0.05, M.brass(), [-0.2, -1.24, 0], { p: b }); K.tube([[-0.28, -1.1, 0], [-0.28, -0.4, 0], [-0.24, -0.3, 0.05], [-0.12, -0.4, 0.05], [-0.12, -1.1, 0]], 0.014, M.copper(), { p: b, sharp: true });
      K.flow([[-0.14, 0, 0.05], [-0.2, -0.3, 0.09], [-0.2, -0.55, 0.12], [0.0, -0.2, 0.1], [0.18, -0.05, 0.05]], { p: b, size: 0.12, n: 8, when: function (S) { return S.on && S.xray; } });
      /* charging case */
      var cs = K.group([-1.15, 0, 1.0], { ry: 0.25 }); K.box(1.25, 0.6, 0.72, wh, [0, 0.32, 0], { p: cs, r: 0.26 }); K.box(1.1, 0.02, 0.56, M.matte('#d8dde5'), [0, 0.615, 0], { p: cs, r: 0.009 }); K.box(1.25, 0.38, 0.7, wh, [0, 0.95, -0.42], { p: cs, r: 0.17, rx: -1.15 }); K.led([0, 0.36, 0.37], '#37d67a', 0.03, { p: cs }).set(true);
      K.cyl(0.14, 0.14, 0.03, M.matte('#1c2028'), [-0.28, 0.625, 0.05], { p: cs }); var sm = K.group([0.28, 0.72, 0.02], { p: cs }); sm.scale.setScalar(0.4); bud(sm, false);
      /* phone */
      var ph = K.group([1.3, 0.98, 0.25], { ry: -0.35, rx: -0.12 }); K.box(0.92, 1.85, 0.1, M.black(), null, { p: ph, r: 0.045 }); K.box(0.5, 0.35, 0.4, M.wood('#a87848'), [0, -0.85, -0.12], { p: ph });
      K.screen(0.84, 1.74, function (x, w, h, S) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b3fb8'); g.addColorStop(1, '#e8608f'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(66, 150, 380, 380); x.fillStyle = '#fff'; x.font = '260px system-ui'; x.textAlign = 'center'; x.fillText('♫', w / 2, 435); for (var i = 0; i < 16; i++) { var a = S.k * (0.3 + 0.7 * Math.abs(Math.sin(S.t * 4 + i * 1.3))) * 130; x.fillRect(66 + i * 24, 740 - a / 2, 14, a + 4); } x.fillRect(66, 850, 380, 8); x.beginPath(); x.arc(66 + 380 * frac(S.t * 0.02 + 0.3), 854, 16, 0, 7); x.fill(); x.font = '110px system-ui'; x.fillText('❚❚', w / 2, 985); }, [0, 0, 0.053], { p: ph });
      K.waves([1.25, 1.95, 0.2], { axis: 'x', r0: 0.08, r1: 0.55, move: [-1.55, -0.25, -0.1], n: 5, speed: 0.6, color: '#2f7bff', when: function (S) { return S.on; } });
      /* noise from the left, music to the right */
      K.waves([-2.2, 2.3, 0.1], { axis: 'x', r0: 0.5, r1: 0.35, move: [1.35, 0, 0], n: 5, speed: 0.6, color: '#f0403c', when: function (S) { return S.on && S.step >= 3; } });
      K.waves([0.72, 2.05, 0.45], { axis: 'x', r0: 0.1, r1: 0.5, move: [0.9, 0, 0.3], n: 4, speed: 0.8, color: '#27b36a', when: function (S) { return S.step >= 2; } });
      /* wave display behind */
      var bd = K.group([-0.1, 3.25, -1.5]); K.box(3.5, 1.3, 0.1, M.white(), null, { p: bd }); K.rod([-1.3, -0.6, -0.1], [-1.3, -3.25, -0.1], 0.04, M.metal(), { p: bd }); K.rod([1.3, -0.6, -0.1], [1.3, -3.25, -0.1], 0.04, M.metal(), { p: bd });
      K.screen(3.36, 1.16, function (x, w, h, S) {
        x.fillStyle = '#101a2c'; x.fillRect(0, 0, w, h); var k = S.step >= 3 ? [0, 0.4, 0.68, 0.87, 0.97][S.v] * S.k : 0, on = S.step >= 3;
        function wave(y, a, col, sg) { x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); for (var i = 0; i <= 90; i++) { var q = i / 90 * w * 0.86 + w * 0.12, t = i * 0.24 - S.t * 4; x[i ? 'lineTo' : 'moveTo'](q, y - sg * a * (Math.sin(t) * 0.7 + Math.sin(t * 2.3) * 0.3) * h * 0.13); } x.stroke(); }
        wave(h * 0.19, 1, '#ff5a55', 1); wave(h * 0.5, k, '#4aa8ff', -1); wave(h * 0.82, 1 - k, '#46e08a', 1); x.font = '700 40px system-ui'; x.fillStyle = '#fff'; x.fillText('+', 14, h * 0.55); x.fillText('=', 14, h * 0.87);
      }, [0, 0, 0.055], { p: bd });
      K.on(function () { var a = S.step >= 2 ? S.k : 0; mem.position.x = Math.sin(S.t * 16) * 0.018 * a; cm.emissive.set('#ff7a18'); cm.emissiveIntensity = Math.abs(Math.sin(S.t * 8)) * a * 0.8; chip.material.emissiveIntensity = 0.1 + S.k * (0.6 + 0.4 * Math.sin(S.t * 9)); });
      K.label('电池|Battery', bat, { xray: true, to: 2 }); K.label('芯片|Chip', chip, { xray: true }); K.label('发声单元|Driver', [0.1, 2.5, 0.2], { xray: true, from: 2 }); K.label('天线|Antenna', [-0.75, 1.2, 0.1], { xray: true, to: 1 }); K.label('麦克风|Microphone', mic1, { xray: true, from: 3 }); K.label('蓝牙无线电|Bluetooth radio', [0.75, 2.3, 0.1], { from: 1, to: 1 }); K.label('充电盒|Charging case', [-1.15, 0.3, 1.4], { to: 0 });
    }
  });

  /* ================= radio ================= */
  H.item({
    id: 'radio', room: 'media', e: '📻', n: '收音机|Radio',
    what: '从空气里许多看不见的无线电波中，挑出一个电台，变成声音。|It picks one station out of the many invisible radio waves in the air and turns it into sound.',
    how: '电台的铁塔发出无线电波，每个电台有自己的频率。电波碰到天线，产生极小的电流。转动旋钮时，可变电容的金属片重叠多少会改变，电路就只对一个频率“共振”，像荡秋千一样越荡越大。放大后，喇叭把它变成声音。|A station’s mast sends out radio waves, each station at its own frequency. When the waves reach the antenna they make a tiny current. Turning the knob changes how much the plates of a variable capacitor overlap, so the circuit rings at only one frequency, like a swing pushed in time. That signal is amplified and the speaker turns it into sound.',
    nums: [['FM 频率|FM band', '87.5–108 MHz'], ['电波速度|Wave speed', '约 30 万公里/秒|about 300,000 km/s'], ['功率|Power', '约 0.5–3 W|about 0.5–3 W'], ['FM 覆盖|FM reach', '约 50–100 km|about 50–100 km']],
    year: 1895, place: ['意大利博洛尼亚|Bologna, Italy', 44.49, 11.34],
    hist: '古列尔莫·马可尼（Guglielmo Marconi）在家附近用无线电把信号送到一两公里外。声音广播在 20 世纪初才开始。|Near his home, Guglielmo Marconi sent wireless signals over a kilometre or two. Broadcasting of voices and music began in the early 1900s.',
    facts: ['停电或没有网络时，用电池的收音机仍能听到消息。|A battery radio still brings news when power and internet are down.', '无线电波一秒可以绕地球约七圈半。|Radio waves could circle the Earth about seven and a half times in one second.'],
    safety: '打雷时把天线收起来，不要在室外拉着长天线。长期不用要取出电池，以免漏液损坏机器。|Fold the antenna in a thunderstorm and never hold a long one outdoors. Remove the batteries if it will not be used for long, because they can leak.',
    quiz: [
      ['天线接收的是什么？|What does the antenna catch?', ['无线电波|Radio waves', '风|Wind', '雨水|Rain'], 0, '电波让天线里产生微小电流。|The waves make a tiny current in it.'],
      ['转动旋钮改变什么？|What does the tuning knob change?', ['电池大小|Battery size', '选中的频率|The frequency chosen', '天线颜色|Antenna colour'], 1, '电路只对这个频率共振。|The circuit resonates only at that frequency.'],
      ['两个电台之间会听到什么？|What do you hear between stations?', ['更大的音乐|Louder music', '完全没声音|Nothing at all', '沙沙声|Hissing'], 2, '没有电台信号，只剩杂乱的噪音。|With no station, only random noise is left.']
    ],
    wiki: ['Radio receiver', '收音机'], media: 'portable radio receiver',
    ctrl: { n: '调频率|Tune', min: 88, max: 108, step: 1, val: 97, unit: ' MHz' },
    out: function (v) { var s = stn(v); return [['频率|Frequency', v + ' MHz'], ['听到|You hear', s > 0.8 ? '清楚的音乐|clear music' : s > 0.2 ? '音乐加沙沙声|music and hiss' : '只有沙沙声|only hiss'], ['附近电台|Stations here', '91 · 97 · 104']]; },
    chain: ['无线电波|Radio waves', '微小电流|Tiny current', '选台共振|Tuning', '放大|Amplifying', '声音|Sound'],
    powerAt: 1,
    view: { cam: [1.7, 3.0, 7.4], at: [0, 1.6, 0] },
    steps: [
      { c: '远处的电台铁塔把音乐变成无线电波，向四面八方发出去。|A distant station’s mast turns music into radio waves and sends them out in every direction.', chain: 0 },
      { c: '电波碰到天线，天线里产生非常小的电流。|The waves reach the antenna and make a very small current in it.', chain: 1, xray: true, cam: [2.4, 3.6, 5.6], at: [0.4, 2.0, 0] },
      { c: '转动旋钮，电容的金属片重叠多少会改变，只让一个频率共振。|Turning the knob changes how far the capacitor’s plates overlap, so only one frequency rings.', chain: 2, xray: true, cam: [1.9, 1.9, 3.2], at: [0.85, 0.95, 0.3] },
      { c: '电池供电的放大器把微弱信号放大，送去喇叭。|A battery-powered amplifier makes the weak signal strong and sends it to the speaker.', chain: 3, xray: true, cam: [-0.6, 2.8, 4.8], at: [-0.1, 1.0, 0] },
      { c: '对准电台，音乐清楚；偏了就沙沙响。拉动滑块找电台！|On a station the music is clear; off it you hear hissing. Move the slider to find the stations!', chain: 4 }
    ],
    sound: 'music', loud: function (S) { return S.k * stn(S.v); },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#b98a5a', paint: '#cfe6f3' });
      /* little hill with a mast */
      var hill = K.ball(1.5, M.matte('#7fb76a'), [-1.55, -0.12, -2.0], { s: [1.1, 0.5, 0.5] }), tw = K.group([-1.35, 0.55, -1.9]);
      var rd = M.gloss('#e0483e'); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q, i, A) { K.rod([q[0] * 0.26, 0, q[1] * 0.26], [q[0] * 0.03, 2.5, q[1] * 0.03], 0.02, rd, { p: tw }); var n = A[(i + 1) % 4]; for (var k = 0; k < 6; k++) { var y = k * 0.4, a = 0.26 - 0.23 * y / 2.5, b2 = 0.26 - 0.23 * (y + 0.4) / 2.5; K.rod([q[0] * a, y, q[1] * a], [n[0] * b2, y + 0.4, n[1] * b2], 0.01, M.white(), { p: tw, cast: false }); } }); K.rod([0, 2.5, 0], [0, 2.95, 0], 0.018, rd, { p: tw }); var tl = K.led([0, 2.97, 0], '#ff3b30', 0.05, { p: tw });
      K.waves([-1.35, 3.45, -1.9], { axis: 'z', r0: 0.1, r1: 2.6, n: 6, speed: 0.4, color: '#7c4dff', move: [0.2, 0, 1.0], when: function () { return true; } });
      /* the radio */
      var g = K.group([0.1, 0, 0.35]), wd = M.wood('#9a5f33'), cr = M.gloss('#f3e7cc');
      K.box(3.1, 1.75, 0.95, wd, [0, 0.97, 0], { p: g, r: 0.16, shell: true }); K.box(2.9, 1.55, 0.06, cr, [0, 0.97, 0.47], { p: g, r: 0.03, shell: true }); [-1.2, 1.2].forEach(function (x) { K.cyl(0.09, 0.07, 0.1, M.rubber(), [x, 0.05, 0.2], { p: g }); K.cyl(0.09, 0.07, 0.1, M.rubber(), [x, 0.05, -0.25], { p: g }); });
      K.tube([[-1.15, 1.8, 0], [-1.05, 2.15, 0], [-0.6, 2.25, 0], [0.4, 2.25, 0], [0.85, 2.15, 0], [0.95, 1.8, 0]], 0.055, M.rubber('#6b3f20'), { p: g });
      var gl = K.group([-0.72, 0.97, 0.52], { p: g }); K.cyl(0.62, 0.62, 0.02, M.fabric('#c9a56a'), null, { p: gl, rx: PI / 2, shell: true }); K.torus(0.63, 0.04, M.brass(), null, { p: gl }); for (var i = -4; i <= 4; i++) { var hw = Math.sqrt(0.38 - i * i * 0.0196); K.box(hw * 2, 0.025, 0.03, M.brass(), [0, i * 0.14, 0.02], { p: gl, r: 0, shell: true }); }
      K.box(1.3, 0.62, 0.03, M.brass(), [0.72, 1.32, 0.5], { p: g, shell: true });
      K.screen(1.22, 0.54, function (x, w, h, S) { x.fillStyle = S.on ? '#fff0b8' : '#cdbf94'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a2f18'; x.textAlign = 'center'; x.font = '700 40px system-ui'; for (var f = 88; f <= 108; f++) { var q = 40 + (f - 88) / 20 * (w - 80); x.fillRect(q - 2, h * 0.5, 4, f % 4 ? 20 : 42); if (f % 4 === 0) x.fillText(f, q, h * 0.4); } x.font = '700 30px system-ui'; x.fillText('FM  MHz', w / 2, h * 0.93); x.fillStyle = '#e0241c'; x.fillRect(40 + (nd - 88) / 20 * (w - 80) - 4, 10, 8, h - 20); }, [0.72, 1.32, 0.52], { p: g });
      var knob = K.group([1.02, 0.6, 0.56], { p: g }), k2 = K.group([0.42, 0.6, 0.55], { p: g }); K.cyl(0.24, 0.26, 0.16, M.gloss('#6b3f20'), null, { p: knob, rx: PI / 2 }); K.box(0.03, 0.16, 0.03, M.brass(), [0, 0.12, 0.08], { p: knob }); K.shell(knob); K.cyl(0.17, 0.19, 0.14, M.gloss('#6b3f20'), null, { p: k2, rx: PI / 2 }); K.box(0.025, 0.1, 0.03, M.brass(), [0, 0.08, 0.07], { p: k2 }); 
      var ld = K.led([0.05, 0.42, 0.52], '#37d67a', 0.035, { p: g });
      /* antenna */
      var a0 = [1.35, 1.8, -0.25], a1 = [1.72, 3.75, -0.45]; for (i = 0; i < 4; i++) { var u0 = i / 4, u1 = (i + 1) / 4; K.rod([lerp(a0[0], a1[0], u0), lerp(a0[1], a1[1], u0), lerp(a0[2], a1[2], u0)], [lerp(a0[0], a1[0], u1), lerp(a0[1], a1[1], u1), lerp(a0[2], a1[2], u1)], 0.045 - i * 0.009, M.chrome(), { p: g }); } K.ball(0.05, M.chrome(), a1, { p: g });
      /* inside */
      var pc = K.pcb(1.5, 1.1, [0.62, 0.9, -0.1], { p: g, rx: PI / 2 });
      var cap = K.group([1.0, 0.62, 0.14], { p: g }), rot = K.group(null, { p: cap }), half = []; for (i = 0; i <= 14; i++) half.push([Math.cos(i / 14 * PI) * 0.3, Math.sin(i / 14 * PI) * 0.3]);
      for (i = 0; i < 5; i++) { K.extrude(half, 0.012, M.metal('#d6dbe2'), [0, 0, -0.14 + i * 0.07], { p: cap, bevel: 0 }); K.extrude(half, 0.012, M.brass(), [0, 0, -0.105 + i * 0.07], { p: rot, bevel: 0 }); } K.cyl(0.035, 0.035, 0.6, M.chrome(), [0, 0, 0.12], { p: rot, rx: PI / 2 });
      var fer = K.cyl(0.07, 0.07, 1.35, M.matte('#3a3a40'), [0.6, 1.62, -0.05], { p: g, rz: PI / 2 }); K.coil([0.35, 1.62, -0.05], 0.085, 0.4, 14, 0.012, M.copper(), { p: g, axis: 'x' });
      var spk = K.group([-0.72, 0.97, 0.4], { p: g }), cone = K.lathe([[0.14, -0.26], [0.3, -0.12], [0.55, 0.02]], M.matte('#5a4a3a'), null, { p: spk, rx: PI / 2 }); K.torus(0.56, 0.035, M.iron(), [0, 0, 0.02], { p: spk }); K.cyl(0.26, 0.26, 0.2, M.metal('#b9bec6'), [0, 0, -0.42], { p: spk, rx: PI / 2 }); K.cyl(0.15, 0.15, 0.16, M.copper(), [0, 0, -0.27], { p: spk, rx: PI / 2 });
      for (i = 0; i < 2; i++) K.battery([-0.72, 0.28, -0.3 + i * 0.26], 1.0, { p: g });
      K.flow([a1, a0, [1.3, 1.5, 0], [1.0, 0.95, 0.12]], { p: g, size: 0.13, color: '#8b5cf6' });
      K.flow([[-0.3, 0.3, -0.25], [0.0, 0.5, -0.05], [0.5, 0.9, 0], [0.0, 1.0, 0.0], [-0.7, 0.97, 0.05]], { p: g, size: 0.15, when: function (S) { return S.step >= 3; } });
      var nd = 97, ph = 0, sg = 0;
      K.waves([-0.62, 0.97, 0.95], { axis: 'z', r0: 0.35, r1: 1.0, move: [0, 0, 1.3], n: 4, speed: 0.7, color: '#27a36a', when: function (S) { return S.step >= 4 && stn(S.v) > 0.2; } });
      var notes = []; for (i = 0; i < 7; i++) notes.push(K.text(i % 2 ? '♪' : '♫', 0.4, 0.4, [0, 0, 0], { color: ['#e0483e', '#2f7bd8', '#2f9e4f', '#d98a1c'][i % 4] }));
      var hiss = K.particles(90, '#6b7280', 0.06, function (i, v, S) { if (S.step < 4 || rnd(i) < stn(S.v)) return false; var s = Math.floor(S.t * 14); v.set(-0.62 + (rnd(i + s * 7) - 0.5) * 1.3, 0.97 + (rnd(i + s * 3 + 9) - 0.5) * 1.3, 0.95 + rnd(i + s) * 0.7); }, { o: 0.9 });
      K.on(function () {
        nd += (S.v - nd) * Math.min(1, S.dt * 6 + (S.force ? 0.4 : 0)); var a = (nd - 88) / 20; knob.rotation.z = 2.3 - a * 4.6; rot.rotation.z = 0.15 + a * PI * 0.95; k2.rotation.z = -0.6; ld.set(S.on); tl.set(frac(S.t) < 0.6);
        sg = S.step >= 3 ? S.k * stn(S.v) : 0; ph += S.dt * 14; cone.position.z = Math.sin(ph) * 0.03 * sg + (S.step >= 3 ? (rnd(Math.floor(S.t * 20)) - 0.5) * 0.02 * (1 - stn(S.v)) : 0);
        notes.forEach(function (n, i) { var u = frac(S.t * 0.22 + i / 7); n.visible = S.step >= 4 && sg > 0.15; n.position.set(-0.9 + Math.sin(u * 7 + i) * 0.35 + (i % 3) * 0.25, 1.3 + u * 2.1, 1.1 + u * 0.3); n.material.opacity = Math.sin(u * PI) * sg; });
      });
      K.label('电台铁塔|Station mast', [-1.35, 2.2, -1.9], { to: 0 }); K.label('天线|Antenna', [1.75, 3.0, 0], { to: 1 }); K.label('可变电容|Tuning capacitor', cap, { xray: true, from: 2, to: 2 }); K.label('喇叭|Speaker', spk, { xray: true }); K.label('放大电路|Amplifier', [0.45, 1.05, 0.3], { xray: true, from: 3 }); K.label('选台旋钮|Tuning knob', [1.12, 0.35, 1.0], { from: 4 });
    }
  });
  /* how well a frequency matches one of the three example stations, 0..1 */
  function stn(v) { var m = 0; [91, 97, 104].forEach(function (f) { m = Math.max(m, Math.exp(-(v - f) * (v - f) * 0.9)); }); return m; }
  /* ================= game console ================= */
  /* our own little jumping game */
  function game(x, w, h, t) {
    var i, g = x.createLinearGradient(0, 0, 0, h), sx = t * 0.35; g.addColorStop(0, '#6a5cff'); g.addColorStop(1, '#ffb26b'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff4c4'; x.beginPath(); x.arc(w * 0.8, h * 0.25, h * 0.09, 0, 7); x.fill();
    x.fillStyle = '#4a3c9c'; for (i = 0; i < 6; i++) { var m = (frac(i / 6 - sx * 0.08) * 1.4 - 0.2) * w; x.beginPath(); x.moveTo(m - w * 0.2, h * 0.8); x.lineTo(m, h * (0.35 + rnd(i) * 0.15)); x.lineTo(m + w * 0.2, h * 0.8); x.fill(); }
    x.fillStyle = '#2f9e62'; x.fillRect(0, h * 0.78, w, h * 0.05); x.fillStyle = '#8a5a34'; x.fillRect(0, h * 0.82, w, h * 0.2); x.fillStyle = '#6e4526'; for (i = 0; i < 12; i++) x.fillRect((frac(i / 12 - sx * 0.5) * 1.1 - 0.05) * w, h * (0.86 + (i % 3) * 0.04), w * 0.03, h * 0.02);
    var px = w * 0.28, near = 0; for (i = 0; i < 2; i++) { var bx = (frac(i / 2 - sx * 0.5) * 1.2 - 0.1) * w, d = (bx - px) / w; if (Math.abs(d) < 0.17) near = Math.max(near, 1 - (d / 0.17) * (d / 0.17)); x.fillStyle = '#d8433f'; x.fillRect(bx - w * 0.03, h * 0.68, w * 0.06, h * 0.1); x.fillStyle = '#ffd23b'; x.fillRect(bx - w * 0.03, h * 0.7, w * 0.06, h * 0.015); x.beginPath(); x.ellipse(bx, h * 0.4, w * 0.018 * Math.abs(Math.cos(t * 5)) + 1, h * 0.035, 0, 0, 7); x.fill(); }
    var py = h * (0.69 - near * 0.25), k = Math.sin(t * 14) * (near ? 0 : 1); x.fillStyle = '#22335c'; x.fillRect(px - w * 0.02 + k * w * 0.01, py + h * 0.04, w * 0.014, h * 0.05); x.fillRect(px + w * 0.006 - k * w * 0.01, py + h * 0.04, w * 0.014, h * 0.05);
    x.fillStyle = '#19c3b2'; x.beginPath(); x.ellipse(px, py, w * 0.032, h * 0.065, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px + w * 0.012, py - h * 0.02, h * 0.02, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(px + w * 0.016, py - h * 0.02, h * 0.01, 0, 7); x.fill();
    x.fillStyle = '#e8508a'; x.beginPath(); x.moveTo(px - w * 0.03, py - h * 0.02); x.lineTo(px - w * 0.07, py + Math.sin(t * 9) * h * 0.02); x.lineTo(px - w * 0.03, py + h * 0.03); x.fill();
    return near;
  }
  H.item({
    id: 'game-console', room: 'media', e: '🎮', n: '游戏机|Game console',
    what: '一台专门算游戏画面的电脑，用手柄控制，画面显示在电视上。|A computer built for working out game pictures. You control it with a gamepad and see the result on a TV.',
    how: '你按手柄，信号用无线电传到主机。处理器算出人物该跳到哪里、有没有碰到箱子；图形处理器再把整张画面一点一点画出来，送到电视。每秒重复 30 到 120 次。芯片算得越多就越热，所以要靠散热片和风扇把热吹走。|Press the gamepad and a radio signal goes to the console. The processor works out where the character jumps and what it hits. The graphics processor then draws the whole picture dot by dot and sends it to the TV, 30 to 120 times a second. The harder the chips work, the hotter they get, so a heat sink and a fan carry the heat away.',
    nums: [['画面|Frames', '每秒 30–120 张|30–120 a second'], ['功率（玩游戏）|Power when playing', '约 10–200 W|about 10–200 W'], ['按键到画面|Button to picture', '约 0.05–0.1 秒|about 0.05–0.1 s']],
    year: 1972, place: ['美国纳舒厄|Nashua, USA', 42.77, -71.47],
    hist: '工程师拉尔夫·贝尔（Ralph Baer）和同事在 60 年代做出原型，第一台家用电视游戏机在 1972 年上市，没有声音，画面只有几个白点。|Engineer Ralph Baer and colleagues built prototypes in the 1960s and the first home video game console went on sale in 1972. It had no sound and only a few white dots.',
    facts: ['图形处理器一秒可以做几万亿次计算。|A modern graphics chip can do trillions of sums a second.', '早期游戏机只能同时显示几种颜色。|Early consoles could show only a few colours at once.'],
    safety: '主机通风口不要塞住，也不要放在布上或柜子深处。每 30–60 分钟休息一下眼睛和手。手柄绳要套好，避免甩出去打到人。|Do not block its vents or stand it on cloth or deep in a cupboard. Rest eyes and hands every 30–60 minutes. Use the wrist strap so the controller does not fly at someone.',
    quiz: [
      ['谁负责画出画面？|Which part draws the picture?', ['图形处理器|The graphics processor', '风扇|The fan', '手柄|The gamepad'], 0, '它把每个点的颜色都算出来。|It works out the colour of every dot.'],
      ['为什么里面有风扇？|Why is there a fan inside?', ['发出声音|To make sound', '带走芯片的热|To carry heat from the chips', '让手柄飞|To make the pad fly'], 1, '芯片工作时很热。|The chips get hot when they work.'],
      ['手柄怎样通知主机？|How does the pad tell the console?', ['用气味|By smell', '用绳子拉|By pulling a string', '用无线电信号|By a radio signal'], 2, '每按一下就发出一条小消息。|Each press sends a small message.']
    ],
    wiki: ['Video game console', '游戏机'], media: 'video game console controller',
    ctrl: { n: '画面精细度|Picture detail', min: 1, max: 4, step: 1, val: 4, names: ['像素风|Blocky', '一般|Basic', '高清|HD', '超高清|Ultra HD'] },
    out: function (v) { return [['要算的点|Dots to draw', ['约 2 千|about 2 thousand', '约 8 千|about 8 thousand', '约 200 万|about 2 million', '约 830 万|about 8.3 million'][v - 1]], ['芯片温度|Chip', '约 ' + [38, 46, 62, 75][v - 1] + '°C|about ' + [38, 46, 62, 75][v - 1] + '°C'], ['功率|Power', '约 ' + [12, 30, 90, 180][v - 1] + ' W|about ' + [12, 30, 90, 180][v - 1] + ' W']]; },
    chain: ['电能|Electricity', '按键信号|Button signal', '计算|Computing', '画面和热|Picture and heat'],
    view: { cam: [1.7, 3.5, 7.2], at: [0, 1.55, 0] },
    steps: [
      { c: '主机插着电，接上电视，手柄放在前面。|The console is plugged in and joined to the TV, with the gamepad in front.', chain: 0 },
      { c: '拇指推摇杆、按按钮，手柄把信号用无线电发给主机。|A thumb pushes the stick and presses a button. The pad sends the signal to the console by radio.', chain: 1, cam: [2.0, 3.4, 4.8], at: [0.2, 0.75, 0.9] },
      { c: '芯片算出人物的位置，再画出整张画面。它工作时会发热。|The chip works out where the character is and draws the whole picture. It gets hot as it works.', chain: 2, xray: true, cam: [0.9, 3.7, 3.6], at: [-0.35, 0.6, 0.1] },
      { c: '散热片吸走热量，风扇把热风从后面吹出去。|The heat sink soaks up the heat and the fan blows the hot air out.', chain: 3, xray: true, cam: [-2.7, 2.7, 3.7], at: [-0.5, 0.65, 0] },
      { c: '每秒几十张新画面送到电视。拉滑块看看精细度的差别！|Dozens of new pictures a second go to the TV. Move the slider to see the difference in detail!', chain: 3 }
    ],
    sound: 'music', loud: function (S) { return S.step >= 1 ? 0.4 * S.k : 0; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#b88f63', paint: '#dcdff0' });
      var tv = K.group([0.1, 2.6, -1.8]); K.box(3.5, 2.06, 0.14, M.black(), null, { p: tv }); K.box(0.3, 1.2, 0.08, M.black(), [0, -1.4, -0.06], { p: tv }); K.box(1.4, 0.06, 0.7, M.black(), [0, -2.56, 0], { p: tv }); K.box(0.3, 1.3, 0.08, M.black(), [0, -1.95, -0.06], { p: tv });
      var off = document.createElement('canvas'), ox = off.getContext('2d'), near = 0;
      K.screen(3.34, 1.9, function (x, w, h, S) { if (!S.on) { x.fillStyle = '#10131c'; x.fillRect(0, 0, w, h); return; } var q = [48, 96, 230, 512][S.v - 1]; if (off.width !== q) { off.width = q; off.height = Math.round(q * h / w); } near = game(ox, off.width, off.height, S.t); x.imageSmoothingEnabled = false; x.drawImage(off, 0, 0, w, h); }, [0, 0, 0.075], { p: tv });
      /* console: a rounded two-tone slab with a round vent */
      var c = K.group([-0.45, 0, 0.0]), wh = M.gloss('#f2f3f7'), tl = M.gloss('#1fa59a');
      K.box(2.3, 0.34, 1.55, wh, [0, 0.62, 0], { p: c, r: 0.15, shell: true }); K.box(2.2, 0.34, 1.48, tl, [0, 0.28, 0], { p: c, r: 0.12, shell: true }); [-0.85, 0.85].forEach(function (x) { [-0.5, 0.5].forEach(function (z) { K.cyl(0.1, 0.09, 0.1, M.rubber(), [x, 0.05, z], { p: c }); }); });
      K.box(1.1, 0.03, 0.03, M.matte('#14161c'), [-0.3, 0.52, 0.765], { p: c, r: 0.005, shell: true }); var pw = K.led([0.85, 0.62, 0.79], '#37d6ff', 0.04, { p: c }); [0, 1].forEach(function (i) { K.box(0.13, 0.05, 0.03, M.matte('#14161c'), [0.5 + i * 0.22, 0.32, 0.745], { p: c, r: 0.005, shell: true }); });
      for (var i = 1; i <= 4; i++) K.torus(0.1 * i, 0.014, M.matte('#8c94a3'), [-0.6, 0.8, -0.1], { p: c, rx: PI / 2, shell: true });
      /* inside */
      K.pcb(2.0, 1.3, [0, 0.2, 0], { p: c }); var chip = K.box(0.42, 0.06, 0.42, M.glow('#ff6a1f', 0.05), [0.3, 0.26, 0.05], { p: c }); chip.material.color.set('#40464f');
      for (i = 0; i < 9; i++) K.box(0.6, 0.26, 0.02, M.metal('#cfd5dc'), [0.3, 0.45, -0.19 + i * 0.06], { p: c, r: 0, cast: false }); K.tube([[0.3, 0.32, 0.05], [0.0, 0.32, 0.05], [-0.3, 0.35, -0.3], [-0.6, 0.35, -0.55]], 0.035, M.copper(), { p: c });
      var fan = K.group([-0.6, 0.5, -0.1], { p: c, rx: -PI / 2 }); var bl = K.blades(9, 0.1, 0.36, 0.2, 0.7, M.plastic('#2b303a'), null, { p: fan }); K.cyl(0.11, 0.11, 0.12, M.black(), null, { p: fan, rx: PI / 2 }); K.torus(0.4, 0.03, M.black(), null, { p: fan });
      K.box(0.5, 0.05, 0.2, M.gloss('#273a6b'), [0.75, 0.25, 0.42], { p: c }); K.box(0.5, 0.26, 0.45, M.metal('#e0c25a'), [0.8, 0.36, -0.42], { p: c }); K.pcb(0.2, 0.2, [-0.6, 0.24, 0.55], { p: c });
      var hot = K.glow([0.3, 0.6, 0.05], '#ff5a1f', 1.3, { p: c });
      K.flow([[1.0, 0.4, -0.6], [0.8, 0.5, -0.4], [0.6, 0.27, 0.05], [0.3, 0.3, 0.05]], { p: c, size: 0.14 });
      K.flow([[-0.6, 0.28, 0.55], [-0.1, 0.27, 0.4], [0.3, 0.3, 0.1]], { p: c, size: 0.13, color: '#37b6ff' });
      K.flow([[0.3, 0.3, 0.05], [0.3, 0.3, -0.8], [0.45, 0.4, -1.3], [0.5, 2.2, -1.68]], { p: c, size: 0.15, color: '#a56bff', when: function (S) { return S.step >= 2; } }); K.tube([[0.3, 0.3, -0.75], [0.35, 0.12, -1.1], [0.5, 0.7, -1.75], [0.5, 1.7, -1.9]], 0.03, M.rubber(), { p: c });
      var hw = K.wind([-1.05, 0.85, -0.1], [0, 1, -0.15], function (S) { return S.step >= 2 ? S.k * S.v / 4 : 0; }, { n: 22, spread: 0.3, len: 0.9, color: '#f0633c' });
      /* gamepad */
      var p = K.group([0.75, 0.42, 1.55], { rx: 0.45, ry: -0.2 }), nv = M.gloss('#3b3f63');
      K.box(1.35, 0.26, 0.72, nv, null, { p: p, r: 0.12, shell: true }); [-1, 1].forEach(function (s) { K.ball(0.3, nv, [s * 0.62, -0.03, 0.26], { p: p, s: [0.85, 0.62, 1.45], ry: s * 0.35, shell: true }); K.box(0.36, 0.1, 0.12, tl, [s * 0.45, 0.06, -0.36], { p: p }); });
      var stick = K.group([-0.4, 0.13, -0.06], { p: p }); K.cyl(0.17, 0.18, 0.03, M.black(), [-0.4, 0.13, -0.06], { p: p }); K.cyl(0.05, 0.05, 0.12, M.black(), [0, 0.06, 0], { p: stick }); K.cyl(0.13, 0.12, 0.05, M.rubber('#22252c'), [0, 0.14, 0], { p: stick });
      var bt = []; [['#ffd23b', 0, -0.13], ['#e8508a', 0.13, 0], ['#37b6ff', -0.13, 0], ['#6fdc6a', 0, 0.13]].forEach(function (q) { bt.push(K.cyl(0.065, 0.065, 0.07, M.gloss(q[0]), [0.4 + q[1], 0.15, -0.06 + q[2]], { p: p })); }); K.box(0.22, 0.02, 0.06, M.glow('#37d6ff', 0.6), [0, 0.13, -0.12], { p: p }); K.pcb(0.8, 0.4, [0, 0, 0], { p: p }); K.battery([0, -0.02, 0.22], 0.5, { p: p });
      K.box(0.7, 0.2, 0.3, M.glass('#cfe8f5', 0.45), [0.75, 0.1, 1.6]);
      var sk = M.matte(SKIN); var th = K.group([0.4, 0.2, 0.07], { p: p }); K.tube([[0, 0.04, 0], [0.14, 0.12, 0.3], [0.4, 0.0, 0.62]], 0.09, sk, { p: th }); K.ball(0.09, sk, [0, 0.04, 0], { p: th }); var t2 = K.group([-0.4, 0.33, -0.06], { p: p }); K.tube([[0, 0.04, 0], [-0.14, 0.1, 0.3], [-0.42, -0.1, 0.65]], 0.09, sk, { p: t2 }); K.ball(0.09, sk, [0, 0.04, 0], { p: t2 });
      K.waves([0.65, 0.75, 1.25], { axis: 'z', r0: 0.08, r1: 0.45, move: [-0.9, 0.05, -0.7], n: 4, speed: 0.9, color: '#2f7bff', when: function (S) { return S.on; } });
      K.mains([1.45, 0.75, -2.94], [[1.55, 0.1, -2.5], [1.5, 0.05, -1.4], [1.0, 0.1, -0.95], [0.55, 0.4, -0.75]]);
      var ang = 0, ht = 0;
      K.on(function () {
        ang += S.dt * S.k * (2 + S.v * 4); bl.rotation.z = ang; ht += (S.k * S.v / 4 - ht) * Math.min(1, S.dt * 2 + (S.force ? 0.3 : 0)); chip.material.emissiveIntensity = ht * 1.3; hot.material.opacity = S.xray ? ht * 0.5 : 0; pw.set(S.on);
        var pr = S.on ? near : 0; bt[3].position.y = 0.15 - (pr > 0.3 ? 0.03 : 0); th.position.y = 0.2 - (pr > 0.3 ? 0.03 : -0.05); stick.rotation.z = -0.3 * S.k; t2.position.x = -0.4 + 0.05 * S.k;
      });
      K.label('处理器芯片|Processor', chip, { xray: true }); K.label('风扇|Fan', fan, { xray: true }); K.label('散热片|Heat sink', [0.1, 1.05, 0.1], { xray: true, from: 3 }); K.label('电源|Power supply', [0.45, 0.6, -0.4], { xray: true, to: 2 }); K.label('手柄|Gamepad', [0.75, 0.1, 2.0], { to: 1 }); K.label('主机|Console', [-0.45, 1.0, 0.2], { to: 1 });
    }
  });

  /* ================= projector ================= */
  H.item({
    id: 'projector', room: 'media', e: '📽️', n: '投影仪|Projector',
    what: '把小小的画面用强光放大，照到墙或幕布上。|It uses a strong light to throw a small picture, greatly enlarged, onto a wall or screen.',
    how: '强光灯照向一个转动的彩色轮，光轮流变成红、绿、蓝。光再打到指甲大的芯片上，芯片有几百万面会翘动的小镜子，每面管一个点：朝镜头就亮，偏开就暗。镜头把这幅小画面放大投到幕上。颜色换得太快，眼睛就把它们混成一张彩色图。|A bright lamp shines through a spinning colour wheel, so the light turns red, green and blue in turn. It hits a fingernail-sized chip with millions of tiny tilting mirrors, one for each dot: tilted to the lens means bright, tilted away means dark. The lens enlarges the picture onto the screen. The colours change so fast that your eyes blend them.',
    nums: [['小镜子|Tiny mirrors', '约 100–800 万面|about 1–8 million'], ['亮度|Brightness', '约 500–3500 流明|about 500–3500 lumens'], ['功率|Power', '约 60–300 W|about 60–300 W'], ['画面|Picture', '约 60–120 寸|about 60–120 in']],
    year: 1987, place: ['美国达拉斯|Dallas, USA', 32.78, -96.8],
    hist: '拉里·霍恩贝克（Larry Hornbeck）发明了布满微小镜子的芯片（DMD），后来成为许多数码投影仪的心脏。|Larry Hornbeck invented the chip covered in microscopic mirrors (the DMD), which became the heart of many digital projectors.',
    facts: ['投影仪不能投出“黑色”，黑的地方只是没有光。|A projector cannot throw “black”: dark parts are just places with no light.', '离得越远，画面越大，但也越暗。|The farther away it is, the larger the picture, and the dimmer.'],
    safety: '不要直视镜头，强光会伤眼睛。出风口很烫，别遮住。关机后等风扇停了再拔插头。|Never look into the lens: the strong light can hurt your eyes. The air outlet is hot, so do not cover it, and let the fan stop before unplugging.',
    quiz: [
      ['芯片上的小东西是什么？|What are the tiny things on the chip?', ['会翘的小镜子|Tilting mirrors', '小灯泡|Light bulbs', '小风扇|Fans'], 0, '一面镜子管一个点。|One mirror for one dot.'],
      ['投影仪移远一点，画面会？|Move the projector back and the picture gets…', ['变小|smaller', '变大也变暗|bigger and dimmer', '消失|lost'], 1, '同样多的光铺到更大的面积。|The same light is spread over a larger area.'],
      ['看彩色画面为什么不会一闪一闪？|Why don’t we see the colours flicker?', ['墙会混色|The wall mixes them', '只有一种颜色|There is only one colour', '换得太快|They change too fast'], 2, '眼睛把红绿蓝混在一起。|Your eyes blend red, green and blue.']
    ],
    wiki: ['Video projector', '投影機'], media: 'home video projector',
    ctrl: { n: '到幕布的距离|Distance to screen', min: 1, max: 4, step: 0.5, val: 3, unit: ' m' },
    out: function (v) { return [['画面宽|Picture width', (v * 0.8).toFixed(1) + ' m'], ['亮度|Brightness', v <= 1.5 ? '很亮|very bright' : v <= 2.5 ? '亮|bright' : v <= 3.5 ? '一般，要关灯|fair, lights off' : '较暗|dimmer'], ['光铺开的面积|Light spread over', (v * 0.8 * v * 0.45).toFixed(1) + ' m²']]; },
    chain: ['电能|Electricity', '强光|Strong light', '小镜子|Tiny mirrors', '放大|Enlarging', '大画面|Big picture'],
    view: { cam: [2.7, 3.7, 7.6], at: [0, 1.65, -0.6] },
    steps: [
      { c: '投影仪放在桌上，插上电，镜头对着幕布。|The projector sits on a table, plugged in, with its lens facing the screen.', chain: 0 },
      { c: '电点亮强光灯，风扇忙着把热吹走。|Electricity lights a very bright lamp and a fan works to blow the heat away.', chain: 1, xray: true, cam: [2.4, 3.9, 3.4], at: [-0.15, 1.2, 0] },
      { c: '光穿过转动的彩色轮，变成红、绿、蓝，照到布满小镜子的芯片。|The light passes the spinning colour wheel, turns red, green and blue, and lands on the chip of tiny mirrors.', chain: 2, xray: true, cam: [0.9, 4.1, 2.4], at: [0.0, 1.2, 0.05] },
      { c: '小镜子把光弹向镜头，镜头把小画面放大。|The mirrors bounce the light to the lens, and the lens enlarges the little picture.', chain: 3, xray: true, cam: [4.4, 3.4, 2.6], at: [0.2, 1.35, -0.8] },
      { c: '光照在幕布上，变成大画面。拉动滑块改变距离，看大小和亮度怎么变。|The light lands on the screen as a big picture. Change the distance and watch the size and brightness.', chain: 4 }
    ],
    sound: 'fan', loud: function (S) { return 0.35 * S.k; },
    build: function (K, S) {
      var M = K.m; K.room('room', { paint: '#b9bfce', floor: '#a97c50' });
      K.box(3.9, 2.35, 0.04, M.black(), [0, 2.25, -2.94], { r: 0 }); K.box(3.7, 2.15, 0.05, M.matte('#f4f5f7'), [0, 2.25, -2.92], { r: 0 }); K.cyl(0.08, 0.08, 4.1, M.metal('#dfe3e8'), [0, 3.5, -2.88], { rz: PI / 2 });
      var im = K.screen(1, 0.5625, function (x, w, h, S) { tvPic(x, w, h, S.t, [3, 2, 0][Math.floor(S.t / 7) % 3]); x.fillStyle = 'rgba(214,217,224,' + (1 - S.k) + ')'; x.fillRect(0, 0, w, h); }, [0, 2.25, -2.885]); im.material.transparent = true;
      /* light frustum */
      var fg = new T.BufferGeometry(), fp = new Float32Array(15); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]); var fm = new T.MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }), fr = new T.Mesh(fg, fm); fr.frustumCulled = false; K.root.add(fr);
      /* table and projector move together. In the projector, light leaves towards -z */
      var mv = K.group([-0.1, 0, 0]), g = K.group([0, 1.2, 0], { p: mv }); g.scale.setScalar(1.25);
      K.cyl(0.95, 0.95, 0.07, M.wood('#8c6239'), [0, 0.82, 0], { p: mv }); K.cyl(0.07, 0.07, 0.8, M.black(), [0, 0.4, 0], { p: mv }); K.cyl(0.45, 0.52, 0.06, M.black(), [0, 0.03, 0], { p: mv });
      var wh = M.gloss('#eef0f4'); K.box(1.5, 0.46, 1.1, wh, [0, 0, 0], { p: g, r: 0.13, shell: true }); K.box(1.52, 0.05, 1.12, M.gloss('#39404e'), [0, -0.08, 0], { p: g, r: 0.02, shell: true }); [-0.55, 0.55].forEach(function (x) { K.cyl(0.05, 0.05, 0.07, M.rubber(), [x, -0.25, -0.35], { p: g }); K.cyl(0.05, 0.05, 0.07, M.rubber(), [x, -0.25, 0.35], { p: g }); });
      for (var i = 0; i < 7; i++) K.box(0.03, 0.2, 0.02, M.matte('#2a2f38'), [-0.6 + i * 0.07, 0.02, 0.555], { p: g, r: 0, shell: true }); [0, 1, 2].forEach(function (i) { K.cyl(0.045, 0.045, 0.02, M.matte('#8b94a4'), [0.2 + i * 0.14, 0.235, 0.3], { p: g, shell: true }); }); var pw = K.led([-0.55, 0.235, 0.35], '#37d6ff', 0.03, { p: g });
      var L = K.group([0.38, 0.0, -0.55], { p: g, rx: PI / 2 }); K.cyl(0.21, 0.21, 0.2, M.black(), null, { p: L, open: true }); K.torus(0.21, 0.025, M.chrome(), [0, -0.1, 0], { p: L, rx: PI / 2 }); K.ball(0.19, M.glass('#9fd0ff', 0.55), [0, -0.05, 0], { p: L, s: [1, 0.4, 1] }); K.ball(0.16, M.glass('#9fd0ff', 0.5), [0, 0.25, 0], { p: L, s: [1, 0.3, 1] });
      /* inside */
      var lamp = K.group([-0.5, 0, 0.08], { p: g }), lm = M.glow('#fff4d0', 0.1); K.box(0.06, 0.26, 0.26, lm, [0.06, 0, 0], { p: lamp }); for (i = 0; i < 6; i++) K.box(0.16, 0.3, 0.02, M.metal('#cfd5dc'), [-0.06, 0, -0.14 + i * 0.056], { p: lamp, r: 0 }); var lh = K.glow([0.1, 0, 0], '#fff2c0', 1.1, { p: lamp });
      var fan = K.blades(7, 0.04, 0.17, 0.13, 0.7, M.plastic('#2b303a'), [-0.45, 0, 0.42], { p: g }); K.torus(0.19, 0.015, M.black(), [-0.45, 0, 0.42], { p: g });
      var wheel = K.group([-0.12, 0.05, 0.12], { p: g, ry: PI / 2 }), wr = K.group(null, { p: wheel }); ['#ff3b3b', '#35d65b', '#3f7bff'].forEach(function (c, i) { var s = new T.Mesh(new T.CircleGeometry(0.21, 24, i * 2.094, 2.094), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, side: T.DoubleSide, toneMapped: false })); wr.add(s); }); K.cyl(0.05, 0.05, 0.08, M.chrome(), null, { p: wr, rx: PI / 2 });
      var dmd = K.group([0.38, 0, 0.36], { p: g, ry: PI }); K.box(0.46, 0.34, 0.05, M.plastic('#0f7a45'), [0, 0, -0.06], { p: dmd }); var mir = []; for (i = 0; i < 48; i++) mir.push(K.box(0.042, 0.042, 0.008, M.chrome(), [-0.175 + (i % 8) * 0.05, -0.125 + Math.floor(i / 8) * 0.05, 0], { p: dmd, r: 0, cast: false }));
      K.pcb(1.2, 0.45, [0, -0.17, 0.2], { p: g });
      var bm = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), bw = new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
      var b0 = K.rod([-0.42, 0, 0.1], [-0.13, 0, 0.12], 0.07, bw, { p: g }), b1 = K.rod([-0.11, 0, 0.12], [0.36, 0, 0.33], 0.05, bm, { p: g }), b2 = K.rod([0.38, 0, 0.33], [0.38, 0, -0.5], 0.09, bm, { p: g }); [b0, b1, b2].forEach(K.onlyXray);
      K.wind([-0.6, 1.25, 0.75], [-0.1, 0.15, 1], function (S) { return S.k * 0.6; }, { p: mv, n: 14, spread: 0.18, len: 0.7, color: '#f08a5c' });
      var end = new T.Vector3(), mid = new T.Vector3(1.1, 0.0, -1.2); K.mains([1.5, 0.55, -2.94], [[1.55, 0.06, -2.5]]); cord(K, 0.035, new T.Vector3(1.55, 0.06, -2.5), new T.Vector3(1.6, 0.04, -1.0), mid, end);
      K.flow([[0.6, -0.12, 0.45], [0.1, -0.12, 0.3], [-0.4, -0.1, 0.1]], { p: g, size: 0.13, when: function (S) { return S.on && S.xray; } });
      var cols = [new T.Color('#ff3b3b'), new T.Color('#35d65b'), new T.Color('#3f7bff')], ang = 0, z = 0;
      K.on(function () {
        z += (-2.9 + 0.55 + S.v * 0.95 - z) * (S.force ? 1 : Math.min(1, S.dt * 4)); mv.position.z = z; end.set(0.65, 1.1, z + 0.6); mid.set(1.5, 0.0, z + 0.9);
        var wd = S.v * 0.9, h = wd * 0.5625; im.scale.set(wd, wd, 1); im.material.opacity = 0.1 + 0.9 * S.k * (1.12 - S.v * 0.09); im.visible = S.on;
        var lx = -0.1 + 0.475, lz = z - 0.75; fp.set([lx, 1.2, lz, -wd / 2, 2.25 - h / 2, -2.88, wd / 2, 2.25 - h / 2, -2.88, wd / 2, 2.25 + h / 2, -2.88, -wd / 2, 2.25 + h / 2, -2.88]); fg.attributes.position.needsUpdate = true; fm.opacity = 0.2 * S.k;
        K.dim = 0.62 * S.k; ang += S.dt * S.k * 3; wr.rotation.z = -ang; fan.rotation.z = ang * 6; var ci = Math.floor(frac((ang + 1.57) / 6.2832) * 3); bm.color.copy(cols[ci]); bm.opacity = 0.7 * S.k; bw.opacity = 0.7 * S.k; lm.emissiveIntensity = 0.1 + 1.6 * S.k; lh.material.opacity = S.xray ? 0.8 * S.k : 0; pw.set(S.on);
        for (var i = 0; i < 48; i++) mir[i].rotation.y = S.k * (rnd(i + Math.floor(S.t * 3)) > 0.45 ? 0.35 : -0.35);
      });
      K.label('强光灯|Lamp', lamp, { xray: true }); K.label('彩色轮|Colour wheel', wheel, { xray: true, from: 2 }); K.label('小镜子芯片|Mirror chip', dmd, { xray: true, from: 2 }); K.label('镜头|Lens', L, { xray: true }); K.label('幕布|Screen', [1.4, 3.3, -2.8], { to: 0 });
    }
  });

  /* ================= laptop ================= */
  H.item({
    id: 'laptop', room: 'digital', e: '💻', n: '笔记本电脑|Laptop',
    what: '可以折起来带走的电脑：屏幕、键盘、电池和电脑主板都在一起。|A computer that folds up to carry: screen, keyboard, battery and main board all in one.',
    how: '按一个键，键盘就把一个号码送给处理器（CPU）。CPU 从内存取出资料，按程序一步一步计算，再把结果画到屏幕上。固态硬盘长久保存文件，内存只记住正在做的事。工作越重，CPU 越热，铜热管把热带到风扇那里吹走。|Press a key and the keyboard sends a number to the processor, the CPU. It fetches data from memory, follows the program step by step and draws the result on the screen. The SSD keeps files for years, while the memory holds only what you are doing now. The harder the CPU works the hotter it gets, and copper heat pipes carry the heat to a fan.',
    nums: [['CPU 速度|CPU speed', '每秒几十亿次|billions of steps a second'], ['功率|Power', '约 5–100 W|about 5–100 W'], ['电池可用|Battery lasts', '约 5–15 小时|about 5–15 hours'], ['芯片里的晶体管|Transistors in the chip', '几十亿到几百亿|billions to tens of billions']],
    year: 1982, place: ['美国山景城|Mountain View, USA', 37.39, -122.08],
    hist: '早期的翻盖式便携电脑上市，由比尔·莫格里奇（Bill Moggridge）设计，屏幕合下来盖住键盘。今天的笔记本仍是这个样子。|One of the first clamshell portable computers went on sale, designed by Bill Moggridge, with a screen folding down over the keyboard. Laptops still use this shape.',
    facts: ['电脑里所有东西——字、照片、音乐——最后都是 1 和 0。|Everything in a computer (words, photos, music) ends up as 1s and 0s.', '关电脑后，内存里的内容会消失，硬盘里的会留下。|Switch it off and the memory forgets, but the SSD remembers.'],
    safety: '不要放在床或枕头上用，会堵住风口过热。电池鼓起来马上停用，送去回收点。喝的东西离键盘远一点。|Do not use it on a bed or pillow, which blocks the vents. If the battery swells, stop using it and take it to a recycling point. Keep drinks away from the keyboard.',
    quiz: [
      ['谁是电脑的“大脑”？|What is the computer’s “brain”?', ['处理器 CPU|The processor (CPU)', '屏幕|The screen', '风扇|The fan'], 0, '它一步一步执行程序。|It carries out the program step by step.'],
      ['关机后哪里还记得你的照片？|Where are photos kept when it is off?', ['内存|Memory', '固态硬盘|The SSD', '键盘|The keyboard'], 1, '硬盘不通电也能保存。|The SSD keeps data without power.'],
      ['为什么玩大游戏时风扇变响？|Why is the fan louder in big games?', ['风扇想听音乐|It likes the music', '屏幕太亮|The screen is bright', 'CPU 更热|The chips get hotter'], 2, '更多计算产生更多热。|More computing makes more heat.']
    ],
    wiki: ['Laptop', '笔记本电脑'], media: 'laptop computer',
    ctrl: { n: '正在做|What it is doing', min: 0, max: 3, step: 1, val: 1, names: ['休息|Idle', '写作业|Homework', '看影片|Video', '玩大游戏|Big game'] },
    out: function (v) { return [['功率|Power', '约 ' + [5, 10, 16, 70][v] + ' W|about ' + [5, 10, 16, 70][v] + ' W'], ['芯片温度|Chip', '约 ' + [38, 45, 55, 85][v] + '°C|about ' + [38, 45, 55, 85][v] + '°C'], ['电池可用|Battery lasts', ['约 12 小时|about 12 h', '约 7 小时|about 7 h', '约 4.5 小时|about 4.5 h', '约 1 小时|about 1 h'][v]]]; },
    chain: ['电池|Battery', '按键|Key press', '计算|Computing', '画面和热|Picture and heat'],
    view: { cam: [1.9, 3.7, 6.5], at: [0, 1.05, 0.1] },
    steps: [
      { c: '充电器把市电变成低压直流电，给电池充电。|The charger turns mains into low-voltage direct current and fills the battery.', chain: 0, cam: [2.0, 3.6, 7.4], at: [0, 1.05, -0.3] },
      { c: '打开后，电池把电送到主板上的每个零件。|Switched on, the battery feeds every part on the main board.', chain: 0, xray: true, cam: [1.3, 5.2, 4.4], at: [0, 0.3, 0.3] },
      { c: '按键的信号跑到 CPU，CPU 和内存、硬盘来回传资料，算出结果。|A key’s signal runs to the CPU, which swaps data with the memory and the SSD to work out the result.', chain: 2, xray: true, cam: [0.7, 4.5, 2.9], at: [0.05, 0.25, 0.15] },
      { c: 'CPU 发热，铜热管把热带到风扇，热风从旁边吹出去。|The CPU heats up. Copper pipes carry the heat to the fan, and warm air blows out at the side.', chain: 3, xray: true, cam: [-2.3, 3.9, 3.3], at: [-0.5, 0.25, -0.1] },
      { c: '结果画在屏幕上，每秒更新 60 次。换个工作，看看风扇和温度。|The result is drawn on the screen, renewed about 60 times a second. Try another job and watch the fan and heat.', chain: 3 }
    ],
    sound: 'fan', loud: function (S) { return S.k * [0.03, 0.08, 0.2, 0.7][S.v]; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#c99a66', paint: '#dfe8ef' });
      var al = M.metal('#c3c9d1', { roughness: 0.42, metalness: 0.75 }), g = K.group([0, 0.06, 0.35]);
      K.box(3.3, 0.17, 2.15, al, [0, 0.09, 0], { p: g, r: 0.06, shell: true }); [-1.4, 1.4].forEach(function (x) { [-0.9, 0.9].forEach(function (z) { K.cyl(0.07, 0.07, 0.05, M.rubber(), [x, -0.02, z], { p: g }); }); });
      K.box(2.95, 0.012, 0.98, M.matte('#2b3038'), [0, 0.178, -0.32], { p: g, r: 0, shell: true });
      var keys = []; for (var r = 0; r < 5; r++) { var n = r === 4 ? 7 : 13, x = -1.42, un = 2.84 / 13; for (var i = 0; i < n; i++) { var w = r === 4 && i === 3 ? un * 5 : un * (r === 4 && i > 0 && i !== 3 ? 1.33 : 1.33); if (r < 4) w = un; else w = i === 3 ? un * 5 : un * 8 / 6; keys.push(K.box(w * 0.86, 0.045, 0.158, M.plastic('#3d434e'), [x + w / 2, 0.2, -0.71 + r * 0.195], { p: g, r: 0.015, cast: false, shell: true })); x += w; } }
      K.box(1.05, 0.008, 0.6, M.metal('#b2b9c3', { roughness: 0.3 }), [0, 0.18, 0.63], { p: g, r: 0, shell: true });
      var lid = K.group([0, 0.16, -1.05], { p: g, rx: -0.28 }); K.box(3.3, 2.15, 0.07, al, [0, 1.08, 0], { p: lid, r: 0.03 }); K.box(3.2, 2.05, 0.02, M.black(), [0, 1.08, 0.035], { p: lid, r: 0.009 }); K.cyl(0.055, 0.055, 2.5, M.metal('#6b727d'), [0, 0, 0], { p: lid, rz: PI / 2 }); K.ball(0.022, M.gloss('#3a4a6a'), [0, 2.05, 0.05], { p: lid });
      var txt = '小猫坐在窗边看下雨。The cat sits by the window and watches the rain. 1 + 1 = 2  ';
      K.screen(3.02, 1.84, function (x, w, h, S) {
        if (!S.on) { x.fillStyle = '#12151c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#37d67a'; x.lineWidth = 6; x.strokeRect(w / 2 - 60, h / 2 - 30, 120, 60); x.fillStyle = '#37d67a'; x.fillRect(w / 2 + 62, h / 2 - 12, 9, 24); x.fillRect(w / 2 - 52, h / 2 - 22, 104 * frac(S.t * 0.25), 44); return; }
        if (S.v === 2) { tvPic(x, w, h, S.t, 2); return; } if (S.v === 3) { game(x, w, h, S.t); return; }
        var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5bb0e8'); g.addColorStop(1, '#7be0b8'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffffcc'; x.fillRect(w * 0.2, h - 34, w * 0.6, 26); ['#e8508a', '#ffb02e', '#3f7bff', '#2f9e62', '#8b5cf6'].forEach(function (c, i) { x.fillStyle = c; x.fillRect(w * 0.27 + i * 46, h - 31, 21, 21); });
        if (S.v === 0) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 90px system-ui'; x.fillText('10:' + (10 + Math.floor(S.t / 5) % 50), w / 2, h * 0.45); return; }
        x.fillStyle = '#fff'; x.fillRect(w * 0.1, h * 0.07, w * 0.8, h * 0.76); x.fillStyle = '#3f7bff'; x.fillRect(w * 0.1, h * 0.07, w * 0.8, 24); x.fillStyle = '#222a36'; x.font = '26px system-ui'; var m = Math.floor(S.t * 7) % (txt.length * 1.0 + 12), s = txt.slice(0, m), y = h * 0.27, l = ''; for (var i = 0; i < s.length; i++) { l += s[i]; if (x.measureText(l).width > w * 0.68) { x.fillText(l, w * 0.14, y); y += 38; l = ''; } } x.fillText(l + (frac(S.t * 1.5) < 0.5 ? '|' : ''), w * 0.14, y);
      }, [0, 1.1, 0.047], { p: lid });
      /* inside the base */
      var pc = K.pcb(2.3, 0.85, [0.3, 0.06, -0.5], { p: g }); for (i = 0; i < 4; i++) { K.box(0.68, 0.09, 0.85, M.gloss('#2c313b'), [-1.1 + i * 0.735, 0.08, 0.5], { p: g }); K.text('3.7V', 0.36, 0.14, [-1.1 + i * 0.735, 0.128, 0.5], { p: g, rx: -PI / 2, color: '#8fe3b4' }); }
      var cpu = K.box(0.36, 0.05, 0.36, M.glow('#ff6a1f', 0.05), [0.0, 0.12, -0.5], { p: g }); cpu.material.color.set('#8c96a5'); var hot = K.glow([0, 0.2, -0.5], '#ff5a1f', 1.2, { p: g });
      [0, 0.09].forEach(function (d) { K.tube([[0.12, 0.155, -0.5 - d], [-0.4, 0.155, -0.5 - d], [-0.8, 0.14, -0.86 + d * 0.3], [-1.35, 0.13, -0.9 + d * 0.3]], 0.03, M.copper(), { p: g }); });
      var fan = K.group([-1.12, 0.11, -0.48], { p: g, rx: -PI / 2 }), bl = K.blades(13, 0.09, 0.29, 0.1, 0.9, M.plastic('#20242c'), null, { p: fan }); K.cyl(0.1, 0.1, 0.07, M.gloss('#4c5563'), null, { p: fan, rx: PI / 2 }); K.torus(0.32, 0.02, M.black(), null, { p: fan });
      var ram = K.box(0.62, 0.04, 0.26, M.plastic('#1b7f4c'), [0.62, 0.1, -0.3], { p: g }); for (i = 0; i < 4; i++) K.box(0.11, 0.03, 0.16, M.black(), [0.39 + i * 0.15, 0.13, -0.3], { p: g }); var ssd = K.box(0.68, 0.04, 0.2, M.gloss('#273a6b'), [1.05, 0.1, -0.72], { p: g }); K.box(0.2, 0.03, 0.14, M.black(), [0.9, 0.13, -0.72], { p: g });
      [-1.45, 1.45].forEach(function (x) { K.box(0.16, 0.08, 0.5, M.matte('#15181e'), [x, 0.09, 0.2], { p: g }); });
      var on = function (S) { return S.on; }, d2 = function (S) { return S.step >= 2; };
      K.flow([[-1.1, 0.16, 0.5], [0.0, 0.16, 0.5], [0.0, 0.16, -0.3]], { p: g, size: 0.15, when: on }); K.flow([[1.1, 0.16, 0.5], [1.1, 0.16, -0.6], [0.7, 0.16, -0.6]], { p: g, size: 0.15, when: on });
      K.flow([[0.1, 0.17, -0.45], [0.62, 0.17, -0.3]], { p: g, size: 0.13, color: '#37b6ff', n: 7, when: d2 }); K.flow([[1.05, 0.17, -0.72], [0.1, 0.17, -0.58]], { p: g, size: 0.13, color: '#c06bff', n: 7, when: d2 });
      K.flow([[0, 0.17, -0.55], [0, 0.2, -1.03], [0, 0.75, -1.18]], { p: g, size: 0.14, color: '#a56bff', when: d2 });
      var ks = new T.Vector3(); K.particles(6, '#37d6ff', 0.15, function (i, v, S) { if (S.step < 2 || S.v === 0) return false; var u = frac(S.t * 1.2 - i * 0.07); v.copy(ks).lerp(cpu.position, u); v.y = 0.24; }, { tex: 'spark', p: g }).material.depthTest = false;
      K.wind([-1.6, 0.2, -0.1], [-1, 0.25, 0], function (S) { return S.k * [0, 0.15, 0.4, 1][S.v]; }, { n: 20, spread: 0.16, len: 0.7, color: '#f0633c' });
      /* charger brick */
      K.mains([0.95, 1.0, -2.94], [[1.0, 0.3, -2.7], [1.7, 0.1, -2.2], [2.0, 0.1, -1.6]]); K.box(0.4, 0.2, 0.7, M.black(), [2.0, 0.1, -1.3]); K.tube([[2.0, 0.1, -0.95], [2.05, 0.05, -0.4], [1.95, 0.08, 0.05], [1.68, 0.14, 0.1]], 0.025, M.rubber()); K.flow([[2.0, 0.1, -0.95], [2.05, 0.05, -0.4], [1.95, 0.08, 0.05], [1.68, 0.14, 0.1]], { sharp: false, size: 0.13, when: function () { return true; } });
      var ang = 0, ht = 0, kd = -1;
      K.on(function () {
        var f = [0.05, 0.18, 0.4, 1][S.v]; ang += S.dt * S.k * f * 26; bl.rotation.z = ang; ht += (S.k * f - ht) * Math.min(1, S.dt * 1.5 + (S.force ? 0.3 : 0)); cpu.material.emissiveIntensity = 0.05 + ht * 1.4; hot.material.opacity = S.xray ? 0.1 + ht * 0.7 : 0;
        var typ = S.on && (S.v === 1 || S.v === 3), q = Math.floor(S.t * 5); kd = typ && frac(S.t * 5) < 0.6 ? Math.floor(rnd(q) * keys.length) : -1; for (var i = 0; i < keys.length; i++) keys[i].position.y = i === kd ? 0.175 : 0.2; ks.copy(keys[Math.floor(rnd(Math.floor(S.t * 1.2)) * keys.length)].position);
      });
      K.label('CPU', cpu, { xray: true }); K.label('电池|Battery', [-0.7, 0.3, 1.0], { xray: true }); K.label('内存|Memory', ram, { xray: true, from: 2 }); K.label('固态硬盘|SSD', ssd, { xray: true, from: 2 }); K.label('风扇|Fan', fan, { xray: true }); K.label('热管|Heat pipe', [-0.4, 0.3, -0.35], { xray: true, from: 3 });
    }
  });

  /* ================= smartphone ================= */
  H.item({
    id: 'smartphone', room: 'digital', e: '📱', n: '智能手机|Smartphone',
    what: '放在口袋里的小电脑，能打电话、上网、拍照、导航。|A pocket computer that can phone, go online, take photos and find the way.',
    how: '玻璃下面有一张看不见的细线网，带着微弱的电。手指能导电，一碰就“吸走”一点点电，芯片查出是哪条横线和竖线，就知道你点在哪里。处理器运行应用，天线用无线电和基站、Wi‑Fi 联系，电池负责供电。|Under the glass is a grid of fine see-through lines with a weak charge. Your finger conducts electricity, so a touch draws a little charge away. The chip finds which row and column changed and knows where you tapped. The processor runs the app, antennas talk by radio to phone masts and Wi-Fi, and the battery powers it all.',
    nums: [['电池|Battery', '约 4000–5000 mAh|about 4000–5000 mAh'], ['触控检查|Touch checks', '每秒约 120 次以上|120 or more a second'], ['充满一次电|One full charge', '约 0.02 度|about 0.02 kWh']],
    year: 1992, place: ['美国拉斯维加斯|Las Vegas, USA', 36.17, -115.14],
    hist: '早期带触摸屏的智能手机原型在展览会上亮相，两年后上市，能打电话、收发邮件和记日程。|An early smartphone prototype with a touch screen was shown at a trade fair here. It went on sale two years later and could phone, handle e-mail and keep a diary.',
    facts: ['戴普通手套按不动屏幕，因为布不导电。|Ordinary gloves do not work on the screen because cloth does not conduct.', '一部手机里有约 60 种元素，旧手机应该回收。|A phone holds about 60 different elements, so old ones should be recycled.'],
    safety: '不要在枕头下或被子里充电；电池鼓起、发烫要停用。走路和过马路时不看手机，睡前少看屏幕。|Do not charge it under a pillow or blanket, and stop using it if the battery swells or gets hot. Do not look at it while walking or crossing roads, and use it less before bed.',
    quiz: [
      ['手机怎样知道你点哪里？|How does it know where you tap?', ['手指改变了网线上的电|Your finger changes the charge on the grid', '摄像头在看|The camera watches', '听声音|It listens'], 0, '横线和竖线的交点就是位置。|The crossing row and column give the spot.'],
      ['手机用什么和基站联系？|How does it talk to phone masts?', ['细绳|String', '无线电|Radio', '红外灯|Infrared lamps'], 1, '天线藏在机身边缘。|The antennas hide in the edges.'],
      ['为什么戴棉手套点不动？|Why do cotton gloves not work?', ['太重|Too heavy', '太冷|Too cold', '棉布不导电|Cotton does not conduct'], 2, '屏幕感觉不到手指的电。|The screen cannot sense your finger’s charge.']
    ],
    wiki: ['Smartphone', '智能手机'], media: 'smartphone',
    ctrl: { n: '用什么应用|App in use', min: 0, max: 3, step: 1, val: 2, names: ['待机|Standby', '发消息|Messages', '地图导航|Map', '看影片|Video'] },
    out: function (v) { return [['功率|Power', ['约 0.05 W|about 0.05 W', '约 1 W|about 1 W', '约 3 W|about 3 W', '约 2 W|about 2 W'][v]], ['电池可用|Battery lasts', ['约 2–3 天|about 2–3 days', '约 15 小时|about 15 h', '约 5–6 小时|about 5–6 h', '约 8 小时|about 8 h'][v]], ['在用|Using', ['少量无线电|a little radio', '触控、无线电|touch, radio', '卫星定位、屏幕|GPS, screen', '屏幕、Wi‑Fi|screen, Wi-Fi'][v]]]; },
    chain: ['电池|Battery', '触控信号|Touch signal', '计算|Computing', '无线电|Radio'],
    view: { cam: [2.2, 2.8, 7.4], at: [0, 1.9, 0] },
    steps: [
      { c: '手机里的电池一直在供电，等着你来点它。|The battery inside is always ready, waiting for you to tap.', chain: 0 },
      { c: '手指一碰，玻璃下的细线网就少了一点电，芯片立刻知道点在哪里。|Touch the glass and the grid of fine lines loses a little charge there. The chip knows the spot at once.', chain: 1, cam: [1.9, 2.8, 5.0], at: [0.1, 2.1, 0.3] },
      { c: '拆开一层层看：玻璃和触控网、屏幕、主板和电池、后盖和镜头。|Layer by layer: glass with the touch grid, screen, main board and battery, then the back with the cameras.', chain: 2, xray: true, cam: [5.7, 3.1, 4.6], at: [0, 1.85, 0.2] },
      { c: '电池供电，处理器运行应用，把结果送到屏幕。|The battery feeds the processor, which runs the app and sends the result to the screen.', chain: 2, xray: true, cam: [3.9, 2.9, 4.6], at: [0, 1.95, -0.1] },
      { c: '天线用无线电和基站来回传资料，消息、地图和影片就来了。|The antennas swap data with the mast by radio, and messages, maps and videos arrive.', chain: 3 }
    ],
    sound: 'beep', loud: function (S) { return S.step === 1 ? 0.35 : 0; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#d2a878', paint: '#d9ecf2' });
      var W = 1.72, HH = 3.35, g = K.group([-0.15, 1.92, 0], { rx: -0.1 });
      K.box(1.4, 0.2, 1.1, M.wood('#9a6b40'), [-0.15, 0.1, 0.05], { r: 0.08 }); K.box(1.2, 0.35, 0.12, M.wood('#9a6b40'), [-0.15, 0.3, -0.28], { rx: -0.1 });
      var L = []; for (var i = 0; i < 4; i++) L.push(K.group([0, 0, 0], { p: g }));
      var bk = M.gloss('#4c7fc4');
      /* 0 back with cameras */
      K.box(W, HH, 0.05, bk, [0, 0, -0.075], { p: L[0], r: 0.024 }); K.box(0.62, 0.72, 0.05, M.gloss('#3c6aa8'), [0.42, 1.15, -0.11], { p: L[0], r: 0.02 }); [[0.28, 1.32], [0.55, 1.32], [0.28, 1.0]].forEach(function (q) { K.cyl(0.11, 0.11, 0.09, M.chrome(), [q[0], q[1], -0.13], { p: L[0], rx: PI / 2 }); K.ball(0.08, M.gloss('#152038'), [q[0], q[1], -0.165], { p: L[0], s: [1, 1, 0.4] }); }); K.spiral([0, 0, 0], 0.2, 0.5, 8, 0.012, M.copper(), { p: (function () { var q = K.group([0, -0.2, -0.045], { p: L[0], rx: PI / 2 }); return q; })() });
      /* 1 frame with board and battery */
      [-1, 1].forEach(function (s) { K.box(0.06, HH, 0.15, M.metal('#aeb7c3'), [s * (W / 2), 0, 0], { p: L[1] }); K.box(W, 0.06, 0.15, M.metal('#aeb7c3'), [0, s * HH / 2, 0], { p: L[1] }); }); K.box(0.03, 0.4, 0.07, M.metal('#8c96a5'), [W / 2 + 0.035, 0.6, 0], { p: L[1] });
      var inn = K.group(null, { p: L[1] }); K.box(W - 0.06, HH - 0.06, 0.012, M.matte('#39404b'), [0, 0, -0.03], { p: inn, r: 0 }); K.pcb(1.5, 0.95, [0, 1.08, -0.01], { p: inn, rx: PI / 2 }); var bat = K.box(1.25, 1.55, 0.06, M.gloss('#20252e'), [0, -0.3, 0.0], { p: inn }); K.text('3.85 V   4500 mAh', 1.0, 0.16, [0, -0.3, 0.034], { p: inn, color: '#8fe3b4' }); var cpu = K.box(0.36, 0.36, 0.05, M.glow('#ff8a1f', 0.05), [-0.18, 1.08, 0.05], { p: inn }); cpu.material.color.set('#525c6b'); K.box(0.5, 0.28, 0.05, M.black(), [0.0, -1.38, 0], { p: inn }); K.cyl(0.08, 0.08, 0.05, M.brass(), [0.55, -1.4, 0], { p: inn, rx: PI / 2 });
      K.tube([[-0.75, 1.2, 0.02], [-0.78, 1.55, 0.02], [0.2, 1.58, 0.02]], 0.02, M.brass(), { p: inn }); K.tube([[0.78, -0.9, 0.02], [0.78, -1.55, 0.02], [0.2, -1.58, 0.02]], 0.02, M.brass(), { p: inn });
      K.flow([[0, -0.3, 0.06], [0, 0.5, 0.06], [-0.18, 1.0, 0.09]], { p: inn, size: 0.15, when: function (S) { return S.on && S.xray; } });
      K.flow([[-0.18, 1.08, 0.1], [0.4, 1.0, 0.1], [0.5, 1.45, 0.05]], { p: inn, size: 0.13, color: '#37b6ff', when: function (S) { return S.on && S.xray; } });
      /* 2 display, 3 touch glass */
      var tap = [0, 0], tk = 0;
      K.box(W - 0.05, HH - 0.05, 0.02, M.black(), [0, 0, 0.05], { p: L[2], r: 0 });
      K.screen(W - 0.14, HH - 0.14, function (x, w, h, S) {
        var v = S.v, i; if (v === 0) { x.fillStyle = '#0c1020'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8eefc'; x.textAlign = 'center'; x.font = '300 150px system-ui'; x.fillText('10:28', w / 2, h * 0.3); }
        else if (v === 1) { x.fillStyle = '#eef3f8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f9e8f'; x.fillRect(0, 0, w, 120); var ms = ['吃饭了吗？', 'Yes! 😀', '周末去公园', 'Bring the ball ⚽', '好啊！👍', 'See you!']; x.font = '38px system-ui'; var n = 1 + Math.floor(S.t * 0.7) % 7; for (i = 0; i < Math.min(n, 6); i++) { var me = i % 2, wd = x.measureText(ms[i]).width + 50; x.fillStyle = me ? '#a9ecd0' : '#fff'; x.fillRect(me ? w - wd - 26 : 26, 160 + i * 125, wd, 84); x.fillStyle = '#26303c'; x.fillText(ms[i], (me ? w - wd - 26 : 26) + 25, 215 + i * 125); } }
        else if (v === 2) { x.fillStyle = '#dcebd5'; x.fillRect(0, 0, w, h); x.fillStyle = '#a5d2f0'; x.beginPath(); x.ellipse(w * 0.85, h * 0.25, 130, 220, 0.4, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 34; [[0, 0.2, 1, 0.42], [0, 0.75, 1, 0.62], [0.25, 0, 0.35, 1], [0.7, 0, 0.62, 1]].forEach(function (q) { x.beginPath(); x.moveTo(q[0] * w, q[1] * h); x.lineTo(q[2] * w, q[3] * h); x.stroke(); }); x.strokeStyle = '#2f7bff'; x.lineWidth = 18; x.beginPath(); x.moveTo(w * 0.34, h * 0.93); x.lineTo(w * 0.315, h * 0.695); x.lineTo(w * 0.65, h * 0.665); x.lineTo(w * 0.68, h * 0.3); x.stroke(); var u = frac(S.t * 0.09) * 3, a = [[0.34, 0.93], [0.315, 0.695], [0.65, 0.665], [0.68, 0.3]], q = Math.floor(u), f = u - q; x.fillStyle = '#fff'; x.beginPath(); x.arc(lerp(a[q][0], a[q + 1][0], f) * w, lerp(a[q][1], a[q + 1][1], f) * h, 30, 0, 7); x.fill(); x.fillStyle = '#2f7bff'; x.beginPath(); x.arc(lerp(a[q][0], a[q + 1][0], f) * w, lerp(a[q][1], a[q + 1][1], f) * h, 21, 0, 7); x.fill(); x.fillStyle = '#e0383e'; x.beginPath(); x.arc(w * 0.68, h * 0.265, 26, 0, 7); x.fill(); }
        else { x.fillStyle = '#10131c'; x.fillRect(0, 0, w, h); x.save(); x.translate(0, h * 0.2); tvPic(x, w, w * 0.6, S.t, 0); x.restore(); for (i = 0; i < 3; i++) { x.fillStyle = ['#e8508a', '#3f7bff', '#ffb02e'][i]; x.fillRect(24, h * 0.55 + i * 150, 190, 118); x.fillStyle = '#4b5466'; x.fillRect(236, h * 0.565 + i * 150, 230, 22); x.fillRect(236, h * 0.6 + i * 150, 150, 18); } }
        x.fillStyle = v === 0 || v === 3 ? '#fff' : '#26303c'; x.font = '600 34px system-ui'; x.textAlign = 'left'; x.fillText('10:28', 26, 44); x.textAlign = 'right'; x.fillText('▂▄▆  82%', w - 26, 44); if (v === 1) x.textAlign = 'left';
      }, [0, 0, 0.062], { p: L[2] });
      K.box(W, HH, 0.018, M.glass('#dff1ff', 0.1), [0, 0, 0.078], { p: L[3], r: 0 }); 
      var gridM = K.screen(W - 0.1, HH - 0.1, function (x, w, h, S) { x.clearRect(0, 0, w, h); var px = (tap[0] / (W - 0.1) + 0.5) * w, py = (0.5 - tap[1] / (HH - 0.1)) * h, i, d; for (i = 0; i <= 12; i++) { d = tk * Math.exp(-Math.pow((i / 12 * w - px) / 30, 2)); x.strokeStyle = d > 0.2 ? 'rgba(255,60,90,1)' : 'rgba(40,120,220,.55)'; x.lineWidth = 3 + d * 8; x.beginPath(); x.moveTo(i / 12 * w, 0); x.lineTo(i / 12 * w, h); x.stroke(); } for (i = 0; i <= 24; i++) { d = tk * Math.exp(-Math.pow((i / 24 * h - py) / 30, 2)); x.strokeStyle = d > 0.2 ? 'rgba(255,60,90,1)' : 'rgba(40,120,220,.55)'; x.lineWidth = 3 + d * 8; x.beginPath(); x.moveTo(0, i / 24 * h); x.lineTo(w, i / 24 * h); x.stroke(); } x.strokeStyle = 'rgba(255,60,90,' + tk + ')'; x.lineWidth = 6; x.beginPath(); x.arc(px, py, 40 + (1 - tk) * 60, 0, 7); x.stroke(); }, [0, 0, 0.092], { p: L[3] }); gridM.material.transparent = true; gridM.material.depthWrite = false;
      /* pointing hand */
      var fin = K.group([0, 0, 0], { p: g }), sk = M.matte(SKIN); K.tube([[0, 0, 0.1], [0.22, -0.2, 0.42], [0.62, -0.62, 0.72]], 0.125, sk, { p: fin }); K.ball(0.125, sk, [0, 0, 0.1], { p: fin }); K.ball(0.38, sk, [0.92, -0.95, 0.75], { p: fin, s: [1, 1.1, 0.7] }); [0, 1, 2].forEach(function (i) { K.tube([[0.75 - i * 0.05, -0.95 - i * 0.17, 0.75], [0.5, -0.92 - i * 0.18, 0.72], [0.52, -0.98 - i * 0.18, 0.95]], 0.1, sk, { p: fin }); }); K.rod([1.0, -1.1, 0.78], [1.9, -2.2, 1.3], 0.24, sk, { p: fin });
      /* mast behind */
      var tw = K.group([1.55, 0, -2.3]); K.cyl(0.05, 0.1, 3.3, M.metal('#dfe3e8'), [0, 1.65, 0], { p: tw }); [0, 1, 2].forEach(function (i) { K.box(0.12, 0.55, 0.08, M.white(), [Math.sin(i * 2.09) * 0.2, 3.1, Math.cos(i * 2.09) * 0.2], { p: tw, ry: i * 2.09 }); });
      K.waves([0.45, 3.45, -0.2], { axis: 'z', r0: 0.1, r1: 0.75, move: [1.0, -0.3, -2.0], n: 4, speed: 0.6, color: '#2f7bff', when: function (S) { return S.step >= 4; } }); K.waves([1.55, 3.1, -2.1], { axis: 'z', r0: 0.1, r1: 0.9, move: [-1.1, 0.25, 1.9], n: 4, speed: 0.5, color: '#27b36a', when: function (S) { return S.step >= 4; } });
      var e = 0;
      K.on(function () {
        var t = S.step === 2 ? 1 : S.step === 3 ? 0.75 : S.xray ? 0.7 : 0; e += (t - e) * (S.force ? 1 : Math.min(1, S.dt * 2.5)); L[0].position.z = -e * 0.75; L[1].position.z = -e * 0.15; L[2].position.z = e * 0.55; L[3].position.z = e * 1.15; inn.visible = e > 0.03;
        var c = S.t * 0.6, q = Math.floor(c), f = frac(c), down = f < 0.45 ? 1 : 0; tap[0] = -0.45 + rnd(q) * 0.8; tap[1] = -0.7 + rnd(q + 5) * 1.6; var act = S.step === 1; tk += ((act && down ? 1 : 0) - tk) * Math.min(1, S.dt * 9 + (S.force ? 0.5 : 0)); fin.visible = act; fin.position.x += (tap[0] - fin.position.x) * Math.min(1, S.dt * 9 + (S.force ? 1 : 0)); fin.position.y += (tap[1] - fin.position.y) * Math.min(1, S.dt * 9 + (S.force ? 1 : 0)); fin.position.z = down ? 0 : 0.25; gridM.visible = act || e > 0.05;
        cpu.material.emissiveIntensity = 0.05 + S.k * [0.05, 0.35, 0.9, 0.7][S.v];
      });
      K.label('触控网|Touch grid', [0.6, 3.6, 1.0], { from: 2, to: 2 }); K.label('屏幕|Screen', [0.4, 3.0, 0.5], { from: 2, to: 2 }); K.label('电池|Battery', bat, { xray: true }); K.label('处理器|Processor', cpu, { xray: true, from: 2 }); K.label('镜头|Cameras', [0.3, 3.1, -0.9], { from: 2, to: 3, xray: true }); K.label('基站|Phone mast', [1.55, 2.6, -2.3], { from: 4 });
    }
  });

  /* ================= router ================= */
  H.item({
    id: 'router', room: 'digital', e: '📶', n: '无线路由器|Wi-Fi router',
    what: '把家里那条网线变成无线电，让很多设备一起上网。|It turns the one internet cable into radio waves so many devices can go online together.',
    how: '网络资料被切成一小包一小包，每包都写着要送给谁，像寄信一样。光纤或网线把它们送到路由器，路由器的芯片看清地址，再让天线用 2.4 GHz 或 5 GHz 的无线电把小包轮流送给每台设备。设备越多，每台分到的速度就越少。|Internet data is cut into small packets, each marked with who it is for, like letters. A fibre or cable brings them to the router. Its chip reads each address and the antennas send the packets in turn to the right device by radio at 2.4 or 5 GHz. The more devices, the smaller each one’s share of the speed.',
    nums: [['无线电|Radio bands', '2.4 / 5 / 6 GHz'], ['功率|Power', '约 6–15 W|about 6–15 W'], ['室内覆盖|Indoor reach', '约 10–30 m|about 10–30 m'], ['一年用电|Energy a year', '约 50–130 度|about 50–130 kWh']],
    year: 1971, place: ['美国檀香山|Honolulu, USA', 21.31, -157.86],
    hist: '夏威夷大学的诺曼·艾布拉姆森（Norman Abramson）等人启用 ALOHAnet，用无线电在岛屿之间传送资料包。Wi‑Fi 标准在 1997 年才出现。|Norman Abramson and colleagues at the University of Hawaii started ALOHAnet, which sent data packets between islands by radio. The Wi-Fi standard came in 1997.',
    facts: ['微波炉也用 2.4 GHz 左右，所以开微波炉时旧的 Wi‑Fi 可能变慢。|Microwave ovens also work near 2.4 GHz, so older Wi-Fi may slow down while one is on.', '5 GHz 比较快，但比较难穿墙。|5 GHz is faster but passes through walls less well.'],
    safety: '放在高处、通风的地方，不要盖布或叠东西。设一个长一点的密码，不要用出厂密码。打雷厉害时可以拔掉电源和网线。|Keep it up high in open air with nothing on top. Set a long password instead of the factory one. In a strong thunderstorm unplug its power and network cables.',
    quiz: [
      ['资料怎样送给正确的设备？|How does data reach the right device?', ['每包都写着地址|Each packet carries an address', '靠颜色|By colour', '靠运气|By luck'], 0, '路由器像邮差，看地址送信。|The router reads addresses like a postman.'],
      ['设备变多，会怎样？|What happens with more devices?', ['每台更快|Each gets faster', '每台分到的变少|Each gets a smaller share', '路由器变大|The router grows'], 1, '大家一起分一条网线的速度。|They share the speed of one cable.'],
      ['路由器放哪里最好？|Where is the best place for it?', ['金属柜里|In a metal cabinet', '床底下|Under a bed', '高处、房子中间|High up, mid-house'], 2, '少一点障碍，信号更好。|Fewer obstacles means a better signal.']
    ],
    wiki: ['Wireless router', '无线路由器'], media: 'wireless router',
    ctrl: { n: '连接的设备|Devices connected', min: 1, max: 4, step: 1, val: 3, unit: ' 台' , names: ['1', '2', '3', '4'] },
    out: function (v) { return [['每台大约分到|Each gets about', Math.round(500 / v) + ' Mbps'], ['总速度|Total speed', '500 Mbps'], ['下载一部电影|One film (4 GB)', '约 ' + Math.round(4 * 8000 / (500 / v)) + ' 秒|about ' + Math.round(4 * 8000 / (500 / v)) + ' s']]; },
    chain: ['电能|Electricity', '网络资料包|Data packets', '芯片分派|Sorting', '无线电|Radio', '上网|Online'],
    view: { cam: [1.5, 4.1, 7.1], at: [0, 1.4, 0] },
    steps: [
      { c: '电源线给路由器供电，墙上的光纤带来网络资料。|A power cable feeds the router and a fibre from the wall brings the internet data.', chain: 0 },
      { c: '光纤里的资料切成一小包一小包，一闪一闪跑进路由器。|The data in the fibre is cut into little packets that flash into the router.', chain: 1, cam: [2.3, 3.3, 4.3], at: [0.3, 1.6, -1.1] },
      { c: '芯片看清每包的地址，决定送给谁，再传到天线。|The chip reads the address on every packet, decides who gets it and passes it to the antennas.', chain: 2, xray: true, cam: [0.7, 4.0, 2.7], at: [0, 1.55, -0.7] },
      { c: '天线里的电流快速振动，发出无线电波，穿过空气和薄墙。|Current shakes back and forth very fast in the antennas and sends out radio waves through air and thin walls.', chain: 3, xray: true, cam: [1.9, 3.7, 5.2], at: [0, 1.9, -0.4] },
      { c: '每台设备只收自己的小包（不同颜色）。增加设备，看看速度怎么分。|Each device takes only its own packets (different colours). Add devices and see how the speed is shared.', chain: 4 }
    ],
    sound: 'hum', loud: function (S) { return 0.12 * S.k; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#cda071', paint: '#e4e9f3' });
      K.box(2.7, 1.25, 1.2, M.wood('#8f6239'), [0, 0.625, -0.95]); K.box(1.2, 0.95, 0.03, M.wood('#a87848'), [-0.62, 0.62, -0.35]); K.box(1.2, 0.95, 0.03, M.wood('#a87848'), [0.62, 0.62, -0.35]);
      var g = K.group([0, 1.27, -0.9]), bd = M.gloss('#f1f3f7'), dk = M.gloss('#2c3547');
      K.extrude([[-1.1, 0], [1.1, 0], [1.02, 0.34], [-1.02, 0.34]], 0.95, bd, [0, 0.05, 0], { p: g, shell: true, bevel: 0.05 }); K.box(1.9, 0.02, 0.6, dk, [0, 0.4, 0], { p: g, r: 0.009, shell: true }); for (var i = 0; i < 12; i++) K.box(0.03, 0.02, 0.34, M.matte('#11151c'), [-0.55 + i * 0.1, 0.412, 0], { p: g, r: 0, shell: true });
      var leds = []; for (i = 0; i < 6; i++) leds.push(K.led([-0.5 + i * 0.2, 0.2, 0.5], i === 0 ? '#37d67a' : '#37b6ff', 0.03, { p: g }));
      var ants = []; [[-0.95, 0.12], [-0.42, 0.04], [0.42, -0.04], [0.95, -0.12]].forEach(function (q) { var a = K.group([q[0], 0.25, -0.45], { p: g, rz: q[1] }); K.cyl(0.07, 0.07, 0.16, dk, [0, 0, 0], { p: a, rx: PI / 2 }); K.lathe([[0.06, 0], [0.075, 0.3], [0.06, 1.45], [0.035, 1.55], [0, 1.56]], dk, null, { p: a, shell: true, seg: 16 }); K.rod([0, 0, 0], [0, 0.7, 0], 0.018, M.copper(), { p: a }); K.coil([0, 0.78, 0], 0.03, 0.18, 5, 0.01, M.copper(), { p: a }); var tm = M.glow('#ff9d2f', 0.1); K.rod([0, 0.87, 0], [0, 1.4, 0], 0.018, tm, { p: a }); ants.push(tm); });
      /* inside */
      var pc = K.pcb(1.95, 0.8, [0, 0.1, 0], { p: g }); var chip = K.box(0.36, 0.07, 0.36, M.glow('#37b6ff', 0.1), [0, 0.17, 0.08], { p: g }); chip.material.color.set('#8b95a4'); [-0.6, 0.6].forEach(function (x) { K.box(0.4, 0.07, 0.3, M.metal('#d3d8df'), [x, 0.17, -0.12], { p: g }); });
      [[-0.95, -0.6], [-0.42, -0.6], [0.42, 0.6], [0.95, 0.6]].forEach(function (q) { var P = [[0, 0.24, 0.05], [q[1], 0.24, -0.1], [q[0], 0.26, -0.42]]; K.tube(P, 0.012, M.rubber('#333'), { p: g }); K.flow(P, { p: g, size: 0.12, n: 5, color: '#37b6ff', when: function (S) { return S.step >= 2; } }); });
      /* fibre and power */
      K.box(0.4, 0.5, 0.1, M.white(), [-1.35, 2.35, -2.94]); var fp = [[-1.35, 2.1, -2.85], [-1.25, 1.75, -2.5], [-0.7, 1.45, -1.9], [-0.3, 1.4, -1.4]]; K.tube(fp, 0.035, M.gloss('#ffd23b')); K.flow(fp, { sharp: false, size: 0.24, color: '#ff4fa0', n: 9, speed: 1.6, when: function (S) { return S.step >= 1; } });
      K.mains([1.35, 2.25, -2.94], [[1.35, 1.85, -2.6], [1.0, 1.4, -2.0], [0.6, 1.42, -1.4]]); K.flow([[0.6, 0.15, -0.45], [0.4, 0.2, -0.1], [0.1, 0.22, 0.05]], { p: g, size: 0.13, n: 5, when: function (S) { return S.on && S.xray; } });
      /* devices */
      var dev = [], col = ['#ff7a1f', '#1fa55a', '#7c4dff', '#e8407a'];
      function scr(p, w, h, k, pos, o) { K.screen(w, h, function (x, W, Hh, S) { if (S.v > k && S.on && S.step >= 1) { if (k === 0) tvPic(x, W, Hh, S.t, 2); else if (k === 1) game(x, W, Hh, S.t); else if (k === 2) { x.fillStyle = '#efeaff'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#7c4dff'; for (var i = 0; i < 7; i++) x.fillRect(W * 0.12 + i * W * 0.115, Hh * 0.8 - Hh * 0.5 * Math.abs(Math.sin(S.t + i)), W * 0.08, Hh * 0.5 * Math.abs(Math.sin(S.t + i))); } else tvPic(x, W, Hh, S.t, 1); } else { x.fillStyle = '#3a414d'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#8b95a4'; x.lineWidth = 16; x.beginPath(); x.moveTo(W * 0.4, Hh / 2 - W * 0.1); x.lineTo(W * 0.6, Hh / 2 + W * 0.1); x.moveTo(W * 0.6, Hh / 2 - W * 0.1); x.lineTo(W * 0.4, Hh / 2 + W * 0.1); x.stroke(); } }, pos, Object.assign({ p: p }, o || {})); }
      var d = K.group([-0.95, 0, 1.0], { ry: 0.25 }); K.box(1.45, 0.07, 0.9, M.metal('#b9c0ca'), [0, 0.05, 0.25], { p: d }); K.box(1.25, 0.01, 0.45, M.matte('#2b3038'), [0, 0.09, 0.12], { p: d, r: 0 }); var li = K.group([0, 0.08, -0.2], { p: d, rx: -0.25 }); K.box(1.45, 0.95, 0.05, M.metal('#b9c0ca'), [0, 0.48, 0], { p: li }); scr(li, 1.34, 0.84, 0, [0, 0.48, 0.028]); dev.push([-0.95, 0.75, 0.8]);
      d = K.group([1.25, 0, 1.15], { ry: -0.3 }); K.box(0.5, 0.12, 0.4, M.wood('#a87848'), [0, 0.06, 0], { p: d }); K.box(0.6, 1.15, 0.07, M.black(), [0, 0.66, 0], { p: d, rx: -0.2, r: 0.03 }); scr(d, 0.53, 1.06, 2, [0, 0.67, 0.038], { rx: -0.2 }); dev.push([0, 0, 0]); dev.push([1.25, 0.8, 1.15]);
      d = K.group([0.33, 0, 1.45], { ry: -0.05 }); K.box(0.95, 0.68, 0.06, M.white(), [0, 0.4, 0], { p: d, rx: -0.35, r: 0.028 }); scr(d, 0.84, 0.57, 1, [0, 0.41, 0.034], { rx: -0.35 }); K.box(0.4, 0.08, 0.35, M.wood('#a87848'), [0, 0.04, 0.02], { p: d }); dev[1] = [0.33, 0.5, 1.45];
      d = K.group([0, 0, 0]); K.box(0.74, 0.5, 0.05, M.black(), [-1.72, 1.55, -0.4], { p: d, ry: 0.4 }); scr(d, 0.68, 0.43, 3, [-1.71, 1.55, -0.372], { ry: 0.4 }); K.rod([-1.72, 1.32, -0.42], [-1.72, 0, -0.42], 0.035, M.metal(), { p: d }); K.cyl(0.25, 0.27, 0.04, M.metal(), [-1.72, 0.02, -0.42], { p: d }); dev.push([-1.72, 1.6, -0.35]);
      var A = [new T.Vector3(-0.42, 2.7, -1.35), new T.Vector3(0.42, 2.7, -1.35), new T.Vector3(1.1, 2.7, -1.35), new T.Vector3(-1.1, 2.7, -1.35)];
      dev.forEach(function (q, k) { K.particles(40, col[k], 0.17, function (i, v, S) { if (S.step < 3 || S.v <= k || i >= 40 / S.v + 4) return false; var n = 40 / S.v + 4, u = frac(i / n + S.t * 0.3); v.set(lerp(A[k].x, q[0], u), lerp(A[k].y, q[1], u) + Math.sin(u * PI) * 0.55, lerp(A[k].z, q[2], u)); v.x += Math.sin(u * 30) * 0.03; }, { tex: 'soft', o: 1 }); });
      K.waves([0, 2.45, -1.2], { axis: 'z', r0: 0.3, r1: 2.1, n: 6, speed: 0.5, color: '#2f7bff', move: [0, 0, 1.2], when: function (S) { return S.step >= 3; } });
      K.on(function () { leds.forEach(function (l, i) { l.set(S.on && (i === 0 || i === 1 || (i - 2 < S.v && rnd(Math.floor(S.t * 7) + i * 5) > 0.35))); }); chip.material.emissiveIntensity = S.k * (0.4 + 0.4 * Math.sin(S.t * 12)); ants.forEach(function (m, i) { m.emissiveIntensity = S.step >= 3 ? 0.4 + 0.9 * Math.abs(Math.sin(S.t * 8 + i)) : 0.1; }); });
      K.label('光纤|Fibre', [-0.9, 1.75, -2.1], { to: 1 }); K.label('芯片|Chip', chip, { xray: true }); K.label('无线电模块|Radio module', [0.7, 1.45, -1.0], { xray: true }); K.label('天线|Antenna', [0.95, 2.5, -1.35], { from: 0, to: 3 });
    }
  });

  /* ================= printer ================= */
  H.item({
    id: 'printer', room: 'digital', e: '🖨️', n: '打印机|Printer',
    what: '喷墨打印机把几百万个小墨点喷在纸上，拼成文字和图片。|An inkjet printer sprays millions of tiny ink dots on paper to build up words and pictures.',
    how: '电脑把图片变成一行行小点。滚轮拉进一张纸，打印头沿着轴左右跑。喷嘴比头发还细，里面的小电热片一瞬间把墨水烧出一个气泡，把一小滴墨推出去。青、品红、黄、黑四种墨叠在一起，就变出各种颜色。每印完一行，纸往前走一点。|The computer turns the picture into rows of dots. Rollers pull in a sheet and the print head runs left and right along a rail. Its nozzles are finer than a hair. A tiny heater in each boils the ink for an instant and the bubble pushes out one droplet. Cyan, magenta, yellow and black dots mix to give every colour. After each row the paper moves on a little.',
    nums: [['墨滴|Ink droplet', '约 2–10 皮升|about 2–10 picolitres'], ['精细度|Resolution', '约 600–4800 dpi|about 600–4800 dpi'], ['打印功率|Power printing', '约 10–30 W|about 10–30 W'], ['喷嘴|Nozzles', '几百到几千个|hundreds to thousands']],
    year: 1977, place: ['日本东京|Tokyo, Japan', 35.68, 139.69],
    hist: '据说研究员远藤一郎（Ichiro Endo）看到热烙铁碰到针筒，墨水喷了出来，想到用热来喷墨。美国的工程师也在差不多时候独立想到同样的办法。|The story goes that researcher Ichiro Endo saw a hot soldering iron touch a syringe and squirt out ink, which suggested using heat to fire droplets. Engineers in the USA had the same idea on their own at about that time.',
    facts: ['一皮升是一万亿分之一升，小得肉眼看不见。|A picolitre is a million-millionth of a litre: one droplet is too small to see.', '屏幕用红绿蓝的光混色，打印机用青、品红、黄的墨混色。|Screens mix red, green and blue light; printers mix cyan, magenta and yellow ink.'],
    safety: '打印时不要把手指、头发或领带伸进去，滚轮会夹。卡纸时先关电源再慢慢拉。墨水不要入口。|Keep fingers, hair and ties out while it prints, because the rollers can pinch. For a paper jam, switch off first and pull gently. Ink is not for the mouth.',
    quiz: [
      ['墨水怎样喷出来？|What pushes the ink out?', ['热出来的小气泡|A tiny hot bubble', '风扇|A fan', '用刷子|A brush'], 0, '气泡一胀，就推出一滴墨。|The swelling bubble pushes out one droplet.'],
      ['打印机用哪四种墨？|Which four inks are used?', ['红橙黄绿|Red, orange, yellow, green', '青、品红、黄、黑|Cyan, magenta, yellow, black', '白灰黑金|White, grey, black, gold'], 1, '叠起来能变出很多颜色。|Overlapped, they make many colours.'],
      ['照片模式为什么比较慢？|Why is photo mode slower?', ['纸太重|The paper is heavy', '墨水睡着了|The ink is asleep', '点更细更多|It prints more, finer dots'], 2, '每行来回更多次。|The head makes more passes.']
    ],
    wiki: ['Inkjet printing', '喷墨打印机'], media: 'inkjet printer',
    ctrl: { n: '打印质量|Print quality', min: 1, max: 3, step: 1, val: 2, names: ['草稿|Draft', '标准|Normal', '照片|Photo'] },
    out: function (v) { return [['一页要|One page takes', ['约 8 秒|about 8 s', '约 20 秒|about 20 s', '约 90 秒|about 90 s'][v - 1]], ['每英寸的点|Dots per inch', ['300', '600', '4800'][v - 1]], ['用墨|Ink used', ['少|little', '普通|normal', '很多|a lot'][v - 1]]]; },
    chain: ['电能|Electricity', '转动|Rotation', '热气泡|Hot bubble', '墨点成图|Dots into a picture'],
    view: { cam: [2.0, 3.9, 7.2], at: [0, 1.0, 0.35] },
    steps: [
      { c: '打印机插着电，白纸放在后面的纸架，等电脑把图片送来。|The printer is plugged in with white paper in the rear tray, waiting for a picture from the computer.', chain: 0 },
      { c: '马达转动滚轮，把一张纸拉进去。|A motor turns the rollers and pulls in one sheet of paper.', chain: 1, xray: true, cam: [3.6, 3.0, 4.2], at: [0.1, 0.85, 0] },
      { c: '皮带拉着打印头左右跑，四个墨盒装着青、品红、黄、黑。|A belt pulls the print head left and right. Its four tanks hold cyan, magenta, yellow and black.', chain: 1, xray: true, cam: [0.8, 3.4, 4.0], at: [0, 0.85, 0.1] },
      { c: '喷嘴里的电热片烧出小气泡，把墨滴推到纸上。|Tiny heaters in the nozzles make bubbles that push droplets of ink onto the paper.', chain: 2, xray: true, cam: [1.0, 1.7, 3.0], at: [0.1, 0.7, 0.1] },
      { c: '一行接一行，墨点拼成彩色图片，纸从前面慢慢出来。|Row after row the dots build a colour picture and the page slides out at the front.', chain: 3 }
    ],
    sound: 'motor', loud: function (S) { return S.k * 0.3; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { top: '#c79c6b', paint: '#e8ecf0' });
      var g = K.group([0, 0, -0.35]), wh = M.gloss('#f0f1f4'), dk = M.gloss('#3a4252');
      K.box(3.2, 0.36, 1.75, dk, [0, 0.22, 0], { p: g, r: 0.1, shell: true }); K.box(3.2, 0.42, 1.3, wh, [0, 1.12, -0.22], { p: g, r: 0.1, shell: true }); [-1, 1].forEach(function (s) { K.box(0.5, 0.75, 1.75, wh, [s * 1.35, 0.7, 0], { p: g, r: 0.1, shell: true }); }); K.box(2.3, 0.75, 0.05, dk, [0, 0.7, -0.82], { p: g, r: 0.01, shell: true });
      K.box(2.25, 0.34, 0.05, M.gloss('#5a6478'), [0, 1.0, 0.5], { p: g, rx: -0.35, shell: true }); K.box(3.05, 0.06, 1.2, M.gloss('#dfe2e8'), [0, 1.36, -0.22], { p: g, r: 0.02, shell: true });
      K.screen(0.34, 0.22, function (x, w, h, S) { x.fillStyle = '#0f2740'; x.fillRect(0, 0, w, h); x.fillStyle = '#7de8ff'; x.font = '700 200px system-ui'; x.textAlign = 'center'; x.fillText(S.on ? Math.round(prog * 100) + '%' : 'OK', w / 2, h * 0.72); }, [1.35, 0.88, 0.885], { p: g }); K.cyl(0.07, 0.07, 0.04, M.glow('#37d67a', 0.5), [1.35, 0.6, 0.88], { p: g, rx: PI / 2 });
      K.box(2.1, 0.05, 1.1, dk, [0, 0.36, 1.25], { p: g, r: 0.02 });
      /* rear tray with blank paper */
      var tray = K.group([0, 1.35, -0.86], { p: g, rx: -0.4 }); K.box(2.1, 1.3, 0.05, dk, [0, 0.5, -0.06], { p: tray }); K.box(1.72, 1.55, 0.06, M.matte('#ffffff'), [0, 0.62, 0.0], { p: tray, r: 0 });
      /* the moving sheet: bent along a path */
      var Wd = 1.7, Ln = 2.35, N = 44, prog = 0, cv = document.createElement('canvas'); cv.width = 512; cv.height = 706; var cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding;
      var art = document.createElement('canvas'); art.width = 512; art.height = 706; var ax = art.getContext('2d'); ax.fillStyle = '#fff'; ax.fillRect(0, 0, 512, 706); ax.save(); ax.beginPath(); ax.rect(30, 130, 452, 400); ax.clip(); ax.translate(30, 130); tvPic(ax, 452, 400, 9, 0); ax.restore(); ax.fillStyle = '#e8407a'; ax.font = '800 72px system-ui'; ax.textAlign = 'center'; ax.fillText('假期 HOLIDAY', 256, 92, 460); ['#00a7d8', '#e0218a', '#ffd400', '#222'].forEach(function (c, i) { ax.fillStyle = c; ax.beginPath(); ax.arc(100 + i * 104, 610, 40, 0, 7); ax.fill(); });
      var sg = new T.PlaneGeometry(Wd, Ln, 1, N), sp = sg.attributes.position, sheet = new T.Mesh(sg, new T.MeshStandardMaterial({ map: tx, roughness: 0.8, side: T.DoubleSide })); sheet.castShadow = true; sheet.frustumCulled = false; g.add(sheet);
      function path(d, o) { /* d = distance in front of the print head */ if (d > -0.45) { o[0] = 0.47 - clamp((d - 0.55) * 0.12, 0, 0.06); o[1] = d; } else { var q = -d - 0.45, c = Math.min(q, 0.5); o[0] = 0.47 + c * c * 0.75 + (q - c) * 0.92; o[1] = -0.45 - c * 0.72 - (q - c) * 0.39; } return o; }
      /* inside: rail, belt, carriage, rollers, motors */
      K.rod([-1.35, 0.98, 0.0], [1.35, 0.98, 0.0], 0.035, M.chrome(), { p: g }); K.box(2.6, 0.05, 0.03, M.rubber('#1b1e24'), [0, 1.08, -0.16], { p: g, r: 0 }); K.box(2.6, 0.05, 0.03, M.rubber('#1b1e24'), [0, 1.08, -0.24], { p: g, r: 0 }); var pl = []; [-1.3, 1.3].forEach(function (x) { pl.push(K.gear(0.09, 14, 0.08, M.brass(), [0, 0, 0], { p: K.group([x, 1.08, -0.2], { p: g, rx: PI / 2 }) })); });
      var m1 = K.motor([1.3, 0.75, -0.2], { p: g, r: 0.16, len: 0.26, axis: 'y' }), m2 = K.motor([-1.38, 0.45, -0.3], { p: g, r: 0.15, len: 0.24, axis: 'x' });
      var rl = []; [[0.54, -0.3, 0.09], [0.36, -0.3, 0.08], [0.55, 0.42, 0.07], [0.37, 0.42, 0.07]].forEach(function (q, i) { var a = K.group([0, q[0] + (i % 2 ? -0.0 : 0.03), q[1]], { p: g }); K.rod([-1.2, 0, 0], [1.2, 0, 0], 0.025, M.chrome(), { p: a }); [-0.7, 0, 0.7].forEach(function (x) { K.cyl(q[2], q[2], 0.26, M.rubber(i % 2 ? '#555d6b' : '#7a3d3d'), [x, 0, 0], { p: a, rz: PI / 2 }); K.box(0.27, 0.02, 0.03, M.white(), [x, q[2], 0], { p: a, r: 0 }); }); rl.push(a); });
      var car = K.group([0, 0.86, 0], { p: g }), CM = ['#00a7d8', '#e0218a', '#ffd400', '#23262d']; K.box(0.78, 0.12, 0.42, M.matte('#2a2f38'), [0, -0.12, 0.02], { p: car }); CM.forEach(function (c, i) { K.box(0.16, 0.36, 0.36, M.gloss(c), [-0.27 + i * 0.18, 0.1, 0.02], { p: car }); K.box(0.12, 0.06, 0.2, M.metal('#d9b25a'), [-0.27 + i * 0.18, -0.2, 0.02], { p: car, r: 0.005 }); });
      var bub = CM.map(function (c, i) { return K.glow([-0.27 + i * 0.18, -0.2, 0.15], '#ff7a1f', 0.28, { p: car }); }); K.pcb(0.55, 0.5, [1.3, 0.32, 0.45], { p: g });
      CM.forEach(function (c, i) { K.particles(9, c, 0.085, function (j, v, S) { if (S.step < 2 || !act) return false; var u = frac(S.t * 2.2 + j / 9); v.set(car.position.x - 0.27 + i * 0.18 + (rnd(j + i * 9) - 0.5) * 0.09, 0.64 - u * 0.16, (rnd(j + 20) - 0.5) * 0.16 + 0.02); }, { tex: 'drop', o: 1, p: g }); });
      K.flow([[1.3, 0.35, 0.45], [1.3, 0.6, 0.1], [1.3, 0.75, -0.2]], { p: g, size: 0.13, n: 5 }); K.flow([[1.2, 0.36, 0.4], [0.2, 0.25, 0.3], [-1.3, 0.35, -0.2]], { p: g, size: 0.13, n: 8 });
      K.mains([1.35, 1.95, -2.94], [[1.4, 1.2, -2.7], [1.5, 0.1, -2.2], [1.45, 0.1, -1.6], [1.4, 0.3, -1.2]]);
      /* magnifier showing the dots */
      var mag = K.group([1.0, 1.25, 1.75], { ry: 0.1, rx: -0.2 }); var ms = K.screen(1.0, 1.0, function (x, w, h, S) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); var n = [7, 11, 19][S.v - 1], c = w / n; x.globalCompositeOperation = 'multiply'; for (var k = 0; k < 4; k++) { x.fillStyle = ['#00b4e6', '#ee2a95', '#ffdd1f', '#444'][k]; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { var a = i / n * 5, b = j / n * 5, q = [0.5 + 0.5 * Math.sin(a + b * 0.4), 0.5 + 0.5 * Math.sin(b - a * 0.5 + 2), 0.5 + 0.5 * Math.cos(a - b), 0.12][k]; x.beginPath(); x.arc((i + 0.35 + (k % 2) * 0.3) * c, (j + 0.35 + (k >> 1) * 0.3) * c, c * 0.5 * q, 0, 7); x.fill(); } } x.globalCompositeOperation = 'source-over'; }, null, { p: mag }); ms.geometry = new T.CircleGeometry(0.5, 40); K.torus(0.52, 0.045, M.brass(), null, { p: mag }); K.rod([0.37, -0.37, 0], [0.7, -0.7, 0], 0.06, M.wood('#7c4a28'), { p: mag });
      var o = [0, 0], act = 0, cp = 0, last = -1, u = 0;
      K.on(function () {
        if (S.step === 0) { prog = 0; u = 0; } else if (S.step === 1) { prog = 0; u = Math.min(1, S.f * 1.6); } else { u = 1; prog += S.dt * [0.2, 0.1, 0.045][S.v - 1]; if (S.force && S.step >= 4 && prog < 0.45) prog = 0.62; if (prog > 1.25) { prog = 0; } }
        act = S.step >= 2 && prog > 0.02 && prog < 1 ? 1 : 0; var adv = S.step < 2 ? lerp(-1.1, 0.05, u) : Math.min(1, prog) * Ln + 0.05;
        if (prog > 1.05) adv += (prog - 1.05) * 1.2;
        for (var i = 0; i <= N; i++) { path(adv - i / N * Ln, o); for (var j = 0; j < 2; j++) { sp.array[(i * 2 + j) * 3 + 1] = o[0]; sp.array[(i * 2 + j) * 3 + 2] = o[1]; } } sp.needsUpdate = true; sg.computeVertexNormals();
        var row = Math.floor(Math.min(1, prog) * 60); if (row !== last || S.force) { last = row; cx.fillStyle = '#fff'; cx.fillRect(0, 0, 512, 706); var h = row / 60 * 706; if (h > 1) cx.drawImage(art, 0, 0, 512, h, 0, 0, 512, h); if (S.v === 1) { cx.fillStyle = 'rgba(255,255,255,.65)'; for (var y = 0; y < h; y += 9) cx.fillRect(0, y, 512, 4); } tx.needsUpdate = true; }
        cp += S.dt * (S.step >= 2 ? [5, 3.2, 1.9][S.v - 1] : 0); car.position.x = S.step >= 2 ? Math.sin(cp) * 0.72 : -0.72; pl.forEach(function (q) { q.rotation.z = car.position.x * 9; }); m1.run(car.position.x * 9, S.step >= 2 ? 1 : 0); m2.run(adv * 12, S.on ? 0.8 : 0); rl.forEach(function (a, i) { a.rotation.x = (i % 2 ? -1 : 1) * adv * 11; });
        bub.forEach(function (b, i) { b.material.opacity = act && S.xray ? 0.5 + 0.5 * Math.sin(S.t * 22 + i * 2) : 0; }); mag.visible = S.step >= 4;
      });
      K.label('打印头和墨盒|Print head and inks', car, { xray: true, from: 2 }); K.label('滚轮|Rollers', [-0.75, 0.65, -0.1], { xray: true, to: 1 }); K.label('皮带|Belt', [-1.0, 1.15, -0.5], { xray: true, from: 2, to: 2 }); K.label('马达|Motor', m1.g, { xray: true }); K.label('白纸|Blank paper', [0, 2.4, -1.4], { to: 1 }); K.label('放大看墨点|Ink dots, magnified', [1.0, 1.85, 1.75], { from: 4 });
    }
  });

  /* ================= phone charger ================= */
  H.item({
    id: 'phone-charger', room: 'digital', e: '🔌', n: '手机充电器|Phone charger',
    what: '把墙上危险的 230 伏交流电，变成手机用的几伏直流电。|It turns dangerous 230-volt mains into the few volts of direct current a phone needs.',
    how: '第一步，四个二极管把来回变向的交流电变成单方向的直流电，大电容把它抚平。第二步，开关管每秒开关约十万次，把电切成快速脉冲。第三步，脉冲通过小变压器，用磁场把电压降低，两边的电线并不相连，所以安全。最后芯片和手机商量好要多少伏。|First, four diodes make the back-and-forth mains flow one way and a big capacitor smooths it. Next, a transistor switches about 100,000 times a second and chops it into fast pulses. The pulses go through a small transformer, which lowers the voltage by magnetism. Its two sides are not joined, which keeps you safe. Finally a chip agrees with the phone how many volts to send.',
    nums: [['输入|Input', '100–240 V 交流|100–240 V AC'], ['输出|Output', '5–20 V 直流|5–20 V DC'], ['开关速度|Switching', '约 10 万次/秒|about 100,000 a second'], ['效率|Efficiency', '约 80–93%|about 80–93%']],
    year: 1996, place: ['美国波特兰一带|Portland area, USA', 45.52, -122.68],
    hist: 'USB 1.0 标准发布，由多家公司的工程师共同制定，阿杰·巴特（Ajay Bhatt）是主要推动者之一。后来它的插口也成了手机充电的共同接口。|The USB 1.0 standard was released. Engineers from several companies wrote it, and Ajay Bhatt was one of the main people behind it. Its socket later became the common way to charge phones.',
    facts: ['开关得越快，变压器就能做得越小，所以现在的充电器这么轻。|The faster it switches, the smaller the transformer can be. That is why chargers are so light now.', '快充不会一直很快：电池快满时会自动慢下来，保护电池。|Fast charging is not fast all the way: it slows down near full to protect the battery.'],
    safety: '只用有安全认证的充电器（在马来西亚找 SIRIM 标志）。外壳裂开、很烫或线破了就丢掉。不要湿手插拔，也不要在被子里充电。|Use only safety-approved chargers (in Malaysia look for the SIRIM mark). Throw away one that is cracked, very hot or has a damaged cable. Never plug it in with wet hands or charge under a blanket.',
    quiz: [
      ['变压器用什么把电压降低？|How does the transformer lower the voltage?', ['磁场|Magnetism', '水|Water', '重量|Weight'], 0, '两组线圈没有相连，只靠磁场传能量。|The two coils are not joined; only magnetism links them.'],
      ['二极管的作用是什么？|What do the diodes do?', ['发光|Give light', '让电只走一个方向|Let current flow only one way', '变冷|Cool things'], 1, '像单行道一样。|They act like one-way streets.'],
      ['为什么快满时充得慢？|Why does charging slow near full?', ['电不够|Not enough mains', '线变长|The cable grows', '保护电池|To protect the battery'], 2, '慢慢充，电池才不会过热。|Going slowly keeps the battery from overheating.']
    ],
    wiki: ['Battery charger', '充电器'], media: 'USB phone charger adapter',
    ctrl: { n: '充电功率|Charging power', min: 0, max: 3, step: 1, val: 2, names: ['5 W', '18 W', '30 W', '65 W'] },
    out: function (v) { return [['输出|Output', ['5 V × 1 A', '9 V × 2 A', '15 V × 2 A', '20 V × 3.25 A'][v]], ['充到一半约|Half full in about', ['100 分钟|100 min', '40 分钟|40 min', '25 分钟|25 min', '15 分钟|15 min'][v]], ['变成热|Lost as heat', ['约 1 W|about 1 W', '约 2.5 W|about 2.5 W', '约 3.5 W|about 3.5 W', '约 5 W|about 5 W'][v]]]; },
    chain: ['230 V 交流|230 V AC', '直流|DC', '高速脉冲|Fast pulses', '磁场降压|Magnetic step-down', '手机电池|Phone battery'],
    view: { cam: [2.0, 3.0, 7.0], at: [0.1, 1.85, -0.4] },
    steps: [
      { c: '充电器插在墙上的插座，这里把它画得很大。|The charger is plugged into the wall socket. It is drawn very large here.', chain: 0 },
      { c: '230 伏交流电进来，四个二极管让电只走一个方向，大电容把它抚平。|230 volts AC comes in. Four diodes make it flow one way and the big capacitor smooths it.', chain: 1, xray: true, cam: [1.1, 3.8, 3.0], at: [-0.4, 2.6, -0.8] },
      { c: '开关管飞快地开和关，把电切成一个个脉冲。|A transistor switches on and off at great speed and chops the current into pulses.', chain: 2, xray: true, cam: [1.1, 3.1, 2.9], at: [-0.4, 2.3, -0.7] },
      { c: '脉冲让变压器产生磁场，另一边的线圈得到低得多的电压。|The pulses make a magnetic field in the transformer, and the second coil gives a much lower voltage.', chain: 3, xray: true, cam: [1.0, 2.9, 2.9], at: [-0.4, 2.05, -0.6] },
      { c: '平稳的低压直流电沿着线流进手机，电池慢慢充满。功率越大充得越快。|Smooth low-voltage DC flows down the cable and fills the phone’s battery. More watts, faster charging.', chain: 4 }
    ],
    sound: 'hum', loud: function (S) { return 0.12 * S.k; },
    build: function (K, S) {
      var M = K.m; K.room('desk', { wall: -1.7, top: '#cfa274', paint: '#e3ebe6' });
      var wz = -1.7, cx = -0.6, wh = M.gloss('#f6f7f8');
      /* big socket */
      K.box(1.95, 1.95, 0.12, M.white(), [cx, 2.55, wz + 0.06]); K.box(0.22, 0.36, 0.1, M.white(), [cx + 0.72, 3.15, wz + 0.15]); var sl = K.led([cx + 0.72, 3.42, wz + 0.14], '#ff3b30', 0.035); [[-0.0, 0.5], [-0.28, 0.12], [0.28, 0.12]].forEach(function (q) { K.box(q[1] > 0.3 ? 0.12 : 0.2, q[1] > 0.3 ? 0.28 : 0.1, 0.02, M.matte('#23262d'), [cx + q[0], 2.55 + q[1], wz + 0.125], { r: 0 }); });
      /* charger */
      var g = K.group([cx, 2.3, -0.82]); K.box(1.36, 1.72, 1.12, wh, [0, 0, 0], { p: g, r: 0.16, shell: true }); K.box(1.1, 1.46, 0.02, M.gloss('#e6e9ee'), [0, 0, 0.56], { p: g, r: 0.009, shell: true }); [[0, 0.75, 0.1, 0.26], [-0.28, 0.37, 0.19, 0.08], [0.28, 0.37, 0.19, 0.08]].forEach(function (q) { K.box(q[2], q[3], 0.5, M.brass(), [q[0], q[1], -0.68], { p: g, r: 0.01 }); });
      K.box(0.42, 0.06, 0.16, M.matte('#1c2028'), [0.1, -0.86, 0.1], { p: g }); K.text('USB-C  5–20 V ⎓', 0.9, 0.14, [0, -0.6, 0.573], { p: g, color: '#8b93a1', shell: true });
      /* board */
      var bd = K.group([0, 0, -0.3], { p: g, rx: PI / 2 }); K.box(1.18, 0.03, 1.52, M.plastic('#0f7a45'), null, { p: bd, r: 0 });
      var hi = function (c) { var m = M.glow(c, 0); m.metalness = 0.1; return m; };
      var dm = hi('#ff8a1f'); dm.color.set('#23262d'); [[-0.42, 0.62], [-0.18, 0.62], [-0.42, 0.44], [-0.18, 0.44]].forEach(function (q) { K.cyl(0.05, 0.05, 0.16, dm, [q[0], q[1], -0.2], { p: g, rz: PI / 2 }); K.cyl(0.052, 0.052, 0.03, M.white(), [q[0] + 0.045, q[1], -0.2], { p: g, rz: PI / 2 }); });
      K.cyl(0.05, 0.05, 0.2, M.glass('#ffe9b0', 0.6), [0.35, 0.68, -0.2], { p: g, rz: PI / 2 });
      var cap = K.group([0.33, 0.3, -0.02], { p: g }); K.cyl(0.19, 0.19, 0.5, M.gloss('#273a6b'), null, { p: cap }); K.cyl(0.18, 0.18, 0.02, M.metal(), [0, 0.255, 0], { p: cap }); K.box(0.07, 0.46, 0.01, M.matte('#cfd8ea'), [0, 0, 0.19], { p: cap, r: 0 });
      var tm = hi('#ff5a1f'); tm.color.set('#23262d'); var tr = K.group([-0.38, 0.13, -0.18], { p: g }); K.box(0.26, 0.22, 0.09, tm, null, { p: tr }); K.box(0.26, 0.12, 0.04, M.metal(), [0, 0.15, -0.02], { p: tr }); [-0.07, 0, 0.07].forEach(function (x) { K.box(0.025, 0.16, 0.02, M.chrome(), [x, -0.17, 0], { p: tr, r: 0 }); });
      var tf = K.group([-0.1, -0.24, 0.0], { p: g }); var fe = M.matte('#3d3a42'); K.box(0.78, 0.09, 0.3, fe, [0, 0.21, 0], { p: tf, r: 0.01 }); K.box(0.78, 0.09, 0.3, fe, [0, -0.21, 0], { p: tf, r: 0.01 }); [-0.34, 0.34].forEach(function (x) { K.box(0.1, 0.42, 0.3, fe, [x, 0, 0], { p: tf, r: 0.01 }); }); K.cyl(0.1, 0.1, 0.4, fe, null, { p: tf });
      var c1 = M.copper({ own: true }), c2 = M.copper({ own: true }); c2.color.set('#4fae6a'); K.coil([0, 0.09, 0], 0.15, 0.16, 8, 0.012, c1, { p: tf }); K.coil([0, 0.09, 0], 0.19, 0.16, 8, 0.012, c1, { p: tf }); K.coil([0, -0.1, 0], 0.18, 0.13, 3, 0.03, c2, { p: tf });
      var fl = K.field([0, 0, 0], 0.4, { p: tf, tall: 0.9, when: function (S) { return S.step === 3 || (S.on && S.xray && S.step === 4); } }); 
      K.cyl(0.09, 0.09, 0.26, M.gloss('#2f8f5b'), [0.42, -0.42, -0.1], { p: g }); K.cyl(0.09, 0.09, 0.26, M.gloss('#2f8f5b'), [0.42, -0.42, 0.12], { p: g }); var ic = K.box(0.2, 0.2, 0.05, M.glow('#37b6ff', 0.1), [-0.4, -0.62, -0.24], { p: g }); ic.material.color.set('#23262d'); K.box(0.34, 0.16, 0.14, M.metal('#cfd5dc'), [0.1, -0.76, 0.1], { p: g });
      var x = function (S) { return S.on; };
      K.flow([[-0.28, 0.37, -0.75], [-0.28, 0.5, -0.4], [-0.3, 0.55, -0.12], [0.0, 0.55, -0.08], [0.33, 0.58, -0.02], [0.33, 0.1, 0.0]], { p: g, size: 0.14, when: x }); K.flow([[0.33, 0.05, -0.02], [0.0, 0.1, -0.05], [-0.38, 0.13, -0.08]], { p: g, size: 0.14, n: 6, color: '#ff8a1f', when: x }); K.flow([[-0.38, 0.0, -0.08], [-0.3, -0.14, 0.05], [-0.1, -0.15, 0.2]], { p: g, size: 0.14, n: 5, color: '#ff4d6a', when: x }); K.flow([[-0.1, -0.34, 0.2], [0.42, -0.4, 0.1], [0.42, -0.62, 0.1], [0.1, -0.78, 0.1]], { p: g, size: 0.15, color: '#37d67a', when: x });
      /* cable to the phone */
      var pts = [[cx + 0.1, 1.42, -0.72], [cx + 0.1, 0.9, -0.6], [cx - 0.1, 0.25, 0.1], [0.2, 0.06, 0.95], [0.75, 0.06, 0.95], [1.0, 0.12, 0.7], [1.0, 0.24, 0.45]]; K.cyl(0.07, 0.06, 0.2, wh, [cx + 0.1, 1.33, -0.72]); K.tube(pts, 0.045, M.rubber('#eceff3')); [0, 1].forEach(function (k) { K.flow(pts, { sharp: false, size: 0.18, color: '#22b863', n: 26, speed: 0.6 + k * 0.7, when: function (S) { return S.on && (k ? S.v >= 2 : S.v < 2); } }); });
      /* phone */
      var ph = K.group([1.0, 1.13, 0.25], { rx: -0.16, ry: -0.18 }); K.box(0.98, 1.95, 0.1, M.black(), null, { p: ph, r: 0.045 }); K.box(0.6, 0.22, 0.55, M.wood('#a87848'), [1.0, 0.11, 0.2]); var pct = 0.2;
      K.screen(0.9, 1.84, function (x, w, h, S) { x.fillStyle = '#0d1424'; x.fillRect(0, 0, w, h); x.strokeStyle = '#dfe8f5'; x.lineWidth = 14; x.strokeRect(136, 260, 240, 470); x.fillStyle = '#dfe8f5'; x.fillRect(206, 222, 100, 34); x.fillStyle = pct < 0.3 ? '#ff9d2f' : '#37d67a'; var hh = 438 * pct; x.fillRect(152, 714 - hh, 208, hh); if (S.on) { x.fillStyle = 'rgba(255,255,255,.35)'; var y = 714 - hh * frac(S.t * (0.3 + S.v * 0.25)); x.fillRect(152, y, 208, 14); } x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 110px system-ui'; x.fillText(Math.round(pct * 100) + '%', w / 2, 880); x.font = '700 60px system-ui'; x.fillText(S.on ? '⚡ ' + [5, 18, 30, 65][S.v] + ' W' : '', w / 2, 965); }, [0, 0, 0.053], { p: ph });
      /* waveforms: what the current looks like at each stage */
      var sc = K.group([1.22, 3.05, wz + 0.1]); K.box(1.36, 1.72, 0.06, M.white(), null, { p: sc });
      K.screen(1.26, 1.62, function (x, w, h, S) {
        x.fillStyle = '#0f1c2c'; x.fillRect(0, 0, w, h); var act = S.step === 0 ? 0 : S.step, H4 = h / 4, vo = ['5 V', '9 V', '15 V', '20 V'][S.v]; var nm = ['230 V ~', '325 V ⎓', '⎍ ×100 000/s', vo + ' ⎓'];
        for (var k = 0; k < 4; k++) { var hl = (k === 0 && act <= 1) || (k === 1 && act === 1) || (k === 2 && act === 2) || (k === 3 && act >= 3); if (hl) { x.fillStyle = '#1f3a58'; x.fillRect(4, k * H4 + 4, w - 8, H4 - 8); } x.strokeStyle = ['#ffc400', '#ff9d2f', '#ff4d6a', '#37d67a'][k]; x.lineWidth = hl ? 8 : 5; x.beginPath(); for (var i = 0; i <= 120; i++) { var q = i / 120, t = q * 14 - S.t * 3, y = k === 0 ? Math.sin(t) * 0.3 : k === 1 ? 0.24 + Math.abs(Math.sin(t)) * 0.05 : k === 2 ? (frac(t * 0.55) < 0.45 ? 0.27 : -0.2) : 0.02 + S.v * 0.04; if (!S.on && k) y = -0.2; x[i ? 'lineTo' : 'moveTo'](20 + q * (w - 40), (k + 0.66 - y * 0.9) * H4); } x.stroke(); x.fillStyle = '#fff'; x.font = '700 36px system-ui'; x.textAlign = 'left'; x.fillText(nm[k], 22, k * H4 + 40); }
      }, [0, 0, 0.034], { p: sc });
      var ht = K.glow([-0.38, 0.13, 0.0], '#ff5a1f', 0.8, { p: g });
      K.on(function () { sl.set(S.on); var pl = Math.abs(Math.sin(S.t * 9)); dm.emissiveIntensity = S.k * 0.3; tm.emissiveIntensity = S.k * pl * (0.4 + S.v * 0.25); ht.material.opacity = S.xray ? S.k * pl * (0.15 + S.v * 0.12) : 0; c1.emissive.set('#ff7a18'); c1.emissiveIntensity = S.k * pl * 0.7; c2.emissive.set('#35ff7a'); c2.emissiveIntensity = S.k * pl * 0.35; ic.material.emissiveIntensity = 0.1 + S.k * 0.5; if (S.step === 0) pct = 0.2; else { pct += S.dt * [0.006, 0.018, 0.03, 0.05][S.v] * (pct > 0.8 ? 0.35 : 1); if (pct > 1) pct = 0.2; } });
      K.label('二极管|Diodes', [cx - 0.35, 2.92, -0.95], { xray: true, to: 2 }); K.label('电容|Capacitor', cap, { xray: true, to: 2 }); K.label('开关管|Switching transistor', tr, { xray: true, from: 2 }); K.label('变压器|Transformer', tf, { xray: true, from: 3 }); K.label('充电器|Charger', [cx, 2.4, -0.2], { to: 0 }); K.label('电的样子|The voltage', [1.2, 3.75, -1.5], { from: 1, to: 3 });
    }
  });
})();
