/* Set B: cooking appliances (20 kitchen items). */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, PI = Math.PI;
  var WALL = -2;

  /* ---------- shared small helpers ---------- */
  /* wall socket + cable + running current; stops when the slider is at "off" */
  function plug(K, S, x, y, path, o) {
    o = o || {};
    return K.mains([x, y, WALL + 0.06], path, { r: 0.04, n: o.n, color: o.color, when: function () { return S.on && (o.always || S.v > 0); } });
  }
  /* current inside the appliance: only seen in X-ray */
  function cur(K, S, pts, o) {
    o = o || {};
    return K.flow(pts, { n: o.n, size: o.size || 0.15, speed: o.speed || 0.9, sharp: o.sharp, color: o.color, when: function () { return S.on && S.xray && (o.when ? o.when() : S.v > 0); } });
  }
  function wire(K, pts, c, o) { return K.tube(pts, 0.022, K.m.rubber(c || '#c0392b'), Object.assign({ sharp: true }, o || {})); }
  /* a value that glides towards goal(S) */
  function ease(K, S, goal, rate) {
    var o = { v: 0 };
    K.on(function () { o.v += (goal() - o.v) * Math.min(1, S.dt * (rate || 1.6)); });
    return o;
  }
  /* cooking progress 0..1: starts at floors[step] and grows at rate() per second */
  function prog(K, S, floors, rate) {
    var o = { p: 0 }, ls = 99;
    K.on(function () {
      if (S.step !== ls) { var f = floors[S.step] || 0; o.p = S.step < ls ? f : Math.max(o.p, f); ls = S.step; }
      o.p = Math.min(1, o.p + S.dt * rate());
    });
    return o;
  }
  /* material whose colour runs c0 -> c1 (-> c2) */
  function tint(mat, c0, c1, c2) {
    var a = new T.Color(c0), b = new T.Color(c1), c = c2 && new T.Color(c2);
    return function (k) { k = H.clamp(k); if (c && k > 0.5) mat.color.copy(b).lerp(c, k * 2 - 1); else mat.color.copy(a).lerp(b, c ? k * 2 : k); };
  }
  /* many copies of one small shape: fn(i, position, euler, scale) */
  function many(K, p, n, geo, mat, fn) {
    var m = new T.InstancedMesh(geo, mat, n), q = new T.Object3D();
    for (var i = 0; i < n; i++) { q.scale.set(1, 1, 1); fn(i, q.position, q.rotation, q.scale); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    (p || K.root).add(m);
    return m;
  }
  function knob(K, pos, r, c, o) {
    var g = K.group(pos, o || {});
    K.cyl(r * 1.12, r * 1.12, 0.03, K.m.chrome(), [0, 0, 0], { p: g, rx: PI / 2 });
    K.cyl(r * 0.86, r, 0.16, K.m.plastic(c || '#2a2e36'), [0, 0, 0.08], { p: g, rx: PI / 2 });
    K.box(r * 0.16, r * 0.8, 0.03, K.m.white(), [0, r * 0.4, 0.165], { p: g });
    return g;
  }
  /* small lit display: str(S) */
  function lcd(K, w, h, str, pos, o) {
    o = o || {};
    return K.screen(w, h, function (g, W, Hh, S) {
      g.fillStyle = o.bg || '#10181c'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = o.color || '#5ef2c0'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var s = str(S), f = Hh * 0.68; g.font = '700 ' + f + 'px ui-monospace, monospace';
      var tw = g.measureText(s).width; if (tw > W * 0.92) g.font = '700 ' + f * W * 0.92 / tw + 'px ui-monospace, monospace';
      g.fillText(s, W / 2, Hh / 2 + 3);
    }, pos, o);
  }
  function feet(K, xs, zs, r, h, p) { xs.forEach(function (x) { zs.forEach(function (z) { K.cyl(r, r * 0.8, h, K.m.rubber('#24272c'), [x, h / 2, z], { p: p }); }); }); }
  /* red-hot look for wires and elements (0..1) */
  function heat(m, k) { var t = m.material || m; if (!t.userData.red) { t.userData.red = true; t.emissive.set('#ff2403'); } t.emissiveIntensity = k * 1.15; t.color.setRGB(0.26 + k * 0.4, 0.27 - k * 0.24, 0.29 - k * 0.28); }
  /* boiling bubbles drawn over the water */
  function bubs(K, a, b, c, d, e) { var q = K.bubbles(a, b, c, d, e); q.renderOrder = 6; return q; }
  function pct(v) { return Math.round(v) + '%'; }

  /* ================= 1. kettle ================= */
  H.item({
    id: 'kettle', room: 'kitchen', e: '🫖', n: '电热水壶|Electric kettle',
    what: '几分钟就能把水烧开、水开后自己断电的水壶。|A jug that boils water in minutes and switches itself off when it boils.',
    how: '电从底座的接触环进入壶底的发热管。发热管的电阻很大，电流挤过去就变成热，热再传给水。水开后，蒸汽沿着小管冲到开关旁的双金属片，金属片受热弯曲，“啪”一声把开关弹开。|Current passes from the base ring into the heating element under the jug. The element resists the current, which turns electricity into heat, and the heat moves into the water. When the water boils, steam runs down a small tube to a bimetal disc. The hot disc snaps into a curve and clicks the switch off.',
    nums: [['功率|Power', '1500–3000 W'], ['容量|Capacity', '1–1.7 L'], ['烧开 1 升|Boiling 1 litre', '约 3–4 分钟|about 3–4 min'], ['水的沸点|Water boils at', '100°C']],
    year: 1891, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '约 1891 年美国出现早期的电水壶，当时要很久才烧开。1950 年代，会自动断电的水壶才上市。|Early electric kettles appeared in the USA around 1891 and were very slow. Kettles that switch themselves off arrived in the 1950s.',
    facts: ['水壶几乎把所有电都变成热，是效率最高的家电之一。|A kettle turns almost all its electricity into heat, so it is one of the most efficient appliances.', '只烧需要的水量，又快又省电。|Boil only the water you need: it is faster and saves power.'],
    safety: '蒸汽和开水会严重烫伤，倒水时孩子要站远；底座不能碰水，水位不要超过最高线。|Steam and boiling water scald badly, so keep children back while pouring. Keep the base dry and never fill above the max line.',
    quiz: [
      ['壶底什么东西发热？|What gets hot under the jug?', ['磁铁|A magnet', '发热管|The heating element', '风扇|A fan'], 1, '电流通过高电阻的发热管，变成热。|Current through the high-resistance element becomes heat.'],
      ['水开后谁把开关弹开？|What clicks the switch off at boiling?', ['双金属片|A bimetal disc', '水压|Water pressure', '计时器|A timer'], 0, '蒸汽加热金属片，它一弯就推开开关。|Steam heats the disc; it bends and pushes the switch.'],
      ['怎样最省电？|What saves the most power?', ['每次装满|Always fill it', '开着盖子烧|Boil with the lid open', '只烧需要的水|Boil only what you need'], 2, '水越少，需要的热越少。|Less water needs less heat.']
    ],
    wiki: ['Kettle', '电热水壶'], media: 'electric kettle glass',
    ctrl: { n: '目标温度|Target temperature', min: 0, max: 4, step: 1, val: 4, names: ['关|Off', '60°C', '80°C 绿茶|80°C green tea', '90°C 咖啡|90°C coffee', '100°C 沸腾|100°C boiling'] },
    out: function (v) { var t = [28, 60, 80, 90, 100][v]; return [['水温|Water', t + '°C'], ['1 升所需时间|Time for 1 litre', v ? '约 ' + ((t - 28) / 22).toFixed(1) + ' 分钟|about ' + ((t - 28) / 22).toFixed(1) + ' min' : '—'], ['气泡|Bubbles', ['没有|none', '几乎没有|almost none', '小气泡|tiny', '很多|many', '翻滚|rolling boil'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '热水|Hot water', '蒸汽|Steam'], powerAt: 0,
    view: { cam: [2.2, 3.0, 6.7], at: [0, 1.55, 0] },
    steps: [
      { c: '电从墙上的插座沿电线流到底座。黄色小点代表电流。|Electricity flows from the wall socket along the cable to the base. Yellow dots stand for current.', chain: 0, cam: [1.2, 3.3, 7.4], at: [-0.1, 1.65, -0.4] },
      { c: '底座中心的接触环把电送进壶底，电流流过弯弯的发热管。|A contact ring in the base passes current up into the jug and through the curved heating element.', chain: 1, xray: true, cam: [1.6, 1.0, 5.4], at: [0.2, 0.85, 0] },
      { c: '发热管变得很烫，把热传给水：热水变轻往上升，冷水往下沉（橙色箭头）。|The hot element warms the water. Hot water is lighter and rises, cooler water sinks (orange arrows).', chain: 2, xray: true, cam: [1.4, 2.4, 5.6], at: [0.1, 1.1, 0] },
      { c: '水开了，翻滚的气泡里全是水蒸气。|The water boils. Those rolling bubbles are filled with water vapour.', chain: 2, cam: [1.4, 2.6, 5.8], at: [0.1, 1.35, 0] },
      { c: '蒸汽冒出壶嘴，也冲到双金属片上，开关弹开，自动断电。|Steam leaves the spout and also reaches the bimetal disc, which snaps the switch off.', chain: 3 }
    ],
    sound: 'boil',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#8fbdb9' });
      var k = K.group([0.15, 0, 0]);
      /* power base */
      K.cyl(0.98, 1.05, 0.16, M.black(), [0, 0.09, 0], { p: k, shell: true });
      K.box(0.86, 0.14, 0.4, M.black(), [0, 0.09, 0.98], { p: k, shell: true });
      var temp = ease(K, S, function () { return S.step >= 1 ? [28, 60, 80, 90, 100][S.v] : 28; }, 1.4); temp.v = 28;
      lcd(K, 0.6, 0.1, function () { return Math.round(temp.v) + '°C'; }, [0, 0.095, 1.186], { p: k, color: '#ffb347' });
      K.cyl(0.16, 0.2, 0.2, M.brass(), [0, 0.2, 0], { p: k }); K.torus(0.3, 0.035, M.copper(), [0, 0.18, 0], { p: k, rx: PI / 2 });
      /* steel bottom, glass body */
      K.lathe([[0.02, 0.19], [0.88, 0.19], [0.92, 0.24], [0.92, 0.5], [0.9, 0.56]], M.steel(), null, { p: k, shell: true });
      K.lathe([[0.9, 0.54], [0.9, 0.9], [0.86, 1.4], [0.76, 2.0], [0.7, 2.34]], M.glass('#d3ecf5', 0.2), null, { p: k });
      K.lathe([[0.72, 2.26], [0.74, 2.28], [0.72, 2.46], [0.68, 2.47]], M.steel(), null, { p: k });
      K.lathe([[0.7, 2.46], [0.6, 2.56], [0.2, 2.62], [0, 2.62]], M.black(), null, { p: k });
      K.cyl(0.13, 0.1, 0.13, M.chrome(), [0, 2.67, 0], { p: k });
      K.cyl(0.2, 0.08, 0.5, M.steel(), [-0.8, 2.26, 0.02], { p: k, rz: 0.85, open: true }).scale.z = 1.25;
      /* handle with switch, bimetal disc and steam tube */
      K.tube([[0.62, 2.4, 0], [1.05, 2.48, 0], [1.38, 2.2, 0], [1.4, 1.5, 0], [1.22, 0.8, 0], [0.86, 0.42, 0]], 0.115, M.black(), { p: k, shell: true, sides: 18 });
      var sw = K.box(0.2, 0.08, 0.24, M.glow('#ff4d3d', 0), [1.1, 0.42, 0.02], { p: k });
      var disc = K.dome(0.11, M.brass(), [1.2, 0.86, 0], { p: k, rz: -0.4 }); disc.scale.y = 0.4;
      K.tube([[0.66, 2.36, 0.03], [1.04, 2.42, 0.03], [1.32, 2.18, 0.03], [1.34, 1.5, 0.03], [1.2, 0.95, 0.03]], 0.025, M.glass('#9adcf5', 0.7), { p: k });
      /* element under the floor plate */
      var el = K.torus(0.58, 0.055, M.glow('#ff5a1f', 0), [0, 0.42, 0], { p: k, rx: PI / 2, arc: 5.7 });
      var el2 = K.torus(0.34, 0.045, M.glow('#ff5a1f', 0), [0, 0.42, 0], { p: k, rx: PI / 2, arc: 5.4 });
      K.cyl(0.86, 0.86, 0.03, M.steel(), [0, 0.53, 0], { p: k, shell: true });
      /* water and scale */
      var w = K.liquid([0, 0.55, 0], 0.79, 1, '#3aa0e6', { p: k });
      for (var i = 0; i < 4; i++) K.box(i === 3 ? 0.22 : 0.13, 0.014, 0.01, M.white(), [0.16, 0.9 + i * 0.25, 0.9 - i * 0.012], { p: k, cast: false });
      K.text('MAX', 0.24, 0.1, [-0.1, 1.66, 0.85], { p: k, color: '#ffffff' });
      plug(K, S, -1.2, 2.75, [[-1.35, 1.6, -1.7], [-1.35, 0.35, -1.6], [-1.2, 0.05, -1.3], [-0.5, 0.06, -1.1], [0.1, 0.09, -0.9]]);
      cur(K, S, [[0.15, 0.1, -0.9], [0.15, 0.12, 0], [0.15, 0.42, 0], [0.73, 0.42, 0], [0.56, 0.42, 0.41], [0.15, 0.42, 0.58], [-0.26, 0.42, 0.41], [-0.43, 0.42, 0], [-0.26, 0.42, -0.41], [0.15, 0.42, -0.58]], { n: 16 });
      cur(K, S, [[0.7, 0.42, 0], [1.25, 0.42, 0], [1.3, 0.8, 0]], { n: 4 });
      /* convection arrows */
      var ar = K.group([0.15, 0, 0]); K.onlyXray(ar);
      [[0, 0], [2.1, 0], [4.2, 0]].forEach(function (a) { var g = K.group(null, { p: ar }); g.rotation.y = a[0]; K.arrow([0.16, 0.75, 0], [0.16, 1.45, 0], '#ff8a2a', 0.022, { p: g }); K.arrow([0.62, 1.45, 0], [0.62, 0.75, 0], '#3b8fe8', 0.022, { p: g }); });
      K.on(function () {
        var h = H.clamp((temp.v - 28) / 72), boil = H.clamp((temp.v - 72) / 28);
        heat(el, S.step >= 1 ? h * S.k : 0); heat(el2, S.step >= 1 ? h * S.k : 0);
        w.set(1.05, 0.045 * boil * boil, S.t);
        ar.visible = S.xray && h > 0.05; ar.position.y = 0.06 * Math.sin(S.t * 3);
        sw.material.emissiveIntensity = S.on && S.v > 0 && S.step < 4 ? 1.3 : 0.05; sw.rotation.z = S.step === 4 ? 0.35 : -0.1;
        disc.rotation.x = S.step === 4 ? PI : 0;
      });
      var bub = function () { return H.clamp((temp.v - 50) / 50); };
      bubs(K, [0.15, 0.56, 0], 0.7, 1.0, function () { return bub() * bub(); }, { n: 170, size: 0.19 });
      K.steam([-0.92, 2.55, 0.02], function () { return Math.pow(bub(), 2.2); }, { h: 1.1, r: 0.16, n: 40, size: 0.4 });
      K.label('发热管|Heating element', [0.6, 0.42, 0.45], { xray: true });
      K.label('双金属片开关|Bimetal switch', [1.4, 0.95, 0], { from: 4 });
      K.label('接触底座|Contact base', [-0.6, 0.1, 0.85], { to: 1 });
      K.label('蒸汽|Steam', [-1.1, 3.05, 0], { from: 3 });
    }
  });

  /* ================= 2. rice cooker ================= */
  H.item({
    id: 'rice-cooker', room: 'kitchen', e: '🍚', n: '电饭煲|Rice cooker',
    what: '放米和水、按一下，就能把饭煮熟并自动转保温的锅。|A pot that cooks rice at the press of a button, then keeps it warm by itself.',
    how: '锅底的发热盘把水煮开，水慢慢被米吸收。锅里还有水时，温度不会超过 100°C；水一干，锅底马上变得更热。发热盘中间的磁铁到约 103°C 就失去磁性，弹簧把开关推开，自动转为保温。|A hot plate boils the water and the rice slowly soaks it up. While there is water the pot cannot go above 100°C. Once it is dry the bottom gets hotter. At about 103°C the magnet in the middle loses its pull, a spring pushes the switch, and the cooker moves to keep-warm.',
    nums: [['功率|Power', '400–1000 W'], ['保温|Keep warm', '约 65°C|about 65°C'], ['磁铁失磁|Magnet lets go at', '约 103°C|about 103°C'], ['煮饭时间|Cooking time', '25–45 分钟|25–45 min']],
    year: 1955, place: ['日本东京|Tokyo, Japan', 35.68, 139.69],
    hist: '日本的三并义忠和妻子反复试煮，做出能自动关火的电饭煲，1955 年上市，很快走进亚洲家庭。|Yoshitada Minami and his wife in Japan tested pot after pot to make a cooker that switched itself off. It went on sale in 1955 and soon spread through Asia.',
    facts: ['煮一杯米，米粒会吸水胀大到约 2–3 倍。|Rice soaks up water and swells to about 2–3 times its size.', '现在的智能电饭煲用温度感应器和芯片代替磁铁。|Newer models use a temperature sensor and a chip instead of the magnet.'],
    safety: '煮饭时蒸汽孔很烫，手和脸不要靠近；放内锅前先擦干锅底，别让水流进发热盘。|The steam vent is very hot while cooking, so keep hands and faces away. Dry the outside of the inner pot before putting it in.',
    quiz: [
      ['电饭煲怎么知道饭熟了？|How does it know the rice is done?', ['听声音|It listens', '水干后温度升过 100°C|It gets hotter than 100°C once dry', '数米粒|It counts grains'], 1, '有水时锅底停在 100°C，水干了才会更热。|With water it stays at 100°C; only a dry pot gets hotter.'],
      ['到约 103°C 磁铁会怎样？|What happens to the magnet at about 103°C?', ['失去磁性|It loses its pull', '变得更强|It gets stronger', '融化|It melts'], 0, '磁铁放手，弹簧推开开关。|It lets go and the spring moves the switch.'],
      ['保温时大约多少度？|How warm is keep-warm?', ['20°C', '100°C', '65°C'], 2, '约 65°C 能让饭保持热，又不容易坏。|About 65°C keeps rice hot and slows germs.']
    ],
    wiki: ['Rice cooker', '电饭煲'], media: 'electric rice cooker',
    ctrl: { n: '模式|Mode', min: 0, max: 3, step: 1, val: 3, names: ['关|Off', '保温|Keep warm', '煮粥|Porridge', '煮饭|Cook rice'] },
    out: function (v) { return [['锅底温度|Pot bottom', ['28°C', '约 65°C|about 65°C', '约 100°C|about 100°C', '约 100 → 103°C|about 100 → 103°C'][v]], ['功率|Power', ['0 W', '约 40 W|about 40 W', '约 400 W|about 400 W', '约 700 W|about 700 W'][v]], ['蒸汽|Steam', ['没有|none', '一点点|a little', '不少|plenty', '很多|a lot'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '沸腾吸水|Boil & soak', '自动断开|Auto switch', '熟饭|Cooked rice'], powerAt: 0,
    view: { cam: [1.9, 4.4, 6.5], at: [0, 1.5, 0] },
    steps: [
      { c: '放好米和水，盖上盖子，按下“煮饭”。电从插座流进锅里。|Rice and water go in, the lid shuts, and you press cook. Current flows in from the socket.', chain: 0, cam: [1.8, 3.1, 6.6], at: [-0.1, 1.4, -0.3] },
      { c: '电流通过发热盘里的发热管，发热盘变热，紧贴着内锅底。|Current runs through the element in the hot plate, which presses against the bottom of the inner pot.', chain: 1, xray: true, cam: [1.8, 2.2, 4.8], at: [0, 0.75, 0] },
      { c: '水煮开，气泡在米粒之间翻动，米吸水胀大。这时锅底停在 100°C。|The water boils, bubbles stir the grains, and the rice swells. The bottom stays at 100°C.', chain: 2, xray: true, cam: [1.6, 2.8, 5.2], at: [0, 1.0, 0] },
      { c: '水干了，温度冲到约 103°C，中间的磁铁松手掉下，弹簧把开关切到保温。|The water is gone and the heat reaches about 103°C. The magnet lets go and drops, switching to keep-warm.', chain: 3, xray: true, cam: [1.2, 0.8, 3.6], at: [0.1, 0.42, 0] },
      { c: '打开盖子，热腾腾的白饭好了！|Open the lid: steaming white rice is ready!', chain: 4 }
    ],
    sound: 'boil',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#d3b795', top: '#d5cfc4' });
      var red = M.gloss('#c8453b'), cream = M.gloss('#f7f3ea');
      feet(K, [-0.6, 0.6], [-0.6, 0.6], 0.12, 0.1);
      K.lathe([[0.3, 0.1], [0.85, 0.1], [1.02, 0.2], [1.12, 0.6], [1.16, 1.1], [1.13, 1.52], [1.07, 1.6], [0.98, 1.6]], cream, null, { shell: true });
      K.lathe([[1.135, 0.62], [1.165, 0.64], [1.18, 0.78], [1.165, 0.8]], red, null, { shell: true });
      /* control panel */
      var pn = K.group([0, 0.98, 1.1], { rx: -0.08 });
      K.box(0.95, 0.72, 0.16, M.plastic('#39404c'), null, { p: pn, r: 0.07, shell: true });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 ? [0, 0.18, 0.7, 1][S.v] : 0.1 * (S.v > 0 ? 1 : 0); });
      lcd(K, 0.6, 0.24, function () { return S.v === 0 ? '--' : S.step === 4 || S.v === 1 ? '65°C' : S.step === 3 ? '103°C' : S.step === 2 ? '100°C' : 'COOK'; }, [0, 0.16, 0.085], { p: pn });
      var b1 = K.cyl(0.1, 0.1, 0.05, M.glow('#ff9d2e', 0), [-0.22, -0.18, 0.09], { p: pn, rx: PI / 2 }), b2 = K.cyl(0.1, 0.1, 0.05, M.glow('#35c26b', 0), [0.22, -0.18, 0.09], { p: pn, rx: PI / 2 });
      /* lid on a back hinge */
      var lid = K.group([0, 1.6, -1.05]);
      K.lathe([[0.95, 0], [1.13, 0.02], [1.13, 0.14], [1.0, 0.32], [0.55, 0.45], [0, 0.48]], cream, [0, 0, 1.05], { p: lid, shell: true });
      K.lathe([[0, 0.02], [0.92, 0.02], [0.92, 0.06]], M.steel(), [0, 0, 1.05], { p: lid });
      K.cyl(0.18, 0.2, 0.08, M.plastic('#39404c'), [0, 0.5, 0.78], { p: lid, shell: true });
      K.box(0.36, 0.1, 0.16, red, [0, 0.1, 2.16], { p: lid, shell: true });
      K.tube([[-1.05, 0.03, 1.05], [-1.2, 0.35, 0.98], [-0.8, 0.72, 0.95], [0.8, 0.72, 0.95], [1.2, 0.35, 0.98], [1.05, 0.03, 1.05]], 0.05, M.plastic('#39404c'), { p: lid, shell: true, sides: 18 });
      /* inner pot, plate, magnet switch */
      K.lathe([[0, 0.46], [0.7, 0.46], [0.88, 0.56], [0.92, 0.7], [0.92, 1.58], [1.0, 1.6]], M.metal('#59606b'), null, { shell: true });
      K.cyl(0.74, 0.78, 0.1, M.metal('#c6c9ce'), [0, 0.4, 0], { shell: true });
      var el = K.torus(0.52, 0.055, M.glow('#ff5a1f', 0), [0, 0.35, 0], { rx: PI / 2, arc: 5.8 });
      var mag = K.group([0, 0.36, 0]);
      K.cyl(0.13, 0.13, 0.16, M.plastic('#d83b3b'), [0, 0, 0], { p: mag }); K.cyl(0.13, 0.13, 0.06, M.chrome(), [0, 0.11, 0], { p: mag });
      K.rod([0, -0.05, 0], [0, -0.22, 0], 0.03, M.steel(), { p: mag });
      K.coil([0, 0.24, 0], 0.17, 0.22, 5, 0.014, M.steel());
      var lever = K.group([0, 0.15, 0]); K.box(1.0, 0.03, 0.08, M.brass(), [0.45, 0, 0], { p: lever }); K.ball(0.05, M.copper(), [0.9, 0.03, 0], { p: lever });
      /* rice + water */
      var rice = K.group([0, 0.48, 0]), rm = M.matte('#fbf8ee', { own: true });
      var bed = K.cyl(0.87, 0.8, 1, rm, [0, 0.5, 0], { p: rice });
      var gg = new T.SphereGeometry(0.052, 8, 6); gg.scale(0.55, 0.55, 1.35);
      var gr = many(K, rice, 420, gg, rm, function (i, p, r) { var a = H.rnd(i) * 6.28, q = Math.sqrt(H.rnd(i + 3)) * 0.84; p.set(Math.cos(a) * q, 0.02 + H.rnd(i + 5) * 0.05 * (1.2 - q), Math.sin(a) * q); r.set(H.rnd(i + 1) - 0.5, H.rnd(i + 2) * 6.28, 0); });
      var wat = K.liquid([0, 0.48, 0], 0.88, 1, '#a9dcf5');
      var p = prog(K, S, [0, 0, 0.35, 0.95, 1], function () { return S.step >= 2 ? [0, 0, 0.05, 0.06][S.v] : 0; });
      var open = ease(K, S, function () { return S.step === 4 ? 1 : 0; }, 2.5);
      K.on(function () {
        heat(el, h.v); lid.rotation.x = -1.45 * open.v;
        var y = 0.3 + 0.42 * p.p; bed.scale.y = y; bed.position.y = y / 2; gr.position.y = y;
        var dry = H.clamp((p.p - 0.35) / 0.55), lev = 0.55 * (1 - dry) + 0.2 * dry; wat.g.visible = dry < 0.98; wat.set(lev, 0.05 * h.v, S.t);
        var drop = S.step === 3 && S.v === 3 ? 0.11 : 0; mag.position.y += (0.36 - drop - mag.position.y) * Math.min(1, S.dt * 6); lever.rotation.z = -drop * 1.1;
        b1.material.emissiveIntensity = S.on && S.v > 1 && S.step < 3 ? 1.4 : 0.05; b2.material.emissiveIntensity = S.on && (S.v === 1 || (S.v > 1 && S.step >= 3)) ? 1.4 : 0.05;
      });
      plug(K, S, -1.2, 2.95, [[-1.45, 1.8, -1.75], [-1.5, 0.4, -1.6], [-1.3, 0.05, -1.3], [-0.6, 0.1, -1.15], [-0.4, 0.25, -0.98]]);
      cur(K, S, [[-0.4, 0.25, -0.95], [-0.3, 0.3, -0.7], [0, 0.35, -0.52], [0.37, 0.35, -0.37], [0.52, 0.35, 0], [0.37, 0.35, 0.37], [0, 0.35, 0.52], [-0.37, 0.35, 0.37], [-0.52, 0.35, 0]], { n: 14, when: function () { return S.v > 0 && S.step < 3; } });
      bubs(K, [0, 0.55, 0], 0.8, 0.6, function () { return S.step === 4 ? 0 : h.v * h.v * (1 - p.p * 0.7); }, { n: 70, size: 0.12 });
      K.steam([0, 2.1, -0.25], function () { return S.step >= 2 && S.step < 4 ? h.v * h.v * 0.8 : 0; }, { h: 1.2, r: 0.12, n: 30 });
      K.steam([0, 1.3, 0.1], function () { return S.step === 4 ? [0, 0.35, 0.7, 1][S.v] : 0; }, { h: 1.6, r: 0.7, n: 46, size: 0.5, o: 0.42 });
      K.label('发热盘|Hot plate', [0.72, 0.38, 0.2], { xray: true, to: 2 });
      K.label('磁铁|Magnet', [0, 0.4, 0.15], { xray: true });
      K.label('米吸水胀大|Rice swells', [-0.6, 1.05, 0.5], { xray: true, from: 2, to: 2 });
      K.label('蒸汽孔|Steam vent', [0, 2.12, -0.25], { from: 2, to: 2 });
      K.label('熟饭|Cooked rice', [0.3, 1.2, 0.3], { from: 4 });
    }
  });

  /* ================= 3. microwave ================= */
  H.item({
    id: 'microwave', room: 'kitchen', e: '📡', n: '微波炉|Microwave oven',
    what: '用看不见的微波让食物里的水分子快速扭动而变热的炉子。|An oven that heats food with invisible waves that make water molecules twist.',
    how: '变压器把市电升到几千伏，供给磁控管。磁控管发出每秒振动约 24.5 亿次的微波，经波导管进入金属炉腔，在里面来回反射。食物里的水分子跟着微波不停转向、互相摩擦，就热起来了。|A transformer raises the mains to a few thousand volts for the magnetron. The magnetron makes microwaves that vibrate about 2.45 billion times a second. They travel down a waveguide into the metal box and bounce around. Water molecules in the food keep turning with the waves, rub together, and get hot.',
    nums: [['微波频率|Frequency', '2.45 GHz'], ['波长|Wavelength', '约 12 cm|about 12 cm'], ['输出功率|Cooking power', '700–1000 W'], ['转盘|Turntable', '约 5–6 转/分|about 5–6 rpm']],
    year: 1945, place: ['美国马萨诸塞州沃尔瑟姆|Waltham, Massachusetts, USA', 42.38, -71.24],
    hist: '工程师珀西·斯宾塞（Percy Spencer）研究雷达磁控管时，发现口袋里的糖融化了，于是想到用微波煮食物。|Engineer Percy Spencer was working with radar magnetrons when a sweet bar in his pocket melted. It gave him the idea of cooking with microwaves.',
    facts: ['炉门上的小孔网让光出来，却挡住波长约 12 厘米的微波。|The mesh in the door lets light out but blocks the 12 cm microwaves.', '转盘不停转，是因为炉腔里有的地方热、有的地方冷。|The turntable spins because some spots in the box are hotter than others.'],
    safety: '不要放金属、锡纸或密封的蛋和瓶子，会打火花或爆开；热好的液体可能突然沸腾喷出，先等一等。|Never put in metal, foil, or sealed eggs and jars: they can spark or burst. Heated liquid can suddenly boil over, so wait before moving it.',
    quiz: [
      ['微波让什么扭动？|What do microwaves make twist?', ['盘子|The plate', '水分子|Water molecules', '炉门|The door'], 1, '水分子一头带正电、一头带负电，会跟着微波转。|Water molecules have + and − ends, so they turn with the wave.'],
      ['发出微波的零件叫？|Which part makes the waves?', ['转盘|Turntable', '灯泡|Lamp', '磁控管|Magnetron'], 2, '磁控管把高压电变成微波。|The magnetron turns high voltage into microwaves.'],
      ['为什么不能放锡纸？|Why no foil?', ['会产生火花|It can spark', '会变冷|It turns cold', '会变磁铁|It turns into a magnet'], 0, '薄金属的尖角会聚集电荷打火花。|Charge gathers on thin metal edges and sparks.']
    ],
    wiki: ['Microwave oven', '微波炉'], media: 'microwave oven kitchen',
    ctrl: { n: '火力|Power level', min: 0, max: 4, step: 1, val: 4, names: ['关|Off', '解冻 25%|Defrost 25%', '中 50%|Medium 50%', '中高 75%|Med-high 75%', '高 100%|High 100%'] },
    out: function (v) { return [['平均微波功率|Average wave power', v * 225 + ' W'], ['磁控管|Magnetron', v === 0 ? '停|off' : v === 4 ? '一直开|always on' : '开开停停 ' + pct(v * 25) + '|on ' + pct(v * 25) + ' of the time'], ['2 分钟后的汤|Soup after 2 min', [28, 42, 58, 74, 90][v] + '°C']]; },
    chain: ['电能|Electricity', '高电压|High voltage', '微波|Microwaves', '分子扭动|Molecules twist', '热食物|Hot food'], powerAt: 0,
    view: { cam: [1.3, 2.7, 7.6], at: [0.05, 1.3, 0] },
    steps: [
      { c: '关好门，按开始。电从插座流进微波炉，灯亮、转盘转。|Shut the door and press start. Current flows in, the lamp lights and the plate turns.', chain: 0, cam: [0.9, 3.0, 8.2], at: [0, 1.6, -0.3] },
      { c: '右边的变压器把电压升到几千伏，送给磁控管。只有门关好，开关才会接通。|On the right, a transformer raises the voltage to thousands of volts for the magnetron. It only works with the door shut.', chain: 1, xray: true, cam: [3.2, 2.5, 4.4], at: [0.85, 0.95, 0] },
      { c: '磁控管发出微波（紫色），经波导管进入炉腔，在金属壁之间反射。|The magnetron sends out microwaves (purple) through the waveguide. They bounce between the metal walls.', chain: 2, xray: true, cam: [0.9, 2.6, 5.8], at: [0.05, 1.0, 0] },
      { c: '放大看：水分子（红白小球）随微波不停转来转去，摩擦生热。|Zoomed in: water molecules (red and white balls) keep flipping with the waves and rub up heat.', chain: 3, xray: true, cam: [-0.2, 2.0, 4.2], at: [-0.3, 1.1, 0] },
      { c: '打开门，微波立刻停止。汤热了，正冒着蒸汽。|Open the door and the waves stop at once. The soup is hot and steaming.', chain: 4 }
    ],
    sound: 'hum',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#9db9d3' });
      var g = K.group([0.05, 0, 0]), body = M.steel(), dark = M.black();
      feet(K, [-1.2, 1.2], [-0.6, 0.6], 0.1, 0.1, g);
      /* case made of panels, so you can look in through the door */
      K.box(3.0, 0.1, 1.75, body, [0, 0.15, 0], { p: g, shell: true, r: 0.03 }); K.box(3.0, 0.1, 1.75, body, [0, 1.9, 0], { p: g, shell: true, r: 0.03 });
      K.box(0.1, 1.72, 1.75, body, [-1.45, 1.02, 0], { p: g, shell: true, r: 0.03 }); K.box(0.1, 1.72, 1.75, body, [1.45, 1.02, 0], { p: g, shell: true, r: 0.03 });
      K.box(2.9, 1.7, 0.06, body, [0, 1.02, -0.83], { p: g, shell: true, r: 0.02 });
      var cav = M.matte('#f3efe2', { own: true }); cav.emissive = new T.Color('#ffdf9a');
      K.box(2.0, 0.04, 1.55, cav, [-0.4, 0.27, 0], { p: g, r: 0 }); K.box(2.0, 0.04, 1.55, cav, [-0.4, 1.78, 0], { p: g, r: 0, shell: true });
      K.box(2.0, 1.5, 0.04, cav, [-0.4, 1.02, -0.74], { p: g, r: 0 }); K.box(0.04, 1.5, 1.55, cav, [-1.38, 1.02, 0], { p: g, r: 0, shell: true }); K.box(0.04, 1.5, 1.55, cav, [0.6, 1.02, 0], { p: g, r: 0 });
      /* control side */
      K.box(0.82, 1.74, 0.07, dark, [1.07, 1.02, 0.86], { p: g, r: 0.03, shell: true });
      var time = 0;
      lcd(K, 0.6, 0.24, function (S) { var s = Math.max(0, 120 - Math.floor(time)); return S.v === 0 ? '0:00' : S.step === 4 ? 'END' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, [1.07, 1.62, 0.9], { p: g });
      for (var i = 0; i < 9; i++) K.cyl(0.065, 0.065, 0.03, M.plastic('#5a6270'), [0.87 + (i % 3) * 0.2, 1.3 - Math.floor(i / 3) * 0.18, 0.905], { p: g, rx: PI / 2, shell: true });
      var kn = knob(K, [1.07, 0.52, 0.9], 0.17, '#cfd4da', { p: g }); K.shell(kn);
      /* door */
      var door = K.group([-1.5, 1.02, 0.84], { p: g });
      [[1.08, 0.77, 2.16, 0.22], [1.08, -0.77, 2.16, 0.22], [0.13, 0, 0.26, 1.4], [2.02, 0, 0.28, 1.4]].forEach(function (b) { K.box(b[2], b[3], 0.1, dark, [b[0], b[1], 0.02], { p: door, r: 0.02, shell: true }); });
      K.box(1.7, 1.34, 0.02, M.glass('#2c3a44', 0.3), [1.07, 0, 0.03], { p: door, r: 0 });
      var dots, dotg = new T.CircleGeometry(0.012, 6);
      dots = many(K, door, 480, dotg, new T.MeshBasicMaterial({ color: '#1b2126' }), function (i, p) { p.set(0.29 + (i % 30) * 0.054, -0.6 + Math.floor(i / 30) * 0.08, 0.005); }); dots.castShadow = false;
      K.rod([2.04, -0.6, 0.17], [2.04, 0.6, 0.17], 0.045, M.chrome(), { p: door }); [-0.5, 0.5].forEach(function (y) { K.rod([2.04, y, 0.05], [2.04, y, 0.17], 0.03, M.chrome(), { p: door }); });
      /* turntable and a bowl of soup */
      var tt = K.group([-0.4, 0.36, 0], { p: g });
      K.cyl(0.72, 0.72, 0.035, M.glass('#bfe3ea', 0.5), null, { p: tt }); K.torus(0.72, 0.02, M.glass('#bfe3ea', 0.7), [0, 0.02, 0], { p: tt, rx: PI / 2 });
      K.lathe([[0.02, 0.03], [0.24, 0.03], [0.26, 0.07], [0.46, 0.28], [0.5, 0.46], [0.47, 0.46], [0.42, 0.3], [0.02, 0.12]], M.ceramic('#fdfcf7'), null, { p: tt });
      K.torus(0.485, 0.012, M.gloss('#3b73c4'), [0, 0.44, 0], { p: tt, rx: PI / 2 });
      K.cyl(0.455, 0.4, 0.05, M.gloss('#e08a35'), [0, 0.37, 0], { p: tt });
      for (i = 0; i < 9; i++) K.box(0.09, 0.05, 0.09, i % 3 ? M.matte('#5da548') : M.matte('#f4e2b4'), [Math.cos(i * 2.4) * 0.1 * Math.sqrt(i + 1), 0.4, Math.sin(i * 2.4) * 0.1 * Math.sqrt(i + 1)], { p: tt, ry: i });
      K.motor([-0.35, 0.24, 0], { r: 0.1, len: 0.08, axis: 'y' });
      /* magnetron, waveguide, transformer, fan */
      var mg = K.group([1.07, 1.28, 0.05], { p: g });
      K.cyl(0.13, 0.13, 0.42, M.copper(), null, { p: mg }); for (i = 0; i < 6; i++) K.box(0.42, 0.018, 0.36, M.metal('#cfd4da'), [0, -0.17 + i * 0.068, 0], { p: mg, r: 0 });
      [-0.27, 0.27].forEach(function (y) { K.cyl(0.2, 0.2, 0.07, M.iron(), [0, y, 0], { p: mg }); }); K.cyl(0.05, 0.05, 0.1, M.chrome(), [-0.24, 0.05, 0], { p: mg, rz: PI / 2 });
      K.box(0.22, 0.38, 0.5, M.metal('#e5d9a8'), [0.72, 1.3, 0.05], { p: g, shell: true });
      var tf = K.group([1.07, 0.5, 0.05], { p: g });
      K.box(0.52, 0.12, 0.4, M.iron(), [0, 0.2, 0], { p: tf }); K.box(0.52, 0.12, 0.4, M.iron(), [0, -0.2, 0], { p: tf }); [-0.22, 0, 0.22].forEach(function (x) { K.box(0.09, 0.3, 0.4, M.iron(), [x, 0, 0], { p: tf }); });
      K.coil([-0.0, -0.06, 0], 0.24, 0.12, 5, 0.022, M.copper(), { p: tf }); K.coil([0, 0.08, 0], 0.24, 0.12, 8, 0.012, M.copper(), { p: tf });
      wire(K, [[1.3, 0.62, 0.1], [1.38, 0.85, 0.1], [1.38, 1.05, 0.1], [1.12, 1.08, 0.06]], '#d83b3b');
      var fan = K.blades(5, 0.05, 0.24, 0.16, 0.6, M.plastic('#e8edf2'), [1.07, 1.3, -0.62], { p: g }); K.torus(0.27, 0.025, M.black(), [1.07, 1.3, -0.62], { p: g });
      var act = function () { return S.step >= 1 && S.step < 4 ? S.k * S.v / 4 : 0; };
      plug(K, S, -1.15, 2.75, [[-0.7, 2.3, -1.8], [0.4, 2.2, -1.75], [1.0, 1.7, -1.5], [1.12, 0.6, -1.0], [1.12, 0.45, -0.86]]);
      cur(K, S, [[1.12, 0.45, -0.86], [1.12, 0.45, -0.2], [1.3, 0.4, 0.1], [1.12, 0.35, 0.3], [0.9, 0.45, 0.1], [1.12, 0.62, 0.3], [1.35, 0.62, 0.1], [1.38, 0.9, 0.1], [1.12, 1.05, 0.06], [1.12, 1.3, 0.06]], { n: 18, when: function () { return S.v > 0 && S.step < 4; } });
      var wv = function () { return S.xray && act() > 0.02; };
      K.waves([0.75, 1.3, 0.05], { n: 6, color: '#8b3dff', r0: 0.1, r1: 0.55, axis: 'x', move: [-1.9, -0.25, 0], speed: 0.6, when: wv });
      K.waves([-1.3, 0.9, 0], { n: 4, color: '#b06bff', r0: 0.45, r1: 0.6, axis: 'x', move: [1.7, 0.1, 0], speed: 0.5, when: wv });
      /* giant water molecules */
      var mol = [], mr = M.gloss('#e23c3c'), mw = M.gloss('#dfe9ff'), mo = K.group([0.02, -0.12, 0.35]); K.onlyXray(mo);
      [[-0.75, 1.42, 0.35], [-0.25, 1.15, 0.5], [0.15, 1.48, 0.3], [-0.4, 1.62, 0.1], [0.2, 1.05, 0.35]].forEach(function (q) { var m = K.group(q, { p: mo }); K.ball(0.11, mr, null, { p: m }); K.ball(0.08, mw, [0.13, 0.1, 0], { p: m }); K.ball(0.08, mw, [-0.13, 0.1, 0], { p: m }); mol.push(m); });
      var op = ease(K, S, function () { return S.step === 4 ? 1 : 0; }, 2.5), a = 0, ph = 0;
      K.on(function () {
        var k = act(), on = S.on && S.v > 0;
        a += S.dt * (on && S.step < 4 ? 0.9 * S.k : 0); tt.rotation.y = a; fan.rotation.z -= S.dt * 14 * (on ? S.k : 0);
        if (S.step === 0) time = 0; else if (on) time += S.dt * 3;
        dots.visible = !S.xray; cav.emissiveIntensity = on || S.step === 4 ? 0.45 : 0.02; door.rotation.y = -1.75 * op.v; kn.rotation.z = -S.v * 0.7 + 1.2;
        ph += S.dt * (2 + 12 * k); for (var i = 0; i < mol.length; i++) { mol[i].rotation.z = Math.sin(ph + i * 0.4) * 1.5 * (k > 0.02 ? 0.35 + 0.65 * k : 0) + i; }
        mo.visible = S.xray && S.step >= 2 && S.step < 4;
      });
      K.steam([-0.35, 0.85, 0.05], function () { return S.step >= 2 ? (S.step === 4 ? 1 : 0.4) * Math.pow(S.v / 4, 1.4) : 0; }, { h: 1.1, r: 0.28, n: 40, size: 0.34 });
      K.label('磁控管|Magnetron', [1.12, 1.45, 0.2], { xray: true }); K.label('变压器|Transformer', [1.12, 0.5, 0.25], { xray: true });
      K.label('微波|Microwaves', [-0.5, 1.75, 0.3], { xray: true, from: 2, to: 2 }); K.label('水分子|Water molecule', [-0.25, 1.05, 0.55], { xray: true, from: 3 });
      K.label('转盘|Turntable', [-0.9, 0.36, 0.5], { to: 0 }); K.label('热汤|Hot soup', [-0.35, 0.75, 0.4], { from: 4 });
    }
  });

  /* ================= 4. electric oven ================= */
  H.item({
    id: 'oven', room: 'kitchen', e: '🎂', n: '电烤箱|Electric oven',
    what: '用上下发热管把一个隔热的箱子加热，用来烤蛋糕、面包和肉。|An insulated box heated by elements above and below, for baking cakes, bread and meat.',
    how: '电流流过上下两根发热管，发热管烧到发红，把热辐射到食物上，也把箱里的空气烤热。后面的风扇让热空气循环，每个角落温度差不多。温控器量着温度，太热就断电，凉了再接通。|Current makes the top and bottom elements glow. They radiate heat onto the food and warm the air inside. A fan at the back moves the hot air so every corner is about equally hot. A thermostat watches the temperature, cutting the power when it is too hot and switching it back on when it cools.',
    nums: [['功率|Power', '1500–3500 W'], ['温度范围|Temperature', '50–250°C'], ['容量|Capacity', '30–70 L'], ['预热|Preheating', '约 10–15 分钟|about 10–15 min']],
    year: 1892, place: ['加拿大渥太华|Ottawa, Canada', 45.42, -75.70],
    hist: '发明家托马斯·埃亨（Thomas Ahearn）在渥太华一家酒店，用电烤炉做出一整桌晚餐。|Inventor Thomas Ahearn cooked a whole dinner with electric ovens at a hotel in Ottawa.',
    facts: ['蛋糕会长高，是因为面糊里的气泡受热胀大。|A cake rises because gas bubbles in the batter swell with heat.', '每次开门，箱内温度会掉几十度，所以用玻璃门看就好。|Opening the door drops the heat by tens of degrees, so peek through the glass.'],
    safety: '玻璃门和烤架会烫伤，拿烤盘要戴厚的隔热手套；关掉以后箱内还会热很久。|The glass door and racks can burn, so use thick oven gloves. The inside stays hot long after it is switched off.',
    quiz: [
      ['后面的风扇有什么用？|What does the back fan do?', ['让食物变冷|Cools the food', '让热空气均匀|Spreads the heat evenly', '吹走灰尘|Blows dust off'], 1, '循环的热风让每一面都烤到。|Moving hot air bakes every side.'],
      ['温控器做什么？|What does the thermostat do?', ['控制温度|Keeps the set temperature', '控制灯光|Controls the lamp', '搅拌面糊|Mixes the batter'], 0, '太热就断电，凉了再加热。|It cuts power when too hot and restores it when cooler.'],
      ['蛋糕为什么会长高？|Why does a cake rise?', ['吸收了水|It soaks up water', '发热管吸它|The element pulls it', '气泡受热胀大|Gas bubbles expand'], 2, '热让气体膨胀，面糊再定型。|Heat expands the gas, then the batter sets.']
    ],
    wiki: ['Oven', '烤箱'], media: 'electric oven baking',
    ctrl: { n: '温度|Temperature', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '100°C', '150°C', '180°C', '220°C', '250°C'] },
    out: function (v) { return [['箱内温度|Inside', [28, 100, 150, 180, 220, 250][v] + '°C'], ['发热管颜色|Element colour', ['灰|grey', '暗红|dull red', '红|red', '橙红|orange-red', '亮橙|bright orange', '亮橙|bright orange'][v]], ['30 分钟后的蛋糕|Cake after 30 min', ['生的|raw', '没熟|undercooked', '淡黄|pale', '金黄|golden', '太深|too brown', '焦了|burnt'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '热风循环|Hot air', '烤熟|Baked'], powerAt: 0,
    view: { cam: [1.9, 3.0, 7.4], at: [0, 1.35, 0] },
    steps: [
      { c: '转动旋钮，电从插座流进烤箱。|Turn the knob and current flows from the socket into the oven.', chain: 0, cam: [1.4, 3.2, 8.2], at: [0, 1.6, -0.3] },
      { c: '电流穿过上下两根发热管，发热管慢慢变红。|Current passes through the elements at the top and bottom, and they start to glow red.', chain: 1, xray: true, cam: [1.7, 2.3, 5.6], at: [-0.15, 1.15, 0] },
      { c: '后面的风扇把热空气吹向四周，转一圈再吸回来。|The fan at the back pushes hot air round the box and draws it in again.', chain: 2, xray: true, cam: [1.3, 2.9, 5.4], at: [-0.15, 1.15, 0] },
      { c: '面糊里的气泡胀大，蛋糕长高，表面变成金黄色。|Bubbles in the batter swell, the cake rises, and the top turns golden.', chain: 3, cam: [0.7, 2.0, 5.2], at: [-0.2, 1.15, 0] },
      { c: '打开门，蛋糕烤好了！温度调太高会烤焦，试试看。|Open the door: the cake is done! Too high a setting burns it, so try the slider.', chain: 3, cam: [1.7, 3.4, 7.2], at: [0, 1.15, 0.4] }
    ],
    sound: 'heat',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#c9d3b4', top: '#cfc6b8' });
      var red = M.gloss('#a92f2b'), g = K.group([0, 0, 0]);
      feet(K, [-1.25, 1.25], [-0.6, 0.6], 0.11, 0.12, g);
      K.box(3.0, 0.12, 1.8, red, [0, 0.18, 0], { p: g, shell: true, r: 0.05 }); K.box(3.0, 0.14, 1.8, red, [0, 2.26, 0], { p: g, shell: true, r: 0.06 });
      K.box(0.1, 2.1, 1.8, red, [-1.45, 1.22, 0], { p: g, shell: true, r: 0.04 }); K.box(0.1, 2.1, 1.8, red, [1.45, 1.22, 0], { p: g, shell: true, r: 0.04 }); K.box(2.9, 2.0, 0.07, red, [0, 1.22, -0.86], { p: g, shell: true, r: 0.02 });
      var cav = M.metal('#8a8f98', { own: true, roughness: 0.55 }); cav.emissive = new T.Color('#ff7a2a');
      K.box(2.1, 0.03, 1.6, cav, [-0.36, 0.28, 0], { p: g, r: 0 }); K.box(2.1, 1.86, 0.03, cav, [-0.36, 1.22, -0.78], { p: g, r: 0 }); K.box(0.03, 1.86, 1.6, cav, [-1.37, 1.22, 0], { p: g, r: 0, shell: true }); K.box(0.03, 1.86, 1.6, cav, [0.68, 1.22, 0], { p: g, r: 0, shell: true }); K.box(2.1, 0.03, 1.6, cav, [-0.36, 2.15, 0], { p: g, r: 0, shell: true });
      /* control column with three knobs */
      K.box(0.74, 2.0, 0.08, M.steel(), [1.08, 1.22, 0.86], { p: g, shell: true, r: 0.03 });
      var ks = [1.82, 1.28, 0.74].map(function (y, i) { var q = knob(K, [1.08, y, 0.9], 0.18, '#22262d', { p: g }); K.shell(q); for (var t = 0; t < 9; t++) K.box(0.012, 0.045, 0.01, M.black(), [1.08 + Math.sin(t * 0.6 - 2.4) * 0.25, y + Math.cos(t * 0.6 - 2.4) * 0.25, 0.905], { p: g, rz: -(t * 0.6 - 2.4), cast: false, r: 0 }); return q; });
      var led = K.led([1.08, 0.42, 0.92], '#ff6a2a', 0.04, { p: g });
      /* drop-down glass door */
      var door = K.group([-0.36, 0.26, 0.86], { p: g });
      [[0, 0.1, 2.16, 0.2], [0, 1.78, 2.16, 0.24], [-0.99, 0.95, 0.18, 1.6], [0.99, 0.95, 0.18, 1.6]].forEach(function (b) { K.box(b[2], b[3], 0.09, M.black(), [b[0], b[1], 0], { p: door, r: 0.025, shell: true }); });
      K.box(1.84, 1.5, 0.03, M.glass('#5c4a3c', 0.16), [0, 0.95, 0], { p: door, r: 0 });
      K.rod([-0.85, 1.8, 0.17], [0.85, 1.8, 0.17], 0.05, M.chrome(), { p: door }); [-0.75, 0.75].forEach(function (x) { K.rod([x, 1.8, 0.03], [x, 1.8, 0.17], 0.035, M.chrome(), { p: door }); });
      /* rack, elements, fan */
      for (var i = 0; i < 13; i++) K.rod([-1.26 + i * 0.15, 0.78, -0.7], [-1.26 + i * 0.15, 0.78, 0.7], 0.012, M.chrome(), { p: g });
      [-0.7, 0.7].forEach(function (z) { K.rod([-1.34, 0.78, z], [0.62, 0.78, z], 0.02, M.chrome(), { p: g }); });
      var top = K.element([-0.36, 2.0, 0], 1.7, 1.1, 6, 0.035, { p: g }), bot = K.element([-0.36, 0.42, 0], 1.7, 1.1, 6, 0.035, { p: g });
      var fan = K.blades(6, 0.06, 0.36, 0.2, 0.7, M.metal('#dfe3e8'), [-0.36, 1.35, -0.7], { p: g }); K.torus(0.42, 0.02, M.chrome(), [-0.36, 1.35, -0.7], { p: g });
      var fm = K.motor([-0.36, 1.35, -1.02], { r: 0.17, len: 0.24 }); K.rod([0.4, 1.95, -0.7], [0.4, 1.95, 0], 0.02, M.copper(), { p: g });
      /* cake */
      var cake = K.group([-0.36, 0.8, 0.05], { p: g }), cm = M.matte('#f3dfae', { own: true }), top2 = M.matte('#f3dfae', { own: true }), c1 = tint(cm, '#f7e8bd', '#e2ad57', '#5a3218'), c2 = tint(top2, '#f7e8bd', '#c9782b', '#2a1a12');
      K.lathe([[0, 0.02], [0.58, 0.02], [0.66, 0.3], [0.69, 0.32]], M.metal('#a9adb5'), null, { p: cake });
      var cb = K.cyl(0.635, 0.56, 1, cm, [0, 0.2, 0], { p: cake }), ct = K.dome(0.635, top2, [0, 0.3, 0], { p: cake }); top2 = ct.material; c2 = tint(top2, '#f7e8bd', '#c9782b', '#2a1a12');
      var pr = prog(K, S, [0, 0, 0.25, 0.55, 1], function () { return S.v > 0 && S.step >= 2 ? 0.05 : 0; });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 ? S.k * [0, 0.3, 0.5, 0.68, 0.88, 1][S.v] : S.step === 4 ? 0.25 * (S.v > 0) : 0; });
      var op = ease(K, S, function () { return S.step === 4 ? 1 : 0; }, 2.5), fa = 0;
      K.on(function () {
        heat(top, h.v); heat(bot, h.v); cav.emissiveIntensity = h.v * 0.22 + (S.on ? 0.05 : 0);
        var rise = pr.p * [0, 0.25, 0.75, 1, 0.9, 0.7][S.v], br = pr.p * [0, 0.05, 0.3, 0.55, 0.78, 1][S.v];
        cb.scale.y = 0.26 + 0.26 * rise; cb.position.y = 0.04 + cb.scale.y / 2; ct.position.y = 0.04 + cb.scale.y; ct.scale.y = 0.03 + 0.36 * rise; c1(br * 0.9); c2(br);
        fa += S.dt * 9 * (S.v > 0 && S.step < 4 ? S.k : 0); fan.rotation.z = -fa; fm.run(fa, S.v > 0 ? S.k : 0);
        ks[0].rotation.z = -S.v * 0.8 + 2.2; ks[1].rotation.z = -1; ks[2].rotation.z = -1.6 + pr.p * 3; led.set(S.on && S.v > 0); door.rotation.x = 1.45 * op.v;
      });
      /* hot-air loops */
      [[[-0.36, 1.35, -0.6], [-1.15, 1.75, -0.4], [-1.2, 1.6, 0.5], [-0.5, 1.5, 0.6], [-0.36, 1.35, -0.5]], [[-0.36, 1.35, -0.6], [0.45, 1.75, -0.4], [0.5, 1.6, 0.5], [-0.2, 1.5, 0.6], [-0.36, 1.35, -0.5]], [[-0.36, 1.3, -0.6], [-1.15, 0.65, -0.4], [-1.2, 0.6, 0.5], [-0.3, 0.6, 0.65], [-0.36, 1.3, -0.5]], [[-0.36, 1.3, -0.6], [0.45, 0.65, -0.4], [0.5, 0.6, 0.5], [-0.3, 0.6, 0.65], [-0.36, 1.3, -0.5]]].forEach(function (q) { K.flow(q, { sharp: false, n: 12, color: '#ff6a2a', size: 0.14, speed: 1.2, when: function () { return S.xray && S.step >= 2 && S.v > 0; } }); });
      plug(K, S, -1.2, 3.0, [[-0.7, 2.6, -1.8], [0.4, 2.5, -1.8], [1.0, 2.1, -1.5], [1.08, 1.3, -1.05], [1.08, 1.2, -0.88]]);
      cur(K, S, [[1.08, 1.2, -0.86], [1.08, 1.82, 0.6], [0.75, 2.0, 0.55], [0.4, 2.0, 0], [-0.36, 2.0, 0.4], [-1.1, 2.0, 0]], { n: 12 }); cur(K, S, [[1.08, 1.2, -0.86], [1.08, 0.74, 0.6], [0.75, 0.42, 0.55], [0.4, 0.42, 0], [-0.36, 0.42, 0.4], [-1.1, 0.42, 0]], { n: 12 });
      K.steam([-0.36, 1.4, 0.1], function () { return S.step === 4 ? [0, 0.2, 0.5, 0.7, 0.9, 1][S.v] : 0; }, { h: 1.3, r: 0.35, n: 34, o: 0.4 });
      K.label('上发热管|Top element', [-0.9, 2.0, 0.5], { xray: true }); K.label('下发热管|Bottom element', [-0.9, 0.42, 0.5], { xray: true }); K.label('循环风扇|Fan', [-0.36, 1.35, -0.7], { xray: true, from: 1 });
      K.label('温控旋钮|Thermostat knob', [1.08, 1.82, 1.05], { to: 0 }); K.label('蛋糕|Cake', [-0.36, 1.3, 0.5], { from: 3 });
    }
  });

  /* ================= 5. induction cooker ================= */
  H.item({
    id: 'induction-cooker', room: 'kitchen', e: '🧲', n: '电磁炉|Induction cooker',
    what: '用变化的磁场让锅自己发热的炉子，没有火，台面也不直接加热。|A cooker that uses a changing magnetic field to make the pot itself hot. No flame, and the glass is not heated directly.',
    how: '电路把市电变成每秒来回两万次以上的电流，送进玻璃下面的铜线圈。线圈产生飞快变化的磁场，穿过玻璃，在铁锅底里引出一圈圈“涡电流”。锅底有电阻，涡电流让它自己发热。|The circuit turns mains power into current that switches more than 20,000 times a second in a copper coil under the glass. The fast-changing magnetic field passes through the glass and stirs up swirling “eddy currents” in the iron pot. The pot resists them, so it heats itself.',
    nums: [['功率|Power', '1200–2200 W'], ['线圈频率|Coil frequency', '约 20–100 kHz|about 20–100 kHz'], ['热效率|Efficiency', '约 80–90%|about 80–90%'], ['适合的锅|Works with', '磁铁能吸住的锅|pots a magnet sticks to']],
    year: 1971, place: ['美国匹兹堡|Pittsburgh, USA', 40.44, -79.99],
    hist: '电磁感应的专利在 1900 年代初就有了；1970 年代初，匹兹堡附近的实验室做出现代电磁炉的样机。|Patents go back to the early 1900s. In the early 1970s a laboratory near Pittsburgh built forerunners of today’s induction cookers.',
    facts: ['把一块磁铁贴到锅底，吸得住就能用。|Hold a magnet to the bottom of a pot: if it sticks, the pot will work.', '拿走锅，电磁炉会自己停，因为没有东西接收磁场。|Lift the pot away and the cooker stops, as nothing takes up the field.'],
    safety: '锅刚拿走时，玻璃会被锅传热而烫手。装有心脏起搏器的人要和它保持距离，并问医生。|The glass gets hot from the pot, so do not touch it afterwards. People with a pacemaker should keep a distance and ask their doctor.',
    quiz: [
      ['电磁炉上什么东西自己发热？|What heats itself on an induction cooker?', ['玻璃|The glass', '空气|The air', '锅底|The pot bottom'], 2, '磁场在锅底引出涡电流，锅底就发热。|The field drives eddy currents in the pot bottom, which heat it.'],
      ['哪种锅能用？|Which pot works?', ['铁锅|An iron pot', '玻璃锅|A glass pot', '陶锅|A clay pot'], 0, '要用磁铁吸得住的金属锅。|It needs metal that a magnet sticks to.'],
      ['玻璃下面藏着什么？|What hides under the glass?', ['火焰|A flame', '铜线圈|A copper coil', '热水|Hot water'], 1, '铜线圈产生变化的磁场。|The copper coil makes the changing field.']
    ],
    wiki: ['Induction cooking', '电磁炉'], media: 'induction cooktop pot',
    ctrl: { n: '火力|Heat level', min: 0, max: 5, step: 1, val: 4, names: ['关|Off', '1 保温|1 Warm', '2 小火|2 Low', '3 中火|3 Medium', '4 大火|4 High', '5 猛火|5 Boost'] },
    out: function (v) { return [['功率|Power', [0, 200, 600, 1100, 1600, 2100][v] + ' W'], ['磁场|Magnetic field', ['无|none', '很弱|very weak', '弱|weak', '中|medium', '强|strong', '最强|strongest'][v]], ['汤|Soup', ['冷的|cold', '温热|warm', '冒小泡|simmering', '微滚|gently boiling', '滚开|boiling', '大滚|boiling hard'][v]]]; },
    chain: ['电能|Electricity', '变化的磁场|Changing field', '涡电流|Eddy currents', '锅发热|Hot pot'], powerAt: 0,
    view: { cam: [1.8, 3.4, 5.2], at: [0.05, 1.15, 0] },
    steps: [
      { c: '电从插座流进炉子，按面板选火力。|Current flows from the socket into the cooker. Touch the panel to choose the heat.', chain: 0, cam: [1.6, 3.3, 7.2], at: [0, 1.4, -0.4] },
      { c: '玻璃下面，电路板让电流飞快地来回跑，送进螺旋形的铜线圈。|Under the glass, a circuit board switches the current back and forth very fast and feeds the spiral copper coil.', chain: 0, xray: true, cam: [1.5, 3.4, 4.0], at: [0, 0.35, 0.1] },
      { c: '线圈产生不断变化的磁场（粉红圈），穿过玻璃，进到锅底。|The coil makes a changing magnetic field (pink loops) that passes through the glass into the pot bottom.', chain: 1, xray: true, cam: [1.4, 1.9, 5.0], at: [0, 0.75, 0] },
      { c: '磁场在锅底推着电打转（橙色圈），锅底自己热起来。|The field pushes electricity round in circles in the pot bottom (orange rings), and the metal heats itself.', chain: 2, xray: true, cam: [1.2, 3.0, 4.2], at: [0, 0.6, 0] },
      { c: '热从锅底传给汤，汤滚了。火力越大，气泡越多。|The pot passes its heat to the soup, which boils. More power means more bubbles.', chain: 3 }
    ],
    sound: 'boil',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#a7b7c9', top: '#e3ded4' });
      feet(K, [-1.15, 1.15], [-0.75, 0.95], 0.12, 0.08);
      K.box(2.75, 0.34, 2.3, M.plastic('#eef0f2'), [0, 0.24, 0.1], { shell: true, r: 0.1 });
      K.box(2.68, 0.05, 2.22, M.gloss('#15171b'), [0, 0.42, 0.1], { shell: true, r: 0.02 });
      K.torus(0.92, 0.008, M.matte('#c9ced6'), [0, 0.448, -0.12], { rx: PI / 2, cast: false, shell: true }); K.torus(0.5, 0.006, M.matte('#8d939c'), [0, 0.448, -0.12], { rx: PI / 2, cast: false, shell: true });
      lcd(K, 0.62, 0.17, function () { return S.v ? [0, 200, 600, 1100, 1600, 2100][S.v] + 'W' : '-- --'; }, [0, 0.45, 1.02], { rx: -PI / 2, color: '#ff5a4a' });
      var bars = []; for (var i = 0; i < 5; i++) bars.push(K.box(0.09, 0.012, 0.06 + i * 0.022, M.glow('#ff8a2a', 0.05), [0.5 + i * 0.13, 0.45, 1.02], { r: 0, cast: false }));
      ['−', '+'].forEach(function (c, j) { K.text(c, 0.2, 0.2, [-0.62 + j * 0.2, 0.452, 1.02], { rx: -PI / 2, color: '#ffffff' }); });
      /* coil, ferrite bars, board, fan */
      var cu = M.copper({ own: true }); cu.emissive = new T.Color('#ff7a18');
      K.spiral([0, 0.32, -0.12], 0.2, 0.86, 11, 0.024, cu); K.cyl(0.95, 0.95, 0.02, M.matte('#f0ece0'), [0, 0.27, -0.12]);
      for (i = 0; i < 6; i++) { var fb = K.group([0, 0.24, -0.12]); fb.rotation.y = i * PI / 3; K.box(0.6, 0.03, 0.11, M.matte('#2d2f33'), [0.55, 0, 0], { p: fb }); }
      K.pcb(0.62, 0.42, [-0.95, 0.16, 0.95]); K.pcb(0.55, 0.4, [0.1, 0.16, 0.98]);
      var fan = K.group([1.02, 0.22, 0.88], { rx: -PI / 2 }), fb2 = K.blades(7, 0.05, 0.24, 0.16, 0.6, M.plastic('#3b424d'), null, { p: fan }); K.torus(0.27, 0.025, M.black(), null, { p: fan });
      /* pot with soup */
      var pot = K.group([0, 0.45, -0.12]), st = M.steel();
      K.lathe([[0, 0], [0.8, 0], [0.86, 0.06], [0.86, 0.95], [0.9, 0.98], [0.83, 0.96], [0.82, 0.08], [0, 0.05]], st, null, { p: pot, shell: true });
      [-1, 1].forEach(function (s) { K.tube([[s * 0.85, 0.72, -0.22], [s * 1.08, 0.76, -0.2], [s * 1.12, 0.77, 0], [s * 1.08, 0.76, 0.2], [s * 0.85, 0.72, 0.22]], 0.045, M.black(), { p: pot, sides: 16, shell: true }); });
      var base = M.metal('#8a8f98', { own: true }); base.emissive = new T.Color('#ff4a12'); var bd = K.cyl(0.8, 0.8, 0.045, base, [0, 0.03, 0], { p: pot });
      var soup = K.liquid([0, 0.5, -0.12], 0.81, 1, '#f2a94a'); soup.mat.opacity = 0.75;
      var bits = K.group([0, 1.17, -0.12]), food = [];
      for (i = 0; i < 15; i++) { var a = i * 2.4, q = 0.17 * Math.sqrt(i + 0.4), f = K.group([Math.cos(a) * q, 0, Math.sin(a) * q], { p: bits }); if (i % 3 === 0) K.cyl(0.11, 0.11, 0.06, M.gloss('#ef7d2e'), null, { p: f }); else if (i % 3 === 1) K.ball(0.1, M.matte('#fbf3dc'), null, { p: f, s: [1, 0.8, 1] }); else K.box(0.2, 0.025, 0.09, M.matte('#4f9e45'), null, { p: f, ry: i, rz: 0.2 }); food.push(f); }
      /* glass lid */
      var lid = K.group([0, 1.44, -0.12]); var ld = K.dome(0.87, M.glass('#dff1f7', 0.16), null, { p: lid }); ld.scale.y = 0.28; K.torus(0.87, 0.028, M.chrome(), null, { p: lid, rx: PI / 2 }); K.cyl(0.05, 0.07, 0.1, M.chrome(), [0, 0.28, 0], { p: lid }); K.ball(0.12, M.black(), [0, 0.38, 0], { p: lid, s: [1, 0.7, 1] });
      var h = ease(K, S, function () { return S.step >= 1 ? S.k * S.v / 5 : 0; });
      /* eddy currents */
      [0.25, 0.48, 0.7].forEach(function (r, j) { var p = []; for (var i = 0; i <= 24; i++) { var a = i / 24 * PI * 2 * (j % 2 ? -1 : 1); p.push([Math.cos(a) * r, 0.52, -0.12 + Math.sin(a) * r]); } K.flow(p, { sharp: false, n: 10 + j * 8, color: '#ff5a1f', size: 0.17, speed: 1.6, when: function () { return S.xray && S.step >= 3 && h.v > 0.05; } }); });
      var fld = K.field([0, 0.42, -0.12], 0.8, { n: 8, tall: 0.75, when: function () { return S.xray && S.step >= 1 && h.v > 0.05; } });
      K.on(function () {
        cu.emissiveIntensity = h.v * (0.25 + 0.35 * Math.abs(Math.sin(S.t * 9))); base.emissiveIntensity = h.v * 0.9; fb2.rotation.z -= S.dt * 16 * (S.v > 0 ? S.k : 0); fld.scale.setScalar(0.65 + 0.35 * h.v);
        var b = H.clamp((h.v - 0.2) / 0.8); soup.set(0.68, 0.05 * b, S.t); lid.position.y = 1.44 + 0.02 * b * Math.abs(Math.sin(S.t * 17)); lid.rotation.z = 0.015 * b * Math.sin(S.t * 13);
        for (var i = 0; i < food.length; i++) { food[i].position.y = 0.02 + 0.05 * b * Math.sin(S.t * 6 + i * 1.7); food[i].rotation.x = 0.4 * b * Math.sin(S.t * 4 + i); }
        for (i = 0; i < 5; i++) bars[i].material.emissiveIntensity = S.on && i < S.v ? 1.5 : 0.04;
      });
      plug(K, S, -1.25, 2.5, [[-1.55, 1.4, -1.7], [-1.6, 0.4, -1.6], [-1.4, 0.06, -1.4], [-0.9, 0.12, -1.25], [-0.8, 0.2, -1.05]]);
      cur(K, S, [[-0.8, 0.2, -1.0], [-1.2, 0.2, -0.5], [-1.15, 0.24, 0.9], [-0.9, 0.24, 0.95], [-0.5, 0.26, 0.7], [-0.2, 0.32, 0.08], [0.5, 0.33, 0.3], [0.6, 0.33, -0.5], [-0.3, 0.33, -0.75], [-0.75, 0.33, -0.1]], { n: 20 });
      bubs(K, [0, 0.52, -0.12], 0.72, 0.68, function () { return H.clamp((h.v - 0.25) / 0.75); }, { n: 110, size: 0.16 });
      K.steam([0.5, 1.5, 0.1], function () { return H.clamp((h.v - 0.2) / 0.8); }, { h: 1.3, r: 0.25, n: 40, size: 0.42 });
      K.label('铜线圈|Copper coil', [0.75, 0.32, 0.25], { xray: true }); K.label('磁场|Magnetic field', [-0.85, 0.75, -0.1], { xray: true, from: 2, to: 2 }); K.label('涡电流|Eddy currents', [-0.4, 0.55, 0.35], { xray: true, from: 3 });
      K.label('玻璃面板|Glass top', [-1.0, 0.45, 0.8], { to: 0 }); K.label('控制电路|Control circuit', [-0.95, 0.2, 0.95], { xray: true, to: 1 });
    }
  });

  /* ================= 6. ceramic (radiant) cooker ================= */
  H.item({
    id: 'ceramic-cooker', room: 'kitchen', e: '🔴', n: '电陶炉|Ceramic hob',
    what: '玻璃下的发热丝烧红，用红外线把热射到锅上的炉子，什么锅都能用。|A hob whose wire glows red under the glass and beams infrared heat up at the pan. Any pan will do.',
    how: '玻璃下面盘着一圈带状发热丝，电流通过后烧到几百度、发出红光。大部分热以看不见的红外线穿过微晶玻璃，射到锅底，锅再把热传给食物。温控开关会一开一关，保持选好的火力。|Under the glass lies a coiled heating ribbon. Current heats it to hundreds of degrees until it glows red. Most of the heat leaves as invisible infrared, passes through the glass-ceramic and strikes the pan, which cooks the food. A thermostat clicks on and off to hold the level you choose.',
    nums: [['功率|Power', '1200–2200 W'], ['发热丝温度|Ribbon temperature', '可超过 600°C|can pass 600°C'], ['热效率|Efficiency', '约 70%|about 70%'], ['适合的锅|Works with', '所有平底锅具|any flat-bottomed pan']],
    year: 1953, place: ['美国纽约州康宁|Corning, New York, USA', 42.14, -77.05],
    hist: '化学家唐纳德·斯图基（S. Donald Stookey）的炉子意外过热，玻璃变成不易碎的微晶玻璃。后来它成了炉面材料。|Chemist S. Donald Stookey’s furnace overheated by accident and turned glass into tough glass-ceramic. It later became the top of these hobs.',
    facts: ['微晶玻璃遇冷遇热几乎不胀不缩，所以不容易裂。|Glass-ceramic hardly grows or shrinks with heat, so it rarely cracks.', '热横向传得很慢，锅旁边的玻璃凉得多。|Heat spreads sideways slowly, so the glass beside the pan stays much cooler.'],
    safety: '关掉后玻璃仍然非常烫，看不出来也不能摸；等“余热”灯灭了再擦。|The glass stays very hot after switching off even when it looks normal. Wait for the “hot” light to go out before wiping it.',
    quiz: [
      ['热怎样穿过玻璃？|How does heat get through the glass?', ['用红外线|As infrared', '用风|As wind', '用声音|As sound'], 0, '红外线像光一样穿过去。|Infrared passes through like light.'],
      ['它和电磁炉有什么不同？|How is it different from induction?', ['不用电|It uses no power', '只能煮水|It only boils water', '什么锅都能用|It works with any pan'], 2, '它直接用热，不靠磁场，所以不挑锅。|It uses heat, not magnetism, so any pan works.'],
      ['关掉后可以马上摸吗？|Can you touch it right after switching off?', ['可以|Yes', '不可以，还很烫|No, it is still very hot', '湿手就可以|Yes, with wet hands'], 1, '玻璃会保持热很久。|The glass stays hot for a long time.']
    ],
    wiki: ['Glass-ceramic', '微晶玻璃'], media: 'ceramic hob glowing',
    ctrl: { n: '火力|Heat level', min: 0, max: 5, step: 1, val: 4, names: ['关|Off', '1', '2', '3', '4', '5 最大|5 Max'] },
    out: function (v) { return [['功率|Power', v * 400 + ' W'], ['发热丝|Ribbon', ['灰色|grey', '暗红|dull red', '红|red', '亮红|bright red', '橙红|orange-red', '橙色|orange'][v]], ['煎蛋时间|Time to fry an egg', ['—', '约 9 分钟|about 9 min', '约 6 分钟|about 6 min', '约 4 分钟|about 4 min', '约 3 分钟|about 3 min', '约 2 分钟|about 2 min'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '红外线|Infrared', '煎熟|Fried'], powerAt: 0,
    view: { cam: [1.5, 4.7, 4.9], at: [0.05, 0.75, 0.05] },
    steps: [
      { c: '扭动旋钮，电从插座流进炉子。|Turn the knob and current flows from the socket into the hob.', chain: 0, cam: [1.2, 4.2, 6.4], at: [0, 1.0, -0.3] },
      { c: '电流穿过盘成圈的发热丝，发热丝烧得通红。|Current runs through the coiled ribbon until it glows red.', chain: 1, xray: true, cam: [1.4, 3.0, 4.2], at: [0, 0.4, 0] },
      { c: '红外线（红色箭头）像光一样穿过玻璃，射到锅底。|Infrared rays (red arrows) pass through the glass like light and strike the pan.', chain: 2, xray: true, cam: [1.6, 1.5, 4.8], at: [0, 0.65, 0] },
      { c: '锅底变热，透明的蛋清遇热凝固成白色。|The pan heats up, and the clear egg white sets and turns white.', chain: 3, cam: [0.7, 4.0, 3.6], at: [0.05, 0.6, 0.1] },
      { c: '滋滋响，煎蛋好了！不管铝锅、铁锅、陶锅都能用。|Sizzle! The egg is ready. Aluminium, iron or clay pans all work.', chain: 3 }
    ],
    sound: 'sizzle',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#b9c9a5', top: '#cbbfae' });
      feet(K, [-0.8, 0.8], [-0.8, 0.8], 0.12, 0.08);
      K.lathe([[0.1, 0.08], [1.2, 0.08], [1.36, 0.16], [1.38, 0.36], [1.34, 0.4]], M.steel(), null, { shell: true });
      K.cyl(1.3, 1.3, 0.03, M.matte('#141519'), [0, 0.22, 0], { shell: true });
      K.cyl(1.335, 1.335, 0.04, M.glass('#1b1c22', 0.4), [0, 0.4, 0]); K.torus(1.35, 0.025, M.chrome(), [0, 0.41, 0], { rx: PI / 2, shell: true });
      /* knob panel in front */
      K.box(1.1, 0.3, 0.3, M.steel(), [0, 0.23, 1.38], { r: 0.08, shell: true }); var kn = knob(K, [0, 0.24, 1.54], 0.13, '#22262d'); K.shell(kn); var hot = K.led([0.35, 0.26, 1.545], '#ff3b30', 0.035);
      K.text('HOT', 0.2, 0.08, [0.35, 0.16, 1.546], { color: '#8c1c14' });
      /* insulation and ribbon */
      K.cyl(1.16, 1.16, 0.06, M.matte('#efe9da'), [0, 0.26, 0]); var rib = M.glow('#ff4a14', 0); rib.color.set('#6d7078');
      var sp = K.spiral([0, 0.335, 0], 0.14, 1.08, 7, 0.036, rib); sp.scale.y = 1.4;
      var halo = K.glow([0, 0.46, 0], '#ff4a1a', 3.4); halo.material.opacity = 0;
      K.rod([-1.05, 0.36, 0.1], [0.2, 0.36, 0.1], 0.025, M.brass()); K.box(0.18, 0.12, 0.14, M.white(), [-1.14, 0.32, 0.1]);
      /* pan, egg, sausages, tomato */
      var pan = K.group([0.05, 0.43, -0.05]), pm = M.metal('#3b3f46', { roughness: 0.5 });
      K.lathe([[0, 0], [0.74, 0], [0.8, 0.05], [0.95, 0.3], [0.98, 0.31], [0.91, 0.28], [0.76, 0.07], [0, 0.045]], pm, null, { p: pan, shell: true });
      var hd = K.group(null, { p: pan }); hd.rotation.y = -0.65; K.tube([[0.93, 0.24, 0], [1.2, 0.36, 0], [1.5, 0.44, 0], [1.75, 0.45, 0]], 0.07, M.wood('#a06a3c'), { p: hd, sides: 16, shell: true }); K.rod([0.88, 0.22, 0], [1.22, 0.37, 0], 0.05, M.chrome(), { p: hd });
      var wm = M.gloss('#fffdf6', { own: true, transparent: true, opacity: 0.3 }), egg = K.group([-0.2, 0.05, -0.05], { p: pan }), pts = [];
      for (var i = 0; i < 40; i++) { var a = i / 40 * PI * 2, r = 0.42 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      K.extrude(pts, 0.045, wm, [0, 0.03, 0], { p: egg, rx: -PI / 2 }).castShadow = true; var rimm = M.matte('#b97a34', { own: true, transparent: true, opacity: 0 }); var rim = K.extrude(pts, 0.03, rimm, [0, 0.015, 0], { p: egg, rx: -PI / 2 }); rim.scale.set(1.05, 1.05, 1);
      K.ball(0.17, M.gloss('#ffb21c'), [0.03, 0.06, 0.02], { p: egg, s: [1, 0.55, 1] });
      var sm = M.gloss('#d98a72', { own: true }), sc = tint(sm, '#e0a08c', '#a3452a');
      [0, 1].forEach(function (j) { K.tube([[0.38, 0.13, -0.5 + j * 0.12], [0.58 + j * 0.03, 0.13, -0.15], [0.5 + j * 0.12, 0.13, 0.3 - j * 0.1]].map(function (p) { return [p[0] - 0.02 + j * 0.1, p[1], p[2]]; }), 0.075, sm, { p: pan }); });
      K.cyl(0.13, 0.13, 0.07, M.gloss('#dd3b2f'), [0.05, 0.09, 0.55], { p: pan }); K.cyl(0.12, 0.12, 0.07, M.gloss('#dd3b2f'), [0.33, 0.09, 0.5], { p: pan });
      var h = ease(K, S, function () { return S.step >= 1 ? S.k * S.v / 5 : 0; }), pr = prog(K, S, [0, 0, 0, 0.35, 1], function () { return S.step >= 3 ? S.v * 0.04 : 0; });
      var ir = K.group(null), arr = []; K.onlyXray(ir);
      for (i = 0; i < 12; i++) { var g = K.group(null, { p: ir }); a = i * 2.4; r = 0.23 * Math.sqrt(i + 0.6); K.arrow([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r, 0.24, Math.sin(a) * r], '#ff3a2a', 0.018, { p: g }); arr.push(g); }
      K.on(function () {
        heat(rib, h.v * (1.35 + 0.08 * Math.sin(S.t * 5))); halo.material.opacity = h.v * 0.32;
        var c = pr.p * (S.v > 0 ? 1 : 0); wm.opacity = 0.3 + 0.7 * Math.min(1, c * 1.6); rimm.opacity = H.clamp(c * S.v / 4 - 0.35) * 1.4; sc(c * Math.min(1, S.v / 4)); egg.rotation.z = 0.01 * h.v * Math.sin(S.t * 22);
        kn.rotation.z = -S.v * 0.9; hot.set(h.v > 0.05);
        for (var i = 0; i < arr.length; i++) { arr[i].position.y = 0.38 + 0.2 * H.frac(S.t * 0.8 + i * 0.37); arr[i].visible = h.v > 0.04; }
      });
      plug(K, S, -1.2, 2.4, [[-1.5, 1.4, -1.7], [-1.65, 0.35, -1.55], [-1.4, 0.06, -1.4], [-0.9, 0.14, -1.25], [-0.8, 0.22, -1.05]]);
      cur(K, S, [[-0.8, 0.22, -1.0], [-1.14, 0.3, 0.1], [-1.08, 0.36, 0], [-0.7, 0.36, -0.75], [0.1, 0.36, -1.0], [0.9, 0.36, -0.35], [0.8, 0.36, 0.5], [0, 0.36, 0.85], [-0.65, 0.36, 0.4], [-0.5, 0.36, -0.35], [0.2, 0.36, -0.5], [0.4, 0.36, 0.15], [0, 0.36, 0.2]], { n: 26 });
      K.steam([0, 0.6, 0], function () { return S.step >= 3 ? h.v * h.v : 0; }, { h: 1.2, r: 0.5, n: 36, o: 0.4 });
      K.particles(26, '#fff3c8', 0.07, function (i, v, S) { if (S.step < 3 || i > 26 * h.v) return false; var u = H.frac(S.t * 1.6 + H.rnd(i)), a = H.rnd(i + 2) * 6.28, r = 0.3 + 0.4 * H.rnd(i + 5); v.set(0.05 + Math.cos(a) * r, 0.5 + 0.35 * u * (1 - u) * 4 * H.rnd(i + 9), Math.sin(a) * r); }, { tex: 'drop' });
      K.label('发热丝|Glowing ribbon', [0.75, 0.36, 0.7], { xray: true }); K.label('红外线|Infrared', [-0.6, 0.6, 0.4], { xray: true, from: 2, to: 2 }); K.label('微晶玻璃|Glass-ceramic', [-1.0, 0.43, 0.65], { from: 0, to: 2 }); K.label('余热灯|Hot light', [0.42, 0.26, 1.55], { from: 4 });
    }
  });

  /* ================= 7. toaster ================= */
  H.item({
    id: 'toaster', room: 'kitchen', e: '🍞', n: '烤面包机|Toaster',
    what: '把面包片夹在发红的电热丝中间，烤到金黄再自动弹起来。|It toasts bread between glowing wires, then pops it up when it is done.',
    how: '压下拉杆，面包下降，弹簧被拉长，同时接通电源。电流流过云母片上的镍铬丝，镍铬丝发红，用红外线烤面包。电磁铁一直吸住拉杆；定时电路时间一到就断电，电磁铁松开，弹簧把面包弹起来。|Pushing the lever lowers the bread, stretches a spring and switches on the power. Current makes the nichrome wires on mica sheets glow, and their infrared toasts the bread. An electromagnet holds the lever down. When the timer ends, the magnet lets go and the spring pops the toast up.',
    nums: [['功率|Power', '700–1200 W'], ['镍铬丝|Nichrome wire', '约 600–700°C|about 600–700°C'], ['烤色反应|Browning starts', '约 140°C 以上|above about 140°C'], ['时间|Time', '1–4 分钟|1–4 min']],
    year: 1921, place: ['美国明尼阿波利斯|Minneapolis, USA', 44.98, -93.27],
    hist: '查尔斯·斯特赖特（Charles Strite）讨厌工厂食堂的焦面包，发明了会自动弹起的烤面包机，1921 年取得专利。|Charles Strite was tired of burnt toast in his factory canteen, so he invented a toaster that pops up. It was patented in 1921.',
    facts: ['面包变香变黄叫“美拉德反应”，是糖和蛋白质受热后的变化。|The browning and nice smell are the Maillard reaction between sugars and proteins.', '冰冻面包要更久，因为要先把冰化掉。|Frozen bread takes longer, because the ice must melt first.'],
    safety: '面包卡住时先拔掉插头，等它凉了再取。绝不能用刀叉伸进去，里面的电热丝带电。|If bread gets stuck, unplug it and let it cool. Never poke in a knife or fork: the wires inside are live.',
    quiz: [
      ['什么把面包压在下面？|What holds the bread down?', ['胶水|Glue', '风|Wind', '电磁铁|An electromagnet'], 2, '通电时电磁铁吸住拉杆。|While powered, the magnet grips the lever.'],
      ['面包为什么会弹起来？|Why does the toast pop up?', ['面包变轻了|It gets lighter', '弹簧拉它|A spring pulls it', '热气吹它|Hot air blows it'], 1, '断电后电磁铁松开，弹簧弹回。|The magnet lets go and the spring springs back.'],
      ['面包卡住，第一步做什么？|Bread is stuck. What first?', ['拔插头|Unplug it', '用叉子挖|Dig with a fork', '倒水|Pour in water'], 0, '里面的电热丝带电又很烫。|The wires inside are live and hot.']
    ],
    wiki: ['Toaster', '烤面包机'], media: 'pop-up toaster',
    ctrl: { n: '烤色|Browning', min: 1, max: 6, step: 1, val: 3, names: ['1 微温|1 Warm', '2 浅黄|2 Light', '3 金黄|3 Golden', '4 焦黄|4 Brown', '5 深色|5 Dark', '6 焦黑|6 Burnt'] },
    out: function (v) { return [['烤的时间|Toasting time', [60, 90, 120, 160, 200, 240][v - 1] + ' 秒|' + [60, 90, 120, 160, 200, 240][v - 1] + ' s'], ['面包颜色|Toast', ['白|white', '浅黄|light', '金黄|golden', '焦黄|brown', '深褐|dark', '黑|black'][v - 1]], ['口感|Texture', ['软|soft', '微脆|a bit crisp', '外脆内软|crisp, soft inside', '脆|crisp', '很脆|very crisp', '苦|bitter'][v - 1]]]; },
    chain: ['电能|Electricity', '电磁铁吸住|Magnet holds', '电热丝发红|Red-hot wires', '弹簧弹起|Spring pops'], powerAt: 0,
    view: { cam: [2.0, 3.6, 6.0], at: [0, 1.3, 0] },
    steps: [
      { c: '放进面包，压下右边的拉杆，电就接通了。|Put in the bread and push down the lever on the right. This switches on the power.', chain: 0, cam: [1.8, 3.4, 7.0], at: [0, 1.35, -0.3] },
      { c: '里面的电磁铁通电，牢牢吸住拉杆；弹簧被拉长了。|Inside, an electromagnet grips the lever, and the spring is stretched.', chain: 1, xray: true, cam: [3.4, 1.9, 4.0], at: [0.75, 0.75, 0] },
      { c: '电流穿过云母片上的镍铬丝，镍铬丝烧得通红，射出红外线。|Current runs through nichrome wire on the mica sheets. It glows red and sends out infrared.', chain: 2, xray: true, cam: [1.7, 2.7, 4.8], at: [0, 0.95, 0] },
      { c: '面包表面的水分先跑掉，超过约 140°C 就开始变黄变香。|The surface dries first. Above about 140°C it turns brown and smells good.', chain: 2, xray: true, cam: [0.5, 2.2, 4.4], at: [0, 0.95, 0] },
      { c: '时间到！断电，电磁铁松手，弹簧把面包弹起来。|Time is up! The power cuts, the magnet lets go, and the spring pops the toast.', chain: 3 }
    ],
    sound: 'heat',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#e0a98f', top: '#d8d2c8' });
      var ch = M.chrome({ roughness: 0.16 }), bl = M.gloss('#2f7f86');
      feet(K, [-0.95, 0.95], [-0.45, 0.45], 0.1, 0.1);
      K.box(2.5, 0.2, 1.4, M.black(), [0, 0.2, 0], { shell: true, r: 0.08 });
      [-0.62, 0.62].forEach(function (z) { K.box(2.3, 1.45, 0.14, bl, [0, 1.0, z], { shell: true, r: 0.06 }); });
      [-1.16, 1.16].forEach(function (x) { K.box(0.16, 1.45, 1.36, bl, [x, 1.0, 0], { shell: true, r: 0.07 }); });
      [[-0.5, 0.2], [0, 0.18], [0.5, 0.2]].forEach(function (q) { K.box(2.2, 0.07, q[1], ch, [0, 1.71, q[0]], { shell: true, r: 0.02 }); }); [-0.93, 0.93].forEach(function (x) { K.box(0.36, 0.07, 1.16, ch, [x, 1.71, 0], { shell: true, r: 0.02 }); });
      K.box(2.0, 0.05, 1.1, M.metal('#8f949c'), [0, 0.33, 0]);
      K.box(1.7, 0.035, 0.02, ch, [0, 1.28, 0.7], { shell: true, r: 0.01 });
      var kn = knob(K, [0.72, 0.68, 0.69], 0.15, '#f4f1e8'); K.shell(kn); for (var i = 0; i < 6; i++) K.ball(0.016, M.white(), [0.72 + Math.sin(i * 0.8 - 2) * 0.24, 0.68 + Math.cos(i * 0.8 - 2) * 0.24, 0.695], { shell: true });
      var led = K.led([0.72, 1.07, 0.7], '#ff8a2a', 0.035);
      /* mica sheets with nichrome wire */
      var els = [-0.46, 0, 0.46].map(function (z) { K.box(1.5, 1.05, 0.02, M.matte('#d9cdb0', { transparent: true, opacity: 0.22 }), [-0.1, 0.98, z], { r: 0, cast: false }); return K.element([-0.1, 0.98, z + (z === 0 ? 0 : z < 0 ? 0.03 : -0.03)], 1.3, 0.92, 12, 0.018, { rx: PI / 2 }); });
      /* bread */
      function slice(k) { var p = [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.2], [0.63, 0.32], [0.62, 0.46], [0.48, 0.57], [0.2, 0.62], [-0.2, 0.62], [-0.48, 0.57], [-0.62, 0.46], [-0.63, 0.32], [-0.55, 0.2]]; return p.map(function (q) { return [q[0] * k, q[1] * k]; }); }
      var crumb = M.matte('#f3e2b8', { own: true }), crust = M.matte('#b9773a', { own: true }), t1 = tint(crumb, '#f8ebcb', '#cf8f42', '#24150c'), t2 = tint(crust, '#c98a4c', '#8f5526', '#1a0f08');
      var car = K.group([-0.1, 0, 0]); [-0.23, 0.23].forEach(function (z) { K.extrude(slice(1), 0.13, crust, [0, 0, z], { p: car }); K.extrude(slice(0.88), 0.15, crumb, [0, 0, z], { p: car }); K.box(1.25, 0.03, 0.1, M.chrome(), [0, -0.6, z], { p: car }); });
      /* lever, spring, electromagnet, board */
      K.box(0.06, 1.0, 0.1, M.black(), [1.25, 1.02, 0], { r: 0.01, shell: true });
      K.rod([0.96, 0.35, 0], [0.96, 1.65, 0], 0.025, ch); var slide = K.group([0.96, 0, 0]); K.box(0.3, 0.09, 0.2, M.metal(), [0, 0, 0], { p: slide }); K.box(0.62, 0.05, 0.08, M.metal(), [0.12, 0, 0], { p: slide }); K.box(0.24, 0.12, 0.36, M.black(), [0.42, 0, 0], { p: slide }); K.box(0.22, 0.03, 0.05, M.metal(), [-0.2, 0, 0], { p: slide }); K.box(0.16, 0.06, 0.18, M.iron(), [0, -0.07, 0.25], { p: slide });
      var spr = K.coil([0.96, 1.0, 0], 0.07, 1, 12, 0.014, M.steel());
      K.cyl(0.08, 0.08, 0.2, M.iron(), [0.96, 0.44, 0.25]); var mc = M.copper({ own: true }); mc.emissive = new T.Color('#ff7a18'); K.coil([0.96, 0.44, 0.25], 0.1, 0.15, 7, 0.018, mc);
      K.pcb(0.36, 0.5, [0.94, 0.98, 0.5], { rx: PI / 2 });
      K.waves([0.96, 0.52, 0.25], { n: 3, r0: 0.08, r1: 0.26, axis: 'y', color: '#e0338a', when: function () { return S.xray && S.step >= 1 && S.step < 4; } });
      var y = 1.45, vy = 0, h = ease(K, S, function () { return S.step >= 1 && S.step < 4 ? S.k : 0; }, 1.6), pr = prog(K, S, [0, 0, 0.1, 0.5, 1], function () { return S.step >= 2 && S.step < 4 ? 0.06 : 0; });
      K.on(function () {
        var goal = S.step === 4 ? 1.55 : S.step === 0 ? (S.f < 0.45 ? 1.45 : 0.98) : 0.98, n = 6, dt = S.dt / n;
        for (var i = 0; i < n; i++) { vy += ((goal - y) * (S.step === 4 ? 160 : 60) - vy * (S.step === 4 ? 9 : 14)) * dt; y += vy * dt; }
        car.position.y = y; slide.position.y = y - 0.32; var len = Math.max(0.1, 1.62 - slide.position.y); spr.scale.y = len; spr.position.y = 1.62 - len / 2;
        els.forEach(function (e) { heat(e, h.v); }); mc.emissiveIntensity = S.step >= 1 && S.step < 4 ? 0.7 : 0;
        var b = pr.p * [0.04, 0.22, 0.42, 0.6, 0.78, 1][S.v - 1]; t1(b); t2(b); kn.rotation.z = -(S.v - 1) * 0.8 + 2; led.set(S.step < 4 && S.on && (S.step > 0 || S.f > 0.45));
      });
      plug(K, S, -1.2, 2.7, [[-1.5, 1.6, -1.7], [-1.6, 0.4, -1.5], [-1.3, 0.06, -1.2], [-0.6, 0.12, -0.9], [-0.5, 0.22, -0.7]]);
      cur(K, S, [[-0.5, 0.25, -0.65], [-0.9, 0.35, 0], [-0.75, 0.55, 0], [-0.75, 1.4, 0], [-0.4, 1.4, 0], [-0.4, 0.55, 0], [0, 0.55, 0], [0, 1.4, 0], [0.4, 1.4, 0], [0.4, 0.55, 0], [0.94, 0.42, 0.25], [0.94, 0.9, 0.48]], { n: 24, when: function () { return S.step < 4; } });
      K.steam([-0.1, 1.95, 0], function () { return S.step === 4 ? 0.35 + 0.65 * (S.v - 1) / 5 : S.step === 3 ? 0.35 : 0; }, { h: 1.2, r: 0.35, n: 30, o: 0.4, color: '#f5f5f5' });
      K.label('镍铬丝|Nichrome wire', [-0.55, 0.9, 0.46], { xray: true, from: 2 }); K.label('电磁铁|Electromagnet', [0.96, 0.42, 0.35], { xray: true }); K.label('弹簧|Spring', [0.96, 1.4, 0], { xray: true }); K.label('拉杆|Lever', slide, { to: 0 }); K.label('烤色旋钮|Browning dial', [0.72, 0.68, 0.85], { from: 4 });
    }
  });

  /* ================= 8. air fryer ================= */
  H.item({
    id: 'air-fryer', room: 'kitchen', e: '🍟', n: '空气炸锅|Air fryer',
    what: '用高速热风代替热油，让薯条和鸡翅外脆里嫩的小烤箱。|A small oven that uses fast hot air instead of hot oil to make chips and wings crisp.',
    how: '顶部的发热管把空气烤热，上面的风扇把热风猛吹下来。热风沿着锅边往下冲，再从炸篮底的小孔钻上来，绕着食物转。快速的热风带走表面的水分，表面就变脆变黄。|A coil at the top heats the air and a fan just above drives it down hard. The hot air rushes down the sides, comes up through the holes in the basket and swirls round the food. The fast air dries the surface, which turns crisp and golden.',
    nums: [['功率|Power', '1200–1800 W'], ['温度|Temperature', '80–200°C'], ['用油|Oil needed', '约 1 汤匙或不用|about 1 tablespoon or none'], ['薯条时间|Chips take', '15–20 分钟|15–20 min']],
    year: 2010, place: ['德国柏林|Berlin, Germany', 52.52, 13.40],
    hist: '家用空气炸锅 2010 年在柏林的电器展上亮相，核心设计来自荷兰发明家弗雷德·范德韦伊（Fred van der Weij）。|The home air fryer was shown at a Berlin electronics fair in 2010. Its key design came from Dutch inventor Fred van der Weij.',
    facts: ['它其实不是“炸”，而是强力的热风烘烤。|It does not really fry: it is powerful hot-air baking.', '篮子别塞满，留空隙让风通过才会脆。|Do not pack the basket. Air needs gaps to make food crisp.'],
    safety: '后面的出风口会喷热气，要离墙约 10 厘米；拉出炸篮时热气扑面，脸别靠近。|Hot air blows from the back, so leave about 10 cm to the wall. Keep your face back when you pull out the basket.',
    quiz: [
      ['空气炸锅靠什么把食物变脆？|What makes food crisp in an air fryer?', ['很多油|Lots of oil', '快速的热风|Fast hot air', '微波|Microwaves'], 1, '热风带走表面水分。|The hot air dries the surface.'],
      ['风扇在哪里？|Where is the fan?', ['在篮子里|In the basket', '在插头里|In the plug', '在顶部|At the top'], 2, '它在发热管上面，把热风往下吹。|It sits above the coil and blows hot air down.'],
      ['篮子塞得太满会怎样？|What if the basket is too full?', ['风过不去，不脆|Air cannot pass, so it stays soft', '更快熟|It cooks faster', '变冷|It gets cold'], 0, '每一面都要吹到热风。|Every side needs hot air.']
    ],
    wiki: ['Air fryer', '空气炸锅'], media: 'air fryer fries basket',
    ctrl: { n: '温度|Temperature', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '80°C 保温|80°C warm', '140°C', '180°C 薯条|180°C chips', '200°C 最高|200°C max'] },
    out: function (v) { return [['热风|Hot air', [28, 80, 140, 180, 200][v] + '°C'], ['功率|Power', [0, 400, 900, 1300, 1500][v] + ' W'], ['15 分钟后|After 15 min', ['生的|raw', '软软的|soft', '淡黄|pale', '金黄酥脆|golden and crisp', '深褐很脆|dark, very crisp'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '高速热风|Fast hot air', '酥脆|Crisp food'], powerAt: 0,
    view: { cam: [2.0, 3.6, 6.6], at: [0, 1.3, 0.35] },
    steps: [
      { c: '把薯条放进炸篮推进去，选温度，电流进来。|Slide in the basket of chips and choose a temperature. Current flows in.', chain: 0, cam: [1.6, 3.2, 7.2], at: [-0.05, 1.45, -0.2] },
      { c: '顶部的螺旋发热管通电发红，上面的马达开始转风扇。|The coil at the top glows red, and the motor above it starts to spin the fan.', chain: 1, xray: true, cam: [1.5, 2.6, 4.9], at: [0, 1.65, 0] },
      { c: '热风沿锅边冲下去，再穿过篮底的小孔往上钻，不停循环。|Hot air rushes down the sides, comes up through the basket holes, and goes round again.', chain: 2, xray: true, cam: [1.1, 2.0, 5.6], at: [0, 1.3, 0] },
      { c: '风带走薯条表面的水分，外皮变得又黄又脆，里面还是软的。|The wind dries the chips. The outside turns golden and crisp while the inside stays soft.', chain: 3, xray: true, cam: [1.0, 2.7, 4.0], at: [0, 0.9, 0.1] },
      { c: '拉出炸篮：金黄酥脆，几乎没用油！|Pull out the basket: golden and crisp, with almost no oil!', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#c7b3d1', top: '#ded9cf' });
      var blk = M.gloss('#2b2f38'), acc = M.copper(), A = 0.82;
      K.cyl(0.92, 0.88, 0.08, M.rubber(), [0, 0.04, 0]);
      K.lathe([[0.2, 0.08], [0.98, 0.08], [1.07, 0.16], [1.1, 0.3]], blk, null, { shell: true });
      K.lathe([[1.1, 0.3], [1.14, 0.8], [1.13, 1.25]], blk, null, { shell: true, start: A, arc: PI * 2 - 2 * A });
      K.lathe([[1.13, 1.25], [1.1, 1.6], [1.0, 2.05], [0.82, 2.4], [0.5, 2.62], [0, 2.68]], blk, null, { shell: true });
      K.torus(1.14, 0.018, acc, [0, 1.27, 0], { rx: PI / 2, shell: true }); K.lathe([[0.9, 0.3], [0.92, 1.25]], M.matte('#17191d'), null, { shell: true, start: A, arc: PI * 2 - 2 * A });
      var pnl = K.group([0, 1.76, 1.09], { rx: -0.3 }); K.box(0.86, 0.5, 0.24, M.black(), [0, 0, -0.08], { p: pnl, r: 0.04, shell: true });
      lcd(K, 0.66, 0.24, function () { return S.v ? [0, 80, 140, 180, 200][S.v] + '°C' : 'OFF'; }, [0, 0.07, 0.045], { p: pnl, color: '#ffb04a' }); for (var i = 0; i < 4; i++) K.cyl(0.035, 0.035, 0.012, M.white(), [-0.25 + i * 0.165, -0.15, 0.045], { p: pnl, rx: PI / 2, shell: true });
      /* back vent */
      for (i = 0; i < 5; i++) K.box(0.5, 0.03, 0.05, M.matte('#111317'), [0, 1.5 + i * 0.07, -1.09 + i * 0.012], { shell: true });
      /* coil, fan, motor */
      var hm = M.glow('#ff5a1f', 0); hm.metalness = 0.6; var coil = K.spiral([0, 1.62, 0], 0.18, 0.72, 4, 0.045, hm);
      var fan = K.group([0, 1.86, 0], { rx: PI / 2 }), bf = K.blades(6, 0.08, 0.66, 0.34, 0.6, M.metal('#d3d8de'), null, { p: fan }); K.cyl(0.1, 0.1, 0.14, M.chrome(), null, { p: fan, rx: PI / 2 });
      K.cyl(0.82, 0.82, 0.02, M.metal('#b8bec7'), [0, 2.04, 0], { shell: true }); var mot = K.motor([0, 2.24, 0], { r: 0.26, len: 0.3, axis: 'y' });
      /* drawer + basket + chips */
      var dr = K.group([0, 0, 0]);
      K.lathe([[1.105, 0.31], [1.145, 0.8], [1.135, 1.24]], blk, null, { p: dr, shell: true, start: -A + 0.015, arc: 2 * A - 0.03 });
      K.box(0.26, 0.16, 0.6, blk, [0, 0.86, 1.4], { p: dr, r: 0.06, shell: true }); K.box(0.27, 0.05, 0.5, acc, [0, 0.95, 1.43], { p: dr, r: 0.02, shell: true });
      var bm = M.metal('#4c525c', { roughness: 0.5 }); K.lathe([[0.02, 0.36], [0.78, 0.36], [0.84, 0.42], [0.87, 1.12], [0.9, 1.13]], bm, null, { p: dr, shell: true });
      K.cyl(0.76, 0.76, 0.03, bm, [0, 0.52, 0], { p: dr }); for (i = 0; i < 26; i++) K.cyl(0.035, 0.035, 0.034, M.matte('#0d0e10'), [Math.cos(i * 2.4) * 0.14 * Math.sqrt(i + 0.3), 0.522, Math.sin(i * 2.4) * 0.14 * Math.sqrt(i + 0.3)], { p: dr, seg: 10 });
      var fm = M.matte('#f2df9c', { own: true }), tc = tint(fm, '#e9cf7c', '#d58e1f', '#7c3f0f');
      var fr = many(K, dr, 70, new T.BoxGeometry(0.62, 0.085, 0.085), fm, function (i, p, r, s) { var a = H.rnd(i) * 6.28, q = Math.sqrt(H.rnd(i + 4)) * 0.46; p.set(Math.cos(a) * q, 0.6 + (i / 70) * 0.42 * (1.15 - q), Math.sin(a) * q); r.set(H.rnd(i + 2) * 0.5 - 0.25, H.rnd(i + 1) * 6.28, H.rnd(i + 3) * 0.7 - 0.35); s.x = 0.7 + H.rnd(i + 7) * 0.5; });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 ? S.k * [0, 0.35, 0.65, 0.88, 1][S.v] : 0; }), pr = prog(K, S, [0, 0, 0.1, 0.4, 1], function () { return S.step >= 2 && S.step < 4 && S.v ? 0.07 : 0; }), op = ease(K, S, function () { return S.step === 4 ? 1 : 0; }, 2.4), a = 0;
      K.on(function () {
        heat(hm, h.v * 1.2);
        a += S.dt * 15 * h.v; bf.rotation.z = a; mot.run(a, h.v); dr.position.z = 1.25 * op.v; tc(pr.p * [0, 0.05, 0.3, 0.52, 0.85][S.v]); fr.position.y = 0.012 * h.v * Math.sin(S.t * 20);
      });
      for (i = 0; i < 6; i++) (function (t) { var c = Math.cos(t), s = Math.sin(t); K.flow([[0.1 * c, 1.75, 0.1 * s], [0.7 * c, 1.72, 0.7 * s], [0.97 * c, 1.4, 0.97 * s], [0.98 * c, 0.6, 0.98 * s], [0.6 * c, 0.42, 0.6 * s], [0.25 * c, 0.6, 0.25 * s], [0.2 * c, 1.3, 0.2 * s], [0.1 * c, 1.7, 0.1 * s]], { sharp: false, n: 13, color: '#ff6a1f', size: 0.16, speed: 1.8, when: function () { return S.xray && S.step >= 2 && h.v > 0.05; } }); })(i * PI / 3 + 0.3);
      plug(K, S, -1.25, 2.75, [[-1.5, 1.7, -1.75], [-1.5, 0.4, -1.6], [-1.2, 0.06, -1.4], [-0.5, 0.1, -1.3], [-0.3, 0.3, -1.08]]);
      cur(K, S, [[-0.3, 0.3, -1.05], [-0.5, 1.4, -0.9], [-0.6, 1.62, -0.35], [-0.72, 1.62, 0], [0, 1.62, 0.7], [0.65, 1.62, 0], [0, 1.62, -0.5], [-0.35, 1.62, 0], [0, 1.62, 0.25]], { n: 18, when: function () { return S.v > 0 && S.step < 4; } }); cur(K, S, [[-0.5, 1.4, -0.9], [-0.55, 2.2, -0.45], [-0.25, 2.24, 0]], { n: 5, when: function () { return S.v > 0 && S.step < 4; } });
      K.steam([0, 1.05, 1.25], function () { return S.step === 4 ? S.v / 4 : 0; }, { h: 1.3, r: 0.45, n: 34, o: 0.4 });
      K.label('发热管|Heating coil', [0.7, 1.62, 0.2], { xray: true }); K.label('风扇|Fan', [-0.6, 1.88, 0.2], { xray: true }); K.label('马达|Motor', [0.15, 2.3, 0.15], { xray: true, to: 1 }); K.label('热风|Hot air', [-1.0, 0.95, 0.2], { xray: true, from: 2, to: 2 }); K.label('炸篮|Basket', [0, 1.05, 1.95], { from: 4 });
    }
  });

  /* ================= 9. coffee maker ================= */
  H.item({
    id: 'coffee-maker', room: 'kitchen', e: '☕', n: '咖啡机|Coffee maker',
    what: '把水加热，滴过咖啡粉，自动泡出一壶咖啡的滴滤机。|A drip machine that heats water, trickles it through ground coffee and fills a jug.',
    how: '冷水从水箱流进底座里的加热管。水一烧开，蒸汽泡就把热水一截一截往上推，像冒泡的喷泉，不需要水泵。热水从喷头洒在咖啡粉上，带出香味和颜色，滤纸把渣留下，咖啡滴进玻璃壶。|Cold water runs from the tank into a heated tube in the base. As it boils, steam bubbles push slugs of hot water up the pipe, with no pump needed. The water showers onto the coffee, picks up colour and flavour, and drips through the filter into the jug.',
    nums: [['功率|Power', '600–1200 W'], ['冲泡水温|Brewing water', '约 90–96°C|about 90–96°C'], ['一壶|One jug', '4–12 杯|4–12 cups'], ['用时|Takes', '约 5–10 分钟|about 5–10 min']],
    year: 1908, place: ['德国德累斯顿|Dresden, Germany', 51.05, 13.74],
    hist: '梅丽塔·本茨（Melitta Bentz）用儿子练习簿的吸墨纸做出滤纸，1908 年取得专利。1950 年代德国出现早期的电动滴滤咖啡机。|Melitta Bentz made a filter from blotting paper in her son’s school book and patented it in 1908. Early electric drip machines appeared in Germany in the 1950s.',
    facts: ['底座里同一根发热管，既烧水，又给玻璃壶保温。|One element in the base both boils the water and keeps the jug warm.', '咖啡粉越细，水通过越慢，味道越浓。|Finer coffee slows the water down and tastes stronger.'],
    safety: '玻璃壶和保温盘都很烫，取壶要拿把手；冲泡时别打开上盖，热水会溅出。|The jug and hot plate can burn, so hold only the handle. Do not open the lid while it brews: hot water can splash.',
    quiz: [
      ['热水怎么升到上面？|How does the hot water get to the top?', ['蒸汽泡推上去|Steam bubbles push it', '人用手倒|Someone pours it', '磁铁吸上去|A magnet pulls it'], 0, '管子里的水沸腾，气泡把水顶上去。|Water boils in the tube and bubbles lift it.'],
      ['滤纸有什么用？|What does the filter do?', ['加糖|Adds sugar', '留住咖啡渣|Holds back the grounds', '让水变冷|Cools the water'], 1, '水和味道能通过，粉末不能。|Water and flavour pass; the grounds cannot.'],
      ['玻璃壶下面为什么有热盘？|Why is there a plate under the jug?', ['称重量|To weigh it', '发光|To give light', '保温|To keep it warm'], 2, '发热管的余热让咖啡不变冷。|Heat from the element keeps the coffee hot.']
    ],
    wiki: ['Coffeemaker', '咖啡机'], media: 'drip coffee maker',
    ctrl: { n: '泡几杯|Cups', min: 2, max: 10, step: 2, val: 8, names: ['2 杯|2 cups', '4 杯|4 cups', '6 杯|6 cups', '8 杯|8 cups', '10 杯|10 cups'] },
    out: function (v) { return [['用水|Water', (v * 0.125).toFixed(2) + ' L'], ['咖啡粉|Ground coffee', '约 ' + v * 7 + ' 克|about ' + v * 7 + ' g'], ['时间|Time', '约 ' + (1.5 + v * 0.7).toFixed(1) + ' 分钟|about ' + (1.5 + v * 0.7).toFixed(1) + ' min']]; },
    chain: ['电能|Electricity', '发热|Heat', '蒸汽推水|Steam lifts water', '滴滤|Dripping', '咖啡|Coffee'], powerAt: 0,
    view: { cam: [2.1, 2.8, 6.2], at: [0, 1.55, 0] },
    steps: [
      { c: '水箱加水，滤杯放咖啡粉，按下开关。电流进底座。|Fill the tank, add coffee to the filter and press the switch. Current flows into the base.', chain: 0, cam: [1.8, 3.0, 7.6], at: [-0.05, 1.6, -0.2] },
      { c: '底座里 U 形的发热管通电变热，紧贴着旁边的水管。|A U-shaped element in the base heats up. It is pressed against the water tube.', chain: 1, xray: true, cam: [2.0, 2.6, 4.0], at: [0, 0.45, 0] },
      { c: '水管里的水沸腾，蒸汽泡把热水一截一截推到顶部（蓝变橙）。|Water in the tube boils. Steam bubbles push it up in slugs to the top (blue turns to orange).', chain: 2, xray: true, cam: [2.7, 2.6, 5.4], at: [0, 1.5, 0] },
      { c: '热水洒在咖啡粉上，带着颜色和香味穿过滤纸。|Hot water showers over the grounds and carries colour and flavour through the filter.', chain: 3, xray: true, cam: [1.3, 2.7, 4.4], at: [0, 1.75, 0.2] },
      { c: '咖啡滴满玻璃壶，热盘继续保温。|Coffee fills the glass jug and the hot plate keeps it warm.', chain: 4 }
    ],
    sound: 'water',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#a5c4b4', top: '#c9b9a2' });
      var bk = M.black(), st = M.steel();
      K.box(1.95, 0.32, 1.9, bk, [0, 0.18, 0], { shell: true, r: 0.09 }); K.box(1.97, 0.05, 1.92, st, [0, 0.33, 0], { shell: true, r: 0.02 });
      /* tower: right part housing, left part clear tank */
      K.box(0.75, 2.45, 0.6, bk, [0.58, 1.56, -0.62], { shell: true, r: 0.06 });
      K.box(1.12, 2.1, 0.56, M.glass('#bfe2ee', 0.2), [-0.38, 1.4, -0.62], { r: 0.04 });
      var tw = K.box(1.04, 1, 0.48, M.water(0.6), [-0.38, 0.4, -0.62], { r: 0 });
      for (var i = 0; i < 5; i++) K.box(0.14, 0.014, 0.01, M.white(), [-0.82, 0.62 + i * 0.36, -0.335], { r: 0, cast: false });
      K.box(1.95, 0.5, 1.6, bk, [0, 2.7, -0.12], { shell: true, r: 0.12 }); K.box(1.97, 0.05, 1.62, st, [0, 2.5, -0.12], { shell: true, r: 0.02 }); K.box(1.7, 0.05, 1.3, M.plastic('#3a3f49'), [0, 2.96, -0.14], { shell: true, r: 0.02 });
      var led = K.led([0.72, 0.18, 0.97], '#ff5a2a', 0.04); K.box(0.26, 0.13, 0.05, M.plastic('#d3473b'), [0.42, 0.18, 0.95], { r: 0.02 });
      lcd(K, 0.5, 0.15, function (S) { return S.v + ' CUPS'; }, [-0.4, 0.19, 0.955], { color: '#9be7ff' });
      /* filter cone with grounds */
      K.lathe([[0.2, 1.78], [0.26, 1.8], [0.62, 2.42], [0.65, 2.48]], bk, [0, 0, 0.2], { shell: true }); K.lathe([[0.12, 1.86], [0.56, 2.46]], M.matte('#f2e8d3'), [0, 0, 0.2], { shell: true });
      var gm = K.lathe([[0, 1.9], [0.16, 1.92], [0.42, 2.26], [0.3, 2.3], [0, 2.32]], M.matte('#4a2a17'), [0, 0, 0.2]);
      K.cyl(0.3, 0.3, 0.04, M.metal(), [0, 2.55, 0.2]);
      /* hot plate + element + pipes */
      K.cyl(0.68, 0.7, 0.05, M.metal('#2c2f35'), [0, 0.38, 0.25], { shell: true }); var el = K.torus(0.48, 0.05, M.glow('#ff5a1f', 0), [0, 0.26, 0.2], { rx: PI / 2, rz: PI / 2 + 0.35, arc: 5.58 });
      var pipe = M.glass('#b9dcea', 0.45), pp = [[-0.38, 0.38, -0.62], [-0.5, 0.2, -0.3], [-0.6, 0.2, 0.2], [-0.4, 0.2, 0.65], [0.1, 0.2, 0.82], [0.5, 0.2, 0.55], [0.62, 0.2, 0.1], [0.62, 0.24, -0.4], [0.62, 0.6, -0.62], [0.62, 2.45, -0.62], [0.5, 2.68, -0.5], [0.1, 2.68, 0.1], [0, 2.58, 0.2]];
      K.tube(pp, 0.055, pipe);
      /* jug */
      var j = K.group([0, 0.41, 0.25]); K.lathe([[0.02, 0], [0.55, 0], [0.64, 0.08], [0.68, 0.4], [0.6, 0.8], [0.44, 1.05], [0.47, 1.14]], M.glass('#e6f3f7', 0.2), null, { p: j }); K.cyl(0.49, 0.47, 0.1, bk, [0, 1.15, 0], { p: j }); K.torus(0.6, 0.02, st, [0, 0.8, 0], { p: j, rx: PI / 2 });
      K.tube([[0.44, 1.1, 0.1], [0.82, 1.12, 0.25], [0.98, 0.85, 0.3], [0.94, 0.45, 0.3], [0.66, 0.3, 0.18]], 0.06, bk, { p: j, sides: 14 });
      var cof = K.lathe([[0.01, 0.0], [0.52, 0.0], [0.61, 0.08], [0.645, 0.4], [0.58, 0.76], [0.56, 0.77]], M.gloss('#3a1d0e', { transparent: true, opacity: 0.93 }), [0, 0.02, 0], { p: j }), ctop = K.cyl(0.6, 0.6, 0.01, M.gloss('#4a2612'), [0, 0.4, 0], { p: j, cast: false });
      var h = ease(K, S, function () { return S.step >= 1 ? S.k : 0; }), pr = prog(K, S, [0, 0, 0.12, 0.4, 0.82], function () { return S.step >= 2 ? 0.45 / (S.v + 4) : 0; });
      K.on(function () {
        var run = pr.p < 1 ? 1 : 0; heat(el, h.v * (run ? 1 : 0.4)); led.set(S.on);
        var full = S.v / 10, tl = Math.max(0.02, 1.85 * full * (1 - pr.p)); tw.scale.y = tl; tw.position.y = 0.39 + tl / 2;
        var lv = pr.p * full; cof.visible = ctop.visible = lv > 0.01; cof.scale.y = Math.max(0.02, lv * 1.05); var y = 0.77 * cof.scale.y; ctop.position.y = 0.02 + y; var w = 0.56 + 0.075 * (1 - Math.abs(0.5 - lv) * 2) - (lv > 0.6 ? 0.02 : 0); ctop.scale.set(w / 0.6, 1, w / 0.6);
      });
      var going = function () { return S.step >= 2 && pr.p < 1; };
      K.flow(pp.slice(0, 8), { sharp: false, n: 16, color: '#2f8fff', size: 0.17, speed: 0.9, when: function () { return S.xray && going(); } }); K.flow(pp.slice(7), { sharp: false, n: 18, color: '#ff7a2a', size: 0.2, speed: 1.4, when: function () { return S.xray && going(); } });
      K.particles(40, '#7cc4f0', 0.09, function (i, v, S) { if (!going() || !S.xray) return false; var u = H.frac(S.t * 1.8 + H.rnd(i)), a = H.rnd(i + 1) * 6.28, r = 0.27 * Math.sqrt(H.rnd(i + 2)); v.set(Math.cos(a) * r, 2.52 - u * 0.24, 0.2 + Math.sin(a) * r); }, { tex: 'drop' });
      K.particles(26, '#5a2c12', 0.11, function (i, v, S) { if (!going() || S.step < 3) return false; var u = H.frac(S.t * 1.5 + i / 26), top = 0.45 + pr.p * S.v / 10 * 0.8; v.set(0.01 * Math.sin(i), 1.8 - u * (1.8 - top), 0.22); }, { tex: 'drop', o: 1 });
      plug(K, S, -1.4, 2.6, [[-1.6, 1.6, -1.7], [-1.6, 0.4, -1.55], [-1.3, 0.06, -1.3], [-0.6, 0.1, -1.15], [-0.3, 0.16, -0.95]]);
      cur(K, S, [[-0.3, 0.16, -0.95], [-0.2, 0.26, -0.27], [-0.42, 0.26, -0.03], [-0.48, 0.26, 0.2], [-0.34, 0.26, 0.54], [0, 0.26, 0.68], [0.34, 0.26, 0.54], [0.48, 0.26, 0.2], [0.34, 0.26, -0.14], [0.17, 0.26, -0.25]], { n: 16 });
      K.steam([0, 1.65, 0.35], function () { return S.step >= 3 ? 0.35 + 0.5 * pr.p : 0; }, { h: 1.3, r: 0.4, n: 34, o: 0.4 });
      K.label('发热管|Element', [0.45, 0.27, 0.5], { xray: true, to: 2 }); K.label('上升水管|Rising pipe', [0.66, 1.5, -0.4], { xray: true }); K.label('咖啡粉|Ground coffee', [0, 2.15, 0.55], { xray: true, from: 2 }); K.label('水箱|Water tank', [-0.75, 1.7, -0.35], { to: 0 }); K.label('咖啡|Coffee', [-0.35, 0.75, 0.75], { from: 4 });
    }
  });

  /* a round bowl of food used as "the result" */
  function bowl(K, pos, c, fill, o) {
    var g = K.group(pos, o || {});
    K.lathe([[0.02, 0], [0.22, 0], [0.22, 0.05], [0.42, 0.26], [0.47, 0.44], [0.44, 0.44], [0.38, 0.28], [0.02, 0.1]], K.m.ceramic(c || '#f7f4ec'), null, { p: g });
    K.cyl(0.42, 0.36, 0.06, fill, [0, 0.36, 0], { p: g });
    return g;
  }
  /* pieces of stew floating at y=0 inside radius R: returns the groups so they can bob */
  function stew(K, p, n, R, kinds) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = i * 2.4, q = R * Math.sqrt((i + 0.4) / n), g = K.group([Math.cos(a) * q, 0, Math.sin(a) * q], { p: p });
      kinds[i % kinds.length](g, i); g.rotation.y = i * 1.3; out.push(g);
    }
    return out;
  }

  /* ================= 10. pressure cooker ================= */
  H.item({
    id: 'pressure-cooker', room: 'kitchen', e: '💨', n: '电压力锅|Electric pressure cooker',
    what: '把蒸汽密封在锅里，让水烧到超过 100°C，肉和豆子很快变软。|It seals steam inside so water gets hotter than 100°C, and meat and beans soften quickly.',
    how: '锅盖有一圈胶环，扣紧后蒸汽跑不出去。加热时蒸汽越挤越多，压力升高，水要到约 115°C 才沸腾，食物熟得更快。压力开关量着压力，够了就断电；万一太高，限压阀会自动放气。|A rubber ring seals the locked lid so steam cannot escape. As it heats, more and more steam crowds in and the pressure rises. The water now boils only at about 115°C, so food cooks faster. A pressure switch cuts the power when it is high enough, and a safety valve lets steam out if it ever goes too high.',
    nums: [['功率|Power', '700–1200 W'], ['锅内压力|Extra pressure', '约 40–80 kPa|about 40–80 kPa'], ['水温|Water temperature', '约 109–117°C|about 109–117°C'], ['炖牛肉|Beef stew', '约 30 分钟|about 30 min']],
    year: 1679, place: ['英国伦敦|London, UK', 51.51, -0.13],
    hist: '法国人丹尼斯·帕潘（Denis Papin）在伦敦做出“蒸汽煮锅”，还装了安全阀。带电热和自动控制的电压力锅在 1990 年代出现。|Frenchman Denis Papin built a “steam digester” in London and gave it a safety valve. Electric cookers with automatic control came in the 1990s.',
    facts: ['高山上气压低，水不到 100°C 就开，用压力锅才容易把饭煮熟。|High on a mountain water boils below 100°C, so a pressure cooker helps food cook through.', '浮子阀升起来，就表示里面有压力，盖子锁住打不开。|When the float pin is up there is pressure inside and the lid stays locked.'],
    safety: '浮子没降下来绝不能硬开盖；排气时用长勺拨阀门，手和脸离开蒸汽口；食物不超过最高线。|Never force the lid while the float pin is up. Use a long spoon to release steam, keep hands and face away from the vent, and never fill above the max line.',
    quiz: [
      ['为什么压力锅煮得快？|Why does it cook faster?', ['水更热，超过 100°C|The water is hotter than 100°C', '火更大|The flame is bigger', '食物更小|The food is smaller'], 0, '压力高，水的沸点也升高。|Higher pressure raises the boiling point.'],
      ['什么时候可以开盖？|When may you open the lid?', ['还在冒气时|While it hisses', '浮子降下来以后|After the float pin drops', '刚断电时|As soon as it switches off'], 1, '浮子降下表示压力已经没了。|A lowered pin means the pressure is gone.'],
      ['盖子里的胶环做什么？|What does the rubber ring do?', ['好看|It looks nice', '发热|It heats', '密封蒸汽|It seals in the steam'], 2, '没有胶环，蒸汽就会漏走。|Without it the steam would leak out.']
    ],
    wiki: ['Pressure cooker', '压力锅'], media: 'electric pressure cooker',
    ctrl: { n: '压力|Pressure', min: 0, max: 3, step: 1, val: 3, names: ['关|Off', '低压 40 kPa|Low 40 kPa', '中压 60 kPa|Medium 60 kPa', '高压 80 kPa|High 80 kPa'] },
    out: function (v) { return [['水温|Water', ['28', '约 109|about 109', '约 113|about 113', '约 117|about 117'][v].replace('|', '°C|') + '°C'], ['多出的压力|Extra pressure', [0, 40, 60, 80][v] + ' kPa'], ['炖软牛肉|Tender beef', ['—', '约 45 分钟|about 45 min', '约 35 分钟|about 35 min', '约 28 分钟|about 28 min'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '蒸汽压力|Steam pressure', '高温快熟|Hot, fast cooking'], powerAt: 0,
    view: { cam: [2.3, 3.6, 6.8], at: [0.1, 1.45, 0.1] },
    steps: [
      { c: '放好食物，把盖子转紧锁住，按开始。电流进锅。|Add the food, twist the lid until it locks, and press start. Current flows in.', chain: 0, cam: [1.8, 3.2, 7.2], at: [-0.05, 1.5, -0.2] },
      { c: '底部发热盘加热，水沸腾变成蒸汽。胶环封住盖子，蒸汽出不去。|The hot plate boils the water into steam. The rubber ring seals the lid, so the steam is trapped.', chain: 1, xray: true, cam: [1.6, 2.4, 5.4], at: [0, 1.1, 0] },
      { c: '蒸汽越来越挤，向四面八方推（橙色箭头），浮子被顶起，盖子锁死。|Steam crowds in and pushes in every direction (orange arrows). It lifts the float pin, which locks the lid.', chain: 2, xray: true, cam: [1.3, 2.8, 4.6], at: [0, 1.5, 0] },
      { c: '压力让水热到约 115°C，热更快钻进肉里，肉很快变软。|Under pressure the water reaches about 115°C. Heat gets into the meat faster and it soon turns tender.', chain: 3, xray: true, cam: [1.1, 2.4, 4.6], at: [0, 0.95, 0] },
      { c: '煮好后放气，嘶——！等浮子降下来，才可以开盖盛出来。|When done, let the steam out. Hiss! Open the lid and serve only after the float pin drops.', chain: 3 }
    ],
    sound: 'air', loud: function (S) { return S.step === 4 ? (S.v / 3) * (S.f < 0.6 ? 0.9 : 0.35) : S.k * S.v * 0.06; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#98a8b8', top: '#d9d0c3' });
      var st = M.steel(), bk = M.black();
      feet(K, [-0.6, 0.6], [-0.6, 0.6], 0.13, 0.08);
      K.lathe([[0.3, 0.08], [0.98, 0.08], [1.05, 0.14], [1.06, 0.34]], bk, null, { shell: true }); K.lathe([[1.04, 0.34], [1.05, 0.36], [1.05, 1.5], [1.04, 1.52]], st, null, { shell: true });
      K.lathe([[1.05, 1.5], [1.13, 1.53], [1.14, 1.66], [1.08, 1.7], [0.96, 1.7]], bk, null, { shell: true });
      [-1, 1].forEach(function (s) { K.box(0.32, 0.14, 0.5, bk, [s * 1.2, 1.58, 0], { r: 0.05, shell: true }); });
      /* gauge panel */
      K.box(1.0, 0.84, 0.16, bk, [0, 0.86, 1.02], { r: 0.07, shell: true });
      var pre = ease(K, S, function () { return S.step === 0 ? 0 : S.step === 1 ? 0.3 * S.v / 3 : S.step < 4 ? S.v / 3 : S.f > 0.7 ? 0 : S.v / 3 * 0.35; }, 1.5);
      K.screen(0.62, 0.62, function (g, W, Hh) {
        g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, W, Hh); g.lineWidth = 34;
        [['#58b368', 0, 0.45], ['#f0b429', 0.45, 0.8], ['#d9422f', 0.8, 1]].forEach(function (q) { g.strokeStyle = q[0]; g.beginPath(); g.arc(W / 2, W * 0.55, W * 0.36, PI * (0.8 + 1.4 * q[1]), PI * (0.8 + 1.4 * q[2])); g.stroke(); });
        var a = PI * (0.8 + 1.4 * pre.v * 0.8); g.strokeStyle = '#22262d'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2, W * 0.55); g.lineTo(W / 2 + Math.cos(a) * W * 0.32, W * 0.55 + Math.sin(a) * W * 0.32); g.stroke();
        g.fillStyle = '#22262d'; g.beginPath(); g.arc(W / 2, W * 0.55, 22, 0, 7); g.fill(); g.font = '700 74px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(pre.v * 80) + ' kPa', W / 2, W * 0.93);
      }, [0, 0.9, 1.105]);
      var led = K.led([0.4, 0.55, 1.11], '#ff5a2a', 0.04);
      /* lid */
      var lid = K.group([0, 1.7, 0]);
      K.lathe([[1.1, 0], [1.12, 0.05], [1.05, 0.16], [0.7, 0.3], [0, 0.36]], st, null, { p: lid, shell: true }); K.torus(0.93, 0.045, M.rubber('#d8dadd'), [0, 0.0, 0], { p: lid, rx: PI / 2 });
      K.tube([[-0.72, 0.26, 0], [-0.6, 0.62, 0], [0, 0.7, 0], [0.6, 0.62, 0], [0.72, 0.26, 0]], 0.085, bk, { p: lid, sides: 18, shell: true });
      K.cyl(0.07, 0.07, 0.3, M.brass(), [0.12, 0.36, 0.5], { p: lid }); var valve = K.group([0.12, 0.5, 0.5], { p: lid }); K.cyl(0.13, 0.15, 0.16, bk, null, { p: valve }); K.box(0.36, 0.06, 0.1, bk, [0.14, 0.08, 0], { p: valve });
      var pin = K.cyl(0.05, 0.05, 0.22, M.gloss('#e23c3c'), [-0.32, 0.3, 0.5], { p: lid }); K.cyl(0.1, 0.1, 0.05, bk, [-0.32, 0.3, 0.5], { p: lid });
      /* pot, plate, stew */
      K.lathe([[0, 0.42], [0.8, 0.42], [0.88, 0.5], [0.9, 1.62], [0.96, 1.66]], M.metal('#7d848e'), null, { shell: true });
      K.cyl(0.78, 0.8, 0.09, M.metal('#c6c9ce'), [0, 0.35, 0], { shell: true }); var el = K.torus(0.55, 0.055, M.glow('#ff5a1f', 0), [0, 0.31, 0], { rx: PI / 2, arc: 5.8 }), el2 = K.torus(0.32, 0.045, M.glow('#ff5a1f', 0), [0, 0.31, 0], { rx: PI / 2, arc: 5.6 });
      K.box(0.22, 0.14, 0.16, M.plastic('#e7d9a4'), [0.55, 0.18, 0.4]); K.cyl(0.05, 0.05, 0.14, M.copper(), [0.55, 0.27, 0.4]);
      var soup = K.liquid([0, 0.44, 0], 0.85, 1, '#c9702f'); soup.mat.opacity = 0.62;
      var meat = M.matte('#b5584a', { own: true }), mt = tint(meat, '#c4574d', '#6f3a22');
      var kinds = [function (g) { K.box(0.27, 0.2, 0.24, meat, null, { p: g, r: 0.05 }); }, function (g) { K.cyl(0.1, 0.12, 0.2, M.matte('#e8782a'), null, { p: g, rz: 1.2, seg: 16 }); }, function (g) { K.box(0.22, 0.2, 0.2, M.matte('#ecd27c'), null, { p: g, r: 0.06 }); }];
      var a1 = K.group([0, 0.58, 0]), a2 = K.group([0, 0.98, 0]), f1 = stew(K, a1, 12, 0.7, kinds), f2 = stew(K, a2, 13, 0.7, kinds); a2.rotation.y = 1;
      /* pressure arrows */
      var pa = K.group([0, 1.4, 0]), ars = []; K.onlyXray(pa); for (var i = 0; i < 8; i++) { var g = K.group(null, { p: pa }); g.rotation.y = i * PI / 4; K.arrow([0.35, 0, 0], [0.82, 0, 0], '#ff7a1a', 0.03, { p: g }); ars.push(g); } [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].forEach(function (q) { var g = K.group(null, { p: pa }); K.arrow([q[0], 0.05, q[1]], [q[0], 0.4, q[1]], '#ff7a1a', 0.03, { p: g }); ars.push(g); });
      var steamP = K.particles(130, '#ffffff', 0.13, function (i, v, S) { if (!S.xray || i > 130 * pre.v || S.step === 4) return false; var a = H.rnd(i) * 6.28 + S.t * (0.6 + H.rnd(i + 3)) * (i % 2 ? 1 : -1), r = 0.8 * Math.sqrt(H.rnd(i + 5)); v.set(Math.cos(a) * r, 1.28 + 0.55 * (0.5 + 0.5 * Math.sin(S.t * (2 + 3 * H.rnd(i + 1)) + i)), Math.sin(a) * r); }, { tex: 'drop', o: 0.85 }); steamP.renderOrder = 6;
      /* served bowl */
      var bw = bowl(K, [1.05, 0, 1.5], '#eef2f5', M.gloss('#a4531f')), bt = K.group([0, 0.4, 0], { p: bw }); stew(K, bt, 7, 0.28, kinds).forEach(function (g) { g.scale.setScalar(0.7); });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 && S.v ? S.k : 0; }), pr = prog(K, S, [0, 0, 0.2, 0.6, 1], function () { return S.step >= 2 ? S.v * 0.03 : 0; }), sv = ease(K, S, function () { return S.step === 4 && S.f > 0.7 && S.v ? 1 : 0; }, 4);
      K.on(function () {
        heat(el, h.v); heat(el2, h.v); soup.set(0.76, 0.03 * h.v, S.t); mt(pr.p); led.set(S.on && S.v > 0 && S.step < 4);
        pin.position.y = 0.3 + 0.13 * H.clamp(pre.v * 4 - 0.6); valve.rotation.y = S.step === 4 ? -0.9 : 0; valve.position.y = 0.5 + (pre.v > 0.5 ? 0.012 * Math.sin(S.t * 40) : 0);
        pa.visible = S.xray && S.step >= 1 && S.step < 4 && pre.v > 0.05; for (var i = 0; i < ars.length; i++) ars[i].scale.setScalar(0.35 + 0.65 * pre.v + 0.06 * Math.sin(S.t * 6));
        for (i = 0; i < f2.length; i++) { f2[i].position.y = 0.04 * h.v * Math.sin(S.t * 5 + i * 2); f1[i % 12].rotation.z = 0.12 * h.v * Math.sin(S.t * 4 + i); }
        bw.scale.setScalar(Math.max(0.001, sv.v)); bw.visible = sv.v > 0.02;
      });
      plug(K, S, -1.3, 2.75, [[-1.55, 1.7, -1.75], [-1.6, 0.4, -1.55], [-1.3, 0.06, -1.3], [-0.6, 0.1, -1.2], [-0.4, 0.2, -1.0]]);
      cur(K, S, [[-0.4, 0.2, -0.95], [0.3, 0.2, 0.2], [0.55, 0.2, 0.4], [0.55, 0.31, 0], [0.39, 0.31, -0.39], [0, 0.31, -0.55], [-0.39, 0.31, -0.39], [-0.55, 0.31, 0], [-0.39, 0.31, 0.39], [0, 0.31, 0.55], [0.39, 0.31, 0.39]], { n: 16, when: function () { return S.v > 0 && S.step < 4; } });
      bubs(K, [0, 0.5, 0], 0.75, 0.68, function () { return h.v * 0.5 * S.v / 3; }, { n: 90, size: 0.15 });
      K.particles(90, '#ffffff', 0.34, function (i, v, S) { var k = S.step === 4 ? (S.v / 3) * (S.f < 0.7 ? 1 : 0.45) : 0; if (i > 90 * k) return false; var u = H.frac(S.t * (1.1 + H.rnd(i) * 0.5) + H.rnd(i + 1)), w = 0.05 + u * 0.42; v.set(0.12 + (H.rnd(i + 2) - 0.5) * w, 2.3 + u * 1.7, 0.5 + (H.rnd(i + 3) - 0.5) * w); }, { o: 0.55 });
      K.steam([1.05, 0.45, 1.5], function () { return sv.v; }, { h: 0.9, r: 0.22, n: 18, o: 0.4 });
      K.label('胶环|Rubber seal', [0.93, 1.7, 0.1], { xray: true }); K.label('浮子阀|Float pin', [-0.32, 2.12, 0.5], { from: 2 }); K.label('排气阀|Steam valve', [0.25, 2.3, 0.5], { from: 4 }); K.label('蒸汽压力|Steam pressure', [-0.75, 1.42, 0.2], { xray: true, from: 2, to: 2 }); K.label('发热盘|Hot plate', [0.7, 0.36, 0.2], { xray: true, to: 1 }); K.label('压力表|Pressure gauge', [0, 1.3, 1.1], { to: 0 });
    }
  });

  /* ================= 11. slow cooker ================= */
  H.item({
    id: 'slow-cooker', room: 'kitchen', e: '🍲', n: '慢炖锅|Slow cooker',
    what: '用小小的电力、花好几个小时，把汤和肉慢慢炖软的陶瓷锅。|A ceramic pot that uses a little power for many hours to make soups and meat tender.',
    how: '发热线绕在外壳的内侧，围着厚厚的陶瓷内锅，从四周慢慢加热。陶瓷热得慢，也凉得慢，温度很稳定。玻璃盖上的水珠滴回锅里，汤不会干。几小时的温热让肉里的硬筋（胶原蛋白）变成软软的胶质。|Heating wire is wrapped inside the outer case, so warmth comes from all round the thick ceramic pot. Ceramic heats and cools slowly, which keeps the temperature steady. Drops on the glass lid fall back, so the soup does not dry out. Hours of gentle heat turn tough collagen in the meat into soft gelatin.',
    nums: [['功率|Power', '75–300 W'], ['炖煮温度|Cooking temperature', '约 80–95°C|about 80–95°C'], ['时间|Time', '4–10 小时|4–10 hours'], ['用电|Energy', '8 小时约 1–1.5 度|about 1–1.5 kWh in 8 h']],
    year: 1940, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '欧文·纳克森（Irving Naxon）听母亲说起家乡把豆子放进面包炉慢煮一夜，于是发明电慢炖锅，1940 年取得专利。|Irving Naxon heard his mother tell how beans were left overnight in a baker’s oven back home. He made an electric version, patented in 1940.',
    facts: ['每打开一次盖子，大约要多炖 20–30 分钟才追得回热。|Each peek under the lid can add about 20–30 minutes.', '它的功率可能只和几个老式灯泡一样。|It may use only as much power as a few old light bulbs.'],
    safety: '红腰豆要先另外煮滚至少 10 分钟，慢炖锅温度不够高，不能去掉毒素。陶瓷锅热时别碰冷水，会裂。|Boil red kidney beans hard for at least 10 minutes first: a slow cooker is not hot enough to remove their toxin. Never put cold water in a hot ceramic pot, as it can crack.',
    quiz: [
      ['发热线在哪里？|Where is the heating wire?', ['围在陶瓷锅外面|Wrapped round the pot', '在盖子上|In the lid', '在汤里|In the soup'], 0, '它从四周把热慢慢传进去。|It warms the pot from all sides.'],
      ['为什么汤不会煮干？|Why does the soup not dry out?', ['一直加水|Water is added', '没有热|There is no heat', '水汽在盖上变水滴回|Vapour drips back from the lid'], 2, '玻璃盖较凉，水汽凝成水珠。|The lid is cooler, so vapour turns to drops.'],
      ['慢炖让硬肉怎样？|What does slow cooking do to tough meat?', ['变硬|Hardens it', '变软|Softens it', '变冰|Freezes it'], 1, '胶原蛋白慢慢变成胶质。|Collagen slowly turns into gelatin.']
    ],
    wiki: ['Slow cooker', '慢炖锅'], media: 'slow cooker stew',
    ctrl: { n: '火力|Setting', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '保温|Warm', '低火 8 小时|Low, 8 hours', '高火 4 小时|High, 4 hours'] },
    out: function (v) { return [['功率|Power', [0, 60, 150, 250][v] + ' W'], ['汤温|Soup', ['28°C', '约 70°C|about 70°C', '约 85°C|about 85°C', '约 95°C|about 95°C'][v]], ['炖软要|Tender in', ['—', '只保温|keep-warm only', '约 8 小时|about 8 h', '约 4 小时|about 4 h'][v]]]; },
    chain: ['电能|Electricity', '小火发热|Gentle heat', '陶瓷存热|Ceramic holds heat', '炖软|Tender'], powerAt: 0,
    view: { cam: [1.6, 3.9, 6.3], at: [0, 1.3, 0] },
    steps: [
      { c: '早上放好肉、菜和水，盖上盖子，选低火。|In the morning, add meat, vegetables and water, put on the lid and choose low.', chain: 0, cam: [1.4, 3.6, 7.0], at: [-0.05, 1.5, -0.3] },
      { c: '小小的电流流过绕在锅外的发热线，从四周慢慢加热。|A small current runs through the wire wrapped round the pot and warms it gently from all sides.', chain: 1, xray: true, cam: [1.8, 2.5, 5.0], at: [0, 0.8, 0] },
      { c: '厚厚的陶瓷把热存住，再均匀传给汤。汤只微微冒泡。|The thick ceramic stores the heat and passes it evenly to the soup, which barely bubbles.', chain: 2, xray: true, cam: [1.2, 2.3, 4.8], at: [0, 0.9, 0] },
      { c: '看墙上的钟：几个小时过去了。水汽碰到玻璃盖，变成水珠滴回锅里。|Watch the wall clock: hours go by. Vapour meets the glass lid, turns to drops and falls back.', chain: 2, cam: [0.8, 3.6, 5.6], at: [0.1, 1.55, -0.2] },
      { c: '晚上回家，肉已经软到一碰就散，满屋香味！|Home in the evening: the meat falls apart and the house smells wonderful!', chain: 3 }
    ],
    sound: 'boil', loud: function (S) { return S.k * S.v * 0.12; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#d6bf8e', top: '#b98d5e' });
      var body = M.gloss('#8d3b2e'), ov = K.group(null); ov.scale.x = 1.28;
      [-0.8, 0.8].forEach(function (x) { [-0.55, 0.55].forEach(function (z) { K.cyl(0.13, 0.1, 0.12, M.rubber(), [x, 0.06, z]); }); });
      K.lathe([[0.2, 0.12], [0.88, 0.12], [1.0, 0.24], [1.06, 0.7], [1.05, 1.3], [1.08, 1.36], [0.98, 1.38]], body, null, { p: ov, shell: true }); K.torus(1.065, 0.03, M.chrome(), [0, 1.36, 0], { p: ov, rx: PI / 2, shell: true });
      [-1, 1].forEach(function (s) { K.tube([[s * 1.3, 1.05, -0.28], [s * 1.55, 1.08, -0.2], [s * 1.6, 1.08, 0], [s * 1.55, 1.08, 0.2], [s * 1.3, 1.05, 0.28]], 0.07, M.black(), { sides: 16, shell: true }); });
      K.cyl(0.32, 0.34, 0.06, M.chrome(), [0, 0.68, 1.06], { rx: PI / 2 - 0.08, shell: true }); var kn = knob(K, [0, 0.68, 1.08], 0.2, '#1f2228'); K.shell(kn);
      ['OFF', 'WARM', 'LOW', 'HIGH'].forEach(function (t, i) { var a = -1.5 + i * 1.0; K.text(t, 0.34, 0.13, [Math.sin(a) * 0.52, 0.72 + Math.cos(a) * 0.42, 1.12 - Math.abs(Math.sin(a)) * 0.05], { color: '#fdf3dd', rx: -0.05 }); });
      /* crock, wire, stew */
      K.lathe([[0, 0.3], [0.78, 0.3], [0.88, 0.42], [0.92, 1.36], [1.0, 1.42], [1.0, 1.46], [0.88, 1.46], [0.82, 0.48], [0.74, 0.38], [0, 0.38]], M.ceramic('#2f2a29'), null, { p: ov, shell: true });
      var wm = M.glow('#ff5a1f', 0), wires = K.coil([0, 0.78, 0], 0.97, 0.7, 7, 0.026, wm, { p: ov });
      var soup = K.liquid([0, 0.39, 0], 0.84, 1, '#c77a32', { p: ov }); soup.mat.opacity = 0.7;
      var meat = M.matte('#b5584a', { own: true }), mt = tint(meat, '#c25a50', '#6b3820');
      var kinds = [function (g) { K.box(0.3, 0.17, 0.24, meat, null, { p: g, r: 0.06 }); }, function (g) { K.cyl(0.12, 0.12, 0.08, M.matte('#ea7b28'), null, { p: g, rz: 0.2, seg: 20 }); }, function (g) { K.ball(0.14, M.matte('#ead07e'), null, { p: g, s: [1.2, 0.8, 1] }); }, function (g) { K.torus(0.1, 0.03, M.matte('#e9dcc0'), null, { p: g, rx: PI / 2 }); K.box(0.1, 0.03, 0.05, M.matte('#4f9e45'), [0.12, 0.03, 0], { p: g }); }];
      var top = K.group([0, 1.17, 0], { p: ov }), low = K.group([0, 0.62, 0], { p: ov }), ft = stew(K, top, 18, 0.72, kinds), fl = stew(K, low, 14, 0.68, kinds);
      var lid = K.group([0, 1.46, 0], { p: ov }), ld = K.dome(0.98, M.glass('#e3f2f6', 0.17), null, { p: lid }); ld.scale.y = 0.3; K.torus(0.97, 0.03, M.chrome(), null, { p: lid, rx: PI / 2 }); K.cyl(0.05, 0.08, 0.1, M.chrome(), [0, 0.32, 0], { p: lid }); K.ball(0.14, M.black(), [0, 0.43, 0], { p: lid, s: [0.9, 0.7, 1] });
      /* wall clock */
      var ck = K.group([0.95, 2.95, WALL + 0.06]); K.cyl(0.5, 0.5, 0.08, M.wood('#8a5a34'), null, { p: ck, rx: PI / 2 }); K.cyl(0.43, 0.43, 0.09, M.matte('#fffaf0'), null, { p: ck, rx: PI / 2 });
      for (var i = 0; i < 12; i++) K.box(0.022, i % 3 ? 0.05 : 0.1, 0.01, M.black(), [Math.sin(i * PI / 6) * 0.36, Math.cos(i * PI / 6) * 0.36, 0.05], { p: ck, rz: -i * PI / 6, r: 0 });
      var hh = K.group([0, 0, 0.06], { p: ck }), mh = K.group([0, 0, 0.07], { p: ck }); K.box(0.04, 0.24, 0.012, M.black(), [0, 0.1, 0], { p: hh, r: 0 }); K.box(0.026, 0.34, 0.012, M.gloss('#c8453b'), [0, 0.15, 0], { p: mh, r: 0 }); K.ball(0.035, M.black(), [0, 0, 0.08], { p: ck });
      var h = ease(K, S, function () { return S.step >= 1 ? S.k * [0, 0.35, 0.65, 1][S.v] : 0; }, 1.4), pr = prog(K, S, [0, 0, 0.15, 0.4, 1], function () { return S.step >= 2 ? S.v * 0.02 : 0; }), ho = 0;
      K.on(function () {
        heat(wm, h.v * 0.75); soup.set(0.8, 0.012 * h.v, S.t); mt(pr.p); kn.rotation.z = [1.5, 0.5, -0.5, -1.5][S.v];
        if (S.step === 0) ho = 8; else ho = S.step < 3 ? Math.max(8, Math.min(10, ho + S.dt * 0.2)) : S.step === 3 && S.v ? ho + S.dt * 1.1 : S.step === 4 ? Math.max(ho, 18) : ho; if (S.step === 4 && ho < 18.01) ho = 18; hh.rotation.z = -ho * PI / 6; mh.rotation.z = -ho * 2 * PI;
        for (var i = 0; i < ft.length; i++) ft[i].position.y = 0.012 * h.v * Math.sin(S.t * 2 + i * 1.7);
      });
      K.waves([0, 0.8, 0], { n: 3, axis: 'y', color: '#ff7a2a', r0: 1.25, r1: 0.3, speed: 0.35, when: function () { return S.xray && S.step === 2 && h.v > 0.05; } });
      plug(K, S, -1.25, 2.7, [[-1.6, 1.7, -1.75], [-1.75, 0.4, -1.55], [-1.4, 0.06, -1.35], [-0.6, 0.12, -1.15], [-0.4, 0.25, -0.98]]);
      var cp = [[-0.4, 0.25, -0.95]]; for (i = 0; i <= 40; i++) { var a = i / 40 * 4 * PI - 2, r = 0.99; cp.push([Math.cos(a) * r * 1.28, 0.45 + 0.65 * i / 40, Math.sin(a) * r]); } cur(K, S, cp, { n: 34, sharp: false });
      bubs(K, [0, 0.5, 0], 0.85, 0.66, function () { return h.v * h.v * 0.5; }, { n: 50, size: 0.12 });
      K.particles(16, '#cfeaf5', 0.1, function (i, v, S) { if (S.step < 3 || h.v < 0.1 || i > 16 * h.v) return false; var u = H.frac(S.t * 0.35 + H.rnd(i)), a = H.rnd(i + 2) * 6.28, q = 0.75 * Math.sqrt(H.rnd(i + 4)); v.set(Math.cos(a) * q * 1.28, u < 0.6 ? 1.75 - q * 0.22 : 1.75 - q * 0.22 - (u - 0.6) * 1.35, Math.sin(a) * q); }, { tex: 'drop', o: 1 });
      K.steam([0.95, 1.55, 0.3], function () { return S.step >= 3 ? h.v * 0.7 : 0; }, { h: 1.0, r: 0.12, n: 22, o: 0.45 });
      K.label('发热线|Heating wire', [1.2, 0.75, 0.4], { xray: true }); K.label('陶瓷内锅|Ceramic pot', [-0.95, 1.4, 0.55], { xray: true }); K.label('小火旋钮|Setting knob', [0, 0.45, 1.25], { to: 0 }); K.label('时间过得很快|Hours pass', [0.25, 2.62, WALL + 0.1], { from: 3 }); K.label('水珠滴回|Drops fall back', [-0.6, 1.7, 0.4], { from: 3, to: 3 });
    }
  });

  /* ================= 12. sandwich maker ================= */
  H.item({
    id: 'sandwich-maker', room: 'kitchen', e: '🥪', n: '三明治机|Sandwich maker',
    what: '上下两块热铁板夹住面包，把边压紧，几分钟做出热三明治。|Two hot plates clamp the bread, seal the edges and make a toasted sandwich in minutes.',
    how: '上下两块铝板后面各藏着一根弯弯的发热管。合上盖子，两面同时受热，热直接从铁板传给面包，叫“热传导”。凸起的边把面包压薄、封住，里面的芝士融化也不会流出来。温控器让铁板保持约 200°C。|A curved element hides behind each of the two aluminium plates. With the lid closed, heat passes straight from metal to bread on both sides: this is conduction. Raised ridges squeeze the edges shut so melted cheese stays in. A thermostat keeps the plates at about 200°C.',
    nums: [['功率|Power', '600–1000 W'], ['铁板温度|Plate temperature', '约 180–220°C|about 180–220°C'], ['时间|Time', '3–5 分钟|3–5 min'], ['芝士融化|Cheese melts at', '约 60–70°C|about 60–70°C']],
    year: 1974, place: ['澳大利亚悉尼|Sydney, Australia', -33.87, 151.21],
    hist: '压边的热三明治在澳洲叫“jaffle”。1974 年悉尼一家公司推出电三明治机，能把面包切成两个封口三角形，很快卖遍世界。|Australians call a sealed toasted sandwich a “jaffle”. In 1974 a Sydney company launched an electric maker that sealed it into two triangles, and it sold around the world.',
    facts: ['铁板上的不粘涂层，让面包轻松脱下来。|A non-stick coating lets the bread slide off.', '先等机器预热好再放面包，表面才会脆。|Preheat before adding the bread for a crisp outside.'],
    safety: '刚做好的馅料，尤其芝士和番茄，比面包烫得多，先切开放凉再给孩子吃。外壳和铁板都烫手。|The filling, especially cheese and tomato, is far hotter than the bread, so cut it open and let it cool for children. The case and plates burn too.',
    quiz: [
      ['热怎样进入面包？|How does heat get into the bread?', ['铁板直接接触传热|Straight from the touching plates', '用微波|By microwaves', '用风吹|By blowing air'], 0, '接触传热叫热传导。|Heat passing by touch is conduction.'],
      ['凸起的边有什么用？|What are the raised ridges for?', ['发声音|To make a sound', '压紧封口|To seal the edges', '装水|To hold water'], 1, '封好的边让芝士不会流出来。|Sealed edges keep the cheese in.'],
      ['吃之前要先？|Before eating you should?', ['再加热|Heat it again', '马上咬|Bite at once', '放凉一下|Let it cool a little'], 2, '里面的馅料非常烫。|The filling is very hot.']
    ],
    wiki: ['Pie iron', '三明治机'], media: 'sandwich toaster maker',
    ctrl: { n: '烤多久|Time', min: 0, max: 5, step: 1, val: 3, names: ['0 分钟|0 min', '1 分钟|1 min', '2 分钟|2 min', '3 分钟|3 min', '4 分钟|4 min', '5 分钟|5 min'] },
    out: function (v) { return [['面包|Bread', ['白的|white', '微黄|pale', '浅黄|light', '金黄|golden', '焦黄|brown', '快焦了|nearly burnt'][v]], ['芝士|Cheese', ['冷的|cold', '变软|soft', '开始融|melting', '拉丝|stretchy', '流动|runny', '滚烫|bubbling'][v]], ['铁板|Plates', v ? '约 200°C|about 200°C' : '28°C']]; },
    chain: ['电能|Electricity', '铁板发热|Hot plates', '热传导|Conduction', '香脆封边|Crisp and sealed'], powerAt: 0,
    view: { cam: [2.0, 3.9, 5.9], at: [0, 1.0, 0.2] },
    steps: [
      { c: '插电，把夹了芝士的面包放在铁板上。|Plug in and lay the cheese sandwiches on the plates.', chain: 0, cam: [1.7, 3.9, 6.8], at: [-0.05, 1.15, 0] },
      { c: '合上盖子。上下两根弯弯的发热管同时发热。|Close the lid. The curved elements above and below heat up together.', chain: 1, xray: true, cam: [1.8, 2.6, 4.8], at: [0, 0.6, 0] },
      { c: '铁板紧贴面包，热直接传进去（橙色箭头），芝士开始融化。|The plates touch the bread, so heat goes straight in (orange arrows) and the cheese starts to melt.', chain: 2, xray: true, cam: [1.0, 1.4, 4.4], at: [0, 0.55, 0] },
      { c: '水分变成蒸汽从边上冒出来。温控器一开一关，不让铁板过热。|Moisture leaves the sides as steam. The thermostat clicks on and off so the plates do not overheat.', chain: 2, cam: [1.7, 2.3, 5.4], at: [0, 0.75, 0.1] },
      { c: '打开盖子，封好边的金黄三角三明治出炉！|Open the lid: golden, sealed sandwich triangles!', chain: 3 }
    ],
    sound: 'sizzle',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#e3b7a0', top: '#dcd6cb' });
      var wh = M.gloss('#f2efe8'), rd = M.gloss('#d1493c'), pm = M.metal('#2e3137', { roughness: 0.55 });
      feet(K, [-0.95, 0.95], [-0.6, 0.6], 0.12, 0.1);
      K.box(2.5, 0.36, 1.9, wh, [0, 0.28, 0], { r: 0.13, shell: true });
      K.box(2.24, 0.07, 1.62, pm, [0, 0.47, 0], { r: 0.02 });
      var lid = K.group([0, 0.52, -0.9]);
      K.box(2.5, 0.36, 1.9, rd, [0, 0.27, 0.9], { p: lid, r: 0.15, shell: true }); K.box(2.24, 0.07, 1.62, pm, [0, 0.06, 0.9], { p: lid, r: 0.02 });
      K.tube([[-0.35, 0.22, 1.82], [-0.3, 0.2, 2.15], [0, 0.2, 2.22], [0.3, 0.2, 2.15], [0.35, 0.22, 1.82]], 0.075, M.black(), { p: lid, sides: 16, shell: true });
      K.box(1.1, 0.02, 0.5, M.gloss('#b83a2f'), [0, 0.455, 0.95], { p: lid, r: 0.01, shell: true });
      var l1 = K.led([-0.18, 0.47, 1.45], '#ff3b30', 0.04, { p: lid }), l2 = K.led([0.18, 0.47, 1.45], '#3ddc6d', 0.04, { p: lid });
      [-0.95, 0.95].forEach(function (x) { K.cyl(0.09, 0.09, 0.3, M.chrome(), [x, 0.5, -0.94], { rz: PI / 2 }); });
      K.box(0.3, 0.12, 0.08, M.black(), [0, 0.3, 0.97], { r: 0.03, shell: true });
      /* ridges, elements */
      [-0.54, 0.54].forEach(function (x) { K.rod([x - 0.45, 0.515, -0.6], [x + 0.45, 0.515, 0.6], 0.025, pm); K.rod([x - 0.45, 0.02, 0.3], [x + 0.45, 0.02, 1.5], 0.025, pm, { p: lid }); });
      K.rod([0, 0.515, -0.72], [0, 0.515, 0.72], 0.03, pm); K.rod([0, 0.02, 0.18], [0, 0.02, 1.62], 0.03, pm, { p: lid });
      var up = [[-0.9, 0, 0.6], [-0.9, 0, -0.6], [-0.3, 0, -0.6], [-0.3, 0, 0.5], [0.3, 0, 0.5], [0.3, 0, -0.6], [0.9, 0, -0.6], [0.9, 0, 0.6]];
      var g1 = K.group([0, 0.36, 0]), g2 = K.group([0, 0.19, 0.9], { p: lid }), e1 = K.tube(up, 0.045, M.glow('#ff5a1f', 0), { p: g1 }), e2 = K.tube(up, 0.045, M.glow('#ff5a1f', 0), { p: g2 });
      K.box(0.16, 0.1, 0.16, M.plastic('#e7d9a4'), [1.02, 0.3, -0.45]); K.cyl(0.05, 0.05, 0.03, M.brass(), [1.02, 0.36, -0.45]);
      wire(K, [[1.02, 0.3, -0.5], [1.05, 0.3, -0.85], [1.05, 0.55, -0.92], [1.0, 0.7, -0.7]]);
      /* four sealed triangles (2 sandwiches) */
      var br = M.matte('#efdcae', { own: true }), bt = tint(br, '#f0dcae', '#c57e2b', '#3d2010'), ch = M.gloss('#ffb31f', { own: true });
      var tri = [], chz = [];
      [[-0.55, 1], [-0.55, -1], [0.55, 1], [0.55, -1]].forEach(function (q) {
        var g = K.group([q[0], 0.52, 0]); if (q[1] < 0) g.rotation.y = PI;
        var T1 = [[-0.44, -0.6], [0.4, -0.6], [-0.44, 0.52]], T2 = [[-0.36, -0.52], [0.26, -0.52], [-0.36, 0.32]];
        K.extrude(T1, 0.09, br, [0, 0.05, 0], { p: g, rx: PI / 2, bevel: 0.03 }); K.extrude(T2, 0.2, br, [0, 0.13, 0], { p: g, rx: PI / 2, bevel: 0.07 }); chz.push(K.extrude([[-0.45, -0.61], [0.36, -0.61], [-0.45, 0.46]], 0.035, ch, [0, 0.1, 0], { p: g, rx: PI / 2, bevel: 0.01 })); tri.push(g);
      });
      /* heat arrows */
      var ha = K.group(null), hs = []; K.onlyXray(ha); [-0.75, -0.3, 0.3, 0.75].forEach(function (x) { [0.45, -0.3].forEach(function (z) { var a = K.group([x, 0, z], { p: ha }), b = K.group([x, 0, z], { p: ha }); K.arrow([0, 0.3, 0], [0, 0.56, 0], '#ff6a1f', 0.026, { p: a }); K.arrow([0, 1.02, 0], [0, 0.76, 0], '#ff6a1f', 0.026, { p: b }); hs.push(a, b); }); });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 && S.v ? S.k : 0; }), pr = prog(K, S, [0, 0, 0.15, 0.5, 1], function () { return S.step >= 2 ? 0.06 : 0; }), op = { v: 1 }, ps = -1;
      K.on(function () {
        var goal = S.step === 0 || S.step === 4 ? 1 : 0; if (S.step === 0 && ps !== 0) op.v = 1; ps = S.step; op.v += (goal - op.v) * Math.min(1, S.dt * 3); lid.rotation.x = -1.6 * op.v - (goal ? 0 : -0.0); lid.position.y = 0.52 + 0.2 * (1 - op.v);
        var cyc = S.step === 3 ? (Math.sin(S.t * 1.4) > -0.2 ? 1 : 0.35) : 1; heat(e1, h.v * cyc); heat(e2, h.v * cyc); l1.set(S.on && S.v > 0 && S.step < 4); l2.set(S.step >= 3 && S.v > 0);
        var k = pr.p * S.v / 5; bt(k * 0.95); var m = H.clamp(pr.p * S.v / 3); chz.forEach(function (c) { c.scale.set(1 + 0.06 * m, 1 + 0.06 * m, 1); });
        ha.visible = S.xray && S.step === 2 && S.v > 0; var o = 0.05 * Math.sin(S.t * 4); for (var i = 0; i < hs.length; i++) hs[i].position.y = i % 2 ? -o : o;
      });
      plug(K, S, -1.25, 2.6, [[-1.6, 1.6, -1.75], [-1.7, 0.4, -1.6], [-1.4, 0.06, -1.4], [-0.7, 0.1, -1.2], [-0.5, 0.25, -0.96]]);
      cur(K, S, [[-0.5, 0.25, -0.95], [-0.95, 0.3, -0.8], [-0.95, 0.36, 0.5], [-0.9, 0.36, -0.6], [-0.3, 0.36, -0.6], [-0.3, 0.36, 0.5], [0.3, 0.36, 0.5], [0.3, 0.36, -0.6], [0.9, 0.36, -0.6], [0.9, 0.36, 0.6]], { n: 22, when: function () { return S.v > 0 && S.step < 4; } });
      cur(K, S, [[1.02, 0.3, -0.5], [1.05, 0.6, -0.92], [0.9, 0.91, -0.6], [0.9, 0.91, 0.5], [0.9, 0.91, -0.6], [0.3, 0.91, -0.6], [0.3, 0.91, 0.5], [-0.3, 0.91, 0.5], [-0.3, 0.91, -0.6], [-0.9, 0.91, -0.6]], { n: 22, when: function () { return S.v > 0 && S.step > 0 && S.step < 4; } });
      K.steam([0, 0.72, 0.85], function () { return S.step >= 2 && S.step < 4 ? h.v * (0.4 + 0.6 * S.v / 5) : 0; }, { h: 1.2, r: 0.75, n: 40, o: 0.42 }); K.steam([0, 0.75, 0], function () { return S.step === 4 ? S.v / 5 : 0; }, { h: 1.3, r: 0.6, n: 34, o: 0.42 });
      K.label('发热管|Element', [0.9, 0.36, 0.6], { xray: true }); K.label('上发热管|Upper element', [-0.9, 0.95, 0.4], { xray: true, to: 2, from: 1 }); K.label('铁板|Plate', [-0.95, 0.52, 0.7], { to: 0 }); K.label('温控器|Thermostat', [1.02, 0.34, -0.45], { xray: true, from: 1, to: 1 }); K.label('封好的边|Sealed edge', [-0.55, 0.6, 0.7], { from: 4 });
    }
  });

  /* ================= 13. electric steamer ================= */
  H.item({
    id: 'electric-steamer', room: 'kitchen', e: '🥟', n: '电蒸锅|Electric steamer',
    what: '烧开底座的一点水，让蒸汽往上穿过一层层蒸笼，把食物蒸熟。|It boils a little water in the base and lets steam rise through stacked baskets to cook the food.',
    how: '底座的发热圈很快把水煮成蒸汽。蒸汽又热又轻，从蒸笼底部的小孔一层层往上钻。碰到较凉的食物，蒸汽变回水，把藏着的大量热放出来，食物就熟了。水滴流回底座，烧干时会自动断电。|A heating ring in the base quickly turns water to steam. Hot, light steam climbs through the holes from basket to basket. When it touches the cooler food it turns back to water and gives out its large store of hidden heat, which cooks the food. The drops run back down, and the power cuts off if the base boils dry.',
    nums: [['功率|Power', '500–1000 W'], ['蒸汽温度|Steam', '约 100°C|about 100°C'], ['出蒸汽|Steam starts in', '约 1–3 分钟|about 1–3 min'], ['蒸包子|Steaming buns', '约 12–15 分钟|about 12–15 min']],
    year: 100, place: ['中国洛阳|Luoyang, China', 34.62, 112.45],
    hist: '中国人用陶器蒸食物已有几千年；约 1900 年前的东汉，蒸锅和灶已很常见。插电的蒸锅是 20 世纪后期才普及的。|People in China have steamed food in pottery for thousands of years. By the Eastern Han, about 1,900 years ago, steamers and stoves were common. Plug-in ones spread only in the late 20th century.',
    facts: ['水蒸气其实看不见，我们看到的“白烟”是凝结的小水滴。|Real steam is invisible. The white cloud is tiny water drops.', '蒸菜不泡在水里，维生素流失比水煮少。|Steamed vegetables are not soaked, so they lose fewer vitamins than boiled ones.'],
    safety: '蒸汽烫伤比开水更严重；开盖时让盖子朝外倾斜，蒸汽远离脸和手，并使用隔热手套。|Steam can burn worse than boiling water. Tilt the lid away from you so steam goes away from face and hands, and wear oven gloves.',
    quiz: [
      ['蒸汽为什么往上走？|Why does steam go up?', ['它有翅膀|It has wings', '它又热又轻|It is hot and light', '盖子吸它|The lid pulls it'], 1, '热的蒸汽比周围空气轻。|Hot steam is lighter than the air around it.'],
      ['蒸汽碰到食物会怎样？|What happens when steam meets the food?', ['变回水并放出热|It turns to water and gives out heat', '变成冰|It turns to ice', '变成油|It turns to oil'], 0, '这股热把食物蒸熟。|That heat cooks the food.'],
      ['底座的水烧干了会？|What if the base runs dry?', ['继续加热|It keeps heating', '自己加水|It refills itself', '自动断电|It switches off'], 2, '防干烧开关会切断电源。|A boil-dry switch cuts the power.']
    ],
    wiki: ['Food steamer', '蒸锅'], media: 'electric food steamer',
    ctrl: { n: '蒸汽大小|Steam level', min: 0, max: 3, step: 1, val: 3, names: ['关|Off', '小|Low', '中|Medium', '大|High'] },
    out: function (v) { return [['功率|Power', [0, 350, 600, 900][v] + ' W'], ['每分钟变成蒸汽的水|Water boiled per min', ['0', '约 8 克|about 8 g', '约 14 克|about 14 g', '约 21 克|about 21 g'][v]], ['蒸熟包子|Buns ready in', ['—', '约 25 分钟|about 25 min', '约 16 分钟|about 16 min', '约 12 分钟|about 12 min'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '蒸汽上升|Rising steam', '蒸熟|Steamed'], powerAt: 0,
    view: { cam: [2.0, 3.6, 7.0], at: [0, 1.6, 0] },
    steps: [
      { c: '底座加水，叠好蒸笼，转动定时旋钮，电就通了。|Fill the base with water, stack the baskets and turn the timer. The power is on.', chain: 0, cam: [1.7, 3.2, 7.6], at: [-0.05, 1.6, -0.2] },
      { c: '底座中间的发热圈变热，水很快沸腾。|The heating ring in the middle of the base gets hot and the water soon boils.', chain: 1, xray: true, cam: [1.3, 0.95, 4.5], at: [0, 0.6, 0] },
      { c: '蒸汽穿过小孔，一层一层往上走。|Steam passes through the holes and climbs from basket to basket.', chain: 2, xray: true, cam: [1.4, 2.6, 6.4], at: [0, 1.5, 0] },
      { c: '蒸汽碰到食物变回小水滴，放出大量热。包子受热，慢慢胀大。|Steam turns back into drops on the food and gives out lots of heat. The buns puff up.', chain: 3, cam: [1.0, 3.0, 4.6], at: [0, 2.0, 0] },
      { c: '蒸好了：包子松软，玉米和西兰花颜色鲜亮。|Ready: fluffy buns, with bright corn and broccoli.', chain: 3 }
    ],
    sound: 'boil',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#7fa9a4', top: '#ddd8ce' });
      var wh = M.gloss('#f3f2ee'), gr = M.gloss('#6aa84f'), gl = M.glass('#bfe3ea', 0.3);
      feet(K, [-0.65, 0.65], [-0.65, 0.65], 0.12, 0.08);
      K.lathe([[0.3, 0.08], [1.0, 0.08], [1.1, 0.18], [1.12, 0.56], [1.06, 0.68]], wh, null, { shell: true }); K.lathe([[1.06, 0.66], [1.1, 0.67], [1.1, 0.74], [1.02, 0.75]], gr, null, { shell: true });
      var kn = knob(K, [0.18, 0.38, 1.1], 0.17, '#4d8a37'); K.shell(kn); var led = K.led([0.5, 0.38, 1.03], '#ff5a2a', 0.035);
      K.box(0.09, 0.4, 0.03, M.glass('#8fd0f0', 0.7), [-0.42, 0.38, 1.035], { ry: -0.38, r: 0.01 });
      /* water and ring */
      var w = K.liquid([0, 0.24, 0], 0.98, 1, '#4aaae8'), el = K.torus(0.36, 0.06, M.glow('#ff5a1f', 0), [0, 0.3, 0], { rx: PI / 2 });
      K.cyl(0.98, 0.98, 0.03, M.metal('#cfd3d8'), [0, 0.225, 0], { shell: true }); K.lathe([[0.52, 0.24], [0.42, 0.66]], M.plastic('#e6e2d8', { transparent: true, opacity: 0.45 }), null, {});
      /* three baskets */
      var dark = M.matte('#6b7178'), hole = new T.CylinderGeometry(0.035, 0.035, 0.05, 10);
      [0.78, 1.42, 2.04].forEach(function (y, i) {
        K.lathe([[0.94, 0], [0.98, 0.05], [1.0, 0.56], [1.04, 0.6]], gl, [0, y, 0]); K.torus(1.02, 0.025, gr, [0, y + 0.6, 0], { rx: PI / 2 });
        K.cyl(0.95, 0.95, 0.035, M.plastic('#f3f6f4', { transparent: true, opacity: 0.85 }), [0, y + 0.03, 0]); many(K, null, 60, hole, dark, function (j, p) { var a = j * 2.4, q = 0.118 * Math.sqrt(j + 0.5); p.set(Math.cos(a) * q, y + 0.03, Math.sin(a) * q); });
        [-1, 1].forEach(function (s) { K.box(0.2, 0.07, 0.4, gr, [s * 1.1, y + 0.5, 0], { r: 0.03 }); });
      });
      var ld = K.dome(1.02, gl, [0, 2.66, 0]); ld.scale.y = 0.42; K.torus(1.02, 0.03, gr, [0, 2.66, 0], { rx: PI / 2 }); K.cyl(0.1, 0.13, 0.12, gr, [0, 3.13, 0]); K.ball(0.13, gr, [0, 3.2, 0], { s: [1, 0.55, 1] });
      /* food: corn + eggs, broccoli + carrot, buns */
      var ker = new T.SphereGeometry(0.042, 8, 6), cm = M.gloss('#ffc72e');
      [[-0.42, 0.25], [0.12, 0.45], [0.42, -0.2]].forEach(function (q, n) { var g = K.group([q[0], 0.99, q[1]], { ry: n * 1.1 + 0.2 }); K.cyl(0.14, 0.14, 0.5, M.matte('#e8b22a'), null, { p: g, rz: PI / 2 }); many(K, g, 90, ker, cm, function (i, p) { var a = (i % 10) * PI / 5; p.set(-0.22 + Math.floor(i / 10) * 0.055, Math.cos(a) * 0.14, Math.sin(a) * 0.14); }); });
      [[-0.2, -0.4], [0.05, -0.02]].forEach(function (q) { K.ball(0.17, M.ceramic('#e6b98f'), [q[0], 1.0, q[1]], { s: [1, 1, 1.28] }); });
      var fl = new T.SphereGeometry(0.075, 8, 6), bm = M.matte('#3f9142', { own: true }), bt = tint(bm, '#5d8f50', '#1f9a34');
      [[-0.45, 0.35], [0.1, 0.5], [0.5, 0.05], [-0.1, -0.35], [-0.55, -0.2]].forEach(function (q, n) { var g = K.group([q[0], 1.5, q[1]]); K.cyl(0.07, 0.09, 0.2, M.matte('#a6cf7a'), [0, 0.08, 0], { p: g, seg: 12 }); many(K, g, 26, fl, bm, function (i, p) { var a = i * 2.4, y = 1 - (i / 26) * 1.1, r = Math.sqrt(Math.max(0, 1 - y * y)); p.set(Math.cos(a) * r * 0.17, 0.2 + y * 0.13, Math.sin(a) * r * 0.17); }); });
      for (var i = 0; i < 6; i++) K.cyl(0.12, 0.12, 0.07, M.gloss('#ef7b25'), [0.25 + 0.14 * Math.cos(i * 2.4) * Math.sqrt(i), 1.52 + i * 0.012, -0.32 + 0.12 * Math.sin(i * 2.4) * Math.sqrt(i)], { rz: 0.15 });
      var bunm = M.matte('#fdf6e4', { own: true, emissive: new T.Color('#fff0d2'), emissiveIntensity: 0.3 }), buns = []; [[0, 0.02], [-0.55, 0.1], [0.55, 0.1], [-0.27, 0.56], [0.27, 0.56], [-0.27, -0.46], [0.27, -0.46]].forEach(function (q) { var g = K.group([q[0], 2.09, q[1]]); K.lathe([[0.01, 0], [0.2, 0], [0.265, 0.08], [0.24, 0.19], [0.13, 0.27], [0.05, 0.3], [0, 0.29]], bunm, null, { p: g }); for (var j = 0; j < 9; j++) { var a = j * PI * 2 / 9; K.rod([Math.cos(a) * 0.04, 0.3, Math.sin(a) * 0.04], [Math.cos(a + 0.5) * 0.19, 0.235, Math.sin(a + 0.5) * 0.19], 0.012, M.matte('#efe5cd'), { p: g }); } buns.push(g); });
      var h = ease(K, S, function () { return S.step >= 1 ? S.k * S.v / 3 : 0; }), pr = prog(K, S, [0, 0, 0.1, 0.35, 1], function () { return S.step >= 2 ? S.v * 0.03 : 0; });
      K.on(function () { heat(el, h.v); w.set(0.36 - 0.12 * pr.p * S.v / 3, 0.035 * h.v, S.t); kn.rotation.z = -S.v * 0.9; led.set(S.on && S.v > 0); var g = 0.78 + 0.28 * (S.v ? pr.p : 0); buns.forEach(function (b) { b.scale.set(g, g * (0.9 + 0.1 * g), g); }); bt(S.v ? pr.p : 0); });
      var up = K.particles(170, '#ffffff', 0.3, function (i, v, S) { if (S.step < 1 || i > 170 * h.v) return false; var u = H.frac(S.t * (0.18 + 0.1 * H.rnd(i)) + H.rnd(i + 1)), a = H.rnd(i + 2) * 6.28 + S.t * 0.3, r = (0.15 + Math.min(1, u * 5) * 0.72 * Math.sqrt(H.rnd(i + 3))); v.set(Math.cos(a) * r, 0.6 + u * 2.3, Math.sin(a) * r); }, { o: 0.34 }); up.renderOrder = 6;
      K.steam([0, 3.0, 0], function () { return S.step >= 2 ? h.v : 0; }, { h: 1.0, r: 0.5, n: 36, size: 0.42 });
      bubs(K, [0, 0.28, 0], 0.5, 0.3, function () { return h.v; }, { n: 70, size: 0.13 });
      plug(K, S, -1.3, 2.9, [[-1.6, 1.8, -1.75], [-1.65, 0.4, -1.55], [-1.3, 0.06, -1.35], [-0.6, 0.1, -1.25], [-0.4, 0.2, -1.05]]);
      cur(K, S, [[-0.4, 0.2, -1.0], [0, 0.2, -0.5], [0.25, 0.3, -0.25], [0.36, 0.3, 0], [0.25, 0.3, 0.25], [0, 0.3, 0.36], [-0.25, 0.3, 0.25], [-0.36, 0.3, 0], [-0.25, 0.3, -0.25], [0, 0.3, -0.36]], { n: 14 });
      K.label('发热圈|Heating ring', [0.36, 0.3, 0.1], { xray: true }); K.label('水|Water', [-0.85, 0.5, 0.45], { xray: true, to: 1 }); K.label('小孔|Holes', [0.7, 1.45, 0.55], { from: 2, to: 2 }); K.label('包子|Buns', [-0.3, 2.4, 0.6], { from: 3 }); K.label('定时旋钮|Timer', [0.18, 0.38, 1.3], { to: 0 });
    }
  });

  /* ================= 14. bread maker ================= */
  H.item({
    id: 'bread-maker', room: 'kitchen', e: '🥖', n: '面包机|Bread maker',
    what: '放进材料，它会自己揉面、等面团发酵，再把面包烤好。|Add the ingredients and it kneads, waits for the dough to rise, and bakes the loaf by itself.',
    how: '底部的马达通过皮带转动搅拌叶，把面粉和水揉成有弹性的面团。然后机器保持温暖，让酵母吃糖、吐出二氧化碳，气泡把面团撑大。最后，围着面包桶的发热管升温，把面包烤熟定型。芯片按时间控制每一步。|A motor in the base drives a paddle through a belt and kneads flour and water into stretchy dough. Next the machine stays warm while yeast eats sugar and gives off carbon dioxide, and the bubbles swell the dough. Finally an element round the pan heats up and bakes the loaf. A chip times every stage.',
    nums: [['功率|Power', '450–800 W'], ['发酵温度|Rising temperature', '约 28–38°C|about 28–38°C'], ['烘烤温度|Baking temperature', '约 120–180°C|about 120–180°C'], ['全程|Whole program', '约 3–4 小时|about 3–4 h']],
    year: 1986, place: ['日本大阪|Osaka, Japan', 34.69, 135.50],
    hist: '日本工程人员向大阪一家酒店的面包师学习揉面手法，做出家用面包机，1986 年上市。|Engineers in Japan learned how to stretch dough from a hotel baker in Osaka, and the home bread maker went on sale in 1986.',
    facts: ['酵母是活的微小真菌，一克里有很多亿个。|Yeast is a tiny living fungus, with billions in every gram.', '面包底部的小洞，就是搅拌叶留下的。|The small hole under the loaf is left by the paddle.'],
    safety: '烘烤时机身和盖子很烫；倒出面包要戴手套，搅拌叶可能还留在面包底部，切之前先取出来。|The case and lid get hot while baking. Use gloves to tip out the loaf, and check for the paddle stuck in the bottom before slicing.',
    quiz: [
      ['什么让面团胀大？|What makes the dough swell?', ['酵母放出的气体|Gas from the yeast', '马达吹气|Air from the motor', '加更多水|More water'], 0, '酵母吃糖后放出二氧化碳。|Yeast eats sugar and gives off carbon dioxide.'],
      ['马达怎样转动搅拌叶？|How does the motor turn the paddle?', ['用磁铁吸|With a magnet', '用风吹|With wind', '通过皮带|Through a belt'], 2, '皮带还让转速变慢、力气变大。|The belt also makes it slower and stronger.'],
      ['三个步骤的顺序是？|What is the right order?', ['烤、揉、发酵|Bake, knead, rise', '揉、发酵、烤|Knead, rise, bake', '发酵、烤、揉|Rise, bake, knead'], 1, '先揉匀，再等它长大，最后烤熟。|Mix first, let it grow, then bake.']
    ],
    wiki: ['Bread machine', '面包机'], media: 'bread machine loaf',
    ctrl: { n: '酵母多少|Yeast', min: 0, max: 3, step: 1, val: 2, names: ['没放|None', '1 克|1 g', '3 克 刚好|3 g, just right', '6 克 太多|6 g, too much'] },
    out: function (v) { return [['面包高度|Loaf height', ['约 5 厘米|about 5 cm', '约 9 厘米|about 9 cm', '约 13 厘米|about 13 cm', '先冲高再塌|rises, then sinks'][v]], ['口感|Texture', ['像石头一样硬|hard as a brick', '有点密实|a bit dense', '松软|soft and light', '粗孔、有酸味|big holes, sour'][v]], ['气泡|Bubbles', ['没有|none', '少|few', '刚好|just right', '太多|too many'][v]]]; },
    chain: ['电能|Electricity', '揉面|Kneading', '发酵|Rising', '烘烤|Baking'], powerAt: 0,
    view: { cam: [2.0, 4.0, 7.0], at: [0.1, 1.3, 0.3] },
    steps: [
      { c: '放好面粉、水、酵母，选“面包”。电流进来，芯片开始计时。|Add flour, water and yeast and choose “bread”. Current flows in and the chip starts timing.', chain: 0, cam: [2.0, 3.6, 7.2], at: [0, 1.3, -0.2] },
      { c: '马达转动小轮，皮带带着大轮慢慢转，搅拌叶把面团揉来揉去。|The motor spins a small wheel, a belt turns the big wheel slowly, and the paddle works the dough.', chain: 1, xray: true, cam: [1.7, 2.0, 4.9], at: [0, 0.75, 0] },
      { c: '搅拌叶停下，机器保持温暖。酵母放出气泡，面团慢慢胀大。|The paddle stops and the machine stays warm. Yeast gives off bubbles and the dough grows.', chain: 2, xray: true, cam: [1.4, 2.5, 4.8], at: [0, 1.0, 0] },
      { c: '围着面包桶的发热管变红，把面团烤成面包。|The element round the pan glows red and bakes the dough into bread.', chain: 3, xray: true, cam: [1.5, 2.9, 4.8], at: [0, 1.0, 0] },
      { c: '叮！新鲜面包出炉。换个酵母份量，看看面包会怎样。|Ding! Fresh bread. Change the yeast and see what happens to the loaf.', chain: 3 }
    ],
    sound: 'motor', loud: function (S) { return S.step === 1 ? 0.45 * S.k : S.step === 3 ? 0.08 : 0.03; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#a9b98e', top: '#d8cdbb' });
      var wh = M.gloss('#eceae4'), gy = M.plastic('#5b636f');
      feet(K, [-0.7, 0.7], [-0.6, 0.45], 0.12, 0.08);
      var cx = 0, cz = -0.1;
      [[0, 1.0, 0.78, 1.95, 1.8, 0.1], [0, 1.0, -0.96, 1.95, 1.8, 0.1]].forEach(function (b) { K.box(b[3], b[4], b[5], wh, [b[0], b[1], b[2]], { shell: true, r: 0.04 }); }); [-0.93, 0.93].forEach(function (x) { K.box(0.1, 1.8, 1.8, wh, [x, 1.0, -0.09], { shell: true, r: 0.04 }); }); K.box(1.95, 0.08, 1.8, gy, [0, 0.12, -0.09], { shell: true, r: 0.03 });
      K.box(1.7, 0.05, 1.55, gy, [0, 1.5, -0.1], { shell: true, r: 0 }).visible = false;
      K.box(1.3, 0.44, 0.08, gy, [0, 1.58, 0.83], { r: 0.03, shell: true }); lcd(K, 0.56, 0.24, function (S) { return ['3:00', 'KNEAD', 'RISE', 'BAKE', '0:00'][S.step]; }, [-0.25, 1.59, 0.88], { bg: '#b9cf9c', color: '#26331b' }); [0.2, 0.36, 0.52].forEach(function (x, i) { K.cyl(0.055, 0.055, 0.03, i ? M.white() : M.gloss('#e2533f'), [x, 1.59, 0.88], { rx: PI / 2, shell: true }); });
      for (var i = 0; i < 6; i++) K.box(0.03, 0.4, 0.02, gy, [0.985, 0.7, -0.5 + i * 0.16], { shell: true, ry: PI / 2, r: 0 });
      /* lid with window */
      var lid = K.group([0, 1.92, -0.98]); [[0, 0.09, 0.12, 1.98, 0.24], [0, 0.09, 1.7, 1.98, 0.24], [-0.82, 0.09, 0.9, 0.34, 1.4], [0.82, 0.09, 0.9, 0.34, 1.4]].forEach(function (b) { K.box(b[3], 0.18, b[4], wh, [b[0], b[1], b[2]], { p: lid, r: 0.05, shell: true }); }); K.box(1.36, 0.04, 1.4, M.glass('#bcd2da', 0.28), [0, 0.14, 0.91], { p: lid, r: 0 }); K.box(0.5, 0.08, 0.12, gy, [0, 0.12, 1.85], { p: lid, r: 0.03, shell: true });
      /* pan with handle, element round it */
      K.lathe([[0.02, 0.62], [0.56, 0.62], [0.62, 0.68], [0.66, 1.78], [0.7, 1.8]], M.metal('#51565f', { roughness: 0.5 }), [cx, 0, cz], { shell: true });
      K.tube([[-0.68, 1.74, cz], [-0.55, 1.86, cz + 0.2], [0, 1.86, cz + 0.3], [0.55, 1.86, cz + 0.2], [0.68, 1.74, cz]], 0.02, M.chrome(), {});
      var em = M.glow('#ff5a1f', 0), e1 = K.torus(0.78, 0.035, em, [cx, 0.86, cz], { rx: PI / 2, arc: 5.9 }), e2 = K.torus(0.78, 0.035, em, [cx, 1.08, cz], { rx: PI / 2, arc: 5.9 });
      /* motor, belt, wheels */
      var mot = K.motor([-0.6, 0.42, 0.45], { r: 0.2, len: 0.3, axis: 'y' }), w1 = K.group([-0.6, 0.24, 0.45]), w2 = K.group([cx, 0.24, cz]);
      K.cyl(0.09, 0.09, 0.07, M.brass(), null, { p: w1 }); K.box(0.04, 0.075, 0.16, M.black(), null, { p: w1, r: 0 }); K.cyl(0.36, 0.36, 0.07, M.metal('#c4c9d0'), null, { p: w2 }); for (i = 0; i < 5; i++) K.cyl(0.07, 0.07, 0.075, M.black(), [Math.cos(i * 1.257) * 0.21, 0, Math.sin(i * 1.257) * 0.21], { p: w2, seg: 14 });
      var dx = 0.6, dz = -0.55, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L; [1, -1].forEach(function (s) { K.rod([-0.6 + nx * 0.1 * s, 0.24, 0.45 + nz * 0.1 * s], [cx + nx * 0.36 * s, 0.24, cz + nz * 0.36 * s], 0.022, M.rubber('#17181b')); });
      K.cyl(0.05, 0.05, 0.45, M.chrome(), [cx, 0.47, cz]); var pad = K.group([cx, 0.72, cz]); K.extrude([[-0.05, -0.08], [0.4, -0.08], [0.36, 0.08], [0, 0.2], [-0.05, 0.1]], 0.06, M.metal('#8b9099'), null, { p: pad });
      K.pcb(0.5, 0.4, [0.55, 0.3, 0.45]);
      /* dough / loaf in the pan */
      var dm = M.matte('#f0dfb6', { own: true }), dt = tint(dm, '#efddb2', '#c0782c'), dough = K.group([cx, 0.68, cz]); var db = K.lathe([[0.01, 0], [0.5, 0], [0.58, 0.12], [0.6, 0.55], [0.5, 0.8], [0.28, 0.95], [0.01, 1.0]], dm, null, { p: dough }); dm = db.material; dt = tint(dm, '#e6c98c', '#b0641d'); dm.transparent = true;
      /* finished loaf on a board */
      var bd = K.group([0.85, 0, 1.5], { ry: 2.35 }); K.box(1.5, 0.07, 0.95, M.wood('#b98350'), [0, 0.035, 0], { p: bd }); var loaf = K.group([0, 0.07, 0], { p: bd }), lm = M.matte('#b9712a', { own: true }), prof = [[-0.36, 0], [0.36, 0], [0.38, 0.42], [0.47, 0.55], [0.45, 0.72], [0.3, 0.84], [0, 0.89], [-0.3, 0.84], [-0.45, 0.72], [-0.47, 0.55], [-0.38, 0.42]];
      K.extrude(prof, 0.75, lm, [0.18, 0, 0], { p: loaf, ry: PI / 2, bevel: 0.05 }); var sl = K.group([-0.42, 0.0, 0.02], { p: loaf }); [0, 1].forEach(function (j) { var q = K.group([-0.02 - j * 0.16, 0, 0], { p: sl }); K.extrude(prof, 0.09, lm, null, { p: q, ry: PI / 2, bevel: 0.02 }); K.extrude(prof.map(function (p) { return [p[0] * 0.88, 0.05 + p[1] * 0.88]; }), 0.1, M.matte('#f4e6c2'), null, { p: q, ry: PI / 2, bevel: 0.01 }); });
      var h = ease(K, S, function () { return S.step === 3 ? 1 : S.step === 2 ? 0.14 : 0; }), rise = ease(K, S, function () { return S.step < 2 ? 0.34 : [0.36, 0.62, 0.98, S.step === 2 ? 1.12 : 0.74][S.v]; }, 1.3), out = ease(K, S, function () { return S.step === 4 ? 1 : 0; }, 3), a = 0; rise.v = 0.34;
      var pr = prog(K, S, [0, 0, 0, 0.25, 1], function () { return S.step === 3 ? 0.12 : 0; });
      K.on(function () {
        var kn = S.step === 1 ? S.k : 0; a += S.dt * 5 * kn; w2.rotation.y = a; pad.rotation.y = a; w1.rotation.y = a * 4; mot.run(a * 4, kn);
        heat(em, h.v); dt(pr.p); dough.visible = S.step < 4; dm.opacity = S.xray && S.step === 1 ? 0.55 : 1; dough.scale.set(1 + (kn ? 0.05 * Math.sin(a * 2) : 0), rise.v, 1 + (kn ? 0.05 * Math.cos(a * 2) : 0)); dough.rotation.y = kn ? -a * 0.6 : dough.rotation.y; dough.position.x = cx + kn * 0.05 * Math.sin(a); dough.rotation.z = kn * 0.08 * Math.sin(a * 1.5);
        lid.rotation.x = -1.35 * out.v; bd.scale.setScalar(Math.max(0.001, out.v)); bd.visible = out.v > 0.02; loaf.scale.y = [0.36, 0.66, 1, 0.8][S.v];
      });
      var gas = K.particles(60, '#ffffff', 0.1, function (i, v, S) { if (!S.xray || S.step !== 2 || i > 60 * S.v / 3) return false; var u = H.frac(S.t * 0.25 + H.rnd(i)), an = H.rnd(i + 1) * 6.28, r = 0.45 * Math.sqrt(H.rnd(i + 2)); v.set(Math.cos(an) * r, 0.75 + u * rise.v * 0.75, cz + Math.sin(an) * r); }, { tex: 'drop', o: 1 }); gas.renderOrder = 7; gas.material.depthTest = false; gas.material.color.set('#7ec8ff');
      plug(K, S, -1.35, 2.7, [[-1.6, 1.7, -1.75], [-1.6, 0.4, -1.6], [-1.2, 0.06, -1.4], [-0.5, 0.1, -1.25], [-0.3, 0.25, -1.0]], { always: true });
      var yes = function () { return S.step < 4; }; cur(K, S, [[-0.3, 0.25, -0.98], [0.7, 0.2, -0.7], [0.65, 0.3, 0.3]], { n: 6, when: yes }); cur(K, S, [[0.5, 0.3, 0.55], [-0.1, 0.3, 0.7], [-0.6, 0.42, 0.62]], { n: 6, when: function () { return S.step === 1; } }); cur(K, S, [[0.65, 0.35, 0.3], [0.8, 0.86, 0], [0.55, 0.86, 0.45], [0, 0.86, 0.68], [-0.55, 0.86, 0.45], [-0.78, 0.86, -0.1], [-0.55, 1.08, -0.65], [0, 1.08, -0.88], [0.55, 1.08, -0.65]], { n: 16, when: function () { return S.step === 3; } });
      K.steam([1.0, 0.75, 1.5], function () { return out.v; }, { h: 1.1, r: 0.35, n: 26, o: 0.42 });
      K.label('马达|Motor', [-0.6, 0.5, 0.65], { xray: true, to: 1 }); K.label('皮带|Belt', [-0.15, 0.24, 0.4], { xray: true, from: 1, to: 1 }); K.label('搅拌叶|Paddle', [0.25, 0.75, 0.2], { xray: true, from: 1, to: 1 }); K.label('面团|Dough', [0, 1.1, 0.4], { xray: true, from: 1, to: 3 }); K.label('发热管|Element', [0.7, 1.08, 0.3], { xray: true, from: 3 }); K.label('控制芯片|Control chip', [0.55, 0.35, 0.5], { xray: true, from: 2, to: 2 }); K.label('新鲜面包|Fresh bread', [1.2, 1.05, 1.6], { from: 4 });
    }
  });

  /* ================= 15. egg boiler ================= */
  H.item({
    id: 'egg-boiler', room: 'kitchen', e: '🥚', n: '煮蛋器|Egg boiler',
    what: '只用一小杯水的蒸汽，把几个蛋蒸到刚刚好的小机器。|A little machine that cooks eggs with the steam from just a small cup of water.',
    how: '底部的发热盘把一点点水煮成蒸汽，透明罩把蒸汽留在里面，蛋就被蒸熟。水量就是计时器：水越少，越快烧干，蛋越嫩。水一干，发热盘温度猛升，温控开关马上断电，还会响一声。|A hot plate turns a little water into steam, and a clear dome keeps the steam round the eggs. The water is the timer: less water boils away sooner and gives softer eggs. When it is all gone the plate heats up fast, and a thermostat cuts the power and sounds a buzzer.',
    nums: [['功率|Power', '300–500 W'], ['用水|Water used', '约 30–120 毫升|about 30–120 ml'], ['蛋白凝固|Egg white sets at', '约 62–80°C|about 62–80°C'], ['时间|Time', '约 6–15 分钟|about 6–15 min']],
    year: 1920, place: ['美国威斯康星州麦迪逊|Madison, Wisconsin, USA', 43.07, -89.40],
    hist: '1920 年代，美国麦迪逊的工厂开始生产用蒸汽煮蛋的小电器，用水量来控制时间。|In the 1920s a factory in Madison, USA began making small electric egg cookers that steamed eggs and used the amount of water as the timer.',
    facts: ['蛋清比蛋黄先凝固，所以能做出溏心蛋。|Egg white sets before the yolk, which is why soft-boiled eggs are possible.', '在蛋的钝端扎个小孔，让空气跑出来，蛋壳比较不会裂。|A pinhole in the blunt end lets air out so the shell is less likely to crack.'],
    safety: '罩子和蒸汽孔很烫，开盖后先等一等再拿蛋；量杯底有小针，别让孩子玩。小孩和孕妇最好吃全熟的蛋。|The dome and vent are hot, so wait before taking the eggs. The measuring cup has a sharp pin, so keep it from children. Young children and pregnant women should eat fully cooked eggs.',
    quiz: [
      ['煮蛋器怎样计时？|How does it time the eggs?', ['看放多少水|By the amount of water', '看蛋的颜色|By egg colour', '数一二三|By counting'], 0, '水烧干就自动停。|It stops when the water is gone.'],
      ['想吃溏心蛋，水要？|For a runny yolk you add?', ['更多水|More water', '更少水|Less water', '冰块|Ice'], 1, '水少，蒸的时间短。|Less water means a shorter time.'],
      ['蛋是被什么煮熟的？|What cooks the eggs?', ['热油|Hot oil', '微波|Microwaves', '蒸汽|Steam'], 2, '蒸汽碰到蛋壳，放出热量。|Steam gives its heat to the shells.']
    ],
    wiki: ['Egg cooker', '煮蛋器'], media: 'electric egg cooker',
    ctrl: { n: '水量|Water', min: 0, max: 3, step: 1, val: 1, names: ['不加水|No water', '少：溏心|Little: runny', '中：半熟|Medium: jammy', '多：全熟|More: hard'] },
    out: function (v) { return [['加水|Water added', [0, 40, 75, 110][v] + ' ml'], ['多久停|Stops after', ['马上|at once', '约 7 分钟|about 7 min', '约 10 分钟|about 10 min', '约 14 分钟|about 14 min'][v]], ['蛋黄|Yolk', ['生的|raw', '流心|runny', '软软的|jammy', '全熟|firm'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '蒸汽|Steam', '蛋凝固|Eggs set'], powerAt: 0,
    view: { cam: [1.7, 3.5, 6.2], at: [0.1, 1.05, 0.3] },
    steps: [
      { c: '量一点水倒进盘里，摆好蛋，盖上罩子，按开关。|Pour a little water in the dish, set the eggs, put on the dome and press the switch.', chain: 0, cam: [1.4, 3.2, 6.6], at: [0, 1.25, -0.1] },
      { c: '盘底的发热圈通电变热，薄薄一层水很快沸腾。|The ring under the dish heats up and the shallow water soon boils.', chain: 1, xray: true, cam: [1.4, 1.5, 4.4], at: [0, 0.65, 0] },
      { c: '蒸汽充满罩子，在凉的蛋壳上变回水滴，把热交给蛋。|Steam fills the dome. On the cool shells it turns back to drops and hands over its heat.', chain: 2, cam: [1.2, 2.6, 4.8], at: [0, 1.1, 0] },
      { c: '看进蛋里：蛋白先从外面开始变白凝固，蛋黄最后才熟。|Look inside: the white sets first, from the outside in. The yolk is last.', chain: 3, xray: true, cam: [0.9, 2.1, 4.0], at: [0, 1.05, 0] },
      { c: '水烧干，自动断电。切开看看：水量不同，蛋黄就不同！|The water is gone and the power cuts off. Cut one open: different water, different yolk!', chain: 3 }
    ],
    sound: 'boil', loud: function (S) { return S.step < 4 && S.v ? 0.35 * S.k : 0; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#9cc0d9', top: '#e2dccf' });
      var ye = M.gloss('#f3bd3a'), wh = M.white();
      feet(K, [-0.7, 0.7], [-0.7, 0.7], 0.12, 0.08);
      K.lathe([[0.3, 0.08], [1.05, 0.08], [1.2, 0.2], [1.2, 0.46], [1.12, 0.6], [1.06, 0.62]], ye, null, { shell: true });
      K.box(0.42, 0.24, 0.1, wh, [0, 0.33, 1.18], { r: 0.04, shell: true }); var sw = K.box(0.2, 0.12, 0.06, M.glow('#ff5030', 0), [0, 0.33, 1.235], { r: 0.02 });
      /* dish, element, thermostat */
      K.lathe([[0, 0.55], [0.9, 0.55], [1.04, 0.64], [1.08, 0.64]], M.steel(), null, { shell: true });
      var el = K.torus(0.55, 0.055, M.glow('#ff5a1f', 0), [0, 0.46, 0], { rx: PI / 2, arc: 5.8 }), el2 = K.torus(0.3, 0.045, M.glow('#ff5a1f', 0), [0, 0.46, 0], { rx: PI / 2, arc: 5.5 }); K.cyl(0.13, 0.13, 0.1, M.plastic('#e7d9a4'), [0, 0.42, 0]); K.cyl(0.1, 0.1, 0.03, M.brass(), [0, 0.5, 0]); K.cyl(0.13, 0.13, 0.08, M.black(), [-0.6, 0.25, 0.5]);
      var w = K.liquid([0, 0.555, 0], 0.95, 1, '#4aaee8');
      /* egg rack */
      K.cyl(0.98, 0.98, 0.03, M.plastic('#ffffff', { transparent: true, opacity: 0.55 }), [0, 0.76, 0]); K.torus(0.98, 0.03, wh, [0, 0.77, 0], { rx: PI / 2 });
      var prof = []; for (var i = 0; i <= 24; i++) { var t = -PI / 2 + PI * i / 24, y = Math.sin(t), c = Math.cos(t); prof.push([Math.max(0.0005, 0.29 * c * (1 - 0.13 * y)), 0.39 * y]); }
      var cols = ['#e3b189', '#f4e7d6', '#d99e74', '#e9c4a0', '#f1dcc4', '#dca67c', '#e8bd97'], whites = M.gloss('#fffdf5', { own: true, transparent: true, opacity: 0.15, depthWrite: false }), yolk = M.gloss('#ff9d12', { own: true }), yt = tint(yolk, '#ff8a00', '#ffb52a', '#f7cf62'), mm = [];
      for (i = 0; i < 7; i++) { var a = i / 6 * PI * 2 + 0.3, g = K.group(i === 6 ? [0, 1.13, 0] : [Math.cos(a) * 0.63, 1.13, Math.sin(a) * 0.63]); K.lathe(prof, M.ceramic(cols[i], { roughness: 0.45, clearcoat: 0.2 }), null, { p: g, shell: true, seg: 28 }); var wl = K.lathe(prof, whites, null, { p: g, seg: 24 }); wl.scale.setScalar(0.93); mm.push(wl.material); K.ball(0.155, yolk, [0, -0.03, 0], { p: g }); K.torus(0.24, 0.025, wh, [0, -0.29, 0], { p: g, rx: PI / 2 }); }
      /* clear dome */
      var dome = K.group([0, 0.64, 0]); K.lathe([[1.07, 0], [1.08, 0.5], [1.0, 0.86], [0.78, 1.12], [0.4, 1.26], [0.06, 1.29]], M.glass('#d5ecf5', 0.22), null, { p: dome }); K.torus(1.08, 0.025, ye, [0, 0.01, 0], { p: dome, rx: PI / 2 }); K.cyl(0.09, 0.14, 0.12, ye, [0, 1.35, 0], { p: dome }); K.ball(0.15, ye, [0, 1.45, 0], { p: dome, s: [1, 0.6, 1] });
      /* cut egg in front */
      var cut = K.group([0.75, 0, 1.6]); K.lathe([[0.01, 0], [0.62, 0.02], [0.72, 0.08], [0.7, 0.1], [0.55, 0.06], [0.01, 0.05]], M.ceramic('#eef6fb'), null, { p: cut }); var ycut = M.gloss('#ffa317', { own: true }), yc = tint(ycut, '#ff8c05', '#ffa51c', '#f5cf66'), drip = [];
      [-0.27, 0.27].forEach(function (x, j) { var h = K.group([x, 0.3, 0], { p: cut, rx: -PI / 2 + 0.55, rz: 0 }); var half = K.lathe(prof, M.ceramic('#fffdf6'), null, { p: h, arc: PI, start: PI / 2 }); var face = []; for (var i = 0; i <= 24; i++) face.push([prof[i][0], prof[i][1]]); for (i = 24; i >= 0; i--) face.push([-prof[i][0], prof[i][1]]); K.extrude(face, 0.012, M.ceramic('#fffdf6'), null, { p: h, bevel: 0 }); var yk = K.ball(0.16, ycut, [0, -0.03, 0.01], { p: h, s: [1, 1, 0.35] }); var d = K.tube([[0, -0.1, 0.04], [0.02, -0.26, 0.05], [0.0, -0.38, 0.0], [0.02, -0.46, -0.08]], 0.055, ycut, { p: h }); drip.push(d); });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 && S.v ? S.k : 0; }), pr = prog(K, S, [0, 0, 0.1, 0.4, 1], function () { return S.step >= 2 && S.step < 4 ? 0.07 : 0; }), sh = ease(K, S, function () { return S.step === 4 ? 1 : 0; }, 4);
      K.on(function () {
        heat(el, h.v); heat(el2, h.v); var lv = [0, 0.05, 0.09, 0.13][S.v] * (1 - pr.p); w.g.visible = lv > 0.004; w.set(lv, 0.012 * h.v, S.t); sw.material.emissiveIntensity = S.step < 4 && S.v ? 1.4 : 0.03; sw.rotation.x = S.step < 4 ? -0.2 : 0.2;
        var k = pr.p * (S.v ? 1 : 0); mm.forEach(function (m) { m.opacity = 0.12 + 0.55 * k; }); yt(k * S.v / 3); yc([0, 0, 0.5, 1][S.v]); drip.forEach(function (d) { d.visible = S.v <= 1; }); cut.scale.setScalar(Math.max(0.001, sh.v)); cut.visible = sh.v > 0.02;
        dome.position.y = 0.64 + 0.01 * h.v * Math.abs(Math.sin(S.t * 14));
      });
      var fog = K.particles(90, '#ffffff', 0.36, function (i, v, S) { if (S.step < 1 || S.step > 3 || i > 90 * h.v) return false; var u = H.frac(S.t * 0.35 + H.rnd(i)), a = H.rnd(i + 1) * 6.28 + S.t * 0.4, r = 0.9 * Math.sqrt(H.rnd(i + 2)) * (1 - 0.3 * u); v.set(Math.cos(a) * r, 0.7 + u * 1.1, Math.sin(a) * r); }, { o: 0.32 }); fog.renderOrder = 6;
      bubs(K, [0, 0.56, 0], 0.88, 0.09, function () { return h.v * (1 - pr.p); }, { n: 90, size: 0.1 }); K.steam([0.05, 2.12, 0], function () { return S.step >= 2 && S.step < 4 ? h.v : 0; }, { h: 1.1, r: 0.08, n: 28, size: 0.32 });
      plug(K, S, -1.3, 2.6, [[-1.6, 1.6, -1.75], [-1.65, 0.4, -1.6], [-1.3, 0.06, -1.4], [-0.6, 0.12, -1.3], [-0.4, 0.25, -1.1]]);
      cur(K, S, [[-0.4, 0.25, -1.1], [-0.2, 0.3, -0.7], [0, 0.46, -0.55], [0.39, 0.46, -0.39], [0.55, 0.46, 0], [0.39, 0.46, 0.39], [0, 0.46, 0.55], [-0.39, 0.46, 0.39], [-0.55, 0.46, 0], [-0.3, 0.46, 0], [0, 0.44, 0]], { n: 16, when: function () { return S.v > 0 && S.step < 4; } });
      K.label('发热圈|Heating ring', [0.55, 0.46, 0.2], { xray: true }); K.label('一点点水|A little water', [-0.8, 0.6, 0.4], { to: 1 }); K.label('温控开关|Thermostat', [0, 0.42, 0.1], { xray: true, to: 1 }); K.label('蛋黄|Yolk', [0.2, 1.1, 0.75], { xray: true, from: 3 }); K.label('蒸汽|Steam', [0.75, 1.75, 0], { from: 2, to: 2 }); K.label('切开看看|Cut open', [0.8, 0.75, 1.6], { from: 4 });
    }
  });

  /* ================= 16. electric grill ================= */
  H.item({
    id: 'electric-grill', room: 'kitchen', e: '🍢', n: '电烤盘|Electric grill',
    what: '桌上的一块热铁板，全家围着烤沙爹、虾和蔬菜。|A hot plate on the table where the family grills satay, prawns and vegetables together.',
    how: '弯弯的发热管铸在厚厚的铝盘下面，通电后把整块盘子加热到约 200°C。热从凸起的条纹直接传给食物，留下焦香的烤痕。油顺着斜面流进小孔，滴到下面的接油盘，所以烟比较少。|A bent element is set into the underside of a thick aluminium plate and heats it to about 200°C. The raised ribs pass heat straight into the food and leave tasty brown lines. Fat runs down the slope through a hole into the drip tray, so there is less smoke.',
    nums: [['功率|Power', '1000–2000 W'], ['盘面温度|Plate temperature', '约 160–230°C|about 160–230°C'], ['预热|Preheating', '约 5 分钟|about 5 min'], ['鸡肉熟透|Chicken is done at', '中心 74°C|74°C in the middle']],
    year: 1893, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '1893 年芝加哥世界博览会展出一间“电气厨房”，里面有电烤架、电水壶等，让大众第一次看到用电烤食物。|The 1893 World’s Fair in Chicago showed an “electric kitchen” with electric broilers and kettles, giving many visitors their first look at cooking with electricity.',
    facts: ['铝传热很快，所以发热管只有一圈，整个盘子也会热。|Aluminium spreads heat well, so one loop of element warms the whole plate.', '烤肉的“滋滋”声，是水分碰到热铁板瞬间变成蒸汽。|The sizzle is water flashing into steam on the hot plate.'],
    safety: '盘面约 200°C，孩子要坐远一点；电线别垂在桌边，以免绊倒打翻。生肉和熟肉用不同的夹子。|The plate is about 200°C, so seat children well back. Do not let the cable hang over the table edge, and use separate tongs for raw and cooked meat.',
    quiz: [
      ['发热管在哪里？|Where is the heating element?', ['在食物里|In the food', '在插头里|In the plug', '在铝盘下面|Under the metal plate'], 2, '它把整块铝盘加热。|It heats the whole plate.'],
      ['“滋滋”声从哪里来？|What makes the sizzle?', ['音响|A speaker', '水瞬间变蒸汽|Water flashing to steam', '风扇|A fan'], 1, '水碰到 200°C 的盘子马上汽化。|Water boils at once on a 200°C plate.'],
      ['油流到哪里？|Where does the fat go?', ['接油盘|The drip tray', '插座|The socket', '天花板|The ceiling'], 0, '斜面把油引到小孔再滴下去。|The slope leads it to a hole and into the tray.']
    ],
    wiki: ['Barbecue grill', '电烤盘'], media: 'electric table grill',
    ctrl: { n: '火力|Heat', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1 · 100°C', '2 · 140°C', '3 · 180°C', '4 · 210°C', '5 · 230°C'] },
    out: function (v) { return [['盘面|Plate', [28, 100, 140, 180, 210, 230][v] + '°C'], ['沙爹|Satay', ['生的|raw', '变白|turning pale', '慢慢熟|cooking slowly', '焦香|nicely browned', '很焦|well browned', '快焦了|nearly burnt'][v]], ['声音|Sound', ['安静|silent', '安静|quiet', '轻轻滋滋|soft sizzle', '滋滋|sizzle', '很响|loud sizzle', '噼啪|crackle'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '铝盘传热|Metal conducts', '烤香|Browned food'], powerAt: 0,
    view: { cam: [1.5, 4.3, 5.6], at: [0, 0.75, 0.1] },
    steps: [
      { c: '插上温控插头，调好火力，电流进到烤盘。|Push in the thermostat plug, set the heat, and current flows into the grill.', chain: 0, cam: [1.4, 4.0, 6.4], at: [0, 1.0, -0.2] },
      { c: '电流流过铝盘下弯弯的发热管，发热管发红。|Current flows through the bent element under the plate until it glows.', chain: 1, xray: true, cam: [1.7, 2.2, 4.8], at: [0, 0.45, 0] },
      { c: '厚铝盘把热传到每个角落（橙色箭头往外走）。|The thick aluminium spreads the heat to every corner (orange arrows moving out).', chain: 2, xray: true, cam: [0.6, 3.9, 3.9], at: [0, 0.4, 0] },
      { c: '凸起的条纹把热传给食物，水分滋滋变成蒸汽，油滴进接油盘。|The ribs pass heat to the food. Water sizzles into steam, and fat drips into the tray.', chain: 3, cam: [0.9, 2.7, 3.9], at: [0, 0.55, 0.2] },
      { c: '沙爹翻面，烤痕漂亮，虾也变红了，可以吃啦！|Turn the satay: lovely grill lines, and the prawns have gone pink. Time to eat!', chain: 3 }
    ],
    sound: 'sizzle',
    build: function (K, S) {
      var M = K.m; K.room('desk', { wall: WALL, paint: '#b7c7a3', top: '#a9713f' });
      var bk = M.black(), al = M.metal('#43484f', { roughness: 0.55 });
      feet(K, [-1.2, 1.2], [-0.7, 0.7], 0.13, 0.12);
      K.box(2.9, 0.26, 1.95, bk, [0, 0.24, 0], { r: 0.12, shell: true });
      [-1, 1].forEach(function (s) { K.tube([[s * 1.4, 0.34, -0.42], [s * 1.68, 0.38, -0.36], [s * 1.74, 0.39, 0], [s * 1.68, 0.38, 0.36], [s * 1.4, 0.34, 0.42]], 0.065, M.wood('#c08a52'), { sides: 16, shell: true }); });
      /* plate with rim and ribs */
      K.box(2.66, 0.07, 1.74, al, [0, 0.42, 0], { r: 0.03, shell: true }); [[0, -0.88, 2.76, 0.08], [0, 0.88, 2.76, 0.08]].forEach(function (b) { K.box(b[2], 0.16, b[3], al, [b[0], 0.47, b[1]], { r: 0.03, shell: true }); }); [-1.35, 1.35].forEach(function (x) { K.box(0.08, 0.16, 1.82, al, [x, 0.47, 0], { r: 0.03, shell: true }); });
      for (var i = 0; i < 15; i++) K.box(0.055, 0.05, 1.5, al, [-1.19 + i * 0.17, 0.475, -0.05], { r: 0.02 }); K.cyl(0.07, 0.07, 0.02, M.matte('#08090b'), [0.94, 0.465, 0.78], { cast: false });
      /* element, probe, tray */
      var ep = [[-0.35, 0, -0.8], [-1.0, 0, -0.7], [-1.12, 0, 0], [-1.0, 0, 0.6], [0, 0, 0.66], [1.0, 0, 0.6], [1.12, 0, 0], [1.0, 0, -0.55], [0.4, 0, -0.5], [0.3, 0, 0], [0, 0, 0.22], [-0.3, 0, 0], [-0.35, 0, -0.35], [-0.15, 0, -0.8]], eg = K.group([0, 0.33, 0]), el = K.tube(ep, 0.05, M.glow('#ff5a1f', 0), { p: eg }); K.rod([0.05, 0.36, -0.95], [0.05, 0.36, -0.25], 0.02, M.chrome());
      K.box(2.2, 0.03, 0.7, M.metal('#b9bec6'), [0, 0.14, 0.5], { r: 0.01 }); var fat = K.cyl(0.24, 0.24, 0.015, M.gloss('#e8b53d', { transparent: true, opacity: 0.85 }), [0.94, 0.165, 0.7]);
      /* thermostat plug unit at the back left */
      var th = K.group([-0.1, 0.33, -1.14]); K.box(0.6, 0.2, 0.34, bk, null, { p: th, r: 0.06, shell: true }); K.cyl(0.15, 0.17, 0.09, M.gloss('#d9532f'), [0, 0.14, 0], { p: th }); var ptr = K.box(0.03, 0.02, 0.12, M.white(), [0, 0.19, 0], { p: th, r: 0 }); var led = K.led([0.22, 0.12, 0.05], '#ff4030', 0.03, { p: th });
      /* satay, prawns, corn, peppers, mushrooms */
      var mt = M.gloss('#e09a86', { own: true, roughness: 0.4 }), mc = tint(mt, '#e3a08a', '#a55a22', '#3b1c0e'), pn = M.gloss('#9fb0b8', { own: true }), pc = tint(pn, '#97a9b3', '#f27a4a'), mark = M.matte('#2a1308', { own: true, transparent: true, opacity: 0 }), sk = [];
      for (i = 0; i < 4; i++) { var g = K.group([-0.62, 0.565, -0.55 + i * 0.3]); g.rotation.y = 0.05 * (i % 2 ? 1 : -1); K.rod([-0.5, 0, 0], [0.95, 0.02, 0], 0.016, M.wood('#e0bd84'), { p: g }); for (var j = 0; j < 5; j++) { var b = K.box(0.2, 0.13, 0.17, mt, [-0.42 + j * 0.19, 0, 0], { p: g, r: 0.05 }); b.rotation.z = (H.rnd(i * 5 + j) - 0.5) * 0.3; b.rotation.y = (H.rnd(i * 7 + j) - 0.5) * 0.4; [-0.04, 0.05].forEach(function (x) { K.box(0.03, 0.136, 0.172, mark, [x, 0.002, 0], { p: b, r: 0, cast: false }); }); } sk.push(g); }
      for (i = 0; i < 4; i++) { g = K.group([0.72 + (i % 2) * 0.38, 0.55, -0.55 + (i >> 1) * 0.42], { ry: i * 0.5 - 0.4 }); K.torus(0.12, 0.055, pn, null, { p: g, rx: PI / 2, arc: 3.9 }); K.ball(0.07, pn, [0.12, 0, 0], { p: g, s: [1.1, 0.8, 1] }); var ta = 3.9; K.box(0.1, 0.02, 0.1, M.gloss('#d9532f'), [Math.cos(ta) * 0.13, 0, Math.sin(ta) * 0.13], { p: g, ry: 0.6 }); }
      [['#d8372b', 0.35, 0.55], ['#4ea63f', 0.62, 0.62], ['#f3b91f', 0.9, 0.42]].forEach(function (q, n) { K.box(0.22, 0.05, 0.2, M.gloss(q[0]), [q[1], 0.53, q[2]], { ry: n * 0.7, r: 0.02 }); K.box(0.2, 0.05, 0.16, M.gloss(q[0]), [q[1] - 0.12, 0.54, q[2] + 0.02], { ry: n + 0.4, r: 0.02 }); });
      /* sauce bowl on the table */
      bowl(K, [1.15, 0, 1.55], '#4c7fa3', M.gloss('#8a4a1c')); K.rod([0.85, 0.5, 1.5], [1.35, 0.42, 1.6], 0.018, M.wood('#e0bd84'));
      /* heat spreading arrows */
      var ha = K.group([0, 0.52, 0]), hs = []; K.onlyXray(ha); for (i = 0; i < 10; i++) { a = i / 10 * PI * 2; g = K.group(null, { p: ha }); g.rotation.y = -a; K.arrow([0.45, 0, 0], [0.75, 0, 0], '#ff7a1a', 0.028, { p: g }); hs.push(g); } var a;
      var h = ease(K, S, function () { return S.step >= 1 ? S.k * S.v / 5 : 0; }), pr = prog(K, S, [0, 0, 0.05, 0.3, 1], function () { return S.step >= 3 ? 0.06 : 0; }), fl = 0;
      K.on(function () {
        heat(el, h.v); var k = pr.p * S.v / 5; mc(k * 0.95); pc(k * 1.7); mark.opacity = H.clamp(k * 2 - 0.45); ptr.rotation.y = -S.v * 0.8; led.set(S.on && S.v > 0); fat.scale.setScalar(0.05 + pr.p * S.v / 5); fat.visible = k > 0.03;
        fl += ((S.step === 4 ? PI : 0) - fl) * Math.min(1, S.dt * 2.2); sk.forEach(function (s, i) { s.rotation.x = fl; s.position.y = 0.565 + 0.22 * Math.sin(fl) + 0.004 * h.v * Math.sin(S.t * 25 + i); });
        ha.visible = S.xray && S.step === 2 && S.v > 0; hs.forEach(function (x, i) { x.scale.setScalar(0.7 + 0.7 * H.frac(S.t * 0.7 + i * 0.1)); });
      });
      K.particles(46, '#ffe9b0', 0.07, function (i, v, S) { if (S.step < 3 || i > 46 * (h.v * 1.25 - 0.3)) return false; var u = H.frac(S.t * (1.3 + H.rnd(i)) + H.rnd(i + 2)); v.set(-1.1 + H.rnd(i + 3) * 2.2, 0.52 + u * (1 - u) * 1.5 * H.rnd(i + 4), -0.6 + H.rnd(i + 5) * 1.2); }, { tex: 'drop' });
      K.particles(5, '#f0bd45', 0.11, function (i, v, S) { if (S.step < 3 || S.v < 2) return false; var u = H.frac(S.t * 0.8 + i / 5); v.set(0.94, 0.45 - u * 0.28, 0.76); }, { tex: 'drop', o: 1 });
      K.steam([0, 0.6, 0], function () { return S.step >= 3 ? H.clamp(h.v * 1.3 - 0.2) : 0; }, { h: 1.6, r: 0.9, n: 56, size: 0.42, o: 0.36 });
      plug(K, S, -1.25, 2.5, [[-1.5, 1.5, -1.75], [-1.5, 0.4, -1.65], [-1.1, 0.06, -1.6], [-0.4, 0.1, -1.55], [-0.12, 0.3, -1.3]]);
      cur(K, S, [[-0.12, 0.3, -1.25]].concat(ep.map(function (p) { return [p[0], 0.33, p[2]]; })), { n: 26, sharp: false });
      K.label('发热管|Element', [1.05, 0.33, 0.4], { xray: true }); K.label('温控插头|Thermostat plug', [0.2, 0.6, -1.14], { to: 1 }); K.label('接油盘|Drip tray', [0.6, 0.14, 0.85], { xray: true, from: 1 }); K.label('沙爹|Satay', [-0.9, 0.75, 0], { from: 3 }); K.label('虾|Prawns', [1.0, 0.75, -0.3], { from: 4 });
    }
  });

  /* ================= 17. soy milk maker ================= */
  H.item({
    id: 'soy-milk-maker', room: 'kitchen', e: '🥛', n: '豆浆机|Soy milk maker',
    what: '把豆子打碎、煮熟，一个杯子里就做出热豆浆。|It grinds and cooks soybeans to make hot soy milk in one jug.',
    how: '机头里的马达带着长轴，让底部的刀片飞转，把泡软的黄豆打成细浆。刀片外的网罩和杯壁的凸条让豆子反复撞向刀片。底部发热管把豆浆煮滚，机头伸下来的探针一碰到泡沫就暂停加热，防止溢出。|A motor in the head spins a long shaft with a blade at the bottom, smashing soaked beans into fine pulp. A guard and ribs on the jug throw the beans back into the blade again and again. An element at the bottom boils the milk, and a probe hanging from the head pauses the heat when foam touches it, so it does not spill.',
    nums: [['马达转速|Blade speed', '约 10,000–20,000 转/分|about 10,000–20,000 rpm'], ['加热功率|Heating power', '约 700–1000 W|about 700–1000 W'], ['容量|Capacity', '0.8–1.5 L'], ['时间|Time', '约 15–30 分钟|about 15–30 min']],
    year: 1994, place: ['中国济南|Jinan, China', 36.65, 117.12],
    hist: '豆浆在中国有很久的历史。1994 年，工程师王旭宁在济南做出能自动打豆、煮浆的家用豆浆机。|Soy milk has a long history in China. In 1994 engineer Wang Xuning in Jinan made a home machine that ground and boiled it automatically.',
    facts: ['豆子泡 6–8 小时会胀大约一倍，打起来更细滑。|Beans soaked for 6–8 hours double in size and grind smoother.', '滤出的豆渣富含纤维，可以煎饼或做面包。|The leftover pulp (okara) is full of fibre and good in pancakes or bread.'],
    safety: '生豆浆会让人恶心呕吐，一定要煮透：第一次冒泡是“假沸”，还要再煮几分钟。刀片锋利，清洗前先拔插头。|Undercooked soy milk can make you sick. The first foam is a “false boil”, so it must keep cooking for several more minutes. The blade is sharp: unplug before washing.',
    quiz: [
      ['豆浆为什么一定要煮熟？|Why must soy milk be fully cooked?', ['生的会让人不舒服|Raw milk can make you ill', '为了变黑|To turn it black', '为了结冰|To freeze it'], 0, '加热能去掉生豆里的有害成分。|Heat destroys harmful substances in raw beans.'],
      ['探针有什么用？|What is the probe for?', ['加糖|Adding sugar', '搅拌|Stirring', '防止溢出|Stopping spills'], 2, '泡沫碰到它，加热就暂停。|When foam touches it, the heating pauses.'],
      ['马达在哪里？|Where is the motor?', ['在杯底|Under the jug', '在上面的机头里|In the head on top', '在插座里|In the socket'], 1, '它用长轴带动杯底的刀片。|A long shaft drives the blade below.']
    ],
    wiki: ['Soy milk maker', '豆浆机'], media: 'soy milk maker machine',
    ctrl: { n: '打浆力度|Grinding power', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '粗磨|Coarse', '细磨|Fine', '超细|Extra fine'] },
    out: function (v) { return [['刀片转速|Blade speed', ['0', '约 8,000 转/分|about 8,000 rpm', '约 14,000 转/分|about 14,000 rpm', '约 20,000 转/分|about 20,000 rpm'][v]], ['豆浆口感|Texture', ['还是豆子|still beans', '有渣|gritty', '顺滑|smooth', '很细滑|very smooth'][v]], ['颜色|Colour', ['清水|clear water', '淡|thin', '乳白|milky', '浓白|rich and white'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor spins', '打碎|Grinding', '煮熟|Cooking', '豆浆|Soy milk'], powerAt: 0,
    view: { cam: [2.1, 3.0, 6.9], at: [0.1, 1.5, 0.2] },
    steps: [
      { c: '放进泡好的黄豆和水，盖上机头，接上电。|Add soaked soybeans and water, fit the head on top and connect the power.', chain: 0, cam: [1.7, 3.0, 7.4], at: [-0.05, 1.6, -0.2] },
      { c: '机头里的马达通电，带动长长的轴转起来。|The motor in the head switches on and turns the long shaft.', chain: 1, xray: true, cam: [1.7, 3.5, 4.8], at: [0, 2.1, 0] },
      { c: '底部的刀片飞转，豆子一次次撞上去，被打成细浆，水慢慢变白。|The blade at the bottom whirls. Beans hit it again and again until they are pulp, and the water turns white.', chain: 2, xray: true, cam: [1.3, 2.0, 4.6], at: [0, 1.0, 0] },
      { c: '底部的发热管煮滚豆浆。泡沫升到探针，加热就先停一停。|The element below boils the milk. When foam reaches the probe, the heat pauses.', chain: 3, xray: true, cam: [1.4, 1.9, 5.2], at: [0, 1.15, 0] },
      { c: '煮透了！倒一杯又香又热的豆浆。|Cooked through! Pour a cup of hot, fragrant soy milk.', chain: 4 }
    ],
    sound: 'motor', loud: function (S) { return S.step === 1 || S.step === 2 ? S.k * (S.v / 3) * 0.85 : S.step === 3 ? 0.12 : 0; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#c9a78d', top: '#d3cabb' });
      var wh = M.gloss('#f4f1ea'), gn = M.gloss('#7fae4c'), st = M.steel();
      feet(K, [-0.6, 0.6], [-0.6, 0.6], 0.12, 0.08);
      K.lathe([[0.3, 0.08], [0.92, 0.08], [1.0, 0.16], [0.98, 0.48], [0.92, 0.54]], wh, null, { shell: true }); K.torus(0.985, 0.022, gn, [0, 0.36, 0], { rx: PI / 2, shell: true });
      /* clear jug with ribs and handle */
      K.lathe([[0.88, 0.54], [0.9, 0.7], [0.92, 1.95], [0.96, 2.02]], M.glass('#d6e9ef', 0.2), null); for (var i = 0; i < 4; i++) { var a = i * PI / 2 + 0.78; K.box(0.05, 1.05, 0.05, M.glass('#d6e9ef', 0.5), [Math.cos(a) * 0.86, 1.15, Math.sin(a) * 0.86], { ry: -a, r: 0.01 }); }
      K.tube([[0.9, 1.9, 0], [1.3, 1.95, 0], [1.45, 1.7, 0], [1.43, 1.1, 0], [1.28, 0.85, 0], [0.9, 0.85, 0]], 0.09, wh, { sides: 18, shell: true });
      /* head */
      K.lathe([[0.02, 2.0], [0.94, 2.0], [1.0, 2.06], [1.0, 2.2], [0.94, 2.55], [0.7, 2.86], [0.25, 2.98], [0, 2.99]], wh, null, { shell: true }); K.torus(1.0, 0.025, gn, [0, 2.13, 0], { rx: PI / 2, shell: true });
      var pn = K.group([0, 2.42, 0.92], { rx: -0.42 }); K.box(0.8, 0.3, 0.12, M.black(), null, { p: pn, r: 0.04, shell: true }); lcd(K, 0.62, 0.17, function (S) { return S.v === 0 ? 'OFF' : ['READY', 'GRIND', 'GRIND', '98°C', 'DONE'][S.step]; }, [0, 0.0, 0.065], { p: pn });
      var mot = K.motor([0, 2.42, 0], { r: 0.38, len: 0.5, axis: 'y' }), sh = K.group([0, 0, 0]); K.cyl(0.04, 0.04, 1.6, M.chrome(), [0, 1.42, 0], { p: sh });
      [0, 1, 2, 3].forEach(function (i) { var b = K.group([0, 0.72, 0], { p: sh }); b.rotation.y = i * PI / 2; K.extrude([[0, -0.05], [0.3, -0.02], [0.36, 0.05], [0.28, 0.06], [0, 0.05]], 0.02, M.chrome(), null, { p: b, rx: -PI / 2 + (i % 2 ? 0.35 : -0.35) }); });
      /* guard cage */
      K.cyl(0.09, 0.09, 1.0, st, [0, 1.5, 0]); K.dome(0.42, M.steel({ transparent: true, opacity: 0.35 }), [0, 0.72, 0]); K.torus(0.42, 0.025, st, [0, 0.72, 0], { rx: PI / 2 }); K.rod([0.42, 2.0, 0.42], [0.42, 1.62, 0.42], 0.03, M.brass());
      var el = K.torus(0.58, 0.055, M.glow('#ff5a1f', 0), [0, 0.4, 0], { rx: PI / 2, arc: 5.8 }); K.cyl(0.88, 0.88, 0.03, st, [0, 0.535, 0], { shell: true });
      var milk = K.liquid([0, 0.555, 0], 0.87, 1, '#9fd2ea'), lc = tint(milk.mat, '#8accee', '#fff6de');
      /* whole beans that swirl; shrink into pulp */
      var bg = new T.SphereGeometry(0.075, 10, 8); bg.scale(1.25, 0.9, 0.9); var bean = M.gloss('#e9bf57'), N = 90, bm = new T.InstancedMesh(bg, bean, N), q = new T.Object3D(); bm.frustumCulled = false; bm.castShadow = true; K.root.add(bm);
      var foam = K.particles(90, '#fffdf2', 0.24, function (i, v, S) { if (S.step < 3 || !S.v) return false; var f = foamH(); if (i > 90 * f) return false; var a = i * 2.4, r = 0.84 * Math.sqrt((i % 45 + 0.5) / 45); v.set(Math.cos(a) * r, 1.58 + (i < 45 ? 0 : 0.1) + 0.02 * Math.sin(S.t * 4 + i), Math.sin(a) * r); }, { o: 0.95 }); foam.renderOrder = 6;
      function foamH() { return S.step === 3 ? 0.55 + 0.45 * Math.sin(S.t * 1.2) : 0.5; }
      /* cup */
      var cup = K.group([1.05, 0, 1.45]); K.lathe([[0.02, 0], [0.27, 0], [0.33, 0.62], [0.35, 0.64]], M.glass('#e9f4f7', 0.28), null, { p: cup }); K.cyl(0.31, 0.26, 0.5, M.gloss('#fff6dd'), [0, 0.28, 0], { p: cup }); var cs = ease(K, S, function () { return S.step === 4 && S.v ? 1 : 0; }, 4); for (i = 0; i < 9; i++) K.ball(0.07, bean, [-1.15 + (i % 3) * 0.13 + 0.03 * (i >> 1), 0.05, 1.45 + Math.floor(i / 3) * 0.12], { s: [1.25, 0.8, 0.9] });
      var spin = ease(K, S, function () { return S.step === 1 ? 0.6 * S.v / 3 : S.step === 2 ? S.v / 3 : 0; }, 1.6), h = ease(K, S, function () { return S.step === 3 && S.v ? 1 : 0; }), pr = prog(K, S, [0, 0, 0.3, 1, 1], function () { return S.step === 2 ? 0.07 * S.v : 0; }), an = 0, sw = 0;
      K.on(function () {
        an += S.dt * 26 * spin.v; sw += S.dt * 5 * spin.v; sh.rotation.y = an; mot.run(an * 0.5, spin.v); var full = S.v ? pr.p : 0; lc(full * (0.55 + 0.15 * S.v)); milk.mat.opacity = 0.42 + 0.5 * full * (S.xray ? 0.55 : 1); milk.set(0.98, 0.05 * spin.v + 0.03 * h.v, S.t);
        heat(el, h.v * (foamH() > 0.85 ? 0.35 : 1));
        var n = Math.round(N * (1 - full)); bm.count = Math.max(1, n); bm.visible = n > 1; var s = 1 - 0.55 * full;
        for (var i = 0; i < n; i++) { var r0 = 0.8 * Math.sqrt(H.rnd(i)), a0 = H.rnd(i + 1) * 6.28, layer = 0.62 + (i / N) * 0.24, w = Math.min(1, spin.v * 2.2), u = 0.5 + 0.5 * Math.sin(sw * (0.7 + H.rnd(i + 2)) + i); q.position.set(Math.cos(a0 + sw * (1.2 - r0 * 0.5)) * r0, layer + w * u * 0.68, Math.sin(a0 + sw * (1.2 - r0 * 0.5)) * r0); q.rotation.set(i + sw * 2, i * 2, sw); q.scale.setScalar(s); q.updateMatrix(); bm.setMatrixAt(i, q.matrix); } bm.instanceMatrix.needsUpdate = true;
        cup.scale.setScalar(Math.max(0.001, cs.v)); cup.visible = cs.v > 0.02;
      });
      plug(K, S, -1.3, 2.85, [[-1.55, 1.8, -1.75], [-1.6, 0.4, -1.6], [-1.3, 0.06, -1.35], [-0.6, 0.12, -1.15], [-0.4, 0.22, -0.98]]);
      cur(K, S, [[-0.4, 0.22, -0.95], [-0.95, 0.5, -0.3], [-0.95, 2.05, -0.2], [-0.7, 2.42, -0.1], [-0.36, 2.42, 0]], { n: 12, when: function () { return S.v > 0 && S.step >= 1 && S.step < 3; } }); cur(K, S, [[-0.4, 0.22, -0.95], [0, 0.4, -0.58], [0.41, 0.4, -0.41], [0.58, 0.4, 0], [0.41, 0.4, 0.41], [0, 0.4, 0.58], [-0.41, 0.4, 0.41], [-0.58, 0.4, 0]], { n: 14, when: function () { return S.v > 0 && S.step === 3; } });
      bubs(K, [0, 0.58, 0], 0.8, 0.92, function () { return h.v; }, { n: 100, size: 0.14 }); K.steam([0.0, 3.0, -0.4], function () { return S.step === 3 ? h.v * 0.7 : 0; }, { h: 0.9, r: 0.12, n: 24 }); K.steam([1.05, 0.65, 1.45], function () { return cs.v; }, { h: 1.0, r: 0.15, n: 20, size: 0.3 });
      K.label('马达|Motor', [0.35, 2.45, 0.2], { xray: true }); K.label('长轴|Shaft', [0.05, 1.7, 0.05], { xray: true, to: 1 }); K.label('刀片|Blade', [0.3, 0.72, 0.3], { xray: true, from: 2, to: 2 }); K.label('防溢探针|Foam probe', [0.42, 1.68, 0.45], { xray: true, from: 3 }); K.label('发热管|Element', [0.55, 0.4, 0.3], { xray: true, from: 3 }); K.label('黄豆|Soybeans', [-0.6, 0.8, 0.6], { to: 0 }); K.label('热豆浆|Hot soy milk', [1.1, 0.95, 1.5], { from: 4 });
    }
  });

  /* ================= 18. popcorn maker ================= */
  H.item({
    id: 'popcorn-maker', room: 'kitchen', e: '🍿', n: '爆米花机|Popcorn maker',
    what: '用热风把玉米粒吹得团团转，再一颗颗爆成爆米花，不用油。|It whirls corn kernels in hot air until they burst into popcorn, with no oil.',
    how: '底部的风扇把空气吹过发红的电热丝，热风从侧面的斜缝冲进爆锅，带着玉米粒打转，让每颗都均匀受热。玉米粒里的水变成蒸汽，约 180°C 时压力太大，硬壳“砰”地爆开。变轻的爆米花就被热风吹出出口。|A fan in the base blows air over red-hot wires. The hot air rushes into the chamber through slanted slots, whirling the kernels so they heat evenly. Water inside each kernel turns to steam. At about 180°C the pressure is too great and the hull goes pop! The light, fluffy corn is then blown out of the chute.',
    nums: [['功率|Power', '900–1400 W'], ['爆开温度|Popping point', '约 180°C|about 180°C'], ['玉米粒含水|Water in a kernel', '约 13–14%|about 13–14%'], ['胀大|Grows', '约 20–40 倍|about 20–40 times']],
    year: 1893, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '查尔斯·克里特斯（Charles Cretors）在 1893 年芝加哥世博会展出蒸汽带动的爆米花车。家用热风机在 1970 年代后期流行。|Charles Cretors showed a steam-powered popcorn wagon at the 1893 World’s Fair in Chicago. Home hot-air poppers became popular in the late 1970s.',
    facts: ['不是所有玉米都会爆，要用外壳又硬又密的爆裂玉米。|Not all corn pops. It needs a special kind with a hard, tight hull.', '没爆开的玉米粒，常常是壳裂了，蒸汽漏掉了。|Unpopped kernels often have a cracked hull that let the steam out.'],
    safety: '出口会喷出很烫的玉米粒，脸别靠近看；爆米花容易噎到，不要给 5 岁以下的小孩吃。|Very hot kernels can fly out of the chute, so do not look in. Popcorn is a choking risk and is not for children under about five.',
    quiz: [
      ['玉米粒为什么会爆？|Why does a kernel pop?', ['里面有火药|There is gunpowder inside', '里面的水变成蒸汽|Water inside turns to steam', '风太大|The wind is strong'], 1, '蒸汽的压力把硬壳撑破。|Steam pressure bursts the hard hull.'],
      ['玉米粒为什么要一直转？|Why do the kernels whirl?', ['受热均匀不会焦|To heat evenly without burning', '好玩|For fun', '为了变冷|To cool down'], 0, '停在一处会烧焦。|If they sat still they would burn.'],
      ['爆米花怎样出来？|How does the popcorn get out?', ['自己走出来|It walks out', '人用手拿|By hand', '被热风吹出来|Hot air blows it out'], 2, '爆开后又大又轻，风就吹得动。|Popped corn is big and light, so the air lifts it.']
    ],
    wiki: ['Popcorn maker', '爆米花'], media: 'hot air popcorn popper',
    ctrl: { n: '热风强度|Hot-air power', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '1 温风|1 Warm', '2', '3 刚好|3 Just right', '4 最强|4 Max'] },
    out: function (v) { return [['爆锅温度|Chamber', [28, 120, 175, 200, 220][v] + '°C'], ['每秒爆开|Pops per second', ['0', '0（不够热）|0 (not hot enough)', '约 2|about 2', '约 6|about 6', '约 10|about 10'][v]], ['结果|Result', ['玉米粒|kernels', '只是变暖|only warm', '慢慢爆|slow popping', '满满一碗|a full bowl', '爆得飞快|very fast'][v]]]; },
    chain: ['电能|Electricity', '热风|Hot air', '蒸汽压力|Steam pressure', '砰！爆开|Pop!'], powerAt: 0,
    view: { cam: [2.0, 3.4, 7.0], at: [0.1, 1.5, 0.3] },
    steps: [
      { c: '倒进一小杯玉米粒，在出口下放个大碗，打开开关。|Pour in a small cup of kernels, put a big bowl under the chute and switch on.', chain: 0, cam: [1.7, 3.2, 7.4], at: [0, 1.5, 0] },
      { c: '底部的马达转动风扇，把空气吹过发红的电热丝。|The motor in the base spins a fan that blows air over red-hot wires.', chain: 1, xray: true, cam: [1.7, 1.5, 4.8], at: [0, 0.75, 0] },
      { c: '热风从斜缝冲进来，玉米粒跟着团团转，均匀变热。|Hot air rushes in through slanted slots and the kernels whirl round, heating evenly.', chain: 1, xray: true, cam: [1.4, 2.8, 4.8], at: [0, 1.35, 0] },
      { c: '每颗里的水变成蒸汽，压力越来越大……砰！硬壳爆开，翻出白白的花。|Water in each kernel turns to steam, the pressure builds… pop! The hull bursts and turns inside out into a white puff.', chain: 2, xray: true, cam: [0.9, 2.8, 4.8], at: [0, 1.6, 0.1] },
      { c: '爆米花又大又轻，被热风吹出出口，掉进碗里！|The big, light popcorn is blown out of the chute and tumbles into the bowl!', chain: 3 }
    ],
    sound: 'air', loud: function (S) { return S.k * S.v / 4 * 0.8; },
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#8fb3d4', top: '#ded6c8' });
      var rd = M.gloss('#d8362c'), wh = M.white();
      feet(K, [-0.55, 0.55], [-0.75, 0.35], 0.12, 0.08); var bz = -0.2;
      K.lathe([[0.3, 0.08], [0.82, 0.08], [0.9, 0.16], [0.86, 0.9], [0.74, 1.35], [0.72, 1.75], [0.76, 1.8]], rd, [0, 0, bz], { shell: true }); for (var i = 0; i < 5; i++) K.torus(0.885 - i * 0.004, 0.012, M.matte('#7c1812'), [0, 0.26 + i * 0.07, bz], { rx: PI / 2, shell: true });
      K.lathe([[0.875, 1.0], [0.87, 1.02], [0.8, 1.2], [0.79, 1.22]], wh, [0, 0, bz], { shell: true });
      K.tube([[0, 1.62, bz - 0.7], [0, 1.72, bz - 1.05], [0, 1.4, bz - 1.2], [0, 0.8, bz - 1.15], [0, 0.6, bz - 0.88]], 0.085, wh, { sides: 16, shell: true }); var sw = K.box(0.18, 0.12, 0.06, M.glow('#ffd23b', 0.1), [0, 0.72, bz + 0.89], { r: 0.02 });
      /* clear hood with chute facing the viewer */
      var hd = M.glass('#ffd977', 0.3); K.lathe([[0.74, 1.8], [0.8, 1.86], [0.8, 2.35], [0.62, 2.62], [0.3, 2.74], [0, 2.75]], hd, [0, 0, bz], { start: 0.62, arc: PI * 2 - 1.24 });
      [[-0.44, 0], [0.44, 0]].forEach(function (q) { K.extrude([[0.38, 1.86], [0.95, 1.6], [1.12, 1.62], [1.05, 1.95], [0.42, 2.5]], 0.03, hd, [q[0], 0, bz + 0.07], { ry: -PI / 2, bevel: 0 }); }); K.extrude([[0.42, 2.5], [1.05, 1.95], [1.12, 1.62], [1.15, 1.63], [1.08, 1.98], [0.44, 2.54]], 0.88, hd, [0, 0, bz + 0.07], { ry: -PI / 2, bevel: 0 }); K.torus(0.77, 0.03, wh, [0, 1.81, bz], { rx: PI / 2 });
      K.cyl(0.24, 0.24, 0.1, M.gloss('#ffc42e'), [0, 2.79, bz]);
      /* motor, fan, heater, chamber */
      var mot = K.motor([0, 0.36, bz], { r: 0.24, len: 0.3, axis: 'y' }), fg = K.group([0, 0.66, bz], { rx: PI / 2 }), fan = K.blades(7, 0.07, 0.5, 0.26, 0.6, M.metal('#dfe3e8'), null, { p: fg }); K.cyl(0.08, 0.08, 0.1, M.chrome(), null, { p: fg, rx: PI / 2 });
      var hm = M.glow('#ff5a1f', 0); K.coil([0, 0.92, bz], 0.5, 0.2, 5, 0.024, hm); K.coil([0, 0.92, bz], 0.36, 0.2, 5, 0.02, hm); K.cyl(0.2, 0.2, 0.24, M.matte('#efe7d3'), [0, 0.92, bz], { seg: 8 });
      K.lathe([[0.01, 1.08], [0.5, 1.08], [0.58, 1.14], [0.62, 1.8]], M.metal('#c9ced5', { transparent: true, opacity: 0.4, depthWrite: false }), [0, 0, bz], { shell: true }); for (i = 0; i < 10; i++) { var a = i * PI / 5; K.box(0.16, 0.05, 0.02, M.matte('#23262b'), [Math.cos(a) * 0.575, 1.2, bz + Math.sin(a) * 0.575], { ry: -a + PI / 2, rz: 0.35, r: 0 }); }
      /* bowl */
      var bl = K.group([0, 0, 1.35]); K.lathe([[0.02, 0.02], [0.4, 0.02], [0.62, 0.22], [0.82, 0.62], [0.85, 0.63], [0.66, 0.2], [0.42, 0]], M.ceramic('#eaf3fb'), null, { p: bl }); K.torus(0.835, 0.02, M.gloss('#3a78c2'), [0, 0.625, 0], { p: bl, rx: PI / 2 });
      /* popcorn shape: a cluster of puffs merged into one geometry */
      function puff() { var P = [], N = [], I = []; [[0, 0, 0, 0.09], [0.08, 0.03, 0.02, 0.07], [-0.07, 0.04, 0.03, 0.075], [0.01, 0.09, -0.02, 0.07], [0.02, 0.0, 0.08, 0.065], [-0.02, -0.02, -0.08, 0.07]].forEach(function (s) { var g = new T.SphereGeometry(s[3], 9, 7), b = P.length / 3, p = g.attributes.position.array, n = g.attributes.normal.array, x = g.index.array, i; for (i = 0; i < p.length; i += 3) { P.push(p[i] + s[0], p[i + 1] + s[1], p[i + 2] + s[2]); N.push(n[i], n[i + 1], n[i + 2]); } for (i = 0; i < x.length; i++) I.push(x[i] + b); g.dispose(); }); var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setIndex(I); return o; }
      var pg = puff(), pm = M.matte('#fff3cf'), heap = many(K, bl, 120, pg, pm, function (i, p, r) { var u = i / 120, y = 0.12 + u * 0.75, R = (y < 0.62 ? 0.35 + y * 0.55 : 0.69 - (y - 0.62) * 1.9); var a = i * 2.4, q = R * Math.sqrt(H.rnd(i + 3)); p.set(Math.cos(a) * q, y, Math.sin(a) * q); r.set(i, i * 2, i * 3); });
      var ob = new T.Object3D(), NK = 70, NF = 22, kg = new T.SphereGeometry(0.055, 8, 6); kg.scale(1, 1.25, 0.8); var ker = new T.InstancedMesh(kg, M.gloss('#eda321'), NK), fly = new T.InstancedMesh(pg, pm, NF); [ker, fly].forEach(function (m) { m.frustumCulled = false; m.castShadow = true; K.root.add(m); });
      var h = ease(K, S, function () { return S.step >= 1 ? S.k * S.v / 4 : 0; }), hot = function () { return H.clamp((S.v - 1) / 3); }, pr = prog(K, S, [0, 0, 0, 0.12, 0.55], function () { return S.step >= 3 ? 0.09 * hot() : 0; }), sp = 0, ft = 0, fa = 0;
      K.on(function () {
        heat(hm, h.v); fa += S.dt * 22 * h.v; fan.rotation.z = fa; mot.run(fa, h.v); sp += S.dt * 5 * h.v; ft += S.dt * (0.35 + 0.5 * hot()) * (S.step >= 3 && hot() > 0 ? 1 : 0); sw.material.emissiveIntensity = S.on && S.v ? 1.1 : 0.03;
        var full = hot() > 0 ? pr.p : 0, nk = Math.round(NK * (1 - full * 0.9)), w = Math.min(1, h.v * 1.8), i, a, r;
        for (i = 0; i < nk; i++) { r = 0.5 * Math.sqrt(H.rnd(i)); a = H.rnd(i + 1) * 6.28 - sp * (1.2 + 0.4 * H.rnd(i + 2)); ob.position.set(Math.cos(a) * r, 1.16 + (i / NK) * 0.16 + w * 0.32 * Math.abs(Math.sin(sp * (1 + H.rnd(i + 4)) + i)), bz + Math.sin(a) * r); ob.rotation.set(i + sp, i * 2, i); ob.scale.setScalar(1); ob.updateMatrix(); ker.setMatrixAt(i, ob.matrix); } ker.count = nk; ker.instanceMatrix.needsUpdate = true;
        var nf = S.step >= 3 && hot() > 0 && pr.p < 1 ? Math.round(6 + 16 * hot()) : 0; for (i = 0; i < nf; i++) { var u = H.frac(ft + i / nf * 0.999 + H.rnd(i) * 0.05), x = (H.rnd(i + 3) - 0.5) * 0.6, y, z; if (u < 0.5) { var c = u / 0.5; y = 1.35 + 0.95 * Math.sin(c * PI / 2); z = bz + (H.rnd(i + 5) - 0.5) * 0.4 * (1 - c) + c * c * 0.85; } else { c = (u - 0.5) / 0.5; y = 2.3 - 1.65 * c * c - 0.25 * c; z = bz + 0.85 + c * 0.75; } ob.position.set(x, Math.max(0.5, y), z); ob.rotation.set(u * 9 + i, u * 7, i); ob.scale.setScalar(Math.min(1, 0.4 + u * 5)); ob.updateMatrix(); fly.setMatrixAt(i, ob.matrix); } fly.count = nf; fly.visible = nf > 0; fly.instanceMatrix.needsUpdate = true;
        heap.count = Math.max(1, Math.round(120 * full)); heap.visible = full > 0.01;
      });
      for (i = 0; i < 5; i++) (function (t) { var p = []; for (var j = 0; j <= 14; j++) { var u = j / 14, r = 0.5 - 0.15 * u; p.push([Math.cos(t - u * 5) * r, 0.7 + u * 1.35, bz + Math.sin(t - u * 5) * r]); } K.flow(p, { sharp: false, n: 10, color: '#ff6a1f', size: 0.15, speed: 1.9, when: function () { return S.xray && S.step >= 1 && h.v > 0.05; } }); })(i * 1.257);
      plug(K, S, -1.3, 2.7, [[-1.55, 1.7, -1.75], [-1.55, 0.4, -1.6], [-1.2, 0.06, -1.45], [-0.6, 0.1, -1.25], [-0.4, 0.22, -1.0]]);
      cur(K, S, [[-0.4, 0.22, -1.0], [-0.2, 0.3, -0.45], [-0.25, 0.36, bz], [-0.55, 0.6, bz], [-0.5, 0.88, bz], [0, 0.9, bz + 0.5], [0.5, 0.92, bz], [0, 0.95, bz - 0.5], [-0.5, 0.98, bz]], { n: 18 });
      K.label('风扇|Fan', [0.45, 0.66, 0.1], { xray: true, to: 2 }); K.label('电热丝|Heating wire', [-0.5, 0.95, 0.15], { xray: true, to: 2 }); K.label('玉米粒|Kernels', [0.4, 1.35, 0.1], { xray: true, from: 2 }); K.label('砰！|Pop!', [-0.35, 2.05, 0.2], { from: 3 }); K.label('出口|Chute', [0.4, 1.9, 0.9], { to: 0 }); K.label('爆米花|Popcorn', [0.5, 0.85, 1.6], { from: 4 });
    }
  });

  /* ================= 19. waffle maker ================= */
  H.item({
    id: 'waffle-maker', room: 'kitchen', e: '🧇', n: '松饼机|Waffle maker',
    what: '两块有格子的热铁板夹住面糊，还能翻转，烤出外脆里软的松饼。|Two hot patterned plates clamp the batter and flip over to bake waffles that are crisp outside and soft inside.',
    how: '两块格子铁板后面各有一圈发热管。倒入面糊、合上、翻转，面糊就流满上下两面的格子。热让面糊里的水变成蒸汽，把松饼撑得松软；表面的糖和蛋白质变黄变香。温控器到了温度就亮绿灯。|Each patterned plate has a ring element behind it. Pour in batter, close and flip, and the batter spreads into the pattern on both sides. Heat turns water in the batter to steam, which puffs the waffle up, while sugar and protein on the surface turn brown and tasty. A green light shows when it is ready.',
    nums: [['功率|Power', '800–1200 W'], ['铁板温度|Plate temperature', '约 180–210°C|about 180–210°C'], ['时间|Time', '约 3–5 分钟|about 3–5 min'], ['格子的作用|Why a grid?', '脆皮更多|more crisp surface']],
    year: 1869, place: ['美国纽约州特洛伊|Troy, New York, USA', 42.73, -73.69],
    hist: '科尼利厄斯·斯沃特奥特（Cornelius Swartwout）在 1869 年取得炉上松饼铁模的专利。电松饼机在 1910 年代出现。|Cornelius Swartwout patented a stove-top waffle iron in 1869. Electric waffle irons followed in the 1910s.',
    facts: ['在美国，8 月 24 日是“松饼日”，纪念这项专利。|In the USA, 24 August is Waffle Day, marking that patent.', '格子能装住糖浆，也让热更快进到中间。|The pockets hold syrup and let heat reach the middle faster.'],
    safety: '合盖时蒸汽会从两边冲出，手要握把手末端；面糊别倒太满，热面糊溢出会烫伤。|Steam shoots from the sides, so hold only the end of the handle. Do not overfill: hot batter that spills can burn.',
    quiz: [
      ['为什么要翻转？|Why flip it over?', ['让面糊流满两面|To spread batter on both sides', '让它变冷|To cool it', '让灯亮|To turn on the light'], 0, '两面的格子都填满，厚薄才均匀。|Both sides fill, so it bakes evenly.'],
      ['什么让松饼变得松软？|What makes a waffle fluffy?', ['磁场|Magnetism', '蒸汽和气泡|Steam and bubbles', '声音|Sound'], 1, '水变成蒸汽，把面糊撑开。|Water becomes steam and pushes the batter apart.'],
      ['格子有什么好处？|What are the pockets good for?', ['省电线|Saving wire', '发出声音|Making noise', '更多脆皮、装糖浆|More crisp crust, holding syrup'], 2, '格子让接触热铁板的面积更大。|They give more surface touching the hot metal.']
    ],
    wiki: ['Waffle iron', '格子松饼'], media: 'waffle iron maker',
    ctrl: { n: '烤色|Browning', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '1 软|1 Soft', '2 浅黄|2 Light', '3 金黄|3 Golden', '4 香脆|4 Crisp'] },
    out: function (v) { return [['时间|Time', ['—', '约 2 分钟|about 2 min', '约 3 分钟|about 3 min', '约 4 分钟|about 4 min', '约 5 分钟|about 5 min'][v]], ['颜色|Colour', ['生面糊|raw batter', '奶白|creamy', '浅黄|light', '金黄|golden', '深棕|deep brown'][v]], ['口感|Texture', ['水水的|liquid', '软|soft', '微脆|a bit crisp', '外脆里软|crisp and fluffy', '很脆|very crisp'][v]]]; },
    chain: ['电能|Electricity', '发热|Heat', '蒸汽膨胀|Steam puffs', '松饼|Waffle'], powerAt: 0,
    view: { cam: [2.0, 3.8, 6.4], at: [0.05, 1.25, 0.2] },
    steps: [
      { c: '插电预热，把面糊倒在格子铁板上。|Plug in, preheat, and pour batter onto the patterned plate.', chain: 0, cam: [1.6, 4.0, 6.6], at: [0, 1.35, 0] },
      { c: '合上盖子，上下两圈发热管一起加热铁板。|Close the lid. The two ring elements heat the plates from both sides.', chain: 1, xray: true, cam: [1.7, 2.7, 5.0], at: [0, 1.05, 0] },
      { c: '翻转半圈！面糊流满两面的格子。|Flip it half a turn! The batter fills the pattern on both sides.', chain: 1, cam: [2.3, 2.3, 6.2], at: [0, 1.2, 0] },
      { c: '面糊里的水变成蒸汽，把松饼撑厚，两边冒出白气。|Water in the batter becomes steam. The waffle puffs up and vapour escapes at the sides.', chain: 2, xray: true, cam: [1.2, 1.7, 4.8], at: [0, 1.05, 0] },
      { c: '绿灯亮了，打开：金黄的格子松饼，加上牛油和糖浆！|The green light is on. Open up: a golden waffle, with butter and syrup!', chain: 3 }
    ],
    sound: 'sizzle',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#cfc09a', top: '#c7bfb2' });
      var st = M.steel(), bk = M.black(), pm = M.metal('#33373e', { roughness: 0.55 });
      /* stand */
      K.box(2.0, 0.12, 1.7, bk, [0, 0.08, -0.05], { r: 0.05 }); [-1.14, 1.14].forEach(function (x) { K.box(0.12, 1.15, 0.36, st, [x, 0.6, 0], { r: 0.05 }); K.cyl(0.13, 0.13, 0.16, bk, [x, 1.05, 0], { rz: PI / 2 }); }); [-0.98, 0.98].forEach(function (x) { K.box(0.4, 0.12, 0.5, bk, [x, 0.08, 0], { r: 0.04 }); });
      K.box(1.1, 0.03, 0.9, M.metal('#aeb4bc'), [0, 0.155, 0.1], { r: 0.01 });
      /* flipping body, turning about x */
      var body = K.group([0, 1.05, 0]);
      function half(g, s) {
        K.lathe([[0.02, 0.32], [0.6, 0.31], [0.88, 0.22], [0.98, 0.1], [0.98, 0.03]].map(function (p) { return [p[0], p[1]]; }), st, null, { p: g, shell: true, rx: s < 0 ? PI : 0 });
        K.cyl(0.92, 0.92, 0.05, pm, [0, s * 0.075, 0], { p: g }); for (var i = -3; i <= 3; i++) { var L = 2 * Math.sqrt(0.84 * 0.84 - i * i * 0.0576) - 0.06; K.box(0.05, 0.06, L, pm, [i * 0.24, s * 0.04, 0], { p: g, r: 0 }); K.box(L, 0.06, 0.05, pm, [0, s * 0.04, i * 0.24], { p: g, r: 0 }); }
        return K.torus(0.62, 0.05, M.glow('#ff5a1f', 0), [0, s * 0.18, 0], { p: g, rx: PI / 2, arc: 5.9 });
      }
      var low = K.group(null, { p: body }), e1 = half(low, -1), hin = K.group([0, 0, -0.98], { p: body }), up = K.group([0, 0, 0.98], { p: hin }), e2 = half(up, 1);
      K.box(0.5, 0.16, 0.16, bk, [0, 0, -1.03], { p: body, r: 0.04 });
      [[low, -0.09], [up, 0.09]].forEach(function (q) { K.box(0.28, 0.1, 0.85, bk, [0, q[1], 1.32], { p: q[0], r: 0.045, shell: true }); });
      var l1 = K.led([-0.22, 0.29, 0.55], '#ff3b30', 0.045, { p: up }), l2 = K.led([0.22, 0.29, 0.55], '#3ddc6d', 0.045, { p: up });
      /* waffle: disc + ribs, baked in the plates */
      var wm = M.matte('#f3dda0', { own: true }), wt = tint(wm, '#f0d898', '#d0832a', '#7a3d12');
      function waffle(p, m) { var g = K.group(null, { p: p }); K.cyl(0.85, 0.85, 0.05, m, null, { p: g }); K.torus(0.84, 0.05, m, null, { p: g, rx: PI / 2 }); for (var i = -4; i <= 3; i++) { var c = (i + 0.5) * 0.24, L = 2 * Math.sqrt(Math.max(0.01, 0.74 - c * c)); [1, -1].forEach(function (s) { K.box(0.17, 0.05, 0.01, m, [0, 0, 0], { p: g, r: 0 }).visible = false; }); K.box(0.075, 0.13, L, m, [i * 0.24 + 0.12, 0, 0], { p: g, r: 0.02 }); K.box(L, 0.13, 0.075, m, [0, 0, i * 0.24 + 0.12], { p: g, r: 0.02 }); } return g; }
      var wf = waffle(body, wm), batter = K.cyl(0.8, 0.8, 0.03, M.gloss('#f2dca4'), [0, 0.02, 0], { p: body });
      /* served waffle */
      var pl = K.group([0.7, 0, 1.75]); K.lathe([[0.01, 0.01], [0.6, 0.01], [0.85, 0.1], [0.87, 0.12], [0.6, 0.05], [0.01, 0.05]], M.ceramic('#f8fbfd'), null, { p: pl }); var w2 = waffle(pl, wm); w2.position.y = 0.14; w2.scale.setScalar(0.72); K.box(0.2, 0.09, 0.18, M.gloss('#ffe07a'), [0.05, 0.25, 0.02], { p: pl, r: 0.03, ry: 0.4 }); K.lathe([[0.01, 0], [0.34, 0], [0.36, 0.015], [0.01, 0.03]], M.gloss('#9a4c12', { transparent: true, opacity: 0.82 }), [0.03, 0.2, 0.03], { p: pl });
      for (var i = 0; i < 3; i++) K.ball(0.09, M.gloss(i === 1 ? '#3a4a8f' : '#d5302f'), [-0.35 + i * 0.1, 0.25, 0.3 - i * 0.12], { p: pl });
      var h = ease(K, S, function () { return S.step >= 1 && S.step < 4 && S.v ? S.k : 0; }), pr = prog(K, S, [0, 0, 0.05, 0.35, 1], function () { return S.step >= 2 ? 0.06 : 0; }), op = ease(K, S, function () { return S.step === 0 || S.step === 4 ? 1 : 0; }, 2.6), flip = ease(K, S, function () { return S.step === 2 || S.step === 3 ? 1 : 0; }, 1.7), sv = ease(K, S, function () { return S.step === 4 && S.v ? 1 : 0; }, 3), fill = 0; op.v = 1;
      K.on(function () {
        heat(e1, h.v); heat(e2, h.v); body.rotation.z = PI * flip.v; hin.rotation.x = -1.5 * op.v; var k = pr.p * S.v / 4; wt(k * 0.95);
        fill = S.step === 0 ? Math.min(1, S.f * 2.2) : S.step === 1 ? 1 : 0; batter.visible = S.step < 2; batter.scale.set(0.15 + 0.85 * fill, 1, 0.15 + 0.85 * fill); wf.visible = S.step >= 2 && !(S.step === 4 && sv.v > 0.5); wf.scale.y = 0.55 + 0.5 * (S.v ? pr.p : 0);
        l1.set(S.on && S.v > 0 && S.step < 4); l2.set(S.step >= 4 && S.v > 0); pl.visible = sv.v > 0.02; pl.scale.setScalar(Math.max(0.001, sv.v));
      });
      K.particles(24, '#f2dca4', 0.16, function (i, v, S) { if (S.step !== 0 || S.f > 0.5) return false; var u = H.frac(S.t * 1.2 + i / 24); v.set(0.01 * Math.sin(i), 2.3 - u * 1.2, 0.05); }, { tex: 'drop', o: 1 });
      plug(K, S, -1.3, 2.7, [[-1.6, 1.7, -1.75], [-1.7, 0.4, -1.55], [-1.5, 0.06, -1.1], [-1.35, 0.3, -0.4], [-1.24, 1.0, -0.08], [-1.2, 1.05, 0]]);
      var bz = function () { return S.v > 0 && S.step > 0 && S.step < 4; }; [1, -1].forEach(function (s) { var p = [[-1.2, 1.05, 0], [-0.95, 1.05 + s * 0.12, 0]]; for (var i = 0; i <= 16; i++) { var a = PI + i / 16 * 5.8; p.push([Math.cos(a) * 0.62, 1.05 + s * 0.18, Math.sin(a) * 0.62]); } cur(K, S, p, { n: 18, when: bz }); });
      K.particles(50, '#ffffff', 0.34, function (i, v, S) { var k = S.step === 2 || S.step === 3 ? h.v * (0.3 + 0.7 * S.v / 4) * (S.v > 0) : 0; if (i > 50 * k) return false; var u = H.frac(S.t * 0.7 + H.rnd(i)), a = H.rnd(i + 1) * 6.28, r = 1.0 + 0.35 * Math.min(1, u * 2); v.set(Math.cos(a) * r, 1.05 + u * u * 1.1, Math.sin(a) * r); }, { o: 0.45 });
      K.steam([0.7, 0.35, 1.75], function () { return sv.v; }, { h: 1.0, r: 0.3, n: 24, o: 0.4 });
      K.label('发热圈|Ring element', [0.6, 1.23, 0.2], { xray: true }); K.label('格子铁板|Grid plate', [-0.6, 1.0, 0.65], { from: 0, to: 0 }); K.label('翻转轴|Pivot', [1.2, 1.05, 0], { from: 2, to: 2 }); K.label('松饼|Waffle', [-0.6, 1.0, 0.65], { xray: true, from: 3, to: 3 }); K.label('金黄松饼|Golden waffle', [0.75, 0.5, 1.9], { from: 4 });
    }
  });

  /* ================= 20. cooker hood ================= */
  H.item({
    id: 'cooker-hood', room: 'kitchen', e: '🌬️', n: '抽油烟机|Cooker hood',
    what: '装在炉灶上方，把油烟、热气和味道吸走并排到屋外的机器。|A machine above the stove that sucks up greasy smoke, heat and smells and sends them outside.',
    how: '马达带动像水车一样的离心风轮，把空气往边上甩，中间的气压变低，炉上的油烟就被吸上来。油烟先穿过金属滤网，转弯时较重的油滴撞在网上，流进油杯；剩下的热气沿着烟管排到屋外。|A motor spins a drum-shaped fan that flings air outwards, leaving low pressure in the middle, so smoke from the stove is sucked up. It first passes a metal filter, where the heavy oil drops hit the mesh as the air turns and run into a cup. The remaining hot air leaves through a duct to the outside.',
    nums: [['马达功率|Motor power', '约 100–250 W|about 100–250 W'], ['抽风量|Air moved', '约 400–1200 m³/小时|about 400–1200 m³/h'], ['离炉面高度|Height above stove', '约 65–75 cm|about 65–75 cm'], ['声音|Noise', '约 45–70 分贝|about 45–70 dB']],
    year: 1933, place: ['美国达拉斯|Dallas, USA', 32.78, -96.80],
    hist: '1930 年代，美国达拉斯等地开始生产家用的炉灶抽风罩，是早期的家用油烟机之一。后来在煎炒多的亚洲厨房特别普及。|In the 1930s, makers in Dallas, USA and elsewhere began producing ventilating hoods for home stoves, among the early home cooker hoods. They later became very common in Asian kitchens with lots of stir-frying.',
    facts: ['煮食前先开、煮完再开 5–10 分钟，抽得最干净。|Switch it on before you cook and leave it on 5–10 minutes after for the cleanest air.', '滤网每 2–4 周洗一次，油塞住了就吸不动。|Wash the filter every 2–4 weeks: a greasy mesh cannot pull air.'],
    safety: '滤网积油太多会着火，要常清洗；不要在抽油烟机下点火烧锅（火焰冲高）。油锅起火时关火盖锅盖，绝不泼水。|A greasy filter can catch fire, so clean it often and never flambé under the hood. If oil catches fire, turn off the heat and cover the pan. Never throw water on it.',
    quiz: [
      ['油烟为什么会被吸上去？|Why is the smoke pulled up?', ['罩子里有磁铁|There is a magnet in the hood', '风轮让里面气压变低|The fan lowers the pressure inside', '油烟会认路|Smoke knows the way'], 1, '空气从气压高的地方流向低的地方。|Air flows from high to low pressure.'],
      ['滤网留住什么？|What does the filter catch?', ['油滴|Oil drops', '光|Light', '声音|Sound'], 0, '较重的油滴撞在网上流下来。|Heavy oil drops hit the mesh and run down.'],
      ['油锅起火怎么办？|What if oil catches fire?', ['泼水|Throw water', '用扇子扇|Fan it', '关火盖锅盖|Heat off, lid on'], 2, '盖住就没有氧气；水会让油火爆开。|A lid cuts off the air. Water makes burning oil explode.']
    ],
    wiki: ['Kitchen hood', '抽油烟机'], media: 'kitchen hood range',
    ctrl: { n: '风速|Fan speed', min: 0, max: 3, step: 1, val: 3, names: ['关|Off', '1 低|1 Low', '2 中|2 Medium', '3 高|3 High'] },
    out: function (v) { return [['抽风量|Air moved', [0, 350, 600, 900][v] + ' m³/h'], ['吸走的油烟|Smoke caught', ['0%', '约 50%|about 50%', '约 75%|about 75%', '约 90%|about 90%'][v]], ['厨房空气|Kitchen air', ['满屋油烟|smoky', '有点味道|a bit smelly', '还好|fairly clear', '清新|fresh'][v]]]; },
    chain: ['电能|Electricity', '马达转动|Motor spins', '吸力|Suction', '过滤|Filtering', '清新空气|Clean air'], powerAt: 1,
    view: { cam: [2.2, 2.3, 7.8], at: [0, 1.95, -0.6] },
    steps: [
      { c: '热锅炒菜，油烟往上冒，四处飘散。抽油烟机还没开。|Stir-frying sends greasy smoke up and all around. The hood is still off.', chain: 0, cam: [1.8, 2.2, 8.0], at: [0, 1.95, -0.6] },
      { c: '按下开关，电流从插座进到马达，风轮转起来。|Press the switch. Current runs from the socket to the motor and the fan starts to spin.', chain: 1, xray: true, cam: [1.9, 3.1, 4.9], at: [0, 2.65, -0.8] },
      { c: '风轮把空气甩向四周再往上推，中间气压变低，油烟被吸进来。|The fan flings air outwards and up. Low pressure in the middle sucks the smoke in.', chain: 2, xray: true, cam: [1.5, 1.8, 6.4], at: [0, 2.2, -0.8] },
      { c: '穿过滤网时，油滴撞在金属上，流进油杯。|At the filter, oil drops hit the metal and trickle into the cup.', chain: 3, xray: true, cam: [1.0, 1.0, 4.4], at: [0, 2.0, -0.7] },
      { c: '热气从烟管排到屋外，厨房清新明亮。|Hot air leaves through the duct, and the kitchen stays fresh and bright.', chain: 4 }
    ],
    sound: 'fan',
    build: function (K, S) {
      var M = K.m; K.room('counter', { wall: WALL, tile: '#7f9bab', top: '#5b5f66' });
      var st = M.steel(), hz = -1.05;
      /* canopy: four sloped steel sides */
      var y0 = 2.05, y1 = 2.2, y2 = 2.72;
      K.box(2.7, 0.05, 1.75, st, [0, y1, hz + 0.02], { r: 0, shell: true }).visible = false;
      [[0, 0.88, 2.76, 0.05], [0, -0.86, 2.76, 0.05]].forEach(function (b) { K.box(b[2], 0.2, b[3], st, [b[0], y1 - 0.05, hz + b[1]], { r: 0.012, shell: true }); }); [-1.36, 1.36].forEach(function (x) { K.box(0.05, 0.2, 1.78, st, [x, y1 - 0.05, hz], { r: 0.012, shell: true }); });
      var can = K.mesh(new T.CylinderGeometry(0.62, 1.92, y2 - y1 - 0.02, 4, 1, true), st.clone(), [0, (y2 + y1) / 2 + 0.01, hz], { ry: PI / 4 }); can.material.side = T.DoubleSide; can.material.flatShading = true; var cg = can.geometry; cg.rotateY(PI / 4); can.rotation.y = 0; can.scale.z = 0.655; K.shell(can);
      K.box(0.9, 1.5, 0.62, st, [0, 3.42, hz], { r: 0.02, shell: true });
      /* buttons and lamps */
      for (var i = 0; i < 4; i++) K.cyl(0.035, 0.035, 0.03, i ? M.black() : M.gloss('#d8452f'), [0.5 + i * 0.13, y1 - 0.05, hz + 0.915], { rx: PI / 2 }); var led = K.led([1.05, y1 - 0.05, hz + 0.91], '#38b6ff', 0.03);
      var lm = M.glow('#fff2c9', 0), beams = [-0.95, 0.95].map(function (x) { K.cyl(0.13, 0.13, 0.03, lm, [x, y0 + 0.07, hz + 0.55]); var b = K.beam([x, y0 + 0.05, hz + 0.55], [x * 0.7, 0.35, hz + 0.65], 0.75, '#fff1c0'); b.material.opacity = 0; return b; });
      /* filters, slightly tilted, and oil cup */
      [-0.62, 0.62].forEach(function (x) { var f = K.group([x, y0 + 0.13, hz - 0.05], { rx: 0.1 }); K.box(1.18, 0.03, 0.05, M.chrome(), [0, 0, 0.62], { p: f, r: 0 }); K.box(1.18, 0.03, 0.05, M.chrome(), [0, 0, -0.62], { p: f, r: 0 }); for (var i = 0; i < 13; i++) K.box(0.045, 0.045, 1.24, M.metal('#c3c8cf'), [-0.55 + i * 0.092, 0, 0], { p: f, rz: i % 2 ? 0.6 : -0.6, r: 0 }); });
      K.lathe([[0.01, 0], [0.12, 0], [0.15, 0.18]], M.glass('#ffe3a0', 0.5), [0, y0 - 0.16, hz + 0.62]); var oil = K.cyl(0.115, 0.115, 0.1, M.gloss('#d99a1e'), [0, y0 - 0.1, hz + 0.62]);
      /* centrifugal fan: squirrel cage around y */
      var fy = 3.02, wheel = K.group([0, fy, hz]); for (i = 0; i < 22; i++) { var a = i / 22 * PI * 2; K.box(0.085, 0.36, 0.014, M.metal('#dfe4ea'), [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], { p: wheel, ry: -a + 0.7, r: 0 }); } K.torus(0.32, 0.018, M.metal('#9aa0a9'), [0, -0.18, 0], { p: wheel, rx: PI / 2 }); K.cyl(0.33, 0.33, 0.02, M.metal('#9aa0a9'), [0, 0.18, 0], { p: wheel });
      var mot = K.motor([0, fy + 0.02, hz], { r: 0.17, len: 0.3, axis: 'y' }); K.cyl(0.24, 0.24, 1.0, M.metal('#cfd4da'), [0, 3.85, hz], { open: true, shell: true });
      /* two-burner glass hob, wok and vegetables */
      K.box(2.7, 0.08, 1.7, M.gloss('#17191d'), [0, 0.05, hz + 0.75], { r: 0.03 }); [-0.75, 0.75].forEach(function (x) { K.torus(0.42, 0.012, M.matte('#b04a34'), [x, 0.095, hz + 0.75], { rx: PI / 2, cast: false }); }); var hot = K.glow([0, 0.14, hz + 0.75], '#ff5a1a', 1.6); hot.material.opacity = 0.35;
      var wok = K.group([0, 0.1, hz + 0.8]), wm = M.metal('#30343a', { roughness: 0.45 }); K.lathe([[0.01, 0.02], [0.35, 0.04], [0.65, 0.2], [0.88, 0.5], [0.9, 0.5], [0.66, 0.16], [0.36, 0], [0.01, 0]], wm, null, { p: wok }); var wh = K.group(null, { p: wok }); wh.rotation.y = -0.75; K.tube([[0.86, 0.46, 0], [1.1, 0.56, 0], [1.6, 0.68, 0]], 0.06, M.wood('#9a6237'), { p: wh, sides: 14 });
      var food = [], cols = ['#4ea63f', '#ef7b25', '#d8372b', '#f1d9a0', '#7cbf4e']; for (i = 0; i < 26; i++) { a = i * 2.4; var r = 0.095 * Math.sqrt(i + 0.5), g = K.group([Math.cos(a) * r, 0.17 + r * 0.25, Math.sin(a) * r], { p: wok }); K.box(0.2, 0.05, 0.11, M.gloss(cols[i % 5]), null, { p: g, r: 0.02, ry: i, rx: i * 0.7 }); food.push(g); }
      var ang = 0, k = ease(K, S, function () { return S.step >= 1 ? S.k * S.v / 3 : 0; }, 1.8);
      K.on(function () {
        ang += S.dt * 20 * k.v; wheel.rotation.y = ang; mot.run(ang, k.v); led.set(S.on && S.v > 0); lm.emissiveIntensity = S.on ? 1.5 : 0.02; beams.forEach(function (b) { b.material.opacity = S.on ? 0.13 : 0; });
        oil.scale.y = 0.2 + 0.8 * H.clamp((S.step >= 3 ? 0.6 : 0.1) + 0.0 * k.v); oil.position.y = y0 - 0.155 + 0.05 * oil.scale.y; hot.material.opacity = 0.3 + 0.08 * Math.sin(S.t * 6);
        for (var i = 0; i < food.length; i++) food[i].position.y = 0.17 + 0.03 * (i % 3) + 0.12 * Math.max(0, Math.sin(S.t * 3 + i * 0.5)) * (i % 2);
      });
      /* smoke: caught share goes into the filters, the rest drifts into the room */
      var ph = 0; K.on(function () { ph += S.dt * (0.22 + 0.16 * k.v); });
      var smoke = K.particles(170, '#f4f1ea', 0.42, function (i, v, S) {
        var u = H.frac(ph * (0.8 + 0.4 * H.rnd(i)) + H.rnd(i + 1)), a = H.rnd(i + 2) * 6.28, r = 0.45 * Math.sqrt(H.rnd(i + 3)), x = Math.cos(a) * r, z = hz + 0.8 + Math.sin(a) * r, caught = H.rnd(i + 5) < k.v * 0.93;
        if (caught) { if (u < 0.8) { var c = u / 0.8; v.set(x * (1 + 0.6 * c), 0.45 + c * 1.7, z + (hz - z) * c * 0.7); } else { c = (u - 0.8) / 0.2; if (!S.xray) return false; v.set(x * 1.6 * (1 - c * 0.85), 2.15 + c * 0.75, hz + (z - hz) * 0.3 * (1 - c)); } }
        else { var w = u * u * 2.4, d = H.rnd(i + 6) * 6.28; v.set(x + Math.cos(d) * w, 0.45 + Math.min(1.55, u * 2.6) + 0.25 * Math.sin(u * 5 + i), z + Math.abs(Math.sin(d)) * w * 0.8 + u * 0.5); }
      }, { o: 0.42 }); smoke.renderOrder = 4;
      /* oil drops on the filter, clean air up the duct */
      K.particles(26, '#e2a11c', 0.1, function (i, v, S) { if (k.v < 0.05 || i > 26 * k.v || S.step < 2) return false; var u = H.frac(S.t * 0.4 + H.rnd(i)), x = -1.1 + 2.2 * H.rnd(i + 1), z = hz - 0.55 + H.rnd(i + 2) * 0.6; v.set(x * (1 - u * 0.95), y0 + 0.08 - 0.02 * Math.sin(i), z + (hz + 0.6 - z) * u); }, { tex: 'drop', o: 1 });
      [0, 1.57, 3.14, 4.71].forEach(function (t) { var c = Math.cos(t), s = Math.sin(t); K.flow([[0.12 * c, 2.3, hz + 0.12 * s], [0.12 * c, 2.95, hz + 0.12 * s], [0.38 * c, 3.05, hz + 0.27 * s], [0.38 * c, 3.3, hz + 0.27 * s], [0.14 * c, 3.5, hz + 0.14 * s], [0.14 * c, 4.4, hz + 0.14 * s]], { sharp: false, n: 14, color: '#39a7ff', size: 0.17, speed: 1.8, when: function () { return S.xray && S.step >= 1 && k.v > 0.05; } }); });
      K.wind([0, 1.0, hz + 0.7], [0, 1, -0.25], function () { return S.step >= 2 ? k.v : 0; }, { n: 26, spread: 0.9, len: 1.1, fan: -0.1 });
      plug(K, S, -1.25, 3.45, [[-1.25, 2.95, -1.82], [-0.9, 2.95, -1.82], [-0.5, 3.0, -1.75], [-0.4, 3.02, -1.4]]);
      cur(K, S, [[-0.4, 3.02, -1.38], [-0.17, 3.02, hz], [0, 3.1, hz]], { n: 5 });
      K.label('离心风轮|Fan wheel', [0.35, 3.1, hz + 0.2], { xray: true }); K.label('马达|Motor', [-0.1, 2.92, hz + 0.2], { xray: true, to: 1 }); K.label('滤网|Filter', [0.8, 2.12, hz + 0.6], { from: 2 }); K.label('油杯|Oil cup', [0, 1.9, hz + 0.65], { from: 3, to: 3 }); K.label('烟管|Duct', [0.25, 3.7, hz + 0.3], { xray: true, from: 2 }); K.label('油烟|Greasy smoke', [-0.7, 1.4, -0.2], { to: 0 });
    }
  });
/*NEXT*/
})();
