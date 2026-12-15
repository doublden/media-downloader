# Cloudload · Проект / Project

[Русский](#русский) · [English](#english) · [0.2.0-dev.3](LOCAL.md) · [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1)

## Русский

### Маршрутизация dev.3

- Для YouTube и Shorts разрешены только точные ID из списка [проверенных оригиналов издателя](SOURCES.md#русский). Шлюз берёт файл по закреплённому HTTPS-адресу без перенаправлений. Не обращается к YouTube и не принимает произвольный адрес для серверной загрузки. Stories остаются отключены.

- [Проверенные источники](SOURCES.md#русский). У браузера и сервера общий разбор в `docs/links.js` и `docs/sources.js`. В запрос передаётся каноническая ссылка, у YouTube сохраняется параметр v, у Bilibili — номер части p. Только для Instagram разрешён резервный путь через проверенные CDN. Для остальных площадок, кроме отдельного маршрута YouTube, ответ должен вести в туннель собственного Cobalt.
- Для TikTok разрешено точное имя из [формата обработчика](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/services/tiktok.js), если ID согласуется с запросом. Произвольные подписи и ник из ссылки игнорируются. Звук от фотокарусели не выдаётся за слайд. Для аудио предусмотрены SoundCloud и раздел аудио Newgrounds.
- Обычный запуск и дополнительная проверка используют разные адреса и хранилища. Не публикуй локальную историю Git с настройками ранних сборок. На GitHub передаётся проверенный снимок поверх опубликованной ветки.

### Локальная сборка 0.2.0-dev.3

База — локальный тег `local/cloudload-0.2.0-dev.2` (`86d12d6`). Разработка идёт в отдельной рабочей копии `feature/0.2.0-dev.3`. Для локального отката останови процесс и запусти `start.command` из прежней папки. Сохрани тот же адрес, браузер и режим запуска. Не очищай данные сайта. VPS остаётся на dev.2.

- [Clipboard API](https://webkit.org/blog/10855/async-clipboard-api/) вызывается по нажатию. Браузер контролирует разрешение. При отказе открывается ручной ввод. Локальный Wi-Fi требует сопряжения один раз за сеанс.
- `docs/batch.js` выполняет очередь по порядку. Счётчик успешных записей увеличивается после фиксации транзакции. Если повреждён один слайд, очередь переходит к следующему. Отмена, отказ в доступе, нехватка места и лимит запросов останавливают очередь. Когда размер известен, процент равен сумме обработанных элементов и доли текущего файла, делённой на число элементов. Слайды имеют равный вес. При неизвестном размере остаются счётчик и байты.
- `docs/media.js` определяет расширение по содержимому. Например, `post-unknown-cloudload-123456789-02.jpg`. У карусели общий десятичный номер и суффиксы с 01. Выбранный слайд сохраняет свой номер. Берём номер медиа из метаданных или цифровой идентификатор из канонической ссылки. Для буквенно-цифрового кода создаём случайный номер. При конфликте ключа IndexedDB запись повторяется с новым номером.
- Для Instagram ник принимается только из поля автора в ответе своего обработчика. Закреплённый [модуль Instagram](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/services/instagram.js) обычно его не возвращает. В таком случае используем `unknown`. Путь ссылки и подпись не доказывают авторство. Для YouTube Shorts используется `shorts`. Префикс `stories` зарезервирован.
- История читает прежнюю базу `cloudload-downloads` версии 1 с хранилищами `metadata` и `files`. Выбор файла сохраняет имя и не инициирует повторный запрос к источнику. Поздний ответ после смены выбора игнорируется. Обновление кеша интерфейса не очищает IndexedDB.
- `docs/export.js` передаёт в [Web Share](https://www.w3.org/TR/web-share/) упорядоченный набор File. В iOS автоматический вызов возможен, если поддержан весь набор и действует [активация](https://webkit.org/blog/13862/the-user-activation-api/). Иначе нужен тап. Результат вызова не подтверждает запись в «Фото». На Mac один файл получает атрибут download, набор упаковывается локально в ZIP без перекодирования. Выше 100 МБ на набор временные ссылки на сохранённые Blob освобождаются, для ZIP файлы читаются из истории.
- Для прямой записи в «Фото» можно отдельно согласовать нативный клиент на [PhotoKit](https://developer.apple.com/documentation/photos/phassetcreationrequest) с правом [addOnly](https://developer.apple.com/documentation/photos/phaccesslevel/addonly). Нативный клиент не создавался. См. [Stories](STORIES.md#русский) и [проверку хранения](PRIVACY-CHECK.md#русский).

### Принципы

Нажатие на пузырь запускает загрузку разрешённого медиа. Для экспорта браузер может потребовать ещё одно действие. Главный сценарий — Instagram на iPhone. Сохраняем временный дизайн 0.1.1, две локализации и три режима темы. Новый дизайн, выпуск в магазинах и публичный сервер требуют отдельного решения. Без регистрации, подписок, рекламы и рекламной аналитики.

### Как проходит загрузка

1. `docs/app.js` читает буфер при нажатии на пузырь или принимает текст из формы. `docs/media.js` распознаёт публикацию, удаляет отслеживающие параметры и сохраняет выбор слайда. Прямые файлы по-прежнему запрашиваются браузером.
2. `docs/cobalt.js` отправляет ссылку на `POST /api/resolve` того же сайта. `server/gateway.mjs` повторно проверяет запрос. `server/cobalt.mjs` запрашивает собственный Cobalt через `POST /` с `alwaysProxy: true` и `localProcessing: "disabled"`.
3. Для `tunnel`, `redirect` и `picker` возвращаются одноразовые идентификаторы. Сервер принимает только адреса своего туннеля и HTTPS-адреса разрешённых медиадоменов Instagram. Проверка повторяется на каждом перенаправлении. Миниатюры и отдельная музыкальная дорожка не считаются файлами публикации. При `local-processing` приложение сообщает об отсутствии сборки, при `error` показывает понятную причину.
4. Через `GET /api/file/<id>` байты поступают потоком. Срок действия идентификатора — до 10 минут. Считаем размер фактически полученных блоков. Проценты считаем только для точного размера без кодирования. Для карусели указываем текущий файл и общее число. Лимит на один файл — 100 000 000 байт.
5. Проверяем структуру файла, размеры фото либо видеодорожку и длительность. Только после завершения транзакции в `docs/storage.js` показываем сохранение в IndexedDB. Если хранилище недоступно, предлагаем сразу экспортировать текущий файл и прерываем очередь. Кеш сервис-воркера содержит только интерфейс.

### Доступ и лицензия

- `server/main.mjs` раздаёт только файлы приложения и два маршрута API. По умолчанию оба сервиса доступны лишь на Mac. В режиме Wi-Fi включается дополнительный HTTPS-адрес на частном IPv4. Код сопряжения вводится в приложении и остаётся в памяти страницы. Cobalt остаётся на loopback. Настройка CORS не требует разрешать все источники.
- Не запрашиваем пароль, cookies или токены аккаунта. Cobalt может использовать временные технические параметры анонимной страницы. У модуля Stories в этой версии есть явное требование cookies аккаунта. Обходов доступа и DRM нет. Ссылки на пользовательские публикации и содержимое файлов не включаются в Git.
- [Cobalt API 11.7.1](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) запускается отдельным процессом без изменений по [AGPL-3.0](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/LICENSE). Node-установка закреплена за этим коммитом. Для Compose используется официальный тег 11. При распространении проверить соответствие лицензии конкретного образа и исходников. При сетевом доступе к модифицированному Cobalt предоставить пользователям соответствующий исходный код. Лицензия Cloudload пока не выбрана.

### Тестовый VPS с открытым доступом

Владелец согласовал тест на выделенном VPS VDSina с 1 ГБ памяти. [Установка и проверка](VPS.md) отделены от локального запуска. HTTPS завершается в Cloudload. Cobalt работает в том же сетевом пространстве контейнеров с адресом `127.0.0.1:9000`. Наружу доступен только порт приложения 443 и на время проверки сертификата порт 80. С 14.12.2026 по решению владельца сайт открывается без кода. Включены ограничения частоты запросов и параллельных передач. Для установки не используется ключ API хостинга. У нового адреса своё хранилище браузера. Для запросов к собственному API клиент использует `mode: same-origin` и `referrerPolicy: strict-origin`. Шлюз требует точного совпадения Origin при POST. Прямые ссылки на файлы по-прежнему используют `no-referrer`.

### Работа над проектом

**01 — Управление проектом** фиксирует требования и приоритеты. **02 — Разработка** отвечает за архитектуру, реализацию, тесты и релизы. **03 — Дизайн** отвечает за визуальную систему и проверку интерфейса.

Перед началом сверить [задачи](TASKS.md#русский) и [историю изменений](CHANGELOG.md#русский). Существенные изменения согласовывать с владельцем. Для параллельной работы использовать разные ветки. Сохранять обе языковые версии документов в одном коммите.

## English

### dev.3 routing

- YouTube and Shorts use only exact IDs from the [verified publisher originals](SOURCES.md#english). The gateway streams the fixed HTTPS URL without redirects, does not query YouTube, and is not an arbitrary URL proxy. Story downloads remain disabled.

- See [verified sources](SOURCES.md#english). Browser and server share the parser in `docs/links.js` and `docs/sources.js`. The normalized URL retains YouTube v and Bilibili p. Instagram keeps its checked CDN fallback. Other media results, except the separate YouTube route, must use tunnels on the configured local instance.
- For TikTok, accept the exact [adapter filename format](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/services/tiktok.js) when the ID agrees with the request. Ignore arbitrary captions and the username in a supplied link. The soundtrack of a photo carousel is not a slide. Audio paths include SoundCloud and Newgrounds audio.
- Regular and isolated previews use separate origins and storage. Keep local Git history containing earlier machine settings private. Publish the reviewed snapshot on top of the public repository history.

### Local build 0.2.0-dev.3

The baseline is local tag `local/cloudload-0.2.0-dev.2` (`86d12d6`). Development uses a separate worktree on `feature/0.2.0-dev.3`. To roll back locally stop the process and run `start.command` from the original folder. Keep the same origin, browser and launch mode. Do not clear site data. The previous VPS release is retained for rollback.

- The tap handler invokes the [Clipboard API](https://webkit.org/blog/10855/async-clipboard-api/). The browser handles permission. Denial opens manual input. Wi-Fi pairing is still required once per local session.
- `docs/batch.js` processes files in order and counts successful transactions after commit. An isolated bad slide can be skipped. Cancellation, denial, quota exhaustion and rate limiting stop the queue. With a known length, progress equals processed items plus the measured fraction of the current file, divided by item count. Each slide has equal weight. Unknown length leaves the counter and received bytes visible.
- `docs/media.js` verifies the extension from the file contents. Example name `post-unknown-cloudload-123456789-02.jpg`. Carousel items share an ID with suffixes starting at 01. A selected slide retains its original position. Use a supplied numeric media ID or numeric permalink component. For shortcodes, generate a random decimal ID. Retry with a fresh ID on an IndexedDB key collision.
- For Instagram, accept a username only from the author field of our trusted resolver. The pinned [Instagram adapter](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/services/instagram.js) usually omits it. Use `unknown` without inferring identity from a URL or caption. YouTube Shorts use `shorts`. The `stories` prefix is reserved.
- History reads version 1 of `cloudload-downloads` with its original `metadata` and `files` stores. Export uses the stored name and local file. A selection guard ignores stale reads. Updating the shell cache leaves IndexedDB alone.
- `docs/export.js` prepares an ordered File array for [Web Share](https://www.w3.org/TR/web-share/). On iOS it requests the share sheet automatically if the entire set is supported and [activation](https://webkit.org/blog/13862/the-user-activation-api/) is still active. Otherwise tap to export. A fulfilled share promise cannot confirm a Photos save. Mac requests one ordinary download or an uncompressed local ZIP for multiple files. Above 100 MB combined, references to saved blobs are released and the archive reads originals from history.
- Direct Photos integration could use a separately approved native client with [PhotoKit](https://developer.apple.com/documentation/photos/phassetcreationrequest) and [addOnly](https://developer.apple.com/documentation/photos/phaccesslevel/addonly) permission. No native app was created. See [Stories](STORIES.md#english) and [storage checks](PRIVACY-CHECK.md#english).

### Principles

Cloudload saves permitted media with one tap after copying a link. The primary use case is Instagram on iPhone. Keep the temporary 0.1.1 design, two languages and three theme choices. The new design, store distribution and public hosting require separate decisions. No account, subscription, ads or ad analytics.

### Download path

1. `docs/app.js` reads the clipboard on a bubble tap or accepts manual entry. `docs/media.js` identifies the publication, strips tracking parameters and retains the slide selection. The browser still fetches direct files itself.
2. `docs/cobalt.js` sends the link to same-origin `POST /api/resolve`. `server/gateway.mjs` checks the request again. `server/cobalt.mjs` calls the owner’s Cobalt via `POST /` with `alwaysProxy: true` and `localProcessing: "disabled"`.
3. Responses of type `tunnel`, `redirect` and `picker` produce single-use IDs. The server accepts only its own tunnel and HTTPS URLs on allowed Instagram media domains. It repeats validation on redirects. Thumbnails and separate music tracks do not count as publication media. A `local-processing` response reports an unsupported assembly step. An `error` displays a localized explanation.
4. `GET /api/file/<id>` streams the bytes. IDs last up to ten minutes. Progress counts actual chunks. Only an exact, unencoded length enables percentages. Carousels report item number and total count. Each file is limited to 100,000,000 bytes.
5. Validate file structure and image dimensions or video track and duration. Report storage only after the IndexedDB transaction in `docs/storage.js` completes. If storage fails, stop the queue and offer immediate export of the current file. The service worker caches interface assets only.

### Access and licensing

- `server/main.mjs` serves only application assets and two API routes. Both services default to Mac-only access. Wi-Fi mode adds HTTPS on a private IPv4 address. The pairing code is entered in the app and kept in page memory. Cobalt stays on loopback. No wildcard CORS is required.
- No account passwords, cookies or tokens are requested. Cobalt may use transient technical values from the anonymous page. Its Stories module explicitly requires account cookies. No access-control or DRM bypass. Personal sample links and downloaded media stay outside Git.
- [Cobalt API 11.7.1](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api) runs as a separate unmodified process under [AGPL-3.0](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/LICENSE). The Node install pins this commit. Compose uses the official major version 11 tag. Verify the corresponding source and license for the actual image before distribution. Offer corresponding source to network users of any modified Cobalt deployment. Cloudload’s own license is undecided.

### Public VPS trial

The owner approved testing on a dedicated 1 GB VDSina instance. [Deployment and validation](VPS.md) are separate from local startup. Cloudload terminates HTTPS. Cobalt shares its network namespace at `127.0.0.1:9000`. The stack publishes port 443 and temporarily uses port 80 for certificate validation. On 14 Dec 2026 the owner requested public access without login. Request and concurrency limits are enabled. No hosting API keys are required. The new origin has independent browser storage. Calls to the app API use `mode: same-origin` and `referrerPolicy: strict-origin`. The gateway requires an exact Origin match for POST. Direct file links still use `no-referrer`.

### Working agreements

**01 — Project management** maintains requirements and priorities. **02 — Development** covers architecture, implementation, tests and releases. **03 — Design** owns the visual system and interface reviews.

Read the [tasks](TASKS.md#english) and [changelog](CHANGELOG.md#english) before starting. Agree on major changes with the owner. Use separate branches for concurrent work. Update both language versions in the same commit.
