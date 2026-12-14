# Cloudload · Задачи / Tasks

[Русский](#русский) · [English](#english) · 2026-12-14

## Русский

### С чего начать следующую версию

Базовая версия — [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1). Перед изменениями сверить актуальную ветку `main` с тегом и запустить [тесты](README.md#local-development). Номер следующей версии пока не назначен.

1. **[Задача №1 · Instagram](https://github.com/doublden/media-downloader/issues/1) — 02, разработка.** На одном публичном Reel проверить, можно ли получить разрешённый медиафайл без входа и внешних загрузчиков. Сначала проверить локальный вариант. Собственный модуль на Mac рассматривать, если он решает конкретное ограничение. Если способа нет, записать причину до изменения интерфейса.
2. Повторить проверку для активной Story, фотопоста, видеопоста и выбранного слайда карусели. Зафиксировать результаты отдельно для каждого типа. Для успешных случаев проверить содержимое файла, прогресс, отмену, сохранение и повторное открытие.
3. **[Задача №2 · Safari на iPhone](https://github.com/doublden/media-downloader/issues/2) — 02, разработка.** На физическом устройстве проверить установку, чтение буфера и отказ в доступе, загрузку PNG и MP4, сохранение в «Файлы» и меню «Поделиться». Проверку v0.1.1 можно проводить независимо от задачи №1.

**Критерий готовности Instagram** — после вставки ссылки и нажатия на пузырь выбранное фото или видео сохраняется в Cloudload и открывается после перезапуска. Распознавание адреса, переход в Instagram, миниатюра и ручная вставка файла не засчитываются.

### Остальные задачи

- [ ] **03 — Дизайн.** Перед переносом согласованного оформления сверить локальный пакет с текущей версией приложения. Публикацию согласовать отдельно.
- [ ] **01 — Управление проектом.** Вернуться к обычным видео YouTube и Shorts после проверки Instagram.
- [ ] **01 — Управление проектом.** Выбрать лицензию и уточнить требования к конфиденциальности перед широким выпуском.

### Выполнено к v0.1.1

- [x] Созданы репозиторий и три направления работы. Согласованы название Cloudload, веб-формат, языки и базовый интерфейс.
- [x] Опубликована v0.1.0 с прямыми загрузками, прогрессом, локальной папкой и экспортом.
- [x] Опубликована v0.1.1 с локальным разбором ссылок Instagram и импортом медиа из буфера.
- [x] Проверены тесты и основные сценарии в Chrome на macOS. [Результаты проверок](CHANGELOG.md#русский).

Обновлять статус по результатам проверки. В открытых задачах указывать ответственного и следующий проверяемый результат.

---

## English

### Where to start the next version

Start from [v0.1.1](https://github.com/doublden/media-downloader/releases/tag/v0.1.1). Compare the current `main` with the tag and run the [tests](README.md#local-development) before making changes. The next version number is open.

1. **[Issue #1 · Instagram](https://github.com/doublden/media-downloader/issues/1) — 02, development.** Test one public Reel to determine whether an authorized media file is accessible without signing in or using an external downloader. Try local processing first. Consider a self-hosted Mac module if it addresses a specific limitation. If blocked, document the reason before changing the interface.
2. Repeat for a live Story, photo post, video post and selected carousel slide. Record each outcome separately. For successful cases, verify the file contents, progress, cancellation, storage and reopening.
3. **[Issue #2 · iPhone Safari](https://github.com/doublden/media-downloader/issues/2) — 02, development.** Test installation, clipboard permission and denial, PNG and MP4 transfers, Save to Files and Share on a physical device. Testing v0.1.1 can proceed independently of issue #1.

**Instagram acceptance criteria** — after pasting a link and tapping the bubble, the intended photo or video is saved in Cloudload and opens after relaunch. Recognizing the link, opening Instagram, displaying a preview or pasting a file manually does not qualify.

### Other tasks

- [ ] **03 — Design.** Check the local design package against the current app before integration. Get separate approval for publication.
- [ ] **01 — Project management.** Revisit YouTube videos and Shorts after evaluating Instagram.
- [ ] **01 — Project management.** Choose a license and review privacy requirements before wider distribution.

### Completed by v0.1.1

- [x] Set up the repository and three work areas. Agreed on the Cloudload name, web format, languages and basic interface.
- [x] Published v0.1.0 with direct downloads, progress, local storage and export.
- [x] Published v0.1.1 with local Instagram link parsing and clipboard media import.
- [x] Ran automated tests and checked the main flows in Chrome on macOS. See [test results](CHANGELOG.md#english).

Update status after verification. Keep an owner and a verifiable next outcome for open tasks.
