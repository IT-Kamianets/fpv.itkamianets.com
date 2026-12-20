import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access,readdir} from 'node:fs/promises';
import {parseTemplate} from '@angular/compiler';
const read=p=>readFile(p,'utf8');
test('Angular templates parse',async()=>{
 for(const path of (await readdir('src')).filter(x=>x.endsWith('.html')&&x!=='index.html')){
 const r=parseTemplate(await read('src/'+path),path);assert.equal(r.errors?.length??0,0,JSON.stringify(r.errors));}
});
test('RC35 assets built',async()=>{
 for(const path of ['web/index.html','web/main.js','web/styles.css','web/assets/drone.glb']) await access(path);
 assert.equal(JSON.parse(await read('web/release.json')).version,35);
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
