export type Stage = 'start' | 'game' | 'journal';
export type PracticeTask = {
  id: string; stage: Stage; title: string; place: string;
  goal: string; steps: readonly string[]; check: string;
};
export const STAGES: {id:Stage; title:string}[] = [
  {id:'start',title:'1. Перші кроки'},
  {id:'game',title:'2. Ігрові випробування'},
  {id:'journal',title:'3. Підсумки гри'},
];
export const PRACTICE_TASKS: readonly PracticeTask[] = [
  {id:'menu',stage:'start',title:'Знайомство з Liftoff',place:'Головне меню',
   goal:'Самостійно знайди основні ігрові розділи.',
   steps:['Запусти Liftoff через Steam.','У головному меню знайди перелік ігрових режимів, довідку та налаштування.','Відкрий довідку, після чого повернись до основного меню.'],
   check:'Можеш назвати три розділи та знаєш, як вийти з них.'},
  {id:'modes',stage:'start',title:'Розрізни ігрові режими',place:'Race · Free Flight · Freestyle',
   goal:'Зрозумій, чим відрізняються розваги у грі.',
   steps:['Переглянь назви режимів у меню.','Прочитай описи Race (перегони), Free Flight (вільна гра) та Freestyle (фристайл).','Запиши, який режим тебе найбільше зацікавив і чому.'],
   check:'У нотатці є назви трьох режимів та обґрунтована особиста перевага.'},
  {id:'hud',stage:'start',title:'Прочитай ігрові позначення',place:'Інтерфейс Liftoff',
   goal:'Розібратися, що значить інформація на екрані гри.',
   steps:['Переглянь екран гри або її демонстраційний запис.','Знайди доступні позначення часу (time), кола (lap), рахунку (score).','Запиши переклади та зазнач, які саме позначення ти побачив.'],
   check:'Є невеликий словничок щонайменше трьох позначень.'},
  {id:'rules',stage:'start',title:'Правила чесної гри',place:'Race / правила події',
   goal:'Розібратися з правилами кіберспортивної події.',
   steps:['Знайди опис правил доступної події або змагання.','Прочитай, як гра визначає завершення та результат.','Запиши два правила чесної участі.'],
   check:'Ти можеш пояснити, що означає чесна участь у грі.'},
  {id:'straw-bale',stage:'game',title:'Straw Bale: знайомство з фермою',place:'Straw Bale',
   goal:'Познайомся з оформленням віртуальної ферми як ігрової локації.',
   steps:['Знайди Straw Bale у переліку локацій.','Переглянь доступне прев’ю карти або зроби знімок екрана в ігровій сесії.','Назви три елементи декорацій: наприклад ландшафт, будівлі або освітлення.'],
   check:'Збережено назву локації та короткий опис її оформлення.'},
  {id:'the-green-race',stage:'game',title:'The Green: спортивний заїзд',place:'The Green · Race',
   goal:'Візьми участь в одному звичайному ігровому заїзді.',
   steps:['Відкрий режим Race, вибери The Green, якщо карта доступна.','Обери будь-яку запропоновану грою спортивну трасу. Якщо карта відсутня, підійде інша доступна стандартна траса.','Зіграй за правилами та підказками самої гри; відкрий екран підсумку після сесії.'],
   check:'Сесію зіграно, результат переглянуто. Немає вимоги щодо часу, місця чи кількості помилок.'},
  {id:'arena',stage:'game',title:'Liftoff Arena: ігровий стадіон',place:'Liftoff Arena',
   goal:'Познайомся з оформленням ігрового спортивного середовища.',
   steps:['Знайди Liftoff Arena в доступних локаціях або у Workshop.','Переглянь вигляд карти в меню чи публічному ігровому записі.','Опиши, чим візуально відрізняються стадіон і Straw Bale.'],
   check:'Є опис двох відмінностей між локаціями.'},
  {id:'freestyle',stage:'game',title:'Freestyle: творча ігрова сесія',place:'Freestyle · доступна карта',
   goal:'Спробуй розважальний режим без заданих маневрів і вимог до оцінки.',
   steps:['Вибери Freestyle і будь-яку доступну карту.','Проведи звичайну ігрову сесію у зручному для себе форматі.','Подивись, яку інформацію гра відобразила після завершення.'],
   check:'Ти спробував режим або ознайомився з його ігровим описом.'},
  {id:'workshop',stage:'game',title:'Знайди карти спільноти',place:'Steam Workshop',
   goal:'Знайди приклади творчості спільноти Liftoff.',
   steps:['Відкрий Workshop за посиланням під списком.','Знайди розділ карт або трас і переглянь дві сторінки робіт.','Запиши назви та авторів, не оцінюючи їх як навчальні полігони.'],
   check:'Є назви двох робіт та їх авторів.'},
  {id:'result',stage:'journal',title:'Прочитай результат гри',place:'Екран завершення сесії',
   goal:'Навчись відрізняти відображені грою дані від власних оцінок.',
   steps:['Відкрий підсумок зіграної сесії або доступний приклад підсумку.','Визнач, які з показників містяться на екрані, а яких немає.','Запиши короткий опис результату без оцінювання реальних навичок.'],
   check:'Запис містить фактичну інформацію з екрана.'},
  {id:'replay',stage:'journal',title:'Збережи ігровий момент',place:'Скріншот або доступний запис',
   goal:'Зібрати власний альбом ігрових вражень.',
   steps:['Знайди знімок власної сесії або скористайся стандартною функцією скріншота Steam.','Вибери знімок, який добре передає оформлення гри.','Підпиши назву локації й режиму.'],
   check:'Є один підписаний скріншот або текстовий опис.'},
  {id:'reflection',stage:'journal',title:'Підсумок розділу',place:'Мої нотатки',
   goal:'Запиши, що ти вже знаєш про Liftoff як гру.',
   steps:['Переглянь свої виконані завдання.','Запиши улюблений режим, локацію і три нові терміни.','Запиши одне питання про інтерфейс або правила гри, яке залишилося.'],
   check:'Є короткий підсумок із власними враженнями.'},
];
export const STORAGE_KEY = 'aeronix-liftoff-practice-v2';
export const LEGACY_KEY = 'aeronix-liftoff-study-v1';
export type PracticeState = { done:string[]; notes:Record<string,string> };
const known = new Set(PRACTICE_TASKS.map(t=>t.id));
export function readPractice(raw:string|null,legacy:string|null=null):PracticeState{
  const state:PracticeState={done:[],notes:{}};
  if(raw!==null){
    try{
      const x=JSON.parse(raw);
      if(Array.isArray(x?.done))state.done=[...new Set<string>(x.done.filter((id:unknown):id is string=>typeof id==='string'&&known.has(id)))];
      if(x?.notes&&typeof x.notes==='object')for(const id of known){
        if(typeof x.notes[id]==='string')state.notes[id]=x.notes[id].slice(0,800);
      }
    }catch{}
    return state;
  }
  // Only migrate tasks whose new objectives still match the old ones.
  try{
    const x=JSON.parse(legacy??'[]');
    const oldIds=['modes','menu','hud','rules',null,null];
    if(Array.isArray(x))state.done=[...new Set<string>(x.map((i:unknown)=>typeof i==='number'?oldIds[i]:null).filter((id:unknown):id is string=>typeof id==='string'&&known.has(id)))];
  }catch{}
  return state;
}
