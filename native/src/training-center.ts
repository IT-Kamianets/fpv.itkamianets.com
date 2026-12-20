import {Component,Input,Output,EventEmitter,OnChanges,OnDestroy,OnInit,SimpleChanges} from '@angular/core';
import {CommonModule} from '@angular/common';
export type GameId='reaction'|'memory'|'focus'|'logic'|'schulte';
type TabId=GameId|'analytics';
export const TRAINING_LAYOUTS=['auto','compact','standard'] as const;
export type TrainingLayout=typeof TRAINING_LAYOUTS[number];
export function validTrainingLayout(v:unknown):v is TrainingLayout{return TRAINING_LAYOUTS.includes(v as TrainingLayout)}
export function compactTrainingLayout(mode:TrainingLayout,shortScreen:boolean){return mode==='compact'||(mode==='auto'&&shortScreen)}
export type Difficulty='easy'|'normal'|'hard';
export interface TrainingSession {game:GameId;difficulty:Difficulty;value:number;unit:string;errors:number;hints:number;rounds:number;at:number;note:string}
export const TRAINING_XP=50;
export const GAME_IDS:GameId[]=['reaction','memory','focus','logic','schulte'];
export const LEVEL_IDS:Difficulty[]=['easy','normal','hard'];
export const LEVELS=[{id:'easy' as Difficulty,name:'Легкий',desc:'Короткий формат'},{id:'normal' as Difficulty,name:'Середній',desc:'Стандартна сесія'},{id:'hard' as Difficulty,name:'Складний',desc:'Розширена сесія'}];
export function validSession(v:any):v is TrainingSession{return v&&GAME_IDS.includes(v.game)&&LEVEL_IDS.includes(v.difficulty)&&Number.isFinite(v.value)&&v.value>=0&&Number.isFinite(v.at)&&Number.isFinite(v.errors)&&Number.isFinite(v.hints)&&Number.isFinite(v.rounds)&&typeof v.unit==='string'&&typeof v.note==='string'}
interface GameInfo {id:GameId;icon:string;title:string;uk:string;desc:string;metric:string;unit:string;lower:boolean;rules:string[];example:string;resultText:string}
export const GAMES:GameInfo[]=[
 {id:'reaction',icon:'ϟ',title:'Reaction',uk:'Реакція',desc:'Кольоровий сигнал і натискання',metric:'Медіана часу',unit:'мс',lower:true,rules:['Натисни «Почати сесію».','Поки поле каже «Зачекай», не натискай.','Коли з’явиться зелений сигнал із текстом «Натисни», натисни на поле.','Після кожної спроби переглянь час і переходь до наступної.'],example:'У пробному режимі сигнал з’являється після випадкової паузи. Передчасне натискання додає помилку, але не потрапляє в розрахунок медіани.',resultText:'Медіана — середній за порядком результат після сортування часу всіх валідних спроб. Браузер, екран і пристрій можуть впливати на вимірювання.'},
 {id:'memory',icon:'▦',title:'Memory',uk:'Пам’ять',desc:'Повтори послідовність клітинок',metric:'Найдовша послідовність',unit:'ел.',lower:false,rules:['Почни сесію й спостерігай, які клітинки підсвічуються.','Дочекайся тексту «Повтори послідовність».','Натискай клітинки в тому ж порядку.','Якщо збився — переглянь розбір і переходь до наступного раунду.'],example:'Засвітилися клітинки 2, 5, 1. Після показу натисни саме 2, потім 5, потім 1. Клітинки можуть повторюватися.',resultText:'Результат — найдовша правильно відтворена послідовність у сесії. Підказки записуються окремо; попередній рекорд оновлюється лише за раунд без підказки.'},
 {id:'focus',icon:'◉',title:'Focus',uk:'Увага',desc:'Знайди інший геометричний символ',metric:'Безпомилкові завдання',unit:'%',lower:false,rules:['У кожній сітці один символ відрізняється від решти.','Натисни відмінний символ, орієнтуйся на форму, а не на колір.','Якщо відповідь помилкова, можеш спробувати ще раз або відкрити підказку.','Завдання зараховується безпомилковим, якщо не використано підказки й не було помилок.'],example:'Якщо всі клітинки містять кола, крім однієї з квадратом, обери квадрат.',resultText:'Підсумок — відсоток завдань, розв’язаних з першої спроби без підказки. Немає обмеження часу.'},
 {id:'logic',icon:'◇',title:'Logic',uk:'Логіка',desc:'Числові закономірності й задачі',metric:'Безпомилкові завдання',unit:'%',lower:false,rules:['Прочитай числову послідовність або коротку задачу.','Спробуй визначити закономірність і обери один із варіантів.','Якщо не виходить — скористайся підказкою.','Після правильної відповіді прочитай пояснення, потім переходь до наступної.'],example:'2, 4, 6, 8, ? — кожен наступний елемент більший на 2. Відповідь: 10.',resultText:'Результат — частка задач, правильно виконаних з першої спроби без підказки. Варіанти й пояснення належать до конкретної навчальної закономірності.'},
 {id:'schulte',icon:'▤',title:'Schulte',uk:'Таблиця Шульте',desc:'Числа у випадковому порядку',metric:'Тривалість',unit:'с',lower:true,rules:['Після початку числа з’являються у випадковій сітці.','Натискай їх по черзі: 1, 2, 3 і так далі.','Помилковий вибір не змінює потрібне число.','Коли знайдеш останнє число, побачиш тривалість, помилки й підказки.'],example:'У сітці 3×3 спочатку знайди 1, потім 2, і продовжуй до 9. Можеш грати без поспіху.',resultText:'Час характеризує конкретну гру, розмір таблиці й пристрій. Порівнюй результати лише на одному рівні складності; помилки й підказки є окремими показниками.'}
];
type Puzzle={sequence:string;prompt:string;choices:string[];answer:string;hint:string;explanation:string};
const puzzle=(sequence:string,choices:string[],answer:string,hint:string,explanation:string,prompt='Яке число продовжує послідовність?'):Puzzle=>({sequence,choices,answer,hint,explanation,prompt});
const PUZZLES:Record<Difficulty,Puzzle[]>={
 easy:[
 puzzle('3 · 6 · 9 · 12 · ?',['14','15','18','16'],'15','Порівняй сусідні числа.','Кожний крок додає 3: 12+3=15.'),
 puzzle('12 · 10 · 8 · 6 · ?',['2','5','4','8'],'4','Знайди сталу різницю.','Від попереднього числа віднімають 2: 6−2=4.'),
 puzzle('1 · 2 · 4 · 8 · ?',['10','12','16','20'],'16','Кожен новий член є подвоєним.','8×2=16.'),
 puzzle('5 · 10 · 15 · 20 · ?',['24','25','30','35'],'25','Додається та сама величина.','20+5=25.'),
 puzzle('1 · 4 · 7 · 10 · ?',['12','14','13','15'],'13','Різниця між сусідніми дорівнює 3.','10+3=13.'),
 puzzle('9 · 9 · 9 · 9 · ?',['0','3','10','9'],'9','Усі члени тут однакові.','Це стала послідовність зі значенням 9.')
 ],
 normal:[
 puzzle('1 · 4 · 9 · 16 · ?',['20','25','24','36'],'25','Це квадрати послідовних натуральних чисел.','1², 2², 3², 4², далі 5²=25.'),
 puzzle('2 · 5 · 11 · 23 · ?',['35','46','47','48'],'47','Помнож попереднє на 2 і додай 1.','23×2+1=47.'),
 puzzle('1 · 1 · 2 · 3 · 5 · ?',['7','8','10','11'],'8','Додай два попередні числа.','3+5=8; правило Фібоначчі.'),
 puzzle('2 · 7 · 4 · 9 · 6 · ?',['8','10','11','12'],'11','Подивись окремо на непарні й парні позиції.','Непарні: 2,4,6; парні: 7,9,11.'),
 puzzle('27 · 9 · 3 · 1 · ?',['0','1/2','1/3','3'],'1/3','Щоразу ділимо на однакове число.','1/3 — наступне після 1 при діленні на 3.'),
 puzzle('3 · 6 · 12 · 24 · ?',['36','42','48','54'],'48','Відношення сусідніх членів стало.','Кожне число помножене на 2.')
 ],
 hard:[
 puzzle('2 · 6 · 12 · 20 · 30 · ?',['36','40','42','44'],'42','Різниці: 4,6,8,10. Яка наступна?','Наступна різниця 12, отже 30+12=42. Це n(n+1).'),
 puzzle('1 · 8 · 27 · 64 · ?',['100','121','125','128'],'125','Числа можна подати як n³.','5³=125.'),
 puzzle('1 · 3 · 6 · 10 · 15 · ?',['19','20','21','24'],'21','Додаються 2,3,4,5…','Додаємо 6: 15+6=21.'),
 puzzle('4 · 7 · 13 · 25 · 49 · ?',['85','96','97','98'],'97','Різниці подвоюються.','3,6,12,24, далі 48. 49+48=97.'),
 puzzle('8 · 4 · 12 · 6 · 18 · ?',['8','9','12','27'],'9','Чергування ділення на 2 та множення на 3.','18/2=9.'),
 puzzle('A=1, B=0; NOT(A AND B) = ?',['0','1','2','−1'],'1','Спочатку AND, потім NOT.','1 AND 0 = 0, заперечення 0 дорівнює 1.','Обчисли значення логічного виразу.')
 ]
};
const symbols=[{char:'●',name:'Коло'},{char:'■',name:'Квадрат'},{char:'▲',name:'Трикутник'},{char:'◆',name:'Ромб'},{char:'✚',name:'Хрест'}];
const shuffle=<T>(arr:T[])=>{const out=[...arr];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
const median=(a:number[])=>{const s=[...a].sort((x,y)=>x-y);const i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
const formatted=(value:number)=>Number(value.toFixed(1)).toLocaleString('uk-UA',{maximumFractionDigits:1});
@Component({selector:'training-center',standalone:true,imports:[CommonModule],templateUrl:'./training-center.html'})
export class TrainingCenter implements OnInit,OnChanges,OnDestroy{
 @Input() layout:TrainingLayout='auto'; @Output() layoutChange=new EventEmitter<TrainingLayout>();
 private screenQuery?:MediaQueryList;shortScreen=false;
 get compactLayout(){return compactTrainingLayout(this.layout,this.shortScreen)}
 private syncScreen=()=>{this.shortScreen=this.screenQuery?.matches??false};
 setLayout(value:unknown){if(validTrainingLayout(value)){this.layout=value;if(this.compactLayout)this.how=false;this.layoutChange.emit(value)}}
 @Input() initialGame='reaction';@Input() history:TrainingSession[]=[];@Input() awards:string[]=[];@Input() totalSessions=0;@Input() reactionBest=0;@Input() memoryBest=0;
 @Output() session=new EventEmitter<TrainingSession>();@Output() reactionRecord=new EventEmitter<number>();@Output() memoryRecord=new EventEmitter<number>();
 games=GAMES;levels=LEVELS;tab:TabId='reaction';level:Difficulty='normal';how=true;state:'idle'|'waiting'|'ready'|'early'|'paused'|'show'|'input'|'roundDone'|'finished'='idle';round=1;roundMax=5;errors=0;hints=0;clean=0;roundErrors=0;roundHints=0;feedback='';help='';currentValue=0;result?:TrainingSession;earned=0;
 reactionTimes:number[]=[]; private signalAt=0;memoryCells=Array.from({length:9},(_,i)=>i);memoryPattern:number[]=[];memoryInput:number[]=[];lit=-1;hinted=-1;bestLength=0;focusItems:{char:string;name:string}[]=[];odd=-1;badCell=-1;logicQueue:Puzzle[]=[];selectedAnswer='';schulte:number[]=[];nextNumber=1;schulteFound:number[]=[];elapsed=0;private startedAt=0;
 analyticsGame:GameId='reaction';analyticsLevel:Difficulty='normal';private timers:ReturnType<typeof setTimeout>[]=[];private clock?:ReturnType<typeof setInterval>;private destroyed=false;
 get game(){return GAMES.find(x=>x.id===this.tab)||GAMES[0]}get levelInfo(){return LEVELS.find(x=>x.id===this.level)!}get levelIndex(){return LEVEL_IDS.indexOf(this.level)}get running(){return this.state!=='idle'&&this.state!=='finished'}get size(){return this.levelIndex+3}get puzzle(){return this.logicQueue[this.round-1]}
 get currentRecord(){const a=this.history.filter(x=>x.game===this.game.id&&x.difficulty===this.level);return a.length?formatted(this.game.lower?Math.min(...a.map(x=>x.value)):Math.max(...a.map(x=>x.value)))+' '+this.game.unit:'—'}
 get completeCount(){return this.awards.length}get analyticsInfo(){return GAMES.find(g=>g.id===this.analyticsGame)!}
 get filteredHistory(){return this.history.filter(x=>x.game===this.analyticsGame&&x.difficulty===this.analyticsLevel)}
 get analyticsBest(){const a=this.filteredHistory;return a.length?formatted(this.analyticsInfo.lower?Math.min(...a.map(x=>x.value)):Math.max(...a.map(x=>x.value))):'—'}
 get analyticsAvg(){const a=this.filteredHistory;return a.length?formatted(a.reduce((n,x)=>n+x.value,0)/a.length):'—'}
 get chartHistory(){return this.filteredHistory.slice(0,8).reverse()}get chartMax(){return Math.max(1,...this.chartHistory.map(x=>x.value))}
 get canHint(){return this.state==='input'&&(this.tab==='memory'||this.tab==='focus'||this.tab==='logic'||this.tab==='schulte')}
 get rewardKey(){return this.game.id+':'+this.level}get reactionLast(){return this.reactionTimes[this.reactionTimes.length-1]||0}
 format(v:number){return formatted(v)}date(t:number){return new Date(t).toLocaleString('uk-UA',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}levelName(v:Difficulty){return LEVELS.find(l=>l.id===v)?.name||v}
 gameName(id:GameId){return GAMES.find(x=>x.id===id)?.uk||id}
 private later(fn:()=>void,ms:number){this.timers.push(setTimeout(()=>{if(!this.destroyed)fn()},ms))}
 private clearTimers(){this.timers.forEach(clearTimeout);this.timers=[];if(this.clock)clearInterval(this.clock);this.clock=undefined}
 ngOnInit(){if(typeof matchMedia==='function'){this.screenQuery=matchMedia('(max-height: 900px), (max-width: 650px)');this.syncScreen();if(this.compactLayout)this.how=false;this.screenQuery.addEventListener('change',this.syncScreen)}document.addEventListener('visibilitychange',this.onVisibility)}
 ngOnChanges(c:SimpleChanges){if(c['initialGame']&&GAME_IDS.includes(this.initialGame as GameId)){this.select(this.initialGame as GameId)}}
 ngOnDestroy(){this.screenQuery?.removeEventListener('change',this.syncScreen);this.destroyed=true;this.clearTimers();document.removeEventListener('visibilitychange',this.onVisibility)}
 private onVisibility=()=>{if(!document.hidden)return;if(this.tab==='reaction'&&(this.state==='waiting'||this.state==='ready')){this.clearTimers();this.state='paused';this.feedback='Вкладка була прихована. Спроба не врахована.'}if(this.tab==='memory'&&this.state==='show'){this.clearTimers();this.lit=-1;this.state='paused';this.feedback='Показ перервано. Повтори цей раунд.'}}
 select(t:TabId){if(this.tab===t)return;this.reset();this.tab=t;this.how=!this.compactLayout}
 setLevel(l:Difficulty){if(this.level===l)return;this.reset();this.level=l}
 reset(){this.clearTimers();this.state='idle';this.round=1;this.errors=0;this.hints=0;this.clean=0;this.roundErrors=0;this.roundHints=0;this.feedback='';this.help='';this.currentValue=0;this.result=undefined;this.earned=0;this.reactionTimes=[];this.memoryPattern=[];this.memoryInput=[];this.bestLength=0;this.lit=-1;this.hinted=-1;this.focusItems=[];this.odd=-1;this.badCell=-1;this.logicQueue=[];this.selectedAnswer='';this.schulte=[];this.schulteFound=[];this.nextNumber=1;this.elapsed=0;}
 start(){this.reset();this.roundMax=this.tab==='reaction'?[3,5,7][this.levelIndex]:this.tab==='memory'?3:this.tab==='schulte'?1:5;
  if(this.tab==='reaction'){this.reactionWait();return}
  if(this.tab==='memory'){this.nextMemory();return}
  if(this.tab==='focus'){this.nextFocus();return}
  if(this.tab==='logic'){this.logicQueue=shuffle(PUZZLES[this.level]).slice(0,this.roundMax).map(x=>({...x,choices:shuffle(x.choices)}));this.state='input';return}
  if(this.tab==='schulte'){this.schulte=shuffle(Array.from({length:this.size*this.size},(_,i)=>i+1));this.state='input';this.startedAt=performance.now();this.clock=setInterval(()=>{this.elapsed=Math.max(0,(performance.now()-this.startedAt)/1000)},200)}
 }
 reactionWait(){this.clearTimers();this.state='waiting';this.feedback='';this.later(()=>{this.signalAt=performance.now();this.state='ready'},1000+Math.random()*2200)}
 react(){if(this.state==='idle'){this.start();return}if(this.state==='waiting'){this.clearTimers();this.errors++;this.state='early';this.feedback='Натискання було до сигналу. Ця спроба не вимірюється.';return}if(this.state==='ready'){const ms=Math.round(performance.now()-this.signalAt);this.reactionTimes=[...this.reactionTimes,ms];if(ms>0)this.reactionRecord.emit(ms);this.currentValue=ms;this.state='roundDone';this.feedback='Зафіксовано '+ms+' мс.';return}if(this.state==='early'||this.state==='paused')this.reactionWait()}
 nextReaction(){if(this.reactionTimes.length>=this.roundMax){this.finish(Math.round(median(this.reactionTimes)),'мс','Валідних спроб: '+this.reactionTimes.length+'; найменший час '+Math.min(...this.reactionTimes)+' мс.');return}this.round++;this.reactionWait()}
 private nextMemory(){this.clearTimers();this.lit=-1;this.hinted=-1;this.memoryInput=[];this.roundErrors=0;this.roundHints=0;this.feedback='';this.help='';const length=2+this.levelIndex+this.round-1;this.memoryPattern=Array.from({length},()=>Math.floor(Math.random()*9));this.playMemory()}
 playMemory(){this.clearTimers();this.lit=-1;this.hinted=-1;this.memoryInput=[];this.state='show';this.feedback='Дивись на послідовність.';this.memoryPattern.forEach((v,i)=>{this.later(()=>this.lit=v,i*900+320);this.later(()=>this.lit=-1,i*900+850)});this.later(()=>{this.lit=-1;this.state='input';this.feedback='Повтори послідовність.'},this.memoryPattern.length*900+200)}
 memoryClick(i:number){if(this.state!=='input')return;this.hinted=-1;this.help='';if(i!==this.memoryPattern[this.memoryInput.length]){this.errors++;this.roundErrors++;this.state='roundDone';this.feedback='Раунд завершено. Правильна послідовність: '+this.memoryPattern.map(x=>x+1).join(' · ')+'.';return}this.memoryInput=[...this.memoryInput,i];if(this.memoryInput.length===this.memoryPattern.length){this.bestLength=Math.max(this.bestLength,this.memoryPattern.length);if(!this.roundHints){this.clean++;this.memoryRecord.emit(this.memoryPattern.length)}this.state='roundDone';this.feedback='Правильно! Відтворено '+this.memoryPattern.length+' елементів.'}}
 nextMemoryRound(){if(this.round>=this.roundMax){this.finish(this.bestLength,'ел.','Без підказки розв’язано '+this.clean+' із '+this.roundMax+' раундів.');return}this.round++;this.nextMemory()}
 private nextFocus(){this.roundErrors=0;this.roundHints=0;this.feedback='Знайди відмінний символ.';this.help='';this.badCell=-1;this.hinted=-1;const [base,diff]=shuffle(symbols);const n=this.size*this.size;this.odd=Math.floor(Math.random()*n);this.focusItems=Array.from({length:n},(_,i)=>i===this.odd?diff:base);this.state='input'}
 focusClick(i:number){if(this.state!=='input')return;if(i!==this.odd){this.errors++;this.roundErrors++;this.badCell=i;this.feedback='Цей символ повторюється. Порівняй форми й спробуй ще раз.';return}if(!this.roundErrors&&!this.roundHints)this.clean++;this.state='roundDone';this.feedback='Правильно: '+this.focusItems[i].name.toLowerCase()+' відрізняється від решти.';this.hinted=i}
 nextFocusRound(){if(this.round>=this.roundMax){this.finish(this.clean/this.roundMax*100,'%','Безпомилково й без підказок: '+this.clean+' з '+this.roundMax+'.');return}this.round++;this.nextFocus()}
 chooseLogic(choice:string){if(this.state!=='input'||!this.puzzle)return;this.selectedAnswer=choice;if(choice!==this.puzzle.answer){this.errors++;this.roundErrors++;this.feedback='Не зовсім. Спробуй знайти закономірність або відкрий підказку.';return}if(!this.roundErrors&&!this.roundHints)this.clean++;this.state='roundDone';this.feedback=this.puzzle.explanation}
 nextLogicRound(){if(this.round>=this.roundMax){this.finish(this.clean/this.roundMax*100,'%','З першої спроби без підказок: '+this.clean+' із '+this.roundMax+'.');return}this.round++;this.roundErrors=0;this.roundHints=0;this.selectedAnswer='';this.feedback='';this.help='';this.state='input'}
 schulteClick(n:number){if(this.state!=='input')return;if(n!==this.nextNumber){this.errors++;this.feedback='Зараз потрібно число '+this.nextNumber+'.';return}this.schulteFound=[...this.schulteFound,n];this.hinted=-1;this.help='';this.feedback='';this.nextNumber++;if(this.nextNumber>this.schulte.length){this.elapsed=(performance.now()-this.startedAt)/1000;this.finish(Math.round(this.elapsed*10)/10,'с','Знайдено всі '+this.schulte.length+' чисел. Помилки й підказки враховано окремо.')}}
 showHint(){if(this.tab==='reaction'){this.help='Чекай саме на текст «Натисни». Не потрібна здогадка, коли сигнал з’явиться.';return}if(!this.canHint)return;if(!this.help){this.hints++;this.roundHints++}if(this.tab==='memory'){this.hinted=this.memoryPattern[this.memoryInput.length];this.help='Наступна клітинка: '+(this.hinted+1)+'.'}if(this.tab==='focus'){this.hinted=this.odd;this.help='Порівняй виділений символ з іншими.'}if(this.tab==='logic'){this.help=this.puzzle.hint}if(this.tab==='schulte'){this.hinted=this.nextNumber;this.help='Знайдено підказку для числа '+this.nextNumber+'.'}}
 finish(value:number,unit:string,note:string){this.clearTimers();const info=this.game;const key=info.id+':'+this.level;this.earned=this.awards.includes(key)?0:TRAINING_XP;this.result={game:info.id,difficulty:this.level,value,unit,errors:this.errors,hints:this.hints,rounds:this.roundMax,at:Date.now(),note};this.state='finished';this.feedback='';this.help='';this.session.emit(this.result)}
 toAnalytics(){const g=this.game.id;this.analyticsGame=g;this.analyticsLevel=this.level;this.select('analytics')}
}
