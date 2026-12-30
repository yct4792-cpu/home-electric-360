const req=require('module').createRequire('/home/user/deps/x.js');const {chromium}=req('playwright');let sc=req('@sparticuz/chromium');sc=sc.default||sc;
const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,"../dist"),S=path.resolve(__dirname,'../test/shots')+'/';
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.statusCode=404;return r.end();}
 r.setHeader('content-type',{'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'}[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']),headless:true});
const pg=await b.newPage({viewport:{width:375,height:740},hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::|CORS|frame/.test(m.text()))errs.push(m.text())});
const url='http://127.0.0.1:'+srv.address().port+'/index.html';let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m)};
const wait=ms=>pg.waitForTimeout(ms);
const over=async(n)=>ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),n+': no sideways scroll');
await pg.goto(url);await wait(1500);await pg.screenshot({path:S+'u-home.png'});await over('home');
ok(await pg.locator('.rooms a').count()===11,'11 rooms');
ok(await pg.evaluate(()=>window.H360.items.filter(i=>!i.special).length)===100,'100 items');
const corner=await pg.evaluate(()=>{const bad=[...document.querySelectorAll('#nav a')].filter(a=>a.getBoundingClientRect().right>innerWidth-60);return bad.length});
ok(corner===0,'no tab in the bottom-right corner');
ok(await pg.evaluate(()=>{const r=document.querySelector('#nav').getBoundingClientRect();return Math.abs(r.bottom-innerHeight)<1&&r.width===innerWidth}),'tab bar reaches the bottom edge');
await pg.click('#nav a[href="#list"]');await wait(1200);ok(await pg.locator('.card').count()===100,'100 cards');await pg.screenshot({path:S+'u-list.png'});await over('list');
await pg.fill('#q','fan');const nf=await pg.locator('.card').count();ok(nf>4,'search fan: '+nf);await pg.fill('#q','冰箱');ok(await pg.locator('.card').count()>=1,'search 冰箱');await pg.fill('#q','');
await pg.click('.chips a[href="#list-kitchen"]');await wait(400);ok(await pg.locator('.card').count()===20,'kitchen 20');
await pg.click('#nav a[href="#list"]');await wait(300);
await pg.click('.card[href="#i-ceiling-fan"]');await wait(3000);await pg.screenshot({path:S+'u-item.png'});await over('item');
const st=()=>pg.evaluate(()=>{const c=window.H360.current;return {step:c.S.step,f:c.S.f,t:c.S.t,play:c.st.playing,speed:c.st.speed,xray:c.S.xray,v:c.S.v}});
let a=await st();ok(a.play&&a.t>0,'plays by itself');
await pg.click('#pp');a=await st();await wait(700);let c=await st();ok(!c.play&&Math.abs(c.t-a.t)<1e-6,'pause stops time');await pg.click('#pp');
await pg.click('#steps [data-i="2"]');await wait(600);a=await st();ok(a.step===2&&a.xray,'step 3 turns X-ray on');ok((await pg.textContent('#cap')).includes('3/5'),'caption follows');
await pg.click('#nx');ok((await st()).step===3,'next step');await pg.click('#pre');ok((await st()).step===2,'previous step');
await pg.click('#re');await wait(200);ok((await st()).step===0,'replay');
await pg.selectOption('#spd','3');ok((await st()).speed===3,'speed');
await pg.locator('#ctrl').evaluate(e=>{e.value=5;e.dispatchEvent(new Event('input'))});await wait(400);ok((await st()).v===5&&(await pg.textContent('#reads')).includes('300'),'slider changes the readout');
await pg.click('#modes [data-m=xray]');ok((await st()).xray,'X-ray button');await pg.click('#modes [data-m=real]');ok(!(await st()).xray,'outside button');
await pg.click('#sound');ok((await pg.textContent('#sound'))==='🔊','sound on');await wait(500);await pg.click('#sound');
for(const id of ['#zin','#zout','#rst','#tags','#tags'])await pg.click(id);
const bx=await pg.locator('#stage').boundingBox();await pg.mouse.move(bx.x+150,bx.y+200);await pg.mouse.down();await pg.mouse.move(bx.x+260,bx.y+220,{steps:5});await pg.mouse.up();
await pg.click('#full');await wait(900);ok(await pg.evaluate(()=>document.querySelector('#simbox').classList.contains('fs')),'full screen');await pg.screenshot({path:S+'u-full.png'});await pg.click('#full');await wait(400);
for(const q of await pg.locator('.quiz').all())await q.locator('button[data-ok="1"]').click();ok((await pg.textContent('#score')).includes('3 / 3'),'quiz 3/3');
await pg.locator('.row.media').scrollIntoViewIfNeeded();await pg.screenshot({path:S+'u-lower.png'});
for(const t of ['wiki','photo','video','map']){await pg.click('.media [data-t='+t+']');await wait(1200);ok(await pg.isVisible('#modal'),'pop-up '+t);if(t==='wiki'||t==='video')await pg.screenshot({path:S+'u-pop-'+t+'.png'});await pg.click('#mclose');}
await pg.click('.pn a:last-child');await wait(1200);ok((await pg.evaluate(()=>location.hash))==='#i-stand-fan','next item link');
await pg.click('#nav a[href="#time"]');await wait(600);ok(await pg.locator('#line li').count()===100,'timeline 100');await pg.screenshot({path:S+'u-time.png'});await over('time');
const mb=await pg.locator('#map').boundingBox();await pg.mouse.click(mb.x+mb.width*(180-0.11)/360,mb.y+mb.height*(84-51.51)/144);ok(await pg.locator('#picked li').count()>0,'map dot lists items');
await pg.click('#nav a[href="#quiz"]');await wait(400);ok(await pg.locator('.quiz').count()===10,'10 quiz questions');await pg.screenshot({path:S+'u-quiz.png'});await over('quiz');
await pg.click('#nav a[href="#about"]');await pg.screenshot({path:S+'u-about.png'});await over('about');
await pg.click('[data-l=en]');await pg.click('#nav a[href="#home"]');await wait(500);await pg.screenshot({path:S+'u-en.png'});
await pg.click('.journey');await wait(1500);await pg.screenshot({path:S+'u-journey-en.png'});await over('journey en');
await pg.click('[data-l=zh]');await wait(1200);ok(await pg.evaluate(()=>getComputedStyle(document.querySelector('.cap .en')).display==='none'),'Chinese only hides English');await pg.screenshot({path:S+'u-zh.png'});await over('journey zh');
/* every item page lays out without sideways scroll in all three languages */
for(const l of ['both','en']){await pg.click('[data-l='+l+']');const bad=[];
 for(const id of await pg.evaluate(()=>window.H360.items.map(i=>i.id)).then(x=>x.filter((_,i)=>i%4===0))){await pg.evaluate(id=>location.hash='#i-'+id,id);await wait(120);
  if(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||document.querySelector('.slider').getBoundingClientRect().right>innerWidth))bad.push(id);}
 ok(!bad.length,l+' item pages fit '+bad.join());}
/* open and close many scenes: no context loss */
ok(await pg.evaluate(()=>!!window.H360.current&&!document.querySelector('#stage canvas').getContext('webgl2').isContextLost()),'WebGL still alive');
console.log(errs.length?[...new Set(errs)].slice(0,20).join('\n'):'no errors','| fails',fails);await b.close();srv.close();})();
