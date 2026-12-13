import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root='dist/app/browser';
assert(existsSync(join(root,'index.html')),'Build first: npm run build');
for(const p of ['aervyx-study-terms.json','aervyx-offline/index.html','aervyx-release.json']){
 assert(existsSync(join(root,p)),'Missing built asset: '+p+'; check angular.json assets.');
}
const terms=JSON.parse(readFileSync(join(root,'aervyx-study-terms.json'),'utf8'));assert.equal(terms.length,30);
const files=readdirSync(root).filter(x=>/\.(js|css)$/.test(x)).map(name=>({name,kB:Math.round(statSync(join(root,name)).size/1024)})).sort((a,b)=>b.kB-a.kB);
console.log('Production JS/CSS (uncompressed), largest 12:');console.table(files.slice(0,12));
console.log('Total JS/CSS:',files.reduce((n,x)=>n+x.kB,0),'kB (includes lazy routes, not initial download).');
const git=spawnSync('git',['ls-files','-z'],{encoding:'utf8'});
if(git.status===0){
 const bad=git.stdout.split('\0').filter(p=>/(^|\/)(private|backups)(\/|$)|\.(sqlite|sqlite3|db)(-wal|-shm)?$/i.test(p));
 assert(bad.length===0,'Review potentially private tracked files before publishing: '+bad.join(', '));
 console.log('No tracked private/backup paths or common database extensions found. Still review git status before publishing.');
}else console.log('Git unavailable: manually review tracked private files before publishing.');
console.log('OK: assets and size report. This is not a browser performance benchmark or security audit.');
