import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access,readdir} from 'node:fs/promises';
import {parseTemplate} from '@angular/compiler';
const read=p=>readFile(p,'utf8');
test('Angular templates parse',async()=>{
 for(const path of (await readdir('src')).filter(x=>x.endsWith('.html')&&x!=='index.html')){
 const r=parseTemplate(await read('src/'+path),path);assert.equal(r.errors?.length??0,0,JSON.stringify(r.errors));}
});
test('RC49 assets built',async()=>{
 for(const path of ['web/index.html','web/main.js','web/styles.css','web/assets/drone.glb','web/assets/academy.pdf']) await access(path);
 assert.equal(JSON.parse(await read('web/release.json')).version,49);
});
test('assistant only a placeholder; no voice/model downloads',async()=>{
 assert.match(await read('src/app.html'),/У розробці/);
 assert.doesNotMatch(await read('src/main.ts'),/import .*AervyxAssistant/);
 for(const path of ['src/aervyx-assistant.ts','src/assistant-knowledge.ts','web/assets/voice','web/assets/downloads']) await assert.rejects(access(path));
});
test('native wrappers use packaged assets',async()=>{
 assert.doesNotMatch(await read('android/app/src/main/AndroidManifest.xml'),/android.permission.INTERNET/);
 assert.match(await read('android/app/src/main/java/com/aervyx/academy/MainActivity.java'),/WebViewAssetLoader/);
 assert.match(await read('windows/Program.cs'),/SetVirtualHostNameToFolderMapping/);
 assert.match(await read('windows/Aervyx.Academy.csproj'),/CopyToPublishDirectory/);
});
test('manual builds only',async()=>{
 assert.match(await read('.github/workflows/build-native.yml'),/workflow_dispatch/);
 assert.doesNotMatch(await read('.github/workflows/build-native.yml'),/\n\s*(push|pull_request):/);
});

