import {Component,Input,Output,EventEmitter,OnInit,OnDestroy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ProgressData,DayTask,cleanProgress,LEVELS,AVATARS,DAILY,todayKey,datesBefore,dayLabel,dayXp,claimedCount,dailyBonus,levelInfo,currentStreak,maxStreak,updateDaily,claimDaily,achievements,emptyDay} from './progression-model';
@Component({selector:'progression-center',standalone:true,imports:[CommonModule],templateUrl:'./progression-center.html'})
export class ProgressionCenter implements OnInit,OnDestroy{
 @Input() name='Нікіта'; @Input() data:ProgressData=cleanProgress(null);
 @Input() stats={lessons:0,lessonTotal:0,electronics:0,electronicsTotal:0,solder:0,solderTotal:0,models:0,sessions:0,gameLevels:0,reaction:0,memory:0,baseXp:0,lessonXp:0,electronicsXp:0,solderXp:0,garageXp:0,trainingXp:0,legacyGameXp:0};
 @Output() dataChange=new EventEmitter<ProgressData>(); @Output() nameChange=new EventEmitter<string>(); @Output() navigate=new EventEmitter<string>();
 levels=LEVELS;avatars=AVATARS;tasks=DAILY;tab='overview';filter='all';today=todayKey();selectedDate=this.today;status=''; editing=false; draftName='';draftAvatar='jade';draftGoal='';draftTarget=3;private timer?:ReturnType<typeof setInterval>;
 tabs=[{id:'overview',title:'Огляд',icon:'▤'},{id:'achievements',title:'Досягнення',icon:'◇'},{id:'journal',title:'Щоденник',icon:'✎'},{id:'settings',title:'Профіль і цілі',icon:'⚙'}];
 ngOnInit(){this.timer=setInterval(()=>this.refreshDate(),15000)}
 ngOnDestroy(){if(this.timer)clearInterval(this.timer)}
 refreshDate(){const next=todayKey();if(next!==this.today){if(this.selectedDate===this.today)this.selectedDate=next;this.today=next}}
 get avatar(){return this.avatars.find(a=>a.id===this.data.avatar)||this.avatars[0]}
 get xp(){return this.stats.baseXp+this.bonus}get bonus(){return dailyBonus(this.data)}get rank(){return levelInfo(this.xp)}
 get awards(){return achievements(this.data)}get awardCount(){return this.awards.filter(a=>a.done).length}get visibleAwards(){return this.awards.filter(a=>this.filter==='all'||(this.filter==='done'?a.done:!a.done))}
 get activeDays(){return Object.values(this.data.days).filter(d=>claimedCount(d)>0).length}
 get streak(){return currentStreak(this.data,this.today)}get recordStreak(){return maxStreak(this.data)}
 get weekDays(){return datesBefore(this.today,7).filter(d=>claimedCount(this.data.days[d])>0).length}
 get weekPercent(){return Math.min(100,Math.round(this.weekDays/this.data.weeklyTarget*100))}
 get day(){return this.data.days[this.selectedDate]||emptyDay()}get todayCount(){return claimedCount(this.data.days[this.today])}get todayXp(){return dayXp(this.data.days[this.today])}
 get calendar(){return datesBefore(this.today,14).map(key=>({key,label:dayLabel(key),count:claimedCount(this.data.days[key]),xp:dayXp(this.data.days[key])}))}
 get dateOptions(){return [...new Set([...Object.keys(this.data.days),...datesBefore(this.today,14)])].filter(k=>k<=this.today).sort().reverse()}
 get breakdown(){return [{name:'Уроки',value:this.stats.lessonXp},{name:'Electronics Lab',value:this.stats.electronicsXp},{name:'Soldering Lab',value:this.stats.solderXp},{name:'Гараж',value:this.stats.garageXp},{name:'Ігри',value:this.stats.trainingXp+this.stats.legacyGameXp},{name:'Особистий щоденник',value:this.bonus}]}
 get sections(){const s=this.stats;return [{title:'Академія',icon:'◈',done:s.lessons,total:s.lessonTotal,page:'academy'},{title:'Electronics Lab',icon:'∿',done:s.electronics,total:s.electronicsTotal,page:'electronics-lab'},{title:'Soldering Lab',icon:'◉',done:s.solder,total:s.solderTotal,page:'soldering-lab'},{title:'Ігри',icon:'◎',done:s.gameLevels,total:15,page:'training'}]}
 percent(done:number,total:number){return total?Math.min(100,Math.round(done/total*100)):0}
 dateLabel(k:string){return dayLabel(k)+'.'+k.slice(0,4)}
 selectTab(id:string){this.refreshDate();this.tab=id;this.status='';if(id==='settings')this.beginEdit();if(id==='journal')this.selectedDate=this.today}
 selectDate(date:string){if(date>this.today)return;this.selectedDate=date;this.status='';this.tab='journal'}
 private persist(p:ProgressData){this.data=p;this.dataChange.emit(p)}
 writeTask(id:DayTask,v:string){this.refreshDate();if(this.selectedDate!==this.today)return;this.persist(updateDaily(this.data,this.today,id,v));this.status=''}
 canClaim(id:DayTask){return this.selectedDate===this.today&&!this.day.claimed.includes(id)&&this.day.text[id].trim().length>=10}
 claim(id:DayTask){this.refreshDate();if(!this.canClaim(id))return;const after=claimDaily(this.data,this.today,id);if(after===this.data)return;this.persist(after);this.status='Завдання збережено. +'+this.tasks.find(t=>t.id===id)!.xp+' XP.'}
 beginEdit(){this.draftName=this.name;this.draftAvatar=this.data.avatar;this.draftGoal=this.data.goal;this.draftTarget=this.data.weeklyTarget;this.editing=true}
 saveProfile(){const n=this.draftName.trim().slice(0,30);if(!n){this.status='Введи ім’я або псевдонім.';return}this.nameChange.emit(n);this.name=n;this.persist({...this.data,avatar:this.draftAvatar,goal:this.draftGoal.trim().slice(0,200),weeklyTarget:Math.max(1,Math.min(7,Math.round(this.draftTarget)||3))});this.status='Профіль і цілі збережено.'}
}
