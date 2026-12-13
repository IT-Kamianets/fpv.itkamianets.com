import {Component,afterNextRender,computed,signal,inject,DestroyRef} from '@angular/core';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {AervyxPreferences,AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {profileApi,ApiError,LessonState,LessonRecord} from '../aervyx-profile/profile-api';
import {Note,NoteSummary,Listing,Draft,linkedKey,asDraft,sameDraft,draftPayload,noteText} from './notes-model';
type User={id:string;displayName:string};
type FolderFilter='all'|'none'|string;
@Component({
 selector:'app-aervyx-notes',standalone:true,imports:[RouterLink,AervyxTranslatePipe],
 templateUrl:'./notes.component.html',styleUrl:'./notes.component.scss'
})
export class AervyxNotesComponent{
 readonly prefs=inject(AervyxPreferences);
 private readonly route=inject(ActivatedRoute);
 private readonly destroy=inject(DestroyRef);
 readonly phase=signal<'loading'|'guest'|'ready'|'offline'>('loading');
 readonly listing=signal<Listing|null>(null);
 readonly catalog=signal<LessonRecord[]>([]);
 readonly selected=signal<Note|null>(null);
 readonly draft=signal<Draft|null>(null);
 readonly query=signal('');
 readonly filter=signal<FolderFilter>('all');
 readonly folderName=signal('');
 readonly preferredLesson=signal('');
 readonly busy=signal(false);
 readonly saving=signal(false);
 readonly searching=signal(false);
 readonly conflict=signal(false);
 readonly problem=signal('');
 readonly notice=signal('');
 readonly dirty=computed(()=>this.draft()!==null&&!sameDraft(this.draft(),this.selected()?asDraft(this.selected()!):null));
 readonly visible=computed(()=>{const f=this.filter();return (this.listing()?.notes??[]).filter(n=>f==='all'||(f==='none'?n.folderId===null:n.folderId===f));});
 readonly preferredTitle=computed(()=>this.catalog().find(l=>linkedKey(l.courseId,l.lessonId)===this.preferredLesson())?.title??'');
 readonly selectedFolder=computed(()=>this.listing()?.folders.find(f=>f.id===this.filter())??null);
 readonly linkMissing=computed(()=>{const key=this.draft()?.lessonKey;return !!key&&!this.catalog().some(l=>linkedKey(l.courseId,l.lessonId)===key);});
 private saveTimer:ReturnType<typeof setTimeout>|undefined;
 private queryTimer:ReturnType<typeof setTimeout>|undefined;
 private listVersion=0;
 private stopped=false;
 private readonly unload=(e:BeforeUnloadEvent)=>{if(this.dirty()||this.saving()){e.preventDefault();e.returnValue='';}};
 constructor(){
  this.destroy.onDestroy(()=>{this.stopped=true;clearTimeout(this.saveTimer);clearTimeout(this.queryTimer);if(typeof window!=='undefined')window.removeEventListener('beforeunload',this.unload);});
  afterNextRender(()=>{this.prefs.init();window.addEventListener('beforeunload',this.unload);void this.load();});
 }
 canLeave():boolean{
  return !(this.dirty()||this.saving())||typeof window==='undefined'||window.confirm(this.prefs.t('Є незбережені зміни. Вийти без збереження?'));
 }
 async load(){
  this.phase.set('loading');this.problem.set('');
  try{
   const {user}=await profileApi<{user:User|null}>('/me');
   if(!user){this.phase.set('guest');return;}
   const [listing,catalog]=await Promise.all([profileApi<Listing>('/notes'),profileApi<LessonState>('/lesson-progress')]);
   const check=await profileApi<{user:User|null}>('/me');
   if(this.stopped)return;
   if(check.user?.id!==user.id){this.phase.set('guest');return;}
   this.listing.set(listing);this.catalog.set(catalog.lessons);
   const qp=this.route.snapshot.queryParamMap;
   const key=linkedKey(qp.get('course'),qp.get('lesson'));
   if(catalog.lessons.some(l=>linkedKey(l.courseId,l.lessonId)===key))this.preferredLesson.set(key);
   this.phase.set('ready');
  }catch(e){if(!this.stopped){this.phase.set(e instanceof ApiError&&e.status===401?'guest':'offline');}}
 }
 private report(e:unknown){
  this.problem.set(e instanceof Error?e.message:'Не вдалося виконати дію.');
 }
 private async refreshList(){
  const n=++this.listVersion;this.searching.set(true);
  try{
   const list=await profileApi<Listing>('/notes?q='+encodeURIComponent(this.query()));
   if(this.stopped||n!==this.listVersion)return;
   this.listing.set(list);
   if(this.filter()!=='all'&&this.filter()!=='none'&&!list.folders.some(f=>f.id===this.filter()))this.filter.set('all');
  }catch(e){if(!this.stopped&&n===this.listVersion)this.report(e);}
  finally{if(!this.stopped&&n===this.listVersion)this.searching.set(false);}
 }
 setQuery(v:string){
  this.query.set(v.slice(0,120));clearTimeout(this.queryTimer);
  ++this.listVersion;this.searching.set(true);
  this.queryTimer=setTimeout(()=>void this.refreshList(),350);
 }
 private select(n:Note){
  clearTimeout(this.saveTimer);this.selected.set(n);this.draft.set(asDraft(n));this.conflict.set(false);
 }
 private allowedToSwitch():boolean{
  if(this.busy()||this.saving())return false;
  if(this.dirty()&&!window.confirm(this.prefs.t('Є незбережені зміни. Відкрити іншу нотатку?')))return false;
  clearTimeout(this.saveTimer);return true;
 }
 private async run(fn:()=>Promise<void>){
  if(this.busy()||this.saving())return;
  this.busy.set(true);this.problem.set('');this.notice.set('');
  try{await fn();}catch(e){if(!this.stopped)this.report(e);}
  finally{if(!this.stopped){this.busy.set(false);if(this.dirty()&&!this.conflict())this.scheduleSave();}}
 }
 open(n:NoteSummary){
  if(n.id===this.selected()?.id||!this.allowedToSwitch())return;
  void this.run(async()=>{const result=await profileApi<Note>('/notes/item?id='+encodeURIComponent(n.id));if(!this.stopped)this.select(result);});
 }
 create(){
  if(!this.allowedToSwitch())return;
  const d:Draft={title:this.prefs.t('Без назви'),body:'',folderId:this.selectedFolder()?.id??null,lessonKey:this.preferredLesson()};
  void this.run(async()=>{const n=await profileApi<Note>('/notes/create',draftPayload(d));if(this.stopped)return;this.select(n);this.notice.set('Нотатку створено.');await this.refreshList();});
 }
 update<K extends keyof Draft>(key:K,value:Draft[K]){
  if(this.busy()||!this.draft())return;
  this.draft.update(d=>d?{...d,[key]:value}:d);
  this.notice.set('');
  if(!this.conflict())this.scheduleSave();
 }
 private scheduleSave(){
  clearTimeout(this.saveTimer);
  if(this.dirty()&&!this.conflict()&&!this.stopped)this.saveTimer=setTimeout(()=>void this.save(),1200);
 }
 async save(){
  clearTimeout(this.saveTimer);
  const n=this.selected(),d=this.draft();
  if(!n||!d||!this.dirty()||this.saving()||this.busy()||this.conflict()||this.stopped)return;
  if(!d.title.trim()){this.problem.set('Вкажи назву нотатки.');return;}
  this.saving.set(true);this.problem.set('');this.notice.set('');
  let ok=false;
  try{
   const saved=await profileApi<Note>('/notes/save',{id:n.id,version:n.version,...draftPayload(d)});
   if(this.stopped)return;
   this.selected.set(saved);
   if(sameDraft(this.draft(),d))this.draft.set(asDraft(saved));
   ok=true;void this.refreshList();
  }catch(e){if(!this.stopped){if(e instanceof ApiError&&(e.status===409||e.status===404))this.conflict.set(true);this.report(e);}}
  finally{if(!this.stopped){this.saving.set(false);if(ok&&this.dirty())this.scheduleSave();}}
 }
 reload(){
  const n=this.selected();if(!n||!this.allowedToSwitch())return;
  void this.run(async()=>{const current=await profileApi<Note>('/notes/item?id='+encodeURIComponent(n.id));if(!this.stopped)this.select(current);await this.refreshList();});
 }
 copyDraft(){
  const d=this.draft();if(!d||!d.title.trim()||this.busy()||this.saving())return;
  clearTimeout(this.saveTimer);
  let copy={...d,folderId:this.listing()?.folders.some(f=>f.id===d.folderId)?d.folderId:null};
  if(this.linkMissing())copy={...copy,lessonKey:''};
  void this.run(async()=>{const n=await profileApi<Note>('/notes/create',draftPayload(copy));if(this.stopped)return;this.select(n);this.notice.set('Чернетку збережено окремою копією.');await this.refreshList();});
 }
 remove(){
  const n=this.selected();if(!n||this.dirty()||this.saving()||this.busy()||!window.confirm(this.prefs.t('Видалити цю нотатку назавжди?')))return;
  void this.run(async()=>{await profileApi('/notes/delete',{id:n.id,version:n.version});if(this.stopped)return;this.selected.set(null);this.draft.set(null);this.conflict.set(false);this.notice.set('Нотатку видалено.');await this.refreshList();});
 }
 folderAction(kind:'create'|'rename'|'delete'){
  if(this.dirty()||this.saving()||this.busy())return;
  const f=this.selectedFolder(),name=this.folderName().trim();
  if(kind!=='create'&&!f)return;
  if(kind!=='delete'&&!name)return;
  if(kind==='delete'&&!window.confirm(this.prefs.t('Видалити папку? Нотатки залишаться без папки.')))return;
  void this.run(async()=>{
   const result=await profileApi<Listing>('/notes/folder-'+kind,kind==='create'?{name}:kind==='rename'?{id:f!.id,name}:{id:f!.id});
   if(this.stopped)return;
   this.listing.set(result);this.folderName.set('');
   if(kind==='delete'){
    this.filter.set('all');
    const n=this.selected();
    if(n?.folderId===f!.id)this.select(await profileApi<Note>('/notes/item?id='+encodeURIComponent(n.id)));
   }
   this.notice.set('Папки оновлено.');await this.refreshList();
  });
 }
 nameOf(id:string|null){return this.listing()?.folders.find(f=>f.id===id)?.name??this.prefs.t('Без папки');}
 date(at:number){return new Intl.DateTimeFormat(this.prefs.language(),{dateStyle:'short',timeStyle:'short'}).format(at);}
 lessonKey(l:LessonRecord){return linkedKey(l.courseId,l.lessonId);}
 private download(name:string,body:string,type:string){
  const object=URL.createObjectURL(new Blob([body],{type})),link=document.createElement('a');
  link.href=object;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(object),1000);
 }
 exportNote(){
  const d=this.draft();if(!d)return;
  this.download('AERVYX-note-'+(this.selected()?.id??'draft')+'.txt',noteText(d),'text/plain;charset=utf-8');
 }
 exportAll(){
  void this.run(async()=>{const data=await profileApi<unknown>('/notes/export');if(this.stopped)return;this.download('AERVYX-notes-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data,null,2),'application/json;charset=utf-8');});
 }
}
