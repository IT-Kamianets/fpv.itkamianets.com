import {branches} from './tree39';
export const sections40=[
 {name:'Академія',icon:'◈',pages:['academy','knowledge','study-studio','notes']},
 {name:'3D та майстерня',icon:'⬡',pages:['lab','builder','workshop','garage','projects']},
 {name:'Лабораторії',icon:'∿',pages:['electronics-lab','sandbox']},
 {name:'Тренажери',icon:'◎',pages:['training']},
 {name:'Мій простір',icon:'◉',pages:['profile','account','settings','assistant']}
];
export const captions40:Record<string,string>={
 academy:'Академія',knowledge:'База знань', 'study-studio':'Студія матеріалів',notes:'Зошит',lab:'3D-огляд',builder:'Конструктор',workshop:'Майстерня',garage:'Гараж',projects:'Проєкти','electronics-lab':'Електроніка',sandbox:'Експерименти',training:'Ігри та тренажери',profile:'Прогрес',account:'Обліковий запис',settings:'Налаштування',assistant:'Помічник',home:'Дерево знань'
};
type Point=[number,number];
function cable([x,y]:Point,[u,v]:Point,vertical:boolean){
 const a=(x+u)/2,b=(y+v)/2;
 return 'M'+x+' '+y+' C'+(vertical?[x,b,u,b]:[a,y,a,v]).join(' ')+' '+u+' '+v
}
const anchors:Point[]=[[614,315],[564,364],[541,449],[571,540],[1058,315],[1108,364],[1131,449],[1101,540],[836,222],[633,612],[836,659],[1039,612]];
const centers:Point[]=[[377,178],[358,307],[335,451],[362,581],[1190,179],[1212,308],[1225,450],[1215,586],[791,184],[363,698],[775,698],[1216,698]];
export const nodes40=branches.map(b=>{
 const n=b.index,vert=n>=8,dir=n<4?-1:1;
 const inner:Point=vert?[b.x+b.w/2,n===8?b.y+b.h:b.y]:[dir<0?b.x+b.w:b.x,b.y+b.h/2];
 const outer:Point=vert?[inner[0],n===8?b.y:b.y+b.h]:[dir<0?b.x:b.x+b.w,inner[1]];
 const links=b.items.map((t:any)=>{
 const end:Point=vert?[t.x+t.w/2,n===8?t.y+t.h:t.y]:[dir<0?t.x+t.w:t.x,t.y+t.h/2];
 return {path:cable(outer,end,vert),end}
 });
 const [x,y]=centers[n];
 return {...b,inner,outer,links,path:cable(anchors[n],inner,vert&&[8,10].includes(n)),sx:-(x-17)/16.72+'cqw',sy:-(y-17)/9.41+'cqh'}
});
// Small monochrome icons, rendered at the current screen resolution.
const glyphs=[
'M3 4Q8 3 12 6Q16 3 21 4V19Q16 18 12 21Q8 18 3 19ZM12 6V21',
'M12 2 22 7 12 12 2 7ZM2 7V17L12 22 22 17V7M12 12V22',
'M2 12H6L9 5L14 19L17 12H22',
'M6 6H18V18H6ZM9 3V6M15 3V6M9 18V21M15 18V21M3 9H6M3 15H6M18 9H21M18 15H21M10 10H14V14H10Z',
'M12 3V21M3 12H21M5 5L19 19M5 19L19 5M12 7A5 5 0 1 0 12.1 7',
'M2 7H6L8 4H16L18 7H22V20H2ZM12 9A4 4 0 1 0 12.1 9',
'M3 20L8 6 16 14 21 4M3 20H22M3 20V3',
'M12 2 21 6V12Q20 18 12 22Q4 18 3 12V6ZM8 12L11 15 17 9',
'M1 8L12 3 23 8 12 13ZM5 11V17Q12 22 19 17V11M22 9V17',
'M8 3H16M10 3V10L3 21H21L14 10V3M7 15H17',
'M4 17L7 7Q8 5 12 7Q16 5 17 7L20 17Q20 21 16 17L14 15H10L8 17Q4 21 4 17M8 9V13M6 11H10M15 11H15.1M17 9H17.1',
'M14 4Q8 1 6 6Q4 10 8 13L3 18 6 21 12 15Q20 16 20 8L16 11 12 8Z',
'M4 5H20V20H4ZM7 9H17M7 13H14M7 17H11',
'M4 13L9 18 20 6',
'M12 3V21M3 12H21',
'M3 6H10L12 8H21V20H3ZM3 11H21',
'M2 4H22V18H2ZM12 18V21M8 21H16M5 12H8L11 7 14 15 16 12H19',
'M12 2A10 10 0 1 0 12.01 2M12 6V12L16 14',
'M4 6H20M4 12H20M4 18H20M8 4V8M16 10V14M11 16V20',
'M5 11H19V21H5ZM8 11V8A4 4 0 0 1 16 8V11M12 15V17'
];
const layout=[[0,6,2,6,12],[1,4,3,3,5,2,4],[2,17,2,6,2],[3,11,16,3,6],[1,3,12,2,15],[5,16,5,16,6],[1,4,7,0,17],[2,7,0,2,13],[8,0,12,13,17],[11,2,16,9,1],[17,3,6,4,16],[1,18,4,15,11]];
export function glyph40(group:number,item=-1){return glyphs[item===-1?group:layout[group][item]]}
