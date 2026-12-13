import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {Component,afterNextRender,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {ApiError,profileApi} from '../aervyx-profile/profile-api';

type User={id:string;displayName:string;role:'member'|'admin'};
type Session={id:string;created:number|null;expires:number;current:boolean};
type Sessions={sessions:Session[];recoveryEnabled:boolean};
type Backups={enabled:boolean;busy:boolean;files:{name:string;bytes:number;created:number}[];errors:{code:string;at:number}[]};
type ServerStatus={uptimeSeconds:number;activeSessions:number;backups:Backups};

@Component({
 selector:'app-aervyx-security',standalone:true,imports:[AervyxTranslatePipe,RouterLink,DatePipe],
 templateUrl:'./security.component.html',styleUrl:'./security.component.scss'
})
export class AervyxSecurityComponent{
 readonly user=signal<User|null>(null);
 readonly state=signal<Sessions|null>(null);
 readonly server=signal<ServerStatus|null>(null);
 readonly connection=signal<'loading'|'online'|'offline'>('loading');
 readonly busy=signal(false);
 readonly error=signal('');readonly notice=signal('');
 readonly current=signal('');readonly next=signal('');readonly confirm=signal('');
 readonly recoveryPassword=signal('');readonly code=signal('');
 readonly recoveryEmail=signal('');readonly recoveryInput=signal('');
 readonly recoveryNext=signal('');readonly recoveryConfirm=signal('');
 readonly confirmAll=signal(false);
 constructor(){afterNextRender(()=>{void this.load();});}
 private clearSecrets(){
  this.current.set('');this.next.set('');this.confirm.set('');
  this.recoveryPassword.set('');this.code.set('');this.recoveryInput.set('');
  this.recoveryNext.set('');this.recoveryConfirm.set('');this.recoveryEmail.set('');
 }
 private signedOut(message:string){
  this.user.set(null);this.state.set(null);this.server.set(null);
  this.confirmAll.set(false);this.clearSecrets();this.notice.set(message);
 }
 private report(e:unknown){
  if(e instanceof ApiError&&e.status===401){this.signedOut('Сеанс завершено. Увійди знову.');}
  else this.error.set(e instanceof Error?e.message:'Не вдалося виконати дію.');
 }
 async load(){
  this.connection.set('loading');this.error.set('');this.clearSecrets();
  try{
   const {user}=await profileApi<{user:User|null}>('/me');
   this.user.set(user);this.state.set(null);this.server.set(null);
   if(user){
    this.state.set(await profileApi<Sessions>('/security/sessions'));
    if(user.role==='admin')this.server.set(await profileApi<ServerStatus>('/admin/server-status'));
   }
   this.connection.set('online');
  }catch(e){
   this.user.set(null);this.state.set(null);this.server.set(null);
   this.connection.set(e instanceof ApiError&&e.status===401?'online':'offline');
   this.report(e);
  }
 }
 private async action(fn:()=>Promise<void>){
  if(this.busy())return;
  this.busy.set(true);this.error.set('');this.notice.set('');
  try{await fn();}catch(e){this.report(e);}finally{this.busy.set(false);}
 }
 revoke(s:Session){
  void this.action(async()=>{
   const result=await profileApi<Sessions&{signedOut:boolean}>('/security/revoke',{id:s.id});
   if(result.signedOut)this.signedOut('Ти вийшов з цього пристрою.');
   else{this.state.set(result);this.notice.set('Сеанс завершено.');}
  });
 }
 logoutAll(){
  if(!this.confirmAll())return;
  void this.action(async()=>{await profileApi('/security/logout-all',{});this.signedOut('Вихід з усіх пристроїв виконано.');});
 }
 changePassword(e:Event){
  e.preventDefault();
  if(this.next()!==this.confirm()){this.error.set('Нові паролі не збігаються.');return;}
  void this.action(async()=>{
   const body={currentPassword:this.current(),newPassword:this.next()};
   this.clearSecrets();await profileApi('/security/password',body);
   this.signedOut('Пароль змінено. Увійди з новим паролем і створи новий резервний код.');
  });
 }
 generateCode(e:Event){
  e.preventDefault();
  void this.action(async()=>{
   const currentPassword=this.recoveryPassword();this.recoveryPassword.set('');this.code.set('');
   const {code}=await profileApi<{code:string}>('/security/recovery-code',{currentPassword});
   this.code.set(code);this.state.update(s=>s?{...s,recoveryEnabled:true}:s);
   this.notice.set('Запиши новий код у безпечному місці. Старий код вже недійсний.');
  });
 }
 recover(e:Event){
  e.preventDefault();
  if(this.recoveryNext()!==this.recoveryConfirm()){this.error.set('Нові паролі не збігаються.');return;}
  void this.action(async()=>{
   const body={email:this.recoveryEmail(),code:this.recoveryInput(),newPassword:this.recoveryNext()};
   this.clearSecrets();await profileApi('/security/recover',body);
   this.signedOut('Доступ відновлено. Увійди з новим паролем. Код використано.');
  });
 }
 refreshStatus(){
  void this.action(async()=>{this.server.set(await profileApi<ServerStatus>('/admin/server-status'));});
 }
 createBackup(){
  void this.action(async()=>{
   await profileApi('/admin/create-backup',{});
   this.server.set(await profileApi<ServerStatus>('/admin/server-status'));
   this.notice.set('Резервну копію створено та перевірено.');
  });
 }
 eventName(c:string){return c==='backup_failed'?'Не вдалося створити копію':c==='prune_failed'?'Не вдалося прибрати стару копію':'Внутрішня помилка запиту';}
}
