import {afterNextRender, Component, computed, signal} from '@angular/core';
import {PRACTICE_TASKS, STAGES, STORAGE_KEY, LEGACY_KEY, readPractice, type PracticeState, type Stage} from './aeronix-liftoff-practice.data';

@Component({
  selector:'app-aeronix-liftoff-practice',
  standalone:true,
  templateUrl:'./aeronix-liftoff-practice.component.html',
  styleUrl:'./aeronix-liftoff-practice.component.scss'
})
export class AeronixLiftoffPracticeComponent{
  readonly tasks=PRACTICE_TASKS;
  readonly stages=STAGES;
  readonly state=signal<PracticeState>({done:[],notes:{}});
  readonly stage=signal<Stage|'all'>('all');
  readonly pending=signal(false);
  readonly storageMessage=signal('');
  readonly count=computed(()=>this.state().done.length);
  readonly percent=computed(()=>Math.round(this.count()*100/this.tasks.length));
  readonly visible=computed(()=>this.tasks.filter(t=>(this.stage()==='all'||t.stage===this.stage())&&(!this.pending()||!this.state().done.includes(t.id))));
  readonly progressByStage=computed(()=>this.stages.map(s=>({...s,total:this.tasks.filter(t=>t.stage===s.id).length,done:this.tasks.filter(t=>t.stage===s.id&&this.state().done.includes(t.id)).length})));
  constructor(){
    afterNextRender(()=>{
      try{
        this.state.set(readPractice(localStorage.getItem(STORAGE_KEY),localStorage.getItem(LEGACY_KEY)));
      }catch{this.storageMessage.set('Локальне збереження недоступне. Прогрес діє до закриття сторінки.');}
    });
  }
  private persist():void{
    try{
      localStorage.setItem(STORAGE_KEY,JSON.stringify(this.state()));
      this.storageMessage.set('Збережено на цьому пристрої.');
    }catch{this.storageMessage.set('Збереження недоступне. Прогрес тимчасовий.');}
  }
  toggle(id:string):void{
    if(!this.tasks.some(t=>t.id===id))return;
    this.state.update(x=>({...x,done:x.done.includes(id)?x.done.filter(k=>k!==id):[...x.done,id]}));
    this.persist();
  }
  saveNote(id:string,event:Event):void{
    if(!this.tasks.some(t=>t.id===id))return;
    const value=(event.target as HTMLTextAreaElement).value.slice(0,800);
    this.state.update(x=>({...x,notes:{...x.notes,[id]:value}}));
    this.persist();
  }
}
