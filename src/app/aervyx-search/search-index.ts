export type SearchItem={id:string;kind:'page'|'lesson';title:string;subtitle:string;path:string;courseId?:string;lessonId?:string};
export function normalize(value:string):string{
 return value.normalize('NFKC').toLocaleLowerCase('uk').replace(/[’‘ʼ`']/g,'').replace(/[-–—]/g,' ').replace(/\s+/g,' ').trim();
}
export function searchItems(items:SearchItem[],query:string,kind:'all'|'page'|'lesson'='all'):SearchItem[]{
 const q=normalize(query),words=q.split(' ').filter(Boolean);
 return items.filter(i=>kind==='all'||i.kind===kind).map((item,index)=>{
  const title=normalize(item.title),hay=title+' '+normalize(item.subtitle);
  if(words.some(w=>!hay.includes(w)))return null;
  const score=!q?0:title===q?100:title.startsWith(q)?90:title.includes(q)?70:words.every(w=>title.includes(w))?50:10;
  return {item,index,score};
 }).filter((r):r is {item:SearchItem;index:number;score:number}=>r!==null).sort((a,b)=>b.score-a.score||a.index-b.index).map(r=>r.item);
}
