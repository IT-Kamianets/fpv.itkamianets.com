import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validPaymentLink,PAYMENT_URL,routeMotion47,shouldAnimate48} from '../src/rc42.js';
import {idealReading} from '../src/lab44.js';
import {createPreviewServer} from '../serve.mjs';
const read=p=>readFile(p,'utf8');
test('donation: disabled without valid public bank link',()=>{
 assert.equal(validPaymentLink(PAYMENT_URL),'https://www.privat24.ua/send/lcw84');
 for(const bad of ['', '1234567890123456','http://example.com','javascript:alert(1)','https://user:password@example.com','file:///tmp/a'])assert.equal(validPaymentLink(bad),'');
 assert.equal(validPaymentLink('https://example.com/donate'),'https://example.com/donate');
});
test('source and ready-to-use web modules match',async()=>{
 assert.equal(await read('src/rc42.js'),await read('web/rc42.js'));
 assert.match(await read('src/main.ts'),/toggleSpin42/);
 assert.match(await read('web/main.js'),/toggleSpin42/);
 assert.match(await read('web/main.js'),/this\.releaseVersion=49/);
 assert.equal(JSON.parse(await read('web/release.json')).version,49);
});
test('standalone includes RC49, no external donation code, and offline dependencies',async()=>{
 const html=await read('AERVYX-RC49.html');
 assert.match(html,/support42-trigger/);
 assert.match(html,/this\.releaseVersion=49/);
 assert.ok(html.includes(PAYMENT_URL)&&html.includes('pay.href=url')&&html.includes('navigator.clipboard.writeText(url)'));
 assert.doesNotMatch(html,/src="\.\/rc42\.js"/);
 assert.match(await read('web/offline.js'),/"rc42\.js"/);
});
test('preview serves RC49 assets over loopback',async()=>{
 const s=await createPreviewServer('web');
 await new Promise((resolve,reject)=>{s.on('error',reject);s.listen(0,'127.0.0.1',resolve)});
 try{const base='http://127.0.0.1:'+s.address().port;for(const path of ['/','/styles.css','/main.js','/rc42.js','/lab44.js','/release.json','/offline.js'])assert.equal((await fetch(base+path,{method:'HEAD'})).status,200,path)}
 finally{await new Promise(resolve=>s.close(resolve))}
});
test('isolated route header: no related navigation or workspace tab tray',async()=>{
 const html=await read('src/app.html');
 assert.match(html,/class="head40 focus43-header"/);assert.match(html,/\{\{focusTitle43\}\}/);
 assert.doesNotMatch(html,/class="route40"|class="workspace-tabs"|let g of sections40|class="course-nav"/);
 assert.match(html,/class="focus43-back" \(click\)="go\('home'\)"/);
 assert.match(html,/class="hub-modules" \*ngIf="hubFilter==='all'"/);
 assert.match(html,/class="hub-resume" \*ngIf="hubFilter==='all'"/);
});
test('bundle uses the exact revised template and direct-route state',async()=>{
 const js=await read('web/main.js'),html=await read('src/app.html');
 const {transformSync}=await import('esbuild');
 const encoded=transformSync('var source='+JSON.stringify(html),{charset:'utf8',minify:true,target:'es2022'}).code.trim().slice(11,-1);
 assert.ok(encoded.length>10000 && js.includes('template:'+encoded));
 assert.match(js,/branch39\(e\)\{this\.nav39\(e\.action\)\}/);
 assert.match(js,/this\.focusedGame43=e\.slice\(1\)/);
 assert.match(js,/this\.hubFilter==="all"\|\|n\.category===this\.hubFilter/);
});
test('motion follows rendered route and respects reduced motion',async()=>{
 const script=await read('web/rc42.js');const css=await read('web/styles.css');
 assert.match(script,/major=route!==previousRoute/);
 assert.match(script,/prefers-reduced-motion/);assert.match(script,/animateRoute\(target,major,quiet\)/);
 assert.doesNotMatch(script,/stopImmediatePropagation|b\.click\(\)/);
 assert.match(css,/\.focus43\.game-focus43 \.tc-tabs/);
 assert.match(css,/\.board39 \.expand43\[aria-expanded=true\]/);
});


