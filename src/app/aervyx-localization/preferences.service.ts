import {Injectable,computed,signal,Pipe,PipeTransform,inject} from '@angular/core';
import {DEFAULTS,STORAGE_KEY,LANGUAGES,parsePreferences,translate,Preferences,Language,TextSize,isLanguage} from './locale-core';

@Injectable({providedIn:'root'})
export class AervyxPreferences{
 private initialized=false;
 private readonly data=signal<Preferences>({...DEFAULTS});
 readonly value=this.data.asReadonly();
 readonly language=computed(()=>this.value().language);
 readonly languages=LANGUAGES;
 init(){
  if(this.initialized||typeof window==='undefined')return;
  this.initialized=true;
  try{this.data.set(parsePreferences(JSON.parse(localStorage.getItem(STORAGE_KEY)||'null')));}catch{}
  this.apply();
 }
 private apply(){
  if(typeof document==='undefined')return;
  const d=document.documentElement,p=this.value();
  d.lang=p.language;d.dataset['aervyxText']=p.textSize;d.dataset['aervyxMotion']=p.reduceMotion?'reduced':'normal';
 }
 private change(next:Preferences){
  this.data.set(parsePreferences(next));this.apply();
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(this.value()));}catch{}
 }
 setLanguage(language:unknown){if(isLanguage(language))this.change({...this.value(),language});}
 setTextSize(textSize:TextSize){this.change({...this.value(),textSize});}
 setMotion(reduceMotion:boolean){this.change({...this.value(),reduceMotion});}
 reset(){this.change({...DEFAULTS});}
 t(text:string|null|undefined){return translate(text,this.language());}
}
@Pipe({name:'aervyxT',standalone:true,pure:false})
export class AervyxTranslatePipe implements PipeTransform{
 private readonly prefs=inject(AervyxPreferences);
 transform(text:string|null|undefined):string{return this.prefs.t(text);}
}
