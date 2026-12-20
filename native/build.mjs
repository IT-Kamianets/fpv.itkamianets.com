import {build} from 'esbuild';import {mkdir,copyFile,readFile,cp,writeFile,rm} from 'node:fs/promises';
await rm('web',{recursive:true,force:true});
await mkdir('web',{recursive:true});
await build({entryPoints:['src/main.ts'],bundle:true,format:'esm',minify:true,outdir:'web',target:'es2022',tsconfig:'tsconfig.json',plugins:[{name:'angular-template',setup(b){b.onLoad({filter:/(main|electronics-lab|soldering-lab|training-center|progression-center)\.ts$/},async({path})=>({contents:(await readFile(path,'utf8')).replace("templateUrl:'./app.html'",'template:'+JSON.stringify(await readFile('src/app.html','utf8'))).replace("templateUrl:'./electronics-lab.html'",'template:'+JSON.stringify(await readFile('src/electronics-lab.html','utf8'))).replace("templateUrl:'./soldering-lab.html'",'template:'+JSON.stringify(await readFile('src/soldering-lab.html','utf8'))).replace("templateUrl:'./training-center.html'",'template:'+JSON.stringify(await readFile('src/training-center.html','utf8'))).replace("templateUrl:'./progression-center.html'",'template:'+JSON.stringify(await readFile('src/progression-center.html','utf8'))),loader:'ts'}))}}]});
await Promise.all(['index.html','styles.css'].map(f=>copyFile('src/'+f,'web/'+f)));
await cp('src/assets','web/assets',{recursive:true});

const releaseSource=await readFile('src/release-info.ts','utf8');
const version=Number(releaseSource.match(/RELEASE_VERSION=(\d+)/)?.[1]);
const summary=releaseSource.match(/RELEASE_SUMMARY='([^']+)'/)?.[1];
if(!Number.isSafeInteger(version)||!summary)throw Error('Invalid release metadata');
await writeFile('web/release.json',JSON.stringify({version,summary}));


// AERVYX CACHE VERSION
const { createHash } = await import('node:crypto');
let html = await readFile('web/index.html', 'utf8');

for (const file of ['main.js', 'styles.css']) {
    const hash = createHash('sha256')
        .update(await readFile('web/' + file))
        .digest('hex').slice(0, 12);

    html = html.replace('./' + file, './' + file + '?v=' + hash);
}

await writeFile('web/index.html', html);