import { QUESTIONS } from './education.mjs';
const DAY=86400000;
const dayKey=time=>new Date(time).toISOString().slice(0,10);
const tiers=[
 {name:'Початківець',xp:0},
 {name:'Дослідник',xp:25},
 {name:'Знавець',xp:50},
 {name:'Аналітик',xp:100},
 {name:'Ерудит',xp:150},
 {name:'Фіналіст',xp:200}
];
export function initLearningSchema(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS learning_days(account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, day TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('done','bookmarked','quiz')), item TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(account_id,day,kind,item));
 CREATE TABLE IF NOT EXISTS learning_awards(account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, award_id TEXT NOT NULL, earned_at INTEGER NOT NULL, PRIMARY KEY(account_id,award_id));
 INSERT OR IGNORE INTO learning_days(account_id,day,kind,item,at)
 SELECT account_id,strftime('%Y-%m-%d',at/1000.0,'unixepoch'),kind,course_id||':'||lesson_id,at
 FROM profile_activity WHERE kind IN ('done','bookmarked') AND course_id IS NOT NULL AND lesson_id IS NOT NULL AND at>0;
 `);
}
// One event per item/day; quiz called only for a newly accepted correct answer.
export function recordLearningEvent(db,accountId,kind,item,at=Date.now()){
 db.prepare('INSERT OR IGNORE INTO learning_days(account_id,day,kind,item,at) VALUES(?,?,?,?,?)').run(accountId,dayKey(at),kind,item,at);
}
function counts(db,accountId,catalog){
 const known=new Set(catalog.items.map(x=>x.courseId+':'+x.lessonId));
 const rows=db.prepare('SELECT course_id,lesson_id,done,bookmarked FROM lesson_progress WHERE account_id=?').all(accountId).filter(r=>known.has(r.course_id+':'+r.lesson_id));
 const valid=new Set(QUESTIONS.map(q=>q.id));
 const right=db.prepare('SELECT question_id FROM answers WHERE account_id=?').all(accountId).filter(r=>valid.has(r.question_id)).length;
 return {read:rows.filter(r=>r.done).length,bookmarks:rows.filter(r=>r.bookmarked).length,lessons:catalog.items.length,right,questions:valid.size,xp:right*25,available:catalog.available};
}
const definitions=[
 {id:'first-read',name:'Перший крок',description:'Позначити прочитаним 1 урок',metric:'read',goal:1,icon:'book'},
 {id:'five-read',name:'Цікавість',description:'Позначити прочитаними 5 уроків',metric:'read',goal:5,icon:'book'},
 {id:'ten-read',name:'Регулярність',description:'Позначити прочитаними 10 уроків',metric:'read',goal:10,icon:'book'},
 {id:'half-read',name:'Половина шляху',description:'Позначити прочитаною половину каталогу',metric:'read',goal:'half',icon:'progress'},
 {id:'all-read',name:'Вивчив каталог',description:'Позначити прочитаними всі наявні уроки',metric:'read',goal:'all',icon:'check'},
 {id:'first-bookmark',name:'Моя бібліотека',description:'Зберегти першу закладку',metric:'bookmarks',goal:1,icon:'bookmark'},
 {id:'five-bookmarks',name:'Колекція знань',description:'Мати 5 закладок одночасно',metric:'bookmarks',goal:5,icon:'bookmark'},
 {id:'first-answer',name:'Перша відповідь',description:'Дати першу правильну відповідь в іспиті',metric:'right',goal:1,icon:'star'},
 {id:'half-quiz',name:'Уважний учень',description:'Правильно відповісти хоча б на половину питань',metric:'right',goal:'halfQuiz',icon:'star'},
 {id:'all-quiz',name:'Фінал теорії',description:'Правильно відповісти на всі питання',metric:'right',goal:'allQuiz',icon:'award'},
];
function goal(def,c){
 return def.goal==='half'?Math.ceil(c.lessons/2):def.goal==='all'?c.lessons:def.goal==='halfQuiz'?Math.ceil(c.questions/2):def.goal==='allQuiz'?c.questions:def.goal;
}
// Permanent earned badges. Reaching a threshold never changes XP.
export function unlockLearningAwards(db,accountId,catalog){
 const c=counts(db,accountId,catalog);
 const insert=db.prepare('INSERT OR IGNORE INTO learning_awards(account_id,award_id,earned_at) VALUES(?,?,?)');
 for(const def of definitions){
  const target=goal(def,c);
  if((def.metric==='right'||c.available)&&target>0&&c[def.metric]>=target)
   insert.run(accountId,def.id,Date.now());
 }
 return c;
}
export function createLearningApi({db,catalog,reply,check,requireUser}){
 return (req,res,path)=>{
  if(path!=='/learning-stats')return false;
  check(req.method==='GET',405,'Метод недоступний.');
  const u=requireUser(req);
  // Backfill awards based on existing saved progress on first visit, for older accounts.
  const c=unlockLearningAwards(db,u.id,catalog);
  const saved=new Map(db.prepare('SELECT award_id,earned_at FROM learning_awards WHERE account_id=?').all(u.id).map(x=>[x.award_id,x.earned_at]));
  const awards=definitions.map(d=>({id:d.id,name:d.name,description:d.description,icon:d.icon,goal:goal(d,c),current:c[d.metric],earnedAt:saved.get(d.id)??null,available:d.metric==='right'||c.available}));
  const now=Date.now(),start=dayKey(now-6*DAY),today=dayKey(now);
  const grouped=db.prepare('SELECT day,kind,COUNT(*) AS count FROM learning_days WHERE account_id=? AND day BETWEEN ? AND ? GROUP BY day,kind').all(u.id,start,today);
  const days=Array.from({length:7},(_,i)=>{
   const date=dayKey(now-(6-i)*DAY);
   const value=kind=>Number(grouped.find(r=>r.day===date&&r.kind===kind)?.count??0);
   return {date,read:value('done'),bookmarks:value('bookmarked'),quiz:value('quiz')};
  });
  const index=tiers.findLastIndex(t=>t.xp<=c.xp),level=tiers[Math.max(0,index)],next=tiers[index+1]??null;
  reply(res,200,{...c,level:{number:index+1,name:level.name,base:level.xp,next:next?.xp??null,nextName:next?.name??null},awards,days,activeDays:days.filter(d=>d.read+d.bookmarks+d.quiz>0).length});
  return true;
 };
}
