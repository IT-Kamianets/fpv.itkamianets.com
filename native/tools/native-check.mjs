import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access,readdir} from 'node:fs/promises';
import {parseTemplate} from '@angular/compiler';
const read=p=>readFile(p,'utf8');
test('Angular templates parse',async()=>{
 for(const path of (await readdir('src')).filter(x=>x.endsWith('.html')&&x!=='index.html')){
 const r=parseTemplate(await read('src/'+path),path);assert.equal(r.errors?.length??0,0,JSON.stringify(r.errors));}
});
test('RC36 assets built',async()=>{
 for(const path of ['web/index.html','web/main.js','web/styles.css','web/assets/drone.glb']) await access(path);
 assert.equal(JSON.parse(await read('web/release.json')).version,36);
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
 assert.equal(validFirebaseConfig({}),null);
 const config={apiKey:'AIza'+'a'.repeat(35),projectId:'aervyx-demo',authDomain:'aervyx-demo.firebaseapp.com',appId:'1:123:web:abcd'};
 assert.deepEqual(validFirebaseConfig(config),config);
 assert.equal(validFirebaseConfig({...config,authDomain:'evil.example'}),null);
});
