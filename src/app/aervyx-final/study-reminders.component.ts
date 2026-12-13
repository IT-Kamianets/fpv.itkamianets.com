import {Component,afterNextRender,signal,inject,DestroyRef} from '@angular/core';
import {RouterLink} from '@angular/router';
import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {profileApi} from '../aervyx-profile/profile-api';
@Component({selector:'app-aervyx-study-reminders',standalone:true,imports:[RouterLink,AervyxTranslatePipe],template:`<section class="box"><h2>{{'Нагадування в кабінеті'|aervyxT}}</h2>@if(counts();as c){<p><a routerLink="/planner">{{'Завдання'|aervyxT}}: {{c.tasks}}</a> · <a routerLink="/glossary">{{'Картки'|aervyxT}}: {{c.cards}}</a></p>}@else{<a routerLink="/planner">{{'Навчальний планер'|aervyxT}}</a>}</section>`,styles:[`.box{padding:14px;margin:10px 0;border:1px solid var(--aer-line);border-radius:12px;background:var(--aer-panel)}h2{font-size:18px;margin:0 0 8px}p{margin:0}a{color:var(--aer-accent)}`]})
export class AervyxStudyRemindersComponent{
 readonly counts=signal<{tasks:number;cards:number}|null>(null);
 constructor(){let alive=true;inject(DestroyRef).onDestroy(()=>alive=false);afterNextRender(async()=>{try{const d=new Date(),day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const c=await profileApi<{tasks:number;cards:number}>('/study/overview?day='+day);if(alive)this.counts.set(c);}catch{}});}
}
