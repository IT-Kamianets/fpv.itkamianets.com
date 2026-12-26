import {writeActiveState} from './workspace-guard';
import {readState} from './local-state';
import {volume} from './volume';
export const groups=['Практичні','Лабораторні','Експерименти','Головоломки','Проєкти','Домашні','Ситуації','Іспити','Задачі','Запитання'];
import {counts} from './check38';
export const topics=['Сила струму','Напруга','Опір','Потужність','Енергія','Період','Частота','Масштаб','Середнє','Зміна у %'];
const units:Record<string,string[]>={'мА':['ма','ma','a','а'],'В':['в','v','мв','mv'],'Ом':['ом','ω','ком','kω'],'мВт':['мвт','mw','вт','w'],'Дж':['дж','j','кдж','kj'],'мс':['мс','ms','с','s'],'Гц':['гц','hz','кгц','khz'],'см':['см','cm','м','m'],'%':['%']};
export function parseValue(v:string,u:string){
 let m=v.toLowerCase().replace(/\s+/g,'').replace(',','.').match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))([^\d.]*)$/);
 if(!m)return NaN;let i=m[2]?units[u].indexOf(m[2]):0;
 return i<0?NaN:Number(m[1])*(i<2?1:u==='см'?100:1000)
}
export function problem(n:number){
 const i=n%10,k=Math.floor(n/10),v=5+k%25,r=1+Math.floor(k/25),a=2+k%20,b=3+Math.floor(k/20),z=a*b;
 const rows:[string,string,number,string][]=[
 [v+' В, '+r+' кОм. Який струм у колі?','мА',v/r,'I = U / R. Якщо опір у кОм, результат у мА.'],
 [a+' мА проходять через '+b+' кОм. Знайди напругу.','В',z,'U = I × R. Мілі та кіло взаємно компенсуються.'],
 [z+' В, '+a+' мА. Визнач опір.','Ом',b*1000,'R = U / I. Переведи мА в А.'],
 [a+' В і '+b+' мА. Яка потужність?','мВт',z,'P = U × I. Вольти на міліампери дають мілівати.'],
 ['Лампа потужністю '+a+' Вт працює '+b+' с. Скільки енергії спожито?','Дж',z,'E = P × t. Один ват дорівнює джоулю за секунду.'],
 ['На графіку '+a+' повних циклів за '+z+' мс. Визнач період.','мс',b,'Поділи тривалість запису на число циклів.'],
 ['За '+b+' с зафіксовано '+z+' коливань. Яка частота?','Гц',a,'Частота — кількість коливань за секунду.'],
 ['На схемі '+a+' см, масштаб 1 до '+b+'. Яка реальна довжина?','см',z,'Помнож довжину на знаменник масштабу.'],
 ['Три покази вольтметра — '+a+', '+b+' і '+(a+b)+' В. Знайди середнє.','В',2*(a+b)/3,'Склади три значення і поділи на три.'],
 ['Значення зросло зі '+(100*b)+' до '+(100*b+z)+'. На скільки відсотків?','%',a,'Поділи приріст на початкове значення й помнож на 100.']];
 const [text,unit,answer,hint]=rows[i];return {text,unit,answer,hint,title:topics[i]}
}
export class Practice{
 d=readState('practice38',{g:0,i:0,step:0,note:'',samples:[],records:{}});
 totals=counts;topics=topics;view=this.d.step;
 advance(n:number){if(n>this.d.step)this.step(n);this.view=n;this.val=this.result=''}
 get needs(){return [1,2,4].includes(this.d.g)}
 get task(){return ['Обери формулу та підстав значення.','Запиши обчислене значення як еталон. Опиши, яким приладом або способом можна його перевірити.','Передбач результат. Зміни перший параметр удвічі та поясни різницю у звіті. У поле відповіді введи початковий результат.','Знайди результат подумки, потім перевір обчислення.','Створи мініпроєкт. Склади таблицю для трьох наборів даних і запиши висновок. Для перевірки введи результат першого набору.','Самостійна робота. Окремо занотуй одиниці та хід розрахунку.','Ти перевіряєш протокол учня. У записі пропущено результат. Віднови його за наведеними даними.','','Перевір розмірність і знайди результат.','Вибери правильне значення.'][this.d.g]}
 tabs=['Маршрут','Практикум','Іспит','Журнал','Музей']; groups=groups;tab=0;val='';result='';explain=false;error='';u=5;r=1;mode=0;report='';epoch=0;
 steps=['Огляд','Теорія','Вимірювання','Тест','Висновок','Підсумок'];
 events=volume.slice(1,4).flatMap((v,i)=>v.lines.map((l,j)=>({title:l[1],text:v.lines[j+1]?.[1],i:i+1})).filter(l=>/^\d{4}/.test(l.title)&&l.title.includes('·')));
 get size(){return counts[this.d.g]}
 get key(){return this.d.g+'-'+this.d.i}
 get q(){return problem(this.d.i+[0,100,240,340,390,410,910,1110,2110,2610][this.d.g])}
 get options(){
 const n=this.d.i,x=this.q.answer,m=[1,0.5,2,1.5],offset=(n*13+Math.floor(n/7)+Math.floor(n/13))%4;
 return m.map((_,i)=>this.short(x*m[(i+offset)%4]))
 }
 get current(){return this.u/this.r}
 short(n:number){return +n.toFixed(3)}
 get log(){return Object.keys(this.d.records).map(key=>({key,...this.d.records[key]})).sort((a,b)=>b.at-a.at)}
 won=Object.values(this.d.records).filter((x:any)=>x.best>=80).length;
 get xp(){return this.won*10+(this.d.step===5?50:0)}
 get due(){return this.log.filter(x=>x.next&&x.next<=Date.now())}
 get exam(){return Math.floor(this.d.i/10)}
 get score(){return Array.from({length:10},(_,i)=>this.d.records['7-'+(this.exam*10+i)]?.last||0).reduce((a,b)=>a+b,0)/10}
 get answered(){return Array.from({length:10},(_,i)=>this.d.records['7-'+(this.exam*10+i)]).filter(Boolean).length}
 save(){try{writeActiveState('aervyx2:practice38',JSON.stringify(this.d));this.error=''}catch{this.error='Не вдалося зберегти. Перевір сховище й активний профіль.'}}
 step(n:number){this.d.step=n;this.val=this.result='';this.save()}
 sample(){this.d.samples=[[this.u,this.r],...this.d.samples].slice(0,20);this.save()}
 select(g:number,i:number){if(this.d.g===7)this.d.examPos=this.d.i;else this.d.practicePos=[this.d.g,this.d.i];this.d.g=g;this.d.i=Math.max(0,Math.min(counts[g]-1,Math.floor(i)||0));this.tab=g===7?2:1;this.val=this.result='';this.report=this.d.records[this.key]?.text||'';this.explain=false;this.save()}
 open(t:number){this.tab=t;this.val=this.result='';if(t===2&&this.d.g!==7)this.select(7,this.d.examPos||0);if(t===1&&this.d.g===7)this.select(this.d.practicePos?.[0]||0,this.d.practicePos?.[1]||0)}
 resume(key:string){const [g,i]=key.split('-').map(Number);this.select(g,i)}
 check(route=false){
 const q=route?problem(0):this.q;const x=parseValue(this.val,q.unit);
 if(!Number.isFinite(x)){this.result='Уведи число й одиницю з умови або лише число.';return}
 const ok=Math.abs(x-q.answer)<=0.00501;
 if(route){if(ok)this.advance(4);else this.result='Перевір одиниці. 1 А = 1000 мА. Поділи напругу на опір у кОм.';return}
 if([1,2,4].includes(this.d.g)&&this.report.trim().length<10){this.result='Додай власне спостереження до звіту (від 10 символів).';return}
 const prev=this.d.records[this.key],now=Date.now(),score=ok?(this.explain?90:100):0;
 const level=ok?(prev?.next?(now>=prev.next?Math.min(prev.level+1,5):prev.level):5):0;
 if(score>=80&&!(prev?.best>=80))this.won++;
 this.d.records[this.key]={at:now,best:Math.max(score,prev?.best||0),last:score,times:1+(prev?.times||0),level,next:level===5?0:ok&&prev?.next>now?prev.next:now+[1,3,7,14,30][level]*86400000,text:this.report};
 this.result=ok?'Правильно · '+score+'/100':this.d.g===7?'Відповідь зараховано · 0/100':'Спробуй ще. '+q.hint+(Math.abs(x/q.answer-1000)<.001?' Перевір множник 1000.':'');this.save()
 }
 date(t:number){return new Date(t).toLocaleDateString('uk-UA')}
 printScore(){window.print()}
 get examRows(){return topics.map((title,i)=>({title,mark:this.d.records['7-'+(this.exam*10+i)]?.last||0}))}
 export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['# AERVYX · Звіт\n10 типів обчислень · виконано варіантів '+this.log.length+' · успішно '+this.won+'\n'+this.d.note+'\n'+this.d.samples.map(([u,r])=>u+' В · '+r+' кОм · '+this.short(u/r)+' мА · '+this.short(u*u/r)+' мВт').join('\n')+'\n'+this.log.map(x=>this.groups[+x.key[0]]+' №'+(+x.key.slice(2)+1)+' · '+this.date(x.at)+' · останній '+x.last+' · кращий '+x.best+' · спроб '+x.times+'\n'+x.text).join('\n')],{type:'text/plain;charset=utf-8'}));a.download='AERVYX-report.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
}
