/* The journey of electricity: power station -> pylons -> transformer -> home meter -> fuse box -> socket -> fan. */
(function () {
  'use strict';
  var T = window.THREE, H = window.H360, PI = Math.PI;

  H.item({
    special: true, id: 'journey', room: 'power', e: '⚡', n: '电的旅程|The journey of electricity',
    what: '家里每一样电器用的电，都是从很远的发电厂，经过电线和变压器送来的。|The electricity every appliance uses comes from a power station far away, through wires and transformers.',
    how: '发电机转动时，磁铁在线圈旁边扫过，产生电。变压器把电压升得很高，长途输送时损失较少；到了住宅区再一级级降低。最后经过电表和电箱到插座，电器把电变成转动、热、光或声音。|A spinning generator sweeps magnets past coils and makes electricity. A transformer raises the voltage very high so less is lost on the long trip, and it is lowered again step by step near homes. It passes the meter and fuse box to the socket, and appliances turn it into motion, heat, light or sound.',
    nums: [['发电机输出|Generator', '约 10–25 kV|about 10–25 kV'], ['长途输电|Transmission', '132–500 kV'], ['家里电压|Home voltage', '约 230–240 V|about 230–240 V'], ['频率|Frequency', '50 Hz']],
    year: 1882, place: ['英国伦敦|London, England', 51.51, -0.11],
    hist: '1882 年，伦敦的霍尔本高架桥和纽约的珍珠街先后启用早期的中央发电站。|In 1882 early central power stations opened at Holborn Viaduct in London and then Pearl Street in New York.',
    facts: ['交流电每秒来回变化 50 次，看不出来，是因为太快了。|Mains AC reverses back and forth 50 times a second, too fast to notice.', '电网里发的电和用的电，时时刻刻都要保持平衡。|A power grid has to keep supply and demand balanced every moment.'],
    safety: '电塔、变电箱和掉落的电线都有致命高压，远离它们；看到电线掉落要告诉大人并通知电力公司。|Pylons, substations and fallen lines carry deadly voltage. Stay away, and tell an adult to call the power company about a fallen line.',
    quiz: [
      ['为什么长途输电要用高电压？|Why send power at high voltage?', ['损失较少|Less is lost on the way', '电跑得更快|It travels faster', '比较好看|It looks nicer'], 0, '电压高，同样的功率只需要较小的电流，电线发热少。|Higher voltage means less current for the same power, so wires heat less.'],
      ['什么东西改变电压？|What changes the voltage?', ['电表|The meter', '变压器|A transformer', '开关|A switch'], 1, '变压器用两组线圈升压或降压。|It uses two coils to step voltage up or down.'],
      ['电表量的是什么？|What does the meter measure?', ['用了多少电|How much energy you used', '电的颜色|The colour of electricity', '室内温度|Room temperature'], 0, '单位是千瓦时（kWh）。|The unit is the kilowatt-hour (kWh).']
    ],
    wiki: ['Electrical grid', '电网'], media: 'electricity grid pylons power station',
    ctrl: { n: '家里用电量|How much the home uses', min: 0, max: 3, step: 1, val: 2, names: ['全关|Everything off', '一点|A little', '普通|Normal', '很多|A lot'] },
    out: function (v) { return [['家里功率|Home load', ['0 kW', '0.3 kW', '1.5 kW', '5 kW'][v]], ['电流|Current', ['0 A', '约 1 A|about 1 A', '约 7 A|about 7 A', '约 22 A|about 22 A'][v]]]; },
    chain: ['水或燃料|Water or fuel', '发电|Generator', '高压输电|High voltage', '降压|Step down', '你的家|Your home'],
    view: { cam: [1.5, 7.5, 14.5], at: [0, 1.0, 0] },
    powerAt: 1,
    steps: [
      { c: '发电厂里，蒸汽或水流推动涡轮。|At the power station, steam or water drives a turbine.', chain: 0, xray: true, cam: [-7.6, 2.6, 4.2], at: [-6.2, 0.9, 0] },
      { c: '涡轮带动发电机：磁铁在铜线圈里旋转，就发出电。|The turbine turns a generator: a magnet spins inside copper coils and electricity appears.', chain: 1, xray: true, cam: [-5.6, 2.5, 3.2], at: [-5.6, 0.8, 0] },
      { c: '变压器把电压升到几十万伏，沿着电塔上的电线送出很远。|A transformer raises it to hundreds of thousands of volts and it travels far on the pylon lines.', chain: 2, cam: [-1.0, 4.0, 9.0], at: [-1.6, 1.9, 0] },
      { c: '快到住宅区时，变压器把电压一级级降到约 240 伏。|Near homes, transformers bring it down in stages to about 240 V.', chain: 3, cam: [3.2, 2.8, 5.4], at: [2.6, 1.1, 0] },
      { c: '电经过电表和电箱（里面有安全开关），到达插座，风扇转起来了。|It passes the meter and the fuse box with its safety switches, reaches the socket, and the fan spins.', chain: 4, xray: true, cam: [6.0, 2.6, 5.0], at: [5.7, 1.1, 0] }
    ],
    sound: 'hum', loud: function (S) { return S.on ? 0.25 + S.v * 0.2 : 0; },
    build: function (K, S) {
      var M = K.m;
      K.room('outdoor', { house: false, ground: '#a9cd86' });
      K.box(17, 0.03, 1.2, M.matte('#8b8f96'), [0, 0.015, 2.2], { r: 0 });
      /* power station: hall, chimney, turbine and generator */
      var P = K.group([-6, 0, 0]);
      K.box(2.8, 1.5, 1.8, M.matte('#d9c7a8'), [0, 0.75, 0], { p: P, shell: true });
      K.box(2.9, 0.14, 1.9, M.matte('#8c5a43'), [0, 1.57, 0], { p: P, shell: true });
      for (var i = 0; i < 4; i++) K.box(0.34, 0.5, 0.04, M.glass('#5aa0d8', 0.7), [-0.95 + i * 0.63, 0.75, 0.91], { p: P, shell: true });
      K.cyl(0.18, 0.26, 2.6, M.matte('#c25a45'), [-1.0, 1.3, -1.2], { p: P });
      K.steam([-7.0, 2.6, -1.2], function () { return 0.8; }, { h: 1.8, r: 0.2, n: 34 });
      var turbine = K.group([-0.65, 0.7, 0.1], { p: P });
      for (var b = 0; b < 8; b++) { var bl = K.group(null, { p: turbine }); bl.rotation.x = b / 8 * PI * 2; K.box(0.14, 0.42, 0.07, M.steel(), [0, 0.25, 0], { p: bl, ry: 0.5 }); }
      K.cyl(0.06, 0.06, 1.3, M.chrome(), [0.0, 0.7, 0.1], { p: P, rz: PI / 2 });
      var coils = [];
      for (var c = 0; c < 6; c++) {
        var a = c / 6 * PI * 2, cm = M.copper({ own: true });
        K.torus(0.15, 0.05, cm, [0.55, 0.7 + Math.cos(a) * 0.42, 0.1 + Math.sin(a) * 0.42], { p: P, rx: a });
        coils.push(cm);
      }
      var magnet = K.group([0.55, 0.7, 0.1], { p: P });
      K.box(0.22, 0.24, 0.16, M.plastic('#d8342f'), [0, 0.12, 0], { p: magnet });
      K.box(0.22, 0.24, 0.16, M.plastic('#2f66d8'), [0, -0.12, 0], { p: magnet });
      /* step-up transformer */
      function transformer(x, s) {
        var g = K.group([x, 0, 0]); g.scale.set(s, s, s);
        K.box(0.9, 0.8, 0.7, M.metal('#8d97a3'), [0, 0.45, 0], { p: g, shell: true });
        for (var i = 0; i < 6; i++) K.box(0.05, 0.62, 0.8, M.metal('#6f7985'), [-0.35 + i * 0.14, 0.42, 0], { p: g, shell: true });
        [-0.25, 0, 0.25].forEach(function (z) { for (var j = 0; j < 3; j++) K.cyl(0.07, 0.09, 0.07, M.ceramic('#a9583b'), [0, 0.92 + j * 0.09, z], { p: g }); });
        K.torus(0.23, 0.05, M.iron(), [0, 0.45, 0], { p: g });
        K.coil([-0.23, 0.45, 0], 0.11, 0.3, 4, 0.022, M.copper(), { p: g });
        K.coil([0.23, 0.45, 0], 0.11, 0.3, 11, 0.012, M.brass(), { p: g });
        return g;
      }
      transformer(-4.0, 1);
      /* pylons and lines */
      var TOP = 3.3;
      function pylon(x) {
        var g = K.group([x, 0, 0]), m = M.metal('#9aa4af');
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { K.rod([q[0] * 0.55, 0, q[1] * 0.55], [q[0] * 0.12, TOP, q[1] * 0.12], 0.028, m, { p: g }); });
        [0.7, 1.5, 2.3, 3.0].forEach(function (y) {
          var w = 0.55 - 0.43 * y / TOP;
          K.rod([-w, y, w], [w, y, w], 0.016, m, { p: g }); K.rod([-w, y, -w], [w, y, -w], 0.016, m, { p: g });
          K.rod([-w, y, -w], [-w, y, w], 0.016, m, { p: g }); K.rod([w, y, -w], [w, y, w], 0.016, m, { p: g });
          K.rod([-w, y, w], [w * 0.7, y + 0.7, w * 0.7], 0.012, m, { p: g });
        });
        K.box(0.1, 0.07, 1.6, m, [0, TOP, 0], { p: g });
      }
      pylon(-2.4); pylon(0.4);
      var lines = [];
      [-0.7, 0.7].forEach(function (z) {
        var pts = [[-4.0, 1.15, z * 0.36], [-2.4, TOP - 0.05, z], [-1.0, TOP - 0.55, z], [0.4, TOP - 0.05, z], [1.5, 2.2, z * 0.8], [2.4, 1.15, z * 0.36]];
        K.tube(pts, 0.016, M.black(), { seg: 80, cast: false });
        lines.push(pts);
      });
      lines.forEach(function (pts) { K.flow(pts, { color: '#ffb000', size: 0.22, speed: 3.2, sharp: false, when: function () { return S.step >= 2; } }); });
      transformer(2.4, 0.8);
      var pole = K.group([3.6, 0, 0]);
      K.cyl(0.06, 0.08, 2.2, M.wood('#8a6a48'), [0, 1.1, 0], { p: pole });
      K.cyl(0.24, 0.24, 0.45, M.metal('#8d97a3'), [0.15, 1.7, 0.1], { p: pole });
      var low = [[2.4, 0.9, 0.2], [3.0, 1.7, 0.2], [3.6, 2.15, 0.1], [4.4, 1.9, 0.2], [4.85, 1.55, 0.4]];
      K.tube(low, 0.02, M.black(), { seg: 60 });
      K.flow(low, { color: '#ffd000', size: 0.17, speed: 1.6, sharp: false, when: function () { return S.step >= 3; } });
      /* home: cut-away house with meter, consumer unit, socket and fan */
      var hm = M.matte('#f4e6cf');
      K.box(2.6, 2.2, 0.08, hm, [6.0, 1.1, -0.7], {});
      K.box(0.08, 2.2, 1.6, hm, [4.72, 1.1, 0.1], { shell: true });
      K.box(2.7, 0.08, 1.8, M.matte('#b9a58a'), [6.0, 0.04, 0.1], {});
      K.extrude([[-1.5, 0], [1.5, 0], [0, 0.95]], 0.12, M.matte('#b5543c'), [6.0, 2.2, -0.68], {});
      K.extrude([[-1.5, 0], [1.5, 0], [0, 0.95]], 0.1, M.matte('#b5543c'), [6.0, 2.2, 0.92], { shell: true });
      var meter = K.group([4.85, 1.55, 0.4]);
      K.box(0.2, 0.46, 0.38, M.white(), [0, 0, 0], { p: meter });
      var disp = K.screen(0.28, 0.14, function (g, w, h) {
        g.fillStyle = '#0c2414'; g.fillRect(0, 0, w, h); g.fillStyle = '#6dff9c'; g.font = '700 ' + h * 0.62 + 'px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText((1234 + S.t * [0, 0.1, 0.5, 1.8][S.v]).toFixed(1) + ' kWh', w / 2, h / 2);
      }, [0.11, 0.08, 0], { p: meter, ry: PI / 2 });
      disp.rotation.y = PI / 2;
      var box = K.group([5.2, 1.55, -0.6]);
      K.box(0.6, 0.45, 0.12, M.white(), [0, 0, 0], { p: box, shell: true });
      for (var s = 0; s < 5; s++) { K.box(0.07, 0.2, 0.06, M.black(), [-0.2 + s * 0.1, 0, 0.04], { p: box }); K.box(0.04, 0.07, 0.05, M.plastic('#2f8f5b'), [-0.2 + s * 0.1, 0.02, 0.09], { p: box }); }
      var inside = [[4.85, 1.35, 0.3], [4.85, 1.0, -0.55], [5.2, 1.3, -0.55], [5.2, 1.55, -0.55], [5.2, 2.0, -0.62], [5.9, 2.0, -0.62], [5.9, 0.65, -0.62]];
      K.tube(inside, 0.022, M.rubber('#c0392b'), { sharp: true });
      K.flow(inside, { color: '#ffd000', size: 0.13, speed: 1.2, when: function () { return S.step >= 4 && S.v > 0; } });
      K.mains([5.9, 0.65, -0.62], [[6.1, 0.12, -0.3], [6.5, 0.1, 0.1], [6.6, 0.2, 0.2]], { when: function () { return S.step >= 4 && S.v > 0; } });
      K.cyl(0.24, 0.3, 0.07, M.white(), [6.6, 0.12, 0.25]);
      K.cyl(0.03, 0.03, 0.9, M.chrome(), [6.6, 0.55, 0.25]);
      var fan = K.blades(4, 0.05, 0.36, 0.22, 0.45, M.plastic('#3f8fe0'), [6.6, 1.1, 0.4]);
      K.ball(0.1, M.white(), [6.6, 1.1, 0.34]);
      K.grille(0.42, [6.6, 1.1, 0.48], { spokes: 18 });
      var lamp = K.ball(0.13, M.glow('#ffe9a8', 0.1), [6.3, 1.95, 0.1]);
      var halo = K.glow([6.3, 1.95, 0.1], '#ffe9a8', 1.1);
      /* a few trees */
      [[-2.9, -2.0], [1.3, -1.9], [4.0, -2.1], [-0.9, 3.6], [7.6, -1.4]].forEach(function (p, i) {
        K.cyl(0.07, 0.1, 0.5, M.wood('#7a5a3a'), [p[0], 0.25, p[1]]);
        K.ball(0.4 + H.rnd(i) * 0.2, M.matte('#4f9a4a'), [p[0], 0.8, p[1]]);
      });
      var spin = 0, fa = 0;
      K.on(function () {
        spin += S.dt * (S.xray ? 2.2 : 5);
        turbine.rotation.x = spin; magnet.rotation.x = spin;
        for (var i = 0; i < 6; i++) { var k = S.on ? Math.max(0, Math.cos(spin - i / 6 * PI * 2)) : 0; coils[i].emissive.set('#ff7a18'); coils[i].emissiveIntensity = k; }
        var on = S.step >= 4 && S.v > 0;
        fa -= S.dt * (on ? 9 : 0); fan.rotation.z = fa;
        lamp.material.emissiveIntensity = on ? 0.6 + S.v * 0.35 : 0.04;
        halo.material.opacity = on ? 0.25 + S.v * 0.15 : 0;
      });
      K.label('发电厂|Power station', [-6, 1.95, 0.5], { from: 0, to: 2 });
      K.label('发电机|Generator', [-5.45, 1.35, 0.5], { xray: true, to: 1 });
      K.label('升压变压器|Step-up transformer', [-4.0, 1.5, 0.3], { from: 2, to: 2 });
      K.label('高压电塔|Pylon', [-2.4, 3.6, 0], { from: 2, to: 2 });
      K.label('降压变压器|Step-down', [2.4, 1.25, 0.3], { from: 3 });
      K.label('电表|Meter', [4.85, 1.95, 0.4], { from: 4 });
      K.label('电箱|Fuse box', [5.25, 1.25, -0.5], { from: 4 });
      K.label('插座|Socket', [5.9, 0.4, -0.55], { from: 4 });
    }
  });
})();
