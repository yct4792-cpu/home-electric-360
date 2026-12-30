const launch=async()=>{const req=require('module').createRequire('/home/user/deps/x.js');const {chromium}=req('playwright');let sc=req('@sparticuz/chromium');sc=sc.default||sc;return chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),headless:true})};
const path=require('path');
(async()=>{const b=await launch();const pg=await b.newPage();pg.on('pageerror',e=>console.log(e.message));await pg.goto('file://'+path.resolve(__dirname,'../src/index.html')+'#about');await pg.waitForTimeout(1000);
const ids=process.argv[2].split(',');
const out=await pg.evaluate(ids=>ids.map(id=>{const T=THREE,H=H360,it=H.byId[id];const K=new H.Kit();K.room=()=>{};K.mains=(a,p)=>p;const S={t:1,dt:0,step:4,f:.8,n:5,v:it.ctrl.val,on:true,k:1,xray:false,force:true};it.build(K,S);K.updates.forEach(f=>f(S));K.root.updateMatrixWorld(true);
 const box=new T.Box3();const tall=[];K.root.traverse(o=>{if(o.isMesh&&o.visible&&!(o.material&&o.material.transparent&&o.material.opacity<0.3)){const b=new T.Box3().setFromObject(o);if(isFinite(b.min.x))box.union(b);}});
 const f=v=>v.toArray().map(x=>Math.round(x*100)/100);return id+' min '+f(box.min)+' max '+f(box.max)+' meshes '+(()=>{let n=0;K.root.traverse(o=>{if(o.isMesh)n++});return n})();}),ids);
console.log(out.join('\n'));await b.close();})();
