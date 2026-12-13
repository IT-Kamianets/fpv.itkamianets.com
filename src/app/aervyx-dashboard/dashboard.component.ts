import {AervyxStudyRemindersComponent} from '../aervyx-final/study-reminders.component';
import {Component,afterNextRender,computed,signal,inject,DestroyRef} from '@angular/core';
import {RouterLink} from '@angular/router';
import {AervyxPreferences,AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {ApiError,profileApi,ProfileDetails} from '../aervyx-profile/profile-api';
import {Stats,Day,percentage,levelProgress,dayTotal,chartScale,activeDayCount,unlocked,chartDate} from './dashboard-model';

type User={id:string;displayName:string;role:'member'|'admin'};
type Pages={available:boolean;items:{path:string;savedAt:number}[]};
type Snapshot={user:User;profile:ProfileDetails;stats:Stats;pages:Pages};
@Component({
 selector:'app-aervyx-dashboard',standalone:true,imports:[RouterLink,AervyxTranslatePipe,AervyxStudyRemindersComponent],
 templateUrl:'./dashboard.component.html',styleUrl:'./dashboard.component.scss'
})
export class AervyxDashboardComponent{
 readonly prefs=inject(AervyxPreferences);
 private readonly destroy=inject(DestroyRef);
 readonly data=signal<Snapshot|null>(null);
 readonly phase=signal<'loading'|'guest'|'ready'|'error'>('loading');
 readonly refreshed=signal<number|null>(null);
 private generation=0;
 readonly progress=computed(()=>{const s=this.data()?.stats;return s?.available?percentage(s.read,s.lessons):null;});
 readonly level=computed(()=>this.data()?levelProgress(this.data()!.stats):null);
 readonly awards=computed(()=>unlocked(this.data()?.stats.awards??[]));
 readonly maxDaily=computed(()=>chartScale(this.data()?.stats.days??[]));
 readonly activeDays=computed(()=>activeDayCount(this.data()?.stats.days??[]));
 readonly savedLessons=computed(()=>this.data()?.profile.lessons.filter(x=>x.bookmarked).slice(0,3)??[]);
 constructor(){
  this.destroy.onDestroy(()=>{this.generation++;});
  afterNextRender(()=>{this.prefs.init();void this.load();});
 }
 async load(){
  const generation=++this.generation;
  this.phase.set('loading');this.data.set(null);this.refreshed.set(null);
  try{
   const initial=await profileApi<{user:User|null}>('/me');
   if(generation!==this.generation)return;
   if(!initial.user){this.phase.set('guest');return;}
   const [profile,stats,pages]=await Promise.all([
    profileApi<ProfileDetails>('/profile-details'),profileApi<Stats>('/learning-stats'),profileApi<Pages>('/library-pages')
   ]);
   // Verify identity did not change during the parallel requests.
   const final=await profileApi<{user:User|null}>('/me');
   if(generation!==this.generation)return;
   if(!final.user||final.user.id!==initial.user.id){this.phase.set('guest');return;}
   this.data.set({user:final.user,profile,stats,pages});
   this.refreshed.set(Date.now());this.phase.set('ready');
  }catch(e){
   if(generation!==this.generation)return;
   this.data.set(null);
   this.phase.set(e instanceof ApiError&&e.status===401?'guest':'error');
  }
 }
 count(d:Day){return dayTotal(d);}
 barHeight(value:number){return Math.max(0,value)*100/this.maxDaily();}
 day(d:Day,long=false){return chartDate(d.date,this.prefs.language(),long?'long':'short');}
 percent(n:number|null){return n===null?'—':this.number(n)+'%';}
 number(n:number){return new Intl.NumberFormat(this.prefs.language()).format(n);}
 time(n:number){return new Intl.DateTimeFormat(this.prefs.language(),{hour:'2-digit',minute:'2-digit'}).format(n);}
}