test('ideal measurement bench is retained',async()=>{
 assert.deepEqual(idealReading(3,2,true),{u:3,r:2,i:1.5,p:4.5});
 assert.equal(idealReading(3,2,false).i,0);
 assert.match(await read('src/app.html'),/data-lab44-meter/);
 assert.equal(await read('src/lab44.js'),await read('web/lab44.js'));
});
test('all removed activity interfaces, scripts, routes and baked artwork are absent',async()=>{
 const files=['src/app.html','src/main.ts','src/tree39.ts','src/orbit.ts','src/knowledge-map.ts','src/progression-center.ts','web/main.js','web/index.html','web/offline.js','web/lab44.js','AERVYX-RC49.html'];
 for(const f of files){const s=await read(f);assert.doesNotMatch(s,/soldering-lab|Soldering Lab|data-lab44-board|data-lab45|lab45\.js|tree39\.webp/,f)}
 for(const f of ['src/soldering-lab.ts','src/soldering-lab.html','src/lab45.js','web/lab45.js','src/assets/tree39.webp','web/assets/tree39.webp'])await assert.rejects(read(f),{code:'ENOENT'});
});
test('previous credits retained but not an active route',async()=>{
 const s=await read('src/main.ts');assert.match(s,/archivedDone/);assert.match(s,/read\('solderDone',\[\]\)/);
 assert.match(await read('src/progression-center.ts'),/Попередні активності/);
});
test('reader preserves 65 topic indexes and matches supplied theory',async()=>{
 const s=await read('src/volume.ts');const v=JSON.parse(s.slice(s.indexOf('=')+1));assert.equal(v.length,65);
 assert.equal(v[27].title,'Паяння і вимірювання');assert.equal(v[33].title,'Теплопередача під час паяння');
 assert.ok(s.includes('Фізика з’єднання') && s.includes('Фазові переходи'));
});

test('route motion maps the source to bounded visual offset',()=>{
 assert.deepEqual(routeMotion47(0,0,1000,800,true),{x:-28,y:-20,duration:520});
 assert.deepEqual(routeMotion47(1000,800,1000,800,true),{x:28,y:20,duration:520});
 assert.deepEqual(routeMotion47(500,400,1000,800,true),{x:0,y:0,duration:520});
 assert.deepEqual(routeMotion47(50,60,1000,800,false),{x:0,y:9,duration:260});
});
test('presentation motion in source and ready bundle, respects motion preferences',async()=>{
 const src=await read('src/main.ts'),js=await read('web/main.js'),html=await read('src/app.html'),css=await read('web/styles.css'),script=await read('web/rc42.js');
 for(const key of ['idleMix47','idleTime47','shown48'])assert.ok(src.includes(key));
 for(const text of [src,js]){
  assert.match(text,/this\.root\.rotation\.z=\.018/);
  assert.match(text,/Math\.pow\(1-[\w$]+,3\)/);
  assert.match(text,/addScaledVector\([\w$]+,[\w$]+\/100\)/);
 }
 assert.match(html,/halo47/);assert.match(css,/keyframes halo47/);assert.match(css,/keyframes leaf47/);
 assert.match(script,/route47-trace/);assert.match(script,/removeEffects47/);
 assert.doesNotMatch(script,/stopImmediatePropagation|b\.click\(\)/);
});

