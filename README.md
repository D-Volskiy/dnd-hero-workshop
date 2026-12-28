# Мастерская героя

Редактор персонажа для D&D 5e по правилам 2014 года, без homebrew. Собирает героя по шагам, печатает лист в PDF, сохраняет героя в JSON, чтобы мастер мог его проверить.

Открыть: https://d-volskiy.github.io/dnd-hero-workshop/

Вся страница лежит в одном файле `index.html`: данные, тексты, шрифты и библиотека PDF внутри, интернет после загрузки не нужен.

Приложение для Android 8 и новее: apk лежит в [релизах](https://github.com/D-Volskiy/dnd-hero-workshop/releases), работает без интернета.

## Как что-то поправить

`index.html` собирается из `src/`, руками его не правят. Нужен только Node.js, зависимостей нет.

```
node build.js                  # собрать index.html
node test/engine.test.js       # расчёты персонажа
node test/sheet.test.js        # вёрстка листа: 400 случайных героев
```

В pull request кладите и правку в `src/`, и пересобранный `index.html`. В `main` изменения попадают только через pull request с одобрением владельца.

## Приложение для Android

`android/` — обёртка вокруг той же страницы: `MainActivity.java` показывает её в WebView, `shim.js` подключает сохранение файлов, печать и кнопку «Назад».

```
android/setup.sh               # один раз: JDK и Android SDK в android/.tools, macOS на Apple Silicon
android/build.sh               # собрать подписанный apk в android/build
```

Релиз: поднять `versionCode` и `versionName` в `android/AndroidManifest.xml`, собрать, запушить ветку `android-release/<версия>` и выложить с неё релиз `v<версия>`. Ключ подписи лежит в `android/.keys`, в git его нет: с другим ключом обновление не встанет поверх старой версии.

## Где что лежит

| Файл | Что внутри |
| --- | --- |
| `src/data-core.js` | расы, предыстории, навыки, снаряжение |
| `src/data-classes.js` | классы и подклассы |
| `src/data-spells.js` | заклинания: числа и короткие описания |
| `src/feats.js` | черты |
| `src/glossary.js`, `src/tips.js` | игровые термины и всплывающие подсказки |
| `src/engine.js` | расчёты и проверка выбора |
| `src/sheet.js` | лист персонажа, экран и PDF |
| `src/app.js`, `src/style.css`, `src/index.html` | интерфейс |
| `src/art.js` | рисунки героев |
| `src/text-spells.md`, `src/text-features.md` | тексты правил целиком, открываются внутри подсказки |
| `src/text-brief.md`, `src/text-features-brief.md` | понятные описания для листа, карточек и подсказок |
| `src/srd-keys.json` | какие тексты переведены из SRD 5.1 |
| `brief.js` | разбирает оба файла `text-*brief.md`, формат описан в начале файла |
| `docs/dndsu-check.md` | заметки сверки с dnd.su: что нашли и как исправили |
| `build-spells.py`, `src/spell-notes.txt` | разовый импорт заклинаний, для истории. Нужна выгрузка с dnd.su, которой здесь нет. Перезаписывает `src/data-spells.js`, где с тех пор могли быть ручные правки |

## Источники и лицензии

- Записи из `src/srd-keys.json` основаны на System Reference Document 5.1 (Wizards of the Coast LLC), лицензия [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode), перевод и сокращения свои.
- Остальные правила пересказаны своими словами, числа и названия сверены с [dnd.su](https://dnd.su/). На странице у каждой записи есть ссылка на оригинал. В `docs/dndsu-check.md` для сравнения приведены короткие цитаты с dnd.su, права на них у их авторов.
- Шрифты Alegreya и Alegreya Sans (Huerta Tipográfica): SIL Open Font License 1.1.
- jsPDF 2.5.2: MIT, текст в `vendor/jspdf.LICENSE`.

Неофициальный фанатский проект, не связан с Wizards of the Coast.
