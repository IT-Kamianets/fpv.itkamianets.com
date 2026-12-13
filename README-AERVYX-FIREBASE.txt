AERVYX — ПАРАМЕТРИ, FIREBASE ТА ІКОНКА ANDROID
================================================
Це оновлення поверх наявного Angular/Capacitor AERVYX з усіма попередніми
пакетами (включно з Final Modules). Не видаляє серверні файли, SQLite або
існуючі курси. За замовчуванням Firebase ВИМКНЕНО (mode: local).

ЕТАП 1 — параметри та інсталяція коду
1. Зупини локальний сервер та зроби резервну копію проєкту і server/private
   поза репозиторієм. Не завантажуй приватну базу/копію в GitHub.
2. Розпакуй архів у корінь C:\Users\Nikita\Desktop\fpv-pilot-ua.
3. node tools/install-aervyx-firebase.mjs
4. npm install firebase
5. node tools/verify-aervyx-firebase.mjs
6. npm run build
7. node server/aeronix-server.mjs
   Перевір http://127.0.0.1:8787/settings. Мова, тема, текст, анімації,
   нагадування, акаунт, безпека та додаткові функції в "Параметри".
   Перший запуск ще використовує наявний локальний сервер.

ЕТАП 2 — Firebase Console (початок на Spark, без Cloud Functions)
1. https://console.firebase.google.com/ — Create a project, назва AERVYX,
   обери власний унікальний Project ID; Analytics необов'язкова.
2. Project settings -> Your apps -> Web (</>), Register app.
3. Скопіюй ЛИШЕ публічні поля firebaseConfig (apiKey, authDomain,
   projectId, appId; інші поля за потреби).
   Відкрий src/assets/aervyx-firebase.json, заповни об'єкт firebase,
   залиш "mode": "local".
   НЕ копіюй service-account key, refresh token чи password у src/assets!
4. Build -> Authentication -> Sign-in method -> Email/Password -> Enable.
   Authorized domains: fpv.itkamianets.com та localhost для локальних тестів.
   У Firebase Auth налаштуй password policy >=12 символів, шаблони листів
   і перевір адресу email. Для адміністраторів обов'язкова верифікація email.
5. Firestore Database -> Create database -> Standard -> production mode.
   Обери регіон після погодження; дані обробляються Google Firebase.
6. Розгорни ЛИШЕ правила (не Firebase Hosting, не Functions):
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project ТВОЄ_ПРОЄКТ_ID
   У цьому оновленні GitHub Pages лишається основним хостингом.
   Правила блокують чужі приватні дані, самопризначення admin та
   публікацію відгуків без схвалення і згоди автора.

ЕТАП 3 — перевірка правил (ПОТРІБНА перед публікацією)
   npm install -D @firebase/rules-unit-testing
   npx firebase-tools emulators:exec --only firestore --project demo-aervyx "node tools/test-aervyx-firestore-rules.mjs"
   Для емулятора потрібна підтримувана версія Java. Тести виконуються
   тільки в локальному емуляторі з demo-project, не у реальній базі.
   Якщо є помилка, не відкривай Firestore і не став mode: firebase.

ЕТАП 4 — міграція старих акаунтів
1. Зупини Node.js-сервер. Зроби окрему приватну копію
   server/private/academy.sqlite після закриття сервера (переконайся,
   що WAL закрито/включено в узгоджену SQLite backup-копію).
2. npm install -D firebase-admin
3. node tools/migrate-aervyx-firebase.mjs "C:\шлях\academy.sqlite" ТВОЄ_ПРОЄКТ_ID --dry-run
   Це тільки підрахунок записів. Не пише в Firebase і не змінює SQLite.
4. Firebase Console -> Project settings -> Service accounts ->
   Generate new private key. Використай ключ із потрібними правами
   тільки локально; збережи поза проєктом, наприклад Documents/private.
   НЕ надсилай нам і НЕ додавай у GitHub. Під час міграції не роздавай
   права реєстрації в новій базі, поки стара не перенесена.
