# Cloudload 0.2.0-dev.3 · Проверка хранения / Storage checks

[Русский](#русский) · [English](#english) · [Docker audit](deploy/audit.sh) · [Tests](tests/privacy.test.mjs)

## Русский

**14 декабря 2026.** Четыре локальных теста пройдены на Mac с Node.js 24.24.0, в том числе с запретом записи в файловую систему. Снимки действующего VPS ещё не сделаны. Эта проверка описывает техническую реализацию.

### Что проверено локально

- Тестовый источник передал 20 раз один и тот же PNG частями. Клиент получил начало каждого файла до окончания потока. Повторное использование идентификатора отклонено. Адаптер не вывел сообщения в консоль за эти 20 передач.
- Проверены отмена чтения, сигнал разрыва связи, отказ источника, истечение срока идентификатора, отсутствие подписанной ссылки в сообщении об ошибке и отсутствие перехвата медиазапросов сервис-воркером.
- В [серверном адаптере](server/cobalt.mjs) ссылки для передачи хранятся в памяти. Одноразовый идентификатор удаляется при открытии. Неиспользованный становится недействительным через 10 минут, устаревшие записи удаляются при обращении или каждые 30 секунд. [HTTP-обработчик](server/http.mjs) задаёт `Cache-Control: no-store` и передаёт поток без создания временного медиафайла. История и копии файлов остаются в IndexedDB браузера.
- В проверенном исходном коде [Cobalt 11.7.1](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src) модули `stream/proxy.js` и `stream/manage.js` передают ответ потоком. Без Redis модуль `store/store.js` выбирает хранилище в памяти. Зашифрованные метаданные туннеля могут оставаться в памяти до истечения срока 600 секунд и ближайшей очистки. Тег Docker `:11` может измениться.
- [Конфигурация VPS](deploy/compose.yaml) задаёт файловые системы обоих контейнеров и подключённые каталоги только для чтения. Журналы Docker используют драйвер `local` с ограничениями `4m` и `2` файла на контейнер. Счётчики нагрузки в памяти включают IP клиента. Ограничение размера журналов само по себе не исключает попадания в них данных.

### Как проверить после согласования

На хосте Docker с Python 3, из каталога сборки с файлом проверки, запусти команду ниже. Сценарий не подключается по SSH, не загружает публикации, не меняет контейнеры и не удаляет файлы. Он обращается только к локальному сокету Docker и кратко запускает Node для подсчёта файлов в каждом контейнере.

1. Дождись строки `WINDOW`. В течение 180 секунд скачай разрешённый Reel и карусель, отмени одну загрузку и проверь ошибку недоступной публикации. Закончи передачи до второго снимка. Если нужно больше времени, укажи от 10 до 1800 секунд.
2. Если передача не состоялась или шла во время второго снимка, повтори опыт. Запиши только количество успешных, отменённых и неудачных попыток и агрегированные показатели. Не публикуй исходные журналы.
3. В обеих строках `BEFORE` и `AFTER` для каждого сервиса ожидается `compose_policy=1`. Проверь размеры записываемых слоёв, число изменений, количество и объём файлов во временных каталогах и кеше. В `RESULT` ожидается `changed=0 log_lines=0 markers=0`. Код выхода 0 означает отсутствие замеченных изменений за этот интервал, 1 требует отдельной проверки, 2 означает незавершённую проверку.

## English

**14 December 2026.** Four local tests passed on Mac with Node.js 24.24.0, including a run with filesystem writes denied. Live VPS snapshots are pending. This is a technical check.

### Local evidence

- A fixture delivered the same PNG 20 times in chunks. The client received the first bytes before the end of each stream. Reusing a ticket failed. The adapter made no console calls over these 20 transfers.
- Tests cover reader cancellation, upstream abort signals, upstream refusal, ticket expiry, suppression of signed links in error messages and service worker exclusion of media requests.
- The [server adapter](server/cobalt.mjs) keeps transfer URLs in memory. A ticket is consumed on opening. Unused tickets become invalid after ten minutes. Expired entries are swept on access or every 30 seconds. The [HTTP adapter](server/http.mjs) sends `Cache-Control: no-store` and streams bytes without creating temporary media files. Downloads and history stay in the browser’s IndexedDB.
- In the inspected [Cobalt 11.7.1 source](https://github.com/imputnet/cobalt/tree/a636575b09de1fc55d9b8cd98cac88f5f2f16b42/api/src), `stream/proxy.js` and `stream/manage.js` stream responses. Without Redis, `store/store.js` selects in-memory storage. Encrypted tunnel metadata can remain in memory until the 600-second expiry and subsequent sweep. Docker tag `:11` can move.
- The [VPS configuration](deploy/compose.yaml) marks both container filesystems and bind mounts read-only. Docker uses the `local` driver with `4m` and `2` files per container. Rate counters include client IPs in memory. Log rotation alone cannot prevent sensitive logging.

### After approval

On the Docker host with Python 3, run the command below from the checkout containing the audit script. The script uses only the local Docker socket. It briefly runs Node inside each container to count files. It performs no SSH, downloads, configuration changes or cleanup.

1. Wait for `WINDOW`. Over 180 seconds download a permitted Reel and carousel, cancel one download and test an unavailable post. Finish before the second snapshot. The window accepts 10 to 1800 seconds.
2. If no transfer occurred or a transfer was active at the second snapshot, repeat. Record only counts of successes, cancellations and failures and aggregate metrics. Keep raw logs private.
3. Expect `compose_policy=1` in both `BEFORE` and `AFTER` for each service. Compare writable layer sizes, change counts, temporary and cache file counts and sizes. Expect `changed=0 log_lines=0 markers=0` in `RESULT`. Exit 0 means no changes detected during this window, 1 needs review, 2 means incomplete.

## Команды / Commands

**Mac · Node.js 24**

```sh
source scripts/runtime.sh
node --test tests/privacy.test.mjs
node --permission --allow-fs-read="$PWD" --test --test-isolation=none tests/privacy.test.mjs
```

**VPS · после согласования / after approval**

```sh
bash deploy/audit.sh 180
```

**Границы проверки / Scope**

- Сравниваются метаданные слоёв и файлов в `/tmp`, `/var/tmp`, `/dev/shm`, `/var/cache`, системном временном каталоге и кеше пользователя контейнера. Для журналов подсчитываются все строки и совпадения с возможными признаками чувствительных данных. Имена и содержимое файлов не выводятся. Проверка не охватывает удалённые между снимками файлы, память процессов, резервные копии и инфраструктуру хостинга.
- The script compares layer and file metadata in `/tmp`, `/var/tmp`, `/dev/shm`, `/var/cache`, the system temporary directory and the container user’s cache. It counts all log lines and possible sensitive patterns. It prints no file names or contents. Snapshots cannot detect files removed between samples or inspect process memory, backups and hosting infrastructure.

[Docker diff](https://docs.docker.com/reference/cli/docker/container/diff/) · [Docker logs](https://docs.docker.com/reference/cli/docker/container/logs/) · [Local log driver](https://docs.docker.com/engine/logging/drivers/local/)