test('account template and navigation',async()=>{
 const src=await read('src/account.ts');
 const template=src.match(/template:`([\s\S]*?)`\}\)/)?.[1];
 assert.ok(template);
 const parsed=parseTemplate(template,'account-inline');
 assert.equal(parsed.errors?.length??0,0,JSON.stringify(parsed.errors));
 assert.match(await read('src/app.html'),/<aervyx-account /);
 assert.match(await read('src/main.ts'),/id:'account'/);
});
test('Firebase setup requires explicit valid config; native hosts excluded',async()=>{
 const {build}=await import('esbuild');
 const compiled=await build({entryPoints:['src/account-config.ts'],bundle:true,format:'esm',write:false,platform:'node'});
 const {canUseAccount,validFirebaseConfig}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
 assert.equal(canUseAccount('appassets.androidplatform.net','https:'),false);
 assert.equal(canUseAccount('appassets.aervyx.local','https:'),false);
 assert.equal(canUseAccount('fpv.itkamianets.com','http:'),false);
 assert.equal(canUseAccount('fpv.itkamianets.com','https:'),true);
 assert.equal(canUseAccount('evil.example','https:'),false);
 const raw=JSON.parse(await read('src/assets/firebase-config.json')); assert.ok(Object.values(raw).every(x=>x==='')||validFirebaseConfig(raw));
 const config={apiKey:'AIza'+'a'.repeat(35),projectId:'aervyx-demo',authDomain:'aervyx-demo.firebaseapp.com',appId:'1:123:web:abcd'};
 assert.deepEqual(validFirebaseConfig(config),config);
 assert.equal(validFirebaseConfig({...config,authDomain:'evil.example'}),null);
});
test('RC49 exercises, progress, archive and backup',async()=>{
 const {build}=await import('esbuild');
 const map=new Map();globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const bundle=await build({stdin:{contents:"import '@angular/compiler';export * from './src/practice';export * from './src/local-state';export * from './src/local-workspaces';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,minify:true});
 const {Practice,parseValue,makeBackup,parseBackup,restoreBackup,addWorkspace,switchWorkspace}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
 const p=new Practice();assert.ok(p.events.length>=3);
 assert.equal(parseValue('0,005 А','мА'),5);assert.equal(parseValue('5 А','мА'),5000);assert.ok(Number.isNaN(parseValue('5 В','мА')));
 assert.equal(p.current,5);assert.equal(p.current*p.u,25);p.sample();p.advance(3);p.val='0,005 А';p.check(true);assert.equal(p.d.step,4);p.d.note='Запис';p.advance(5);p.advance(5);assert.equal(p.xp,50);
 const bank=new Set();
 for(let g=0;g<p.totals.length;g++){p.d.g=g;for(let i=0;i<p.size;i++){
 p.d.i=i;const q=p.q;assert.ok(Number.isFinite(q.answer));assert.ok(!bank.has(q.text),q.text);bank.add(q.text);
 if(g===9)assert.equal(p.options.filter(n=>Math.abs(n-q.answer)<0.00501).length,1)
 }}
 assert.equal(bank.size,7610);
 p.select(9,4999);p.val='-1';p.check();assert.ok(p.log[0].next>Date.now());p.val=String(p.q.answer);p.check();p.check();assert.equal(p.xp,60);
 for(let i=990;i<1000;i++){p.select(7,i);p.val=String(p.q.answer);p.check()}
 assert.equal(p.score,100);assert.equal(p.answered,10);
 localStorage.setItem('aervyx2:garage',JSON.stringify([{id:1,name:'Alpha',type:'Demo',date:'2026',archived:true}]));
 const backup=parseBackup(JSON.stringify(makeBackup(localStorage)));assert.equal(backup.data.practice38.note,'Запис');assert.equal(backup.data.garage[0].archived,true);
 map.clear();restoreBackup(backup,localStorage);assert.equal(new Practice().xp,160);
 addWorkspace(localStorage,'Локальний','other');switchWorkspace(localStorage,'other');assert.equal(new Practice().xp,0);switchWorkspace(localStorage,'default');assert.equal(new Practice().xp,160);
})
test('RC49 branches, links and embedded image',async()=>{
 const {build}=await import('esbuild');
 const r=await build({entryPoints:['src/tree39.ts'],bundle:true,format:'esm',write:false});
 const {branches}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
 assert.equal(branches.length,12);assert.equal(branches.flatMap(b=>b.items).length,60);
 for(const b of branches)for(const item of [b,...b.items]){
 assert.ok(item.x>=0&&item.y>=0&&item.x+item.w<=1672&&item.y+item.h<=941);
 assert.ok(item.id||item.action)}
 const html=await read('AERVYX-RC49.html');assert.ok(!html.includes('"tree39.webp":"data:image/webp;base64,'));
});
test('RC49 live scene, workspace routes and motion controls',async()=>{
 const {build}=await import('esbuild');
 const b=await build({entryPoints:['src/orbit.ts'],bundle:true,format:'esm',write:false});
 const {nodes40,sections40,captions40,glyph40}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
 const pages=sections40.flatMap(g=>g.pages);
 const main=await read('src/main.ts'),html=await read('src/app.html');
 const ids=[...main.split('const NAV=[')[1].split('];')[0].matchAll(/id:'([^']+)'/g)].map(m=>m[1]);
 assert.deepEqual([...pages,'home'].sort(),ids.sort());
 pages.forEach(p=>assert.ok(captions40[p]));
 for(const b of nodes40){
 assert.equal(b.items.length,b.links.length);
 for(const [i,l] of b.links.entries()){assert.ok(glyph40(b.index,i));assert.doesNotMatch(l.path,/NaN|undefined/)}
 }
 assert.match(html,/<drone-view[^>]*#center40/);assert.doesNotMatch(html,/class="art39"/);
 assert.match(await read('web/styles.css'),/prefers-reduced-motion/);
 assert.match(await read('AERVYX-RC49.html'),/coreTitle40/);
});

test('RC49 model has four independently animated rotors and renders offline',async()=>{
 const {build}=await import('esbuild');
 const out=await build({stdin:{contents:"import * as T from 'three';export {T};export {aurora} from './src/aurora';export {StudioRaster} from './src/software';",resolveDir:process.cwd()},bundle:true,format:'esm',write:false,minify:true,platform:'node'});
 const {T,aurora,StudioRaster}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
 const root=new T.Group(),groups=new Map(),meshes=[];
 const rotors=aurora(root,groups,meshes);
 assert.equal(groups.size,10);assert.equal(new Set(rotors).size,4);
 for(const m of meshes)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
 let pixels;
 const ctx={canvas:{width:460,height:310},createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>pixels=img.data.slice()};
 const cam=new T.PerspectiveCamera(34,460/310,.1,100);
 cam.position.set(5.7,4.75,9.35);cam.lookAt(0,.63,0);cam.updateMatrixWorld(true);
 const r=new StudioRaster();
 function draw(){root.updateMatrixWorld(true);r.draw(ctx,cam,meshes,'');return pixels}
 const a=draw();rotors.forEach(g=>g.rotation.y+=.6);const b=draw();
 assert.ok(a.reduce((n,x,i)=>n+(x!==b[i]),0)>500);
});

test('Mobile scene preserves geometry and selection while reducing draw calls',async()=>{
 const {build}=await import("esbuild");
 const out=await build({stdin:{contents:"import * as T from 'three';export {T};export {aurora} from './src/aurora';export {renderConfig,canRender} from './src/performance';",resolveDir:process.cwd()},bundle:true,format:'esm',write:false,minify:true,platform:'node'});
 const {T,aurora,renderConfig,canRender}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
 function scene(compact){
  const root=new T.Group(),groups=new Map(),meshes=[];
  const rotors=aurora(root,groups,meshes,compact);
  assert.equal(rotors.length,4);
  root.updateMatrixWorld(true);
  const vertices={};
  for(const m of meshes){
   const key=m.userData.part;
   vertices[key]=(vertices[key]||0)+m.geometry.attributes.position.count;
   if(compact&&!m.userData.glow)assert.equal(m.geometry.attributes.color.count,m.geometry.attributes.position.count);
  }
  const hits=[];
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const ray=new T.Raycaster(new T.Vector3(i*.5,8,j*.5),new T.Vector3(0,-1,0));
   hits.push(ray.intersectObjects(meshes)[0]?.object.userData.part);
  }
  return {vertices,hits,count:meshes.length};
 }
 const original=scene(false),mobile=scene(true);
 console.log('3D meshes',original.count,mobile.count);
 assert.deepEqual(original.vertices,mobile.vertices);
 assert.deepEqual(original.hits,mobile.hits);
 assert.ok(mobile.count<original.count/2);
 for(const [mode,expected] of [['auto',60],['eco',30]]){
  const cfg=renderConfig(mode,3,390,false);
  let last=-999,n=0;
  for(let i=0;i<60;i++)if(canRender(last,i*1000/60,cfg.fps,false,false,true)){n++;last=i*1000/60}
  assert.equal(n,expected);
 }
});
