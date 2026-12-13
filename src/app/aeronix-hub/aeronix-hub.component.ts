import {AervyxTranslatePipe,AervyxPreferences} from '../aervyx-localization/preferences.service';
import { Component, computed, signal, inject, afterNextRender } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GROUPS, PAGES, PARTS, READY_CLASSES } from './aeronix-hub.data';

import { ATLAS, RELATED } from './aeronix-atlas.data';
import { AeronixAtlasCardComponent } from './aeronix-atlas-card.component';
import { ACADEMY_PHOTOS, PHOTO_BASE, type AcademyPhoto } from '../academy-photos';
import { AcademyPhotoGalleryComponent } from '../academy-photo-gallery.component';
import { glossaryAnswer, type GlossaryAnswer } from './aeronix-assistant.data';

import { AeronixLiftoffPracticeComponent } from './aeronix-liftoff-practice.component';

type Field = 'mah'|'rps'|'volts'|'amps';
@Component({
  selector:'app-aeronix-hub', standalone:true, imports:[AervyxTranslatePipe,RouterLink,AeronixAtlasCardComponent,AcademyPhotoGalleryComponent,AeronixLiftoffPracticeComponent],
  templateUrl:'./aeronix-hub.component.html', styleUrl:'./aeronix-hub.component.scss'
})
export class AeronixHubComponent {
  readonly page = inject(ActivatedRoute).snapshot.data['page'] as string;
  readonly topic = PAGES[this.page] ?? null;
  readonly search = signal('');
  private readonly uiPrefs=inject(AervyxPreferences);
  readonly groups = computed(() => {
    const q = this.search().trim().toLocaleLowerCase('uk');
    return GROUPS.map(g => ({...g,items:g.items.filter(x => (x.title+' '+x.description+' '+this.uiPrefs.t(x.title)+' '+this.uiPrefs.t(x.description)).toLocaleLowerCase('uk').includes(q))})).filter(g=>g.items.length);
  });
  readonly picked = signal<number|null>(null);
  readonly desktop = signal(false);
  readonly steamAttempt = signal(false);
  readonly values = signal<Record<Field,string>>({mah:'1000',rps:'10',volts:'5',amps:'0.2'});
  number(field:Field):number|null {
    const raw=this.values()[field].trim().replace(',','.');
    if (!raw || !/^\d+(?:\.\d+)?$/.test(raw)) return null;
    const n=Number(raw); return Number.isFinite(n)&&n>=0&&n<=1000000?n:null;
  }
  format(n:number|null):string {
    return n===null || !Number.isFinite(n)?'—':new Intl.NumberFormat('uk-UA',{maximumFractionDigits:5}).format(n);
  }
  readonly capacity = computed(()=>{const n=this.number('mah');return n===null?null:n/1000;});
  readonly rotations = computed(()=>{const n=this.number('rps');return n===null?null:n*60;});
  readonly power = computed(()=>{const v=this.number('volts'),i=this.number('amps');return v===null||i===null?null:v*i;});
  updateField(field:Field,event:Event):void {
    this.values.update(v=>({...v,[field]:(event.target as HTMLInputElement).value}));
  }
  readonly atlas=ATLAS;
  readonly photos=ACADEMY_PHOTOS;
  photoByUrl(url:string|undefined):AcademyPhoto|undefined {return url?Object.values(this.photos).find(p=>PHOTO_BASE+p.file===url):undefined;}
  readonly assistantQuestion=signal('');
  readonly assistantReply=signal<GlossaryAnswer|null>(null);
  readonly assistantAsked=signal(false);
  readonly assistantExamples=['Що таке KV?','Що означає dBi?','Що таке VRX?','Що таке AIO?','Що таке RPM?'];
  askAssistant(question?:string):void{
    const value=(question??this.assistantQuestion()).trim().slice(0,240);
    if(!value)return;
    this.assistantQuestion.set(value);
    this.assistantReply.set(glossaryAnswer(value));
    this.assistantAsked.set(true);
  }
  readonly atlasId=signal(ATLAS[0].id);
  readonly atlasEntry=computed(()=>ATLAS.find(e=>e.id===this.atlasId())??ATLAS[0]);
  readonly atlasSearch=signal('');
  readonly filteredAtlas=computed(()=>{
    const q=this.atlasSearch().trim().toLocaleLowerCase('uk');
    return ATLAS.filter(e=>(e.title+' '+e.types.map(t=>t.name).join(' ')+' '+e.labels.map(t=>t.name).join(' ')+' '+e.brands.map(t=>t.name).join(' ')).toLocaleLowerCase('uk').includes(q));
  });
  updateAtlasSearch(value:string):void{
    this.atlasSearch.set(value);
    const results=this.filteredAtlas();
    if(results.length&&!results.some(e=>e.id===this.atlasId()))this.atlasId.set(results[0].id);
  }
  readonly related=ATLAS.filter(e=>(RELATED[this.page]??[]).includes(e.id));
  readonly parts = PARTS;
  readonly chosen=signal(0);
  readonly selections=signal<Record<string,string>>({});
  readonly activePart=computed(()=>this.parts[this.chosen()]);
  readonly activeAtlas=computed(()=>ATLAS.find(e=>e.part===this.activePart())!);
  readonly selectedType=computed(()=>this.activeAtlas().types.find(t=>t.name===this.selections()[this.activeAtlas().id]));
  readonly recorded=computed(()=>ATLAS.filter(e=>e.types.some(t=>t.name===this.selections()[e.id])).length);
  readonly saved=signal('');
  selectType(value:string):void{
    const entry=this.activeAtlas();
    if(value!==''&&!entry.types.some(t=>t.name===value))return;
    this.selections.update(prev=>({...prev,[entry.id]:value}));
    try{localStorage.setItem('aeronix-workshop-types-v1',JSON.stringify(this.selections()));this.saved.set('Збережено на цьому пристрої');}
    catch{this.saved.set('Не вдалося зберегти в браузері.');}
  }
  navigatePart(delta:number):void{
    this.chosen.update(i=>Math.min(this.parts.length-1,Math.max(0,i+delta)));
  }
  readonly recognitionIndex=signal(0);
  readonly recognitionScore=signal(0);
  readonly recognitionAnswer=signal<string|null>(null);
  readonly recognitionDone=signal(false);
  readonly recognitionEntry=computed(()=>ATLAS[this.recognitionIndex()]);
  readonly recognitionOptions=computed(()=>{
    const i=this.recognitionIndex();
    const items=[ATLAS[i],ATLAS[(i+4)%ATLAS.length],ATLAS[(i+7)%ATLAS.length]];
    const shift=i%3;return [...items.slice(shift),...items.slice(0,shift)];
  });
  answerRecognition(id:string):void{
    if(this.recognitionAnswer()!==null||this.recognitionDone())return;
    if(!this.recognitionOptions().some(e=>e.id===id))return;
    this.recognitionAnswer.set(id);if(id===this.recognitionEntry().id)this.recognitionScore.update(n=>n+1);
  }
  nextRecognition():void{
    if(this.recognitionAnswer()===null)return;
    if(this.recognitionIndex()===ATLAS.length-1){this.recognitionDone.set(true);return;}
    this.recognitionIndex.update(i=>i+1);this.recognitionAnswer.set(null);
  }
  resetRecognition():void{
    this.recognitionIndex.set(0);this.recognitionScore.set(0);this.recognitionAnswer.set(null);this.recognitionDone.set(false);
  }
  readonly readyClasses = READY_CLASSES;
  readonly interest = signal('beginner');
  readonly equipment = signal('no');
  readonly location = signal('unknown');
  readonly surveyed = signal(false);
  readonly recommendation = computed(()=>{
    if(this.equipment()==='no'||this.location()==='unknown')return {title:'Почни із симулятора',text:'Знайомся з інтерфейсом та теорією, а реальне обладнання обговори з цивільним інструктором.'};
    if(this.interest()==='race')return {title:'Спортивний клуб перегонів',text:'Звернися до організаторів: вони допоможуть визначити клас змагань і перелік схваленого обладнання.'};
    if(this.interest()==='freestyle')return {title:'Заняття з фрістайлу',text:'Обери цивільного інструктора, який допоможе перевірити обладнання й законність місця.'};
    return {title:'Початкове цивільне навчання',text:'Розглянь контрольовані заняття з готовою мікромоделлю із захистом гвинтів під наглядом інструктора.'};
  });
  setSurvey(field:'interest'|'equipment'|'location', value:string):void{
    this[field].set(value);this.surveyed.set(false);
  }
  readonly shapes=['Коло','Квадрат','Трикутник'] as const;
  readonly target=signal(0);
  readonly correctClicks=signal(0);
  readonly wrongClicks=signal(0);
  selectShape(i:number):void{
    if(i===this.target()){this.correctClicks.update(x=>x+1);this.target.set((this.target()+1+Math.floor(Math.random()*2))%3);}
    else this.wrongClicks.update(x=>x+1);
  }
  resetGame():void{this.correctClicks.set(0);this.wrongClicks.set(0);this.target.set(0);}
  constructor(){
    afterNextRender(()=>{
      this.desktop.set(!/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent) &&
        !(navigator.platform==='MacIntel' && navigator.maxTouchPoints>1) && /Windows|Macintosh|Linux/i.test(navigator.userAgent));
      try {
        const stored:unknown=JSON.parse(localStorage.getItem('aeronix-workshop-types-v1')??'{}');
        if(stored&&typeof stored==='object'){
          const result:Record<string,string>={};
          for(const entry of ATLAS){
            const name=(stored as Record<string,unknown>)[entry.id];
            if(typeof name==='string'&&entry.types.some(t=>t.name===name))result[entry.id]=name;
          }
          this.selections.set(result);
        }
      } catch {}
    });
  }
  launch():void {
    if(!this.desktop())return;
    this.steamAttempt.set(true);
    window.location.href='steam://run/410340';
  }
}
