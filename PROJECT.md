# Cloudload · Проект / Project

[Русский](#русский) · [English](#english) · [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1) · 2026-12-14

## Русский

### Цель

Сохранить фото или видео на телефон или компьютер за минимум действий. Пользователь копирует ссылку, нажимает на пузырь и видит прогресс. Файл появляется в папке Cloudload. Экспорт на устройство выполняется отдельным действием.

### Зафиксированные решения

- Первый этап — адаптивное веб-приложение для мобильных и настольных экранов. Приоритет при проверке — Safari на iPhone и Mac. В планах также проверка складных экранов, включая iPhone Duo. Нативные приложения для App Store и Google Play отложены.
- В центре экрана находится анимированный стеклянный пузырь. Слева вверху — настройки, справа — загрузки. Доступны русский и английский языки, светлая, тёмная и системная темы. В v0.1.1 опубликован упрощённый интерфейс. Согласованный прототип дизайна остаётся локальным до отдельного решения о публикации.
- Без регистрации, подписок, рекламы и рекламной аналитики. Для Instagram исключены привязка аккаунта и сторонние загрузчики. Для загрузки по ссылке Instagram в серверной сборке используется собственный экземпляр Cobalt.
- Использовать только разрешённые способы получения файлов. Учитывать авторизацию, DRM, права автора и ограничения доступа. Публичный репозиторий размещён на GitHub. Лицензия пока не выбрана.

### Устройство версии 0.1.1

| Компонент | Назначение |
| --- | --- |
| `docs/index.html`, `style.css`, `strings.js` | Экран загрузки, настройки, история, темы и переводы |
| `docs/app.js` | Чтение буфера, ручной ввод, прогресс, отмена и экспорт |
| `docs/media.js` | Разбор ссылок, получение файлов до 100 000 000 байт, проверка формата и импорт из буфера |
| `docs/storage.js` | Раздельное хранение метаданных и содержимого в IndexedDB |
| `docs/sw.js`, `manifest.webmanifest`, `icons/` | Кеш интерфейса, запуск с домашнего экрана и иконки |
| `tests/media.test.mjs` | Автоматические проверки на Node.js 20+ |

GitHub Pages раздаёт статические файлы ветки `main` из `/docs`. Серверной части у приложения нет. Когда размер известен, интерфейс показывает проценты и объём полученных данных. При неизвестном размере показывается только фактический объём и индикатор без процентов.

### Серверная сборка 0.2.0-dev.2

В [рабочей сборке от 14 декабря](CHANGELOG.md#русский) браузер отправляет очищенную ссылку на публикацию в `POST /api/resolve`. Сервер запрашивает медиа у собственного Cobalt 11.7.1 и возвращает одноразовый идентификатор для каждого файла. Через `GET /api/file/<id>` браузер получает файл потоком, проверяет формат и сохраняет его в IndexedDB. На каждом устройстве своя папка загрузок.

На VPS приложение принимает запросы по HTTPS без кода входа. Доступ к Cobalt остаётся внутренним. Сервер ограничивает частоту запросов и число одновременных передач. Сборка работает независимо от Mac. [Исходный код Cobalt](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) используется без изменений по лицензии AGPL-3.0.

### Работа над проектом

**01 — Управление проектом** фиксирует требования и приоритеты. **02 — Разработка** отвечает за архитектуру, реализацию, тесты и релизы. **03 — Дизайн** отвечает за визуальную систему и проверку интерфейса.

Перед началом сверить [задачи](TASKS.md#русский) и [историю изменений](CHANGELOG.md#русский). Существенные изменения согласовывать с владельцем. Для параллельной работы использовать разные ветки. Сохранять обе языковые версии документов в одном коммите.

---

## English

### Goal

Save a photo or video to a phone or computer in as few steps as possible. Copy a link, tap the bubble and follow the transfer. The file appears in Cloudload Downloads. Exporting a copy to the device is a separate action.

### Decisions

- Start with a responsive web app for mobile and desktop. Prioritize Safari on iPhone and Mac. Planned checks include foldable screens such as iPhone Duo. Native App Store and Google Play releases are deferred.
- The animated glass bubble sits in the center, with Settings at the top left and Downloads at the top right. The interface supports Russian and English and follows the system theme or a light or dark preference. Version 0.1.1 uses a simplified interface. The approved design prototype stays local until separately approved for publication.
- No registration, subscriptions, ads or advertising analytics. No Instagram account linking or third-party downloaders. The server build uses a self-hosted Cobalt instance for Instagram links.
- Use authorized ways to obtain files and respect authentication, DRM, creator rights and access controls. The GitHub repository is public. A license has not been selected.

### Architecture in 0.1.1

| Component | Responsibility |
| --- | --- |
| `docs/index.html`, `style.css`, `strings.js` | Download screen, settings, history, themes and translations |
| `docs/app.js` | Clipboard, manual entry, progress, cancellation and export |
| `docs/media.js` | Link handling, transfers up to 100,000,000 bytes, format checks and clipboard media import |
| `docs/storage.js` | Separate metadata and file storage in IndexedDB |
| `docs/sw.js`, `manifest.webmanifest`, `icons/` | Interface cache, Home Screen launch and icons |
| `tests/media.test.mjs` | Automated checks on Node.js 20+ |

GitHub Pages serves static files from `/docs` on `main`. This release has no application backend. For a known file size the interface shows the percentage and bytes transferred. Otherwise it displays the measured bytes and an indeterminate progress indicator.

### Server build 0.2.0-dev.2

In the [working build tested on 14 December](CHANGELOG.md#english), the browser sends the normalized post link to `POST /api/resolve`. The server queries self-hosted Cobalt 11.7.1 and returns a single-use identifier for each file. The browser streams each file through `GET /api/file/<id>`, checks its format and saves it in IndexedDB. Each device keeps its own Downloads folder.

The VPS serves the app over HTTPS without an access code. Cobalt stays internal. The server limits request rates and concurrent transfers. The Mac does not need to stay online. [Cobalt](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) runs unmodified under AGPL-3.0.

### Working agreements

**01 — Project management** maintains requirements and priorities. **02 — Development** covers architecture, implementation, tests and releases. **03 — Design** owns the visual system and interface reviews.

Read the [tasks](TASKS.md#english) and [changelog](CHANGELOG.md#english) before starting. Agree on major changes with the owner. Use separate branches for concurrent work. Update both language versions in the same commit.
