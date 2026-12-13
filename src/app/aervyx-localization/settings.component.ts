import {Component,afterNextRender,inject,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {AervyxPreferences,AervyxTranslatePipe} from './preferences.service';
import {profileApi,ProfileDetails} from '../aervyx-profile/profile-api';
@Component({
 selector:'app-aervyx-settings',standalone:true,imports:[RouterLink,AervyxTranslatePipe],
 template:`<section class="settings">
 <header><a routerLink="/menu">{{'← Усі розділи'|aervyxT}}</a><h1>{{'Налаштування інтерфейсу'|aervyxT}}</h1><p>{{'Налаштування зберігаються на цьому пристрої.'|aervyxT}}</p></header>
 <article><h2>{{'Мова інтерфейсу'|aervyxT}}</h2>
 <div class="languages">@for(l of prefs.languages;track l.id){<button type="button" [class.selected]="prefs.language()===l.id" [attr.aria-pressed]="prefs.language()===l.id" [attr.lang]="l.id" (click)="prefs.setLanguage(l.id)">{{l.name}}</button>}</div>
 <p>{{'Тексти уроків і частина повідомлень поки українською.'|aervyxT}}</p></article>
 <article><h2>{{'Розмір тексту для читання'|aervyxT}}</h2>
 <div class="languages">
 <button type="button" [class.selected]="prefs.value().textSize==='normal'" [attr.aria-pressed]="prefs.value().textSize==='normal'" (click)="prefs.setTextSize('normal')">{{'Звичайний'|aervyxT}}</button>
 <button type="button" [class.selected]="prefs.value().textSize==='large'" [attr.aria-pressed]="prefs.value().textSize==='large'" (click)="prefs.setTextSize('large')">{{'Великий'|aervyxT}}</button>
 <button type="button" [class.selected]="prefs.value().textSize==='extra'" [attr.aria-pressed]="prefs.value().textSize==='extra'" (click)="prefs.setTextSize('extra')">{{'Дуже великий'|aervyxT}}</button>
 </div>
 <label class="check"><input type="checkbox" [checked]="prefs.value().reduceMotion" (change)="prefs.setMotion($any($event.target).checked)">{{'Зменшити анімації'|aervyxT}}</label>
 <button type="button" (click)="prefs.reset()">{{'Повернути стандартні налаштування'|aervyxT}}</button></article>
 <article><h2>{{'Продовжити навчання'|aervyxT}}</h2>
 @if(last();as l){<a [routerLink]="['/']" [queryParams]="{course:l.courseId,lesson:l.lessonId}">{{'Відкрити останній урок'|aervyxT}}: <span lang="uk">{{l.title}}</span> →</a>}
 @else{<a routerLink="/account">{{'Особистий кабінет'|aervyxT}} →</a>}
 </article></section>`,
 styles:[`:host{display:block;color:var(--aer-text)}.settings{max-width:820px;margin:auto;padding:16px}h1{font-size:clamp(25px,5vw,36px);margin:12px 0}h2{font-size:20px;margin:0 0 14px}p{color:var(--aer-muted);line-height:1.55}article{background:var(--aer-panel);border:1px solid var(--aer-line);padding:18px;border-radius:14px;margin:12px 0}.languages{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}button{min-height:44px;border:1px solid var(--aer-line);background:var(--aer-bg);color:var(--aer-text);font:inherit;border-radius:10px;padding:10px;cursor:pointer;overflow-wrap:anywhere}button.selected{border-color:var(--aer-accent);color:var(--aer-accent);background:var(--aer-accent-bg);font-weight:700}.check{display:flex;align-items:center;gap:10px;margin:20px 0;min-height:44px}.check input{width:20px;height:20px;accent-color:var(--aer-accent)}a{color:var(--aer-accent);text-decoration:none}:where(a,button,input):focus-visible{outline:2px solid var(--aer-accent);outline-offset:2px}@media(max-width:480px){.languages{grid-template-columns:repeat(2,minmax(0,1fr))}article{padding:14px}}`]
})
export class AervyxSettingsComponent{
 readonly prefs=inject(AervyxPreferences);
 readonly last=signal<ProfileDetails['last']>(null);
 constructor(){afterNextRender(()=>{this.prefs.init();void profileApi<ProfileDetails>('/profile-details').then(p=>this.last.set(p.last)).catch(()=>{});});}
}
