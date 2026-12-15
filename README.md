# Cloudload · 0.2.0-dev.3

[Русский](#русский) · [English](#english) · [Mac & iPhone](LOCAL.md) · [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1)

## Русский

**Сборка для тестирования.** На [VPS](VPS.md) сохраняется прежний HTTPS-адрес. В этой рабочей копии открой `Test-dev.3.command` для совместной проверки на Mac и iPhone. Нужна та же сеть Wi-Fi и ранее настроенный сертификат. Для отдельного теста площадок на Mac см. [Test-Sources.command](LOCAL.md#русский). Для чистой установки см. [инструкцию](LOCAL.md#русский).

Папка справа открывает **Историю загрузок**. Нажми на имя, чтобы повторно экспортировать локальный оригинал. Файл выделится, история останется открытой. Удаление из истории убирает только копию Cloudload. Имя `post-unknown-cloudload-123456789-02.jpg` обозначает второй слайд. Если подтверждённого ника нет, используется `unknown`.

Локальная версия для Mac и iPhone. Скопируй ссылку на разрешённую публикацию Instagram, открой Cloudload и нажми пузырь. Если браузер не дал доступ к буферу, выбери «Настройки» → «Ввести ссылку вручную». На [GitHub Pages](https://doublden.github.io/media-downloader/) остаётся версия 0.1.1 без Cobalt.

Запусти `./start.command` из каталога проекта. Когда появится адрес, открой [Cloudload на Mac](http://127.0.0.1:8765/). Остановка — `Ctrl+C`. Если приложение уже работает на Mac, открой `iPhone.command` в Finder. Для проверки на телефоне см. [инструкцию по HTTPS и Wi-Fi](LOCAL.md#русский).

| Что вставить | Результат проверки на Mac |
| --- | --- |
| Публичный Reel | Оба MP4 получены и декодированы со звуком. Для первого проверен повторный экспорт из истории. |
| Карусель с фото | 15 из 15 JPG проверены по SHA-256 в ZIP. Проверены порядок в истории после перезагрузки и отдельный второй слайд. |
| Пост с фото или видео | Реализована обработка одиночного файла. Результаты для отдельных ссылок см. в [журнале](CHANGELOG.md#русский). |
| Story | Распознаётся локально, скачивание недоступно. [Сравнение библиотек](STORIES.md#русский). |
| TikTok, YouTube и Shorts | Получены два [разрешённых оригинала](SOURCES.md#русский) по известным ID YouTube. TikTok проверен на тестовых ответах. |
| Другие источники | [21 обработчик и статус проверок](SOURCES.md#русский). |
| Прямая HTTPS-ссылка | JPG, PNG, GIF, WebP, MP4, MOV, WebM, MP3, M4A или Opus до 100 МБ, если источник разрешает чтение через CORS. |

Только для файлов, которые разрешено скачивать. Доступность публикации сама по себе не подтверждает разрешение автора. Cloudload передаёт нормализованный адрес публикации твоему Cobalt на Mac. Внешние загрузчики и учётные данные Instagram не нужны. Обычные прямые ссылки браузер открывает сам.

На Mac отдельный файл скачивается автоматически, карусель выгружается одним ZIP. На iPhone приложение передаёт поддерживаемый набор в системное меню. Если оно не открылось автоматически, нажми «Скачать файл» или «Скачать файлы». При ограничениях на передачу набора доступен ZIP. Сохранение в «Фото» требует выбора в iOS. На iPhone владелец подтвердил загрузку через просмотр в браузере. Изменение экспорта после этого сообщения ещё не проверено на устройстве.

Файлы хранятся в IndexedDB браузера для конкретного адреса. Очистка данных сайта удалит локальную историю. [Проверка хранения](PRIVACY-CHECK.md#русский).

[Архитектура](PROJECT.md#русский) · [Задачи](TASKS.md#русский) · [Проверки и ограничения](CHANGELOG.md#русский)

## English

**Test release.** The [VPS](VPS.md) keeps the same HTTPS address. For a combined test on this Mac and iPhone, open `Test-dev.3.command` on the Mac. Both devices must be on the same Wi-Fi network with the local certificate already set up. For an isolated source test on Mac use [Test-Sources.command](LOCAL.md#english). See the [setup guide](LOCAL.md#english) for a fresh install.

The folder opens **Download history**. Tap a filename to export the local original again. The row stays selected and the history remains open. Deleting an entry removes only the Cloudload copy. For example, `post-unknown-cloudload-123456789-02.jpg` is the second slide. An unverified author is recorded as `unknown`.

Local build for Mac and iPhone. Copy a permitted Instagram link, open Cloudload and tap the bubble. If clipboard access is denied, use **Settings → Enter link manually**. [GitHub Pages](https://doublden.github.io/media-downloader/) still runs version 0.1.1 without Cobalt.

Run `./start.command` from the checkout. When the address appears, open [Cloudload on Mac](http://127.0.0.1:8765/). Press `Ctrl+C` to stop. If the app is already running on Mac, open `iPhone.command` in Finder. See the [HTTPS and Wi-Fi guide](LOCAL.md#english) for iPhone.

| Input | Mac verification |
| --- | --- |
| Public Reel | Both MP4s downloaded and decoded with audio. Repeat export from history verified on the first file. |
| Photo carousel | All 15 JPGs in the ZIP matched their SHA-256 checksums. Verified history order after reload and a separate second slide. |
| Photo or video post | Single-file handling implemented. See the [test log](CHANGELOG.md#english) for individual permalink coverage. |
| Story | Detected locally. Download unavailable. See [library comparison](STORIES.md#english). |
| TikTok, YouTube and Shorts | Two [publisher originals](SOURCES.md#english) were streamed through the VPS preview using exact YouTube IDs. TikTok was fixture-tested. |
| Other sources | [21 handlers and test status](SOURCES.md#english). |
| Direct HTTPS URL | JPG, PNG, GIF, WebP, MP4, MOV, WebM, MP3, M4A or Opus up to 100 MB when the host permits CORS. |

Only download media you have permission to save. A public link alone does not establish the creator’s permission. Cloudload sends a normalized permalink to your own Cobalt on the Mac. No external downloading service or Instagram account credentials are needed. Direct URLs are fetched by the browser.

On Mac, a single file downloads automatically and a carousel downloads as one ZIP. On iPhone, the app sends supported sets to the share sheet. If it does not open automatically, tap **Download file** or **Download files**. ZIP is available if the set cannot be shared. Saving to Photos requires a choice in iOS. The owner reported a successful iPhone download via browser preview. The subsequent share fix still needs a physical retest.

Files live in this browser’s IndexedDB for the current origin. Clearing site data removes local history. See [storage checks](PRIVACY-CHECK.md#english).

[Architecture](PROJECT.md#english) · [Tasks](TASKS.md#english) · [Tests and limits](CHANGELOG.md#english)

## Local development

Node.js 22+ · Node.js 24 tested · [Cobalt API 11.7.1](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) · [AGPL-3.0](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/LICENSE)

```sh
./start.command
# Ctrl+C
./start.command --lan auto
```

```sh
node --test tests/*.test.mjs
```
