# Cloudload · Задачи / Tasks

[Русский](#русский) · [English](#english) · [Проверки / Test log](CHANGELOG.md) · [Mac + iPhone](LOCAL.md)

## Русский

### dev.3 · проверка выпуска 15 декабря

- [x] На VPS получить три Reel и все 15 файлов карусели. Зафиксировать отказ трёх Stories без аккаунта.
- [x] В превью получить разрешённые оригиналы для одного Shorts и одного обычного видео. Не запрашивать неизвестные ID у YouTube.
- [x] Оставить техническое название и ссылки только в документации, убрать сырые коды из интерфейса.
- [ ] Проверить версию на физическом iPhone в Safari и PWA, включая историю, карусель и экспорт WebM в «Файлы».

### dev.3 · дополнительные площадки и экспорт

- [x] Проверить список сервисов локального Cobalt и доступность всех 17 ресурсов оболочки. Сверить 52 варианта ссылок с парсером всех 20 дополнительных площадок.
- [x] Обработать TikTok, Shorts, обычные YouTube-ссылки и треки через общий шлюз. На подготовленных ответах проверить видео, фото, аудио, названия и остановку при ограничениях.
- [x] Прогнать два Reel и 15 фотографий повторно. Проверить 17 контрольных сумм. Проверить отказ обеих Stories без cookies.
- [x] Разделить Web Share и явное скачивание через браузер. Автоматическими тестами подтвердить отсутствие перехода к просмотру при отказе.
- [ ] После сообщения владельца о предпросмотре проверить обновлённый экспорт без просмотра в Safari и установленной PWA отдельно. Убедиться, что iOS действительно сохранила файлы.
- [ ] Подтвердить реальные загрузки TikTok, YouTube, Shorts и остальных площадок только на разрешённых примерах и разрешённым способом. [Текущая матрица](SOURCES.md#русский).
- [ ] Для Stories вернуться к реализации, когда появится документированный доступ. Аккаунт, учётные данные Instagram и обход ограничений не используются.

### 0.2.0-dev.3 · 14 декабря 2026

- [x] Сохранить dev.2 и отдельную локальную ветку. [Откат](PROJECT.md#русский).
- [x] На Mac проверить буфер, ручной ввод, два MP4 с аудио, карусель из 15 JPG, выбор слайда 02, имена, порядок и содержимое ZIP.
- [x] Проверить повторный экспорт из открытой истории, сохранность записей после перезагрузки, оба языка и фокус кнопки «Готово» в двух темах на Mac.
- [x] В автоматических тестах проверить старую запись, удаление, отмену, частичный сбой, смешанную выдачу, ограничение места, отказ в доступе к буферу и вызов системного экспорта.
- [x] Сравнить [варианты получения Stories](STORIES.md#русский). Скачивание не включено.
- [ ] На физическом iPhone пройти [сценарий Safari и PWA](LOCAL.md#русский). Сверить число фото, звук видео, сохранение отдельного слайда, повторный экспорт, историю после перезапуска, обе темы и фокус.
- [ ] Проверить на отдельных разрешённых публикациях одиночное фото, обычный видеопост и смешанную карусель. Проверить переоткрытие старой истории на том же адресе после перехода с dev.2.
- [ ] Согласовать с владельцем обновление VPS. На хосте выполнить [проверку Docker](PRIVACY-CHECK.md#русский) до и после серии передач, включая отмену и ошибку. Не публиковать данные пользователей или содержимое журналов.

### VPS · dev.2

- [x] Открыть приложение без кода, оставить Cobalt внутри контейнеров, проверить MP4 после перезагрузки страницы.

- [x] Подготовить [установку](VPS.md), ограничить доступ и проверить веб-обработчики.
- [x] Подтвердить установку, доверенную цепочку HTTPS и скачивание файлов с IP сервера.
- [x] Воспроизвести отказ при Origin: null и проверить исправление на тестовом файле.
- [x] Подтвердить загрузку по ссылке в Safari на физическом iPhone после установки dev.2.
- [ ] Проверить сохранность MP4 на iPhone после перезагрузки страницы.
- [ ] На iPhone открыть реальный MP4 и экспортировать его через «Поделиться».

### 0.2.0 · исходный план dev.1–2

- [x] **02 — Разработка.** Создать `feature/0.2.0-cobalt` от `v0.1.1`. Сохранить предыдущую версию на Pages.
- [x] **02 — Разработка.** Установить собственный Cobalt, проверить API на Mac, сохранить оба разрешённых Reels и 15 фотографий. Повторно открыть папку и экспортировать выбранные файлы. [Задача №1](https://github.com/doublden/media-downloader/issues/1) остаётся открытой для проверки остальных форматов.
- [x] Проверить текущий слайд, ошибку отсутствующего слайда и отсутствие доступа к Story. Сохранить честную индикацию прогресса. Проверить в автоматических тестах обрыв, отмену и отсутствие размера.
- [ ] **02 — Разработка.** Подтвердить на отдельных разрешённых ссылках одиночный фотопост, обычную видеопубликацию и смешанную карусель с фото и видео.
- [ ] **02 — Разработка.** [Задача №2](https://github.com/doublden/media-downloader/issues/2). В Safari на физическом iPhone проверить доверенный HTTPS, ввод кода, вставку и отказ в доступе, сохранение в «Фото» и «Файлы», повторное открытие и запуск с домашнего экрана.
- [ ] **01 — Управление проектом.** Для Stories оставить ручной импорт файла от автора. Вернуться к автозагрузке при появлении подходящего способа без привязки аккаунта.
- [ ] **02 — Разработка.** Проверять YouTube и Shorts отдельно от Instagram. Успехом считать только проверенный файл. Переход к другим источникам согласовать отдельно.
- [ ] **03 — Дизайн.** Сохранить текущий временный дизайн до отдельного согласования.
- [ ] **01 — Управление проектом.** Пересмотреть лицензию и конфиденциальность перед распространением. Не публиковать локальную ветку без разрешения.

**Критерий приёмки на Mac выполнен.** После копирования обычной ссылки и нажатия на пузырь файл получен через собственный Cobalt, сохранён в Cloudload, экспортирован и проверен. Успех отдельных примеров не гарантирует доступность всех открытых аккаунтов.

### Выполнено к v0.1.1

- [x] Созданы репозиторий и три направления работы. Согласованы название Cloudload, веб-формат, языки и базовый интерфейс.
- [x] Опубликована v0.1.0 с прямыми загрузками, прогрессом, локальной папкой и экспортом.
- [x] Опубликована v0.1.1 с локальным разбором ссылок Instagram и импортом медиа из буфера.
- [x] Проверены тесты и основные сценарии в Chrome на macOS. [Результаты проверок](CHANGELOG.md#русский).

Обновлять статус по результатам проверки. В открытых задачах указывать ответственного и следующий проверяемый результат.

## English

### dev.3 · December 15 release checks

- [x] Fetch three Reels and all 15 carousel files on the VPS; record the three anonymous Story rejections.
- [x] Fetch one permitted Shorts original and one regular video original in preview. Do not query YouTube for unmapped IDs.
- [x] Keep engine attribution in documentation and raw error codes out of the UI.
- [ ] Test Safari and the installed PWA on a physical iPhone, including history, carousel export and saving WebM to Files.

### dev.3 · additional services and export

- [x] Verify the services reported by the local instance and all 17 shell assets. Match 52 URL forms with the parser across the 20 new services.
- [x] Route TikTok, Shorts, YouTube watch links and audio through the shared gateway. Check fixture video, photos, audio, naming and restricted responses.
- [x] Recheck the two Reels and 15 photos against all 17 previous hashes. Confirm both Story requests are rejected without cookies.
- [x] Separate Web Share from the explicit browser fallback. Verify that rejected share requests do not open a preview in automated tests.
- [ ] Following the owner’s report of a browser preview, retest the updated export separately in Safari and the installed Home Screen app. Confirm that iOS actually saved the files.
- [ ] Verify live TikTok, YouTube, Shorts and other downloads with permitted examples and authorized methods. See the [current matrix](SOURCES.md#english).
- [ ] Revisit Stories once a documented access path exists. No Instagram account, credentials or access workarounds are in use.

### 0.2.0-dev.3 · 14 December 2026

- [x] Preserve dev.2 and create a separate local branch. See [rollback](PROJECT.md#english).
- [x] Verify clipboard and manual input on Mac, two MP4s with audio, 15 JPGs, slide 02, filenames, ZIP order and contents.
- [x] Verify repeat export with history still open, persistence across reload, both languages and Done focus in both themes on Mac.
- [x] Cover a legacy entry, deletion, cancellation, partial failure, mixed results, quota, clipboard denial and share calls in automated tests.
- [x] Compare [Story sources](STORIES.md#english). Downloads remain disabled.
- [ ] Run [Safari and Home Screen tests](LOCAL.md#english) on a physical iPhone. Verify Photos count, video audio, separate slide, repeat export, history after restart, both themes and focus.
- [ ] Test a standalone photo, a regular video post and a mixed carousel with permitted links. Check actual legacy history on the same origin after upgrading from dev.2.
- [ ] Obtain owner approval before updating the VPS. Run [Docker checks](PRIVACY-CHECK.md#english) on the host before and after several transfers, including cancellation and an error. Keep personal data and raw logs private.

### VPS · dev.2

- [x] Allow anonymous use, keep Cobalt internal and confirm MP4 storage after a page reload.

- [x] Prepare [deployment](VPS.md), limit access and test request handling.
- [x] Confirm installation, HTTPS trust and actual downloads from the VPS IP.
- [x] Reproduce rejection of Origin: null and verify the fix using a test file.
- [x] Confirm a successful download from a link in Safari on a physical iPhone with dev.2.
- [ ] Check MP4 persistence on iPhone after reload.
- [ ] Play a real MP4 on iPhone and export it using Share.

### 0.2.0 · original dev.1–2 plan

- [x] **02 — Development.** Branch `feature/0.2.0-cobalt` from `v0.1.1`. Keep the previous version on Pages.
- [x] **02 — Development.** Install self-hosted Cobalt, verify the API on Mac and save both permitted Reels and all 15 photos. Reopen Downloads and export selected files. [Issue #1](https://github.com/doublden/media-downloader/issues/1) remains open for other formats.
- [x] Test a selected slide, a missing slide and unavailable Story. Show measured progress. Cover truncation, cancellation and unknown lengths in automated tests.
- [ ] **02 — Development.** Verify a standalone photo post, a regular video post and a mixed-media carousel on separate permitted links.
- [ ] **02 — Development.** [Issue #2](https://github.com/doublden/media-downloader/issues/2). On a physical iPhone check trusted HTTPS, pairing, paste permission and denial, Photos and Files export, reopening and Home Screen launch.
- [ ] **01 — Project management.** Keep manual import of creator-provided Story files. Revisit automation if a suitable account-free method becomes available.
- [ ] **02 — Development.** Test YouTube and Shorts independently of Instagram. Count only verified media files as successful. Get separate approval for other sources.
- [ ] **03 — Design.** Keep the temporary design until separate approval.
- [ ] **01 — Project management.** Review license and privacy before distribution. Do not publish this local branch without approval.

**Mac acceptance criterion met.** After copying a permalink and tapping the bubble, Cloudload obtained the file through self-hosted Cobalt, stored it, exported it and verified its content. Successful examples do not guarantee every public account will work.

### Completed by v0.1.1

- [x] Set up the repository and three work areas. Agreed on the Cloudload name, web format, languages and basic interface.
- [x] Published v0.1.0 with direct downloads, progress, local storage and export.
- [x] Published v0.1.1 with local Instagram link parsing and clipboard media import.
- [x] Ran automated tests and checked the main flows in Chrome on macOS. See [test results](CHANGELOG.md#english).

Update status after verification. Keep an owner and a verifiable next outcome for open tasks.
