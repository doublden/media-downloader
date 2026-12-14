# Cloudload · История изменений / Changelog

[Русский](#русский) · [English](#english)

## Русский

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
