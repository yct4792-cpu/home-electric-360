/* Set A: fans, air and light (20). The ceiling fan below is the worked example. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360;

  H.item({
    id: 'ceiling-fan', room: 'air', e: '🌀', n: '吊扇|Ceiling fan',
    what: '挂在天花板上的风扇，用马达转动大叶片，让整个房间的空气流动起来。|A fan hung from the ceiling. A motor turns wide blades and keeps the air of the whole room moving.',
    how: '市电进入马达的线圈，线圈产生会旋转的磁场，磁场拖着转子转，转子带动叶片。叶片是斜的，每转一圈就把空气往下推。风吹过皮肤带走热和汗，所以人觉得凉——房间温度其实没有下降。|Mains current goes into the motor coils. The coils make a rotating magnetic field, the field drags the rotor round, and the rotor turns the blades. The blades are tilted, so they push air down. Moving air carries heat and sweat off your skin, so you feel cool, although the room is not actually colder.',
    nums: [['功率|Power', '50–75 W'], ['最高转速|Top speed', '约 300 转/分|about 300 rpm'], ['扇叶直径|Blade span', '1.2–1.5 m'], ['直流省电款|DC motor models', '约 30 W|about 30 W']],
    year: 1882, place: ['美国新奥尔良|New Orleans, USA', 29.95, -90.07],
    hist: '菲利普·迪尔（Philip Diehl）把缝纫机马达装到天花板上，做出早期的电吊扇。|Philip Diehl mounted a sewing-machine motor on the ceiling to make one of the first electric ceiling fans.',
    facts: ['在热带，开吊扇可以让人感觉凉 2–4°C。|In the tropics a ceiling fan can make you feel 2–4°C cooler.', '房间没人时开风扇只是浪费电，因为风扇凉的是人，不是空气。|A fan in an empty room wastes power: it cools people, not the air.'],
    safety: '清洁或修理前先关掉墙上的开关；不要把东西抛向转动的扇叶。吊钩松动会很危险。|Switch off at the wall before cleaning or repair, and never throw things at moving blades. A loose hook is dangerous.',
    quiz: [
      ['什么让扇叶转动？|What makes the blades turn?', ['马达里的磁场|The magnetic field in the motor', '热空气|Hot air', '电池里的水|Water in a battery'], 0, '线圈的旋转磁场带动转子。|The rotating field from the coils drives the rotor.'],
      ['为什么吹风扇觉得凉？|Why do you feel cool under a fan?', ['风扇制造冷气|It makes cold air', '流动的空气带走皮肤的热|Moving air takes heat from your skin', '扇叶是冰的|The blades are icy'], 1, '汗蒸发得更快，带走热量。|Sweat evaporates faster and takes heat away.'],
      ['扇叶为什么是斜的？|Why are the blades tilted?', ['好看|For looks', '省材料|To save material', '把空气往下推|To push air downwards'], 2, '斜面切过空气时把它推向下方。|A tilted surface pushes air down as it moves.']
    ],
    wiki: ['Ceiling fan', '吊扇'], media: 'ceiling fan',
    ctrl: { n: '风速档位|Speed setting', min: 0, max: 5, step: 1, val: 3, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { return [['转速|Speed', Math.round(v * 60) + ' 转/分|' + Math.round(v * 60) + ' rpm'], ['功率|Power', [0, 15, 25, 38, 52, 70][v] + ' W'], ['风|Breeze', ['无|none', '很轻|very light', '轻|light', '舒服|comfy', '大|strong', '最大|maximum'][v]]]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '转动|Rotation', '风|Wind'],
    view: { cam: [4.6, 2.6, 7.4], at: [0, 2.4, 0] },
    steps: [
      { c: '电从墙上的插座和开关出发，沿着电线走到天花板的吊扇。黄色小点代表电流。|Electricity leaves the wall socket and switch and runs up the wire to the fan. The yellow dots stand for current.', chain: 0, cam: [1.4, 2.6, 9], at: [-0.5, 2.3, -0.8] },
      { c: '打开开关后，电流进入马达的铜线圈，线圈变成电磁铁。|With the switch on, current enters the copper coils and turns them into electromagnets.', chain: 1, xray: true, cam: [1.7, 4.2, 2.6], at: [0, 3.15, 0] },
      { c: '线圈轮流通电，磁场绕圈旋转（粉红箭头），拖着中间的转子一起转。|The coils fire in turn, so the magnetic field circles round (pink arrow) and drags the rotor with it.', chain: 1, xray: true, cam: [0.6, 5.2, 2.2], at: [0, 3.1, 0] },
      { c: '转子带动连着的扇叶旋转，转速由调速器控制。|The rotor turns the blades fixed to it. The regulator sets how fast.', chain: 2, cam: [4.6, 4.4, 6.4], at: [0, 2.8, 0] },
      { c: '斜的扇叶把空气往下推，风吹过人身上带走热量，感觉凉快。|The tilted blades push air downwards. The breeze takes heat off your skin and you feel cool.', chain: 3 }
    ],
    sound: 'fan',
    build: function (K, S) {
      var M = K.m;
      K.room('room', { paint: '#e7efe9' });
      /* ceiling beam and hanger */
      K.box(3.4, 0.16, 1.2, M.matte('#fbfaf7'), [0, 4.34, -0.2], { cast: false });
      K.cyl(0.2, 0.28, 0.18, M.white(), [0, 4.17, 0]);
      K.cyl(0.055, 0.055, 0.8, M.chrome(), [0, 3.74, 0]);
      /* motor: fixed housing with coils inside, turning rotor */
      var head = K.group([0, 3.15, 0]);
      K.lathe([[0.02, -0.28], [0.42, -0.26], [0.62, -0.12], [0.66, 0.06], [0.5, 0.22], [0.14, 0.28], [0.09, 0.4]], M.white(), null, { p: head, shell: true });
      K.torus(0.66, 0.025, M.brass(), [0, 0.0, 0], { p: head, rx: Math.PI / 2, shell: true });
      var motor = K.motor([0, 0.0, 0], { p: head, r: 0.46, len: 0.34, axis: 'y', bare: true });
      var rotorHub = K.group([0, -0.14, 0], { p: head });
      K.cyl(0.34, 0.3, 0.06, M.brass(), null, { p: rotorHub });
      K.ball(0.2, M.gloss('#d9a441'), [0, -0.12, 0], { p: rotorHub, s: [1, 0.6, 1] });
      var woodm = M.wood('#a8703f');
      for (var i = 0; i < 4; i++) {
        var arm = K.group(null, { p: rotorHub });
        arm.rotation.y = (i / 4) * Math.PI * 2;
        K.box(0.5, 0.025, 0.14, M.brass(), [0.52, 0, 0], { p: arm });
        var bl = K.group([1.6, 0, 0], { p: arm });
        bl.rotation.x = 0.2;
        K.extrude([[-0.9, -0.17], [0.75, -0.3], [0.95, -0.22], [1.0, 0], [0.95, 0.22], [0.75, 0.3], [-0.9, 0.17]], 0.035, woodm, null, { p: bl, rx: Math.PI / 2 });
      }
      /* regulator on the wall and the live wire up to the fan */
      var reg = K.group([-1.55, 1.55, -2.93]);
      K.box(0.55, 0.75, 0.09, M.white(), null, { p: reg });
      var knob = K.group([0, -0.05, 0.08], { p: reg });
      K.cyl(0.16, 0.18, 0.1, M.plastic('#3a4252'), null, { p: knob, rx: Math.PI / 2 });
      K.box(0.03, 0.12, 0.02, M.white(), [0, 0.08, 0.06], { p: knob });
      K.mains([-1.55, 0.45, -2.94], [[-1.55, 0.8, -2.8], [-1.55, 1.2, -2.84], [-1.55, 1.95, -2.86], [-1.55, 4.0, -2.86], [-1.2, 4.22, -2.2], [-0.4, 4.23, -0.4], [0, 4.14, 0], [0, 3.4, 0]]);
      /* a person on a chair to feel the breeze */
      var skin = M.matte('#e7b58c'), kid = K.group([1.25, 0, 0.35]);
      K.box(0.55, 0.07, 0.55, M.wood('#b98b56'), [0, 0.5, 0], { p: kid });
      [-0.22, 0.22].forEach(function (x) { [-0.22, 0.22].forEach(function (z) { K.cyl(0.035, 0.03, 0.5, M.wood('#8c653c'), [x, 0.25, z], { p: kid }); }); });
      K.cyl(0.17, 0.22, 0.55, M.fabric('#d9604c'), [0, 0.84, 0], { p: kid });
      K.ball(0.19, skin, [0, 1.32, 0], { p: kid });
      K.dome(0.2, M.matte('#2c2320'), [0, 1.35, -0.015], { p: kid, rx: -0.25 });
      [-0.11, 0.11].forEach(function (x) { K.rod([x, 0.6, 0.05], [x, 0.58, 0.42], 0.07, M.fabric('#3f5f96'), { p: kid }); K.rod([x, 0.58, 0.42], [x, 0.08, 0.44], 0.06, skin, { p: kid }); });
      /* air pushed down */
      for (var w = 0; w < 4; w++) {
        var a = (w / 4) * Math.PI * 2 + 0.7;
        K.wind([Math.cos(a) * 1.25, 2.9, Math.sin(a) * 1.25], [Math.cos(a) * 0.12, -1, Math.sin(a) * 0.12], function () { return S.k * S.v / 4; }, { n: 16, spread: 0.45, len: 2.6 });
      }
      var ang = 0;
      K.on(function () {
        var sp = S.k * S.v * 2.2;
        ang -= S.dt * sp;
        rotorHub.rotation.y = ang;
        knob.rotation.z = -S.v * 0.8;
        motor.run(ang * 3, S.k * (S.v > 0 ? 1 : 0));
      });
      K.label('马达|Motor', [0.5, 3.4, 0.4]);
      K.label('扇叶|Blade', [-1.9, 3.1, 0.2], { from: 3 });
      K.label('调速开关|Regulator', [-1.55, 2.05, -2.85], { to: 0 });
      K.label('铜线圈|Copper coils', [0.34, 3.15, 0.34], { xray: true });
    }
  });

  /* ---------- shared small helpers for set A ---------- */
  /* wall socket + cable; the current also shows in step 0 (power arriving), and stops when the slider is at "off" */
  function mains(K, S, at, path, alive) {
    return K.mains(at, path, { when: function () { return S.step === 0 || !alive || alive(S); } });
  }
  /* current inside the appliance, only drawn in X-ray so it never floats over the casing */
  function inner(K, S, pts, o) {
    o = o || {};
    var al = o.alive || function (s) { return s.v > 0; };
    return K.flow(pts, { p: o.p, color: o.color, size: o.size || 0.13, n: o.n, speed: o.speed, sharp: o.sharp, when: function () { return S.on && S.xray && al(S); } });
  }
  /* a toy pinwheel: spin the returned group with .rotation.z */
  function pinwheel(K, pos, ry, scale) {
    var M = K.m, g = K.group(pos, { ry: ry || 0 });
    g.scale.setScalar(scale || 1);
    K.cyl(0.3, 0.34, 0.07, M.wood('#b98b56'), [0, 0.035, -0.06], { p: g });
    K.rod([0, 0.05, -0.06], [0, 1.5, -0.06], 0.028, M.wood('#d9b98a'), { p: g });
    var s = K.group([0, 1.5, 0.05], { p: g }), cols = ['#e8483f', '#f6b532', '#36a86b', '#3b7fe0'];
    cols.forEach(function (c, i) {
      var l = K.group(null, { p: s, rz: i * Math.PI / 2 });
      K.extrude([[0, 0], [0.5, 0], [0.42, 0.24], [0.2, 0.26]], 0.02, M.gloss(c), null, { p: l, bevel: 0, ry: -0.25 });
    });
    K.ball(0.06, M.white(), [0, 0, 0.03], { p: s });
    return s;
  }
  /* cloth ribbons hanging from a bar, lifted along +z of the group by the wind. returns set(k) */
  function ribbons(K, S, pos, ry, h) {
    var M = K.m, g = K.group(pos, { ry: ry || 0 }), rows = [], cols = ['#ef5b6b', '#f7b733', '#3fb27f', '#4a8fe7'];
    K.rod([-0.62, 0, 0], [-0.62, h, 0], 0.025, M.wood('#c9a06c'), { p: g });
    K.rod([0.62, 0, 0], [0.62, h, 0], 0.025, M.wood('#c9a06c'), { p: g });
    K.rod([-0.68, h, 0], [0.68, h, 0], 0.03, M.wood('#c9a06c'), { p: g });
    [-0.62, 0.62].forEach(function (x) { K.box(0.12, 0.05, 0.6, M.wood('#a97c4a'), [x, 0.025, 0], { p: g }); });
    cols.forEach(function (c, i) {
      var par = K.group([-0.42 + i * 0.28, h, 0], { p: g }), segs = [];
      for (var j = 0; j < 6; j++) {
        K.box(0.15, 0.2, 0.014, M.matte(c), [0, -0.1, 0], { p: par, r: 0 });
        segs.push(par);
        par = K.group([0, -0.19, 0], { p: par });
      }
      rows.push(segs);
    });
    return function (k) {
      rows.forEach(function (r, i) { r.forEach(function (s, j) { s.rotation.x = j ? Math.sin(S.t * 9 - j * 1.1 + i * 1.7) * 0.32 * k : -k * 1.0 + Math.sin(S.t * 5 + i) * 0.08 * k; }); });
    };
  }
  /* a lamp's real light on the room */
  function pointLight(K, pos, color, dist) {
    var l = new T.PointLight(color, 0, dist || 9, 1.6);
    l.position.set(pos[0], pos[1], pos[2]); K.root.add(l);
    return l;
  }
  /* a sitting / lying cat, nose towards +x */
  function cat(K, pos, ry, c, scale, walking) {
    var M = K.m, g = K.group(pos, { ry: ry || 0 }), f = M.matte(c || '#e39a4f'), w = M.matte('#fbf3e6'), k = M.black();
    g.scale.setScalar(scale || 1);
    K.ball(0.3, f, [0, 0.27, 0], { p: g, s: [1.55, 0.88, 0.9] });
    K.ball(0.22, f, [0.52, 0.5, 0], { p: g, s: [0.95, 0.9, 1] });
    K.ball(0.09, w, [0.7, 0.44, 0], { p: g, s: [0.9, 0.7, 1.1] });
    K.ball(0.025, M.matte('#e07a7a'), [0.785, 0.47, 0], { p: g });
    [-1, 1].forEach(function (s) {
      K.cyl(0.004, 0.075, 0.16, f, [0.5, 0.72, s * 0.12], { p: g, seg: 12, rx: s * 0.15 });
      K.ball(0.028, k, [0.705, 0.55, s * 0.085], { p: g });
      if (!walking) K.ball(0.09, w, [0.44, 0.07, s * 0.13], { p: g, s: [1.6, 0.7, 0.8] });
    });
    K.tube(walking ? [[-0.4, 0.32, 0], [-0.62, 0.45, 0], [-0.72, 0.72, 0], [-0.62, 0.95, 0]] : [[-0.42, 0.2, 0], [-0.62, 0.1, 0.15], [-0.5, 0.07, 0.4], [-0.2, 0.07, 0.46]], 0.05, f, { p: g });
    return g;
  }
  /* round buttons on a panel facing +z */
  function buttons(K, p, pos, n, gap, r, mat) {
    for (var i = 0; i < n; i++) K.cyl(r, r, 0.03, mat, [pos[0] + (i - (n - 1) / 2) * gap, pos[1], pos[2]], { p: p, rx: Math.PI / 2, seg: 20 });
  }

  H.item({
    id: 'stand-fan', room: 'air', e: '🌬️', n: '落地扇|Stand fan',
    what: '站在地上的风扇，可以调高低、左右摇头，把风直接吹向你。|A fan that stands on the floor. You can change its height and let its head swing from side to side.',
    how: '电流沿着支柱里的电线上到扇头，进入马达的铜线圈。线圈产生旋转的磁场，带动转子和扇叶。斜的扇叶把后面的空气吸进来、往前推。马达后面还有一组小齿轮，把快速转动变成慢慢的左右摇头。|Current climbs the wire inside the pole to the copper coils of the motor. The coils make a rotating magnetic field that turns the rotor and the blades. The tilted blades pull air in from behind and push it forward. Small gears behind the motor turn the fast spin into a slow side-to-side swing.',
    nums: [['功率|Power', '40–60 W'], ['最高转速|Top speed', '约 1200–1400 转/分|about 1200–1400 rpm'], ['扇叶直径|Blade size', '约 40 cm (16″)|about 40 cm (16″)'], ['摇头角度|Swing', '约 80°|about 80°']],
    year: 1882, place: ['美国纽约|New York, USA', 40.71, -74.01],
    hist: '年轻工程师惠勒（Schuyler Wheeler）把两片扇叶装在小马达上，做出早期的电风扇。后来的风扇才加上护网、高支柱和摇头功能。|Engineer Schuyler Wheeler put two blades on a small motor and made one of the early electric fans. Safety guards, tall poles and swinging heads came later.',
    facts: ['晚上把风扇放在窗边向外吹，可以把屋里的热空气赶出去。|At night a fan by the window blowing outwards can push hot indoor air out.', '扇叶积了灰尘会变重、变慢，擦干净风就更大。|Dusty blades are heavier and slower. Clean them and the breeze gets stronger.'],
    safety: '手指、头发和玩具都不能伸进护网。底座要放平，不要让电线横在走道上绊倒人。|Keep fingers, hair and toys out of the guard. Stand it on a flat floor and do not let the cable cross a walkway.',
    quiz: [
      ['风扇后面的空气会怎样？|What happens to the air behind the fan?', ['变成冰|It turns to ice', '被吸进来再往前推|It is pulled in and pushed forward', '停住不动|It stays still'], 1, '扇叶从后面吸气，往前吹出去。|The blades draw air from behind and blow it out in front.'],
      ['扇头为什么能左右摇？|How does the head swing?', ['靠人推|Someone pushes it', '靠风|The wind does it', '靠马达后面的小齿轮|Small gears behind the motor'], 2, '齿轮把快转变成慢慢的摆动。|The gears turn fast spin into a slow swing.'],
      ['护网有什么用？|What is the guard for?', ['挡住手指，保护安全|To keep fingers out', '让风变冷|To cool the wind', '发电|To make electricity'], 0, '护网让空气通过，手指却碰不到扇叶。|Air passes through, but fingers cannot reach the blades.']
    ],
    wiki: ['Fan (machine)', '电风扇'], media: 'pedestal fan electric',
    ctrl: { n: '风速档位|Speed setting', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '1 弱|1 Low', '2 中|2 Medium', '3 强|3 High'] },
    out: function (v) { return [['转速|Speed', [0, 700, 1000, 1300][v] + ' 转/分|' + [0, 700, 1000, 1300][v] + ' rpm'], ['功率|Power', [0, 32, 42, 55][v] + ' W'], ['风车|Pinwheel', ['停|still', '慢慢转|slow', '转得快|fast', '飞快|very fast'][v]]]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '转动|Rotation', '风|Wind'],
    view: { cam: [-1.7, 2.7, 6.2], at: [0.1, 1.55, 0] },
    steps: [
      { c: '插上电，电流（黄色小点）从插座出发，沿着电线走到风扇底座。|Plugged in, the current (yellow dots) leaves the socket and runs along the cable to the base.', chain: 0, cam: [-0.6, 2.1, 6.6], at: [-0.35, 1.35, -0.4] },
      { c: '按下档位，电流穿过支柱，上到扇头里的马达，铜线圈轮流变成电磁铁。|Press a speed button and current climbs the pole to the motor. Its copper coils take turns being electromagnets.', chain: 1, xray: true, cam: [-3.1, 3.2, 2.6], at: [0, 2.25, -0.1] },
      { c: '旋转的磁场（粉红箭头）拖着转子转，轴带动扇叶。后面的小齿轮让扇头慢慢摇。|The rotating field (pink arrow) drags the rotor round and the shaft turns the blades. The little gears behind swing the head.', chain: 2, xray: true, cam: [-3.4, 2.9, -0.7], at: [-0.1, 2.3, -0.1] },
      { c: '斜的扇叶从后面吸进空气，往前推出去。|The tilted blades draw air in from behind and push it forward.', chain: 3, cam: [-3.4, 2.6, 4.6], at: [0.35, 1.9, 0.2] },
      { c: '风吹到纸风车，风车就转起来。风吹过皮肤，汗干得快，人就觉得凉。|The breeze spins the pinwheel. On your skin it dries sweat faster, so you feel cool.', chain: 3 }
    ],
    sound: 'fan',
    build: function (K, S) {
      var M = K.m, wt = M.white(), bl = M.gloss('#3f8fd8');
      K.room('room', { wall: -1.9, paint: '#e9efe6' });
      var A = K.group([-0.35, 0, -0.2], { ry: 0.6 });
      K.lathe([[0.02, 0], [0.8, 0], [0.82, 0.05], [0.76, 0.1], [0.3, 0.16], [0.13, 0.28], [0.1, 0.36]], wt, null, { p: A, shell: true });
      K.torus(0.8, 0.02, M.rubber(), [0, 0.02, 0], { p: A, rx: Math.PI / 2 });
      K.cyl(0.085, 0.085, 0.75, wt, [0, 0.65, 0], { p: A, shell: true });
      K.cyl(0.13, 0.11, 0.13, bl, [0, 1.03, 0], { p: A, shell: true });
      K.cyl(0.055, 0.055, 0.55, M.chrome(), [0, 1.3, 0], { p: A, shell: true });
      /* control box with buttons */
      K.box(0.42, 0.46, 0.3, wt, [0, 1.62, 0], { p: A, r: 0.09, shell: true });
      for (var i = 0; i < 4; i++) K.box(0.26, 0.06, 0.05, i ? bl : M.plastic('#e4574d'), [0, 1.76 - i * 0.09, 0.15], { p: A, shell: true });
      K.pcb(0.3, 0.2, [0, 1.62, 0], { p: A, rx: Math.PI / 2 });
      K.cyl(0.07, 0.08, 0.36, wt, [0, 1.98, 0], { p: A, shell: true });
      var hd = K.group([0, 2.38, 0], { p: A });
      /* motor housing: a rounded pot behind the guard */
      var pot = K.lathe([[0.02, -0.42], [0.2, -0.41], [0.31, -0.3], [0.35, -0.05], [0.36, 0.2], [0.3, 0.26], [0.02, 0.26]], wt, [0, 0, -0.32], { p: hd, rx: Math.PI / 2, shell: true });
      for (i = 0; i < 8; i++) { var a = i / 8 * 6.283; K.box(0.03, 0.03, 0.22, M.black(), [Math.cos(a) * 0.355, Math.sin(a) * 0.355, -0.3], { p: hd, r: 0, shell: true }); }
      K.cyl(0.04, 0.05, 0.16, bl, [0, 0.42, -0.42], { p: hd, shell: true });
      var motor = K.motor([0, 0, -0.26], { p: hd, r: 0.27, len: 0.3, bare: true });
      /* swing gears */
      var worm = K.coil([0, 0, -0.55], 0.045, 0.14, 4, 0.015, M.brass(), { axis: 'z', p: hd });
      var gr = K.gear(0.13, 14, 0.05, M.brass(), [0.17, 0, -0.55], { p: hd });
      gr.rotation.x = Math.PI / 2;
      var guard = M.metal('#e8ecf0');
      K.grille(0.9, [0, 0, 0.3], { p: hd, dome: 0.1, spokes: 30, mat: guard });
      K.grille(0.9, [0, 0, -0.02], { p: hd, dome: -0.06, spokes: 24, mat: guard });
      K.torus(0.905, 0.03, bl, [0, 0, 0.14], { p: hd });
      K.cyl(0.17, 0.17, 0.03, bl, [0, 0, 0.41], { p: hd, rx: Math.PI / 2 });
      var fan = K.blades(3, 0.1, 0.8, 0.62, 0.55, M.plastic('#62aee8'), [0, 0, 0.14], { p: hd });
      K.ball(0.13, bl, [0, 0, 0.02], { p: fan, s: [1, 1, 0.8] });
      mains(K, S, [-1.45, 0.75, -1.84], [[-1.45, 0.25, -1.6], [-1.3, 0.05, -1.3], [-0.95, 0.04, -0.95], [-0.72, 0.05, -0.75]], function (s) { return s.v > 0; });
      inner(K, S, [[-0.2, 0.05, -0.68], [0, 0.08, -0.1], [0, 0.35, 0], [0, 1.45, 0], [0, 1.95, 0]], { p: A });
      inner(K, S, [[0, -0.4, 0], [0, -0.2, -0.3], [0.19, 0, -0.26], [0, 0.2, -0.26], [-0.19, 0, -0.26], [0, -0.2, -0.26]], { p: hd, n: 8 });
      K.wind([0, 0, 0.45], [0, 0, 1], function () { return S.k * S.v / 3; }, { p: hd, n: 60, spread: 0.72, len: 2.9, fan: 0.25 });
      K.wind([0, 0, -1.5], [0, 0, 1], function () { return S.step >= 3 ? S.k * S.v / 4 : 0; }, { p: hd, n: 22, spread: 0.8, len: 1.3, fan: -0.2, color: '#7dbbe0' });
      var pin = pinwheel(K, [1.0, 0, 1.0], 0.75, 0.95);
      var ang = 0, sw = 0, pa = 0;
      K.on(function () {
        var sp = S.k * S.v;
        ang -= S.dt * sp * 6; fan.rotation.z = ang;
        motor.run(ang, S.k * (S.v > 0 ? 1 : 0));
        worm.rotation.z = ang; gr.rotation.z = ang / 14;
        if (S.step >= 2) sw += S.dt * sp * 0.35;
        hd.rotation.y = Math.sin(sw) * 0.28;
        pa -= S.dt * sp * 2.6; pin.rotation.z = pa;
      });
      K.label('马达|Motor', [-0.2, 2.75, -0.55], { xray: true });
      K.label('摇头齿轮|Swing gears', [-0.7, 2.15, -0.7], { from: 2, to: 2, xray: true });
      K.label('护网|Safety guard', [-1.0, 3.1, 0.6], { from: 3 });
      K.label('纸风车|Pinwheel', [1.0, 0.75, 1.0], { from: 3 });
    }
  });

  H.item({
    id: 'tower-fan', room: 'air', e: '🗼', n: '塔扇|Tower fan',
    what: '又高又瘦的风扇，里面不是大扇叶，而是一根长长的滚筒形风轮。|A tall, slim fan. Instead of big blades it has one long, drum-shaped wind wheel inside.',
    how: '底部的马达带动一根长滚筒，上面排满窄窄的小叶片，这叫“贯流风轮”。空气从机身后面被卷进滚筒，穿过中间，再从前面的长缝吹出来。所以风又高又薄，像一道风帘。整个机身还可以慢慢左右转。|A motor in the base turns a long drum lined with narrow blades, called a cross-flow wheel. Air is swept in from the back, crosses through the drum and leaves by the tall slot in front, so the breeze is tall and thin like a curtain. The whole body can also turn slowly from side to side.',
    nums: [['功率|Power', '35–60 W'], ['高度|Height', '约 80–120 cm|about 80–120 cm'], ['占地|Floor space', '约 30 × 30 cm|about 30 × 30 cm'], ['摇摆角度|Swing', '约 60–90°|about 60–90°']],
    year: 1893, place: ['法国圣艾蒂安|Saint-Étienne, France', 45.44, 4.39],
    hist: '法国的保罗·莫尔捷（Paul Mortier）为横着进风、横着出风的风轮取得美国专利，这就是贯流风轮的早期形式。塔扇和冷气机室内机今天都用它。|Paul Mortier of France received a US patent for a wheel that takes air in on one side and sends it out on the other: an early cross-flow fan. Tower fans and indoor air-conditioner units use the idea today.',
    facts: ['冷气机的室内机里也有一根同样的滚筒风轮，只是横着放。|An indoor air-conditioner unit has the same drum-shaped wheel, lying on its side.', '没有露在外面的大扇叶，所以家里有小孩也比较安心，但手指还是不能伸进缝里。|There are no big open blades, which is handy with small children, but fingers must still stay out of the slots.'],
    safety: '塔扇又高又瘦，容易被撞倒：放在平地、远离走道，不要拉电线或在上面挂衣服。|A tower fan is tall and narrow and tips easily. Stand it on a level floor away from walkways, never pull the cable or hang clothes on it.',
    quiz: [
      ['塔扇里面转动的是什么？|What spins inside a tower fan?', ['三片大扇叶|Three big blades', '一根长滚筒风轮|One long drum wheel', '一个气球|A balloon'], 1, '滚筒上排满窄叶片，叫贯流风轮。|The drum is lined with narrow blades: a cross-flow wheel.'],
      ['空气从哪里进去？|Where does the air go in?', ['从机身后面|At the back of the body', '从插头|Through the plug', '从天花板|From the ceiling'], 0, '后面吸进，穿过滚筒，前面吹出。|In at the back, through the drum, out in front.'],
      ['风为什么又高又薄？|Why is the breeze tall and thin?', ['因为有水|Because of water', '因为电线很长|Because the cable is long', '因为出风口是一条长缝|Because the outlet is a tall slot'], 2, '滚筒和出风口都又长又窄。|Both the drum and the outlet are long and narrow.']
    ],
    wiki: ['Fan (machine)', '电风扇'], media: 'tower fan electric household',
    ctrl: { n: '风速档位|Speed setting', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '1 弱|1 Low', '2 中|2 Medium', '3 强|3 High'] },
    out: function (v) { return [['滚筒转速|Drum speed', [0, 600, 850, 1100][v] + ' 转/分|' + [0, 600, 850, 1100][v] + ' rpm'], ['功率|Power', [0, 30, 40, 52][v] + ' W'], ['彩带|Ribbons', ['垂下|hang still', '轻轻飘|sway', '飘起|lift', '飞舞|flutter'][v]]]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '滚筒转动|Drum turns', '风帘|Curtain of wind'],
    view: { cam: [-2.6, 2.5, 5.6], at: [0.1, 1.5, 0.2] },
    steps: [
      { c: '电流从插座沿着电线走进塔扇的底座。|Current runs from the socket along the cable into the base.', chain: 0, cam: [-0.7, 2.2, 6.3], at: [-0.3, 1.45, -0.3] },
      { c: '按下顶部的按钮，电路板把电送到底部的马达，线圈产生旋转磁场。|Tap a button on top and the circuit board sends power to the motor at the bottom. Its coils make a rotating magnetic field.', chain: 1, xray: true, cam: [-1.8, 1.7, 2.7], at: [-0.35, 0.75, 0] },
      { c: '马达带动长长的滚筒转动。滚筒上有几十片窄叶片。|The motor turns the long drum. It carries dozens of narrow blades.', chain: 2, xray: true, cam: [-2.7, 3.0, 4.0], at: [-0.3, 1.6, 0] },
      { c: '空气从后面被卷进来，穿过滚筒，从前面的长缝出去。|Air is swept in at the back, crosses the drum and leaves by the tall front slot.', chain: 2, xray: true, cam: [-3.9, 4.6, 2.9], at: [0, 1.6, 0.1] },
      { c: '一整面又高又薄的风，把彩带吹得飘起来。|A tall, thin curtain of wind lifts the ribbons.', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m, dk = M.gloss('#2f3743'), sv = M.metal('#c4cad2');
      K.room('room', { wall: -1.8, paint: '#e8e6f1', floor: '#d6b48a' });
      var A = K.group([-0.45, 0, -0.1], { ry: 0.5 });
      K.lathe([[0.02, 0], [0.66, 0], [0.68, 0.04], [0.62, 0.1], [0.3, 0.14], [0.02, 0.15]], dk, null, { p: A, shell: true });
      var B = K.group([0, 0.16, 0], { p: A });
      /* body: open at the front, louvred slot */
      var arc = 1.35;
      K.lathe([[0.36, 0], [0.4, 0.04], [0.4, 2.86], [0.37, 2.93]], M.white(), null, { p: B, start: arc / 2, arc: Math.PI * 2 - arc, shell: true });
      K.lathe([[0.4, 0], [0.4, 0.52]], M.white(), null, { p: B, start: -arc / 2, arc: arc, shell: true });
      K.lathe([[0.4, 2.62], [0.4, 2.9]], dk, null, { p: B, start: -arc / 2, arc: arc, shell: true });
      K.cyl(0.38, 0.4, 0.09, dk, [0, 2.95, 0], { p: B, shell: true });
      for (var i = 0; i < 11; i++) { var a = -arc / 2 + 0.03 + (arc - 0.06) * i / 10; K.box(0.018, 2.1, 0.07, sv, [Math.sin(a) * 0.385, 1.57, Math.cos(a) * 0.385], { p: B, ry: a, r: 0.006, shell: true }); }
      [0.95, 1.57, 2.2].forEach(function (y) { K.torus(0.385, 0.014, sv, [0, y, 0], { p: B, rx: Math.PI / 2, rz: Math.PI / 2 - arc / 2, arc: arc, shell: true }); });
      /* rear intake slots */
      for (i = 0; i < 16; i++) K.lathe([[0.408, 0.62 + i * 0.12], [0.408, 0.68 + i * 0.12]], M.black(), null, { p: B, start: Math.PI - 0.7, arc: 1.4, seg: 14, shell: true, cast: false });
      /* top panel */
      for (i = 0; i < 3; i++) K.cyl(0.045, 0.045, 0.03, i ? sv : M.plastic('#e4574d'), [-0.13 + i * 0.13, 3.0, 0.16], { p: B, seg: 18 });
      K.screen(0.3, 0.16, function (g, W, HH, s) {
        g.fillStyle = '#141a22'; g.fillRect(0, 0, W, HH); g.fillStyle = s.on && s.v ? '#6fe3ff' : '#33404d'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 ' + HH * 0.7 + 'px system-ui'; g.fillText(s.on && s.v ? '≋ ' + s.v : '--', W / 2, HH / 2);
      }, [0, 2.76, 0.405], { p: B });
      /* cross-flow drum */
      var drum = K.group([0, 0.56, 0], { p: B }), bm = M.plastic('#5fb4d8');
      for (i = 0; i < 4; i++) K.cyl(0.25, 0.25, 0.03, M.plastic('#3d8fb5'), [0, 0.02 + i * 0.68, 0], { p: drum });
      for (i = 0; i < 20; i++) { a = i / 20 * 6.283; K.box(0.012, 2.04, 0.085, bm, [Math.sin(a) * 0.215, 1.04, Math.cos(a) * 0.215], { p: drum, ry: a + 0.6, r: 0 }); }
      var motor = K.motor([0, 0.27, 0], { p: B, r: 0.24, len: 0.26, axis: 'y', bare: true });
      K.pcb(0.45, 0.4, [0, 2.8, 0], { p: B });
      mains(K, S, [-1.6, 0.75, -1.74], [[-1.6, 0.25, -1.5], [-1.4, 0.05, -1.2], [-1.0, 0.05, -0.75], [-0.75, 0.07, -0.55]], function (s) { return s.v > 0; });
      inner(K, S, [[0, 0.06, -0.55], [0, 0.1, -0.33], [0.33, 0.2, -0.05], [0.33, 2.75, -0.05], [0.1, 2.8, 0]], { p: B, n: 14 });
      inner(K, S, [[-0.1, 2.8, 0], [-0.33, 2.7, -0.05], [-0.33, 0.3, -0.05], [-0.18, 0.27, 0], [0, 0.27, 0.18], [0.18, 0.27, 0], [0, 0.27, -0.18]], { p: B, n: 16 });
      var str = function () { return S.k * S.v / 3; };
      [0.8, 1.25, 1.7, 2.15, 2.55].forEach(function (y) { K.wind([0, y, 0.42], [0, 0, 1], str, { p: B, n: 13, spread: 0.26, len: 2.4, fan: 1.1 }); });
      /* air in at the back and across the drum */
      var ph = 0;
      K.particles(60, '#3aa0ea', 0.13, function (i, v) {
        if (S.step !== 3 || S.v === 0) return false;
        var u = H.frac(ph + H.rnd(i)), y = 0.7 + H.rnd(i + 7) * 1.9, x = (H.rnd(i + 3) - 0.5) * 0.4;
        v.set(x * (1.6 - 1.2 * Math.sin(Math.PI * u)) + Math.sin(u * 3.1) * 0.08, y, -1.3 + u * 2.1);
      }, { p: B });
      var rib = ribbons(K, S, [0.72, 0, 1.55], 0.5, 1.9);
      var ang = 0, sw = 0;
      K.on(function () {
        var sp = S.k * S.v;
        ph += S.dt * sp * 0.32;
        ang -= S.dt * sp * 4; drum.rotation.y = ang; motor.run(ang, S.k * (S.v > 0 ? 1 : 0));
        if (S.step === 4) sw += S.dt * sp * 0.25;
        B.rotation.y = Math.sin(sw) * 0.22;
        rib(-S.k * S.v / 3 * 0.95);
      });
      K.label('贯流滚筒|Cross-flow drum', [-0.45, 1.9, 0], { xray: true, from: 2 });
      K.label('马达|Motor', [-0.45, 0.43, 0], { xray: true });
      K.label('进风口（后面）|Air in (back)', [-0.95, 2.2, -0.9], { from: 3, to: 3 });
      K.label('长出风口|Tall outlet', [-0.2, 2.35, 0.35], { from: 4 });
    }
  });

  H.item({
    id: 'bladeless-fan', room: 'air', e: '⭕', n: '无叶风扇|Bladeless fan',
    what: '中间是空心圆环的风扇，看不见扇叶，风从环的缝里吹出来。|A fan shaped like an empty ring. You see no blades; the wind comes from a thin slit in the ring.',
    how: '其实扇叶藏在底座里。马达带动小风轮，从底座的小孔吸进空气，压进空心的圆环。空气从环内侧一条很细的缝快速喷出，贴着弯弯的环面流动，还把后面和旁边的空气一起带动，所以吹出来的风比吸进去的多得多。|The blades are really hidden in the base. A motor spins a small wheel that sucks air through the holes and presses it up into the hollow ring. The air shoots out of a very thin slit, hugs the curved inside of the ring and drags along the air behind and around it, so far more air comes out than the base takes in.',
    nums: [['功率|Power', '25–60 W'], ['环上的缝宽|Slit width', '约 1–3 mm|about 1–3 mm'], ['带动的空气|Air dragged along', '吸入量的约 15 倍（厂家说法）|about 15 times the intake (makers’ claim)'], ['马达|Motor', '无刷直流马达|brushless DC motor']],
    year: 2009, place: ['英国马姆斯伯里|Malmesbury, UK', 51.58, -2.10],
    hist: '一家英国工程公司推出环形无叶风扇，让这种设计出了名。日本公司早在1981年就申请过类似想法的专利。|A British engineering company launched the ring-shaped fan that made the design famous. A Japanese company had filed a patent on a similar idea back in 1981.',
    facts: ['“无叶”只是看起来没有：扇叶躲在底座里。|“Bladeless” is only how it looks: the blades hide in the base.', '空气喜欢贴着弯曲的表面流动，这叫康达效应，飞机机翼也用到它。|Air likes to cling to a curved surface. This is the Coandă effect, also used on aircraft wings.'],
    safety: '不要堵住底座的小孔，也不要把细小的东西塞进环上的缝，里面有高速转动的风轮。|Do not block the holes in the base or push small things into the slit: a fast wheel is spinning inside.',
    quiz: [
      ['无叶风扇的扇叶在哪里？|Where are the blades?', ['根本没有|There are none', '在圆环顶上|On top of the ring', '藏在底座里|Hidden in the base'], 2, '底座里有马达和小风轮。|The base holds a motor and a small wheel.'],
      ['空气从哪里喷出来？|Where does the air shoot out?', ['环内侧的细缝|A thin slit in the ring', '插头|The plug', '底部的脚|The feet'], 0, '细缝让空气流得很快。|The thin slit makes the air move fast.'],
      ['为什么风量变大了？|Why does the breeze get bigger?', ['空气会变多|Air multiplies by itself', '快速的空气带动旁边的空气|Fast air drags nearby air along', '里面有气瓶|There is an air tank'], 1, '周围的空气被一起带走。|The surrounding air is swept along too.']
    ],
    wiki: ['Bladeless fan', '无叶风扇'], media: 'bladeless fan',
    ctrl: { n: '风力|Airflow', min: 0, max: 10, step: 1, val: 6 },
    out: function (v) { return [['风力|Airflow', v ? v + ' / 10' : '关|off'], ['功率|Power', (v ? Math.round(6 + v * 4.6) : 0) + ' W'], ['气球|Balloon', v === 0 ? '不动|still' : v < 4 ? '轻轻摇|sways' : v < 8 ? '被吹斜|leans' : '快飞走|almost flies off']]; },
    chain: ['电能|Electricity', '转动|Rotation', '气压|Air pressure', '风|Wind'],
    view: { cam: [-2.8, 2.6, 5.6], at: [0.1, 1.6, 0.1] },
    steps: [
      { c: '电流从插座来到底座。看，圆环中间什么都没有！|Current arrives at the base. Look: there is nothing in the middle of the ring!', chain: 0, cam: [-0.8, 2.3, 6.2], at: [-0.3, 1.5, -0.2] },
      { c: '底座里的马达带动一个小风轮，扇叶原来藏在这里。|In the base a motor spins a small wheel. So that is where the blades hide!', chain: 1, xray: true, cam: [-1.9, 1.9, 2.9], at: [-0.35, 0.8, 0] },
      { c: '空气从小孔吸进来，被压上去，分两边灌满空心的圆环。|Air is sucked in through the holes, pressed upwards and fills both sides of the hollow ring.', chain: 2, xray: true, cam: [-2.0, 2.4, 4.9], at: [-0.2, 1.65, 0] },
      { c: '空气从细缝高速喷出，贴着环面往前，还把后面的空气一起拉过来。|Air shoots out of the thin slit, hugs the ring and pulls the air behind it along.', chain: 3, cam: [-4.4, 2.7, 2.6], at: [0, 1.9, 0.1] },
      { c: '合起来就是一股平顺的风，气球被吹得歪歪的。|Together they make one smooth breeze. See the balloon lean!', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m, wt = M.white(), sv = M.metal('#b9c3cf'), bu = M.metal('#4d7fc4');
      K.room('desk', { wall: -1.9, paint: '#e3edf2', top: '#d2a879' });
      var A = K.group([-0.35, 0, -0.1], { ry: 0.5 });
      /* base with a band of small holes */
      var c = document.createElement('canvas'); c.width = 128; c.height = 64; var g = c.getContext('2d');
      g.fillStyle = '#c5ccd6'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#1b222c';
      for (var y = 0; y < 4; y++) for (var x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 16 + (y % 2 ? 8 : 0) + 4, y * 16 + 8, 4.4, 0, 7); g.fill(); }
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(12, 3);
      K.cyl(0.5, 0.52, 0.1, sv, [0, 0.05, 0], { p: A, shell: true });
      K.cyl(0.475, 0.475, 0.5, new T.MeshStandardMaterial({ map: tx, roughness: 0.4, metalness: 0.3 }), [0, 0.36, 0], { p: A, shell: true, open: true });
      K.cyl(0.485, 0.485, 0.46, wt, [0, 0.84, 0], { p: A, shell: true, open: true });
      K.torus(0.485, 0.018, bu, [0, 0.61, 0], { p: A, rx: Math.PI / 2, shell: true });
      K.lathe([[0.485, 1.07], [0.4, 1.17], [0.24, 1.24]], wt, null, { p: A, shell: true });
      buttons(K, A, [0, 0.84, 0.49], 3, 0.16, 0.05, sv);
      /* the ring: a hollow wing section turned about the air axis */
      var ring = K.group([0, 2.18, 0], { p: A }); ring.scale.set(0.96, 1.08, 1);
      K.lathe([[0.86, -0.24], [0.93, -0.27], [1.02, -0.24], [1.045, -0.1], [1.0, 0.2], [0.955, 0.34], [0.94, 0.33], [0.9, 0.05], [0.84, -0.12], [0.845, -0.2], [0.86, -0.24]], wt, null, { p: ring, rx: Math.PI / 2, shell: true, seg: 64 });
      K.torus(0.85, 0.012, M.black(), [0, 0, -0.17], { p: ring });
      K.torus(0.955, 0.014, bu, [0, 0, 0.335], { p: ring, shell: true });
      /* motor and mixed-flow wheel */
      var motor = K.motor([0, 0.35, 0], { p: A, r: 0.25, len: 0.34, axis: 'y', bare: true });
      var wheel = K.group([0, 0.78, 0], { p: A });
      K.lathe([[0.02, 0.16], [0.08, 0.14], [0.16, 0.02], [0.24, -0.12], [0.02, -0.12]], M.plastic('#3a76c9'), null, { p: wheel });
      for (var i = 0; i < 9; i++) { var b = K.group(null, { p: wheel, ry: i / 9 * 6.283 }); K.box(0.24, 0.2, 0.018, M.plastic('#7cc0f0'), [0.25, 0.0, 0], { p: b, rx: 0.75, r: 0 }); }
      K.pcb(0.6, 0.6, [0, 0.12, 0], { p: A });
      mains(K, S, [-1.6, 0.85, -1.84], [[-1.6, 0.35, -1.6], [-1.45, 0.06, -1.3], [-1.0, 0.05, -0.8], [-0.72, 0.08, -0.58]], function (s) { return s.v > 0; });
      inner(K, S, [[0, 0.08, -0.5], [0, 0.14, -0.1], [0.2, 0.3, 0], [0, 0.38, 0.2], [-0.2, 0.38, 0], [0, 0.38, -0.2]], { p: A, n: 10 });
      /* air inside: holes -> wheel -> up -> both sides of the ring */
      var ph = 0;
      K.particles(110, '#2f9be8', 0.12, function (i, v) {
        if (!S.on || !S.v || !S.xray) return false;
        var u = H.frac(ph + H.rnd(i)), a0 = H.rnd(i + 5) * 6.283, s = i % 2 ? 1 : -1;
        if (u < 0.2) { var r = 0.85 - u * 2.6; v.set(Math.cos(a0) * r, 0.36 + (H.rnd(i + 2) - 0.5) * 0.35 + u * 0.8, Math.sin(a0) * r); }
        else if (u < 0.38) { var q = (u - 0.2) / 0.18, a = a0 + q * 5; v.set(Math.cos(a) * 0.3 * (1 - q * 0.5), 0.55 + q * 0.72, Math.sin(a) * 0.3 * (1 - q * 0.5)); }
        else { var t = (u - 0.38) / 0.62 * 3.0, R = 0.95 + (H.rnd(i + 9) - 0.5) * 0.08; v.set(Math.sin(t) * R * s * 0.96, 2.18 - Math.cos(t) * R * 1.08, -0.08 + (H.rnd(i + 11) - 0.5) * 0.15); }
      }, { p: A });
      /* jets leaving the slit, and the air pulled along behind */
      for (i = 0; i < 10; i++) { var an = i / 10 * 6.283; K.wind([Math.cos(an) * 0.82, 2.18 + Math.sin(an) * 0.9, -0.1], [0, 0, 1], function () { return S.k * S.v / 8; }, { p: A, n: 9, spread: 0.07, len: 2.6, fan: 2.2 }); }
      K.wind([0, 2.18, -1.5], [0, 0, 1], function () { return S.step >= 3 ? S.k * S.v / 13 : 0; }, { p: A, n: 34, spread: 0.95, len: 3.4, fan: -0.35, color: '#79c6b3' });
      /* balloon on a string */
      var bal = K.group([0.62, 0, 0.75]);
      K.cyl(0.13, 0.16, 0.12, M.metal('#8b94a1'), [0, 0.06, 0], { p: bal });
      var str = K.group([0, 0.1, 0], { p: bal });
      K.rod([0, 0, 0], [0, 1.25, 0], 0.01, M.matte('#ffffff'), { p: str });
      K.ball(0.36, M.gloss('#ef5350'), [0, 1.65, 0], { p: str, s: [1, 1.18, 1] });
      K.cyl(0.01, 0.06, 0.08, M.gloss('#ef5350'), [0, 1.22, 0], { p: str, seg: 14 });
      var ang = 0;
      K.on(function () {
        var sp = S.k * S.v / 10; ph += S.dt * sp * 0.55;
        ang -= S.dt * sp * 22; wheel.rotation.y = ang; motor.run(ang, S.k * (S.v > 0 ? 1 : 0));
        str.rotation.x = sp * 0.55 + Math.sin(S.t * 4) * 0.06 * sp; str.rotation.z = -sp * 0.35 + Math.sin(S.t * 3) * 0.07 * sp;
      });
      K.label('进气小孔|Intake holes', [-0.75, 0.4, 0.3], { from: 1, to: 2 });
      K.label('隐藏的风轮|Hidden wheel', [-0.2, 0.95, 0.2], { xray: true });
      K.label('细缝|Thin slit', [-0.95, 2.9, -0.1], { from: 2 });
      K.label('空心圆环|Hollow ring', [0.4, 3.15, -0.2], { from: 0, to: 0 });
    }
  });

  H.item({
    id: 'exhaust-fan', room: 'air', e: '🌫️', n: '排气扇|Exhaust fan',
    what: '装在墙上或窗上的风扇，把浴室的水汽和厨房的油烟抽到屋外。|A fan fitted in a wall or window that pulls bathroom steam and kitchen fumes outdoors.',
    how: '打开开关，马达带动扇叶，把屋里的空气往外推。屋里的空气少了一点，门缝就会有新鲜空气流进来补上。背面的百叶片平时盖着，开机时被风吹开；关机后自己落下，挡住雨水和虫子。|Switch it on and the motor turns blades that push indoor air out. With a little less air inside, fresh air flows in under the door to replace it. Flaps at the back are blown open while it runs and drop shut afterwards, keeping out rain and insects.',
    nums: [['功率|Power', '15–40 W'], ['风量|Airflow', '约 100–600 m³/小时|about 100–600 m³ per hour'], ['扇叶直径|Blade size', '15–30 cm'], ['浴后建议|After a shower', '再开约 15–20 分钟|run 15–20 minutes more']],
    year: 1736, place: ['英国伦敦|London, UK', 51.50, -0.12],
    hist: '德萨居利耶（John Desaguliers）为伦敦下议院装上用手摇的大风轮，把闷热的空气抽走。电动马达出现后，排气扇才走进家庭。|John Desaguliers fitted a large hand-turned fan wheel to draw stale, hot air out of the House of Commons in London. Exhaust fans came to homes after the electric motor arrived.',
    facts: ['洗完澡让排气扇多转一会儿，墙上就不容易长霉。|Let the fan run a little longer after a shower and mould is less likely to grow.', '要让它抽得好，门下面要留一点缝，让新鲜空气进来。|For good suction leave a small gap under the door so fresh air can come in.'],
    safety: '厨房排气扇会积油，油垢能着火：请大人关电后定期清洗。不要把手或棍子伸进扇叶。|Kitchen fans collect grease, which can catch fire. An adult should switch off and clean it regularly. Never poke hands or sticks at the blades.',
    quiz: [
      ['排气扇把空气送去哪里？|Where does an exhaust fan send the air?', ['屋外|Outdoors', '冰箱里|Into the fridge', '地板下的水里|Into water under the floor'], 0, '它把湿气、油烟抽到屋外。|It pulls damp air and fumes outside.'],
      ['背面的百叶片有什么用？|What are the back flaps for?', ['发光|To glow', '关机时挡雨和虫|To block rain and insects when off', '让水变热|To heat water'], 1, '开机被风吹开，关机自己落下。|Wind opens them; they drop shut when it stops.'],
      ['为什么门缝要留一点？|Why leave a gap under the door?', ['让猫进来|For the cat', '让光进来|For light', '让新鲜空气进来补上|So fresh air can replace the old'], 2, '有进才有出，空气才会流动。|Air can only leave if new air comes in.']
    ],
    wiki: ['Fan (machine)', '排氣扇'], media: 'exhaust fan wall ventilation',
    ctrl: { n: '抽风档位|Fan speed', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '弱|Low', '中|Medium', '强|High'] },
    out: function (v) { return [['抽风量|Air removed', [0, 120, 220, 340][v] + ' m³/h'], ['功率|Power', [0, 15, 24, 36][v] + ' W'], ['浴室|Bathroom', ['雾蒙蒙|foggy', '慢慢散|clearing slowly', '清爽|clear', '很快就干|dries fast'][v]]]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '转动|Rotation', '湿气排出|Damp air out'],
    view: { cam: [2.5, 2.7, 5.4], at: [0.05, 1.6, -0.9] },
    steps: [
      { c: '洗热水澡时，水汽越来越多，浴室雾蒙蒙的。电已经来到排气扇旁边。|A hot bath fills the room with steam. Electricity is waiting beside the fan.', chain: 0, cam: [1.4, 2.4, 6.2], at: [-0.1, 1.6, -0.9] },
      { c: '打开开关，电流进入中间的马达，线圈产生旋转磁场。|Switch on: current enters the motor in the middle and its coils make a rotating magnetic field.', chain: 1, xray: true, cam: [2.9, 3.0, -0.35], at: [0.2, 2.35, -1.35] },
      { c: '马达带动斜的扇叶，把空气往墙外推，背后的百叶片被风吹开。|The motor turns tilted blades that push air out through the wall and blow the back flaps open.', chain: 2, xray: true, cam: [2.7, 2.7, 1.4], at: [0.3, 2.3, -1.35] },
      { c: '水汽被吸向排气扇，一团一团地被带走。|Steam is drawn to the fan and carried away puff by puff.', chain: 3, cam: [3.0, 2.5, 4.1], at: [-0.1, 1.7, -0.9] },
      { c: '湿气到了屋外，浴室变清爽，墙壁也不容易发霉。|The damp air is outside, the room clears and the walls stay free of mould.', chain: 3 }
    ],
    sound: 'fan',
    build: function (K, S) {
      var M = K.m, wt = M.white(), z0 = -1.8;
      K.room('bath', { wall: z0, tile: '#86b9c2' });
      var F = K.group([0.3, 2.35, z0]);
      /* outdoors seen through the hole */
      var sky = new T.MeshBasicMaterial({ color: '#8fd0f7' });
      K.mesh(new T.CircleGeometry(0.8, 40), sky, [0, 0, 0.012], { p: F, cast: false });
      K.ball(0.3, M.matte('#5da55a'), [0.4, -0.55, 0.0], { p: F, s: [1.3, 1, 0.08], cast: false });
      /* flaps */
      var flaps = [];
      for (var i = 0; i < 6; i++) {
        var y = 0.72 - i * 0.26, hw = Math.sqrt(Math.max(0.05, 0.82 * 0.82 - (y - 0.13) * (y - 0.13)));
        var fg = K.group([0, y, 0.3], { p: F });
        K.box(hw * 2, 0.26, 0.018, M.plastic('#dfe5ea'), [0, -0.13, 0], { p: fg, r: 0.004 });
        flaps.push(fg);
      }
      /* square frame with a round mouth */
      var sh = new T.Shape(); sh.moveTo(-1.02, -1.02); sh.lineTo(1.02, -1.02); sh.lineTo(1.02, 1.02); sh.lineTo(-1.02, 1.02); sh.lineTo(-1.02, -1.02);
      var ho = new T.Path(); ho.absarc(0, 0, 0.84, 0, Math.PI * 2, true); sh.holes.push(ho);
      K.mesh(new T.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 40 }), wt, [0, 0, 0.5], { p: F, shell: true });
      K.box(2.0, 2.0, 0.02, wt, [0, 0, 0.0], { p: F, r: 0 });
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) { K.box(d[0] ? 0.05 : 1.98, d[0] ? 1.98 : 0.05, 0.5, wt, [d[0] * 0.985, d[1] * 0.985, 0.26], { p: F, r: 0.01, shell: true }); });
      K.lathe([[0.84, 0], [0.84, 0.5]], M.plastic('#cfd6dc'), [0, 0, 0.03], { p: F, rx: Math.PI / 2, shell: true });
      /* motor held by struts, blades in front */
      for (i = 0; i < 3; i++) { var a = i * 2.094 + 0.5; K.rod([Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.42], [Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.42], 0.022, M.metal(), { p: F }); }
      K.cyl(0.27, 0.27, 0.3, M.plastic('#e8ecef'), [0, 0, 0.42], { p: F, rx: Math.PI / 2, shell: true });
      var motor = K.motor([0, 0, 0.42], { p: F, r: 0.24, len: 0.26, bare: true });
      var fan = K.blades(5, 0.16, 0.78, 0.5, -0.6, M.plastic('#8bb8d6'), [0, 0, 0.62], { p: F });
      K.ball(0.18, M.gloss('#f3f6f8'), [0, 0, 0.05], { p: fan, s: [1, 1, 0.6] });
      /* front guard of slim bars */
      for (i = -3; i <= 3; i++) { var w = Math.sqrt(0.84 * 0.84 - i * i * 0.04); K.box(w * 2, 0.022, 0.03, wt, [0, i * 0.2, 0.7], { p: F, r: 0.005, shell: true }); }
      /* pull switch and supply */
      mains(K, S, [-1.35, 1.55, z0 + 0.06], [[-1.45, 1.05, z0 + 0.25], [-1.72, 1.4, z0 + 0.1], [-1.72, 2.6, z0 + 0.08], [-1.4, 2.95, z0 + 0.08], [-0.72, 2.95, z0 + 0.12]], function (s) { return s.v > 0; });
      inner(K, S, [[-0.95, 0.6, 0.3], [-0.6, 0.45, 0.42], [-0.18, 0.1, 0.42], [0, 0.18, 0.42], [0.18, 0, 0.42], [0, -0.18, 0.42], [-0.18, 0, 0.42]], { p: F, n: 10 });
      /* a small tub of hot water with a duck */
      var tub = K.group([-0.55, 0, 0.0]);
      K.lathe([[0.02, 0.02], [0.62, 0.03], [0.76, 0.2], [0.86, 0.62], [0.92, 0.66], [0.9, 0.7], [0.8, 0.64], [0.7, 0.24]], M.ceramic(), null, { p: tub });
      [0.5, 2.1, 3.7, 5.2].forEach(function (q) { K.ball(0.1, M.brass(), [Math.cos(q) * 0.55, 0.07, Math.sin(q) * 0.55], { p: tub }); });
      K.cyl(0.79, 0.76, 0.03, M.water(0.75), [0, 0.52, 0], { p: tub });
      var duck = K.group([0.3, 0.6, 0.25], { p: tub });
      K.ball(0.16, M.gloss('#ffcf33'), [0, 0, 0], { p: duck, s: [1.2, 0.8, 0.9] }); K.ball(0.1, M.gloss('#ffcf33'), [0.12, 0.17, 0], { p: duck }); K.box(0.09, 0.03, 0.07, M.gloss('#f2792b'), [0.23, 0.16, 0], { p: duck });
      K.ball(0.018, M.black(), [0.19, 0.2, 0.06], { p: duck });
      /* steam: hangs in the room, or streams to the fan */
      var ph = 0, pull = 0;
      K.particles(170, '#ffffff', 0.5, function (i, v) {
        var r1 = H.rnd(i), r2 = H.rnd(i + 31), r3 = H.rnd(i + 77);
        var u = H.frac(S.t * (0.05 + r1 * 0.05) + r2);
        var hx = -0.55 + (r1 - 0.5) * (1.0 + u * 2.6) + Math.sin(S.t * 0.5 + i) * 0.12, hy = 0.6 + u * 2.8, hz = (r3 - 0.5) * (1 + u) - 0.1;
        if (pull < 0.02) return v.set(hx, hy, hz);
        if (r3 < pull * 0.45) return false;
        var q = H.frac(ph * (0.7 + r1 * 0.5) + r2), e = q * q, tx = 0.3 + (r1 - 0.5) * 0.7 * (1 - e * 0.4), ty = 2.35 + (r2 - 0.5) * 0.7;
        var sx = -0.55 + (r1 - 0.5) * 1.1, sz = (r3 - 0.5) * 1.1;
        var m = Math.min(1, pull * 1.6);
        v.set(H.lerp(hx, H.lerp(sx, tx, e), m), H.lerp(hy, H.lerp(0.62 + q * 0.7, ty, e), m), H.lerp(hz, H.lerp(sz, z0 + 0.55, e), m));
      }, { o: 0.42 });
      K.wind([-0.2, 1.7, 1.0], [0.25, 0.3, -1], function () { return S.k * S.v / 4; }, { n: 24, spread: 0.9, len: 2.0, fan: -0.5 });
      var ang = 0;
      K.on(function () {
        var sp = S.k * S.v; pull = sp / 3; ph += S.dt * (0.1 + pull * 0.55);
        ang += S.dt * sp * 6; fan.rotation.z = ang; motor.run(ang, S.k * (S.v > 0 ? 1 : 0));
        flaps.forEach(function (f, i) { f.rotation.x = Math.min(1.25, sp * 0.6) + Math.sin(S.t * 14 + i) * 0.03 * sp; });
        duck.position.y = 0.6 + Math.sin(S.t * 2) * 0.02; duck.rotation.z = Math.sin(S.t * 1.7) * 0.06;
      });
      K.label('马达|Motor', [0.3, 2.65, -1.2], { xray: true });
      K.label('百叶片|Flaps', [-0.4, 1.95, -1.5], { from: 2, to: 2, xray: true });
      K.label('水汽|Steam', [-0.55, 1.2, 0.2], { from: 0, to: 3 });
      K.label('排气扇|Exhaust fan', [0.3, 3.35, -1.2], { from: 3 });
    }
  });

  /* a room thermometer board; set(0..1) moves the red column */
  function thermo(K, pos, ry, scale) {
    var M = K.m, g = K.group(pos, { ry: ry || 0 }); g.scale.setScalar(scale || 1);
    K.box(0.42, 1.5, 0.07, M.wood('#d9b27c'), [0, 0.85, 0], { p: g, r: 0.03 });
    K.box(0.6, 0.1, 0.4, M.wood('#b98b56'), [0, 0.05, 0], { p: g });
    K.box(0.09, 1.0, 0.02, M.white(), [0, 0.98, 0.04], { p: g, r: 0.008 });
    for (var i = 0; i < 9; i++) K.box(i % 4 ? 0.07 : 0.12, 0.012, 0.01, M.black(), [0.12, 0.56 + i * 0.105, 0.04], { p: g, r: 0 });
    var red = M.gloss('#e53935');
    K.ball(0.085, red, [0, 0.42, 0.06], { p: g });
    var col = K.cyl(0.026, 0.026, 1, red, [0, 0.9, 0.06], { p: g, seg: 12 });
    return function (k) { var h = 0.08 + H.clamp(k) * 0.92; col.scale.y = h; col.position.y = 0.46 + h / 2; };
  }
  /* zig-zag pipe points in an x-y plane */
  function serp(x0, x1, y0, y1, rows, z) {
    var p = [];
    for (var i = 0; i < rows; i++) {
      var y = y0 + (y1 - y0) * i / (rows - 1), a = i % 2 ? x1 : x0, b = i % 2 ? x0 : x1;
      p.push([a, y, z], [b, y, z]);
    }
    return p;
  }
  function plant(K, pos, scale, pot) {
    var M = K.m, g = K.group(pos), lv = [], leaf = M.gloss('#4f9e4a');
    g.scale.setScalar(scale || 1);
    K.lathe([[0.02, 0], [0.24, 0], [0.33, 0.42], [0.36, 0.44], [0.35, 0.5], [0.29, 0.48]], M.ceramic(pot || '#e6794f'), null, { p: g });
    K.cyl(0.3, 0.3, 0.03, M.matte('#5a4030'), [0, 0.43, 0], { p: g });
    for (var i = 0; i < 9; i++) {
      var h = K.group([0, 0.42, 0], { p: g, ry: i * 2.4 }), t = K.group(null, { p: h, rz: -(0.2 + (i % 3) * 0.3) });
      K.rod([0, 0, 0], [0, 0.5, 0], 0.015, M.matte('#6aa84f'), { p: t });
      K.ball(0.17, leaf, [0, 0.72 + (i % 2) * 0.1, 0], { p: t, s: [0.62, 1.7, 0.14] });
      lv.push(t);
    }
    return lv;
  }

  H.item({
    id: 'air-conditioner', room: 'air', e: '❄️', n: '冷气机|Air conditioner',
    what: '分体式冷气机：室内机吹冷风，室外机散热，中间用铜管连着。|A split air conditioner: the indoor unit blows cool air, the outdoor unit gets rid of the heat, and copper pipes join them.',
    how: '冷气机不是“制造冷”，而是把屋里的热搬到屋外。压缩机把制冷剂压成又热又高压的气体；它在室外机里散热变成液体，再穿过细细的膨胀阀，压力突然降低，变得很冷。冷的制冷剂流进室内机，吸走空气里的热，然后回到压缩机，一圈又一圈。|An air conditioner does not “make cold”; it moves heat from indoors to outdoors. The compressor squeezes refrigerant into hot, high-pressure gas. Outdoors it gives off heat and turns liquid, then squeezes through a narrow expansion valve, where the pressure drops and it becomes very cold. Indoors it soaks up heat from the air, returns to the compressor, and goes round again.',
    nums: [['1匹制冷量|1 hp cooling', '约 2.6 kW（9000 BTU/h）|about 2.6 kW (9000 BTU/h)'], ['用电|Power used', '约 0.7–1 kW（1匹）|about 0.7–1 kW (1 hp)'], ['建议温度|Suggested setting', '24–26°C'], ['蒸发器温度|Cold coil', '约 5–10°C|about 5–10°C']],
    year: 1902, place: ['美国纽约布鲁克林|Brooklyn, New York, USA', 40.68, -73.94],
    hist: '威利斯·开利（Willis Carrier）为一家印刷厂设计了控制空气湿度和温度的机器，因为潮湿会让纸张变形。这被看作现代冷气机的开始。|Willis Carrier designed a machine to control humidity and temperature for a printing works, because damp air made the paper swell. It is seen as the start of modern air conditioning.',
    facts: ['室外机滴下的水不是制冷剂，而是空气里的水汽碰到冷盘管变成的水。|The dripping water is not refrigerant. It is moisture from the air that condensed on the cold coil.', '把温度调高1度，通常可以省下几个百分点的电。|Raising the setting by one degree usually saves several percent of the electricity.'],
    safety: '室外机的安装、清洗和加制冷剂都要请合格技师；小孩不要爬上窗台或室外机的架子。|Leave installing, servicing and refilling to a qualified technician. Children must never climb onto the ledge or the outdoor unit’s bracket.',
    quiz: [
      ['冷气机主要在做什么？|What does an air conditioner really do?', ['制造冰块|Makes ice cubes', '把屋里的热搬到屋外|Moves heat outdoors', '把外面的风吹进来|Blows outside wind in'], 1, '所以室外机吹出来的是热风。|That is why the outdoor unit blows hot air.'],
      ['哪个零件把制冷剂压紧？|Which part squeezes the refrigerant?', ['压缩机|The compressor', '遥控器|The remote', '滤网|The filter'], 0, '压缩机像心脏，推动制冷剂循环。|The compressor is like a heart that keeps the refrigerant moving.'],
      ['制冷剂在哪里变得很冷？|Where does the refrigerant turn very cold?', ['在插头里|In the plug', '在压缩机里|In the compressor', '穿过膨胀阀之后|After the expansion valve'], 2, '压力突然变小，温度就下降。|When the pressure drops suddenly, so does the temperature.']
    ],
    wiki: ['Air conditioning', '空氣調節'], media: 'split air conditioner indoor unit outdoor unit',
    ctrl: { n: '设定温度|Set temperature', min: 18, max: 30, step: 1, val: 24, unit: '°C' },
    out: function (v) { return [['压缩机|Compressor', v < 21 ? '全力转|full power' : v < 26 ? '中速|medium' : '慢慢转|slow'], ['大约用电|Power, roughly', (Math.round((32 - v) * 7) * 10 + 100) + ' W'], ['感觉|Feels', v < 21 ? '太冷、费电|too cold, wasteful' : v < 27 ? '舒服|comfortable' : '微凉、最省电|mild, thrifty']]; },
    chain: ['电能|Electricity', '压缩|Compression', '散热|Heat outdoors', '吸热|Heat absorbed', '冷风|Cool air'],
    view: { cam: [1.3, 2.6, 5.5], at: [0.02, 1.85, -0.9] },
    steps: [
      { c: '电从插座进入室内机，再沿着电线送到屋外的室外机。上面是屋里，下面是屋外。|Electricity enters the indoor unit and runs on to the outdoor unit. Above is indoors, below is outdoors.', chain: 0 },
      { c: '室外机里的压缩机开始转，把制冷剂压成又热又高压的气体（红色）。|In the outdoor unit the compressor starts and squeezes the refrigerant into hot, high-pressure gas (red).', chain: 1, xray: true, cam: [1.9, 1.7, 2.6], at: [0.2, 0.8, -0.8] },
      { c: '热制冷剂流过弯弯的铜管，风扇把热吹走，制冷剂变成液体（橙色）。|Hot refrigerant winds through copper tubes. The fan blows its heat away and it turns liquid (orange).', chain: 2, xray: true, cam: [-0.6, 1.9, 3.2], at: [0, 0.85, -0.8] },
      { c: '穿过膨胀阀后制冷剂变得很冷（蓝色），在室内机里吸走空气的热。|Past the expansion valve the refrigerant is very cold (blue). In the indoor unit it soaks up heat from the air.', chain: 3, xray: true, cam: [0.9, 3.7, 3.0], at: [0.1, 2.75, -1.0] },
      { c: '滚筒风轮把凉凉的空气吹进屋里，热风留在屋外。调一调温度，看看两边的变化。|The drum fan blows cool air into the room and the hot air stays outside. Change the temperature and watch both sides.', chain: 4 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m, z0 = -1.5, wt = M.white();
      K.room('outdoor', { wall: z0, paint: '#c98f70', ground: '#b9bec0' });
      /* upstairs room wall and the floor slab between */
      K.box(14, 6, 0.12, M.matte('#eaf1f6'), [0, 5.03, z0 + 0.05], { r: 0, cast: false });
      K.box(14, 0.16, 0.6, M.wood('#cfa673'), [0, 1.98, z0 + 0.3], { r: 0.01 });
      /* ---- indoor unit ---- */
      var I = K.group([-0.15, 2.95, z0 + 0.42]);
      K.extrude([[-0.27, -0.3], [0.05, -0.36], [0.24, -0.24], [0.3, 0.02], [0.27, 0.3], [0.2, 0.36], [-0.27, 0.36]], 2.4, wt, null, { p: I, ry: -Math.PI / 2, shell: true, bevel: 0.03 }).scale.x = 1;
      I.children[0].rotation.y = -Math.PI / 2; I.children[0].scale.z = 1; /* profile x -> +z */
      K.box(2.36, 0.012, 0.02, M.matte('#c3ccd4'), [0, 0.08, 0.31], { p: I, shell: true, r: 0 });
      for (var i = 0; i < 22; i++) K.box(0.07, 0.02, 0.34, M.matte('#b6c0c9'), [-1.05 + i * 0.1, 0.39, 0], { p: I, shell: true, r: 0 });
      K.box(2.1, 0.1, 0.12, M.black(), [0, -0.29, 0.17], { p: I, shell: true, r: 0.02, rx: 0.75 });
      var flap = K.group([0, -0.33, 0.12], { p: I });
      K.box(2.1, 0.018, 0.2, wt, [0, 0, 0.1], { p: flap, r: 0.006 });
      K.screen(0.3, 0.14, function (g, W, HH, s) {
        g.fillStyle = '#eef3f6'; g.fillRect(0, 0, W, HH); g.fillStyle = '#1277d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + HH * 0.85 + 'px system-ui';
        g.fillText(s.on ? s.v + '°' : '--', W / 2, HH / 2 + 4);
      }, [0.92, 0.0, 0.345], { p: I, rx: 0.04 });
      var ev = serp(1.0, -1.0, -0.1, 0.26, 4, 0.02);
      K.tube(ev, 0.03, M.copper(), { p: I, seg: 150 });
      for (i = 0; i < 40; i++) K.box(0.006, 0.44, 0.13, M.metal('#c9dbe8'), [-0.97 + i * 0.0497, 0.08, 0.02], { p: I, r: 0, cast: false });
      var drum = K.group([0, -0.13, 0.1], { p: I });
      for (i = 0; i < 12; i++) { var a = i / 12 * 6.283; K.box(2.0, 0.045, 0.01, M.plastic('#4e5966'), [0, Math.cos(a) * 0.1, Math.sin(a) * 0.1], { p: drum, r: 0, rx: a }); }
      K.pcb(0.16, 0.4, [1.1, 0.05, 0], { p: I, rz: Math.PI / 2 });
      /* ---- outdoor unit ---- */
      var O = K.group([-0.1, 0.92, z0 + 0.62]), cs = M.plastic('#eceae2');
      K.box(2.0, 1.4, 0.78, cs, [0, 0, 0], { p: O, r: 0.05, shell: true });
      K.box(1.34, 1.3, 0.02, M.plastic('#dcdad2'), [-0.29, 0, 0.395], { p: O, r: 0.004, shell: true });
      K.cyl(0.6, 0.6, 0.02, M.black(), [-0.29, 0, 0.4], { p: O, rx: Math.PI / 2, shell: true });
      K.grille(0.62, [-0.29, 0, 0.44], { p: O, spokes: 28, mat: M.plastic('#f5f4ef') });
      [0.45, 0.35, 0.25].forEach(function (y) { K.box(0.4, 0.025, 0.02, M.black(), [0.68, y, 0.39], { p: O, shell: true, r: 0 }); });
      [-0.7, 0.7].forEach(function (x) { K.box(0.14, 0.22, 0.8, M.iron(), [x, -0.8, 0], { p: O }); });
      var fan = K.blades(3, 0.08, 0.54, 0.5, 0.5, M.plastic('#9fb4c4'), [-0.29, 0, 0.415], { p: O });
      var fm = K.motor([-0.29, 0, 0.14], { p: O, r: 0.15, len: 0.18, bare: true });
      /* condenser */
      var co = serp(0.36, -0.9, 0.56, -0.56, 8, -0.24);
      K.tube(co, 0.032, M.copper(), { p: O, seg: 240 });
      for (i = 0; i < 26; i++) K.box(0.006, 1.22, 0.12, M.metal('#e3c9b8'), [-0.88 + i * 0.048, 0, -0.24], { p: O, r: 0, cast: false });
      /* compressor and expansion valve */
      var cp = K.group([0.68, -0.32, -0.02], { p: O });
      K.cyl(0.21, 0.21, 0.5, M.gloss('#262b33'), [0, 0, 0], { p: cp });
      K.ball(0.21, M.gloss('#262b33'), [0, 0.25, 0], { p: cp, s: [1, 0.5, 1] }); K.ball(0.21, M.gloss('#262b33'), [0, -0.25, 0], { p: cp, s: [1, 0.4, 1] });
      K.cyl(0.075, 0.075, 0.4, M.gloss('#262b33'), [0.25, 0.0, 0.08], { p: cp });
      var hot = K.glow([0.68, -0.25, 0.1], '#ff6a3a', 1.1, { p: O }); K.onlyXray(hot);
      K.tube([[0.68, 0.0, -0.02], [0.68, 0.45, -0.05], [0.5, 0.56, -0.2], [0.36, 0.56, -0.24]], 0.03, M.copper(), { p: O });
      K.cyl(0.055, 0.055, 0.14, M.brass(), [0.52, -0.56, -0.2], { p: O, rz: Math.PI / 2 });
      K.tube([[-0.9, -0.56, -0.24], [-0.85, -0.65, -0.2], [0.3, -0.65, -0.2], [0.44, -0.56, -0.2]], 0.03, M.copper(), { p: O });
      /* the two pipes between the units (white insulation) and the power cable */
      var up = [[0.45, 0.36, z0 + 0.42], [1.0, 0.36, z0 + 0.42], [1.35, 0.5, z0 + 0.3], [1.4, 1.5, z0 + 0.2], [1.4, 2.7, z0 + 0.22], [1.2, 2.86, z0 + 0.34], [0.85, 2.85, z0 + 0.44]];
      var dn = [[0.85, 3.21, z0 + 0.44], [1.25, 3.16, z0 + 0.34], [1.53, 2.8, z0 + 0.22], [1.53, 1.5, z0 + 0.2], [1.48, 0.6, z0 + 0.3], [1.2, 0.5, z0 + 0.6], [0.83, 0.5, z0 + 0.68]];
      K.tube(up, 0.04, M.matte('#f3f1ea'), { shell: true }); K.tube(dn, 0.055, M.matte('#f3f1ea'), { shell: true });
      K.tube([[1.05, 3.0, z0 + 0.42], [1.3, 3.0, z0 + 0.25], [1.64, 2.7, z0 + 0.18], [1.64, 1.2, z0 + 0.18], [1.4, 1.1, z0 + 0.3], [0.9, 1.2, z0 + 0.5]], 0.022, M.rubber());
      mains(K, S, [-1.55, 2.42, z0 + 0.15], [[-1.72, 2.12, z0 + 0.25], [-1.85, 2.3, z0 + 0.16], [-1.85, 2.8, z0 + 0.16], [-1.55, 2.95, z0 + 0.2], [-1.3, 2.95, z0 + 0.3]]);
      K.flow([[1.05, 3.0, z0 + 0.42], [1.3, 3.0, z0 + 0.25], [1.64, 2.7, z0 + 0.18], [1.64, 1.2, z0 + 0.18], [1.4, 1.1, z0 + 0.3], [0.9, 1.2, z0 + 0.5], [0.6, 0.9, z0 + 0.6]], { sharp: false, size: 0.13 });
      /* refrigerant: red gas, orange liquid, blue cold, pale return */
      function off(p, g) { return p.map(function (q) { return [q[0] + g.position.x, q[1] + g.position.y, q[2] + g.position.z]; }); }
      function ref(pts, c, n, when) { var f = K.flow(pts, { color: c, sharp: false, size: 0.32, n: n, speed: 0.9, when: function () { return S.on && S.xray && (!when || when()); } }); return f; }
      ref(off([[0.68, 0.0, -0.02], [0.68, 0.45, -0.05], [0.5, 0.56, -0.2]].concat(co.slice(0, 8)), O), '#ff3b2f', 34);
      ref(off(co.slice(8).concat([[-0.85, -0.65, -0.2], [0.3, -0.65, -0.2], [0.44, -0.56, -0.2]]), O), '#ff9a2e', 34);
      ref(up.concat(off(ev, I)), '#1e90ff', 70);
      ref(off([ev[ev.length - 1]], I).concat([[1.0 - 0.15 - 0.0, 3.21, z0 + 0.44]]).slice(1).concat(dn.slice(1)).concat(off([[0.93, -0.32, 0.06]], O)), '#7fc6ee', 24);
      /* air */
      var e = function () { return S.k * (0.25 + (31 - S.v) / 15); };
      [-0.75, 0, 0.75].forEach(function (x) { K.wind([-0.15 + x, 2.6, z0 + 0.75], [-0.05, -0.32, 1], function () { return S.step === 1 || S.step === 2 ? 0 : e() * 0.9; }, { n: 24, spread: 0.24, len: 2.3, fan: 1.4, color: '#1d8bf0' }); });
      K.wind([-0.39, 0.92, z0 + 1.1], [-0.12, 0.05, 1], e, { n: 36, spread: 0.5, len: 1.9, fan: 0.5, color: '#f0702a' });
      K.wind([-0.15, 4.1, z0 + 0.45], [0, -1, 0], function () { return S.step === 3 ? e() * 0.6 : 0; }, { n: 26, spread: 0.7, len: 0.75, color: '#f59a5a' });
      var a1 = 0;
      K.on(function () {
        var q = e(); a1 -= S.dt * q * 9;
        fan.rotation.z = a1; fm.run(a1, S.k); drum.rotation.x = -a1 * 1.3;
        flap.rotation.x = 1.25 - S.k * (0.85 + Math.sin(S.t * 0.9) * 0.18);
        hot.material.opacity = S.on ? 0.25 + 0.3 * q + 0.08 * Math.sin(S.t * 20) : 0;
        cp.position.x = 0.68 + (S.on ? Math.sin(S.t * 60) * 0.004 : 0);
      });
      K.label('室内机|Indoor unit', [-0.9, 3.42, z0 + 0.5], { to: 0 });
      K.label('室外机|Outdoor unit', [-0.7, 1.75, z0 + 0.95], { to: 0 });
      K.label('压缩机|Compressor', [0.65, 0.45, z0 + 0.8], { xray: true, from: 1, to: 2 });
      K.label('散热铜管|Hot coil', [-0.75, 1.45, z0 + 0.4], { xray: true, from: 1, to: 2 });
      K.label('膨胀阀|Expansion valve', [0.42, 0.3, z0 + 0.45], { xray: true, from: 2 });
      K.label('冷盘管|Cold coil', [0.3, 3.25, z0 + 0.45], { xray: true, from: 3 });
      K.label('冷风|Cool air', [-0.9, 2.5, z0 + 1.3], { from: 4 });
      K.label('热风留在外面|Heat stays outside', [-0.6, 0.55, z0 + 1.7], { from: 4 });
    }
  });

  H.item({
    id: 'air-cooler', room: 'air', e: '💧', n: '水冷风扇|Air cooler',
    what: '里面有水箱和湿帘的风扇，靠水蒸发让吹出来的风凉几度。|A fan with a water tank and a wet pad inside. Evaporating water makes its breeze a few degrees cooler.',
    how: '小水泵把水箱里的水抽到顶部，水沿着蜂窝状的湿帘慢慢流下。风扇把热空气从后面吸过湿帘，水蒸发时带走空气的热，于是吹出来的风变凉、也变湿。空气越干燥，效果越好；在潮湿的马来西亚，效果会比较小。|A small pump lifts water from the tank to the top, and it trickles down a honeycomb pad. The fan pulls hot air through the wet pad. As water evaporates it takes heat out of the air, so the breeze is cooler and also damper. It works best in dry air, and less well in humid places such as Malaysia.',
    nums: [['功率|Power', '约 60–120 W|about 60–120 W'], ['水箱|Water tank', '约 5–10 升|about 5–10 litres'], ['降温（潮湿地区）|Cooling in humid air', '约 2–5°C|about 2–5°C'], ['降温（干燥地区）|Cooling in dry air', '可达约 10°C|up to about 10°C']],
    year: 1939, place: ['美国亚利桑那州图森|Tucson, Arizona, USA', 32.22, -110.97],
    hist: '亚利桑那大学的桑伯格（Martin Thornburg）等人写出自制蒸发冷风机的说明，让沙漠里的家庭都能动手做。更早以前，波斯和埃及的人就会用湿布和水罐给风降温。|Martin Thornburg and colleagues at the University of Arizona published plans that let desert families build their own evaporative coolers. Long before, people in Persia and Egypt cooled the breeze with wet cloth and water jars.',
    facts: ['从泳池出来觉得冷，也是同一个道理：水蒸发带走你身上的热。|Feeling chilly after a swim is the same trick: evaporating water takes heat from your body.', '用水冷风扇要开一点窗，让湿空气出去；这跟冷气机刚好相反。|Keep a window slightly open with an air cooler so damp air can leave: just the opposite of an air conditioner.'],
    safety: '加水前先拔掉插头，不要用湿手碰插头。水要常换，水箱要常洗，不然会长细菌和蚊子幼虫。|Unplug before filling, and never touch the plug with wet hands. Change the water and wash the tank often, or germs and mosquito larvae can grow.',
    quiz: [
      ['风为什么会变凉？|Why does the air get cooler?', ['风扇是冰做的|The fan is made of ice', '水蒸发时带走热|Evaporating water takes heat away', '电线很冷|The cable is cold'], 1, '水变成水汽需要热，热从空气中来。|Turning water into vapour needs heat, and it comes from the air.'],
      ['在哪里效果最好？|Where does it work best?', ['干燥的地方|A dry place', '下雨的森林|A rainy forest', '密闭的浴室|A closed bathroom'], 0, '干燥空气能吸收更多水汽。|Dry air can soak up more vapour.'],
      ['小水泵做什么？|What does the small pump do?', ['吹风|Blow air', '点灯|Light a lamp', '把水送到湿帘顶上|Lift water to the top of the pad'], 2, '水从顶上流下来，把湿帘弄湿。|Water trickles down from the top and keeps the pad wet.']
    ],
    wiki: ['Evaporative cooler', '蒸发冷却器'], media: 'evaporative air cooler portable',
    ctrl: { n: '风速档位|Speed setting', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '1 弱|1 Low', '2 中|2 Medium', '3 强|3 High'] },
    out: function (v) { return [['吹出的风|Breeze temperature', [32, 30, 29, 28][v] + '°C'], ['用水|Water used', [0, 0.4, 0.7, 1][v] + ' L/h'], ['功率|Power', [0, 45, 65, 85][v] + ' W']]; },
    chain: ['电能|Electricity', '水泵和风扇转|Pump and fan turn', '水蒸发吸热|Evaporation', '凉风|Cool breeze'],
    view: { cam: [-2.6, 2.4, 5.7], at: [0.1, 1.4, 0.1] },
    steps: [
      { c: '往水箱加水，插上电源。电流来到控制板。|Fill the tank with water and plug in. Current reaches the control board.', chain: 0, cam: [-1.0, 2.3, 6.2], at: [-0.15, 1.35, -0.2] },
      { c: '小水泵先转起来，把水箱里的水抽到最顶上。|First the small pump turns and lifts water from the tank to the very top.', chain: 1, xray: true, cam: [-3.7, 2.2, 3.2], at: [-0.35, 1.25, -0.1] },
      { c: '水沿着蜂窝湿帘往下流，风扇把后面的热空气（橙色）吸过湿帘。|Water trickles down the honeycomb pad while the fan pulls hot air (orange) through it from behind.', chain: 2, xray: true, cam: [-4.6, 2.6, 0.3], at: [-0.2, 1.4, -0.1] },
      { c: '水蒸发时带走热，空气穿过湿帘就从橙色变成蓝色：变凉了！|Evaporating water carries heat off. Through the pad, the air turns from orange to blue: cooler!', chain: 2, xray: true, cam: [-4.0, 3.2, 2.3], at: [0, 1.5, 0.1] },
      { c: '凉凉的风吹出来，温度计的红柱慢慢降低。|A cool breeze flows out and the thermometer’s red column sinks.', chain: 3 }
    ],
    sound: 'fan',
    build: function (K, S) {
      var M = K.m, wt = M.white(), gy = M.plastic('#53606e'), tq = M.plastic('#2ba3b8');
      K.room('room', { wall: -1.9, paint: '#f1e8d6' });
      var A = K.group([-0.4, 0, -0.15], { ry: 0.5 });
      [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]].forEach(function (p) { K.cyl(0.09, 0.09, 0.07, M.rubber(), [p[0], 0.09, p[1]], { p: A, rz: Math.PI / 2 }); K.box(0.12, 0.08, 0.12, gy, [p[0], 0.18, p[1]], { p: A }); });
      K.box(1.36, 0.78, 0.98, tq, [0, 0.6, 0], { p: A, r: 0.09, shell: true });
      K.box(1.3, 1.78, 0.94, wt, [0, 1.86, 0], { p: A, r: 0.12, shell: true });
      /* outlet with louvres */
      K.box(1.08, 1.12, 0.04, M.black(), [0, 1.78, 0.465], { p: A, r: 0.015, shell: true });
      var lou = [];
      for (var i = 0; i < 8; i++) lou.push(K.box(1.04, 0.1, 0.02, M.plastic('#dfe6ea'), [0, 1.3 + i * 0.137, 0.5], { p: A, r: 0.006, rx: -0.5, shell: true }));
      [-0.27, 0, 0.27].forEach(function (x) { K.box(0.02, 1.1, 0.05, gy, [x, 1.78, 0.48], { p: A, r: 0, shell: true }); });
      K.box(1.12, 0.22, 0.05, gy, [0, 2.53, 0.46], { p: A, r: 0.02, shell: true });
      buttons(K, A, [0.15, 2.53, 0.49], 4, 0.16, 0.045, M.metal('#dfe5ea'));
      var ld = K.led([-0.38, 2.53, 0.5], '#35d6ff', 0.035, { p: A });
      /* water window */
      K.box(0.26, 0.56, 0.02, M.glass('#d7f0ff', 0.5), [0.42, 0.62, 0.5], { p: A, r: 0.008 });
      K.box(0.2, 0.34, 0.012, M.water(0.85), [0.42, 0.52, 0.505], { p: A, r: 0 });
      K.text('MAX', 0.2, 0.07, [0.42, 0.85, 0.515], { p: A });
      /* tank water, pump, riser */
      var tank = K.box(1.2, 0.4, 0.82, M.water(0.6), [0, 0.45, 0], { p: A, r: 0.02 }); K.onlyXray(tank);
      var pump = K.group([-0.35, 0.4, -0.25], { p: A });
      K.cyl(0.14, 0.16, 0.22, M.gloss('#2d6fd0'), null, { p: pump }); K.cyl(0.05, 0.05, 0.1, M.black(), [0, 0.15, 0], { p: pump });
      var pw = K.gear(0.09, 8, 0.03, M.plastic('#ffb02e'), [0, 0.02, 0.17], { p: pump });
      K.tube([[-0.35, 0.55, -0.25], [-0.52, 0.8, -0.28], [-0.55, 1.6, -0.28], [-0.55, 2.4, -0.28], [-0.45, 2.52, -0.3]], 0.035, M.glass('#9fdcff', 0.6), { p: A });
      K.box(1.05, 0.06, 0.18, gy, [0, 2.53, -0.32], { p: A });
      /* honeycomb pad */
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      g.fillStyle = '#8a5a30'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d9a566'; g.lineWidth = 5;
      for (var r = -1; r < 6; r++) { g.beginPath(); for (var x = 0; x <= 128; x += 16) g.lineTo(x, r * 26 + ((x / 16) % 2 ? 22 : 0)); g.stroke(); }
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(3, 5);
      K.box(1.05, 1.68, 0.16, new T.MeshStandardMaterial({ map: tx, roughness: 0.55 }), [0, 1.65, -0.32], { p: A, r: 0 });
      /* fan */
      var fan = K.blades(5, 0.1, 0.5, 0.42, 0.55, M.plastic('#5db7d9'), [0, 1.78, 0.28], { p: A });
      K.ball(0.1, gy, null, { p: fan });
      var motor = K.motor([0, 1.78, 0.02], { p: A, r: 0.19, len: 0.24, bare: true });
      K.pcb(0.9, 0.16, [0.05, 2.5, 0.28], { p: A, rx: Math.PI / 2 });
      mains(K, S, [-1.6, 0.85, -1.84], [[-1.6, 0.3, -1.6], [-1.5, 0.05, -1.3], [-1.0, 0.05, -0.9], [-0.7, 0.35, -0.6]], function (s) { return s.v > 0; });
      inner(K, S, [[0, 0.35, -0.5], [0.5, 0.6, -0.2], [0.58, 1.4, 0.1], [0.55, 2.4, 0.3], [0, 2.5, 0.36]], { p: A, n: 12, alive: function () { return S.v > 0; } });
      inner(K, S, [[0, 2.5, 0.36], [-0.1, 2.2, 0.1], [0, 1.95, 0.02], [0.14, 1.78, 0.02], [0, 1.64, 0.02], [-0.14, 1.78, 0.02]], { p: A, n: 8 });
      inner(K, S, [[0, 2.5, 0.36], [-0.6, 2.3, 0.1], [-0.6, 0.8, 0], [-0.35, 0.45, -0.2]], { p: A, n: 10 });
      /* water: up the riser, down the pad */
      var ph = 0, rise = K.curve([[-0.35, 0.55, -0.25], [-0.52, 0.8, -0.28], [-0.55, 1.6, -0.28], [-0.55, 2.4, -0.28], [-0.45, 2.52, -0.3]]);
      K.particles(16, '#2196f3', 0.12, function (i, v) { if (!S.xray || S.k * S.v < 0.05) return false; rise.getPointAt(H.frac(ph + i / 16), v); }, { p: A, tex: 'drop' });
      K.particles(90, '#4db5ff', 0.09, function (i, v) { if (!S.xray || S.k * S.v < 0.05) return false; var u = H.frac(ph * (0.4 + H.rnd(i) * 0.3) + H.rnd(i + 4)); v.set((H.rnd(i + 8) - 0.5) * 1.0 + Math.sin(u * 20 + i) * 0.03, 2.48 - u * 1.8, -0.42 + (i % 2) * 0.2); }, { p: A, tex: 'drop' });
      var str = function () { return S.k * S.v / 3; };
      K.wind([0, 1.65, -1.75], [0, 0, 1], function () { return S.step >= 2 ? str() : 0; }, { p: A, n: 46, spread: 0.6, len: 1.35, fan: -0.1, color: '#f0762b' });
      K.wind([0, 1.65, -0.2], [0, 0, 1], function () { return S.xray ? str() : 0; }, { p: A, n: 30, spread: 0.5, len: 0.7, fan: 0, color: '#2f8df5' });
      K.wind([0, 1.78, 0.55], [0, 0, 1], str, { p: A, n: 54, spread: 0.5, len: 2.4, fan: 0.5, color: '#2196f3' });
      var th = thermo(K, [0.95, 0, 0.75], -0.15, 1.05), temp = 0.85, ang = 0;
      K.on(function () {
        var sp = S.k * S.v; ph += S.dt * (sp ? 0.25 + sp * 0.12 : 0);
        ang -= S.dt * sp * 6; fan.rotation.z = ang; motor.run(ang, S.k * (S.v > 0 ? 1 : 0)); pw.rotation.z = ang * 1.5;
        lou.forEach(function (l) { l.rotation.x = -0.35 + Math.sin(S.t * 0.8) * 0.25 * S.k * (S.v ? 1 : 0); });
        temp += ((S.on ? 0.85 - S.v * 0.16 : 0.85) - temp) * Math.min(1, S.dt * 0.9); th(temp);
        ld.set(S.on && S.v > 0);
      });
      K.label('湿帘|Wet pad', [-0.75, 2.2, -0.45], { xray: true });
      K.label('水泵|Pump', [-0.85, 0.45, -0.2], { xray: true });
      K.label('水箱|Water tank', [0.05, 0.45, 0.4], { to: 1 });
      K.label('温度计|Thermometer', [0.95, 0.05, 0.95], { from: 4 });
    }
  });

  H.item({
    id: 'dehumidifier', room: 'air', e: '🧴', n: '除湿机|Dehumidifier',
    what: '把空气里看不见的水汽变成水、收集在水箱里，让房间变干爽。|A machine that turns invisible moisture in the air into water, collects it in a tank and leaves the room dry.',
    how: '它就像把冷气机的冷管和热管放在同一个箱子里。湿空气先碰到冰凉的蒸发管，水汽凝成水珠滴进水箱，就像冰饮料杯外面的水珠。变干的空气再经过热的冷凝管，暖一暖后吹回房间，所以房间会变干，却不会变冷。|It is like an air conditioner with its cold and hot coils in one box. Damp air first touches an ice-cold coil, and moisture turns into drops that fall into the tank, just like the drops on a glass of iced drink. The dry air then passes a hot coil and goes back warm, so the room gets drier but not colder.',
    nums: [['功率|Power', '约 200–500 W|about 200–500 W'], ['每天除水|Water per day', '约 10–25 升|about 10–25 litres'], ['舒服的湿度|Comfortable humidity', '约 40–60%|about 40–60%'], ['冷管温度|Cold coil', '约 5–10°C|about 5–10°C']],
    year: 1906, place: ['美国布法罗|Buffalo, USA', 42.89, -78.88],
    hist: '开利（Willis Carrier）取得“空气处理设备”专利：控制水汽的冷暖来调节湿度。工厂先用它，后来才有家用除湿机。|Willis Carrier received a patent for an “apparatus for treating air”, which controlled humidity through temperature. Factories used the idea first; home dehumidifiers came later.',
    facts: ['雨季时湿度常超过80%，衣服难干、墙壁容易发霉。|In the rainy season humidity often passes 80%: laundry dries slowly and walls grow mould.', '除湿机收集的水不能喝，但可以拿来冲厕所。|Do not drink the collected water, but you can flush the toilet with it.'],
    safety: '机器运转时不要倾斜或搬动，水箱满了请大人先关电再倒水；出风口不要盖衣服。|Do not tilt or move it while running. When the tank is full, an adult should switch off before emptying it. Never drape clothes over the air outlet.',
    quiz: [
      ['水箱里的水从哪里来？|Where does the water in the tank come from?', ['从空气里的水汽|From moisture in the air', '从水龙头|From the tap', '从插座|From the socket'], 0, '水汽碰到冷管就凝成水珠。|Moisture turns into drops on the cold coil.'],
      ['冰饮料杯外面为什么有水珠？|Why does an iced glass get wet outside?', ['杯子漏水|It leaks', '空气里的水汽遇冷凝结|Moisture in the air condenses', '有人洒水|Someone splashed it'], 1, '除湿机用的就是这个道理。|A dehumidifier uses exactly this effect.'],
      ['湿度大约多少最舒服？|Which humidity feels best?', ['5%', '95%', '50%'], 2, '约40–60%最舒服，也不容易发霉。|About 40–60% feels best and keeps mould away.']
    ],
    wiki: ['Dehumidifier', '除濕機'], media: 'dehumidifier household',
    ctrl: { n: '目标湿度|Target humidity', min: 40, max: 80, step: 5, val: 50, unit: '%' },
    out: function (v) { var w = Math.max(0, (85 - v) / 45); return [['每天除水|Water per day', (Math.round(w * 160) / 10) + ' L'], ['功率|Power', Math.round(120 + w * 200) + ' W'], ['房间|Room', v <= 45 ? '很干爽|very dry' : v <= 60 ? '舒服|comfortable' : '还是潮|still damp']]; },
    chain: ['电能|Electricity', '压缩机|Compressor', '冷凝成水|Condensing', '干爽空气|Dry air'],
    view: { cam: [-2.2, 2.5, 5.9], at: [0.15, 1.4, 0] },
    steps: [
      { c: '房间湿度85%，衣服一直不干。空气里的蓝点就是水汽。插上除湿机。|Humidity is 85% and the shirt will not dry. The blue dots are moisture. Plug in the dehumidifier.', chain: 0 },
      { c: '电流带动底部的压缩机，推动制冷剂：一组管子变冷（蓝），一组变热（红）。|Current drives the compressor at the bottom. It pumps refrigerant so one coil turns cold (blue) and one hot (red).', chain: 1, xray: true, cam: [-3.3, 1.9, 2.9], at: [-0.35, 1.2, 0] },
      { c: '风扇吸进湿空气，水汽碰到冷管变成水珠，滴进水箱。|A fan draws in damp air. Moisture turns to drops on the cold coil and falls into the tank.', chain: 2, xray: true, cam: [-3.2, 2.2, 3.1], at: [-0.35, 1.35, 0.1] },
      { c: '变干的空气经过热管，暖暖地从顶部吹出来。|The dry air passes the hot coil and leaves warm at the top.', chain: 3, xray: true, cam: [-3.9, 3.3, 2.6], at: [-0.2, 1.7, 0] },
      { c: '湿度数字往下降，水箱的水往上升，衣服也干了。|The humidity number falls, the water rises and the shirt dries.', chain: 3 }
    ],
    sound: 'hum',
    build: function (K, S) {
      var M = K.m, wt = M.white(), gy = M.plastic('#717e8c');
      K.room('room', { wall: -1.9, paint: '#d5dfe2', floor: '#c49a6b' });
      var A = K.group([-0.45, 0, -0.1], { ry: 0.45 });
      K.box(1.4, 2.5, 0.96, wt, [0, 1.33, 0], { p: A, r: 0.16, shell: true });
      K.box(1.2, 0.08, 0.8, gy, [0, 0.05, 0], { p: A });
      K.box(1.14, 0.98, 0.03, M.plastic('#cfd8de'), [0, 1.62, 0.475], { p: A, r: 0.012, shell: true });
      for (var i = 0; i < 9; i++) K.box(1.02, 0.045, 0.03, M.matte('#38424d'), [0, 1.22 + i * 0.1, 0.49], { p: A, r: 0.01, shell: true });
      for (i = 0; i < 9; i++) K.box(0.05, 0.02, 0.46, M.matte('#38424d'), [-0.44 + i * 0.11, 2.578, -0.08], { p: A, r: 0, shell: true });
      /* display */
      var hum = 85, lvl = 0.05;
      K.screen(0.6, 0.26, function (g, W, HH, s) {
        g.fillStyle = '#10212b'; g.fillRect(0, 0, W, HH); g.fillStyle = s.on ? '#7df0ff' : '#ffb35c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + HH * 0.72 + 'px system-ui';
        g.fillText(Math.round(hum) + '%', W / 2, HH / 2 + 5);
      }, [0, 2.31, 0.485], { p: A });
      /* bucket with a clear front */
      K.box(1.14, 0.76, 0.02, M.glass('#bfe2f5', 0.42), [0, 0.66, 0.485], { p: A, r: 0.008 });
      K.box(0.36, 0.05, 0.05, gy, [0, 0.96, 0.51], { p: A });
      var tray = K.group([0, 0.3, 0.27], { p: A }); K.box(1.12, 0.72, 0.4, M.glass('#e3f3fb', 0.2), [0, 0.36, 0], { p: tray, r: 0.03 });
      var wg = new T.BoxGeometry(1.08, 1, 0.38); wg.translate(0, 0.5, 0);
      var wat = K.mesh(wg, M.water(0.75), [0, 0.015, 0], { p: tray });
      var win = new T.PlaneGeometry(1.06, 1); win.translate(0, 0.5, 0);
      var wf = K.mesh(win, M.water(0.8), [0, 0.3, 0.5], { p: A, cast: false });
      /* compressor, coils, fan */
      K.cyl(0.2, 0.2, 0.42, M.gloss('#262b33'), [-0.3, 0.42, -0.22], { p: A }); K.ball(0.2, M.gloss('#262b33'), [-0.3, 0.63, -0.22], { p: A, s: [1, 0.55, 1] });
      var cold = serp(-0.5, 0.5, 1.2, 2.05, 7, 0.26), warm = serp(0.5, -0.5, 2.05, 1.2, 7, 0.02);
      var cm = M.metal('#5ab4ee', { own: true }), hm = M.metal('#c96a4a', { own: true }); cm.emissive = new T.Color('#1b7fe0'); hm.emissive = new T.Color('#ff3b1f');
      K.tube(cold, 0.035, cm, { p: A, seg: 200 }); K.tube(warm, 0.035, hm, { p: A, seg: 200 });
      for (i = 0; i < 20; i++) { K.box(0.006, 0.95, 0.1, M.metal('#cfe3f2'), [-0.475 + i * 0.05, 1.63, 0.26], { p: A, r: 0, cast: false }); K.box(0.006, 0.95, 0.1, M.metal('#efd6c8'), [-0.475 + i * 0.05, 1.63, 0.02], { p: A, r: 0, cast: false }); }
      K.tube([[-0.3, 0.72, -0.22], [-0.45, 0.95, -0.1], [-0.58, 1.6, 0.0], [-0.56, 2.05, 0.02], [0.5, 2.12, 0.02], [0.5, 2.05, 0.02]], 0.028, M.copper(), { p: A });
      K.tube([[0.5, 2.05, 0.26], [0.6, 1.6, 0.15], [0.5, 0.9, -0.1], [0.1, 0.6, -0.25], [-0.12, 0.5, -0.22]], 0.028, M.copper(), { p: A });
      var fan = K.blades(5, 0.08, 0.42, 0.36, 0.55, M.plastic('#8fa6b8'), [0, 1.65, -0.18], { p: A });
      var motor = K.motor([0, 1.65, -0.34], { p: A, r: 0.15, len: 0.16, bare: true });
      K.pcb(0.7, 0.2, [0.1, 2.32, 0.3], { p: A, rx: Math.PI / 2 });
      mains(K, S, [-1.6, 0.85, -1.84], [[-1.6, 0.3, -1.6], [-1.5, 0.05, -1.3], [-1.0, 0.05, -0.9], [-0.75, 0.3, -0.6]]);
      inner(K, S, [[0, 0.3, -0.46], [-0.1, 0.35, -0.3], [-0.3, 0.45, -0.22]], { p: A, n: 5 });
      inner(K, S, [[0, 0.3, -0.46], [0.6, 0.6, -0.4], [0.6, 2.2, -0.1], [0.1, 2.32, 0.4], [0, 1.9, -0.3], [0, 1.65, -0.34]], { p: A, n: 16 });
      inner(K, S, [[-0.3, 0.72, -0.22], [-0.45, 0.95, -0.1], [-0.58, 1.6, 0.0], [-0.56, 2.05, 0.02]].concat(warm), { p: A, n: 40, color: '#ff4a2a', sharp: false });
      inner(K, S, cold.concat([[0.6, 1.6, 0.15], [0.5, 0.9, -0.1], [0.1, 0.6, -0.25], [-0.12, 0.5, -0.22]]), { p: A, n: 40, color: '#1e90ff', sharp: false });
      var w = function () { return (85 - S.v) / 45; }, ph = 0;
      /* damp air: moisture dots all over the room; when on they stream to the inlet */
      K.particles(150, '#3d93d8', 0.085, function (i, v) {
        var damp = (hum - 30) / 55;
        if (H.rnd(i + 60) > damp) return false;
        var fx = -1.7 + H.rnd(i) * 3.6, fy = 0.4 + H.rnd(i + 1) * 2.9, fz = 0.6 + H.rnd(i + 2) * 1.0;
        if (!S.on || i % 3 === 0) return v.set(fx + Math.sin(S.t * 0.6 + i) * 0.1, fy + Math.cos(S.t * 0.5 + i) * 0.1, fz);
        var u = H.frac(ph + H.rnd(i + 3)), e = u * u;
        v.set(H.lerp(fx, -0.25 + (H.rnd(i + 5) - 0.5) * 0.7, e), H.lerp(fy, 1.62 + (H.rnd(i + 6) - 0.5) * 0.8, e), H.lerp(fz, 0.33, e));
      }, { tex: 'drop', o: 0.75 });
      K.particles(36, '#4db0ff', 0.12, function (i, v) {
        if (!S.xray || i > 36 * S.k * w() + 0.5 || S.k < 0.05) return false;
        var u = H.frac(S.t * (0.35 + H.rnd(i) * 0.2) + H.rnd(i + 2)), y0 = 1.2 + H.rnd(i + 4) * 0.8, end = 0.34 + lvl * 0.62;
        v.set((H.rnd(i + 7) - 0.5) * 0.95, u < 0.45 ? H.lerp(y0, 1.12, u / 0.45) : H.lerp(1.12, end, Math.pow((u - 0.45) / 0.55, 2)), 0.32);
      }, { p: A, tex: 'drop' });
      K.wind([0, 2.6, -0.08], [0, 1, 0.15], function () { return S.k * w() * 0.9; }, { p: A, n: 34, spread: 0.36, len: 1.1, fan: 0.6, color: '#f08a3c' });
      K.wind([0, 1.65, 1.5], [0, 0, -1], function () { return S.k * w() * 0.5; }, { p: A, n: 20, spread: 0.6, len: 1.0, fan: -0.2, color: '#5aa9e6' });
      /* a shirt on a stand that dries */
      var sm = M.matte('#3f7f6a', { own: true }), r = K.group([1.0, 0, 0.35], { ry: -0.35 });
      K.rod([0, 0, 0], [0, 2.25, 0], 0.03, M.wood('#c9a06c'), { p: r }); K.cyl(0.3, 0.34, 0.06, M.wood('#a97c4a'), [0, 0.03, 0], { p: r });
      K.tube([[-0.38, 1.93, 0], [0, 2.1, 0], [0.38, 1.93, 0]], 0.025, M.wood('#c9a06c'), { p: r });
      var shirt = K.extrude([[-0.16, 2.05], [-0.42, 1.95], [-0.72, 1.5], [-0.54, 1.38], [-0.38, 1.6], [-0.4, 0.8], [0.4, 0.8], [0.38, 1.6], [0.54, 1.38], [0.72, 1.5], [0.42, 1.95], [0.16, 2.05], [0, 1.95]], 0.12, sm, [0, 0, 0.02], { p: r, bevel: 0.04 });
      K.particles(8, '#5ab0f0', 0.09, function (i, v) { if (hum < 62) return false; var u = H.frac(S.t * 0.4 + i / 8); v.set(1.0 + (H.rnd(i) - 0.5) * 0.7, 0.78 - u * u * 0.75, 0.42); }, { tex: 'drop' });
      var ang = 0, wetC = new T.Color('#2f7d66'), dryC = new T.Color('#7fd8b4');
      K.on(function () {
        var q = S.k * w();
        if (!S.on) { hum = 85; lvl = 0.05; } else { hum += (S.v - hum) * Math.min(1, S.dt * 0.22); if (S.v < hum + 1 || lvl < 0.1) lvl = Math.min(0.92, lvl + S.dt * 0.06 * w()); }
        wat.scale.y = lvl * 0.66; wf.scale.y = lvl * 0.68;
        ang -= S.dt * q * 14; fan.rotation.z = ang; motor.run(ang, S.k);
        cm.emissiveIntensity = S.k * 0.5; hm.emissiveIntensity = S.k * 0.5;
        sm.color.copy(wetC).lerp(dryC, H.clamp((85 - hum) / 35)); shirt.rotation.x = Math.sin(S.t * 1.5) * 0.02;
      });
      K.label('冷管|Cold coil', [-0.75, 1.75, 0.35], { xray: true });
      K.label('热管|Hot coil', [-0.3, 2.2, -0.15], { xray: true, from: 1 });
      K.label('压缩机|Compressor', [-0.85, 0.5, -0.15], { xray: true, to: 1 });
      K.label('水箱|Water tank', [-0.2, 0.45, 0.45], { from: 2 });
      K.label('湿衣服|Wet shirt', [1.0, 2.4, 0.4], { to: 0 });
    }
  });

  H.item({
    id: 'humidifier', room: 'air', e: '💨', n: '加湿器|Humidifier',
    what: '把水变成很细的雾，让太干燥的空气变湿润，喉咙和皮肤比较舒服。|It turns water into very fine mist so that dry air becomes moist and kinder to throat and skin.',
    how: '常见的是超声波加湿器。底座里有一片小圆片，叫压电陶瓷片。电路让它每秒振动一百多万次，快得听不见。振动把水面顶起一个小喷泉，甩出比头发丝还细的小水珠，小风扇再把它们吹上去，就成了凉凉的白雾。|Most home humidifiers are ultrasonic. In the base is a small disc of piezo ceramic. The circuit makes it vibrate over a million times a second, far too fast to hear. The vibration pushes up a tiny fountain and throws off droplets finer than a hair, and a small fan lifts them out as cool white mist.',
    nums: [['功率|Power', '约 20–35 W|about 20–35 W'], ['振动频率|Vibration', '约 1.7 MHz（每秒170万次）|about 1.7 MHz (1.7 million a second)'], ['出雾量|Mist', '约 200–350 毫升/小时|about 200–350 ml per hour'], ['舒服的湿度|Comfortable humidity', '约 40–60%|about 40–60%']],
    year: 1880, place: ['法国巴黎|Paris, France', 48.86, 2.35],
    hist: '居里兄弟（雅克和皮埃尔）发现，压一压某些晶体会产生电；反过来通电，它们就会振动。这种“压电效应”后来被用在超声波加湿器里。|The brothers Jacques and Pierre Curie found that squeezing certain crystals makes electricity. Give them electricity instead, and they vibrate. This “piezoelectric effect” was later used in ultrasonic humidifiers.',
    facts: ['马来西亚通常已经很潮湿，只有长时间开冷气时才可能需要加湿器。|Malaysia is usually humid enough. You may only want a humidifier after long hours of air conditioning.', '加湿器的白雾是凉的小水珠，不是烧开的蒸汽。|The white mist is cool droplets, not steam from boiling water.'],
    safety: '每天换水、常清洗，脏水会把细菌喷到空气里。不要对着插座和电器喷雾，也不要加精油，除非说明书允许。|Change the water daily and clean it often, since dirty water sprays germs into the air. Do not aim the mist at sockets, and add no oils unless the manual allows it.',
    quiz: [
      ['超声波加湿器怎样造雾？|How does an ultrasonic humidifier make mist?', ['把水烧开|It boils the water', '小圆片飞快振动|A small disc vibrates very fast', '用扇子扇冰|It fans ice'], 1, '振动把水甩成很细的水珠。|The vibration throws off very fine droplets.'],
      ['白雾摸起来是？|How does the mist feel?', ['凉凉的|Cool', '滚烫的|Boiling hot', '黏黏的|Sticky'], 0, '它是小水珠，不是热蒸汽。|It is tiny drops, not hot steam.'],
      ['为什么要每天换水？|Why change the water every day?', ['为了省电|To save power', '水会变重|Water gets heavier', '避免细菌喷到空气中|To avoid spraying germs'], 2, '不干净的水会变成不干净的雾。|Dirty water makes dirty mist.']
    ],
    wiki: ['Humidifier', '加濕器'], media: 'ultrasonic humidifier mist',
    ctrl: { n: '雾量|Mist level', min: 0, max: 4, step: 1, val: 2, names: ['关|Off', '小|Low', '中|Medium', '大|High', '最大|Maximum'] },
    out: function (v) { return [['出雾量|Mist', v * 80 + ' ml/h'], ['功率|Power', (v ? 8 + v * 5 : 0) + ' W'], ['一箱水可用|One tank lasts', v ? Math.round(2400 / (v * 80)) + ' 小时|' + Math.round(2400 / (v * 80)) + ' hours' : '—']]; },
    chain: ['电能|Electricity', '超声振动|Ultrasonic vibration', '细小水珠|Tiny droplets', '湿润空气|Moist air'],
    view: { cam: [1.7, 2.7, 6.0], at: [0.15, 1.65, 0] },
    steps: [
      { c: '电流从插座进入加湿器的底座，水箱里装着干净的水。|Current enters the base. The tank above holds clean water.', chain: 0, cam: [0.6, 2.3, 6.4], at: [-0.05, 1.5, -0.2] },
      { c: '电路板让小圆片飞快地振动，每秒一百多万次，我们听不见。|The circuit makes a small disc vibrate over a million times a second. We cannot hear it.', chain: 1, xray: true, cam: [0.7, 1.5, 3.4], at: [-0.1, 0.5, 0] },
      { c: '振动穿过水，把水面顶起来，甩出很细很细的水珠。|The vibration travels through the water, pushes up the surface and throws off very fine droplets.', chain: 2, xray: true, cam: [0.6, 1.5, 3.4], at: [-0.1, 0.7, 0] },
      { c: '底座里的小风扇把水珠沿着中间的管子吹上去。|A little fan in the base lifts the droplets up the tube in the middle.', chain: 2, xray: true, cam: [1.3, 2.3, 4.6], at: [0, 1.4, 0] },
      { c: '凉凉的白雾飘进房间，空气变湿润，植物也喜欢。|Cool white mist drifts into the room. The air gets moister, and the plant likes it too.', chain: 3 }
    ],
    sound: 'water', loud: function (S) { return S.k * S.v / 14; },
    build: function (K, S) {
      var M = K.m, wt = M.white();
      K.room('desk', { wall: -1.7, paint: '#6f93a8', top: '#b98a5c' });
      var A = K.group([-0.2, 0, 0]);
      /* base */
      K.lathe([[0.02, 0], [0.78, 0], [0.84, 0.06], [0.86, 0.3], [0.82, 0.52], [0.78, 0.56]], wt, null, { p: A, shell: true });
      var ringM = M.glow('#4fd1ff', 0.1); K.torus(0.8, 0.022, ringM, [0, 0.57, 0], { p: A, rx: Math.PI / 2 });
      var knob = K.group([0, 0.28, 0.86], { p: A }); K.cyl(0.13, 0.14, 0.09, M.metal('#cdd5dc'), null, { p: knob, rx: Math.PI / 2, shell: true }); K.box(0.025, 0.09, 0.02, M.black(), [0, 0.06, 0.05], { p: knob, r: 0 });
      /* clear drop-shaped tank with water in it */
      K.lathe([[0.76, 0.6], [0.83, 0.7], [0.84, 1.0], [0.76, 1.45], [0.56, 1.95], [0.36, 2.25], [0.24, 2.36]], M.glass('#d6efff', 0.3), null, { p: A });
      K.lathe([[0.24, 2.34], [0.26, 2.4], [0.2, 2.52], [0.12, 2.56]], wt, null, { p: A });
      var wm = M.water(0.6), wat = K.group([0, 0.62, 0], { p: A });
      K.lathe([[0.74, 0], [0.8, 0.1], [0.81, 0.38], [0.74, 0.8], [0.66, 1.0]], wm, null, { p: wat });
      var top = K.mesh(new T.RingGeometry(0.14, 0.665, 40, 1), wm, [0, 1.0, 0], { p: wat, rx: -Math.PI / 2 });
      K.cyl(0.13, 0.13, 1.85, M.glass('#ffffff', 0.35), [0, 1.52, 0], { p: A, open: true });
      K.bubbles([-0.2 + 0.45, 0.7, 0.2], 0.12, 0.8, function () { return S.k * S.v / 8; }, { n: 24, size: 0.09 });
      /* basin with the disc, inside the base */
      K.lathe([[0.02, 0.16], [0.36, 0.16], [0.4, 0.2], [0.4, 0.5]], M.glass('#ffffff', 0.35), null, { p: A });
      var bw = K.liquid([0, 0.17, 0], 0.36, 0.3, null, { p: A });
      var dm = M.glow('#ffc24a', 0.1); dm.metalness = 0.6;
      var disc = K.cyl(0.15, 0.15, 0.03, dm, [0, 0.2, 0], { p: A }); K.torus(0.16, 0.022, M.metal(), [0, 0.2, 0], { p: A, rx: Math.PI / 2 });
      K.waves([-0.2, 0.22, 0], { axis: 'y', r0: 0.1, r1: 0.34, n: 5, move: [0, 0.26, 0], color: '#ff9f1a', speed: 1.8, when: function () { return S.on && S.xray && S.v > 0; } });
      K.pcb(0.55, 0.42, [-0.42, 0.09, 0.18], { p: A });
      var fan = K.blades(5, 0.03, 0.15, 0.13, 0.6, M.plastic('#4f86c6'), [0.6, 0.24, 0], { p: A, ry: 0.0 });
      var fg = K.group([0.58, 0.24, 0], { p: A, rx: -Math.PI / 2 }); fg.add(fan); fan.position.set(0, 0, 0);
      K.box(0.36, 0.05, 0.36, M.black(), [0.58, 0.12, 0], { p: A }); K.torus(0.17, 0.02, M.black(), [0.58, 0.24, 0], { p: A, rx: Math.PI / 2 });
      mains(K, S, [-1.45, 0.85, -1.64], [[-1.45, 0.3, -1.45], [-1.4, 0.05, -1.1], [-1.15, 0.05, -0.75], [-0.85, 0.08, -0.5]], function (s) { return s.v > 0; });
      inner(K, S, [[-0.6, 0.08, -0.5], [-0.55, 0.12, -0.2], [-0.42, 0.14, 0.18], [-0.15, 0.14, 0.12], [0, 0.17, 0]], { p: A, n: 8 });
      inner(K, S, [[-0.42, 0.14, 0.18], [0, 0.1, 0.45], [0.45, 0.12, 0.3], [0.58, 0.15, 0]], { p: A, n: 7 });
      /* tiny fountain and droplets going up the tube */
      K.particles(90, '#1f8fe6', 0.06, function (i, v) {
        if (!S.xray || i > 70 * S.k * S.v / 4) return false;
        var u = H.frac(S.t * 1.3 + H.rnd(i)), a = H.rnd(i + 3) * 6.283, r = u * 0.22 * H.rnd(i + 5);
        v.set(-0.2 + Math.cos(a) * r, 0.44 + u * 1.0 - u * u * 0.9, Math.sin(a) * r);
      }, { tex: 'drop' });
      K.particles(80, '#ffffff', 0.13, function (i, v) {
        if (i > 80 * S.k * S.v / 4 || S.k < 0.03) return false;
        var u = H.frac(S.t * (0.4 + H.rnd(i) * 0.2) + H.rnd(i + 1)), a = H.rnd(i + 3) * 6.283 + u * 5;
        v.set(-0.2 + Math.cos(a) * 0.08, 0.6 + u * 1.95, Math.sin(a) * 0.08);
      }, { o: 0.8 });
      K.steam([-0.2, 2.55, 0], function () { return S.k * S.v / 4; }, { n: 220, r: 0.34, h: 1.4, size: 0.6, o: 0.45 });
      /* mist rolling over towards the plant */
      K.particles(60, '#ffffff', 0.4, function (i, v) {
        if (i > 60 * S.k * S.v / 4 || S.step < 4) return false;
        var u = H.frac(S.t * (0.14 + H.rnd(i) * 0.08) + H.rnd(i + 2)), z = (H.rnd(i + 5) - 0.5) * 0.7;
        v.set(-0.15 + u * 1.7, 2.7 + Math.sin(u * 2.6) * 0.65 - u * 1.3, z + Math.sin(S.t + i) * 0.1);
      }, { o: 0.3 });
      var lv = plant(K, [1.2, 0, 0.35], 1.05, '#e8e0d2');
      var a1 = 0, lev = 1;
      K.on(function () {
        var q = S.k * S.v / 4;
        a1 += S.dt * q * 25; fan.rotation.z = a1;
        disc.position.y = 0.2 + (q > 0.02 ? Math.sin(S.t * 90) * 0.012 : 0); dm.emissiveIntensity = 0.1 + q * 1.1; ringM.emissiveIntensity = 0.08 + (S.on && S.v ? 1.1 : 0);
        bw.set(0.26 + q * 0.03, q * 0.035, S.t * 2); knob.rotation.z = -S.v * 0.6;
        lev = Math.max(0.55, S.on ? lev - S.dt * q * 0.012 : 1); wat.scale.y = lev;
        lv.forEach(function (l, i) { l.rotation.x = Math.sin(S.t * 1.2 + i) * 0.03; });
      });
      K.label('水箱|Water tank', [0.6, 1.25, 0.3], { from: 0, to: 0 });
      K.label('振动圆片|Vibrating disc', [0.32, 0.5, 0.15], { xray: true });
      K.label('小风扇|Little fan', [0.42, 0.3, 0.1], { xray: true, from: 3 });
      K.label('凉雾|Cool mist', [-0.5, 3.1, 0], { from: 4 });
    }
  });

  H.item({
    id: 'air-purifier', room: 'air', e: '🍃', n: '空气净化器|Air purifier',
    what: '用风扇把脏空气吸进来，经过几层滤网，再把干净空气吹出去。|A fan pulls dirty air in, passes it through several filters and blows clean air out.',
    how: '空气从四周的小孔进来，先过粗滤网，挡住头发和大灰尘；再过HEPA滤网，它由乱七八糟的细纤维折叠而成，能抓住烟雾、花粉这样的细小微粒；最后是活性炭，它有数不清的小孔，会吸住异味。顶部的风扇把干净空气吹回房间。|Air enters through the holes all round. A coarse net stops hair and fluff. Next, a HEPA filter, a folded mat of tangled fibres, catches fine particles such as smoke and pollen. Last comes activated carbon, whose countless tiny pores trap smells. The fan at the top blows the clean air back into the room.',
    nums: [['功率|Power', '约 5–60 W|about 5–60 W'], ['HEPA过滤率|HEPA capture', '0.3微米微粒 ≥99.97%（H13类）|≥99.97% at 0.3 micron (true HEPA)'], ['PM2.5', '比头发细约 25–30 倍|about 25–30 times thinner than a hair'], ['换滤网|New filter', '约 6–12 个月|about every 6–12 months']],
    year: 1907, place: ['美国伯克利|Berkeley, USA', 37.87, -122.27],
    hist: '加州大学的科特雷尔（Frederick Cottrell）用高压静电除去工厂的烟雾，是早期用电净化空气的方法。家里常见的HEPA滤网则来自1940年代为原子研究开发的高效滤纸。|Frederick Cottrell of the University of California removed factory smoke with high-voltage static electricity, an early way to clean air by electric power. Today’s HEPA filters grew from high-efficiency filter paper made for atomic research in the 1940s.',
    facts: ['烟霾天时，把门窗关好，净化器才来得及把空气弄干净。|On hazy days close doors and windows so the purifier can keep up.', '净化器只抓微粒和异味，不会增加氧气，所以天气好时还是要开窗。|A purifier catches particles and smells but adds no oxygen, so open the windows when the air outside is good.'],
    safety: '不要堵住进风孔，也不要把水或玩具放进顶部出风口；换滤网前请大人先拔插头。|Do not block the air holes or drop water or toys into the top. An adult should unplug it before changing the filter.',
    quiz: [
      ['哪一层抓住最细的微粒？|Which layer catches the finest particles?', ['HEPA滤网|The HEPA filter', '外壳|The casing', '电线|The cable'], 0, '乱纤维像迷宫，细微粒跑不掉。|Its tangled fibres are a maze that fine particles cannot escape.'],
      ['活性炭负责什么？|What is the activated carbon for?', ['发光|Light', '吸住异味|Trapping smells', '加热|Heating'], 1, '它的小孔能吸住气味分子。|Its tiny pores hold on to smell molecules.'],
      ['烟霾天该怎样用？|How should you use it on a hazy day?', ['打开所有窗|Open all windows', '放到屋外|Put it outdoors', '关好门窗再开机|Close up, then switch it on'], 2, '不然脏空气会不断进来。|Otherwise dirty air keeps coming in.']
    ],
    wiki: ['Air purifier', '空气净化器'], media: 'air purifier HEPA filter',
    ctrl: { n: '风速档位|Fan speed', min: 0, max: 4, step: 1, val: 2, names: ['关|Off', '睡眠|Sleep', '中|Medium', '强|High', '最强|Turbo'] },
    out: function (v) { return [['每小时净化|Cleaned per hour', [0, 80, 180, 300, 420][v] + ' m³'], ['功率|Power', [0, 6, 15, 32, 50][v] + ' W'], ['小房间变干净|Small room clean in', v ? '约 ' + [0, 45, 20, 12, 9][v] + ' 分钟|about ' + [0, 45, 20, 12, 9][v] + ' min' : '—']]; },
    chain: ['电能|Electricity', '风扇转动|Fan turns', '层层过滤|Filtering', '干净空气|Clean air'],
    view: { cam: [-1.6, 2.7, 6.1], at: [0.1, 1.5, 0] },
    steps: [
      { c: '房间里有灰尘、花粉和烟。光圈是红色，表示空气不好。|The room holds dust, pollen and smoke. The ring glows red: bad air.', chain: 0 },
      { c: '通电后，上面的马达带动风轮，把空气往上抽。|With power on, the motor near the top turns a fan wheel that draws air upwards.', chain: 1, xray: true, cam: [-1.9, 3.6, 2.7], at: [-0.2, 2.0, 0] },
      { c: '脏空气从四周的小孔进来：粗网挡大灰尘，白色HEPA抓细微粒，黑色活性炭吸异味。|Dirty air comes in all round: the net stops big dust, the white HEPA catches fine particles and the black carbon traps smells.', chain: 2, xray: true, cam: [-1.2, 2.0, 3.5], at: [-0.15, 1.1, 0] },
      { c: '微粒都被留在滤网上，穿过去的只有干净空气。|Particles stay on the filter. Only clean air gets through.', chain: 2, xray: true, cam: [1.4, 1.9, 3.0], at: [-0.15, 1.2, 0] },
      { c: '干净空气从顶部吹出来，光圈由红变绿，猫咪也舒服。|Clean air rises from the top, the ring turns from red to green, and the cat is happy.', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m, wt = M.white(), i, a;
      K.room('room', { wall: -1.9, paint: '#e4e4da', floor: '#c9a27a' });
      var X = -0.25, A = K.group([X, 0, 0]);
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
      g.fillStyle = '#eceff1'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4b5661'; [[16, 16], [48, 48], [48, 16], [16, 48]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], 5, 9, 0, 0, 7); g.fill(); });
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(26, 11);
      K.cyl(0.7, 0.68, 0.1, M.plastic('#5e6a75'), [0, 0.05, 0], { p: A, shell: true });
      K.cyl(0.72, 0.72, 1.6, new T.MeshStandardMaterial({ map: tx, roughness: 0.45 }), [0, 0.9, 0], { p: A, open: true, shell: true, seg: 56 });
      K.lathe([[0.72, 1.7], [0.735, 1.74], [0.735, 2.42], [0.7, 2.5], [0.6, 2.52]], wt, null, { p: A, shell: true });
      var rm = M.glow('#ff3b30', 0.9); K.torus(0.738, 0.03, rm, [0, 1.8, 0], { p: A, rx: Math.PI / 2 });
      /* top grille */
      for (i = 1; i <= 5; i++) K.torus(0.6 * i / 5, 0.014, M.plastic('#5e6a75'), [0, 2.51, 0], { p: A, rx: Math.PI / 2, shell: true });
      for (i = 0; i < 12; i++) { a = i / 12 * Math.PI; K.box(1.2, 0.02, 0.02, M.plastic('#5e6a75'), [0, 2.5, 0], { p: A, ry: a, r: 0, shell: true }); }
      K.cyl(0.6, 0.6, 0.02, M.matte('#2c343c'), [0, 2.36, 0], { p: A, shell: true });
      var aq = 160;
      K.screen(0.5, 0.26, function (g, W, HH, s) {
        g.fillStyle = '#101820'; g.fillRect(0, 0, W, HH); g.fillStyle = aq > 100 ? '#ff6a5c' : aq > 50 ? '#ffc94d' : '#5df08e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + HH * 0.7 + 'px system-ui';
        g.fillText(Math.round(aq), W / 2, HH / 2 + 4);
      }, [0, 2.12, 0.745], { p: A });
      /* filters, each opened a little at the front so the next one shows */
      function part(r0, h, mat, open, seg) { return K.lathe([[r0, 0.16], [r0, 0.16 + h]], mat, null, { p: A, start: open / 2, arc: Math.PI * 2 - open, seg: seg || 40 }); }
      var net = new T.MeshBasicMaterial({ color: '#5a6d7d', wireframe: true, transparent: true, opacity: 0.55 });
      K.mesh(new T.CylinderGeometry(0.62, 0.62, 1.45, 60, 22, true, 0.55, Math.PI * 2 - 1.1), net, [0, 0.89, 0], { p: A, cast: false });
      var hp = new T.BufferGeometry(), ps = [], ix = [], N = 120, op = 1.5;
      for (i = 0; i <= N; i++) { a = op / 2 + (Math.PI * 2 - op) * i / N; var r = i % 2 ? 0.54 : 0.43; ps.push(Math.sin(a) * r, 0.17, Math.cos(a) * r, Math.sin(a) * r, 1.6, Math.cos(a) * r); if (i < N) { var b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
      hp.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); hp.setIndex(ix); hp = hp.toNonIndexed(); hp.computeVertexNormals();
      K.mesh(hp, new T.MeshStandardMaterial({ color: '#fbfaf3', roughness: 0.9, side: T.DoubleSide, flatShading: true }), null, { p: A });
      part(0.34, 1.42, M.matte('#2a2d31'), 2.0);
      K.torus(0.44, 0.03, M.plastic('#4f9fd0'), [0, 1.62, 0], { p: A, rx: Math.PI / 2 }).scale.set(1.2, 1.2, 1); K.cyl(0.56, 0.56, 0.05, M.plastic('#4f9fd0'), [0, 0.14, 0], { p: A });
      /* fan wheel and motor */
      var wheel = K.group([0, 2.12, 0], { p: A });
      K.cyl(0.5, 0.5, 0.03, M.plastic('#3d7fae'), [0, -0.12, 0], { p: wheel });
      for (i = 0; i < 16; i++) { var bg = K.group(null, { p: wheel, ry: i / 16 * 6.283 }); K.box(0.2, 0.24, 0.02, M.plastic('#7cc3ea'), [0.38, 0, 0], { p: bg, r: 0, ry: 0.7 }); }
      var motor = K.motor([0, 1.84, 0], { p: A, r: 0.21, len: 0.24, axis: 'y', bare: true });
      K.pcb(0.3, 0.3, [0, 2.12, 0.5], { p: A, rx: Math.PI / 2 });
      mains(K, S, [-1.5, 0.85, -1.84], [[-1.5, 0.3, -1.6], [-1.45, 0.05, -1.3], [-1.1, 0.05, -0.85], [-0.75, 0.08, -0.5]], function (s) { return s.v > 0; });
      inner(K, S, [[-0.5, 0.08, -0.5], [-0.47, 0.5, -0.47], [-0.47, 1.7, -0.47], [-0.3, 2.0, 0.4], [0, 2.05, 0.6]], { p: A, n: 14 });
      inner(K, S, [[0, 2.05, 0.6], [0.1, 1.9, 0.4], [0.17, 1.84, 0], [0, 1.84, -0.17], [-0.17, 1.84, 0], [0, 1.84, 0.17]], { p: A, n: 8 });
      /* dirt: big fluff stops at the net, fine smoke at the HEPA */
      var ph = 0;
      function dirt(n, col, size, stop, seed) {
        K.particles(n, col, size, function (i, v) {
          if (H.rnd(i + seed) > 0.12 + (aq - 10) / 150) return false;
          var a = H.rnd(i + seed + 1) * 6.283, R = 0.95 + H.rnd(i + seed + 2) * 1.2, y = 0.3 + H.rnd(i + seed + 3) * 2.7, y1 = 0.3 + H.rnd(i + seed + 4) * 1.2;
          var sp = S.k * S.v, u = 0;
          if (S.on && S.v && i % 4) { u = H.frac(ph * (0.6 + H.rnd(i + seed + 6) * 0.5) + H.rnd(i + seed + 5)) * 1.35; if (!S.xray && u > 0.93) return false; u = Math.min(1, u); }
          var e = u * u, r = H.lerp(R, stop, e); a += u * 0.4;
          v.set(X + Math.sin(a) * r + (1 - u) * Math.sin(S.t * 0.7 + i) * 0.08, H.lerp(y, y1, e) + (1 - u) * Math.cos(S.t * 0.6 + i) * 0.08, Math.cos(a) * r);
        });
      }
      dirt(46, '#9a7348', 0.13, 0.64, 10); dirt(80, '#79828c', 0.075, 0.55, 300); dirt(40, '#c9a800', 0.1, 0.55, 600);
      K.particles(50, '#35b56a', 0.1, function (i, v) { /* clean air rising inside */
        if (!S.xray || S.k * S.v < 0.05) return false; var u = H.frac(ph * 0.8 + H.rnd(i)), a = H.rnd(i + 2) * 6.283; v.set(X + Math.sin(a) * 0.24, 0.3 + u * 1.5, Math.cos(a) * 0.24);
      });
      K.wind([X, 2.55, 0], [0, 1, 0], function () { return S.k * S.v / 4; }, { n: 50, spread: 0.45, len: 1.3, fan: 1.0, color: '#27a862' });
      var ct = cat(K, [1.05, 0, 0.75], Math.PI * 0.85, '#8d8f96', 0.85), ang = 0, cR = new T.Color('#ff3b30'), cY = new T.Color('#ffb300'), cG = new T.Color('#22c55e');
      K.on(function () {
        var sp = S.k * S.v; ph += S.dt * sp * 0.16;
        aq += ((S.on && S.v ? 12 : 160) - aq) * Math.min(1, S.dt * (S.on && S.v ? 0.1 * S.v : 0.5));
        ang -= S.dt * sp * 6; wheel.rotation.y = ang; motor.run(ang, S.k * (S.v > 0 ? 1 : 0));
        if (aq > 80) rm.color.copy(cY).lerp(cR, H.clamp((aq - 80) / 50)); else rm.color.copy(cG).lerp(cY, H.clamp((aq - 35) / 45));
        rm.emissive.copy(rm.color); ct.scale.y = 0.85 * (1 + Math.sin(S.t * 1.8) * 0.02);
      });
      K.label('粗滤网|Coarse net', [X - 0.75, 1.35, 0.1], { xray: true, from: 2 });
      K.label('HEPA滤网|HEPA filter', [X + 0.45, 1.0, 0.4], { xray: true, from: 2 });
      K.label('活性炭|Carbon', [X - 0.05, 0.5, 0.35], { xray: true, from: 2 });
      K.label('马达|Motor', [X, 1.8, 0.2], { xray: true, to: 1 });
      K.label('空气质量灯|Air quality ring', [X - 0.5, 1.8, 0.6], { from: 4 });
    }
  });

  H.item({
    id: 'fan-heater', room: 'air', e: '♨️', n: '暖风机|Fan heater',
    what: '电热丝发热，小风扇把热吹出来，能很快让人暖起来。|Electric heating wire gets hot and a small fan blows the heat out, so it warms you quickly.',
    how: '电流流过电阻很大的镍铬电热丝，电能变成热，丝变得又红又烫。后面的小风扇把冷空气吹过电热丝，空气变热后从前面出来。如果出风口被堵住、机身过热，温控开关会自动断电；机器翻倒时，防倾倒开关也会断电。|Current flows through nichrome wire, which resists it strongly, so electrical energy turns into heat and the wire glows red. A small fan behind pushes cool air past the wire and out of the front as warm air. If the outlet is blocked and it overheats, a thermal switch cuts the power; if it falls over, a tip-over switch does the same.',
    nums: [['功率|Power', '约 1000–2000 W|about 1000–2000 W'], ['电热丝|Heating wire', '数百°C，发红光|several hundred °C, glowing red'], ['出风温度|Air coming out', '约 60–90°C|about 60–90°C'], ['风扇本身|The fan alone', '约 20 W|about 20 W']],
    year: 1905, place: ['美国芝加哥|Chicago, USA', 41.88, -87.63],
    hist: '与霍斯金斯（William Hoskins）合作的马什（Albert Marsh）研制出镍铬合金电热丝：烧得通红也不容易坏。烤面包机、吹风机和暖风机都因此变得可行。|Working with William Hoskins, Albert Marsh developed nichrome alloy wire, which can glow red again and again without burning away. It made toasters, hair dryers and fan heaters practical.',
    facts: ['几乎所有电都会变成热，所以同样瓦数的电暖器，发出的热其实差不多。|Nearly all the electricity becomes heat, so heaters of the same wattage give about the same warmth.', '吹风机其实就是一个拿在手上的小暖风机。|A hair dryer is really a small fan heater you hold in your hand.'],
    safety: '离窗帘、床单和衣服至少1米，绝不能盖东西。直接插在墙上的插座，不要用拖板。睡觉和离开时要关掉。|Keep it at least 1 metre from curtains, bedding and clothes and never cover it. Plug it straight into the wall, not an extension lead. Switch off when you sleep or leave.',
    quiz: [
      ['电热丝为什么会热？|Why does the wire get hot?', ['里面有火|There is fire inside', '它阻挡电流，电变成热|It resists the current, turning it to heat', '太阳晒的|The sun heats it'], 1, '电阻大的地方，电能变成热。|Where resistance is high, electricity becomes heat.'],
      ['风扇的作用是什么？|What does the fan do?', ['把热吹出来|Blows the heat out', '发电|Makes electricity', '让丝变冷变蓝|Turns the wire blue'], 0, '没有风，热只会留在机器里。|Without the fan the heat would stay inside.'],
      ['翻倒时会怎样？|What happens if it falls over?', ['变得更热|It gets hotter', '放音乐|It plays music', '开关自动断电|A switch cuts the power'], 2, '防倾倒开关可以避免着火。|The tip-over switch helps prevent fires.']
    ],
    wiki: ['Fan heater', '暖風機'], media: 'fan heater electric',
    ctrl: { n: '档位|Setting', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '只吹风|Fan only', '低温|Low heat', '高温|High heat'] },
    out: function (v) { return [['功率|Power', [0, 20, 1000, 2000][v] + ' W'], ['出风温度|Air temperature', ['—', '28°C', '60°C', '85°C'][v]], ['电热丝|Wire', ['冷|cold', '冷|cold', '暗红|dull red', '亮橙红|bright orange-red'][v]]]; },
    chain: ['电能|Electricity', '热能|Heat', '风扇转动|Fan turns', '暖风|Warm air'],
    view: { cam: [-2.1, 2.2, 5.3], at: [0.15, 1.05, 0.15] },
    steps: [
      { c: '暖风机用的电很多，所以要直接插在墙上的插座。|A fan heater uses a lot of power, so it plugs straight into the wall.', chain: 0, cam: [-0.8, 2.0, 5.7], at: [-0.15, 1.05, -0.2] },
      { c: '电流先经过开关和安全温控器，再进入一圈圈的电热丝。|Current passes the switch and a safety thermostat, then enters the coiled heating wire.', chain: 1, xray: true, cam: [-2.5, 2.5, 3.1], at: [-0.35, 1.1, 0] },
      { c: '电热丝阻挡电流，电能变成热，丝烧得通红。|The wire resists the current. Electrical energy turns to heat and the wire glows red.', chain: 1, xray: true, cam: [-0.4, 1.7, 2.9], at: [-0.3, 1.1, 0] },
      { c: '后面的风扇把冷空气（蓝）吹过电热丝，变成暖空气（橙）。|The fan at the back blows cool air (blue) past the wire and it becomes warm air (orange).', chain: 2, xray: true, cam: [-4.0, 1.9, 1.5], at: [-0.1, 1.05, 0.05] },
      { c: '暖风吹到前面，猫咪舒服地趴着。记得离窗帘和被子远一点！|Warm air flows out and the cat is cosy. Keep heaters well away from curtains and bedding!', chain: 3 }
    ],
    sound: 'air',
    build: function (K, S) {
      var M = K.m, wt = M.plastic('#f2efe8'), dk = M.plastic('#444c57'), i, a;
      K.room('room', { wall: -1.8, paint: '#dfe6ee', floor: '#b98a5c' });
      var A = K.group([-0.4, 0, -0.15], { ry: 0.55 });
      /* rounded casing with a round mouth at the front */
      K.box(1.72, 0.14, 0.9, dk, [0, 0.1, 0], { p: A, r: 0.05, shell: true });
      var sh = new T.Shape(), w = 0.86, y0 = 0.16, y1 = 2.0, q = 0.4;
      sh.moveTo(-w + 0.12, y0); sh.lineTo(w - 0.12, y0); sh.quadraticCurveTo(w, y0, w, y0 + 0.12); sh.lineTo(w, y1 - q); sh.quadraticCurveTo(w, y1, w - q, y1); sh.lineTo(-w + q, y1); sh.quadraticCurveTo(-w, y1, -w, y1 - q); sh.lineTo(-w, y0 + 0.12); sh.quadraticCurveTo(-w, y0, -w + 0.12, y0);
      var ho = new T.Path(); ho.absarc(0, 1.0, 0.66, 0, 6.2832, true); sh.holes.push(ho);
      K.mesh(new T.ExtrudeGeometry(sh, { depth: 0.66, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 28 }), wt, [0, 0, -0.32], { p: A, shell: true });
      K.lathe([[0.655, -0.36], [0.655, 0.34]], M.metal('#aeb6bf'), [0, 1.0, 0], { p: A, rx: Math.PI / 2, shell: true });
      K.torus(0.68, 0.035, dk, [0, 1.0, 0.41], { p: A, shell: true });
      K.grille(0.67, [0, 1.0, 0.4], { p: A, spokes: 20, dome: 0.05, mat: M.metal('#5a626c'), wire: 0.007 });
      K.grille(0.66, [0, 1.0, -0.4], { p: A, spokes: 20, mat: M.metal('#5a626c'), wire: 0.007 });
      K.tube([[-0.42, 2.02, 0], [-0.38, 2.22, 0], [0.38, 2.22, 0], [0.42, 2.02, 0]], 0.055, dk, { p: A, shell: true });
      var knobs = [-0.5, 0.5].map(function (x, i) { var k = K.group([x, 1.83, 0.42], { p: A }); K.cyl(0.095, 0.105, 0.08, dk, null, { p: k, rx: Math.PI / 2, shell: true }); K.box(0.02, 0.08, 0.015, M.white(), [0, 0.04, 0.045], { p: k, r: 0 }); return k; });
      var ld = K.led([0, 1.84, 0.4], '#ff5a2a', 0.04, { p: A });
      /* heating coil wound on a mica cross */
      var el = K.group([0, 1.0, 0.16], { p: A });
      for (i = 0; i < 4; i++) K.box(1.2, 0.07, 0.02, M.matte('#d8cba8'), [0, 0, -0.03], { p: el, rz: i * Math.PI / 4, r: 0 });
      var wires = [0.2, 0.36, 0.52].map(function (R, j) {
        var pts = [], n = Math.round(R * 90), m;
        for (var k = 0; k <= n * 8; k++) { var u = k / (n * 8), t = u * 6.0, b = u * n * 6.283; pts.push([Math.cos(t) * (R + Math.cos(b) * 0.05), Math.sin(t) * (R + Math.cos(b) * 0.05), Math.sin(b) * 0.05]); }
        var mt = M.glow('#ff5a1f', 0); mt.metalness = 0.6;
        m = K.tube(pts, 0.013, mt, { p: el, seg: n * 8, sides: 5 }); return m;
      });
      var gl = K.glow([0, 1.0, 0.22], '#ff6a20', 2.6, { p: A });
      /* fan and motor behind */
      var fan = K.blades(5, 0.1, 0.58, 0.46, 0.55, M.plastic('#8fb4cf'), [0, 1.0, -0.12], { p: A }); K.ball(0.11, dk, null, { p: fan });
      var motor = K.motor([0, 1.0, -0.3], { p: A, r: 0.17, len: 0.16, bare: true });
      /* safety parts */
      K.box(0.16, 0.12, 0.12, M.plastic('#d9483b'), [0.66, 1.6, 0.1], { p: A }); K.box(0.2, 0.12, 0.14, M.plastic('#2b66b5'), [-0.6, 0.27, 0.0], { p: A });
      K.box(0.14, 0.2, 0.16, M.black(), [-0.5, 1.8, 0.25], { p: A });
      mains(K, S, [-1.6, 0.8, -1.74], [[-1.6, 0.3, -1.5], [-1.5, 0.05, -1.2], [-1.1, 0.05, -0.85], [-0.78, 0.1, -0.42]], function (s) { return s.v > 0; });
      var hotf = function () { return S.v > 1; };
      inner(K, S, [[-0.6, 0.12, -0.35], [-0.6, 0.27, 0], [-0.75, 1.0, 0.1], [-0.68, 1.6, 0.15], [-0.5, 1.8, 0.25]], { p: A, n: 9 });
      inner(K, S, [[-0.5, 1.8, 0.25], [0.3, 1.85, 0.2], [0.66, 1.6, 0.1], [0.62, 1.0, 0.16], [0.52, 1.0, 0.16]], { p: A, n: 10, alive: hotf });
      [0.52, 0.36, 0.2].forEach(function (R) { var p = []; for (var k = 0; k <= 18; k++) p.push([Math.cos(k / 18 * 6) * R, 1 + Math.sin(k / 18 * 6) * R, 0.16]); inner(K, S, p, { p: A, sharp: false, n: Math.round(R * 26), size: 0.17, alive: hotf }); });
      inner(K, S, [[-0.5, 1.8, 0.25], [-0.3, 1.6, -0.2], [0, 1.17, -0.3], [0.15, 1, -0.3], [0, 0.85, -0.3], [-0.15, 1, -0.3]], { p: A, n: 9 });
      var str = function () { return S.k * (S.v ? 0.55 + S.v * 0.12 : 0); }, wm;
      K.wind([0, 1.0, -1.2], [0, 0, 1], str, { p: A, n: 26, spread: 0.55, len: 0.85, fan: -0.1, color: '#2f8df5' });
      wm = K.wind([0, 1.0, 0.25], [0, 0, 1], str, { p: A, n: 60, spread: 0.52, len: 2.5, fan: 0.45, color: '#f0702a' });
      var hazeC = new T.Color('#f0702a'), coolC = new T.Color('#5aa9e6');
      var ct = cat(K, [1.05, 0, 1.0], Math.PI * 0.8, '#e39a4f', 0.9), ang = 0, heat = 0;
      var pl = pointLight(K, [0.1, 0.9, 0.7], '#ff7a35', 4);
      K.on(function () {
        var tg = S.on ? [0, 0, 0.55, 1][S.v] : 0; heat += (tg - heat) * Math.min(1, S.dt * 1.3);
        wires.forEach(function (m, i) { K.heat(m, heat); });
        gl.material.opacity = heat * 0.5; pl.intensity = heat * 0.9;
        ang -= S.dt * str() * 24; fan.rotation.z = ang; motor.run(ang, S.k * (S.v ? 1 : 0));
        wm.material.color.copy(coolC).lerp(hazeC, H.clamp(heat * 2));
        knobs[0].rotation.z = -S.v * 0.75; knobs[1].rotation.z = -heat * 1.6; ld.set(S.on && S.v > 0);
        ct.scale.y = 0.9 * (1 + Math.sin(S.t * 1.8) * 0.02);
      });
      K.label('电热丝|Heating wire', [-0.35, 1.75, 0.15], { xray: true, from: 1 });
      K.label('过热保护|Overheat cut-out', [0.3, 1.95, -0.2], { xray: true, to: 1 });
      K.label('防倾倒开关|Tip-over switch', [-0.8, 0.22, 0.25], { xray: true, to: 1 });
      K.label('风扇|Fan', [-0.75, 1.0, -0.2], { xray: true, from: 3 });
      K.label('暖风|Warm air', [0.6, 1.75, 0.9], { from: 4 });
    }
  });

  H.item({
    id: 'oil-heater', room: 'air', e: '🔥', n: '油汀取暖器|Oil-filled heater',
    what: '像一排金属片的电暖器，里面装着油。它安静、没有风，慢慢把整个房间变暖。|A heater like a row of metal fins, filled with oil. Silent and without a fan, it slowly warms the whole room.',
    how: '底部的电热棒把密封在里面的油加热。热油变轻往上升，把热传给金属片；放热后的油变凉变重，又沉回底部，再被加热，就这样自己循环。金属片面积很大，把热交给空气，暖空气往上飘。油不会烧掉，也不用添加。|An electric rod at the bottom heats the oil sealed inside. Hot oil is lighter, so it rises and gives its heat to the metal fins; cooled oil is heavier and sinks back to be heated again, so it circulates by itself. The large fins pass heat to the air and warm air drifts up. The oil is not burned and never needs topping up.',
    nums: [['功率|Power', '约 1000–2500 W|about 1000–2500 W'], ['热起来要|Warm-up time', '约 15–30 分钟|about 15–30 minutes'], ['片数|Fins', '约 7–13 片|about 7–13'], ['表面温度|Surface', '约 60–90°C|about 60–90°C']],
    year: 1857, place: ['俄罗斯圣彼得堡|Saint Petersburg, Russia', 59.93, 30.34],
    hist: '弗朗茨·圣加利（Franz San Galli）发明了用热水的铸铁暖气片，这种一片一片的形状一直用到今天。后来人们把电热棒和油装进去，就成了可以推着走的油汀。|Franz San Galli developed the cast-iron radiator for hot water, whose row-of-fins shape is still used. Later, an electric rod and oil were sealed inside to make a heater you can wheel around.',
    facts: ['关掉以后，热油还会继续暖一阵子。|After you switch it off, the hot oil keeps giving warmth for a while.', '它没有风扇，所以不吹起灰尘，也很安静，适合睡房。|With no fan it stirs up no dust and is very quiet, which suits bedrooms.'],
    safety: '金属片会烫伤人，小孩不要靠或摸。不要在上面晾衣服或盖毛巾，会过热着火。一定要站直用，不要放倒。|The fins can burn, so children must not lean on or touch them. Never dry clothes or towels on it: it can overheat and start a fire. Always use it standing upright.',
    quiz: [
      ['油会被烧掉吗？|Is the oil burned up?', ['会，每天要加油|Yes, refill it daily', '不会，它一直密封在里面|No, it stays sealed inside', '会变成水|It turns to water'], 1, '油只负责带着热走动。|The oil only carries the heat around.'],
      ['热油往哪里走？|Which way does hot oil move?', ['往上升|Up', '往下沉|Down', '不动|It stays still'], 0, '热的油比较轻，会上升。|Hot oil is lighter, so it rises.'],
      ['为什么做成一片一片？|Why does it have so many fins?', ['好数数|Easy to count', '比较重|To be heavier', '接触更多空气，散热更多|To touch more air and give off more heat'], 2, '面积越大，热交给空气越快。|More surface passes heat to the air faster.']
    ],
    wiki: ['Oil heater', '电暖器'], media: 'oil filled radiator electric heater',
    ctrl: { n: '温度旋钮|Thermostat', min: 0, max: 4, step: 1, val: 3, names: ['关|Off', '1 微温|1 Mild', '2 温|2 Warm', '3 暖|3 Cosy', '4 热|4 Hot'] },
    out: function (v) { return [['功率|Power', [0, 600, 1000, 1500, 2000][v] + ' W'], ['金属片|Fins', ['25', '45', '60', '72', '85'][v] + '°C'], ['房间|Room', ['18', '20', '22', '24', '26'][v] + '°C']]; },
    chain: ['电能|Electricity', '电热棒发热|Rod heats', '热油循环|Oil circulates', '暖空气上升|Warm air rises'],
    view: { cam: [-2.6, 2.6, 5.5], at: [0.1, 1.35, 0] },
    steps: [
      { c: '插上电，电流来到侧面的控制盒。|Plug it in and current reaches the control box on the side.', chain: 0, cam: [-1.2, 2.3, 6.0], at: [-0.05, 1.3, -0.1] },
      { c: '转动旋钮，电流流进藏在最底部的电热棒，棒子变红变烫。|Turn the knob. Current flows into the rod hidden at the very bottom, which glows hot.', chain: 1, xray: true, cam: [-1.9, 1.3, 3.4], at: [0.1, 0.75, 0] },
      { c: '热油（红）变轻上升，放热后变凉（蓝）又沉下来，自己转圈圈。|Hot oil (red) is lighter and rises; cooled oil (blue) sinks again. It circulates all by itself.', chain: 2, xray: true, cam: [-2.7, 1.9, 3.6], at: [0.05, 1.1, 0] },
      { c: '一片片金属把热交给周围的空气。|The many metal fins hand the heat to the air around them.', chain: 3, cam: [-2.2, 3.3, 3.9], at: [0.1, 1.35, 0] },
      { c: '暖空气安静地往上飘，温度计慢慢升高。没有风，也没有声音。|Warm air drifts up quietly and the thermometer climbs. No draught, no noise.', chain: 3 }
    ],
    sound: 'heat',
    build: function (K, S) {
      var M = K.m, body = M.gloss('#efe9dc', { own: true }), dk = M.plastic('#3f4853'), i;
      body.emissive = new T.Color('#ff5a20'); body.emissiveIntensity = 0;
      K.room('room', { wall: -1.8, paint: '#cfdbe6', floor: '#c69a69' });
      var A = K.group([-0.25, 0, -0.1], { ry: 0.32 });
      /* fins */
      var o = [], w = 0.44, y0 = 0.3, y1 = 2.2, r = 0.16;
      function arc(cx, cy, a0) { for (var k = 0; k <= 5; k++) { var a = a0 + k / 5 * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } }
      arc(w - r, y1 - r, 0); arc(-w + r, y1 - r, Math.PI / 2); arc(-w + r, y0 + r, Math.PI); arc(w - r, y0 + r, Math.PI * 1.5);
      var N = 8, xs = [];
      for (i = 0; i < N; i++) {
        var x = -0.95 + i * 0.235; xs.push(x);
        K.extrude(o, 0.085, body, [x, 0, 0], { p: A, ry: Math.PI / 2, shell: true, bevel: 0.03 });
        [-0.24, 0, 0.24].forEach(function (z) { K.box(0.12, 1.5, 0.09, body, [x, 1.25, z], { p: A, r: 0.04, shell: true }); });
      }
      K.cyl(0.13, 0.13, 1.8, body, [-0.12, 0.5, 0], { p: A, rz: Math.PI / 2, shell: true }); K.cyl(0.11, 0.11, 1.8, body, [-0.12, 2.0, 0], { p: A, rz: Math.PI / 2, shell: true });
      /* control box */
      K.box(0.3, 1.9, 0.62, dk, [0.95, 1.25, 0], { p: A, r: 0.09, shell: true });
      K.box(0.02, 1.0, 0.4, M.plastic('#e8e4da'), [1.105, 1.5, 0], { p: A, r: 0.008, shell: true });
      var kn = K.group([0.95, 1.6, 0.33], { p: A }); K.cyl(0.13, 0.145, 0.09, M.plastic('#e8e4da'), null, { p: kn, rx: Math.PI / 2, shell: true }); K.box(0.025, 0.1, 0.02, M.plastic('#e4574d'), [0, 0.055, 0.05], { p: kn, r: 0 });
      for (i = 0; i < 5; i++) { var a = 2.4 - i * 0.78 + 0; K.ball(0.014, M.white(), [0.95 + Math.cos(a) * 0.19, 1.6 + Math.sin(a) * 0.19, 0.315], { p: A }); }
      [1.25, 1.08].forEach(function (y) { K.box(0.16, 0.12, 0.04, M.plastic('#d9483b'), [0.95, y, 0.32], { p: A }); });
      var ld = K.led([0.95, 1.92, 0.32], '#ff5a2a', 0.032, { p: A });
      K.tube([[0.95, 2.18, 0], [0.85, 2.42, 0], [0.5, 2.42, 0], [0.42, 2.24, 0]], 0.045, dk, { p: A });
      /* feet with wheels */
      [-0.78, 0.72].forEach(function (x) { K.box(0.16, 0.08, 1.2, dk, [x, 0.24, 0], { p: A }); [-0.52, 0.52].forEach(function (z) { K.cyl(0.11, 0.11, 0.08, M.rubber(), [x, 0.11, z], { p: A, rz: Math.PI / 2 }); }); });
      /* rod inside */
      var rod = K.tube([[0.85, 0.54, 0], [-0.9, 0.54, 0], [-1.0, 0.49, 0], [-0.9, 0.44, 0], [0.85, 0.44, 0]], 0.03, M.glow('#ff5a1f', 0), { p: A, seg: 60 });
      var gl = [-0.7, -0.1, 0.5].map(function (x) { var g = K.glow([x, 0.49, 0.05], '#ff5a20', 1.0, { p: A }); return K.onlyXray(g); });
      K.box(0.14, 0.2, 0.2, M.black(), [0.95, 1.6, 0.12], { p: A }); K.box(0.1, 0.16, 0.12, M.plastic('#d9483b'), [0.95, 0.75, 0], { p: A });
      mains(K, S, [-1.6, 0.8, -1.74], [[-1.6, 0.25, -1.5], [-1.3, 0.05, -1.2], [0.2, 0.05, -1.2], [0.75, 0.15, -0.8], [0.72, 0.45, -0.55]], function (s) { return s.v > 0; });
      inner(K, S, [[0.95, 0.45, -0.3], [0.95, 0.75, -0.1], [0.95, 1.45, -0.05], [0.95, 1.6, 0.12], [1.0, 1.0, 0.1], [0.95, 0.75, 0], [0.85, 0.54, 0], [-0.9, 0.54, 0], [-1.0, 0.49, 0], [-0.9, 0.44, 0], [0.85, 0.44, 0]], { p: A, n: 34 });
      /* oil: loops in each fin, red up the middle, blue down the sides */
      var ph = 0, heat = 0;
      function loop(i, u, v) {
        var x = xs[i % N], s = (i >> 3) % 2 ? 1 : -1, t = u * 4;
        if (t < 1.7) v.set(x, 0.5 + t / 1.7 * 1.5, s * 0.05); else if (t < 2) v.set(x, 2.0, s * (0.05 + (t - 1.7) / 0.3 * 0.25)); else if (t < 3.7) v.set(x, 2.0 - (t - 2) / 1.7 * 1.5, s * 0.3); else v.set(x, 0.5, s * (0.3 - (t - 3.7) / 0.3 * 0.25));
      }
      [['#ff3d24', 0, 0.5], ['#2f7fe8', 0.5, 1]].forEach(function (c) {
        K.particles(300, c[0], 0.15, function (i, v) { if (!S.xray) return false; var u = H.frac(ph + H.rnd(i)); if (heat < 0.04 && c[1] === 0) return false; if (heat >= 0.04 && (u < c[1] || u >= c[2])) return false; loop(i, u, v); }, { p: A, tex: 'drop' });
      });
      K.wind([-0.1, 1.9, 0], [0, 1, 0], function () { return heat * 0.6; }, { p: A, n: 54, spread: 0.85, len: 1.7, fan: 0.15, speed: 0.6, color: '#f0702a' });
      K.waves([-0.15, 1.3, 0.55], { p: A, n: 3, r0: 0.35, r1: 1.0, move: [0, 0, 1.0], color: '#ff8a4a', speed: 0.35, when: function () { return heat > 0.05 && S.step >= 3; } });
      var th = thermo(K, [1.15, 0, 0.75], -0.25, 1.0), temp = 0.2;
      K.on(function () {
        var tg = S.on ? S.v / 4 : 0; heat += (tg - heat) * Math.min(1, S.dt * 0.9); ph += S.dt * heat * 0.22;
        K.heat(rod, heat); gl.forEach(function (g) { g.material.opacity = heat * 0.6; }); body.emissiveIntensity = heat * 0.1;
        temp += ((S.on ? 0.2 + S.v * 0.16 : 0.2) - temp) * Math.min(1, S.dt * 0.5); th(temp);
        kn.rotation.z = 0.8 - S.v * 0.78; ld.set(S.on && S.v > 0);
      });
      K.label('电热棒|Heating rod', [-0.7, 0.3, 0.3], { xray: true });
      K.label('热油上升|Hot oil rises', [-0.4, 1.5, 0.3], { xray: true, from: 2 });
      K.label('金属片|Metal fins', [-1.0, 2.35, 0.2], { from: 3, to: 3 });
      K.label('温度计|Thermometer', [1.15, 0.05, 0.95], { from: 4 });
    }
  });

  H.item({
    id: 'electric-blanket', room: 'air', e: '🛏️', n: '电热毯|Electric blanket',
    what: '布里面藏着细细电热线的毯子，睡觉前先把床暖好。|A blanket with thin heating wire hidden in the cloth. It warms the bed before you sleep.',
    how: '毯子的两层布之间，有一根又长又软的电热线弯来弯去。电流流过时，它微微发热，热传到布和被窝里。控制器里的开关和感温线一直看着温度：太热就减电或断电，所以毯子只会温温的，不会像电炉那样红。|Between two layers of cloth a long, soft heating wire winds back and forth. When current flows, it warms gently, and the heat spreads into the cloth and bed. The controller and a sensing wire keep watch: if it gets too warm they cut the power, so the blanket stays mild and never glows like a stove.',
    nums: [['功率|Power', '约 60–150 W|about 60–150 W'], ['毯子温度|Blanket temperature', '约 25–45°C|about 25–45°C'], ['电热线长度|Heating wire', '约 10–25 米|about 10–25 m'], ['自动关机|Auto-off', '约 1–12 小时|about 1–12 hours']],
    year: 1936, place: ['美国布里奇波特|Bridgeport, USA', 41.18, -73.19],
    hist: '有自动控温的电热毯在美国推出。更早的1912年，美国医生拉塞尔（Sidney Russell）做过电热垫；1920年代，疗养院也用电热毯给病人保暖。|Electric blankets with automatic temperature control were introduced in the USA. Earlier, in 1912, the American doctor Sidney Russell made a heated pad, and in the 1920s sanatoriums kept patients warm with heated blankets.',
    facts: ['比起把整个房间加热，只暖被窝可以省很多电。|Warming only the bed uses far less power than heating the whole room.', '马来西亚天气热，很少用到；在高原或寒冷的国家就很常见。|Hot Malaysia hardly needs one, but they are common in the highlands and in cold countries.'],
    safety: '不能折叠或压重物使用，电热线会折断、过热。上床后最好关掉。婴儿、幼儿和不能自己调温的人不要用。湿了绝对不能开。|Do not use it folded or under heavy things: the wire can break and overheat. It is best switched off once you are in bed. Not for babies, toddlers or anyone who cannot adjust it. Never switch it on when wet.',
    quiz: [
      ['毯子里面藏着什么？|What is hidden in the blanket?', ['热水瓶|A hot-water bottle', '细细的电热线|Thin heating wire', '小风扇|A small fan'], 1, '电热线在布里弯来弯去。|The wire winds back and forth inside the cloth.'],
      ['为什么不会热到发红？|Why does it not glow red?', ['控制器限制温度|The controller limits the temperature', '布是湿的|The cloth is wet', '它没有电|It has no power'], 0, '太热时会自动减电或断电。|It cuts the power when it gets too warm.'],
      ['为什么不能折起来用？|Why must you not use it folded?', ['会变短|It gets shorter', '颜色会变|The colour changes', '电热线会折断、过热|The wire can break and overheat'], 2, '折叠处热散不掉，很危险。|Heat gets trapped in the folds, which is dangerous.']
    ],
    wiki: ['Electric blanket', '電熱毯'], media: 'electric blanket',
    ctrl: { n: '温度档位|Heat setting', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '1 微温|1 Mild', '2 暖|2 Warm', '3 热|3 Hot'] },
    out: function (v) { return [['毯子温度|Blanket', ['20', '28', '35', '42'][v] + '°C'], ['功率|Power', [0, 40, 80, 120][v] + ' W'], ['一晚8小时|One night (8 h)', (v * 0.32).toFixed(2) + ' kWh']]; },
    chain: ['电能|Electricity', '电热线发热|Wire warms', '热传到布|Heat spreads', '温暖被窝|Cosy bed'],
    view: { cam: [-2.4, 4.0, 4.4], at: [0, 0.8, -0.15] },
    steps: [
      { c: '天气很冷。电流从插座出发，经过床边的小控制器。|It is cold. Current leaves the socket and passes the little controller beside the bed.', chain: 0 },
      { c: '用X光看：一根长长的软电热线在布里弯来弯去，电流沿着它跑。|X-ray view: one long, soft heating wire winds through the cloth, and current runs along it.', chain: 1, xray: true, cam: [-1.7, 4.6, 3.2], at: [-0.1, 0.85, 0.15] },
      { c: '电热线微微发热，热从线传到布，再传到被窝。|The wire warms gently. Heat spreads from the wire to the cloth and into the bed.', chain: 2, xray: true, cam: [-2.4, 2.9, 3.0], at: [-0.1, 0.95, 0.2] },
      { c: '控制器感觉到够暖了，就会减少电流，让温度刚刚好。|When it senses enough warmth, the controller reduces the current to keep it just right.', chain: 2, cam: [-3.0, 2.4, 2.9], at: [-0.8, 0.8, 0.6] },
      { c: '被窝暖了！真正睡觉前，请大人把它关掉更安全。|The bed is warm! For safety, an adult should switch it off before you fall asleep.', chain: 3 }
    ],
    sound: 'heat', loud: function (S) { return S.k * S.v / 6; },
    build: function (K, S) {
      var M = K.m, i;
      K.room('room', { wall: -2.1, paint: '#b9c7dc', floor: '#a97a50' });
      var wd = M.wood('#9c6a41');
      /* bed: head at the back */
      var B = K.group([0.15, 0, 0]);
      K.box(2.7, 1.55, 0.14, wd, [0, 0.95, -1.75], { p: B, r: 0.06 }); K.box(2.7, 0.55, 0.12, wd, [0, 0.42, 1.65], { p: B, r: 0.05 });
      [-1.3, 1.3].forEach(function (x) { K.box(0.1, 0.24, 3.3, wd, [x, 0.38, -0.05], { p: B }); });
      K.box(2.5, 0.36, 3.24, M.fabric('#f1ece2'), [0, 0.62, -0.05], { p: B, r: 0.12 });
      K.box(1.25, 0.26, 0.7, M.fabric('#ffffff'), [0, 0.92, -1.25], { p: B, r: 0.12, rx: 0.16 });
      /* sleeping child */
      var skin = M.matte('#e9b993'), hd = K.group([0, 1.17, -1.02], { p: B });
      K.ball(0.28, skin, null, { p: hd }); K.dome(0.295, M.matte('#2f2320'), [0, -0.01, -0.03], { p: hd, rx: -1.0 });
      [-0.1, 0.1].forEach(function (x) { K.torus(0.04, 0.009, M.black(), [x, 0.18, 0.2], { p: hd, arc: Math.PI, rx: -0.7, rz: Math.PI }); K.ball(0.05, M.matte('#f09a8a'), [x * 1.7, 0.12, 0.21], { p: hd, s: [1, 0.6, 0.5] }); });
      K.torus(0.045, 0.01, M.matte('#a5483e'), [0, 0.1, 0.262], { p: hd, arc: Math.PI, rz: Math.PI });
      /* blanket: one height function for the cloth and the wire in it */
      function hy(x, z) {
        var e = Math.max(0, 1 - Math.pow(x / 0.62, 2)), t = H.clamp((z + 1.0) / 0.35) * H.clamp((1.35 - z) / 0.45);
        var y = 0.84 + Math.sqrt(e) * 0.3 * H.ease(t) * (1 - 0.12 * (z + 1)) + Math.sin(x * 5 + z * 3) * 0.008;
        var ov = Math.abs(x) - 1.24; if (ov > 0) y -= ov * 3.2; return y;
      }
      function hx(x) { var o = Math.abs(x) - 1.24; return o > 0 ? Math.sign(x) * (1.24 + o * 0.25 + 0.03) : x; }
      function cloth(z0, z1, mat, dy) {
        var g = new T.PlaneGeometry(2.86, z1 - z0, 72, 60), p = g.attributes.position;
        for (var k = 0; k < p.count; k++) { var x = p.getX(k), z = (z0 + z1) / 2 - p.getY(k); p.setXYZ(k, hx(x), hy(x, z) + dy, z); }
        g.computeVertexNormals(); var m = K.mesh(g, mat, null, { p: B, shell: true }); return m;
      }
      var cm = new T.MeshStandardMaterial({ map: H.tex.fabric('#c4574f', [9, 9]), roughness: 0.96, side: T.DoubleSide }); cm.emissive = new T.Color('#ff5a1a'); cm.emissiveIntensity = 0;
      cloth(-0.82, 1.52, cm, 0); cloth(-0.86, -0.6, new T.MeshStandardMaterial({ map: H.tex.fabric('#fff3e0', [9, 2]), roughness: 0.95, side: T.DoubleSide }), 0.02);
      /* the wire */
      var pts = [], rows = 13;
      for (i = 0; i < rows; i++) { var z = -0.5 + i * 0.155; for (var k = 0; k <= 10; k++) { var x = (k / 10 - 0.5) * 2.3 * (i % 2 ? -1 : 1); pts.push([x, hy(x, z) - 0.05, z]); } }
      var wm = M.glow('#ff5a1f', 0), wire = K.tube(pts, 0.02, wm, { p: B, seg: 420, sides: 6 });
      inner(K, S, pts, { p: B, n: 60, sharp: false, size: 0.15 });
      var halo = K.particles(120, '#ff9a4a', 0.32, function (i, v) { if (!S.xray || heat < 0.05) return false; var u = H.frac(S.t * 0.22 + H.rnd(i)), x = (H.rnd(i + 2) - 0.5) * 2.2, z = -0.5 + H.rnd(i + 4) * 1.85; v.set(x, hy(x, z) + (u - 0.3) * 0.4, z); }, { p: B, o: 0.4, add: false });
      /* controller on the floor side, its cable to the blanket corner */
      var ctl = K.group([-1.28, 0.56, 1.0], { ry: -0.35 });
      K.box(0.36, 0.56, 0.12, M.white(), [0, 0.28, 0.12], { p: ctl, r: 0.05, shell: true, rx: -0.12 });
      K.pcb(0.24, 0.36, [0, 0.28, 0.02], { p: ctl, rx: Math.PI / 2 });
      K.screen(0.24, 0.2, function (g, W, HH, s) { g.fillStyle = '#1b2028'; g.fillRect(0, 0, W, HH); g.fillStyle = s.on && s.v ? '#ffa14a' : '#46505c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + HH * 0.72 + 'px system-ui'; g.fillText(s.on && s.v ? [20, 28, 35, 42][s.v] + '°' : 'OFF', W / 2, HH / 2 + 5); }, [0, 0.38, 0.196], { p: ctl, rx: -0.12 });
      K.cyl(0.06, 0.06, 0.05, M.plastic('#e4574d'), [0, 0.14, 0.21], { p: ctl, rx: Math.PI / 2 });
      mains(K, S, [-1.6, 0.95, -2.04], [[-1.65, 0.4, -1.8], [-1.6, 0.06, -1.3], [-1.6, 0.06, 0.3], [-1.45, 0.3, 0.8], [-1.3, 0.6, 1.0]], function (s) { return s.v > 0; });
      K.tube([[-1.25, 0.6, 1.05], [-1.3, 0.35, 1.25], [-1.2, 0.5, 1.45], [-1.0, 0.84, 1.4]], 0.028, M.rubber());
      K.flow([[-1.25, 0.6, 1.05], [-1.3, 0.35, 1.25], [-1.2, 0.5, 1.45], [-1.0, 0.84, 1.4]], { sharp: false, n: 6, when: function () { return S.on && S.v > 0; } });
      /* warm air from the bed, and a Zz */
      K.wind([0.15, 1.0, 0.3], [0, 1, 0], function () { return S.step >= 3 ? heat * 0.45 : 0; }, { n: 40, spread: 1.0, len: 1.1, fan: 0, speed: 0.5, color: '#f0803a' });
      var zz = [0, 1, 2].map(function (i) { return K.text('z', 0.26 + i * 0.09, 0.26 + i * 0.09, [0.5, 1.7, -0.9], { color: '#3c5a94' }); });
      var heat = 0;
      K.on(function () {
        var tg = S.on ? S.v / 3 : 0; heat += (tg - heat) * Math.min(1, S.dt * 0.9);
        wm.emissiveIntensity = heat * 0.9; wm.color.setRGB(0.55 + heat * 0.35, 0.38 - heat * 0.12, 0.3 - heat * 0.18);
        cm.emissiveIntensity = heat * 0.13; hd.position.y = 1.17 + Math.sin(S.t * 1.6) * 0.008;
        zz.forEach(function (z, i) { var u = H.frac(S.t * 0.25 + i / 3); z.visible = S.step === 4; z.position.set(0.45 + u * 0.45 + Math.sin(u * 7) * 0.06, 1.5 + u * 1.1, -0.9); z.material.opacity = Math.sin(Math.PI * u); });
      });
      K.label('控制器|Controller', [-1.3, 1.32, 1.1], { from: 0 });
      K.label('电热线|Heating wire', [0.9, 1.0, 0.7], { xray: true });
    }
  });

  /* lamp cable along the wall and ceiling, down to a hanging lamp at [x, y, z] */
  function ceilingFeed(K, S, wall, end, alive) {
    return mains(K, S, [-1.45, 0.8, wall + 0.06], [[-1.62, 0.5, wall + 0.25], [-1.75, 0.9, wall + 0.08], [-1.75, 3.7, wall + 0.08], [-1.5, 4.05, wall + 0.3], [end[0] - 0.3, 4.05, end[2] - 0.2], [end[0], 3.85, end[2]], end], alive);
  }

  H.item({
    id: 'led-bulb', room: 'light', e: '💡', n: 'LED灯泡|LED bulb',
    what: '用小小的半导体芯片发光的灯泡，很省电、不太烫，也很耐用。|A bulb that makes light with tiny semiconductor chips. It uses little power, stays fairly cool and lasts for years.',
    how: '灯泡颈部有一块小电路，把墙上的交流电变成低压直流电。直流电流过LED芯片，电子在芯片里“掉进”空位时放出光，芯片本身发蓝光。上面涂的黄色荧光粉把一部分蓝光变成黄光，蓝加黄，看起来就是白光。背后的散热片把少量的热带走。|A small circuit in the neck turns mains current into low-voltage direct current. In each LED chip, electrons drop into empty places and give off light. The chip itself shines blue. A yellow phosphor coating turns part of the blue into yellow, and blue plus yellow looks white. A heat sink carries away the small amount of heat.',
    nums: [['功率|Power', '约 7–12 W|about 7–12 W'], ['亮度|Brightness', '约 800 流明（9 W）|about 800 lumens (9 W)'], ['寿命|Lifetime', '约 15000–25000 小时|about 15,000–25,000 hours'], ['相当于白炽灯|Replaces', '约 60 W|about 60 W incandescent']],
    year: 1993, place: ['日本德岛县阿南市|Anan, Tokushima, Japan', 33.92, 134.66],
    hist: '中村修二在阿南的公司做出高亮度蓝光LED，白光LED因此成为可能。赤崎勇和天野浩在名古屋的研究也是关键，三人共同获得2014年诺贝尔物理学奖。|Shuji Nakamura, working for a company in Anan, made a bright blue LED, which opened the way to white LED light. Work by Isamu Akasaki and Hiroshi Amano in Nagoya was also essential, and the three shared the 2014 Nobel Prize in Physics.',
    facts: ['同样亮度，LED用的电大约只有白炽灯的六到七分之一。|For the same brightness an LED uses about one sixth to one seventh of the power of an old bulb.', 'LED一通电就全亮，不用等它热起来。|An LED reaches full brightness at once, with no warm-up.'],
    safety: '换灯泡前要关开关，等它凉了，由大人站稳来换。普通LED灯泡不要装在调光器上，除非写明“可调光”。|Switch off, let it cool, and have an adult change it on a steady step. Do not use an ordinary LED bulb on a dimmer unless it says “dimmable”.',
    quiz: [
      ['LED灯泡靠什么发光？|What makes the light in an LED bulb?', ['小火苗|A small flame', '半导体芯片|Semiconductor chips', '萤火虫|Fireflies'], 1, '电子在芯片里放出光。|Electrons in the chip give off light.'],
      ['蓝光怎样变成白光？|How does blue light become white?', ['加上黄色荧光粉|With a yellow phosphor', '加水|With water', '加热到发红|By heating it red'], 0, '蓝光加黄光，看起来就是白光。|Blue plus yellow looks white.'],
      ['LED灯泡为什么省电？|Why does it save power?', ['它很小声|It is quiet', '它不用电|It uses no power', '大部分电不会白白变热|Much less is wasted as heat'], 2, '白炽灯大部分电都变成热。|Old bulbs turn most of the power into heat.']
    ],
    wiki: ['LED lamp', 'LED燈'], media: 'LED light bulb E27',
    ctrl: { n: '亮度|Brightness', min: 0, max: 100, step: 10, val: 80, unit: '%' },
    out: function (v) { return [['功率|Power', (v * 0.09).toFixed(1) + ' W'], ['亮度|Light', Math.round(v * 8.06) + ' lm'], ['同亮度的白炽灯|Old bulb needs', '约 ' + Math.round(v * 0.6) + ' W|about ' + Math.round(v * 0.6) + ' W']]; },
    chain: ['交流电|Mains (AC)', '直流电|Direct current', '芯片发蓝光|Blue light', '白光|White light'],
    view: { cam: [1.5, 1.5, 5.8], at: [0, 1.85, 0] },
    steps: [
      { c: '晚上了。电从插座和墙里的电线，来到挂着的灯泡。|It is night. Electricity travels from the wall wiring to the hanging bulb.', chain: 0 },
      { c: '灯泡颈部的小电路，把交流电变成低压的直流电。|A small circuit in the neck turns alternating current into low-voltage direct current.', chain: 1, xray: true, cam: [1.4, 2.7, 2.6], at: [0, 2.15, 0] },
      { c: '直流电流过一颗颗LED芯片，电子在芯片里放出蓝光。|Direct current flows through the LED chips, where electrons give off blue light.', chain: 2, xray: true, cam: [1.0, 0.7, 2.6], at: [0, 1.6, 0] },
      { c: '黄色荧光粉把部分蓝光变黄，混合起来就是白光；热从上面的散热片离开。|Yellow phosphor turns some blue light yellow, and the mix looks white. Heat leaves through the heat sink above.', chain: 2, xray: true, cam: [2.4, 1.3, 3.4], at: [0, 1.55, 0] },
      { c: '乳白色灯罩把光散开，房间亮了！拉一拉滑杆改变亮度。|The milky cover spreads the light and the room is bright! Move the slider to change it.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * S.v / 700; },
    build: function (K, S) {
      var M = K.m, i, a, al = M.metal('#dfe4ea');
      K.room('room', { wall: -1.9, paint: '#93a3bd', floor: '#a87a50' });
      var A = K.group([0, 0, 0]);
      /* lamp holder and cord */
      K.lathe([[0.36, 2.66], [0.42, 2.7], [0.42, 3.0], [0.34, 3.16], [0.1, 3.26], [0.05, 3.32]], M.black(), null, { p: A, shell: true });
      /* screw base */
      K.cyl(0.31, 0.31, 0.5, M.metal('#c9ccd0'), [0, 2.68, 0], { p: A, shell: true });
      for (i = 0; i < 4; i++) K.torus(0.315, 0.03, M.metal('#d9dce0'), [0, 2.5 + i * 0.12, 0], { p: A, rx: Math.PI / 2 + 0.05, shell: true });
      K.ball(0.1, M.brass(), [0, 2.97, 0], { p: A, s: [1, 0.5, 1] });
      /* white body with fins */
      K.lathe([[0.33, 2.46], [0.36, 2.4], [0.44, 2.2], [0.6, 1.92], [0.78, 1.7], [0.8, 1.6]], M.white(), null, { p: A, shell: true });
      for (i = 0; i < 20; i++) { a = i / 20 * 6.283; var fg = K.group(null, { p: A, ry: a }); K.rod([0.42, 2.26, 0], [0.8, 1.7, 0], 0.022, al, { p: fg, shell: true }); }
      /* milky dome */
      var dm = new T.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.45, emissive: new T.Color('#fff2d2'), emissiveIntensity: 0, side: T.DoubleSide });
      var pts = []; for (i = 0; i <= 18; i++) { a = i / 18 * 1.75; pts.push([Math.sin(a) * 0.86, 1.4 - Math.cos(a) * 0.86]); }
      var dome = K.lathe(pts, dm, null, { p: A, shell: true, cast: false }); dm = dome.material;
      /* LED board */
      K.cyl(0.74, 0.74, 0.05, al, [0, 1.64, 0], { p: A }); K.cyl(0.66, 0.66, 0.03, M.white(), [0, 1.6, 0], { p: A });
      var chips = [];
      for (i = 0; i < 12; i++) { var R = i < 4 ? 0.22 : 0.5; a = (i < 4 ? i / 4 : (i - 4) / 8) * 6.283 + 0.2; var cm = M.glow('#ffd23c', 0.1); chips.push(cm); K.box(0.14, 0.04, 0.14, cm, [Math.cos(a) * R, 1.57, Math.sin(a) * R], { p: A, r: 0.01, ry: -a }); }
      /* driver */
      K.pcb(0.44, 0.56, [0.0, 2.16, 0], { p: A, rx: Math.PI / 2, ry: 0 });
      K.cyl(0.09, 0.09, 0.2, M.plastic('#22314a'), [-0.1, 2.02, 0.12], { p: A }); K.coil([0.12, 2.26, 0.12], 0.07, 0.14, 6, 0.014, null, { p: A });
      K.tube([[0, 2.95, 0], [0.02, 2.7, 0], [0.05, 2.42, 0]], 0.018, M.plastic('#c0392b'), { p: A }); K.tube([[0.3, 2.6, 0], [0.18, 2.5, 0], [0.12, 2.4, 0]], 0.018, M.plastic('#2f6fe0'), { p: A });
      K.tube([[-0.05, 1.88, 0.03], [-0.05, 1.68, 0.02]], 0.018, M.plastic('#c0392b'), { p: A }); K.tube([[0.05, 1.88, 0.03], [0.05, 1.68, 0.02]], 0.018, M.black(), { p: A });
      var alive = function (s) { return s.v > 0; };
      ceilingFeed(K, S, -1.9, [0, 3.3, 0], alive);
      inner(K, S, [[0, 3.3, 0], [0, 2.95, 0], [0.05, 2.42, 0.03], [0.1, 2.1, 0.08], [-0.05, 1.88, 0.03], [-0.05, 1.68, 0]], { p: A, n: 12 });
      inner(K, S, [[-0.05, 1.62, 0]].concat([0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [Math.cos(i / 8 * 6.283 + 0.2) * 0.5, 1.55, Math.sin(i / 8 * 6.283 + 0.2) * 0.5]; })), { p: A, n: 20 });
      /* photons: blue leaving the chip, turning warm white */
      var ph = 0;
      function rays(n, col, u0, u1, seed) {
        return K.particles(n, col, 0.11, function (i, v) {
          var q = S.k * S.v / 100; if (!S.xray || S.step < 2 || i > n * q) return false;
          var u = H.frac(ph + H.rnd(i + seed)); if (u < u0 || u > u1) return false;
          var j = i % 12, R = j < 4 ? 0.22 : 0.5, a = (j < 4 ? j / 4 : (j - 4) / 8) * 6.283 + 0.2, b = H.rnd(i + seed + 1) * 6.283, sp = H.rnd(i + seed + 2) * 1.1;
          v.set(Math.cos(a) * R + Math.cos(b) * sp * u * 1.7, 1.54 - u * 1.9, Math.sin(a) * R + Math.sin(b) * sp * u * 1.7);
        }, { p: A, tex: 'spark', o: 1 });
      }
      rays(160, '#2a6bff', 0, 0.22, 0); rays(200, '#ffb400', 0.2, 1, 500);
      K.wind([0, 1.9, 0], [0, 1, 0], function () { return S.step === 3 ? S.k * S.v / 200 : 0; }, { n: 24, spread: 0.7, len: 0.9, fan: 0.1, color: '#f08a4a', speed: 0.5 });
      var gl = K.glow([0, 1.35, 0.1], '#ffe3a8', 5.2), pl = pointLight(K, [0, 0.9, 0.5], '#ffe2b4', 12);
      K.on(function () {
        var q = S.k * S.v / 100; ph += S.dt * 0.5;
        K.dim = 0.78 - q * 0.16;
        dm.emissiveIntensity = q * 1.05; gl.material.opacity = q * (S.xray ? 0.06 : 0.3); pl.intensity = q * (S.xray ? 0.3 : 0.6);
        chips.forEach(function (c) { c.emissiveIntensity = 0.05 + q * 1.5; });
      });
      K.label('变压电路|Driver circuit', [0.2, 2.2, 0.15], { xray: true, to: 1 });
      K.label('LED芯片|LED chips', [0.5, 1.5, 0.3], { xray: true });
      K.label('散热片|Heat sink', [-0.65, 1.95, 0.2], { xray: true, from: 3 });
      K.label('乳白灯罩|Milky cover', [0.6, 0.75, 0.4], { from: 4 });
    }
  });

  H.item({
    id: 'incandescent-bulb', room: 'light', e: '🔆', n: '白炽灯泡|Incandescent bulb',
    what: '最古老的家用电灯泡：把细细的钨丝烧到白热，让它发光。|The classic light bulb: a hair-thin tungsten wire is heated until it glows white-hot.',
    how: '电流从灯头进入，流过一根绕成弹簧的细钨丝。钨丝阻挡电流，变得非常烫（约2500°C），烫到自己发光。玻璃泡里抽走了氧气、充了不活泼的气体，所以钨丝不会烧掉。不过大约95%的电都变成热，只有一小点变成光，所以现在多被LED取代。|Current enters at the base and flows through a fine tungsten wire wound like a spring. The wire resists the current and gets extremely hot, around 2500°C, so hot that it shines. The glass holds unreactive gas instead of oxygen, so the wire does not burn up. About 95% of the power becomes heat and only a little becomes light, which is why LEDs have mostly replaced it.',
    nums: [['钨丝温度|Wire temperature', '约 2500°C|about 2500°C'], ['功率|Power', '25–100 W'], ['变成光的电|Power turned to light', '约 5%|about 5%'], ['寿命|Lifetime', '约 1000 小时|about 1000 hours']],
    year: 1879, place: ['美国门洛帕克（新泽西）|Menlo Park, New Jersey, USA', 40.56, -74.34],
    hist: '爱迪生和团队试了许多材料，做出能亮很多小时的碳丝灯泡。英国的斯旺（Joseph Swan）几乎同时也做出了灯泡。钨丝要到二十世纪初才普及。|Thomas Edison and team tested many materials and made a carbon-thread bulb that burned for many hours. In Britain Joseph Swan made light bulbs at almost the same time. Tungsten wire became common in the early 1900s.',
    facts: ['灯泡“啪”一声烧坏，多半是钨丝变细后断了。|When a bulb goes “pop”, its thinned-out wire has usually snapped.', '有些地方用它的热来孵小鸡，这时“浪费”的热反而有用。|Its heat is sometimes used to keep chicks warm: here the “waste” is useful.'],
    safety: '亮着和刚关掉时都非常烫，千万不要摸，也不要让布或纸靠近。玻璃很薄，破了会割伤。|It is very hot while on and for a while afterwards. Never touch it or let cloth or paper near it. The thin glass can break and cut you.',
    quiz: [
      ['什么在发光？|What is glowing?', ['烫到发白的钨丝|The white-hot tungsten wire', '玻璃|The glass', '灯头|The base'], 0, '钨丝约2500°C，烫得发光。|At about 2500°C the wire shines.'],
      ['为什么钨丝不会烧掉？|Why does the wire not burn away?', ['它是湿的|It is wet', '泡里没有氧气|There is no oxygen inside', '它很冷|It is cold'], 1, '没有氧气，就不能燃烧。|Without oxygen, nothing can burn.'],
      ['大部分电变成了什么？|What does most of the electricity become?', ['声音|Sound', '光|Light', '热|Heat'], 2, '约95%变成热，所以不省电。|About 95% becomes heat, so it wastes power.']
    ],
    wiki: ['Incandescent light bulb', '白炽灯'], media: 'incandescent light bulb filament glowing',
    ctrl: { n: '电压|Voltage', min: 0, max: 240, step: 20, val: 220, unit: 'V' },
    out: function (v) { var k = v / 240; return [['钨丝温度|Wire', v ? '约 ' + Math.round((300 + 2250 * Math.pow(k, 0.42)) / 50) * 50 + '°C|about ' + Math.round((300 + 2250 * Math.pow(k, 0.42)) / 50) * 50 + '°C' : '25°C'], ['功率|Power', Math.round(60 * Math.pow(k, 1.55)) + ' W'], ['光的颜色|Light colour', v === 0 ? '不亮|dark' : v < 80 ? '暗红|dull red' : v < 160 ? '橙黄|orange' : '暖黄白|warm white']]; },
    chain: ['电能|Electricity', '钨丝发热|Wire heats', '白热|White-hot', '光和很多热|Light and much heat'],
    view: { cam: [1.2, 2.1, 5.8], at: [0, 1.6, 0] },
    steps: [
      { c: '电流从插座来到木底座上的灯座。|Current travels from the socket to the lamp holder on the wooden base.', chain: 0 },
      { c: '电从灯头底部的一点进去，沿着金属线往上，再从螺纹旁边出来。|Electricity enters at the tip of the base, climbs a metal wire, and returns by the screw thread.', chain: 0, xray: true, cam: [0.9, 1.7, 3.0], at: [0, 1.05, 0] },
      { c: '钨丝很细，电流挤过去很费力，丝就变得滚烫：先红，再橙，最后白热。|The wire is so thin that current struggles through and heats it: first red, then orange, finally white-hot.', chain: 1, xray: true, cam: [0.5, 2.5, 2.3], at: [0, 2.25, 0] },
      { c: '泡里没有氧气，所以这么烫也不会烧掉。|There is no oxygen inside, so even this hot it does not burn away.', chain: 2, cam: [-0.9, 2.5, 3.2], at: [0, 2.15, 0] },
      { c: '它发出温暖的光，但更多的是热（橙色）。拉低电压，看它变暗变红。|It gives a warm light, but far more heat (orange). Lower the voltage and watch it turn dim and red.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * S.v / 1200; },
    build: function (K, S) {
      var M = K.m, i;
      K.room('desk', { wall: -1.8, paint: '#8d86a3', top: '#a5744a' });
      K.box(1.7, 0.26, 1.5, M.wood('#7c4d2c'), [0, 0.13, 0], { r: 0.08 });
      K.cyl(0.52, 0.56, 0.1, M.brass(), [0, 0.31, 0]);
      var tg = K.group([0.58, 0.28, 0.52]); K.cyl(0.13, 0.13, 0.04, M.brass(), null, { p: tg }); var lever = K.rod([0, 0, 0], [0, 0.2, 0], 0.03, M.brass(), { p: tg });
      /* holder and screw base */
      K.lathe([[0.44, 0.34], [0.46, 0.4], [0.46, 0.86], [0.42, 0.93]], M.ceramic('#f4efe4'), null, { shell: true });
      K.cyl(0.35, 0.35, 0.66, M.brass(), [0, 0.78, 0], { shell: true });
      for (i = 0; i < 5; i++) K.torus(0.352, 0.035, M.brass(), [0, 0.56 + i * 0.12, 0], { rx: Math.PI / 2 + 0.05, shell: true });
      K.cyl(0.12, 0.3, 0.1, M.black(), [0, 0.42, 0]); K.cyl(0.1, 0.08, 0.05, M.metal(), [0, 0.35, 0]);
      /* glass bulb */
      K.lathe([[0.34, 1.08], [0.35, 1.2], [0.42, 1.4], [0.62, 1.7], [0.84, 2.05], [0.92, 2.4], [0.86, 2.76], [0.66, 3.06], [0.36, 3.24], [0.01, 3.3]], M.glass('#eef6fb', 0.17), null, { cast: false });
      /* glass stem, support wires */
      var gs = M.glass('#dff0fa', 0.45);
      K.lathe([[0.26, 1.08], [0.14, 1.2], [0.09, 1.4], [0.1, 1.62], [0.06, 1.7]], gs); K.rod([0, 1.65, 0], [0, 2.18, 0], 0.03, gs);
      K.tube([[0.0, 0.38, 0], [-0.08, 0.7, 0], [-0.08, 1.3, 0], [-0.08, 1.62, 0], [-0.3, 2.0, 0], [-0.46, 2.38, 0]], 0.018, M.copper());
      K.tube([[0.34, 0.85, 0], [0.12, 1.1, 0], [0.08, 1.35, 0], [0.08, 1.62, 0], [0.3, 2.0, 0], [0.46, 2.38, 0]], 0.018, M.copper());
      [-0.18, 0.18].forEach(function (x) { K.rod([0, 2.16, 0], [x, 2.44, 0.0], 0.009, M.metal()); });
      /* the coiled filament, sagging a little between its supports */
      var f = [], N = 34, turns = N, base = function (u) { return [(u - 0.5) * 0.92, 2.38 + Math.sin(u * Math.PI) * 0.06 + Math.abs(Math.sin(u * Math.PI * 3)) * 0.05 * 0, Math.sin(u * Math.PI) * 0.1]; };
      for (i = 0; i <= N * 12; i++) { var u = i / (N * 12), b = base(u), a = u * turns * 6.283; f.push([b[0], b[1] + Math.cos(a) * 0.045, b[2] + Math.sin(a) * 0.045]); }
      var fm = M.glow('#8d8f94', 0), fil = K.tube(f, 0.0085, fm, { seg: N * 12, sides: 5 });
      var al = function (s) { return s.v > 0; };
      mains(K, S, [-1.45, 0.9, -1.74], [[-1.45, 0.35, -1.5], [-1.4, 0.05, -1.1], [-1.1, 0.05, -0.75], [-0.75, 0.1, -0.4]], al);
      K.flow([[-0.6, 0.16, -0.3], [-0.2, 0.2, 0], [0, 0.38, 0], [-0.08, 0.7, 0], [-0.08, 1.62, 0], [-0.3, 2.0, 0], [-0.46, 2.38, 0]], { sharp: false, n: 11, size: 0.13, when: function () { return S.on && S.v > 0; } });
      K.flow([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(base), { sharp: false, n: 14, size: 0.12, color: '#2f7bff', speed: 0.5, when: function () { return S.on && S.v > 0 && S.step === 2; } });
      K.flow([[0.46, 2.38, 0], [0.3, 2.0, 0], [0.08, 1.62, 0], [0.08, 1.35, 0], [0.12, 1.1, 0], [0.34, 0.85, 0], [0.36, 0.5, 0], [0.2, 0.2, 0], [-0.5, 0.14, -0.4]], { sharp: false, n: 13, size: 0.13, when: function () { return S.on && S.v > 0; } });
      /* argon atoms drifting */
      K.particles(26, '#58b6a5', 0.085, function (i, v) { if (S.step !== 3) return false; var q = H.rnd(i) * 6.28, r = 0.25 + H.rnd(i + 2) * 0.5; v.set(Math.cos(q + S.t * 0.3) * r, 1.85 + H.rnd(i + 4) * 1.1 + Math.sin(S.t + i) * 0.06, Math.sin(q + S.t * 0.3) * r); }, { tex: 'drop' });
      /* heat leaving */
      var hot = 0;
      K.waves([0, 2.4, 0], { n: 4, r0: 0.5, r1: 1.7, color: '#ff7a3a', speed: 0.45, when: function () { return hot > 0.1 && S.step === 4; } });
      K.wind([0, 3.2, 0], [0, 1, 0], function () { return S.step >= 3 ? hot * 0.6 : 0; }, { n: 30, spread: 0.5, len: 0.9, fan: 0.4, speed: 0.6, color: '#f0702a' });
      var gl = K.glow([0, 2.4, 0], '#ffb04a', 3), core = K.glow([0, 2.42, 0.05], '#ffe9c0', 1.3), pl = pointLight(K, [0, 2.4, 0.3], '#ffb667', 11);
      var c0 = new T.Color('#7a7c82'), c1 = new T.Color('#e23a10'), c2 = new T.Color('#ff9a2a'), c3 = new T.Color('#fff0c4');
      K.on(function () {
        var tgv = S.on ? S.v / 240 : 0; hot += (tgv - hot) * Math.min(1, S.dt * 2.2); if (Math.abs(tgv - hot) < 0.004) hot = tgv;
        var q = Math.pow(hot, 1.7);
        K.dim = 0.82 - q * 0.12;
        if (hot < 0.25) fm.color.copy(c0).lerp(c1, hot * 4); else if (hot < 0.6) fm.color.copy(c1).lerp(c2, (hot - 0.25) / 0.35); else fm.color.copy(c2).lerp(c3, (hot - 0.6) / 0.4);
        fm.emissive.copy(fm.color); fm.emissiveIntensity = Math.min(1, hot * 3) * 1.6;
        gl.material.color.copy(fm.color); gl.material.opacity = q * (S.step === 4 || S.step === 0 ? 0.42 : 0.13); gl.scale.setScalar(1.4 + q * 3.2); core.material.opacity = q * (S.step === 4 ? 0.7 : 0.12);
        pl.intensity = q * (S.step === 4 ? 0.75 : 0.25); pl.color.copy(c2).lerp(c3, q * 0.6);
        lever.rotation.z = S.on ? -0.5 : 0.5;
      });
      K.label('钨丝|Tungsten wire', [0.25, 2.62, 0], { from: 2 });
      K.label('玻璃泡（没有氧气）|Glass, no oxygen inside', [-0.4, 3.0, 0.3], { from: 3, to: 3 });
      K.label('灯头|Base', [0.45, 0.7, 0.2], { to: 1 });
      K.label('热|Heat', [0.95, 3.1, 0], { from: 4 });
    }
  });

  H.item({
    id: 'fluorescent-tube', room: 'light', e: '🏫', n: '日光灯管|Fluorescent tube',
    what: '长长的白色玻璃管灯，以前在课室、厨房和办公室到处都有。|A long white glass tube light, once found in nearly every classroom, kitchen and office.',
    how: '灯管里有一点点水银蒸气。电子从一端冲到另一端，撞上水银原子，水银就放出我们看不见的紫外线。管壁内侧涂着白色荧光粉，它吸收紫外线，再放出看得见的白光。启辉器帮它点火，镇流器控制电流，所以刚开灯时会闪几下。|The tube holds a trace of mercury vapour. Electrons race from one end to the other and hit mercury atoms, which give off ultraviolet light we cannot see. A white phosphor coating inside the glass absorbs it and shines with visible white light. A starter gets it going and a ballast controls the current, which is why it flickers when switched on.',
    nums: [['功率（1.2 m）|Power (1.2 m)', '约 28–40 W|about 28–40 W'], ['寿命|Lifetime', '约 8000–20000 小时|about 8,000–20,000 hours'], ['看不见的紫外线|Invisible UV', '约 254 nm|about 254 nm'], ['水银|Mercury', '几毫克|a few milligrams']],
    year: 1938, place: ['美国克利夫兰|Cleveland, USA', 41.50, -81.69],
    hist: '由乔治·英曼（George Inman）带领的团队在克利夫兰改进的荧光灯开始在市场出售，很快就进入工厂和学校。|Fluorescent lamps developed in Cleveland by a team led by George Inman went on sale and soon spread to factories and schools.',
    facts: ['同样亮度，它用的电约是白炽灯的四分之一到五分之一；LED又更省。|For the same light it uses about a quarter to a fifth of the power of an old bulb. LEDs use even less.', '灯管里含水银，坏了要送去回收站，不要丢进普通垃圾桶。|The tube contains mercury, so take dead tubes to a recycling point, not the ordinary bin.'],
    safety: '灯管打破时会漏出少量水银：大家先离开、开窗，由大人戴手套用湿纸收拾，不要用吸尘机。|A broken tube releases a little mercury. Leave the room and open the windows. An adult should clean up with gloves and damp paper, never a vacuum cleaner.',
    quiz: [
      ['看得见的白光来自哪里？|Where does the visible white light come from?', ['水|Water', '管壁的荧光粉|The phosphor coating', '灯座|The holder'], 1, '荧光粉把紫外线变成白光。|Phosphor turns ultraviolet into white light.'],
      ['刚开灯为什么会闪？|Why does it flicker at first?', ['它在害羞|It is shy', '灯管里有风|There is wind inside', '启辉器正在帮它点火|The starter is getting it going'], 2, '点着之后就稳定了。|Once started, it runs steadily.'],
      ['坏灯管应该怎样处理？|What should you do with a dead tube?', ['送去回收|Take it for recycling', '敲碎|Smash it', '埋在花盆里|Bury it in a plant pot'], 0, '里面有少量水银，要小心处理。|It contains a little mercury and needs care.']
    ],
    wiki: ['Fluorescent lamp', '螢光燈'], media: 'fluorescent tube lamp',
    ctrl: { n: '荧光粉颜色|Phosphor colour', min: 0, max: 3, step: 1, val: 3, names: ['关灯|Off', '暖黄 2700K|Warm 2700K', '自然白 4000K|Neutral 4000K', '日光白 6500K|Daylight 6500K'] },
    out: function (v) { return [['功率|Power', v ? '36 W' : '0 W'], ['亮度|Light', v ? '约 2800 lm|about 2800 lm' : '0 lm'], ['适合|Good for', ['—', '客厅、睡房|living room', '厨房|kitchen', '课室、书桌|classroom, desk'][v]]]; },
    chain: ['电能|Electricity', '电子飞奔|Racing electrons', '紫外线|Ultraviolet', '白光|White light'],
    view: { cam: [-1.3, 1.9, 5.7], at: [0, 1.75, 0] },
    steps: [
      { c: '课室很暗。电从墙上的电线来到灯座。|The classroom is dark. Electricity arrives at the lamp fitting.', chain: 0 },
      { c: '开灯！启辉器点火，两端的灯丝发热放出电子，灯管闪了几下。|Switch on! The starter fires, the coils at both ends heat up and release electrons, and the tube flickers.', chain: 1, xray: true, cam: [-1.9, 2.5, 2.4], at: [-1.0, 2.6, 0] },
      { c: '电子（蓝）飞过灯管，撞到水银原子（银色），水银放出紫外线（紫色）。|Electrons (blue) race along the tube and hit mercury atoms (silver), which give off ultraviolet (purple).', chain: 2, xray: true, cam: [-0.4, 2.45, 2.3], at: [0.05, 2.5, 0] },
      { c: '紫外线照到管壁的白色荧光粉，荧光粉发出看得见的光。|Ultraviolet strikes the white phosphor on the glass wall, and the phosphor glows with visible light.', chain: 3, xray: true, cam: [0.9, 1.9, 3.0], at: [0.1, 2.4, 0] },
      { c: '整根灯管均匀发光，桌上几乎没有深影子。换一种荧光粉，光的颜色就不同。|The whole tube shines evenly, with hardly any dark shadows. A different phosphor gives a different colour.', chain: 3 }
    ],
    sound: 'hum',
    build: function (K, S) {
      var M = K.m, i, Y = 2.5, L = 3.1;
      K.room('room', { wall: -1.9, paint: '#8fa5a3', floor: '#a47c56' });
      /* fitting */
      [-1.0, 1.0].forEach(function (x) { K.rod([x, 3.05, 0], [x, 4.6, 0], 0.018, M.chrome()); });
      K.box(L + 0.34, 0.24, 0.36, M.white(), [0, 2.95, 0], { r: 0.05, shell: true });
      K.extrude([[-0.52, -0.2], [-0.16, 0.02], [0.16, 0.02], [0.52, -0.2], [0.5, -0.17], [0.16, 0.05], [-0.16, 0.05], [-0.5, -0.17]], L + 0.1, M.white(), [0, 2.83, 0], { ry: Math.PI / 2, bevel: 0, shell: true });
      [-1, 1].forEach(function (s) {
        K.box(0.09, 0.42, 0.24, M.white(), [s * (L / 2 + 0.08), 2.66, 0], { r: 0.03, shell: true });
        K.cyl(0.165, 0.165, 0.13, M.metal('#d5d9de'), [s * (L / 2 - 0.04), Y, 0], { rz: Math.PI / 2, shell: true });
      });
      /* the tube */
      var tm = new T.MeshStandardMaterial({ color: '#f7f8f6', roughness: 0.35, emissive: new T.Color('#ffffff'), emissiveIntensity: 0 });
      K.cyl(0.16, 0.16, L - 0.2, tm, [0, Y, 0], { rz: Math.PI / 2, shell: true, cast: false });
      /* coils at the ends */
      var ends = [-1, 1].map(function (s) {
        var x = s * (L / 2 - 0.2); K.rod([x + s * 0.18, Y + 0.07, 0], [x, Y + 0.07, 0], 0.01, M.metal()); K.rod([x + s * 0.18, Y - 0.07, 0], [x, Y - 0.07, 0], 0.01, M.metal());
        return K.coil([x, Y, 0], 0.025, 0.14, 7, 0.009, M.glow('#ff7a2a', 0));
      });
      /* ballast and starter in the fitting */
      var bal = K.group([-0.55, 2.95, 0]); K.box(0.7, 0.16, 0.2, M.iron(), null, { p: bal, r: 0.015 }); K.coil(null, 0.115, 0.42, 14, 0.013, null, { p: bal, axis: 'x' });
      K.cyl(0.075, 0.075, 0.22, M.plastic('#e9e3d3'), [0.75, 2.93, 0.06], {}); var st = K.glow([0.75, 2.93, 0.12], '#ff9ad0', 0.8); K.onlyXray(st);
      var al = function (s) { return s.v > 0; };
      ceilingFeed(K, S, -1.9, [0.3, 3.08, 0], al);
      inner(K, S, [[0.3, 3.05, 0], [0, 2.98, 0], [-0.55, 2.98, 0], [-1.5, 2.9, 0], [-1.6, 2.6, 0], [-1.4, 2.55, 0]], { n: 11 });
      inner(K, S, [[1.4, 2.55, 0], [1.6, 2.6, 0], [1.5, 2.9, 0], [0.75, 2.93, 0], [0.4, 3.0, 0]], { n: 9 });
      /* mercury atoms, electrons, UV */
      var Hg = [], hm = M.metal('#cfd6de');
      for (i = 0; i < 9; i++) { var g = K.ball(0.034, hm, [-1.2 + i * 0.3, Y + (H.rnd(i) - 0.5) * 0.14, (H.rnd(i + 5) - 0.5) * 0.14]); K.onlyXray(g); Hg.push(g); }
      var lit = 0, tOn = 0, ph = 0;
      var ele = K.particles(60, '#1f7bff', 0.11, function (i, v) { if (!S.xray || i > 60 * lit) return false; var u = H.frac(ph * (0.8 + H.rnd(i) * 0.4) + H.rnd(i + 1)); v.set(-1.32 + u * 2.64, Y + Math.sin(u * 26 + i) * 0.05 + (H.rnd(i + 2) - 0.5) * 0.14, Math.cos(u * 22 + i) * 0.05 + (H.rnd(i + 3) - 0.5) * 0.14); }, { tex: 'spark', o: 1 });
      ele.material.size = 0.13;
      K.particles(90, '#8a2be2', 0.09, function (i, v) { /* ultraviolet: atom -> wall */
        if (!S.xray || S.step < 2 || i > 90 * lit) return false; var h = Hg[i % 9].position, u = H.frac(ph * 1.6 + H.rnd(i)), a = H.rnd(i + 4) * 6.283, r = u * 0.16;
        v.set(h.x + (H.rnd(i + 9) - 0.5) * u * 0.3, H.lerp(h.y, Y + Math.sin(a) * 0.16, u), H.lerp(h.z, Math.cos(a) * 0.16, u));
      }, { tex: 'spark', o: 1 });
      var vis = K.particles(150, '#ffcf5a', 0.1, function (i, v) { /* visible light leaving */
        if (!S.xray || S.step < 3 || i > 150 * lit) return false; var u = H.frac(ph + H.rnd(i)), a = H.rnd(i + 4) * 6.283, r = 0.18 + u * 0.8; v.set(-1.35 + H.rnd(i + 6) * 2.7, Y + Math.sin(a) * r, Math.cos(a) * r);
      }, { tex: 'spark', o: 1 });
      /* school desk with books, an apple */
      var wd = M.wood('#c08a55'); K.box(2.1, 0.09, 1.0, wd, [0.1, 0.92, 0.1]); [-0.85, 1.05].forEach(function (x) { [-0.28, 0.48].forEach(function (z) { K.rod([x, 0, z], [x, 0.9, z], 0.035, M.metal('#6d7a88')); }); });
      [['#d9534f', 0], ['#3f7fd0', 0.1], ['#f0b63a', 0.2]].forEach(function (b, i) { K.box(0.62, 0.09, 0.44, M.matte(b[0]), [-0.45 + i * 0.03, 1.015 + b[1], 0.05], { ry: i * 0.16 - 0.1, r: 0.012 }); K.box(0.6, 0.06, 0.42, M.matte('#fbf8ee'), [-0.435 + i * 0.03, 1.015 + b[1], 0.062], { ry: i * 0.16 - 0.1, r: 0.004 }); });
      K.ball(0.12, M.gloss('#d8302f'), [-0.4, 1.36, 0.05], { s: [1.05, 0.95, 1.05] }); K.rod([-0.4, 1.45, 0.05], [-0.38, 1.54, 0.05], 0.01, M.wood('#7c4d2c'));
      K.box(0.62, 0.012, 0.42, M.matte('#ffffff'), [0.55, 0.975, 0.2], { r: 0, ry: -0.15 }); K.rod([0.4, 1.0, 0.35], [0.78, 1.0, 0.2], 0.018, M.gloss('#f2b01e'));
      var gls = [-1.0, -0.33, 0.33, 1.0].map(function (x) { return K.glow([x, Y, 0.05], '#ffffff', 2.3); });
      var pls = [-0.8, 0.8].map(function (x) { return pointLight(K, [x, 2.2, 0.3], '#ffffff', 9); });
      var cols = ['#ffffff', '#ffcf8a', '#fff1d6', '#e3f0ff'].map(function (c) { return new T.Color(c); });
      K.on(function () {
        var on = S.on && S.v > 0; tOn = on ? tOn + S.dt : 0; ph += S.dt * 0.55;
        lit = !on ? 0 : tOn > 1.9 ? 1 : (H.rnd(Math.floor(tOn * 9)) > 0.55 ? 0.75 : 0.08);
        K.dim = 0.78 - lit * 0.16; var c = cols[S.v];
        tm.emissive.copy(c); tm.emissiveIntensity = lit * 1.1;
        gls.forEach(function (g) { g.material.color.copy(c); g.material.opacity = lit * (S.xray ? 0.03 : 0.2); });
        pls.forEach(function (p) { p.color.copy(c); p.intensity = lit * (S.xray ? 0.12 : 0.42); });
        ends.forEach(function (m) { m.material.emissiveIntensity = on ? (tOn < 2.2 ? 1.8 : 0.9) : 0; });
        st.material.opacity = on && tOn < 1.9 ? 0.3 + 0.6 * H.rnd(Math.floor(tOn * 14)) : 0; vis.material.color.copy(cols[S.v]).lerp(cols[1], 0.5);
        Hg.forEach(function (g, i) { g.position.y = Y + (H.rnd(i) - 0.5) * 0.14 + Math.sin(S.t * 3 + i) * 0.012 * (1 + lit); });
      });
      K.label('启辉器|Starter', [0.85, 3.1, 0.1], { xray: true });
      K.label('镇流器|Ballast', [-0.55, 3.15, 0.1], { xray: true });
      K.label('灯丝|End coil', [-1.35, 2.3, 0.1], { xray: true, to: 1 });
      K.label('水银原子|Mercury atom', [0.3, 2.25, 0.1], { xray: true, from: 2, to: 2 });
      K.label('荧光粉管壁|Phosphor coating', [0.6, 2.25, 0.15], { from: 3 });
    }
  });

  H.item({
    id: 'led-strip', room: 'light', e: '🌈', n: 'LED灯带|LED strip',
    what: '一条软软的带子，上面排满小LED灯，可以弯、可以剪，还能变颜色。|A soft ribbon lined with tiny LEDs. You can bend it, cut it at the marks and change its colours.',
    how: '电源适配器先把插座的高压电变成安全的低压电（12或24伏）。每颗彩色灯珠里其实有三个小芯片：红、绿、蓝。控制器分别调整三个芯片的亮度，把三种光混在一起，就能调出几乎所有颜色，红加绿看起来是黄，三种全亮就是白。|A power adapter first turns mains electricity into a safe low voltage (12 or 24 volts). Each colour LED really holds three tiny chips: red, green and blue. The controller sets the brightness of each one, and mixing the three lights makes almost any colour. Red plus green looks yellow; all three together look white.',
    nums: [['工作电压|Voltage', '12 V / 24 V'], ['功率|Power', '约 5–15 W/米|about 5–15 W per metre'], ['灯珠|LEDs', '约 30–120 颗/米|about 30–120 per metre'], ['可调颜色|Colours', '最多约 1600 万种|up to about 16 million']],
    year: 1962, place: ['美国锡拉丘兹（雪城）|Syracuse, USA', 43.05, -76.15],
    hist: '尼克·霍洛尼亚克（Nick Holonyak）做出能发出可见红光的实用LED。后来有了绿光和1990年代的蓝光，红绿蓝灯带才变得可能。|Nick Holonyak made a practical LED that gave visible red light. Green followed, and bright blue in the 1990s, which made red-green-blue strips possible.',
    facts: ['电视和手机屏幕也用同样的红、绿、蓝混色方法。|TV and phone screens mix colours from red, green and blue in the same way.', '背面有胶可以贴，但只能在有剪刀标记的地方剪断。|The back is sticky, but you may cut it only at the marked lines.'],
    safety: '不要卷着整卷长时间点亮，热散不掉会烧坏。用配套的适配器，剪接时先拔电。|Never leave it lit while rolled up: heat builds up and can damage it. Use the matching adapter and unplug before cutting or joining.',
    quiz: [
      ['一颗彩色灯珠里有几种颜色的芯片？|How many colours of chip are in one LED?', ['一种|One', '三种：红绿蓝|Three: red, green, blue', '十种|Ten'], 1, '三种光混合出其他颜色。|The three lights mix into other colours.'],
      ['红光加绿光看起来是？|Red light plus green light looks?', ['黄色|Yellow', '黑色|Black', '紫色|Purple'], 0, '这是光的混合，跟颜料不同。|This is mixing light, which is different from paint.'],
      ['适配器有什么用？|What does the adapter do?', ['放音乐|Plays music', '装水|Holds water', '把电压降到安全的低压|Lowers the voltage to a safe level'], 2, '灯带只需要12或24伏。|The strip needs only 12 or 24 volts.']
    ],
    wiki: ['LED strip light', '發光二極管燈帶'], media: 'LED strip light RGB',
    ctrl: { n: '颜色|Colour', min: 0, max: 6, step: 1, val: 6, names: ['关|Off', '红|Red', '绿|Green', '蓝|Blue', '黄（红+绿）|Yellow (red + green)', '白（三色全亮）|White (all three)', '彩虹|Rainbow'] },
    out: function (v) { var m = [[0, 0, 0], [100, 0, 0], [0, 100, 0], [0, 0, 100], [100, 80, 0], [100, 100, 100], ['~', '~', '~']][v]; return [['红 R|Red', m[0] + '%'], ['绿 G|Green', m[1] + '%'], ['蓝 B|Blue', m[2] + '%']]; },
    chain: ['市电 230 V|Mains 230 V', '低压 12 V|Low voltage 12 V', '红绿蓝芯片|RGB chips', '混合的彩光|Mixed light'],
    view: { cam: [0.9, 2.1, 6.1], at: [0, 1.75, -0.6] },
    steps: [
      { c: '电从插座进入地上的适配器。|Electricity runs from the socket into the adapter on the floor.', chain: 0 },
      { c: '适配器里的线圈把230伏降到安全的12伏，再送到小控制器。|Coils in the adapter lower 230 volts to a safe 12 volts and pass it to the little controller.', chain: 1, xray: true, cam: [-0.3, 1.3, 2.9], at: [-0.55, 0.3, -0.2] },
      { c: '把一颗灯珠放大来看：里面有红、绿、蓝三个小芯片。|Look at one LED magnified: inside are three tiny chips, red, green and blue.', chain: 2, cam: [0.5, 2.0, 2.6], at: [0, 1.95, -1.0] },
      { c: '控制器调整三个芯片的亮度，三种光混在一起，就变出新颜色。|The controller sets how bright each chip is. The three lights mix into a new colour.', chain: 3, cam: [-0.9, 2.2, 3.4], at: [0, 1.9, -0.9] },
      { c: '整条灯带亮起来了！换一个颜色，看看三个芯片各有多亮。|The whole strip lights up! Pick another colour and see how bright each chip becomes.', chain: 3 }
    ],
    sound: 'hum', loud: function (S) { return S.k * (S.v ? 0.12 : 0); },
    build: function (K, S) {
      var M = K.m, i, W = -1.4;
      K.room('room', { wall: W, paint: '#aeb4c6', floor: '#a87f58' });
      /* rounded-square path on the wall */
      var hw = 1.38, hh = 1.35, r = 0.4, cy = 1.95, per = [], v2 = [];
      function seg(x0, y0, x1, y1) { v2.push([x0, y0, x1, y1]); }
      function P(s) { /* s 0..1 clockwise from bottom-left going up */
        var a = 2 * (hh - r), b = 2 * (hw - r), c = Math.PI / 2 * r, tot = 2 * (a + b) + 4 * c, d = s * tot, sg = [['l', -hw, cy - hh + r, 0, 1, a], ['c', -hw + r, cy + hh - r, Math.PI, c], ['l', -hw + r, cy + hh, 1, 0, b], ['c', hw - r, cy + hh - r, Math.PI / 2, c], ['l', hw, cy + hh - r, 0, -1, a], ['c', hw - r, cy - hh + r, 0, c], ['l', hw - r, cy - hh, -1, 0, b], ['c', -hw + r, cy - hh + r, -Math.PI / 2, c]];
        for (var k = 0; k < 8; k++) { var q = sg[k], len = q[q.length - 1]; if (d <= len || k === 7) { if (q[0] === 'l') return [q[1] + q[3] * d, q[2] + q[4] * d, Math.atan2(q[4], q[3])]; var an = q[3] - d / r; return [q[1] + Math.cos(an) * r, q[2] + Math.sin(an) * r, an - Math.PI / 2]; } d -= len; }
      }
      var N = 46, leds = [], z = W + 0.06, tape = M.plastic('#f5f3ea'), pkg = M.white(), cu = M.copper();
      for (i = 0; i < N; i++) {
        var p = P((i + 0.5) / N), g = K.group([p[0], p[1], z], { rz: p[2] });
        K.box(0.232, 0.17, 0.018, tape, null, { p: g, r: 0 }); K.box(0.12, 0.12, 0.035, pkg, [0, 0, 0.02], { p: g, r: 0.008 });
        var m = M.glow('#fff6d8', 0); K.cyl(0.046, 0.046, 0.01, m, [0, 0, 0.042], { p: g, rx: Math.PI / 2, seg: 16, cast: false }); leds.push(m);
        [-0.05, 0.05].forEach(function (y) { K.box(0.03, 0.022, 0.006, cu, [0.1, y, 0.011], { p: g, r: 0, cast: false }); });
        if (i % 3 === 0) K.box(0.036, 0.05, 0.016, M.black(), [-0.09, 0.03, 0.014], { p: g, r: 0, cast: false });
      }
      var halos = []; for (i = 0; i < 16; i++) { p = P(i / 16); var h = K.glow([p[0], p[1], z + 0.05], '#ffffff', 1.5); h.userData.u = i / 16; halos.push(h); }
      /* one LED, magnified, in a round lens in the middle */
      var big = K.group([0, cy, W + 0.1]);
      K.cyl(0.95, 0.95, 0.05, M.plastic('#2d3646'), [0, 0, -0.03], { p: big, rx: Math.PI / 2 }); K.torus(0.95, 0.045, M.chrome(), null, { p: big });
      K.box(1.14, 1.14, 0.2, M.white(), [0, 0, 0.08], { p: big, r: 0.06 }); K.cyl(0.47, 0.42, 0.03, M.metal('#e9e4d4'), [0, 0, 0.18], { p: big, rx: Math.PI / 2 }); K.torus(0.47, 0.03, M.white(), [0, 0, 0.19], { p: big });
      [-0.36, 0, 0.36].forEach(function (y) { [-1, 1].forEach(function (s) { K.box(0.14, 0.17, 0.06, M.metal('#d8dbe0'), [s * 0.61, y, 0.03], { p: big, r: 0.01 }); }); });
      var dcol = ['#ff2a1f', '#18d04a', '#2a5bff'], dies = dcol.map(function (c, i) {
        var y = 0.24 - i * 0.24, m = M.glow(c, 0.05); K.box(0.17, 0.13, 0.05, m, [0, y, 0.22], { p: big, r: 0.01 });
        K.tube([[0.07, y, 0.25], [0.2, y, 0.33], [0.36, y, 0.2]], 0.007, M.brass(), { p: big }); K.tube([[-0.07, y, 0.25], [-0.2, y, 0.33], [-0.36, y, 0.2]], 0.007, M.brass(), { p: big });
        var gl = K.glow([0, y, 0.32], c, 1.0, { p: big }); return { m: m, g: gl, y: y };
      });
      /* light from each chip, meeting further out */
      var ph = 0, lev = [0, 0, 0], rgb = new T.Color();
      dies.forEach(function (d, j) { K.particles(34, dcol[j], 0.15, function (i, v) { if (S.step < 2 || i > 34 * lev[j]) return false; var u = H.frac(ph + H.rnd(i + j * 40)), a = H.rnd(i + 5) * 6.283, q = H.rnd(i + 8) * 0.5 * u; if (u > 0.6) return false; v.set(Math.cos(a) * q, cy + d.y * (1 - u * 1.4) + Math.sin(a) * q, W + 0.36 + u * 1.3); }, { tex: 'spark', o: 1 }); });
      var mixp = K.particles(60, '#ffffff', 0.17, function (i, v) { if (S.step < 3 || i > 60 * Math.max(lev[0], lev[1], lev[2])) return false; var u = 0.55 + 0.45 * H.frac(ph + H.rnd(i)), a = H.rnd(i + 5) * 6.283, q = 0.1 + H.rnd(i + 8) * 0.5 * u; v.set(Math.cos(a) * q, cy + Math.sin(a) * q, W + 0.36 + u * 1.3); }, { tex: 'soft', o: 0.9 });
      K.rod([-hw, 1.35, z + 0.03], [-0.62, 1.42, W + 0.12], 0.007, M.chrome()); K.rod([-hw, 1.35, z + 0.03], [-0.93, 1.75, W + 0.12], 0.007, M.chrome());
      /* adapter, controller, wires */
      var ad = K.group([-0.45, 0, -0.35], { ry: 0.12 });
      K.box(0.95, 0.34, 0.5, M.black(), [0, 0.18, 0], { p: ad, r: 0.07, shell: true }); K.text('230V → 12V', 0.7, 0.13, [0, 0.2, 0.255], { p: ad, color: '#dfe6ee' });
      var l1 = K.led([0.36, 0.3, 0.25], '#35e07a', 0.025, { p: ad });
      K.pcb(0.84, 0.4, [0, 0.07, 0], { p: ad }); K.torus(0.1, 0.045, M.iron(), [-0.16, 0.2, 0.03], { p: ad, rx: Math.PI / 2 }); for (i = 0; i < 12; i++) { var a = i / 12 * 6.283; K.torus(0.056, 0.012, i < 7 ? M.copper() : M.plastic('#c0392b'), [-0.16 + Math.cos(a) * 0.1, 0.2, 0.03 + Math.sin(a) * 0.1], { p: ad, ry: -a }); }
      var ct = K.group([0.62, 0, -0.3], { ry: -0.1 }); K.box(0.42, 0.14, 0.3, M.white(), [0, 0.08, 0], { p: ct, r: 0.03, shell: true }); K.pcb(0.34, 0.24, [0, 0.05, 0], { p: ct });
      var cdots = dcol.map(function (c, i) { var m = M.glow(c, 0.1); K.ball(0.026, m, [-0.1 + i * 0.1, 0.155, 0.04], { p: ct }); return m; });
      var al = function (s) { return s.v > 0; };
      mains(K, S, [-1.75, 0.5, W + 0.06], [[-1.78, 0.12, W + 0.3], [-1.6, 0.05, -0.75], [-1.25, 0.05, -0.4], [-0.92, 0.14, -0.3]], al);
      var on = function () { return S.on && S.v > 0; };
      inner(K, S, [[-0.92, 0.14, -0.3], [-0.61, 0.24, -0.3], [-0.3, 0.2, -0.3], [0.03, 0.14, -0.38]], { n: 7 });
      var w1 = [[0.03, 0.12, -0.38], [0.2, 0.06, -0.3], [0.42, 0.08, -0.3]], w2 = [[0.83, 0.08, -0.32], [1.05, 0.05, -0.45], [1.1, 0.06, -1.0], [0.9, 0.3, W + 0.07], [0.75, cy - hh, W + 0.08]];
      K.tube(w1, 0.02, M.rubber()); K.tube(w2, 0.026, M.white()); K.flow(w1, { sharp: false, n: 4, size: 0.12, color: '#4fd0ff', when: on }); K.flow(w2, { sharp: false, n: 10, size: 0.12, color: '#4fd0ff', when: on });
      var T0 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0.72, 0], [1, 1, 1]], pls = [[-1, 2.6], [1, 1.4]].map(function (q) { return pointLight(K, [q[0], q[1], -0.4], '#ffffff', 6); }), hue = 0, tmp = new T.Color();
      K.on(function () {
        ph += S.dt * 0.4; hue += S.dt * 0.12; var k = S.k;
        if (S.v === 6) tmp.setHSL(H.frac(hue), 1, 0.5); else { var c = T0[S.v]; tmp.setRGB(c[0], c[1], c[2]); }
        lev[0] = tmp.r * k; lev[1] = tmp.g * k; lev[2] = tmp.b * k;
        dies.forEach(function (d, i) { d.m.emissiveIntensity = 0.04 + lev[i] * 1.7; d.g.material.opacity = lev[i] * 0.7; cdots[i].emissiveIntensity = 0.05 + lev[i] * 1.5; });
        mixp.material.color.copy(tmp).lerp(rgb.set('#ffffff'), 0.15); var lit = k * (S.v ? 1 : 0);
        leds.forEach(function (m, i) { if (S.v === 6) rgb.setHSL(H.frac(i / N * 1.0 + hue), 1, 0.55); else rgb.copy(tmp); m.emissive.copy(rgb); m.emissiveIntensity = lit * 1.7; });
        halos.forEach(function (h) { if (S.v === 6) rgb.setHSL(H.frac(h.userData.u + hue), 1, 0.5); else rgb.copy(tmp); h.material.color.copy(rgb); h.material.opacity = lit * 0.45; });
        pls.forEach(function (p, i) { if (S.v === 6) rgb.setHSL(H.frac(hue + 0.3 + i * 0.5), 0.9, 0.55); else rgb.copy(tmp); p.color.copy(rgb); p.intensity = lit * 0.8; });
        K.dim = 0.72 - lit * 0.12; l1.set(S.on);
      });
      K.label('适配器|Adapter', [-0.6, 0.55, -0.3], { to: 1 });
      K.label('控制器|Controller', [0.68, 0.35, -0.2], { to: 1 });
      K.label('放大的一颗灯珠|One LED, magnified', [0, 0.92, W + 0.2], {});
      K.label('红 R|Red', [0.62, cy + 0.24, W + 0.4], { from: 2, to: 3 }); K.label('绿 G|Green', [0.62, cy, W + 0.4], { from: 2, to: 3 }); K.label('蓝 B|Blue', [0.62, cy - 0.24, W + 0.4], { from: 2, to: 3 });
    }
  });

  H.item({
    id: 'desk-lamp', room: 'light', e: '📖', n: '台灯|Desk lamp',
    what: '放在书桌上的灯，灯臂可以弯来弯去，把光照在书本上。|A lamp for the desk. Its bendable arm puts the light exactly on your book.',
    how: '电先到底座，适配电路把它变成低压直流电。摸一摸触摸键，芯片感觉到手指，就改变亮度：它让灯每秒快速开关几千次，开的时间越长看起来越亮。电线藏在灯臂里通到灯头，LED发光，灯罩把光集中往下照。弹簧抵住灯头的重量，所以推到哪里就停在哪里。|Power first reaches the base, where a circuit makes low-voltage direct current. Touch the key and a chip feels your finger and changes the brightness. It switches the light on and off thousands of times a second, and the longer the “on” part, the brighter it looks. Wires hidden in the arm feed the LEDs, and the shade directs the light down. Springs balance the head, so it stays wherever you put it.',
    nums: [['功率|Power', '约 5–12 W|about 5–12 W'], ['看书需要|For reading', '约 500 勒克斯|about 500 lux'], ['适合的光色|Light colour', '约 4000K|about 4000 K'], ['灯头离桌面|Height over desk', '约 40 cm|about 40 cm']],
    year: 1932, place: ['英国巴斯|Bath, UK', 51.38, -2.36],
    hist: '汽车悬挂工程师卡沃丁（George Carwardine）为弹簧平衡的灯臂申请专利：像人的手臂一样能弯能停。今天很多台灯还用这个设计。|George Carwardine, a car suspension engineer, patented a lamp arm balanced by springs that bends and stays put like a human arm. Many desk lamps still use the idea.',
    facts: ['右手写字的人，灯放在左边，手的影子就不会挡住字；左手写字则相反。|If you write with your right hand, put the lamp on the left so your hand casts no shadow on the words. Left-handers do the opposite.', '看书时房间的大灯也要开，明暗差太大眼睛容易累。|Keep the room light on too while reading, since a strong contrast tires the eyes.'],
    safety: '不要直视灯珠，也不要用布或纸盖住灯头。水杯离灯座远一点，电线不要垂在桌边。|Do not stare into the LEDs or cover the head with cloth or paper. Keep drinks away from the base and do not let the cable hang over the edge.',
    quiz: [
      ['灯头为什么能停在你要的地方？|Why does the lamp head stay where you put it?', ['有胶水|Glue', '弹簧平衡了重量|Springs balance its weight', '有风托着|Wind holds it'], 1, '弹簧的拉力刚好抵住灯头的重量。|The pull of the springs matches the weight of the head.'],
      ['LED怎样变暗？|How does an LED get dimmer?', ['快速开关，亮的时间变短|It blinks fast, with a shorter “on” time', '倒水|By pouring water', '换小的插头|With a smaller plug'], 0, '闪得太快，眼睛只觉得变暗。|It blinks so fast that your eyes only see it dim.'],
      ['右手写字，灯放哪边？|If you write with your right hand, where should the lamp be?', ['右边|On the right', '桌子下|Under the desk', '左边|On the left'], 2, '这样手的影子不会挡住字。|Then your hand does not shade the words.']
    ],
    wiki: ['Balanced-arm lamp', '檯燈'], media: 'desk lamp LED architect lamp',
    ctrl: { n: '亮度|Brightness', min: 0, max: 5, step: 1, val: 4, names: ['关|Off', '1', '2', '3', '4', '5'] },
    out: function (v) { return [['桌面亮度|Light on desk', v * 150 + ' lux'], ['功率|Power', (v * 1.8).toFixed(1) + ' W'], ['看书|Reading', ['太暗|too dark', '太暗|too dark', '有点暗|a bit dim', '可以|fine', '很好|very good', '很亮|very bright'][v]]]; },
    chain: ['电能|Electricity', '触摸电路|Touch circuit', 'LED发光|LEDs shine', '照亮书本|Light on the book'],
    view: { cam: [1.4, 2.5, 5.7], at: [0, 1.4, 0] },
    steps: [
      { c: '晚上要看书了。电流从插座来到台灯的底座。|Time to read. Current runs from the socket to the base of the lamp.', chain: 0 },
      { c: '底座里的电路把电变成低压直流电，触摸键感觉到手指。|The circuit in the base makes low-voltage direct current, and the touch key feels your finger.', chain: 1, xray: true, cam: [-0.2, 1.7, 2.8], at: [-0.75, 0.3, 0] },
      { c: '电沿着藏在灯臂里的电线往上走，来到灯头。弹簧托住灯臂。|Current climbs the wires hidden in the arm to the head. The springs hold the arm up.', chain: 1, xray: true, cam: [0.6, 2.6, 4.5], at: [-0.35, 1.7, 0] },
      { c: 'LED芯片发光，灯罩里的反光面把光集中往下。|The LED chips shine and the reflector in the shade sends the light downwards.', chain: 2, xray: true, cam: [1.5, 1.5, 2.6], at: [0.5, 2.3, 0] },
      { c: '光刚好落在书本上，不刺眼。试试不同亮度！|The light falls right on the book without dazzling you. Try different brightness levels!', chain: 3 }
    ],
    sound: 'click', loud: function (S) { return S.k * (S.v ? 0.12 : 0); },
    build: function (K, S) {
      var M = K.m, i, teal = M.gloss('#1f8a8c'), ch = M.chrome();
      K.room('desk', { wall: -1.8, paint: '#a9b5cb', top: '#c08d5c' });
      var B = [-0.85, 0, -0.1];
      K.lathe([[0.02, 0], [0.62, 0], [0.65, 0.05], [0.62, 0.14], [0.4, 0.2], [0.02, 0.21]], teal, B, { shell: true });
      K.pcb(0.6, 0.55, [B[0], 0.07, B[2]]);
      var ring = M.glow('#8fe9ff', 0.1); K.torus(0.12, 0.014, ring, [B[0] + 0.28, 0.215, B[2] + 0.28], { rx: Math.PI / 2 + 0.12 }); K.cyl(0.1, 0.1, 0.01, M.white(), [B[0] + 0.28, 0.2, B[2] + 0.28], {});
      /* arms: two rods each, with springs */
      var p0 = [B[0], 0.3, B[2]], p1 = [-1.28, 1.62, -0.1], p2 = [0.12, 2.72, -0.05];
      K.cyl(0.07, 0.09, 0.18, ch, [B[0], 0.26, B[2]]);
      function arm(a, b, sp) {
        [-0.07, 0.07].forEach(function (z) { K.rod([a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z], 0.026, teal); });
        var d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]), g = K.group([a[0] + d[0] * sp, a[1] + d[1] * sp, a[2] + 0.0], { rz: Math.atan2(d[1], d[0]) - Math.PI / 2 });
        [-0.13, 0.13].forEach(function (z) { K.coil([0.05, 0, z], 0.04, 0.5, 16, 0.011, ch, { p: g }); K.rod([0.05, -0.25, z], [0.02, -0.42, z], 0.008, ch, { p: g }); K.rod([0.05, 0.25, z], [0.02, 0.4, z], 0.008, ch, { p: g }); });
      }
      arm(p0, p1, 0.36); arm(p1, p2, 0.32);
      [p0, p1, p2].forEach(function (p) { K.cyl(0.085, 0.085, 0.3, ch, p, { rx: Math.PI / 2 }); K.ball(0.055, M.black(), [p[0], p[1], p[2] + 0.17]); });
      /* head: tilted shade */
      var Hd = K.group([0.42, 2.5, 0.0], { rz: 0.42, rx: -0.12 });
      K.rod([-0.36, 0.05, 0], [-0.06, 0.22, 0], 0.035, ch, { p: Hd });
      K.lathe([[0.6, -0.42], [0.57, -0.3], [0.44, 0.0], [0.26, 0.2], [0.2, 0.26], [0.2, 0.46], [0.15, 0.53], [0.02, 0.55]], teal, null, { p: Hd, shell: true });
      K.lathe([[0.585, -0.42], [0.55, -0.3], [0.42, -0.02], [0.24, 0.12]], M.gloss('#f7f7f2'), null, { p: Hd, shell: true });
      K.torus(0.6, 0.016, ch, [0, -0.42, 0], { p: Hd, rx: Math.PI / 2, shell: true });
      K.cyl(0.26, 0.3, 0.05, M.metal(), [0, 0.1, 0], { p: Hd }); for (i = 0; i < 6; i++) K.box(0.02, 0.24, 0.3, M.metal('#cfd5dc'), [-0.125 + i * 0.05, 0.26, 0], { p: Hd, r: 0 });
      var lm = []; for (i = 0; i < 9; i++) { var a = i / 8 * 6.283, R = i === 8 ? 0 : 0.17, m = M.glow('#ffdf80', 0.05); lm.push(m); K.box(0.075, 0.03, 0.075, m, [Math.cos(a) * R, 0.065, Math.sin(a) * R], { p: Hd, r: 0.006 }); }
      var diff = new T.MeshStandardMaterial({ color: '#fbfaf2', emissive: new T.Color('#fff0cc'), emissiveIntensity: 0, transparent: true, opacity: 0.9, side: T.DoubleSide });
      K.mesh(new T.CircleGeometry(0.42, 36), diff, [0, -0.04, 0], { p: Hd, rx: Math.PI / 2, shell: true, cast: false });
      /* open book, pencil, mug */
      var bk = K.group([0.85, 0, 0.45], { ry: -0.12 });
      K.box(1.5, 0.05, 1.0, M.matte('#b8433c'), [0, 0.03, 0], { p: bk, r: 0.015 });
      var c = document.createElement('canvas'); c.width = 256; c.height = 340; var g = c.getContext('2d'); g.fillStyle = '#fffdf4'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#59606c'; for (i = 0; i < 9; i++) g.fillRect(28, 150 + i * 20, 200 - (i % 3) * 34, 6);
      g.fillStyle = '#7cc3ea'; g.fillRect(28, 26, 200, 104); g.fillStyle = '#ffcf33'; g.beginPath(); g.arc(180, 60, 20, 0, 7); g.fill(); g.fillStyle = '#4fa35a'; g.beginPath(); g.moveTo(28, 130); g.lineTo(90, 66); g.lineTo(140, 130); g.fill(); g.beginPath(); g.moveTo(100, 130); g.lineTo(160, 82); g.lineTo(228, 130); g.fill();
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; var pm = new T.MeshStandardMaterial({ map: tx, roughness: 0.9, side: T.DoubleSide });
      [-1, 1].forEach(function (s) { var pg = new T.PlaneGeometry(0.7, 0.92, 14, 1), pp = pg.attributes.position; for (var k = 0; k < pp.count; k++) { var u = (pp.getX(k) * s + 0.35) / 0.7; pp.setZ(k, Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.09 + 0.02 + (1 - u) * 0.02); } pg.computeVertexNormals(); K.mesh(pg, pm, [s * 0.355, 0.055, 0], { p: bk, rx: -Math.PI / 2, cast: false }); });
      var pn = K.group([0.1, 0.05, 1.15], { ry: 0.5 }); K.cyl(0.035, 0.035, 0.8, M.gloss('#f2b01e'), null, { p: pn, rz: Math.PI / 2, seg: 6 }); K.cyl(0.035, 0.004, 0.12, M.wood('#e3bd8b'), [-0.46, 0, 0], { p: pn, rz: -Math.PI / 2, seg: 10 }); K.cyl(0.037, 0.037, 0.08, M.gloss('#ef7c8e'), [0.43, 0, 0], { p: pn, rz: Math.PI / 2, seg: 12 });
      var al = function (s) { return s.v > 0; };
      mains(K, S, [-1.65, 0.9, -1.74], [[-1.7, 0.4, -1.5], [-1.75, 0.06, -1.1], [-1.5, 0.05, -0.6], [-1.35, 0.09, -0.35]], al);
      inner(K, S, [[-1.35, 0.09, -0.35], [B[0], 0.13, B[2]], p0, p1, p2, [0.36, 2.72, 0], [0.38, 2.6, 0]], { n: 30 });
      var bm = K.beam([0.5, 2.36, 0.03], [0.95, 0.03, 0.42], 1.02, '#ffe9b0'); var sp = K.mesh(new T.CircleGeometry(1.02, 48), new T.MeshBasicMaterial({ color: '#ffe7b0', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), [0.95, 0.012, 0.42], { rx: -Math.PI / 2, cast: false });
      var sl = new T.SpotLight('#ffe6bd', 0, 7, 0.55, 0.45, 1.2); sl.position.set(0.5, 2.35, 0.03); sl.target.position.set(0.95, 0, 0.42); K.root.add(sl, sl.target);
      var gl = K.glow([0.55, 2.2, 0.1], '#ffe3a8', 1.7), ph = 0;
      K.particles(120, '#ffc53a', 0.1, function (i, v) { if (!S.xray || S.step < 3 || i > 120 * S.k * S.v / 5) return false; var u = H.frac(ph + H.rnd(i)), a = H.rnd(i + 3) * 6.283, r = Math.sqrt(H.rnd(i + 5)) * (0.15 + u * 0.8); v.set(0.5 + u * 0.45 + Math.cos(a) * r, 2.4 - u * 2.3, 0.03 + u * 0.4 + Math.sin(a) * r); }, { tex: 'spark', o: 1 });
      K.on(function () {
        var q = S.k * S.v / 5; ph += S.dt * 0.6; K.dim = 0.7 - q * 0.22;
        lm.forEach(function (m) { m.emissiveIntensity = 0.05 + q * 1.7; }); diff.emissiveIntensity = q * 1.3;
        bm.material.opacity = q * 0.2; sp.material.opacity = q * 0.2; sl.intensity = q * 3.2; gl.material.opacity = q * 0.5; ring.emissiveIntensity = S.on ? 0.3 + q * 1.2 : 0.05;
      });
      K.label('触摸调光|Touch dimmer', [-0.55, 0.4, 0.3], { to: 1 });
      K.label('平衡弹簧|Balancing spring', [-0.95, 1.05, 0.1], { from: 2, to: 2, xray: true });
      K.label('LED芯片|LED chips', [0.75, 2.45, 0.2], { xray: true, from: 3 });
      K.label('灯罩|Shade', [0.7, 2.95, 0], { from: 4 });
    }
  });

  H.item({
    id: 'night-light', room: 'light', e: '🌙', n: '感应小夜灯|Sensor night light',
    what: '插在插座上的小灯。天黑了，又有人或宠物走过，它才会自己亮。|A small plug-in lamp. It lights by itself only when it is dark and a person or pet walks by.',
    how: '它有两只“眼睛”。光敏元件看天色：越暗，它的电阻越大，芯片就知道是晚上。人体感应器感觉会动的体温：人和动物都会发出看不见的红外线，走动时红外线一变化，芯片就知道有人来了。两个条件都成立，芯片才接通LED；没有动静约20–30秒后就自动熄灭。|It has two “eyes”. A light sensor watches the daylight: in the dark its resistance rises and the chip knows it is night. A motion sensor feels moving body heat: people and animals give off invisible infrared, and when it changes the chip knows someone is there. Only when both are true does it switch on the LEDs. After about 20–30 seconds with no movement they go off.',
    nums: [['亮灯时|When lit', '约 0.5–1 W|about 0.5–1 W'], ['待命时|Waiting', '低于 0.3 W|below 0.3 W'], ['感应距离|Sensing range', '约 3–5 米|about 3–5 m'], ['自动熄灭|Auto-off', '约 20–30 秒|about 20–30 seconds']],
    year: 1873, place: ['英国伦敦|London, UK', 51.51, -0.13],
    hist: '电报工程师史密斯（Willoughby Smith）公布发现：硒这种材料遇到光，导电能力会变。这是后来各种“会看光”的电子元件的起点。|Telegraph engineer Willoughby Smith reported that the material selenium conducts electricity differently when light falls on it. This was a starting point for electronic parts that can “see” light.',
    facts: ['街灯天黑自动亮，用的也是光敏元件。|Street lamps that switch on at dusk use a light sensor too.', '人体感应器看不见人的样子，只感觉到会移动的热，所以不会拍照。|A motion sensor cannot see what you look like. It only feels moving warmth and takes no pictures.'],
    safety: '插紧在插座上，不要用布或纸盖住，也不要让小宝宝拔来玩。不要用在湿的地方。|Push it fully into the socket, never cover it with cloth or paper, and do not let toddlers pull it out to play. Keep it away from wet places.',
    quiz: [
      ['小夜灯什么时候会亮？|When does it light up?', ['中午|At noon', '天黑而且有人走过|When it is dark and someone passes', '一直亮着|All the time'], 1, '两个条件都要成立。|Both conditions must be true.'],
      ['感应器感觉到的是什么？|What does the motion sensor feel?', ['会移动的体温|Moving body heat', '说话声|Voices', '气味|Smells'], 0, '人和动物都会发出红外线。|People and animals give off infrared.'],
      ['为什么这样比较省电？|Why does this save power?', ['灯是纸做的|It is made of paper', '用月光发电|It runs on moonlight', '没人时会自动熄灭|It goes off when nobody is there'], 2, '只在需要时才亮。|It shines only when needed.']
    ],
    wiki: ['Nightlight', '小夜燈'], media: 'plug-in night light sensor',
    ctrl: { n: '周围有多亮|How bright the room is', min: 0, max: 3, step: 1, val: 0, names: ['半夜|Midnight', '傍晚|Dusk', '阴天|Cloudy day', '大白天|Bright day'] },
    out: function (v) { return [['光敏元件说|Light sensor says', v < 2 ? '天黑了|it is dark' : '还很亮|still bright'], ['猫走过时|When the cat passes', v < 2 ? '亮灯|light on' : '不亮|stays off'], ['功率|Power', v < 2 ? '0.7 W' : '0.2 W']]; },
    chain: ['电能|Electricity', '看天色|Sense the dark', '感应体温|Sense body heat', '亮灯|Light on'],
    view: { cam: [0.6, 2.0, 3.7], at: [0, 1.5, -0.4] },
    steps: [
      { c: '小夜灯直接插在墙上，插脚把电送进里面的小电路。|The night light plugs straight into the wall. Its pins bring power to the small circuit inside.', chain: 0, xray: true, cam: [2.0, 2.5, 3.0], at: [0, 1.95, -0.6] },
      { c: '第一只“眼睛”是光敏元件：它发现天黑了。|The first “eye” is the light sensor. It notices that it is dark.', chain: 1, xray: true, cam: [0.7, 2.6, 2.6], at: [0, 2.05, -0.5] },
      { c: '猫咪走过来。它的体温发出看不见的红外线（红点），被第二只“眼睛”感觉到。|The cat walks up. Its warm body gives off invisible infrared (red dots), and the second “eye” feels it.', chain: 2, cam: [1.7, 1.9, 5.0], at: [0, 1.2, -0.1] },
      { c: '天黑，又有动静，芯片就接通电路，LED亮了。|Dark and something moving: the chip closes the circuit and the LEDs light up.', chain: 3, xray: true, cam: [-0.8, 2.4, 2.8], at: [0, 1.95, -0.5] },
      { c: '柔和的光照亮走道。猫走远了，灯又自己熄灭。把滑杆调到白天，它就不亮。|A soft light shows the way. When the cat is gone it goes out by itself. Slide to daytime and it stays off.', chain: 3 }
    ],
    sound: 'click', loud: function () { return 0.12; }, powerAt: 0,
    build: function (K, S) {
      var M = K.m, i, W = -1.0, Y = 1.95;
      K.room('room', { wall: W, paint: '#b7bcd6', floor: '#b48a60' });
      /* a large wall socket */
      K.box(1.85, 1.75, 0.1, M.white(), [0, Y, W + 0.05], { r: 0.05 }); [-0.78, 0.78].forEach(function (x) { K.cyl(0.05, 0.05, 0.02, M.metal(), [x, Y, W + 0.105], { rx: Math.PI / 2 }); K.box(0.07, 0.012, 0.01, M.black(), [x, Y, W + 0.118], { r: 0, rz: 0.6 }); });
      K.box(0.2, 0.34, 0.06, M.white(), [0.66, Y + 0.52, W + 0.12], { rx: 0.12 }); K.box(0.08, 0.05, 0.01, M.plastic('#e4574d'), [0.66, Y + 0.6, W + 0.155], { r: 0, rx: 0.12 });
      var A = K.group([-0.08, Y, W + 0.12]);
      /* body, glowing ring, sensor dome */
      function disc(r, d, m, z, o) { o = o || {}; o.p = A; o.rx = Math.PI / 2; return K.lathe([[0.01, d / 2], [r * 0.8, d / 2], [r * 0.95, d * 0.35], [r, 0], [r, -d / 2], [0.01, -d / 2]], m, [0, 0, z], o); }
      disc(0.66, 0.34, M.white(), 0.18, { shell: true });
      var gm = new T.MeshStandardMaterial({ color: '#fff8e6', emissive: new T.Color('#ffc766'), emissiveIntensity: 0, roughness: 0.5, side: T.DoubleSide });
      var glm = K.torus(0.5, 0.115, gm, [0, 0, 0.36], { p: A, shell: true, cast: false });
      K.cyl(0.36, 0.38, 0.12, M.white(), [0, 0, 0.38], { p: A, rx: Math.PI / 2, shell: true });
      var pir = K.dome(0.19, M.plastic('#f7f7f2', { own: true, transparent: true, opacity: 0.85 }), [0, -0.08, 0.43], { p: A, rx: Math.PI / 2, shell: true });
      for (i = 1; i < 4; i++) K.torus(0.19 * Math.sin(i * 0.4), 0.004, M.matte('#c9ccd2'), [0, -0.08, 0.43 + 0.19 * Math.cos(i * 0.4)], { p: A, shell: true });
      K.cyl(0.055, 0.055, 0.03, M.glass('#ffcf7a', 0.6), [0, 0.22, 0.45], { p: A, rx: Math.PI / 2, shell: true });
      /* inside */
      [[0, 0.3, 0.07], [-0.22, -0.18, 0.05], [0.22, -0.18, 0.05]].forEach(function (p, i) { K.box(i ? 0.13 : 0.08, i ? 0.07 : 0.16, 0.3, M.brass(), [p[0], p[1], -0.02], { p: A, r: 0.01 }); });
      K.pcb(0.8, 0.72, [0, 0, 0.2], { p: A, rx: Math.PI / 2 });
      K.cyl(0.1, 0.1, 0.08, M.metal('#d3d7dc'), [0, -0.08, 0.42], { p: A, rx: Math.PI / 2 }); K.box(0.1, 0.06, 0.02, M.black(), [0, -0.08, 0.465], { p: A, r: 0 });
      K.cyl(0.05, 0.05, 0.03, M.plastic('#d9913a'), [0, 0.22, 0.4], { p: A, rx: Math.PI / 2 }); for (i = 0; i < 4; i++) K.box(0.07, 0.007, 0.004, M.matte('#5a2f12'), [0, 0.195 + i * 0.017, 0.417], { p: A, r: 0 });
      [-0.02, 0.02].forEach(function (x) { K.rod([x, 0.22, 0.39], [x, 0.22, 0.2], 0.006, M.metal(), { p: A }); K.rod([x * 2, -0.08, 0.38], [x * 2, -0.08, 0.2], 0.008, M.metal(), { p: A }); });
      var lm = []; for (i = 0; i < 8; i++) { var a = i / 8 * 6.283 + 0.39, m = M.glow('#ffd36a', 0.05); lm.push(m); K.box(0.09, 0.09, 0.03, m, [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.3], { p: A, r: 0.01 }); }
      var lit = 0, hold = 0, cx = -3, x0 = false;
      var led = function () { return S.xray && lit > 0.2; };
      K.flow([[-0.22, -0.18, -0.1], [-0.22, -0.18, 0.15], [-0.1, 0, 0.24], [0.05, 0.0, 0.26], [0.22, -0.18, 0.15], [0.22, -0.18, -0.1]], { p: A, n: 9, size: 0.12, when: function () { return S.xray; } });
      K.flow([0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [Math.cos(i / 8 * 6.283 + 0.39) * 0.5, Math.sin(i / 8 * 6.283 + 0.39) * 0.5, 0.33]; }), { p: A, n: 16, size: 0.14, when: led });
      /* cat walking past, legs and all */
      var ct = K.group([0, 0, 0.75]), body = cat(K, [0, 0.2, 0], 0, '#7d7468', 1.0, true), legs = []; ct.add(body);
      [[-0.28, 0.13], [-0.28, -0.13], [0.26, 0.13], [0.26, -0.13]].forEach(function (p, i) { var l = K.group([p[0], 0.3, p[1]], { p: ct }); K.cyl(0.055, 0.045, 0.3, M.matte('#7d7468'), [0, -0.14, 0], { p: l, seg: 12 }); legs.push(l); });
      /* infrared from the cat to the sensor */
      K.particles(46, '#ff3b2f', 0.13, function (i, v) {
        if (S.step < 2 || Math.abs(cx) > 1.9) return false; var u = H.frac(S.t * 0.55 + H.rnd(i)), a = H.rnd(i + 3) * 6.283, q = 0.3 * (1 - u) + 0.04;
        v.set(H.lerp(cx, -0.08, u) + Math.cos(a) * q, H.lerp(0.55, Y - 0.08, u) + Math.sin(a) * q * 0.7, H.lerp(0.75, W + 0.75, u));
      }, { tex: 'spark', o: 1 });
      /* daylight reaching the light sensor */
      K.wind([0.9, 3.4, 1.0], [-0.98, -1.25, -1.35], function () { return S.v * 0.3; }, { n: 36, spread: 0.22, len: 2.1, fan: -0.6, color: '#f2a81d' });
      var gl = K.glow([-0.08, Y, W + 0.7], '#ffc766', 4), pl = pointLight(K, [-0.08, 1.7, 0.1], '#ffc070', 7), wt = 0;
      K.on(function () {
        var dark = S.v < 2;
        wt += S.dt * 0.55; var c = Math.cos(wt + 1.9), sgn = Math.sin(wt + 1.9) > 0 ? 1 : -1; cx = S.step < 2 ? -4.5 : -c * 2.9;
        if (S.step === 3) { cx = -0.75 + Math.sin(S.t * 0.8) * 0.3; sgn = Math.cos(S.t * 0.8) > 0 ? 1 : -1; }
        ct.position.x = cx; ct.visible = S.step >= 2; ct.rotation.y = sgn > 0 ? 0 : Math.PI;
        legs.forEach(function (l, i) { l.rotation.z = Math.sin(S.t * 7 + (i % 3 ? Math.PI : 0)) * 0.4; }); body.position.y = 0.2 + Math.abs(Math.sin(S.t * 7)) * 0.015;
        if (dark && S.step >= 2 && Math.abs(cx) < 1.9) hold = 0.8; else hold = Math.max(0, hold - S.dt); if (!dark) hold = 0;
        lit += ((hold > 0 ? 1 : 0) - lit) * Math.min(1, S.dt * 4);
        K.dim = [0.92, 0.66, 0.25, 0][S.v] - lit * 0.12;
        gm.emissiveIntensity = lit * 1.25; lm.forEach(function (m) { m.emissiveIntensity = 0.05 + lit * 1.7; }); gl.material.opacity = lit * (S.xray ? 0.12 : 0.4); pl.intensity = lit * (S.xray ? 0.5 : 1.0);
      });
      K.label('光敏元件|Light sensor', [-0.08, Y + 0.38, W + 0.6], { xray: true, to: 1 });
      K.label('人体感应器|Motion sensor', [0.45, Y - 0.12, W + 0.6], { from: 2 });
      K.label('LED', [-0.5, Y + 0.45, W + 0.45], { xray: true, from: 3 });
      K.label('插脚|Pins', [0.3, Y - 0.3, W], { xray: true, to: 0 });
    }
  });

  H.item({
    id: 'torch', room: 'light', e: '🔦', n: '手电筒|Torch',
    what: '用电池的手提灯，停电或走夜路时把一束光照向前方。|A hand-held battery lamp that sends a beam of light ahead in a blackout or on a dark path.',
    how: '电池里的化学物质把电子推出来。推上开关，金属片接通，电流就能从电池流过开关，到LED，再沿着筒身回到电池，绕成一个圈。LED发光后，碗形的反光杯把四散的光收成一束，射到远处。开关一断，圈子断了，灯就灭。|Chemicals in the batteries push electrons out. Slide the switch and metal strips touch, so current can flow from the batteries through the switch to the LED and back along the case: a complete loop. The LED shines, and a bowl-shaped mirror gathers the scattered light into one beam. Open the switch, the loop breaks and the light goes out.',
    nums: [['一节干电池|One dry cell', '1.5 V'], ['亮度|Brightness', '约 50–1000 流明|about 50–1000 lumens'], ['照射距离|Beam distance', '约 50–300 米|about 50–300 m'], ['使用时间|Running time', '约 3–50 小时|about 3–50 hours']],
    year: 1899, place: ['美国纽约|New York, USA', 40.71, -74.01],
    hist: '大卫·米塞尔（David Misell）的筒形手电筒取得专利：干电池排在纸筒里，前面是灯泡和反光杯，跟今天的样子很像。|David Misell’s tube-shaped electric hand torch was patented. Dry cells sat in a paper tube behind a bulb and reflector, much like today.',
    facts: ['英文“flashlight”的意思是“闪一下的灯”，因为早期的电池很弱，只能亮一下就要休息。|The American word “flashlight” comes from early batteries so weak that the lamp was lit only in short flashes.', '电池长期不用要拿出来，不然漏液会弄坏手电筒。|Take the batteries out if you will not use it for long, or they may leak and ruin it.'],
    safety: '不要把强光照进人或动物的眼睛。纽扣电池和小电池吞下去非常危险，要收好；新旧电池不要混用。|Never shine a strong beam into anyone’s eyes. Swallowing small or button batteries is extremely dangerous, so lock them away. Do not mix old and new batteries.',
    quiz: [
      ['开关推上时发生什么？|What happens when you slide the switch on?', ['电池变重|The battery gets heavier', '电路接成一个圈|The circuit becomes a complete loop', '水流出来|Water flows out'], 1, '要绕成一圈，电流才会走。|Current flows only in a complete loop.'],
      ['碗形的反光杯做什么？|What does the bowl-shaped mirror do?', ['把光收成一束|Gathers light into a beam', '装汤|Holds soup', '给电池充电|Charges the battery'], 0, '它把四散的光反射向前方。|It reflects scattered light forwards.'],
      ['手电筒的电从哪里来？|Where does its electricity come from?', ['墙上的插座|The wall socket', '月亮|The moon', '电池里的化学能|Chemical energy in the batteries'], 2, '化学能变成电能，再变成光。|Chemical energy becomes electricity, then light.']
    ],
    wiki: ['Flashlight', '手电筒'], media: 'flashlight torch LED handheld',
    ctrl: { n: '模式|Mode', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '弱光|Low', '强光|High', '闪光|Flash'] },
    out: function (v) { return [['亮度|Brightness', [0, 60, 300, 300][v] + ' lm'], ['电池可用|Battery lasts', ['很久|a long time', '约 30 小时|about 30 h', '约 5 小时|about 5 h', '约 9 小时|about 9 h'][v]], ['电路|Circuit', v ? '接通|closed' : '断开|open']]; },
    chain: ['化学能|Chemical energy', '电能|Electricity', 'LED发光|LED shines', '一束光|A beam'],
    view: { cam: [1.7, 2.3, 5.9], at: [0.3, 1.6, -0.3] },
    steps: [
      { c: '停电了！手电筒不用插座，电存在里面的两节电池里。|A blackout! A torch needs no socket: its energy is stored in two batteries.', chain: 0, xray: true, cam: [3.0, 2.2, 4.2], at: [-0.2, 1.25, 0.1] },
      { c: '推上开关，金属片碰在一起，电路变成一个完整的圈。|Slide the switch and metal strips touch. The circuit is now a complete loop.', chain: 1, xray: true, cam: [2.2, 2.8, 3.0], at: [-0.25, 1.35, 0.1] },
      { c: '电流从电池出发，经过开关到LED，再沿着筒身回到电池。|Current leaves the batteries, passes the switch to the LED and returns along the case.', chain: 1, xray: true, cam: [2.8, 1.6, 3.3], at: [-0.1, 1.3, 0] },
      { c: 'LED向四面发光，碗形的反光杯把光收成一束。|The LED shines in all directions, and the bowl-shaped mirror gathers the light into a beam.', chain: 2, xray: true, cam: [2.6, 2.0, 1.4], at: [0.2, 1.6, -0.5] },
      { c: '一束亮光照到墙上。试试弱光、强光和闪光。|A bright beam lands on the wall. Try low, high and flash.', chain: 3 }
    ],
    sound: 'click', loud: function (S) { return S.k * (S.v === 3 ? 0.4 : S.v ? 0.1 : 0); },
    build: function (K, S) {
      var M = K.m, i, red = M.gloss('#d23b32'), blk = M.rubber('#23272d'), W = -1.9;
      K.room('desk', { wall: W, paint: '#a4aabd', top: '#9c7048' });
      /* rests on a wooden cradle, pointing up and back at the wall; +x of G is forwards */
      var G = K.group([-0.35, 1.3, 0.25], { ry: 0.85, rz: 0.33 });
      K.box(0.95, 0.12, 0.8, M.wood('#7c4d2c'), [-0.35, 0.06, 0.25], { ry: 0.85 });
      var cr = K.group([-0.35, 0, 0.25], { ry: 0.85 }); [[-0.3, 0.8], [0.3, 1.02]].forEach(function (q) { K.box(0.1, q[1], 0.6, M.wood('#a5744a'), [q[0], q[1] / 2 + 0.05, 0], { p: cr }); });
      function tubeX(prof, mat, o) { o = o || {}; o.p = G; o.rz = -Math.PI / 2; return K.lathe(prof, mat, null, o); }
      tubeX([[0.33, -1.3], [0.34, -1.26], [0.34, 0.42], [0.36, 0.5]], red, { shell: true });
      for (i = 0; i < 9; i++) K.torus(0.342, 0.016, blk, [-1.05 + i * 0.11, 0, 0], { p: G, ry: Math.PI / 2, shell: true });
      tubeX([[0.02, -1.46], [0.28, -1.45], [0.36, -1.38], [0.37, -1.24], [0.34, -1.2]], blk, { shell: true });
      tubeX([[0.36, 0.48], [0.42, 0.56], [0.56, 0.82], [0.6, 0.9], [0.6, 1.12], [0.56, 1.16], [0.52, 1.14]], red, { shell: true });
      for (i = 0; i < 18; i++) { var a = i / 18 * 6.283; K.box(0.16, 0.03, 0.05, blk, [1.0, Math.cos(a) * 0.605, Math.sin(a) * 0.605], { p: G, rx: a, r: 0.008, shell: true }); }
      tubeX([[0.01, 1.1], [0.53, 1.1]], M.glass('#e6f6ff', 0.3));
      /* reflector and LED */
      var pr = []; for (i = 0; i <= 14; i++) { var rr = 0.08 + i / 14 * 0.42; pr.push([rr, 0.52 + rr * rr * 2.2]); }
      tubeX(pr, M.chrome());
      K.cyl(0.2, 0.2, 0.05, M.metal(), [0.46, 0, 0], { p: G, rz: Math.PI / 2 }); K.box(0.02, 0.2, 0.2, M.white(), [0.5, 0, 0], { p: G, r: 0 });
      var lm = M.glow('#ffe58a', 0.05); K.ball(0.07, lm, [0.55, 0, 0], { p: G });
      /* batteries, spring, strips */
      [-0.77, 0.0].forEach(function (x) {
        K.cyl(0.235, 0.235, 0.66, M.gloss('#2f3a48'), [x, 0, 0], { p: G, rz: Math.PI / 2 }); K.cyl(0.238, 0.238, 0.17, M.gloss('#e3a52c'), [x + 0.245, 0, 0], { p: G, rz: Math.PI / 2 });
        K.cyl(0.08, 0.08, 0.07, M.chrome(), [x + 0.36, 0, 0], { p: G, rz: Math.PI / 2 }); K.cyl(0.21, 0.21, 0.02, M.metal(), [x - 0.335, 0, 0], { p: G, rz: Math.PI / 2 });
        K.text('−  1.5V  +', 0.56, 0.15, [x, 0, 0.243], { p: G, color: '#ffffff' });
      });
      K.coil([-1.25, 0, 0], 0.13, 0.26, 4, 0.016, M.chrome(), { p: G, axis: 'x' });
      K.tube([[-1.38, 0, 0], [-1.38, 0.27, 0], [-0.45, 0.28, 0]], 0.02, M.copper(), { p: G, sharp: true }); K.tube([[-0.16, 0.28, 0], [0.42, 0.28, 0], [0.46, 0.14, 0]], 0.02, M.copper(), { p: G, sharp: true });
      var sw = K.group([-0.3, 0.36, 0], { p: G }); K.box(0.5, 0.05, 0.2, blk, [0, 0, 0], { p: sw, r: 0.02, shell: true });
      var btn = K.group([0, 0.05, 0], { p: sw }); K.box(0.2, 0.09, 0.15, M.plastic('#f2f2ee'), null, { p: btn, r: 0.03, shell: true }); var br = K.box(0.34, 0.025, 0.07, M.brass(), [0, -0.105, 0], { p: btn, r: 0 });
      var on = function () { return S.on && S.v > 0; };
      K.flow([[-1.38, 0, 0], [-1.1, 0, 0], [0.36, 0, 0], [0.5, 0, 0]], { p: G, n: 12, size: 0.2, when: function () { return on() && S.xray; } });
      K.flow([[0.5, 0.06, 0], [0.46, 0.28, 0], [-0.3, 0.29, 0], [-1.38, 0.28, 0], [-1.38, 0, 0]], { p: G, n: 14, size: 0.2, when: function () { return on() && S.xray; } });
      /* rays: out to the mirror, then straight ahead */
      var ph = 0, q = 0;
      K.particles(150, '#ffc21f', 0.09, function (i, v) {
        if (!S.xray || S.step < 3 || i > 150 * q) return false; var u = H.frac(ph + H.rnd(i)), a = H.rnd(i + 3) * 6.283, r = 0.16 + H.rnd(i + 5) * 0.34, x = 0.52 + r * r * 2.2;
        if (u < 0.25) { var w = u / 0.25; v.set(H.lerp(0.55, x, w), Math.cos(a) * r * w, Math.sin(a) * r * w); } else v.set(x + (u - 0.25) * 1.9, Math.cos(a) * r, Math.sin(a) * r);
      }, { p: G, tex: 'spark', o: 1 });
      /* beam to the wall */
      G.updateMatrixWorld(true); var f = G.localToWorld(new T.Vector3(1.12, 0, 0)), d = G.localToWorld(new T.Vector3(2.12, 0, 0)).sub(f), t = (W + 0.02 - f.z) / d.z, hit = f.clone().addScaledVector(d, t);
      var bm = K.beam(f, hit, 0.86, '#fff0bd'); bm.geometry = new T.CylinderGeometry(0.5, 0.86, f.distanceTo(hit), 40, 1, true);
      function spot(r, o) { var m = K.mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: '#fff3c9', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), [hit.x, hit.y, W + 0.012 + o], { cast: false }); m.scale.set(1.2, 1.06, 1); return m; }
      var s1 = spot(0.92, 0), s2 = spot(0.52, 0.004), lens = K.glow([1.2, 0, 0], '#fff0c0', 1.7, { p: G }), pl = pointLight(K, [hit.x - 0.2, hit.y, W + 0.8], '#ffe9bd', 5), fl = 0;
      K.on(function () {
        fl += S.dt; ph += S.dt * 0.7; var want = !S.on ? 0 : [0, 0.4, 1, H.frac(fl * 2.2) < 0.5 ? 1 : 0][S.v]; q = want * S.k;
        lm.emissiveIntensity = 0.05 + q * 1.9; bm.material.opacity = q * 0.3; s1.material.opacity = q * 0.45; s2.material.opacity = q * 0.75; lens.material.opacity = q * 0.8; pl.intensity = q * 0.8; K.dim = 0.84 - q * 0.14;
        btn.position.x += ((on() ? 0.0 : -0.14) - btn.position.x) * Math.min(1, S.dt * 8 + (S.force ? 0.5 : 0));
      });
      K.label('电池|Batteries', G.localToWorld(new T.Vector3(-0.77, -0.35, 0)), { xray: true });
      K.label('开关|Switch', G.localToWorld(new T.Vector3(-0.3, 0.55, 0)), { from: 0, to: 2 });
      K.label('反光杯|Reflector', G.localToWorld(new T.Vector3(0.75, 0.62, 0)), { xray: true, from: 2 });
      K.label('LED', G.localToWorld(new T.Vector3(0.55, -0.15, 0.1)), { xray: true, from: 2 });
    }
  });
})();
