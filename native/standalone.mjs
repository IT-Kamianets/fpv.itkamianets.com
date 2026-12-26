import {readFile,writeFile,readdir} from 'node:fs/promises';
import {extname} from 'node:path';
const text=p=>readFile(p,'utf8');
let html=await text('src/index.html');
const files={};
for(let f of await readdir('web/assets',{recursive:true,withFileTypes:true})){
 if(!f.isFile())continue;
 let name=(f.parentPath+'/'+f.name).replaceAll('\\','/').replace(/^web\/assets\//,'');
 let mime={'.webp':'image/webp','.glb':'model/gltf-binary','.pdf':'application/pdf','.json':'application/json'}[extname(name)];
 files[name]='data:'+mime+';base64,'+(await readFile('web/assets/'+name)).toString('base64');
}
const script=`window.__files=${JSON.stringify(files)};
const fix=src=>typeof src==='string'&&src.includes('assets/')&&__files[src.split('assets/').pop()]||src;
const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype,'src',{...desc,set(x){desc.set.call(this,fix(x))}});
const sa=HTMLImageElement.prototype.setAttribute;
HTMLImageElement.prototype.setAttribute=function(k,v){sa.call(this,k,k==='src'?fix(v):v)};
const nativeFetch=window.fetch.bind(window);
window.fetch=(u,o)=>typeof u==='string'&&u.startsWith('./release.json')?Promise.resolve(Response.json(${await text('web/release.json')})):nativeFetch(fix(u),o);
`;
const js=(await text('web/main.js')).replaceAll('</script','<\\/script');
const css=await text('web/styles.css');
const extra=(await text('web/rc42.js')).replaceAll('</script','<\\/script');
const lab=(await text('web/lab44.js')).replaceAll('</script','<\\/script');
html=html.replace('<link rel="stylesheet" href="./styles.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="./main.js"></script>',()=>'<script>'+script+'</script><script type="module">'+js+'</script>');
html=html.replace('<script type="module" src="./rc42.js"></script>',()=>'<script type="module">'+extra+'</script>');
html=html.replace('<script type="module" src="./lab44.js"></script>',()=>'<script type="module">'+lab+'</script>');
html=html.replace('<title>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval' blob:; img-src data: blob:; connect-src data: blob:; worker-src blob:; font-src data:; base-uri 'none'; form-action 'none'"><title>`);
await writeFile('AERVYX-RC49.html',html);
