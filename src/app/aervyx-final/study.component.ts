import {Component,afterNextRender,computed,inject,signal,DestroyRef} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink,ActivatedRoute} from '@angular/router';
import {AervyxTranslatePipe,AervyxPreferences} from '../aervyx-localization/preferences.service';
import {profileApi,ApiError} from '../aervyx-profile/profile-api';
type User={id:string;role:'member'|'admin'};
type Term={id:string;term:string;english:string;definition:string};
type Card={id:string;state:'learned'|'repeat';due:number};
type Entry={id?:string;day:string;kind:'task'|'journal';title:string;text:string;minutes:number;done:number;version?:number};
type Feedback={id:string;text:string;rating:number;consent:number;status:'pending'|'approved'|'rejected';version:number;created:number;author?:string};
type Prefs={tasks:number;cards:number};
type Release={version:string;date:string;notes:string[]};
export function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function blank(day:string):Entry{return {day,kind:'task',title:'',text:'',minutes:0,done:0};}
const VERSION='1.0.0-rc.1';
@Component({selector:'app-aervyx-study',standalone:true,imports:[FormsModule,RouterLink,AervyxTranslatePipe],templateUrl:'./study.component.html',styleUrl:'./study.component.scss'})
export class AervyxStudyComponent{
 readonly prefs=inject(AervyxPreferences);
 readonly page=inject(ActivatedRoute).snapshot.data['page'] as 'glossary'|'planner'|'feedback'|'release';
 readonly labels={glossary:'Словник і картки',planner:'Навчальний планер',feedback:'Відгуки про сайт',release:'Офлайн та оновлення'};
 readonly user=signal<User|null>(null);
 readonly loading=signal(true);readonly busy=signal(false);readonly message=signal('');
 readonly terms=signal<Term[]>([]);readonly query=signal('');readonly cards=signal<Card[]>([]);
 readonly filtered=computed(()=>{const q=this.query().toLowerCase().trim();return this.terms().filter(t=>(t.term+' '+t.english+' '+t.definition).toLowerCase().includes(q));});
 readonly mode=signal<'dictionary'|'cards'>('dictionary');readonly selected=signal(0);readonly revealed=signal(false);readonly dueOnly=signal(false);
 readonly deck=computed(()=>this.dueOnly()?this.filtered().filter(t=>this.cards().some(c=>c.id===t.id&&c.due<=Date.now())):this.filtered());
 readonly card=computed(()=>this.deck()[this.selected()]??null);
 readonly learned=computed(()=>this.cards().filter(c=>c.state==='learned').length);
 readonly entries=signal<Entry[]>([]);readonly day=signal(localDay());readonly month=signal(localDay().slice(0,7));readonly form=signal<Entry>(blank(localDay()));
 readonly reminder=signal<Prefs>({tasks:1,cards:1});
 readonly dueTasks=computed(()=>this.entries().filter(x=>x.kind==='task'&&!x.done&&x.day<=localDay()).length);
 readonly daily=computed(()=>this.entries().filter(x=>x.day===this.day()));
 readonly totalMinutes=computed(()=>this.entries().filter(x=>x.kind==='journal'&&x.day.startsWith(this.month())).reduce((n,x)=>n+x.minutes,0));
 readonly calendar=computed(()=>{
  const [y,m]=this.month().split('-').map(Number),start=new Date(y,m-1,1),days=new Date(y,m,0).getDate();
  return [...Array.from({length:(start.getDay()+6)%7},()=>''),...Array.from({length:days},(_,i)=>this.month()+'-'+String(i+1).padStart(2,'0'))];
 });
 readonly published=signal<Feedback[]>([]);readonly mine=signal<Feedback[]>([]);readonly moderation=signal<Feedback[]>([]);
 feedbackText='';rating=5;consent=false;
 readonly release=signal<Release|null>(null);readonly version=VERSION;
 private generation=0;
 constructor(){inject(DestroyRef).onDestroy(()=>this.generation++);afterNextRender(()=>{this.prefs.init();void this.load();});}
 async load(){
  const n=++this.generation;this.loading.set(true);this.message.set('');this.user.set(null);this.entries.set([]);this.cards.set([]);this.mine.set([]);this.moderation.set([]);this.form.set(blank(this.day()));
  try{
   if(this.page==='glossary'){
    const r=await fetch(new URL('aervyx-study-terms.json',document.baseURI));if(!r.ok)throw Error();const terms=await r.json() as Term[];if(n!==this.generation)return;this.terms.set(terms);
   }
   if(this.page==='release'){return;}
   let u:User|null=null;
   try{u=(await profileApi<{user:User|null}>('/me')).user;}catch{this.message.set('Сервер акаунтів недоступний.');}
   if(n!==this.generation)return;
   if(this.page==='feedback'){try{const r=await profileApi<Feedback[]>('/study/feedback');if(n!==this.generation)return;this.published.set(r);}catch{this.message.set('Сервер акаунтів недоступний.');}}
   if(!u)return;
   if(this.page==='glossary'){const r=await profileApi<Card[]>('/study/cards');if(n!==this.generation)return;this.cards.set(r);}
   if(this.page==='planner'){
    const [items,prefs]=await Promise.all([profileApi<Entry[]>('/study/planner'),profileApi<Prefs>('/study/preferences')]);if(n!==this.generation)return;
    this.entries.set(items);this.reminder.set(prefs);
   }
   if(this.page==='feedback'){
    const [mine,admin]=await Promise.all([profileApi<Feedback[]>('/study/my-feedback'),u.role==='admin'?profileApi<Feedback[]>('/study/admin-feedback'):Promise.resolve([])]);if(n!==this.generation)return;this.mine.set(mine);this.moderation.set(admin);
   }
   const final=(await profileApi<{user:User|null}>('/me')).user;if(n!==this.generation)return;
   if(final?.id!==u.id){this.entries.set([]);this.cards.set([]);this.mine.set([]);this.moderation.set([]);return;}this.user.set(final);
  }catch{if(n===this.generation)this.message.set('Не вдалося завантажити дані.');}
  finally{if(n===this.generation)this.loading.set(false);}
 }
 search(q:string){this.query.set(q);this.selected.set(0);this.revealed.set(false);}
 toggleDue(v:boolean){this.dueOnly.set(v);this.selected.set(0);this.revealed.set(false);}
 next(){this.selected.set(this.deck().length?(this.selected()+1)%this.deck().length:0);this.revealed.set(false);}
 async write<T>(path:string,body:unknown,done:(data:T)=>void){
  if(this.busy()||!this.user())return;
  this.busy.set(true);this.message.set('');const n=this.generation,id=this.user()!.id;
  try{const data=await profileApi<T>(path,body);const final=(await profileApi<{user:User|null}>('/me')).user;
   if(n!==this.generation)return;if(final?.id!==id){await this.load();return;}done(data);this.message.set('Зміни збережено.');
  }catch(e){if(n!==this.generation)return;if(e instanceof ApiError&&(e.status===401||e.status===403)){await this.load();}else this.message.set('Не вдалося зберегти. Оновіть дані та перевірте поля.');}
  finally{this.busy.set(false);}
 }
 review(state:'learned'|'repeat'){
  const c=this.card();if(!c||!this.revealed())return;
  if(!this.user()){this.next();return;}
  void this.write<Card[]>('/study/card-review',{id:c.id,state},r=>{this.cards.set(r);if(this.dueOnly()){if(this.selected()>=this.deck().length)this.selected.set(0);this.revealed.set(false);}else this.next();});
 }
 moveMonth(delta:number){const [y,m]=this.month().split('-').map(Number);const d=new Date(y,m-1+delta,1);this.chooseDay(localDay(d));}
 chooseDay(d:string){if(!d)return;this.day.set(d);this.month.set(d.slice(0,7));this.form.set(blank(d));}
 monthTitle(){const [y,m]=this.month().split('-').map(Number);return new Intl.DateTimeFormat(this.prefs.language(),{month:'long',year:'numeric'}).format(new Date(y,m-1,1));}
 weekdays(){return Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(this.prefs.language(),{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,0,5+i))));}
 count(d:string){return this.entries().filter(x=>x.day===d).length;}
 patch(p:Partial<Entry>){this.form.update(f=>({...f,...p}));}
 edit(e:Entry){this.form.set({...e});}
 reset(){this.form.set(blank(this.day()));}
 save(){const f=this.form();void this.write<Entry[]>('/study/entry-save',{...f,done:!!f.done},r=>{this.entries.set(r);this.chooseDay(f.day);});}
 toggle(e:Entry){void this.write<Entry[]>('/study/entry-save',{...e,done:!e.done},r=>this.entries.set(r));}
 remove(e:Entry){if(!window.confirm(this.prefs.t('Видалити запис?')))return;void this.write<Entry[]>('/study/entry-delete',{id:e.id,version:e.version},r=>{this.entries.set(r);if(this.form().id===e.id)this.reset();});}
 setReminder(key:'tasks'|'cards',v:boolean){const p={...this.reminder(),[key]:+v};void this.write<Prefs>('/study/preferences-save',{tasks:!!p.tasks,cards:!!p.cards},r=>this.reminder.set(r));}
 submitFeedback(){void this.write<Feedback[]>('/study/feedback-submit',{text:this.feedbackText,rating:this.rating,consent:this.consent},r=>{this.mine.set(r);this.feedbackText='';this.consent=false;if(this.user()?.role==='admin')void this.refreshFeedback();});}
 deleteFeedback(f:Feedback){if(!window.confirm(this.prefs.t('Видалити запис?')))return;void this.write<Feedback[]>('/study/feedback-delete',{id:f.id,version:f.version},r=>{this.mine.set(r);void this.refreshFeedback();});}
 moderate(f:Feedback,status:'approved'|'rejected'){void this.write<Feedback[]>('/study/admin-review',{id:f.id,version:f.version,status},r=>{this.moderation.set(r);void this.refreshFeedback();});}
 async refreshFeedback(){const n=this.generation;try{const result=await profileApi<Feedback[]>('/study/feedback');if(n!==this.generation)return;this.published.set(result);
 if(this.user()){const mine=await profileApi<Feedback[]>('/study/my-feedback');if(n!==this.generation)return;this.mine.set(mine);}
 if(this.user()?.role==='admin'){const admin=await profileApi<Feedback[]>('/study/admin-feedback');if(n!==this.generation)return;this.moderation.set(admin);}
 }catch{if(n===this.generation)this.message.set('Не вдалося завантажити дані.');}}
 status(s:Feedback['status']){return {pending:'Очікує модерації',approved:'Опубліковано',rejected:'Не опубліковано'}[s];}
 async checkRelease(){this.busy.set(true);this.message.set('');this.release.set(null);try{const r=await fetch(new URL('aervyx-release.json',document.baseURI),{cache:'no-store'});if(!r.ok)throw Error();const data=await r.json() as Release;if(typeof data.version!=='string'||!Array.isArray(data.notes))throw Error();this.release.set(data);}catch{this.message.set('Не вдалося завантажити дані.');}finally{this.busy.set(false);}}
}
