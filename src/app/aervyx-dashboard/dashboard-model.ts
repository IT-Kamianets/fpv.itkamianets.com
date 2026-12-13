export type Day={date:string;read:number;bookmarks:number;quiz:number};
export type Award={id:string;name:string;description:string;icon:string;goal:number;current:number;earnedAt:number|null;available:boolean};
export type Stats={
 read:number;bookmarks:number;lessons:number;right:number;questions:number;xp:number;available:boolean;
 level:{number:number;name:string;base:number;next:number|null;nextName:string|null};
 awards:Award[];days:Day[];activeDays:number;
};
export function percentage(done:number,total:number):number|null{
 return Number.isFinite(done)&&Number.isFinite(total)&&total>0?Math.min(100,Math.max(0,Math.round(done*100/total))):null;
}
export function levelProgress(s:Stats):number|null{
 if(s.level.next===null)return 100;
 return percentage(s.xp-s.level.base,s.level.next-s.level.base);
}
export const dayTotal=(d:Day)=>Math.max(0,d.read)+Math.max(0,d.bookmarks)+Math.max(0,d.quiz);
export function chartScale(days:Day[]):number{return Math.max(1,...days.map(dayTotal));}
export function activeDayCount(days:Day[]):number{return days.filter(d=>dayTotal(d)>0).length;}
export function unlocked(awards:Award[]):Award[]{return awards.filter(a=>a.earnedAt!==null);}
export function chartDate(date:string,language:string,style:'short'|'long'='short'):string{
 const parsed=new Date(date+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime()))return date;
 return new Intl.DateTimeFormat(language,{timeZone:'UTC',weekday:style,...(style==='long'?{month:'short',day:'numeric'} as const:{})}).format(parsed);
}
