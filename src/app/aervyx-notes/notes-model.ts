export type Folder={id:string;name:string;created:number};
export type NoteSummary={id:string;title:string;preview:string;folderId:string|null;courseId:string|null;lessonId:string|null;lessonTitle:string|null;version:number;created:number;updated:number};
export type Note=Omit<NoteSummary,'preview'>&{body:string};
export type Listing={folders:Folder[];notes:NoteSummary[];total:number;catalogAvailable:boolean};
export type Draft={title:string;body:string;folderId:string|null;lessonKey:string};
export const linkedKey=(c:string|null,l:string|null)=>c&&l?c+':'+l:'';
export const asDraft=(n:Note):Draft=>({title:n.title,body:n.body,folderId:n.folderId,lessonKey:linkedKey(n.courseId,n.lessonId)});
export function sameDraft(a:Draft|null,b:Draft|null):boolean{
 if(!a||!b)return a===b;
 return a.title===b.title&&a.body===b.body&&a.folderId===b.folderId&&a.lessonKey===b.lessonKey;
}
export function draftPayload(d:Draft){
 const [courseId,lessonId]=d.lessonKey.split(':');
 return {title:d.title.trim(),body:d.body,folderId:d.folderId,courseId:courseId||null,lessonId:lessonId||null};
}
export function noteText(d:Draft){return d.title.trim()+'\n\n'+d.body+'\n';}
