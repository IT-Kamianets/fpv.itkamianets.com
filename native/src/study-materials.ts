// Personal general-education drafts. No executable HTML or remote publication.
export type StudyMaterial={id:string;title:string;topic:string;body:string;question:string;answers:[string,string,string];correct:number;explanation:string;updatedAt:string};
export const TOPICS=['Математика','Інформатика','Фізика','Цифрова грамотність','Навчальні навички'] as const;
export const MATERIAL_LIMIT=50;
export function validMaterial(x:unknown):x is StudyMaterial{
 if(!x||typeof x!=='object'||Array.isArray(x))return false;
 const o=x as StudyMaterial;
 const text=(v:unknown,max:number,min=1)=>typeof v==='string'&&v.length<=max&&v.trim().length>=min;
 return typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(o.id)&&text(o.title,100)&&TOPICS.includes(o.topic as any)&&text(o.body,6000,10)&&text(o.question,240)&&Array.isArray(o.answers)&&o.answers.length===3&&o.answers.every(a=>text(a,160))&&new Set(o.answers.map(a=>a.trim().toLocaleLowerCase('uk'))).size===3&&Number.isInteger(o.correct)&&o.correct>=0&&o.correct<3&&text(o.explanation,500)&&typeof o.updatedAt==='string'&&Number.isFinite(Date.parse(o.updatedAt));
}
export function validMaterials(x:unknown):x is StudyMaterial[]{return Array.isArray(x)&&x.length<=MATERIAL_LIMIT&&x.every(validMaterial)&&new Set(x.map(a=>a.id)).size===x.length}
export function newMaterial(id:string,topic:string=TOPICS[0],now=new Date()):StudyMaterial{return {id,title:'',topic,body:'',question:'',answers:['','',''],correct:0,explanation:'',updatedAt:now.toISOString()}}
export function saveMaterial(items:StudyMaterial[],value:StudyMaterial,now=new Date()):StudyMaterial[]{
 const next={id:value.id,title:value.title.trim(),topic:value.topic,body:value.body.trim(),question:value.question.trim(),answers:value.answers.map(a=>a.trim()) as StudyMaterial['answers'],correct:value.correct,explanation:value.explanation.trim(),updatedAt:now.toISOString()};
 if(!validMaterial(next))throw Error('Заповни назву, матеріал (від 10 символів), запитання, три різні відповіді та пояснення.');
 const result=[next,...items.filter(a=>a.id!==next.id)];
 if(!validMaterials(result))throw Error('Перевищено ліміт матеріалів.');
 return result;
}
export const BUILTIN_STUDY:StudyMaterial[]=[
 {id:'study-algorithm',title:'Алгоритми: від задачі до розв’язку',topic:'Інформатика',body:'Алгоритм — це скінченна послідовність однозначних дій. Спочатку визнач вхідні дані та очікуваний результат. Далі розбий задачу на прості кроки. Перевір алгоритм на звичайних, крайніх і помилкових вхідних даних.\n\nПриклад: щоб знайти найбільше з трьох чисел, запам’ятай перше як поточний максимум, порівняй його з другим і третім, онови максимум за потреби. Для трьох чисел достатньо двох порівнянь.',question:'Що слід визначити до написання алгоритму?',answers:['Колір редактора','Вхідні дані та очікуваний результат','Назву папки'],correct:1,explanation:'Зрозуміла постановка задачі допомагає перевірити, чи алгоритм дійсно дає потрібний результат.',updatedAt:'2026-12-19T00:00:00Z'},
 {id:'study-source',title:'Як перевіряти інформацію',topic:'Цифрова грамотність',body:'Відрізняй твердження, доказ і припущення. Знайди першоджерело, перевір дату, автора та контекст. Порівняй незалежні джерела. Зверни увагу на обмеження вимірювань та вибірки.\n\nЯкщо матеріал містить графік, перевір підписи осей, одиниці вимірювання й масштаб. Висновок повинен відповідати даним, а не лише заголовку.',question:'Що найкраще зробити перед поширенням незнайомого твердження?',answers:['Перевірити першоджерело й контекст','Поширити, якщо заголовок цікавий','Покластися на кількість лайків'],correct:0,explanation:'Популярність не гарантує достовірності. Першоджерело та контекст дають підстави для оцінки.',updatedAt:'2026-12-19T00:00:00Z'},
 {id:'study-recall',title:'Активне пригадування',topic:'Навчальні навички',body:'Після читання закрий матеріал і спробуй пояснити його своїми словами. Познач незрозумілі моменти, повернись до них і повтори спробу. Під час повторення розподіляй практику у часі, а не лише переписуй конспект.\n\nПриклад: запиши три запитання до уроку. Наступного дня спробуй відповісти без підказок, тоді звірся з матеріалом.',question:'Що є прикладом активного пригадування?',answers:['Кілька разів переглянути заголовок','Переписати текст без зупинки','Спробувати відповісти на запитання без конспекту'],correct:2,explanation:'Пригадування перевіряє, чи можеш відновити знання без готової відповіді.',updatedAt:'2026-12-19T00:00:00Z'}];

// Reject stale or corrupt local snapshots before an explicit editor save.
export function assertMaterialSnapshot(raw:string|null,expected:StudyMaterial[]){
 let current:unknown;
 try{current=raw===null?[]:JSON.parse(raw)}catch{throw Error('Локальні матеріали пошкоджені. Зроби резервну копію.')}
 if(!validMaterials(current)||JSON.stringify(current)!==JSON.stringify(expected))throw Error('Локальний список змінився в іншій вкладці. Скопіюй чернетку й онови сторінку.');
}
