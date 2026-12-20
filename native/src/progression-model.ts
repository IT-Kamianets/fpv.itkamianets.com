export const LEVELS=[
 {min:0,title:'Початківець'},{min:200,title:'Дослідник'},{min:500,title:'Учень'},{min:900,title:'Практикант'},{min:1500,title:'Ерудит'},{min:2300,title:'Експериментатор'},{min:3300,title:'Аналітик'},{min:4600,title:'Творець'},{min:6200,title:'Наставник'},{min:8200,title:'Майстер'},{min:10600,title:'Легенда AERVYX'}
];
export const AVATARS=[{id:'jade',icon:'◇',name:'Нефрит',color:'#80dfb8'},{id:'ice',icon:'✦',name:'Лід',color:'#8bcaff'},{id:'solar',icon:'☼',name:'Сонце',color:'#ffd48a'},{id:'violet',icon:'◈',name:'Аметист',color:'#c7a8fb'},{id:'coral',icon:'✳',name:'Корал',color:'#ffa9a9'},{id:'mono',icon:'◎',name:'Срібло',color:'#d0dfeb'}];
export const DAILY=[
 {id:'plan',title:'План дня',description:'Запиши, що хочеш зрозуміти або вивчити сьогодні.',placeholder:'Наприклад, розібратися з новим терміном і зробити нотатку…',xp:10,icon:'▤'},
 {id:'question',title:'Запитання дня',description:'Сформулюй власне запитання до навчального матеріалу.',placeholder:'Що саме хочу зрозуміти краще?',xp:10,icon:'?'},
 {id:'reflection',title:'Підсумок дня',description:'Опиши своїми словами один новий висновок або відкриття.',placeholder:'Сьогодні я зрозумів, що…',xp:15,icon:'✦'}
] as const;
export type DayTask=typeof DAILY[number]['id'];
export type DayEntry={text:Record<DayTask,string>,claimed:DayTask[]};
export type ProgressData={avatar:string;goal:string;weeklyTarget:number;days:Record<string,DayEntry>};
export const emptyDay=():DayEntry=>({text:{plan:'',question:'',reflection:''},claimed:[]});
export const todayKey=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function shiftDay(key:string,n:number){const d=new Date(key+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export const datesBefore=(end:string,n:number)=>Array.from({length:n},(_,i)=>shiftDay(end,i-n+1));
export const dayLabel=(key:string)=>key.slice(8,10)+'.'+key.slice(5,7);
export function cleanProgress(raw:any):ProgressData{
 const days:Record<string,DayEntry>={};
 if(raw&&raw.days&&typeof raw.days==='object')for(const [date,input] of Object.entries(raw.days) as [string,any][]){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||!input||typeof input!=='object')continue;
  const text=emptyDay().text;
  for(const task of DAILY)if(typeof input.text?.[task.id]==='string')text[task.id]=input.text[task.id].slice(0,500);
  const claimed=DAILY.filter(task=>Array.isArray(input.claimed)&&input.claimed.includes(task.id)).map(task=>task.id);
  days[date]={text,claimed};
 }
 return {avatar:AVATARS.some(a=>a.id===raw?.avatar)?raw.avatar:'jade',goal:typeof raw?.goal==='string'?raw.goal.slice(0,200):'',weeklyTarget:Number.isInteger(raw?.weeklyTarget)?Math.min(7,Math.max(1,raw.weeklyTarget)):3,days};
}
export const claimedCount=(entry?:DayEntry)=>entry?.claimed?.length||0;
export const dayXp=(entry?:DayEntry)=>DAILY.filter(t=>entry?.claimed.includes(t.id)).reduce((sum,t)=>sum+t.xp,0);
export const dailyBonus=(p:ProgressData)=>Object.values(p.days).reduce((sum,d)=>sum+dayXp(d),0);
export function levelInfo(xp:number){let index=0;while(index<LEVELS.length-1&&xp>=LEVELS[index+1].min)index++;const current=LEVELS[index],next=LEVELS[index+1];return {number:index+1,title:current.title,min:current.min,next:next?.min||null,nextTitle:next?.title||'',remaining:next?Math.max(0,next.min-xp):0,percent:next?Math.max(0,Math.min(100,Math.round((xp-current.min)/(next.min-current.min)*100))):100}}
export const currentStreak=(p:ProgressData,today:string)=>{let date=claimedCount(p.days[today])?today:shiftDay(today,-1),n=0;while(claimedCount(p.days[date])){n++;date=shiftDay(date,-1)}return n};
export const maxStreak=(p:ProgressData)=>{const all=Object.keys(p.days).filter(k=>claimedCount(p.days[k])).sort();let best=0,chain=0,last='';for(const d of all){chain=last&&shiftDay(last,1)===d?chain+1:1;best=Math.max(best,chain);last=d}return best};
export function updateDaily(p:ProgressData,key:string,id:DayTask,text:string):ProgressData{if(!DAILY.some(t=>t.id===id))return p;const entry=p.days[key]||emptyDay();return {...p,days:{...p.days,[key]:{...entry,text:{...entry.text,[id]:text.slice(0,500)}}}}}
export function claimDaily(p:ProgressData,key:string,id:DayTask):ProgressData{const entry=p.days[key]||emptyDay();if(!DAILY.some(t=>t.id===id)||entry.claimed.includes(id)||entry.text[id].trim().length<10)return p;return {...p,days:{...p.days,[key]:{...entry,claimed:[...entry.claimed,id]}}}}
export function achievements(p:ProgressData){const days=Object.values(p.days),active=days.filter(d=>claimedCount(d)).length,full=days.filter(d=>claimedCount(d)===DAILY.length).length,streak=maxStreak(p),count=(id:DayTask)=>days.filter(d=>d.claimed.includes(id)).length,bonus=dailyBonus(p);return [
 {id:'start',icon:'✦',title:'Перший крок',desc:'Заверши одне завдання щоденника.',value:active,max:1},
 {id:'plan',icon:'▤',title:'Планувальник',desc:'Склади план у три різні дні.',value:count('plan'),max:3},
 {id:'question',icon:'?',title:'Допитливість',desc:'Запиши п’ять навчальних запитань.',value:count('question'),max:5},
 {id:'reflection',icon:'✎',title:'Мої відкриття',desc:'Збережи п’ять підсумків дня.',value:count('reflection'),max:5},
 {id:'full',icon:'☼',title:'Продуктивний день',desc:'Заверши всі три завдання за день.',value:full,max:1},
 {id:'three',icon:'◇',title:'Три дні навчання',desc:'Відміться у щоденнику в три різні дні.',value:active,max:3},
 {id:'seven',icon:'◈',title:'Сім днів навчання',desc:'Накопич сім активних днів.',value:active,max:7},
 {id:'streak',icon:'ϟ',title:'Послідовність',desc:'Три активні дні поспіль.',value:streak,max:3},
 {id:'streak7',icon:'▦',title:'Стійка звичка',desc:'Сім активних днів поспіль.',value:streak,max:7},
 {id:'full5',icon:'◎',title:'П’ять повних днів',desc:'Заверши всі завдання у п’ять різних днів.',value:full,max:5},
 {id:'month',icon:'✳',title:'Місяць відкриттів',desc:'Накопич 30 активних днів.',value:active,max:30},
 {id:'xp',icon:'★',title:'Досвід щоденника',desc:'Отримай 250 XP за особисті записи.',value:bonus,max:250}
 ].map(a=>({...a,done:a.value>=a.max,percent:Math.min(100,Math.round(a.value/a.max*100))}))}
