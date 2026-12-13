AeroNIX — інтерактивний практикум Liftoff
Накладне оновлення для версії після AERONIX-Catalog-Photo-Update.

Новий практикум використовує 12 ігрових завдань у 3 розділах.
Кожна картка має мету, 3 кроки, критерій завершення, нотатки та позначку.
Збереження локальне, у браузері. Запуск гри з попередньої сторінки збережений.
Старий прогрес чотирьох завдань з відповідним змістом перенесеться при першому відкритті.
Це не інструкція з техніки керування реальним дроном і не оцінка навичок.
Назви меню та доступність карт можуть відрізнятися залежно від версії гри.

Встановлення:
1. Ctrl+C, щоб зупинити ng serve.
2. У терміналі відкрий корінь fpv-pilot-ua. Збережи власні зміни (наприклад git status, git commit).
3. Розпакуй архів з Downloads у корінь проекту:
   Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\AERONIX-Liftoff-Practice-Update.zip" -DestinationPath . -Force
4. node tools/verify-aeronix-liftoff.mjs
   Для перевірки імпорту TypeScript потрібен Node.js 22.18+ або 24+.
5. npm run build
6. npx ng serve
7. Відкрий http://localhost:4200/flight-start.

Оновлюються два файли hub.component та додаються новий компонент, дані й перевірка.
Каталог, фото, попередні курси та маршрути залишаються незмінними.
Якщо ти вже редагував hub.component.ts або hub.component.html після попереднього оновлення,
порівняй свої зміни з архівом перед заміною.

Перевірено: структуру завдань, міграцію, пошкоджені/зайві записи,
обмеження нотаток та синтаксис шаблонів Angular.
Повна компіляція потребує твого Angular-проєкту.

Джерела:
Офіційна сторінка гри, режими: https://www.liftoff-game.com/liftoff-fpv-drone-racing
Steam: https://store.steampowered.com/app/410340/Liftoff_FPVRacing/
Workshop, назви ігрових локацій: https://steamcommunity.com/workshop/browse/?appid=410340
