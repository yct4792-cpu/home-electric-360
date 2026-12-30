const req=require('module').createRequire('/home/user/deps/x.js');const {chromium}=req('playwright');let sc=req('@sparticuz/chromium');sc=sc.default||sc;
const http=require('http'),fs=require('fs'),path=require('path');
const DIR=process.argv[2]||'src', W=390, Hh=780;
const ROOT=path.resolve(__dirname,'..',DIR),S=path.resolve(__dirname,'../test/shots')+'/';
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){r.statusCode=404;return r.end();}
 r.setHeader('content-type',{'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'}[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f));});
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m);};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let b;const launch=async()=>chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']),headless:true});
for(const iphone of [false]){
b=await launch();
console.log('--- '+(iphone?'iPhone-like: no element full screen':'Android-like: element full screen'));
const ctx=await b.newContext({viewport:{width:W,height:Hh},hasTouch:true,isMobile:true,deviceScaleFactor:2});
if(iphone)await ctx.addInitScript(()=>{Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
const cdp=await ctx.newCDPSession(pg);
const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts||[]});
const ev=(f,a)=>pg.evaluate(f,a);const sleep=ms=>pg.waitForTimeout(ms);
const rect=sel=>ev(s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,cx:r.x+r.width/2,cy:r.y+r.height/2}},sel);
const tap=async(x,y)=>{const p=touch('touchStart',[{x,y,id:1}]);const q=touch('touchEnd');await p;await q;await sleep(500);};
const tapSel=async s=>{const r=await rect(s);await tap(r.cx,r.cy);};
const st=()=>ev(()=>{const t=H360.house.test;return{yaw:t.st.yaw,pitch:t.st.pitch,x:t.me.p.x,y:t.me.p.y,z:t.me.p.z,fan:t.st.fan,time:t.st.time,held:!!t.held,gog:t.goggles,entered:t.entered,step:t.st.step,mission:t.st.mission}});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/index.html');await sleep(2500);
await tapSel('.h-enter');await sleep(1500);
const res=await ev(()=>{const t=H360.house.test,out=[];
 const ids=t.acts.map((a,i)=>i);
 for(const i of ids){const a=t.acts[i];if(a.id==='ball')continue;let spot=null,tried=0;
  const cands=[];for(const r of [1.2,1.7,0.8,2.3,2.9])for(let k=0;k<12;k++){const x=a.p.x+Math.sin(k*Math.PI/6)*r,z=a.p.z+Math.cos(k*Math.PI/6)*r;if(Math.abs(x)<4.3&&Math.abs(z)<3.3&&t.free(x,z))cands.push([x,z]);}
  for(const c of cands){if(tried++>14)break;t.goto(c[0],c[1]);t.aim(a.id);t.run(0);if(t.target===a){spot=c;break;}}
  out.push([a.id,spot?spot.map(v=>+v.toFixed(1)).join(','):null]);}
 return out;});
const miss=res.filter(r=>!r[1]).map(r=>r[0]);ok(!miss.length,res.length+' things to touch, all reachable'+(miss.length?' MISSING '+miss:''));
const r2=await ev(()=>{const t=H360.house.test,st=t.st,out={};
 const flip=(id,key)=>{const b=JSON.stringify(st[key]);t.use(id);t.run(0.4);out[id]=JSON.stringify(st[key])!==b;};
 st.main=true;st.strip=false;
 flip('window','window');flip('curtain','curtain');flip('switch','light');flip('reg','fan');flip('fan','fan');flip('stand','stand');flip('ac','ac');flip('remote','ac');flip('tv','tv');flip('lamp','lamp');flip('kettle','kettle');flip('toaster','toast');flip('iron','iron');flip('rice','rice');flip('micro','micro');flip('fridge','fridge');flip('washer','washer');flip('db','main');flip('db','main');
 return out;});
const bad=Object.keys(r2).filter(k=>!r2[k]);ok(!bad.length,Object.keys(r2).length+' switches change something '+bad.join());
await ev(()=>{const t=H360.house.test;t.st.fan=0;t.st.stand=0;t.run(1)});
const pap=await ev(()=>{const t=H360.house.test;const y0=t.papers.map(p=>p.m.position.clone());t.st.main=true;t.st.fan=3;t.run(2);return t.papers.filter((p,i)=>p.m.position.distanceTo(y0[i])>0.2).length});ok(pap>=4,'fan at full blows '+pap+' of 9 papers off the table');
const psh=await ev(()=>{const t=H360.house.test;t.st.fan=0;const b=t.ball[1];b.g.position.set(1.0,0.12,0.8);b.v.set(0,0,0);t.goto(0.75,0.8);t.run(0.8);return Math.hypot(b.g.position.x-1,b.g.position.z-0.8)});ok(psh>0.15,'walking into a ball kicks it '+psh.toFixed(2)+' m');
console.log('info',JSON.stringify(await ev(()=>H360.house.test.info())));
ok(!errs.length,'no errors '+errs.slice(0,3).join('|'));
for(let i=0;i<4;i++){await ev(()=>{document.querySelectorAll('#nav a')[1].click()});await sleep(900);await ev(()=>{location.hash='#home'});await sleep(2000);}
ok(await ev(()=>!!document.querySelector('#house canvas')&&document.querySelectorAll('canvas').length===1&&!!H360.house),'leaving and coming back 4 times still works');ok(!errs.length,'no errors after that '+errs.slice(0,3).join('|'));
await pg.screenshot({path:S+'r-back.png'});
console.log('fails',fails);await b.close();srv.close();}})();
