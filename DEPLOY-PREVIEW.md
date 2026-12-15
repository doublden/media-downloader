# Cloudload · Автообновление тестовой сборки / Preview updates

Ветка `deploy/preview` содержит указатель `preview-release.json` на конкретный коммит приложения и SHA-256 каждого разрешённого файла. Публикация этого указателя инициирует обновление. Ветка `main` и рабочий Cloudload не задействованы. Доступ на запись в ветку развёртывания следует оставлять только проверенным участникам проекта.

Служба раз в минуту загружает указатель, затем читает только заранее перечисленные файлы указанного коммита. Перед включением она сверяет хеши, запускает приложение и проверяет главную страницу, JavaScript и ответ шлюза. При сбое возвращает предыдущую прошедшую проверку сборку. Первый запуск без предыдущей сборки сообщает об ошибке. Эта проверка покрывает старт интерфейса и шлюза. Наличие Cobalt и реальная загрузка Stories проверяются отдельно. Сессии Instagram в этот контейнер не передаются.

Разовая установка выполняется владельцем доступа к VDSina или его помощником через уже авторизованную консоль. Скрипт `preview-install.sh` берётся вместе с двумя модулями из проверенного коммита, а не из меняющейся ветки. В дальнейшем GitHub обновляет только содержимое тестовой сборки. Настройки Docker, сам установщик и рабочая сборка удалённо через ветку не обновляются.

Контейнер запускается под непривилегированным пользователем, использует уже загруженный Node, не получает Docker-сокет и не публикует порты. Ему доступны только предназначенные для теста файлы. Для обзора статуса оператор читает `/status` на порту 18766 внутри контейнера. Остановка или удаление этого контейнера не перезапускают публичные сервисы.

## English

The `deploy/preview` branch contains a manifest with the exact application commit and SHA-256 hashes for a fixed list of files. The VPS checks it once a minute. Production and `main` are kept separate. Limit write access to this branch to trusted project maintainers.

The updater checks each digest before starting the candidate. It switches only after checking the home page, JavaScript and gateway, and restores the previous healthy revision if startup fails. This validates the shell and gateway. Cobalt and real Story downloads require separate checks. Do not mount Instagram sessions on the updater.

One administrator login enables the preview via a reviewed, pinned bootstrap commit. Later release publication has no server credentials. The container already uses the existing Node image, runs without root or the Docker socket, and has no published port. It exposes status at `/status` on container-local port 18766. Stop the preview container independently to suspend automatic updates.
