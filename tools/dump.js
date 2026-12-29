const req=require('module').createRequire('/home/user/deps/x.js');const {chromium}=req('playwright');let sc=req('@sparticuz/chromium');sc=sc.default||sc;const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),headless:true});
const pg=await b.newPage();await pg.goto('file://'+path.resolve(__dirname,'../app/index.html'));await pg.waitForTimeout(800);
const d=await pg.evaluate(()=>window.H360.items.filter(i=>!i.special).map(i=>({id:i.id,year:i.year,place:i.place[0],hist:i.hist,n:i.n,nums:i.nums,facts:i.facts,safety:i.safety,what:i.what,how:i.how,steps:i.steps.map(s=>s.c),quiz:i.quiz.map(q=>[q[0],q[1],q[2]])})));
require('fs').writeFileSync(__dirname+'/../test/content.json',JSON.stringify(d,null,0));await b.close();})();
