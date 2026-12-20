# AERVYX 2.0 — Native RC35

Окрема збірка від RC34. Чинний сайт та старі файли не змінюються.
Навчальні матеріали, 3D-огляд, лабораторії, ігри, XP та локальний профіль
використовують спільний інтерфейс Angular, уже зібраний у папці web.
Вкладка AERVYX AI містить лише статус «У розробці».
Python, Ollama, моделі й голосові файли не входять до цього пакета.

## 1. Швидкий перегляд на Windows
Розархівуйте в окрему папку, наприклад D:\AERVYX\Native-RC35.
За наявності Node.js запустіть START_PREVIEW.bat. Це локальний перегляд у
браузері, а не Windows EXE. Підключення до чинного сайту не потрібне.
Закрийте консоль, щоб зупинити сервер.

## 2. Складання APK та EXE у GitHub Actions (без інсталяції SDK на ПК)
Створіть окремий приватний репозиторій, наприклад aervyx-native,
і завантажте в його корінь вміст цього архіву (включно з .github).
Не використовуйте гілку чинного сайту.
Відкрийте вкладку Actions → AERVYX Native RC35 → Run workflow.
Workflow перевіряє Angular та окремо збирає Android і Windows.
Після успішного запуску скачайте з розділу Artifacts:
- AERVYX-Android-debug (усередині app-debug.apk, тестовий APK);
- AERVYX-Windows-x64 (усередині архів з Aervyx.Academy.exe та супутніми файлами).
Для Windows розпакуйте весь внутрішній ZIP у D: і відкрийте EXE.
Не переносіть лише EXE, бо поруч мають бути web і бібліотеки.
На Windows потрібний Microsoft Edge WebView2 Runtime.
Для Android тестовий APK можна встановити на власний пристрій (Android 6+).
Дозволяйте встановлення з цього джерела лише тимчасово.
Для публікації в магазині потрібне окреме підписання та тестування.

## 3. Локальне складання (необов'язково)
Android: JDK 17, Gradle 8.10.2, Android SDK API 35.
Встановіть Android Studio, відкрийте android, синхронізуйте Gradle.
Або виконайте з кореня проєкту:
```powershell
gradle -p android :app:assembleDebug
```
APK: android/app/build/outputs/apk/debug/app-debug.apk.
Gradle wrapper не включено; потрібний встановлений Gradle.

Windows: .NET 8 SDK на Windows x64; WebView2 Runtime для запуску.
```powershell
dotnet publish windows/Aervyx.Academy.csproj -c Release -r win-x64 --self-contained true -o artifacts/windows
```
EXE: artifacts/windows/Aervyx.Academy.exe.

## 4. Розробка Angular
Веб-ресурси вже зібрано. Якщо редагуєте src, після встановлення Node.js
виконайте в корені:
```powershell
npm ci
npm run verify
```
Після цього повторіть складання APK/EXE. Не копіюйте web поверх чинного хостингу.

## 5. Межі перевірки
Angular typecheck, збірка та автоматичні перевірки вихідного пакета виконані.
Android і Windows нативні компілятори не доступні у середовищі підготовки,
тому APK і EXE ще не побудовані й не перевірені на пристроях.
Окремо перевірити на Android: WebGL, орієнтацію, імпорт/експорт файлів (ці
функції WebView потребують нативного опрацювання), локальне збереження;
на Windows: WebView2, 3D, резервні копії та роботу без мережі.
Профілі браузера, Windows та Android незалежні. Автоматичної синхронізації немає.
Нативні копії не містять AI; невеликі локальні дані Windows створюються
в профілі користувача, а не в папці з моделями AI.
