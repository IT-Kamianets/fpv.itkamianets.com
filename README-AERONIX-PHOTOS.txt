AeroNIX — оновлення каталогу та перевірка фотографій

Цей архів накладається на вже встановлене оновлення AeroNIX-Atlas-Update.
Не видаляй папку src. Не створюй новий Angular-проєкт.
У ZIP: лише файли, які потрібні для цього оновлення.
Попередні 42 уроки та їх JSON не замінюються.

1. Зупини ng serve: Ctrl+C у терміналі VS Code.
2. У корені проекту fpv-pilot-ua розпакуй ZIP зі заміною файлів.
   Якщо ZIP лежить у папці Downloads, виконай:
   Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\AERONIX-Catalog-Photo-Update.zip" -DestinationPath . -Force
3. Виконай:
   node tools/verify-aeronix-photo-audit.mjs
   npm run build
4. Якщо збірка успішна, запусти:
   npx ng serve
5. Відкрий http://localhost:4200/catalog і http://localhost:4200/assistant.
   Перевір телефонний вигляд у DevTools, зміни тему та обери категорію.
6. Після перевірки збережи зміни в Git:
   git add src/app src/data/academy/verified-photos src/data/academy/PHOTO-AUDIT.md tools/verify-aeronix-photo-audit.mjs README-AERONIX-PHOTOS.txt
   git commit -m "Fix component photo catalog and add glossary assistant"
   git push origin master

Зображення з перевірених джерел збережені локально в src/data/academy/verified-photos.
Потрібен наявний Angular assets mapping з src/data/academy на /data/academy/.
Перевірені джерела, авторство та ліцензії: src/data/academy/PHOTO-AUDIT.md.
Старі помилкові фото не використовуються новим централізованим реєстром, але
фізично не видаляються з твого проекту автоматично (щоб не втратити дані).
Якщо verifier повідомить про інші старі прямі посилання — передай їх список.

Помічник працює офлайн, шукає терміни у каталозі. Це не генеративний ШІ
і не підбір технічних конфігурацій. Не потребує API-ключів та сервера.
Фото є прикладами видимих деталей; не всі 44 різновиди мають окреме
підтверджене зображення. Невідомі фото не підміняються сторонніми пристроями.

Виконано перевірку даних, файлів та базової логіки. Повна компіляція Angular
потребує наявного проекту і node_modules на ПК користувача.
