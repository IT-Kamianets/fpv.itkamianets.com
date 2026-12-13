import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {Component,afterNextRender,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {profileApi} from '../aervyx-profile/profile-api';
type User={id:string;displayName:string;email:string;role:'member'|'admin';created:number;blockedAt:number|null;blockReason:string|null};
type Article={id:string;title:string;author:string;status:'pending'|'approved'|'rejected';review:string;created:number};
type Audit={id:number;action:string;target:string;reason:string;created:number;admin:string};
type Overview={users:number;blocked:number;pending:number;approved:number};
type Tab='overview'|'users'|'articles'|'audit';
@Component({
 selector:'app-aervyx-admin-console',standalone:true,imports:[AervyxTranslatePipe,DatePipe],
 templateUrl:'./admin-console.component.html',styleUrl:'./admin-console.component.scss'
})
export class AervyxAdminConsoleComponent{
 readonly tab=signal<Tab>('overview');readonly summary=signal<Overview|null>(null);readonly users=signal<User[]>([]);readonly articles=signal<Article[]>([]);readonly audit=signal<Audit[]>([]);
 readonly query=signal('');readonly offset=signal(0);readonly more=signal(false);readonly status=signal<'all'|'pending'|'approved'|'rejected'>('all');
 readonly busy=signal(false);readonly error=signal('');readonly message=signal('');
 readonly action=signal<{id:string;name:string;kind:'block'|'unblock'|'retract'}|null>(null);readonly reason=signal('');readonly confirmed=signal(false);
 readonly tabs:{id:Tab;label:string}[]=[{id:'overview',label:'Огляд'},{id:'users',label:'Користувачі'},{id:'articles',label:'Матеріали'},{id:'audit',label:'Журнал дій'}];
 constructor(){afterNextRender(()=>void this.load());}
 private async run(fn:()=>Promise<void>){if(this.busy())return;this.busy.set(true);this.error.set('');this.message.set('');try{await fn();}catch(e){this.error.set(e instanceof Error?e.message:'Не вдалося виконати дію.');}finally{this.busy.set(false);}}
 open(tab:Tab){this.tab.set(tab);this.offset.set(0);this.query.set('');this.action.set(null);void this.load();}
 private async fetchPage(){
  if(this.tab()==='overview')this.summary.set(await profileApi<Overview>('/admin/overview'));
  else if(this.tab()==='users'){const r=await profileApi<{users:User[];hasMore:boolean;offset:number}>('/admin/users',{query:this.query(),offset:this.offset()});this.users.set(r.users);this.more.set(r.hasMore);}
  else if(this.tab()==='articles'){const r=await profileApi<{articles:Article[];hasMore:boolean;offset:number}>('/admin/content-list',{query:this.query(),offset:this.offset(),status:this.status()});this.articles.set(r.articles);this.more.set(r.hasMore);}
  else this.audit.set((await profileApi<{items:Audit[]}>('/admin/audit')).items);
 }
 load(){return this.run(()=>this.fetchPage());}
 search(e:Event){e.preventDefault();this.offset.set(0);void this.load();}
 page(delta:number){this.offset.update(o=>Math.max(0,o+delta*25));void this.load();}
 beginUser(u:User){this.action.set({id:u.id,name:u.displayName,kind:u.blockedAt?'unblock':'block'});this.reason.set('');this.confirmed.set(false);}
 beginArticle(a:Article){this.action.set({id:a.id,name:a.title,kind:'retract'});this.reason.set('');this.confirmed.set(false);}
 execute(e:Event){e.preventDefault();const a=this.action();if(!a||!this.confirmed())return;void this.run(async()=>{
  await profileApi(a.kind==='retract'?'/admin/retract':'/admin/user-access',a.kind==='retract'?{id:a.id,reason:this.reason().trim(),confirmed:true}:{id:a.id,blocked:a.kind==='block',reason:this.reason().trim(),confirmed:true});
  this.action.set(null);await this.fetchPage();this.message.set('Дію виконано.');
 });}
 label(s:string){return ({pending:'На перевірці',approved:'Опубліковано',rejected:'Відхилено / приховано',block:'Доступ заблоковано',unblock:'Доступ відновлено',approve:'Схвалено',reject:'Відхилено',retract:'Приховано'} as Record<string,string>)[s]||s;}
}
