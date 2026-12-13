import {Component,afterNextRender,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {AervyxPreferences,AervyxTranslatePipe} from './preferences.service';
@Component({
 selector:'app-aervyx-language-picker',standalone:true,imports:[RouterLink,AervyxTranslatePipe],
 template:`<div class="bar"><label for="aervyx-language">{{'Мова'|aervyxT}}</label>
 <select id="aervyx-language" [value]="prefs.language()" (change)="prefs.setLanguage($any($event.target).value)">
 @for(l of prefs.languages;track l.id){<option [value]="l.id" [attr.lang]="l.id">{{l.name}}</option>}
 </select><a routerLink="/dashboard">{{'Моя панель'|aervyxT}}</a><a routerLink="/settings">{{'Налаштування'|aervyxT}}</a></div>
 @if(prefs.language()!=='uk'){<p class="notice">{{'Тексти уроків і частина повідомлень поки українською.'|aervyxT}}</p>}`,
 styles:[`:host{display:block;max-width:1128px;margin:0 auto;padding:0 16px}.bar{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;font-size:14px}.bar label{color:var(--aer-muted)}select,a{min-height:40px;border:1px solid var(--aer-line);border-radius:9px;padding:8px 12px;background:var(--aer-panel);color:var(--aer-text);font:inherit}a{display:inline-flex;align-items:center;text-decoration:none}.notice{font-size:12px;color:var(--aer-muted);margin:6px 0;text-align:right;line-height:1.4}@media(max-width:480px){.bar{justify-content:flex-start}.bar select{flex:1;min-width:100px}.notice{text-align:left}}:where(a,select):focus-visible{outline:2px solid var(--aer-accent);outline-offset:2px}`]
})
export class AervyxLanguagePickerComponent{
 readonly prefs=inject(AervyxPreferences);
 constructor(){afterNextRender(()=>this.prefs.init());}
}
