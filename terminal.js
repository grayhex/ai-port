(() => {
  const terminal = document.querySelector('.terminal');
  const log = terminal.querySelector('.terminal-log');
  const stage = terminal.querySelector('.terminal-stage');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const row = (at, kind, ru, en = ru) => ({at, kind, ru, en});

  const sessions = [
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

  const sessionKey = 'grayhex-agent-session';
  let selected = 0;
  try {
    const saved = Number(localStorage.getItem(sessionKey));
    selected = Number.isInteger(saved) && saved >= 0 ? saved % sessions.length : 0;
  } catch {
    selected = Math.floor(Math.random() * sessions.length);
  }

  const scriptedLength = 180;
  const sessionDuration = 112_000;
  const cooldown = 15_000;
  const cycleDuration = sessionDuration + cooldown;
  const limitRow = row(scriptedLength, 'limit',
    'Достигнут лимит токенов в 5-часовом окне подписки. Новый сеанс через 15 секунд.',
    'Token limit reached for the 5-hour subscription window. A new session starts in 15 seconds.');
  const kinds = {
    prompt: ['›', 'prompt-output'],
    agent: ['·', 'agent-output'],
    code: ['+', 'code-output'],
    check: ['$', 'verify-output'],
    deploy: ['↳', 'verify-output'],
    limit: ['!', 'limit-output'],
  };
  let start = performance.now();
  let transcript;
  let displayed = '';

  function prepareSession() {
    transcript = [...sessions[selected], limitRow];
    displayed = '';
    try {
      localStorage.setItem(sessionKey, String((selected + 1) % sessions.length));
    } catch {
      // Rotation within the current page does not depend on storage.
    }
  }

  function update() {
    const english = document.documentElement.lang === 'en';
    const lang = english ? 'en' : 'ru';
    const now = performance.now();
    const cycles = Math.floor((now - start) / cycleDuration);
    if (cycles > 0) {
      selected = (selected + cycles) % sessions.length;
      start += cycles * cycleDuration;
      prepareSession();
    }
    const elapsed = Math.min((now - start) * scriptedLength / sessionDuration, scriptedLength);
    const limited = elapsed >= scriptedLength;
    const visible = transcript.filter((entry) => entry.at <= elapsed).slice(-7);
    const last = visible.at(-1);
    const typing = last.kind === 'prompt' && !reducedMotion.matches;
    const characters = typing ? Math.min(last[lang].length, 1 + Math.floor((elapsed - last.at) * 31)) : last[lang].length;
    const state = [lang, last.at, characters].join(':');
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
    }

    const phase = limited ? (english ? 'Waiting for the next session' : 'Ожидание следующей сессии')
      : elapsed >= 135 ? (english ? 'Preview and release' : 'Превью и публикация')
        : elapsed >= 55 ? (english ? 'Checking changes' : 'Проверка изменений')
          : (english ? 'Working on the prompt' : 'Работа над запросом');
    if (stage.textContent !== phase) stage.textContent = phase;
    if (terminal.dataset.limited !== String(limited)) terminal.dataset.limited = String(limited);
  }

  prepareSession();
  setInterval(update, 80);
  new MutationObserver(update).observe(document.documentElement, {attributeFilter: ['lang']});
  update();
})();
