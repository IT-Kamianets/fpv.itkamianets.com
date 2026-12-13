// Integrates new profile/lesson widgets into the known previous AERVYX project.
import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync,copyFileSync} from 'node:fs';
import {resolve,join,dirname,relative} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(), changes=[];
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
function edit(file,marker,transform){
 const p=resolve(root,file);assert(existsSync(p),'Missing '+file+'. Install the earlier account update first.');
 const old=readFileSync(p,'utf8');
 if(old.includes(marker)){console.log('Already integrated: '+file);return;}
 const next=transform(old);
 assert(next!==old&&next.includes(marker),'Could not integrate '+file);
 changes.push({p,next});
}
function replace(s,from,to){
 assert(s.indexOf(from)>=0&&s.indexOf(from)===s.lastIndexOf(from),'Unexpected project structure: '+from.slice(0,85));
 return s.replace(from,to);
}
try{
 assert(existsSync(join(root,'angular.json')),'Run from the project root.');
 assert(existsSync(join(root,'server/aervyx-profile.mjs')),'Extract the whole archive first.');
 edit('server/aeronix-server.mjs','import {initProfileSchema,createProfileApi}',s=>{
  s="import {initProfileSchema,createProfileApi} from './aervyx-profile.mjs';\n"+s;
  s=replace(s,' return db;',' initProfileSchema(db);\n return db;');
  s=replace(s,' async function handleApi(req,res,path){',' const handleProfile=createProfileApi({db,staticRoot,reply,json,check,rate,requireUser});\n async function handleApi(req,res,path){');
  s=replace(s,"  const ip=req.socket.remoteAddress||'local';","  if(await handleProfile(req,res,path))return;\n  const ip=req.socket.remoteAddress||'local';");
  return s;
 });
 edit('src/app/aeronix-account/aeronix-account.component.ts','import {AervyxProfilePanelComponent}',s=>{
  s="import {AervyxProfilePanelComponent} from '../aervyx-profile/profile-panel.component';\n"+s;
  s=replace(s,'imports:[RouterLink]','imports:[RouterLink,AervyxProfilePanelComponent]');
  s=replace(s,' private async loadAccount(){',' profileNameChanged(displayName:string){\n  this.user.update(u=>u?{...u,displayName}:null);\n  this.dashboard.update(d=>d?{...d,user:{...d.user,displayName}}:null);\n }\n private async loadAccount(){');
  return s;
 });
 edit('src/app/aeronix-account/aeronix-account.component.html','<app-aervyx-profile-panel',s=>
  replace(s,'    <article class="panel"><h2>Досягнення','    <app-aervyx-profile-panel (displayNameChange)="profileNameChanged($event)"></app-aervyx-profile-panel>\n    <article class="panel"><h2>Досягнення'));
 edit('src/app/academy-content/academy-content.component.ts','import { AervyxLessonProgressComponent }',s=>{
  s="import { AervyxLessonProgressComponent } from '../aervyx-profile/lesson-progress.component';\nimport { ActivatedRoute } from '@angular/router';\n"+s;
  s=replace(s,'imports: [CommonModule, AcademyPhotoGalleryComponent]','imports: [CommonModule, AcademyPhotoGalleryComponent, AervyxLessonProgressComponent]');
  s=replace(s,'  private readonly content = inject(AcademyContentService);','  private readonly content = inject(AcademyContentService);\n  private readonly profileRoute = inject(ActivatedRoute);');
  s=replace(s,'      if (index.length) await this.loadCourse(index[0].id);',`      if (index.length) {
        const params = this.profileRoute.snapshot.queryParamMap;
        const wanted = params.get('course');
        const courseId = index.find(item => item.id === wanted)?.id ?? index[0].id;
        await this.loadCourse(courseId);
        const lessonId = params.get('lesson');
        const i = this.course()?.lessons.findIndex(l => l.id === lessonId) ?? -1;
        if (i >= 0) this.selectLesson(i);
      }`);
  return s;
 });
 edit('src/app/academy-content/academy-content.component.html','<app-aervyx-lesson-progress',s=>
  replace(s,'            <app-academy-photo-gallery [photos]="lessonPhotos()"></app-academy-photo-gallery>','            <app-aervyx-lesson-progress [courseId]="c.id" [lessonId]="l.id"></app-aervyx-lesson-progress>\n            <app-academy-photo-gallery [photos]="lessonPhotos()"></app-academy-photo-gallery>'));
 if(!changes.length){console.log('AERVYX profile update already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-profile-backup-'));
 for(const {p} of changes){const dest=join(backup,relative(root,p));mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);}
 try{for(const {p,next} of changes)writeFileSync(p,next,'utf8');}
 catch(e){for(const {p} of changes)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Integrated '+changes.length+' existing files. Backup: '+backup);
 console.log('Run node tools/verify-aervyx-profile.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('If project structure differs, send the error; do not replace your existing source files.');process.exitCode=1;}
