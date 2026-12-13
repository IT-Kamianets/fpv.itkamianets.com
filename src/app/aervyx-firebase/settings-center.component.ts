import {Component,signal,inject,afterNextRender} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {AervyxPreferences,AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {AervyxThemeService,AervyxTheme} from './theme.service';
import {backendConfig} from './backend-mode';
import {profileApi} from '../aervyx-profile/profile-api';
type Account={id:string;displayName:string;role:string};
@Component({selector:'app-aervyx-settings-center',standalone:true,imports:[FormsModule,RouterLink,AervyxTranslatePipe],templateUrl:'./settings-center.component.html',styleUrl:'./settings-center.component.scss'})
export class AervyxSettingsCenterComponent{
 readonly prefs=inject(AervyxPreferences);readonly look=inject(AervyxThemeService);
 readonly mode=signal<'local'|'firebase'|'checking'|'error'>('checking');readonly user=signal<Account|null>(null);readonly online=signal(false);
 readonly reminder=signal({tasks:1,cards:1});readonly busy=signal(false);readonly message=signal('');
 email='';oldPassword='';newPassword='';confirmPassword='';
 themes:{id:AervyxTheme;label:string}[]=[{id:'dark',label:'Темна тема'},{id:'light',label:'Світла тема'},{id:'system',label:'Системна тема'}];
 sizes=[{id:'normal' as const,label:'Звичайний'},{id:'large' as const,label:'Великий'},{id:'extra' as const,label:'Дуже великий'}];
 constructor(){afterNextRender(()=>{this.prefs.init();this.look.init();void this.refresh();});}
 async refresh(){this.user.set(null);this.online.set(false);try{this.mode.set((await backendConfig()).mode);}catch{this.mode.set('error');return;}try{const {user}=await profileApi<{user:Account|null}>('/me');this.user.set(user);this.online.set(true);if(user)this.reminder.set(await profileApi<{tasks:number;cards:number}>('/study/preferences'));}catch{}}
 reset(){this.prefs.reset();this.look.set('system');}
 async run(fn:()=>Promise<void>){if(this.busy())return;this.busy.set(true);this.message.set('');try{await fn();}catch{this.message.set('Не вдалося виконати дію.');}finally{this.busy.set(false);this.oldPassword='';this.newPassword='';this.confirmPassword='';}}
 setReminder(key:'tasks'|'cards',value:boolean){void this.run(async()=>{const p={...this.reminder(),[key]:+value};this.reminder.set(await profileApi<{tasks:number;cards:number}>('/study/preferences-save',{tasks:!!p.tasks,cards:!!p.cards}));});}
 archive(){void this.run(async()=>{const data=await profileApi('/cloud/archive');const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='AERVYX-private-archive.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});}
 resetEmail(){void this.run(async()=>{await profileApi('/cloud/reset',{email:this.email.trim()});this.email='';this.message.set('Якщо акаунт існує, перевір свою пошту.');});}
 verifyEmail(){void this.run(async()=>{await profileApi('/cloud/verify',{});this.message.set('Перевір свою пошту.');});}
 password(){if(this.newPassword!==this.confirmPassword){this.message.set('Нові паролі не збігаються.');return;}void this.run(async()=>{await profileApi('/security/password',{currentPassword:this.oldPassword,newPassword:this.newPassword});await this.refresh();this.message.set('Пароль змінено. Увійди знову.');});}
 logout(){void this.run(async()=>{await profileApi('/logout',{});await this.refresh();this.message.set('Вихід виконано.');});}
}
