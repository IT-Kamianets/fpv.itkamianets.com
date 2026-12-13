import {Component,afterNextRender,input,signal,computed} from '@angular/core';
import {RouterLink} from '@angular/router';
import {profileApi,ApiError,LessonState} from './profile-api';

@Component({
 selector:'app-aervyx-lesson-progress',
 standalone:true,
 imports:[RouterLink],
 template:`
 <div class="lesson-progress-wrap">
 @if (state()==='online' && record(); as lesson) {
  <div class="buttons">
   <button type="button" [disabled]="busy()" [class.selected]="lesson.done" [attr.aria-pressed]="lesson.done" (click)="mark('done',!lesson.done)">{{lesson.done?'✓ Прочитано':'Позначити прочитаним'}}</button>
   <button type="button" [disabled]="busy()" [class.selected]="lesson.bookmarked" [attr.aria-pressed]="lesson.bookmarked" (click)="mark('bookmarked',!lesson.bookmarked)">{{lesson.bookmarked?'★ У закладках':'☆ У закладки'}}</button>
  </div>
 } @else if (state()==='guest') {
  <a routerLink="/account">Увійди, щоб зберігати прогрес →</a>
 } @else if(state()==='checking') {
  <small role="status">Перевіряємо прогрес…</small>
 } @else {
  <small>Збереження прогресу зараз недоступне.</small>
  <button type="button" (click)="load()">Спробувати ще</button>
 }
 @if(message()){<small role="status">{{message()}}</small>}
 </div>
 `,
 styles:[`
  :host{display:block;margin:12px 0 20px}.lesson-progress-wrap{border:1px solid var(--aer-line,#263644);border-radius:11px;padding:12px;color:var(--aer-text);background:var(--aer-panel)}
  .buttons{display:flex;flex-wrap:wrap;gap:8px}button{min-height:44px;font:inherit;font-size:13px;border-radius:8px;padding:9px 12px;background:var(--aer-card);color:var(--aer-text);border:1px solid var(--aer-line);cursor:pointer}
  button.selected{color:var(--aer-accent);border-color:var(--aer-accent-line);background:var(--aer-accent-bg);font-weight:700}button:disabled{opacity:.55;cursor:wait}small{display:block;color:var(--aer-muted);margin:4px 0}a{color:var(--aer-accent);font-size:14px}button:focus-visible,a:focus-visible{outline:2px solid var(--aer-accent);outline-offset:3px}
  @media(max-width:500px){.buttons button{flex:1;min-width:120px}}
 `]
})
export class AervyxLessonProgressComponent {
 readonly courseId=input.required<string>();
 readonly lessonId=input.required<string>();
 readonly state=signal<'checking'|'online'|'guest'|'offline'>('checking');
 readonly data=signal<LessonState|null>(null);
 readonly busy=signal(false);
 readonly message=signal('');
 readonly record=computed(()=>this.data()?.lessons.find(l=>l.courseId===this.courseId()&&l.lessonId===this.lessonId())??null);
 constructor(){afterNextRender(()=>void this.load());}
 async load(){
  this.state.set('checking');this.message.set('');
  try{const d=await profileApi<LessonState>('/lesson-progress');this.data.set(d);this.state.set(d.available?'online':'offline');}
  catch(e){this.data.set(null);this.state.set(e instanceof ApiError&&e.status===401?'guest':'offline');}
 }
 async mark(field:'done'|'bookmarked',value:boolean){
  if(this.busy()||!this.record())return;
  this.busy.set(true);this.message.set('');
  const courseId=this.courseId(),lessonId=this.lessonId();
  try{
   this.data.set(await profileApi<LessonState>('/lesson-progress',{courseId,lessonId,field,value}));
   this.message.set('Збережено в акаунті.');
  }catch(e){
   if(e instanceof ApiError&&e.status===401){this.state.set('guest');this.data.set(null);}
   this.message.set('Не збережено. Спробуй ще раз.');
  }finally{this.busy.set(false);}
 }
}
