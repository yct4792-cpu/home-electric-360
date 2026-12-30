/* The walkable house: living room and kitchen. Walk, look, jump, touch things, do missions. Units are metres, y up. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, PI = Math.PI, clamp = H.clamp, lerp = H.lerp, rnd = H.rnd;
  var saved = null; /* switches and mission progress survive a visit to an item page */

  var MISSIONS = [
    { id: 'cool', e: '🥵', n: '太热了！|Too hot!', steps: [['打开吊扇（门边的调速器）|Turn on the ceiling fan (regulator by the door)', 'reg'], ['把窗户关上|Close the window', 'window'], ['打开冷气|Switch on the air-con', 'ac']], lesson: '风扇让人觉得凉；冷气是把房间里的热搬到屋外，所以要关窗。|A fan only makes you feel cool. An air-con moves the room’s heat outside, so close the window.' },
    { id: 'tea', e: '🍵', n: '泡一杯热茶|Make hot tea', steps: [['按下电热水壶|Switch on the kettle', 'kettle'], ['等水开，听“咔哒”一声|Wait for the water to boil: listen for the click', 'kettle'], ['拿起杯子|Pick up the cup', 'cup']], lesson: '水开后，热蒸汽让双金属片弯曲，开关就自动断开。|At boiling, hot steam bends a two-metal strip and the switch turns off by itself.' },
    { id: 'night', e: '🌙', n: '天黑了|Night falls', steps: [['打开客厅的灯|Switch on the ceiling light', 'switch'], ['打开立灯|Turn on the floor lamp', 'lamp'], ['把旧灯泡换成 LED|Swap the old bulb for an LED', 'lamp']], lesson: '9 瓦的 LED 和 60 瓦的白炽灯差不多亮，看电表少了多少。|A 9 W LED is about as bright as a 60 W incandescent bulb. Watch the meter drop.' },
    { id: 'overload', e: '💥', n: '排插超载|Overload!', steps: [['按下电热水壶|Switch on the kettle', 'kettle'], ['再打开熨斗（同一个排插）|Now the iron too (same power strip)', 'iron'], ['关掉一样，按排插的复位键|Switch one off, then press the strip’s reset', 'strip']], lesson: '两样大功率电器超过约 13 安（约 3000 瓦），排插就跳掉。很多排插只有保险丝，会直接烧断。|Two big heaters together pass about 13 A (about 3000 W), so this strip cuts out. Many strips only have a fuse, which melts instead.' },
    { id: 'wires', e: '🥽', n: '电从哪里来|Follow the power', steps: [['戴上 X 光眼镜|Put on the X-ray goggles', 'goggles'], ['到门边电箱，关掉总开关|Go to the fuse box by the door and switch off', 'db'], ['再打开总开关|Switch it back on', 'db']], lesson: '家里所有的电都从电箱分出去。现实中电箱只给大人操作。|All the power in the home branches from the fuse box. In real life only adults touch it.' }
  ];

  H.House = function (host, ui) {
    var R = H.three.renderer(), B = ui.B;
    var saveAuto = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    var scene = new T.Scene();
    scene.environment = H.three.env();
    var camera = new T.PerspectiveCamera(70, 1, 0.05, 120);
    var K = new H.Kit(), M = K.m;
    K.dim = 0;
    scene.add(K.root);
    var S = { t: 0, dt: 0, step: 4, f: 1, n: 5, v: 1, on: true, k: 1, xray: false, force: true };
    var frameN = 0;

    var st = saved || { fan: 0, stand: 0, ac: false, window: true, curtain: true, tv: false, light: false, lamp: 0, bulb: 'inc', kettle: 0, boiled: false, rice: 0, micro: 0, toast: 0, iron: false, strip: false, fridge: false, washer: false, main: true, time: 'day', temp: 32, cup: false, mission: 0, step: 0, done: {}, tripped: false, pos: null, yaw: 0.62, pitch: -0.08, entered: false };
    var goggles = false;

    /* ---------- lights ---------- */
    var hemi = new T.HemisphereLight('#dcecff', '#9a7a58', 0.45);
    var sun = new T.DirectionalLight('#fff0d0', 2.2);
    sun.position.set(-3.5, 7.5, -10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 28;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3;
    var fill = new T.DirectionalLight('#ffe9d0', 0.35); fill.position.set(3, 4, 5);
    scene.add(hemi, sun, fill);
    function point(x, y, z, color, dist) { var p = new T.PointLight(color, 0, dist, 1.6); p.position.set(x, y, z); scene.add(p); return p; }
    var ceilL = point(-1.0, 2.7, 0.4, '#fff4e0', 8), ceilK = point(2.9, 2.7, -0.6, '#f4f7ff', 7), lampL = point(-4.05, 1.55, -2.6, '#ffb45c', 5), fridgeL = point(1.75, 1.3, -2.75, '#dff2ff', 2.2), tvL = point(-3.8, 1.0, 0.2, '#8fc4ff', 3.5);

    /* ---------- room shell ---------- */
    var colliders = [];
    function solid(x0, y0, z0, x1, y1, z1) { colliders.push({ a: [x0, y0, z0], b: [x1, y1, z1] }); }
    var wallMat = new T.MeshStandardMaterial({ color: '#efe4d2', roughness: 0.95 });
    var wallB = new T.MeshStandardMaterial({ color: '#cfe0d8', roughness: 0.95 });
    var ceilMat = new T.MeshStandardMaterial({ color: '#f7f4ee', roughness: 1, side: T.DoubleSide });
    var walls = [wallMat, wallB, ceilMat];
    function wbox(w, h, d, x, y, z, mat) { var m = K.box(w, h, d, mat || wallMat, [x, y, z], { r: 0 }); return m; }
    (function shell() {
      var floorW = new T.Mesh(new T.PlaneGeometry(5.8, 7.2), new T.MeshStandardMaterial({ map: H.tex.wood('#c89461'), roughness: 0.42 }));
      floorW.rotation.x = -PI / 2; floorW.position.set(-1.7, 0, 0); floorW.receiveShadow = true; K.root.add(floorW);
      var floorT = new T.Mesh(new T.PlaneGeometry(3.4, 7.2), new T.MeshStandardMaterial({ map: H.tex.tile('#e9e6df', '#b9b4aa', [5, 10]), roughness: 0.25 }));
      floorT.rotation.x = -PI / 2; floorT.position.set(2.9, 0, 0); floorT.receiveShadow = true; K.root.add(floorT);
      /* back wall with two window openings */
      var z = -3.66;
      wbox(1.7, 3, 0.12, -3.75, 1.5, z, wallB); wbox(3.3, 3, 0.12, 0.35, 1.5, z, wallB); wbox(1.6, 3, 0.12, 3.8, 1.5, z, wallB);
      [[-2.1, 1.6], [2.5, 1.0]].forEach(function (w) {
        wbox(w[1], 0.95, 0.12, w[0], 0.475, z, wallB); wbox(w[1], 0.65, 0.12, w[0], 2.675, z, wallB);
        K.box(w[1] + 0.14, 0.07, 0.2, M.white(), [w[0], 0.95, -3.62]); K.box(w[1] + 0.1, 0.06, 0.16, M.white(), [w[0], 2.37, -3.62]);
        [-1, 1].forEach(function (s) { K.box(0.06, 1.4, 0.14, M.white(), [w[0] + s * w[1] / 2, 1.65, -3.64]); });
      });
      wbox(0.12, 3, 7.2, -4.66, 1.5, 0); wbox(0.12, 3, 7.2, 4.66, 1.5, 0);
      wbox(9.4, 3, 0.12, 0, 1.5, 3.66);
      var c = new T.Mesh(new T.PlaneGeometry(9.4, 7.4), ceilMat); c.rotation.x = PI / 2; c.position.y = 3; c.castShadow = true; c.receiveShadow = true; K.root.add(c);
      /* skirting and front door */
      K.box(0.04, 0.12, 7.2, M.white(), [-4.58, 0.06, 0], { cast: false }); K.box(9.2, 0.12, 0.04, M.white(), [0, 0.06, 3.58], { cast: false });
      K.box(1.0, 2.15, 0.08, M.wood('#8a5a35'), [1.9, 1.075, 3.57]); K.ball(0.04, M.brass(), [1.55, 1.05, 3.49]);
      solid(-9, 0, -9, 9, 3, -3.6); solid(-9, 0, 3.6, 9, 3, 9); solid(-9, 0, -9, -4.6, 3, 9); solid(4.6, 0, -9, 9, 3, 9);
    })();

    /* ---------- outside: sky, garden ---------- */
    var skyCanvas = document.createElement('canvas'); skyCanvas.width = 32; skyCanvas.height = 256;
    var skyTex = new T.CanvasTexture(skyCanvas); skyTex.encoding = T.sRGBEncoding;
    var sky = new T.Mesh(new T.PlaneGeometry(40, 22), new T.MeshBasicMaterial({ map: skyTex, toneMapped: false })); sky.position.set(0, 4, -14); scene.add(sky);
    var ground = new T.Mesh(new T.PlaneGeometry(40, 11), new T.MeshStandardMaterial({ color: '#6fa552', roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.set(0, -0.3, -9.2); scene.add(ground);
    for (var i = 0; i < 9; i++) {
      var tx = -10 + i * 2.5 + rnd(i) * 1.2, tz = -8.5 - rnd(i + 3) * 3;
      K.cyl(0.1, 0.16, 1.3, M.wood('#7a5636'), [tx, 0.3, tz], { cast: false });
      [0, 1, 2].forEach(function (j) { K.ball(0.55 + rnd(i + j) * 0.3, M.matte(j % 2 ? '#3f8a44' : '#57a14d'), [tx + (j - 1) * 0.45, 1.3 + (j % 2) * 0.35, tz + (j % 2) * 0.2], { cast: false }); });
    }
    var sunDisc = K.glow([-4.5, 6.2, -13.5], '#fff3b0', 4.5);

    /* ---------- window sashes and curtains ---------- */
    var sashes = [];
    [[-2.1, 1.6], [2.5, 1.0]].forEach(function (w) {
      var g = K.group([w[0] - w[1] / 4, 1.66, -3.66]);
      K.box(w[1] / 2, 1.36, 0.02, M.glass('#bfe0f5', 0.16), [0, 0, 0], { p: g });
      [[0, 0.68, w[1] / 2, 0.05], [0, -0.68, w[1] / 2, 0.05]].forEach(function (b) { K.box(b[2], b[3], 0.04, M.white(), [b[0], b[1], 0], { p: g }); });
      [-1, 1].forEach(function (s) { K.box(0.04, 1.36, 0.04, M.white(), [s * w[1] / 4, 0, 0], { p: g }); });
      K.box(w[1] / 2, 1.36, 0.02, M.glass('#bfe0f5', 0.16), [w[0] + w[1] / 4, 1.66, -3.7]);
      sashes.push({ g: g, shut: w[0] + w[1] / 4, open: w[0] - w[1] / 4, x: w[0] + w[1] / 4 });
    });
    var curtains = [];
    var curtMat = new T.MeshStandardMaterial({ map: H.tex.fabric('#e8a25c', [3, 6]), roughness: 0.95, side: T.DoubleSide });
    [[-3.0, 1], [-1.2, -1]].forEach(function (c) {
      var g = new T.PlaneGeometry(0.75, 1.75, 16, 12);
      var m = new T.Mesh(g, curtMat); m.position.set(c[0], 1.55, -3.44); m.castShadow = true; m.receiveShadow = true; K.root.add(m);
      curtains.push({ m: m, base: g.attributes.position.array.slice(), x: c[0], dir: c[1] });
    });
    K.rod([-3.6, 2.45, -3.45], [-0.6, 2.45, -3.45], 0.018, M.brass());

    /* ---------- furniture ---------- */
    function legs(x, z, w, d, h, mat) { [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { K.cyl(0.025, 0.02, h, mat, [x + a * (w / 2 - 0.05), h / 2, z + b * (d / 2 - 0.05)]); }); }); }
    /* rug */
    var rug = K.box(2.6, 0.02, 2.4, M.fabric('#5d86b8', [6, 6]), [-2.7, 0.012, 0.2], { r: 0.005, cast: false });
    /* sofa, facing the TV */
    var sofaM = M.fabric('#3f7f78', [4, 2]);
    K.box(0.8, 0.26, 2.0, sofaM, [-1.55, 0.27, 0.2], { r: 0.08 });
    [-0.48, 0.48].forEach(function (dz) { K.box(0.66, 0.16, 0.92, sofaM, [-1.62, 0.46, 0.2 + dz], { r: 0.075 }); });
    K.box(0.24, 0.6, 2.0, sofaM, [-1.14, 0.62, 0.2], { r: 0.1 });
    [-1.05, 1.05].forEach(function (dz) { K.box(0.9, 0.42, 0.2, sofaM, [-1.5, 0.45, 0.2 + dz], { r: 0.09 }); });
    K.box(0.14, 0.34, 0.4, M.fabric('#f2c14e', [2, 2]), [-1.36, 0.7, -0.45], { r: 0.07, rz: 0.18 });
    legs(-1.5, 0.2, 0.85, 2.1, 0.14, M.wood('#7a4d2b'));
    solid(-1.98, 0, -0.95, -1.26, 0.52, 1.35); solid(-1.26, 0, -0.95, -1.0, 0.92, 1.35);
    /* coffee table */
    K.box(0.6, 0.05, 1.0, M.wood('#b9824f'), [-2.75, 0.42, 0.2], { r: 0.02 }); legs(-2.75, 0.2, 0.6, 1.0, 0.4, M.black());
    solid(-3.05, 0, -0.3, -2.45, 0.45, 0.7);
    /* dining table and two chairs */
    K.box(1.1, 0.05, 0.8, M.wood('#c89461'), [2.1, 0.75, -0.9], { r: 0.02 }); legs(2.1, -0.9, 1.1, 0.8, 0.73, M.wood('#8a5a35'));
    solid(1.55, 0.6, -1.3, 2.65, 0.775, -0.5);
    [[1.3, -0.9, 1], [2.9, -0.9, -1]].forEach(function (c) {
      K.box(0.42, 0.05, 0.42, M.wood('#a9713f'), [c[0], 0.45, c[1]]); K.box(0.05, 0.5, 0.42, M.wood('#a9713f'), [c[0] - c[2] * 0.19, 0.72, c[1]]); legs(c[0], c[1], 0.42, 0.42, 0.43, M.black());
      solid(c[0] - 0.21, 0, c[1] - 0.21, c[0] + 0.21, 0.475, c[1] + 0.21);
    });
    /* kitchen counter along the right wall */
    K.box(0.66, 0.86, 4.0, M.matte('#2f5d73'), [4.27, 0.43, -1.4], { r: 0.015 });
    K.box(0.72, 0.05, 4.05, new T.MeshStandardMaterial({ map: H.tex.speckle('#d9d4c8', [2, 8]), roughness: 0.25 }), [4.25, 0.885, -1.4], { r: 0.012 });
    for (var d = 0; d < 5; d++) { K.box(0.02, 0.6, 0.72, M.matte('#376b83'), [3.93, 0.45, -3.0 + d * 0.8]); K.box(0.02, 0.025, 0.2, M.chrome(), [3.91, 0.7, -3.0 + d * 0.8]); }
    solid(3.9, 0, -3.6, 4.6, 0.91, 0.62);
    K.box(0.36, 0.7, 2.6, M.matte('#2f5d73'), [4.42, 2.25, -1.9], { r: 0.02 });
    /* pictures and a plant */
    [[-4.58, 1.9, 2.2, '#f0a24a'], [-4.58, 1.9, 1.5, '#5aa0d8']].forEach(function (p) { K.box(0.03, 0.55, 0.45, M.wood('#7a4d2b'), [p[0], p[1], p[2]]); K.box(0.02, 0.45, 0.35, M.matte(p[3]), [p[0] + 0.015, p[1], p[2]]); });
    function plant(x, z) { K.cyl(0.17, 0.13, 0.34, M.ceramic('#d9704f'), [x, 0.17, z]); for (var i = 0; i < 11; i++) { var a = i * 2.4, r = 0.06 + rnd(i) * 0.14; K.ball(0.11, M.gloss(i % 2 ? '#2f8a4a' : '#47a45a'), [x + Math.cos(a) * r, 0.48 + rnd(i + 5) * 0.34, z + Math.sin(a) * r], { s: [1, 0.35, 0.6], ry: a, rz: rnd(i) - 0.5 }); } solid(x - 0.18, 0, z - 0.18, x + 0.18, 0.7, z + 0.18); }
    plant(-4.2, 3.15); plant(0.4, -3.2);

    /* ---------- electrics built here ---------- */
    /* ceiling fan */
    var fanG = K.group([-2.4, 2.62, 0.2]);
    K.cyl(0.022, 0.022, 0.34, M.chrome(), [0, 0.2, 0], { p: fanG }); K.cyl(0.08, 0.1, 0.06, M.white(), [0, 0.36, 0], { p: fanG });
    var fanHub = K.group(null, { p: fanG });
    K.lathe([[0.01, -0.09], [0.13, -0.075], [0.16, -0.01], [0.12, 0.05], [0.03, 0.07]], M.white(), null, { p: fanHub });
    for (var b = 0; b < 4; b++) { var arm = K.group(null, { p: fanHub }); arm.rotation.y = b * PI / 2; K.box(0.14, 0.008, 0.05, M.brass(), [0.2, -0.01, 0], { p: arm }); K.box(0.55, 0.012, 0.15, M.wood('#a8703f'), [0.53, -0.015, 0], { p: arm, rx: 0.22, r: 0.006 }); }
    /* split air conditioner on the back wall */
    var acG = K.group([0.55, 2.45, -3.46]);
    K.box(1.05, 0.33, 0.24, M.white(), [0, 0, 0], { p: acG, r: 0.08 });
    var louvre = K.box(0.92, 0.015, 0.11, M.plastic('#d7dde3'), [0, -0.15, 0.11], { p: acG });
    var acScreen = K.screen(0.2, 0.08, function (g, w, h) { g.fillStyle = '#f4f5f4'; g.fillRect(0, 0, w, h); if (st.ac && st.main) { g.fillStyle = '#1668d6'; g.font = '700 ' + h * 0.75 + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('24°', w / 2, h / 2); } }, [0.3, 0.02, 0.122], { p: acG });
    K.wind([0.55, 2.27, -3.3], [0, -0.45, 1], function () { return on('ac') ? 0.8 : 0; }, { n: 34, spread: 0.35, len: 2.2, color: '#4fb4ff' });
    /* AC remote on the table */
    K.box(0.07, 0.025, 0.17, M.white(), [-2.65, 0.458, 0.5], { ry: 0.4 });
    /* lights in the ceiling */
    function downlight(x, z) { K.cyl(0.16, 0.17, 0.03, M.white(), [x, 2.985, z], { cast: false }); var m = M.glow('#fff6e4', 0); K.cyl(0.13, 0.13, 0.01, m, [x, 2.965, z], { cast: false }); var g = K.glow([x, 2.93, z], '#fff2d8', 0.9); g.material.opacity = 0; return { m: m, g: g }; }
    var dl = downlight(-1.0, 0.4), dk = downlight(2.9, -0.6);
    /* floor lamp with a swappable bulb */
    K.cyl(0.2, 0.22, 0.04, M.black(), [-4.05, 0.02, -2.6]); K.cyl(0.018, 0.018, 1.4, M.brass(), [-4.05, 0.72, -2.6]);
    K.lathe([[0.3, -0.18], [0.17, 0.2]], M.matte('#f4ead2'), [-4.05, 1.6, -2.6], { cast: false });
    var incG = K.group([-4.05, 1.5, -2.6]), ledG = K.group([-4.05, 1.5, -2.6]);
    var incM = M.glass('#ffe9c4', 0.35).clone(); K.ball(0.075, incM, [0, 0.05, 0], { p: incG }); var fil = M.glow('#ff9a2a', 0); K.torus(0.025, 0.005, fil, [0, 0.055, 0], { p: incG }); K.cyl(0.028, 0.028, 0.07, M.metal(), [0, -0.05, 0], { p: incG });
    var ledM = M.glow('#fff3d6', 0); K.dome(0.07, ledM, [0, 0.03, 0], { p: ledG }); K.cyl(0.07, 0.03, 0.09, M.white(), [0, -0.015, 0], { p: ledG });
    var lampGlow = K.glow([-4.05, 1.56, -2.6], '#ffb45c', 1.1); lampGlow.material.opacity = 0;
    solid(-4.3, 0, -2.85, -3.8, 1.8, -2.35);
    /* wall plates: light switch, fan regulator, fuse box */
    K.box(0.14, 0.14, 0.03, M.white(), [0.55, 1.3, 3.58]); var rocker = K.box(0.05, 0.08, 0.025, M.plastic('#dfe4ea'), [0.55, 1.3, 3.555]);
    K.box(0.16, 0.16, 0.03, M.white(), [0.85, 1.3, 3.58]); var regKnob = K.group([0.85, 1.3, 3.545]); K.cyl(0.045, 0.05, 0.035, M.plastic('#3a4252'), null, { p: regKnob, rx: PI / 2 }); K.box(0.01, 0.035, 0.008, M.white(), [0, 0.025, -0.02], { p: regKnob });
    K.box(0.55, 0.38, 0.1, M.white(), [-0.3, 1.65, 3.54]); K.box(0.48, 0.3, 0.012, M.glass('#cfd8e2', 0.25), [-0.3, 1.65, 3.47]);
    for (var bk = 0; bk < 5; bk++) K.box(0.05, 0.11, 0.04, M.black(), [-0.46 + bk * 0.08, 1.65, 3.48]);
    var mainLever = K.box(0.04, 0.07, 0.04, M.plastic('#d8342f'), [-0.46, 1.66, 3.455]);
    var dbLed = K.led([-0.08, 1.78, 3.47], '#27d17c', 0.012);
    /* name signs over the wall plates, and a clock that shows the real time */
    function sign(text, x, y) { K.screen(0.26, 0.085, function (g, w, h) { g.fillStyle = '#1f3a5f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 ' + h * 0.6 + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2); }, [x, y, 3.59], { ry: PI }); }
    sign('灯 LIGHT', 0.4, 1.46); sign('风扇 FAN', 0.95, 1.46); sign('电箱 FUSES', -0.3, 1.95);
    K.cyl(0.27, 0.27, 0.04, M.wood('#7a4d2b'), [-2.4, 2.1, 3.58], { rx: PI / 2 }); K.cyl(0.235, 0.235, 0.012, M.white(), [-2.4, 2.1, 3.555], { rx: PI / 2 });
    for (var hr = 0; hr < 12; hr++) K.box(0.012, 0.035, 0.006, M.black(), [-2.4 - Math.sin(hr * PI / 6) * 0.2, 2.1 + Math.cos(hr * PI / 6) * 0.2, 3.545], { rz: hr * PI / 6, r: 0 });
    function hand(len, wid, mat) { var g = K.group([-2.4, 2.1, 3.537]); K.box(wid, len, 0.005, mat, [0, len * 0.38, 0], { p: g, r: 0 }); return g; }
    var hourH = hand(0.12, 0.022, M.black()), minH = hand(0.18, 0.014, M.black()), secH = hand(0.19, 0.006, M.plastic('#d8342f'));

    /* power strip on the counter wall, shared by kettle, toaster and iron */
    K.box(0.05, 0.09, 0.62, M.white(), [4.575, 1.08, -2.2], { r: 0.02 });
    for (var s = 0; s < 3; s++) { K.box(0.03, 0.055, 0.075, M.black(), [4.535, 1.08, -2.42 + s * 0.17]); }
    var stripLed = K.led([4.54, 1.08, -1.93], '#ff3b30', 0.015);
    var resetBtn = K.cyl(0.018, 0.018, 0.02, M.plastic('#d8342f'), [4.54, 1.11, -1.93], { rz: PI / 2 });
    var sparks = K.particles(60, '#ffd34d', 0.05, function (i, v) { if (spark <= 0) return false; var u = 1 - spark; v.set(4.5 - rnd(i) * u * 0.6, 1.1 + (rnd(i + 1) - 0.4) * u * 0.9 - u * u * 0.4, -2.2 + (rnd(i + 2) - 0.5) * u * 1.1); }, { tex: 'spark', add: true });
    var spark = 0;
    /* ironing board and iron */
    K.box(1.05, 0.04, 0.34, M.fabric('#9ab7e0', [6, 2]), [2.4, 0.84, 1.6], { r: 0.015 }); K.rod([2.0, 0.02, 1.6], [2.8, 0.82, 1.6], 0.018, M.metal()); K.rod([2.8, 0.02, 1.6], [2.0, 0.82, 1.6], 0.018, M.metal());
    var ironG = K.group([2.55, 0.86, 1.6]);
    K.extrude([[-0.13, -0.065], [0.05, -0.065], [0.15, 0], [0.05, 0.065], [-0.13, 0.065]], 0.022, M.chrome(), [0, 0.012, 0], { p: ironG, rx: PI / 2 });
    K.box(0.2, 0.06, 0.1, M.gloss('#3a86c8'), [-0.035, 0.055, 0], { p: ironG, r: 0.025 }); K.tube([[-0.11, 0.08, 0], [-0.07, 0.15, 0], [0.04, 0.15, 0], [0.08, 0.08, 0]], 0.016, M.white(), { p: ironG });
    var ironLed = K.led([2.43, 0.95, 1.652], '#ff8a1f', 0.012);
    K.tube([[2.42, 0.9, 1.6], [2.7, 0.55, 1.2], [3.5, 0.3, 0.2], [3.86, 0.6, -1.4], [3.9, 0.93, -1.9], [4.52, 1.05, -2.08]], 0.008, M.rubber('#3a3f47'), { seg: 90 });
    solid(1.9, 0, 1.43, 2.95, 0.87, 1.77);
    K.steam([2.6, 0.9, 1.6], function () { return on('iron') ? 0.35 : 0; }, { h: 0.5, r: 0.06, n: 22, size: 0.12, o: 0.35 });
    /* fridge with a door that opens */
    var fr = M.gloss('#cfe3dd');
    K.box(0.06, 1.8, 0.66, fr, [1.34, 0.9, -3.2]); K.box(0.06, 1.8, 0.66, fr, [2.1, 0.9, -3.2]); K.box(0.82, 0.06, 0.66, fr, [1.72, 1.8, -3.2]); K.box(0.82, 0.12, 0.66, fr, [1.72, 0.06, -3.2]); K.box(0.82, 1.8, 0.05, M.white(), [1.72, 0.9, -3.52]);
    [0.5, 0.92, 1.34].forEach(function (y) { K.box(0.7, 0.015, 0.55, M.glass('#d8efff', 0.35), [1.72, y, -3.22]); });
    [['#f4f5f4', 0.05, 0.24, 1.5, 0.63], ['#f29b38', 0.045, 0.2, 1.68, 0.61], ['#d8342f', 0.07, 0.11, 1.92, 0.57], ['#f2c14e', 0.075, 0.09, 1.55, 1.0], ['#57a14d', 0.09, 0.12, 1.85, 1.01], ['#7bc96f', 0.08, 0.16, 1.6, 1.43], ['#e86a8a', 0.055, 0.2, 1.9, 1.45]].forEach(function (f) { K.cyl(f[1], f[1], f[2], M.gloss(f[0]), [f[3], f[4], -3.2]); });
    var door = K.group([2.13, 0, -2.86]);
    K.box(0.84, 1.8, 0.07, fr, [-0.42, 0.9, 0.035], { p: door, r: 0.03 }); K.box(0.035, 0.6, 0.05, M.chrome(), [-0.74, 1.1, 0.09], { p: door });
    var cold = K.steam([1.72, 0.55, -2.8], function () { return st.fridge ? 0.5 : 0; }, { h: -0.5, r: 0.28, n: 30, size: 0.2, o: 0.3, color: '#dff1ff' });
    solid(1.3, 0, -3.6, 2.15, 1.85, -2.82);

    /* ---------- models from the encyclopedia, living here ---------- */
    var props = {}, blockers = [];
    function prop(id, height, pos, ry, extra) {
      var it = H.byId[id];
      if (!it) return null;
      var PK = new H.Kit();
      PK.room = function () {}; PK.mains = function (a, path) { return path; }; PK.label = function () {};
      var PS = { t: 0, dt: 0, step: 0, f: 0, n: it.steps.length, v: it.ctrl.min, on: false, k: 0, xray: false, force: true };
      try { it.build(PK, PS); } catch (e) { console.error(id, e); return null; }
      PK.root.updateMatrixWorld(true);
      var box = new T.Box3(), tmp = new T.Box3();
      PK.root.traverse(function (o) { if (o.isMesh && o.visible && !(o.material && o.material.transparent && o.material.opacity < 0.3)) { tmp.setFromObject(o); if (isFinite(tmp.min.x)) box.union(tmp); } });
      var k = height / Math.max(0.5, extra && extra.h || box.max.y);
      var g = new T.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.y = ry || 0;
      PK.root.scale.setScalar(k); g.add(PK.root); K.root.add(g);
      PK.root.traverse(function (o) {
        if (o.isPoints) o.material.size *= k;
        if (o.isMesh && o.castShadow) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * k < 0.045) o.castShadow = false; }
      });
      var p = { it: it, K: PK, S: PS, g: g, w: { K: PK, xray: false } };
      props[id] = p;
      return p;
    }
    prop('tv', 1.25, [-4.25, 0, 0.2], PI / 2);
    prop('stand-fan', 1.3, [-3.85, 0, 2.25], PI * 0.68);
    prop('air-purifier', 0.62, [-0.75, 0, -3.2], 0);
    prop('kettle', 0.3, [4.22, 0.91, -2.55], -PI / 2);
    prop('toaster', 0.23, [4.22, 0.91, -1.95], -PI / 2);
    prop('rice-cooker', 0.3, [4.22, 0.91, -1.1], -PI / 2);
    prop('microwave', 0.34, [4.22, 0.91, -0.15], -PI / 2);
    prop('washing-machine', 0.86, [4.18, 0, 2.3], -PI / 2);
    solid(-4.6, 0, -0.55, -3.95, 1.15, 0.95); solid(-4.15, 0, 1.95, -3.55, 1.3, 2.55); solid(-1.0, 0, -3.5, -0.5, 0.62, -2.95); solid(3.85, 0, 1.9, 4.6, 0.86, 2.7);
    /* cup */
    var cup = K.group([3.98, 0.91, -2.28]);
    K.cyl(0.045, 0.035, 0.09, M.ceramic('#fbfaf6'), [0, 0.045, 0], { p: cup, open: true }); K.torus(0.025, 0.007, M.ceramic('#fbfaf6'), [-0.05, 0.048, 0], { p: cup });
    var tea = K.cyl(0.041, 0.041, 0.005, M.gloss('#a9642a'), [0, 0.07, 0], { p: cup });
    K.steam([3.98, 1.0, -2.28], function () { return st.cup ? 0.45 : 0; }, { h: 0.25, r: 0.02, n: 16, size: 0.06, o: 0.4 });

    /* ---------- wiring inside the walls (X-ray) ---------- */
    var wires = K.group();
    K.onlyXray(wires);
    function wire(pts, live) {
      K.tube(pts, 0.012, M.glow('#c0392b', 0.5), { p: wires, sharp: true, cast: false });
      var f = K.flow(pts, { color: '#ffd000', size: 0.1, speed: 1.1, when: function () { return goggles && st.main && live(); }, p: wires });
      return f;
    }
    var DB = [-0.3, 1.82, 3.58];
    wire([DB, [-0.3, 2.85, 3.58], [-1.0, 2.99, 2.5], [-1.0, 2.99, 0.4]], function () { return st.light; });
    wire([DB, [-0.3, 2.9, 3.58], [-2.4, 2.99, 2.0], [-2.4, 2.99, 0.2], [-2.4, 2.8, 0.2]], function () { return st.fan > 0; });
    wire([DB, [-0.3, 2.95, 3.58], [2.9, 2.99, 2.0], [2.9, 2.99, -0.6]], function () { return st.light; });
    wire([DB, [-0.3, 2.8, 3.58], [-4.58, 2.8, 3.58], [-4.58, 2.8, 0.2], [-4.58, 0.35, 0.2]], function () { return st.tv; });
    wire([DB, [-0.3, 2.75, 3.58], [-4.58, 2.75, 3.58], [-4.58, 2.75, -2.6], [-4.58, 0.3, -2.6], [-4.05, 0.05, -2.6]], function () { return st.lamp > 0; });
    wire([DB, [-0.3, 2.7, 3.58], [-4.58, 2.7, 3.58], [-4.58, 2.7, -3.58], [0.55, 2.7, -3.58], [0.55, 2.55, -3.5]], function () { return st.ac; });
    wire([DB, [-0.3, 0.3, 3.58], [4.58, 0.3, 3.58], [4.58, 0.3, 2.3], [4.3, 0.3, 2.3]], function () { return st.washer; });
    wire([DB, [-0.3, 2.65, 3.58], [4.58, 2.65, 3.58], [4.58, 2.65, -2.2], [4.58, 1.12, -2.2]], function () { return !st.strip && (st.kettle > 0 || st.iron || st.toast > 0); });
    wire([DB, [-0.3, 2.6, 3.58], [4.58, 2.6, 3.58], [4.58, 2.6, -0.6], [4.58, 1.1, -0.6], [4.4, 1.0, -0.4]], function () { return st.micro > 0 || st.rice > 0; });

    /* ---------- loose things with physics ---------- */
    var balls = [];
    function ball(r, color, x, y, z, o) {
      var g = K.group([x, y, z]);
      K.ball(r, M.gloss(color), [0, 0, 0], { p: g });
      if (o === 'beach') ['#ffffff', '#2f86d8', '#f2c14e'].forEach(function (c, i) { K.torus(r * 0.985, r * 0.07, M.gloss(c), [0, 0, 0], { p: g, ry: i * PI / 3 }); });
      if (o === 'balloon') { K.cone(r * 0.18, r * 0.25, M.gloss(color), [0, -r * 1.05, 0], { p: g }); K.tube([[0, -r, 0], [0.03, -r - 0.25, 0], [-0.02, -r - 0.5, 0]], 0.004, M.matte('#666666'), { p: g, cast: false }); }
      var b = { g: g, r: r, v: new T.Vector3(), float: o === 'balloon', light: o === 'balloon' ? 3.2 : r < 0.05 ? 2.2 : 1, home: [x, y, z] };
      balls.push(b); return b;
    }
    K.cone = function (r, h, mat, pos, o) { var m = K.mesh(new T.ConeGeometry(r, h, 16), mat, pos, o); return m; };
    ball(0.19, '#e8483a', -2.9, 0.19, 1.6, 'beach'); ball(0.12, '#f2c14e', 1.0, 0.12, 0.8); ball(0.05, '#ffffff', -2.8, 0.5, -0.05); ball(0.05, '#ff8a1f', 2.2, 0.83, -0.8);
    ball(0.17, '#e86a8a', -3.3, 1.2, 1.0, 'balloon'); ball(0.17, '#4fb4ff', -1.9, 1.6, -0.9, 'balloon'); ball(0.17, '#8ad06a', -3.0, 1.9, -0.6, 'balloon');
    var papers = [];
    var paperMat = new T.MeshStandardMaterial({ color: '#fffdf4', roughness: 0.9, side: T.DoubleSide });
    for (var p = 0; p < 9; p++) {
      var pm = new T.Mesh(new T.PlaneGeometry(0.15, 0.21), paperMat);
      var hx = -2.85 + rnd(p) * 0.2, hz = -0.1 + rnd(p + 1) * 0.55, hy = 0.447 + p * 0.0022;
      pm.position.set(hx, hy, hz); pm.rotation.set(-PI / 2, 0, rnd(p + 2) * 3); pm.castShadow = true; K.root.add(pm);
      papers.push({ m: pm, v: new T.Vector3(), home: [hx, hy, hz], air: false });
    }
    /* dust floating in the sunlight */
    K.particles(140, '#fff3cf', 0.018, function (i, v, s) {
      if (st.time === 'night') return false;
      var u = H.frac(rnd(i) + s.t * 0.012 * (0.5 + rnd(i + 2)));
      v.set(-2.9 + rnd(i + 1) * 1.6 + u * 0.9 + Math.sin(s.t * 0.3 + i) * 0.08, 2.2 - u * 2.0 + Math.sin(s.t * 0.5 + i * 2) * 0.06, -3.3 + u * 2.6 + rnd(i + 3) * 0.3);
    }, { tex: 'spark', o: 0.7, add: true });

    /* ---------- power ---------- */
    function on(key) { return st.main && (key === 'kettle' || key === 'iron' || key === 'toast' ? !st.strip : true) && !!st[key]; }
    function stripWatts() { return st.strip || !st.main ? 0 : (st.kettle > 0 ? 2000 : 0) + (st.iron ? 1500 : 0) + (st.toast > 0 ? 850 : 0); }
    function watts() {
      if (!st.main) return 0;
      return stripWatts() + [0, 25, 45, 70][st.fan] + [0, 30, 42, 55][st.stand] + (st.ac ? 900 : 0) + (st.tv ? 100 : 0) + (st.light ? 36 : 0) + (st.lamp ? (st.bulb === 'inc' ? 60 : 9) : 0) + 110 + (st.washer ? 500 : 0) + (st.micro > 0 ? 1200 : 0) + (st.rice > 0 ? 600 : 0);
    }

    /* ---------- sound ---------- */
    var snd = (function () {
      var ac = null, master, noise, loops = {}, on = false, nextBird = 1, nextStep = 0, nextNote = 0, note = 0;
      function make() {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return false;
        ac = new C(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        var d = noise.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { l = l * 0.85 + (Math.random() * 2 - 1) * 0.15; d[i] = l * 3; }
        return true;
      }
      function chain(pan) { var g = ac.createGain(); g.gain.value = 0; var p = ac.createStereoPanner ? ac.createStereoPanner() : null; if (p) { g.connect(p); p.connect(master); } else g.connect(master); return { g: g, p: p }; }
      function loop(name, type, freq, q) {
        if (loops[name]) return loops[name];
        var c = chain(), src;
        if (type === 'hum') { src = ac.createOscillator(); src.type = 'sawtooth'; src.frequency.value = freq; var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = freq * 3; src.connect(lp); lp.connect(c.g); }
        else { src = ac.createBufferSource(); src.buffer = noise; src.loop = true; var f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; src.connect(f); f.connect(c.g); c.f = f; }
        src.start(); c.src = src; return (loops[name] = c);
      }
      function place(pos) {
        var dx = pos[0] - camera.position.x, dz = pos[2] - camera.position.z, dist = Math.hypot(dx, dz);
        var right = dx * Math.cos(st.yaw) - dz * Math.sin(st.yaw);
        return { a: 1 / (1 + dist * dist * 0.16), p: clamp(right / (dist + 0.4), -1, 1) };
      }
      function set(c, v, pos) { var q = pos ? place(pos) : { a: 1, p: 0 }; c.g.gain.setTargetAtTime(v * q.a, ac.currentTime, 0.08); if (c.p) c.p.pan.setTargetAtTime(q.p, ac.currentTime, 0.08); }
      function tone(f0, f1, dur, vol, type, pos, delay) {
        if (!on) return;
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0), q = pos ? place(pos) : { a: 1 };
        o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
        g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.setValueAtTime(vol * q.a, t); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
      }
      function burst(freq, dur, vol, type, pos) {
        if (!on) return;
        var s = ac.createBufferSource(); s.buffer = noise; var f = ac.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq;
        var g = ac.createGain(), t = ac.currentTime, q = pos ? place(pos) : { a: 1 }; g.gain.setValueAtTime(vol * q.a, t); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
        s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.03);
      }
      return {
        get on() { return on; },
        toggle: function (want) {
          on = want == null ? !on : want;
          if (on && !ac && !make()) on = false;
          if (ac) { if (on) ac.resume(); else ac.suspend(); }
          return on;
        },
        click: function (pos) { burst(1800, 0.05, 0.5, 'highpass', pos); },
        pop: function (pos) { burst(300, 0.35, 1.2, 'lowpass', pos); tone(160, 40, 0.25, 0.5, 'square', pos); },
        jump: function () { tone(220, 380, 0.14, 0.09, 'triangle'); },
        land: function () { burst(250, 0.14, 0.8, 'lowpass'); },
        step: function () { burst(500, 0.07, 0.28, 'lowpass'); },
        bounce: function (pos, v) { tone(240, 110, 0.09, Math.min(0.25, v * 0.08), 'sine', pos); },
        grab: function () { tone(500, 800, 0.08, 0.1, 'sine'); },
        beep: function (pos) { [0, 0.25, 0.5].forEach(function (d) { tone(2000, 2000, 0.14, 0.12, 'sine', pos, d); }); },
        win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.28, 0.16, 'triangle', null, i * 0.11); }); },
        update: function (dt, t) {
          if (!on || !ac) return;
          set(loop('ceil', 'lowpass', 600), st.main ? st.fan * 0.3 : 0, [-2.4, 2.6, 0.2]);
          set(loop('stand', 'lowpass', 900), st.main ? st.stand * 0.25 : 0, [-3.85, 1.1, 2.25]);
          set(loop('ac', 'bandpass', 900, 0.4), on_('ac') ? 0.45 : 0, [0.55, 2.4, -3.4]);
          set(loop('kettle', 'lowpass', 380), on_('kettle') ? 0.15 + st.kettle / 14 : 0, [4.2, 1, -2.55]);
          set(loop('micro', 'hum', 100), on_('micro') ? 0.16 : 0, [4.2, 1.1, -0.15]);
          set(loop('washer', 'hum', 58), on_('washer') ? 0.25 * (0.7 + 0.3 * Math.sin(t * 7)) : 0, [4.2, 0.4, 2.3]);
          set(loop('breeze', 'lowpass', 260), st.window ? 0.12 : 0.025, [-2.1, 1.6, -3.6]);
          if (on_('kettle') && st.kettle > 2 && Math.random() < 0.45) tone(150 + Math.random() * 300, 520, 0.05, 0.1, 'sine', [4.2, 1, -2.55]);
          if (on_('iron') && Math.random() < 0.02) burst(3000, 0.25, 0.12, 'highpass', [2.6, 0.9, 1.6]);
          if (on_('tv') && t > nextNote) { var m = [523, 659, 784, 659, 587, 740, 880, 740]; nextNote = t + 0.3; var f = m[note++ % 8]; tone(f, f, 0.26, 0.09, 'triangle', [-4.2, 1, 0.2]); }
          if (t > nextBird) {
            if (st.time === 'night') { for (var i = 0; i < 5; i++) tone(4200, 4100, 0.035, st.window ? 0.04 : 0.008, 'sine', [-2.1, 1.6, -3.6], i * 0.07); nextBird = t + 0.9; }
            else { var b = 1900 + Math.random() * 1400; tone(b, b * 1.4, 0.09, st.window ? 0.07 : 0.012, 'sine', [-2.1, 2, -3.6]); tone(b * 1.2, b * 0.9, 0.12, st.window ? 0.06 : 0.01, 'sine', [-2.1, 2, -3.6], 0.13); nextBird = t + 1.5 + Math.random() * 3.5; }
          }
        },
        walk: function (t) { if (on && t > nextStep) { nextStep = t + 0.36; this.step(); } },
        close: function () { if (ac) ac.close(); ac = null; on = false; }
      };
    })();
    function on_(k) { return on(k); }

    /* ---------- time of day ---------- */
    var TIMES = {
      day: { sky: ['#6fb6f2', '#cfe9ff', '#f4f7e8'], sun: '#fff0d0', si: 2.1, hemi: 0.5, hc: '#dcecff', fill: 0.3, exp: 0.95, env: 0.75, disc: '#fff3b0', sunpos: [-3.5, 7.5, -10] },
      evening: { sky: ['#41529a', '#e78a6a', '#ffd08a'], sun: '#ff9a4a', si: 1.9, hemi: 0.3, hc: '#ffb894', fill: 0.14, exp: 0.95, env: 0.42, disc: '#ff9a4a', sunpos: [-6, 4, -10] },
      night: { sky: ['#0b1230', '#1c2a55', '#34406a'], sun: '#8fa8ff', si: 0.35, hemi: 0.13, hc: '#5f74b8', fill: 0.04, exp: 0.95, env: 0.13, disc: '#dfe8ff', sunpos: [-3, 7, -10] }
    };
    var envMats = [];
    function collectMats() { var seen = new Set(); scene.traverse(function (o) { var m = o.material; if (m && m.isMeshStandardMaterial && !seen.has(m)) { seen.add(m); envMats.push([m, m.envMapIntensity]); } }); }
    function setTime(name) {
      st.time = name; var q = TIMES[name];
      var g = skyCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, q.sky[0]); gr.addColorStop(0.55, q.sky[1]); gr.addColorStop(0.75, q.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 32, 256);
      if (name === 'night') for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + rnd(i) + ')'; g.fillRect(rnd(i + 1) * 32, rnd(i + 2) * 120, 0.6, 1); }
      skyTex.needsUpdate = true;
      sun.color.set(q.sun); sun.intensity = q.si; sun.position.set(q.sunpos[0], q.sunpos[1], q.sunpos[2]);
      hemi.intensity = q.hemi; hemi.color.set(q.hc); fill.intensity = q.fill;
      envMats.forEach(function (e) { e[0].envMapIntensity = e[1] * q.env; });
      sunDisc.material.color.set(q.disc); sunDisc.position.y = name === 'evening' ? 3.6 : 6.2;
      ground.material.color.set(name === 'night' ? '#1d3326' : name === 'evening' ? '#7d8a48' : '#6fa552');
      shadowDirty = 3;
    }

    /* ---------- things you can touch ---------- */
    var acts = [];
    function act(id, name, pos, r, verb, fn, item) { acts.push({ id: id, n: name, p: new T.Vector3(pos[0], pos[1], pos[2]), r: r, verb: verb, fn: fn, item: item }); }
    function power() { if (!st.main) { toast('总开关关着呢|The main switch is off'); return false; } return true; }
    act('window', '窗户|Window', [-2.1, 1.65, -3.55], 0.75, function () { return st.window ? '关窗|Close' : '开窗|Open'; }, function () { st.window = !st.window; snd.click(); });
    act('curtain', '窗帘|Curtain', [-3.05, 1.5, -3.4], 0.4, function () { return st.curtain ? '拉上|Draw' : '拉开|Open'; }, function () { st.curtain = !st.curtain; snd.grab(); shadowDirty = 80; });
    act('switch', '电灯开关|Light switch', [0.55, 1.3, 3.55], 0.16, function () { return st.light ? '关灯|Lights off' : '开灯|Lights on'; }, function () { st.light = !st.light; snd.click([0.55, 1.3, 3.55]); if (st.light) power(); }, 'light-switch');
    act('reg', '吊扇调速器|Fan regulator', [0.85, 1.3, 3.55], 0.16, function () { return '风速 ' + (st.fan + 1) % 4 + '|Speed ' + (st.fan + 1) % 4; }, function () { st.fan = (st.fan + 1) % 4; snd.click(); if (st.fan) power(); }, 'ceiling-fan');
    act('fan', '吊扇|Ceiling fan', [-2.4, 2.6, 0.2], 0.55, function () { return '风速 ' + (st.fan + 1) % 4 + '|Speed ' + (st.fan + 1) % 4; }, function () { st.fan = (st.fan + 1) % 4; snd.click(); if (st.fan) power(); }, 'ceiling-fan');
    act('stand', '落地扇|Stand fan', [-3.85, 1.0, 2.25], 0.4, function () { return '风速 ' + (st.stand + 1) % 4 + '|Speed ' + (st.stand + 1) % 4; }, function () { st.stand = (st.stand + 1) % 4; snd.click(); if (st.stand) power(); }, 'stand-fan');
    function acToggle() { st.ac = !st.ac; snd.beep([0.55, 2.4, -3.4]); if (st.ac) power(); }
    act('ac', '冷气机|Air-con', [0.55, 2.42, -3.4], 0.5, function () { return st.ac ? '关冷气|Off' : '开冷气|On'; }, acToggle, 'air-conditioner');
    act('remote', '冷气遥控器|Air-con remote', [-2.65, 0.47, 0.5], 0.13, function () { return st.ac ? '关冷气|Off' : '开冷气|On'; }, acToggle, 'remote');
    act('tv', '电视机|Television', [-4.25, 0.85, 0.2], 0.6, function () { return st.tv ? '关电视|Off' : '看电视|On'; }, function () { st.tv = !st.tv; snd.click(); if (st.tv) power(); }, 'tv');
    act('lamp', '立灯|Floor lamp', [-4.05, 1.55, -2.6], 0.4, function () { return !st.lamp ? '开灯|Turn on' : st.bulb === 'inc' ? '换成 LED|Fit an LED bulb' : '关灯|Turn off'; }, function () {
      if (!st.lamp) { st.lamp = 1; power(); }
      else if (st.bulb === 'inc') { st.bulb = 'led'; toast('换灯泡前，现实中要先关电。|In real life, switch off before changing a bulb.'); }
      else { st.lamp = 0; st.bulb = 'inc'; }
      snd.click();
    }, 'led-bulb');
    act('kettle', '电热水壶|Kettle', [4.2, 1.07, -2.55], 0.2, function () { return st.kettle > 0 ? '关掉|Switch off' : '烧水|Boil'; }, function () {
      if (st.kettle > 0) st.kettle = 0; else { if (!power()) return; if (st.strip) { toast('排插跳掉了，先复位。|The strip has tripped. Reset it first.'); return; } st.kettle = 0.01; st.boiled = false; }
      snd.click([4.2, 1, -2.55]); checkStrip();
    }, 'kettle');
    act('cup', '杯子|Cup', [3.98, 0.98, -2.28], 0.11, function () { return st.boiled ? '泡茶|Make tea' : '等水开|Boil water first'; }, function () { if (!st.boiled) { toast('先把水烧开。|Boil the water first.'); return; } st.cup = true; snd.grab(); toast('小心烫！现实中请大人倒热水。|Hot! In real life ask an adult to pour.'); });
    act('toaster', '烤面包机|Toaster', [4.2, 1.02, -1.95], 0.19, function () { return st.toast > 0 ? '弹起|Pop up' : '烤面包|Toast'; }, function () { if (st.toast > 0) st.toast = 0; else { if (!power() || st.strip) return; st.toast = 0.01; } snd.click(); checkStrip(); }, 'toaster');
    act('strip', '排插|Power strip', [4.53, 1.09, -2.1], 0.25, function () { return st.strip ? '复位|Reset' : '已接通|OK'; }, function () {
      if (!st.strip) { toast('这个排插上接着水壶、面包机和熨斗。|Kettle, toaster and iron all share this strip.'); return; }
      st.strip = false; snd.click(); if (stripWatts() > 3000) { trip(); return; }
    }, 'extension-socket');
    act('iron', '熨斗|Iron', [2.55, 0.95, 1.6], 0.24, function () { return st.iron ? '关熨斗|Off' : '开熨斗|On'; }, function () { st.iron = !st.iron; snd.click(); if (st.iron) { power(); } checkStrip(); }, 'iron');
    act('rice', '电饭煲|Rice cooker', [4.2, 1.07, -1.1], 0.22, function () { return st.rice > 0 ? '关掉|Off' : '煮饭|Cook'; }, function () { if (st.rice > 0) st.rice = 0; else { if (!power()) return; st.rice = 0.01; } snd.click(); }, 'rice-cooker');
    act('micro', '微波炉|Microwave', [4.2, 1.08, -0.15], 0.3, function () { return st.micro > 0 ? '停|Stop' : '加热|Start'; }, function () { if (st.micro > 0) st.micro = 0; else { if (!power()) return; st.micro = 0.01; } snd.click(); }, 'microwave');
    act('fridge', '冰箱|Fridge', [1.72, 1.1, -2.85], 0.5, function () { return st.fridge ? '关门|Close' : '开门|Open'; }, function () { st.fridge = !st.fridge; snd.grab(); shadowDirty = 60; }, 'fridge');
    act('washer', '洗衣机|Washing machine', [4.0, 0.5, 2.3], 0.45, function () { return st.washer ? '停|Stop' : '洗衣|Start'; }, function () { st.washer = !st.washer; snd.click(); if (st.washer) power(); }, 'washing-machine');
    act('purifier', '空气净化器|Air purifier', [-0.75, 0.4, -3.2], 0.3, function () { return '细看|Look inside'; }, function () { inspect('air-purifier'); }, 'air-purifier');
    act('db', '电箱|Fuse box', [-0.3, 1.65, 3.5], 0.3, function () { return st.main ? '关总开关|Main off' : '开总开关|Main on'; }, function () {
      st.main = !st.main; snd.pop([-0.3, 1.65, 3.5]);
      if (!st.main) { st.kettle = 0; st.toast = 0; st.micro = 0; st.rice = 0; }
    }, 'circuit-breaker');
    function trip() { st.strip = true; st.tripped = true; spark = 1; snd.pop([4.5, 1.1, -2.2]); shake = 0.35; toast('啪！超过 3000 瓦，排插跳掉了。|Pop! Over 3000 W: the strip cut out.'); }
    function checkStrip() { if (!st.strip && stripWatts() > 3000) trip(); }

    /* ---------- missions ---------- */
    function cur() { return MISSIONS[st.mission]; }
    function startMission(i) {
      st.mission = i; st.step = 0;
      var m = MISSIONS[i];
      if (m.id === 'cool') { st.fan = 0; st.ac = false; st.window = true; st.temp = 32; if (st.time === 'night') setTime('day'); }
      if (m.id === 'tea') { st.cup = false; st.boiled = false; st.kettle = 0; st.strip = false; st.iron = false; }
      if (m.id === 'night') { st.light = false; st.lamp = 0; st.bulb = 'inc'; st.main = true; setTime('night'); }
      if (m.id === 'overload') { st.kettle = 0; st.iron = false; st.toast = 0; st.strip = false; st.tripped = false; st.main = true; }
      if (m.id === 'wires') { st.main = true; if (goggles) setGoggles(false); }
      drawMission();
    }
    /* a step is done when the house is in that state, whatever order things were touched in */
    var GOALS = {
      cool: [function () { return on('fan'); }, function () { return !st.window; }, function () { return on('ac'); }],
      tea: [function () { return st.kettle > 0 || st.boiled; }, function () { return st.boiled; }, function () { return st.cup; }],
      night: [function () { return on('light'); }, function () { return on('lamp'); }, function () { return on('lamp') && st.bulb === 'led'; }],
      overload: [function () { return st.kettle > 0; }, function () { return st.tripped; }, function () { return st.tripped && !st.strip; }],
      wires: [function () { return goggles; }, function () { return !st.main; }, function () { return st.main; }]
    };
    function check() {
      var m = cur(); if (!entered || !m || st.step >= m.steps.length) return;
      var was = st.step;
      while (st.step < m.steps.length && GOALS[m.id][st.step]()) st.step++;
      if (st.step === was) return;
      if (st.step >= m.steps.length) { st.done[m.id] = true; snd.win(); confetti = 1; showCard(m); } else snd.grab();
      drawMission();
    }

    /* ---------- heads-up display ---------- */
    var hud = document.createElement('div');
    hud.className = 'hud';
    hud.innerHTML =
      '<div class="h-top"><button type="button" class="h-mission" aria-label="Missions"></button>' +
      '<div class="h-tools"><button type="button" class="h-exp">⛶<small>' + B('放大|Expand') + '</small></button><button type="button" class="h-snd">🔇<small>' + B('声音|Sound') + '</small></button><button type="button" class="h-xray">🥽<small>' + B('X光|X-ray') + '</small></button><button type="button" class="h-time">🌗<small>' + B('时间|Time') + '</small></button></div></div>' +
      '<div class="h-info"><span class="h-watt"></span><span class="h-temp"></span></div>' +
      '<div class="h-cross"></div><div class="h-name" hidden></div><div class="h-toast" hidden></div>' +
      '<div class="h-stick" aria-label="Walk"><i></i></div>' +
      '<div class="h-btns"><button type="button" class="h-use" hidden></button><button type="button" class="h-jump">⤴<small>' + B('跳|Jump') + '</small></button></div>' +
      '<button type="button" class="h-full3d" hidden></button>' +
      '<div class="h-card" hidden></div>' +
      '<div class="h-intro"><h2>' + B('走进我的家|Step inside my home') + '</h2><p>' + B('走一走、跳一跳、开关电器，完成 5 个任务。|Walk, jump, switch things on, and finish 5 missions.') + '</p><button type="button" class="h-enter">▶ ' + B('进入|Enter') + '</button><small>' + B('左手走路，右手拖动看四周，点东西来操作。|Left thumb walks, right thumb looks around, tap things to use them.') + '</small></div>';
    var el = R.domElement;
    el.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y';
    host.append(el, hud);
    function q(s) { return hud.querySelector(s); }
    var toastT = 0;
    function toast(msg) { var t = q('.h-toast'); t.innerHTML = B(msg); t.hidden = false; toastT = 3.8; }
    function drawMission() {
      var m = cur(), btn = q('.h-mission');
      var allDone = MISSIONS.every(function (x) { return st.done[x.id]; });
      var done = st.step >= m.steps.length;
      btn.innerHTML = '<b>' + m.e + ' ' + B(m.n) + '</b><span>' + (done ? (allDone ? B('全部完成 🏆|All done 🏆') : B('完成 ✓ 点这里选下一个|Done ✓ Tap for the next')) : B(m.steps[st.step][0])) + '</span><i>' + m.steps.map(function (s, i) { return '<u class="' + (i < st.step ? 'on' : '') + '"></u>'; }).join('') + '</i>';
    }
    function openList() {
      var c = q('.h-card'); c.hidden = false;
      c.innerHTML = '<h3>' + B('任务|Missions') + '</h3>' + MISSIONS.map(function (m, i) { return '<button type="button" data-m="' + i + '">' + m.e + ' ' + B(m.n) + (st.done[m.id] ? ' ✅' : '') + '</button>'; }).join('') + '<button type="button" class="h-x">✕ ' + B('返回|Back') + '</button>';
      c.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { startMission(+b.dataset.m); c.hidden = true; }; });
      c.querySelector('.h-x').onclick = function () { c.hidden = true; };
    }
    function showCard(m) {
      var c = q('.h-card'); c.hidden = false;
      var next = MISSIONS.findIndex(function (x) { return !st.done[x.id]; });
      c.innerHTML = '<h3>🎉 ' + B('任务完成|Mission complete') + '</h3><p>' + B(m.lesson) + '</p>' + (next >= 0 ? '<button type="button" class="h-next">' + B('下一个任务|Next mission') + ': ' + MISSIONS[next].e + '</button>' : '<p>🏆 ' + B('你完成了全部任务！|You finished every mission!') + '</p>') + '<button type="button" class="h-x">' + B('继续玩|Keep playing') + '</button>';
      var n = c.querySelector('.h-next'); if (n) n.onclick = function () { startMission(next); c.hidden = true; };
      c.querySelector('.h-x').onclick = function () { c.hidden = true; };
    }
    function inspect(id) { save(); ui.inspect(id); }

    /* mission marker: a bobbing arrow over the next thing to touch */
    var marker = new T.Group();
    var mk = new T.Mesh(new T.ConeGeometry(0.07, 0.16, 18), new T.MeshBasicMaterial({ color: '#ffcf1f', toneMapped: false, depthTest: false, transparent: true }));
    mk.rotation.x = PI; mk.renderOrder = 20; marker.add(mk); scene.add(marker);

    var confetti = 0;
    var cf = [];
    ['#ff5a5f', '#ffcf1f', '#2fbf71', '#2f86d8'].forEach(function (col, c) {
      var p = K.particles(50, col, 0.06, function (i, v) { if (confetti <= 0) return false; var u = 1 - confetti, a = rnd(i + c * 77) * 6.283, r = 0.2 + rnd(i + c + 3) * 1.1; v.set(front.x + Math.cos(a) * r * u * 1.6, front.y + 0.5 + Math.sin(rnd(i + 9) * PI) * u * 1.4 - u * u * 1.8, front.z + Math.sin(a) * r * u * 1.6); }, { tex: 'soft', o: 1 });
      cf.push(p);
    });

    /* ---------- player ---------- */
    var START = [0.3, 0, 2.55];
    var me = { p: new T.Vector3().fromArray(st.pos || START), vy: 0, ground: true, bob: 0 };
    var front = new T.Vector3(), shake = 0, held = null;
    var stick = { x: 0, y: 0, id: null }, look = { id: null, x: 0, y: 0, moved: 0, t: 0 }, keys = {};
    var EYE = 1.5, RAD = 0.24;
    function overlaps(c, x, y, z) { return x + RAD > c.a[0] && x - RAD < c.b[0] && z + RAD > c.a[2] && z - RAD < c.b[2] && y < c.b[1] - 0.001 && y + 1.6 > c.a[1]; }
    function blocked(x, y, z) { for (var i = 0; i < colliders.length; i++) if (overlaps(colliders[i], x, y, z)) return true; return false; }
    function floorAt(x, y, z) { var h = 0; for (var i = 0; i < colliders.length; i++) { var c = colliders[i]; if (x + RAD * 0.6 > c.a[0] && x - RAD * 0.6 < c.b[0] && z + RAD * 0.6 > c.a[2] && z - RAD * 0.6 < c.b[2] && c.b[1] <= y + 0.12 && c.b[1] > h) h = c.b[1]; } return h; }
    function jump() { if (me.ground && entered) { me.vy = 4.1; me.ground = false; snd.jump(); } }
    function movePlayer(dt) {
      var fx = stick.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      var fy = stick.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      var l = Math.hypot(fx, fy); if (l > 1) { fx /= l; fy /= l; }
      var sp = 2.0 * dt, s = Math.sin(st.yaw), c = Math.cos(st.yaw);
      var dx = (-s * fy + c * fx) * sp, dz = (-c * fy - s * fx) * sp;
      var y = me.p.y;
      if (dx && !blocked(me.p.x + dx, y + 0.02, me.p.z)) me.p.x += dx;
      if (dz && !blocked(me.p.x, y + 0.02, me.p.z + dz)) me.p.z += dz;
      me.vy -= 11 * dt;
      var ny = me.p.y + me.vy * dt, fl = floorAt(me.p.x, me.p.y, me.p.z);
      if (ny <= fl && me.vy <= 0) { if (!me.ground && me.vy < -1.5) snd.land(); ny = fl; me.vy = 0; me.ground = true; } else me.ground = false;
      me.p.y = clamp(ny, 0, 3 - 1.62);
      if (l > 0.15 && me.ground) { me.bob += dt * 9 * Math.min(1, l); snd.walk(S.t); }
    }

    /* ---------- loose things ---------- */
    var W = new T.Vector3();
    function windAt(x, y, z, out) {
      out.set(0, 0, 0);
      if (!st.main) return out;
      if (st.fan) { var dx = x + 2.4, dz = z - 0.2, r = Math.hypot(dx, dz); if (r < 2.1 && y < 2.55) { var k = st.fan / 3 * (1 - r / 2.1); out.x += dx / (r + 0.2) * k * 3.2 - dz * k * 1.4; out.z += dz / (r + 0.2) * k * 3.2 + dx * k * 1.4; out.y -= y > 0.9 ? k * 1.6 : -k * 0.6; } }
      if (st.stand) { var sx = -3.85, sz = 2.25, ex = x - sx, ez = z - sz, ux = 0.844, uz = -0.536, along = ex * ux + ez * uz, side = Math.abs(ex * -uz + ez * ux); if (along > 0 && along < 3.5 && side < 0.7 && y < 1.9) { var k2 = st.stand / 3 * (1 - along / 3.5) * 5; out.x += ux * k2; out.z += uz * k2; } }
      if (st.ac && z < -1.2 && Math.abs(x - 0.55) < 1) { out.z += 1.2; out.y -= 0.4; }
      return out;
    }
    function moveBalls(dt) {
      balls.forEach(function (b) {
        if (b === held) return;
        var p = b.g.position, v = b.v;
        windAt(p.x, p.y, p.z, W);
        v.addScaledVector(W, dt * b.light);
        if (b.float) { v.y += (0.25 + Math.sin(S.t * 1.3 + b.home[0]) * 0.15) * dt; v.multiplyScalar(Math.pow(0.45, dt)); }
        else { v.y -= 9.8 * dt; }
        /* walking into it */
        var ex = p.x - me.p.x, ez = p.z - me.p.z, d = Math.hypot(ex, ez);
        if (d < RAD + b.r && p.y > me.p.y - b.r && p.y < me.p.y + 1.7) { var push = b.float ? 1.2 : 2.2; v.x += ex / (d + 0.01) * push * dt * 8; v.z += ez / (d + 0.01) * push * dt * 8; if (!b.float) v.y += 1.2 * dt * 8; }
        var n = p.clone().addScaledVector(v, dt);
        if (n.y < b.r) { n.y = b.r; if (v.y < -0.6) { snd.bounce([n.x, n.y, n.z], -v.y); v.y = -v.y * 0.66; } else v.y = 0; v.x *= Math.pow(0.35, dt); v.z *= Math.pow(0.35, dt); }
        if (n.y > 3 - b.r) { n.y = 3 - b.r; v.y = -Math.abs(v.y) * 0.3; }
        for (var i = 0; i < colliders.length; i++) {
          var c = colliders[i];
          var cx = clamp(n.x, c.a[0], c.b[0]), cy = clamp(n.y, c.a[1], c.b[1]), cz = clamp(n.z, c.a[2], c.b[2]);
          var qx = n.x - cx, qy = n.y - cy, qz = n.z - cz, qd = Math.hypot(qx, qy, qz);
          if (qd < b.r && qd > 1e-5) {
            qx /= qd; qy /= qd; qz /= qd; n.x = cx + qx * b.r; n.y = cy + qy * b.r; n.z = cz + qz * b.r;
            var vn = v.x * qx + v.y * qy + v.z * qz;
            if (vn < 0) { if (vn < -0.8) snd.bounce([n.x, n.y, n.z], -vn); v.x -= 1.65 * vn * qx; v.y -= 1.65 * vn * qy; v.z -= 1.65 * vn * qz; }
          }
        }
        if (!isFinite(n.x + n.y + n.z) || Math.abs(n.x) > 4.7 || Math.abs(n.z) > 3.7) { n.fromArray(b.home); v.set(0, 0, 0); }
        b.g.rotation.x += v.z * dt / b.r * (b.float ? 0.02 : 1); b.g.rotation.z -= v.x * dt / b.r * (b.float ? 0.02 : 1);
        if (b.float) { b.g.rotation.x *= 0.96; b.g.rotation.z *= 0.96; }
        p.copy(n);
      });
      if (held) { held.g.position.set(camera.position.x + front.x, camera.position.y - 0.25 + front.y, camera.position.z + front.z).sub(camera.position).multiplyScalar(0.7).add(camera.position); }
      papers.forEach(function (o, i) {
        var p = o.m.position;
        windAt(p.x, p.y + 0.05, p.z, W);
        var w = W.length();
        if (!o.air && w > 1.0 + i * 0.12) { o.air = true; o.v.set(W.x * 0.3, 0.9 + rnd(i) * 0.8, W.z * 0.3); shadowDirty = 120; }
        if (!o.air) return;
        o.v.addScaledVector(W, dt * 1.2); o.v.y -= 2.2 * dt; o.v.multiplyScalar(Math.pow(0.3, dt));
        o.v.x += Math.sin(S.t * 5 + i * 2) * dt * 1.5; o.v.z += Math.cos(S.t * 4 + i) * dt * 1.5;
        p.addScaledVector(o.v, dt);
        o.m.rotation.x = -PI / 2 + Math.sin(S.t * 6 + i) * 0.9; o.m.rotation.y = Math.cos(S.t * 4 + i) * 0.6; o.m.rotation.z += dt * 2;
        p.x = clamp(p.x, -4.45, 4.45); p.z = clamp(p.z, -3.45, 3.45);
        if (p.y > 2.9) { p.y = 2.9; o.v.y = -0.2; }
        var fl = p.x > -3.05 && p.x < -2.45 && p.z > -0.3 && p.z < 0.7 && p.y > 0.4 ? 0.447 : 0.025 + i * 0.001;
        if (p.y < fl) { p.y = fl; o.v.set(0, 0, 0); o.air = false; o.m.rotation.set(-PI / 2, 0, o.m.rotation.z); }
      });
    }
    function grab() {
      if (held) { held.v.copy(front).multiplyScalar(held.float ? 1.5 : 5.2); held.v.y += held.float ? 0.3 : 1.6; held = null; snd.jump(); return true; }
      return false;
    }
    balls.forEach(function (b) {
      var a = { id: 'ball', n: b.float ? '气球|Balloon' : '球|Ball', p: b.g.position, r: Math.max(0.14, b.r), verb: function () { return '拿起|Pick up'; }, fn: function () { held = b; b.v.set(0, 0, 0); snd.grab(); } };
      acts.push(a);
    });

    /* ---------- what am I looking at? ---------- */
    var ray = new T.Raycaster(), ndc = new T.Vector2(), target = null;
    function find(x, y) {
      ndc.set(x, y); ray.setFromCamera(ndc, camera);
      var best = null, bs = 1e9;
      for (var i = 0; i < acts.length; i++) {
        var a = acts[i], along = a.p.clone().sub(ray.ray.origin).dot(ray.ray.direction);
        if (along < 0.15 || along > 4.2) continue;
        var off = ray.ray.distanceToPoint(a.p), lim = a.r + 0.04 * along;
        if (off > lim) continue;
        var score = off / lim + along * 0.12;
        if (score < bs) { bs = score; best = a; }
      }
      return best;
    }
    function use(a) {
      if (held) { grab(); return; }
      if (a) { a.fn(); hudDirty = true; shadowDirty = Math.max(shadowDirty, 3); }
    }

    /* ---------- input ---------- */
    var entered = false, intro = 0;
    var stickEl = q('.h-stick'), knob = stickEl.firstChild;
    function stickMove(e) {
      var r = stickEl.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), l = Math.hypot(dx, dy), m = r.width / 2 - 14;
      if (l > m) { dx *= m / l; dy *= m / l; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; stick.x = dx / m; stick.y = -dy / m;
    }
    function stickEnd() { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; }
    stickEl.onpointerdown = function (e) { e.preventDefault(); stick.id = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch (x) {} stickMove(e); };
    stickEl.onpointermove = function (e) { if (e.pointerId === stick.id) stickMove(e); };
    stickEl.onpointerup = stickEl.onpointercancel = stickEl.onlostpointercapture = stickEnd;
    el.onpointerdown = function (e) { if (look.id != null) return; look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.moved = 0; look.t = e.timeStamp; try { el.setPointerCapture(e.pointerId); } catch (x) {} };
    el.onpointermove = function (e) {
      if (e.pointerId !== look.id) return;
      var dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
      if (!entered) return;
      var k = 2.6 / Math.max(320, Math.min(el.clientWidth, el.clientHeight));
      st.yaw += dx * k; st.pitch = clamp(st.pitch + dy * k, -1.25, 1.25);
    };
    el.onpointerup = function (e) {
      if (e.pointerId !== look.id) return; look.id = null;
      if (entered && look.moved < 14 && e.timeStamp - look.t < 600) {
        var r = el.getBoundingClientRect();
        var a = find((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
        use(a);
      }
    };
    el.onpointercancel = el.onlostpointercapture = function (e) { if (e.pointerId === look.id) look.id = null; };
    function onKey(e) {
      if (e.type === 'keyup') { keys[e.code] = false; return; }
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.code === 'Space' && entered) { e.preventDefault(); jump(); }
      else if (e.code === 'KeyE' && entered) use(target);
      else if (/^Arrow/.test(e.code) && entered) { e.preventDefault(); keys[e.code] = true; }
      else keys[e.code] = true;
    }
    function onBlur() { keys = {}; stickEnd(); look.id = null; }
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey); window.addEventListener('blur', onBlur);
    q('.h-jump').onpointerdown = function (e) { e.preventDefault(); jump(); };
    q('.h-use').onclick = function () { use(target); };
    q('.h-mission').onclick = openList;
    q('.h-exp').onclick = function () { ui.expand(); };
    q('.h-snd').onclick = function () { var v = snd.toggle(); this.firstChild.textContent = v ? '🔊' : '🔇'; this.classList.toggle('on', v); };
    function setGoggles(v) {
      goggles = v; q('.h-xray').classList.toggle('on', v); hud.classList.toggle('xr', v);
      walls.forEach(function (m) { m.transparent = v; m.opacity = v ? 0.22 : 1; m.depthWrite = !v; m.needsUpdate = true; });
      for (var id in props) H.three.setXray(props[id].w, v);
      K.xrayOnly.forEach(function (o) { o.visible = v; });
      shadowDirty = 3;
    }
    q('.h-xray').onclick = function () { setGoggles(!goggles); snd.grab(); };
    q('.h-time').onclick = function () { setTime(st.time === 'day' ? 'evening' : st.time === 'evening' ? 'night' : 'day'); toast(st.time === 'day' ? '白天|Daytime' : st.time === 'evening' ? '黄昏|Evening' : '夜晚|Night'); };
    q('.h-full3d').onclick = function () { if (this.dataset.id) inspect(this.dataset.id); };
    function enter(skip) {
      if (entered) return;
      entered = true; st.entered = true; intro = skip ? 1 : 0.0001;
      q('.h-intro').hidden = true; hud.classList.add('in'); el.style.touchAction = 'none';
      drawMission();
    }
    q('.h-enter').onclick = function () { enter(false); };

    function save() { st.pos = me.p.toArray(); saved = st; }

    /* ---------- frame ---------- */
    var offscreen = false, w = 0, h = 0, raf = 0, last = performance.now(), shadowDirty = 3, hudDirty = true, ratio = Math.min(window.devicePixelRatio || 1, 1.75), slow = 0, acc = 0, hudT = 0;
    var oldRatio = R.getPixelRatio();
    function size() {
      var nw = host.clientWidth, nh = host.clientHeight;
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw; h = nh; R.setPixelRatio(ratio); R.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.8 ? 76 : w / h < 1.2 ? 68 : 58;
      camera.updateProjectionMatrix();
    }
    var tvPulse = 0, fanA = 0, standA = 0, doorA = st.fridge ? 1 : 0, curtA = st.curtain ? 0 : 1, winA = st.window ? 1 : 0, lightK = 0;
    function updateProps(dt) {
      var cfg = {
        tv: [on('tv'), null], 'stand-fan': [st.main && st.stand > 0, st.stand], 'air-purifier': [st.main, null], kettle: [on('kettle'), null], toaster: [on('toast'), null],
        'rice-cooker': [on('rice'), null], microwave: [on('micro'), null], 'washing-machine': [on('washer'), null]
      };
      for (var id in props) {
        var p = props[id], c = cfg[id], P = p.S, it = p.it, active = c[0];
        P.dt = dt; P.t += dt; P.on = active; P.xray = goggles;
        P.step = active ? P.n - 1 : 0; P.f = active ? 0.7 : 0;
        P.k += ((active ? 1 : 0) - P.k) * Math.min(1, dt * 2.5);
        if (id === 'kettle' && active) { P.step = st.kettle > 8 ? P.n - 2 : 2; P.f = clamp(st.kettle / 11); }
        var v = c[1] != null ? it.ctrl.min + (it.ctrl.max - it.ctrl.min) * c[1] / 3 : it.ctrl.val;
        P.v = active ? Math.round(v / it.ctrl.step) * it.ctrl.step : it.ctrl.min;
        var u = p.K.updates;
        for (var i = 0; i < u.length; i++) u[i](P);
        P.force = false;
      }
    }
    function step(dt) {
      S.dt = dt; S.t += dt; S.xray = goggles;
      /* timers */
      if (on('kettle')) { st.kettle += dt; if (st.kettle > 11) { st.kettle = 0; st.boiled = true; snd.click([4.2, 1, -2.55]); toast('咔哒！水开了，水壶自己关掉了。|Click! It boiled and switched itself off.'); } }
      if (on('toast')) { st.toast += dt; if (st.toast > 7) { st.toast = 0; snd.click(); toast('叮！面包好了。|Ding! Toast is ready.'); } }
      if (on('micro')) { st.micro += dt; if (st.micro > 10) { st.micro = 0; snd.beep([4.2, 1, -0.15]); } }
      if (on('rice')) { st.rice += dt; if (st.rice > 14) { st.rice = 0; snd.click(); toast('饭煮好了。|The rice is cooked.'); } }
      var goal = on('ac') ? (st.window ? 29.5 : 24) : st.window ? (st.time === 'night' ? 28 : 32) : 33;
      st.temp += (goal - st.temp) * Math.min(1, dt * 0.09);
      if (entered) movePlayer(dt);
      /* moving parts */
      fanA -= dt * (st.main ? st.fan * 4.6 : 0); fanHub.rotation.y = fanA;
      regKnob.rotation.z = st.fan * 0.9;
      doorA += ((st.fridge ? 1 : 0) - doorA) * Math.min(1, dt * 5); door.rotation.y = doorA * 1.75;
      winA += ((st.window ? 1 : 0) - winA) * Math.min(1, dt * 5);
      sashes.forEach(function (s) { s.g.position.x = lerp(s.shut, s.open, winA); });
      curtA += ((st.curtain ? 0 : 1) - curtA) * Math.min(1, dt * 3);
      windAt(-2.1, 1.4, -2.8, W);
      var breeze = (st.window ? 0.05 : 0.008) + Math.min(0.09, W.length() * 0.09) + (st.main && st.fan ? st.fan * 0.022 : 0);
      curtains.forEach(function (c) {
        var a = c.m.geometry.attributes.position, b = c.base;
        for (var i = 0; i < a.count; i++) {
          var x = b[i * 3], y = b[i * 3 + 1], low = (0.875 - y) / 1.75;
          a.array[i * 3 + 2] = Math.sin(x * 26) * 0.035 + Math.sin(S.t * (2 + st.fan) + x * 7 + y * 3 + c.x) * breeze * low * 2 + low * low * breeze * 1.6;
        }
        a.needsUpdate = true;
        if (frameN % 10 === 0) c.m.geometry.computeVertexNormals();
        c.m.position.x = c.x + c.dir * curtA * 0.52; c.m.scale.x = 1 + curtA * 0.45;
      });
      if (frameN % 15 === 0 || S.force) { var d = new Date(), sec = d.getSeconds(), mn = d.getMinutes() + sec / 60; hourH.rotation.z = (d.getHours() % 12 + mn / 60) * PI / 6; minH.rotation.z = mn * PI / 30; secH.rotation.z = sec * PI / 30; }
      rocker.rotation.x = st.light ? 0.25 : -0.25;
      mainLever.position.y = st.main ? 1.67 : 1.63; dbLed.set(st.main);
      stripLed.set(!st.strip && st.main);
      resetBtn.position.x = st.strip ? 4.522 : 4.54;
      ironLed.set(on('iron'));
      tea.visible = st.cup;
      spark = Math.max(0, spark - dt * 1.4); confetti = Math.max(0, confetti - dt * 0.55);
      moveBalls(dt);
      /* light */
      var lk = on('light') ? 1 : 0; lightK += (lk - lightK) * Math.min(1, dt * 9);
      var night = st.time === 'night' ? 1 : st.time === 'evening' ? 0.6 : 0.3;
      ceilL.intensity = lightK * 0.95 * night; ceilK.intensity = lightK * 0.85 * night;
      [dl, dk].forEach(function (d) { d.m.emissiveIntensity = lightK * 1.6; d.g.material.opacity = lightK * 0.55; });
      var lamp = st.main && st.lamp, inc = st.bulb === 'inc';
      incG.visible = inc; ledG.visible = !inc;
      lampL.intensity = lamp ? (inc ? 0.9 : 1.0) * Math.max(0.45, night) : 0; lampL.color.set(inc ? '#ffa347' : '#ffe6c4');
      fil.emissiveIntensity = lamp && inc ? 2.2 : 0; ledM.emissiveIntensity = lamp && !inc ? 1.5 : 0;
      lampGlow.material.opacity = lamp ? 0.5 : 0; lampGlow.material.color.set(inc ? '#ffa347' : '#fff0d8');
      fridgeL.intensity = st.fridge && st.main ? 0.9 : 0;
      tvPulse = on('tv') ? 0.55 + Math.sin(S.t * 7) * 0.12 + Math.sin(S.t * 2.3) * 0.15 : 0; tvL.intensity = tvPulse;
      var up = K.updates;
      for (var i = 0; i < up.length; i++) up[i](S);
      S.force = false;
      updateProps(dt);
      louvre.rotation.x = on('ac') ? 0.6 + Math.sin(S.t * 0.8) * 0.2 : 0;
      check();
      snd.update(dt, S.t);
      if (toastT > 0) { toastT -= dt; if (toastT <= 0) q('.h-toast').hidden = true; }
    }
    var lookAt = new T.Vector3(), from = new T.Vector3(3.6, 2.55, 3.1), fromLook = new T.Vector3(-2.6, 0.9, -1.4);
    function view(dt) {
      front.set(-Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch));
      var bob = me.ground ? Math.sin(me.bob) * 0.022 : 0;
      camera.position.set(me.p.x, me.p.y + EYE + bob, me.p.z);
      lookAt.copy(camera.position).add(front);
      if (!entered) {
        var a = Math.sin(S.t * 0.16);
        camera.position.set(1.7 + a * 1.2, 2.15, 2.9 - Math.abs(a) * 0.3); lookAt.set(-2.2 + a * 0.9, 0.95, -1.2);
        from.copy(camera.position); fromLook.copy(lookAt);
      } else if (intro > 0 && intro < 1) {
        intro = Math.min(1, intro + Math.min(0.25, dt) / 2.2);
        var u = H.ease(intro);
        camera.position.lerpVectors(from, camera.position.clone(), u); lookAt.lerpVectors(fromLook, lookAt.clone(), u);
      }
      if (shake > 0) { shake = Math.max(0, shake - dt); camera.position.x += (Math.random() - 0.5) * shake * 0.12; camera.position.y += (Math.random() - 0.5) * shake * 0.12; }
      camera.lookAt(lookAt);
    }
    function hudUpdate() {
      var a = entered && !held ? find(0, 0) : null;
      if (a !== target) { target = a; hudDirty = true; }
      var useB = q('.h-use'), name = q('.h-name'), full = q('.h-full3d');
      if (held) { useB.hidden = false; useB.innerHTML = '🤾<small>' + B('扔出去|Throw') + '</small>'; name.hidden = true; full.hidden = true; }
      else if (target) {
        useB.hidden = false;
        var label = '✋<small>' + B(target.verb()) + '</small>';
        if (useB.dataset.h !== label) { useB.dataset.h = label; useB.innerHTML = label; }
        if (hudDirty) { name.hidden = false; name.innerHTML = B(target.n); }
        if (target.item && H.byId[target.item]) { full.hidden = false; if (full.dataset.id !== target.item) { full.dataset.id = target.item; full.innerHTML = '🔍 ' + B('看里面|Look inside'); } } else full.hidden = true;
      } else { useB.hidden = true; useB.dataset.h = ''; name.hidden = true; full.hidden = true; }
      if (held) useB.dataset.h = '';
      hudDirty = false;
      var wt = watts();
      q('.h-watt').innerHTML = '⚡ ' + (wt >= 1000 ? (wt / 1000).toFixed(2) + ' kW' : wt + ' W');
      q('.h-temp').innerHTML = '🌡️ ' + st.temp.toFixed(1) + '°C';
    }
    function render() {
      /* shadows are only redrawn when something moved */
      if (shadowDirty > 0 || frameN % 6 === 0) { R.shadowMap.needsUpdate = true; if (shadowDirty > 0) shadowDirty--; }
      R.toneMappingExposure = TIMES[st.time].exp;
      R.render(scene, camera);
      var m = cur(), a = null;
      if (entered && m && st.step < m.steps.length) {
        var key = m.steps[st.step][1];
        if (key === 'goggles') a = null; else a = acts.find(function (x) { return x.id === key; });
        q('.h-xray').classList.toggle('pulse', key === 'goggles');
      } else q('.h-xray').classList.remove('pulse');
      marker.visible = !!a && a !== target;
      if (a) marker.position.set(a.p.x, Math.min(2.9, a.p.y + a.r * 0.6 + 0.18 + Math.sin(S.t * 4) * 0.04), a.p.z);
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      /* the first frame's time stamp can be older than our start time: never step backwards */
      var real = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, real); last = now;
      if (document.hidden) return;
      size(); if (!w) return;
      frameN++;
      if (frameN % 12 === 0) { var rc = host.getBoundingClientRect(); offscreen = rc.bottom < 40 || rc.top > innerHeight - 40; }
      if (offscreen) return;
      step(dt); view(real); render();
      if (now - hudT > 110) { hudT = now; hudUpdate(); }
      /* drop resolution a step if the phone cannot keep up */
      acc += dt; if (dt > 0.042) slow++;
      if (acc > 4) { if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.25); w = 0; } acc = 0; slow = 0; }
    }

    size(); collectMats(); setTime(st.time); drawMission();
    if (st.entered) { enter(true); } else startMission(st.mission);
    if (st.entered) intro = 1;
    view(0);
    raf = requestAnimationFrame(frame);

    return {
      expanded: function (v) {
        var b = q('.h-exp');
        b.innerHTML = v ? '✕<small>' + B('关闭|Close') + '</small>' : '⛶<small>' + B('放大|Expand') + '</small>';
        b.classList.toggle('close', v);
        w = 0;
      },
      enter: enter,
      stop: function () {
        save(); cancelAnimationFrame(raf); snd.close();
        window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', onBlur);
        el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onlostpointercapture = null;
        H.three.dispose({ scene: scene }); if (sun.shadow.map) sun.shadow.map.dispose();
        R.shadowMap.autoUpdate = saveAuto; R.setPixelRatio(oldRatio); el.remove(); hud.remove();
      },
      /* for the automated tests */
      test: { free: function (x, z) { return !blocked(x, 0.02, z); }, st: st, me: me, acts: acts, props: props, info: function () { return R.info.render; }, ball: balls, papers: papers, S: S,
        look: function (yaw, pitch) { st.yaw = yaw; st.pitch = pitch; }, goto: function (x, z) { me.p.set(x, 0, z); },
        aim: function (id) { var a = acts.find(function (x) { return x.id === id; }); var dx = a.p.x - me.p.x, dy = a.p.y - (me.p.y + EYE), dz = a.p.z - me.p.z; st.yaw = Math.atan2(-dx, -dz); st.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
        run: function (secs) { intro = 1; for (var i = 0; i < secs * 20; i++) step(0.05); view(0.05); render(); hudUpdate(); },
        use: function (id) { use(acts.find(function (x) { return x.id === id; })); },
        get held() { return held; }, get target() { return target; }, get goggles() { return goggles; }, get entered() { return entered; }, mission: function (i) { startMission(i); } }
    };
  };
})();
