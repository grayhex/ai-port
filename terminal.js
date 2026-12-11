(() => {
  const terminal = document.querySelector('.terminal');
  const log = terminal.querySelector('.terminal-log');
  const stage = terminal.querySelector('.terminal-stage');
  const mode = terminal.querySelector('.terminal-mode');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const row = (at, kind, ru, en = ru) => ({at, kind, ru, en});

  const classicSessions = [
    [
      row(0, 'prompt', 'Сделай приложение для велопокатушек. Нужны карточка маршрута и кнопка «Еду».', 'Build a group cycling app with a route card and an RSVP button.'),
      row(7, 'agent', 'Начну со сценария гостя. Маршрут должен открываться без входа.', 'I’ll start with the guest flow. Anyone should be able to open a route.'),
      row(14, 'agent', 'В карточке покажу дистанцию и старт. Запись должна пережить двойной клик.', 'The card will show distance and start time. RSVP should survive a double click.'),
      row(22, 'check', 'create pages/index.html · routes.js · styles.css'),
      row(30, 'code', 'const ride = { km: 42, startsAt: "09:30", seats: 12 };'),
      row(37, 'code', 'const riding = localStorage.getItem("ride:42") === "yes";'),
      row(44, 'code', 'button.setAttribute("aria-pressed", String(riding));'),
      row(51, 'agent', 'На мобильном кнопка остаётся рядом с данными о маршруте.', 'On mobile the button stays with the route details.'),
      row(60, 'check', 'browser test · guest opens the route'),
      row(66, 'check', 'browser test · double click leaves one RSVP'),
      row(72, 'check', 'PASS · 8/8 · 390px and 1440px'),
      row(80, 'agent', 'Запустил локальный preview. Можно открыть маршрут и записаться.', 'The local preview is up. You can open the route and RSVP.'),
      row(87, 'deploy', 'Preview → http://127.0.0.1:4173/'),
      row(98, 'prompt', 'Отправил ссылку другу. У него ничего не открывается. Почему?', 'I sent that link to a friend. It won’t open for them. Why?'),
      row(108, 'agent', '127.0.0.1 всегда указывает на устройство, где открыли ссылку. У друга это его компьютер.', '127.0.0.1 always points to the device opening the URL. Your friend is looking at their own machine.'),
      row(117, 'agent', 'Для проверки с другом соберу публичное демо без личных данных.', 'I’ll package a public demo with sample data for your friend.'),
      row(124, 'code', 'export const preview = { data: "sample", auth: false };'),
      row(134, 'check', 'build · 6 files · route fixture bundled'),
      row(145, 'deploy', 'Deploy preview → https://ride-preview.example/'),
      row(153, 'check', 'GET / · 200  |  GET /rides/42 · 200'),
      row(162, 'agent', 'Демо готово. Осталось проверить запись с телефона друга.', 'The demo is ready. The last check is an RSVP from your friend’s phone.'),
      row(173, 'prompt', 'Добавь ещё карту высот. Там же одна кнопка?', 'Add an elevation map too. That’s just one button, right?'),
    ],
    [
      row(0, 'prompt', 'Сделай новую нейросеть вроде большой языковой модели. Лучше за вечер.', 'Make a new neural network like a large language model. Preferably tonight.'),
      row(8, 'agent', 'Что она должна делать хорошо? Для первой версии нужна измеримая задача.', 'What should it do well? The first version needs a measurable task.'),
      row(17, 'prompt', 'Пусть понимает заявки: оплата, доставка или что угодно. И сразу генерирует стихи.', 'It should understand tickets: billing, shipping or anything. And write poetry immediately.'),
      row(27, 'agent', 'Начну с классификации заявок. Для стихов понадобится другая метрика и корпус.', 'I’ll start by classifying tickets. Poetry would need a different metric and dataset.'),
      row(35, 'check', 'dataset · 120 synthetic tickets · 3 labels'),
      row(42, 'code', 'split = train_test_split(rows, test_size=0.25, random_state=7)'),
      row(49, 'code', 'baseline = TfidfVectorizer(ngram_range=(1, 2))'),
      row(56, 'code', 'classifier = LogisticRegression(max_iter=300)'),
      row(64, 'check', 'baseline · held-out macro F1 = 0.81'),
      row(73, 'agent', 'Модель путает возврат товара с возвратом денег. Добавлю такие пары в проверку.', 'The model confuses product returns and refunds. I’ll add examples of both to the evaluation.'),
      row(81, 'prompt', 'А если написать в промте «будь умнее», слоёв станет больше?', 'If the prompt says “be smarter”, does it get more layers?'),
      row(91, 'agent', 'Промт меняет вход, а архитектуру определяет код. Проверю маленькую сеть рядом с базой.', 'A prompt changes the input. The code defines the architecture. I’ll compare a tiny net against the baseline.'),
      row(102, 'code', 'model = Sequential(Embedding(vocab_size, 24), MeanPool(), Linear(24, 3))'),
      row(111, 'check', 'tiny net · held-out macro F1 = 0.74'),
      row(120, 'agent', 'Оставлю более точную базовую модель. При слабой уверенности заявка уйдёт на ручную проверку.', 'I’ll ship the stronger baseline. Low-confidence tickets will go to manual review.'),
      row(130, 'code', 'return label if max(probabilities) >= 0.62 else "review"'),
      row(139, 'check', 'PASS · 12/12 · unknown input / empty text / edge cases'),
      row(148, 'deploy', 'Deploy sandbox → https://ticket-triage.example/'),
      row(158, 'check', 'POST /predict · 200 · {"label":"billing","confidence":0.82}'),
      row(170, 'prompt', 'Понял. А стихотворение про доставку всё-таки можно?', 'Got it. Can I still have a poem about shipping?'),
    ],
    [
      row(0, 'prompt', 'Сделай каталог сохранений ретроигр. С телефона должно быть удобно искать и скачивать.', 'Build a retro game save catalogue that’s easy to search and download from a phone.'),
      row(8, 'agent', 'У игры может быть несколько регионов и форматов. Сделаю выбор явным.', 'A game can have several regions and formats. I’ll make that choice explicit.'),
      row(17, 'check', 'catalog · 46 games · 73 save variants · 5 target devices'),
      row(26, 'code', 'type Variant = { platform: "n64" | "ps1"; region: string; device: string };'),
      row(33, 'code', 'const fits = (save, device) => save.devices.includes(device);'),
      row(41, 'agent', 'Поиск будет работать без сетевого запроса на каждый символ.', 'Search will run without a network request for each keystroke.'),
      row(50, 'code', 'const searchKey = normalize(title + " " + aliases.join(" "));'),
      row(58, 'check', 'fixture import · 2 duplicate titles detected'),
      row(66, 'agent', 'Одинаковые названия в разных регионах оставлю отдельными. Уберу лишь дубликаты файла.', 'I’ll keep releases from different regions distinct and remove only duplicate files.'),
      row(75, 'code', 'const key = [game.id, save.region, save.sha256].join(":");'),
      row(84, 'check', 'mobile · touch targets ≥ 44px'),
      row(92, 'check', 'download test · selected device and expected file match'),
      row(100, 'prompt', 'Можно добавить подсказку, как не потерять свой сейв?', 'Can you add a tip so people don’t lose their existing save?'),
      row(109, 'agent', 'Перед скачиванием покажу целевой файл и напомню сделать резервную копию.', 'Before download I’ll show the target file and a reminder to back up the existing save.'),
      row(119, 'code', 'downloadSummary({ device, region, backupRecommended: true });'),
      row(129, 'check', 'PASS · 24/24 · search, filter, download, keyboard paths'),
      row(138, 'check', 'static build · 46 detail pages and one offline search index'),
      row(146, 'deploy', 'Deploy preview → https://save-catalog.example/'),
      row(155, 'check', 'GET /games/ · 200  |  GET /catalog.json · 200'),
      row(165, 'agent', 'Карточки и скачивание проверены. Открыт следующий шаг: ручная сверка файлов с консолью.', 'Cards and downloads passed. The next step is a manual check on the console.'),
      row(173, 'prompt', 'Добавь валидацию второго формата карты памяти.', 'Add validation for the second memory card format.'),
    ],
    [
      row(0, 'prompt', 'Собери сайт для дизайн-студии: проекты, компактная навигация и быстрая загрузка.', 'Build a design studio site with projects, compact navigation and a fast initial load.'),
      row(8, 'agent', 'Первый экран посвятим одному проекту. Большие фотографии генерируем в нескольких размерах.', 'I’ll feature one project above the fold and generate the large photos at several sizes.'),
      row(17, 'check', 'asset inventory · 15 originals · 22.4 MB'),
      row(25, 'code', '<img srcset="interior-640.webp 640w, interior-1280.webp 1280w"'),
      row(32, 'code', '     sizes="(max-width: 700px) 100vw, 50vw" alt="Living room">'),
      row(42, 'agent', 'Обложку грузим первой, остальные кадры отложим до прокрутки.', 'The cover loads first. The remaining images can wait until the visitor scrolls.'),
      row(51, 'code', 'const loading = index === 0 ? "eager" : "lazy";'),
      row(58, 'check', 'browser audit · layout shift 0.01'),
      row(66, 'check', 'keyboard · portfolio and details reachable without a mouse'),
      row(75, 'prompt', 'Можем сделать открытие фото на весь экран без морской болезни?', 'Can fullscreen photos open without making people seasick?'),
      row(85, 'agent', 'Открою фото в диалоге с обычным затемнением и поддержкой уменьшенного движения.', 'I’ll use a dialog with a simple fade and reduced-motion support.'),
      row(95, 'code', 'if (!matchMedia("(prefers-reduced-motion: reduce)").matches) fadeIn(dialog);'),
      row(106, 'code', 'dialog.addEventListener("close", () => opener.focus());'),
      row(116, 'check', 'PASS · 16/16 · modal, responsive images, menus'),
      row(125, 'check', 'optimized first-view images · 184 KB'),
      row(135, 'deploy', 'Deploy preview → https://studio-preview.example/'),
      row(146, 'check', 'GET /projects/ · 200 · image dimensions preserved'),
      row(157, 'agent', 'Галерея готова. Следом можно заменить подписи работ прямо в редакторе.', 'The gallery is ready. Next, project captions can be edited in the editor.'),
      row(172, 'prompt', 'Покажи первую и вторую версии рядом для сравнения.', 'Show the first and second versions side by side.'),
    ],
    [
      row(0, 'prompt', 'Собери дашборд качества релизов. Нужны тренд, фильтры и понятные причины задержек.', 'Build a release quality dashboard with a trend, filters and clear reasons for delays.'),
      row(8, 'agent', 'Сначала зафиксирую, что входит в lead time. Покажу медиану и p90 отдельно.', 'I’ll define what counts toward lead time, then show the median and p90 separately.'),
      row(17, 'check', 'sample data · 418 release events · 6 teams'),
      row(24, 'code', 'const leadTime = release.deployedAt - release.readyAt;'),
      row(33, 'code', 'const trend = weeks.map(w => ({ week: w, p90: percentile(w.times, .9) }));'),
      row(42, 'agent', 'Релизы без даты готовности помечу отдельно. Они не должны улучшать метрику.', 'I’ll flag releases without a ready date so they can’t artificially improve the metric.'),
      row(50, 'check', 'validation · 11 events missing readyAt'),
      row(58, 'code', 'return { included, missingTimestamps, reasons: groupBy(delays, "reason") };'),
      row(66, 'check', 'chart test · week with no data shows a gap'),
      row(76, 'prompt', 'А можно понять, какая команда хуже всех?', 'Can I see which team is the worst?'),
      row(84, 'agent', 'Покажу контекст: объём событий и состав работ. Для малых выборок сравнение помечу.', 'I’ll show context: event volume and work mix. Small samples will be flagged.'),
      row(94, 'code', 'const sampleWarning = releases.length < 10 ? "small_sample" : null;'),
      row(103, 'check', 'PASS · 20/20 · dates, empty weeks, filters, timezone'),
      row(113, 'agent', 'Добавлю сохранение фильтров в URL, чтобы можно было повторить обсуждение.', 'I’ll keep filters in the URL so the same view can be reopened during a discussion.'),
      row(124, 'code', 'history.replaceState(null, "", "?" + new URLSearchParams(filters));'),
      row(133, 'check', 'csv export · verified column order and UTF-8'),
      row(145, 'deploy', 'Deploy internal demo with sample data → https://delivery-demo.example/'),
      row(153, 'check', 'GET /?team=platform · 200 · expected filter applied'),
      row(163, 'agent', 'Демо готово для встречи. До подключения реальных данных нужно согласовать определение метрики.', 'The demo is ready for the meeting. Confirm the metric definition before connecting real data.'),
      row(173, 'prompt', 'Заведи задачу на сравнение тренда по кварталам.', 'Create a task for comparing the trend by quarter.'),
    ],
  ];

  const intake = {id: 'intake', mode: ['Быстрый старт', 'Quick start'], length: 10.6, duration: 10_600, pause: 0, breakAt: 9_000};
  const intakeSessions = [
    [
      row(0, 'prompt', 'Сделай сервис как у конкурентов. Добавь ИИ и сразу в прод.', 'Build something like our competitors. Add AI and ship it straight to production.'),
      row(2.4, 'agent', 'Какой сценарий главный? Как поймём, что всё работает?', 'What is the main workflow? How will we know it works?'),
      row(4.5, 'prompt', 'Реши сам. Тесты потом.', 'Decide for me. Tests can wait.'),
      row(6, 'code', 'scope = undefined  // acceptance = undefined'),
      row(7, 'halt', 'Релиз остановлен. Нечем подтвердить результат.', 'Release stopped. There is no way to verify the result.'),
    ],
    [
      row(0, 'prompt', 'Собери красивый дашборд. Возьми любые цифры.', 'Build a polished dashboard. Use whatever numbers you find.'),
      row(2.4, 'agent', 'Какую метрику считаем и по каким событиям?', 'Which metric should we calculate, and from which events?'),
      row(4.5, 'prompt', 'Разберёмся после презентации.', 'We’ll figure it out after the presentation.'),
      row(6, 'check', 'metric source · unknown'),
      row(7, 'halt', 'Проверить цифры не удалось. Демо поставлено на паузу.', 'The numbers could not be verified. The demo is on hold.'),
    ],
    [
      row(0, 'prompt', 'Обнови API прямо в проде. Релиз нужен сейчас.', 'Update the API directly in production. We need the release now.'),
      row(2.4, 'agent', 'Как проверим клиентов? Как откатимся при ошибке?', 'How will we verify existing clients? What is the rollback plan?'),
      row(4.5, 'prompt', 'Это маленькая правка. Пропусти стенд.', 'It’s a small change. Skip staging.'),
      row(6, 'check', 'release gate · no verified build'),
      row(7, 'halt', 'Выпуск остановлен до проверки сборки и отката.', 'Release held until the build and rollback are verified.'),
    ],
    [
      row(0, 'prompt', 'Импортируй весь справочник. Формат файла вроде тот же.', 'Import the entire catalogue. The file format should be the same.'),
      row(2.4, 'agent', 'Что считается дублем? Можно сначала прогнать копию?', 'What counts as a duplicate? Can we run against a copy first?'),
      row(4.5, 'prompt', 'Залей всё. Дубли уберём потом.', 'Load it all. We’ll remove duplicates later.'),
      row(6, 'code', 'importMode = "overwrite"  // no mapping'),
      row(7, 'halt', 'Импорт остановлен. Правила обновления не заданы.', 'Import cancelled. Update rules have not been defined.'),
    ],
  ];

  const professionalSessions = [
    {
      id: 'architecture', mode: ['Архитектура', 'Architecture'],
      rows: [
        row(0, 'prompt', 'Спроектируй бронирование мест. Повтор запроса безопасен. Последнее место нельзя продать дважды.', 'Design seat reservations. Retries must be safe and the last seat cannot be sold twice.'),
        row(3.8, 'plan', 'Сначала контракты и гонки. Цель для POST /reservations — p95 ниже 200 мс на стенде.', 'Start with contracts and concurrency. The target for POST /reservations is p95 below 200 ms on staging.'),
        row(7.5, 'agent', 'ADR-001. Одно приложение и PostgreSQL. Нотификации выносим в воркер через outbox.', 'ADR-001. One application and PostgreSQL. Notifications go to a worker via an outbox.'),
        row(11, 'code', 'POST /reservations · Idempotency-Key · 201 | 409'),
        row(14, 'code', 'UPDATE slots SET free = free - 1 WHERE id = $1 AND free > 0 RETURNING id;'),
        row(18, 'agent', 'Ключ повтора привязан к пользователю. Место, результат запроса и outbox пишутся одной транзакцией.', 'Scope the retry key to the user. Commit the seat, saved response and outbox event together.'),
        row(22, 'check', 'contract tests · retry returns the saved response'),
        row(26, 'check', 'race test · 100 clients / 1 seat → 1 success, 99 conflicts'),
        row(30, 'prompt', 'А если доставка уведомления упадёт после записи брони?', 'What if notification delivery fails after the booking commits?'),
        row(34, 'agent', 'Бронь уже сохранена. Воркер повторит доставку. Получатель убирает дубли по event_id.', 'The reservation is already committed. The worker retries delivery and the consumer deduplicates by event_id.'),
        row(39, 'check', 'staging · p95 164 ms · retry and worker restart passed'),
        row(44, 'deploy', 'ADR-001 → review · reservation API ready on staging'),
      ],
    },
    {
      id: 'ci-cd', mode: ['CI/CD', 'CI/CD'],
      rows: [
        row(0, 'prompt', 'Собери CI/CD для API. В прод только тот образ, который прошёл тесты. Покажи откат.', 'Build CI/CD for the API. Production must get the tested image. Show a rollback.'),
        row(4, 'plan', 'PR проверяет типы, тесты и контракт API. После merge собираем один образ и сохраняем digest.', 'PR checks cover types, tests and API contracts. After merge, build one image and record its digest.'),
        row(8, 'code', 'image: registry.example/api@sha256:4e2f…'),
        row(11, 'code', 'jobs: [verify, build, staging-smoke, canary, promote]'),
        row(14, 'agent', 'Доступ к деплою через OIDC. На staging проверяем именно тот digest, который уйдёт в production.', 'Deploy with OIDC. Staging verifies the exact digest that will be promoted to production.'),
        row(18, 'check', 'PASS · unit, contract, integration · staging smoke 9/9'),
        row(22, 'deploy', 'canary · staging drill · 5% traffic to candidate'),
        row(26, 'check', 'gate · candidate 5xx 1.4% > 0.5% · promotion blocked'),
        row(30, 'agent', 'Возвращаю трафик на предыдущий digest. Ошибка в таймауте клиента, правка отдельным PR.', 'Restore traffic to the previous digest. The client timeout needs a separate PR.'),
        row(34, 'deploy', 'rollback complete · previous digest at 100%'),
        row(38, 'check', 'recovery · 5xx 0.1% · smoke 9/9 · alert cleared'),
        row(44, 'agent', 'Откат проверен на стенде. Согласование production остаётся отдельным шагом.', 'Rollback verified on staging. Production still requires a separate approval.'),
      ],
    },
    {
      id: 'mcp', mode: ['MCP · Контракты', 'MCP · Contracts'],
      rows: [
        row(0, 'prompt', 'Подключи MCP к документации SDK и GitHub Issues. Проверь замену deprecated-метода.', 'Connect MCP to the SDK docs and GitHub Issues. Verify the replacement for a deprecated method.'),
        row(4, 'plan', 'Сначала сверю версию из lockfile. Документацию и задачи читаю, изменений в GitHub не вношу.', 'Check the version in the lockfile first. Read the docs and issues without modifying GitHub.'),
        row(8, 'check', 'lockfile · sdk = 4.2.1'),
        row(11, 'mcp', 'docs.search · sdk@4.2 · query: paginated list'),
        row(14, 'mcp', 'github.issue_read · sdk/repository#184 · read-only'),
        row(18, 'agent', 'В гайде для 4.2 используется курсор. Комментарий в задаче относится к 3.x, поэтому беру контракт из гайда.', 'The 4.2 guide uses a cursor. The issue comment refers to 3.x, so I’ll follow the guide for the installed version.'),
        row(23, 'code', 'const page = await client.items.list({ cursor, limit: 50 });'),
        row(27, 'prompt', 'Что будет со старым импортом на пустой странице?', 'What happens to the legacy import on an empty page?'),
        row(31, 'agent', 'Обновлю адаптер и проверю пустую страницу отдельно от страницы с продолжением.', 'Update the adapter and test an empty page separately from one with a continuation cursor.'),
        row(35, 'check', 'fixtures · empty page / next cursor / end of list · 12/12'),
        row(39, 'check', 'MCP transcript · references recorded in PR · no remote writes'),
        row(44, 'deploy', 'PR ready · pinned SDK version · reproducible checks'),
      ],
    },
    {
      id: 'agents', mode: ['Команда агентов', 'Agent team'],
      rows: [
        row(0, 'prompt', 'Добавь выгрузку аудита в CSV. Распредели работу. Сохрани текущие права и формат времени UTC.', 'Add CSV audit exports. Split the work. Preserve existing permissions and UTC timestamps.'),
        row(4, 'plan', 'Контракт фиксирую заранее. Берём общий фильтр audit:read. Потоковый ответ и стабильный порядок полей.', 'Define the contract first. Reuse the audit:read filter. Stream the response with a stable column order.'),
        row(8, 'delegate', 'API agent → worktree api-export · endpoint + stream'),
        row(11, 'delegate', 'Test agent → worktree export-tests · fixtures + role matrix'),
        row(14, 'delegate', 'Reviewer → read-only · contract + memory budget'),
        row(18, 'agent', 'API и тесты меняют разные файлы. Интеграцию и разрешение замечаний держу на себе.', 'API and test agents edit separate files. I’ll integrate the patches and resolve review findings.'),
        row(22, 'code', 'Content-Type: text/csv; charset=utf-8'),
        row(26, 'delegate', 'Reviewer · quoted fields break on multiline text → add fixture'),
        row(30, 'agent', 'Сохраняю общий сериализатор CSV. Добавляю случай с кавычками, запятой и переносом строки.', 'Keep the shared CSV serializer. Add a case with quotes, a comma and a newline.'),
        row(34, 'check', 'permission matrix · read only / forbidden / empty result'),
        row(39, 'check', '100,000 rows · streamed · peak memory 24 MB · 17/17'),
        row(44, 'deploy', 'Merged agent patches → one reviewed PR'),
      ],
    },
    {
      id: 'migration', mode: ['Миграция данных', 'Data migration'],
      rows: [
        row(0, 'prompt', 'Перенеси адрес доставки в отдельную таблицу. Старые клиенты должны работать во время миграции.', 'Move shipping addresses to their own table. Legacy clients must keep working during migration.'),
        row(4, 'plan', 'Expand → backfill → switch → contract. Удаление старых полей в отдельном релизе.', 'Expand, backfill, switch, then contract. Removing old fields is a separate release.'),
        row(8, 'code', 'addresses(order_id UNIQUE, line1, city, updated_at)'),
        row(11, 'agent', 'Сначала пишем в обе схемы одной транзакцией. Затем переносим исторические записи небольшими батчами.', 'Write to both schemas in one transaction first. Then backfill historical records in small batches.'),
        row(15, 'code', 'backfill({ afterId: checkpoint, batchSize: 500 });'),
        row(18, 'check', 'backfill · resumed after restart · newer writes preserved'),
        row(22, 'check', 'shadow reads · 50,000 comparisons · 0 mismatches'),
        row(26, 'prompt', 'Сможем переключать клиентов постепенно?', 'Can we switch clients gradually?'),
        row(30, 'agent', 'Да. Флаг меняет только чтение. Откат — вернуть старый источник, обе схемы пока обновляются.', 'Yes. The flag only switches reads. To roll back, restore the old read path while both schemas still receive updates.'),
        row(35, 'deploy', 'staging · new reads 10% → 50% → 100%'),
        row(39, 'check', 'old client contract · PASS · rollback drill · PASS'),
        row(44, 'agent', 'Контракт не ломается. Удаление старых полей — после окна наблюдения.', 'The contract is compatible. Drop the old fields only after the observation window.'),
      ],
    },
    {
      id: 'evaluations', mode: ['Оценка ИИ', 'AI evaluation'],
      rows: [
        row(0, 'prompt', 'Спроектируй помощника поддержки. Ответы со ссылками на базу знаний. Если ответа нет — передавай оператору.', 'Design a support assistant. Cite the knowledge base and hand off to a human when no answer is supported.'),
        row(4, 'plan', 'Фиксирую набор проверок. Отдельно меряем точность ссылок, передачу оператору и задержку.', 'Pin the evaluation set. Measure citation accuracy, human handoff and latency separately.'),
        row(8, 'agent', 'Поиск ограничиваем документами, доступными пользователю. Без подходящего источника отправляем на ручную проверку.', 'Search only documents the user can access. If no suitable source exists, route to manual review.'),
        row(12, 'code', 'retrieve(query, { workspaceId, topK: 5 });'),
        row(15, 'code', 'if (!verifiedCitation(answer, sources)) return handoff();'),
        row(19, 'check', 'baseline · citations 89% · expected ≥ 95% · gate failed'),
        row(23, 'delegate', 'Eval agent · inspect failed fixtures · redact ticket text'),
        row(27, 'agent', 'Часть ответов ссылалась на устаревшие инструкции. Отфильтрую архив и повторю тот же набор.', 'Some answers cited archived instructions. Filter out archived docs and rerun the same evaluation set.'),
        row(32, 'check', 'eval v4 · citations 97% · handoff 96% · p95 1.1 s'),
        row(36, 'prompt', 'Запустим пилот на небольшой группе?', 'Can we pilot with a small group?'),
        row(40, 'deploy', 'Pilot · opt-in queue · versioned prompts and eval report'),
        row(44, 'agent', 'На пилоте измеряем долю ручных проверок. Перед расширением сверяем ошибки по типам обращений.', 'Track the manual-review rate in the pilot. Review failures by ticket type before expanding.'),
      ],
    },
  ];

  const classic = {id: 'classic', mode: ['Быстрый прототип', 'Quick prototype'], length: 180, duration: 42_000};
  const cooldown = 15_000;
  const professionalStart = takeTurn('grayhex-agent-professional-start', professionalSessions.length);
  const featured = [...professionalSessions.slice(professionalStart), ...professionalSessions.slice(0, professionalStart)];
  const playlist = [intake, ...featured.slice(0, 3), classic, ...featured.slice(3), classic];
  const limit = row(0, 'limit',
    'Лимит токенов в 5-часовом окне подписки. Новый сеанс через 15 секунд.',
    'Token limit for the 5-hour subscription window. A new session starts in 15 seconds.');
  const kinds = {
    prompt: ['›', 'prompt-output'],
    agent: ['·', 'agent-output'],
    plan: ['◇', 'plan-output'],
    code: ['+', 'code-output'],
    check: ['$', 'verify-output'],
    deploy: ['↳', 'verify-output'],
    mcp: ['⌘', 'tool-output'],
    delegate: ['⇢', 'tool-output'],
    halt: ['!', 'limit-output'],
    limit: ['!', 'limit-output'],
  };
  const phases = {
    prompt: ['Запрос пользователя', 'User request'],
    agent: ['Работа над задачей', 'Working on the task'],
    plan: ['План и критерии приёмки', 'Plan and acceptance criteria'],
    code: ['Реализация', 'Implementation'],
    check: ['Проверка результата', 'Verifying the result'],
    deploy: ['Результат и выпуск', 'Delivery and release'],
    mcp: ['Контекст через MCP', 'Context via MCP'],
    delegate: ['Координация агентов', 'Coordinating agents'],
    halt: ['Релиз остановлен', 'Release stopped'],
    limit: ['Ожидание следующей сессии', 'Waiting for the next session'],
  };
  let index = 0;
  let start = performance.now();
  let hiddenAt = document.hidden ? start : null;
  let session = prepareSession(intake);
  let displayed = '';

  function takeTurn(key, count) {
    try {
      const saved = Number(localStorage.getItem(key));
      const current = Number.isSafeInteger(saved) && saved >= 0 ? saved % count : 0;
      localStorage.setItem(key, String((current + 1) % count));
      return current;
    } catch {
      return Math.floor(Math.random() * count);
    }
  }

  function prepareSession(next) {
    const session = {length: 48, duration: 48_000, pause: cooldown, ...next};
    if (next === intake) session.rows = intakeSessions[takeTurn('grayhex-agent-intro', intakeSessions.length)];
    if (next === classic) session.rows = classicSessions[takeTurn('grayhex-agent-session', classicSessions.length)];
    return session;
  }

  function advance() {
    start += session.duration + session.pause;
    index = (index + 1) % playlist.length;
    session = prepareSession(playlist[index]);
    displayed = '';
  }

  function update() {
    const english = document.documentElement.lang === 'en';
    const lang = english ? 'en' : 'ru';
    const now = hiddenAt ?? performance.now();
    while (now - start >= session.duration + session.pause) advance();
    const elapsed = (now - start) * session.length / session.duration;
    const breaking = session.breakAt !== undefined && now - start >= session.breakAt;
    const limited = session.pause > 0 && elapsed >= session.length;
    const entries = session.rows.filter((entry) => entry.at <= elapsed);
    if (limited) entries.push(limit);
    const visible = entries.slice(-7);
    const last = visible.at(-1);
    const typing = last.kind === 'prompt' && !reducedMotion.matches;
    const characters = typing ? Math.min(last[lang].length, 1 + Math.floor((elapsed - last.at) * 31)) : last[lang].length;
    const state = [lang, entries.length, characters].join(':');
    if (displayed !== state) {
      displayed = state;
      log.replaceChildren(...visible.map((entry) => {
        const [marker, className] = kinds[entry.kind];
        const line = document.createElement('p');
        const mark = document.createElement('span');
        line.className = className;
        mark.textContent = marker;
        const current = entry === last && typing && characters < last[lang].length;
        line.append(mark, document.createTextNode(current ? entry[lang].slice(0, characters) : entry[lang]));
        if (current) {
          const caret = document.createElement('i');
          caret.className = 'terminal-caret';
          line.append(caret);
        }
        return line;
      }));
      log.scrollTop = log.scrollHeight;
    }

    const languageIndex = english ? 1 : 0;
    const title = session.mode[languageIndex];
    const phase = breaking ? (english ? 'Switching to a scoped brief' : 'Переход к чёткому ТЗ') : phases[last.kind][languageIndex];
    if (mode.textContent !== title) mode.textContent = title;
    if (stage.textContent !== phase) stage.textContent = phase;
    if (terminal.dataset.session !== session.id) terminal.dataset.session = session.id;
    if (terminal.dataset.phase !== (breaking ? 'break' : last.kind)) terminal.dataset.phase = breaking ? 'break' : last.kind;
    if (terminal.dataset.limited !== String(limited)) terminal.dataset.limited = String(limited);
  }

  document.addEventListener('visibilitychange', () => {
    const now = performance.now();
    if (document.hidden) {
      hiddenAt ??= now;
    } else if (hiddenAt !== null) {
      start += now - hiddenAt;
      hiddenAt = null;
      update();
    }
  });
  setInterval(update, 80);
  new MutationObserver(update).observe(document.documentElement, {attributeFilter: ['lang']});
  update();
})();
