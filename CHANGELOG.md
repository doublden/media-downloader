# Cloudload · История изменений / Changelog

[Русский](#русский) · [English](#english)

## Русский

### 0.2.0-dev.2 · 14 декабря 2026

**Первая рабочая серверная сборка с загрузкой из Instagram.** На Mac и в Safari на физическом iPhone подтверждена загрузка по обычной ссылке. На GitHub Pages остаётся [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1). Здесь зафиксированы результаты испытаний отдельной сборки.

#### Что изменилось

- Скопируй ссылку на разрешённую публикацию Instagram и нажми на центральную кнопку. Cloudload убирает параметры отслеживания, запрашивает оригинал у собственного [Cobalt 11.7.1](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) и сохраняет проверенный файл в папку браузера. Вход в Instagram, пользовательские cookies и внешние загрузчики не нужны.
- Для карусели можно получить все файлы по порядку или выбрать слайд. Интерфейс показывает полученный объём, а при известном размере ещё и процент. Можно отменить передачу. Лимит составляет 100 МБ на файл.
- После локальной проверки на Mac приложение и Cobalt перенесены на VPS с Docker Compose и HTTPS. Сайт открывается без кода, Cobalt доступен только внутри сервера. Настроены ограничения нагрузки и таймер продления сертификата. Mac можно выключить.
- В Safari на iPhone загрузка сначала прерывалась до появления прогресса. В тесте воспроизведён отказ HTTP 403 при `Origin: null`. Для запросов к API Cloudload задана политика `strict-origin`, проверка источника на сервере сохранена. Добавлены сообщения об ошибках по этапам загрузки на русском и английском.

#### Что проверили

| Проверка | Результат |
| --- | --- |
| Mac | Два Reels в MP4 и все 15 фотографий одной карусели остались в папке после перезагрузки. Экспортированы оба видео и один JPEG. FFmpeg декодировал видео и звук без ошибок. Проверены выбор слайда и ошибка для отсутствующего слайда. |
| VPS | Оба MP4 и первое фото карусели совпали с локальными файлами по SHA-256. После обновления повторно получен MP4 размером 1 394 736 байт. |
| Safari на iPhone | После установки dev.2 пользователь подтвердил успешную загрузку по ссылке. Экспорт в «Фото» и «Файлы» и запуск с экрана «Домой» требуют отдельной проверки. |
| Автоматические тесты | 41 тест прошёл, один пропущен из-за запрета на открытие локального порта. Ошибок нет. |

**Ограничения.** Stories без входа недоступны. Для тестовой ссылки Cobalt вернул `error.api.link.unsupported`. Одиночные фотопосты, обычные видеопосты и смешанные карусели ещё предстоит проверить на отдельных примерах. YouTube и Shorts в интерфейсе не включены.

[Проверки Instagram](https://github.com/doublden/media-downloader/issues/1) · [Проверки iPhone](https://github.com/doublden/media-downloader/issues/2) · [Следующие шаги](TASKS.md#русский)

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

### 0.2.0-dev.2 · 14 December 2026

**First working server build with Instagram downloads.** Downloads from ordinary Instagram links were confirmed on Mac and in Safari on a physical iPhone. GitHub Pages still serves [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1). This entry records tests of the separate server build.

#### What changed

- Copy a link to an Instagram post you have permission to download and tap the central button. Cloudload strips tracking parameters, requests the original media through self-hosted [Cobalt 11.7.1](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) and saves the verified file in the browser’s Cloudload folder. No Instagram login, personal cookies or external downloading services are required.
- Download a carousel in order or select a single slide. The interface shows bytes received and adds a percentage when the total size is known. Transfers can be cancelled. Each file is limited to 100 MB.
- After local tests on Mac, Cloudload and Cobalt moved to a VPS running Docker Compose with HTTPS. The site opens without a code. Cobalt stays internal. Request limits and a certificate renewal timer are in place. The Mac can be turned off.
- On iPhone, Safari initially failed before progress appeared. A test reproduced HTTP 403 with `Origin: null`. Requests to the Cloudload API now use `strict-origin` while the server continues to validate the origin. Error messages identify the failing step in Russian and English.

#### What we verified

| Check | Result |
| --- | --- |
| Mac | Two MP4 Reels and all 15 photos from one carousel remained in Downloads after reload. Both videos and one JPEG were exported. FFmpeg decoded video and audio without errors. Slide selection and the missing-slide error were verified. |
| VPS | SHA-256 hashes for both MP4s and the first carousel photo matched the local copies. A repeat download after the update returned the same 1,394,736-byte MP4. |
| Safari on iPhone | The user confirmed a successful download from a link after installing dev.2. Export to Photos and Files and launch from the Home Screen still need separate checks. |
| Automated tests | 41 passed, one skipped because the environment blocked opening a local port. No failures. |

**Limitations.** Stories are unavailable without authentication. Cobalt returned `error.api.link.unsupported` for the test link. Standalone photo posts, regular video posts and mixed carousels still need individual live tests. YouTube and Shorts are disabled in the interface.

[Instagram tests](https://github.com/doublden/media-downloader/issues/1) · [iPhone tests](https://github.com/doublden/media-downloader/issues/2) · [Next steps](TASKS.md#english)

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
