# Cloudload

[Русский](#русский) · [English](#english) · [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1)

## Русский

**[0.2.0-dev.2 · серверная сборка](CHANGELOG.md#русский)** — 14 декабря 2026 года подтверждена загрузка по ссылке Instagram на Mac и в Safari на iPhone. На Mac также сохранены все 15 фотографий одной карусели.

### Версия 0.1.1 на GitHub Pages

[Открыть Cloudload](https://doublden.github.io/media-downloader/) · [Пример PNG](https://doublden.github.io/media-downloader/icons/512.png) · [История изменений](CHANGELOG.md#русский)

Cloudload — бесплатное веб-приложение для сохранения фото и видео на телефоне или компьютере. Работает без регистрации, подписок и рекламы. **Тестовая версия 0.1.1 от 14 декабря 2026 года скачивает файлы по прямым HTTPS-ссылкам.**

| Что ты вставляешь | Что произойдёт |
| --- | --- |
| Прямая ссылка на JPG, PNG, GIF, WebP, MP4 или MOV | Cloudload скачает файл до 100 МБ, если сайт разрешает браузеру прочитать ответ через CORS. |
| Ссылка на пост, карусель, Story или Reel в Instagram | Cloudload распознает ссылку локально и предложит открыть публикацию. Автоматическое скачивание пока недоступно. |
| Скопированное фото или видео | После распознавания ссылки Instagram нажми «Вставить файл». Нужны сам файл в буфере и поддержка его формата браузером. |
| Ссылка на страницу YouTube или Shorts | Загрузка пока не поддерживается. |

### Быстрая проверка

1. Открой настройки слева вверху и выбери «Тестовая загрузка». В папке справа появится PNG с иконкой Cloudload.
2. Скопируй прямую ссылку на разрешённый файл и нажми на пузырь. Если браузер запретит доступ к буферу, вставь ссылку вручную.
3. Открой готовый файл в папке. Нажми «Сохранить файл» или «Поделиться», если браузер предлагает этот вариант.

На iPhone открой Cloudload в Safari и выбери «Поделиться» → «На экран „Домой“». Проверка установки и экспорта на физическом iPhone [ещё предстоит](https://github.com/doublden/media-downloader/issues/2).

### Где хранятся файлы

Браузер запрашивает файл у источника напрямую. Cloudload не передаёт ссылки сторонним загрузчикам и не записывает их в историю приложения. Файлы хранятся в IndexedDB текущего браузера. Очистка данных сайта удалит эти копии. Важные файлы сохрани на устройство отдельно. Если браузеру не хватает места, приложение предложит сохранить файл сразу.

### Разработка версии 0.1.1

Код приложения находится в `docs/`. Сборка и установка пакетов не требуются. GitHub Pages публикует каталог `/docs` ветки `main`. Команды для локального запуска и тестов приведены [ниже](#local-development).

[Решения по проекту](PROJECT.md#русский) · [Задачи](TASKS.md#русский) · [Проверки Instagram](https://github.com/doublden/media-downloader/issues/1)

---

## English

**[0.2.0-dev.2 · server build](CHANGELOG.md#english)** — Instagram link downloads were confirmed on Mac and in Safari on iPhone on 14 December 2026. The Mac also saved all 15 photos from one carousel.

### Version 0.1.1 on GitHub Pages

[Open Cloudload](https://doublden.github.io/media-downloader/) · [Sample PNG](https://doublden.github.io/media-downloader/icons/512.png) · [Changelog](CHANGELOG.md#english)

Cloudload is a free web app for saving photos and videos on a phone or computer. No accounts, subscriptions or ads. **Test release 0.1.1, dated 14 December 2026, downloads files from direct HTTPS links.**

| Input | What happens |
| --- | --- |
| Direct JPG, PNG, GIF, WebP, MP4 or MOV link | Cloudload downloads files up to 100 MB if the host allows the browser to read the response via CORS. |
| Instagram post, carousel, Story or Reel link | Cloudload recognizes the link locally and offers to open the post. Automatic downloads are unavailable. |
| Copied image or video | After Cloudload recognizes an Instagram link, select **Paste file**. The clipboard must contain the media itself in a format the browser supports. |
| YouTube video or Shorts page | Downloads are not supported yet. |

### Quick check

1. Open Settings at the top left and select **Test download**. A PNG of the Cloudload icon should appear in Downloads at the top right.
2. Copy a direct link to a file you have permission to download and tap the bubble. Paste manually if the browser denies clipboard access.
3. Select the file in Downloads. Choose **Save file** or **Share** if available.

On iPhone, open Cloudload in Safari and choose **Share** → **Add to Home Screen**. Installation and export on a physical iPhone [still need testing](https://github.com/doublden/media-downloader/issues/2).

### Where files are stored

The browser requests files directly from the source. Cloudload does not send links to third-party downloaders or keep them in app history. Files are stored in the current browser’s IndexedDB. Clearing site data removes these copies. Save important files separately on your device. If browser storage is full, Cloudload offers immediate export.

### Development for 0.1.1

The app lives in `docs/` and requires no build or package installation. GitHub Pages serves `/docs` from `main`.

[Project decisions](PROJECT.md#english) · [Tasks](TASKS.md#english) · [Instagram tests](https://github.com/doublden/media-downloader/issues/1)

---

## Local development

**Локальный запуск / Local preview** · Python 3 · [http://127.0.0.1:8000/](http://127.0.0.1:8000/)

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

**Автоматические тесты / Automated tests** · Node.js 20+

```sh
node --test tests/*.test.mjs
```
