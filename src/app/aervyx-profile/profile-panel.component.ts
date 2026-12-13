import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {Component,afterNextRender,computed,output,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {profileApi,ProfileDetails,Color} from './profile-api';

@Component({
 selector:'app-aervyx-profile-panel',
 standalone:true,
 imports:[AervyxTranslatePipe,DatePipe,RouterLink],
 templateUrl:'./profile-panel.component.html',
 styleUrl:'./profile-panel.component.scss'
})
export class AervyxProfilePanelComponent{
 readonly displayNameChange=output<string>();
 readonly data=signal<ProfileDetails|null>(null);
 readonly loading=signal(true);
 readonly error=signal('');
 readonly message=signal('');
 readonly busy=signal(false);
 readonly name=signal('');
 readonly color=signal<Color>('mint');
 readonly editing=signal(false);
 readonly filter=signal<'all'|'done'|'bookmarked'>('all');
 readonly query=signal('');
 readonly colors: {id:Color;label:string}[]=[{id:'mint',label:'Зелений'},{id:'blue',label:'Синій'},{id:'amber',label:'Жовтий'},{id:'rose',label:'Рожевий'}];
 readonly total=computed(()=>this.data()?.lessons.length??0);
 readonly done=computed(()=>this.data()?.lessons.filter(l=>l.done).length??0);
 readonly bookmarks=computed(()=>this.data()?.lessons.filter(l=>l.bookmarked).length??0);
 readonly percent=computed(()=>this.total()?Math.round(this.done()*100/this.total()):0);
 readonly shown=computed(()=>{
  const q=this.query().trim().toLocaleLowerCase('uk');
  return (this.data()?.lessons??[]).filter(l=>(this.filter()==='all'||(this.filter()==='done'?l.done:l.bookmarked))&&(!q||(l.title+' '+l.courseTitle).toLocaleLowerCase('uk').includes(q)));
 });
 constructor(){afterNextRender(()=>void this.load());}
 async load(){
  this.loading.set(true);this.error.set('');
  try{const d=await profileApi<ProfileDetails>('/profile-details');this.store(d);}
  catch(e){this.error.set(e instanceof Error?e.message:'Профіль недоступний.');}
  finally{this.loading.set(false);}
 }
 private store(d:ProfileDetails){this.data.set(d);this.name.set(d.profile.displayName);this.color.set(d.profile.avatar);}
 begin(){const p=this.data()?.profile;if(!p)return;this.name.set(p.displayName);this.color.set(p.avatar);this.editing.set(true);this.message.set('');}
 async save(e:Event){
  e.preventDefault();if(this.busy())return;
  this.busy.set(true);this.error.set('');this.message.set('');
  try{const d=await profileApi<ProfileDetails>('/profile-details',{displayName:this.name().trim(),avatar:this.color()});this.store(d);this.editing.set(false);this.displayNameChange.emit(d.profile.displayName);this.message.set('Профіль оновлено.');}
  catch(e){this.error.set(e instanceof Error?e.message:'Не вдалося зберегти.');}
  finally{this.busy.set(false);}
 }
 activityLabel(kind:string){return ({profile:'Профіль оновлено',done:'Урок позначено прочитаним',undone:'Позначку читання знято',bookmarked:'Додано у закладки',unbookmarked:'Видалено із закладок'} as Record<string,string>)[kind]||'Запис оновлено';}
}
