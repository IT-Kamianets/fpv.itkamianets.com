import {writeActiveState} from './workspace-guard';
import {Component,Input,Output,EventEmitter,ViewChild,ElementRef} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ElectronicsBench,BENCH_PARTS} from './electronics-bench';

type Mode='U'|'I'|'R';
type Wave='sine'|'square'|'triangle';
const PATTERNS=[{id:'mark-a',name:'Перші мітки',cells:[1,6,11,16]},{id:'mark-b',name:'Симетрія',cells:[0,4,7,12,15,19]},{id:'mark-c',name:'Уважність',cells:[0,2,6,8,10,14,17,19]}];
export const ELECTRONICS_TASKS=['ohm-current','ohm-measure','scope-period','scope-amplitude','sample-round','sample-paired','sample-joined','sample-irregular',...BENCH_PARTS.map(p=>'bench-'+p.id),...PATTERNS.map(p=>p.id)];
const SAMPLES=[
 {id:'round',name:'Зразок A',question:'Яку форму ти бачиш?',correct:0,choices:['Один округлий контур','Два окремі контури','Дві області, з’єднані перемичкою','Нерівний контур'],description:'На умовному зображенні є один округлий контур.'},
 {id:'paired',name:'Зразок B',question:'Як розташовані металеві області?',correct:1,choices:['Один округлий контур','Два окремі контури','Дві області, з’єднані перемичкою','Нерівний контур'],description:'Між двома областями видно окремий проміжок.'},
 {id:'joined',name:'Зразок C',question:'Яка особливість видима між областями?',correct:2,choices:['Один округлий контур','Два окремі контури','Дві області, з’єднані перемичкою','Нерівний контур'],description:'Області мають спільну видиму перемичку.'},
 {id:'irregular',name:'Зразок D',question:'Яку особливість має зовнішній край?',correct:3,choices:['Один округлий контур','Два окремі контури','Дві області, з’єднані перемичкою','Нерівний контур'],description:'Зовнішня межа має помітні нерівності.'}
];
interface Reading {mode:Mode;value:string;unit:string;v:number;r:number}
@Component({
 selector:'electronics-lab',standalone:true,imports:[CommonModule,ElectronicsBench],templateUrl:'./electronics-lab.html'
})
export class ElectronicsLab {
 @Input() done:string[]=[];
 @Output() completed=new EventEmitter<string>();
 @Output() theory=new EventEmitter<string>();
 @Input() tab:'bench'|'mark'|'meter'|'scope'|'visual'='bench'; voltage=4; resistance=4; mode:Mode='U'; frequency=1; amplitude=2; wave:Wave='sine'; span=1;
 taskFeedback:Record<string,{text:string;ok:boolean}>={};
 sampleIndex=0; selectedAnswer=-1; visualFeedback='';
 samples=SAMPLES; modes:Mode[]=['U','I','R'];
 tabs=[{id:'bench',name:'3D-стенд',icon:'⬡'},{id:'mark',name:'Тренажер міток',icon:'✦'},{id:'meter',name:'Електричні вимірювання',icon:'V'},{id:'scope',name:'Осцилограф',icon:'∿'},{id:'visual',name:'Візуальний контроль',icon:'◉'}] as const;
 parts=BENCH_PARTS;selectedPart='resistor';benchAnswer=-1;benchFeedback='';
 patterns=PATTERNS;patternIndex=0;marked:number[]=[];markTool:'mark'|'erase'='mark';markHint=-1;markFeedback='';markOk=false;cells=Array.from({length:20},(_,i)=>i);
 get total(){return ELECTRONICS_TASKS.length}
 get benchDone(){return this.parts.filter(p=>this.done.includes('bench-'+p.id)).length}
 get markDone(){return this.patterns.filter(p=>this.done.includes(p.id)).length}
 get benchPart(){return this.parts.find(p=>p.id===this.selectedPart)||this.parts[0]}
 get pattern(){return this.patterns[this.patternIndex]}
 selectPart(id:string){this.selectedPart=id;this.benchAnswer=-1;this.benchFeedback=''}
 answerBench(i:number){this.benchAnswer=i;const ok=i===this.benchPart.correct;this.benchFeedback=ok?'Правильно! '+this.benchPart.desc:'Не зовсім. Прочитай опис поняття та спробуй ще раз.';if(ok&&!this.done.includes('bench-'+this.selectedPart))this.completed.emit('bench-'+this.selectedPart)}
 selectPattern(i:number){this.patternIndex=i;this.marked=[];this.markHint=-1;this.markFeedback='';this.markOk=false;this.markTool='mark'}
 markCell(i:number){if(this.markTool==='erase')this.marked=this.marked.filter(x=>x!==i);else if(!this.marked.includes(i))this.marked=[...this.marked,i];this.markHint=-1;this.markFeedback='';this.markOk=false}
 clearMarkers(){this.marked=[];this.markHint=-1;this.markFeedback='';this.markOk=false}
 showMarkHint(){const missing=this.pattern.cells.find(i=>!this.marked.includes(i));const extra=this.marked.find(i=>!this.pattern.cells.includes(i));this.markHint=missing??extra??-1;this.markOk=false;this.markFeedback=missing!==undefined?'На виділеній клітинці бракує мітки.':extra!==undefined?'Виділена клітинка зайва у зразку.':'Зразок збігається. Перевір результат.'}
 checkMarkers(){const missing=this.pattern.cells.filter(i=>!this.marked.includes(i)).length,extra=this.marked.filter(i=>!this.pattern.cells.includes(i)).length;this.markOk=missing===0&&extra===0;this.markFeedback=this.markOk?'Зразок відтворено точно!':'Бракує міток: '+missing+'. Зайвих: '+extra+'. Порівняй зі зразком або скористайся підказкою.';if(this.markOk&&!this.done.includes(this.pattern.id))this.completed.emit(this.pattern.id)}
 private canvas?:HTMLCanvasElement;
 @ViewChild('plot') set plot(el:ElementRef<HTMLCanvasElement>|undefined){this.canvas=el?.nativeElement;this.draw()}
 get current(){return this.voltage/this.resistance}
 get power(){return this.voltage*this.current}
 get period(){return 1/this.frequency}
 get reading(){return (this.mode==='U'?this.voltage:this.mode==='I'?this.current:this.resistance).toFixed(2)}
 get unit(){return this.mode==='U'?'В':this.mode==='I'?'мА':'кΩ'}
 get modeName(){return this.mode==='U'?'Напруга':this.mode==='I'?'Струм':'Опір'}
 get sample(){return this.samples[this.sampleIndex]}
 get count(){return ELECTRONICS_TASKS.filter(id=>this.done.includes(id)).length}
 get xp(){return this.count*40}
 get meterDone(){return ['ohm-current','ohm-measure'].filter(id=>this.done.includes(id)).length}
 get scopeDone(){return ['scope-period','scope-amplitude'].filter(id=>this.done.includes(id)).length}
 get visualDone(){return SAMPLES.filter(s=>this.done.includes('sample-'+s.id)).length}
 readings:Reading[]=this.readJournal();
 private readJournal():Reading[]{try{const v=JSON.parse(localStorage.getItem('aervyx2:electronicsJournal')||'[]');return Array.isArray(v)?v.slice(0,8).filter(x=>x&&['U','I','R'].includes(x.mode)&&typeof x.value==='string'&&typeof x.v==='number'&&typeof x.r==='number'):[]}catch{return[]}}
 private saveJournal(){try{writeActiveState('aervyx2:electronicsJournal',JSON.stringify(this.readings))}catch{}}
 selectTab(id:'bench'|'mark'|'meter'|'scope'|'visual'){this.tab=id}
 changeV(value:number){this.voltage=value;this.draw()}
 changeR(value:number){this.resistance=value;this.draw()}
 changeFrequency(value:number){this.frequency=value;this.draw()}
 changeAmplitude(value:number){this.amplitude=value;this.draw()}
 changeWave(value:Wave){this.wave=value;this.draw()}
 changeSpan(value:number){this.span=value;this.draw()}
 resetMeter(){this.voltage=4;this.resistance=4;this.mode='U';this.draw()}
 resetScope(){this.frequency=1;this.amplitude=2;this.wave='sine';this.span=1;this.draw()}
 record(){this.readings=[{mode:this.mode,value:this.reading,unit:this.unit,v:this.voltage,r:this.resistance},...this.readings].slice(0,8);this.saveJournal()}
 clearJournal(){this.readings=[];this.saveJournal()}
 private result(id:string,ok:boolean,success:string,fail:string){this.taskFeedback[id]={ok,text:ok?success:fail};if(ok&&!this.done.includes(id))this.completed.emit(id)}
 checkMeterCurrent(){this.result('ohm-current',Math.abs(this.current-2)<1e-8,'Правильно! U/R = 2 мА для умовної моделі.','Поточне значення '+this.current.toFixed(2)+' мА. Спробуй змінити U або R.')}
 checkMeasurement(){this.result('ohm-measure',this.readings.some(r=>r.mode==='I'),'Показ струму збережено в журналі.','Обери режим I і натисни «Записати показ».')}
 checkPeriod(){this.result('scope-period',this.frequency===2&&this.span===1&&this.wave==='sine','На екрані два повні періоди синусоїди за 1 с.','Обери синусоїду, вікно 1 с та частоту 2 Гц.')}
 checkAmplitude(){this.result('scope-amplitude',this.frequency===4&&this.amplitude===3,'Правильно: T = 0,25 с, A = 3 В.','Зверни увагу на амплітуду та формулу T = 1/f.')}
 selectSample(i:number){this.sampleIndex=i;this.selectedAnswer=-1;this.visualFeedback=''}
 answerSample(i:number){this.selectedAnswer=i;if(i===this.sample.correct){this.visualFeedback='Правильно! '+this.sample.description;if(!this.done.includes('sample-'+this.sample.id))this.completed.emit('sample-'+this.sample.id)}else this.visualFeedback='Не зовсім. Роздивись межі видимих областей і спробуй ще раз.'}
 private draw(){if(!this.canvas)return;const c=this.canvas,ctx=c.getContext('2d');if(!ctx)return;
 const w=c.width,h=c.height,L=67,R=w-25,T=32,B=h-53,pw=R-L,ph=B-T;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#091b23';ctx.fillRect(0,0,w,h);
 const scope=this.tab==='scope';const maxY=scope?4:Math.max(1,Math.ceil(10/this.resistance));const minY=scope?-4:0;const maxX=scope?this.span:10;
 const x=(n:number)=>L+n/maxX*pw,y=(n:number)=>B-(n-minY)/(maxY-minY)*ph;
 ctx.font='18px system-ui, sans-serif';ctx.textBaseline='middle';ctx.lineWidth=1;
 for(let i=0;i<=10;i++){const xx=L+pw*i/10;ctx.strokeStyle=i%2===0?'#2b4950':'#19353e';ctx.beginPath();ctx.moveTo(xx,T);ctx.lineTo(xx,B);ctx.stroke();if(i%2===0){ctx.fillStyle='#a5c5c8';ctx.textAlign='center';ctx.fillText(scope?(maxX*i/10).toFixed(1):String(i),xx,B+20)}}
 for(let i=0;i<=8;i++){const yy=T+ph*i/8;ctx.strokeStyle=i%2===0?'#2b4950':'#19353e';ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(R,yy);ctx.stroke();if(i%2===0){ctx.fillStyle='#a5c5c8';ctx.textAlign='right';const num=maxY-(maxY-minY)*i/8;ctx.fillText(Number(num.toFixed(2)).toString(),L-9,yy)}}
 ctx.fillStyle='#b8d7d2';ctx.textAlign='left';ctx.fillText(scope?'u(t), В':'I, мА',L,15);ctx.textAlign='right';ctx.fillText(scope?'t, с':'U, В',R,h-10);
 ctx.strokeStyle='#638782';ctx.strokeRect(L,T,pw,ph);ctx.beginPath();ctx.moveTo(L,y(0));ctx.lineTo(R,y(0));ctx.stroke();
 ctx.save();ctx.beginPath();ctx.rect(L,T,pw,ph);ctx.clip();ctx.strokeStyle='#7cf4be';ctx.lineWidth=3;ctx.shadowColor='#6af4ba';ctx.shadowBlur=5;ctx.beginPath();
 for(let i=0;i<=800;i++){const val=maxX*i/800;let n=val/this.resistance;if(scope){const phase=val*this.frequency;n=this.wave==='sine'?Math.sin(2*Math.PI*phase):this.wave==='square'?(Math.sin(2*Math.PI*phase)>=0?1:-1):2/Math.PI*Math.asin(Math.sin(2*Math.PI*phase));n*=this.amplitude}const xx=x(val),yy=y(n);if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)}ctx.stroke();ctx.shadowBlur=0;
 if(!scope){const xx=x(this.voltage),yy=y(this.current);ctx.strokeStyle='#b1dbcb';ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(xx,B);ctx.lineTo(xx,yy);ctx.lineTo(L,yy);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(xx,yy,6,0,Math.PI*2);ctx.fillStyle='#edfff5';ctx.fill()}
 ctx.restore();
 }
}
