import {Injectable,signal} from '@angular/core';
export type AervyxTheme='dark'|'light'|'system';
@Injectable({providedIn:'root'})
export class AervyxThemeService{
 private initialized=false;
 readonly choice=signal<AervyxTheme>('system');
 readonly theme=signal<'dark'|'light'>('dark');
 init(){
  if(this.initialized||typeof window==='undefined')return;this.initialized=true;
  try{const saved=localStorage.getItem('aeronix-theme');if(saved==='light'||saved==='dark'||saved==='system')this.choice.set(saved);}catch{}
  this.apply();window.matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>this.apply());
 }
 private apply(){const c=this.choice();this.theme.set(c==='system'?(typeof window!=='undefined'&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):c);}
 set(c:AervyxTheme){this.choice.set(c);this.apply();try{localStorage.setItem('aeronix-theme',c);}catch{}}
}
