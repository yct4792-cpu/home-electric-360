/* Set C, part 2: pressure washer and the two water heaters. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, PI = Math.PI;

  H.item({
    id: 'pressure-washer', room: 'clean', e: '💦', n: '高压清洗机|Pressure washer',
    what: '用电动水泵把自来水加压，从细小的喷嘴射出很急的水柱，用来冲洗汽车、地砖和墙壁。|It uses an electric pump to squeeze tap water and shoot it out of a tiny nozzle in a fast jet, for washing cars, floors and walls.',
    how: '马达转动一个斜盘，斜盘推着几根小活塞来回运动。活塞吸入自来水，再用力推出去。水被挤进很小的喷嘴，速度变得很快，冲击力把污垢打掉。|A motor turns a tilted plate that pushes small pistons to and fro. The pistons draw in tap water and force it out. Squeezed through a tiny nozzle, the water speeds up and knocks dirt off.',
    nums: [['功率|Power', '1.2–2 kW'], ['压力|Pressure', '约 80–150 巴|about 80–150 bar'], ['出水量|Flow', '约 5–7 升/分|about 5–7 L/min'], ['自来水压力|Tap pressure', '约 1–4 巴|about 1–4 bar']],
    year: 1927, place: ['美国宾夕法尼亚州|Pennsylvania, USA', 40.27, -76.88],
    hist: '1920 年代，美国的弗兰克·奥费尔特（Frank Ofeldt）做出早期的高压蒸汽清洗设备；后来发展出冷水高压清洗机。|In the 1920s Frank Ofeldt in the USA made an early high-pressure steam cleaner; cold-water pressure washers developed later.',
    facts: ['用高压水枪洗车，通常比一直开着水管省水。|Washing a car with a pressure washer usually uses less water than a running hose.', '水柱越细越集中，冲击力越强，但清洗的面积越小。|A narrower jet hits harder but cleans a smaller patch.'],
    safety: '高压水柱能割破皮肤，绝对不可对着人或动物；不要对着插座和电器喷水。|The jet can cut skin: never point it at people or animals, or at sockets and appliances.',
    quiz: [
      ['水柱为什么那么急？|Why is the jet so fast?', ['水泵加压再经过细喷嘴|A pump pressurises it through a tiny nozzle', '水很热|The water is hot', '加了汽油|Petrol is added'], 0, '同样多的水挤过小孔，就必须跑得更快。|The same water through a small hole has to move faster.'],
      ['可以对着朋友喷吗？|May you spray a friend with it?', ['可以，很凉快|Yes, it is cooling', '绝对不可以|Absolutely not', '远一点就行|Only from far away'], 1, '高压水会伤人。|High-pressure water injures.'],
      ['泵里是什么在推水？|What pushes the water in the pump?', ['扇叶|A fan blade', '活塞|Pistons', '磁铁直接推水|A magnet pushes the water'], 1, '活塞来回运动吸水和压水。|Pistons move to and fro to draw in and push out water.']
    ],
    wiki: ['Pressure washing', '高压清洗'], media: 'pressure washer',
    ctrl: { n: '水压档位|Pressure level', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '低|Low', '中|Medium', '高|High'] },
    out: function (v) { return [['压力|Pressure', [0, 60, 90, 120][v] + ' 巴|' + [0, 60, 90, 120][v] + ' bar'], ['功率|Power', [0, 900, 1300, 1700][v] + ' W'], ['水量|Flow', [0, 4, 5, 6][v] + ' 升/分|' + [0, 4, 5, 6][v] + ' L/min']]; },
    chain: ['电能|Electricity', '磁场|Magnetism', '转动|Rotation', '活塞泵|Pistons', '高压水|Jet'],
    view: { cam: [1.8, 2.6, 6.0], at: [0.1, 1.15, 0.1] },
    steps: [
      { c: '电从插座经过电线来到机器；同时水管把自来水送进来。|Power comes from the socket down the cable, while a hose brings in tap water.', chain: 0 },
      { c: '扣下扳机，马达线圈通电，磁场带动转子旋转。|Squeeze the trigger: the motor coils are powered and the magnetic field spins the rotor.', chain: 1, xray: true, cam: [3.0, 2.0, 2.8], at: [-0.55, 0.9, 0] },
      { c: '轴上的斜盘一圈圈地推动三根活塞，吸水再压水。|A tilted plate on the shaft pushes three pistons in turn: suck in, push out.', chain: 3, xray: true, cam: [0.4, 2.2, 3.4], at: [-0.35, 0.9, 0] },
      { c: '高压水沿着软管进喷枪，从细喷嘴喷出。|High-pressure water runs down the hose into the gun and out of the tiny nozzle.', chain: 4, cam: [1.6, 2.6, 6.2], at: [0.5, 1.2, 0.3] },
      { c: '急速的水柱打掉污垢，地砖露出干净的颜色。|The fast jet knocks the dirt off and the clean tile shows through.', chain: 4 }
    ],
    sound: 'motor',
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { ground: '#b9bdc2', paint: '#eadfcb' });
      /* body on wheels */
      var B = K.group([-0.6, 0, 0]);
      var yel = M.gloss('#f2b417');
      K.box(1.15, 1.35, 0.8, yel, [0, 1.0, 0], { p: B, r: 0.26, shell: true });
      K.box(0.7, 0.16, 0.82, M.black(), [0, 0.3, 0], { p: B, shell: true });
      K.box(0.5, 0.42, 0.04, M.black(), [0, 1.18, 0.41], { p: B, shell: true });
      K.text('高压 120', 0.4, 0.13, [0, 1.18, 0.44], { p: B, color: '#fff' });
      for (var v = 0; v < 4; v++) K.box(0.5, 0.035, 0.03, M.black(), [0, 0.6 + v * 0.09, 0.41], { p: B });
      K.tube([[-0.36, 1.66, 0], [-0.4, 2.2, 0], [0, 2.3, 0], [0.4, 2.2, 0], [0.36, 1.66, 0]], 0.055, M.black(), { p: B });
      [-0.44, 0.44].forEach(function (z) {
        K.cyl(0.3, 0.3, 0.14, M.rubber('#22252a'), [-0.4, 0.3, z], { p: B, rx: PI / 2 });
        K.cyl(0.13, 0.13, 0.16, M.metal(), [-0.4, 0.3, z], { p: B, rx: PI / 2 });
      });
      K.box(0.3, 0.14, 0.6, M.black(), [0.45, 0.07, 0], { p: B });
      /* motor, wobble plate, three pistons, manifold */
      var mo = K.motor([-0.22, 0.95, 0], { p: B, r: 0.32, len: 0.42, axis: 'x' });
      var plate = K.group([0.12, 0.95, 0], { p: B });
      var disc = K.group(null, { p: plate });
      K.cyl(0.25, 0.25, 0.05, M.brass(), null, { p: disc, rz: PI / 2 });
      disc.rotation.z = 0.28;
      var pist = [];
      for (var i = 0; i < 3; i++) {
        var a = i / 3 * PI * 2, y = 0.95 + Math.cos(a) * 0.15, z = Math.sin(a) * 0.15;
        var pg = K.group([0.27, y, z], { p: B });
        K.cyl(0.045, 0.045, 0.2, M.chrome(), null, { p: pg, rz: PI / 2 });
        K.cyl(0.068, 0.068, 0.17, M.metal('#8e959f'), [0.42, y, z], { p: B, rz: PI / 2, open: true });
        pist.push({ g: pg, a: a });
      }
      K.box(0.1, 0.46, 0.46, M.brass(), [0.54, 0.95, 0], { p: B, shell: true });
      /* current inside */
      K.flow([[-1.1, 0.45, 0], [-1.0, 0.9, 0.3], [-0.82, 0.95, 0.3]], { n: 6, when: function () { return S.on && S.v > 0 && S.xray; } });
      K.mains([-1.55, 1.5, -2.93], [[-1.6, 0.9, -2.6], [-1.75, 0.08, -1.6], [-1.7, 0.08, -0.4], [-1.15, 0.4, 0]]);
      /* tap and inlet hose */
      K.cyl(0.05, 0.05, 0.35, M.brass(), [0.9, 1.7, -2.82], { rx: PI / 2 });
      K.box(0.22, 0.06, 0.07, M.plastic('#d8322c'), [0.9, 1.86, -2.76]);
      var inlet = [[0.9, 1.68, -2.65], [0.95, 0.5, -2.3], [0.65, 0.1, -1.2], [0.2, 0.3, -0.6], [-0.06, 0.8, -0.25], [-0.06, 0.9, 0]];
      K.tube(inlet, 0.055, M.glass('#3b8fd6', 0.55));
      K.flow(inlet, { color: '#2a8fe0', size: 0.12, speed: 0.9, sharp: false, when: function () { return S.v > 0; } });
      /* high pressure hose, gun and lance */
      var hp = [[-0.02, 0.95, 0.12], [0.1, 0.45, 0.6], [0.5, 0.08, 1.0], [1.05, 0.35, 0.9], [0.95, 1.3, 0.55], [0.78, 1.62, 0.42]];
      K.tube(hp, 0.045, M.rubber('#1f2228'));
      K.flow(hp, { color: '#1c7fe0', size: 0.13, speed: 2.4, sharp: false, when: function () { return S.step >= 3 && S.v > 0; } });
      var gun = K.group([0.78, 1.72, 0.42]);
      K.box(0.42, 0.17, 0.14, M.black(), [0.08, 0.02, 0], { p: gun });
      K.box(0.13, 0.36, 0.11, M.black(), [-0.07, -0.19, 0], { p: gun, rz: -0.28 });
      var trig = K.box(0.04, 0.17, 0.07, yel, [0.07, -0.13, 0], { p: gun });
      K.rod([0.28, 0.02, 0], [0.82, -0.2, 0.02], 0.032, M.chrome(), { p: gun });
      K.cyl(0.05, 0.03, 0.11, M.brass(), [0.85, -0.213, 0.02], { p: gun, rz: PI / 2 + 0.39 });
      /* dirty tiles that get clean */
      var dirt = new T.MeshStandardMaterial({ color: '#6b5236', roughness: 0.95, transparent: true, opacity: 0.85 });
      K.box(1.3, 0.04, 1.3, M.ceramic('#d9e8ee'), [1.55, 0.02, 0.5], { r: 0 });
      var spots = [], clean = 0;
      for (var s = 0; s < 26; s++) {
        var sp = K.mesh(new T.CircleGeometry(0.11 + H.rnd(s) * 0.09, 12), dirt, [1.0 + H.rnd(s + 1) * 1.1, 0.045 + s * 0.0002, -0.05 + H.rnd(s + 2) * 1.1], { rx: -PI / 2, cast: false });
        spots.push(sp);
      }
      var NOZ = [1.68, 1.5, 0.44], HIT = [1.62, 0.05, 0.5];
      K.particles(320, '#3b9fee', 0.075, function (i, p) {
        var k = S.v / 3;
        if (S.step < 3 || S.v === 0 || i >= 130 + 190 * k) return false;
        var u = H.frac(S.t * (1.6 + k * 1.6) + H.rnd(i)), spread = 0.03 + u * 0.14;
        p.set(H.lerp(NOZ[0], HIT[0], u) + (H.rnd(i + 2) - 0.5) * spread, H.lerp(NOZ[1], HIT[1], u), H.lerp(NOZ[2], HIT[2], u) + (H.rnd(i + 3) - 0.5) * spread);
      }, { tex: 'drop' });
      K.particles(130, '#8fccf5', 0.08, function (i, p) {
        if (S.step < 3 || S.v === 0) return false;
        var u = H.frac(S.t * 1.7 + H.rnd(i + 9)), a = H.rnd(i + 4) * 6.283, r = u * (0.35 + 0.2 * S.v) * (0.4 + H.rnd(i));
        p.set(HIT[0] + Math.cos(a) * r, 0.05 + Math.sin(u * PI) * 0.28 * H.rnd(i + 5), HIT[2] + Math.sin(a) * r);
      }, { tex: 'drop' });
      var ang = 0;
      K.on(function () {
        var run = S.step >= 1 ? S.k * S.v : 0;
        ang += S.dt * run * (S.xray ? 2.6 : 6);
        mo.run(ang, S.k * (S.v > 0 ? 1 : 0));
        disc.rotation.z = 0.28;
        plate.rotation.x = ang;
        for (var i = 0; i < 3; i++) pist[i].g.position.x = 0.27 + Math.cos(ang - pist[i].a) * 0.06;
        trig.position.x = run > 0.05 ? 0.03 : 0.07;
        /* dirt comes off during the last step */
        clean = S.step === 4 && S.v > 0 ? Math.max(clean, S.f * (0.4 + 0.2 * S.v)) : S.step < 4 ? 0 : clean;
        for (var j = 0; j < spots.length; j++) spots[j].visible = H.rnd(j + 40) > clean * 1.3;
      });
      K.label('马达|Motor', [-0.85, 1.45, 0.3], { xray: true });
      K.label('活塞泵|Piston pump', [-0.2, 0.5, 0.4], { xray: true, from: 2 });
      K.label('进水管|Water in', [0.95, 0.9, -2.3]);
      K.label('喷嘴|Nozzle', [1.66, 1.62, 0.44], { from: 3 });
    }
  });

  /* ---------- shared bathroom bits ---------- */
  function shower(K, S, x, when, hot) {
    var M = K.m;
    K.tube([[x, 0.9, -2.9], [x, 2.9, -2.9], [x, 3.1, -2.6], [x, 3.1, -1.7]], 0.04, M.chrome());
    K.cyl(0.24, 0.1, 0.12, M.chrome(), [x, 3.04, -1.65], { rx: 0.25 });
    K.particles(240, '#6cc3f2', 0.075, function (i, p) {
      if (!when()) return false;
      var u = H.frac(S.t * 1.3 + H.rnd(i)), a = H.rnd(i + 2) * 6.283, r = Math.sqrt(H.rnd(i + 3)) * (0.2 + u * 0.25);
      p.set(x + Math.cos(a) * r, 2.98 - u * u * 2.95, -1.62 + Math.sin(a) * r);
    }, { tex: 'drop' });
    K.steam([x, 0.3, -1.6], function () { return when() ? hot() : 0; }, { h: 2.4, r: 0.35, n: 40, o: 0.4 });
  }

  H.item({
    id: 'water-heater-instant', room: 'bath', e: '🚿', n: '即热式热水器|Instant water heater',
    what: '装在浴室墙上的小机器，水流过时马上加热，不需要储水。在马来西亚的家里很常见。|A small box on the bathroom wall that heats water while it flows through, with no storage. Very common in Malaysian homes.',
    how: '打开花洒，水流推动流量开关，电热管才通电。水流经很热的电热管时吸收热量，几秒钟就变热。温度旋钮控制电热功率。水一停，电也马上断开。|Turning on the shower moves a flow switch, which powers the element. Water passing the hot element soaks up heat within seconds. The knob sets how much power is used, and it cuts off when the water stops.',
    nums: [['功率|Power', '3.5–4.5 kW'], ['电流|Current', '约 15–20 A|about 15–20 A'], ['加热时间|Heating time', '几秒钟|a few seconds'], ['保护装置|Protection', 'ELCB/RCCB + 接地|ELCB/RCCB + earth']],
    year: 1927, place: ['德国斯图加特|Stuttgart, Germany', 48.78, 9.18],
    hist: '20 世纪初，德国等地的厂商开始生产电热的即热式热水器；这里的年份是代表性的早期年代。|In the early 20th century makers in Germany and elsewhere began producing electric flow-through water heaters; the year shown stands for that early period.',
    facts: ['即热式热水器没有储水箱，所以没有等待，也不会放冷浪费热量。|With no tank there is no waiting and no stored heat going to waste.', '功率很大，所以要用独立的电路和较粗的电线。|It draws so much power that it needs its own circuit and thick wires.'],
    safety: '必须有接地线和漏电开关（ELCB/RCCB），由合格电工安装；漏水、有焦味或触电感觉要立刻关电。|It must be earthed, on an ELCB/RCCB and fitted by a qualified electrician. Switch off at once if it leaks, smells burnt or tingles.',
    quiz: [
      ['它什么时候才加热？|When does it heat?', ['整天都在加热|All day', '有水流过时|Only while water flows', '只在晚上|Only at night'], 1, '流量开关感应到水流才通电。|A flow switch powers it only when water moves.'],
      ['漏电开关有什么用？|What is the ELCB/RCCB for?', ['发现漏电就马上断电|It cuts power if current leaks', '让水更热|It makes water hotter', '省水|It saves water'], 0, '这是防止触电的保护。|It protects against electric shock.'],
      ['水流开得很大，水温通常会？|If you open the water more, it usually gets?', ['更热|Hotter', '较不热|Less hot', '一样|The same'], 1, '同样的热量分给更多的水。|The same heat is shared by more water.']
    ],
    wiki: ['Tankless water heating', '热水器'], media: 'electric shower heater',
    ctrl: { n: '温度旋钮|Temperature knob', min: 0, max: 3, step: 1, val: 2, names: ['冷水|Cold', '温|Warm', '热|Hot', '很热|Very hot'] },
    out: function (v) { return [['出水|Water', ['约 28°C|about 28°C', '约 35°C|about 35°C', '约 39°C|about 39°C', '约 43°C|about 43°C'][v]], ['功率|Power', ['0 kW', '1.8 kW', '2.8 kW', '3.6 kW'][v]], ['电流|Current', ['0 A', '8 A', '12 A', '16 A'][v]]]; },
    chain: ['电能|Electricity', '流量开关|Flow switch', '热|Heat', '热水|Hot water'],
    view: { cam: [1.0, 2.5, 4.4], at: [0, 1.95, -1.9] },
    steps: [
      { c: '电从独立的开关经过粗电线来到热水器。冷水管也接在下面。|Power arrives on its own switched circuit through thick wires; the cold water pipe joins underneath.', chain: 0 },
      { c: '打开花洒，水流推动流量开关，电路接通。|Turn on the shower: the moving water lifts the flow switch and closes the circuit.', chain: 1, xray: true, cam: [-0.2, 2.0, 0.6], at: [-0.55, 1.95, -2.7] },
      { c: '电热管发热变红，热量传给流过的水。|The element heats up and passes its heat to the water flowing past.', chain: 2, xray: true, cam: [-1.6, 2.3, 0.2], at: [-0.5, 2.05, -2.7] },
      { c: '热水从花洒喷出，水越热蒸气越多。|Hot water comes out of the shower; the hotter it is, the more steam.', chain: 3 }
    ],
    sound: 'water',
    build: function (K, S) {
      var M = K.m, flowing = function () { return S.step >= 1; };
      K.room('bath');
      var U = K.group([-0.55, 2.05, -2.82]);
      K.box(1.05, 1.35, 0.34, M.white(), [0, 0, 0], { p: U, r: 0.14, shell: true });
      K.box(0.9, 0.3, 0.04, M.gloss('#cfd6dd'), [0, 0.45, 0.17], { p: U, shell: true });
      K.text('INSTANT HEATER', 0.7, 0.11, [0, 0.45, 0.2], { p: U, color: '#33455e' });
      var knob = K.group([0.18, -0.25, 0.2], { p: U });
      K.cyl(0.18, 0.2, 0.09, M.chrome(), null, { p: knob, rx: PI / 2 });
      K.box(0.035, 0.14, 0.03, M.plastic('#d8322c'), [0, 0.09, 0.05], { p: knob });
      var led = K.led([-0.85, 1.75, -2.6], '#2ecc71', 0.035);
      /* inside: heating chamber, coil element, flow switch */
      var glass = K.cyl(0.19, 0.19, 0.85, M.glass('#bfe3ff', 0.22), [-0.18, 0.0, 0], { p: U });
      var em = M.glow('#ff5a1f', 0); em.color.set('#9a9da3'); em.metalness = 0.6;
      K.coil([-0.18, 0, 0], 0.1, 0.72, 9, 0.026, em, { p: U });
      var flap = K.group([-0.18, -0.52, 0], { p: U });
      K.cyl(0.1, 0.1, 0.08, M.brass(), null, { p: flap });
      var sw = K.box(0.2, 0.09, 0.12, M.black(), [0.16, -0.52, 0], { p: U });
      var contact = K.ball(0.035, M.glow('#ffd21f', 0), [0.16, -0.45, 0.06], { p: U });
      K.pcb(0.34, 0.26, [0.22, 0.12, -0.02], { p: U, rx: PI / 2 });
      /* cold pipe in, hot pipe out to the shower */
      var cold = [[-1.5, 0.4, -2.88], [-1.5, 0.9, -2.85], [-0.73, 1.05, -2.82], [-0.73, 1.5, -2.82]];
      K.tube(cold, 0.055, M.glass('#2f7fd8', 0.6), { sharp: true });
      K.flow(cold, { color: '#1c6fe0', size: 0.13, speed: 0.9, when: flowing });
      var inner = [[-0.73, 1.6, -2.82], [-0.73, 2.4, -2.82], [-0.73, 2.55, -2.82]];
      K.flow(inner, { color: '#ff5a3c', size: 0.13, speed: 0.6, when: function () { return flowing() && S.step >= 2 && S.v > 0 && S.xray; } });
      var hot = [[-0.73, 2.55, -2.82], [-0.73, 2.82, -2.85], [0.1, 2.85, -2.9], [0.3, 1.2, -2.9], [0.9, 0.9, -2.9]];
      K.tube(hot, 0.045, M.chrome(), { sharp: true });
      K.flow(hot, { color: '#ff5a3c', size: 0.13, speed: 1.1, when: function () { return S.step >= 3; } });
      shower(K, S, 0.9, function () { return S.step >= 3; }, function () { return [0, 0.25, 0.55, 1][S.v]; });
      /* mains: a 20 A switch and thick cable */
      K.mains([-1.55, 2.6, -2.93], [[-1.55, 2.1, -2.85], [-1.35, 1.8, -2.85], [-1.05, 1.75, -2.82], [-0.85, 1.75, -2.75]], { r: 0.05, color: '#e8e8e6', when: function () { return true; } });
      K.flow([[-0.85, 1.75, -2.75], [-0.4, 1.55, -2.75], [-0.73, 2.4, -2.75]], { n: 6, when: function () { return S.step >= 1 && S.v > 0 && S.xray; } });
      K.on(function () {
        var on = flowing() && S.v > 0;
        var k = on && S.step >= 2 ? S.v / 3 : 0;
        em.emissiveIntensity = k * 1.5; em.color.setRGB(0.32 + k * 0.45, 0.33 - k * 0.2, 0.36 - k * 0.28);
        flap.position.y = -0.52 + (flowing() ? 0.12 : 0);
        contact.material.emissiveIntensity = on ? 1.8 : 0;
        knob.rotation.z = -S.v * 0.9 + 0.9;
        led.set(on);
      });
      K.label('电热管|Element', [-0.73, 2.55, -2.5], { xray: true, from: 2 });
      K.label('流量开关|Flow switch', [-0.45, 1.45, -2.5], { xray: true, to: 2 });
      K.label('冷水进|Cold in', [-1.35, 0.85, -2.7]);
      K.label('热水出|Hot out', [0.2, 2.9, -2.8], { from: 3 });
    }
  });

  H.item({
    id: 'water-heater-tank', room: 'bath', e: '🛁', n: '储水式热水器|Storage water heater',
    what: '一个保温的水箱，先把水加热存起来，几个地方可以同时用热水。|An insulated tank that heats water in advance and stores it, so several taps can use hot water.',
    how: '冷水从底部进入水箱，电热管把水加热。热水比较轻，会升到上面，出水管从顶部取水。温控器到了设定温度就断电，保温层减慢热量流失，温度降了又重新加热。|Cold water enters at the bottom and an element heats it. Hot water is lighter and rises, so it is drawn from the top. A thermostat cuts power at the set temperature, insulation keeps heat in, and it reheats when the water cools.',
    nums: [['功率|Power', '1.5–3 kW'], ['容量|Capacity', '约 25–100 升|about 25–100 L'], ['设定温度|Set temperature', '约 55–70°C|about 55–70°C'], ['加热时间|Heat-up time', '约 20–60 分钟|about 20–60 min']],
    year: 1889, place: ['美国匹兹堡|Pittsburgh, USA', 40.44, -79.99],
    hist: '1889 年前后，埃德温·鲁德（Edwin Ruud）在匹兹堡发展出自动储水式热水器（最早用煤气）；电热版本随后出现。|Around 1889 Edwin Ruud developed an automatic storage water heater in Pittsburgh, first fired by gas; electric versions followed.',
    facts: ['热水往上升，这叫做对流。|Hot water rises: this is called convection.', '出门几天时把它关掉，可以省下保温用的电。|Switching it off when you are away saves the power used to keep water hot.'],
    safety: '泄压阀滴水或不出水要请专业人员检查，绝对不可堵住它；定期检查漏电保护。|If the pressure relief valve drips or sticks, call a technician and never block it. Test the earth-leakage protection regularly.',
    quiz: [
      ['热水在水箱的哪里？|Where is the hottest water?', ['底部|At the bottom', '顶部|At the top', '到处一样|The same everywhere'], 1, '热水较轻，会上升。|Hot water is lighter, so it rises.'],
      ['温控器做什么？|What does the thermostat do?', ['到温度就断电|Cuts power at the set temperature', '过滤水|Filters water', '加水压|Raises water pressure'], 0, '这样不会一直加热。|So it does not heat forever.'],
      ['泄压阀可以塞住吗？|May you plug the relief valve?', ['可以，免得滴水|Yes, to stop drips', '不可以，很危险|No, it is dangerous', '夏天可以|Only in summer'], 1, '它在压力太高时放水，防止水箱爆裂。|It releases water so the tank cannot burst.']
    ],
    wiki: ['Storage water heater', '热水器'], media: 'electric storage water heater tank',
    ctrl: { n: '设定温度|Thermostat', min: 0, max: 3, step: 1, val: 2, names: ['关|Off', '50°C', '60°C', '70°C'] },
    out: function (v, S) { var hotAt = [28, 50, 60, 70][v]; var t = !S || S.step < 2 ? 28 : S.step === 2 ? Math.round(28 + (hotAt - 28) * S.f) : hotAt; return [['水温|Water', t + '°C'], ['电热管|Element', v && S && S.step >= 1 && S.step < 3 ? '加热中|heating' : '休息|resting'], ['功率|Power', v && S && S.step >= 1 && S.step < 3 ? '2 kW' : '0 kW']]; },
    chain: ['电能|Electricity', '热|Heat', '对流|Convection', '保温|Stored heat'],
    view: { cam: [0.9, 2.5, 4.9], at: [0, 1.95, -1.8] },
    steps: [
      { c: '冷水从下面进入装满水的水箱，电从开关送到温控器。|Cold water fills the tank from below and power runs to the thermostat.', chain: 0 },
      { c: '温控器接通电路，电热管开始发热。|The thermostat closes the circuit and the element starts to glow.', chain: 1, xray: true, cam: [-0.3, 2.2, 1.0], at: [-0.5, 2.0, -2.4] },
      { c: '水被加热后向上升，冷水沉下来，整箱慢慢变热。|Heated water rises and cooler water sinks, so the whole tank warms up.', chain: 2, xray: true, d: 10, cam: [-0.5, 2.3, 1.4], at: [-0.5, 2.1, -2.4] },
      { c: '到了设定温度就断电；保温层把热留在里面。|At the set temperature it switches off, and the insulation keeps the heat in.', chain: 3, xray: true },
      { c: '打开花洒，热水从顶部流出，冷水从底部补进来。|Open the shower: hot water leaves from the top and cold water refills the bottom.', chain: 3 }
    ],
    sound: 'heat', loud: function (S) { return S.v && S.step >= 1 && S.step < 3 ? 0.7 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('bath');
      var U = K.group([-0.6, 2.1, -2.35]);
      var body = M.white();
      K.cyl(0.62, 0.62, 1.55, body, [0, 0, 0], { p: U, open: true, shell: true });
      K.dome(0.62, body, [0, 0.775, 0], { p: U, shell: true }).scale.y = 0.4;
      K.dome(0.62, body, [0, -0.775, 0], { p: U, rx: PI, shell: true }).scale.y = 0.4;
      [-0.5, 0.5].forEach(function (y) { K.torus(0.625, 0.022, M.metal(), [0, y, 0], { p: U, rx: PI / 2, shell: true }); });
      K.box(0.5, 0.28, 0.06, M.gloss('#cfd6dd'), [0, -0.2, 0.62], { p: U, shell: true });
      K.text('STORAGE 50 L', 0.44, 0.1, [0, -0.2, 0.66], { p: U, color: '#33455e' });
      [-0.4, 0.4].forEach(function (x) { K.box(0.12, 0.3, 0.3, M.iron(), [x, 0.3, -0.55], { p: U }); });
      var led = K.led([-0.6, 1.75, -1.72], '#ff8a1f', 0.035);
      /* inside: inner tank of water, element, thermostat */
      var water = M.water(0.22).clone();
      var w = K.cyl(0.5, 0.5, 1.42, water, [0, 0, 0], { p: U });
      K.onlyXray(w);
      var em = M.glow('#ff5a1f', 0); em.color.set('#9a9da3'); em.metalness = 0.6;
      K.tube([[-0.14, -0.78, 0], [-0.14, -0.35, 0], [0, -0.22, 0], [0.14, -0.35, 0], [0.14, -0.78, 0]], 0.035, em, { p: U });
      K.box(0.16, 0.2, 0.12, M.black(), [0.3, -0.74, 0.2], { p: U });
      K.rod([0.3, -0.64, 0.2], [0.3, -0.2, 0.2], 0.018, M.brass(), { p: U });
      var cold = M.plastic('#2f7fd8'), hotm = M.plastic('#d8462f');
      /* dots showing convection: colour goes from blue to red as it warms */
      var pts = [];
      var dotMat = [new T.MeshBasicMaterial({ color: '#2a7fe8', toneMapped: false })];
      for (var i = 0; i < 46; i++) {
        var d = K.mesh(new T.SphereGeometry(0.035, 8, 6), dotMat[0].clone(), [0, 0, 0], { p: U, cast: false });
        K.onlyXray(d); pts.push(d);
      }
      var pin = [[-1.6, 0.3, -2.85], [-1.6, 0.8, -2.8], [-0.85, 0.9, -2.35], [-0.85, 1.35, -2.35]];
      K.tube(pin, 0.055, cold, { sharp: true });
      K.flow(pin, { color: '#2a7fe8', size: 0.12, speed: 0.8, when: function () { return S.step === 0 || S.step === 4; } });
      var pout = [[-0.35, 2.85, -2.35], [-0.35, 3.3, -2.45], [0.45, 3.3, -2.8], [0.55, 1.2, -2.9], [0.95, 0.9, -2.9]];
      K.tube(pout, 0.045, hotm, { sharp: true });
      K.flow(pout, { color: '#ff5a3c', size: 0.13, speed: 1.1, when: function () { return S.step === 4; } });
      K.cyl(0.07, 0.07, 0.16, M.brass(), [-1.12, 0.87, -2.53]);
      K.label('泄压阀|Relief valve', [-1.2, 0.6, -2.4]);
      shower(K, S, 0.95, function () { return S.step === 4; }, function () { return S.v / 3; });
      K.mains([-1.55, 2.5, -2.93], [[-1.55, 1.9, -2.75], [-1.3, 1.45, -2.4], [-0.65, 1.25, -2.15], [-0.32, 1.33, -2.12]], { r: 0.045, color: '#e8e8e6', when: function () { return true; } });
      K.flow([[-0.32, 1.33, -2.12], [-0.45, 1.35, -2.3], [-0.72, 1.4, -2.35], [-0.6, 1.88, -2.35]], { n: 7, when: function () { return S.v > 0 && S.step >= 1 && S.step < 3 && S.xray; } });
      var c = new T.Color(), blue = new T.Color('#2a7fe8'), red = new T.Color('#ff4a2c'), phase = 0;
      K.on(function () {
        var heating = S.v > 0 && S.step >= 1 && S.step < 3;
        var warm = !S.v ? 0 : S.step < 2 ? 0 : S.step === 2 ? S.f : 1;
        var k = heating ? 0.35 + S.v / 4.6 : 0;
        em.emissiveIntensity = k * 1.5; em.color.setRGB(0.32 + k * 0.45, 0.33 - k * 0.2, 0.36 - k * 0.28);
        phase += S.dt * (heating ? 0.12 + S.v * 0.05 : 0.02);
        for (var i = 0; i < pts.length; i++) {
          var u = H.frac(phase + i / pts.length), a = H.rnd(i) * 6.283, side = u < 0.5;
          var r = side ? 0.08 + H.rnd(i + 2) * 0.12 : 0.3 + H.rnd(i + 2) * 0.15;
          var y = side ? -0.55 + u * 2.4 : 0.65 - (u - 0.5) * 2.4;
          pts[i].position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          c.copy(blue).lerp(red, H.clamp(warm * 1.6 - (0.6 - y) * 0.5) * S.v / 3);
          pts[i].material.color.copy(c);
        }
        water.color.copy(blue).lerp(red, warm * S.v / 3 * 0.8);
        led.set(heating);
      });
      K.label('电热管|Element', [-0.85, 1.55, -1.9], { xray: true, from: 1 });
      K.label('温控器|Thermostat', [-0.15, 1.35, -2.0], { xray: true, to: 3 });
      K.label('热水出口|Hot out', [-0.35, 3.25, -2.3], { from: 4 });
    }
  });
})();
