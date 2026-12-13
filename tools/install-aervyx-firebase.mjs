import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync} from 'node:fs';
import {join,dirname,relative,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {MODULES,QUESTIONS} from '../server/education.mjs';
const root=process.cwd(),changes=new Map(),check=(x,m)=>{if(!x)throw Error(m);};
const read=f=>{const p=resolve(root,f);check(existsSync(p),'Missing '+f);return changes.get(p)??readFileSync(p,'utf8').replace(/\r\n/g,'\n');};
const set=(f,s)=>changes.set(resolve(root,f),s);
const replace=(s,a,b)=>{check(s.includes(a)&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected structure: '+a.slice(0,85));return s.replace(a,b);};
const edit=(f,marker,fn)=>{const s=read(f);if(!s.includes(marker))set(f,fn(s));};
try{
 read('angular.json');read('src/app/aervyx-final/study.component.ts');read('firebase.json');read('firestore.rules');
 const core='src/app/aervyx-profile/profile-api.ts';
 edit(core,"import {backendConfig}",s=>{
  s="import {backendConfig} from '../aervyx-firebase/backend-mode';\n"+s;
  return replace(s,'  const response=await fetch',`  const config=await backendConfig();
  if(config.mode==='firebase'){
    try{const {firebaseApi}=await import('../aervyx-firebase/firebase-api');return await firebaseApi(path,body) as T;}catch(e){const error=e as {status?:number;code?:string;message?:string};const status=error.status??(error.code==='permission-denied'?403:error.code==='unauthenticated'?401:503);throw new ApiError(status,error.status?error.message??'Помилка Firebase.':'Не вдалося виконати дію у Firebase. Перевірте з’єднання, дані входу та правила доступу.');}
  }
  const response=await fetch`);
 });
 const account='src/app/aeronix-account/aeronix-account.component.ts';
 edit(account,"import {backendConfig}",s=>{
  s="import {backendConfig} from '../aervyx-firebase/backend-mode';\nimport {profileApi} from '../aervyx-profile/profile-api';\n"+s;
  s=replace(s," readonly user=signal<User|null>(null);"," readonly user=signal<User|null>(null);\n readonly cloud=signal(false);");
  const start=s.indexOf(' private async api<T>('),end=s.indexOf(' async refresh()',start);check(start>=0&&end>start,'Account API not found');
  s=s.slice(0,start)+" private api<T>(path:string,body?:unknown):Promise<T>{return profileApi<T>(path,body);}\n"+s.slice(end);
  s=replace(s,"   const info=await this.api<{user:User|null}>('/me');","   this.cloud.set((await backendConfig()).mode==='firebase');\n   const info=await this.api<{user:User|null}>('/me');");
  s=replace(s,"if(this.section==='admin'&&d.user.role==='admin')","if(this.section==='admin'&&d.user.role==='admin'&&!this.cloud())");
  return s.replace('Немає зʼєднання з локальним сервером AERVYX.','Немає зʼєднання з сервером AERVYX.');
 });
 edit('src/app/aeronix-account/aeronix-account.component.html','[routerLink]="cloud()?\'/settings\':\'/security\'"',s=>{
  s=s.replaceAll('routerLink="/security"','[routerLink]="cloud()?\'/settings\':\'/security\'"');
  // password reset link is a second occurrence on some builds; replace the remaining occurrence.
  return s;
 });
 // Apply the rest in a separate pass with exact markers.
 const ap='src/app/aeronix-account/aeronix-account.component.html';
 let html=read(ap);
 if(!html.includes('aervyx-cloud-account-v1')){
  html='<!-- aervyx-cloud-account-v1 -->\n'+html;
  html=html.replace('routerLink="/security"','[routerLink]="cloud()?\'/settings\':\'/security\'"');
  html=html.replace('Профілі, прогрес і публікації працюють на локальному сервері AERVYX. Сам GitHub Pages не зберігає акаунти.','Сервер акаунтів недоступний. Відкриті матеріали залишаються доступними.');
  html=html.replace('Профіль зберігається в локальній базі. Email не показується іншим користувачам.','Email не показується іншим користувачам.');
  html=html.replace('<app-aervyx-draft-editor (submitted)="onDraftSubmitted()"></app-aervyx-draft-editor>',"@if(!cloud()){<app-aervyx-draft-editor (submitted)=\"onDraftSubmitted()\"></app-aervyx-draft-editor>}@else{<p>Попередні матеріали збережено в особистому архіві. Нова публікація статей ще не перенесена.</p>}");
  html=html.replace("@if(section==='admin'){","@if(section==='admin' && cloud()){<article class=\"panel\"><h2>Firebase</h2><p>Модерація відгуків доступна в окремому розділі. Керування акаунтами — в Firebase Console.</p><a routerLink=\"/feedback\">Відгуки про сайт →</a></article>}@else if(section==='admin'){");
  html=html.replace('Профіль зберігається в локальній базі.','Профіль зберігається на сервері.');
  set(ap,html);
 }
 edit('src/app/app.routes.ts','AervyxSettingsCenterComponent',s=>replace(s,"import('./aervyx-localization/settings.component').then(m=>m.AervyxSettingsComponent)","import('./aervyx-firebase/settings-center.component').then(m=>m.AervyxSettingsCenterComponent)"));
 edit('src/app/app.routes.ts',"import {backendConfig}",s=>{
  s="import {backendConfig} from './aervyx-firebase/backend-mode';\nimport {inject} from '@angular/core';\nimport {Router} from '@angular/router';\n"+s;
  return replace(s,"    path: 'security',","    path: 'security',\n    canActivate: [() => { const router=inject(Router); return backendConfig().then(c=>c.mode==='firebase'?router.createUrlTree(['/settings']):true).catch(()=>true); }],");
 });

 edit('src/app/app.component.ts','AervyxThemeService',s=>{
  s="import {AervyxThemeService} from './aervyx-firebase/theme.service';\nimport {AervyxPreferences} from './aervyx-localization/preferences.service';\n"+s;
  s=s.replace(/import \{AervyxLanguagePickerComponent\}[^;]+;\n/,'').replace('AervyxLanguagePickerComponent,','');
  s=replace(s,'Component, signal, afterNextRender','Component, inject, afterNextRender');
  s=replace(s,"readonly theme = signal<'dark' | 'light'>('dark');","private readonly look=inject(AervyxThemeService);\n  private readonly prefs=inject(AervyxPreferences);\n  readonly theme=this.look.theme;");
  const start=s.indexOf('      try {'),end=s.indexOf('      const href',start);check(start>=0&&end>start,'Theme initialization not found');
  s=s.slice(0,start)+'      this.prefs.init(); this.look.init();\n'+s.slice(end);
  const toggle=s.indexOf('  toggleTheme(): void');check(toggle>=0,'Theme toggle not found');
  return s.slice(0,toggle)+'}\n';
 });
 edit('src/app/app.component.html','aervyx-settings-button',s=>{
  const start=s.indexOf('  <button type="button" class="theme-toggle"'),end=s.indexOf('</button>',start);check(start>=0&&end>start,'Theme button not found');
  return (s.slice(0,start)+'  <a routerLink="/settings" routerLinkActive="active" class="theme-toggle aervyx-settings-button" [attr.aria-label]="\'Параметри\'|aervyxT"><span aria-hidden="true">⚙</span><span class="theme-label">{{\'Параметри\'|aervyxT}}</span></a>'+s.slice(end+9)).replace('<app-aervyx-language-picker></app-aervyx-language-picker>','');
 });
 edit('src/app/app.component.scss','.aervyx-settings-button',s=>s+'\n.aervyx-settings-button{text-decoration:none;display:inline-flex;align-items:center;min-height:44px}\n');
 // Keep reminder controls only in settings, with a link from the planner.
 edit('src/app/aervyx-final/study.component.html','routerLink="/settings"',s=>{
  const start=s.indexOf('<label class="check"><input type="checkbox" [disabled]="busy()" [ngModel]="!!reminder().tasks"'),end=s.indexOf('<small>',start);
  check(start>=0&&end>start,'Planner options not found');return s.slice(0,start)+'<p><a routerLink="/settings">{{\'Параметри\'|aervyxT}} →</a></p>'+s.slice(end);
 });
 const loc='src/app/aervyx-localization/translations.tsv',rows=read(loc).split('\n').filter(x=>x.trim()).map(l=>l.split('\t')),dict=Object.create(null);
 for(const r of rows){check(r.length===6&&!Object.hasOwn(dict,r[0]),'Bad translation row');dict[r[0]]=r.slice(1);}
 const extra=read('src/app/aervyx-firebase/cloud-translations.tsv').split('\n').filter(x=>x.trim()).map(l=>l.split('\t'));
 for(const r of extra){check(r.length===6,'Bad extra translation');if(!Object.hasOwn(dict,r[0])){dict[r[0]]=r.slice(1);rows.push(r);}}
 set(loc,rows.map(r=>r.join('\t')).join('\n')+'\n');set('src/app/aervyx-localization/translations.generated.ts','// Generated from translations.tsv; edit TSV and regenerate.\nexport const TRANSLATIONS: Readonly<Record<string, readonly string[]>> = '+JSON.stringify(dict,null,1)+';\n');
 // Export only the existing general-theory quiz data, no private data.
 set('src/assets/aervyx-cloud-education.json',JSON.stringify({modules:MODULES,questions:QUESTIONS},null,2)+'\n');
 const real=[...changes].filter(([p,n])=>!existsSync(p)||readFileSync(p,'utf8').replace(/\r\n/g,'\n')!==n),backup=mkdtempSync(join(tmpdir(),'aervyx-firebase-backup-'));
 for(const [p] of real){if(existsSync(p)){const dest=join(backup,relative(root,p));mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);}}
 for(const [p,s] of real)writeFileSync(p,s);
 console.log('Integrated '+real.length+' files. Backup: '+backup);
 console.log('Next npm install firebase; npm run build. Firebase stays OFF until configured and verified.');
}catch(e){console.error(e.message);process.exitCode=1;}
