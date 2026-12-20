import {Component,ChangeDetectorRef,inject,OnDestroy,OnInit,Output,EventEmitter} from '@angular/core';
import {CommonModule} from '@angular/common';
import {canUseAccount,validFirebaseConfig} from './account-config';

const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
type Person={displayName:string|null;email:string|null;emailVerified:boolean;uid:string};
@Component({selector:'aervyx-account',standalone:true,imports:[CommonModule],template:`
<div class="workspace account-page">
 <div class="account-shell">
  <aside class="account-brand-panel">
   <button class="account-back" type="button" (click)="guest.emit()">← До академії</button>
   <div class="account-brand-lockup"><span class="account-mark" aria-hidden="true">A</span><span><strong>AERVYX</strong><small>FPV DRONE ACADEMY</small></span></div>
   <div class="account-brand-copy">
    <h1>Твій навчальний <span>простір.</span></h1>
    <p>Створи власний акаунт або продовжуй навчання в гостьовому режимі.</p>
    <div class="account-feature"><span class="account-feature-icon" aria-hidden="true">◉</span><div><strong>Особистий профіль</strong><small>Власний нікнейм та електронна пошта.</small></div></div>
    <div class="account-feature"><span class="account-feature-icon" aria-hidden="true">◇</span><div><strong>Локальний прогрес</strong><small>XP, нотатки та досягнення поки зберігаються на пристрої.</small></div></div>
   </div>
   <div class="account-brand-footer"><span class="account-dot"></span> Офлайн-академія доступна без акаунта</div>
  </aside>
  <section class="account-auth-panel" aria-label="Вхід та реєстрація">
   <div class="account-form-title">
    <h2>{{person?'Мій акаунт':mode==='register'?'Створити акаунт':'Вхід до академії'}}</h2>
    <p>{{person?'Керуй власним акаунтом.':mode==='register'?'Обери зручний спосіб реєстрації.':'Увійди через Google або електронну пошту.'}}</p>
   </div>
   <div *ngIf="!person">
    <div class="account-tabs" role="group" aria-label="Вхід або реєстрація">
     <button type="button" [class.active]="mode==='login'" [attr.aria-pressed]="mode==='login'" [disabled]="busy" (click)="setMode('login')">Вхід</button>
     <button type="button" [class.active]="mode==='register'" [attr.aria-pressed]="mode==='register'" [disabled]="busy" (click)="setMode('register')">Реєстрація</button>
    </div>
    <button type="button" class="account-provider" [disabled]="!ready||busy" (click)="google()"><span class="account-google-mark" aria-hidden="true">G</span><span>{{mode==='register'?'Зареєструватися через Google':'Увійти через Google'}}</span><span class="account-provider-arrow" aria-hidden="true">↗</span></button>
    <div class="account-divider"><span></span><small>або електронна пошта</small><span></span></div>
    <form class="account-email-form" (submit)="submit($event)">
     <label *ngIf="mode==='register'">Нікнейм<input maxlength="40" autocomplete="nickname" placeholder="Твій нікнейм" [disabled]="!ready||busy" [value]="nickname" (input)="nickname=$any($event.target).value"></label>
     <label>Електронна пошта<input type="email" required maxlength="254" autocomplete="email" placeholder="name@example.com" [disabled]="!ready||busy" [value]="email" (input)="email=$any($event.target).value"></label>
     <label>Пароль<input type="password" required maxlength="128" [attr.autocomplete]="mode==='register'?'new-password':'current-password'" [placeholder]="mode==='register'?'Щонайменше 8 символів':'Введи пароль'" [disabled]="!ready||busy" [value]="password" (input)="password=$any($event.target).value"></label>
     <label *ngIf="mode==='register'">Повтори пароль<input type="password" required maxlength="128" autocomplete="new-password" placeholder="Повтори пароль" [disabled]="!ready||busy" [value]="confirmPassword" (input)="confirmPassword=$any($event.target).value"></label>
     <button *ngIf="mode==='login'" class="account-reset" type="button" [disabled]="!ready||busy" (click)="reset()">Забув пароль?</button>
     <button class="account-submit" type="submit" [disabled]="!ready||busy">{{busy?'Зачекай…':mode==='register'?'Зареєструватися через пошту':'Увійти через пошту'}} <span aria-hidden="true">→</span></button>
    </form>
    <div class="account-status" *ngIf="loading||!ready" role="status"><span class="account-dot"></span><span>{{loading?'Перевіряємо доступність реєстрації…':message||'Очікуємо підключення.'}}</span><button type="button" *ngIf="!loading&&supported" (click)="initialize()">Повторити</button></div>
    <p *ngIf="ready&&message" class="account-message" role="status" aria-live="polite">{{message}}</p>
    <button class="account-guest" type="button" [disabled]="busy" (click)="guest.emit()">Продовжити без реєстрації <span aria-hidden="true">→</span></button>
    <small class="account-privacy">Вхід захищено Firebase Authentication. Пароль не зберігається в локальному профілі академії.</small>
   </div>
   <div *ngIf="ready&&person">
    <div class="account-identity"><div class="account-avatar">{{(person.displayName||person.email||'A').slice(0,1).toUpperCase()}}</div><div><h3>{{person.displayName||'Користувач AERVYX'}}</h3><p>{{person.email}}</p><small>{{person.emailVerified?'Пошта підтверджена':'Пошта ще не підтверджена'}}</small></div></div>
    <div *ngIf="!person.emailVerified" class="account-actions"><button [disabled]="busy" (click)="verify()">Надіслати лист підтвердження</button><button [disabled]="busy" (click)="refresh()">Перевірити підтвердження</button></div>
    <div class="account-actions"><button class="account-submit" (click)="guest.emit()">До академії</button><button class="account-guest" [disabled]="busy" (click)="logout()">Вийти</button></div>
    <p *ngIf="message" class="account-message" role="status" aria-live="polite">{{message}}</p>
   </div>
  </section>
 </div>
</div>`})
export class AervyxAccount implements OnInit,OnDestroy{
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
   if(!this.supported){this.message='Офлайн-режим. Обліковий запис тут не потрібний.';return}
   const response=await fetch('./assets/firebase-config.json',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error('config');
   const config=validFirebaseConfig(await response.json());
   if(!config){this.message='Реєстрація очікує підключення Firebase. Навчання доступне без акаунта.';return}
   const appURL=SDK+'firebase-app.js', authURL=SDK+'firebase-auth.js';
   const [app,api]=await Promise.all([import(appURL),import(authURL)]);
   if(this.destroyed)return;
   const name='aervyx-web-account';
   const existing=app.getApps().find((item:any)=>item.name===name);
   this.api=api;this.auth=api.getAuth(existing||app.initializeApp(config,name));
   await api.setPersistence(this.auth,api.browserSessionPersistence);
   if(this.destroyed)return;
   this.unsub=api.onAuthStateChanged(this.auth,(p:Person|null)=>{this.person=p;this.ready=true;this.loading=false;this.changed()},()=>{this.ready=false;this.message='Не вдалося відновити сесію.';this.loading=false;this.changed()});
  }catch{this.message='Не вдалося підключити Firebase. Перевір підключення і налаштування.'}
  finally{this.loading=false;this.changed()}
 }
 setMode(mode:'login'|'register'){this.mode=mode;this.password='';this.confirmPassword='';if(this.ready)this.message=''}
 private async run(action:()=>Promise<void>){
  if(!this.ready||this.busy||this.destroyed)return;
  this.busy=true;this.message='';this.changed();
  try{await action()}catch(error:any){
   const messages:Record<string,string>={'auth/invalid-email':'Перевір формат електронної пошти.','auth/weak-password':'Пароль занадто слабкий.','auth/invalid-credential':'Неправильна пошта або пароль.','auth/email-already-in-use':'Не вдалося створити акаунт. Спробуй вхід або відновлення пароля.','auth/operation-not-allowed':'Цей спосіб входу ще не увімкнено в Firebase.','auth/unauthorized-domain':'Домен не додано до дозволених доменів Firebase.','auth/popup-closed-by-user':'Вікно Google закрито.','auth/popup-blocked':'Дозволь спливне вікно входу або скористайся поштою.','auth/network-request-failed':'Немає підключення до Firebase.','auth/too-many-requests':'Забагато спроб. Спробуй пізніше.'};
   this.message=messages[error?.code]||'Не вдалося виконати дію. Спробуй ще раз.';
  }finally{this.busy=false;this.password='';this.confirmPassword='';this.changed()}
 }
 submit(event:Event){event.preventDefault();const email=this.email.trim(),password=this.password;
  if(!email||!password)return;
  if(this.mode==='register'&&(password.length<8||password!==this.confirmPassword)){this.message='Пароль має містити щонайменше 8 символів і збігатися з повтором.';return}
  void this.run(async()=>{
   if(this.mode==='register'){
    const credential=await this.api.createUserWithEmailAndPassword(this.auth,email,password);
    if(this.nickname.trim())try{await this.api.updateProfile(credential.user,{displayName:this.nickname.trim().slice(0,40)})}catch{}
    this.person=this.auth.currentUser;
    try{await this.api.sendEmailVerification(credential.user);this.message='Акаунт створено. Перевір пошту.'}catch{this.message='Акаунт створено. Запроси лист підтвердження.'}
   }else{await this.api.signInWithEmailAndPassword(this.auth,email,password);this.message='Вхід виконано.'}
  });
 }
 google(){void this.run(async()=>{await this.api.signInWithPopup(this.auth,new this.api.GoogleAuthProvider());this.message='Вхід виконано.'})}
 reset(){const email=this.email.trim();if(!email){this.message='Спочатку введи пошту.';return}void this.run(async()=>{try{await this.api.sendPasswordResetEmail(this.auth,email)}catch(e:any){if(e?.code!=='auth/user-not-found')throw e}this.message='Якщо для пошти є акаунт, ти отримаєш лист із відновленням.'})}
 verify(){void this.run(async()=>{if(!this.auth.currentUser)return;await this.api.sendEmailVerification(this.auth.currentUser);this.message='Лист надіслано.'})}
 refresh(){void this.run(async()=>{if(!this.auth.currentUser)return;await this.api.reload(this.auth.currentUser);this.person=this.auth.currentUser;this.message=this.person?.emailVerified?'Пошту підтверджено.':'Пошта ще не підтверджена.'})}
 logout(){void this.run(async()=>{await this.api.signOut(this.auth);this.person=null;this.message='Вихід виконано.'})}
}
