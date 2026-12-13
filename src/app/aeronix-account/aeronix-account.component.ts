import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {AervyxAdminConsoleComponent} from '../aervyx-admin/admin-console.component';
import {AervyxInboxComponent} from '../aervyx-admin/inbox.component';
import {AervyxDraftEditorComponent} from '../aervyx-admin/draft-editor.component';
import {AervyxLearningStatsComponent} from '../aervyx-learning/learning-stats.component';
import {AervyxProfilePanelComponent} from '../aervyx-profile/profile-panel.component';
import {afterNextRender,Component,computed,inject,signal} from '@angular/core';
import {ActivatedRoute,RouterLink} from '@angular/router';

type User={id:string;displayName:string;role:'member'|'admin'};
type Module={id:string;title:string;description:string;url:string;done:boolean;bookmarked:boolean};
type Question={id:string;title:string;options:string[]};
type Dashboard={user:User;modules:Module[];passed:string[];xp:number;questions:Question[]};
type Article={id:string;title:string;body?:string;source?:string;author?:string;status?:'pending'|'approved'|'rejected';review?:string;created?:number;published?:number};
type Section='account'|'exam'|'community'|'admin';

@Component({
 selector:'app-aeronix-account',standalone:true,imports:[AervyxTranslatePipe,RouterLink,AervyxProfilePanelComponent,AervyxLearningStatsComponent,AervyxAdminConsoleComponent,AervyxInboxComponent,AervyxDraftEditorComponent],
 templateUrl:'./aeronix-account.component.html',styleUrl:'./aeronix-account.component.scss'
})
export class AeronixAccountComponent{
 readonly section=(inject(ActivatedRoute).snapshot.data['section']??'account') as Section;
 readonly user=signal<User|null>(null);
 readonly dashboard=signal<Dashboard|null>(null);
 readonly connected=signal<'checking'|'online'|'offline'>('checking');
 readonly busy=signal(false);
 readonly message=signal('');
 readonly error=signal('');
 readonly mode=signal<'login'|'register'>('login');
 readonly name=signal('');
 readonly email=signal('');
 readonly password=signal('');
 readonly articles=signal<Article[]>([]);
 readonly myArticles=signal<Article[]>([]);
 readonly pending=signal<Article[]>([]);
 readonly articleTitle=signal('');
 readonly articleBody=signal('');
 readonly articleSource=signal('');
 readonly agree=signal(false);
 readonly reviews=signal<Record<string,string>>({});
 readonly confirmed=signal<Record<string,boolean>>({});
 readonly choice=signal<Record<string,number>>({});
 readonly feedback=signal<Record<string,{correct:boolean;explanation:string}>>({});
 readonly onlyBookmarks=signal(false);
 readonly titles={account:'Особистий кабінет',exam:'Екзаменаційний центр',community:'Спільнота',admin:'Кабінет адміністратора'};
 readonly progress=computed(()=>{const items=this.dashboard()?.modules??[];return items.length?Math.round(items.filter(m=>m.done).length*100/items.length):0;});
 readonly moduleCount=computed(()=>this.dashboard()?.modules.filter(m=>m.done).length??0);
 readonly visibleModules=computed(()=>(this.dashboard()?.modules??[]).filter(m=>!this.onlyBookmarks()||m.bookmarked));
 readonly achievement=computed(()=>{
  const n=this.dashboard()?.passed.length??0;return n>=8?'C1 · Теоретичний фінал':n>=6?'B2 · Знавець':n>=4?'B1 · Дослідник':n>=2?'A2 · Початківець':'A1 · Новачок';
 });
 readonly achievements=computed(()=>{
  const d=this.dashboard();if(!d)return [];
  const a:string[]=[];
  if(d.passed.length>=1)a.push('Перша правильна відповідь');
  if(d.passed.length>=4)a.push('Половина іспиту');
  if(d.passed.length===d.questions.length)a.push('Теоретичний іспит завершено');
  if(d.modules.some(m=>m.bookmarked))a.push('Перша закладка');
  if(d.modules.length&&d.modules.every(m=>m.done))a.push('Усі матеріали позначено прочитаними');
  return a;
 });
 constructor(){afterNextRender(()=>void this.refresh());}
 private async api<T>(path:string,body?:unknown):Promise<T>{
  const res=await fetch('/api/aeronix'+path,body===undefined?{credentials:'same-origin',cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body)});
  if(!(res.headers.get('content-type')||'').includes('application/json')){
   throw new Error('Сервер AERVYX не підключено. Запусти локальний сервер за інструкцією.');
  }
  const data=await res.json();
  if(!res.ok)throw new Error(data?.error||'Не вдалося виконати дію.');
  return data as T;
 }
 async refresh(){
  this.connected.set('checking');this.error.set('');
  try{
   const info=await this.api<{user:User|null}>('/me');
   this.connected.set('online');this.user.set(info.user);
   if(info.user)await this.loadAccount();
   else this.dashboard.set(null);
   if(this.section==='community')await this.loadCommunity();
  }catch(e){this.connected.set('offline');this.error.set(this.describe(e));this.user.set(null);this.dashboard.set(null);}
 }
 private describe(e:unknown):string{return e instanceof Error&&e.message!=='Failed to fetch'?e.message:'Немає зʼєднання з локальним сервером AERVYX.';}
 profileNameChanged(displayName:string){
  this.user.update(u=>u?{...u,displayName}:null);
  this.dashboard.update(d=>d?{...d,user:{...d.user,displayName}}:null);
 }
 private async loadAccount(){
  const d=await this.api<Dashboard>('/dashboard');this.dashboard.set(d);this.user.set(d.user);
  if(this.section==='community')this.myArticles.set((await this.api<{articles:Article[]}>('/my-articles')).articles);
  if(this.section==='admin'&&d.user.role==='admin')this.pending.set((await this.api<{articles:Article[]}>('/admin/articles')).articles);
 }
 async onDraftSubmitted(){
  try{this.myArticles.set((await this.api<{articles:Article[]}>('/my-articles')).articles);}catch(e){this.error.set(this.describe(e));}
 }
 private async loadCommunity(){this.articles.set((await this.api<{articles:Article[]}>('/articles')).articles);}
 private async action(fn:()=>Promise<void>){
  if(this.busy())return;this.busy.set(true);this.error.set('');this.message.set('');
  try{await fn();}catch(e){this.error.set(this.describe(e));}finally{this.busy.set(false);}
 }
 auth(event:Event){
  event.preventDefault();void this.action(async()=>{
   const path=this.mode()==='register'?'/register':'/login';
   try{
    const r=await this.api<{user:User}>(path,{email:this.email().trim(),password:this.password(),displayName:this.name().trim()});
    this.user.set(r.user);this.connected.set('online');await this.loadAccount();this.message.set('Ти увійшов у свій профіль.');
   }finally{this.password.set('');}
  });
 }
 logout(){void this.action(async()=>{await this.api('/logout',{});this.user.set(null);this.dashboard.set(null);this.myArticles.set([]);this.pending.set([]);this.feedback.set({});this.choice.set({});this.message.set('Вихід виконано.');});}
 mark(m:Module,kind:'done'|'bookmarked'){void this.action(async()=>{const d=await this.api<Dashboard>('/progress',{id:m.id,done:kind==='done'?!m.done:m.done,bookmarked:kind==='bookmarked'?!m.bookmarked:m.bookmarked});this.dashboard.set(d);});}
 select(id:string,index:number){this.choice.update(v=>({...v,[id]:index}));}
 answer(id:string){const c=this.choice()[id];if(c===undefined)return;void this.action(async()=>{
  const r=await this.api<{correct:boolean;explanation:string;dashboard:Dashboard}>('/quiz',{id,choice:c});
  this.feedback.update(v=>({...v,[id]:{correct:r.correct,explanation:r.explanation}}));this.dashboard.set(r.dashboard);
 });}
 publish(event:Event){event.preventDefault();if(!this.agree())return;void this.action(async()=>{
  await this.api('/articles',{title:this.articleTitle(),body:this.articleBody(),source:this.articleSource()});
  this.articleTitle.set('');this.articleBody.set('');this.articleSource.set('');this.agree.set(false);
  this.myArticles.set((await this.api<{articles:Article[]}>('/my-articles')).articles);this.message.set('Матеріал надіслано на модерацію.');
 });}
 setReview(id:string,value:string){this.reviews.update(v=>({...v,[id]:value}));}
 confirm(id:string,value:boolean){this.confirmed.update(v=>({...v,[id]:value}));}
 review(id:string,status:'approved'|'rejected'){
  if(status==='approved'&&!this.confirmed()[id])return;
  void this.action(async()=>{await this.api('/admin/review',{id,status,review:this.reviews()[id]||''});
   this.pending.set((await this.api<{articles:Article[]}>('/admin/articles')).articles);
   this.message.set(status==='approved'?'Матеріал опубліковано.':'Матеріал відхилено.');
  });
 }
 label(status?:string){return status==='approved'?'Опубліковано':status==='rejected'?'Відхилено':'На перевірці';}
}
