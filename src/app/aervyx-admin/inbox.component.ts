import {Component,afterNextRender,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {profileApi} from '../aervyx-profile/profile-api';
type Notice={id:string;title:string;body:string;created:number;readAt:number|null};
type Inbox={items:Notice[];unread:number};
@Component({
 selector:'app-aervyx-inbox',standalone:true,imports:[DatePipe],
 template:`
 <section class="inbox">
  <div class="head"><button type="button" class="open" [attr.aria-expanded]="expanded()" (click)="toggle()">♢ Сповіщення @if(data()?.unread){<strong class="badge">{{data()?.unread}}</strong>}</button><button type="button" [disabled]="busy()" (click)="load()">Оновити</button></div>
  @if(expanded()){
   @if(error()){<p role="alert">{{error()}}</p>}
   @if(data();as box){<div class="head"><strong>Останні сповіщення</strong><button type="button" [disabled]="busy()||!box.unread" (click)="readAll()">Прочитати всі</button></div>
    @for(n of box.items;track n.id){
     <article [class.unread]="!n.readAt"><div><strong>{{n.title}}</strong><p>{{n.body}}</p><small>{{n.created | date:'dd.MM.yyyy HH:mm'}}</small></div>
     @if(!n.readAt){<button type="button" [disabled]="busy()" (click)="read(n.id)">Прочитано</button>}
     </article>
    }@empty{<small>Поки немає сповіщень.</small>}
   }
  }
 </section>
 `,
 styles:[`
 :host{display:block;margin:12px 0}.inbox{padding:12px;border:1px solid var(--aer-line);background:var(--aer-panel);border-radius:12px}.head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.open{font-weight:700}.badge{background:var(--aer-accent-bg);color:var(--aer-accent);padding:3px 7px;border-radius:12px}button{font:inherit;font-size:13px;min-height:42px;background:var(--aer-card);color:var(--aer-text);border:1px solid var(--aer-line);border-radius:8px;padding:7px 10px;cursor:pointer}button:disabled{opacity:.5}article{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 6px;border-top:1px solid var(--aer-line)}article.unread{border-left:3px solid var(--aer-accent)}p{margin:5px 0;overflow-wrap:anywhere}small{color:var(--aer-muted);font-size:12px}button:focus-visible{outline:2px solid var(--aer-accent)}@media(max-width:500px){article{flex-wrap:wrap}}
 `]
})
export class AervyxInboxComponent{
 readonly data=signal<Inbox|null>(null);readonly expanded=signal(false);readonly busy=signal(false);readonly error=signal('');
 constructor(){afterNextRender(()=>void this.load());}
 toggle(){this.expanded.update(x=>!x);if(this.expanded())void this.load();}
 async load(){await this.request();}
 async read(id:string){await this.request({id});}
 async readAll(){await this.request({all:true});}
 private async request(body?:unknown){
  if(this.busy())return;this.busy.set(true);this.error.set('');
  try{this.data.set(await profileApi<Inbox>(body===undefined?'/inbox':'/inbox/read',body));}
  catch(e){this.error.set(e instanceof Error?e.message:'Сповіщення недоступні.');}
  finally{this.busy.set(false);}
 }
}
