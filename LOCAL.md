# Cloudload · Mac + iPhone

[Русский](#русский) · [English](#english) · [Cobalt API](https://github.com/imputnet/cobalt/blob/main/docs/api.md) · [Installation](https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md) · [Apple](https://support.apple.com/en-ie/102390)

## Русский

### Отдельная проверка площадок

Обычный запуск dev.3 через `./start.command` включает доступные обработчики 11.7.1. После обновления перезапусти прежний процесс, чтобы шлюз раздавал новые модули. Для отключения отдельных источников задай `CLOUDLOAD_DISABLED` со списком имён Cobalt через запятую. Для локальной работы приложения оставь Instagram включённым.

На Mac с уже установленной в этой ветке Node-версией Cobalt запусти `./Test-Sources.command`. Этот режим использует порт 9001 и [локальное приложение](http://127.0.0.1:8767/) с отдельной историей, проверяет доступность файлов интерфейса и записывает сводку в `.local/source-status.json`. Изменения серверных модулей перезапускают процесс. Для остановки нажми Ctrl+C. На iPhone этот адрес недоступен.

Дополнительно можно создать `.local/source-checks.txt` до запуска. До десяти разрешённых ссылок по одной на строку. Список читается один раз и переименовывается в `.local/source-checks.used`. Диагностика получает медиа в память, проверяет длину и декодирование, а для Stories проверяет только ответ своего Cobalt без входа. Результаты без исходных URL находятся в `.local/source-results.json`. Отказ декодирования через канал возможен для видео с индексом в конце. Для него используй `./check.command` с обычным запуском. [Покрытие](SOURCES.md#русский).

### Быстрая проверка dev.3 на этом Mac

1. Останови предыдущий локальный запуск через Ctrl+C. В рабочей копии dev.3 открой `Test-dev.3.command`. Он использует установленный Cobalt, локальные примеры и ранее доверенный сертификат Wi-Fi, если тот подходит текущему адресу. Если сертификат не подходит, работает только Mac. SSH и VPS не задействованы. Диагностические копии тестовых файлов останутся на Mac.
2. Открой [Cloudload на Mac](http://127.0.0.1:8765/). В настройках проверь dev.3. Скопируй разрешённый Reel, нажми пузырь и дождись MP4. Проверь карусель целиком, ZIP и выбор `?img_index=2`. Проверь имя, время, размер, повторный экспорт и удаление тестовой записи из истории.
3. На iPhone в той же сети открой локальный адрес HTTPS из окна запуска. При предупреждении о сертификате остановись. Введи код только в приложении. Проверь системное «Вставить», отказ и ручной ввод. Проверь ролик и несколько фото через «Скачать файл» или «Скачать файлы». Выбери сохранение, затем открой «Фото» и проверь количество, изображение и звук.
4. Повтори экспорт из истории. Убедись, что она осталась открытой. Проверь «Готово» в обоих окнах с касанием и с Tab на Mac, в двух темах и на обоих языках. Обнови страницу и проверь старую запись. Отдельно повтори со значка на экране «Домой». На локальном адресе не будет истории VPS. Не переустанавливай приложение для проверки обновления.
5. Останови тест через Ctrl+C. Если нужен новый сертификат, используй обычную инструкцию ниже. Для отката запусти прежнюю копию dev.2 по тому же адресу.

### Запуск на Mac

Открой Терминал в папке этой ветки. При первом запуске нужен интернет для установки зависимостей. Скрипт ищет Node.js 22+ в системе и в локальном окружении Codex. Если запущен Docker с Compose, используется официальный контейнер `ghcr.io/imputnet/cobalt:11`. Иначе нужны Git, pnpm и Node.js. На этом Mac проверен вариант с Node.js 24.24.0 и pnpm 9.6.0. Для сборки нативных зависимостей могут потребоваться инструменты командной строки Xcode.

```sh
./start.command
```

1. Дождись сообщений с версией Cobalt и адресом Cloudload. Открой [приложение на Mac](http://127.0.0.1:8765/). У [API](http://127.0.0.1:9000/) в списке сервисов должен быть `instagram`.
2. Скопируй ссылку на разрешённый Reel или пост. Нажми пузырь и разреши вставку либо введи ссылку через настройки. В карусели загружаются все элементы по порядку. Параметр `img_index=2` выбирает второй.
3. Дождись сообщения о сохранении. Перезагрузи страницу, открой папку справа, выбери файл и сохрани копию. Проверь начало и конец видео, звук и размеры фото. Во время загрузки можно нажать «Отменить». Уже сохранённые слайды останутся в папке.
4. Для остановки нажми `Ctrl+C` в окне скрипта. Если Docker был запущен вручную, останови контейнер из каталога проекта командой `docker compose down`. Версия на Pages от этого не меняется.

Для своего уже работающего Cobalt задай его адрес. Значение `API_URL` внутри Cobalt должно совпадать. В локальной сборке принимаются только адреса этого компьютера.

```sh
COBALT_API_URL=http://127.0.0.1:9000/ ./start.command
```

### Safari на iPhone

**Если Cloudload уже работает на Mac**, оставь его окно открытым. В Терминале нажми ⌘N. В новом окне открой каталог ветки и запусти `./iPhone.command`. Можно также дважды нажать на `iPhone.command` в Finder. Скрипт подключится к уже запущенному Cobalt и откроет только порт 8766. Если Cobalt остановлен, запустятся оба сервиса. Дождись адреса HTTPS и кода, затем переходи к шагу 2. Команды, введённые в окно работающего сервера, не выполняются до возврата приглашения оболочки. Чтобы остановить только дополнительный HTTPS-сервер, нажми `Ctrl+C` во втором окне.

1. Подключи устройства к одной доверенной сети Wi-Fi. Останови предыдущий запуск. Выполни команды ниже. Вторая команда открывает Finder. Если автоматический выбор не подходит, замени `auto` на частный IPv4 Wi-Fi интерфейса Mac.
2. Передай по AirDrop **только Cloudload-WiFi.crt**. Не передавай файлы ключей. На iPhone открой «Настройки» → «Профиль загружен». Сверь имя Cloudload WiFi, адрес и отпечаток SHA-256 с выводом Терминала. Установи профиль, только если это твой сертификат.
3. Открой «Настройки» → «Основные» → «Об этом устройстве» → «Доверие сертификатам». Включи доверие только для созданного Cloudload WiFi. Это системное доверие к временному корневому сертификату. Ключ подписи удаляется сразу после выпуска сертификата сервера. Если Safari предупреждает об ошибке, остановись и проверь адрес и профиль.
4. В Safari открой HTTPS-адрес из Терминала с портом 8766. Нажми пузырь после копирования ссылки. Если браузер запретил вставку, введи адрес вручную. Введи 8 цифр из Терминала в окне Cloudload. Код меняется при перезапуске. Для подключения через домашний экран выбери «Поделиться» → «На экран Домой».
5. Проверь сохранение, повторное открытие и «Поделиться» → «Сохранить видео» или «Сохранить в Файлы». Браузер и установленное приложение могут хранить данные раздельно. Если Wi-Fi адрес изменится, старые загрузки останутся привязаны к прежнему адресу.
6. После проверки останови сервер, отключи доверие и удали профиль через «Основные» → «VPN и управление устройством». Сертификат сервера действует 30 дней. При смене IP или перевыпуске установи новый профиль, удалив старый. Не открывай порты на роутере.

```sh
./start.command --lan auto
# В другом окне из той же папки
open -R Cloudload-WiFi.crt
```

### Диагностика

- Если приложение сообщает о запрете, приватности или требовании входа, останови попытку. При необходимости попроси у автора разрешённый оригинал. Для Stories этот режим Cobalt не подходит.
- `error.api.fetch.empty` и `error.api.fetch.fail` означают, что Cobalt не получил пригодный ответ. По такому коду нельзя установить, запретил ли Instagram доступ. При 429 подожди, при ошибке порта проверь, не запущена ли другая копия.
- `./check.command "URL"` при работающем сервере проверяет файл, записывает его в `.local/checks/`, сверяет байты и запускает FFmpeg, если он доступен. Без аргументов берутся ссылки из локального файла `.local/samples.txt` по одной на строку. `./start.command --check` совмещает запуск с этой проверкой. Отчёт и тестовые файлы остаются на Mac, их можно удалить после проверки.
- `./start.command --probe --lan auto` дополнительно проверяет ответы Cobalt для двух примеров из его тестов YouTube и Shorts. Файлы YouTube не скачиваются. Итог без адресов записывается в `.local/youtube-probe.json`.

## English

### Separate source checks

The usual dev.3 `./start.command` enables the available 11.7.1 handlers. Restart any previous process after updating so the gateway serves the new modules. Set `CLOUDLOAD_DISABLED` to a comma-separated list of Cobalt names to disable specific handlers. Keep Instagram enabled for the startup check.

On Mac with the Node version of Cobalt installed in this checkout, run `./Test-Sources.command`. This mode uses port 9001 and a [loopback preview](http://127.0.0.1:8767/) with separate history. It checks shell assets and writes `.local/source-status.json`. Server module changes restart the preview. Stop with Ctrl+C. This address is Mac-only.

Optionally prepare `.local/source-checks.txt` before launch with up to ten permitted links, one per line. The list is read once and renamed to `.local/source-checks.used`. The check receives media in memory, verifies byte counts and decoding and only checks the local cookie-free API response for Stories. Results without URLs are written to `.local/source-results.json`. A pipe decode failure may indicate an index at the end of a video. Use `./check.command` with the regular launcher for a seekable file. See [coverage](SOURCES.md#english).

### Quick dev.3 test on this Mac

1. Stop the previous local run with Ctrl+C. Open `Test-dev.3.command` from the dev.3 worktree. It uses the installed Cobalt, local samples and the earlier Wi-Fi certificate when valid for this Mac. Without a matching certificate it runs on Mac only. No SSH or VPS changes. Diagnostic file copies stay on Mac.
2. Open [Cloudload on Mac](http://127.0.0.1:8765/). Check for dev.3 in Settings. Copy a permitted Reel, tap the bubble and check the MP4. Try a carousel, its ZIP and `?img_index=2`. Verify name, time, size, repeat export and deleting a test file from history.
3. On the same Wi-Fi network open the printed local HTTPS address on iPhone. Stop on certificate warnings. Enter the code only in Cloudload. Check the system Paste prompt, permission denial and manual input. Try one Reel and multiple photos with Download file or Download files. Choose the save action and verify the count, picture and sound in Photos.
4. Export again from history and confirm that the dialog stays open. Test Done in both dialogs with touch and Mac keyboard Tab in both themes and languages. Reload and reopen an old entry. Repeat separately in the installed Home Screen app. Local history is separate from the VPS. Do not reinstall the app to test an update.
5. Stop with Ctrl+C. For a new certificate, follow the standard instructions below. To roll back, launch the original dev.2 worktree at the same address.

### Run on Mac

Open Terminal in this checkout. The initial dependency install needs internet access. The launcher looks for Node.js 22+ on the system or in the local Codex runtime. When Docker with Compose is running it uses the official `ghcr.io/imputnet/cobalt:11` image. Otherwise it needs Git, pnpm and Node.js. Node.js 24.24.0 and pnpm 9.6.0 were tested on this Mac. Native builds may require Xcode Command Line Tools.

```sh
./start.command
```

1. Wait for the Cobalt version and Cloudload address. Open [the app on Mac](http://127.0.0.1:8765/). The [API](http://127.0.0.1:9000/) should list `instagram`.
2. Copy a permitted Reel or post link. Tap the bubble and allow paste, or enter the link via Settings. Carousels download in order. Use `img_index=2` for just the second item.
3. Wait for the saved message. Reload, open Downloads at the top right, select a file and save a copy. Check the start and end of the video, sound and image dimensions. **Cancel** stops the transfer and retains completed items.
4. Press `Ctrl+C` in the launcher window to stop. If you started Docker manually, run `docker compose down` in this checkout. The Pages version remains unchanged.

To use your own running Cobalt, specify its address. Its internal `API_URL` must match. Only loopback origins are accepted in this build.

```sh
COBALT_API_URL=http://127.0.0.1:9000/ ./start.command
```

### Safari on iPhone

**If Cloudload is already running on the Mac**, keep its window open. Press ⌘N in Terminal. In the new window change to this checkout and run `./iPhone.command`. You can also double-click `iPhone.command` in Finder. The launcher reuses the running Cobalt and opens only port 8766. If Cobalt is stopped, both services start. Wait for the HTTPS address and pairing code, then continue with step 2. Commands entered into a running server window will not execute until the shell prompt returns. To stop just the additional HTTPS server press `Ctrl+C` in the second window.

1. Join both devices to the same trusted Wi-Fi. Stop the previous launcher. Run the commands below. The second opens Finder. Replace `auto` with the Mac’s private Wi-Fi IPv4 address if needed.
2. AirDrop **only Cloudload-WiFi.crt**. Never transfer key files. On iPhone, open **Settings → Profile Downloaded**. Compare the Cloudload WiFi name, address and SHA-256 fingerprint with Terminal. Install only your own certificate.
3. Go to **Settings → General → About → Certificate Trust Settings**. Enable trust only for the generated Cloudload WiFi certificate. This grants system trust to a temporary root. Its signing key is deleted as soon as the server certificate is issued. If Safari shows a warning, stop and check the address and profile.
4. Open the printed HTTPS address on port 8766 in Safari. Copy a link, tap the bubble and allow paste, or enter it manually. Enter the eight digits from Terminal in Cloudload. This code changes after restart. Optionally use **Share → Add to Home Screen**.
5. Check storage, reopening and **Share → Save Video** or **Save to Files**. Safari and a Home Screen app may store data separately. Changing the Wi-Fi address leaves prior downloads tied to the old origin.
6. Stop the server after testing. Disable trust and remove the profile in **General → VPN & Device Management**. The leaf certificate lasts 30 days. On address changes or renewal, remove the old profile and install the new one. Do not forward router ports.

```sh
./start.command --lan auto
# In a second window in this directory
open -R Cloudload-WiFi.crt
```

### Diagnostics

- Stop on private, restricted or sign-in-only content. Ask the creator for a permitted original if needed. Stories are unavailable in this Cobalt configuration.
- `error.api.fetch.empty` and `error.api.fetch.fail` indicate that Cobalt obtained no usable response. They cannot establish an Instagram block. Wait on HTTP 429. Check for duplicate launchers if a port is occupied.
- With the server running, `./check.command "URL"` validates the file, writes it under `.local/checks/`, checks the bytes and invokes FFmpeg if available. With no arguments it reads one link per line from `.local/samples.txt`. Use `./start.command --check` to start and check in one step. The reports and media remain on the Mac and can be deleted after testing.
- `./start.command --probe --lan auto` also probes Cobalt’s two upstream YouTube and Shorts examples. It skips media downloads and writes the URL-free result to `.local/youtube-probe.json`.
