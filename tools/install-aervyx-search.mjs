import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {join,resolve,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(),changes=[];
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
function replace(s,a,b){assert(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected project structure: '+a.slice(0,100));return s.replace(a,b);}
function edit(file,marker,fn){
 const p=resolve(root,file);assert(existsSync(p),'Missing '+file+'. Install previous updates.');
 const old=readFileSync(p,'utf8');if(old.includes(marker)){console.log('Already integrated: '+file);return;}
 const next=fn(old);assert(next.includes(marker)&&next!==old,'Could not integrate '+file);changes.push({p,next});
}
try{
 assert(existsSync(join(root,'angular.json'))&&existsSync(join(root,'server/aervyx-library.mjs')),'Extract the whole archive and run from project root.');
 edit('server/aeronix-server.mjs','import {initLibrarySchema,createLibraryApi}',s=>{
  s="import {initLibrarySchema,createLibraryApi} from './aervyx-library.mjs';\n"+s;
  s=replace(s,' initAdminSchema(db);',' initAdminSchema(db);\n initLibrarySchema(db);');
  s=replace(s,' const handleAdmin=createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin});',' const handleLibrary=createLibraryApi({db,staticRoot,reply,json,check,rate,requireUser});\n const handleAdmin=createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin});');
  return replace(s,'  if(await handleAdmin(req,res,path))return;','  if(await handleLibrary(req,res,path))return;\n  if(await handleAdmin(req,res,path))return;');
 });
 edit('src/app/app.routes.ts',"path: 'search'",s=>replace(s,"    path: '**',","    path: 'search',\n    title: 'Пошук та бібліотека | AERVYX',\n    loadComponent: () => import('./aervyx-search/search.component').then(m => m.AervyxSearchComponent),\n  },\n  {\n    path: '**',"));
 edit('src/app/app.component.html','class="aervyx-global-search"',s=>replace(s,'  <button type="button" class="theme-toggle"',`  <a routerLink="/search" routerLinkActive="active" class="aervyx-global-search" aria-label="Пошук та бібліотека">
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>Пошук</span>
  </a>
  <button type="button" class="theme-toggle"`));
 edit('src/app/app.component.scss','.aervyx-global-search',s=>s+`
.aervyx-global-search {display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:8px 12px; border-radius:10px; border:1px solid var(--aer-line); color:var(--aer-text); background:var(--aer-panel); text-decoration:none; flex-shrink:0; margin-left:auto; font-size:14px}
.aervyx-global-search.active,.aervyx-global-search:hover {color:var(--aer-accent);border-color:var(--aer-accent-line)}
@media(max-width:550px){.aervyx-global-search{width:44px;padding:8px}.aervyx-global-search span{display:none}.topbar{gap:8px}.theme-toggle .theme-label{display:none}.theme-toggle{padding:8px;min-width:44px}}
`);
 edit('src/app/aervyx-profile/profile-panel.component.html','[queryParams]="{view:\'saved\'}"',s=>replace(s,'    <h2>Моя бібліотека</h2>','    <h2>Моя бібліотека</h2>\n    <p><a routerLink="/search" [queryParams]="{view:\'saved\'}">Відкрити всі обрані сторінки й уроки →</a></p>'));
 if(!changes.length){console.log('Already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-search-backup-'));
 for(const {p} of changes){const dest=join(backup,relative(root,p));mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);}
 try{for(const {p,next} of changes)writeFileSync(p,next,'utf8');}
 catch(e){for(const {p} of changes)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Integrated '+changes.length+' files. Backup: '+backup);
 console.log('Run node tools/verify-aervyx-search.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('If project structure differs, send the error.');process.exitCode=1;}
