import {readFileSync,writeFileSync,copyFileSync,existsSync,mkdirSync,mkdtempSync} from 'node:fs';
import {resolve,join,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(),changes=new Map(),skipped=[];
const check=(ok,message)=>{if(!ok)throw Error(message);};
const read=file=>{const p=resolve(root,file);return changes.get(p)??readFileSync(p,'utf8').replace(/\r\n/g,'\n');};
const put=(file,s)=>changes.set(resolve(root,file),s);
const replace=(s,a,b)=>{check(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected structure: '+a.slice(0,100));return s.replace(a,b);};
const src='src/app/aervyx-localization';
const phrases=new Set(read(src+'/translations.tsv').split('\n').filter(x=>x.trim()).map(line=>line.split('\t')[0]));
const known=s=>phrases.has(s)||phrases.has(s.replace(/AeroNIX|AERONIX/g,'AERVYX'));
const literal=s=>"'"+s.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'";
const expression=s=> '{{ '+literal(s)+' | aervyxT }}';
const direct=new Set(['titles[section]','group.title','item.title','item.description','guide.title','entry.title','option.title','i.title','i.subtitle','notice()','message()','t.label']);
function localizeTemplate(html,file){
 // Only explicitly known interface strings; never modify lesson documents or generated HTML.
 // Static text nodes and plain accessibility/placeholder attributes.
 html=html.replace(/>([^<>\n]*?)</g,(all,text)=>{
  const trimmed=text.trim();
  if(known(trimmed))return '>'+text.replace(trimmed,expression(trimmed))+'<';
  // A few known labels followed by a live count, preserving the original expressions.
  for(const label of ['Усі','Закладки','Обране','Знайдено:']){
   const start=text.indexOf(label);
   if(start>=0&&text.substring(0,start).trim().replace('☆','').trim()===''&&/^\s*(?:\(|\{\{)/.test(text.slice(start+label.length)))
    return '>'+text.slice(0,start)+expression(label)+text.slice(start+label.length)+'<';
  }
  return all;
 });
 html=html.replace(/\s(aria-label|placeholder|title|alt)="([^"{}]+)"/g,(all,attr,value)=>{
  if(!known(value))return all;
  return ' ['+(attr==='aria-label'?'attr.aria-label':attr)+']="'+literal(value)+' | aervyxT"';
 });
 html=html.replace(/\{\{([\s\S]*?)\}\}/g,(all,e)=>{
  if(e.includes('|')||e.includes('{{')||e.includes('}}'))return all;
  const v=e.trim();
  // Existing ternaries for interface state, not arbitrary learning/user content.
  const literals=[...v.matchAll(/'([^'\n]*)'/g)].map(m=>m[1]);
  const isUI=v.includes('?')&&literals.length>0&&literals.some(known);
  if(isUI||direct.has(v))return '{{ ('+v+') | aervyxT }}';
  return all;
 });
 return html;
}
function addImport(file,names,from){
 let ts=read(file);
 if(!ts.includes("from '"+from+"'"))ts="import {"+names.join(',')+"} from '"+from+"';\n"+ts;
 else{
  const rx=new RegExp("import\\s*\\{([^}]+)\\}\\s*from '"+from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"'");
  ts=ts.replace(rx,(all,content)=>"import {"+[...new Set([...content.split(',').map(x=>x.trim()),...names])].join(',')+"} from '"+from+"'");
 }
 put(file,ts);
}
function addStandalone(tsFile,name){
 let s=read(tsFile);
 if(!s.match(new RegExp('imports\\s*:\\s*\\[[^\\]]*\\b'+name+'\\b'))){
  if(/imports\s*:\s*\[/.test(s))s=s.replace(/imports\s*:\s*\[/,m=>m+name+',');
  else{check(/standalone\s*:\s*true\s*,/.test(s),'Missing standalone imports in '+tsFile);s=s.replace(/standalone\s*:\s*true\s*,/,m=>m+' imports:['+name+'],');}
 }
 put(tsFile,s);
}
function integratePair(htmlFile,tsFile,from,required=false){
 if(!existsSync(resolve(root,htmlFile))||!existsSync(resolve(root,tsFile))){
  if(required)throw Error('Missing '+htmlFile+'. Install previous stages.');
  skipped.push(htmlFile);return;
 }
 let h=read(htmlFile);
 if(h.includes('<!-- aervyx-locale-v1 -->'))return;
 const updated=localizeTemplate(h,htmlFile);
 if(updated===h)return;
 put(htmlFile,'<!-- aervyx-locale-v1 -->\n'+updated);
 addImport(tsFile,['AervyxTranslatePipe'],from);
 addStandalone(tsFile,'AervyxTranslatePipe');
}
try{
 check(existsSync(resolve(root,'angular.json'))&&existsSync(resolve(root,src+'/preferences.service.ts')),'Extract the archive and run in the project root.');
 // Main frame: explicit language selector and accessible, reactive theme labels.
 const rootHtml='src/app/app.component.html',rootTs='src/app/app.component.ts';
 let h=read(rootHtml);
 if(!h.includes('<app-aervyx-language-picker')){
  h=replace(h,'</header>','</header>\n<app-aervyx-language-picker></app-aervyx-language-picker>');
  h=h.replace(/\[attr\.aria-label\]="theme\(\) === 'dark' \? 'Світла тема' : 'Темна тема'"/,'[attr.aria-label]="(theme() === \'dark\' ? \'Світла тема\' : \'Темна тема\') | aervyxT"');
  put(rootHtml,h);
  addImport(rootTs,['AervyxLanguagePickerComponent'],'./aervyx-localization/language-picker.component');
  addStandalone(rootTs,'AervyxLanguagePickerComponent');
 }
 integratePair(rootHtml,rootTs,'./aervyx-localization/preferences.service',true);
 const pairs=[
 ['academy-content/academy-content.component',true],['aeronix-account/aeronix-account.component',true],
 ['aervyx-profile/profile-panel.component',true],['aervyx-search/search.component',true],['aervyx-security/security.component',true],
 ['aervyx-learning/learning-stats.component',false],['aervyx-admin/admin-console.component',false],
 ['aervyx-admin/draft-editor.component',false],['aeronix-hub/aeronix-hub.component',false],
 ['aeronix-hub/aeronix-atlas-card.component',false],['component-catalog/component-catalog.component',false],
 ['connection-guide/connection-guide.component',false],['getting-started/getting-started.component',false],
 ['flight-awareness/flight-awareness.component',false],['aeronix-support/aeronix-support.component',false]
 ];
 for(const [name,required] of pairs){
  const stem='src/app/'+name;
  // Optional older non-standalone/custom components: leave unchanged instead of guessing.
  if(!required&&existsSync(resolve(root,stem+'.ts'))&&!/imports\s*:\s*\[|standalone\s*:\s*true\s*,/.test(read(stem+'.ts'))){skipped.push(stem+'.ts');continue;}
  integratePair(stem+'.html',stem+'.ts','../aervyx-localization/preferences.service',required);
 }
 // Search labels + translated page names, but Ukrainian titles remain searchable.
 const searchTs='src/app/aervyx-search/search.component.ts';
 if(!read(searchTs).includes('private readonly uiPrefs=')){
  addImport(searchTs,['AervyxPreferences'],'../aervyx-localization/preferences.service');
  let s=read(searchTs);
  s=replace(s,' private readonly route=inject(ActivatedRoute);',' private readonly uiPrefs=inject(AervyxPreferences);\n private readonly route=inject(ActivatedRoute);');
  s=replace(s," readonly matches=computed(()=>searchItems(this.view()==='saved'?this.items().filter(i=>this.favorites().has(i.id)):this.items(),this.query(),this.kind()));",
   " readonly matches=computed(()=>{const all=this.view()==='saved'?this.items().filter(i=>this.favorites().has(i.id)):this.items();const indexed=all.map(i=>i.kind==='page'?{...i,title:this.uiPrefs.t(i.title),subtitle:i.title+' '+this.uiPrefs.t(i.subtitle)}:i);const match=searchItems(indexed,this.query(),this.kind());const map=new Map(all.map(i=>[i.id,i]));return match.map(i=>map.get(i.id)!);});");
  put(searchTs,s);
 }
 // Translate menu group headings and search against displayed menu titles, without modifying underlying data.
 const hubTs='src/app/aeronix-hub/aeronix-hub.component.ts';
 if(existsSync(resolve(root,hubTs))&&!read(hubTs).includes('private readonly uiPrefs=')){
  let s=read(hubTs);
  const old="(x.title+' '+x.description).toLocaleLowerCase('uk').includes(q)";
  if(s.includes(old)&&s.includes("readonly groups = computed(")){
   addImport(hubTs,['AervyxPreferences'],'../aervyx-localization/preferences.service');
   s=read(hubTs).replace("  readonly groups = computed(","  private readonly uiPrefs=inject(AervyxPreferences);\n  readonly groups = computed(").replace(old,"(x.title+' '+x.description+' '+this.uiPrefs.t(x.title)+' '+this.uiPrefs.t(x.description)).toLocaleLowerCase('uk').includes(q)");
   put(hubTs,s);
  }
 }
 // Settings route and search entry.
 const routes='src/app/app.routes.ts';
 let r=read(routes);
 if(!r.includes("path: 'settings'"))put(routes,replace(r,"    path: '**',","    path: 'settings',\n    title: 'AERVYX | Settings',\n    loadComponent: () => import('./aervyx-localization/settings.component').then(m=>m.AervyxSettingsComponent),\n  },\n  {\n    path: '**',"));
 const list='src/data/academy/aervyx-search-pages.json';
 const pages=JSON.parse(read(list));check(Array.isArray(pages),'Invalid search index');
 if(!pages.some(p=>p.path==='/settings')){pages.push({path:'/settings',title:'Налаштування'});put(list,JSON.stringify(pages,null,2)+'\n');}
 const styles='src/styles.scss';let css=read(styles);
 if(!css.includes('aervyx-localization/preferences.scss'))put(styles,css+'\n/* aervyx-localization/preferences.scss */\n'+read(src+'/preferences.scss')+'\n');
 // Backups before any modification; no change to data lessons or account DB.
 const real=[...changes].filter(([p,s])=>s!==readFileSync(p,'utf8').replace(/\r\n/g,'\n'));
 if(!real.length){console.log('Already installed.');process.exit(0);}
 const saved=mkdtempSync(join(tmpdir(),'aervyx-language-backup-'));
 for(const [p] of real){const dest=join(saved,relative(root,p));mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);}
 try{for(const [p,s] of real)writeFileSync(p,s,'utf8');}catch(e){for(const [p] of real)copyFileSync(join(saved,relative(root,p)),p);throw e;}
 console.log('Integrated '+real.length+' files. Backup: '+saved);
 if(skipped.length)console.log('Optional templates not found/unchanged: '+skipped.join(', '));
 console.log('Run node tools/verify-aervyx-language.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('Send the error if your project differs.');process.exitCode=1;}
