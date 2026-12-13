import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {Component,afterNextRender,computed,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {profileApi} from '../aervyx-profile/profile-api';
type Award={id:string;name:string;description:string;icon:string;goal:number;current:number;earnedAt:number|null;available:boolean};
type Day={date:string;read:number;bookmarks:number;quiz:number};
type Stats={read:number;bookmarks:number;lessons:number;right:number;questions:number;xp:number;available:boolean;level:{number:number;name:string;base:number;next:number|null;nextName:string|null};awards:Award[];days:Day[];activeDays:number};
@Component({
 selector:'app-aervyx-learning-stats',
 standalone:true,
 imports:[AervyxTranslatePipe,DatePipe,RouterLink],
 templateUrl:'./learning-stats.component.html',
 styleUrl:'./learning-stats.component.scss'
})
export class AervyxLearningStatsComponent {
 readonly data=signal<Stats|null>(null);
 readonly loading=signal(true);
 readonly error=signal('');
 readonly filter=signal<'all'|'earned'|'locked'>('all');
 readonly earned=computed(()=>this.data()?.awards.filter(a=>a.earnedAt!==null).length??0);
 readonly shown=computed(()=>(this.data()?.awards??[]).filter(a=>this.filter()==='all'||(this.filter()==='earned'?a.earnedAt!==null:a.earnedAt===null)));
 readonly levelPercent=computed(()=>{const d=this.data();if(!d)return 0;const l=d.level;return l.next===null?100:Math.min(100,Math.round((d.xp-l.base)*100/(l.next-l.base)));});
 readonly maxDaily=computed(()=>Math.max(1,...(this.data()?.days??[]).map(d=>d.read+d.bookmarks+d.quiz)));
 constructor(){afterNextRender(()=>void this.load());}
 async load(){this.loading.set(true);this.error.set('');try{this.data.set(await profileApi<Stats>('/learning-stats'));}catch(e){this.error.set(e instanceof Error?e.message:'Статистика недоступна.');}finally{this.loading.set(false);}}
 total(d:Day){return d.read+d.bookmarks+d.quiz;}
 glyph(a:Award){return ({book:'▤',progress:'◐',check:'✓',bookmark:'☆',star:'★',award:'◆'} as Record<string,string>)[a.icon]||'◆';}
}
