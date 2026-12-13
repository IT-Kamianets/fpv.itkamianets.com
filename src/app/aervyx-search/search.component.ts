import {AervyxTranslatePipe,AervyxPreferences} from '../aervyx-localization/preferences.service';
import {Component,afterNextRender,computed,inject,signal} from '@angular/core';
import {ActivatedRoute,Router,RouterLink} from '@angular/router';
import {profileApi,ApiError,LessonState} from '../aervyx-profile/profile-api';
import {searchItems,SearchItem} from './search-index';
type PageState={available:boolean;items:{path:string;savedAt:number}[]};
type CourseEntry={id:string;title:string};
const idOk=(s:unknown):s is string=>typeof s==='string'&&/^[a-z0-9-]{1,80}$/.test(s);
@Component({
 selector:'app-aervyx-search',standalone:true,imports:[AervyxTranslatePipe,RouterLink],
 templateUrl:'./search.component.html',styleUrl:'./search.component.scss'
})
export class AervyxSearchComponent{
 private readonly uiPrefs=inject(AervyxPreferences);
 private readonly route=inject(ActivatedRoute);
 private readonly router=inject(Router);
 readonly query=signal((this.route.snapshot.queryParamMap.get('q')||'').slice(0,120));
 readonly view=signal<'search'|'saved'>(this.route.snapshot.queryParamMap.get('view')==='saved'?'saved':'search');
 readonly kind=signal<'all'|'page'|'lesson'>('all');
 readonly items=signal<SearchItem[]>([]);
 readonly limit=signal(30);
 readonly loading=signal(true);
 readonly loadingSaved=signal(true);
 readonly indexError=signal('');
 readonly saveError=signal('');
 readonly notice=signal('');
 readonly busy=signal(false);
 readonly accountState=signal<'guest'|'online'|'offline'>('offline');
 readonly pages=signal<PageState|null>(null);
 readonly lessons=signal<LessonState|null>(null);
 readonly favorites=computed(()=>{
  const pagePaths=new Set(this.pages()?.items.map(i=>i.path)??[]);
  const lessonIds=new Set(this.lessons()?.lessons.filter(l=>l.bookmarked).map(l=>l.courseId+':'+l.lessonId)??[]);
  const result=new Set<string>();
  for(const i of this.items())if(i.kind==='page'?pagePaths.has(i.path):lessonIds.has(i.courseId+':'+i.lessonId))result.add(i.id);
  return result;
 });
 readonly matches=computed(()=>{const all=this.view()==='saved'?this.items().filter(i=>this.favorites().has(i.id)):this.items();const indexed=all.map(i=>i.kind==='page'?{...i,title:this.uiPrefs.t(i.title),subtitle:i.title+' '+this.uiPrefs.t(i.subtitle)}:i);const match=searchItems(indexed,this.query(),this.kind());const map=new Map(all.map(i=>[i.id,i]));return match.map(i=>map.get(i.id)!);});
 readonly shown=computed(()=>this.matches().slice(0,this.limit()));
 constructor(){afterNextRender(()=>{void this.loadIndex();void this.loadSaved();});}
 private async read(file:string):Promise<unknown>{
  const r=await fetch(new URL('data/academy/'+file,document.baseURI),{cache:'no-cache'});
  if(!r.ok)throw Error('HTTP '+r.status);
  return r.json();
 }
 async loadIndex(){
  this.loading.set(true);this.indexError.set('');
  const pages:SearchItem[]=[],lessons:SearchItem[]=[];
  let partial=false;
  try{
   const raw=await this.read('aervyx-search-pages.json');
   const routes=new Set(this.router.config.map(r=>'/'+(r.path??'')).filter(p=>!p.includes('*')));
   if(!Array.isArray(raw))throw Error('Помилка каталогу');
   const seen=new Set<string>();
   for(const p of raw.slice(0,300)){
    if(typeof p?.path!=='string'||!/^\/(?:[a-z0-9-]+)?$/.test(p.path)||!routes.has(p.path)||seen.has(p.path)||typeof p.title!=='string'||['/admin','/search'].includes(p.path))continue;
    seen.add(p.path);pages.push({id:'page:'+p.path,kind:'page',title:p.title,subtitle:'Розділ академії',path:p.path});
   }
   this.items.set(pages);
  }catch{partial=true;}
  try{
   const list=await this.read('courses.json');
   if(!Array.isArray(list))throw Error('Помилка курсів');
   const courses:CourseEntry[]=list.filter((x):x is CourseEntry=>x&&idOk(x.id)&&typeof x.title==='string').slice(0,300);
   const seen=new Set<string>();
   for(let offset=0;offset<courses.length;offset+=4){
    const batch=courses.slice(offset,offset+4);
    const loaded=await Promise.allSettled(batch.map(c=>this.read('courses/'+c.id+'.json')));
    loaded.forEach((r,i)=>{
     if(r.status!=='fulfilled'){partial=true;return;}
     const d=r.value as {id?:unknown;lessons?:{id?:unknown;title?:unknown}[]};
     const c=batch[i];
     if(d?.id!==c.id||!Array.isArray(d.lessons)){partial=true;return;}
     for(const l of d.lessons.slice(0,1000)){
      if(!idOk(l.id)||typeof l.title!=='string')continue;
      const id='lesson:'+c.id+':'+l.id;
      if(seen.has(id))continue;seen.add(id);
      lessons.push({id,kind:'lesson',title:l.title,subtitle:c.title,path:'/',courseId:c.id,lessonId:l.id});
      if(lessons.length>=3000)break;
     }
    });
    if(lessons.length>=3000)break;
   }
  }catch{partial=true;}
  this.items.set([...pages,...lessons.slice(0,3000)]);
  if(partial)this.indexError.set('Частину каталогу не вдалося завантажити. Показані доступні записи.');
  this.loading.set(false);
 }
 async loadSaved(){
  this.loadingSaved.set(true);this.saveError.set('');
  try{
   const [p,l]=await Promise.all([profileApi<PageState>('/library-pages'),profileApi<LessonState>('/lesson-progress')]);
   this.pages.set(p);this.lessons.set(l);this.accountState.set('online');
  }catch(e){
   this.pages.set(null);this.lessons.set(null);
   this.accountState.set(e instanceof ApiError&&e.status===401?'guest':'offline');
  }finally{this.loadingSaved.set(false);}
 }
 setQuery(s:string){this.query.set(s.slice(0,120));this.limit.set(30);}
 clear(){this.setQuery('');}
 setKind(kind:'all'|'page'|'lesson'){this.kind.set(kind);this.limit.set(30);}
 setView(view:'search'|'saved'){this.view.set(view);this.query.set('');this.limit.set(30);}
 params(i:SearchItem){return i.kind==='lesson'?{course:i.courseId,lesson:i.lessonId}:{};}
 canSave(i:SearchItem){return this.accountState()==='online'&&(i.kind==='lesson'?this.lessons()?.available===true:this.pages()?.available===true);}
 async toggle(i:SearchItem){
  if(this.busy()||!this.canSave(i))return;
  this.busy.set(true);this.saveError.set('');this.notice.set('');
  const saved=!this.favorites().has(i.id);
  try{
   if(i.kind==='page')this.pages.set(await profileApi<PageState>('/library-pages',{path:i.path,saved}));
   else this.lessons.set(await profileApi<LessonState>('/lesson-progress',{courseId:i.courseId,lessonId:i.lessonId,field:'bookmarked',value:saved}));
   this.notice.set(saved?'Додано в обране.':'Видалено з обраного.');
  }catch(e){
   if(e instanceof ApiError&&e.status===401){this.accountState.set('guest');this.pages.set(null);this.lessons.set(null);}
   this.saveError.set(e instanceof Error?e.message:'Не вдалося змінити обране.');
  }finally{this.busy.set(false);}
 }
}
