// Information architecture only: links to the existing educational workspaces.
export type TreeFolder={id:string;name:string;icon:string;color:string;summary:string;description:string;pages:string[]}
export const TREE_FOLDERS:TreeFolder[]=[
 {id:'academy',name:'Академія',icon:'◈',color:'#89e0bd',summary:'Уроки та теми',description:'Усі навчальні теми, конспекти та матеріали в одному місці.',pages:[]},
 {id:'book37',name:'Підручник',icon:'▤',color:'#f39149',summary:'9 блоків та зошит',description:'Підручник',pages:[]},
 {id:'visual',name:'3D-простір',icon:'⬡',color:'#9ad2ff',summary:'Моделі та гараж',description:'Інтерактивна візуальна бібліотека, перегляд компонентів і збережені навчальні композиції.',pages:['lab','builder','garage']},
 {id:'labs',name:'Лабораторії',icon:'∿',color:'#e6cb91',summary:'Віртуальні інструменти',description:'Навчальні лабораторії, загальні фізичні експерименти та матеріали майстерні.',pages:['electronics-lab','sandbox','workshop']},
 {id:'work37',name:'Майстерня',icon:'◇',color:'#fb984d',summary:'Workbench',description:'Візуальний верстак',pages:['builder']},
 {id:'games',name:'Ігри',icon:'◎',color:'#c5b3fa',summary:'Пам’ять, увага, логіка',description:'Загальні браузерні ігри для дозвілля та самоперевірки. Правила, підказки й власна статистика.',pages:['training']},
 {id:'library',name:'Бібліотека',icon:'▥',color:'#9abfba',summary:'Довідник і нотатки',description:'Знайди доступні визначення та веди власний конспект.',pages:['knowledge','notes','study-studio']},
 {id:'personal',name:'Мій простір',icon:'✦',color:'#80d9ce',summary:'Профіль та цілі',description:'Особистий кабінет, навчальні проєкти, досягнення, щоденник і налаштування.',pages:['assistant','account','profile','projects','settings']}
];
export const TREE_PAGE_COPY:Record<string,{description:string;action:string}>={
 lab:{description:'Огляд умовної 3D-моделі, її зовнішніх компонентів та їхніх назв.',action:'Відкрити сцену'},
 builder:{description:'Візуальні композиції навчальних моделей.',action:'Відкрити Builder'},
 garage:{description:'Твої збережені моделі й візуальні композиції.',action:'Відкрити гараж'},
 'electronics-lab':{description:'Віртуальні вимірювальні прилади та загальна електроніка.',action:'Відкрити лабораторію'},
 sandbox:{description:'Ілюстративні формули, графіки й фізичні явища.',action:'Відкрити експерименти'},
 workshop:{description:'Матеріали про безпеку та організацію навчальної майстерні.',action:'Відкрити майстерню'},
 training:{description:'П’ять загальних ігор, три рівні складності, правила та історія сесій.',action:'Відкрити ігри'},
 knowledge:{description:'Терміни та довідкові матеріали академії.',action:'Відкрити довідник'},
 'study-studio':{description:'Мініуроки із загальноосвітніх дисциплін та власні конспекти із самоперевіркою.',action:'Відкрити редактор'},
 notes:{description:'Твій особистий конспект — записуй запитання й висновки.',action:'Відкрити нотатки'},
 assistant:{description:'У розробці.',action:'Статус AERVYX AI'},
 account:{description:'Вхід або реєстрація у вебверсії.',action:'Відкрити обліковий запис'},
 profile:{description:'XP, карта рівнів, досягнення, особисті цілі та щоденник.',action:'Відкрити профіль'},
 projects:{description:'Особисті навчальні проєкти та списки завдань.',action:'Відкрити проєкти'},
 settings:{description:'Тема оформлення та інші параметри інтерфейсу.',action:'Налаштувати'}
}
