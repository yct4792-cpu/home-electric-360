/* Home Electrics 360 — pages: home, list, one item, timeline + map, quiz, about. */
(function () {
  'use strict';
  var H = window.H360;
  var view = document.getElementById('view'), nav = document.getElementById('nav');
  var sim = null, house = null, lang = 'both', fromHouse = false;
  try { lang = localStorage.getItem('he360-lang') || 'both'; } catch (e) {}

  var ROOMS = [
    ['air', '🌀', '风扇与空气|Fans & air'], ['light', '💡', '照明|Lighting'], ['kitchen', '🍳', '厨房煮食|Cooking'],
    ['food', '🧊', '冷藏与料理|Cold & food prep'], ['clean', '🧺', '洗衣清洁|Laundry & cleaning'], ['bath', '🚿', '浴室与护理|Bath & care'],
    ['media', '📺', '影音娱乐|TV, sound & fun'], ['digital', '💻', '书房数码|Study & digital'], ['time', '⏰', '时间与门禁|Time & door'],
    ['power', '🔌', '电力与安全|Power & safety'], ['outdoor', '🚗', '户外车库|Outdoor & garage']
  ];
  var roomById = {};
  ROOMS.forEach(function (r) { roomById[r[0]] = r; });

  function part(s, i) { s = String(s == null ? '' : s); var k = s.indexOf('|'); return k < 0 ? s : i ? s.slice(k + 1) : s.slice(0, k); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* bilingual html: both languages are always there, CSS shows the chosen ones */
  function B(s) {
    s = String(s == null ? '' : s);
    if (s.indexOf('|') < 0) return esc(s);
    return '<span class="zh">' + esc(part(s, 0)) + '</span><span class="en">' + esc(part(s, 1)) + '</span>';
  }
  /* plain text in the chosen language(s), for canvas tags and attributes */
  function tx(s) { if (String(s).indexOf('|') < 0) return String(s); return lang === 'zh' ? part(s, 0) : lang === 'en' ? part(s, 1) : part(s, 0) + ' ' + part(s, 1); }
  function $(q, el) { return (el || document).querySelector(q); }
  function $$(q, el) { return Array.from((el || document).querySelectorAll(q)); }
  var inClaude = /claude|anthropic/i.test(location.hostname) || location.protocol === 'about:';

  /* ---------- language ---------- */
  function setLang(l) {
    lang = l; try { localStorage.setItem('he360-lang', l); } catch (e) {}
    document.body.dataset.lang = l;
    document.documentElement.lang = l === 'en' ? 'en' : 'zh';
    $$('#langs button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === l); });
  }
  $$('#langs button').forEach(function (b) { b.onclick = function () { setLang(b.dataset.l); route(); }; });

  /* ---------- pieces ---------- */
  function items() { return H.items.filter(function (i) { return !i.special; }); }
  function card(it) {
    return '<a class="card" href="#i-' + it.id + '"><span class="pic"><em>' + it.e + '</em><img loading="lazy" alt="" src="' + ((window.THUMBS && window.THUMBS[it.id]) || 'img/' + it.id + '.jpg') + '" onerror="this.remove()"></span><b>' + B(it.n) + '</b></a>';
  }
  function quizBlock(q, n) {
    var order = q[1].map(function (_, i) { return i; });
    order.sort(function () { return Math.random() - 0.5; });
    return '<div class="quiz"><p class="qq"><i>' + n + '</i> ' + B(q[0]) + '</p>' + order.map(function (i) {
      return '<button type="button" data-ok="' + (i === q[2] ? 1 : 0) + '">' + B(q[1][i]) + '</button>';
    }).join('') + '<p class="why" hidden>' + B(q[3]) + '</p></div>';
  }
  function wireQuiz(root, done) {
    var got = 0, answered = 0, total = $$('.quiz', root).length;
    $$('.quiz', root).forEach(function (box) {
      $$('button', box).forEach(function (b) {
        b.onclick = function () {
          if (box.dataset.done) return;
          box.dataset.done = 1; answered++;
          if (b.dataset.ok === '1') got++; else b.classList.add('bad');
          $('button[data-ok="1"]', box).classList.add('good');
          $('.why', box).hidden = false;
          done(got, answered, total);
        };
      });
    });
  }

  /* ---------- Expand and Close: fills the screen, works on iPhone too (which has no element full screen) ---------- */
  var fs = null, putBack = null, putTimer = 0;
  function expand(box, paint) {
    if (fs) { collapse(); return; }
    fs = { box: box, paint: paint, y: window.scrollY, native: false };
    box.classList.add('fs'); document.documentElement.classList.add('has-fs'); document.body.classList.add('has-fs'); paint(true);
    try {
      var req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) { var r = req.call(box, { navigationUI: 'hide' }); if (r && r.catch) r.catch(function () {}); }
    } catch (e) {}
  }
  function collapse() {
    if (!fs) return;
    var f = fs; fs = null;
    f.box.classList.remove('fs'); document.documentElement.classList.remove('has-fs'); document.body.classList.remove('has-fs'); f.paint(false);
    try {
      var cur = document.fullscreenElement || document.webkitFullscreenElement;
      if (cur) { var out = document.exitFullscreen || document.webkitExitFullscreen; var r = out.call(document); if (r && r.catch) r.catch(function () {}); }
    } catch (e) {}
    /* the browser puts its own scroll position back when it leaves full screen, so restore ours after that too */
    putBack = f.y;
    window.scrollTo(0, f.y);
    requestAnimationFrame(function () { window.scrollTo(0, f.y); });
    clearTimeout(putTimer);
    putTimer = setTimeout(function () { if (putBack != null) window.scrollTo(0, putBack); putBack = null; }, 500);
  }
  function fsChange() {
    if (!fs) { if (putBack != null && !(document.fullscreenElement || document.webkitFullscreenElement)) { var y = putBack; window.scrollTo(0, y); requestAnimationFrame(function () { window.scrollTo(0, y); }); } return; }
    if (document.fullscreenElement || document.webkitFullscreenElement) fs.native = true;
    else if (fs.native) collapse();
  }
  document.addEventListener('fullscreenchange', fsChange);
  document.addEventListener('webkitfullscreenchange', fsChange);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('modal').hidden) collapse(); });

  /* ---------- pop-up for Wikipedia, photos, videos, maps ---------- */
  var modal = document.getElementById('modal'), mbody = document.getElementById('mbody'), mtitle = document.getElementById('mtitle'), mtabs = document.getElementById('mtabs');
  function closeModal() { modal.hidden = true; mbody.textContent = ''; }
  $('#mclose').onclick = closeModal;
  modal.onclick = function (e) { if (e.target === modal) closeModal(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  function out(url, label) { return '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(url) + '">' + label + ' ↗</a>'; }
  function openModal(it, tab) {
    modal.hidden = false;
    mtitle.innerHTML = it.e + ' ' + B(it.n);
    var tabs = [['wiki', '📖', '维基|Wiki'], ['photo', '🖼️', '照片|Photos'], ['video', '🎬', '视频|Videos'], ['map', '🗺️', '地图|Map']];
    mtabs.innerHTML = tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + ' ' + B(t[2]) + '</button>'; }).join('');
    $$('button', mtabs).forEach(function (b) { b.onclick = function () { openModal(it, b.dataset.t); }; });
    mbody.textContent = '';
    var offline = inClaude ? '<p class="note">' + B('这个预览页不能载入外部网站，请用下面的按钮打开。安装版（网页托管后）会在这里直接显示。|This preview page cannot load outside sites, so use the button below. The hosted app shows it right here.') + '</p>' : '';
    if (tab === 'wiki') {
      var codes = lang === 'en' ? ['en', 'zh'] : ['zh', 'en'];
      var show = function (c) {
        var title = it.wiki[c === 'en' ? 0 : 1];
        var url = 'https://' + c + '.m.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')) + (c === 'zh' ? '?variant=zh-cn' : '');
        mbody.innerHTML = '<div class="row">' + codes.map(function (k) { return '<button type="button" class="chip ' + (k === c ? 'on' : '') + '" data-c="' + k + '">' + (k === 'zh' ? '中文' : 'English') + '</button>'; }).join('') + out(url, B('在浏览器打开|Open in browser')) + '</div>' + offline + (inClaude ? '' : '<iframe title="Wikipedia" src="' + esc(url) + '"></iframe>');
        $$('button[data-c]', mbody).forEach(function (b) { b.onclick = function () { show(b.dataset.c); }; });
      };
      show(codes[0]);
    } else if (tab === 'map') {
      var p = it.place, lat = p[1], lon = p[2];
      var osm = 'https://www.openstreetmap.org/export/embed.html?bbox=' + [lon - 9, lat - 6, lon + 9, lat + 6].join('%2C') + '&layer=mapnik&marker=' + lat + '%2C' + lon;
      mbody.innerHTML = '<p><b>📍 ' + B(p[0]) + '</b> · ' + it.year + '</p><p>' + B(it.hist) + '</p>' + offline + (inClaude ? '' : '<iframe title="Map" src="' + osm + '"></iframe>') + '<div class="row">' + out('https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lon + '#map=8/' + lat + '/' + lon, B('打开大地图|Open full map')) + '</div>';
    } else {
      var video = tab === 'video';
      var search = video ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent('how does a ' + it.wiki[0] + ' work') : 'https://commons.wikimedia.org/w/index.php?search=' + encodeURIComponent(it.media) + '&title=Special%3AMediaSearch&type=image';
      var foot = '<div class="row">' + out(search, video ? B('在 YouTube 搜索原理视频|Search YouTube for how it works') : B('在 Wikimedia 看更多|More on Wikimedia')) + '</div>';
      if (inClaude) { mbody.innerHTML = offline + foot; return; }
      mbody.innerHTML = '<p class="note">' + B('正在载入…|Loading…') + '</p>' + foot;
      var api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=' + (video ? 8 : 18) +
        '&gsrsearch=' + encodeURIComponent(it.media + (video ? ' filetype:video' : ' filetype:bitmap')) +
        (video ? '&prop=videoinfo&viprop=url|mime|derivatives&viurlwidth=480' : '&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480');
      fetch(api).then(function (r) { return r.json(); }).then(function (j) {
        if (modal.hidden || !$('button[data-t="' + tab + '"].on', mtabs)) return;
        var pages = Object.values((j.query && j.query.pages) || {}).sort(function (a, b) { return a.index - b.index; });
        var html = '';
        pages.forEach(function (pg) {
          var name = esc(pg.title.replace(/^File:/, '').replace(/\.\w+$/, ''));
          if (video) {
            var vi = pg.videoinfo && pg.videoinfo[0]; if (!vi) return;
            var src = (vi.derivatives || []).filter(function (d) { return /webm|mp4|quicktime/.test(d.type) && (d.height || 999) <= 480; });
            html += '<figure><video controls playsinline preload="none" poster="' + esc(vi.thumburl || '') + '">' + src.map(function (d) { return '<source src="' + esc(d.src) + '" type=\'' + esc(d.type) + '\'>'; }).join('') + '<source src="' + esc(vi.url) + '"></video><figcaption><a target="_blank" rel="noopener" href="' + esc(vi.descriptionurl) + '">' + name + ' ↗</a></figcaption></figure>';
          } else {
            var ii = pg.imageinfo && pg.imageinfo[0]; if (!ii) return;
            html += '<figure class="ph"><img loading="lazy" src="' + esc(ii.thumburl) + '" alt="' + name + '"><figcaption><a target="_blank" rel="noopener" href="' + esc(ii.descriptionurl) + '">' + name + ' ↗</a></figcaption></figure>';
          }
        });
        mbody.innerHTML = (html ? '<div class="' + (video ? 'vids' : 'grid') + '">' + html + '</div>' : '<p class="note">' + B('没有找到，试试下面的按钮。|Nothing found. Try the button below.') + '</p>') + '<p class="note">' + B('来自 Wikimedia Commons 搜索，未逐一核对。|From a Wikimedia Commons search, not checked one by one.') + '</p>' + foot;
        $$('figure.ph img', mbody).forEach(function (im) { im.onclick = function () { im.parentNode.classList.toggle('big'); }; });
      }).catch(function () { mbody.innerHTML = '<p class="note">' + B('载入失败（需要网络）。|Could not load (needs internet).') + '</p>' + foot; });
    }
  }

  /* ---------- one item ---------- */
  function itemPage(it) {
    var list = items(), i = list.indexOf(it), prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
    var c = it.ctrl;
    var room = roomById[it.room];
    view.innerHTML =
      '<div class="ih"><a href="' + (fromHouse ? '#home' : room ? '#list-' + it.room : '#home') + '" class="back" aria-label="Back">‹</a><h1>' + it.e + ' ' + B(it.n) + '</h1></div>' +
      (fromHouse ? '<div class="row"><a class="btn" href="#home">🏠 ' + B('回到屋子|Back to the house') + '</a></div>' : '') +
      '<div id="simbox"><div id="stage">' +
      '<div class="ov tl" id="modes"><button type="button" data-m="auto" class="on">' + B('自动|Auto') + '</button><button type="button" data-m="real">' + B('外观|Outside') + '</button><button type="button" data-m="xray">' + B('X光|X-ray') + '</button></div>' +
      '<div class="ov tr"><button type="button" id="full" class="xp">⛶<small>' + B('放大|Expand') + '</small></button><button type="button" id="sound" title="Sound">🔇</button><button type="button" id="tags" title="Labels" class="on">🏷️</button></div>' +
      '<div class="ov br"><button type="button" id="zin" title="Zoom in">＋</button><button type="button" id="zout" title="Zoom out">－</button><button type="button" id="rst" title="Reset view">⟲</button></div>' +
      '</div><div id="panel">' +
      '<div class="cap" id="cap"></div>' +
      '<div class="chain">' + it.chain.map(function (x, k) { return (k ? '<i>→</i>' : '') + '<span data-k="' + k + '">' + B(x) + '</span>'; }).join('') + '</div>' +
      '<div class="ctl"><button type="button" id="pre" title="Previous step">⏮</button><button type="button" id="pp" title="Play or pause" class="big">⏸</button><button type="button" id="nx" title="Next step">⏭</button><button type="button" id="re" title="Replay">↻</button><select id="spd" aria-label="Speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="3">3×</option></select></div>' +
      '<div class="steps" id="steps">' + it.steps.map(function (s, k) { return '<button type="button" data-i="' + k + '"><i></i>' + (k + 1) + '</button>'; }).join('') + '</div>' +
      '<label class="slider"><span>🎚️ ' + B(c.n) + ' <b id="cval"></b></span><input type="range" id="ctrl" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + c.val + '"></label>' +
      '<div class="reads" id="reads"></div>' +
      '</div></div>' +
      (it.special ? '' : '<div class="row media"><button type="button" class="btn" data-t="wiki">📖 ' + B('维基|Wiki') + '</button><button type="button" class="btn" data-t="photo">🖼️ ' + B('照片|Photos') + '</button><button type="button" class="btn" data-t="video">🎬 ' + B('视频|Videos') + '</button><button type="button" class="btn" data-t="map">🗺️ ' + B('地图|Map') + '</button></div>') +
      '<section><h2>' + B('这是什么|What it is') + '</h2><p>' + B(it.what) + '</p></section>' +
      '<section><h2>' + B('怎样运作|How it works') + '</h2><p>' + B(it.how) + '</p><ol class="how">' + it.steps.map(function (s, k) { return '<li data-i="' + k + '">' + B(s.c) + '</li>'; }).join('') + '</ol></section>' +
      '<section><h2>' + B('关键数字|Key numbers') + '</h2><dl class="nums">' + it.nums.map(function (n) { return '<div><dt>' + B(n[0]) + '</dt><dd>' + B(n[1]) + '</dd></div>'; }).join('') + '</dl><p class="note">' + B('典型范围，实际以电器标签为准。|Typical ranges; check the label on your own appliance.') + '</p></section>' +
      (it.year ? '<section><h2>' + B('历史|History') + '</h2><p><b>' + it.year + '</b> · ' + B(it.place[0]) + '</p><p>' + B(it.hist) + '</p></section>' : '') +
      '<section><h2>' + B('趣味知识|Fun facts') + '</h2><ul>' + it.facts.map(function (f) { return '<li>' + B(f) + '</li>'; }).join('') + '</ul></section>' +
      '<section class="safe"><h2>⚠️ ' + B('安全|Safety') + '</h2><p>' + B(it.safety) + '</p><p><b>' + B('小朋友：不要拆开电器，也不要碰插座里的市电。|Children: never open an appliance or touch mains electricity.') + '</b></p></section>' +
      '<section id="quizzes"><h2>' + B('小测验|Quiz') + ' <span id="score"></span></h2>' + it.quiz.map(function (q, k) { return quizBlock(q, k + 1); }).join('') + '</section>' +
      (it.special ? '' : '<div class="pn"><a href="#i-' + prev.id + '">‹ ' + prev.e + ' ' + B(prev.n) + '</a><a href="#i-' + next.id + '">' + B(next.n) + ' ' + next.e + ' ›</a></div>');

    $$('.media .btn', view).forEach(function (b) { b.onclick = function () { openModal(it, b.dataset.t); }; });
    wireQuiz($('#quizzes'), function (got, n, total) { $('#score').textContent = '⭐ ' + got + ' / ' + total; });

    var stage = $('#stage'), box = $('#simbox');
    if (!H.webgl()) { stage.innerHTML = '<p class="note pad">' + B('这台设备无法显示 3D（WebGL 未开启）。文字与测验仍可使用。|This device cannot show 3D (WebGL is off). Text and quiz still work.') + '</p>'; return; }
    var stepBtns = $$('#steps button'), how = $$('.how li'), chain = $$('.chain span');
    var hooks = {
      text: tx,
      step: function (k) {
        var s = it.steps[k];
        $('#cap').innerHTML = '<em>' + (k + 1) + '/' + it.steps.length + '</em><p>' + B(s.c) + '</p>';
        stepBtns.forEach(function (b, j) { b.classList.toggle('on', j === k); b.classList.toggle('done', j < k); });
        how.forEach(function (li, j) { li.classList.toggle('on', j === k); });
        var cur = s.chain == null ? Math.min(k, it.chain.length - 1) : s.chain;
        chain.forEach(function (e, j) { e.classList.toggle('on', j === cur); });
      },
      view: function (m) { $$('#modes button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); }); },
      play: function (p) { $('#pp').textContent = p ? '⏸' : '▶'; },
      tick: function (S) {
        var bar = stepBtns[S.step] && stepBtns[S.step].firstChild;
        stepBtns.forEach(function (b, j) { b.firstChild.style.width = j < S.step ? '100%' : j > S.step ? '0' : Math.round(S.f * 100) + '%'; });
        var names = c.names;
        $('#cval').innerHTML = names ? B(names[Math.round((S.v - c.min) / c.step)]) : esc(c.unit ? S.v + ' ' + c.unit : S.v);
        if (it.out) {
          var r = it.out(S.v, S);
          var html = r.map(function (x) { return '<span><small>' + B(x[0]) + '</small><b>' + B(x[1]) + '</b></span>'; }).join('');
          var el = $('#reads'); if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
        }
      }
    };
    try { sim = H.Sim(stage, it, hooks); }
    catch (err) { console.error(err); stage.innerHTML = '<p class="note pad">3D error: ' + esc(err.message) + '</p>'; return; }
    H.current = sim;
    $$('#modes button').forEach(function (b) { b.onclick = function () { sim.view(b.dataset.m); }; });
    $('#pp').onclick = function () { sim.play(!sim.st.playing); };
    $('#re').onclick = function () { sim.replay(); };
    $('#pre').onclick = function () { sim.go(sim.S.step - 1, 0); };
    $('#nx').onclick = function () { sim.go(sim.S.step + 1, 0); };
    stepBtns.forEach(function (b) { b.onclick = function () { sim.go(+b.dataset.i, 0); sim.play(true); }; });
    how.forEach(function (li) { li.onclick = function () { sim.go(+li.dataset.i, 0); sim.play(true); box.scrollIntoView({ behavior: 'smooth' }); }; });
    $('#spd').onchange = function () { sim.speed(+this.value); };
    $('#ctrl').oninput = function () { sim.value(+this.value); };
    $('#zin').onclick = function () { sim.zoom(1 / 1.22); };
    $('#zout').onclick = function () { sim.zoom(1.22); };
    $('#rst').onclick = function () { sim.reset(); };
    $('#tags').onclick = function () { var on = !this.classList.contains('on'); this.classList.toggle('on', on); sim.labels(on); };
    var sbtn = $('#sound');
    sbtn.textContent = H.sound.on ? '🔊' : '🔇';
    sbtn.onclick = function () { sbtn.textContent = H.sound.toggle() ? '🔊' : '🔇'; };
    $('#full').onclick = function () {
      expand(box, function (on) {
        var f = document.getElementById('full'); if (f) f.innerHTML = on ? '✕<small>' + B('关闭|Close') + '</small>' : '⛶<small>' + B('放大|Expand') + '</small>';
      });
    };
  }

  /* ---------- pages ---------- */
  function home() {
    var all = items();
    var pick = all.length ? all[Math.floor(Math.random() * all.length)] : null;
    fromHouse = false;
    view.innerHTML = '<div id="house"></div>' +
      '<div class="hero"><p>' + B('屋子是第一个场景。下面还有全部 ' + all.length + ' 样电器，每样都有 3D 模型。|The house is the first scene. All ' + all.length + ' electrical things are below, each with its own 3D model.') + '</p></div>' +
      (H.byId.journey ? '<a class="journey" href="#i-journey"><span>⚡</span><div><b>' + B('电是怎样来到你家的？|How does electricity reach your home?') + '</b><small>' + B('发电厂 → 电塔 → 变压器 → 电表 → 插座（3D）|Power station → pylons → transformer → meter → socket (3D)') + '</small></div></a>' : '') +
      '<h2>' + B('按房间找|Find by room') + '</h2><div class="rooms">' + ROOMS.map(function (r) {
        var n = all.filter(function (i) { return i.room === r[0]; }).length;
        return n ? '<a href="#list-' + r[0] + '"><span>' + r[1] + '</span><b>' + B(r[2]) + '</b><small>' + n + '</small></a>' : '';
      }).join('') + '</div>' +
      (pick ? '<h2>' + B('今天试试|Try one') + '</h2><div class="cards one">' + card(pick) + '</div>' : '') +
      '<div class="row"><button type="button" class="btn" id="install" hidden>⬇️ ' + B('安装到手机|Install app') + '</button></div>';
    var ib = $('#install');
    if (deferred) { ib.hidden = false; ib.onclick = function () { deferred.prompt(); deferred = null; ib.hidden = true; }; }
    var box = $('#house');
    if (!H.webgl()) { box.remove(); return; }
    try {
      house = H.House(box, {
        B: B,
        expand: function () { expand(box, function (on) { if (house) house.expanded(on); }); },
        inspect: function (id) { collapse(); fromHouse = true; location.hash = '#i-' + id; }
      });
      H.house = house;
    } catch (err) { console.error(err); box.innerHTML = '<p class="note pad">3D error: ' + esc(err.message) + '</p>'; }
  }
  var q = '';
  function listPage(room) {
    var all = items();
    view.innerHTML = '<h1>' + B('全部电器|All items') + '</h1><input id="q" type="search" placeholder="🔍 搜索 search: fan, 风扇…" value="' + esc(q) + '">' +
      '<div class="chips"><a class="chip' + (!room ? ' on' : '') + '" href="#list">' + B('全部|All') + '</a>' + ROOMS.map(function (r) {
        return all.some(function (i) { return i.room === r[0]; }) ? '<a class="chip' + (room === r[0] ? ' on' : '') + '" href="#list-' + r[0] + '">' + r[1] + ' ' + B(r[2]) + '</a>' : '';
      }).join('') + '</div><p class="note" id="count"></p><div class="cards" id="cards"></div>';
    function fill() {
      var s = q.trim().toLowerCase();
      var list = all.filter(function (i) { return (!room || i.room === room || s) && (!s || (i.n + ' ' + i.id + ' ' + i.wiki.join(' ') + ' ' + i.what).toLowerCase().indexOf(s) >= 0); });
      if (s) list.sort(function (a, b) { return (b.n.toLowerCase().indexOf(s) >= 0) - (a.n.toLowerCase().indexOf(s) >= 0); });
      $('#cards').innerHTML = list.map(card).join('');
      $('#count').textContent = list.length + ' / ' + all.length;
    }
    $('#q').oninput = function () { q = this.value; fill(); };
    fill();
    var on = $('.chips .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60;
  }
  function timePage() {
    var all = items().filter(function (i) { return i.year; }).sort(function (a, b) { return a.year - b.year; });
    view.innerHTML = '<h1>' + B('发明时间线与地图|Invention timeline & map') + '</h1><p class="note">' + B('点地图上的圆点看那里发明了什么。有些年份是这种电器的“前身”或关键原理（例如蒸锅、压力锅），那时还没有电，点进去看说明。很多电器有多位发明者，这里只列一个代表。|Tap a dot to see what came from there. Some years are for an ancestor or key idea from before electricity (the steamer, the pressure cooker): open the item to see. Many appliances had several inventors; one is shown for each.') + '</p><canvas id="map" width="1000" height="500"></canvas><div id="picked"></div><ol class="line" id="line"></ol>';
    var cv = $('#map'), g = cv.getContext('2d');
    var X = function (lon) { return (lon + 180) / 360 * 1000; }, Y = function (lat) { return (84 - lat) / 144 * 500; };
    g.fillStyle = '#d9ecfb'; g.fillRect(0, 0, 1000, 500);
    g.fillStyle = '#c6dfae'; g.strokeStyle = '#8fb877'; g.lineWidth = 1;
    (window.LAND || []).forEach(function (r) { g.beginPath(); r.forEach(function (p, k) { if (k) g.lineTo(X(p[0]), Y(p[1])); else g.moveTo(X(p[0]), Y(p[1])); }); g.closePath(); g.fill(); g.stroke(); });
    all.forEach(function (i) { g.beginPath(); g.arc(X(i.place[2]), Y(i.place[1]), 6, 0, 7); g.fillStyle = '#e8590c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); });
    var rows = function (list) {
      return list.map(function (i) { return '<li><span class="yr">' + i.year + '</span><a href="#i-' + i.id + '">' + i.e + ' ' + B(i.n) + '<small>📍 ' + B(i.place[0]) + '</small></a></li>'; }).join('');
    };
    $('#line').innerHTML = rows(all);
    cv.onclick = function (e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1000, y = (e.clientY - r.top) / r.height * 500;
      var near = all.filter(function (i) { return Math.hypot(X(i.place[2]) - x, Y(i.place[1]) - y) < 22; });
      $('#picked').innerHTML = near.length ? '<ol class="line picked">' + rows(near) + '</ol>' : '';
    };
  }
  function quizPage() {
    var pool = [];
    items().forEach(function (it) { it.quiz.forEach(function (qq) { pool.push([it, qq]); }); });
    pool.sort(function () { return Math.random() - 0.5; });
    var ten = pool.slice(0, 10);
    var best = 0; try { best = +localStorage.getItem('he360-best') || 0; } catch (e) {}
    view.innerHTML = '<h1>' + B('电器大挑战|Big quiz') + '</h1><p><b id="score">⭐ 0 / 10</b> <span class="note">' + B('最高分|Best') + ': ' + best + '</span></p><div id="quizzes">' + ten.map(function (p, k) {
      return '<div class="qi"><a href="#i-' + p[0].id + '">' + p[0].e + ' ' + B(p[0].n) + ' ›</a>' + quizBlock(p[1], k + 1) + '</div>';
    }).join('') + '</div><div class="row"><button type="button" class="btn" id="again">↻ ' + B('换一组题目|New questions') + '</button></div>';
    wireQuiz($('#quizzes'), function (got, n, total) {
      $('#score').textContent = '⭐ ' + got + ' / ' + total;
      if (got > best) { try { localStorage.setItem('he360-best', got); } catch (e) {} }
    });
    $('#again').onclick = function () { quizPage(); window.scrollTo(0, 0); };
  }
  function aboutPage() {
    view.innerHTML = '<h1>' + B('关于|About') + '</h1>' +
      '<section><h2>' + B('哪些只是示意|What is only an illustration') + '</h2><ul>' +
      '<li>' + B('所有 3D 模型都是代码画出的简化模型，不是任何品牌的实物，比例和内部零件位置不精确。|All 3D models are simplified drawings made in code. They are not any real brand, and sizes and part positions are not exact.') + '</li>' +
      '<li>' + B('电流小珠、磁场线、气流、热、声波和无线电波是用来帮助理解的画法，实际看不见。交流电的电子其实来回振动，不是一直向前走。|Current beads, field lines, air streaks, heat, sound and radio waves are drawn to help you understand; you cannot see them in real life. With mains AC the electrons actually move back and forth.') + '</li>' +
      '<li>' + B('转速、温度和时间都放慢或加快了。声音是浏览器合成的。|Speeds, temperatures and times are slowed or sped up. Sounds are made by the browser.') + '</li></ul></section>' +
      '<section><h2>' + B('哪些内容没有核对|What was not checked') + '</h2><ul>' +
      '<li>' + B('功率、数字、年份、发明者和地点来自一般知识，没有逐条对照资料来源。要引用前请再查证。|Power figures, numbers, years, inventors and places come from general knowledge and were not checked against sources one by one. Check before you rely on them.') + '</li>' +
      '<li>' + B('维基、照片、视频和地图来自外部网站，需要网络，内容没有逐一看过。|Wikipedia, photos, videos and maps come from outside sites, need internet, and were not reviewed one by one.') + '</li></ul></section>' +
      '<section class="safe"><h2>⚠️ ' + B('安全第一|Safety first') + '</h2><p>' + B('小朋友不要拆开电器、不要碰插座和电箱。电器坏了请交给大人和合格电工。马来西亚家用电是约 230–240V、50Hz，足以致命。|Children must not open appliances or touch sockets or the fuse box. Ask an adult and a qualified electrician. Home mains in Malaysia is about 230–240 V, 50 Hz, enough to kill.') + '</p></section>' +
      '<section><h2>' + B('装到手机|Install on your phone') + '</h2><ul><li>Android (Chrome): ⋮ → ' + B('添加到主屏幕|Add to Home screen') + '</li><li>iPhone (Safari): ' + B('分享 → 添加到主屏幕|Share → Add to Home Screen') + '</li></ul></section>';
  }

  /* ---------- router ---------- */
  var scroll = {}, prevHash = '';
  function route() {
    collapse(); putBack = null;
    if (sim) { sim.stop(); sim = null; H.current = null; }
    if (house) { house.stop(); house = null; H.house = null; }
    closeModal();
    scroll[prevHash] = window.scrollY;
    var h = location.hash.slice(1) || 'home';
    var tab = 'home';
    if (h.indexOf('i-') === 0 && H.byId[h.slice(2)]) { itemPage(H.byId[h.slice(2)]); tab = 'list'; if (h === 'i-journey') tab = 'home'; }
    else if (h === 'list' || h.indexOf('list-') === 0) { listPage(h.slice(5)); tab = 'list'; }
    else if (h === 'time') { timePage(); tab = 'time'; }
    else if (h === 'quiz') { quizPage(); tab = 'quiz'; }
    else if (h === 'about') { aboutPage(); tab = 'about'; }
    else home();
    $$('a', nav).forEach(function (a) { a.classList.toggle('on', a.dataset.t === tab); });
    window.scrollTo(0, h.indexOf('list') === 0 ? scroll[h] || 0 : 0);
    prevHash = h;
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; var ib = document.getElementById('install'); if (ib) { ib.hidden = false; ib.onclick = function () { deferred.prompt(); deferred = null; ib.hidden = true; }; } });
  window.addEventListener('hashchange', route);
  setLang(lang);
  route();
})();
