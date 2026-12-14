# Cloudload

[Русский](#русский) · [English](#english)

## Русский

### Тестовая версия 0.1.1

[Открыть Cloudload](https://doublden.github.io/media-downloader/) · [Пример прямой ссылки на PNG](https://doublden.github.io/media-downloader/icons/512.png)

1. Открой приложение в Safari. В настройках нажми «Тестовая загрузка». Приложение скачает свою иконку через тот же загрузчик, что используется для любых файлов.
2. Для своей загрузки скопируй прямую HTTPS-ссылку на фото или видео и нажми на пузырь. При отказе в доступе к буферу вставь ссылку вручную.
3. Открой папку справа. Выбери файл и нажми «Сохранить файл» или, если доступно, «Поделиться». Для установки на iPhone используй в Safari меню «Поделиться» → «На экран “Домой”».

Поддерживаются JPG, PNG, GIF, WebP, MP4 и MOV до 100 МБ. Сторонний сервер должен разрешать чтение ответа из браузера (CORS). **Скачивание по ссылке со страниц Instagram и YouTube пока недоступно.**

Cloudload локально распознаёт посты, карусели, Stories и Reels. Ссылка не отправляется сторонним загрузчикам. Переход в Instagram происходит только по кнопке. Если в буфере уже есть само фото или видео, кнопка «Вставить файл» позволяет сохранить его в Cloudload. Доступные форматы зависят от браузера. Скопированная ссылка не содержит самого файла. Цели ниже описывают дальнейшее развитие.

Браузер обращается к источнику напрямую, без авторизации. Адреса загрузок в историю приложения не записываются. Файлы хранятся в IndexedDB текущего браузера, очистка данных сайта удалит эти копии. При нехватке места доступно сохранение на устройство сразу после загрузки.

### Концепция

**Cloudload** — бесплатное минималистичное веб-приложение с открытым исходным кодом для сохранения фотографий и видео по ссылке на телефон или компьютер. Первая версия ориентирована на Safari на iPhone и Mac и публикуется через GitHub Pages. Сразу предусматривается адаптивность для мобильных и настольных экранов, включая iPhone Duo.

### Интерфейс

Визуальная основа — эстетика актуальной iOS: Liquid Glass, прозрачность, мягкие переливы и плавное движение. На главном экране только три элемента:

- **В центре** — одна большая кнопка в виде воздушного стеклянного пузыря, переливающегося и плавно меняющего форму. Нажатие вставляет ссылку из буфера обмена и запускает загрузку.
- **В правом верхнем углу** — иконка папки, открывающая список скачанных через Cloudload файлов.
- **В левом верхнем углу** — иконка настроек.

Во время загрузки под пузырём появляются индикатор прогресса в процентах и строка с фактическим объёмом скачанных данных и общим размером файла, например: `18,4 / 42,0 МБ`. Если размер неизвестен, необходимо отображать неопределённый прогресс без вымышленных значений.

Сохраняются ранее согласованные русский и английский языки интерфейса, светлая и тёмная темы.

### Целевой сценарий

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

Статическое веб-приложение в `docs/`, без сборки и внешних зависимостей. Для локальной проверки запусти `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` и открой `http://127.0.0.1:8000/`. Тесты на Node.js 20+ запускаются командой `node --test tests/*.test.mjs`.

---

## English

### Test release 0.1.1

[Open Cloudload](https://doublden.github.io/media-downloader/) · [Sample PNG link](https://doublden.github.io/media-downloader/icons/512.png)

1. Open Settings and select **Test download**. The app downloads its own icon using the regular download path.
2. Copy a direct HTTPS link to a photo or video and tap the bubble. Paste manually if prompted.
3. Select a file in Downloads to save or share it. On iPhone, open Safari’s Share menu and select Add to Home Screen to install the web app.

JPG, PNG, GIF, WebP, MP4 and MOV files up to 100 MB are supported. External hosts must allow browser access via CORS. **Automatic downloads from Instagram and YouTube pages are unavailable.**

Cloudload recognizes Instagram posts, carousels, Stories and Reels locally. It does not forward links to third-party downloaders. Only the Open in Instagram button opens the original link. If your clipboard already contains an image or video rather than a link, Paste file can import it on supported browsers. The concept below describes longer-term goals.

The browser contacts the source directly without credentials. Download links are not stored in app history. Local files are kept in IndexedDB and can be lost when site data is cleared. Save a separate copy on your device.

### Concept

**Cloudload** is a free, minimalist, open-source web application for saving photos and videos from links to a phone or computer. The initial release targets Safari on iPhone and Mac and is intended for GitHub Pages. Responsive layouts for mobile and desktop screens, including iPhone Duo, are planned from the outset.

### Interface

The visual direction follows the current iOS aesthetic: Liquid Glass, translucency, soft iridescence and fluid motion. The home screen contains just three elements:

- **Center** — a single large, translucent, iridescent bubble button that smoothly changes shape. Tapping or clicking it pastes a link from the clipboard and starts the download.
- **Top right** — a folder icon that opens the list of files downloaded through Cloudload.
- **Top left** — a settings icon.

During downloading, a percentage progress indicator and a line showing downloaded data against the total file size appear below the bubble, for example: `18.4 / 42.0 MB`. If the total size is unknown, the interface must show indeterminate progress instead of fabricated values.

The previously agreed Russian and English interface languages and light and dark themes remain part of the concept.

### Target workflow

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

Buildless HTML, CSS and JavaScript in `docs/`. Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open `http://127.0.0.1:8000/`. Run tests with `node --test tests/*.test.mjs` (Node.js 20+). GitHub Pages uses the `main` branch and the `/docs` directory.
