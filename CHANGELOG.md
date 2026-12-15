# Cloudload · История изменений / Changelog

[Русский](#русский) · [English](#english)

## Русский

### 0.2.0-dev.3 · выпуск для тестирования · 15 декабря 2026

- На VPS заново скачаны три Reels (MP4) и все 15 JPEG карусели. Три ссылки Stories в анонимной проверке вернули `error.api.link.unsupported`; поддержка не включена.
- В закрытом превью получены полностью два файла по сопоставленным ссылкам YouTube: вертикальный WebM 12 118 329 байт и горизонтальный WebM 53 049 501 байт. Байтами делится издатель, NASA SVS. Неизвестный ID возвращает понятную ошибку. [Примеры и ограничения](SOURCES.md#русский).
- Из интерфейса исключены название движка, ссылки на него и сырые коды ошибок в обоих языках. Модуль работает на сервере. История остаётся в прежней базе браузера.
- Установщик обновляет приложение на том же HTTPS-адресе, сохраняет предыдущий каталог и выполняет автоматический откат при сбое запуска. Физический iPhone и сохранение WebM в «Фото» ещё нужно проверить. GitHub Pages не меняется.

### 0.2.0-dev.3 · расширение источников · 14 декабря 2026

- **Статус** — ветка для тестирования. На VPS остаётся dev.2, на Pages остаётся v0.1.1. [Предыдущая опубликованная запись](https://github.com/doublden/media-downloader/blob/ba3b03c32cd33e1c09470f5434f9affa850c947f/CHANGELOG.md#русский).
- Автоматический выбор обработчика для TikTok, YouTube, Shorts и ещё 18 площадок. Локальная проверка подтвердила 21 включённый сервис и 17 из 17 ресурсов приложения. Все 52 новых варианта URL проверены установленным парсером. Добавлены проверка WebM, MP3, M4A и Opus по байтам и обработка подписей с одной ссылкой. [Статус по источникам](SOURCES.md#русский).
- При повторном прогоне 17 из 17 файлов Instagram декодировались и совпали по SHA-256 с предыдущим запуском. Две Stories вернули `error.api.link.unsupported`, файлов нет. Прямой MP4 NASA декодирован отдельно. Реальная выгрузка с TikTok и YouTube не подтверждена.
- Владелец подтвердил загрузку на iPhone и сообщил об открытии файла в браузере. Точная версия на телефоне не подтверждена. После этого на iPhone выделена явная запасная кнопка скачивания через браузер. Основное действие вызывает системный экспорт. При отказе пакетной передачи проверяется возможность отправить ZIP. На физическом устройстве исправление пока не перепроверено.
- В итоговом запуске на Mac из 82 тестов прошёл 81. Тест открытия дополнительного порта пропущен из-за ограничений среды. Отдельно проверены доступность 17 ресурсов по локальному HTTP, оба списка файлов для развёртывания и синтаксис команд. Ранние числа ниже относятся к первому этапу dev.3.
- Адрес VPS и персональные примеры исключены из публикуемых файлов. Обновлён состав архива для будущего развёртывания. Скрипты на самом VPS не запускались.

### 0.2.0-dev.3 · 14 декабря 2026 · первый этап до расширения источников

**Состояние.** Сохранена рабочая dev.2 в локальном теге `local/cloudload-0.2.0-dev.2` (`86d12d6`). Изменения находятся в отдельной рабочей копии `feature/0.2.0-dev.3`. VPS и GitHub Pages не обновлялись. [Запуск и откат](LOCAL.md#русский).

- Нажатие на пузырь читает ссылку один раз и запускает обработку. При отказе открывается ручной ввод. Системное разрешение на вставку остаётся под контролем браузера.
- В «Истории загрузок» доступны имя, размер, дата, выделение, повторное сохранение оригинала и удаление. Схема IndexedDB v1 сохранена. Исправлен порядок слайдов. Кнопка «Готово» сохраняет клавиатурный фокус без квадратной рамки при касании. Техническое название загрузчика убрано из интерфейса.
- При загрузке нескольких файлов показываются счётчик, общий прогресс и объём. При частичном сбое виден результат. Отдельный слайд сохраняет порядковый номер. Имена формируются по типу, автору, ID и проверенному формату. Cobalt 11.7.1 не вернул ник в проверенных примерах, поэтому использован `unknown`.
- На Mac один файл скачивается автоматически, несколько экспортируются одним ZIP без перекодирования. На iPhone используется одно системное меню для поддерживаемого набора. Если активация истекла, нужно нажать «Скачать файл» или «Скачать файлы». Cloudload не подтверждает запись в «Фото». [Вариант с PhotoKit](PROJECT.md#русский).

**Проверено на Mac.** Локальный Cobalt передал два MP4 (1 394 736 и 13 237 659 байт) и 15 JPG. FFmpeg декодировал все 17 файлов, включая обе звуковые дорожки. Во встроенном браузере проверены буфер и ручной ввод, автоматическое скачивание обоих MP4, повторный экспорт первого MP4 без закрытия истории и выбор второго слайда. В каждом из двух ZIP все 15 файлов совпали с оригиналами по SHA-256, порядок и CRC проверены. После обновления страницы сохранились 33 уникальные записи. Проверены оба языка, светлая и тёмная темы, фокус указателем и с клавиатуры. На ширине 390 пикселей длинные имена переносятся.

**Автоматические проверки.** Из 63 прошли 62, один пропущен из-за запрета открытия локального сокета в тестовой среде. Ошибок нет. Смешанный набор, одиночный фотопост, обычный видеопост, старые записи и системный экспорт iOS проверены на тестовых данных. В [проверке хранения](PRIVACY-CHECK.md#русский) отдельно протестированы 20 потоковых передач.

**Остаётся проверить.** Safari и установленную PWA на физическом iPhone, реальное сохранение в «Фото», обновление истории с dev.2 на устройстве, три недостающих формата на реальных публикациях и журналы, кеш и временные файлы Docker на VPS. [Stories](STORIES.md#русский) останавливаются до сетевого запроса. Сервисный аккаунт не создавался. YouTube и Shorts не включены.

### 0.2.0-dev.2 · Safari · 14 декабря 2026

- На iPhone ссылка распознана, затем ошибка возникла до появления прогресса. В тесте смоделирован запрос прежней версии с Origin: null. Шлюз ответил HTTP 403, который раньше отображался как сетевая ошибка. Заголовки с физического iPhone не записывались.
- Для собственного API выбрана политика strict-origin. Проверка источника на сервере сохранена. Добавлены пояснения для HTTP 403 и неожиданных ошибок при запросе, передаче, проверке и экспорте файла. Проверка отмены работает без метода throwIfAborted.
- 41 тест прошёл, пропущен один тест локального сетевого сокета. На публичном VPS установлена dev.2. SHA-256 модуля cobalt.js совпал с локальным. Сервер вернул MP4 (1 394 736 байт) с прежней контрольной суммой. Во встроенном браузере на Mac тот же Reel сохранился и остался в папке после обновления страницы. После обновления пользователь подтвердил успешную загрузку по ссылке в Safari на физическом iPhone. Экспорт на телефоне пока не проверен. [Запись на GitHub](https://github.com/doublden/media-downloader/commit/ba3b03c32cd33e1c09470f5434f9affa850c947f).

### 0.2.0 · доступ без кода · 14 декабря 2026

- На VPS включён публичный режим с ограничениями нагрузки. Отдельный порт Cobalt не опубликован. Прошли 39 тестов, один сетевой тест пропущен.
- Сервер без авторизации скачал Reel на 1 394 736 байт с прежней контрольной суммой SHA-256. Во встроенном браузере MP4 сохранился в папке и остался доступен после перезагрузки страницы. Физический iPhone ещё не проверен.

### 0.2.0 · закрытый VPS · 14 декабря 2026

- Добавлены установка по SSH, два контейнера с ограничениями памяти, HTTPS, проверка кода и проверка ответа Instagram с контролем размера и SHA-256.
- В тестах Node прошли 36 проверок. Один тест локального сокета пропущен из-за ограничений среды. На Ubuntu 24.04 запущены Cloudload и Cobalt 11.7.1. Проверены закрытый API, вход, HTTPS с Mac и страница входа во встроенном браузере. Таймер продления установлен, первое продление и физический iPhone ещё не проверены.
- Два MP4 (1 394 736 и 13 237 659 байт) имеют те же SHA-256, что и проигранные локальные копии. В карусели обнаружено 15 элементов. На VPS проверено первое фото (JPEG, 1 356 995 байт). На сервере файлы не сохранялись.
- В последующих запусках архив исключает метаданные macOS. Добавлен отдельный локальный сценарий замены пароля и кода по инициативе владельца.

### 0.2.0-dev.1 · 14 декабря 2026 · только локально

- Ветка `feature/0.2.0-cobalt` основана на `v0.1.1` (`7dc5caa`). Установлен исходный Cobalt 11.7.1 (`a636575`) с Node.js 24.24.0, pnpm 9.6.0 и FFmpeg 6.0 на Mac с Apple Silicon. Проверены запуск и `GET /` локального API. Docker на этом Mac отсутствует, вариант Compose не проверялся.
- Сохранены прежний дизайн, прямые загрузки, ручной ввод и папка IndexedDB. Добавлены обработка ссылок Cobalt, скачивание по очереди, одноразовые адреса, разделение процентов и объёма, сообщения об ошибках. Исправлена политика загрузки локального видео из Blob.
- В Chrome на Mac через буфер обмена и центральную кнопку получены два MP4 и 15 JPG из одной карусели. После перезагрузки в папке остались все 17 файлов. При повторной проверке вручную введённого адреса сохранён ещё один экземпляр второго слайда. Для слайда 99 показана ошибка.
- Обе копии MP4 и один JPG экспортированы через «Сохранить файл». FFmpeg без ошибок декодировал все кадры и обе звуковые дорожки. Файлы не включены в репозиторий.

| Проверка | Размер в байтах | Содержимое экспортированной копии |
| --- | ---: | --- |
| Reel 1 | 1 394 736 | H.264, 716 × 846, 300 кадров, AAC, 10,12 с |
| Reel 2 | 13 237 659 | H.264, 720 × 1280, 961 кадр, AAC, 32,16 с |
| Слайд 15 | 1 169 314 | JPEG, 3024 × 4032 |

- Для присланной ссылки на Story обработчик Cobalt без cookies вернул HTTP 400 и `error.api.link.unsupported`. [Модуль Stories](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/services/instagram.js#L472-L474) проверяет наличие cookies до получения данных истории. Автоматической поддержки Stories нет.
- В среде разработки предварительный вызов обработчика YouTube для обычного видео и Shorts вернул `error.api.fetch.fail`. Сетевая изоляция этой среды не позволяет приписать причину YouTube. Интерфейс поддержки не заявляет.
- Из 32 автоматических тестов прошёл 31. Тест с открытием локального порта пропущен из-за `EPERM`. Проверены HTTP-обработчик в памяти, реальные байты тестового MP4 и PNG, размер, обрыв, отмена, ошибки API и защита кода сопряжения. Тесты с подготовленными ответами и проверка реальных публикаций проводились отдельно.
- Подготовлен HTTPS для iPhone. Выпущен новый сертификат Cloudload WiFi с разными именами сервера и центра сертификации. На Mac проверены адрес, соответствие ключа и соединение TLS 1.3 в памяти с проверкой доверия. Не подтверждены физический iPhone, отдельные посты с одной фотографией и одним видео и смешанная карусель. [Инструкция](LOCAL.md#русский) · [Задачи](TASKS.md#русский).

### v0.1.1 · 14 декабря 2026

[Код приложения](https://github.com/doublden/media-downloader/commit/25ab83a6407f50972909492e4018087b65a14188) · [Публикация на GitHub Pages](https://github.com/doublden/media-downloader/actions/runs/49256112314) · [Изменения с 0.1.0](https://github.com/doublden/media-downloader/compare/467bc2e45763ab726b61cbf15127234647e44a5b...25ab83a6407f50972909492e4018087b65a14188)

- Cloudload локально распознаёт ссылки на Stories, посты, карусели и Reels. Удаляет параметры отслеживания и сохраняет номер выбранного слайда. Оригинал открывается по отдельному нажатию.
- В поддерживаемых браузерах кнопка «Вставить файл» импортирует скопированное фото или видео. Приложение проверяет содержимое и отклоняет миниатюры, сопровождающие ссылки.
- В Chrome на macOS проверены три типа адресов, выбор слайда и импорт PNG из буфера. На Node.js 24.24.0 прошли 13 из 14 тестов, ошибок нет. Тест перенаправления через локальный HTTP-сервер пропущен, поскольку среда не разрешила открыть порт.
- **Остаётся проверить** установку и экспорт на физическом iPhone. Автозагрузка по ссылкам на публикации Instagram и YouTube не реализована. Внешние загрузчики и вход в аккаунт не подключались.

### v0.1.0 · 14 декабря 2026

[Код приложения](https://github.com/doublden/media-downloader/commit/467bc2e45763ab726b61cbf15127234647e44a5b) · [Публикация на GitHub Pages](https://github.com/doublden/media-downloader/actions/runs/49252847336)

- Первая веб-версия с кнопкой-пузырём, настройками и папкой загрузок. Добавлены русский и английский языки, светлая, тёмная и системная темы.
- Реализованы прямые HTTPS-загрузки до 100 МБ, ручной ввод, проверка формата, прогресс, отмена, хранение в IndexedDB и экспорт. Добавлены манифест, иконки и кеш интерфейса.
- В Chrome на macOS проверены вставка ссылки, ручной ввод, загрузка двух PNG и внешнего MP4, история после перезагрузки и повторное открытие файла. Экспортированный PNG побайтово совпал с оригиналом.
- Проверены темы, языки и представления 390 × 844 и 375 × 667 в Chrome. Прошли 11 тестов, один тест локального сервера пропущен.

### Подготовка проекта · 14 декабря 2026

Создан репозиторий Media Downloader. Согласовано название Cloudload. Для управления проектом, разработки и дизайна заведены общие документы `PROJECT.md`, `TASKS.md` и `CHANGELOG.md`.

---

## English

### 0.2.0-dev.3 · test release · 15 December 2026

- Rechecked three live Instagram Reels (MP4) and all 15 carousel JPEGs on the VPS. All three anonymous Story checks returned `error.api.link.unsupported`; Story downloads remain disabled.
- The private preview streamed both mapped YouTube examples to completion: a 12,118,329-byte vertical WebM and a 53,049,501-byte horizontal WebM. The publisher, NASA SVS, serves the files. Unmapped IDs get a clear error. [Samples and limits](SOURCES.md#english).
- Neither locale displays the engine name, its links or raw error codes. The engine stays on the server. Download history uses the existing browser database.
- The updater keeps the same HTTPS address and the previous release directory, and rolls back automatically on a startup failure. A physical iPhone and saving WebM to Photos still need testing. GitHub Pages is unchanged.

### 0.2.0-dev.3 · additional sources · 14 December 2026

- **Status** — test branch. The VPS stays on dev.2 and Pages stays on v0.1.1. See the [previous published notes](https://github.com/doublden/media-downloader/blob/ba3b03c32cd33e1c09470f5434f9affa850c947f/CHANGELOG.md#english).
- Automatic routing for TikTok, YouTube, Shorts and 18 other services. The local check found 21 services enabled and 17 of 17 app assets available. The installed parser matched all 52 additional URL variants. Added byte checks for WebM, MP3, M4A and Opus, plus single-link share captions. See [source coverage](SOURCES.md#english).
- All 17 Instagram files decoded and matched the initial run by SHA-256. Both Stories returned `error.api.link.unsupported` with no files. A direct NASA MP4 decoded separately. No live TikTok or YouTube file has been verified.
- The owner confirmed iPhone downloads and reported a browser preview. The exact phone build was not established. The subsequent change makes browser downloads an explicit fallback on iPhone. The primary action uses system sharing. If the set is declined, ZIP sharing is considered. A physical retest is pending.
- Final Mac run of 82 tests with 81 passes. One test opening a separate port was skipped due to environment restrictions. Separate checks covered 17 local HTTP assets, both deployment file lists and shell syntax. Earlier numbers below describe the initial dev.3 stage.
- Removed the VPS IP and personal samples from published files. Updated the archive for a future rollout. No scripts ran on the live VPS.

### 0.2.0-dev.3 · 14 December 2026 · first stage before additional sources

**Status.** Preserved the working build in local tag `local/cloudload-0.2.0-dev.2` (`86d12d6`). This work uses the separate `feature/0.2.0-dev.3` worktree. The VPS and GitHub Pages remain unchanged. See [startup and rollback](LOCAL.md#english).

- The bubble reads the clipboard once and starts processing. Manual entry opens if access is denied. The browser controls paste permission.
- Download history shows filename, size, date and the selected row. Export the original or delete it from the same view. The IndexedDB v1 schema is unchanged. Fixed slide order and the square Done outline for touch while preserving keyboard focus. Removed the engine name from the interface.
- Batches show item count, overall progress, bytes and partial results. A single slide keeps its original index. Names use content type, author, ID and the verified format. Cobalt 11.7.1 returned no author handle for the tested examples, so they use `unknown`.
- Mac downloads one file automatically or one ZIP of unmodified originals. iPhone uses a single system share sheet for a supported set. If activation expires, tap Download file or Download files. Cloudload does not claim a confirmed Photos save. See the [PhotoKit option](PROJECT.md#english).

**Verified on Mac.** Local Cobalt returned two MP4s (1,394,736 and 13,237,659 bytes) and 15 JPGs. FFmpeg decoded all 17 files including audio on both videos. In the in-app browser we tested clipboard and manual input, automatic download of both videos, repeat export of the first MP4 with history open, and requesting the second slide separately. Both ZIPs passed CRC, order and SHA-256 checks against all 15 originals. All 33 distinct entries survived reload. Both languages, light and dark modes, pointer and keyboard focus were checked. Long names wrapped at 390 pixels.

**Automated checks.** Of 63 tests, 62 passed and one was skipped because the test environment prohibits opening a local socket. No failures. Mixed batches, standalone photo and regular video posts, legacy entries and iOS share calls were tested with fixtures. The [storage checks](PRIVACY-CHECK.md#english) included 20 streamed transfers.

**Pending.** Safari and the installed Home Screen app on a physical iPhone, actual Photos export, retaining device history during a dev.2 upgrade, the three missing real post formats and VPS Docker logs, caches and temporary files. [Stories](STORIES.md#english) stop before a network request. No service account was created. YouTube and Shorts are disabled.

### 0.2.0-dev.2 · Safari · 14 December 2026

- The iPhone recognized the link and failed before showing progress. A test modeling the previous browser request reproduced Origin: null and HTTP 403, previously shown as a generic network error. No headers were captured from the physical phone.
- The app uses strict-origin for its own API. Server-side origin checks remain intact. Added specific messages for HTTP 403 and unexpected resolution, transfer, preview and export errors. Cancellation works without throwIfAborted.
- 41 tests passed, one loopback test skipped. Deployed dev.2 to the public VPS. The served cobalt.js SHA-256 matched the Mac copy. The server returned the same 1,394,736-byte MP4 and SHA-256. In the in-app browser on Mac the same Reel persisted in Downloads after reload. After the update the user confirmed a successful download from a link in Safari on a physical iPhone. Export on that device remains unverified. [GitHub record](https://github.com/doublden/media-downloader/commit/ba3b03c32cd33e1c09470f5434f9affa850c947f).

### 0.2.0 · anonymous access · 14 December 2026

- Public mode deployed with rate and concurrency limits. Cobalt remains internal. 39 tests passed, one network test skipped.
- The server downloaded an anonymous Reel of 1,394,736 bytes with the same SHA-256. The in-app browser saved the MP4 and showed it in Downloads after reload. A physical iPhone test is pending.

### 0.2.0 · private VPS · 14 December 2026

- Added SSH installation, two memory-limited containers, HTTPS, access-code verification and an Instagram smoke test measuring bytes and SHA-256.
- 36 Node tests passed. One loopback test skipped due to environment permissions. Cloudload and Cobalt 11.7.1 are running on Ubuntu 24.04. Verified API protection, login, HTTPS from the Mac and the login page in the in-app browser. Renewal timer enabled. First renewal and physical iPhone testing are pending.
- Both MP4s (1,394,736 and 13,237,659 bytes) match the SHA-256 hashes of the locally played files. The VPS detected 15 carousel items and verified the first JPEG (1,356,995 bytes). Media was streamed without server storage.
- Future uploads exclude macOS metadata. An optional local credential rotation script is available.

### 0.2.0-dev.1 · 14 December 2026 · local only

- Branch `feature/0.2.0-cobalt` starts from `v0.1.1` (`7dc5caa`). Installed upstream Cobalt 11.7.1 (`a636575`) with Node.js 24.24.0, pnpm 9.6.0 and FFmpeg 6.0 on Apple Silicon. Verified startup and local API `GET /`. Docker was absent on this Mac, so the Compose path remains untested.
- Retained the current design, direct downloads, manual entry and IndexedDB folder. Added Cobalt resolution, queued transfers, single-use addresses, separate percentage and volume displays, and error handling. Fixed the browser policy for local Blob video playback.
- In Chrome on Mac the clipboard and bubble flow retrieved two MP4s and 15 JPGs from one carousel. All 17 files remained after a reload. Manual entry with the second slide selected saved one additional copy. Selecting slide 99 showed an error.
- Exported both MP4s and one JPG using **Save file**. FFmpeg decoded all frames and both audio tracks without errors. None of these downloads were committed.

| Test | Bytes | Exported content |
| --- | ---: | --- |
| Reel 1 | 1,394,736 | H.264, 716 × 846, 300 frames, AAC, 10.12 s |
| Reel 2 | 13,237,659 | H.264, 720 × 1280, 961 frames, AAC, 32.16 s |
| Slide 15 | 1,169,314 | JPEG, 3024 × 4032 |

- On the supplied Story link the anonymous Cobalt handler returned HTTP 400 and `error.api.link.unsupported`. The [Stories module](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/services/instagram.js#L472-L474) checks for account cookies before fetching the story. Automatic Stories downloads are unsupported.
- Preliminary YouTube and Shorts handler checks returned `error.api.fetch.fail` in the development sandbox. Network isolation prevents attributing that failure to YouTube. The UI does not claim support.
- Of 32 automated checks, 31 ran and passed. One loopback test was skipped due to `EPERM`. Coverage includes the in-memory HTTP handler, MP4 and PNG fixture bytes, lengths, truncation, cancellation, API errors and pairing limits. Fixture results are separate from live Cobalt tests.
- Prepared iPhone HTTPS. Reissued the Cloudload WiFi certificate with separate server and issuer names. Verified the address, matching key and an authenticated in-memory TLS 1.3 handshake on Mac. Physical iPhone, standalone photo and video posts, and mixed carousels remain unverified. [Guide](LOCAL.md#english) · [Tasks](TASKS.md#english).

### v0.1.1 · 14 December 2026

[App code](https://github.com/doublden/media-downloader/commit/25ab83a6407f50972909492e4018087b65a14188) · [GitHub Pages deployment](https://github.com/doublden/media-downloader/actions/runs/49256112314) · [Changes since 0.1.0](https://github.com/doublden/media-downloader/compare/467bc2e45763ab726b61cbf15127234647e44a5b...25ab83a6407f50972909492e4018087b65a14188)

- Cloudload recognizes Instagram Stories, posts, carousels and Reels locally. It strips tracking parameters, preserves the selected slide and opens the original only on request.
- On supported browsers, **Paste file** imports a copied image or video. The app validates the bytes and rejects thumbnails accompanying shared links.
- Verified three link types, carousel selection and PNG clipboard import in Chrome on macOS. On Node.js 24.24.0, 13 of 14 tests passed with no failures. The local HTTP redirect test was skipped because the environment prevented binding a port.
- **Still unverified** — installation and export on a physical iPhone. Automatic downloads from Instagram and YouTube page links are unavailable. No external download service or account login was added.

### v0.1.0 · 14 December 2026

[App code](https://github.com/doublden/media-downloader/commit/467bc2e45763ab726b61cbf15127234647e44a5b) · [GitHub Pages deployment](https://github.com/doublden/media-downloader/actions/runs/49252847336)

- First web release with a bubble button, Settings and Downloads. Added Russian and English, light and dark themes and a system preference.
- Added direct HTTPS downloads up to 100 MB, manual input, format checks, progress, cancellation, IndexedDB storage and export. Included a manifest, icons and interface cache.
- Verified clipboard links, manual input, two PNG downloads, an external MP4, history after reload and reopening a file in Chrome on macOS. The exported PNG matched the source byte for byte.
- Checked themes, languages and Chrome viewports of 390 × 844 and 375 × 667. Eleven tests passed and one local server test was skipped.

### Project setup · 14 December 2026

Created the Media Downloader repository and selected the Cloudload name. Project management, development and design share `PROJECT.md`, `TASKS.md` and `CHANGELOG.md`.
