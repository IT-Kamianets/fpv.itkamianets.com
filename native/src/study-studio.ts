import {requestMaterials,CloudMaterials} from './cloud-materials';
import {Component,Input,Output,EventEmitter,HostListener} from '@angular/core';
import {writeActiveState} from './workspace-guard';
import {CommonModule} from '@angular/common';
import {BUILTIN_STUDY,TOPICS,newMaterial,saveMaterial,StudyMaterial,MATERIAL_LIMIT,assertMaterialSnapshot} from './study-materials';
@Component({selector:'study-studio',standalone:true,imports:[CommonModule],template:`
<div class="workspace study-workspace">
 <div class="welcome"><div><h1>Студія матеріалів</h1><p>Загальна освіта: власні конспекти та короткі перевірки знань.</p></div><button class="primary" [disabled]="busy||(cloudMode&&!cloudData)||editing" (click)="create()">+ Новий матеріал</button></div>
 <div class="panel studio-storage"><div><strong>Керування матеріалами</strong><p>{{cloudMode?'Приватне сховище облікового запису':'Локальний профіль · без передавання на сервер'}}</p></div><div class="study-actions"><button [class.active]="!cloudMode" [disabled]="busy||editing" (click)="local()">Локально</button></div></div><p role="status" *ngIf="storageStatus">{{storageStatus}}</p>
 <div class="study-grid" [attr.aria-busy]="busy"><section class="panel study-list"><h3>Мої матеріали · {{activeItems.length}} / {{limit}}</h3>
 <label>Пошук<input [value]="query" (input)="query=$any($event.target).value" placeholder="Назва або тема"></label>
 <p *ngIf="!own.length&&!busy&&(!cloudMode||cloudData)">Немає матеріалів за цим запитом.</p>
 <button class="study-item" *ngFor="let m of own" [disabled]="busy||editing" (click)="open(m,true)"><strong>{{m.title}}</strong><small>{{m.topic}} · Мій конспект</small></button>
 <h3>Мініуроки академії</h3><button class="study-item" *ngFor="let m of examples" [disabled]="busy||editing" (click)="open(m,false)"><strong>{{m.title}}</strong><small>{{m.topic}}</small></button>
 </section><section class="panel study-content">
 <div *ngIf="!draft"><h2>Обери матеріал</h2><p>Мініуроки можна читати й проходити перевірку. Власні матеріали зберігаються у вибраному сховищі.</p></div>
 <ng-container *ngIf="draft as d">
 <div class="study-head"><h2>{{editing?'Редактор матеріалу':d.title}}</h2><button *ngIf="editable&&!editing" [disabled]="busy||(cloudMode&&!cloudData)" (click)="edit()">Редагувати</button></div>
 <ng-container *ngIf="editing;else practice"><fieldset [disabled]="busy" class="studio-editor">
 <label>Назва<input maxlength="100" [value]="d.title" (input)="d.title=$any($event.target).value"></label>
 <label>Тема<select [value]="d.topic" (change)="d.topic=$any($event.target).value"><option *ngFor="let t of topics" [value]="t">{{t}}</option></select></label>
 <label>Текст конспекту<textarea maxlength="6000" rows="8" [value]="d.body" (input)="d.body=$any($event.target).value"></textarea></label>
 <label>Запитання<input maxlength="240" [value]="d.question" (input)="d.question=$any($event.target).value"></label>
 <label *ngFor="let n of [0,1,2]">Відповідь {{n+1}}<input maxlength="160" [value]="d.answers[n]" (input)="d.answers[n]=$any($event.target).value"></label>
 <label>Правильна відповідь<select [value]="d.correct" (change)="d.correct=+$any($event.target).value"><option *ngFor="let n of [0,1,2]" [value]="n">{{n+1}}</option></select></label>
 <label>Пояснення правильної відповіді<textarea maxlength="500" rows="3" [value]="d.explanation" (input)="d.explanation=$any($event.target).value"></textarea></label>
 <div class="study-actions"><button class="primary" [disabled]="busy" (click)="commit()">{{cloudMode?'Зберегти в хмарі':'Зберегти'}}</button><button [disabled]="busy" (click)="copyDraft()">Копіювати чернетку</button><button [disabled]="busy" (click)="cancel()">Скасувати зміни</button></div>
 </fieldset></ng-container>
 <ng-template #practice><p class="study-topic">{{d.topic}}</p><p class="study-body">{{d.body}}</p><h3>Самоперевірка</h3><p>{{d.question}}</p><div class="study-answers"><button *ngFor="let a of d.answers;index as i" (click)="answer=i" [class.active]="answer===i">{{a}}</button></div><p role="status" *ngIf="answer>=0">{{answer===d.correct?'Правильно! '+d.explanation:'Спробуй ще раз.'}}</p><button *ngIf="answer>=0" (click)="answer=-1">Повторити</button><div *ngIf="editable" class="study-remove"><button *ngIf="!confirmRemove" (click)="confirmRemove=true">Видалити мій матеріал</button><ng-container *ngIf="confirmRemove"><p>Видалити цей матеріал із вибраного сховища?</p><button [disabled]="busy" (click)="remove()">Так, видалити</button><button (click)="confirmRemove=false">Скасувати</button></ng-container></div></ng-template>
 </ng-container><p class="backup-status" role="status" *ngIf="message">{{message}}</p>
 </section></div>
 <p class="study-note">Хмарна панель працює лише з власними матеріалами облікового запису. Локальні чернетки не передаються автоматично. Матеріали не публікуються для інших.</p>
</div>`})
export class StudyStudio{
 @Input() items:StudyMaterial[]=[];@Output() itemsChange=new EventEmitter<StudyMaterial[]>();
 topics=TOPICS;limit=MATERIAL_LIMIT;query='';draft:StudyMaterial|null=null;editing=false;editable=false;message='';answer=-1;confirmRemove=false;
 cloudMode=false;cloudData:CloudMaterials|null=null;busy=false;storageStatus='';
 get activeItems(){return this.cloudMode?(this.cloudData?.items??[]):this.items}
 local(){if(this.busy||this.editing)return;this.cloudMode=false;this.draft=null;this.message='';this.storageStatus=''}
 get own(){return this.activeItems.filter(x=>this.match(x))}get examples(){return BUILTIN_STUDY.filter(x=>this.match(x))}
 private match(x:StudyMaterial){return (x.title+' '+x.topic).toLocaleLowerCase('uk').includes(this.query.trim().toLocaleLowerCase('uk'))}
 private clone(x:StudyMaterial):StudyMaterial{return {...x,answers:[...x.answers]}}
 create(){this.draft=newMaterial(crypto.randomUUID());this.editing=true;this.editable=true;this.message='';this.answer=-1;this.confirmRemove=false}
 open(x:StudyMaterial,own:boolean){this.draft=this.clone(x);this.editing=false;this.editable=own;this.message='';this.answer=-1;this.confirmRemove=false}
 edit(){this.editing=true;this.message=''}
 cancel(){const old=this.activeItems.find(m=>m.id===this.draft?.id);if(old)this.open(old,true);else{this.draft=null;this.editing=false;this.message=''}}
 @HostListener('window:beforeunload',['$event'])
 warnUnsaved(event:BeforeUnloadEvent){if(this.editing||this.busy){event.preventDefault();event.returnValue=''}}
 async copyDraft(){if(!this.draft)return;try{await navigator.clipboard.writeText(JSON.stringify(this.draft,null,2));this.message='Чернетку скопійовано як текст JSON.'}catch{this.message='Копіювання недоступне. Виділи та скопіюй текст полів вручну.'}}
 private async store(next:StudyMaterial[]){
  if(this.cloudMode){if(!this.cloudData)throw Error('Спершу завантаж хмарний список.');this.cloudData=await requestMaterials({revision:this.cloudData.revision,items:next})}
  else{assertMaterialSnapshot(localStorage.getItem('aervyx2:studyMaterials'),this.items);writeActiveState('aervyx2:studyMaterials',JSON.stringify(next));this.itemsChange.emit(next)}
 }
 async commit(){if(!this.draft||this.busy)return;this.busy=true;try{const next=saveMaterial(this.activeItems,this.draft);await this.store(next);this.open(next[0],true);this.message='Матеріал збережено.'}catch(e){this.message=(e as Error).message}finally{this.busy=false}}
 async remove(){if(!this.draft||!this.editable||!this.confirmRemove||this.busy)return;this.busy=true;try{const next=this.activeItems.filter(m=>m.id!==this.draft!.id);await this.store(next);this.draft=null;this.confirmRemove=false;this.message='Матеріал видалено.'}catch(e){this.message=(e as Error).message}finally{this.busy=false}}
}