5. У PowerShell того самого терміналу:
   $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\шлях\private\firebase-admin-key.json"
   node tools/migrate-aervyx-firebase.mjs "C:\шлях\academy.sqlite" ТВОЄ_ПРОЄКТ_ID --apply
   Remove-Item Env:GOOGLE_APPLICATION_CREDENTIALS
   Після успішної міграції відклич тимчасовий service-account key
   через Google Cloud IAM. Не зберігай його в репозиторії.
   Використовуються старі UID, email, displayName, права адміністратора
   зі старої бази, блокування, уроки, закладки, XP (з правильних відповідей),
   історія, конспекти, папки, картки, планер, сповіщення, відгуки, архіви
   старих статей і чернеток. Повторний запуск не перезаписує існуючі
   документи. Конфлікт email/UID зупиняє міграцію.
   СТАРІ ПАРОЛІ НЕ ПЕРЕНОСЯТЬСЯ. Нові випадкові тимчасові паролі не
   зберігаються. Кожен старий користувач задає свій пароль через
   "Параметри -> Відновити доступ" і лист Firebase. Користувачі без доступу
   до старого email потребують окремого підтвердження власником.
   Старі сесії та резервні коди не імпортуються — це інша система Auth.
   Старі відгуки залишаються у приватному архіві, а копії очікують нової
   модерації; автоматично не публікуються.
   Міграція може використати квоту Firestore; кількість документів
   оцінюється dry-run, для великих баз розбити на етапи.

ЕТАП 5 — пробне ввімкнення Firebase
   Після міграції і проходження перевірки правил:
   node tools/activate-aervyx-firebase.mjs --confirmed-migration
   npm run build
   node server/aeronix-server.mjs
   На localhost увійди в старий акаунт через лист відновлення.
   Перевір ще один окремий акаунт, закладки, конспекти, планер, картки,
   модерацію відгуку та вихід. Перевір, що чужі приватні дані не читаються.
   У Settings -> підтвердження email перевір admin.
   Зупини Node.js після локальної перевірки: сайт на GitHub Pages
   і APK в режимі Firebase звертаються напряму до Firebase SDK.
   До підтвердження перевірок не публікуй.
   Для відкату: node tools/activate-aervyx-firebase.mjs --local
   (Firebase дані не видаляються), npm run build. Дві бази не синхронізуються.

ЩО ПРАЦЮЄ В НОВІЙ АРХІТЕКТУРІ
- Підключення Firebase Auth email/password, збережений вхід, вихід,
  листи верифікації/відновлення, зміна пароля.
- Firestore: профіль, прогрес уроків/модулів, закладки, теоретичні XP,
  картки, планер, нагадування, конспекти/папки, читання старих сповіщень,
  відгуки з адмін-модерацією.
- Перевірка відповідей базового теоретичного тесту правилами Firestore,
  не професійна атестація; повторний запис відповіді заборонено.
- Налаштування оформлення залишаються на кожному пристрої; дані акаунта
  з Firestore синхронізуються після підключення до інтернету.
- Стара публікація статей, нові чернетки, адмін-аудит/бан із сайту,
  перегляд усіх сесій, глобальний logout і відновлення резервним кодом
  ЩЕ НЕ переведені. Статті та чернетки перенесені в приватний архів
  власника, який можна завантажити в Параметрах. Керування Firebase
  акаунтами через Console. Серверні історії/старі бекапи лишаються локально.
- На Spark не вмикаємо Cloud Functions, серверні секрети або платні
  послуги автоматично. Є квоти і обмеження (немає гарантії безліміту).
- Облікові записи і перенесені функції працюватимуть при вимкненому
  ПК лише після реального розгортання та публікації Firebase-конфігурації.
  Без інтернету теоретичні bundled матеріали APK можуть читатися,
  але запис/читання приватних даних вимагають мережі.
- Доступ owner-only навіть для адміністратора; модератор читає лише
  чергу відгуків. Публічна оцінка містить ім'я/текст за згодою, без UID/email.
  Правила обмежують поля; квоти та рейтинг не є повним антиспамом.

ЕТАП 6 — логотип Android
В assets/AERVYX-clean-logo.png покладено оригінальний логотип без
білої обводки (прозорий PNG), не перемальований.
   powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\update-aervyx-android-icon.ps1
Генератор Ionic створює ресурси з темним фоном #0B0F14 у світлій і темній
темах. Створюється резервна копія старих Android ресурсів у Temp.
   npm run build
   npx cap sync android
   cd android
   .\gradlew.bat assembleDebug
   cd ..
Або GitHub Actions після успішного push. Стара версія APK не зміниться
сама — потрібна нова збірка/оновлення. Якщо Android покаже стару іконку,
перевір ресурс/кеш launcher, не видаляй старий застосунок без резервної копії.

ПЕРЕВІРКА: інсталятор і dry-run перевірені на реконструйованому тестовому
проєкті, а не на твоєму ПК. Firebase Console, live cloud, Firebase emulator,
повну Angular-збірку та APK тут не виконувалися. Не роби git push до
успішного реального тестування. Не публікуй ключ сервісного акаунта.
