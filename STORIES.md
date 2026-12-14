# Cloudload 0.2.0-dev.3 · Instagram Stories

[Русский](#русский) · [English](#english) · [Источники / Sources](#sources)

## Русский

**Загрузку Stories по ссылке не включаем.** Ни один проверенный вариант не даёт одновременно устойчивого доступа к конкретной истории произвольного открытого профиля без входа и документированного разрешения на такой доступ. Открытая публикация, подписка на автора и разрешение на автоматизированный сбор — разные условия.

Для dev.3 проверены документация и исходники. В предыдущем тесте Cloudload запрос Story без cookies вернул HTTP 400 и `error.api.link.unsupported`. При этом результат запроса не доказывает, что история истекла или профиль закрыт. В повторной локальной проверке dev.3 оба согласованных примера вернули этот же код без файла. Ссылки не публикуются. Аккаунты, библиотеки и дополнительные процессы не подключались.

### Сравнение

| Вариант | Конкретная история и форматы | Доступ и надёжность | Нагрузка сверх текущего VPS |
| --- | --- | --- | --- |
| [Meta API][meta] | Список активных историй подключённого профессионального аккаунта. Для выбора нужна точная привязка к объекту API. Фото и видео, иногда без URL файла. | Токен и права на аккаунт. Истории доступны до 24 часов. [Business Discovery][discovery] документирует доступ к публикациям других профессиональных профилей через [media][media], где Stories исключены. | Возможен HTTP-клиент в существующем сервере. Понадобится защита токенов и контроль квот. |
| [Cobalt 11.7.1][cobalt] · AGPL-3.0 | Вживую проверены Reels и фотокарусель. Получение точной Story по ссылке для обоих форматов у нас не подтверждено. | Без входа тест не прошёл. Есть [сообщение о сбое][cobalt-issue] с сессией на отдельных бизнес-аккаунтах. | Уже работает в отдельном контейнере. |
| [Instaloader][il] · MIT | [StoryItem.from_mediaid][item] принимает ID из ссылки. В модели есть фото и видео. | Штатное получение Stories требует входа даже при указании ID профиля. Разбор ID не подтверждает доступ к файлу. | Python 3.10+. Штатная загрузка пишет файлы на диск. |
| [instagrapi][ig] · MIT | Есть разбор ссылки, чтение по ID и загрузка JPG или MP4. | Авторы указывают, что анонимное получение списка не гарантировано. Для надёжного чтения обычно нужна сессия. Используются неофициальные интерфейсы. | Python 3.11+, Pillow, сетевые зависимости. Штатная загрузка возвращает путь к файлу. |
| [gallery-dl][gallery] · GPL-2.0-only | Обработчик сопоставляет ID из ссылки с элементом Stories. Обрабатывает изображения и видео. | При отсутствии данных запрашивает авторизованные cookies. Доступ без входа и подписки не гарантирован. | Python 3.8+. Потребуется исключить штатную запись на диск. |
| [yt-dlp][yt] · Unlicense для исходников | Поддерживает отдельный ID в режиме одного объекта. Оставляет элементы с доступными медиапотоками. Надёжное сохранение фотосторис не подтверждено. | При недоступности данных требует входа. Нет устойчивого анонимного сценария для обоих форматов. | Python 3.11+. Для объединения дорожек нужен FFmpeg. У [готовых сборок][yt-license] лицензии могут отличаться. |

Все четыре Python-проекта выпускали обновления в ноябре или декабре 2026 года. Даты и версии указаны ниже. Свежий выпуск не гарантирует совместимость с последующими изменениями Instagram. На VPS с 1 ГБ памяти потребление новых обработчиков не измеряли. Перед подключением любого из них нужно проверить пиковую память, временные файлы и журналы при успешной загрузке, отмене и ошибке. Установка дополнительного сервиса сейчас не требуется.

### Решение и условия повторной проверки

- Для Reels и постов сохранить текущий путь. Ссылку Story распознавать локально и объяснять, что скачивание недоступно. Исключить повторные попытки через другие движки. Можно импортировать исходный файл, полученный от автора с разрешением.
- Сервисный аккаунт мог бы перенести вход на сервер. Он не даёт разрешения на автоматизированный сбор и создаёт риск выдачи другим людям контента, видимого только этому аккаунту. [Позиция Meta][rules] касается и общедоступных материалов. Не создавать аккаунт и не подключать сессию без отдельного решения владельца и подтверждённых прав на данный сценарий.
- Реалистичный узкий вариант для отдельного согласования — официальный API для собственных историй подключившегося профессионального автора. Выдачу ограничить этим автором. Проверить точное соответствие ID, реальный файл фото и видео, отсутствие URL по условиям платформы, чужую или истёкшую историю и отзыв прав. При неподтверждённом ID или недоступности файла завершать запрос без сохранения.

## English

**Keep automatic Story downloads disabled.** None of the reviewed options offers both reliable access to a particular Story from any public profile without login and documented permission for that use. Visibility, following an account and authorization for automated collection are separate conditions.

This dev.3 review covered documentation and source code. A previous Cloudload Story request without cookies returned HTTP 400 and `error.api.link.unsupported`. This does not establish that the Story had expired or the profile was private. A separate dev.3 run on the local instance returned the same code and zero files for both approved examples. Their links remain private. No accounts, libraries or processes were added.

### Comparison

| Option | Individual Story and formats | Access and reliability | Additional VPS requirements |
| --- | --- | --- | --- |
| [Meta API][meta] | Lists active Stories for a connected professional account. A link must match an API object exactly. Photos and videos may lack a media URL. | Account permissions and a token are required. Stories are available for up to 24 hours. [Business Discovery][discovery] documents other professional accounts’ [media][media] edge, which excludes Stories. | Could use the existing HTTP client with token protection and quota checks. |
| [Cobalt 11.7.1][cobalt] · AGPL-3.0 | Live tests covered Reels and a photo carousel. Neither Story format has been verified by permalink in Cloudload. | The anonymous test failed. A [reported issue][cobalt-issue] affects some business accounts even with a session. | Existing container. |
| [Instaloader][il] · MIT | [StoryItem.from_mediaid][item] accepts a media ID from the link. The model supports photos and videos. | Standard Story retrieval requires login even with an explicit profile ID. Parsing an ID alone does not establish access. | Python 3.10+. Standard downloads write to disk. |
| [instagrapi][ig] · MIT | Parses Story links, looks up IDs and downloads JPG or MP4 files. | The maintainers explicitly warn that anonymous listing can fail. Reliable retrieval usually needs a session. Uses unofficial interfaces. | Python 3.11+, Pillow and network dependencies. Standard downloads return a file path. |
| [gallery-dl][gallery] · GPL-2.0-only | Matches a Story entry by the media ID in the link. Supports images and videos. | Requests authenticated cookies when data is unavailable. No reliable access without login or following the author. | Python 3.8+. Would need to prevent default disk writes. |
| [yt-dlp][yt] · Unlicense for source | Supports an individual ID in single-item mode. Filters for playable formats. Reliable photo Story retrieval remains unverified. | Requests login when data is unavailable. No reliable anonymous path for both formats. | Python 3.11+. FFmpeg for merging tracks. [Binary licenses][yt-license] may vary. |

All four Python projects shipped updates in November or December 2026. Versions and dates appear below. Recent releases cannot guarantee compatibility with future Instagram changes. Memory use on the 1 GB VPS has not been measured for new handlers. Before integrating one, measure peak memory, temporary files and logs after success, cancellation and failure. No extra service is needed now.

### Decision and conditions for reconsideration

- Keep Reels and feed posts on their existing route. Recognize Story links locally and explain that downloading is unavailable. Do not retry through other engines. Users can import an original file supplied with the creator’s permission.
- A service account could move authentication to the server. It provides no permission for automated collection and could expose account-only content to other people. [Meta’s position][rules] covers publicly visible material too. Require separate owner approval and verified rights for this use before creating an account or connecting a session.
- A narrower option for separate approval is an official integration limited to the connected professional creator’s own Stories. Restrict delivery to that creator. Verify exact ID matching, real photo and video files, unavailable media URLs, expired or unrelated Stories and revoked permissions. Stop without saving if the ID cannot be verified or the file is unavailable.

## Sources

14.12.2026 · Справочные версии пакетов и даты загрузки в PyPI / Reference package versions and PyPI upload dates

- Meta · [IG User][user] · [Stories][meta] · [Media fields][fields] · [Business Discovery][discovery] · [Media limitations][media] · [Automated collection][rules]
- Cobalt · [API and license][cobalt] · [Issue #1579][cobalt-issue]
- Instaloader · [4.16.1 · 29.11.2026](https://pypi.org/project/instaloader/4.16.1/) · [Project](https://github.com/instaloader/instaloader) · [Stories][il] · [StoryItem][item]
- instagrapi · [3.2.26 · 04.12.2026](https://pypi.org/project/instagrapi/3.2.26/) · [Project](https://github.com/subzeroid/instagrapi) · [Stories and anonymous access][ig]
- gallery-dl · [1.32.22 · 04.12.2026](https://pypi.org/project/gallery-dl/1.32.22/) · [Supported sites](https://gdl-org.github.io/docs/supportedsites.html) · [Instagram extractor][gallery]
- yt-dlp · [2026.12.12 · 13.12.2026](https://pypi.org/project/yt-dlp/2026.12.12/) · [Instagram extractor][yt] · [Licenses and dependencies][yt-license]

[user]: https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user
[meta]: https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/stories
[fields]: https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media
[discovery]: https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/business_discovery
[media]: https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media
[rules]: https://about.fb.com/news/2020/11/combating-clone-sites/
[cobalt]: https://github.com/imputnet/cobalt/blob/main/api/README.md
[cobalt-issue]: https://github.com/imputnet/cobalt/issues/1579
[il]: https://instaloader.github.io/module/instaloader.html#instaloader.Instaloader.download_stories
[item]: https://instaloader.github.io/module/structures.html#instaloader.StoryItem.from_mediaid
[ig]: https://subzeroid.github.io/instagrapi/latest/usage-guide/story/
[gallery]: https://github.com/mikf/gallery-dl/blob/master/gallery_dl/extractor/instagram.py
[yt]: https://github.com/yt-dlp/yt-dlp/blob/master/yt_dlp/extractor/instagram.py
[yt-license]: https://github.com/yt-dlp/yt-dlp#license
