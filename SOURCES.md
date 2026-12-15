# Cloudload 0.2.0-dev.3 · Источники / Sources

[Русский](#русский) · [English](#english) · [Проверки / Tests](CHANGELOG.md)

## Русский

### YouTube и Shorts · тестовая сборка, 15 декабря 2026

Ссылка YouTube служит идентификатором, а файл отдаёт его издатель. Превью содержит два проверенных сопоставления:

- [Our Oceans from Space](https://www.youtube.com/watch?v=v3dO7PhYas4) → [исходник NASA SVS](https://svs.gsfc.nasa.gov/14567/), горизонтальный WebM.
- [SpaceBack: Sounding Rockets, 1970](https://www.youtube.com/shorts/POXABc-baq8) → [исходник NASA SVS](https://svs.gsfc.nasa.gov/14278/), вертикальный WebM.

Источник: NASA Goddard Space Flight Center. Публикации разрешено скачивать целиком; условия повторного использования музыки и отдельных кадров указаны на страницах NASA. Для неизвестных ID приложение предлагает вставить прямую ссылку издателя. Плейлисты, извлечение файлов из YouTube, аккаунты и обход ограничений не используются. Действует лимит 100 МБ на файл.

### Что сработало 14 декабря 2026

| Источник | Что было проверено | Что остаётся |
| --- | --- | --- |
| Instagram | Два Reels со звуком и 15 фотографий одной карусели. На втором экземпляре все 17 файлов совпали по SHA-256 с первым прогоном. Повторный экспорт из истории и слайд 02 проверены на Mac. | Одиночный пост с фото, обычный видеопост и смешанная карусель проверены на тестовых данных. Нужны примеры с разрешением автора. |
| Instagram Stories | Два локальных запроса к собственному Cobalt без входа вернули `error.api.link.unsupported` и ноль файлов. | [Причина и варианты](STORIES.md#русский). Обработчик в приложении останавливается локально. |
| TikTok | Длинные и короткие ссылки, видео, набор фото, имена из метаданных и запрет подмены файла проверены на тестовых ответах. | Нужен разрешённый пример с подтверждённым правом на скачивание. Возможность загрузки у конкретной публикации контролирует автор. |
| YouTube и Shorts | Обработаны watch, youtu.be, shorts, live и embed. Проверены передача ID, выбор MP4/H.264 до 720p и приём тестовых байтов через шлюз. | Не подтверждено живое получение файла через YouTube. Для автоматического скачивания нужно разрешение площадки и права на контент. |
| Открытый файл NASA | Прямой MP4 с [NASA SVS][nasa] размером 2 550 761 байт получен на Mac и декодирован FFmpeg. | Проверка прямого источника в Node не проверяет CORS браузера и не доказывает работу YouTube. |
| Остальные площадки | Локальный Cobalt сообщил о 21 включённой площадке с учётом Instagram. 52 варианта ссылок для 20 дополнительных площадок проверены по установленному парсеру. | Возможность загрузки каждой публикации зависит от типа файла и доступности без входа. |

Ещё 18 площадок — Bilibili, Bluesky, Dailymotion, Facebook, Loom, Newgrounds, OK, Pinterest, Reddit, Rutube, Snapchat, SoundCloud, Streamable, Tumblr, Twitch Clips, X/Twitter, Vimeo и VK. Проверяем отдельные публикации. Плейлисты, ленты, ссылки с ключами доступа и закрытые публикации не входят в сценарий. Для SoundCloud нужна полная открытая ссылка на трек.

### Как использовать

1. Убедись, что площадка и автор разрешают скачивание выбранным способом. Скопируй ссылку на один объект. На Mac открой [локальную сборку](LOCAL.md#русский) и нажми пузырь. Ручной ввод доступен в настройках.
2. Для каждого файла приложение измеряет байты и проверяет формат. Файлы до 100 МБ каждый хранятся в истории браузера. Имена начинаются с `reels`, `shorts`, `video`, `post` или `audio`. Значение `stories` зарезервировано. При отсутствии надёжного имени автора отображается `unknown`.
3. На iPhone нажми «Скачать файл» или «Скачать файлы», если системное меню не открылось сразу. Выбери сохранение в «Фото» или «Файлы». Если система отклонила набор, возможна передача ZIP или экспорт по одному из истории. «Скачать через браузер» — запасной способ, он может открыть предпросмотр.
4. Если нужна авторизация, контент ограничен или защищён, остановись. Не предоставляй сессионные данные. Используй разрешённый оригинал от автора или встроенную функцию площадки.

## English

### YouTube and Shorts · preview, December 15, 2026

The YouTube link identifies an item; its publisher serves the file. The preview maps [Our Oceans from Space](https://www.youtube.com/watch?v=v3dO7PhYas4) to the [NASA SVS horizontal WebM](https://svs.gsfc.nasa.gov/14567/) and [SpaceBack: Sounding Rockets, 1970](https://www.youtube.com/shorts/POXABc-baq8) to the [NASA SVS vertical WebM](https://svs.gsfc.nasa.gov/14278/). Credit: NASA Goddard Space Flight Center. The complete works may be downloaded; consult the NASA pages for restrictions on reusing footage and music separately. Other IDs require a creator-provided direct file link. No YouTube extraction, accounts, or bypasses. The 100 MB per-file limit remains.

### Evidence on 14 December 2026

| Source | What was checked | Remaining limits |
| --- | --- | --- |
| Instagram | Two Reels with sound and 15 photos from one carousel. All 17 files on the second instance matched the first run by SHA-256. History export and slide 02 were verified on Mac. | Standalone photo posts, regular video posts and mixed carousels were tested with fixtures. Permitted live examples are still needed. |
| Instagram Stories | Two anonymous checks against the local instance returned `error.api.link.unsupported` and no files. | [Cause and options](STORIES.md#english). The app stops locally. |
| TikTok | Full and short links, video and photo sets, attribution and mismatched media checks using fixture responses. | A permitted example with verified download rights is needed. The creator controls download availability. |
| YouTube and Shorts | Parsed watch, youtu.be, shorts, live and embed links. Verified ID handling, MP4/H.264 request at 720p and a fixture transfer through the gateway. | No verified live YouTube file. Automated downloading requires service authorization and rights to the content. |
| NASA direct file | Received and decoded a 2,550,761-byte MP4 on Mac from [NASA SVS][nasa] using FFmpeg. | The Node transfer does not verify browser CORS or YouTube downloads. |
| Further services | The local instance listed 21 enabled services including Instagram. The installed parser matched 52 input variants across all 20 additional services. | Individual downloads depend on format and availability without sign-in. |

The other 18 services are Bilibili, Bluesky, Dailymotion, Facebook, Loom, Newgrounds, OK, Pinterest, Reddit, Rutube, Snapchat, SoundCloud, Streamable, Tumblr, Twitch Clips, X/Twitter, Vimeo and VK. The app targets individual public items. Feeds, playlists, access keys and private posts are outside this flow. SoundCloud requires a full public track link.

### Using the app

1. Check that the service and creator permit this method of downloading the item. Copy one link, open the [local build](LOCAL.md#english) and tap the bubble. Manual entry is available in Settings.
2. The app measures the bytes and validates the format before writing each file to browser history. The limit is 100 MB per file. Filenames start with `reels`, `shorts`, `video`, `post` or `audio`. The `stories` prefix is reserved. Missing author attribution uses `unknown`.
3. On iPhone, tap Download file or Download files if the share sheet does not open automatically. Choose Photos or Files where available. If the set is declined, use ZIP or export individual items from history. The separate Download in browser fallback may show a preview.
4. Stop if the content is restricted, protected or requires an account. Keep session data private. Use an authorized original supplied by the creator or a built-in download option.

## Ссылки / References

- [Cobalt API](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/docs/api.md) · [Service patterns](https://github.com/imputnet/cobalt/blob/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src/processing/service-config.js)
- [YouTube terms](https://www.youtube.com/static?template=terms) · [YouTube API policy](https://developers.google.com/youtube/terms/developer-policies) · [TikTok downloads](https://support.tiktok.com/en/using-tiktok/exploring-videos/video-downloads/)
- [NASA media permissions](https://svs.gsfc.nasa.gov/help/) · [Web Share](https://www.w3.org/TR/web-share/) · [WebKit clipboard access](https://webkit.org/blog/10855/async-clipboard-api/)

[nasa]: https://svs.gsfc.nasa.gov/15101/
