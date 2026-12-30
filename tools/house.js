const req=require('module').createRequire('/home/user/deps/x.js');const {chromium}=req('playwright');let sc=req('@sparticuz/chromium');sc=sc.default||sc;
const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'../src'),S=path.resolve(__dirname,'../test/shots')+'/';
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){r.statusCode=404;return r.end();}
 r.setHeader('content-type',{'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'}[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']),headless:true});
const pg=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/index.html');await pg.waitForTimeout(3000);await pg.screenshot({path:S+'w-intro.png'});
console.log(errs.join('\n')||'no errors');
await pg.click('.h-enter');await pg.waitForTimeout(3500);
const run=async(code,name)=>{await pg.evaluate(code);await pg.waitForTimeout(250);await pg.screenshot({path:S+'w-'+name+'.png'});};
await run("var t=H360.house.test;t.goto(2.2,0.4);t.look(-1.5708,-0.28);t.run(1)",'counter');
await run("var t=H360.house.test;t.goto(0.6,1.4);t.aim('kettle');t.goto(2.9,-2.2);t.aim('kettle');t.run(1)",'kettle');
await run("var t=H360.house.test;t.mission(3);t.goto(2.6,-0.4);t.use('kettle');t.look(-0.95,-0.25);t.run(0.5);t.use('iron');t.run(0.2)",'trip');
await run("var t=H360.house.test;t.goto(2.4,-2.0);t.look(-1.5708,-0.35);t.run(1)",'strip');
await run("var t=H360.house.test;t.use('strip');t.use('kettle');t.use('strip');t.goto(2.7,-0.9);t.look(-0.95,-0.3);t.run(2)",'boil');
await run("var t=H360.house.test;t.goto(0.8,0.0);t.aim('iron');t.run(1)",'iron');
await run("var t=H360.house.test;t.goto(2.6,1.6);t.look(-1.5708,-0.4);t.run(1)",'washer');
console.log(errs.join('\n')||'no errors');await b.close();srv.close();})();
