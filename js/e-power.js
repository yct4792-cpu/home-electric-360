/* Set E: power, time & safety, outdoor (20). */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, PI = Math.PI;

  /* ---------- small shared helpers for this set ---------- */
  function rrect(w, h, r, x, y, P) {
    var s = new (P || T.Shape)(), a = x - w / 2, b = y - h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r);
    s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h);
    s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r);
    s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b);
    return s;
  }
  /* rounded plate facing z with holes [[x,y,w,h,r]...] */
  function plate(K, w, h, d, mat, pos, o) {
    o = o || {};
    var s = rrect(w, h, o.r == null ? 0.08 : o.r, 0, 0), b = o.bevel == null ? 0.015 : o.bevel;
    (o.holes || []).forEach(function (q) { s.holes.push(rrect(q[2], q[3], q[4] == null ? 0.015 : q[4], q[0], q[1], T.Path)); });
    var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.002, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return K.mesh(g, mat, pos, o);
  }
  /* current inside a casing: seen only in X-ray */
  function inflow(K, pts, o) {
    o = o || {};
    var w = o.when;
    o.when = function (s) { return s.xray && s.on && (!w || w(s)); };
    return K.flow(pts, o);
  }
  function screwHead(K, pos, r, o) {
    var g = K.group(pos, o);
    K.cyl(r, r, 0.03, K.m.metal('#c3c8cf'), null, { p: g, rx: PI / 2, seg: 18 });
    K.box(r * 1.5, r * 0.28, 0.012, K.m.black(), [0, 0, 0.014], { p: g, r: 0, rz: 0.6 });
    return g;
  }
  /* brass terminal block with a clamp screw */
  function terminal(K, pos, s, o) {
    var g = K.group(pos, o);
    K.box(s, s * 0.8, s * 0.8, K.m.brass(), null, { p: g });
    screwHead(K, [0, 0, s * 0.41], s * 0.27, { p: g });
    return g;
  }
  /* let a display become see-through in X-ray so the parts behind it show */
  function seeThrough(K, m, op) { m.material.transparent = true; K.on(function (S) { m.material.opacity = S.xray ? op : 1; m.material.depthWrite = !S.xray; }); return m; }
  /* a shell whose holes would draw too many outline lines in X-ray */
  function noEdges(m) { m.userData.edges = new T.Object3D(); return m; }
  /* 7-segment digit */
  var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
  function seg7(g, x, y, w, h, ch, on, off) {
    var t = w * 0.17, on1 = SEG[ch] || '', q = { a: [x + t, y, w - 2 * t, t], d: [x + t, y + h - t, w - 2 * t, t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t], f: [x, y + t, t, h / 2 - 1.4 * t], b: [x + w - t, y + t, t, h / 2 - 1.4 * t], e: [x, y + h / 2 + t * 0.4, t, h / 2 - 1.4 * t], c: [x + w - t, y + h / 2 + t * 0.4, t, h / 2 - 1.4 * t] };
    for (var k in q) { var lit = on1.indexOf(k) >= 0; if (!lit && !off) continue; g.fillStyle = lit ? on : off; g.fillRect(q[k][0], q[k][1], q[k][2], q[k][3]); }
  }
  /* a finger pointing to -z, tip at the origin */
  function finger(K, pos, s, o) {
    var g = K.group(pos, o), sk = K.m.matte('#e3ae86');
    K.ball(0.13, sk, [0, 0, 0.13], { p: g });
    K.cyl(0.13, 0.17, 0.9, sk, [0, 0, 0.58], { p: g, rx: PI / 2 });
    K.box(0.15, 0.03, 0.17, K.m.gloss('#f6cdb4'), [0, 0.118, 0.17], { p: g, r: 0.014 });
    K.ball(0.3, sk, [0.02, -0.1, 1.2], { p: g, s: [1, 0.85, 1] });
    K.cyl(0.26, 0.3, 0.4, K.m.fabric('#4d78c4'), [0.02, -0.12, 1.5], { p: g, rx: PI / 2 });
    g.scale.setScalar(s);
    return g;
  }
  /* little appliances used as loads; sit on y = 0 */
  function miniFan(K, pos, s) {
    var g = K.group(pos), M = K.m; g.scale.setScalar(s);
    K.cyl(0.2, 0.24, 0.06, M.white(), [0, 0.03, 0], { p: g }); K.cyl(0.03, 0.03, 0.4, M.white(), [0, 0.22, 0], { p: g });
    K.cyl(0.09, 0.09, 0.2, M.plastic('#3d6fd0'), [0, 0.52, -0.08], { p: g, rx: PI / 2 });
    var b = K.blades(4, 0.05, 0.27, 0.2, 0.5, M.plastic('#5d9bea'), [0, 0.52, 0.07], { p: g });
    K.grille(0.32, [0, 0.52, 0.13], { p: g, spokes: 12, mat: M.metal('#b9c0c9'), wire: 0.005 });
    g.blades = b; return g;
  }
  function miniKettle(K, pos, s) {
    var g = K.group(pos), M = K.m; g.scale.setScalar(s);
    K.cyl(0.24, 0.25, 0.06, M.black(), [0, 0.03, 0], { p: g });
    K.lathe([[0.01, 0.07], [0.24, 0.07], [0.25, 0.14], [0.2, 0.42], [0.16, 0.5], [0.05, 0.54], [0.001, 0.55]], M.steel(), null, { p: g });
    K.ball(0.035, M.black(), [0, 0.57, 0], { p: g });
    K.tube([[0.17, 0.46, 0], [0.36, 0.48, 0], [0.38, 0.28, 0], [0.25, 0.16, 0]], 0.03, M.black(), { p: g });
    K.rod([-0.16, 0.36, 0], [-0.33, 0.48, 0], 0.04, M.steel(), { p: g });
    return g;
  }
  /* a small standing person, 1.6 tall at s = 1, facing +z */
  function person(K, pos, s, shirt, o) {
    var M = K.m, g = K.group(pos, o), sk = M.matte('#e7b58c'), legs = [], arms = [];
    g.scale.setScalar(s);
    [-1, 1].forEach(function (d) {
      var l = K.group([d * 0.1, 0.72, 0], { p: g });
      K.cyl(0.085, 0.07, 0.68, M.fabric('#3f5f96'), [0, -0.34, 0], { p: l }); K.box(0.14, 0.08, 0.26, M.matte('#e9e9ec'), [0, -0.68, 0.05], { p: l });
      legs.push(l);
      var a = K.group([d * 0.25, 1.18, 0], { p: g });
      K.cyl(0.06, 0.05, 0.5, sk, [0, -0.25, 0], { p: a }); K.cyl(0.075, 0.075, 0.18, M.fabric(shirt), [0, -0.06, 0], { p: a });
      arms.push(a);
    });
    K.cyl(0.17, 0.2, 0.55, M.fabric(shirt), [0, 0.98, 0], { p: g });
    K.ball(0.19, sk, [0, 1.46, 0], { p: g });
    K.dome(0.2, M.matte('#2c2320'), [0, 1.49, -0.015], { p: g, rx: -0.25 });
    [-0.07, 0.07].forEach(function (x) { K.ball(0.022, M.black(), [x, 1.47, 0.18], { p: g }); });
    return { g: g, legs: legs, arms: arms };
  }
  /* light bulb hanging (cap up) at pos = middle of the globe. .set(0..1) */
  function bulb(K, pos, s, o) {
    var g = K.group(pos, o), M = K.m;
    g.scale.setScalar(s);
    var gm = M.glow('#fff2c4', 0); gm.color.set('#fbf7ea');
    K.lathe([[0.001, -0.42], [0.09, -0.41], [0.18, -0.375], [0.26, -0.31], [0.33, -0.23], [0.375, -0.13], [0.395, -0.02], [0.39, 0.08], [0.36, 0.18], [0.31, 0.27], [0.25, 0.35], [0.2, 0.43], [0.17, 0.52]], gm, null, { p: g, cast: false });
    var glob = g.children[0]; gm = glob.material;
    K.cyl(0.17, 0.17, 0.26, M.metal('#c8ccd2'), [0, 0.63, 0], { p: g });
    for (var i = 0; i < 3; i++) K.torus(0.17, 0.018, M.metal('#dfe3e8'), [0, 0.55 + i * 0.075, 0], { p: g, rx: PI / 2 });
    var halo = K.glow([0, 0, 0.1], '#ffdc7a', 2.8, { p: g });
    g.set = function (k) { gm.emissiveIntensity = k * 1.5; halo.material.opacity = k * 0.75; halo.visible = k > 0.01; };
    g.set(0);
    return g;
  }

  /* ================= 1. power bank ================= */
  H.item({
    id: 'power-bank', room: 'power', e: '🔋', n: '充电宝|Power bank',
    what: '随身带的大电池，在没有插座的地方也能给手机充电。|A big battery you carry, so you can charge a phone where there is no socket.',
    how: '里面是锂离子电芯。放电时，锂离子在电芯内从负极移到正极，电子则走外面的电线。电芯约 3.7 伏，升压电路把它提高到 5 伏或更高，再从 USB 口送给手机。电路板同时防止过充、过放和短路。|Inside are lithium-ion cells. As they discharge, lithium ions move through the cell from the negative to the positive side while electrons take the wire outside. A cell gives about 3.7 V; a boost circuit raises it to 5 V or more for the USB port. The board also guards against over-charge, over-discharge and short circuits.',
    nums: [['常见容量|Common size', '10,000 mAh（约 37 Wh）|10,000 mAh (about 37 Wh)'], ['电芯电压|Cell voltage', '约 3.7 V|about 3.7 V'], ['USB 输出|USB output', '5–20 V'], ['坐飞机限制|Airline limit', '通常 100 Wh 以内，随身带|usually under 100 Wh, cabin bag only']],
    year: 1991, place: ['日本郡山|Koriyama, Japan', 37.40, 140.36],
    hist: '1991 年，锂离子电池在日本开始量产出售。它又轻又能装电，后来才有了随身的充电宝。|In 1991 lithium-ion batteries went into commercial production in Japan. Light and energy-dense, they later made pocket power banks possible.',
    facts: ['标 10,000 mAh 的充电宝，实际送进手机的电大约只有六成多，因为升压和发热会用掉一部分。|A 10,000 mAh power bank delivers only about 60–70% of that to your phone; the voltage change and heat use up the rest.', '锂离子电池的发明者在 2019 年获得诺贝尔化学奖。|The developers of the lithium-ion battery won the 2019 Nobel Prize in Chemistry.'],
    safety: '不要晒在车里，不要压、刺或摔；一旦鼓起、发烫或有怪味就停止使用，送去电子废物回收点。坐飞机必须随身带，不可托运。|Never leave it in a hot car, crush, pierce or drop it. If it swells, gets very hot or smells odd, stop using it and take it to an e-waste point. On planes it goes in the cabin, never in checked bags.',
    quiz: [
      ['充电宝里储存电能的是什么？|What stores the energy in a power bank?', ['锂离子电芯|Lithium-ion cells', '小发电机|A tiny generator', '水|Water'], 0, '电能以化学能的形式存在电芯里。|The energy is stored as chemical energy in the cells.'],
      ['升压电路做什么？|What does the boost circuit do?', ['让手机变轻|Makes the phone lighter', '把约 3.7 伏提高到 5 伏以上|Raises about 3.7 V to 5 V or more', '制造锂离子|Makes lithium ions'], 1, 'USB 需要 5 伏或更高的电压。|USB needs 5 V or more.'],
      ['充电宝鼓起来了怎么办？|What if a power bank swells up?', ['用力压平|Press it flat', '继续用|Keep using it', '停用并送去回收|Stop and take it to recycling'], 2, '鼓包说明里面产生了气体，有起火危险。|Swelling means gas has formed inside, and it could catch fire.']
    ],
    wiki: ['Power bank', '行動電源'], media: 'power bank charger',
    ctrl: { n: '充电速度|Charging speed', min: 0, max: 3, step: 1, val: 2, names: ['没插手机|Unplugged', '慢充 5W|Slow 5 W', '普通 10W|Normal 10 W', '快充 20W|Fast 20 W'] },
    out: function (v) { return [['输出|Output', ['0 V', '5 V × 1 A', '5 V × 2 A', '9 V × 2.2 A'][v]], ['功率|Power', [0, 5, 10, 20][v] + ' W'], ['手机充满约需|Phone full in about', ['—', '4 小时|4 h', '2 小时多|2+ h', '1 小时多|1+ h'][v]]]; },
    chain: ['化学能|Chemical energy', '电能|Electricity', '升压|Boosted voltage', '手机电池|Phone battery'],
    view: { cam: [1.1, 2.7, 6.4], at: [0.05, 1.5, 0] },
    steps: [
      { c: '充电宝里已经存好了电。插上 USB 线，它就会认出手机。|The power bank is already full of energy. Plug in the USB cable and it notices the phone.', chain: 0 },
      { c: '电芯里，锂离子（绿点）从负极移到正极，逼着电子从外面的电线走，这就是电流。|Inside the cells, lithium ions (green dots) move from the negative to the positive side, forcing electrons round the wire outside. That is the current.', chain: 1, xray: true, cam: [-0.3, 1.9, 4.3], at: [-0.72, 1.35, 0] },
      { c: '电流进入上方的电路板。线圈和芯片快速开关，把 3.7 伏升到 USB 要的 5 伏以上。|The current reaches the board on top. A coil and chip switch very quickly and lift 3.7 V to the 5 V or more that USB needs.', chain: 2, xray: true, cam: [-0.2, 2.9, 3.2], at: [-0.72, 2.2, 0] },
      { c: '电流沿着 USB 线流进手机，手机把它存进自己的电池。|The current runs along the USB cable, and the phone stores it in its own battery.', chain: 3, cam: [2.2, 2.4, 5.6], at: [0.45, 1.4, 0] },
      { c: '手机的电量一格一格上升，充电宝的数字慢慢下降。充得越快，变化越快。|The phone level climbs while the number on the power bank slowly drops. Faster charging means faster change.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * S.v * 0.12; },
    build: function (K, S) {
      var M = K.m;
      K.room('desk', { wall: -2.2, paint: '#e9e4f3' });
      var b = K.group([-0.72, 0, 0], { ry: 0.16 });
      K.box(1.42, 2.8, 0.7, M.gloss('#26408b'), [0, 1.42, 0], { p: b, r: 0.2, shell: true });
      K.box(1.18, 0.62, 0.02, M.black(), [0, 2.05, 0.345], { p: b, r: 0.009, shell: true });
      /* ports on top, button on the side */
      [[-0.36, 0.34, 0.13, '#e8eaee'], [0.32, 0.26, 0.1, '#1a1d22']].forEach(function (q) {
        K.box(q[1] + 0.06, 0.03, q[2] + 0.06, M.chrome(), [q[0], 2.82, 0], { p: b, r: 0.012 });
        K.box(q[1], 0.035, q[2], M.black(), [q[0], 2.822, 0], { p: b, r: 0 });
      });
      K.box(0.05, 0.34, 0.16, M.chrome(), [0.71, 2.2, 0], { p: b, r: 0.02 });
      K.text('10000 mAh  37 Wh', 0.95, 0.12, [0, 0.35, 0.353], { p: b, color: '#c9d5ff' });
      var own = 88, ph = 26;
      K.screen(0.86, 0.42, function (g, W, HH) {
        g.fillStyle = '#05080d'; g.fillRect(0, 0, W, HH);
        var s = String(Math.round(own)); while (s.length < 2) s = ' ' + s;
        for (var i = 0; i < 2; i++) seg7(g, 90 + i * 130, 42, 100, 166, s[i], '#7fe9ff', '#10212b');
        g.fillStyle = '#7fe9ff'; g.font = '700 90px system-ui'; g.fillText('%', 370, 200);
      }, [0, 2.05, 0.358], { p: b, shell: true });
      /* cells */
      [-0.33, 0.33].forEach(function (x) { K.battery([x, 0.98, 0], 1.62, { p: b, rz: PI / 2 }); });
      K.box(1.1, 0.04, 0.12, M.metal('#d6cfae'), [0, 1.8, 0], { p: b, r: 0.01 });
      K.box(1.1, 0.04, 0.12, M.metal('#d6cfae'), [0, 0.18, 0], { p: b, r: 0.01 });
      K.pcb(1.15, 0.62, [0, 2.33, -0.1], { p: b, rx: PI / 2 });
      K.box(0.3, 0.3, 0.1, M.black(), [-0.36, 2.33, 0.0], { p: b });
      K.coil([-0.36, 2.33, 0.1], 0.11, 0.1, 4, 0.02, M.copper(), { p: b, axis: 'z' });
      var ions = K.particles(70, '#4dff9a', 0.13, function (i, v) {
        if (!S.xray || !S.on || !S.v) return false;
        var side = i % 2 ? 0.33 : -0.33, u = H.frac(S.t * (0.12 + S.v * 0.11) + H.rnd(i));
        v.set(side - 0.2 + u * 0.4, 0.35 + H.rnd(i + 4) * 1.25, 0.29);
      }, { p: b, tex: 'spark' });
      ions.material.depthTest = false; ions.renderOrder = 9;
      var live = function (s) { return s.on && s.v > 0; };
      inflow(K, [[-0.33, 1.85, 0.1], [-0.36, 2.2, 0.14], [0, 2.36, 0.12], [0.32, 2.5, 0.1], [0.32, 2.82, 0]], { p: b, when: live, n: 9 });
      /* cable: lifts off the power bank when unplugged */
      var cab = K.group();
      var top = [-0.42, 2.92, -0.05];
      K.box(0.24, 0.28, 0.12, M.white(), [top[0], 2.96, top[2]], { p: cab });
      var path = [[top[0], 3.06, top[2]], [top[0] + 0.12, 3.36, 0], [0.02, 3.3, 0.12], [0.16, 2.6, 0.22], [0.16, 1.2, 0.3], [0.3, 0.32, 0.42], [0.72, 0.1, 0.45], [0.98, 0.16, 0.28], [0.98, 0.34, 0.12]];
      K.tube(path, 0.045, M.white(), { p: cab, seg: 110 });
      K.flow(path, { p: cab, sharp: false, when: live, n: 20, speed: 1.4 });
      /* phone on a small stand */
      K.box(0.85, 0.09, 0.75, M.wood('#8c623b'), [0.98, 0.045, 0.1]);
      K.box(0.16, 1.2, 0.08, M.wood('#8c623b'), [0.98, 0.62, -0.22], { rx: -0.16 });
      var p = K.group([0.98, 1.38, 0.06], { rx: -0.12, ry: -0.12 });
      K.box(1.0, 2.05, 0.12, M.gloss('#30343c'), null, { p: p, r: 0.05 });
      K.screen(0.92, 1.95, function (g, W, HH) {
        var gr = g.createLinearGradient(0, 0, 0, HH); gr.addColorStop(0, '#1b2b5a'); gr.addColorStop(1, '#4b2c6f');
        g.fillStyle = gr; g.fillRect(0, 0, W, HH);
        g.strokeStyle = '#fff'; g.lineWidth = 14; g.strokeRect(146, 330, 220, 430); g.fillStyle = '#fff'; g.fillRect(210, 290, 92, 34);
        var l = ph / 100, on = live(S);
        g.fillStyle = on ? '#36e07b' : '#ffb13d'; g.fillRect(162, 346 + 398 * (1 - l), 188, 398 * l);
        g.textAlign = 'center'; g.font = '800 120px system-ui'; g.fillStyle = '#fff'; g.fillText(Math.round(ph) + '%', 256, 920);
        if (on) { g.fillStyle = 'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(S.t * 5)) + ')'; g.beginPath(); g.moveTo(280, 430); g.lineTo(200, 570); g.lineTo(250, 570); g.lineTo(230, 680); g.lineTo(315, 525); g.lineTo(262, 525); g.closePath(); g.fill(); }
      }, [0, 0, 0.062], { p: p });
      K.on(function () {
        if (live(S)) { ph += S.dt * S.v * 1.6; own -= S.dt * S.v * 0.7; if (ph > 100) { ph = 26; own = 88; } }
        cab.position.y += ((S.v > 0 ? 0 : 0.32) - cab.position.y) * Math.min(1, S.dt * 5);
      });
      K.label('锂离子电芯|Lithium-ion cells', [-0.72, 0.7, 0.3], { xray: true });
      K.label('升压电路|Boost circuit', [-0.95, 2.45, 0.2], { xray: true });
      K.label('USB 线|USB cable', [-0.05, 3.42, 0.1], { from: 3 });
      K.label('手机|Phone', [1.1, 0.55, 0.3], { from: 3 });
    }
  });

  /* ================= 2. UPS ================= */
  var upsGrid = function (v, S) { return S && S.step < 2 && v === 0 ? 2 : v; };
  H.item({
    id: 'ups', room: 'power', e: '🔌', n: '不间断电源 UPS|UPS (backup power)',
    what: '接在插座和电脑之间的后备电源。一停电，它马上用自己的电池接着供电。|Backup power that sits between the socket and the computer. The moment the mains fails, its battery takes over.',
    how: '平时市电直接通过 UPS 送给电脑，同时慢慢给里面的电池充电。停电时，继电器在几毫秒内切换，逆变器把电池的直流电变回 230 伏交流电。电脑感觉不到停电，你有时间存档再关机。|Normally mains passes straight through to the computer while the battery is topped up. In a power cut a relay switches over within milliseconds and an inverter turns battery DC back into 230 V AC. The computer never notices, and you have time to save and shut down.',
    nums: [['切换时间|Switch-over', '约 2–10 毫秒|about 2–10 ms'], ['家用容量|Home size', '600–1500 VA'], ['能撑多久|Runs for', '约 5–30 分钟|about 5–30 min'], ['电池寿命|Battery life', '约 3–5 年|about 3–5 years']],
    year: 1934, place: ['美国华盛顿|Washington DC, USA', 38.90, -77.04],
    hist: '1934 年，约翰·汉利（John J. Hanley）的“不中断供电”装置获得美国专利，是早期的 UPS 构想之一。|In 1934 John J. Hanley was granted a US patent for apparatus giving an “uninterrupted supply” of electricity, one of the early UPS ideas.',
    facts: ['医院、数据中心和机场都有很大的 UPS，后面还接着柴油发电机。|Hospitals, data centres and airports have huge UPS systems, backed by diesel generators.', '热会让电池老得快，在马来西亚最好把 UPS 放在通风阴凉处。|Heat ages batteries quickly, so in Malaysia keep a UPS somewhere cool and airy.'],
    safety: 'UPS 拔掉插头后输出口仍然有电！不要接电热水壶、吹风机等大功率电器，也不要自己拆换电池。|A UPS still has live outlets even when unplugged! Do not run kettles or hair dryers from it, and leave battery changes to someone trained.',
    quiz: [
      ['停电时，电脑的电从哪里来？|In a power cut, where does the computer get power?', ['插座|The socket', 'UPS 里的电池|The battery in the UPS', '屏幕|The screen'], 1, '电池的电经过逆变器变成交流电。|Battery power goes through an inverter to become AC.'],
      ['UPS 切换有多快？|How fast does a UPS switch over?', ['几毫秒|A few milliseconds', '一分钟|A minute', '一小时|An hour'], 0, '快到电脑来不及关机。|So quick the computer has no time to switch off.'],
      ['UPS 的主要用途是？|What is a UPS mainly for?', ['整天代替市电|Replacing the mains all day', '让网络变快|Making the internet faster', '给你时间存档和安全关机|Giving time to save and shut down safely'], 2, '家用 UPS 一般只能撑几分钟到半小时。|A home UPS usually lasts from minutes to half an hour.']
    ],
    wiki: ['Uninterruptible power supply', '不间断电源'], media: 'uninterruptible power supply',
    ctrl: { n: '市电状态|Mains supply', min: 0, max: 2, step: 1, val: 0, names: ['停电|Blackout', '电压太低|Too low', '正常|Normal'] },
    out: function (v, S) { v = upsGrid(v, S); return [['市电|Mains', ['0 V', '约 160 V|about 160 V', '约 230 V|about 230 V'][v]], ['供电来源|Power from', v === 2 ? '市电|the mains' : '电池|the battery'], ['电脑得到|Computer gets', '230 V ✓']]; },
    chain: ['市电|Mains', '电池|Battery', '逆变|Inverter', '电脑不断电|Computer stays on'],
    view: { cam: [2.4, 2.9, 6.9], at: [0.1, 1.6, 0] },
    steps: [
      { c: 'UPS（黑色机箱）接在墙上插座和电脑之间，像一个守门员。|The UPS (black box) sits between the wall socket and the computer, like a goalkeeper.', chain: 0 },
      { c: '市电正常时，电流直接穿过 UPS 去电脑（黄点），另有一点电流给底部的电池充电（绿点）。|With normal mains, current passes straight through to the computer (yellow dots) while a little charges the battery at the bottom (green dots).', chain: 0, xray: true, cam: [1.5, 2.6, 5], at: [-0.5, 1.2, 0] },
      { c: '突然停电！墙上的灯灭了。继电器“嗒”一声，几毫秒内改用电池。|Power cut! The wall lamp goes out. A relay clicks and within milliseconds the battery takes over.', chain: 1, xray: true, cam: [1.9, 2.7, 5.2], at: [-0.3, 1.4, 0] },
      { c: '电池给的是直流电，逆变器和变压器把它变成 230 伏交流电（橙点）。|The battery gives DC. The inverter and transformer turn it into 230 V AC (orange dots).', chain: 2, xray: true, cam: [0.9, 2.5, 4], at: [-0.75, 1.3, 0] },
      { c: '房间暗了，电脑却还亮着。UPS 哔哔提醒：快存档，电池只能撑一会儿。|The room is dark but the computer is still on. The UPS beeps: save your work, the battery will not last long.', chain: 3 }
    ],
    sound: 'beep', loud: function (S) { return S.on && upsGrid(S.v, S) < 2 ? 0.8 : 0; },
    build: function (K, S) {
      var M = K.m, grid = function () { return upsGrid(S.v, S); };
      K.room('desk', { wall: -1.5, paint: '#e6edf2', top: '#b98a5c' });
      var u = K.group([-0.78, 0, 0.25]);
      K.box(1.05, 2.0, 1.7, M.plastic('#2b2f37'), [0, 1.08, 0], { p: u, r: 0.07, shell: true });
      plate(K, 0.93, 1.86, 0.06, M.gloss('#171a20'), [0, 1.08, 0.86], { p: u, r: 0.08, shell: true });
      [[-0.4, 0.65], [0.4, 0.65], [-0.4, -0.65], [0.4, -0.65]].forEach(function (q) { K.cyl(0.07, 0.08, 0.09, M.rubber(), [q[0], 0.045, q[1]], { p: u }); });
      for (var i = 0; i < 6; i++) { K.box(0.66, 0.03, 0.02, M.matte('#3d434e'), [0, 0.35 + i * 0.09, 0.892], { p: u, r: 0, shell: true }); K.box(0.02, 0.05, 1.1, M.matte('#15171b'), [0.527, 0.4 + i * 0.12, 0], { p: u, r: 0, shell: true }); }
      var lvl = 1;
      K.screen(0.68, 0.46, function (g, W, HH) {
        var bat = S.on && grid() < 2;
        g.fillStyle = !S.on ? '#17202a' : bat ? '#ffb347' : '#7ad8ff'; g.fillRect(0, 0, W, HH);
        g.fillStyle = '#10202c'; g.font = '800 66px system-ui'; g.fillText(!S.on ? '' : bat ? 'BATTERY' : 'MAINS OK', 30, 86);
        for (var i = 0; i < 5; i++) { g.lineWidth = 6; g.strokeStyle = '#10202c'; g.strokeRect(34 + i * 88, 130, 72, 80); if (S.on && i < Math.ceil(lvl * 5)) g.fillRect(42 + i * 88, 138, 56, 64); }
        g.font = '700 74px system-ui'; if (S.on) g.fillText('OUT 230 V', 30, 306);
      }, [0, 1.62, 0.895], { p: u });
      K.cyl(0.13, 0.13, 0.05, M.chrome(), [0, 1.16, 0.9], { p: u, rx: PI / 2 });
      var bm = M.glow('#3ddc84', 0.4); K.cyl(0.09, 0.09, 0.06, bm, [0, 1.16, 0.905], { p: u, rx: PI / 2 });
      /* inside: sealed battery, transformer, inverter board, relay */
      K.box(0.82, 0.66, 1.35, M.matte('#454b57'), [0, 0.5, 0], { p: u });
      K.box(0.84, 0.12, 1.37, M.matte('#5b6373'), [0, 0.79, 0], { p: u });
      K.text('12 V  DC', 0.8, 0.26, [0, 0.48, 0.682], { p: u, color: '#fff' });
      K.box(0.1, 0.12, 0.1, M.plastic('#e0342e'), [-0.24, 0.9, 0.5], { p: u }); K.box(0.1, 0.12, 0.1, M.plastic('#2b6fd6'), [0.24, 0.9, 0.5], { p: u });
      K.box(0.62, 0.5, 0.3, M.iron(), [0, 1.2, -0.4], { p: u });
      K.coil([0, 1.2, -0.4], 0.27, 0.34, 9, 0.028, M.copper(), { p: u });
      K.pcb(0.84, 1.15, [0, 1.6, 0.1], { p: u });
      for (i = 0; i < 4; i++) K.box(0.05, 0.22, 0.3, M.metal('#cfd4da'), [-0.32 + i * 0.09, 1.75, 0.45], { p: u, r: 0.01 });
      K.box(0.2, 0.17, 0.26, M.glass('#cfe8f5', 0.35), [0.28, 1.71, -0.2], { p: u });
      var arm = K.box(0.03, 0.03, 0.22, M.copper(), [0.28, 1.71, -0.2], { p: u, r: 0 });
      var normal = function (s) { return s.on && grid() === 2; }, onbat = function (s) { return s.on && grid() < 2; };
      inflow(K, [[-0.3, 1.6, -0.85], [-0.3, 1.78, -0.5], [0.28, 1.78, -0.2], [0.3, 1.5, -0.85]], { p: u, when: normal, n: 10 });
      inflow(K, [[-0.3, 1.78, -0.5], [-0.3, 1.66, 0.3], [-0.24, 0.95, 0.5], [-0.1, 0.5, 0.3]], { p: u, when: normal, color: '#35e58a', n: 7, speed: 0.6 });
      inflow(K, [[-0.1, 0.55, 0.72], [-0.24, 0.98, 0.55], [-0.24, 1.72, 0.45], [0, 1.7, 0.1], [0, 1.25, -0.2], [0.28, 1.78, -0.2], [0.3, 1.5, -0.85]], { p: u, when: onbat, color: '#ff7a1a', n: 17, speed: 1.6, size: 0.2 });
      K.mains([-1.45, 2.75, -1.44], [[-1.48, 2.2, -1.25], [-1.2, 1.7, -1.1], [-1.08, 1.6, -0.62]], { when: function (s) { return grid() > 0 && s.step >= 1; } });
      /* computer */
      var mo = K.group([0.88, 0, -0.35], { ry: -0.12 });
      K.box(0.7, 0.05, 0.5, M.black(), [0, 0.03, 0], { p: mo }); K.box(0.14, 0.75, 0.08, M.black(), [0, 0.4, -0.06], { p: mo });
      K.box(1.85, 1.22, 0.1, M.black(), [0, 1.32, 0], { p: mo });
      K.screen(1.74, 1.08, function (g, W, HH) {
        if (!S.on) { g.fillStyle = '#0c0f14'; g.fillRect(0, 0, W, HH); return; }
        g.fillStyle = '#dfeaf7'; g.fillRect(0, 0, W, HH); g.fillStyle = '#2f6fdc'; g.fillRect(0, 0, W, 34);
        g.fillStyle = '#fff'; g.fillRect(30, 54, 300, 240);
        g.fillStyle = '#93a3b8'; for (var i = 0; i < 7; i++) { var L = i < Math.floor(H.frac(S.t * 0.12) * 8) ? 180 + H.rnd(i) * 90 : 0; g.fillRect(48, 76 + i * 28, L, 10); }
        g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(420, 130, 48, 0, 7); g.fill(); g.fillStyle = '#5fc27e'; g.beginPath(); g.moveTo(350, 270); g.lineTo(410, 170); g.lineTo(490, 270); g.fill();
      }, [0, 1.32, 0.053], { p: mo });
      K.box(1.1, 0.05, 0.36, M.plastic('#e5e8ec'), [0.95, 0.03, 0.75]);
      for (i = 0; i < 30; i++) K.box(0.08, 0.03, 0.07, M.white(), [0.5 + (i % 10) * 0.1, 0.065, 0.65 + Math.floor(i / 10) * 0.1], { r: 0.008, cast: false });
      var out = [[-0.48, 1.5, -0.62], [-0.45, 0.9, -1.05], [-0.1, 0.12, -1.05], [0.6, 0.08, -0.95], [0.88, 0.7, -0.62], [0.88, 1.1, -0.45]];
      K.tube(out, 0.035, M.rubber('#3a3f47'), { seg: 90 }); K.flow(out, { sharp: false, n: 14 });
      /* wall lamp straight on the mains: dies in a power cut */
      K.cyl(0.14, 0.14, 0.08, M.brass(), [0.75, 3.05, -1.46], { rx: PI / 2 }); K.rod([0.75, 3.05, -1.45], [0.75, 3.05, -1.2], 0.03, M.brass());
      var sm = M.glow('#ffe2a0', 0); K.cyl(0.16, 0.3, 0.36, sm, [0.75, 3.02, -1.15], { open: true, cast: false }); sm = K.root.children[K.root.children.length - 1].material;
      var halo = K.glow([0.75, 2.95, -0.95], '#ffd98a', 1.2);
      K.on(function () {
        var g = grid(), lit = g === 2 ? 1 : g === 1 ? 0.3 : 0;
        sm.emissiveIntensity = lit; halo.material.opacity = lit * 0.4;
        K.dim = S.on ? (1 - lit) * 0.62 : 0;
        lvl = onbat(S) ? Math.max(0.2, lvl - S.dt * 0.03) : Math.min(1, lvl + S.dt * 0.2);
        bm.color.set(onbat(S) ? '#ff9d2e' : '#3ddc84'); bm.emissive.copy(bm.color); bm.emissiveIntensity = S.on ? (onbat(S) ? 0.6 + 0.8 * (Math.sin(S.t * 7) > 0 ? 1 : 0) : 1) : 0.05;
        arm.rotation.x = onbat(S) ? -0.35 : 0.35;
      });
      K.label('UPS 主机|UPS unit', [-0.78, 2.15, 1.0], { to: 1 });
      K.label('蓄电池|Battery', [-0.78, 0.45, 1.0], { xray: true });
      K.label('变压器|Transformer', [-0.55, 1.2, 0.0], { xray: true });
      K.label('继电器|Relay', [-0.45, 1.85, 0.1], { xray: true });
      K.label('电脑|Computer', [1.2, 0.62, 0.0], { to: 1 });
      K.label('墙灯|Wall lamp', [0.75, 3.35, -1.1], { from: 2 });
    }
  });

  /* ================= 3. wall clock ================= */
  H.item({
    id: 'wall-clock', room: 'time', e: '🕙', n: '挂钟|Wall clock',
    what: '挂在墙上的石英钟，用一颗小电池就能准准地走一两年。|A quartz clock on the wall. One small battery keeps it on time for a year or two.',
    how: '电池让一小片石英晶体振动，每秒正好 32,768 次。芯片数这些振动，每数满一秒就送一个电脉冲给线圈。线圈变成电磁铁，把小磁铁转子推半圈，齿轮再把它变成秒针、分针和时针的走动。|The battery makes a tiny quartz crystal vibrate exactly 32,768 times a second. A chip counts the vibrations and sends one pulse each second to a coil. The coil becomes an electromagnet and flips a small magnet rotor half a turn, and gears turn that into the second, minute and hour hands.',
    nums: [['石英振动|Quartz vibration', '32,768 次/秒|32,768 per second'], ['电池|Battery', '一颗 AA，1.5 V|one AA, 1.5 V'], ['误差|Error', '每月约 15–30 秒|about 15–30 s a month'], ['分针快过时针|Minute vs hour hand', '12 倍|12 times faster']],
    year: 1927, place: ['美国纽约|New York City, USA', 40.71, -74.01],
    hist: '1927 年，沃伦·马里森（Warren Marrison）和同事在纽约做出第一台石英钟，那时大得像一个柜子。|In 1927 Warren Marrison and a colleague built the first quartz clock in New York. It was as big as a cabinet.',
    facts: ['32,768 等于 2 连乘 15 次，芯片只要对半分 15 次就刚好得到一秒一次。|32,768 is 2 multiplied by itself 15 times, so a chip that halves it 15 times gets exactly one pulse a second.', '石英是地壳里很常见的矿物，沙滩上的沙子大多也是石英。|Quartz is a very common mineral; most beach sand is quartz too.'],
    safety: '挂钟要用牢固的钉子或挂钩，掉下来会砸伤人。长期不用就取出电池，防止漏液腐蚀。换下的电池不要让小孩碰。|Hang it on a strong nail or hook, because a falling clock can hurt someone. Take the battery out if it is not in use so it cannot leak, and keep old batteries away from small children.',
    quiz: [
      ['什么给石英钟提供稳定的节拍？|What gives a quartz clock its steady beat?', ['风|Wind', '振动的石英晶体|A vibrating quartz crystal', '水滴|Dripping water'], 1, '石英通电后以固定频率振动。|Quartz vibrates at a fixed rate when powered.'],
      ['为什么秒针每秒跳一下？|Why does the second hand jump once a second?', ['芯片每秒送一个脉冲|The chip sends one pulse a second', '电池每秒坏一次|The battery fails each second', '地球在震动|The Earth shakes'], 0, '每个脉冲推动转子半圈。|Each pulse turns the rotor half a turn.'],
      ['分针转一圈，时针走多少？|When the minute hand goes once round, how far does the hour hand go?', ['一整圈|A full circle', '不动|Not at all', '一个大格（一小时）|One number (one hour)'], 2, '齿轮把速度减慢 12 倍。|Gears slow it down 12 times.']
    ],
    wiki: ['Quartz clock', '石英鐘'], media: 'quartz wall clock movement',
    ctrl: { n: '时间快慢|How fast time runs', min: 0, max: 3, step: 1, val: 1, names: ['取出电池|Battery out', '真实速度|Real speed', '快 60 倍|60× faster', '快 720 倍|720× faster'] },
    out: function (v) { return [['秒针|Second hand', ['停住|stopped', '每秒跳 1 格|1 tick a second', '每秒转 1 圈|1 turn a second', '太快看不清|a blur'][v]], ['分针走一圈要|Minute hand takes', ['—', '1 小时|1 hour', '1 分钟|1 minute', '5 秒|5 seconds'][v]]]; },
    chain: ['电池|Battery', '石英振动|Quartz vibration', '电磁脉冲|Magnetic pulse', '齿轮转动|Gears', '指针报时|Hands show time'],
    view: { cam: [1.5, 2.4, 5.2], at: [0, 1.85, -0.3] },
    steps: [
      { c: '挂钟后面藏着一个小小的机芯，电来自一颗 AA 电池。|Behind the face hides a small movement, powered by one AA battery.', chain: 0 },
      { c: '电流让石英晶体（像一把小音叉）快速振动，每秒 32,768 次。|The current makes the quartz crystal, shaped like a tiny tuning fork, vibrate 32,768 times a second.', chain: 1, xray: true, cam: [-0.5, 2.4, 2.6], at: [-0.3, 2.1, -0.4] },
      { c: '芯片数满一秒，就送一个脉冲给铜线圈。线圈变成磁铁，把红蓝小转子推半圈。|When the chip has counted one second it sends a pulse to the copper coil. The coil turns magnetic and flips the red-and-blue rotor half a turn.', chain: 2, xray: true, cam: [0.5, 2.7, 2.9], at: [0.1, 2.15, -0.4] },
      { c: '小转子带动齿轮。一个比一个慢，正好变成秒、分、时三种速度。|The little rotor drives the gears. Each one is slower than the last, giving seconds, minutes and hours.', chain: 3, xray: true, cam: [0.2, 2.2, 3.6], at: [0, 1.95, -0.4] },
      { c: '三根指针在同一个中心转动，告诉你现在几点。把滑块调快，看看时针怎样慢慢跟上。|Three hands turn on the same centre and tell you the time. Speed it up and watch the hour hand slowly follow.', chain: 4 }
    ],
    sound: 'tick', loud: function (S) { return S.k * (S.v > 0 ? 0.7 : 0); },
    build: function (K, S) {
      var M = K.m;
      K.room('room', { wall: -0.75, paint: '#dfe9e4' });
      var c = K.group([0, 1.95, -0.42]), R = 1.32;
      K.cyl(R, R, 0.46, M.wood('#7d5434'), [0, 0, 0], { p: c, rx: PI / 2, open: true, shell: true, seg: 64 });
      K.torus(R, 0.09, M.wood('#7d5434'), [0, 0, 0.23], { p: c, shell: true });
      K.torus(R - 0.1, 0.02, M.brass(), [0, 0, 0.25], { p: c });
      K.cyl(R - 0.02, R - 0.02, 0.03, M.matte('#fdfbf4'), [0, 0, 0.15], { p: c, rx: PI / 2, shell: true, seg: 64 });
      for (var i = 0; i < 60; i++) {
        var a = i / 60 * PI * 2, big = i % 5 === 0;
        K.box(big ? 0.035 : 0.014, big ? 0.11 : 0.06, 0.01, M.black(), [Math.sin(a) * 1.12, Math.cos(a) * 1.12, 0.172], { p: c, rz: -a, r: 0, cast: false });
      }
      for (i = 1; i <= 12; i++) { a = i / 12 * PI * 2; K.text(String(i), 0.36, 0.3, [Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.175], { p: c, color: '#23262d' }); }
      K.cyl(R - 0.09, R - 0.09, 0.01, M.glass('#ffffff', 0.06), [0, 0, 0.36], { p: c, rx: PI / 2, seg: 64 });
      function hand(len, w, z, col, tail) { var g = K.group([0, 0, z], { p: c }); K.box(w, len + tail, 0.015, col, [0, (len - tail) / 2, 0], { p: g, r: 0.006 }); return g; }
      var hh = hand(0.58, 0.075, 0.2, M.black(), 0.1), mh = hand(0.92, 0.05, 0.225, M.black(), 0.14), sh = hand(0.98, 0.02, 0.25, M.gloss('#d92f2f'), 0.24);
      K.cyl(0.055, 0.055, 0.07, M.gloss('#d92f2f'), [0, 0, 0.24], { p: c, rx: PI / 2 });
      /* movement behind the dial */
      var m = K.group([0, 0, -0.04], { p: c });
      K.box(1.5, 1.5, 0.3, M.plastic('#262a31'), [0, 0, 0], { p: m, r: 0.05, shell: true });
      K.battery([0, -0.56, 0.02], 1.05, { p: m });
      K.box(0.5, 0.42, 0.03, M.plastic('#0f7a45'), [-0.44, 0.02, 0.02], { p: m, r: 0.01 });
      K.box(0.2, 0.2, 0.06, M.black(), [-0.5, -0.02, 0.06], { p: m });
      /* quartz tuning fork in its little can (glass so that it can be seen) */
      var q = K.group([-0.5, 0.44, 0.06], { p: m });
      K.cyl(0.13, 0.13, 0.5, M.glass('#d5dde6', 0.28), [0, 0, 0], { p: q });
      K.cyl(0.13, 0.13, 0.05, M.metal(), [0, -0.25, 0], { p: q });
      var cr = M.glow('#a5f0ff', 0.2);
      K.box(0.13, 0.12, 0.05, cr, [0, -0.15, 0], { p: q, r: 0.01 });
      var t1 = K.group([-0.043, -0.1, 0], { p: q }), t2 = K.group([0.043, -0.1, 0], { p: q });
      K.box(0.04, 0.3, 0.05, cr, [0, 0.15, 0], { p: t1, r: 0.008 }); K.box(0.04, 0.3, 0.05, cr, [0, 0.15, 0], { p: t2, r: 0.008 });
      K.waves([-0.5, 0.52, 0.1], { p: m, color: '#22a7c9', r0: 0.1, r1: 0.34, n: 3, speed: 1.4, when: function (s) { return s.on && s.v > 0 && s.xray && s.step === 1; } });
      /* coil, iron stator and rotor magnet */
      var cu = M.copper({ own: true });
      K.box(1.0, 0.09, 0.06, M.iron(), [0.16, 0.6, 0.02], { p: m, r: 0.01 });
      K.coil([0.14, 0.6, 0.02], 0.1, 0.52, 14, 0.02, cu, { p: m, axis: 'x' });
      K.box(0.09, 0.3, 0.06, M.iron(), [0.62, 0.5, 0.02], { p: m, r: 0.01 }); K.box(0.09, 0.24, 0.06, M.iron(), [0.26, 0.5, 0.02], { p: m, r: 0.01 });
      var rot = K.group([0.44, 0.38, 0.05], { p: m });
      K.box(0.1, 0.19, 0.09, M.plastic('#d83b3b'), [-0.05, 0, 0], { p: rot, r: 0.02 }); K.box(0.1, 0.19, 0.09, M.plastic('#2f6fe0'), [0.05, 0, 0], { p: rot, r: 0.02 });
      var g1 = K.gear(0.22, 22, 0.04, M.plastic('#f0b53a'), [0.33, 0.12, 0.05], { p: m }), g2 = K.gear(0.27, 30, 0.04, M.brass(), [0, -0.09, 0.0], { p: m }), g3 = K.gear(0.34, 40, 0.04, M.plastic('#e8e4da'), [0, 0, 0.1], { p: m }), g4 = K.gear(0.17, 16, 0.04, M.brass(), [0.44, -0.2, 0.09], { p: m });
      K.cyl(0.03, 0.03, 0.3, M.chrome(), [0, 0, 0.12], { p: m, rx: PI / 2 });
      var live = function (s) { return s.on && s.v > 0; };
      inflow(K, [[-0.5, -0.5, 0.2], [-0.72, -0.3, 0.12], [-0.6, 0, 0.12], [-0.5, 0.3, 0.12]], { p: m, when: live, n: 7, size: 0.12 });
      inflow(K, [[-0.4, 0.05, 0.12], [-0.18, 0.4, 0.14], [-0.1, 0.62, 0.14], [0.4, 0.66, 0.14]], { p: m, when: live, n: 7, size: 0.12 });
      var time = 10 * 3600 + 8 * 60 + 30, puls = 0, last = 0, shown = 0;
      K.on(function () {
        var rate = live(S) ? [0, 1, 60, 720][S.v] : 0;
        time += S.dt * rate;
        var s = Math.floor(time);
        if (s !== last) { puls = 1; last = s; }
        puls = Math.max(0, puls - S.dt * 3.2);
        var want = S.v > 1 ? time : s;
        shown += (want - shown) * (S.v > 1 ? 1 : Math.min(1, S.dt * 22)); if (Math.abs(want - shown) > 3) shown = want;
        sh.rotation.z = -shown / 60 * PI * 2; mh.rotation.z = -time / 3600 * PI * 2; hh.rotation.z = -time / 43200 * PI * 2;
        var rs = S.v > 1 ? S.t * 9 * S.v : shown * PI;
        rot.rotation.z = rs; g1.rotation.z = -rs / 12; g2.rotation.z = rs / 16; g3.rotation.z = -shown / 60 * PI * 2; g4.rotation.z = rs / 9;
        cu.emissive.set('#ff7a18'); cu.emissiveIntensity = S.v > 1 ? 0.6 : puls * 1.1;
        var w = live(S) ? Math.sin(S.t * 55) * 0.13 : 0;
        t1.rotation.z = w; t2.rotation.z = -w; cr.emissiveIntensity = live(S) ? 0.7 : 0.1;
      });
      K.label('石英晶体|Quartz crystal', [-0.5, 2.72, -0.3], { xray: true });
      K.label('线圈|Coil', [0.18, 2.62, -0.3], { xray: true });
      K.label('转子|Rotor', [0.7, 2.3, -0.3], { xray: true, from: 2 });
      K.label('AA 电池|AA battery', [0.1, 1.38, -0.3], { xray: true });
      K.label('齿轮|Gears', [0.42, 1.75, -0.3], { xray: true, from: 3 });
    }
  });

  /* ================= 4. alarm clock ================= */
  H.item({
    id: 'alarm-clock', room: 'time', e: '⏰', n: '电子闹钟|Digital alarm clock',
    what: '放在床头，用发光数字显示时间，到点就响起来叫你起床。|A bedside clock with glowing numbers that sounds an alarm to wake you up.',
    how: '小变压器把市电变成安全的低电压。芯片数着稳定的节拍，每分钟更新一次发光二极管组成的数字。它不断比较“现在”和“闹钟时间”，两个一样时，就让压电片快速弯曲振动，发出哔哔声。|A small transformer turns mains into a safe low voltage. A chip counts a steady beat and updates numbers made of glowing LEDs every minute. It keeps comparing “now” with the alarm time; when they match, it makes a piezo disc bend back and forth quickly, and you hear beeps.',
    nums: [['每个数字|Each digit', '7 段灯条|7 light bars'], ['哔哔声频率|Beep pitch', '约 2–4 千赫|about 2–4 kHz'], ['用电|Power use', '约 1–3 W|about 1–3 W'], ['贪睡|Snooze', '约 9 分钟|about 9 min']],
    year: 1787, place: ['美国康科德|Concord, New Hampshire, USA', 43.21, -71.54],
    hist: '1787 年，钟匠利瓦伊·哈钦斯（Levi Hutchins）给自己做了一个闹钟，只能在清晨 4 点响。电子数字闹钟到 1970 年代才普及。|In 1787 the clockmaker Levi Hutchins made himself an alarm clock that rang only at 4 a.m. Digital alarm clocks became common in the 1970s.',
    facts: ['只要 7 条灯条，就能拼出 0 到 9 的所有数字；数字 8 会把 7 条全部点亮。|Seven light bars can make every digit from 0 to 9; an 8 lights all seven.', '很多闹钟里有小备用电池，停电时继续计时。|Many alarm clocks have a small backup battery that keeps time in a power cut.'],
    safety: '电线不要压在床垫或枕头下。备用的纽扣电池被吞下非常危险，电池盖要用螺丝锁好。|Keep the cord out from under mattresses and pillows. Button batteries are very dangerous if swallowed, so the battery cover must stay screwed shut.',
    quiz: [
      ['数字 8 要点亮几条灯条？|How many bars light up for the number 8?', ['7 条|7', '5 条|5', '3 条|3'], 0, '8 用上了全部 7 段。|An 8 uses all seven bars.'],
      ['闹钟什么时候会响？|When does the alarm sound?', ['天亮时|When the sun rises', '你翻身时|When you roll over', '现在时间等于设定时间|When the time equals the set time'], 2, '芯片一直在比较两个时间。|The chip compares the two times all the time.'],
      ['哔哔声是谁发出的？|What makes the beeping?', ['灯条|The light bars', '振动的压电片|A vibrating piezo disc', '电线|The cable'], 1, '压电片通电会弯曲，推动空气发声。|A piezo disc bends with voltage and pushes the air.']
    ],
    wiki: ['Alarm clock', '闹钟'], media: 'digital alarm clock LED',
    ctrl: { n: '现在的时间|Time now', min: 0, max: 5, step: 1, val: 3, names: ['6:57', '6:58', '6:59', '7:00 响|7:00 ring', '7:01 响|7:01 ring', '按下贪睡|Snooze'] },
    out: function (v) { return [['闹钟设定|Alarm set', '7:00'], ['状态|Status', v < 3 ? '还有 ' + (3 - v) + ' 分钟|' + (3 - v) + ' min to go' : v < 5 ? '正在响！|ringing!' : '贪睡中|snoozing'], ['声音|Sound', v === 3 || v === 4 ? '约 70–80 分贝|about 70–80 dB' : '安静|quiet']]; },
    chain: ['市电|Mains', '低压直流|Low-voltage DC', '芯片计时|Chip counts', '振动|Vibration', '声音|Sound'],
    view: { cam: [2.3, 2.7, 6.3], at: [0, 1.5, 0] },
    steps: [
      { c: '电从床头的插座沿电线来到闹钟。|Electricity comes from the bedside socket along the cable to the clock.', chain: 0 },
      { c: '变压器先把 230 伏降成几伏的安全低电压，再供给电路板。|A transformer first drops 230 V to a safe few volts for the circuit board.', chain: 1, xray: true, cam: [1.9, 3.0, 3.7], at: [0.3, 1.1, 0] },
      { c: '芯片数着稳定的节拍，点亮需要的灯条，拼出数字。|The chip counts a steady beat and lights just the bars it needs to form each number.', chain: 2, xray: true, cam: [-0.3, 2.3, 4.2], at: [0, 1.15, 0] },
      { c: '7:00 到了！芯片送出快速的电信号，压电片来回弯曲，推动空气。|It is 7:00! The chip sends fast signals and the piezo disc bends to and fro, pushing the air.', chain: 3, xray: true, cam: [-1.6, 3.6, 3.2], at: [-0.5, 1.5, 0] },
      { c: '哔哔声传到你的耳朵，该起床啦！按顶上的大键，可以再睡约 9 分钟。|Beeps reach your ears: time to get up! Press the big bar on top to doze about 9 more minutes.', chain: 4 }
    ],
    sound: 'beep', loud: function (S) { return S.step >= 3 && (S.v === 3 || S.v === 4) ? 1 : 0; },
    build: function (K, S) {
      var M = K.m, ring = function (s) { return s.step >= 3 && (s.v === 3 || s.v === 4); };
      K.room('desk', { wall: -1.9, paint: '#dfe3f2', top: '#a9764a' });
      /* window with the rising sun */
      K.screen(1.75, 1.5, function (g, W, HH) {
        var gr = g.createLinearGradient(0, 0, 0, HH), u = S.v / 5; gr.addColorStop(0, '#6fa6e8'); gr.addColorStop(0.7, '#ffd0a0'); gr.addColorStop(1, '#ffad7a'); g.fillStyle = gr; g.fillRect(0, 0, W, HH);
        g.fillStyle = '#fff3c2'; g.beginPath(); g.arc(330, 350 - u * 170, 56, 0, 7); g.fill();
        g.fillStyle = '#4e7f5c'; g.beginPath(); g.moveTo(0, HH); g.lineTo(0, 330); g.quadraticCurveTo(130, 250, 260, 340); g.quadraticCurveTo(390, 290, 512, 350); g.lineTo(512, HH); g.fill();
      }, [-0.62, 3.0, -1.88]);
      [[-0.62, 3.78, 1.95, 0.1], [-0.62, 2.22, 2.05, 0.12], [-0.62, 3, 0.07, 1.5], [-1.53, 3, 0.1, 1.6], [0.29, 3, 0.1, 1.6]].forEach(function (q) { K.box(q[2], q[3], 0.1, M.white(), [q[0], q[1], -1.85]); });
      /* clock body, on two books */
      K.box(2.5, 0.22, 1.5, M.matte('#c4574a'), [0, 0.12, 0], { r: 0.03 }); K.box(2.44, 0.16, 1.46, M.matte('#fbf6e9'), [0.05, 0.12, 0.02], { r: 0.01 });
      K.box(2.3, 0.2, 1.4, M.matte('#3f7f8c'), [0.05, 0.34, 0], { r: 0.03, ry: 0.06 });
      var c = K.group([0, 0.46, 0]);
      K.box(2.75, 1.42, 1.1, M.plastic('#f2f2ee'), [0, 0.74, 0], { p: c, r: 0.28, shell: true });
      K.box(2.4, 1.02, 0.05, M.gloss('#120d10'), [0, 0.74, 0.545], { p: c, r: 0.02, shell: true });
      [-0.9, 0.9].forEach(function (x) { K.box(0.4, 0.06, 0.7, M.rubber(), [x, 0.03, 0], { p: c }); });
      var bar = K.box(1.3, 0.14, 0.46, M.gloss('#ff8a3c'), [0, 1.49, 0], { p: c, r: 0.06 });
      K.text('SNOOZE', 0.7, 0.16, [0, 1.565, 0.02], { p: c, rx: -PI / 2, color: '#fff' });
      [-1, 1].forEach(function (d) { for (var i = 0; i < 2; i++) K.cyl(0.09, 0.09, 0.08, M.plastic('#9aa3b2'), [d * (0.85 + i * 0.25), 1.46, 0], { p: c }); });
      var disp = K.screen(2.3, 0.94, function (g, W, HH) {
        g.fillStyle = '#120608'; g.fillRect(0, 0, W, HH);
        var lit = S.on, v = S.v, s = v < 3 ? '65' + (7 + v) : v < 5 ? '70' + (v - 3) : '702', on = lit ? '#ff3b30' : '#2a0f12', off = '#260c0f';
        if (ring(S) && Math.sin(S.t * 8) > 0.5) on = '#ff8d80';
        var xs = [60, 215, 345];
        for (var i = 0; i < 3; i++) seg7(g, xs[i], 32, 102, 142, s[i], on, off);
        if (!lit || H.frac(S.t) < 0.6) { g.fillStyle = on; g.fillRect(180, 70, 18, 18); g.fillRect(180, 122, 18, 18); }
        g.fillStyle = lit ? '#ff7a6b' : '#2a0f12'; g.beginPath(); g.arc(480, 48, 11, 0, 7); g.fill(); g.font = '600 24px system-ui'; g.fillText('AM', 463, 172);
        g.beginPath(); g.arc(480, 108, 11, Math.PI, 0); g.lineTo(494, 124); g.lineTo(466, 124); g.fill();
      }, [0, 0.74, 0.573], { p: c });
      seeThrough(K, disp, 0.4);
      /* inside */
      K.pcb(1.75, 0.8, [-0.25, 0.14, -0.02], { p: c });
      K.box(0.46, 0.46, 0.24, M.iron(), [0.92, 0.42, -0.12], { p: c }); K.coil([0.92, 0.42, -0.12], 0.19, 0.34, 9, 0.024, M.copper(), { p: c });
      K.box(1.9, 0.72, 0.05, M.plastic('#0f7a45'), [0, 0.74, 0.42], { p: c, r: 0.01 });
      for (var i = 0; i < 3; i++) K.box(0.36, 0.56, 0.05, M.white(), [[-0.65, 0.04, 0.63][i], 0.74, 0.47], { p: c });
      K.cyl(0.17, 0.17, 0.07, M.chrome(), [0.4, 0.22, -0.3], { p: c });
      var pz = K.group([-0.72, 1.05, -0.12], { p: c });
      var brass = K.lathe([[0.001, 0.03], [0.16, 0.022], [0.3, 0]], M.brass(), null, { p: pz }), cer = K.cyl(0.18, 0.18, 0.02, M.ceramic(), [0, 0.035, 0], { p: pz });
      K.torus(0.3, 0.03, M.black(), null, { p: pz, rx: PI / 2 }); K.cyl(0.3, 0.3, 0.26, M.glass('#cfe8f5', 0.18), [0, -0.14, 0], { p: pz });
      inflow(K, [[1.25, 0.2, -0.5], [0.92, 0.42, -0.1], [0.5, 0.22, 0], [-0.4, 0.24, 0.02], [-0.4, 0.5, 0.42], [0.6, 0.74, 0.5]], { p: c, n: 16 });
      inflow(K, [[-0.45, 0.26, 0], [-0.72, 0.4, -0.12], [-0.72, 1.0, -0.12]], { p: c, color: '#ff5fa2', when: ring, n: 6, speed: 1.8 });
      K.mains([1.42, 2.75, -1.84], [[1.42, 2.2, -1.6], [1.55, 1.2, -1.5], [1.6, 0.6, -1.1], [1.4, 0.66, -0.6], [1.25, 0.66, -0.5]]);
      K.waves([-0.72, 1.62, -0.12], { axis: 'y', color: '#ff7a1a', r0: 0.25, r1: 1.0, move: [0, 1.0, 0], when: ring, speed: 1.1, n: 5 });
      var fg = finger(K, [0.1, 2.1, 0], 0.9, { rx: -PI / 2 + 0.5 }), fy = 1.2;
      K.on(function () {
        var w = ring(S) ? Math.sin(S.t * 60) : 0;
        brass.scale.y = 1 + w * 1.8; cer.position.y = 0.035 + w * 0.05;
        c.rotation.z = ring(S) ? Math.sin(S.t * 38) * 0.006 : 0;
        var sn = S.on && S.v === 5;
        fy += ((sn ? 0 : 1.6) - fy) * Math.min(1, S.dt * 4); fg.visible = fy < 1.4; fg.position.y = 1.96 + fy;
        bar.position.y = 1.49 - (fy < 0.1 ? 0.05 : 0);
      });
      K.label('变压器|Transformer', [0.95, 0.95, 0.1], { xray: true });
      K.label('芯片|Chip', [-0.45, 0.62, 0.3], { xray: true, to: 2 });
      K.label('压电片|Piezo disc', [-0.72, 1.6, 0.1], { xray: true });
      K.label('贪睡键|Snooze bar', [0.35, 2.05, 0.2], { from: 4 });
    }
  });

  /* ================= 5. doorbell ================= */
  /* one ring cycle = 3 s: pressed for the first second */
  var bellPos = function (S) { if (!S.on || S.v === 0) return 0; if (S.v === 1) return 1; return H.frac(S.t / 3) < 0.34 ? 1 : 0; };
  H.item({
    id: 'doorbell', room: 'time', e: '🔔', n: '门铃|Doorbell',
    what: '客人在门外按一下，屋里就“叮咚”响，告诉你有人来了。|A visitor presses a button outside and a “ding-dong” inside tells you someone is there.',
    how: '变压器先把市电降到安全的低电压。按下按钮，电路接通，电流流过线圈，线圈变成电磁铁，把铁棒吸向右边敲响第一块金属片：“叮”。松开按钮，磁力消失，弹簧把铁棒弹回去敲响另一块：“咚”。|A transformer first lowers the mains to a safe voltage. Pressing the button closes the circuit: current flows through a coil, which becomes an electromagnet and pulls an iron rod against the first metal bar, “ding”. Let go and the magnetism stops; a spring throws the rod back against the other bar, “dong”.',
    nums: [['门铃电压|Bell voltage', '约 8–24 V|about 8–24 V'], ['声音|Loudness', '约 70–85 分贝|about 70–85 dB'], ['“叮”和“咚”|Ding and dong', '两块长短不同的金属片|two bars of different length'], ['无线款|Wireless models', '用无线电传信号|use a radio signal']],
    year: 1831, place: ['美国奥尔巴尼|Albany, New York, USA', 42.65, -73.75],
    hist: '1831 年，约瑟夫·亨利（Joseph Henry）在奥尔巴尼用电磁铁，让一英里长电线另一头的铃响起来，这是电门铃的原理。|In 1831 Joseph Henry in Albany used an electromagnet to ring a bell at the far end of a mile of wire. This is the idea behind the electric doorbell.',
    facts: ['按住不放只会听到“叮”，松手才有“咚”。|Hold the button and you hear only the “ding”; the “dong” comes when you let go.', '金属片越短，声音越高。木琴也是这个道理。|The shorter the metal bar, the higher the note. A xylophone works the same way.'],
    safety: '室外按钮只能用低电压或无线款，防雨水漏电。不确定是谁时，小孩不要自己开门。|Outdoor buttons must be low-voltage or wireless so rain cannot make them dangerous. Children should not open the door alone if they do not know who is there.',
    quiz: [
      ['按下按钮时，线圈变成什么？|What does the coil become when you press the button?', ['电磁铁|An electromagnet', '灯泡|A light bulb', '电池|A battery'], 0, '有电流的线圈就有磁力。|A coil carrying current is magnetic.'],
      ['“咚”是什么时候响的？|When does the “dong” sound?', ['还没按时|Before pressing', '下雨时|When it rains', '松开按钮时|When you let go'], 2, '弹簧把铁棒推回去敲另一块金属片。|A spring pushes the rod back onto the other bar.'],
      ['为什么门铃要用变压器？|Why does a doorbell need a transformer?', ['让声音更大|To be louder', '把市电降到安全的低电压|To lower mains to a safe voltage', '让按钮发光|To light the button'], 1, '按钮在室外会淋雨，低电压更安全。|The button gets wet outdoors, so low voltage is safer.']
    ],
    wiki: ['Doorbell', '门铃'], media: 'doorbell chime',
    ctrl: { n: '按钮|Button', min: 0, max: 2, step: 1, val: 2, names: ['不按|Not pressed', '一直按住|Held down', '一按一放|Press, let go'] },
    out: function (v) { return [['电路|Circuit', ['断开|open', '接通|closed', '通 → 断|closed, then open'][v]], ['你听到|You hear', ['安静|silence', '只有“叮”|only “ding”', '叮——咚|ding-dong'][v]]]; },
    chain: ['低压电|Low voltage', '电磁铁|Electromagnet', '敲击|Strike', '声音|Sound'],
    view: { cam: [1.5, 2.3, 6.4], at: [0, 1.75, -0.4] },
    steps: [
      { c: '左下是门外的按钮，右下的变压器把市电变成安全的低电压，上面是屋里的响铃。|Lower left is the button outside the door. Lower right, a transformer makes a safe low voltage. Above is the chime inside the house.', chain: 0 },
      { c: '手指一按，按钮里的两片金属碰在一起，电路接通，电流跑向响铃。|A finger presses, two metal strips inside the button touch, the circuit closes and current runs to the chime.', chain: 0, xray: true, cam: [0.9, 2.0, 5.4], at: [0, 1.75, -0.5] },
      { c: '铜线圈变成电磁铁，把铁棒吸向右边，敲响短的金属片：“叮！”|The copper coil becomes an electromagnet, pulls the iron rod to the right and strikes the short bar: “ding!”', chain: 1, xray: true, cam: [0.4, 3.1, 3.4], at: [0, 2.65, -0.4] },
      { c: '松手后没有电流，弹簧把铁棒弹回左边，敲响长的金属片：“咚！”|Let go and the current stops. The spring throws the rod back to the left onto the long bar: “dong!”', chain: 2, xray: true, cam: [-0.7, 3.0, 3.6], at: [0, 2.65, -0.4] },
      { c: '金属片振动，推动空气，“叮咚”声传遍屋子。|The bars vibrate and push the air, and the “ding-dong” spreads through the house.', chain: 3 }
    ],
    sound: 'bell', loud: function (S) { return S.on && S.v === 2 ? 1 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('room', { wall: -0.75, paint: '#f0e2cf' });
      /* chime */
      var c = K.group([0, 2.65, -0.42]);
      var slots = []; for (var i = 0; i < 9; i++) slots.push([-0.64 + i * 0.16, -0.02, 0.055, 0.62, 0.025]);
      noEdges(plate(K, 2.45, 1.3, 0.06, M.white(), [0, 0, 0.36], { p: c, r: 0.16, holes: slots, shell: true }));
      [[0, 0.635, 2.3, 0.05], [0, -0.635, 2.3, 0.05], [1.21, 0, 0.05, 1.05], [-1.21, 0, 0.05, 1.05]].forEach(function (q) { K.box(q[2], q[3], 0.68, M.white(), [q[0], q[1], 0.02], { p: c, shell: true }); });
      K.box(2.3, 1.2, 0.04, M.matte('#c9b28c'), [0, 0, -0.29], { p: c });
      var barM = M.metal('#e2c274', { own: true }), barM2 = M.metal('#e2c274', { own: true });
      var barR = K.box(0.07, 0.72, 0.36, barM, [0.98, 0, 0.02], { p: c, r: 0.015 }), barL = K.box(0.07, 1.04, 0.36, barM2, [-0.98, 0, 0.02], { p: c, r: 0.015 });
      var cu = M.copper({ own: true });
      K.cyl(0.13, 0.13, 0.86, M.plastic('#e9e2cf'), [0.05, 0, 0.02], { p: c, rz: PI / 2, open: true });
      K.coil([0.05, 0, 0.02], 0.2, 0.7, 14, 0.032, cu, { p: c, axis: 'x' });
      [-0.36, 0.46].forEach(function (x) { K.cyl(0.27, 0.27, 0.05, M.plastic('#e9e2cf'), [x, 0, 0.02], { p: c, rz: PI / 2 }); });
      var rod = K.group([0, 0, 0.02], { p: c });
      K.cyl(0.075, 0.075, 1.4, M.metal('#8b929c'), null, { p: rod, rz: PI / 2 });
      [-0.74, 0.74].forEach(function (x) { K.cyl(0.05, 0.05, 0.1, M.white(), [x, 0, 0], { p: rod, rz: PI / 2 }); });
      K.cyl(0.13, 0.13, 0.03, M.metal('#8b929c'), [-0.62, 0, 0], { p: rod, rz: PI / 2 });
      var spr = K.coil([-0.5, 0, 0.02], 0.115, 0.22, 5, 0.014, M.steel(), { p: c, axis: 'x' });
      K.field([0.05, 2.65, -0.4], 0.75, { when: function (s) { return s.xray && bellPos(s) > 0; }, n: 4 });
      /* push button (left) */
      var b = K.group([-1.0, 0.98, -0.62]);
      K.box(0.72, 1.1, 0.24, M.gloss('#31363f'), null, { p: b, r: 0.1, shell: true });
      K.torus(0.23, 0.03, M.chrome(), [0, 0.12, 0.13], { p: b });
      var bg = M.glow('#8fd0ff', 0.5), btn = K.cyl(0.2, 0.2, 0.12, bg, [0, 0.12, 0.14], { p: b, rx: PI / 2 });
      K.text('🔔', 0.24, 0.24, [0, -0.3, 0.125], { p: b, color: '#fff' });
      K.box(0.46, 0.05, 0.03, M.brass(), [0.05, 0.12, -0.08], { p: b, r: 0.008 });
      var st = K.group([-0.2, 0.12, 0.02], { p: b }); K.box(0.42, 0.05, 0.025, M.copper(), [0.2, 0, 0], { p: st, r: 0.008 });
      var fg = finger(K, [-1.0, 1.1, 0.2], 0.8, { ry: -0.35, rx: 0.95 });
      /* transformer (right) */
      var t = K.group([0.42, 0.98, -0.5]);
      K.box(0.86, 0.86, 0.46, M.plastic('#e8eaee'), null, { p: t, r: 0.07, shell: true });
      K.text('230 V → 12 V', 0.7, 0.12, [0, -0.3, 0.236], { p: t, color: '#4a5362' });
      [[0, 0.29, 0.66, 0.1], [0, -0.17, 0.66, 0.1], [-0.28, 0.06, 0.1, 0.5], [0.28, 0.06, 0.1, 0.5]].forEach(function (q) { K.box(q[2], q[3], 0.18, M.iron(), [q[0], q[1], 0], { p: t, r: 0.01 }); });
      K.coil([0.28, 0.06, 0], 0.13, 0.32, 13, 0.013, M.copper(), { p: t }); K.coil([-0.28, 0.06, 0], 0.13, 0.32, 5, 0.026, M.brass(), { p: t });
      K.mains([1.38, 1.35, -0.69], [[1.35, 0.8, -0.5], [1.15, 0.62, -0.45], [0.9, 0.75, -0.5], [0.8, 0.95, -0.5]]);
      /* low-voltage wires on the wall */
      var w1 = [[0.0, 1.05, -0.5], [-0.35, 1.05, -0.68], [-0.62, 1.1, -0.68]], w2 = [[-1.0, 1.52, -0.68], [-1.0, 1.8, -0.7], [-0.6, 1.9, -0.7], [-0.36, 2.1, -0.65], [-0.36, 2.45, -0.4]], w3 = [[0.46, 2.45, -0.4], [0.46, 2.0, -0.65], [0.42, 1.7, -0.68], [0.36, 1.4, -0.6]];
      var closed = function (s) { return bellPos(s) > 0; };
      [[w1, '#c0392b'], [w2, '#c0392b'], [w3, '#2f5fc4']].forEach(function (q) { K.tube(q[0], 0.025, M.rubber(q[1]), { seg: 40 }); K.flow(q[0], { sharp: false, when: closed, speed: 1.8 }); });
      inflow(K, [[-0.36, 0.2, 0.05], [0.05, 0.24, 0.05], [0.46, 0.2, 0.05]], { p: c, when: closed, n: 6, speed: 1.8 });
      var x = -0.17, vL = 0, vR = 0, was = 0, fz = 0.6;
      K.waves([0.98, 2.65, -0.3], { color: '#e8702a', r0: 0.15, r1: 0.8, when: function () { return vR > 0.08; }, n: 3, speed: 1.2 });
      K.waves([-0.98, 2.65, -0.3], { color: '#3f7fe0', r0: 0.2, r1: 1.0, when: function () { return vL > 0.08; }, n: 3, speed: 0.9 });
      K.on(function () {
        var p = bellPos(S);
        if (p !== was) { if (p) vR = 1; else vL = 1; was = p; }
        var goal = p ? 0.17 : -0.17; x += (goal - x) * Math.min(1, S.dt * 16);
        rod.position.x = x; spr.scale.x = 1 - (x + 0.17) * -1.1; spr.position.x = -0.5 + (x + 0.17) * 0.1;
        spr.scale.x = 1 - (x + 0.17) * 1.6;
        vR = Math.max(0, vR - S.dt * 0.62); vL = Math.max(0, vL - S.dt * 0.62);
        barR.position.x = 0.98 + Math.sin(S.t * 70) * 0.014 * vR; barL.position.x = -0.98 + Math.sin(S.t * 50) * 0.018 * vL;
        barM.emissive.set('#ff9d2e'); barM.emissiveIntensity = vR * 0.5; barM2.emissive.set('#ff9d2e'); barM2.emissiveIntensity = vL * 0.5;
        cu.emissive.set('#ff7a18'); cu.emissiveIntensity = p * 0.7;
        btn.position.z = 0.14 - p * 0.05; st.rotation.y = p * 0.2; bg.emissiveIntensity = S.on ? 0.9 : 0.3;
        fz += ((p ? 0 : 0.32) - fz) * Math.min(1, S.dt * 14); fg.position.z = -0.4 + fz + (S.v === 0 ? 0.3 : 0);
      });
      K.label('门外按钮|Button', [-1.0, 0.36, -0.4], { to: 1 });
      K.label('变压器|Transformer', [0.42, 0.48, -0.2], { to: 1 });
      K.label('线圈（电磁铁）|Coil (electromagnet)', [0.05, 2.98, -0.2], { xray: true });
      K.label('铁棒|Iron rod', [-0.5, 2.5, -0.2], { xray: true, from: 2 });
      K.label('叮|Ding', [1.05, 2.15, -0.2], { from: 2 }); K.label('咚|Dong', [-1.05, 2.05, -0.2], { from: 2 });
    }
  });

  /* ================= 6. smoke detector ================= */
  H.item({
    id: 'smoke-detector', room: 'time', e: '🚨', n: '烟雾报警器|Smoke detector',
    what: '装在天花板上，一闻到火灾的烟就大声叫，让全家及早逃生。|Fixed to the ceiling, it shouts as soon as it senses smoke from a fire, giving the family time to escape.',
    how: '常见的光电式里有一个黑色小室。发射管发出一道看不见的红外光，平时照不到旁边的感光管。烟飘进来，小颗粒把光反射到四面八方，一部分射中感光管，芯片马上让蜂鸣器大叫。|The common photoelectric type has a small black chamber. An LED sends out an invisible infrared beam that normally misses the sensor. When smoke drifts in, its particles scatter light in all directions, some hits the sensor, and the chip sets off a loud horn.',
    nums: [['警报声|Alarm', '约 85 分贝（3 米处）|about 85 dB at 3 m'], ['电池|Battery', '9 V 或 10 年锂电|9 V or 10-year lithium'], ['更换期限|Replace after', '约 10 年|about 10 years'], ['测试|Test', '每月按一次|press once a month']],
    year: 1890, place: ['美国新泽西州奥兰治|Orange, New Jersey, USA', 40.77, -74.23],
    hist: '1890 年，弗朗西斯·厄普顿（Francis Upton）取得早期自动火警装置的专利。1930 年代，瑞士的瓦尔特·耶格（Walter Jaeger）发现香烟的烟能影响他的传感器，带来了烟雾探测的想法。|In 1890 Francis Upton patented an early automatic electric fire alarm. In the 1930s Walter Jaeger in Switzerland noticed cigarette smoke affecting his sensor, which led to smoke detection.',
    facts: ['火灾中伤人最多的往往是烟，不是火焰，所以早几分钟知道非常重要。|In many fires smoke harms more people than flames, so a few minutes of warning matters a lot.', '烟和热空气往上升，所以报警器要装在天花板。|Smoke and hot air rise, which is why detectors go on the ceiling.'],
    safety: '每月按一次测试键，没电的“哔”声响起就换电池，绝不要为了安静而拆掉它。警报响时：弯低身体，马上离开，到外面再拨 999。|Press the test button monthly and change the battery when it chirps; never remove it just for quiet. If it sounds: stay low, get out at once, then call 999 from outside.',
    quiz: [
      ['没有烟的时候，光会射到感光管吗？|With no smoke, does the light reach the sensor?', ['会，一直射到|Yes, always', '不会|No', '只在晚上会|Only at night'], 1, '光直直照过去，感光管在旁边的角落里。|The beam goes straight past; the sensor sits off to the side.'],
      ['烟怎么触发警报？|How does smoke set off the alarm?', ['把光散射到感光管|It scatters light onto the sensor', '把电池烧热|It heats the battery', '把盖子推开|It pushes the cover open'], 0, '烟的小颗粒像很多小镜子。|Smoke particles act like many tiny mirrors.'],
      ['为什么装在天花板？|Why is it on the ceiling?', ['那里比较好看|It looks better there', '灰尘最多|There is most dust', '烟会往上升|Smoke rises'], 2, '热的烟比冷空气轻，先聚在天花板下。|Hot smoke is lighter than cool air and gathers under the ceiling first.']
    ],
    wiki: ['Smoke detector', '烟雾探测器'], media: 'smoke detector ceiling',
    ctrl: { n: '烟的多少|Amount of smoke', min: 0, max: 3, step: 1, val: 2, names: ['没有烟|None', '一点点|A wisp', '有烟|Smoke', '浓烟|Thick smoke'] },
    out: function (v) { return [['射到感光管的光|Light on the sensor', ['几乎没有|almost none', '一点|a little', '超过界限|over the limit', '很多|a lot'][v]], ['警报|Alarm', v < 2 ? '安静|quiet' : '大响！约 85 分贝|LOUD! about 85 dB']]; },
    chain: ['电池|Battery', '红外光|Infrared light', '感光信号|Sensor signal', '警报声|Alarm sound'],
    view: { cam: [1.7, 0.95, 6.0], at: [0, 1.95, 0] },
    steps: [
      { c: '报警器安静地趴在天花板上，靠一颗电池日夜站岗。下面的锅烧焦了，开始冒烟。|The detector sits quietly on the ceiling, on guard day and night on one battery. Below, a pan is burning and starts to smoke.', chain: 0 },
      { c: '黑色小室里，发射管射出一道看不见的红外光（这里画成红色）。没有烟时，光直直射到对面被吸收。|In the black chamber an LED sends out an invisible infrared beam (drawn red here). Without smoke it goes straight across and is absorbed.', chain: 1, xray: true, cam: [0.6, 0.9, 3.3], at: [0, 2.9, 0] },
      { c: '热的烟往上升，从四周的缝隙飘进小室。|Hot smoke rises and drifts into the chamber through the slots around the side.', chain: 1, cam: [1.4, 0.7, 4.8], at: [0, 2.3, 0] },
      { c: '烟的小颗粒把光弹向四周，一部分光（黄点）射中感光管，芯片知道：有烟！|Smoke particles bounce the light around. Some of it (yellow dots) hits the sensor, and the chip knows: smoke!', chain: 2, xray: true, cam: [-0.4, 0.8, 3.1], at: [0, 2.9, 0] },
      { c: '蜂鸣器用大约 85 分贝的声音大叫，红灯闪烁。弯低身体，马上离开！|The horn screams at about 85 decibels and the red light flashes. Stay low and get out!', chain: 3 }
    ],
    sound: 'beep', loud: function (S) { return S.step >= 3 && S.v >= 2 ? 1 : 0; },
    build: function (K, S) {
      var M = K.m, alarm = function (s) { return s.step >= 3 && s.v >= 2; };
      K.room('counter', { wall: -1.9, tile: '#f0ece2' });
      K.box(5.4, 0.14, 3.6, M.matte('#fbfaf6'), [0, 3.62, -0.1], { cast: false });
      var d = K.group([0, 3.55, 0]), W = M.white(); d.scale.setScalar(1.18);
      K.cyl(1.12, 1.12, 0.13, W, [0, -0.065, 0], { p: d, shell: true, seg: 56 });
      K.lathe([[0.86, -0.36], [1.02, -0.3], [1.06, -0.13]], W, null, { p: d, shell: true, seg: 56 });
      K.lathe([[0.01, -0.76], [0.55, -0.74], [0.82, -0.64], [0.86, -0.54]], W, null, { p: d, shell: true, seg: 56 });
      for (var i = 0; i < 28; i++) { var a = i / 28 * PI * 2; K.box(0.05, 0.2, 0.05, W, [Math.cos(a) * 0.83, -0.45, Math.sin(a) * 0.83], { p: d, r: 0, ry: -a, shell: true }); }
      K.cyl(0.17, 0.17, 0.05, M.plastic('#dfe3e8'), [0, -0.765, 0.2], { p: d, shell: true });
      var led = K.led([0.38, -0.755, 0.3], '#ff2d20', 0.05, { p: d });
      /* chamber (seen from below) */
      K.cyl(0.74, 0.74, 0.04, M.matte('#1b1d22'), [0, -0.3, 0], { p: d });
      var fin = M.matte('#2c3038');
      for (i = 0; i < 22; i++) { a = i / 22 * PI * 2; K.box(0.17, 0.2, 0.025, fin, [Math.cos(a) * 0.68, -0.43, Math.sin(a) * 0.68], { p: d, r: 0, ry: -a + 0.8 }); }
      K.pcb(1.2, 0.7, [0, -0.2, 0], { p: d, rx: PI });
      K.box(0.3, 0.2, 0.52, M.gloss('#d8a11e'), [-0.86, -0.2, -0.1], { p: d }); /* 9 V battery */
      K.cyl(0.21, 0.21, 0.08, M.brass(), [0.8, -0.2, -0.45], { p: d });
      var hold = K.group([-0.45, -0.44, 0], { p: d }); K.box(0.2, 0.2, 0.2, M.black(), null, { p: hold }); var em = M.glow('#ff5040', 0.1); K.ball(0.075, em, [0.12, 0, 0], { p: hold });
      var sg = K.group([0.24, -0.44, -0.42], { p: d, ry: -2.1 + PI / 2 }); K.box(0.2, 0.2, 0.2, M.black(), null, { p: sg }); var sm = M.glow('#4aa8ff', 0.15); K.ball(0.075, sm, [0, 0, 0.12], { p: sg });
      var beamM = new T.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
      var bm = K.onlyXray(K.cyl(0.035, 0.05, 0.95, beamM, [0.12, -0.44, 0], { p: d, rz: PI / 2, cast: false }));
      var bg = K.group(null, { p: d });
      K.box(0.05, 0.2, 0.25, M.matte('#0c0d10'), [0.6, -0.44, 0], { p: d });
      /* scattered light: from the beam to the sensor, and elsewhere */
      var sc = K.particles(46, '#ffd21f', 0.13, function (i, v) {
        if (!S.xray || !S.on || S.step < 2 || i > 46 * [0, 0.15, 0.6, 1][S.v]) return false;
        var x0 = -0.2 + H.rnd(i) * 0.6, u = H.frac(S.t * 0.9 + H.rnd(i + 3)), a = H.rnd(i + 8) * 6.28;
        if (i % 2) v.set(x0 + (0.24 - x0) * u, -0.5, -0.3 * u); else v.set(x0 + Math.cos(a) * u * 0.42, -0.5, Math.sin(a) * u * 0.42);
      }, { p: bg, tex: 'spark' });
      sc.material.depthTest = false; sc.renderOrder = 9;
      var inside = K.particles(70, '#8d9298', 0.2, function (i, v) {
        if (!S.on || S.step < 2 || i > 70 * S.v / 3) return false;
        var a = H.rnd(i) * 6.28 + S.t * 0.25, r = 0.1 + H.rnd(i + 2) * 0.75; v.set(Math.cos(a) * r, -0.42 - H.rnd(i + 5) * 0.14, Math.sin(a) * r);
      }, { p: d, o: 0.5 });
      inside.renderOrder = 5;
      inflow(K, [[-0.86, -0.3, -0.1], [-0.6, -0.34, -0.05], [-0.45, -0.44, 0]], { p: d, n: 5, size: 0.12 });
      inflow(K, [[0.24, -0.4, -0.45], [0.45, -0.34, -0.5], [0.8, -0.26, -0.45]], { p: d, n: 6, size: 0.14, color: '#ff5fa2', when: alarm });
      /* burning pan on the hob */
      K.box(1.7, 0.06, 1.3, M.gloss('#22252b'), [0, 0.03, 0.1]);
      K.torus(0.42, 0.03, M.glow('#ff5a1f', 0.8), [0, 0.07, 0.1], { rx: PI / 2 });
      K.lathe([[0.01, 0.1], [0.55, 0.1], [0.68, 0.32], [0.71, 0.33]], M.metal('#4b5058'), [0, 0, 0.1]);
      K.rod([0.62, 0.27, 0.35], [1.45, 0.42, 0.85], 0.06, M.black());
      for (i = 0; i < 5; i++) K.ball(0.13, M.matte(['#2a1a12', '#3a2416', '#1d1512'][i % 3]), [Math.cos(i * 1.3) * 0.28, 0.17, 0.1 + Math.sin(i * 1.3) * 0.28], { s: [1.3, 0.6, 1] });
      var smoke = K.particles(130, '#7f858c', 1.0, function (i, v) {
        if (i > 130 * [0, 0.2, 0.62, 1][S.v]) return false;
        var life = H.frac(S.t * (0.16 + H.rnd(i) * 0.08) + H.rnd(i + 1)), a = H.rnd(i + 2) * 6.28;
        var top = life > 0.72, u = Math.min(1, life / 0.72), w = 0.18 + u * 0.35, y = 0.3 + u * 2.45, out = top ? (life - 0.72) / 0.28 : 0;
        v.set(Math.cos(a) * (w * 0.7 + out * 1.3) + Math.sin(S.t * 0.9 + u * 5) * 0.14 * u * (1 - out), y + out * 0.25, 0.1 + Math.sin(a) * (w * 0.7 + out * 0.9));
      }, { o: 0.3 });
      smoke.renderOrder = 4;
      K.waves([0, 2.72, 0], { axis: 'y', color: '#ff2d20', r0: 0.5, r1: 1.9, move: [0, -0.5, 0], when: alarm, speed: 1.3, n: 4 });
      K.on(function () {
        var al = alarm(S);
        led.set(al ? Math.sin(S.t * 14) > 0 : S.on && H.frac(S.t / 4) < 0.04);
        em.emissiveIntensity = S.k * 1.4; beamM.opacity = 0.65 * S.k; sm.emissiveIntensity = 0.15 + (S.step >= 2 ? S.v * 0.45 * S.k : 0);
      });
      K.label('红外发射管|Infrared LED', [-0.6, 3.02, 0.1], { xray: true });
      K.label('感光管|Light sensor', [0.4, 3.1, -0.45], { xray: true });
      K.label('9V 电池|9 V battery', [-1.0, 3.35, -0.1], { xray: true });
      K.label('进烟缝隙|Smoke slots', [0.86, 3.1, 0.2], { from: 2, to: 2 });
      K.label('烧焦的锅|Burning pan', [-0.75, 0.25, 0.6], { to: 0 });
    }
  });

  /* ================= 7. CCTV ================= */
  H.item({
    id: 'cctv', room: 'time', e: '📹', n: '监控摄像头|Security camera (CCTV)',
    what: '日夜看着门口，把画面送到屏幕、手机或录像机里。|It watches the doorway day and night and sends pictures to a screen, phone or recorder.',
    how: '镜头把光聚焦到图像传感器上。传感器有几百万个小格子，每格把光变成电信号，芯片再把信号压缩成视频，经网线或无线送出去。天黑时，镜头四周的红外灯亮起，人眼看不见，摄像头却看得见。|A lens focuses light onto an image sensor. Its millions of tiny cells each turn light into an electrical signal, and a chip packs them into video sent by cable or Wi-Fi. In the dark, infrared LEDs around the lens switch on: your eyes cannot see that light, but the camera can.',
    nums: [['画面|Picture', '200–800 万像素|2–8 megapixels'], ['每秒画面|Frames', '约 15–30 张/秒|about 15–30 per second'], ['夜视距离|Night range', '约 20–30 米|about 20–30 m'], ['用电|Power use', '约 5–12 W|about 5–12 W']],
    year: 1942, place: ['德国佩内明德|Peenemünde, Germany', 54.14, 13.77],
    hist: '1942 年，德国工程师沃尔特·布鲁赫（Walter Bruch）装设了早期的闭路电视，用来在安全的地方观看火箭发射。|In 1942 the engineer Walter Bruch set up one of the first closed-circuit TV systems, so rocket launches could be watched from a safe distance.',
    facts: ['红外画面通常是黑白的，因为红外光里没有我们熟悉的颜色。|Infrared pictures are usually black and white, because infrared has none of the colours we know.', '很多摄像头只用一条网线就同时送电和传画面，这叫 PoE。|Many cameras get both power and data through one network cable. This is called PoE.'],
    safety: '一定要改掉出厂密码并更新软件，否则陌生人可能偷看。不要对着邻居家、浴室或卧室拍摄。|Change the factory password and keep it updated, or strangers may look in. Do not point it at neighbours’ homes, bathrooms or bedrooms.',
    quiz: [
      ['什么把光变成电信号？|What turns light into an electrical signal?', ['支架|The bracket', '遮阳罩|The sun shield', '图像传感器|The image sensor'], 2, '传感器的每个小格子测量一点光。|Each tiny cell of the sensor measures a bit of light.'],
      ['天黑时摄像头怎么看见？|How does the camera see in the dark?', ['用红外灯照明|It lights the scene with infrared', '用闪光灯|With a flash', '它看不见|It cannot'], 0, '人眼看不见红外光，传感器却可以。|Our eyes cannot see infrared, but the sensor can.'],
      ['镜头的工作是什么？|What does the lens do?', ['录下声音|Records sound', '把光聚焦到传感器|Focuses light onto the sensor', '转动摄像头|Turns the camera'], 1, '聚焦后画面才清楚。|Focusing makes the picture sharp.']
    ],
    wiki: ['Closed-circuit television camera', '闭路电视'], media: 'bullet security camera',
    ctrl: { n: '外面的光线|Light outside', min: 0, max: 2, step: 1, val: 0, names: ['白天|Daytime', '黄昏|Dusk', '黑夜|Night'] },
    out: function (v) { return [['红外灯|Infrared LEDs', ['关|off', '半亮|half on', '全亮|full on'][v]], ['画面|Picture', ['彩色|colour', '较暗的彩色|dim colour', '黑白夜视|black and white'][v]]]; },
    chain: ['光|Light', '镜头聚焦|Lens', '电信号|Signal', '屏幕画面|Picture'],
    view: { cam: [2.0, 2.5, 6.4], at: [0.12, 1.72, 0] },
    steps: [
      { c: '摄像头装在门外高处，对着走道。电和画面都走后面的线。|The camera sits high outside, looking at the path. Power and pictures both use the cable behind it.', chain: 0 },
      { c: '人身上反射的光进入镜头，镜片把光线聚成一个清楚的小图像。|Light bouncing off a person enters the lens, and the glass focuses it into a small sharp image.', chain: 1, xray: true, cam: [3.0, 2.8, 2.4], at: [-0.35, 2.55, 0.2] },
      { c: '图像落在传感器上。几百万个小格子把光变成电信号，交给后面的芯片。|The image lands on the sensor. Millions of tiny cells turn the light into signals for the chip behind.', chain: 2, xray: true, cam: [2.6, 3.4, 1.6], at: [-0.45, 2.65, -0.15] },
      { c: '芯片把信号压缩成视频，沿着线送到录像机和屏幕。|The chip packs the signals into video and sends it along the cable to the recorder and screen.', chain: 2, cam: [1.2, 2.2, 7.2], at: [0.1, 1.6, 0] },
      { c: '你在屏幕上看到门外的人。拉到“黑夜”，红外灯会亮起，画面变成黑白。|You see the person outside on the screen. Slide to “Night” and the infrared lights come on and the picture turns black and white.', chain: 3 }
    ],
    sound: 'hum', loud: function () { return 0.12; },
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { wall: -1.3, paint: '#e8d9c2', ground: '#a9b59b' });
      K.box(2.0, 0.06, 2.9, M.matte('#c9c3b8'), [-0.55, 0.02, 0.5], { r: 0.02 });
      /* door behind */
      K.box(1.25, 2.3, 0.1, M.wood('#7a4b2a'), [-0.95, 1.15, -1.26]); K.ball(0.06, M.brass(), [-0.5, 1.1, -1.17]);
      /* camera */
      K.cyl(0.24, 0.24, 0.1, M.white(), [-0.55, 3.15, -1.25], { rx: PI / 2 });
      K.rod([-0.55, 3.15, -1.2], [-0.55, 3.12, -0.75], 0.07, M.white()); K.ball(0.12, M.white(), [-0.55, 3.1, -0.72]);
      var c = K.group([-0.42, 2.8, -0.15], { ry: 0.32, rx: 0.32 });
      K.cyl(0.4, 0.4, 1.35, M.white(), [0, 0, -0.05], { p: c, rx: PI / 2, open: true, shell: true });
      K.cyl(0.4, 0.36, 0.05, M.white(), [0, 0, -0.74], { p: c, rx: -PI / 2, shell: true });
      K.lathe([[0.47, -0.62], [0.47, 0.98]], M.plastic('#eceef0'), [0, 0, 0], { p: c, rx: PI / 2, start: PI / 2 + 0.25, arc: PI - 0.5, shell: true });
      K.cyl(0.4, 0.4, 0.05, M.black(), [0, 0, 0.6], { p: c, rx: PI / 2, shell: true });
      K.torus(0.4, 0.03, M.plastic('#d5d9de'), [0, 0, 0.63], { p: c });
      K.cyl(0.17, 0.2, 0.12, M.black(), [0, 0, 0.66], { p: c, rx: PI / 2, shell: true });
      var lensM = M.glass('#6f8fff', 0.45);
      K.ball(0.14, M.gloss('#10162c'), [0, 0, 0.7], { p: c, s: [1, 1, 0.4], shell: true });
      var irm = M.glow('#ff2a3a', 0); irm.color.set('#3a1218');
      for (var i = 0; i < 10; i++) { var a = i / 10 * PI * 2; K.ball(0.045, irm, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.63], { p: c, s: [1, 1, 0.6] }); }
      var irg = K.glow([0, 0, 0.75], '#ff2440', 1.5, { p: c }); irg.material.opacity = 0;
      /* inside: two lens elements, sensor, boards */
      K.ball(0.24, lensM, [0, 0, 0.42], { p: c, s: [1, 1, 0.3] }); K.ball(0.18, lensM, [0, 0, 0.16], { p: c, s: [1, 1, 0.3] });
      K.torus(0.25, 0.03, M.metal(), [0, 0, 0.42], { p: c }); K.torus(0.19, 0.03, M.metal(), [0, 0, 0.16], { p: c });
      K.box(0.5, 0.5, 0.03, M.plastic('#0f7a45'), [0, 0, -0.18], { p: c, r: 0.01 });
      var sens = M.glow('#8d7bff', 0.3); K.box(0.24, 0.19, 0.03, sens, [0, 0, -0.15], { p: c, r: 0.004 });
      K.pcb(0.5, 0.5, [0, 0, -0.42], { p: c, rx: PI / 2 });
      /* light rays through the lens */
      var ray = new T.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }), rays = K.group(null, { p: c });
      [-0.18, 0, 0.18].forEach(function (y) { K.rod([y * 0.3, y, 1.2], [y * 0.3, y, 0.42], 0.01, ray, { p: rays, cast: false }); K.rod([y * 0.3, y, 0.42], [y * 0.1, y * 0.4, 0.16], 0.01, ray, { p: rays, cast: false }); K.rod([y * 0.1, y * 0.4, 0.16], [0, -y * 0.25, -0.13], 0.01, ray, { p: rays, cast: false }); });
      K.onlyXray(rays);
      inflow(K, [[0, 0, 1.6], [0, 0, 0.42], [0, 0, -0.13]], { p: c, color: '#fff27a', n: 8 });
      inflow(K, [[0, 0, -0.18], [0.1, 0.1, -0.42], [0, 0, -0.8]], { p: c, color: '#a98bff', n: 7 });
      /* cable to recorder */
      var cab = [[-0.7, 3.02, -0.85], [-0.4, 3.35, -1.15], [0.3, 3.35, -1.24], [1.0, 3.2, -1.24], [1.72, 2.6, -1.22], [1.75, 1.0, -1.15], [1.6, 0.35, -0.7], [1.35, 0.25, -0.35]];
      K.tube(cab, 0.03, M.rubber('#e6e6e6'), { seg: 100 }); K.flow(cab, { sharp: false, color: '#a98bff', n: 22, speed: 1.5 });
      /* screen on its recorder */
      var m = K.group([1.12, 0, 0.0], { ry: -0.12 });
      K.box(1.25, 0.3, 0.8, M.black(), [0, 0.17, 0], { p: m }); K.led([0.48, 0.17, 0.41], '#27d17c', 0.03, { p: m }).set(true);
      K.box(0.12, 0.3, 0.1, M.black(), [0, 0.42, -0.05], { p: m }); K.box(1.5, 1.12, 0.09, M.black(), [0, 1.08, 0], { p: m });
      /* the visitor */
      var walk = 0, guy = person(K, [-0.7, 0.05, 1.3], 0.72, '#e0603f');
      K.box(0.3, 0.26, 0.24, M.matte('#c79a60'), [0, 0.98, 0.3], { p: guy.g }); guy.arms.forEach(function (q) { q.rotation.x = -0.9; });
      K.screen(1.4, 1.02, function (g, W, HH) {
        if (!S.on) { g.fillStyle = '#0a0d12'; g.fillRect(0, 0, W, HH); return; }
        var n = S.v === 2, du = S.v === 1;
        g.fillStyle = n ? '#565b58' : du ? '#7d776c' : '#b8c6a2'; g.fillRect(0, 0, W, HH);
        g.fillStyle = n ? '#8b918d' : du ? '#8f8a80' : '#d8d2c6'; g.beginPath(); g.moveTo(170, 0); g.lineTo(350, 0); g.lineTo(500, HH); g.lineTo(20, HH); g.fill();
        var x = 260 + Math.sin(walk * 0.5) * 95, bob = Math.sin(walk * 6) * 4;
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, 318, 60, 16, 0, 0, 7); g.fill();
        g.fillStyle = n ? '#4a4f4c' : '#3f5f96'; g.fillRect(x - 30, 225 + bob, 24, 90); g.fillRect(x + 6, 225 - bob, 24, 90);
        g.fillStyle = n ? '#cdd3cf' : du ? '#a5513a' : '#e0603f'; g.fillRect(x - 42, 130, 84, 108);
        g.fillStyle = n ? '#e9eeea' : du ? '#b48b6e' : '#e7b58c'; g.beginPath(); g.arc(x, 96, 36, 0, 7); g.fill();
        g.fillStyle = n ? '#2c302e' : '#2c2320'; g.beginPath(); g.arc(x, 86, 37, Math.PI, 0); g.fill();
        g.fillStyle = n ? '#aab0ac' : '#c79a60'; g.fillRect(x - 34, 165, 68, 48);
        g.strokeStyle = '#35e58a'; g.lineWidth = 4; g.strokeRect(x - 62, 48, 124, 280);
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, 40); g.fillStyle = '#fff'; g.font = '700 26px system-ui'; g.fillText('CAM 1   ' + ['14:05', '19:20', '02:30'][S.v], 56, 29);
        g.fillStyle = Math.sin(S.t * 5) > 0 ? '#ff3b30' : '#7a1d18'; g.beginPath(); g.arc(28, 20, 10, 0, 7); g.fill();
      }, [0, 1.08, 0.05], { p: m });
      var bmV = K.beam([-0.2, 2.58, 0.45], [-0.6, 0.05, 1.5], 0.95, '#5ba7ff'); bmV.material.opacity = 0.13;
      K.on(function () {
        walk += S.dt;
        guy.g.position.x = -0.7 + Math.sin(walk * 0.5) * 0.42; guy.g.rotation.y = Math.cos(walk * 0.5) * 0.7 + 3.3 - PI;
        guy.legs[0].rotation.x = Math.sin(walk * 5) * 0.4; guy.legs[1].rotation.x = -Math.sin(walk * 5) * 0.4;
        K.dim = [0, 0.5, 1][S.v]; var ir = S.v / 2 * S.k;
        irm.emissiveIntensity = ir * 1.8; irg.material.opacity = ir * 0.55;
        bmV.material.color.set(S.v === 2 ? '#ff4a5c' : '#5ba7ff'); bmV.material.opacity = 0.13 * S.k; sens.emissiveIntensity = 0.2 + S.k * 0.8;
      });
      K.label('镜头|Lens', [-0.02, 2.5, 0.5]);
      K.label('图像传感器|Image sensor', [-0.45, 3.1, -0.3], { xray: true });
      K.label('红外灯|Infrared LEDs', [-0.55, 2.3, 0.55], { from: 4 });
      K.label('录像机|Recorder', [1.15, 0.2, 0.5], { from: 3 });
    }
  });

  /* ================= 8. smart lock ================= */
  H.item({
    id: 'smart-lock', room: 'time', e: '🔐', n: '智能门锁|Smart lock',
    what: '不用钥匙，用指纹、密码、卡片或手机就能开的门锁。|A door lock you open with a fingerprint, PIN, card or phone instead of a key.',
    how: '指纹感应器量出手指纹路的高低，变成一串数据，与锁里存好的数据比对。对得上，芯片就让小马达转动，经过齿轮把锁舌拉回来，门就能推开。对不上，马达一动也不动。|The sensor measures the ridges and valleys of your finger and turns them into data, which is compared with data stored in the lock. If they match, the chip runs a small motor that pulls the bolts back through gears, and the door can open. If not, the motor does not move.',
    nums: [['电池|Batteries', '4–8 颗 AA，或锂电|4–8 AA, or lithium'], ['换电池|Lasts about', '6–12 个月|6–12 months'], ['识别时间|Reading time', '不到 1 秒|under 1 second'], ['存指纹|Fingerprints stored', '常见 50–100 个|often 50–100']],
    year: 1975, place: ['挪威莫斯|Moss, Norway', 59.43, 10.66],
    hist: '1970 年代中期（约 1975 年），挪威的托尔·瑟内斯（Tor Sørnes）设计出可换密码的钥匙卡锁，让酒店不必再换锁芯。|In the mid-1970s (about 1975) Tor Sørnes of Norway designed a lock opened by a re-codable key card, so hotels no longer had to change locks.',
    facts: ['连双胞胎的指纹也不一样。|Even identical twins have different fingerprints.', '锁里存的通常不是指纹照片，而是由指纹算出来的数据。|Most locks do not store a photo of your finger, only data worked out from it.'],
    safety: '听到低电量提示就尽快换电池，并把备用机械钥匙放在屋外可靠的人那里。密码不要用生日，也不要告诉别人。|Change batteries as soon as it warns you, and leave the spare mechanical key with someone you trust outside the home. Do not use a birthday as the PIN or share it.',
    quiz: [
      ['指纹对上后，什么东西把锁舌拉回来？|When the fingerprint matches, what pulls the bolts back?', ['小马达和齿轮|A small motor and gears', '你的手指|Your finger', '风|The wind'], 0, '芯片给马达通电，齿轮拉动锁舌。|The chip powers the motor and gears move the bolts.'],
      ['智能锁平时靠什么供电？|What usually powers a smart lock?', ['太阳|The sun', '门的重量|The weight of the door', '电池|Batteries'], 2, '所以要留意低电量提示。|So watch for the low-battery warning.'],
      ['错误的指纹会怎样？|What happens with a wrong fingerprint?', ['门开一半|The door half opens', '马达不动，门锁着|The motor stays still and the door stays locked', '锁坏掉|The lock breaks'], 1, '数据对不上，芯片不会给马达通电。|The data does not match, so the chip never powers the motor.']
    ],
    wiki: ['Smart lock', '智能锁'], media: 'smart door lock fingerprint keypad',
    ctrl: { n: '怎么开门|How you try to open', min: 0, max: 3, step: 1, val: 2, names: ['不碰它|Leave it', '陌生人指纹|Stranger’s finger', '家人指纹|Family finger', '输入密码|Type the PIN'] },
    out: function (v) { return [['比对结果|Check', ['等待中|waiting', '✗ 不符合|✗ no match', '✓ 符合|✓ match', '✓ 密码正确|✓ PIN correct'][v]], ['锁舌|Bolts', v > 1 ? '收回，门可以开|pulled in, door opens' : '伸出，锁着|out, locked']]; },
    chain: ['电池|Battery', '识别|Recognition', '马达转动|Motor turns', '开门|Door opens'],
    view: { cam: [1.6, 2.4, 6.0], at: [0.1, 1.75, 0] },
    steps: [
      { c: '门上的智能锁用电池供电，平时在“睡觉”省电。三根锁舌伸进门框，门推不开。|The lock runs on batteries and “sleeps” to save power. Three bolts reach into the frame, so the door cannot open.', chain: 0 },
      { c: '手指按上去，感应器亮起，读出指纹的纹路。|A finger touches the sensor. It lights up and reads the pattern of ridges.', chain: 1, cam: [1.5, 2.2, 3.6], at: [0.45, 1.75, 0.1] },
      { c: '芯片比对成功，给小马达通电。齿轮转动，把锁舌从门框里拉回来。|The chip finds a match and powers the motor. Gears turn and pull the bolts out of the frame.', chain: 2, xray: true, cam: [1.5, 2.3, 3.7], at: [0.62, 1.6, 0] },
      { c: '锁舌收回，门就能推开了。关门后它会自动再锁上。|With the bolts in, the door swings open. After it closes, it locks again by itself.', chain: 3 },
      { c: '换成“陌生人指纹”试试看：灯变红，马达不动，门依然锁着。|Try “Stranger’s finger”: the light turns red, the motor stays still and the door stays locked.', chain: 3, cam: [2.4, 2.6, 5.6], at: [0.15, 1.75, 0] }
    ],
    sound: 'click', loud: function (S) { return S.on && S.v ? 0.8 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('room', { wall: -3.4, paint: '#cfe3df' });
      K.box(1.3, 0.8, 0.5, M.fabric('#d9805c'), [-0.2, 0.4, -2.9]); K.box(1.3, 0.7, 0.15, M.fabric('#d9805c'), [-0.2, 0.9, -3.1]);
      /* wall and frame round the door */
      var wall = M.matte('#efe4d2'), fr = M.wood('#e9dcc3');
      K.box(2.4, 4.6, 0.36, wall, [2.42, 2.3, -0.02], { r: 0, cast: false }); K.box(2.4, 4.6, 0.36, wall, [-2.72, 2.3, -0.02], { r: 0, cast: false });
      K.box(0.2, 3.7, 0.46, fr, [1.13, 1.85, 0], { shell: true }); K.box(0.2, 3.7, 0.46, fr, [-1.44, 1.85, 0]); K.box(2.8, 0.2, 0.46, fr, [-0.15, 3.68, 0]); K.box(2.2, 0.75, 0.36, wall, [-0.15, 4.15, -0.02], { r: 0, cast: false });
      K.box(0.03, 1.2, 0.2, M.steel(), [1.04, 1.6, 0], { r: 0.005 });
      var door = K.group([-1.32, 0, 0]);
      K.box(2.32, 3.52, 0.22, M.plastic('#3f7480'), [1.17, 1.79, 0], { p: door, r: 0.02, shell: true });
      [[0.62, 2.75], [0.62, 1.0]].forEach(function (q, i) { { K.box(0.92, i ? 1.47 : 1.32, 0.05, M.plastic('#366671'), [q[0], q[1], 0.1], { p: door, r: 0.02, shell: true }); K.box(0.74, i ? 1.29 : 1.14, 0.06, M.plastic('#4a8390'), [q[0], q[1], 0.112], { p: door, r: 0.025, shell: true }); } });
      /* lock front */
      var L = K.group([1.92, 1.72, 0.11], { p: door });
      K.box(0.62, 1.95, 0.2, M.gloss('#1b1e25'), [0, 0, 0.1], { p: L, r: 0.09, shell: true });
      var ph = 0, stp = -1, vv = -1, typed = 0, unlock = 0, ang = 0;
      var keys = K.screen(0.5, 0.86, function (g, W, HH) {
        g.fillStyle = '#0b0e14'; g.fillRect(0, 0, W, HH);
        var on = S.on, st = state();
        g.fillStyle = !on ? '#1a2029' : st === 'ok' ? '#35e58a' : st === 'no' ? '#ff4b3e' : '#8fd6ff'; g.fillRect(40, 26, 432, 14);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px system-ui';
        var k = '123456789*0#';
        for (var i = 0; i < 12; i++) { var hit = on && S.v === 3 && ph < 1.9 && i === [1, 4, 6, 8][typed]; g.fillStyle = !on ? '#2a323d' : hit ? '#ffd23f' : '#e6f4ff'; g.fillText(k[i], 100 + (i % 3) * 156, 150 + Math.floor(i / 3) * 200); }
      }, [0, 0.47, 0.206], { p: L });
      seeThrough(K, keys, 0.25);
      var fm = M.glow('#6fd0ff', 0.2); K.torus(0.15, 0.022, fm, [0, -0.17, 0.205], { p: L }); K.cyl(0.13, 0.13, 0.03, M.gloss('#31404f'), [0, -0.17, 0.2], { p: L, rx: PI / 2, shell: true });
      var lever = K.group([0, -0.62, 0.22], { p: L });
      K.cyl(0.13, 0.13, 0.14, M.chrome(), [0, 0, 0], { p: lever, rx: PI / 2 }); K.box(0.95, 0.14, 0.1, M.chrome(), [-0.38, 0, 0.1], { p: lever, r: 0.045 });
      /* inside the door: battery pack, board, mortise with motor, gear, rack and bolts */
      for (var i = 0; i < 4; i++) { var bt = K.group([-0.42 - i * 0.14, 0.72, -0.1], { p: L }); K.cyl(0.06, 0.06, 0.46, M.gloss('#2f8f5b'), null, { p: bt }); K.cyl(0.025, 0.025, 0.05, M.chrome(), [0, 0.25, 0], { p: bt }); }
      K.pcb(0.48, 0.62, [0, 0.47, 0.06], { p: L, rx: PI / 2 });
      K.box(0.62, 1.25, 0.02, M.steel(), [0.02, -0.2, -0.17], { p: L, r: 0 });
      var mot = K.motor([-0.2, 0.12, -0.08], { p: L, r: 0.12, len: 0.24, axis: 'y' }); mot.g.children[0].rotation.x = PI / 2;
      var g1 = K.gear(0.13, 14, 0.05, M.brass(), [-0.12, -0.18, -0.06], { p: L }), g2 = K.gear(0.2, 22, 0.05, M.metal('#c2c8d0'), [0.1, -0.42, -0.06], { p: L });
      var bolts = K.group([0, 0, 0], { p: L });
      [0.18, -0.1, -0.66].forEach(function (y) { K.cyl(0.06, 0.06, 0.62, M.chrome(), [0.36, y, -0.11], { p: bolts, rz: PI / 2 }); });
      K.box(0.05, 0.98, 0.05, M.metal('#8f98a5'), [0.12, -0.24, -0.11], { p: bolts, r: 0.01 });
      K.box(0.6, 0.05, 0.05, M.metal('#8f98a5'), [0.12, -0.64, -0.06], { p: bolts, r: 0.01 });
      var ok = function () { return S.on && S.v >= 2; };
      function state() { return !S.on || !S.v || ph < 1.9 ? 'wait' : ph > 6.4 ? 'wait' : S.v === 1 ? 'no' : 'ok'; }
      inflow(K, [[-0.42, 0.95, -0.05], [-0.1, 0.75, 0.08], [0, 0.5, 0.1]], { p: L, n: 6 });
      inflow(K, [[0, 0.4, 0.1], [-0.2, 0.28, 0], [-0.2, 0.12, -0.08]], { p: L, n: 6, color: '#ff7a1a', when: function () { return state() === 'ok' && ph < 3; } });
      var fg = finger(K, [0, 0, 0], 0.72, { p: L, rx: 0.75, ry: 0.35 });
      K.on(function () {
        if (S.step !== stp || S.v !== vv) { stp = S.step; vv = S.v; ph = S.step >= 3 ? 1.5 : S.step === 2 ? 0.9 : 0; }
        ph += S.dt; if (ph > 8) ph = 0;
        typed = Math.min(3, Math.floor(ph / 0.48));
        var act = S.on && S.v > 0, near = act && ph > 0.3 && ph < 2.1 ? 0 : 1;
        var tx = 0, ty = -0.17, press = 0;
        if (S.v === 3) { tx = [0, 0, -0.15, 0.15][typed]; ty = [0.65, 0.44, 0.25, 0.25][typed]; press = ph < 1.9 ? 0.05 + 0.05 * Math.cos(ph / 0.48 * PI * 2) : 0; }
        fg.visible = act && ph < 2.8;
        fg.position.x += (tx - fg.position.x) * Math.min(1, S.dt * 14); fg.position.y += (ty - near * 0.25 - fg.position.y) * Math.min(1, S.dt * 9); fg.position.z += (0.22 + near * 0.6 + press - fg.position.z) * Math.min(1, S.dt * 9);
        var u = ok() ? (ph < 2 ? 0 : ph < 2.8 ? (ph - 2) / 0.8 : ph < 6.3 ? 1 : ph < 7.1 ? 1 - (ph - 6.3) / 0.8 : 0) : 0;
        unlock = H.ease(u); bolts.position.x = -unlock * 0.32; g2.rotation.z = -unlock * 1.8; g1.rotation.z = unlock * 2.8; mot.run(unlock * 20, u > 0 && u < 1 ? 1 : 0);
        var o = ok() ? H.ease((ph - 2.9) / 1) * (1 - H.ease((ph - 5) / 1.1)) : 0;
        door.rotation.y = o * 0.85; lever.rotation.z = H.ease((ph - 2.7) / 0.4) * (1 - H.ease((ph - 3.6) / 0.4)) * (ok() ? 0.45 : 0);
        var st = state(); fm.color.set(st === 'ok' ? '#35e58a' : st === 'no' ? '#ff3b30' : '#6fd0ff'); fm.emissive.copy(fm.color); fm.emissiveIntensity = S.on ? 0.8 + 0.6 * Math.sin(S.t * 8) * (st === 'wait' ? 0 : 1) : 0.1;
      });
      K.label('指纹感应器|Fingerprint sensor', [0.95, 1.42, 0.36], { from: 1, to: 1 });
      K.label('密码键盘|Keypad', [0.55, 2.62, 0.3], { to: 1 });
      K.label('小马达|Small motor', [0.15, 1.95, 0.05], { xray: true });
      K.label('电池|Batteries', [-0.05, 2.75, 0.05], { xray: true });
      K.label('锁舌|Bolts', [1.2, 1.0, 0.2], { xray: true });
    }
  });

  /* ================= 9. mosquito racket ================= */
  H.item({
    id: 'mosquito-zapper', room: 'power', e: '🦟', n: '电蚊拍|Mosquito racket',
    what: '像球拍一样挥动，蚊子碰到带高压的电网就被电死。|You swing it like a racket; a mosquito that touches the high-voltage net is zapped.',
    how: '按住按钮，电路把几伏的电池电变成快速变化的电，小变压器把它升到一千多伏，再由二极管和电容存在电网上。电网有三层：外面两层保护手，中间一层带高压。蚊子的身体刚好接通两层，电一下子跳过去，“啪”！|Hold the button and a circuit turns a few volts from the battery into fast-changing current. A tiny transformer raises it to over a thousand volts, and diodes and a capacitor store it on the net. There are three layers: two outer ones protect your hand, the middle one is live. A mosquito bridges two layers and the charge jumps: “snap!”',
    nums: [['电池|Battery', '约 1.2–4 V|about 1.2–4 V'], ['电网电压|Net voltage', '约 1,000–3,000 V|about 1,000–3,000 V'], ['储存的电能|Stored energy', '很小|very small'], ['网层|Net layers', '3 层|3 layers']],
    year: 1996, place: ['台湾|Taiwan', 23.70, 121.00],
    hist: '1996 年，台湾发明人 Tsao-i Shih 为手持电蚊拍申请专利，是常见的早期设计之一。|In 1996 Tsao-i Shih of Taiwan patented a hand-held electric swatter, one of the early designs of today’s racket.',
    facts: ['电压很高，但电量非常少，所以蚊子会被电死，人只会被刺痛一下。|The voltage is high but the amount of charge is tiny: enough for a mosquito, a sharp sting for a person.', '只有雌蚊会叮人，因为它们需要血来产卵。|Only female mosquitoes bite, because they need blood to make eggs.'],
    safety: '它不是玩具，不要对着人或宠物挥，也不要碰网。附近有煤气、喷过杀虫剂或酒精时绝不能用，火花会点燃它们。|It is not a toy: never swing it at people or pets or touch the net. Never use it near cooking gas, insect spray or alcohol; the spark can set them on fire.',
    quiz: [
      ['小变压器的作用是？|What does the small transformer do?', ['发出香味|Gives off a smell', '把低电压升到很高|Raises a low voltage very high', '让球拍变轻|Makes the racket lighter'], 1, '从几伏升到一千多伏。|From a few volts to over a thousand.'],
      ['电为什么会跳过去？|Why does the charge jump?', ['蚊子的身体接近两层网|The mosquito’s body bridges two layers', '蚊子会发电|Mosquitoes make electricity', '网在转动|The net spins'], 0, '蚊子缩短了两层网之间的空隙。|The mosquito closes the gap between the layers.'],
      ['什么时候绝对不能用电蚊拍？|When must you never use it?', ['晚上|At night', '下雨天在屋里|Indoors on a rainy day', '有煤气味或刚喷杀虫剂|Near a gas smell or fresh insect spray'], 2, '火花可能引起火灾。|The spark could start a fire.']
    ],
    wiki: ['Fly-killing device', '電蚊拍'], media: 'electric mosquito racket',
    ctrl: { n: '按钮和电量|Button and battery', min: 0, max: 2, step: 1, val: 2, names: ['没按按钮|Not pressed', '电池快没电|Weak battery', '电池充满|Full battery'] },
    out: function (v) { return [['电网电压|Net voltage', ['0 V', '约 600 V|about 600 V', '约 2,000 V|about 2,000 V'][v]], ['蚊子|Mosquito', ['飞走了|flies away', '被电晕|stunned', '啪！|zapped!'][v]]]; },
    chain: ['电池|Battery', '高频电|Fast current', '高电压|High voltage', '电火花|Spark'],
    view: { cam: [1.3, 2.4, 5.7], at: [0, 1.72, 0] },
    steps: [
      { c: '电蚊拍的手柄里有可充电电池，上面是三层金属网。一只蚊子飞来了。|The handle holds a rechargeable battery and the head has three layers of metal net. Here comes a mosquito.', chain: 0 },
      { c: '按住按钮，电池的电流流进手柄里的电路，被切成每秒几万次的快速脉冲。|Hold the button: battery current flows into the circuit and is chopped into tens of thousands of pulses a second.', chain: 1, xray: true, cam: [1.0, 1.3, 3.4], at: [0, 0.8, 0] },
      { c: '小变压器把电压升高几百倍，二极管和电容把它存起来，送上中间的网。|A tiny transformer raises the voltage hundreds of times. Diodes and a capacitor store it and feed the middle net.', chain: 2, xray: true, cam: [0.9, 1.9, 3.2], at: [0, 1.25, 0] },
      { c: '从侧面看：外面两层是保护网，红色的中间层带高压。平时空气隔开它们。|From the side: the two outer layers are for protection, and the red middle layer is live. Normally air keeps them apart.', chain: 2, cam: [3.7, 2.7, 1.9], at: [0, 2.4, 0] },
      { c: '蚊子一碰，电就穿过它跳到另一层，“啪”的一声，出现火花！|When the mosquito touches, the charge jumps through it to the other layer. Snap, a spark!', chain: 3 }
    ],
    sound: 'zap', loud: function (S) { return S.on ? S.v * 0.5 : 0; },
    build: function (K, S) {
      var M = K.m, live = function (s) { return s.on && s.v > 0; };
      K.room('desk', { wall: -2.6, paint: '#dcebe3', top: '#b9875a' });
      /* charging dock */
      K.box(1.3, 0.16, 0.95, M.plastic('#e9ebee'), [0, 0.08, 0], { r: 0.07 }); K.box(0.72, 0.2, 0.55, M.plastic('#d5dade'), [0, 0.22, 0], { r: 0.06 });
      var hY = M.plastic('#f0a020');
      K.lathe([[0.01, 0.16], [0.2, 0.17], [0.23, 0.3], [0.2, 0.6], [0.23, 0.95], [0.27, 1.3], [0.2, 1.5], [0.09, 1.6]], hY, null, { shell: true });
      [0.35, 0.45, 0.55, 0.65].forEach(function (y) { K.torus(0.215, 0.018, M.rubber('#3b4048'), [0, y, 0], { rx: PI / 2, shell: true }); });
      var btn = K.box(0.13, 0.2, 0.06, M.gloss('#e23a2e'), [0, 1.08, 0.235], { r: 0.03 });
      var led = K.led([0, 1.3, 0.26], '#ff3b30', 0.032);
      K.rod([-0.05, 1.56, 0], [-0.36, 1.78, 0], 0.06, hY); K.rod([0.05, 1.56, 0], [0.36, 1.78, 0], 0.06, hY); K.rod([0, 1.5, 0], [0, 1.66, 0], 0.07, hY);
      /* head */
      var hd = K.group([0, 2.5, 0]), rx = 0.86, ry = 0.94;
      var fr = K.torus(1, 0.075, hY, null, { p: hd }); fr.scale.set(rx, ry, 1.6);
      var wire = M.metal('#cfd5dc'), hot = M.metal('#e08a7a', { own: true });
      [-0.1, 0.1].forEach(function (z) {
        for (var i = -4; i <= 4; i++) { var x = i * 0.175, h = ry * Math.sqrt(1 - x * x / rx / rx); K.rod([x, -h, z], [x, h, z], 0.008, wire, { p: hd, cast: false }); var y = i * 0.19, w = rx * Math.sqrt(1 - y * y / ry / ry); K.rod([-w, y, z], [w, y, z], 0.008, wire, { p: hd, cast: false }); }
      });
      for (var i = -5; i <= 5; i++) { var y = i * 0.155, w = rx * Math.sqrt(1 - y * y / ry / ry); K.rod([-w, y, 0], [w, y, 0], 0.013, hot, { p: hd, cast: false }); }
      /* handle internals */
      K.battery([0, 0.5, 0], 0.55, { rz: PI / 2 });
      K.box(0.3, 0.62, 0.03, M.plastic('#0f7a45'), [0, 1.13, -0.04], { r: 0.005 });
      K.box(0.09, 0.09, 0.05, M.black(), [-0.08, 0.9, 0.0]);
      K.box(0.17, 0.17, 0.12, M.matte('#3b3f46'), [0.03, 1.12, 0.04]); var hv = M.copper({ own: true }); K.coil([0.03, 1.12, 0.04], 0.085, 0.11, 7, 0.012, hv);
      for (i = 0; i < 3; i++) { K.cyl(0.018, 0.018, 0.09, M.black(), [-0.09 + i * 0.075, 1.29, 0.0]); K.cyl(0.019, 0.019, 0.015, M.white(), [-0.09 + i * 0.075, 1.315, 0.0]); }
      K.box(0.2, 0.12, 0.09, M.gloss('#c9542b'), [0, 1.42, 0.0], { r: 0.03 });
      inflow(K, [[0, 0.78, 0.08], [-0.08, 0.9, 0.08], [0.03, 1.1, 0.14]], { when: live, n: 5, size: 0.12 });
      inflow(K, [[0.03, 1.14, 0.14], [-0.02, 1.3, 0.06], [0, 1.43, 0.06], [0, 1.62, 0]], { when: live, n: 7, size: 0.14, color: '#ff3b6b', speed: 1.8 });
      /* finger on the button */
      var fg = finger(K, [0, 1.08, 0.3], 0.55, { rx: 0.4, ry: 0.9 });
      /* mosquito */
      function mosq() {
        var g = K.group(), dk = M.matte('#33302e');
        K.ball(0.055, dk, [0, 0, 0.06], { p: g }); K.ball(0.036, dk, [0, 0.0, 0.14], { p: g }); K.rod([0, 0, 0.16], [0, -0.05, 0.28], 0.007, dk, { p: g });
        var ab = K.ball(0.05, M.matte('#6a5a4e'), [0, -0.03, -0.09], { p: g, s: [0.8, 0.8, 2.4] }); ab.rotation.x = 0.25;
        for (var i = 0; i < 6; i++) { var s = i % 2 ? 1 : -1, z = 0.1 - Math.floor(i / 2) * 0.06; K.tube([[0, -0.02, z], [s * 0.12, 0.05, z + 0.02 - i * 0.01], [s * 0.2, -0.16, z + 0.05 - i * 0.025]], 0.006, dk, { p: g, seg: 10, sides: 5 }); }
        var ws = [-1, 1].map(function (s) { var w = K.group([0, 0.04, 0.04], { p: g }); var m = K.ball(0.1, M.glass('#bcd8ea', 0.5), [s * 0.13, 0, -0.03], { p: w, s: [1.3, 0.05, 0.55] }); m.castShadow = false; return w; });
        g.scale.setScalar(1.5); g.wings = ws; return g;
      }
      var mq = mosq(), t = 0, stp = -1, hit = 0;
      var hitP = [0.12, 2.62, 0.2];
      var bolt = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#5b7dff', transparent: true, opacity: 1, depthWrite: false, toneMapped: false })), ba = new Float32Array(8 * 6 * 6);
      bolt.geometry.setAttribute('position', new T.BufferAttribute(ba, 3)); bolt.frustumCulled = false; K.root.add(bolt);
      var flash = K.glow([0.12, 2.62, 0.18], '#8fa8ff', 1.7), core = K.glow([0.12, 2.62, 0.2], '#ffffff', 0.7);
      K.particles(26, '#ffd34d', 0.12, function (i, v) { if (hit <= 0.02) return false; var a = H.rnd(i) * 6.28, u = 1 - hit; v.set(hitP[0] + Math.cos(a) * u * (0.3 + H.rnd(i + 3) * 0.6), hitP[1] + Math.sin(a) * u * 0.6 - u * u * 0.5, 0.25 + H.rnd(i + 5) * u * 0.5); }, { tex: 'spark' });
      var smoke = K.steam([0.12, 2.65, 0.2], function () { return S.v && t > 2.2 && t < 3.8 ? 0.6 : 0; }, { n: 14, h: 0.8, r: 0.1, size: 0.22, color: '#8b9198' });
      K.on(function () {
        if (stp !== S.step) { stp = S.step; t = S.step === 4 ? 0.02 : 0.9; }
        var a = t; t += S.dt; if (t > 5) t = 0;
        var strong = S.v / 2, z = live(S);
        if (a < 2.2 && t >= 2.2 && z) hit = 1;
        hit = Math.max(0, hit - S.dt * 1.6);
        var show = S.step === 0 || S.step === 4;
        mq.visible = show || S.step === 3;
        if (S.step === 3 || S.step === 0) { mq.position.set(-0.7 + Math.sin(S.t * 1.3) * 0.35, 2.7 + Math.sin(S.t * 2.1) * 0.2, 0.95 + Math.cos(S.t * 1.3) * 0.2); mq.rotation.set(0, Math.sin(S.t) * 0.8 + 2, 0); }
        else if (t < 2.2) { var u = H.ease(t / 2.2); mq.position.set(H.lerp(-1.35, hitP[0], u) + Math.sin(t * 5) * 0.12 * (1 - u), H.lerp(3.2, hitP[1], u) + Math.sin(t * 7) * 0.1 * (1 - u), H.lerp(1.6, hitP[2], u)); mq.rotation.set(0, 2.6, 0); }
        else if (z) { var f = t - 2.2, q = Math.max(0, f - 0.5); mq.position.set(hitP[0] + q * 0.1, Math.max(0.42, hitP[1] - q * q * 2.4), hitP[2] + Math.min(0.55, q * 0.5)); mq.rotation.set(Math.min(PI, q * 5), 2.6, f < 0.5 ? Math.sin(f * 90) * 0.2 : 0); }
        else { var e = (t - 2.2) / 2.8; mq.position.set(hitP[0] + e * 1.7, hitP[1] + e * 0.9 + Math.sin(t * 5) * 0.08, 0.2 + e * 1.2); mq.rotation.set(0, 0.8, 0); }
        var fl = mq.visible && (t < 2.2 || !z || S.step !== 4) ? Math.sin(S.t * 60) * 0.7 : 0.9; mq.wings[0].rotation.z = -fl; mq.wings[1].rotation.z = fl;
        var h = S.step === 4 ? hit * (0.5 + strong * 0.5) : 0, blink = h > 0.35 ? 0.7 + 0.3 * Math.sin(S.t * 90) : 0;
        flash.material.opacity = h * 0.95; core.material.opacity = blink; bolt.visible = h > 0.35;
        if (bolt.visible) for (var b = 0, k = 0; b < 8; b++) { var px = hitP[0] + (H.rnd(b + S.t) - 0.5) * 0.1, py = hitP[1], pz = 0.12, an = b / 8 * 6.28 + S.t; for (var j = 0; j < 6; j++) { ba[k++] = px; ba[k++] = py; ba[k++] = pz; px += Math.cos(an) * 0.055 + (H.rnd(b * 9 + j + S.t * 7) - 0.5) * 0.09; py += Math.sin(an) * 0.055 + (H.rnd(b * 7 + j + S.t * 5) - 0.5) * 0.09; pz = 0.12 + H.rnd(j + b) * 0.06; ba[k++] = px; ba[k++] = py; ba[k++] = pz; } }
        bolt.geometry.attributes.position.needsUpdate = true;
        led.set(z); btn.position.z = z ? 0.215 : 0.25; fg.position.z = z ? 0.27 : 0.55; fg.visible = S.on && !S.xray && S.step !== 3;
        hot.emissive.set('#ff2a1a'); hot.emissiveIntensity = z ? 0.35 * S.v * S.k : 0; hv.emissive.set('#ff7a18'); hv.emissiveIntensity = z ? 0.4 + 0.3 * Math.sin(S.t * 30) : 0;
      });
      K.label('电池|Battery', [-0.15, 0.45, 0.2], { xray: true });
      K.label('变压器|Transformer', [0.16, 1.12, 0.15], { xray: true });
      K.label('电容|Capacitor', [-0.1, 1.45, 0.1], { xray: true, from: 2 });
      K.label('高压网|High-voltage net', [0.3, 3.0, 0], { from: 3, to: 3 });
      K.label('保护网|Safety net', [0.45, 2.1, 0.1], { from: 3, to: 3 });
      K.label('蚊子|Mosquito', [-0.75, 3.2, 0.9], { to: 0 });
    }
  });

  /* ================= 10. light switch ================= */
  H.item({
    id: 'light-switch', room: 'power', e: '💡', n: '电灯开关|Light switch',
    what: '墙上的按板。一按接通电路，灯亮；再按断开，灯灭。|The rocker on the wall. Press to join the circuit and the lamp lights; press again to break it.',
    how: '灯要亮，电必须走成一个圈。开关就是圈上的一座“吊桥”：按下时，弹簧把铜片弹过去碰到触点，电流通过；关掉时，铜片“啪”地弹开，中间的空气挡住电流。开关装在火线上，所以关灯后灯座不带电。|For a lamp to light, current needs a complete loop. The switch is a drawbridge in that loop: pressed on, a spring snaps a copper arm against a contact and current passes; pressed off, the arm snaps away and the air gap blocks the current. The switch sits in the live wire, so the lamp holder is dead when off.',
    nums: [['电压|Voltage', '230–240 V'], ['常见额定|Typical rating', '10 A'], ['触点空隙|Contact gap', '约 3 毫米|about 3 mm'], ['寿命|Life', '约 4 万次开关|about 40,000 presses']],
    year: 1884, place: ['英国纽卡斯尔|Newcastle upon Tyne, UK', 54.98, -1.61],
    hist: '1884 年，约翰·亨利·霍姆斯（John Henry Holmes）在纽卡斯尔发明“快断”开关，用弹簧让触点瞬间分开，减少危险的电火花。|In 1884 John Henry Holmes in Newcastle invented the quick-break switch: a spring parts the contacts in an instant and cuts down dangerous sparking.',
    facts: ['在马来西亚和英国，按下方通常是“开”；美国却相反。|In Malaysia and the UK pressing the bottom is usually ON; in the USA it is the other way.', '楼梯常用两个开关控制同一盏灯，叫“双控”。|Stairs often have two switches for one lamp, called two-way switching.'],
    safety: '手湿时不要碰开关。换灯泡前先关灯，等灯泡凉。开关发热、发出噼啪声或变黄时，请电工来换。|Do not touch a switch with wet hands. Turn off and let the bulb cool before changing it. If a switch gets warm, crackles or turns brown, call an electrician.',
    quiz: [
      ['关灯时，电流为什么停止？|Why does the current stop when you switch off?', ['电用完了|The electricity ran out', '灯泡睡着了|The bulb fell asleep', '铜片分开，空气挡住了|The copper parts and air blocks it'], 2, '电路断开，圈就不完整了。|The loop is broken.'],
      ['弹簧有什么用？|What is the spring for?', ['让触点快速分开或合上|To open and close the contacts fast', '让开关更重|To make the switch heavy', '发电|To make electricity'], 0, '动作越快，火花越小。|The faster it moves, the smaller the spark.'],
      ['开关应该装在哪条线上？|Which wire should the switch be in?', ['地线|Earth', '火线|Live', '随便|Any'], 1, '这样关灯后灯座才不带电。|Then the lamp holder is dead when switched off.']
    ],
    wiki: ['Light switch', '电灯开关'], media: 'light switch wall rocker',
    ctrl: { n: '开关|Switch', min: 0, max: 1, step: 1, val: 1, names: ['关|Off', '开|On'] },
    out: function (v) { return [['电路|Circuit', v ? '接通|closed' : '断开|open'], ['电流|Current', v ? '约 0.04 A（9W 灯）|about 0.04 A (9 W lamp)' : '0 A'], ['灯|Lamp', v ? '亮|on' : '灭|off']]; },
    chain: ['火线来电|Live wire', '触点接通|Contacts close', '灯亮|Light'],
    view: { cam: [2.0, 2.4, 6.2], at: [0.1, 1.85, -0.3] },
    steps: [
      { c: '红色的火线把电送到开关，但现在开关是断开的，电停在这里，灯不亮。|The red live wire brings electricity to the switch, but the switch is open, so it stops here and the lamp is dark.', chain: 0 },
      { c: '手指按下按板的下半边，里面的弹簧被压紧，然后突然弹过去。|A finger presses the lower half of the rocker. The spring inside is squeezed, then suddenly flips over.', chain: 1, xray: true, cam: [3.0, 1.75, 0.75], at: [0, 1.22, -0.6] },
      { c: '铜片贴上触点，像放下吊桥，电流马上通过。|The copper arm meets the contact like a drawbridge coming down, and current crosses at once.', chain: 1, xray: true, cam: [2.7, 1.35, 0.1], at: [0, 1.15, -0.72] },
      { c: '电流沿着电线跑到灯泡，再从蓝色的零线回去，走成一个完整的圈。|Current runs up the wire to the lamp and back through the blue neutral wire, making a full loop.', chain: 0, cam: [1.2, 2.6, 6.6], at: [0.1, 1.95, -0.3] },
      { c: '灯亮了！再按上半边，圈断开，灯就灭。用滑块试试看。|The lamp is on! Press the top half and the loop breaks and it goes out. Try the slider.', chain: 2 }
    ],
    sound: 'click', loud: function (S) { return S.on && S.v ? 0.12 : 0; },
    build: function (K, S) {
      var M = K.m, live = function (s) { return s.on && s.v > 0; };
      K.room('room', { wall: -1.0, paint: '#f1dcc2' });
      var s = K.group([0, 1.2, -0.42]);
      plate(K, 1.7, 1.7, 0.13, M.white(), null, { p: s, r: 0.12, holes: [[0, 0, 0.74, 1.12, 0.05]], shell: true, bevel: 0.03 });
      K.box(1.05, 1.36, 0.5, M.plastic('#d8dce2'), [0, 0, -0.32], { p: s, r: 0.04, shell: true });
      [-0.62, 0.62].forEach(function (x) { screwHead(K, [x, 0, 0.066], 0.065, { p: s }); });
      var rk = K.group([0, 0, 0.0], { p: s });
      var pr = [[-0.52, -0.02], [-0.52, 0.12], [0, 0.07], [0.52, 0.12], [0.52, -0.02], [0.1, -0.08], [-0.1, -0.08]].map(function (q) { return [-q[1], q[0]]; });
      K.extrude(pr, 0.68, M.white(), null, { p: rk, ry: PI / 2, shell: true, bevel: 0.015 });
      K.box(0.4, 0.025, 0.012, M.gloss('#e23a2e'), [0, 0.42, 0.125], { p: rk, r: 0, rx: 0.09 });
      /* mechanism, seen from the side */
      var pin = K.cyl(0.035, 0.035, 0.72, M.steel(), [0, 0, 0], { p: rk, rz: PI / 2 });
      K.rod([0, 0, -0.05], [0, 0, -0.17], 0.05, M.plastic('#8f98a5'), { p: rk });
      var arm = K.group([0, -0.02, -0.4], { p: s });
      K.box(0.2, 0.62, 0.035, M.copper(), [0, -0.02, 0], { p: arm, r: 0.01 }); K.cyl(0.06, 0.06, 0.07, M.brass(), [0, -0.3, -0.03], { p: arm, rx: PI / 2 }); K.cyl(0.045, 0.045, 0.24, M.steel(), [0, 0, 0.02], { p: arm, rz: PI / 2 });
      var spr = K.coil([0, 0, -0.27], 0.055, 0.2, 6, 0.012, M.steel(), { p: s, axis: 'z' });
      K.box(0.2, 0.05, 0.12, M.brass(), [0, -0.02, -0.47], { p: s, r: 0.01 });
      K.box(0.24, 0.26, 0.035, M.brass(), [0, -0.36, -0.51], { p: s, r: 0.01 }); K.cyl(0.06, 0.06, 0.05, M.metal('#e8e8ea'), [0, -0.32, -0.475], { p: s, rx: PI / 2 });
      K.box(0.2, 0.55, 0.03, M.brass(), [0, 0.24, -0.52], { p: s, r: 0.01 });
      terminal(K, [0, 0.53, -0.44], 0.2, { p: s }); terminal(K, [0, -0.54, -0.44], 0.2, { p: s });
      /* wires on the wall and the lamp */
      var L1 = [[-1.62, 3.9, -0.94], [-1.62, 2.3, -0.94], [-1.45, 2.08, -0.94], [-0.3, 2.08, -0.94], [-0.05, 1.98, -0.92], [0, 1.75, -0.86]];
      var L2 = [[0, 0.64, -0.86], [0.1, 0.36, -0.93], [0.95, 0.34, -0.94], [1.15, 0.55, -0.94], [1.15, 3.6, -0.94], [1.12, 3.86, -0.7], [0.75, 3.88, -0.1], [0.72, 3.72, 0], [0.72, 3.5, 0]];
      var N = [[0.6, 3.5, 0], [0.58, 3.76, 0], [0.3, 3.84, -0.3], [-0.9, 3.82, -0.92], [-1.38, 3.7, -0.94], [-1.42, 3.9, -0.94]];
      [[L1, '#c0392b'], [L2, '#c0392b'], [N, '#2f5fc4']].forEach(function (q) { K.tube(q[0], 0.032, M.rubber(q[1]), { seg: 110 }); });
      K.flow(L1, { sharp: false, when: live }); K.flow(L2, { sharp: false, when: live }); K.flow(N, { sharp: false, when: live, color: '#5aa8ff' });
      inflow(K, [[0, 0.53, -0.4], [0, 0.2, -0.5], [0, -0.02, -0.42], [0, -0.3, -0.42], [0, -0.34, -0.5], [0, -0.54, -0.42]], { p: s, when: live, n: 9, speed: 0.8 });
      var b = bulb(K, [0.66, 2.95, 0], 0.85), fg = finger(K, [0, 0.95, 0], 0.8, { rx: 0.5, ry: -0.5 }), u = 0, spk = 0, was = 0;
      var arc = K.glow([0, 0.86, -0.88], '#9ad0ff', 0.6);
      K.on(function () {
        var on = live(S) ? 1 : 0; if (on !== was) { spk = 1; was = on; }
        spk = Math.max(0, spk - S.dt * 3); arc.material.opacity = S.xray ? spk : 0;
        u += (on - u) * Math.min(1, S.dt * 13);
        rk.rotation.x = H.lerp(-0.11, 0.11, u); arm.rotation.x = H.lerp(-0.26, 0.06, u);
        spr.rotation.x = H.lerp(0.16, -0.16, u); b.set(on * Math.min(1, 0.2 + S.k)); K.dim = 0.72 * (1 - on * S.k);
        fg.visible = S.on && !S.xray; fg.position.set(0, on ? 0.86 : 1.56, -0.22);
      });
      K.label('火线进|Live in', [-1.5, 2.25, -0.9], { to: 0 });
      K.label('铜片|Copper arm', [0.1, 1.38, -1.25], { xray: true });
      K.label('触点|Contact', [0.1, 0.86, -1.3], { xray: true });
      K.label('弹簧|Spring', [0.1, 1.42, -0.35], { xray: true });
      K.label('零线|Neutral', [-0.7, 3.7, -0.6], { from: 3, to: 3 });
    }
  });

  /* ================= 11. extension socket ================= */
  /* watts of the four things, top to bottom of the slider */
  var EXT = [0, 10, 60, 2260, 4060];
  /* the last step switches the iron on by itself until the slider is touched */
  var extV = function (v, S) { return S && S.step === 4 && !S.moved && v === 3 ? 4 : v; };
  H.item({
    id: 'extension-socket', room: 'power', e: '🔌', n: '排插|Extension socket',
    what: '一条电线接出好几个插座，让几样电器一起用一个墙插。|One cable that gives several sockets, so a few appliances can share one wall socket.',
    how: '里面有三条长铜片：火线、零线和地线，每个插孔都接在同一组铜片上，叫“并联”，所以每样电器都得到 230 伏。但所有电流都要经过同一条线。总电流超过 13 安，线会变热，保险丝就先熔断来保护你。|Inside run three long brass strips: live, neutral and earth. Every socket joins the same strips, which is called parallel, so each appliance gets the full 230 V. But all their currents share one cable. Above 13 A the cable heats up, and the fuse melts first to protect you.',
    nums: [['总上限|Total limit', '13 A，约 3000 W|13 A, about 3000 W'], ['热水壶|Kettle', '约 2200 W|about 2200 W'], ['手机充电|Phone charger', '约 10 W|about 10 W'], ['插头类型|Plug type', 'G 型三脚|Type G, 3 pins']],
    year: 1947, place: ['英国伦敦|London, UK', 51.51, -0.13],
    hist: '1947 年，英国公布 BS 1363 标准：三脚方形插头，里面自带保险丝。马来西亚今天也用这种插座。|In 1947 Britain published standard BS 1363: a square three-pin plug with its own fuse. Malaysia uses the same socket today.',
    facts: ['插头最长的那只脚是地线，它先插进去，把另外两个孔的保护门推开。|The longest pin is earth. It goes in first and opens the safety shutters over the other two holes.', '手机充电器用的电，大约只有热水壶的两百分之一。|A phone charger uses only about one two-hundredth of the power of a kettle.'],
    safety: '热水壶、熨斗、冷气等大功率电器要直接插墙上。不要把排插接排插，不要盖在地毯或布下，摸到发热就拔掉。|Plug kettles, irons and air-conditioners straight into the wall. Never plug one extension into another or cover it with a carpet or cloth. If it feels warm, unplug it.',
    quiz: [
      ['排插最多能给多少电流？|What is the most current it can carry?', ['约 13 安|About 13 A', '约 100 安|About 100 A', '没有上限|No limit'], 0, '超过 13 安，保险丝会熔断。|Above 13 A the fuse melts.'],
      ['哪两样一起插最危险？|Which two are most risky together?', ['手机和台灯|Phone and desk lamp', '热水壶和熨斗|Kettle and iron', '风扇和手机|Fan and phone'], 1, '两样加起来约 4000 瓦，超过 3000 瓦上限。|Together about 4000 W, above the 3000 W limit.'],
      ['保险丝怎样保护我们？|How does a fuse protect us?', ['发出声音|It makes a noise', '让电变多|It makes more power', '自己先熔断，切断电流|It melts first and cuts the current'], 2, '牺牲一小段细丝，救了整条电线。|A bit of thin wire gives way to save the whole cable.']
    ],
    wiki: ['Extension cord', '延长线'], media: 'extension socket BS 1363 power strip',
    ctrl: { n: '开了几样电器|Things switched on', min: 0, max: 4, step: 1, val: 3, names: ['全部关|All off', '手机|Phone', '＋风扇|+ Fan', '＋热水壶|+ Kettle', '＋熨斗（超载）|+ Iron (overload)'] },
    out: function (v, S) { v = extV(v, S); var a = (EXT[v] / 230).toFixed(1); return [['总功率|Total power', EXT[v] + ' W'], ['电流|Current', a + ' A / 13 A'], ['状态|Status', v === 4 ? '超载！保险丝会熔断|overload! the fuse melts' : v === 3 ? '接近上限|near the limit' : '安全|safe']]; },
    chain: ['墙上插座|Wall socket', '共用铜片|Shared strips', '每样电器|Each appliance', '保险丝守护|Fuse protects'],
    view: { cam: [1.7, 2.4, 6.4], at: [0.05, 1.8, -0.4] },
    steps: [
      { c: '一个墙上插座，通过排插分给手机、风扇、热水壶和熨斗。|One wall socket is shared out by the extension to a phone, a fan, a kettle and an iron.', chain: 0 },
      { c: '排插里有三条长铜片，每个插孔都接在上面。这样的接法叫并联。|Inside are three long brass strips and every socket is joined to them. This is called parallel wiring.', chain: 1, xray: true, cam: [0.5, 2.3, 5.2], at: [-0.35, 1.8, -0.5] },
      { c: '每样电器各取所需的电流，但全部都从底部的保险丝和同一条电线经过。|Each appliance takes the current it needs, but all of it passes the fuse at the bottom and the one cable.', chain: 1, xray: true, cam: [0.4, 1.2, 3.2], at: [-0.35, 0.75, -0.5] },
      { c: '风扇转，水烧开。大功率电器用的电流最多，铜片会变热发红。|The fan spins and the water boils. High-power things take the most current, and the strips get warm.', chain: 2 },
      { c: '再打开熨斗！加上热水壶就超过 13 安，保险丝发热熔断，全部断电，电线安全了。|Now the iron goes on too! With the kettle that is over 13 A. The fuse heats and melts, everything stops and the cable is safe.', chain: 3, xray: true, cam: [1.0, 1.6, 4.6], at: [0.1, 1.05, -0.4] }
    ],
    sound: 'hum', loud: function (S) { return S.k * EXT[S.v] / 5000; },
    build: function (K, S) {
      var M = K.m, blown = false, t = 0, vv = -1, sv = -1, V = 0;
      K.room('room', { wall: -0.9, paint: '#e4ecdf' });
      var e = K.group([-0.55, 0, -0.66]);
      plate(K, 0.96, 3.42, 0.3, M.white(), [0, 1.86, 0], { p: e, r: 0.14, shell: true, bevel: 0.05 });
      var ys = [3.15, 2.42, 1.69, 0.96], live = function (i) { return function (s) { return s.on && V > i && !blown; }; };
      var neon = [], rock = [];
      ys.forEach(function (y, i) {
        K.box(0.86, 0.012, 0.01, M.matte('#c9ced5'), [0, y - 0.365, 0.15], { p: e, r: 0, shell: true });
        [[0, 0.13, 0.07, 0.15], [-0.13, -0.09, 0.13, 0.06], [0.13, -0.09, 0.13, 0.06]].forEach(function (q) { K.box(q[2], q[3], 0.02, M.black(), [-0.08 + q[0], y + q[1], 0.146], { p: e, r: 0, shell: true }); });
        K.box(0.15, 0.24, 0.04, M.plastic('#dfe3e8'), [0.36, y + 0.02, 0.15], { p: e, r: 0.015, shell: true });
        var r = K.box(0.11, 0.2, 0.05, M.gloss('#d63a30', { own: true }), [0.36, y + 0.02, 0.17], { p: e, r: 0.015 }); rock.push(r); neon.push(r.material);
        /* plug */
        var pg = K.group([-0.08, y, 0.2], { p: e });
        K.box(0.44, 0.4, 0.12, i % 2 ? M.white() : M.black(), [0, 0, 0.03], { p: pg, r: 0.05 }); K.box(0.24, 0.22, 0.12, i % 2 ? M.white() : M.black(), [0, -0.02, 0.1], { p: pg, r: 0.05 });
        [[0, 0.12, 0.05, 0.12], [-0.12, -0.08, 0.1, 0.04], [0.12, -0.08, 0.1, 0.04]].forEach(function (q) { K.box(q[2], q[3], 0.22, M.brass(), [q[0], q[1], -0.12], { p: pg, r: 0 }); });
      });
      /* brass strips */
      var hot = M.brass({ own: true }), hot2 = M.brass({ own: true });
      K.box(0.07, 2.65, 0.03, M.brass(), [-0.08, 2.18, -0.03], { p: e, r: 0 });
      K.box(0.07, 2.75, 0.03, hot2, [-0.24, 2.1, -0.06], { p: e, r: 0 });
      K.box(0.07, 2.75, 0.03, hot, [0.1, 2.1, -0.06], { p: e, r: 0 });
      /* fuse */
      K.cyl(0.1, 0.1, 0.42, M.glass('#d7ecf7', 0.3), [0.1, 0.42, 0.03], { p: e }); [0.23, -0.23].forEach(function (d) { K.cyl(0.11, 0.11, 0.1, M.metal('#d8dce2'), [0.1, 0.42 + d, 0.03], { p: e }); });
      var fw = M.glow('#ff8a2a', 0); fw.color.set('#c9ced5');
      var f1 = K.rod([0.1, 0.22, 0.03], [0.1, 0.4, 0.03], 0.018, fw, { p: e }), f2 = K.rod([0.1, 0.44, 0.03], [0.1, 0.62, 0.03], 0.018, fw, { p: e }), f3 = K.rod([0.1, 0.39, 0.03], [0.1, 0.45, 0.03], 0.018, fw, { p: e });
      K.box(0.05, 0.12, 0.03, M.brass(), [0.1, 0.72, -0.02], { p: e, r: 0 });
      K.text('MAX 13 A  3000 W', 0.62, 0.09, [-0.05, 0.27, 0.153], { p: e, color: '#7a8594' });
      var any = function (s) { return s.on && V > 0 && !blown; };
      K.mains([-1.52, 0.95, -0.84], [[-1.5, 0.45, -0.55], [-1.3, 0.14, -0.35], [-0.95, 0.06, -0.35], [-0.6, 0.08, -0.5], [-0.55, 0.18, -0.64]], { when: any });
      inflow(K, [[0, 0.16, 0], [0.1, 0.22, 0.03], [0.1, 0.7, 0.03], [0.1, 3.05, 0]], { p: e, when: any, n: 16 });
      inflow(K, [[-0.24, 3.05, 0], [-0.24, 0.6, 0], [0, 0.16, 0]], { p: e, when: any, n: 14, color: '#5aa8ff' });
      /* shelves and appliances */
      var things = [], yy = [2.86, 2.08, 1.24, 0.42];
      yy.forEach(function (y, i) {
        K.box(1.25, 0.06, 0.62, M.wood('#a8764a'), [1.05, y - 0.03, -0.58]);
        var x = i === 3 ? 0.75 : 0.72, p = [[-0.63, ys[i] - 0.1, -0.36], [-0.5, ys[i] - 0.28, -0.12], [0.08, ys[i] - 0.3, -0.05], [0.45, y + 0.1, -0.2], [x, y + 0.06, -0.45]];
        K.tube(p, 0.024, M.rubber('#474d57'), { seg: 50 }); K.flow(p, { sharp: false, when: live(i), n: [4, 6, 13, 13][i], speed: [0.7, 0.9, 1.6, 1.6][i], size: [0.12, 0.13, 0.19, 0.19][i] });
      });
      var ph = K.group([1.05, 2.86, -0.5], { rx: -0.2 }); K.box(0.36, 0.62, 0.05, M.black(), [0, 0.32, 0], { p: ph });
      var lvl = 0.2; K.screen(0.31, 0.56, function (g, W, HH) { var on = live(0)(S); g.fillStyle = '#16264d'; g.fillRect(0, 0, W, HH); g.strokeStyle = '#fff'; g.lineWidth = 16; g.strokeRect(150, 230, 210, 440); g.fillStyle = on ? '#36e07b' : '#ffb13d'; g.fillRect(170, 250 + 400 * (1 - lvl), 170, 400 * lvl); }, [0, 0.32, 0.028], { p: ph });
      var fan = miniFan(K, [1.08, 2.08, -0.55], 0.78), ket = miniKettle(K, [1.08, 1.24, -0.52], 0.95);
      /* iron */
      var ir = K.group([1.12, 0.42, -0.48], { ry: 0.35 });
      K.extrude([[-0.38, -0.2], [0.1, -0.19], [0.3, -0.1], [0.42, 0], [0.3, 0.1], [0.1, 0.19], [-0.38, 0.2]], 0.05, M.steel(), [0, 0.03, 0], { p: ir, rx: -PI / 2, bevel: 0.01 });
      K.extrude([[-0.34, -0.16], [0.1, -0.15], [0.3, 0], [0.1, 0.15], [-0.34, 0.16]], 0.17, M.gloss('#2f8fc4'), [0, 0.14, 0], { p: ir, rx: -PI / 2, bevel: 0.04 });
      K.tube([[0.18, 0.22, 0], [0.12, 0.42, 0], [-0.24, 0.44, 0], [-0.3, 0.24, 0]], 0.045, M.black(), { p: ir });
      K.steam([0.78, 1.68, -0.5], function (s) { return live(2)(s) ? 0.8 * s.k : 0; }, { n: 24, h: 0.55, r: 0.08, size: 0.22 });
      K.steam([1.3, 0.5, -0.4], function (s) { return live(3)(s) ? 0.6 : 0; }, { n: 16, h: 0.4, r: 0.2, size: 0.18 });
      var fl = K.glow([-0.45, 0.42, -0.55], '#ffb04a', 1.1), smoke = 0, puff = K.steam([-0.45, 0.6, -0.45], function () { return smoke; }, { n: 20, h: 0.9, r: 0.08, size: 0.22, color: '#7d828a' });
      var fa = 0, heat = 0;
      K.on(function () {
        if (sv < 0) sv = S.v; else if (sv !== S.v) { S.moved = true; sv = S.v; } V = extV(S.v, S);
        if (V !== vv) { vv = V; t = 0; blown = false; }
        if (S.on && V === 4) { t += S.dt; if (t > 1.7 && !blown) { blown = true; smoke = 1; } if (t > 6.5) { t = 0; blown = false; } } else blown = false;
        smoke = Math.max(0, smoke - S.dt * 0.4);
        var am = S.on && !blown ? EXT[V] / 230 / 13 : 0;
        heat += (am - heat) * Math.min(1, S.dt * 1.4);
        [hot, hot2].forEach(function (m) { m.emissive.set('#ff4a12'); m.emissiveIntensity = Math.max(0, heat - 0.35) * 0.9; });
        fw.emissiveIntensity = S.on && !blown ? Math.max(0, am - 0.5) * (V === 4 ? 1 + t * 1.4 : 0.8) : 0; f3.visible = !blown;
        fl.material.opacity = blown ? Math.max(0, 1 - (t - 1.7) * 2.5) : 0;
        neon.forEach(function (m, i) { var on = live(i)(S); m.emissive.set('#ff3b20'); m.emissiveIntensity = on ? 0.9 : 0; rock[i].rotation.x = V > i ? 0.2 : -0.2; });
        fa += S.dt * (live(1)(S) ? 14 * S.k : 0); fan.blades.rotation.z = -fa;
        if (live(0)(S)) lvl = lvl > 0.98 ? 0.2 : lvl + S.dt * 0.03;
      });
      K.label('火线铜片|Live strip', [-0.1, 2.05, -0.4], { xray: true, to: 1 });
      K.label('零线铜片|Neutral strip', [-0.95, 2.75, -0.4], { xray: true, to: 1 });
      K.label('保险丝 13A|13 A fuse', [-0.95, 0.42, -0.3], { xray: true });
      K.label('热水壶 2200W|Kettle 2200 W', [1.15, 1.16, -0.2], { from: 3, to: 3 });
      K.label('熨斗 1800W|Iron 1800 W', [1.15, 0.32, -0.2], { from: 3 });
    }
  });

  /* ================= 12. MCB ================= */
  H.item({
    id: 'circuit-breaker', room: 'power', e: '🎚️', n: '断路器 MCB|Circuit breaker (MCB)',
    what: '配电箱里的小开关。电流太大时自动跳闸，防止电线过热起火。|The small switch in the fuse box. It trips by itself when current is too high, so wires cannot overheat and catch fire.',
    how: '它有两位“守卫”。用电稍微过多时，双金属片慢慢变热、弯曲，推开机关，几秒到几分钟内跳闸。发生短路时电流暴增，线圈瞬间变成强力磁铁，铁芯弹出，不到百分之一秒就把触点打开。火花会被一叠金属片切碎、冷却、熄灭。|It has two guards. With a moderate overload a bimetal strip slowly heats, bends and releases the catch in seconds or minutes. In a short circuit the current jumps, a coil instantly becomes a strong magnet and its plunger knocks the contacts open in about a hundredth of a second. A stack of metal plates chops up and cools the spark.',
    nums: [['家用大小|Home sizes', '6、10、16、20、32 A|6, 10, 16, 20, 32 A'], ['照明|Lighting', '常见 6–10 A|often 6–10 A'], ['短路断开|Short-circuit trip', '约 0.01 秒|about 0.01 s'], ['能承受|Can break', '约 6,000 A|about 6,000 A']],
    year: 1924, place: ['德国曼海姆|Mannheim, Germany', 49.49, 8.47],
    hist: '1924 年，胡戈·施托茨（Hugo Stotz）在曼海姆和同事为小型断路器申请专利，它同时有热和磁两种保护，可以重复使用。|In 1924 Hugo Stotz and a colleague in Mannheim patented a small breaker with both thermal and magnetic protection. Unlike a fuse, it could be used again.',
    facts: ['双金属片由两种金属贴在一起，受热时一种伸长得更多，所以会弯。|A bimetal strip is two metals stuck together; one grows more when heated, so the strip bends.', 'MCB 保护的是电线，不是人。防触电要靠漏电开关 RCCB。|An MCB protects the wiring, not people. For shocks you need an RCCB.'],
    safety: '跳闸时先拔掉刚打开的电器再推上去。如果又跳，不要硬推，更不能用胶带固定或换更大安培，请持牌电工检查。|If it trips, unplug what you just turned on, then reset. If it trips again do not force it, tape it up or fit a bigger one: call a licensed electrician.',
    quiz: [
      ['短路时谁最快动作？|Which part reacts fastest in a short circuit?', ['双金属片|The bimetal strip', '线圈电磁铁|The coil electromagnet', '接线螺丝|The terminal screw'], 1, '大电流让线圈瞬间产生强磁力。|Huge current makes the coil strongly magnetic at once.'],
      ['双金属片受热后会怎样？|What does the bimetal strip do when hot?', ['弯曲|Bends', '变成液体|Turns liquid', '发声|Makes a sound'], 0, '两种金属伸长不一样多。|The two metals expand by different amounts.'],
      ['MCB 主要保护什么？|What does an MCB mainly protect?', ['电视节目|TV programmes', '水管|Water pipes', '电线不过热|Wires from overheating'], 2, '电线过热会引起火灾。|Overheated wires can start fires.']
    ],
    wiki: ['Circuit breaker', '斷路器'], media: 'miniature circuit breaker inside',
    ctrl: { n: '电路情况|What happens', min: 0, max: 3, step: 1, val: 2, names: ['没用电|No load', '正常 10A|Normal 10 A', '超载 30A|Overload 30 A', '短路！|Short circuit!'] },
    out: function (v) { return [['电流|Current', ['0 A', '10 A', '30 A', '上千安|over 1000 A'][v]], ['谁动作|Who acts', ['—', '没有|nobody', '双金属片|bimetal strip', '线圈磁铁|coil magnet'][v]], ['跳闸|Trips in', ['不跳|no', '不跳|no', '几秒到几分钟|seconds to minutes', '约 0.01 秒|about 0.01 s'][v]]]; },
    chain: ['电流|Current', '热或磁|Heat or magnetism', '机关弹开|Catch releases', '电路断开|Circuit open'],
    view: { cam: [2.6, 2.5, 6.0], at: [0.05, 1.75, 0] },
    steps: [
      { c: '断路器扣在配电箱的金属导轨上。电从上面进来，从下面出去供给家里的灯和插座。|The breaker clips onto a metal rail in the fuse box. Power enters at the top and leaves at the bottom for lamps and sockets.', chain: 0 },
      { c: '电流的路：上端子 → 线圈 → 触点 → 双金属片 → 下端子。|The path: top terminal → coil → contacts → bimetal strip → bottom terminal.', chain: 0, xray: true, cam: [0.5, 2.1, 5.0], at: [0, 1.72, 0] },
      { c: '超载时，双金属片越来越热，慢慢弯过去，推开扣住触点的机关。|In an overload the bimetal strip gets hotter, slowly bends and pushes the catch that holds the contacts.', chain: 1, xray: true, cam: [1.3, 1.6, 3.9], at: [0.15, 1.4, 0] },
      { c: '触点弹开，火花被引到一叠金属片里，切成小段，冷却熄灭。|The contacts spring open. The spark is drawn into a stack of metal plates, cut into short pieces and cooled until it dies.', chain: 2, xray: true, cam: [-0.6, 1.8, 3.9], at: [-0.15, 1.5, 0] },
      { c: '拨杆掉下来，灯灭了，电线得救。找出原因后才能把拨杆推上去。|The lever drops, the lamp goes out and the wires are safe. Find the cause before pushing it back up.', chain: 3 }
    ],
    sound: 'click', loud: function (S) { return S.on ? S.v * 0.3 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('studio', { ground: '#e6e2f0' });
      var b = K.group([-0.15, 1.75, 0]);
      var prof = [[-1.0, -1.38], [0.67, -1.38], [0.72, -1.33], [0.72, -0.72], [0.9, -0.66], [0.94, -0.6], [0.94, 0.6], [0.9, 0.66], [0.72, 0.72], [0.72, 1.33], [0.67, 1.38], [-1.0, 1.38], [-1.05, 1.33], [-1.05, 0.55], [-0.9, 0.5], [-0.9, -0.5], [-1.05, -0.55], [-1.05, -1.33]];
      K.extrude(prof, 0.8, M.plastic('#eceef1'), null, { p: b, shell: true, bevel: 0.03 });
      [[-0.85, 1.2], [-0.85, -1.2], [0.7, 0.5], [0.7, -0.5]].forEach(function (q) { K.cyl(0.06, 0.06, 0.02, M.metal('#b9bec6'), [q[0], q[1], 0.4], { p: b, rx: PI / 2, shell: true }); });
      K.text('C 20', 0.42, 0.24, [0.945, 0.38, 0], { p: b, ry: PI / 2, color: '#30343c' });
      K.text('230 V~', 0.42, 0.13, [0.945, -0.45, 0], { p: b, ry: PI / 2, color: '#6b7380' });
      /* DIN rail on a board */
      K.box(0.1, 3.3, 1.7, M.matte('#cfd4db'), [-1.42, 1.72, 0]); K.box(0.12, 1.12, 1.7, M.steel(), [-1.28, 1.75, 0], { r: 0.01 }); K.box(0.12, 0.14, 1.7, M.steel(), [-1.17, 2.28, 0], { r: 0.01 }); K.box(0.12, 0.14, 1.7, M.steel(), [-1.17, 1.22, 0], { r: 0.01 });
      K.box(2.4, 0.12, 1.8, M.matte('#b9bfc9'), [-0.25, 0.06, 0]);
      /* inside */
      terminal(K, [0.12, 1.15, 0], 0.32, { p: b }); terminal(K, [0.12, -1.15, 0], 0.32, { p: b });
      var cu = M.copper({ own: true });
      K.tube([[0.0, 1.15, 0], [-0.4, 1.12, 0], [-0.46, 0.98, 0.1]], 0.05, cu, { p: b });
      K.coil([-0.46, 0.66, 0], 0.2, 0.56, 6, 0.05, cu, { p: b });
      K.cyl(0.13, 0.13, 0.6, M.plastic('#e9d9a8'), [-0.46, 0.66, 0], { p: b, open: true });
      var plunger = K.group([-0.46, 0.62, 0], { p: b }); K.cyl(0.1, 0.1, 0.42, M.iron(), [0, 0.05, 0], { p: plunger }); K.cyl(0.03, 0.03, 0.36, M.steel(), [0, -0.28, 0], { p: plunger });
      K.tube([[-0.26, 0.38, 0.05], [-0.24, 0.24, 0.02], [-0.38, 0.14, 0], [-0.56, 0.12, 0]], 0.045, cu, { p: b });
      K.box(0.16, 0.08, 0.2, M.metal('#e8e8ea'), [-0.56, 0.08, 0], { p: b, r: 0.02 });
      var arm = K.group([0.28, 0.0, 0], { p: b });
      K.box(0.92, 0.07, 0.14, M.copper(), [-0.44, 0, 0], { p: arm, r: 0.02 }); K.box(0.15, 0.08, 0.19, M.metal('#e8e8ea'), [-0.84, 0.04, 0], { p: arm, r: 0.02 }); K.cyl(0.07, 0.07, 0.34, M.steel(), null, { p: arm, rx: PI / 2 });
      /* bimetal strip: two layers, bends to the left when hot */
      var bi = M.glow('#ff5a1f', 0); bi.color.set('#c9803c'); var bi2 = M.metal('#cfd5dc'), seg = [], par = K.group([0.6, -1.0, 0], { p: b });
      for (var i = 0; i < 6; i++) { K.box(0.035, 0.15, 0.2, bi, [0.018, 0.07, 0], { p: par, r: 0 }); K.box(0.035, 0.15, 0.2, bi2, [-0.018, 0.07, 0], { p: par, r: 0 }); seg.push(par); par = K.group([0, 0.14, 0], { p: par }); }
      K.tube([[0.6, -1.0, 0], [0.4, -1.12, 0], [0.24, -1.15, 0]], 0.045, M.copper(), { p: b });
      K.tube([[0.28, 0.0, 0.1], [0.36, -0.12, 0.16], [0.52, -0.1, 0.14], [0.6, -0.2, 0.06]], 0.035, M.copper(), { p: b });
      /* catch */
      var catchG = K.group([0.42, 0.24, 0], { p: b }); K.box(0.1, 0.42, 0.12, M.plastic('#e0a030'), [0, -0.1, 0], { p: catchG }); K.cyl(0.04, 0.04, 0.3, M.steel(), [0, 0.08, 0], { p: catchG, rx: PI / 2 });
      K.coil([0.05, 0.34, 0], 0.05, 0.34, 7, 0.014, M.steel(), { p: b });
      /* arc chute */
      for (i = 0; i < 8; i++) K.box(0.52, 0.022, 0.42, M.metal('#8d949e'), [-0.58, -0.36 - i * 0.075, 0], { p: b, r: 0 });
      K.box(0.03, 0.66, 0.46, M.matte('#d9cdb4'), [-0.86, -0.62, 0], { p: b, r: 0 });
      /* toggle */
      var tg = K.group([0.8, 0.02, 0], { p: b });
      K.cyl(0.2, 0.2, 0.5, M.black(), null, { p: tg, rx: PI / 2 }); K.extrude([[0.05, -0.12], [0.52, -0.06], [0.54, 0.06], [0.05, 0.12]], 0.44, M.gloss('#2a5fd0'), null, { p: tg });
      /* wires and lamp */
      var w1 = [[0.0, 3.9, 0], [-0.03, 3.4, 0], [-0.03, 2.95, 0]], w2 = [[-0.03, 0.6, 0], [0.0, 0.34, 0.1], [0.4, 0.24, 0.15], [1.2, 0.3, 0.1], [1.42, 0.5, 0]];
      K.tube(w1, 0.055, M.rubber('#c0392b')); K.tube(w2, 0.055, M.rubber('#c0392b'));
      var lamp = bulb(K, [1.42, 1.12, 0], 0.62, { rz: PI }); K.cyl(0.2, 0.24, 0.4, M.black(), [1.42, 0.52, 0]);
      var t = 0, vv = -1, ss = -1, open = false, u = 0, arc = 0, heat = 0, kick = 0;
      var flowing = function (s) { return s.on && s.v > 0 && !open; };
      K.flow(w1, { sharp: false, when: flowing, n: 5 }); K.flow(w2, { sharp: false, when: flowing, n: 9 });
      inflow(K, [[0.12, 1.15, 0.2], [-0.42, 1.08, 0.2], [-0.46, 0.4, 0.22], [-0.3, 0.2, 0.15], [-0.56, 0.05, 0.12], [0.28, 0.0, 0.12], [0.6, -0.16, 0.12], [0.6, -1.0, 0.14], [0.12, -1.15, 0.2]], { p: b, when: flowing, n: 26, speed: 1.6 });
      var ag = K.glow([-0.52, 0.02, 0.2], '#8fc0ff', 1.3, { p: b });
      K.particles(40, '#9fd0ff', 0.17, function (i, v) { if (arc < 0.03) return false; var q = 1 - arc, x = H.rnd(i + S.t); v.set(-0.8 + x * 0.46, H.lerp(0.02, -0.34 - (i % 8) * 0.075, Math.min(1, q * 2.2)), (H.rnd(i + 4 + S.t) - 0.5) * 0.4); }, { p: b, tex: 'spark' });
      K.waves([-0.61, 2.4, 0], { axis: 'y', color: '#e0338a', r0: 0.2, r1: 0.55, n: 3, speed: 2, when: function (s) { return s.on && s.xray && s.v === 3 && !open; } });
      K.on(function () {
        if (S.v !== vv || S.step !== ss) { if (S.v !== vv || S.step < 3) { t = 0; open = false; heat = 0; } else if (S.v >= 2) { t = S.v === 2 ? 2.2 : 0.3; heat = S.v === 2 ? 0.8 : 0; open = false; } vv = S.v; ss = S.step; }
        if (S.on) t += S.dt;
        var trip = S.v === 2 ? 3 : 0.6, was = open;
        if (S.v >= 2 && S.on) { open = t > trip; if (t > trip + 4) { t = 0; open = false; } } else open = false;
        if (open && !was) { arc = 1; if (S.v === 3) kick = 1; }
        arc = Math.max(0, arc - S.dt * (S.v === 3 ? 0.8 : 1.3)); kick = Math.max(0, kick - S.dt * 1.5);
        var hg = flowing(S) ? [0, 0.12, 1, 0.15][S.v] : 0; heat += (hg - heat) * Math.min(1, S.dt * (hg > heat ? 0.75 : 0.9));
        bi.emissiveIntensity = Math.max(0, heat - 0.1) * 1.3;
        seg.forEach(function (q, i) { q.rotation.z = heat * 0.075 * (i ? 1 : 0.4); });
        cu.emissive.set('#ff7a18'); cu.emissiveIntensity = flowing(S) ? [0, 0.1, 0.3, 1.2][S.v] : 0;
        u += ((open ? 1 : 0) - u) * Math.min(1, S.dt * 16);
        arm.rotation.z = u * 0.42; tg.rotation.z = H.lerp(0.5, -0.5, u); catchG.rotation.z = u * 0.5 + heat * 0.08; plunger.position.y = 0.62 - Math.max(kick, S.v === 3 ? u * 0.4 : 0) * 0.16;
        ag.material.opacity = arc * 0.9; lamp.set(flowing(S) ? [0, 0.7, 1, 1][S.v] * S.k : 0);
      });
      K.label('线圈磁铁|Coil magnet', [-1.05, 2.5, 0.3], { xray: true });
      K.label('双金属片|Bimetal strip', [0.85, 1.05, 0.3], { xray: true });
      K.label('触点|Contacts', [-1.15, 1.85, 0.3], { xray: true });
      K.label('灭弧片|Arc plates', [-0.85, 0.85, 0.4], { xray: true });
      K.label('拨杆|Lever', [1.25, 2.15, 0.2], { from: 4 });
    }
  });

  /* ================= 13. RCCB ================= */
  var LEAK = [0, 10, 30, 100];
  H.item({
    id: 'rccb', room: 'power', e: '🛡️', n: '漏电开关 RCCB|RCCB (shock protection)',
    what: '专门救人的开关。一发现有电“漏走”，例如流过人体，它几十毫秒内就断电。|The life-saving switch. When it notices current leaking away, for example through a person, it cuts the power within tens of milliseconds.',
    how: '火线和零线一起穿过一个铁环。平时去多少电流，就回来多少，两边的磁力刚好抵消。如果有人触电，一部分电流经过身体流进大地，回来的就少了。磁力不再抵消，铁环上的小线圈产生信号，马上让开关跳开。|The live and neutral wires pass together through an iron ring. Normally exactly as much current returns as leaves, so their magnetism cancels. If someone gets a shock, some current goes through the body to the ground and less comes back. The magnetism no longer cancels, a small coil on the ring makes a signal, and the switch jumps open.',
    nums: [['动作时间|Trip time', '约 0.03–0.3 秒|about 0.03–0.3 s'], ['插座常用|Common for sockets', '30 mA'], ['热水器常用|Common for water heaters', '10 mA'], ['测试|Test', '定期按 T 键|press T regularly']],
    year: 1955, place: ['南非约翰内斯堡|Johannesburg, South Africa', -26.20, 28.05],
    hist: '1955 年，亨利·鲁宾（Henri Rubin）在南非为金矿研制早期的漏电保护装置，减少矿工触电。|In 1955 Henri Rubin developed an early earth-leakage protection device in South Africa to cut electric shocks in the gold mines.',
    facts: ['30 毫安大约只是一个 9 瓦灯泡电流的四分之三，却已经可能危及生命。|30 milliamps is only about three-quarters of the current of a 9 W bulb, yet it can already be deadly.', 'RCCB 不管超载，所以配电箱里它要和 MCB 一起工作。|An RCCB does not watch for overload, so it works together with MCBs in the fuse box.'],
    safety: '定期按测试键（T），跳不下来就要更换。若它常常跳，请持牌电工找出漏电的电器，绝对不要把它绕过去。|Press the test button (T) regularly; if it does not trip it must be replaced. If it keeps tripping, have a licensed electrician find the leak. Never bypass it.',
    quiz: [
      ['RCCB 比较的是什么？|What does an RCCB compare?', ['冷和热|Hot and cold', '去的电流和回来的电流|Current going out and coming back', '白天和晚上|Day and night'], 1, '两边不一样，就代表有电漏走。|A difference means some is leaking away.'],
      ['少掉的电流去了哪里？|Where did the missing current go?', ['经人体或外壳流进大地|Through a body or casing to the ground', '消失了|It vanished', '回到电视|Back to the TV'], 0, '漏掉的电走了不该走的路。|It took a path it should not take.'],
      ['T 键是做什么的？|What is the T button for?', ['打开电视|Turns on the TV', '增加电力|Adds power', '测试它会不会跳闸|Tests that it trips'], 2, '按下会故意制造一点小漏电。|It makes a tiny leak on purpose.']
    ],
    wiki: ['Residual-current device', '剩余电流动作保护装置'], media: 'residual current device RCCB',
    ctrl: { n: '漏掉的电流|Leaking current', min: 0, max: 3, step: 1, val: 2, names: ['没有漏电|No leak', '10 毫安|10 mA', '30 毫安|30 mA', '100 毫安|100 mA'] },
    out: function (v) { return [['去|Out', '10.00 A'], ['回来|Back', (10 - LEAK[v] / 1000).toFixed(2) + ' A'], ['30mA 的 RCCB|A 30 mA RCCB', v < 2 ? '不跳闸|stays on' : '马上跳闸|trips at once']]; },
    chain: ['电流去和回|Out and back', '磁力不平衡|Magnetism unbalanced', '信号|Signal', '断电救人|Power cut'],
    view: { cam: [1.6, 2.5, 6.7], at: [0, 1.8, 0] },
    steps: [
      { c: '家里的电先经过 RCCB，再去洗衣机等电器。|Power for the home first passes through the RCCB, then goes to things like the washing machine.', chain: 0 },
      { c: '火线（黄点向下）和零线（蓝点向上）一起穿过铁环。一去一回一样多，磁力互相抵消。|Live (yellow dots, down) and neutral (blue dots, up) both pass through the iron ring. Equal currents, so their magnetism cancels.', chain: 0, xray: true, cam: [0.7, 3.0, 3.7], at: [0, 2.65, 0] },
      { c: '洗衣机漏电了！有人一碰，一部分电流（绿点）经过身体流进地面，回来的电流变少。|The washing machine has a fault! When someone touches it, some current (green dots) goes through the body to the ground, and less comes back.', chain: 1, cam: [1.1, 1.9, 5.9], at: [0, 1.5, 0] },
      { c: '铁环感到不平衡，小线圈马上产生信号，机关弹开，两条线一起断开。|The ring senses the imbalance, the small coil makes a signal, the catch flies open and both wires are cut.', chain: 2, xray: true, cam: [0.9, 2.9, 3.9], at: [0, 2.65, 0] },
      { c: '从漏电到断电只要约 0.03 秒，比眨眼还快，人安全了。|From leak to power-off takes about 0.03 seconds, faster than a blink, and the person is safe.', chain: 3 }
    ],
    sound: 'click', loud: function (S) { return S.on ? 0.25 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('bath', { wall: -1.1, tile: '#e7f1ee' });
      var b = K.group([0, 2.66, -0.45]);
      K.box(2.6, 0.34, 0.06, M.steel(), [0, 0, -0.57], { p: b, r: 0.01 });
      K.box(1.3, 1.72, 0.7, M.plastic('#eef0f2'), [0, 0, -0.1], { p: b, r: 0.05, shell: true }); K.box(1.3, 0.86, 0.3, M.plastic('#eef0f2'), [0, 0, 0.36], { p: b, r: 0.05, shell: true });
      [[-0.32, 0.64], [0.32, 0.64], [-0.32, -0.64], [0.32, -0.64]].forEach(function (q) { K.cyl(0.13, 0.13, 0.02, M.black(), [q[0], q[1], 0.25], { p: b, rx: PI / 2, shell: true }); terminal(K, [q[0], q[1], 0.05], 0.26, { p: b }); });
      K.text('30 mA', 0.4, 0.13, [-0.36, -0.28, 0.515], { p: b, color: '#30343c' }); K.text('40 A  230 V~', 0.5, 0.1, [-0.32, 0.31, 0.515], { p: b, color: '#6b7380' });
      K.box(0.26, 0.26, 0.08, M.gloss('#f2b521'), [-0.38, 0.03, 0.53], { p: b, r: 0.03, shell: true }); K.text('T', 0.2, 0.2, [-0.38, 0.03, 0.575], { p: b, color: '#30343c' });
      var tg = K.group([0.28, 0, 0.45], { p: b }); K.cyl(0.18, 0.18, 0.5, M.black(), null, { p: tg, rz: PI / 2 }); K.box(0.46, 0.18, 0.36, M.gloss('#2a5fd0'), [0, 0, 0.18], { p: tg, r: 0.04 });
      /* ring with both conductors through it */
      var ring = K.torus(0.36, 0.12, M.metal('#5e6673', { own: true }), [0, -0.26, -0.06], { p: b, rx: PI / 2 });
      var sig = M.copper({ own: true });
      for (var i = 0; i < 7; i++) { var a = PI / 2 - 0.45 + i * 0.15; K.torus(0.135, 0.02, sig, [Math.cos(a) * 0.36, -0.26, Math.sin(a) * 0.36 - 0.06], { p: b, ry: -a }); }
      var cL = M.rubber('#a4532a'), cN = M.rubber('#2f5fc4');
      K.tube([[-0.32, -0.6, 0.05], [-0.3, -0.5, 0.02], [-0.12, -0.4, 0], [-0.12, -0.1, 0], [-0.3, 0.02, 0]], 0.05, cL, { p: b }); K.tube([[0.32, -0.6, 0.05], [0.3, -0.5, 0.02], [0.12, -0.4, 0], [0.12, -0.1, 0], [0.3, 0.02, 0]], 0.05, cN, { p: b });
      var arms = [-0.32, 0.32].map(function (x) { var g = K.group([x, 0.04, 0], { p: b }); K.box(0.09, 0.42, 0.05, M.copper(), [0, 0.2, 0], { p: g, r: 0.01 }); K.cyl(0.05, 0.05, 0.05, M.metal('#e8e8ea'), [0, 0.38, 0.02], { p: g, rx: PI / 2 }); K.box(0.12, 0.1, 0.14, M.brass(), [x > 0 ? 0 : 0, 0.5, 0.06], { p: b }).position.x = x; return g; });
      K.box(0.3, 0.26, 0.22, M.plastic('#e0a030'), [0, 0.24, 0.02], { p: b }); K.coil([0, 0.24, 0.15], 0.07, 0.1, 5, 0.014, sig, { p: b, axis: 'z' });
      K.tube([[0.02, -0.2, 0.4], [0.05, 0.0, 0.36], [0.03, 0.18, 0.2]], 0.014, sig, { p: b });
      /* supply wires, washing machine, person */
      var up = [[-0.32, 4.3, -0.55], [-0.32, 3.7, -0.5], [-0.32, 3.4, -0.42]], un = [[0.32, 3.4, -0.42], [0.32, 3.7, -0.5], [0.32, 4.3, -0.55]];
      var dn = [[-0.32, 1.95, -0.42], [-0.34, 1.75, -0.6], [-0.75, 1.6, -0.75], [-1.0, 1.35, -0.72], [-1.02, 1.0, -0.6]], bk = [[-0.6, 1.0, -0.6], [-0.55, 1.35, -0.72], [-0.2, 1.55, -0.75], [0.3, 1.7, -0.62], [0.32, 1.95, -0.42]];
      [[up, cL], [un, cN], [dn, cL], [bk, cN]].forEach(function (q) { K.tube(q[0], 0.045, q[1]); });
      var w = K.group([-0.85, 0, -0.2]);
      K.box(1.1, 1.18, 0.95, M.white(), [0, 0.6, 0], { p: w, r: 0.05, shell: true }); K.box(1.0, 0.18, 0.03, M.plastic('#d5dbe2'), [0, 1.06, 0.475], { p: w, r: 0.01, shell: true });
      K.torus(0.33, 0.05, M.chrome(), [0, 0.52, 0.48], { p: w }); K.ball(0.3, M.glass('#9cc7e6', 0.4), [0, 0.52, 0.45], { p: w, s: [1, 1, 0.3] }); K.cyl(0.07, 0.07, 0.05, M.chrome(), [0.36, 1.06, 0.5], { p: w, rx: PI / 2 });
      var drum = K.group([0, 0.52, 0.42], { p: w }); ['#e0603f', '#f2b521', '#3f8fd0', '#ffffff'].forEach(function (c, i) { K.ball(0.13, M.fabric(c), [Math.cos(i * 1.57) * 0.14, Math.sin(i * 1.57) * 0.14, -0.05], { p: drum }); });
      var mo = K.motor([0.25, 0.3, -0.2], { p: w, r: 0.17, len: 0.3 });
      var guy = person(K, [0.78, 0, 0.1], 0.98, '#4f9d69', { ry: -0.95 }); guy.arms[0].rotation.x = -1.35; guy.arms[0].rotation.z = 0.12; guy.arms[1].rotation.x = -0.15;
      /* read-outs */
      var t = 0, vv = -1, ss = -1, open = false, u = 0;
      function panel(x, title, col, val) { K.box(0.72, 0.56, 0.05, M.black(), [x, 2.66, -0.6]); K.screen(0.66, 0.5, function (g, W, HH) { g.fillStyle = '#0c1016'; g.fillRect(0, 0, W, HH); g.textAlign = 'center'; g.fillStyle = col; g.font = '700 92px system-ui'; g.fillText(title, W / 2, 130); g.font = '800 112px system-ui'; g.fillStyle = '#fff'; g.fillText(!S.on || open ? '0.00 A' : val(), W / 2, 300); }, [x, 2.66, -0.57]); }
      panel(-1.25, '去 OUT', '#ffc83d', function () { return '10.00 A'; }); panel(1.25, '回 BACK', '#6fb4ff', function () { return (leak() ? (10 - LEAK[S.v] / 1000).toFixed(2) : '10.00') + ' A'; });
      function leak() { return S.on && S.step >= 2 && S.v > 0 && !open; }
      var on = function (s) { return s.on && !open; };
      K.flow(up, { sharp: false, when: on, n: 5 }); K.flow(dn, { sharp: false, when: on, n: 8 });
      K.flow(bk, { sharp: false, when: on, n: 8, color: '#4b9bff' }); K.flow(un, { sharp: false, when: on, n: 5, color: '#4b9bff' });
      inflow(K, [[-0.32, 0.64, 0.12], [-0.32, 0.05, 0.05], [-0.12, -0.1, 0.05], [-0.12, -0.42, 0.05], [-0.32, -0.64, 0.12]], { p: b, when: on, n: 9 });
      inflow(K, [[0.32, -0.64, 0.12], [0.12, -0.42, 0.05], [0.12, -0.1, 0.05], [0.32, 0.05, 0.05], [0.32, 0.64, 0.12]], { p: b, when: on, n: 9, color: '#4b9bff' });
      var lk = K.flow([[-1.0, 0.95, -0.2], [-0.32, 1.12, 0.02], [0.2, 1.2, 0.2], [0.72, 1.12, 0.1], [0.76, 0.6, 0.12], [0.76, 0.02, 0.15], [0.76, -0.1, 0.15]], { sharp: false, when: leak, n: 18, color: '#25d366', size: 0.2 });
      inflow(K, [[0.02, -0.2, 0.52], [0.05, 0, 0.44], [0.03, 0.2, 0.24]], { p: b, when: leak, n: 5, color: '#ff3b8a', speed: 1.6 });
      var gnd = K.waves([0.77, 0.03, 0.12], { axis: 'y', color: '#25d366', r0: 0.1, r1: 0.7, n: 3, when: leak });
      K.waves([0, 2.4, -0.45], { axis: 'y', color: '#e0338a', r0: 0.3, r1: 0.75, n: 3, speed: 1.5, when: function (s) { return s.xray && leak(); } });
      var da = 0;
      K.on(function () {
        if (S.v !== vv || S.step !== ss) { vv = S.v; ss = S.step; t = S.step >= 3 ? 0.6 : 0; open = false; }
        if (S.on) t += S.dt;
        if (S.step >= 3 && S.v >= 2) { open = t > 2; if (t > 6.5) { t = 0; open = false; } } else open = false;
        u += ((open ? 1 : 0) - u) * Math.min(1, S.dt * 18);
        arms.forEach(function (g) { g.rotation.x = -u * 0.55; }); tg.rotation.x = H.lerp(-0.45, 0.45, u);
        sig.emissive.set('#ff3b8a'); sig.emissiveIntensity = leak() ? Math.min(1, 0.25 + S.v * 0.3) : 0;
        ring.material.emissive.set('#e0338a'); ring.material.emissiveIntensity = leak() ? 0.12 * S.v : 0;
        if (on(S)) da += S.dt * 4 * S.k; drum.rotation.z = da; mo.run(da * 3, on(S) ? S.k : 0);
        guy.g.position.y = 0; guy.g.rotation.z = leak() ? Math.sin(S.t * 45) * 0.012 * S.v : 0;
      });
      K.label('铁环（零序互感器）|Iron ring (sensor)', [0.55, 2.2, 0.1], { xray: true });
      K.label('信号线圈|Signal coil', [-0.6, 2.05, 0.1], { xray: true, from: 3 });
      K.label('测试键|Test button', [-0.95, 2.2, 0.1], { to: 0 });
      K.label('漏电|Leak', [0.05, 1.35, 0.3], { from: 2, to: 2 });
      K.label('洗衣机|Washing machine', [-0.85, 0.1, 0.4], { to: 0 });
    }
  });

  /* ================= 14. electricity meter ================= */
  var LOADW = [0, 10, 160, 1160, 3360];
  H.item({
    id: 'electricity-meter', room: 'power', e: '📟', n: '电表|Electricity meter',
    what: '装在屋外，记录全家用了多少“度”电，电费就按它来算。|Mounted outside the house, it counts how many units of electricity the family uses, and the bill is based on it.',
    how: '这是经典的转盘电表。一个线圈感应电压，另一个感应电流，两个磁场一起推动铝盘转动。用电越多，盘子转得越快。齿轮把圈数变成数字，磁铁则像刹车，让转速刚好和功率成正比。新的智能电表用芯片测量，再用无线电自动报数。|This is the classic spinning-disc meter. One coil senses voltage and another senses current; together their magnetic fields push an aluminium disc round. More power means a faster disc. Gears turn the spins into digits, and a magnet acts as a brake so speed matches power exactly. New smart meters measure with a chip and send the reading by radio.',
    nums: [['1 度电|One unit', '1 千瓦时 (kWh)|1 kilowatt-hour (kWh)'], ['1 度可以|One unit runs', '1000W 电器 1 小时|a 1000 W appliance for 1 hour'], ['9W 灯泡|A 9 W bulb', '约 110 小时|about 110 hours'], ['大马家庭|Malaysian home', '每月约几百度|a few hundred units a month']],
    year: 1889, place: ['匈牙利布达佩斯|Budapest, Hungary', 47.50, 19.04],
    hist: '1889 年，奥托·布拉蒂（Ottó Bláthy）在布达佩斯取得感应式电表的专利，后来全世界用了一百多年。|In 1889 Ottó Bláthy in Budapest patented the induction electricity meter, a design the world used for more than a hundred years.',
    facts: ['铝不会被磁铁吸住，但变化的磁场会在铝盘里引起旋涡一样的电流，这样就能推动它。|A magnet does not attract aluminium, but changing magnetism stirs up whirling currents in the disc, and these push it.', '关掉所有电器后如果数字还在走，可能有电器在待机，或是有漏电。|If the reading still climbs with everything off, something is on standby, or there may be a leak.'],
    safety: '电表属于电力公司（马来西亚多为 TNB），不可以打开、移动或改动它。看到冒烟、烧焦味或电线外露，保持距离并马上报修。|The meter belongs to the power company (TNB in most of Malaysia); never open, move or alter it. If you see smoke, a burnt smell or bare wires, keep away and report it at once.',
    quiz: [
      ['“1 度电”是多少？|What is one unit of electricity?', ['1 伏特|1 volt', '1 个电器|1 appliance', '1 千瓦时|1 kilowatt-hour'], 2, '1000 瓦的电器用 1 小时，正好 1 度。|A 1000 W appliance running for 1 hour.'],
      ['铝盘为什么转得更快？|Why does the disc spin faster?', ['用电更多|More power is being used', '天气更热|The weather is hotter', '电表更旧|The meter is older'], 0, '电流越大，磁场推力越强。|More current gives a stronger push.'],
      ['旁边的磁铁有什么用？|What is the magnet beside the disc for?', ['吸住铝盘|Holds the disc', '像刹车，让转速准确|Acts as a brake for accuracy', '发光|Gives light'], 1, '没有它，铝盘会越转越快。|Without it the disc would keep speeding up.']
    ],
    wiki: ['Electricity meter', '电能表'], media: 'electricity meter disc',
    ctrl: { n: '家里在用什么|What is switched on', min: 0, max: 4, step: 1, val: 3, names: ['全部关|All off', '灯|Lamp', '＋冰箱|+ Fridge', '＋冷气|+ Air-con', '＋热水壶|+ Kettle'] },
    out: function (v) { return [['功率|Power', LOADW[v] + ' W'], ['1 小时用|In 1 hour', (LOADW[v] / 1000).toFixed(2) + ' 度|' + (LOADW[v] / 1000).toFixed(2) + ' units'], ['铝盘|Disc', ['停|still', '很慢|very slow', '慢|slow', '快|fast', '飞快|very fast'][v]]]; },
    chain: ['市电|Mains', '两个磁场|Two magnetic fields', '铝盘转动|Disc turns', '数字增加|Digits climb'],
    view: { cam: [1.5, 2.5, 6.4], at: [0, 1.75, -0.2] },
    steps: [
      { c: '从街上来的电，先经过电表，才进到家里的灯、冰箱、冷气和热水壶。|Electricity from the street passes the meter first, then goes to the lamp, fridge, air-con and kettle.', chain: 0 },
      { c: '上面的线圈感应电压，下面的粗线圈让全家的电流通过，都变成电磁铁。|The coil above senses voltage. The thick coil below carries the whole home’s current. Both become electromagnets.', chain: 1, xray: true, cam: [1.1, 3.1, 3.6], at: [0, 2.35, -0.4] },
      { c: '两个磁场一前一后变化，在铝盘里引起旋涡电流，推着盘子转。红点让你看清楚圈数。|The two fields change one after the other, stir up whirling currents in the aluminium disc and push it round. Follow the red mark.', chain: 2, xray: true, cam: [0.9, 3.5, 2.9], at: [0, 2.2, -0.4] },
      { c: '轴上的蜗杆带动齿轮，把转动变成一格一格的数字。旁边的磁铁帮忙刹车。|A worm on the shaft drives gears that turn the spinning into digits. The magnet at the side acts as a brake.', chain: 2, xray: true, cam: [-1.3, 3.0, 3.4], at: [0, 2.5, -0.4] },
      { c: '打开越多电器，铝盘转得越快，数字跳得越快，电费也越高。|The more you switch on, the faster the disc and digits go, and the higher the bill.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * (0.1 + S.v * 0.12); },
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { wall: -1.05, paint: '#ecd9bd', ground: '#c9b79a' });
      var m = K.group([0, 2.45, -0.5]);
      K.box(1.85, 2.2, 0.2, M.wood('#8a6238'), [0, 0, -0.44], { p: m, r: 0.03 });
      K.box(1.6, 1.95, 0.3, M.gloss('#23262c'), [0, 0, -0.22], { p: m, r: 0.08, shell: true });
      K.box(1.46, 1.55, 0.72, M.glass('#d5ecf7', 0.16), [0, 0.14, 0.2], { p: m, r: 0.1, shell: true });
      K.torus(0.05, 0.02, M.brass(), [0.6, -0.75, 0.0], { p: m });
      noEdges(plate(K, 1.26, 1.3, 0.03, M.matte('#f7f5ee'), [0, 0.14, 0.42], { p: m, r: 0.05, holes: [[0, 0.33, 0.98, 0.25], [0, -0.17, 0.92, 0.12]], shell: true, bevel: 0.005 }));
      K.text('kWh', 0.28, 0.13, [0, 0.69, 0.442], { p: m, color: '#30343c' }); K.text('230 V  50 Hz', 0.5, 0.08, [0, -0.33, 0.442], { p: m, color: '#5a6270' });
      var kwh = 4382.4;
      K.screen(0.98, 0.25, function (g, W, HH) {
        g.fillStyle = '#15171b'; g.fillRect(0, 0, W, HH);
        var cw = W / 6; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + HH * 0.72 + 'px system-ui';
        for (var i = 0; i < 6; i++) {
          var p = Math.pow(10, 4 - i), val = kwh / p, d = Math.floor(val) % 10, f = i === 5 ? val - Math.floor(val) : 0;
          g.fillStyle = i === 5 ? '#c8372d' : '#0a0b0d'; g.fillRect(i * cw + 4, 4, cw - 8, HH - 8); g.save(); g.beginPath(); g.rect(i * cw + 4, 4, cw - 8, HH - 8); g.clip(); g.fillStyle = '#fff';
          g.fillText(d, i * cw + cw / 2, HH / 2 + 4 - f * HH); g.fillText((d + 1) % 10, i * cw + cw / 2, HH * 1.5 + 4 - f * HH); g.restore();
        }
      }, [0, 0.47, 0.4], { p: m });
      /* disc with a red mark, spindle and worm */
      var disc = K.group([0, -0.03, 0.02], { p: m });
      K.cyl(0.56, 0.56, 0.03, M.metal('#dfe3e8'), null, { p: disc, seg: 60 }); K.box(0.12, 0.034, 0.05, M.gloss('#e0342e'), [0, 0, 0.54], { p: disc, r: 0 }); K.box(0.05, 0.034, 0.3, M.gloss('#e0342e'), [0, 0, 0.4], { p: disc, r: 0 });
      for (var i = 0; i < 12; i++) { var a = i / 12 * PI * 2; if (i) K.box(0.012, 0.034, 0.06, M.black(), [Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52], { p: disc, r: 0, ry: a }); }
      K.cyl(0.025, 0.025, 1.0, M.steel(), [0, 0.2, 0], { p: disc }); K.coil([0, 0.42, 0], 0.035, 0.16, 5, 0.012, M.brass(), { p: disc });
      var g1 = K.gear(0.17, 20, 0.04, M.brass(), [0.0, 0.42, 0.2], { p: m }), g2 = K.gear(0.13, 16, 0.04, M.brass(), [0.27, 0.42, 0.2], { p: m });
      /* voltage coil above, current coil below (at the back), brake magnet at the side */
      var cv = M.copper({ own: true }), cc = M.brass({ own: true }), core = M.iron();
      K.box(0.62, 0.12, 0.2, core, [-0.3, 0.72, -0.12], { p: m }); [-0.55, -0.3, -0.05].forEach(function (x) { K.box(0.11, 0.6, 0.2, core, [x, 0.42, -0.12], { p: m }); });
      K.coil([-0.3, 0.42, -0.12], 0.15, 0.36, 16, 0.014, cv, { p: m });
      K.box(0.56, 0.12, 0.2, core, [-0.28, -0.62, 0.0], { p: m }); [-0.5, -0.06].forEach(function (x) { K.box(0.12, 0.42, 0.2, core, [x, -0.38, 0.0], { p: m }); K.coil([x, -0.34, 0.0], 0.15, 0.24, 4, 0.034, cc, { p: m }); });
      var mg = K.group([0.62, -0.03, 0.05], { p: m }); K.box(0.12, 0.5, 0.2, M.plastic('#d83b3b'), [0.05, 0, 0], { p: mg }); K.box(0.26, 0.12, 0.2, M.plastic('#d83b3b'), [-0.07, 0.17, 0], { p: mg }); K.box(0.26, 0.12, 0.2, M.plastic('#2f6fe0'), [-0.07, -0.17, 0], { p: mg });
      /* wires */
      var any = function (s) { return s.on && s.v > 0; };
      var win = [[-1.62, 4.1, -0.98], [-1.6, 2.2, -0.98], [-1.45, 1.35, -0.95], [-0.9, 1.18, -0.9], [-0.5, 1.22, -0.75], [-0.48, 1.45, -0.65]];
      var wo = [[0.45, 1.45, -0.65], [0.46, 1.22, -0.78], [0.9, 1.12, -0.95], [1.55, 1.05, -0.97], [1.72, 0.7, -0.95], [1.55, 0.12, -0.85], [1.2, 0.05, -0.62]];
      K.tube(win, 0.05, M.rubber('#3a3f47'), { seg: 100 }); K.tube(wo, 0.05, M.rubber('#3a3f47'), { seg: 80 });
      K.flow(win, { sharp: false, when: any }); K.flow(wo, { sharp: false, when: any });
      inflow(K, [[-0.5, -0.95, 0], [-0.5, -0.3, 0.17], [-0.06, -0.3, 0.17], [0.4, -0.8, 0.1], [0.45, -0.95, 0]], { p: m, when: any, n: 13 });
      K.field([-0.3, 2.42, -0.5], 0.45, { when: function (s) { return s.xray && any(s) && s.step < 3; }, n: 4, tall: 1.2 });
      /* the home's appliances */
      K.box(3.5, 0.1, 0.85, M.wood('#b98b56'), [0, 0.1, -0.3]); [-1.6, 1.6].forEach(function (x) { K.box(0.1, 0.1, 0.8, M.wood('#8c623b'), [x, 0.03, -0.3]); });
      var lamp = bulb(K, [-1.35, 0.72, -0.25], 0.5, { rz: PI }); K.cyl(0.13, 0.17, 0.24, M.black(), [-1.35, 0.27, -0.25]);
      var fr = K.group([-0.55, 0.15, -0.3]); K.box(0.5, 0.86, 0.45, M.steel(), [0, 0.44, 0], { p: fr, r: 0.04 }); K.box(0.51, 0.015, 0.46, M.black(), [0, 0.58, 0], { p: fr, r: 0 }); [0.68, 0.44].forEach(function (y) { K.box(0.03, 0.16, 0.04, M.black(), [-0.18, y, 0.24], { p: fr }); });
      var ac = K.group([0.4, 0.15, -0.3]); K.box(0.82, 0.32, 0.32, M.white(), [0, 0.7, 0], { p: ac, r: 0.07 }); K.box(0.72, 0.035, 0.1, M.black(), [0, 0.555, 0.09], { p: ac, r: 0 }); K.box(0.08, 0.55, 0.08, M.metal(), [0, 0.28, -0.1], { p: ac }); K.box(0.4, 0.04, 0.3, M.metal(), [0, 0.02, -0.08], { p: ac });
      var ket = miniKettle(K, [1.32, 0.15, -0.25], 0.95);
      var leds = [[-0.4, 0.98, -0.06], [0.7, 0.9, -0.13], [1.32, 0.21, 0.0]].map(function (p) { return K.led(p, '#27d17c', 0.03); });
      K.wind([0.4, 0.68, -0.15], [0, -0.5, 1], function (s) { return s.on && s.v >= 3 ? 0.7 * s.k : 0; }, { n: 18, spread: 0.3, len: 0.9, fan: 0.2 });
      K.steam([1.02, 0.6, -0.25], function (s) { return s.on && s.v >= 4 ? 0.8 : 0; }, { n: 20, h: 0.7, r: 0.08, size: 0.22 });
      var ang = 0.2;
      K.on(function () {
        var w = [0, 0.35, 1.0, 3.2, 7.5][S.v] * S.k;
        ang += S.dt * w; disc.rotation.y = ang; g1.rotation.z = ang * 0.35; g2.rotation.z = -ang * 0.44; kwh += S.dt * w * 0.035;
        cv.emissive.set('#ff7a18'); cv.emissiveIntensity = S.k * 0.35; cc.emissive.set('#ff7a18'); cc.emissiveIntensity = S.k * S.v * 0.16;
        lamp.set(S.on && S.v >= 1 ? S.k : 0); leds.forEach(function (l, i) { l.set(S.on && S.v >= i + 2); });
      });
      K.label('电压线圈|Voltage coil', [-0.75, 3.25, -0.3], { xray: true, to: 2 });
      K.label('电流线圈|Current coil', [-0.6, 1.72, -0.2], { xray: true, to: 2 });
      K.label('铝盘|Aluminium disc', [0.35, 2.2, 0.2], { xray: true });
      K.label('刹车磁铁|Brake magnet', [0.85, 2.05, -0.2], { xray: true, from: 3 });
      K.label('齿轮|Gears', [0.4, 3.2, -0.2], { xray: true, from: 3 });
    }
  });

  /* ================= 15. inverter ================= */
  H.item({
    id: 'inverter', room: 'power', e: '🔄', n: '逆变器|Inverter',
    what: '把电池或太阳能板的直流电，变成家里电器用的交流电。|It turns DC from a battery or solar panels into the AC that home appliances use.',
    how: '直流电只朝一个方向流，交流电每秒来回变向 50 次。逆变器用四个电子开关排成 H 形：先开对角的一对，电流从左到右；再开另一对，电流从右到左。它们每秒开关上万次，再经线圈和电容磨平，就得到平滑的正弦波。|DC flows one way only; AC reverses, back and forth 50 times a second. The inverter arranges four electronic switches in an H. One diagonal pair sends current left to right, the other pair right to left. Switching thousands of times a second and smoothing with a coil and capacitor gives a neat sine wave.',
    nums: [['输出|Output', '230 V，50 Hz|230 V, 50 Hz'], ['家用太阳能|Home solar', '约 3–10 kW|about 3–10 kW'], ['效率|Efficiency', '约 90–98%|about 90–98%'], ['开关速度|Switching', '每秒上万次|over 10,000 times a second']],
    year: 1925, place: ['美国斯克内克塔迪|Schenectady, New York, USA', 42.81, -73.94],
    hist: '1925 年，大卫·普林斯（David Prince）在斯克内克塔迪发表文章《逆变器》，较早使用了这个名称，那时用的是真空管。|In 1925 David Prince of Schenectady published an article called “The Inverter”, an early use of the name. In those days it used vacuum tubes.',
    facts: ['“变频冷气”和“变频洗衣机”里也有逆变器，用来改变马达速度，比较省电。|“Inverter” air-conditioners and washing machines contain one too, to vary the motor speed and save power.', '电动车用逆变器把电池的直流电变成马达需要的交流电。|Electric cars use an inverter to turn battery DC into AC for the motor.'],
    safety: '太阳能逆变器的直流线在白天一直有电，可高达几百伏，关掉开关也不要碰。它要装在通风处，由合格人员安装。|On a solar inverter the DC cables stay live all day, at up to hundreds of volts, even when it is switched off. Do not touch them. It needs good airflow and a qualified installer.',
    quiz: [
      ['逆变器把什么变成什么？|What does an inverter change?', ['直流变交流|DC into AC', '水变电|Water into electricity', '热变冷|Hot into cold'], 0, '电池是直流，家用电器多用交流。|Batteries give DC; most home appliances use AC.'],
      ['马来西亚的交流电每秒来回几次？|How many cycles a second is Malaysia’s AC?', ['1 次|1', '1000 次|1000', '50 次|50'], 2, '就是 50 赫兹 (Hz)。|That is 50 hertz (Hz).'],
      ['四个开关怎样让电流变向？|How do the four switches reverse the current?', ['同时全开|All open at once', '两对对角轮流打开|Diagonal pairs take turns', '永远关着|Always off'], 1, '每一对让电流走相反方向。|Each pair sends the current the opposite way.']
    ],
    wiki: ['Power inverter', '逆变器'], media: 'solar inverter wall',
    ctrl: { n: '输出波形|Output wave', min: 0, max: 3, step: 1, val: 3, names: ['关机|Off', '方波|Square wave', '修正波|Modified wave', '纯正弦波|Pure sine wave'] },
    out: function (v) { return [['输入|Input', '直流 DC|DC'], ['输出|Output', v ? '230 V 交流|230 V AC' : '0 V'], ['风扇|Fan', ['停|stopped', '会嗡嗡响|buzzes', '有点响|slight hum', '安静顺畅|quiet and smooth'][v]]]; },
    chain: ['直流电|DC', '四个开关|Four switches', '磨平|Smoothing', '交流电|AC'],
    view: { cam: [1.6, 2.5, 6.5], at: [0, 1.8, -0.2] },
    steps: [
      { c: '左边的电池只能给直流电，电流永远朝一个方向走。|The battery on the left gives only DC: current that always goes the same way.', chain: 0 },
      { c: '第一对对角开关亮起，电流从左到右穿过中间。|The first diagonal pair of switches lights up and current crosses the middle from left to right.', chain: 1, xray: true, cam: [0.5, 2.5, 4.4], at: [0, 2.15, -0.4] },
      { c: '接着换另一对，电流反过来从右到左。一来一回，就是交流电。（这里放慢了很多。）|Then the other pair takes over and current goes right to left. Back and forth: that is AC. (Shown much slower than real.)', chain: 1, xray: true, cam: [-0.5, 2.6, 4.4], at: [0, 2.15, -0.4] },
      { c: '线圈和电容像减震器，把一级一级的波形磨成平滑的正弦波。|The coil and capacitors act like shock absorbers and smooth the steps into a sine wave.', chain: 2, xray: true, cam: [1.4, 2.0, 4.2], at: [0.1, 1.75, -0.4] },
      { c: '风扇得到和墙上插座一样的 230 伏交流电，转起来了。换成方波，看看屏幕的波形。|The fan gets 230 V AC just like from a wall socket, and spins. Try the square wave and watch the screen.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * [0, 1, 0.6, 0.3][S.v]; },
    build: function (K, S) {
      var M = K.m;
      K.room('room', { wall: -1.05, paint: '#dfe8ef' });
      var b = K.group([0, 2.35, -0.52]), ph = 0;
      K.box(2.1, 2.05, 0.74, M.gloss('#eff1f3'), null, { p: b, r: 0.12, shell: true });
      K.box(2.12, 0.34, 0.76, M.plastic('#f08a24'), [0, -0.86, 0], { p: b, r: 0.1, shell: true });
      for (var i = 0; i < 11; i++) { K.box(0.1, 0.16, 0.6, M.metal('#9aa2ad'), [-0.8 + i * 0.16, 1.07, -0.02], { p: b, r: 0.01 }); }
      function wave(p) { p = H.frac(p); if (S.v === 1) return p < 0.5 ? 1 : -1; if (S.v === 2) return p < 0.08 || (p > 0.42 && p < 0.58) || p > 0.92 ? 0 : p < 0.5 ? 1 : -1; return S.v === 3 ? Math.sin(p * PI * 2) : 0; }
      var scr = K.screen(1.3, 0.72, function (g, W, HH) {
        g.fillStyle = '#0a1d2c'; g.fillRect(0, 0, W, HH); g.strokeStyle = 'rgba(120,190,230,.25)'; g.lineWidth = 2;
        for (var i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * W / 8, 0); g.lineTo(i * W / 8, HH); g.stroke(); } g.beginPath(); g.moveTo(0, HH / 2); g.lineTo(W, HH / 2); g.stroke();
        g.font = '700 34px system-ui'; g.fillStyle = '#ffc83d'; g.fillText('DC', 14, 40); g.fillStyle = '#5fe3ff'; g.fillText(S.on && S.v ? 'AC 230 V' : 'AC 0 V', 340, 40);
        if (!S.on) return;
        g.lineWidth = 6; g.strokeStyle = '#ffc83d'; g.beginPath(); g.moveTo(0, 74); g.lineTo(W, 74); g.stroke();
        g.strokeStyle = '#5fe3ff'; g.lineWidth = 9; g.beginPath(); for (var x = 0; x <= W; x += 4) { var y = HH / 2 + 20 - wave(x / W * 2 - 2 + ph) * 80; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
      }, [0, 0.42, 0.376], { p: b, shell: true });
      K.cyl(0.1, 0.1, 0.04, M.chrome(), [0.7, -0.25, 0.38], { p: b, rx: PI / 2, shell: true }); var led = K.led([-0.7, -0.25, 0.39], '#27d17c', 0.04, { p: b });
      /* inside: H bridge */
      K.box(1.9, 1.85, 0.04, M.plastic('#0f7a45'), [0, 0, -0.25], { p: b, r: 0 });
      var sw = [[-0.5, 0.62], [-0.5, 0.0], [0.5, 0.62], [0.5, 0.0]].map(function (q) {
        var g = K.group([q[0], q[1], -0.08], { p: b }), mt = M.glow('#ffb020', 0); mt.color.set('#20242b');
        K.box(0.3, 0.3, 0.12, mt, null, { p: g }); K.box(0.3, 0.12, 0.04, M.metal('#cfd4da'), [0, 0.19, -0.04], { p: g }); [-0.08, 0, 0.08].forEach(function (x) { K.box(0.03, 0.14, 0.03, M.metal('#cfd4da'), [x, -0.21, 0], { p: g, r: 0 }); });
        return mt;
      });
      var red = M.rubber('#c0392b'), blu = M.rubber('#30343c'), cop = M.copper();
      K.tube([[-0.85, -0.8, -0.1], [-0.85, 0.88, -0.1], [0.5, 0.88, -0.1]], 0.03, red, { p: b, sharp: true }); K.tube([[-0.7, -0.8, -0.1], [-0.7, -0.27, -0.1], [0.5, -0.27, -0.1]], 0.03, blu, { p: b, sharp: true });
      K.tube([[-0.5, 0.31, -0.06], [0.5, 0.31, -0.06]], 0.035, cop, { p: b, sharp: true });
      K.arrow([-0.3, 0.31, 0.12], [0.3, 0.31, 0.12], '#1fb6ff', 0.035, { p: b }); var ar = b.children[b.children.length - 1]; K.onlyXray(ar);
      /* smoothing coil and capacitors */
      var tor = K.torus(0.2, 0.08, M.matte('#e5c84a'), [0.45, -0.6, 0.0], { p: b }), cw = M.copper({ own: true }); for (i = 0; i < 14; i++) { var a = i / 14 * PI * 2; K.torus(0.095, 0.02, cw, [0.45 + Math.cos(a) * 0.2, -0.6 + Math.sin(a) * 0.2, 0], { p: b, rx: PI / 2, ry: 0 }).rotation.set(PI / 2, a, 0); }
      [-0.42, -0.14].forEach(function (x) { K.cyl(0.12, 0.12, 0.34, M.gloss('#2b56b8'), [x, -0.6, 0.0], { p: b }); K.cyl(0.1, 0.1, 0.012, M.metal(), [x, -0.425, 0.0], { p: b }); });
      var live = function (s) { return s.on && s.v > 0; }, val = 0, pos = function (s) { return live(s) && val > 0.12; }, neg = function (s) { return live(s) && val < -0.12; };
      inflow(K, [[-0.85, -0.8, 0], [-0.85, 0.88, 0], [-0.5, 0.88, 0], [-0.5, 0.31, 0], [0.5, 0.31, 0], [0.5, -0.27, 0], [-0.7, -0.27, 0], [-0.7, -0.8, 0]], { p: b, when: pos, n: 24, speed: 1.9, size: 0.19 });
      inflow(K, [[-0.85, -0.8, 0], [-0.85, 0.88, 0], [0.5, 0.88, 0], [0.5, 0.31, 0], [-0.5, 0.31, 0], [-0.5, -0.27, 0], [-0.7, -0.27, 0], [-0.7, -0.8, 0]], { p: b, when: neg, n: 24, speed: 1.9, size: 0.19, color: '#33b8ff' });
      /* battery */
      var bt = K.group([-1.05, 0, 0.1]);
      K.box(1.15, 0.78, 0.7, M.plastic('#2d323b'), [0, 0.42, 0], { p: bt }); K.box(1.17, 0.12, 0.72, M.plastic('#c9372c'), [0, 0.78, 0], { p: bt }); K.text('12 V  DC', 0.8, 0.22, [0, 0.42, 0.352], { p: bt, color: '#fff' });
      [-0.36, 0.36].forEach(function (x) { K.cyl(0.08, 0.09, 0.14, M.metal('#b9bec6'), [x, 0.9, 0], { p: bt }); K.text(x < 0 ? '+' : '−', 0.2, 0.2, [x, 0.66, 0.353], { p: bt, color: '#fff' }); });
      var wp = [[-1.41, 0.95, 0.1], [-1.45, 1.2, 0.05], [-1.1, 1.22, -0.2], [-0.85, 1.3, -0.45], [-0.85, 1.45, -0.5]], wn = [[-0.7, 1.45, -0.5], [-0.68, 1.25, -0.4], [-0.66, 1.1, -0.1], [-0.69, 0.95, 0.1]];
      K.tube(wp, 0.04, red); K.tube(wn, 0.04, blu); K.flow(wp, { sharp: false, when: live, n: 7 }); K.flow(wn, { sharp: false, when: live, n: 5 });
      /* AC out to the fan: beads swing to and fro */
      var wa = [[0.5, 1.4, -0.5], [0.5, 1.15, -0.55], [0.35, 0.6, -0.6], [0.5, 0.12, -0.45], [0.85, 0.08, -0.25], [1.05, 0.12, -0.1]]; K.tube(wa, 0.04, M.rubber('#e8eaee')); var cvv = K.curve(wa), sh = 0;
      var acp = K.particles(9, '#33b8ff', 0.18, function (i, v) { if (!live(S)) return false; cvv.getPointAt(H.clamp((i + 0.5) / 9 + sh * 0.045, 0, 1), v); }, { tex: 'spark' }); acp.material.depthTest = false; acp.renderOrder = 8;
      var fan = miniFan(K, [1.05, 0, 0.1], 1.5), fa = 0;
      K.wind([1.05, 0.8, 0.45], [-0.1, 0, 1], function (s) { return live(s) ? s.k * 0.7 : 0; }, { n: 22, spread: 0.35, len: 1.3 });
      K.on(function () {
        ph += S.dt * 0.42; val = live(S) ? wave(ph) : 0; if (S.step === 1) val = Math.abs(val); sh += (val - sh) * Math.min(1, S.dt * 8);
        var A = pos(S) ? 1.3 : 0, B = neg(S) ? 1.3 : 0;
        [A, B, B, A].forEach(function (k, i) { sw[i].emissiveIntensity = k; sw[i].emissive.set(k === A && A ? '#ffb020' : '#33b8ff'); });
        ar.rotation.z = 0; ar.scale.x = val >= 0 ? 1 : -1; if (Math.abs(val) < 0.12) ar.visible = false; else ar.visible = S.xray;
        cw.emissive.set('#ff7a18'); cw.emissiveIntensity = Math.abs(val) * 0.6; led.set(live(S));
        fa += S.dt * (live(S) ? 13 * S.k : 0); fan.blades.rotation.z = -fa; fan.rotation.z = S.v === 1 && S.on ? Math.sin(S.t * 60) * 0.01 : 0;
      });
      K.label('电子开关|Electronic switch', [-0.75, 3.35, -0.3], { xray: true });
      K.label('滤波线圈|Smoothing coil', [0.9, 1.6, -0.2], { xray: true });
      K.label('电容|Capacitors', [-0.28, 1.45, -0.2], { xray: true, from: 3 });
      K.label('直流 DC|DC in', [-1.4, 1.35, 0.2], { to: 0 }); K.label('交流 AC|AC out', [0.7, 0.35, -0.2], { from: 4 });
    }
  });

  /* ================= 16. solar panel ================= */
  H.item({
    id: 'solar-panel', room: 'outdoor', e: '☀️', n: '太阳能板|Solar panel', bg: '#cfe6f8',
    what: '装在屋顶上，把阳光直接变成电，不冒烟也没有声音。|On the roof it turns sunlight straight into electricity, with no smoke and no noise.',
    how: '每块板由许多薄薄的硅片组成。硅片有两层：上层容易给出电子，下层缺少电子，中间有一道“单向坡”。阳光的光子撞进来，把电子敲松，这道坡把电子推向上层。接上电线，电子就绕外面一圈回来，这就是电流。|Each panel has many thin silicon cells. A cell has two layers: the top one has spare electrons, the bottom one is short of them, and between them is a one-way “slope”. Photons of sunlight knock electrons loose and the slope pushes them to the top. Connect a wire and they travel round outside to get back. That is the current.',
    nums: [['一块板|One panel', '约 400–600 W|about 400–600 W'], ['效率|Efficiency', '约 20–23%|about 20–23%'], ['大马每天强日照|Strong sun in Malaysia', '约 4–5 小时|about 4–5 hours a day'], ['寿命|Life', '约 25–30 年|about 25–30 years']],
    year: 1954, place: ['美国新泽西州默里山|Murray Hill, New Jersey, USA', 40.68, -74.40],
    hist: '1954 年，蔡平（Chapin）、富勒（Fuller）和皮尔森（Pearson）展示了第一块实用的硅太阳能电池，效率约 6%。|In 1954 Chapin, Fuller and Pearson showed the first practical silicon solar cell. It turned about 6% of sunlight into electricity.',
    facts: ['太阳能板靠的是光，不是热。太热时反而会少发一点电。|Solar panels use light, not heat. When very hot they actually make a little less.', '马来西亚常下雨，雨水会顺便把板子洗干净。|Malaysia’s frequent rain also washes the panels clean.'],
    safety: '只要有光，太阳能板就一直有电，无法“关掉”。不要爬上屋顶碰它或它的电线，清洗和维修交给专业人员。|A panel is live whenever there is light; it cannot be switched off. Never climb up to touch it or its cables. Leave cleaning and repairs to professionals.',
    quiz: [
      ['太阳能板把什么变成电？|What does a solar panel turn into electricity?', ['光|Light', '风|Wind', '雨水|Rain'], 0, '光子把硅里的电子敲松。|Photons knock electrons loose in silicon.'],
      ['晚上太阳能板会发电吗？|Does it make power at night?', ['会，比白天多|Yes, more than by day', '会，一样多|Yes, the same', '几乎不会|Almost none'], 2, '没有阳光就没有光子，要靠电池或电网。|No sunlight, no photons, so you need a battery or the grid.'],
      ['电子为什么会绕外面的电线走？|Why do electrons go round the outside wire?', ['它们喜欢电线|They like wires', '里面的“单向坡”不让它们直接回去|The one-way slope stops them going straight back', '风吹的|The wind blows them'], 1, '只好走外面，顺便点亮灯。|They must go outside, lighting the lamp on the way.']
    ],
    wiki: ['Solar panel', '太阳能电池板'], media: 'rooftop solar panel house',
    ctrl: { n: '阳光|Sunlight', min: 0, max: 3, step: 1, val: 3, names: ['夜晚|Night', '阴天|Overcast', '多云|Some cloud', '大太阳|Full sun'] },
    out: function (v) { return [['一块板发电|One panel makes', ['0 W', '约 60 W|about 60 W', '约 250 W|about 250 W', '约 450 W|about 450 W'][v]], ['家里用电来自|Home runs on', ['电网|the grid', '大多靠电网|mostly the grid', '太阳＋电网|sun + grid', '太阳|the sun'][v]]]; },
    chain: ['阳光|Sunlight', '松开的电子|Loose electrons', '直流电|DC', '家里用电|Home power'],
    view: { cam: [2.5, 3.6, 7.0], at: [0, 1.95, 0] },
    steps: [
      { c: '阳光带着能量来到屋顶。黄色小点是一颗颗“光子”。|Sunlight carries energy to the roof. The yellow dots are packets of light called photons.', chain: 0, cam: [2.4, 3.6, 7.6], at: [0.1, 2.1, 0] },
      { c: '把一小片电池放大看：光子穿过玻璃，撞进硅里，把电子（蓝点）敲松。|Zoom into a slice of one cell: photons pass through the glass, hit the silicon and knock electrons (blue dots) loose.', chain: 1, xray: true, cam: [0.9, 2.7, 6.0], at: [0.05, 1.75, 2.0] },
      { c: '两层硅之间的“单向坡”把电子推到上层，它们回不去，只好从外面的电线绕一圈，点亮小灯。|A one-way slope between the layers pushes electrons to the top. They cannot go back, so they travel round the outside wire and light the lamp.', chain: 1, xray: true, cam: [0.2, 2.3, 5.4], at: [0.15, 1.75, 2.0] },
      { c: '许多小片串在一起，电就够用了。直流电沿着电线下来，墙上的逆变器把它变成交流电。|Many cells joined together give enough power. DC runs down the cable and the inverter on the wall turns it into AC.', chain: 2, cam: [3.4, 2.6, 5.6], at: [0.4, 1.5, 0.4] },
      { c: '屋里的灯亮了，全靠太阳！换成阴天或夜晚，看看发电变少。|The lights in the house are on, thanks to the sun! Try cloudy or night and watch the power fall.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * S.v * 0.08; },
    build: function (K, S) {
      var M = K.m, L = [0, 0.18, 0.55, 1];
      K.room('outdoor', { house: false, ground: '#93c572' });
      var skyM = new T.MeshBasicMaterial({ color: '#9fd0f5', toneMapped: false }), sky = new T.Mesh(new T.PlaneGeometry(60, 40), skyM); sky.position.set(0, 8, -9); K.root.add(sky);
      var cols = ['#17233f', '#aab6c2', '#a9cfe9', '#86c5f4'].map(function (c) { return new T.Color(c); });
      var sunM = new T.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false }), sun = K.mesh(new T.SphereGeometry(0.42, 24, 18), sunM, [-1.55, 4.15, -2.6], { cast: false }), sg = K.glow([-1.55, 4.15, -2.4], '#ffe08a', 2.6);
      var cm = M.matte('#ffffff', { own: true }); cm.transparent = true; var clouds = [];
      for (var c = 0; c < 3; c++) { var cg = K.group(); [[0, 0, 0.3], [0.32, -0.04, 0.24], [-0.32, -0.05, 0.22], [0.12, 0.14, 0.24]].forEach(function (q) { K.ball(q[2], cm, [q[0], q[1], 0], { p: cg, cast: false }); }); clouds.push(cg); }
      for (var i = 0; i < 9; i++) K.ball(0.28 + H.rnd(i) * 0.2, M.matte('#5f9e55'), [-2.4 + i * 0.6, 0.15, -2.2 - H.rnd(i + 2) * 0.6]);
      /* house: side profile pushed along x */
      K.extrude([[-1.05, 0], [-1.05, 1.52], [1.2, 3.02], [1.2, 0]], 2.9, M.matte('#f6ead6'), [0, 0, 0], { ry: PI / 2, bevel: 0.01, shell: true });
      K.box(0.62, 1.12, 0.06, M.wood('#7a4b2a'), [-0.95, 0.56, 1.07], { shell: true }); K.ball(0.035, M.brass(), [-0.74, 0.56, 1.12], { shell: true });
      var wm = M.glow('#ffd98a', 0); wm.color.set('#7f97ab');
      K.box(0.95, 0.66, 0.04, wm, [0.12, 0.84, 1.07], { shell: true, r: 0 }); [[0.12, 1.2, 1.1, 0.07], [0.12, 0.48, 1.1, 0.07], [0.12, 0.84, 0.05, 0.7], [-0.4, 0.84, 0.07, 0.75], [0.64, 0.84, 0.07, 0.75]].forEach(function (q) { K.box(q[2], q[3], 0.08, M.white(), [q[0], q[1], 1.09], { shell: true }); });
      var wg = K.glow([0.12, 0.84, 1.25], '#ffcf70', 1.5);
      /* roof with tiles */
      var roof = K.group([0, 2.36, 0.06], { rx: -0.983 });
      K.box(3.3, 3.2, 0.1, M.matte('#b5523a'), [0, 0, 0], { p: roof, shell: true });
      for (i = 0; i < 12; i++) K.cyl(0.075, 0.075, 3.2, M.matte('#c4634a'), [-1.54 + i * 0.28, 0, 0.06], { p: roof, seg: 12, shell: true });
      /* the panel */
      var pn = K.group([0, 0.08, 0.26], { p: roof });
      [-0.8, 0.8].forEach(function (y) { K.box(2.5, 0.06, 0.1, M.metal(), [0, y, -0.09], { p: pn, shell: true }); });
      K.box(2.62, 2.42, 0.08, M.metal('#dfe4ea'), null, { p: pn, r: 0.02, shell: true }); K.box(2.5, 2.3, 0.03, M.gloss('#0b1530'), [0, 0, 0.035], { p: pn, r: 0, shell: true });
      var cell = M.gloss('#1d3f8f'); var silver = M.metal('#c9d2dd');
      for (var x = 0; x < 6; x++) for (var y = 0; y < 5; y++) { K.box(0.385, 0.43, 0.012, cell, [-1.025 + x * 0.41, -0.91 + y * 0.455, 0.055], { p: pn, r: 0, shell: true, cast: false }); }
      for (x = 0; x < 6; x++) [-0.09, 0.09].forEach(function (d) { K.box(0.012, 2.25, 0.004, silver, [-1.025 + x * 0.41 + d, 0, 0.064], { p: pn, r: 0, shell: true, cast: false }); });
      K.box(2.5, 2.3, 0.01, M.glass('#bfe0ff', 0.12), [0, 0, 0.075], { p: pn, r: 0, shell: true });
      /* photons from the sun */
      var A = new T.Vector3(-1.5, 4.05, -2.3), P = new T.Vector3();
      K.particles(70, '#ffd21f', 0.17, function (i, v) {
        if (S.xray || i > 70 * L[S.v]) return false;
        P.set((H.rnd(i) - 0.5) * 2.4, (H.rnd(i + 3) - 0.5) * 2.2, 0.08); var u = H.frac(S.t * 0.45 + H.rnd(i + 7)); pn.localToWorld(P); v.lerpVectors(A, P, u); v.x += Math.sin(i) * 0.15 * (1 - u);
      }, { tex: 'spark' });
      /* cable, inverter, wiring to the house */
      var on = function (s) { return s.on && s.v > 0; }, out = function (s) { return on(s) && !s.xray; };
      var cb = [[1.1, 1.72, 1.3], [1.25, 1.42, 1.32], [1.2, 1.35, 1.18], [1.12, 1.25, 1.14]]; K.tube(cb, 0.03, M.rubber(), { shell: true }); K.flow(cb, { sharp: false, when: out, n: 6, size: 0.2 });
      var inv = K.group([1.08, 0.92, 1.12]); K.box(0.46, 0.62, 0.16, M.white(), null, { p: inv, shell: true }); K.box(0.47, 0.12, 0.17, M.plastic('#f08a24'), [0, -0.24, 0], { p: inv, shell: true });
      K.screen(0.34, 0.2, function (g, W, HH) { g.fillStyle = '#0a1d2c'; g.fillRect(0, 0, W, HH); g.fillStyle = '#5fe3a0'; g.font = '800 170px system-ui'; g.textAlign = 'center'; g.fillText((S.on ? [0, 60, 250, 450][S.v] : 0) + 'W', W / 2, 215); }, [0, 0.12, 0.085], { p: inv, shell: true });
      var cb2 = [[1.08, 0.6, 1.14], [1.05, 0.34, 1.13], [0.5, 0.3, 1.12], [0.12, 0.46, 1.12]]; K.tube(cb2, 0.025, M.rubber('#e6e8ea'), { shell: true }); K.flow(cb2, { sharp: false, when: out, n: 7, color: '#33b8ff' });
      /* magnified slice of a cell */
      var z = K.group([-0.1, 1.55, 2.1], { ry: 0.12 }); K.onlyXray(z);
      var zg = [[0.62, 0.16, M.glass('#bfe3ff', 0.42)], [0.39, 0.26, M.gloss('#3b7ae0', { transparent: true, opacity: 0.85 })], [0.02, 0.44, M.gloss('#7a3f9e', { transparent: true, opacity: 0.8 })], [-0.25, 0.09, M.steel()]];
      zg.forEach(function (q) { K.box(1.9, q[1], 0.95, q[2], [0, q[0], 0], { p: z, r: 0.015 }); });
      var jm = new T.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0.8, toneMapped: false }); K.box(1.92, 0.03, 0.97, jm, [0, 0.25, 0], { p: z, r: 0, cast: false });
      for (i = 0; i < 5; i++) K.box(0.05, 0.03, 0.95, silver, [-0.76 + i * 0.38, 0.535, 0], { p: z, r: 0 });
      K.text('+', 0.3, 0.3, [-0.8, 0.0, 0.485], { p: z, color: '#ffd9ff' }); K.text('−', 0.3, 0.3, [-0.8, 0.39, 0.485], { p: z, color: '#ffffff' });
      var zw = [[0.95, 0.5, 0.2], [1.3, 0.56, 0.25], [1.42, 0.35, 0.3], [1.42, -0.2, 0.3], [1.36, -0.5, 0.3], [0.95, -0.56, 0.3], [0.62, -0.5, 0.25], [0.6, -0.28, 0.2]];
      K.tube(zw, 0.028, M.rubber('#2f5fc4'), { p: z, seg: 80 }); var zb = bulb(K, [1.42, 0.38, 0.32], 0.42, { p: z, rz: PI }); K.cyl(0.09, 0.09, 0.14, M.black(), [1.42, 0.04, 0.32], { p: z });
      var ef = K.flow(zw, { p: z, sharp: false, when: on, color: '#2f8bff', n: 15, speed: 0.9, size: 0.19 });
      var ph1 = K.particles(34, '#ffd21f', 0.2, function (i, v) { if (!S.xray || i > 34 * L[S.v]) return false; var u = H.frac(S.t * 0.6 + H.rnd(i)); var tx = (H.rnd(i + 2) - 0.5) * 1.7; v.set(tx - (1 - u) * 0.55, H.lerp(2.0, 0.12 + H.rnd(i + 5) * 0.2, u), (H.rnd(i + 4) - 0.5) * 0.8 + 0.1); }, { p: z, tex: 'spark' });
      var el = K.particles(40, '#1f7bff', 0.17, function (i, v) { if (!S.xray || !on(S) || i > 40 * L[S.v]) return false; var u = H.frac(S.t * 0.35 + H.rnd(i)); var x0 = (H.rnd(i + 2) - 0.5) * 1.7, zz = 0.25 + H.rnd(i + 6) * 0.22; if (u < 0.5) v.set(x0 + Math.sin(S.t * 6 + i) * 0.02, H.lerp(0.05, 0.42, H.ease(u * 2)), zz); else v.set(H.lerp(x0, 0.95, (u - 0.5) * 2), 0.44, zz); }, { p: z, tex: 'spark' });
      [ph1, el].forEach(function (p) { p.material.depthTest = false; p.renderOrder = 9; });
      K.on(function () {
        skyM.color.lerp(cols[S.v], Math.min(1, S.dt * 4)); K.dim = [0.95, 0.4, 0.12, 0][S.v];
        sunM.color.set(S.v ? '#ffe27a' : '#dfe6f2'); sg.material.opacity = [0.15, 0.1, 0.6, 1][S.v]; sun.scale.setScalar(S.v ? 1 : 0.7);
        var cv = [0, 1, 0.55, 0][S.v]; clouds.forEach(function (g, i) { g.visible = cv > 0.1 && !(S.v === 2 && i === 2); var q = S.v === 1 ? 1.5 : 1; g.scale.setScalar(q); g.position.set(-1.4 + i * 1.5 + Math.sin(S.t * 0.12 + i) * 0.4 + (S.v === 2 ? 0.8 : 0), 4.0 - (i % 2) * 0.25, -2.0 + i * 0.1); }); cm.color.set(S.v === 1 ? '#c3cad2' : '#ffffff');
        var k = S.on ? (S.v ? [0, 0.5, 0.8, 1][S.v] : 0.75) * S.k : 0; wm.emissiveIntensity = k * 0.9; wg.material.opacity = S.xray ? 0 : k * 0.55;
        zb.set(on(S) ? L[S.v] * S.k : 0);
      });
      K.label('玻璃|Glass', [-1.25, 2.2, 2.4], { xray: true });
      K.label('硅的上层（−）|Top silicon (−)', [-0.95, 1.93, 2.75], { xray: true });
      K.label('硅的下层（＋）|Bottom silicon (+)', [-0.95, 1.45, 2.75], { xray: true });
      K.label('逆变器|Inverter', [1.15, 0.45, 1.3], { from: 3 });
      K.label('太阳能板|Solar panel', [0.2, 2.65, 0.5], { to: 0 });
    }
  });

  /* ================= 17. auto gate ================= */
  H.item({
    id: 'auto-gate', room: 'outdoor', e: '🚪', n: '电动大门马达|Autogate motor',
    what: '按一下遥控器，沉重的大门就自己滑开，不必冒雨下车。|Press the remote and the heavy gate slides open by itself, with no getting out in the rain.',
    how: '遥控器发出无线电密码，马达箱里的天线收到并核对。对了，控制板就让马达转动。蜗杆和齿轮把很快的转动变成又慢又有力的转动，再由小齿轮推着门上的齿条，把门移开。红外线“电眼”看到有人挡住，就马上停下并退回。|The remote sends a radio code that the antenna in the motor box receives and checks. If it is right, the board starts the motor. A worm and gear turn fast spinning into slow, strong turning, and a pinion pushes the toothed rack on the gate. An infrared “photo eye” stops and reverses the gate if someone is in the way.',
    nums: [['大门重量|Gate weight', '约 300–800 公斤|about 300–800 kg'], ['开门时间|Opening time', '约 15–20 秒|about 15–20 s'], ['遥控频率|Remote frequency', '常见 330 或 433 MHz|often 330 or 433 MHz'], ['马达电压|Motor voltage', '常见 24 V 直流|often 24 V DC']],
    year: 1954, place: ['美国科珀斯克里斯蒂|Corpus Christi, Texas, USA', 27.80, -97.40],
    hist: '1954 年，霍顿（Horton）和休伊特（Hewitt）看到大风让旋转门很难用，想出了自动滑动门，几年后开始装设。电动大门用的是同样的想法。|In 1954 Horton and Hewitt saw how high winds made swing doors hard to use, and thought of the automatic sliding door, installed a few years later. Autogates use the same idea.',
    facts: ['两千年前，亚历山大的希罗就描述过用热空气和水打开的庙门。|Two thousand years ago Hero of Alexandria described temple doors opened by hot air and water.', '停电时，可以用钥匙松开齿轮，用手推开大门；很多马达也有后备电池。|In a power cut you can release the gear with a key and push the gate by hand. Many motors also have a backup battery.'],
    safety: '大门移动时不要穿过、攀爬或把手伸进栏杆，会被夹伤。每月测试一次电眼。遥控器不是玩具。|Never run through, climb on or reach through a moving gate; it can crush. Test the photo eye once a month. The remote is not a toy.',
    quiz: [
      ['小齿轮推动门上的什么？|What does the pinion push on the gate?', ['绳子|A rope', '齿条|A toothed rack', '磁铁|A magnet'], 1, '转动变成直线移动。|Turning becomes straight-line movement.'],
      ['为什么要用蜗杆和齿轮？|Why use a worm and gear?', ['变慢但更有力|Slower but stronger', '变得更轻|To be lighter', '为了好听|To sound nice'], 0, '这样小马达也能推几百公斤的门。|So a small motor can move hundreds of kilos.'],
      ['电眼被挡住时会怎样？|What happens when the photo eye is blocked?', ['门关得更快|The gate closes faster', '灯变绿|A light turns green', '门停下并退回|The gate stops and goes back'], 2, '这是防止夹到人的安全功能。|This safety feature stops people being trapped.']
    ],
    wiki: ['Automatic gate', '自動門'], media: 'sliding gate motor rack pinion',
    ctrl: { n: '按遥控器|Remote', min: 0, max: 2, step: 1, val: 1, names: ['关门|Close', '开门，再自动关|Open, then close', '有人挡住|Someone in the way'] },
    out: function (v) { return [['大门|Gate', ['关着|closed', '打开后自动关上|opens, then closes', '停下并退回|stops and goes back'][v]], ['电眼|Photo eye', v === 2 ? '看到有人！|someone there!' : '前面没人|all clear']]; },
    chain: ['遥控信号|Radio signal', '马达|Motor', '齿轮加力|Gears add force', '大门滑动|Gate slides'],
    view: { cam: [1.7, 2.7, 6.5], at: [0, 1.25, 0] },
    steps: [
      { c: '车子回到家门口，大门关着。右边的箱子就是马达。|The car arrives home and the gate is closed. The box on the right is the motor.', chain: 0 },
      { c: '按下遥控器，无线电波飞到箱子的天线。密码正确，控制板给马达通电。|Press the remote and radio waves fly to the antenna on the box. The code is right, so the board powers the motor.', chain: 0, cam: [1.1, 2.5, 6.2], at: [0.1, 1.3, -0.2] },
      { c: '马达很快地转，蜗杆推动大齿轮慢慢地转，力气变得很大。|The motor spins fast. Its worm turns the big gear slowly, but with great force.', chain: 2, xray: true, cam: [1.7, 1.6, 3.3], at: [0.85, 0.65, 0.3] },
      { c: '后面的小齿轮咬住门底的齿条，转一圈，门就向旁边走一段。|The pinion behind grips the rack on the gate. Each turn moves the gate a little further along.', chain: 3, xray: true, cam: [-0.4, 1.9, 3.5], at: [0.5, 0.65, 0.1] },
      { c: '大门打开，车子可以进来了。红色的电眼光线看着门口，有人经过就不会夹到。|The gate is open and the car can come in. The red photo-eye beam watches the gap so nobody gets trapped.', chain: 3 }
    ],
    sound: 'motor', loud: function (S) { return S.gate ? 0.6 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { house: false, ground: '#9cc47a' });
      K.box(3.0, 0.05, 9, M.matte('#b9b4aa'), [-0.72, 0.0, 0], { r: 0, cast: false });
      var skyM = new T.MeshBasicMaterial({ color: '#cfe6f8', toneMapped: false }); var sky = new T.Mesh(new T.PlaneGeometry(60, 30), skyM); sky.position.set(0, 10, -10); K.root.add(sky);
      for (var i = 0; i < 10; i++) K.ball(0.5 + H.rnd(i) * 0.4, M.matte(i % 2 ? '#6aa35c' : '#7eb36b'), [-5.4 + i * 1.2, 0.4, -7]);
      /* pillars, wall and track */
      [[-1.92, 2.05], [0.42, 2.05]].forEach(function (q) { K.box(0.36, q[1], 0.36, M.matte('#e9dcc6'), [q[0], q[1] / 2, -0.3]); K.box(0.48, 0.12, 0.48, M.matte('#b5523a'), [q[0], q[1] + 0.05, -0.3]); K.ball(0.13, M.glow('#fff1c4', 0.5), [q[0], q[1] + 0.22, -0.3]); });
      K.box(4, 1.5, 0.2, M.matte('#efe4d2'), [2.6, 0.75, -0.36]); K.box(4, 0.08, 0.3, M.matte('#b5523a'), [2.6, 1.53, -0.36]); K.box(2, 1.5, 0.2, M.matte('#efe4d2'), [-3.1, 0.75, -0.36]);
      K.box(8, 0.04, 0.08, M.metal('#8b929c'), [1.2, 0.04, 0], { r: 0 });
      /* gate */
      var g = K.group([0, 0, 0]), dark = M.metal('#3a4048'), gold = M.brass();
      K.box(2.5, 0.12, 0.1, dark, [-0.7, 0.2, 0], { p: g }); K.box(2.5, 0.1, 0.1, dark, [-0.7, 1.72, 0], { p: g }); K.box(2.5, 0.06, 0.08, dark, [-0.7, 1.4, 0], { p: g }); [-1.95, 0.55].forEach(function (x) { K.box(0.1, 1.6, 0.1, dark, [x, 0.96, 0], { p: g }); });
      for (i = 0; i < 13; i++) { K.cyl(0.03, 0.03, 1.5, dark, [-1.78 + i * 0.18, 0.96, 0], { p: g, seg: 10 }); K.ball(0.05, gold, [-1.78 + i * 0.18, 1.8, 0], { p: g }); }
      [-1.6, 0.2].forEach(function (x) { K.cyl(0.09, 0.09, 0.07, M.steel(), [x, 0.11, 0], { p: g, rx: PI / 2 }); });
      K.box(2.9, 0.07, 0.07, M.steel(), [-0.55, 0.47, 0.09], { p: g, r: 0 }); for (i = 0; i < 44; i++) K.box(0.034, 0.05, 0.07, M.steel(), [-1.98 + i * 0.0665, 0.415, 0.09], { p: g, r: 0, cast: false });
      /* motor box */
      var b = K.group([0.98, 0, 0.42]);
      K.box(1.0, 0.12, 0.72, M.matte('#c4bfb5'), [0, 0.06, 0.02], { p: b }); K.box(0.86, 0.95, 0.52, M.plastic('#e8eaed'), [0, 0.6, 0.02], { p: b, r: 0.1, shell: true }); K.box(0.9, 0.16, 0.56, M.plastic('#4a5563'), [0, 1.08, 0.02], { p: b, r: 0.07, shell: true });
      K.box(0.3, 0.12, 0.02, M.plastic('#4a5563'), [0, 0.3, 0.285], { p: b, shell: true }); K.cyl(0.04, 0.04, 0.03, M.chrome(), [0.3, 0.86, 0.285], { p: b, rx: PI / 2, shell: true });
      var ant = K.rod([0.3, 1.15, -0.1], [0.3, 1.75, -0.1], 0.014, M.black(), { p: b }), flash = M.glow('#ff9d1f', 0.1); K.cyl(0.09, 0.09, 0.14, flash, [-0.24, 1.24, 0], { p: b });
      var mot = K.motor([-0.2, 0.43, 0.1], { p: b, r: 0.155, len: 0.3, axis: 'x' });
      K.coil([0.17, 0.43, 0.1], 0.05, 0.32, 7, 0.024, M.steel(), { p: b, axis: 'x' }); K.rod([-0.05, 0.43, 0.1], [0.36, 0.43, 0.1], 0.03, M.steel(), { p: b }); var worm = b.children[b.children.length - 2];
      var wh = K.gear(0.2, 24, 0.09, M.brass(), [0.17, 0.68, 0.1], { p: b }); K.rod([0.17, 0.68, 0.18], [0.17, 0.68, -0.05], 0.03, M.steel(), { p: b });
      /* pinion (joined to the big gear by a second small stage) */
      var pin = K.gear(0.2, 14, 0.08, M.steel(), [0.17, 0.215, -0.33], { p: b }); pin.position.y = 0.6; pin.scale.setScalar(0.72);
      K.rod([0.17, 0.6, -0.35], [0.17, 0.66, 0.05], 0.028, M.steel(), { p: b });
      K.pcb(0.5, 0.26, [-0.12, 0.88, 0.05], { p: b, rx: PI / 2 }); K.box(0.26, 0.2, 0.2, M.gloss('#2f8f5b'), [-0.28, 0.2, 0.08], { p: b });
      var moving = function () { return S.gate; };
      inflow(K, [[0.3, 0.2, 0.22], [0.1, 0.85, 0.2], [-0.12, 0.88, 0.2], [-0.2, 0.6, 0.24], [-0.2, 0.43, 0.24]], { p: b, n: 9, when: function () { return !!S.gate; } });
      K.waves([1.28, 1.75, 0.32], { color: '#3f8fe0', r0: 0.08, r1: 0.5, n: 3, when: function (s) { return s.on && s.step === 1; } });
      /* photo eyes */
      [[-1.68, 1], [0.18, -1]].forEach(function (q) { K.box(0.1, 0.22, 0.12, M.black(), [q[0], 0.62, -0.32]); }); var bmM = new T.MeshBasicMaterial({ color: '#ff3020', transparent: true, opacity: 0.7, toneMapped: false }); var be = K.rod([-1.63, 0.62, -0.32], [0.13, 0.62, -0.32], 0.012, bmM, { cast: false }); var be2 = K.rod([-1.63, 0.62, -0.32], [-1.1, 0.62, -0.32], 0.012, bmM, { cast: false });
      /* car */
      var car = K.group([-0.75, 0, -2.6]), body = M.gloss('#2f7fc1');
      K.box(1.3, 0.42, 1.9, body, [0, 0.42, 0], { p: car, r: 0.13 }); K.box(1.06, 0.4, 1.0, body, [0, 0.78, -0.15], { p: car, r: 0.14 }); K.box(0.94, 0.27, 0.04, M.gloss('#1b2430'), [0, 0.79, 0.34], { p: car });
      [-0.55, 0.55].forEach(function (x) { [-0.6, 0.6].forEach(function (z) { K.cyl(0.2, 0.2, 0.16, M.rubber(), [x, 0.2, z], { p: car, rz: PI / 2 }); }); }); var hl = M.glow('#fff4c8', 0.7); [-0.46, 0.46].forEach(function (x) { K.ball(0.1, hl, [x, 0.48, 0.93], { p: car, s: [1.2, 0.8, 0.5] }); }); K.box(0.4, 0.12, 0.03, M.white(), [0, 0.32, 0.96], { p: car }); K.box(0.6, 0.09, 0.03, M.black(), [0, 0.46, 0.955], { p: car });
      K.waves([-0.6, 1.25, -1.9], { color: '#3f8fe0', r0: 0.15, r1: 1.3, n: 5, move: [1.7, 0.4, 2.2], speed: 0.8, when: function (s) { return s.on && s.step === 1; } });
      var guy = person(K, [-1.0, 0.03, -0.32], 0.82, '#e0603f', { ry: 0.4 });
      var pos = 0, t = 0, ss = -1, vv = -1, back = 0, ang = 0, cz = -2.6;
      K.on(function () {
        if (S.step !== ss || S.v !== vv) { ss = S.step; if (vv !== S.v && S.v === 2) pos = Math.max(pos, 0.95); vv = S.v; t = 0; back = 0; if (S.step === 4 && S.v === 1) { pos = Math.max(pos, 0.6); } }
        t += S.dt; var goal = 0;
        if (S.on && S.v === 1) { var c = t % 13; goal = c < 7.5 ? 1 : 0; }
        if (S.on && S.v === 2) { back = Math.max(0, back - S.dt); if (pos < 0.52) back = 5; goal = back > 0 || t < 0.8 ? 1 : 0; }
        var sp = S.step === 2 || S.step === 3 ? 0.2 : 0.33, d = H.clamp(goal - pos, -S.dt * sp, S.dt * sp); pos += d; S.gate = S.on && Math.abs(goal - pos) > 0.003 && (S.dt === 0 ? S.gate : Math.abs(d) > 1e-6) ? 1 : 0;
        g.position.x = pos * 2.0; var dx = d * 2.0;
        ang += dx; pin.rotation.z = ang / 0.138; wh.rotation.z = pin.rotation.z; worm.rotation.x = ang * 60; mot.run(ang * 60, S.gate);
        flash.emissiveIntensity = S.gate && Math.sin(S.t * 9) > 0 ? 1.6 : 0.1;
        var blk = S.v === 2; guy.g.visible = blk; be.visible = !blk; be2.visible = blk; bmM.opacity = S.on ? 0.75 : 0.25;
        guy.arms[1].rotation.x = -2.6 + Math.sin(S.t * 6) * 0.3;
        var w = S.v === 1 && pos > 0.9 && t % 13 < 7 ? -1.75 : -2.6; cz += (w - cz) * Math.min(1, S.dt * 1.2); car.position.z = cz;
      });
      K.label('马达箱|Motor box', [1.15, 0.12, 0.8], { to: 1 });
      K.label('天线|Antenna', [1.35, 2.0, 0.3], { from: 1, to: 1 });
      K.label('马达|Motor', [0.5, 0.3, 0.7], { xray: true });
      K.label('蜗杆和大齿轮|Worm and gear', [1.35, 1.05, 0.6], { xray: true });
      K.label('齿条|Rack', [0.1, 0.42, 0.15], { from: 3, to: 3 });
      K.label('电眼|Photo eye', [-1.45, 0.4, -0.3], { from: 4 });
    }
  });

  /* ================= 18. water pump ================= */
  H.item({
    id: 'water-pump', room: 'outdoor', e: '💧', n: '水泵|Water pump',
    what: '把水从低处推到高处的水箱，或让水龙头的水更强。|It pushes water up to a tank on the roof, or gives your taps more pressure.',
    how: '马达带着叶轮高速旋转。水从中间进来，被弯弯的叶片甩向外边，就像雨伞转动时甩出水珠。外面的蜗壳越来越宽，把快速的水流变成压力，把水推上水管。中间少了水，下面的水又被吸上来补充。|The motor spins an impeller fast. Water enters at the centre and curved blades fling it outwards, like drops off a spinning umbrella. The snail-shaped casing widens, turning that speed into pressure that drives water up the pipe. The centre is left with less water, so more is drawn in from below.',
    nums: [['家用功率|Home power', '约 0.25–1 kW|about 0.25–1 kW'], ['转速|Speed', '约 2,800 转/分|about 2,800 rpm'], ['每分钟送水|Flow', '约 20–60 升|about 20–60 L a minute'], ['可推高|Lifts to', '约 15–40 米|about 15–40 m']],
    year: 1851, place: ['英国伦敦|London, UK', 51.50, -0.17],
    hist: '1851 年，约翰·阿波尔德（John Appold）在伦敦万国博览会展示弯叶片离心泵，比直叶片的有力得多。|In 1851 John Appold showed a centrifugal pump with curved blades at the Great Exhibition in London. It worked far better than straight blades.',
    facts: ['你的心脏也是一个泵，每天大约送出 7,000 升血。|Your heart is a pump too, moving about 7,000 litres of blood a day.', '这种泵开始前里面要先装满水，因为叶轮甩不动空气。|This kind of pump must be full of water before it starts, because the impeller cannot fling air well.'],
    safety: '水和电在一起很危险：水泵要接在有 RCCB 保护的线路上，不要用湿手碰插头。不要让它没水空转，会烧坏。|Water and electricity are a dangerous mix: the pump needs an RCCB-protected circuit, and never touch the plug with wet hands. Do not let it run dry or it will burn out.',
    quiz: [
      ['水从叶轮的哪里进来？|Where does water enter the impeller?', ['中间|The centre', '外圈|The rim', '马达里|The motor'], 0, '从中间进，被甩向外圈。|In at the centre, flung to the rim.'],
      ['是什么把水甩出去？|What flings the water outwards?', ['磁铁|A magnet', '热气|Hot air', '旋转的弯叶片|Spinning curved blades'], 2, '和转动的雨伞甩水是同样道理。|Same as a spinning umbrella.'],
      ['为什么水泵不能空转？|Why must a pump not run dry?', ['会太安静|It is too quiet', '没有水冷却和润滑会损坏|Without water to cool it, it is damaged', '会变重|It gets heavier'], 1, '轴封会过热烧坏。|The shaft seal overheats.']
    ],
    wiki: ['Centrifugal pump', '离心泵'], media: 'domestic centrifugal water pump',
    ctrl: { n: '转速|Pump speed', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '慢|Slow', '中|Medium', '快|Fast'] },
    out: function (v) { return [['转速|Speed', ['0', '约 1,400 转/分|about 1,400 rpm', '约 2,100 转/分|about 2,100 rpm', '约 2,800 转/分|about 2,800 rpm'][v]], ['送水|Flow', ['0', '约 15 升/分|about 15 L/min', '约 30 升/分|about 30 L/min', '约 45 升/分|about 45 L/min'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor turns', '叶轮甩水|Impeller flings water', '水压|Water pressure'],
    view: { cam: [1.5, 2.7, 6.9], at: [0, 1.85, 0] },
    steps: [
      { c: '左下的水箱水位低，屋顶的水箱在高处。水泵要把水送上去。|The lower tank is down on the left and the roof tank is high up. The pump has to lift the water.', chain: 0 },
      { c: '电流进入后面的马达，铜线圈产生旋转的磁场，轴开始飞快地转。|Current enters the motor at the back. Copper coils make a rotating magnetic field and the shaft spins fast.', chain: 1, xray: true, cam: [2.1, 1.9, 3.3], at: [0.2, 0.85, 0] },
      { c: '轴带动叶轮。水从中间进来，被弯叶片甩向外圈。|The shaft turns the impeller. Water comes in at the centre and the curved blades fling it to the rim.', chain: 2, xray: true, cam: [-2.0, 1.35, 3.1], at: [-0.15, 0.85, 0.2] },
      { c: '蜗壳把快速的水收集起来，变成压力，从上方的出口冲上水管。|The snail-shaped casing collects the fast water and turns speed into pressure, driving it up the outlet pipe.', chain: 3, xray: true, cam: [-0.9, 1.7, 4.6], at: [0.05, 1.3, 0.2] },
      { c: '水一路升到屋顶水箱，打开水龙头就有水用了。转得越快，水越多。|Water climbs to the roof tank, ready for your taps. The faster it spins, the more water.', chain: 3 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { wall: -1.5, paint: '#eadbc6', ground: '#b9b8a6' });
      K.box(1.7, 0.18, 1.5, M.matte('#c9c5bb'), [0.1, 0.09, 0]);
      var TH = -0.7, g = K.group([-0.05, 0.86, 0.1], { ry: TH }), paint = M.gloss('#2a6fb5'), dark = M.gloss('#1f4f86');
      /* motor (local -z) */
      K.cyl(0.4, 0.4, 0.92, paint, [0, 0, -0.78], { p: g, rx: PI / 2, shell: true });
      for (var i = 0; i < 16; i++) { var a = i / 16 * PI * 2 + 0.2; if (Math.sin(a) > 0.85) continue; K.box(0.025, 0.09, 0.8, paint, [Math.cos(a) * 0.43, Math.sin(a) * 0.43, -0.78], { p: g, r: 0, rz: a - PI / 2, shell: true }); }
      K.lathe([[0.001, 0.2], [0.3, 0.19], [0.42, 0.1], [0.44, 0]], M.black(), [0, 0, -1.22], { p: g, rx: -PI / 2, shell: true });
      K.box(0.42, 0.2, 0.4, dark, [0, 0.5, -0.75], { p: g, shell: true });
      [-0.24, 0.24].forEach(function (x) { K.box(0.13, 0.36, 0.55, dark, [x, -0.5, -0.75], { p: g }); }); K.box(0.7, 0.07, 0.6, dark, [0, -0.66, -0.75], { p: g });
      var mot = K.motor([0, 0, -0.78], { p: g, r: 0.36, len: 0.72, shaft: 0.35 });
      /* snail casing */
      var sp = []; for (i = 0; i <= 40; i++) { a = i / 40 * PI * 2; sp.push([Math.cos(a) * (0.72 - 0.2 * i / 40), -Math.sin(a) * (0.72 - 0.2 * i / 40)]); }
      K.extrude(sp, 0.42, paint, [0, 0, 0], { p: g, shell: true, bevel: 0.07 });
      K.cyl(0.4, 0.4, 0.1, dark, [0, 0, 0.24], { p: g, rx: PI / 2, shell: true }); for (i = 0; i < 6; i++) { a = i / 6 * PI * 2; K.cyl(0.04, 0.04, 0.04, M.steel(), [Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.3], { p: g, rx: PI / 2, seg: 6, shell: true }); }
      K.cyl(0.17, 0.17, 0.62, paint, [0.55, 0.35, 0], { p: g, shell: true }); K.cyl(0.24, 0.24, 0.08, dark, [0.55, 0.68, 0], { p: g, shell: true });
      /* impeller */
      var im = K.group([0, 0, 0.02], { p: g }), br = M.brass();
      K.cyl(0.46, 0.46, 0.03, br, [0, 0, -0.12], { p: im, rx: PI / 2 }); K.cyl(0.09, 0.09, 0.16, br, [0, 0, -0.05], { p: im, rx: PI / 2 });
      for (i = 0; i < 6; i++) { var pts = [], q; for (q = 0; q <= 8; q++) { var u = q / 8, r = 0.13 + u * 0.32, an = i / 6 * PI * 2 + u * 1.15; pts.push([Math.cos(an) * r, Math.sin(an) * r]); } for (q = 8; q >= 0; q--) { u = q / 8; r = 0.13 + u * 0.32; an = i / 6 * PI * 2 + u * 1.15 + 0.09 / (r * 2.4 + 0.2); pts.push([Math.cos(an) * r, Math.sin(an) * r]); } K.extrude(pts, 0.17, br, [0, 0, -0.02], { p: im, bevel: 0.004 }); }
      /* pipes: clear plastic, so the water shows */
      var pvc = M.glass('#dfe9ee', 0.5);
      var pin = [[0, 0, 0.28], [0, 0, 0.6], [-0.05, 0.02, 0.85], [-0.2, -0.06, 1.05], [-0.28, -0.3, 1.1], [-0.28, -0.62, 1.1]];
      K.tube(pin, 0.13, pvc, { p: g, seg: 60, sides: 16 }); K.torus(0.15, 0.04, M.plastic('#8d97a3'), [0, 0, 0.36], { p: g });
      var pou = [[0.55, 0.7, 0], [0.55, 1.6, 0], [0.55, 2.5, 0], [0.6, 2.72, -0.06], [0.76, 2.8, -0.16], [0.95, 2.76, -0.26], [1.0, 2.6, -0.3]];
      K.tube(pou, 0.12, pvc, { p: g, seg: 90, sides: 16 }); [1.3, 2.2].forEach(function (y) { K.torus(0.14, 0.03, M.plastic('#8d97a3'), [0.55, y, 0], { p: g, rx: PI / 2 }); });
      /* water in the pipes */
      var cI = K.curve(pin), cO = K.curve(pou), pi = 0;
      function stream(n, cv, dir) { var p = K.particles(n, '#2f9be8', 0.17, function (i, v) { if (!S.on || !S.v) return false; var u = H.frac(i / n + pi * dir / cv.getLength()); cv.getPointAt(u, v); v.x += Math.sin(i * 7) * 0.055; v.z += Math.cos(i * 5) * 0.055; }, { p: g, tex: 'drop' }); return p; }
      stream(60, cI, -1); stream(110, cO, 1);
      var sw = K.particles(150, '#3aa6f2', 0.12, function (i, v) { if (!S.xray || !S.on || !S.v) return false; var u = H.frac(pi * 0.45 + H.rnd(i)), a = H.rnd(i + 2) * 6.28 - pi * 1.7 - u * 2.4, r = 0.1 + u * 0.5; v.set(Math.cos(a) * r, Math.sin(a) * r, 0.08 + (H.rnd(i + 5) - 0.5) * 0.14); }, { p: g, tex: 'drop' }); sw.renderOrder = 7;
      /* lower tank */
      var st = K.group([-1.05, 0, 0.82]); K.box(1.0, 0.72, 0.9, M.glass('#cfe8f5', 0.22), [0, 0.38, 0], { p: st, r: 0.03 }); var sw1 = K.box(0.94, 0.5, 0.84, M.water(0.55), [0, 0.28, 0], { p: st, r: 0.01 }); [0.02, 0.74].forEach(function (y) { [[0, 0.45, 1.02, 0.04], [0, -0.45, 1.02, 0.04], [0.5, 0, 0.04, 0.94], [-0.5, 0, 0.04, 0.94]].forEach(function (q) { K.box(q[2], 0.04, q[3], M.steel(), [q[0], y, q[1]], { p: st, r: 0 }); }); });
      /* roof tank on a flat roof */
      K.box(1.7, 2.45, 0.9, M.matte('#f4e8d5'), [1.25, 1.22, -0.95]); K.box(1.9, 0.12, 1.35, M.matte('#b5523a'), [1.2, 2.5, -0.75]);
      K.box(0.55, 0.7, 0.04, M.glass('#7fb6dc', 0.6), [1.25, 1.55, -0.49]); [[1.25, 1.92, 0.65, 0.06], [1.25, 1.18, 0.65, 0.06], [0.95, 1.55, 0.06, 0.75], [1.55, 1.55, 0.06, 0.75]].forEach(function (q) { K.box(q[2], q[3], 0.08, M.white(), [q[0], q[1], -0.49]); });
      K.cyl(0.52, 0.52, 0.88, M.glass('#d3ecf8', 0.25), [1.0, 3.02, -0.62], { open: true }); K.torus(0.52, 0.035, M.steel(), [1.0, 2.58, -0.62], { rx: PI / 2 }); K.torus(0.52, 0.025, M.steel(), [1.0, 3.46, -0.62], { rx: PI / 2 });
      var wt = K.liquid([1.0, 2.58, -0.62], 0.49, 0.8, '#59b7f0'), lv = 0.25;
      /* outlet end, in world space */
      g.updateMatrixWorld(true); var E = g.localToWorld(new T.Vector3(1.0, 2.6, -0.3));
      K.particles(40, '#3aa6f2', 0.16, function (i, v) { if (!S.on || !S.v || i > 14 * S.v) return false; var u = H.frac(S.t * 1.8 + H.rnd(i)); v.set(E.x + (H.rnd(i + 2) - 0.5) * 0.16, H.lerp(E.y, 2.6 + lv, u), E.z + (H.rnd(i + 4) - 0.5) * 0.16); }, { tex: 'drop' });
      K.mains([-1.45, 1.75, -1.44], [[-1.45, 1.1, -1.2], [-1.0, 0.75, -1.1], [-0.2, 1.0, -0.95], [0.25, 1.42, -0.7], [0.45, 1.44, -0.52]], { when: function (s) { return s.on && s.v > 0; } });
      inflow(K, [[0, 0.55, -0.75], [0, 0.4, -0.95], [0.25, 0.1, -0.9], [0, -0.28, -0.8], [-0.25, 0.1, -0.7], [0, 0.4, -0.65]], { p: g, when: function (s) { return s.v > 0; }, n: 12 });
      var ang = 0;
      K.on(function () {
        var sp = S.k * S.v; ang -= S.dt * sp * 3.4; pi += S.dt * sp * 0.5; im.rotation.z = ang; mot.run(ang, S.v ? S.k : 0);
        lv += S.dt * (sp * 0.035 - 0.012); if (lv > 0.78) lv = 0.25; if (lv < 0.08) lv = 0.08; wt.set(lv, 0.012 * sp, S.t); var q = 1.15 - (lv - 0.08) * 0.55; sw1.scale.y = q; sw1.position.y = 0.03 + 0.25 * q;
        g.position.x = -0.05 + (sp ? Math.sin(S.t * 70) * 0.0025 : 0);
      });
      K.label('屋顶水箱|Roof tank', [1.0, 3.62, -0.5]);
      K.label('下面的水箱|Lower tank', [-1.05, 0.05, 1.3], { to: 0 });
      K.label('马达|Motor', [0.7, 1.45, -0.5], { to: 1 });
      K.label('叶轮|Impeller', [-0.5, 0.3, 0.6], { xray: true, from: 2, to: 3 });
      K.label('蜗壳|Snail casing', [-0.55, 1.5, 0.3], { xray: true, from: 2, to: 3 });
    }
  });

  /* ================= 19. drill ================= */
  H.item({
    id: 'drill', room: 'outdoor', e: '🛠️', n: '电钻|Electric drill',
    what: '会旋转的钻头在木头、墙或金属上打洞，也能拧螺丝。|A spinning bit makes holes in wood, walls or metal, and can drive screws.',
    how: '扣下扳机，电池的电流进入马达，马达每分钟转上万圈，但力气小。行星齿轮把速度降下来，力气就变大。夹头紧紧抓住钻头一起转，钻头尖端切下木屑，螺旋形的槽像滑梯一样把木屑送出洞外。|Squeeze the trigger and battery current enters the motor, which spins at tens of thousands of rpm but weakly. Planetary gears slow it down and make it strong. The chuck grips the bit, its tip cuts the wood, and the spiral groove carries chips out of the hole like a slide.',
    nums: [['电池|Battery', '常见 12 或 18 V|often 12 or 18 V'], ['钻头转速|Bit speed', '0–约 1,500 转/分|0–about 1,500 rpm'], ['马达转速|Motor speed', '约 15,000–20,000 转/分|about 15,000–20,000 rpm'], ['扭力|Torque', '约 30–60 N·m|about 30–60 N·m']],
    year: 1889, place: ['澳大利亚墨尔本|Melbourne, Australia', -37.81, 144.96],
    hist: '1889 年，亚瑟·阿诺特（Arthur Arnot）和威廉·布雷恩（William Brain）在墨尔本取得电钻专利，用来钻岩石。它又大又重，不是手持的。|In 1889 Arthur Arnot and William Brain in Melbourne patented an electric drill for boring rock. It was big and heavy, not hand-held.',
    facts: ['几万年前，人们就用手搓木棒来钻孔和取火。|People have drilled holes and made fire by twirling sticks for tens of thousands of years.', '太空人在月球上也用电钻取过岩土样本。|Astronauts have used a battery drill to take samples on the Moon.'],
    safety: '只有大人可以用，要戴护目镜，绑好长发，不戴宽松手套。钻墙前先确认后面没有电线和水管。换钻头时先拆下电池。|Adults only. Wear eye protection, tie back long hair and avoid loose gloves. Check for hidden wires and pipes before drilling a wall, and take the battery off before changing bits.',
    quiz: [
      ['齿轮在电钻里做什么？|What do the gears do in a drill?', ['降低速度，增大力气|Lower the speed, raise the force', '发出光|Make light', '给电池充电|Charge the battery'], 0, '马达转得快但力气小，要靠齿轮。|The motor is fast but weak, so gears help.'],
      ['钻头的螺旋槽有什么用？|What is the spiral groove for?', ['好看|Looks', '让钻头变轻|Makes it lighter', '把木屑带出洞|Carries chips out of the hole'], 2, '不然木屑会塞住洞。|Otherwise chips would clog the hole.'],
      ['什么夹住钻头？|What holds the bit?', ['扳机|The trigger', '夹头|The chuck', '电池|The battery'], 1, '夹头有三个爪，越转越紧。|The chuck has three jaws that tighten on the bit.']
    ],
    wiki: ['Drill', '电钻'], media: 'cordless drill',
    ctrl: { n: '扳机|Trigger', min: 0, max: 3, step: 1, val: 2, names: ['放开|Released', '轻按|Light', '按一半|Half', '按到底|Full'] },
    out: function (v) { return [['钻头转速|Bit speed', '约 ' + [0, 300, 800, 1500][v] + ' 转/分|about ' + [0, 300, 800, 1500][v] + ' rpm'], ['打洞|Drilling', ['停|stopped', '慢，适合开头|slow, good to start', '稳定|steady', '很快|fast'][v]]]; },
    chain: ['电池|Battery', '马达转动|Motor spins', '齿轮加力|Gears add force', '钻头切木头|Bit cuts wood'],
    view: { cam: [1.6, 3.1, 6.3], at: [0.15, 1.75, 0] },
    steps: [
      { c: '电池在手柄底部。手指扣下扳机，电流就能往上走。|The battery is at the bottom of the handle. Squeeze the trigger and current can travel up.', chain: 0 },
      { c: '电流从电池经过扳机开关，进入后面的马达。按得越深，电流越多。|Current runs from the battery through the trigger switch into the motor at the back. Squeeze harder and more flows.', chain: 1, xray: true, cam: [0.2, 2.2, 4.7], at: [-0.5, 1.6, 0] },
      { c: '马达转得飞快，中间的行星齿轮把它变慢、变有力。|The motor spins very fast, and the planetary gears in the middle make it slower and stronger.', chain: 2, xray: true, cam: [1.2, 3.3, 2.8], at: [-0.3, 2.45, 0] },
      { c: '夹头抓紧钻头一起转。尖端切开木头，螺旋槽把木屑送出来。|The chuck holds the bit and spins it. The tip cuts the wood and the spiral groove carries the chips out.', chain: 3, xray: true, cam: [1.7, 3.2, 3.2], at: [0.85, 2.35, 0] },
      { c: '一个圆圆的洞打好了！扳机按得越深，转得越快，木屑也越多。|A neat round hole! The harder you squeeze, the faster it turns and the more chips fly.', chain: 3 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m;
      K.room('desk', { wall: -2.4, paint: '#e8e6dc', top: '#a87445' });
      /* pegboard with tools */
      K.box(3.6, 1.9, 0.08, M.wood('#d9b98a'), [0, 3.0, -2.34]);
      K.rod([-1.3, 2.5, -2.25], [-1.3, 3.5, -2.25], 0.05, M.steel()); K.box(0.3, 0.16, 0.1, M.steel(), [-1.3, 3.55, -2.24]); K.rod([1.2, 2.4, -2.25], [1.2, 3.0, -2.25], 0.08, M.gloss('#d8432f')); K.rod([1.2, 3.0, -2.25], [1.2, 3.6, -2.25], 0.03, M.steel());
      var d = K.group([-0.42, 0, 0]), Y = 2.45, tl = M.plastic('#1f8f86'), bk = M.rubber('#2a2e35');
      /* housing around the x axis */
      var ax = K.group([0, Y, 0], { p: d, rz: -PI / 2 });
      K.lathe([[0.001, -0.98], [0.26, -0.97], [0.38, -0.88], [0.42, -0.7], [0.42, -0.1], [0.4, 0.15], [0.34, 0.3]], tl, null, { p: ax, shell: true });
      for (var i = 0; i < 5; i++) [-1, 1].forEach(function (s) { K.box(0.03, 0.22, 0.02, M.black(), [-0.8 + i * 0.08, Y, s * 0.405], { p: d, r: 0, shell: true }); });
      K.cyl(0.355, 0.355, 0.24, bk, [0.4, Y, 0], { p: d, rz: PI / 2, shell: true }); for (i = 0; i < 16; i++) { var a = i / 16 * PI * 2; K.box(0.2, 0.03, 0.03, bk, [0.4, Y + Math.cos(a) * 0.36, Math.sin(a) * 0.36], { p: d, r: 0, shell: true }); }
      /* handle, trigger, foot, battery */
      K.extrude([[-0.72, 2.2], [-0.12, 2.2], [-0.16, 1.7], [-0.24, 1.2], [-0.2, 0.78], [-0.72, 0.78], [-0.66, 1.3]], 0.4, tl, null, { p: d, shell: true, bevel: 0.09 });
      K.extrude([[-0.74, 2.0], [-0.68, 2.0], [-0.62, 1.3], [-0.68, 0.95], [-0.76, 0.95], [-0.72, 1.3]], 0.38, bk, [-0.05, 0, 0], { p: d, shell: true, bevel: 0.03 });
      var tr = K.extrude([[0, 0.17], [0.13, 0.16], [0.08, 0], [0.13, -0.17], [0, -0.18]], 0.24, M.gloss('#e2442f'), [-0.12, 1.88, 0], { p: d, bevel: 0.03 });
      K.box(1.15, 0.24, 0.72, tl, [-0.38, 0.72, 0], { p: d, r: 0.08, shell: true }); K.box(1.25, 0.52, 0.78, bk, [-0.36, 0.34, 0], { p: d, r: 0.09, shell: true }); K.text('18 V', 0.4, 0.17, [-0.36, 0.34, 0.394], { p: d, color: '#fff' });
      for (i = 0; i < 4; i++) K.led([-0.14 + i * 0.09, 0.72, 0.365], '#35e58a', 0.02, { p: d }).set(true);
      /* inside */
      for (i = 0; i < 5; i++) { K.cyl(0.105, 0.105, 0.62, M.gloss('#2f8f5b'), [-0.82 + i * 0.23, 0.34, 0], { p: d, rx: PI / 2 }); K.cyl(0.05, 0.05, 0.03, M.chrome(), [-0.82 + i * 0.23, 0.34, 0.325], { p: d, rx: PI / 2 }); }
      K.box(0.3, 0.32, 0.22, M.black(), [-0.36, 1.86, 0], { p: d }); K.pcb(0.3, 0.6, [-0.43, 1.25, 0], { p: d, rx: PI / 2 });
      var mot = K.motor([-0.55, Y, 0], { p: d, r: 0.34, len: 0.6, axis: 'x' });
      var pl = K.group([0.02, Y, 0], { p: d, ry: PI / 2 }); /* faces +x */
      K.cyl(0.33, 0.33, 0.2, M.metal('#8d949e'), null, { p: pl, rx: PI / 2, open: true, shell: true });
      for (i = 0; i < 28; i++) { a = i / 28 * PI * 2; K.box(0.035, 0.03, 0.16, M.metal('#9aa2ad'), [Math.cos(a) * 0.315, Math.sin(a) * 0.315, 0], { p: pl, r: 0, rz: a, cast: false }); }
      var car = K.group(null, { p: pl }), sun = K.gear(0.1, 12, 0.14, M.steel(), [0, 0, 0], { p: pl }), pls = []; for (i = 0; i < 3; i++) { a = i / 3 * PI * 2; pls.push(K.gear(0.115, 14, 0.12, M.brass(), [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], { p: car })); }
      K.cyl(0.24, 0.24, 0.03, M.metal('#b9bec6', { transparent: true, opacity: 0.35 }), [0, 0, 0.12], { p: car, rx: PI / 2 });
      /* chuck and bit */
      var spn = K.group([0, Y, 0], { p: d });
      K.rod([0.1, 0, 0], [0.6, 0, 0], 0.07, M.steel(), { p: spn });
      var ck = K.group(null, { p: spn, rz: -PI / 2 }); K.lathe([[0.3, 0.52], [0.31, 0.58], [0.31, 0.82], [0.24, 0.98], [0.13, 1.08], [0.09, 1.09]], M.metal('#5a616c'), null, { p: ck, shell: true }); for (i = 0; i < 12; i++) { a = i / 12 * PI * 2; K.box(0.03, 0.24, 0.03, M.black(), [Math.cos(a) * 0.31, 0.7, Math.sin(a) * 0.31], { p: ck, r: 0, ry: -a, shell: true }); }
      for (i = 0; i < 3; i++) { a = i / 3 * PI * 2; K.rod([0.72, Math.cos(a) * 0.17, Math.sin(a) * 0.17], [1.1, Math.cos(a) * 0.07, Math.sin(a) * 0.07], 0.045, M.steel(), { p: spn }); }
      K.cyl(0.04, 0.04, 0.95, M.metal('#aab1bb'), [1.42, 0, 0], { p: spn, rz: PI / 2 }); K.coil([1.5, 0, 0], 0.045, 0.72, 6, 0.028, M.metal('#d9dee4'), { p: spn, axis: 'x' }); var tip = K.cyl(0.001, 0.07, 0.12, M.metal('#d9dee4'), [1.94, 0, 0], { p: spn, rz: -PI / 2 });
      /* wood block on a stand */
      var wd = M.wood('#dcae74'); K.box(0.72, 1.35, 0.95, wd, [1.55, 2.42, 0], { r: 0.02, shell: true }); K.box(0.62, 1.68, 0.7, M.wood('#9a6b40'), [1.55, 0.86, 0]); K.box(0.95, 0.1, 1.05, M.wood('#9a6b40'), [1.55, 0.05, 0]); K.box(0.95, 0.1, 1.05, M.wood('#9a6b40'), [1.55, 1.7, 0]);
      K.cyl(0.085, 0.085, 0.012, M.matte('#4a2c14'), [1.187, Y, 0], { rz: PI / 2 }); [[2.75, 0.25], [2.12, -0.2]].forEach(function (q) { K.cyl(0.085, 0.085, 0.012, M.matte('#4a2c14'), [1.187, q[0], q[1]], { rz: PI / 2 }); });
      var hole = K.onlyXray(K.cyl(0.08, 0.08, 1, new T.MeshBasicMaterial({ color: '#b07a3e', transparent: true, opacity: 0.45, depthWrite: false }), [1.4, Y, 0], { rz: PI / 2 }));
      var on = function (s) { return s.on && s.v > 0; };
      inflow(K, [[-0.36, 0.4, 0.2], [-0.42, 0.85, 0.15], [-0.42, 1.5, 0.15], [-0.36, 1.86, 0.14], [-0.5, 2.15, 0.15], [-0.55, 2.35, 0.32]], { p: d, when: on, n: 12 });
      var dep = 0, dir = 1, cut = 0;
      K.particles(70, '#c98a45', 0.13, function (i, v) { if (cut < 0.05 || i > 24 * S.v) return false; var u = H.frac(S.t * (0.9 + H.rnd(i) * 0.5) + H.rnd(i + 2)), a = (H.rnd(i + 4) - 0.5) * 2.2; v.set(1.17 - u * (0.25 + H.rnd(i + 6) * 0.7), Y + u * 0.35 * H.rnd(i + 8) - u * u * 2.3, a * u * 0.7); if (v.y < 0.03) v.y = 0.03; }, { tex: 'soft', o: 1 });
      var heapM = M.matte('#d6a468'); var hp = K.cyl(0.06, 0.34, 0.14, heapM, [0.98, 0.06, 0.62]);
      var ang = 0, heap = 0.2;
      K.on(function () {
        var sp = S.k * S.v; ang += S.dt * sp * 4.2; spn.rotation.x = ang; car.rotation.z = -ang; sun.rotation.z = -ang * 3.4; pls.forEach(function (p) { p.rotation.z = ang * 2.2; }); mot.run(-ang * 3.4, sp > 0 ? S.k : 0);
        if (on(S)) { dep += dir * S.dt * (dir > 0 ? 0.05 * S.v : 0.35); if (dep > 0.5) dir = -1; if (dep < 0) { dep = 0; dir = 1; } }
        cut = on(S) && dir > 0 ? 1 : 0; d.position.x = -0.85 + dep + (on(S) ? Math.sin(S.t * 60) * 0.003 : 0);
        var L = Math.max(0.01, dep); hole.scale.y = L; hole.position.x = 1.19 + L / 2;
        tr.position.x = -0.12 - S.v * 0.035 * (S.on ? 1 : 0);
        if (cut) heap = Math.min(1, heap + S.dt * 0.03 * S.v); hp.scale.setScalar(0.4 + heap * 0.8);
      });
      K.label('电池|Battery', [-1.2, 0.12, 0.6], { to: 1 });
      K.label('马达|Motor', [-1.3, 3.0, 0.1], { xray: true });
      K.label('行星齿轮|Planetary gears', [-0.75, 3.15, 0.1], { xray: true, from: 2 });
      K.label('夹头|Chuck', [0.35, 1.95, 0.2], { from: 3 });
      K.label('扳机|Trigger', [-0.55, 1.6, 0.5], { to: 1 });
      K.label('木屑|Wood chips', [0.75, 1.2, 0.5], { from: 4 });
    }
  });

  /* ================= 20. EV charger ================= */
  H.item({
    id: 'ev-charger', room: 'outdoor', e: '🚗', n: '电动车充电桩|EV charger',
    what: '装在车库墙上，给电动车“加电”，就像给一部很大的手机充电。|Fixed to the garage wall, it fills an electric car with electricity, like charging a very big phone.',
    how: '插上枪后，充电桩先和车子“说话”，确认插好、没有漏电，才接通电源。家用充电桩给的是交流电，车里的车载充电机把它变成直流电，存进底盘的大电池。快充站则在外面先变好直流电，直接送进电池，所以快很多。|Once plugged in, the charger first “talks” to the car to check the plug is locked and nothing leaks, and only then turns on. A home charger supplies AC; an on-board charger in the car turns it into DC and stores it in the big battery under the floor. Fast stations do the DC conversion outside and feed the battery directly, so they are much quicker.',
    nums: [['家用功率|Home power', '约 7–22 kW|about 7–22 kW'], ['快充站|Fast station', '约 50–200+ kW|about 50–200+ kW'], ['车子电池|Car battery', '约 40–80 kWh|about 40–80 kWh'], ['1 度电可走|One unit drives', '约 5–7 公里|about 5–7 km']],
    year: 1884, place: ['英国伍尔弗汉普顿|Wolverhampton, UK', 52.59, -2.13],
    hist: '约 1884 年，托马斯·帕克（Thomas Parker）在伍尔弗汉普顿造出早期实用的电动车，用他自己设计的可充电电池。|Around 1884 Thomas Parker of Wolverhampton built an early practical electric car, using rechargeable batteries of his own design.',
    facts: ['1900 年左右，美国路上的电动车一度和汽油车一样常见。|Around 1900 electric cars were about as common as petrol cars on American roads.', '电动车刹车时，马达会变成发电机，把一部分电充回电池。|When an electric car brakes, its motor becomes a generator and puts some energy back.'],
    safety: '充电桩必须由持牌电工安装，并有专用线路和漏电保护。不要用普通排插长时间充电，电线破损就不要用，小孩不要玩充电枪。|A charger must be fitted by a licensed electrician on its own circuit with leakage protection. Never charge for hours from an ordinary extension lead, do not use a damaged cable, and children should not play with the plug.',
    quiz: [
      ['车载充电机做什么？|What does the on-board charger do?', ['把交流电变直流电|Turns AC into DC', '给轮胎打气|Pumps the tyres', '开冷气|Runs the air-con'], 0, '电池只能存直流电。|A battery can only store DC.'],
      ['为什么刚插上时没有马上充电？|Why does it not start at once?', ['车子在睡觉|The car is asleep', '先检查是否安全|It checks for safety first', '电线太长|The cable is too long'], 1, '确认插好、没漏电才接通。|It switches on only when all is well.'],
      ['电动车的大电池通常在哪里？|Where is an electric car’s big battery usually?', ['车顶|On the roof', '方向盘里|In the steering wheel', '底盘下面|Under the floor'], 2, '重的东西放低，车子更稳。|Keeping the weight low makes the car steady.']
    ],
    wiki: ['Charging station', '充电站'], media: 'electric car home charging wallbox',
    ctrl: { n: '充电方式|Charging power', min: 0, max: 3, step: 1, val: 2, names: ['没插上|Unplugged', '普通插座 2.3kW|Wall socket 2.3 kW', '充电桩 7kW|Wallbox 7 kW', '三相 11kW|3-phase 11 kW'] },
    out: function (v) { return [['功率|Power', [0, 2.3, 7, 11][v] + ' kW'], ['充 1 小时可走|1 hour adds', ['0 km', '约 13 公里|about 13 km', '约 40 公里|about 40 km', '约 65 公里|about 65 km'][v]], ['60 度电池充满|Fills 60 kWh in', ['—', '约 26 小时|about 26 h', '约 9 小时|about 9 h', '约 6 小时|about 6 h'][v]]]; },
    chain: ['市电（交流）|Mains (AC)', '安全检查|Safety check', '变成直流|Turned into DC', '车子电池|Car battery'],
    view: { cam: [1.9, 3.0, 7.3], at: [0.05, 1.45, 0] },
    steps: [
      { c: '电从屋里的配电箱来到墙上的充电桩。粗电线接到车子侧面的插口。|Power comes from the house to the charger on the wall. A thick cable goes to the port on the side of the car.', chain: 0 },
      { c: '插上后，充电桩和车子先互相确认：插紧了吗？有没有漏电？没问题才接通。|Once plugged in, charger and car check with each other: is the plug locked? Any leakage? Only then does power flow.', chain: 1, xray: true, cam: [0.3, 3.0, 4.6], at: [-0.75, 2.0, -0.4] },
      { c: '交流电（黄点）进入车头的车载充电机，在这里变成直流电（绿点）。|AC (yellow dots) enters the on-board charger at the front of the car and is turned into DC (green dots).', chain: 2, xray: true, cam: [-0.3, 2.3, 5.4], at: [-0.45, 0.85, 0.4] },
      { c: '直流电存进底盘下的大电池，一格一格地充满。|DC is stored in the big battery under the floor, filling it section by section.', chain: 3, xray: true, cam: [1.5, 2.9, 5.6], at: [0.1, 0.7, 0.5] },
      { c: '早上起来，车子充满了，安静地出发，车尾没有废气。|By morning the car is full and sets off quietly, with no exhaust from the tail.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * S.v * 0.2; },
    build: function (K, S) {
      var M = K.m, on = function (s) { return s.on && s.v > 0; };
      K.room('outdoor', { wall: -1.45, paint: '#e6e3da', ground: '#c3c4c2' });
      K.box(8, 0.35, 0.05, M.matte('#8f9aa6'), [0, 0.18, -1.42], { r: 0 });
      /* wallbox */
      var w = K.group([-1.0, 2.55, -1.2]);
      K.box(0.92, 1.3, 0.36, M.gloss('#f3f5f7'), null, { p: w, r: 0.16, shell: true }); K.box(0.72, 1.08, 0.03, M.gloss('#1c222b'), [0, 0.02, 0.175], { p: w, r: 0.013, shell: true });
      var ringM = M.glow('#35e58a', 0.2), rg = K.torus(0.2, 0.025, ringM, [0, -0.25, 0.2], { p: w });
      var lv = 0.34;
      K.screen(0.6, 0.42, function (g, W, HH) { g.fillStyle = '#0c1117'; g.fillRect(0, 0, W, HH); g.textAlign = 'center'; g.fillStyle = on(S) ? '#5ff0a0' : '#7f8b98'; g.font = '800 170px system-ui'; g.fillText(Math.round(lv * 100) + '%', W / 2, 170); g.font = '700 100px system-ui'; g.fillStyle = '#fff'; g.fillText((S.on ? [0, 2.3, 7, 11][S.v] : 0) + ' kW', W / 2, 310); }, [0, 0.28, 0.195], { p: w });
      K.pcb(0.6, 0.45, [0, 0.3, 0.0], { p: w, rx: PI / 2 }); K.box(0.3, 0.3, 0.2, M.plastic('#3a4252'), [-0.18, -0.22, 0], { p: w }); K.coil([-0.18, -0.22, 0.0], 0.13, 0.16, 6, 0.02, M.copper(), { p: w }); K.torus(0.12, 0.04, M.iron(), [0.22, -0.24, 0], { p: w, rx: PI / 2 });
      K.box(0.3, 0.4, 0.16, M.plastic('#d5dade'), [0.0, 3.78, -1.36]); K.tube([[0, 3.6, -1.38], [-0.3, 3.45, -1.38], [-0.95, 3.45, -1.38], [-1.0, 3.2, -1.34]], 0.04, M.plastic('#d5dade'), { seg: 50 });
      K.flow([[0, 3.6, -1.38], [-0.3, 3.45, -1.38], [-0.95, 3.45, -1.38], [-1.0, 3.2, -1.34]], { sharp: false, when: on, n: 8 });
      inflow(K, [[0, 0.62, 0.05], [-0.18, 0.3, 0.1], [-0.18, -0.25, 0.14], [0.22, -0.24, 0.05], [0.12, -0.62, 0.1]], { p: w, when: on, n: 9 });
      /* car: side profile along x, nose to the left */
      var c = K.group([0.12, 0, 0.55], { ry: 0.16 }), paint = M.gloss('#e9573f');
      K.extrude([[-1.62, 0.34], [-1.66, 0.55], [-1.58, 0.72], [-1.1, 0.86], [-0.62, 0.92], [1.2, 0.95], [1.58, 0.88], [1.66, 0.6], [1.62, 0.34], [1.42, 0.26], [-1.42, 0.26]], 1.42, paint, null, { p: c, shell: true, bevel: 0.09 });
      K.extrude([[-0.72, 0.9], [-0.18, 1.36], [0.1, 1.44], [0.72, 1.42], [1.32, 0.94]], 1.16, M.gloss('#1c2733'), null, { p: c, shell: true, bevel: 0.09 });
      K.extrude([[-0.14, 1.4], [0.1, 1.47], [0.72, 1.45], [0.9, 1.34], [0.5, 1.39]], 1.1, paint, null, { p: c, shell: true, bevel: 0.04 });
      [-0.05, 0.6].forEach(function (x) { K.box(0.045, 0.5, 0.03, paint, [x + 0.1, 1.15, 0.6], { p: c, r: 0.01, rz: x < 0 ? 0 : 0.12, shell: true }); K.box(0.16, 0.03, 0.03, M.chrome(), [x + 0.05, 0.82, 0.715], { p: c, shell: true }); });
      K.box(0.008, 0.52, 0.01, M.black(), [0.28, 0.62, 0.712], { p: c, r: 0, shell: true }); K.box(0.008, 0.52, 0.01, M.black(), [-0.45, 0.62, 0.712], { p: c, r: 0, shell: true });
      var wh = []; [-1.02, 1.04].forEach(function (x) { [-0.64, 0.64].forEach(function (z) { K.cyl(0.36, 0.36, 0.05, M.black(), [x, 0.33, z * 1.09], { p: c, rx: PI / 2 }); var q = K.group([x, 0.31, z + (z > 0 ? 0.06 : -0.06)], { p: c }); K.cyl(0.3, 0.3, 0.22, M.rubber(), null, { p: q, rx: PI / 2 }); K.cyl(0.2, 0.2, 0.24, M.steel(), null, { p: q, rx: PI / 2 }); for (var i = 0; i < 5; i++) { var a = i / 5 * PI * 2; K.box(0.2, 0.05, 0.25, M.black(), [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], { p: q, rz: a, r: 0 }); } wh.push(q); }); });
      var hl = M.glow('#fff6d8', 0.4); [-0.5, 0.5].forEach(function (z) { K.ball(0.13, hl, [-1.62, 0.66, z], { p: c, s: [0.5, 0.6, 1.3] }); }); var tlm = M.glow('#ff2f20', 0.4); [-0.5, 0.5].forEach(function (z) { K.box(0.05, 0.09, 0.34, tlm, [1.72, 0.76, z], { p: c }); });
      /* port on the front wing, facing us */
      K.cyl(0.13, 0.13, 0.03, M.black(), [-0.72, 0.72, 0.715], { p: c, rx: PI / 2 }); var gun = K.group([-0.72, 0.72, 0.72], { p: c });
      K.cyl(0.11, 0.1, 0.2, M.black(), [0, 0, 0.1], { p: gun, rx: PI / 2 }); K.rod([0, 0, 0.18], [0, -0.1, 0.42], 0.075, M.black(), { p: gun }); var gl = K.led([0, 0.1, 0.17], '#35e58a', 0.025, { p: gun });
      /* cable (world space); hangs on the wallbox when unplugged */
      c.updateMatrixWorld(true); var e = c.localToWorld(new T.Vector3(-0.72, 0.6, 1.16));
      var pth = [[-0.88, 1.92, -1.1], [-0.9, 1.5, -1.0], [-1.45, 0.75, -0.7], [-1.72, 0.2, 0.1], [-1.5, 0.07, 1.0], [-1.0, 0.09, 1.6], [e.x - 0.04, 0.3, e.z + 0.18], [e.x, e.y, e.z]];
      var cab = K.group(); K.tube(pth, 0.055, M.rubber('#23272e'), { p: cab, seg: 140 }); K.flow(pth, { p: cab, sharp: false, when: function (s) { return on(s) && s.step !== 4 || on(s); }, n: 24, size: 0.2 });
      var hang = K.group(); K.torus(0.42, 0.05, M.rubber('#23272e'), [-1.0, 1.62, -1.25], { p: hang }).scale.y = 1.25; K.torus(0.36, 0.05, M.rubber('#23272e'), [-1.0, 1.6, -1.17], { p: hang }).scale.y = 1.25;
      /* inside the car: on-board charger, battery pack, motor */
      K.box(0.55, 0.26, 0.62, M.metal('#9fb0c2'), [-0.92, 0.62, 0.02], { p: c }); for (var i = 0; i < 6; i++) K.box(0.03, 0.05, 0.6, M.metal('#c3ccd6'), [-1.12 + i * 0.08, 0.77, 0.02], { p: c, r: 0 }); K.text('AC→DC', 0.46, 0.15, [-0.92, 0.62, 0.335], { p: c, color: '#1b2430' });
      K.box(1.62, 0.05, 1.16, M.metal('#6b7380'), [0.12, 0.28, 0], { p: c }); var mods = [];
      for (i = 0; i < 8; i++) { var mt = M.glow('#2fd67c', 0); K.box(0.175, 0.17, 1.08, mt, [-0.58 + i * 0.2, 0.4, 0], { p: c, r: 0.02 }); K.box(0.12, 0.02, 0.9, M.black(), [-0.58 + i * 0.2, 0.495, 0], { p: c, r: 0 }); mods.push(mt); }
      var mo = K.motor([1.1, 0.42, 0], { p: c, r: 0.2, len: 0.42 });
      [-0.3, 0.2].forEach(function (z) { K.box(0.3, 0.1, 0.36, M.fabric('#55606e'), [0.25, 0.62, z + 0.05], { p: c }); });
      var ac2 = [[-0.72, 0.72, 0.72], [-0.78, 0.68, 0.5], [-0.9, 0.62, 0.3]], dc = [[-0.92, 0.6, 0.1], [-0.68, 0.52, 0.3], [-0.4, 0.52, 0.35], [0.2, 0.52, 0.35], [0.85, 0.52, 0.35]];
      K.tube(ac2, 0.035, M.rubber('#f08a24'), { p: c }); inflow(K, ac2, { p: c, when: on, n: 5, size: 0.2 }); inflow(K, dc, { p: c, when: on, n: 14, color: '#27e07e', size: 0.2 });
      var off = 0;
      K.on(function () {
        if (on(S)) { lv += S.dt * 0.006 * [0, 1, 2.6, 4][S.v] * 1.6; if (lv > 1) lv = 0.34; }
        var pl = S.v > 0; cab.visible = gun.visible = pl; hang.visible = !pl;
        mods.forEach(function (m, i) { var f = H.clamp(lv * 8 - i), p = on(S) && f > 0 && f < 1 ? 0.5 + 0.5 * Math.sin(S.t * 6) : 1; m.color.set(f > 0 ? '#2fd67c' : '#59636f'); m.emissiveIntensity = f > 0 ? 0.55 * (f < 1 ? p : 1) : 0; });
        var chk = S.step === 1 && S.f < 0.45; ringM.color.set(chk ? '#3fa9ff' : '#35e58a'); ringM.emissive.copy(ringM.color); ringM.emissiveIntensity = on(S) ? 0.7 + 0.6 * Math.sin(S.t * (chk ? 9 : 3)) : 0.1; gl.set(on(S)); mo.run(0, 0);
      });
      K.label('充电桩|Charger', [-0.2, 2.55, -1.0], { to: 1 });
      K.label('车载充电机|On-board charger', [-1.0, 1.1, 0.9], { xray: true, from: 2 });
      K.label('大电池|Big battery', [0.3, 0.2, 1.25], { xray: true, from: 2 });
      K.label('马达|Motor', [1.35, 0.85, 0.7], { xray: true, from: 3 });
      K.label('充电枪|Charging plug', [-0.35, 0.45, 1.5], { from: 1, to: 1 });
    }
  });
/*END*/
})();
