import {Component,ChangeDetectorRef,inject,OnDestroy,OnInit,Output,EventEmitter} from '@angular/core';
import {CommonModule} from '@angular/common';
import {canUseAccount,validFirebaseConfig} from './account-config';

const SDK='./auth-client.js';
type Person={displayName:string|null;email:string|null;emailVerified:boolean;uid:string};
@Component({selector:'aervyx-account',standalone:true,imports:[CommonModule],template:`
<div class="workspace account-page">
 <div class="welcome"><div><p class="eyebrow">AERVYX ACCOUNT</p><h1>Обліковий запис<span class="accent">.</span></h1><p>Вхід до академії або навчання без реєстрації.</p></div></div>
 <div class="account-grid">
  <section class="panel account-card">
   <h2>{{person?'Мій акаунт':mode==='register'?'Створити акаунт':'Вхід'}}</h2>
   <p *ngIf="loading" role="status">Перевіряємо доступність реєстрації…</p>
   <div *ngIf="!loading&&!ready">
    <p>{{message}}</p><button class="primary" (click)="guest.emit()">Продовжити без акаунта</button>
    <button *ngIf="supported" (click)="initialize()">Спробувати знову</button>
   </div>
   <div *ngIf="ready&&!person">
    <div class="account-tabs" role="group" aria-label="Режим входу">
     <button [class.active]="mode==='login'" [attr.aria-pressed]="mode==='login'" [disabled]="busy" (click)="setMode('login')">Вхід</button>
     <button [class.active]="mode==='register'" [attr.aria-pressed]="mode==='register'" [disabled]="busy" (click)="setMode('register')">Реєстрація</button>
    </div>
    <p *ngIf="local" class="notice49">Локальний акаунт на цьому ПК. Використай окремий тестовий пароль. Листи не надсилаються.</p>
    <form (submit)="submit($event)">
     <label *ngIf="mode==='register'">Нікнейм<input placeholder="Ім’я в академії" maxlength="40" autocomplete="nickname" [value]="nickname" (input)="nickname=$any($event.target).value"></label>
     <label>Електронна пошта<input name="email" type="email" placeholder="pilot@example.com" required maxlength="254" autocomplete="email" [value]="email" (input)="email=$any($event.target).value"></label>
     <label>Пароль<input [attr.minlength]="mode==='register'?8:null" [placeholder]="mode==='register'?'Від 8 символів':'Твій пароль'" name="password" type="password" required maxlength="128" [attr.autocomplete]="mode==='register'?'new-password':'current-password'" [value]="password" (input)="password=$any($event.target).value"></label>
     <label *ngIf="mode==='register'">Повтори пароль<input name="confirmation" type="password" required maxlength="128" autocomplete="new-password" [value]="confirmPassword" (input)="confirmPassword=$any($event.target).value"></label>
     <button class="primary" type="submit" [disabled]="busy">{{busy?'Зачекай…':mode==='register'?'Зареєструватися':'Увійти'}}</button>
    </form>
    <div class="account-actions"><button *ngIf="!local" [disabled]="busy" (click)="google()">Увійти через Google</button><button *ngIf="!local" [disabled]="busy" (click)="reset()">Забув пароль?</button><button [disabled]="busy" (click)="guest.emit()">Продовжити як гість</button></div>
    <small *ngIf="!local&&mode==='register'">Реєстрація створює онлайн-акаунт AERVYX у Firebase. На вказану адресу надійде лист для підтвердження.</small>
   </div>
   <div *ngIf="ready&&person">
     <div class="account-identity"><div class="account-avatar">{{(person.displayName||person.email||'A').slice(0,1).toUpperCase()}}</div><div><h3>{{person.displayName||'Користувач AERVYX'}}</h3><p>{{person.email}}</p><small *ngIf="local">Локальний акаунт</small><small *ngIf="!local">{{person.emailVerified?'Пошта підтверджена':'Пошта ще не підтверджена'}}</small></div></div>
     <div *ngIf="!local&&!person.emailVerified" class="account-actions"><button [disabled]="busy" (click)="verify()">Надіслати лист підтвердження</button><button [disabled]="busy" (click)="refresh()">Перевірити підтвердження</button></div>
     <div class="account-actions"><button class="primary" (click)="guest.emit()">До академії</button><button [disabled]="busy" (click)="logout()">Вийти</button></div>
   </div>
   <p *ngIf="ready&&message" class="account-message" role="status" aria-live="polite">{{message}}</p>
  </section>
  <section class="panel account-info"><h3>Твій навчальний простір</h3><p>{{local?'Акаунт зберігається на цьому ПК й доступний після перезапуску сервера. Реєстрація на сайті буде окремою.':ready?'Обліковим записом керує Firebase. Вхід діє в поточній вкладці. Локальний акаунт із попередньої версії потрібно зареєструвати окремо.':'Для онлайн-акаунта потрібне підключення до Firebase.'}}</p><h3>Локальний прогрес</h3><p>Прогрес і нотатки спільні для цього профілю браузера. Вихід з акаунта їх не приховує. Синхронізацію ще не підключено.</p><h3>Android та Windows</h3><p>Офлайн-версії працюють без акаунта. Для входу відкрий вебверсію академії.</p></section>
 </div>
</div>`})
export class AervyxAccount implements OnInit,OnDestroy{
 @Output() identity=new EventEmitter<string>();
 local=false;
 private identify(user:Person|null){this.person=user;this.identity.emit(user?.displayName||user?.email?.split('@')[0]||'')}
 private async requestLocal(action:string,fields:Record<string,string>={}){
  const key='aervyx-session49';
  const res=await fetch('/api/local-account',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token:sessionStorage.getItem(key),...fields})});
  if(!res.ok)throw {code:res.status===409?'auth/email-already-in-use':res.status===429?'auth/too-many-requests':res.status===401?'auth/invalid-credential':'auth/network-request-failed'};
  const data=await res.json();
  if(data.token)sessionStorage.setItem(key,data.token);
  else if(!data.user)sessionStorage.removeItem(key);
  this.identify(data.user||null);
  return data;
 }
 @Output() guest=new EventEmitter<void>();
 private cd=inject(ChangeDetectorRef);
 private auth:any;private api:any;private unsub?:()=>void;private destroyed=false;
 supported=canUseAccount(location.hostname,location.protocol);
 loading=true;ready=false;busy=false;person:Person|null=null;mode:'login'|'register'='register';
 email='';nickname='';password='';confirmPassword='';message='';
 ngOnInit(){void this.initialize()}
 ngOnDestroy(){this.destroyed=true;this.unsub?.();this.password='';this.confirmPassword=''}
 private changed(){if(!this.destroyed)this.cd.markForCheck()}
 async initialize(){
  if(this.busy||this.ready||this.destroyed)return;
  this.loading=true;this.message='';this.changed();
  try{
   if(!this.supported){this.message='Щоб зареєструватися на ПК, запусти START_PREVIEW.bat із розпакованого проєкту. У цьому файлі доступний гостьовий режим.';return}
   const response=await fetch('./assets/firebase-config.json',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error('config');
   const config=validFirebaseConfig(await response.json());
   if(!config&&location.hostname==='127.0.0.1'&&location.protocol==='http:'){
    try{const session=await this.requestLocal('session');if(session.local===true){this.local=true;this.ready=true;return}}catch{}
   }
   if(!config){this.message='Реєстрація очікує підключення Firebase. Навчання доступне без акаунта.';return}
   const api:typeof import('./auth-client')=await import(SDK);
   if(this.destroyed)return;
   const name='aervyx-web-account';
   const existing=api.getApps().find((item:any)=>item.name===name);
   this.api=api;this.auth=api.getAuth(existing||api.initializeApp(config,name));
   await api.setPersistence(this.auth,api.browserSessionPersistence);
   await this.auth.authStateReady();
   if(this.destroyed)return;
   this.identify(this.auth.currentUser);this.ready=true;
   this.unsub=api.onAuthStateChanged(this.auth,(p:Person|null)=>{this.identify(p);this.ready=true;this.loading=false;this.changed()},()=>{this.ready=false;this.message='Не вдалося відновити сесію.';this.loading=false;this.changed()});
  }catch{this.message='Не вдалося підключити Firebase. Перевір інтернет і дозвіл на збереження даних у браузері.'}
  finally{this.loading=false;this.changed()}
 }
 setMode(mode:'login'|'register'){this.mode=mode;this.password='';this.confirmPassword='';this.message=''}
 private async run(action:()=>Promise<void>){
  if(!this.ready||this.busy||this.destroyed)return;
  this.busy=true;this.message='';this.changed();
  try{await action()}catch(error:any){
   const messages:Record<string,string>={'auth/configuration-not-found':'Потрібно активувати Authentication у Firebase.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.':'Не вдалося підключити проєкт Firebase.',
    'auth/invalid-api-key':'Перевір налаштування вебзастосунку Firebase.',
    'auth/invalid-email':'Перевір формат електронної пошти.','auth/weak-password':'Пароль занадто слабкий.','auth/invalid-credential':'Неправильна пошта або пароль.','auth/email-already-in-use':'Не вдалося створити акаунт. Спробуй вхід або відновлення пароля.','auth/operation-not-allowed':'Цей спосіб входу ще не увімкнено в Firebase.','auth/unauthorized-domain':'Домен не додано до дозволених доменів Firebase.','auth/popup-closed-by-user':'Вікно Google закрито.','auth/popup-blocked':'Дозволь спливне вікно входу або скористайся поштою.','auth/network-request-failed':'Немає підключення до Firebase.','auth/too-many-requests':'Забагато спроб. Спробуй пізніше.'};
   this.message=this.local&&error?.code==='auth/network-request-failed'?'Перевір, чи запущено локальний сервер AERVYX.':this.local&&error?.code==='auth/email-already-in-use'?'Ця пошта вже зареєстрована на ПК. Вибери «Вхід».':messages[error?.code]||'Не вдалося виконати дію. Спробуй ще раз.';
  }finally{this.busy=false;this.password='';this.confirmPassword='';this.changed()}
 }
 submit(event:Event){event.preventDefault();const email=this.email.trim(),password=this.password;
  if(!this.ready||this.busy||!email||!password)return;
  if(this.mode==='register'&&(password.length<8||password!==this.confirmPassword)){this.message='Пароль має містити щонайменше 8 символів і збігатися з повтором.';return}
  void this.run(async()=>{
   if(this.local){
    await this.requestLocal(this.mode,{email,password,nickname:this.nickname});
    this.message=this.mode==='register'?'Локальний акаунт створено.':'Вхід виконано.';
    return;
   }
   if(this.mode==='register'){
    const credential=await this.api.createUserWithEmailAndPassword(this.auth,email,password);
    if(this.nickname.trim())try{await this.api.updateProfile(credential.user,{displayName:this.nickname.trim().slice(0,40)})}catch{}
    this.identify(this.auth.currentUser);
    try{await this.api.sendEmailVerification(credential.user);this.message='Акаунт створено. Перевір пошту.'}catch{this.message='Акаунт створено. Запроси лист підтвердження.'}
   }else{await this.api.signInWithEmailAndPassword(this.auth,email,password);this.message='Вхід виконано.'}
  });
 }
 google(){void this.run(async()=>{await this.api.signInWithPopup(this.auth,new this.api.GoogleAuthProvider());this.message='Вхід виконано.'})}
 reset(){const email=this.email.trim();if(!email){this.message='Спочатку введи пошту.';return}void this.run(async()=>{try{await this.api.sendPasswordResetEmail(this.auth,email)}catch(e:any){if(e?.code!=='auth/user-not-found')throw e}this.message='Якщо для пошти є акаунт, ти отримаєш лист із відновленням.'})}
 verify(){void this.run(async()=>{if(!this.auth.currentUser)return;await this.api.sendEmailVerification(this.auth.currentUser);this.message='Лист надіслано.'})}
 refresh(){void this.run(async()=>{if(!this.auth.currentUser)return;await this.api.reload(this.auth.currentUser);this.identify(this.auth.currentUser);this.message=this.auth.currentUser?.emailVerified?'Пошту підтверджено.':'Пошта ще не підтверджена.'})}
 logout(){void this.run(async()=>{if(this.local)await this.requestLocal('logout');else await this.api.signOut(this.auth);this.identify(null);this.message='Вихід виконано.'})}
}
