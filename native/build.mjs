import {build} from 'esbuild';import {mkdir,copyFile,readFile,cp,writeFile,rm} from 'node:fs/promises';
await rm('web',{recursive:true,force:true});
await mkdir('web',{recursive:true});
await build({entryPoints:['src/auth-client.ts'],bundle:true,format:'esm',minify:true,outdir:'web',target:'es2022',tsconfig:'tsconfig.json'});
await build({entryPoints:['src/main.ts'],charset:'utf8',bundle:true,format:'esm',minify:true,outdir:'web',target:'es2022',tsconfig:'tsconfig.json',plugins:[{name:'angular-template',setup(b){b.onLoad({filter:/(main|electronics-lab|training-center|progression-center)\.ts$/},async({path})=>({contents:(await readFile(path,'utf8')).replace("templateUrl:'./app.html'",'template:'+JSON.stringify(await readFile('src/app.html','utf8'))).replace("templateUrl:'./electronics-lab.html'",'template:'+JSON.stringify(await readFile('src/electronics-lab.html','utf8'))).replace("templateUrl:'./training-center.html'",'template:'+JSON.stringify(await readFile('src/training-center.html','utf8'))).replace("templateUrl:'./progression-center.html'",'template:'+JSON.stringify(await readFile('src/progression-center.html','utf8'))),loader:'ts'}))}}]});
await Promise.all(['index.html','styles.css','rc42.js','lab44.js'].map(f=>copyFile('src/'+f,'web/'+f)));
await cp('src/assets','web/assets',{recursive:true});

const releaseSource=await readFile('src/release-info.ts','utf8');
const version=Number(releaseSource.match(/RELEASE_VERSION=(\d+)/)?.[1]);
const summary=releaseSource.match(/RELEASE_SUMMARY='([^']+)'/)?.[1];
if(!Number.isSafeInteger(version)||!summary)throw Error('Invalid release metadata');
await writeFile('web/release.json',JSON.stringify({version,summary}));


import {readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await Promise.all(['manifest.webmanifest','aervyx.svg'].map(f=>copyFile('src/'+f,'web/'+f)));
await writeFile("web/styles.css",(await readFile("src/styles.css","utf8"))+"\n"+(await readFile("src/interface.css","utf8")));
const cssName='styles-'+createHash('sha256').update(await readFile('web/styles.css')).digest('hex').slice(0,12)+'.css';
await copyFile('web/styles.css','web/'+cssName);
const jsVersion=createHash('sha256').update(await readFile('web/main.js')).digest('hex').slice(0,12);
const html=(await readFile('web/index.html','utf8')).replace('./main.js','./main.js?v='+jsVersion).replace('./styles.css','./'+cssName);
await writeFile('web/index.html',html.replace('</head>','<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./aervyx.svg"></head>'));
const files=(await readdir('web',{recursive:true,withFileTypes:true})).filter(x=>x.isFile()).map(x=>(x.parentPath+'/'+x.name).replaceAll('\\','/').replace(/^web\//,'')).sort();
const hash=createHash('sha256');
for(const file of files)hash.update(await readFile('web/'+file));
await writeFile('web/offline.js',(await readFile('src/offline.js','utf8')).replace('__JSVERSION__',jsVersion).replace('__FILES__',JSON.stringify(files)).replace('__HASH__',hash.digest('hex').slice(0,14)));
await import('./standalone.mjs');
