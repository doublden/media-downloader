# Cloudload 0.2.0 · VDSina

[Русский](#русский) · [English](#english) · [Mac](LOCAL.md) · [Cobalt](https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md) · [Certbot](https://letsencrypt.org/2026/03/11/shorter-certs-certbot)

## Русский

**VPS остаётся на dev.2. Обновление требует отдельного согласования.** Проверка dev.3 проходит [локально](LOCAL.md#русский). Скрипты ниже читают IPv4 из переменной CLOUDLOAD_VPS_IP или файла .local/vps-host.txt с одним адресом. Никогда не добавляй адрес, код, ключи и ссылки для проверки в репозиторий. До и после обновления проверь [хранение и журналы](PRIVACY-CHECK.md#русский).

### Общедоступная ссылка

На уже установленном VPS открой Cloudload-Public.command на Mac. Пароль SSH вводится в окне OpenSSH и нужен только для обновления сервера. После CHECK Mac public=ok открой прежний адрес HTTPS в Safari и обнови страницу. Код и регистрация не нужны. Старые сеансы не используются. Результаты запуска без паролей лежат в .local/vps-public-status.txt.

Ссылку может открыть любой, кто узнал адрес. Заголовок X-Robots-Tag просит поисковые системы не индексировать сайт, но не ограничивает доступ. Для экономии ресурсов на IP разрешено восемь запросов разбора ссылок и 60 запросов файлов в минуту. Сервер допускает всего 24 разбора в минуту и четыре одновременных запроса разбора или выдачи файла. Слишком частые запросы получают HTTP 429. Порт Cobalt не публикуется. Список загрузок остаётся на устройстве.

Новая установка начинается с закрытого режима. Если на сервере есть флаг deploy/public.enabled, обновление Cloudload-VPS.command сохранит публичный режим. Cloudload-Rotate.command меняет учётные данные, но не отключает общедоступность сайта. Прежде чем закрывать доступ, смени прежний код.

### Обновление для Safari · dev.3

1. На Mac открой `Cloudload-Safari.command` в папке проекта. Введи пароль SSH в окне OpenSSH. Этот сценарий требует действующего публичного экземпляра. Он сохраняет режим доступа и предыдущую сборку, перезапускает контейнеры и проверяет HTTPS и Cobalt. При ошибке запуска или проверки сервиса он возвращает предыдущую сборку.
2. Дождись `CHECK Mac Safari=ok build=0.2.0-dev.3`. Скрипт сравнит SHA-256 файла cobalt.js на сервере и Mac. Дальше проведи ручную проверку на разрешённой публикации.
3. На iPhone открой адрес из последней строки в новой вкладке Safari. В настройках Cloudload проверь отметку dev.3. Скопируй ссылку на тот же доступный Reel и нажми пузырь. Открой папку, обнови страницу, проверь воспроизведение и выбери «Поделиться» → «Сохранить видео». При ошибке запиши сообщение и этап. Не очищай данные сайта, иначе исчезнут локальные файлы.

### Результат 14 декабря 2026

На VDSina работают Cloudload и Cobalt 11.7.1. [Протокол испытаний](CHANGELOG.md). Владелец может сменить оба секрета через Cloudload-Rotate.command. Введи yes, затем текущий пароль SSH и дважды новый пароль root. Сохрани новый код приложения до нажатия Enter. Прежние сеансы Cloudload завершатся. После смены пароля в VDSina по-прежнему отображается первоначальный пароль. Не отправляй журнал установки или пароли другим людям.

### Первая установка в закрытом режиме и проверка

1. Используй только для выделенного тестового VPS с Ubuntu 24.04. Проверь локально настроенный IP по карточке VDSina. Для установки нужен SSH. Для HTTPS необходим доступ к портам 443 и 80. Порт 80 открывается контейнером Certbot только во время проверки сертификата. Настройки SSH и правила межсетевого экрана вручную не меняются.
2. В Finder открой Cloudload-VPS.command в папке проекта. Прочитай [условия выпуска сертификата](https://letsencrypt.org/repository/). Если согласен, введи yes. IP попадёт в публичный журнал сертификатов. При первом SSH-подключении сверь ключ сервера с данными от провайдера. При несовпадении остановись. Используй пароль root из «Доступ» в запросе OpenSSH. Пароль при вводе не виден. Не отправляй пароль, код входа или ключ VDSina в чат.
3. При первом запуске на сервере устанавливаются Docker и Compose, загружаются официальные образы Node, Cobalt 11 и Certbot. На VPS создаются локальные ключи и код входа. Скрипт передаёт только выбранные файлы приложения. Каталог .local, ключи Wi-Fi, история Git и скачанные файлы на сервер не отправляются. Повторный запуск сохраняет код. Предыдущие каталоги версий на VPS остаются для отката. Проверяй свободное место перед обновлениями.
4. Дождись CHECK HTTPS=ok и CHECK Mac HTTPS=ok. Проверка установки не обращается к Instagram. Примеры публикаций не входят в архив. Сводка без паролей доступна в .local/vps-status.txt.
5. В Safari открой HTTPS-адрес из READY, введи код Cloudload из окна установки. При предупреждении о сертификате остановись. Тестовый профиль Cloudload WiFi на iPhone не нужен. Старый профиль можно удалить, если локальные проверки закончены. Скопируй разрешённый Reel, нажми центральную кнопку, открой папку, проверь начало и конец файла со звуком. Проверь «Скачать файл» и сохранение через системное меню. Если Safari отклонил вставку, введи ссылку в настройках. Проверь ещё раз без Wi-Fi. Ссылки Instagram Stories в этой конфигурации не поддерживаются.
6. После завершения установки Mac можно выключить. Файлы находятся в хранилище браузера конкретного адреса. Экспортируй нужные файлы перед очисткой данных или сменой адреса. Вход действует 30 дней, Safari и веб-приложение могут потребовать отдельного входа.

### Управление через SSH на сервере

Рабочая папка на VPS — `/opt/cloudload/current/deploy`. Состояние и остановка приложения доступны такими командами.

```sh
cd /opt/cloudload/current/deploy
docker compose -p cloudload ps
systemctl list-timers cloudload-certificate.timer
docker compose -p cloudload stop
docker compose -p cloudload up -d
docker compose -p cloudload exec -T web node deploy/verify.mjs
```

Остановка приложения не прекращает аренду и не выключает таймер. Код хранится в `/opt/cloudload/private/code`. Доступ к этой папке есть у администратора и контейнера Cloudload. Срок сертификата короткий, проверка запланирована дважды в сутки. При сбое проверь `journalctl -u cloudload-certificate`, доступность порта 80 и свободное место. Для отмены продления используй `systemctl disable --now cloudload-certificate.timer`. Перед повторным запуском после долгого простоя заново выполни установку.

## English

**The VPS remains on dev.2. Obtain separate approval before deploying.** Use the [local dev.3 instructions](LOCAL.md#english). The scripts read CLOUDLOAD_VPS_IP or one IPv4 address in .local/vps-host.txt. Keep the address, code, keys and sample links out of Git. Check [storage and logs](PRIVACY-CHECK.md#english) before and after the upgrade.

### Public link

For an existing VPS, open Cloudload-Public.command on the Mac. Enter the SSH password only in OpenSSH to install the update. After CHECK Mac public=ok, refresh the same HTTPS address in Safari. No app credentials or registration are required. Existing sessions are ignored. The status report in .local/vps-public-status.txt excludes passwords.

Anyone who discovers the address can use the site. X-Robots-Tag discourages indexing but does not restrict access. Each IP can resolve eight links and request 60 files per minute. The server allows 24 resolutions per minute and four concurrent resolve or file requests. Excess requests receive HTTP 429. Cobalt has no published port. Download history remains on the device.

New installations start in private mode. Cloudload-VPS.command preserves public access when the deployed release contains deploy/public.enabled. Cloudload-Rotate.command rotates credentials without changing site visibility. Rotate the previous code before returning to private mode.

### Safari update · dev.3

1. On the Mac, open Cloudload-Safari.command in the project folder. Enter the SSH password only in OpenSSH. This update requires an existing public deployment. It preserves the access mode and the previous build, restarts the containers and checks HTTPS and Cobalt. Startup or service check failures roll back to the previous release.
2. Wait for CHECK Mac Safari=ok build=0.2.0-dev.3. The script compares the SHA-256 of cobalt.js served over HTTPS with the Mac copy. Follow up with a permitted sample.
3. Open the final URL in a new Safari tab on the iPhone. Look for dev.3 in Cloudload settings. Copy the same permitted Reel link and tap the bubble. Open Downloads, reload, check playback and use Share → Save Video. Record the message and stage if the test fails. Clearing site data deletes local files.

### Results on 14 December 2026

Cloudload and Cobalt 11.7.1 are running on VDSina. See the [test log](CHANGELOG.md). To rotate both credentials, open Cloudload-Rotate.command. Confirm with yes, enter the current SSH password and enter the new root password twice. Save the new Cloudload code before pressing Enter. Existing app sessions will expire. VDSina still shows the initial password. Keep terminal output private.

### First installation in private mode and validation

1. Use the dedicated Ubuntu 24.04 test host only. Check the locally configured IP against VDSina. SSH is required. Allow HTTPS on port 443 and HTTP validation on port 80. Certbot binds port 80 only for certificate validation. The installer does not edit SSH settings or manually modify firewall rules.
2. Open Cloudload-VPS.command from the project in Finder. Review the [certificate terms](https://letsencrypt.org/repository/). Enter yes if you agree. The IP will appear in public certificate transparency logs. Verify the SSH host key with the provider on first use and stop on a mismatch. Enter the initial root password from Access in OpenSSH only. Do not share credentials or access codes.
3. The installer sets up Docker and Compose and pulls official Node, Cobalt 11 and Certbot images. The server generates its own keys and login code. Only the app files on the explicit list are uploaded. Local keys, downloads, .local and Git history stay on the Mac. A subsequent installation keeps the same access code. Previous release directories are retained for rollback. Check disk space before updates.
4. Wait for CHECK HTTPS=ok and CHECK Mac HTTPS=ok. Installation no longer queries Instagram or ships personal samples. The local report .local/vps-status.txt omits credentials.
5. Open the READY address in Safari and use the Cloudload code shown during installation. Stop if a certificate warning appears. The earlier Wi-Fi profile is unnecessary. Copy a permitted Reel, tap the bubble, open the folder and play the beginning and end with sound. Test Download file and system export. Use manual input in Settings if clipboard access is unavailable. Repeat over cellular. Instagram Story links are unavailable with this configuration.
6. The Mac can be switched off after installation. Each origin has separate local browser storage. Export important files before clearing data or moving to a new origin. Sessions last 30 days. Safari and an installed web app may each need a login.

### Operating the VPS

The command block above shows status, timer, stop, start and verification. Stopping the app does not end VPS billing or disable certificate renewal. The administrator and app container can read `/opt/cloudload/private/code`. The timer checks twice a day. If renewal fails, review `journalctl -u cloudload-certificate`, port 80 and disk space. To stop renewal, run `systemctl disable --now cloudload-certificate.timer`. Rerun the installer after extended downtime.