test('explicit application motion switch takes precedence over prior or OS preference',()=>{
 assert.equal(shouldAnimate48('on',true),true);
 assert.equal(shouldAnimate48('off',false),false);
 assert.equal(shouldAnimate48(undefined,true),false);
 assert.equal(shouldAnimate48(undefined,false),true);
});
test('motion toggle and CSS fallback are included in the actual bundle',async()=>{
 const s=await read('web/main.js'),html=await read('src/app.html'),script=await read('web/rc42.js'),css=await read('web/styles.css');
 assert.match(s,/this.animate40=an\("motion48",!0\)/);
 assert.match(s,/ngOnChanges\(e\)/);assert.match(s,/this\.allowSpin\?Math\.min\(1,Math\.max\(0,\([\w$]+-[\w$]+\)\/900\)\)/);assert.match(html,/motion48-toggle/);
 assert.match(html,/Дерево знань · RC49/);
 assert.match(script,/route48-entry/);assert.match(script,/hashchange/);assert.match(css,/keyframes route48-in/);
});
test('local preview account registration, restart, origin guard and logout',async()=>{
 const {mkdtemp,rm,readdir}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const dir=await mkdtemp(join(tmpdir(),'aervyx-qa-'));
 let server,base;
 async function start(){
  const {mkdir,writeFile}=await import('node:fs/promises');
  const preview=join(dir,'preview');
  await mkdir(join(preview,'assets'),{recursive:true});
  await writeFile(join(preview,'assets','firebase-config.json'),'{}');
  server=await createPreviewServer(preview,dir);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
 }
 const stop=()=>new Promise(resolve=>server.close(resolve));
 const call=async(action,params={},origin=base)=>fetch(base+'/api/local-account',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({action,...params})});
 const fields={nickname:'QA',email:'test@example.invalid',password:'a-testing-only-pass'};
 try{
  await start();
  assert.equal((await call('register',fields,'https://example.org')).status,403);
  assert.equal((await call('register',{...fields,password:'tiny'})).status,400);
  const registered=await (await call('register',fields)).json();
  assert.equal(registered.user.displayName,'QA');
  assert.equal((await call('register',fields)).status,409);
  const file=(await readdir(dir)).find(x=>x.endsWith('.json'));
  assert.equal((await read(join(dir,file))).includes(fields.password),false);
  assert.equal((await fetch(base+'/'+file)).status,404);
  await stop();await start();
  assert.equal((await (await call('session',{token:registered.token})).json()).user,null);
  assert.equal((await call('login',{...fields,password:'wrong-password'})).status,401);
  const {token}=await (await call('login',fields)).json();
  assert.equal((await (await call('session',{token})).json()).user.email,fields.email);
  assert.equal((await call('logout',{token})).status,200);
  assert.equal((await (await call('session',{token})).json()).user,null);
 }finally{if(server?.listening)await stop();await rm(dir,{recursive:true,force:true})}
});
test('RC49 Firebase SDK and public web config load, local registration stays disabled',async()=>{
 const s=await createPreviewServer('web');
 await new Promise((resolve,reject)=>{s.on('error',reject);s.listen(0,'127.0.0.1',resolve)});
 try{
  const base='http://127.0.0.1:'+s.address().port;
  const cfg=await (await fetch(base+'/assets/firebase-config.json')).json();
  assert.equal(cfg.projectId,'aervyx-academy');
  assert.deepEqual(Object.keys(cfg).sort(),['apiKey','appId','authDomain','projectId']);
  assert.equal(cfg.authDomain,cfg.projectId+'.firebaseapp.com');
  const js=await fetch(base+'/auth-client.js');
  assert.equal(js.status,200);
  assert.match(js.headers.get('content-type'),/javascript/);
  const client=await js.text();
  for(const fn of ['initializeApp','createUserWithEmailAndPassword','signInWithEmailAndPassword','updateProfile','sendEmailVerification','sendPasswordResetEmail','signInWithPopup','signOut'])assert.ok(client.includes(fn));
  assert.ok((await read('web/main.js')).includes('./auth-client.js'));
  assert.ok((await read('web/offline.js')).includes('auth-client.js'));
  assert.equal((await fetch(base+'/api/local-account',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{"action":"session"}'})).status,405);
 }finally{s.close()}
});
