# Cloudload · Задачи / Tasks

[Русский](#русский) · [English](#english) · 2026-12-14

## Русский

### Рабочая сборка 0.2.0-dev.2

[Результаты от 14 декабря 2026](CHANGELOG.md#русский) относятся к серверной сборке. Код в `main` и сайт на GitHub Pages остаются на [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1). Разработку серверной версии продолжать в локальной ветке `feature/0.2.0-cobalt`.

- [x] Получить по ссылкам два MP4 через собственный Cobalt без входа в Instagram. Проверить на Mac сохранение, экспорт и декодирование видео и звука.
- [x] Загрузить на Mac все 15 фото одной карусели, проверить выбор слайда и сохранность файлов после перезагрузки.
- [x] Развернуть приложение на VPS, проверить HTTPS, доступ без кода и получение файлов при закрытом внешнем доступе к Cobalt.
- [x] Исправить запрос к серверу и подтвердить загрузку по ссылке в Safari на физическом iPhone.

### Следующие проверки

1. **[Instagram №1](https://github.com/doublden/media-downloader/issues/1) · Разработка.** Проверить отдельно фотопост, обычную видеопубликацию и смешанную карусель. Для каждого примера проверить файл, прогресс, отмену и повторную загрузку. Stories остаются недоступны без входа.
2. **[Safari №2](https://github.com/doublden/media-downloader/issues/2) · Разработка.** Проверить на iPhone повторное открытие MP4 после перезагрузки, экспорт в «Фото» и «Файлы», отказ в доступе к буферу и запуск с экрана «Домой».
3. **VPS · Разработка.** Проверить первое автоматическое продление сертификата и доступность HTTPS после него.

### Остальные задачи

- [ ] **03 — Дизайн.** Перед переносом согласованного оформления сверить локальный пакет с текущей версией приложения. Публикацию согласовать отдельно.
- [ ] **01 — Управление проектом.** Вернуться к обычным видео YouTube и Shorts после проверки Instagram.
- [ ] **01 — Управление проектом.** Выбрать лицензию и уточнить требования к конфиденциальности перед широким выпуском.

### Выполнено к v0.1.1

- [x] Созданы репозиторий и три направления работы. Согласованы название Cloudload, веб-формат, языки и базовый интерфейс.
- [x] Опубликована v0.1.0 с прямыми загрузками, прогрессом, локальной папкой и экспортом.
- [x] Опубликована v0.1.1 с локальным разбором ссылок Instagram и импортом медиа из буфера.
- [x] Проверены тесты и основные сценарии в Chrome на macOS. [Результаты проверок](CHANGELOG.md#русский).

Обновлять статус по результатам проверки. В открытых задачах указывать ответственного и следующий проверяемый результат.

---

## English

### Working build 0.2.0-dev.2

The [14 December 2026 results](CHANGELOG.md#english) cover the server build. The application code in `main` and the site on GitHub Pages remain at [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1). Continue server development on the local `feature/0.2.0-cobalt` branch.

- [x] Download two MP4s through self-hosted Cobalt without Instagram login. Verify storage, export and decoding of video and audio on Mac.
- [x] Download all 15 photos from one carousel on Mac. Check individual slide selection and persistence after reload.
- [x] Deploy to a VPS. Verify HTTPS, access without a code and file retrieval while keeping Cobalt internal.
- [x] Update the API request and confirm a successful download from a link in Safari on a physical iPhone.

### Next checks

1. **[Instagram #1](https://github.com/doublden/media-downloader/issues/1) · Development.** Test a standalone photo, regular video post and mixed carousel separately. Verify file contents, progress, cancellation and retry for each. Stories remain unavailable without login.
2. **[Safari #2](https://github.com/doublden/media-downloader/issues/2) · Development.** On iPhone, reopen an MP4 after reload, export to Photos and Files, check clipboard denial and launch from the Home Screen.
3. **VPS · Development.** Verify the first automatic certificate renewal and HTTPS availability afterwards.

### Other tasks

- [ ] **03 — Design.** Check the local design package against the current app before integration. Get separate approval for publication.
- [ ] **01 — Project management.** Revisit YouTube videos and Shorts after evaluating Instagram.
- [ ] **01 — Project management.** Choose a license and review privacy requirements before wider distribution.

### Completed by v0.1.1

- [x] Set up the repository and three work areas. Agreed on the Cloudload name, web format, languages and basic interface.
- [x] Published v0.1.0 with direct downloads, progress, local storage and export.
- [x] Published v0.1.1 with local Instagram link parsing and clipboard media import.
- [x] Ran automated tests and checked the main flows in Chrome on macOS. See [test results](CHANGELOG.md#english).

Update status after verification. Keep an owner and a verifiable next outcome for open tasks.
