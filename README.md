# Cloudload

[Русский](#русский) · [English](#english)

## Русский

### Концепция

**Cloudload** — бесплатное минималистичное веб-приложение с открытым исходным кодом для сохранения фотографий и видео по ссылке на телефон или компьютер. Первая версия ориентирована на Safari на iPhone и Mac и публикуется через GitHub Pages. Сразу предусматривается адаптивность для мобильных и настольных экранов, включая iPhone Duo.

### Интерфейс

Визуальная основа — эстетика актуальной iOS: Liquid Glass, прозрачность, мягкие переливы и плавное движение. На главном экране только три элемента:

- **В центре** — одна большая кнопка в виде воздушного стеклянного пузыря, переливающегося и плавно меняющего форму. Нажатие вставляет ссылку из буфера обмена и запускает загрузку.
- **В правом верхнем углу** — иконка папки, открывающая список скачанных через Cloudload файлов.
- **В левом верхнем углу** — иконка настроек.

Во время загрузки под пузырём появляются индикатор прогресса в процентах и строка с фактическим объёмом скачанных данных и общим размером файла, например: `18,4 / 42,0 МБ`. Если размер неизвестен, необходимо отображать неопределённый прогресс без вымышленных значений.

Сохраняются ранее согласованные русский и английский языки интерфейса, светлая и тёмная темы.

### Функционал первой версии

1. Пользователь копирует ссылку на медиа.
2. Открывает Cloudload и нажимает на пузырь.
3. Приложение получает ссылку и автоматически начинает загрузку без дополнительного подтверждения внутри Cloudload.
4. Пользователь видит прогресс и объём загруженных данных.
5. Готовый файл сохраняется на устройство и появляется в списке загрузок.

Целевые источники и форматы:
- Instagram — Stories, Reels и публикации (фотографии и видео).
- YouTube — обычные видео и Shorts.

### Принципы

- Без рекламы, регистрации, подписок и рекламной аналитики.
- Минимум действий и элементов интерфейса.
- Приоритет обработки на устройстве, без собственного сервера.
- Только разрешённые способы скачивания; без обхода DRM, авторизации и ограничений доступа.

### Первая версия и технические условия

На первом этапе создаётся только веб-приложение на GitHub; публикация нативных приложений в App Store и Google Play отложена. Поддержку каждого источника необходимо подтвердить технически и с учётом его правил, прежде чем считать её реализуемой. Отдельно проверяются получение ссылки из буфера обмена, автоматическое сохранение файла, отображение прогресса, список загрузок и работа на iPhone и Mac в условиях статического хостинга GitHub Pages. Системные запросы разрешений браузера и ограничения доступа к файлам могут сохраняться.

### Статус

Концепция и требования формируются. Код приложения ещё не разрабатывается. Технологический стек не утверждён.

---

## English

### Concept

**Cloudload** is a free, minimalist, open-source web application for saving photos and videos from links to a phone or computer. The initial release targets Safari on iPhone and Mac and is intended for GitHub Pages. Responsive layouts for mobile and desktop screens, including iPhone Duo, are planned from the outset.

### Interface

The visual direction follows the current iOS aesthetic: Liquid Glass, translucency, soft iridescence and fluid motion. The home screen contains just three elements:

- **Center** — a single large, translucent, iridescent bubble button that smoothly changes shape. Tapping or clicking it pastes a link from the clipboard and starts the download.
- **Top right** — a folder icon that opens the list of files downloaded through Cloudload.
- **Top left** — a settings icon.

During downloading, a percentage progress indicator and a line showing downloaded data against the total file size appear below the bubble, for example: `18.4 / 42.0 MB`. If the total size is unknown, the interface must show indeterminate progress instead of fabricated values.

The previously agreed Russian and English interface languages and light and dark themes remain part of the concept.

### Initial release functionality

1. The user copies a media link.
2. They open Cloudload and tap or click the bubble.
3. The application reads the link and starts the download automatically, with no additional confirmation within Cloudload.
4. The user sees download progress and the amount of data transferred.
5. The completed file is saved to the device and appears in the download list.

Target sources and formats:
- Instagram — Stories, Reels and posts (photos and videos).
- YouTube — standard videos and Shorts.

### Principles

- No ads, accounts, subscriptions or advertising analytics.
- Minimal interactions and interface elements.
- On-device processing preferred, without a dedicated server.
- Authorized download methods only; no circumvention of DRM, authentication or access restrictions.

### Initial release and technical conditions

The first stage is a GitHub-hosted web application only; native App Store and Google Play releases are deferred. Each target source must be validated against technical feasibility and platform rules before support can be confirmed. Clipboard access, automatic file saving, progress reporting, download history and iPhone/Mac compatibility must be tested under GitHub Pages' static-hosting constraints. Browser permission prompts and file-access restrictions may still apply.

### Status

Concept and requirements are being defined. Application coding has not started. The technology stack has not been approved.
