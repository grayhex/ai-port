// Scripted walkthroughs. Commands and test output are display text only.
(() => {
  const sessions = [
    [
      'colabike',
      [
        [
          [
            'user',
            'Добавь синхронизацию поездок на Android. Сначала изучи API. Старые клиенты должны работать без обновления.',
            'Add ride sync on Android. Inspect the API first. Older clients must keep working.',
          ],
          ['run', 'rg -n "RideDto|createRide" api android'],
          [
            'agent',
            'Нашёл общий контракт. При повторе запроса после обрыва связи поездка может задвоиться.',
            'Found the shared contract. A retry after a disconnect can create a duplicate ride.',
          ],
          [
            'ask',
            'Как отличить повтор от двух поездок по одному маршруту?',
            'How do we distinguish retries from two rides on the same route?',
          ],
          [
            'user',
            'Присваивай UUID на устройстве до отправки. Проверяй его в пределах профиля. Добавь тест на таймаут.',
            'Generate a UUID on device before sending. Scope it to the profile. Test timeouts.',
          ],
        ],
        [
          [
            'user',
            'Сначала воспроизведи дубль. Передай Android-контракт второму агенту на ревью.',
            'Reproduce the duplicate first. Ask another agent to review the Android contract.',
          ],
          ['run', 'pnpm test rides.retry'],
          ['ask', 'Expected 1 ride, received 2'],
          [
            'agent',
            'Две записи проходят проверку одновременно. Перенесу гарантию уникальности в PostgreSQL.',
            'Both writes pass the check concurrently. Moving uniqueness to PostgreSQL.',
          ],
          ['code', '+ UNIQUE (profile_id, client_id)'],
          ['code', '+ val clientId: String? = null'],
          [
            'agent',
            'Ревью Android подтвердило обратную совместимость. Для старых запросов поле необязательно.',
            'Android review confirmed backward compatibility. The field is optional for older clients.',
          ],
        ],
        [
          [
            'user',
            'Проверь параллельные повторы и одинаковые UUID у разных пользователей. Покажи ограничения до релиза.',
            'Test concurrent retries and matching UUIDs across users. Report limitations before release.',
          ],
          ['run', 'pnpm test rides.retry rides.contract'],
          ['pass', 'PASS  concurrency · isolation · legacy'],
          ['run', './gradlew :app:testDebugUnitTest'],
          ['pass', 'BUILD SUCCESSFUL'],
          [
            'agent',
            'Повтор возвращает прежнюю поездку. Старый клиент без UUID по-прежнему может создать дубль. Подготовил PR и план проверки на стенде.',
            'Retries return the original ride. Legacy clients without UUIDs can still duplicate a ride. PR and staging plan ready.',
          ],
        ],
      ],
    ],
    [
      'MGO',
      [
        [
          [
            'user',
            'После смены телефона в эмуляторе теряются сохранения. Повтори на двух профилях. Библиотеку не изменяй.',
            'Saves disappear after switching phones. Reproduce with two profiles. Leave the library untouched.',
          ],
          ['run', 'docker compose up -d api player'],
          [
            'agent',
            'Файл на месте. Плеер ищет его по идентификатору нового телефона.',
            'The file exists. The player searches under the new phone ID.',
          ],
          [
            'ask',
            'У всех профилей должен быть общий прогресс?',
            'Should all device profiles share progress?',
          ],
          [
            'user',
            'Только для одной версии игры и совместимых рантаймов. Старые файлы оставь как есть.',
            'Only within the same game version and compatible runtimes. Keep legacy files intact.',
          ],
        ],
        [
          [
            'user',
            'Опиши ключ хранения и безопасное чтение старых сохранений. Реализуй после теста.',
            'Specify the storage key and safe legacy reads. Start with a test.',
          ],
          ['run', 'pnpm vitest run saves.spec.ts'],
          ['ask', 'FAIL  profile switch → missing slot'],
          [
            'agent',
            'Ключ привяжу к сборке игры и формату сохранения. Для старого пути добавлю чтение без записи.',
            'Key by game build and save format. Add a read-only fallback for legacy paths.',
          ],
          ['code', '+ const key = [jarHash, format, slot].join("/")'],
          ['code', '+ return (await read(key)) ?? readLegacy(id)'],
        ],
        [
          [
            'user',
            'Прогони смену профиля в браузере через Playwright MCP. Сравни контрольные суммы исходных файлов.',
            'Run the profile switch in Playwright MCP. Compare hashes of the original files.',
          ],
          ['run', 'playwright · select profile → load slot 2'],
          ['pass', 'PASS  restore · incompatible runtime'],
          ['run', 'sha256sum --check fixtures.sha256'],
          ['pass', 'legacy/slot-2.sav: OK'],
          [
            'agent',
            'Слот доступен на обоих совместимых профилях. Исходные файлы не изменились. Миграция не нужна.',
            'The slot loads on both compatible profiles. Original files are unchanged. No migration needed.',
          ],
        ],
      ],
    ],
    [
      'afterlight',
      [
        [
          [
            'user',
            'Спроектируй выдачу доступа к архиву. Работай с тестовыми данными. Начни с условий отказа.',
            'Design archive access with test data. Start with denial cases.',
          ],
          ['run', 'rg "Grant|Recipient|Vault" prisma/schema.prisma'],
          [
            'agent',
            'Есть получатель и событие. Одного назначения получателя недостаточно для доступа.',
            'Found a recipient and an event. Assignment alone cannot grant access.',
          ],
          [
            'ask',
            'Что делать, если владелец отозвал приглашение после подтверждения?',
            'What happens if the owner revokes an invitation after confirmation?',
          ],
          [
            'user',
            'Отзыв важнее подтверждения. Проверяй на сервере при каждом чтении. Содержимое сейфа в логи не пиши.',
            'Revocation takes priority. Check each read on the server. Never log vault contents.',
          ],
        ],
        [
          [
            'user',
            'Вынеси правило в отдельную политику NestJS. Попроси агента проверить матрицу состояний.',
            'Extract a NestJS policy. Ask a second agent to review the state matrix.',
          ],
          [
            'agent',
            'Составил таблицу разрешений. По умолчанию доступ закрыт.',
            'Created a permissions table. Access is denied by default.',
          ],
          ['code', '+ if (!grant || grant.revokedAt) return false'],
          ['code', '+ return grant.confirmed && grant.userId === uid'],
          [
            'ask',
            'Ревью выявило пустой статус у старых записей. Запрещаем доступ и для них?',
            'Review found legacy items without status. Deny these too?',
          ],
          [
            'user',
            'Да. Добавь отдельную фикстуру для старых записей.',
            'Yes. Add a separate fixture for legacy records.',
          ],
        ],
        [
          [
            'user',
            'Проверь API на временной базе. В отчёте покажи статусы ответов без персональных данных.',
            'Test the API on a disposable DB. Report status codes without personal data.',
          ],
          ['run', 'pnpm test:e2e -- vault-access'],
          ['pass', '200 confirmed · 403 revoked · 403 pending'],
          ['pass', '403 legacy · 403 other recipient'],
          [
            'agent',
            'Запрос после отзыва отклонён. В журнале только код события и статус. Можно передавать на ревью.',
            'Requests after revocation are denied. Logs contain only event codes and status. Ready for review.',
          ],
        ],
      ],
    ],
    [
      'brick-game',
      [
        [
          [
            'user',
            'Подготовь CI для браузерной игры. Проверь клавиатуру и сенсорный ввод. Продакшен пока не трогай.',
            'Set up CI for a browser game. Check keyboard and touch input. Leave production alone.',
          ],
          ['run', 'pnpm exec playwright test controls'],
          ['ask', 'Touch: expected 1 move, got 2'],
          [
            'agent',
            'После касания приходит ещё и click. Обработчики дублируют команду.',
            'A click follows the touch event. Both handlers send the command.',
          ],
          ['ask', 'Удержание должно повторять ход?', 'Should holding a button repeat a move?'],
          [
            'user',
            'Да, через 300 мс. Короткий тап всегда даёт один ход. Время в тестах контролируй явно.',
            'Yes, after 300 ms. A short tap always moves once. Use a controlled test clock.',
          ],
        ],
        [
          [
            'user',
            'Объедини ввод через Pointer Events. Отдели логику повтора от Canvas. Отменяй ввод при потере фокуса.',
            'Use Pointer Events. Keep repeat logic separate from Canvas. Cancel on blur.',
          ],
          [
            'agent',
            'Заменяю пару touch и click одним потоком событий. Таймер будет принадлежать контроллеру.',
            'Replacing touch and click with one event stream. The controller will own the timer.',
          ],
          ['code', '+ onPointerDown = () => input.press(key)'],
          ['code', '+ onPointerCancel = () => input.reset()'],
          ['run', 'pnpm vitest run input.clock'],
          ['pass', 'PASS  tap · hold · blur · cancel'],
        ],
        [
          [
            'user',
            'Запусти матрицу Chromium и WebKit. Разреши предпросмотр только после зелёной сборки.',
            'Run a Chromium and WebKit matrix. Gate preview on a green build.',
          ],
          ['run', 'pnpm build && pnpm exec playwright test'],
          ['pass', 'Chromium  8/8  ·  WebKit  8/8'],
          ['code', '+ preview: { needs: [build, browser-tests] }'],
          [
            'agent',
            'Проверки прошли. Собрал предпросмотр для PR. Для выпуска оставил ручное подтверждение.',
            'Checks passed. Prepared a PR preview. Production still requires manual approval.',
          ],
        ],
      ],
    ],
  ];

  const panel = document.querySelector('.terminal');
  const log = panel.querySelector('.terminal-log');
  const steps = [...panel.querySelectorAll('#stages button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const symbols = { user: '›', agent: '•', run: '$', pass: '✓', ask: '?', code: '│' };
  let scenario = 0,
    stage = 0,
    timer,
    tick;
  try {
    scenario = (Number(localStorage.getItem('codex-next')) || 0) % sessions.length;
    if (!sessions[scenario]) scenario = 0;
  } catch {}

  function schedule(fn, delay) {
    tick = fn;
    timer = setTimeout(() => {
      timer = null;
      if (!paused()) tick();
    }, delay);
  }
  let visible = true;
  function paused() {
    return (
      document.hidden ||
      !visible ||
      log.matches(':focus-visible') ||
      (matchMedia('(hover: hover)').matches && log.matches(':hover'))
    );
  }
  function resume() {
    if (!paused() && !timer && tick) schedule(tick, 150);
  }
  function play(index, phase = 0, continuing = false) {
    clearTimeout(timer);
    timer = tick = null;
    scenario = (index + sessions.length) % sessions.length;
    stage = phase;
    try {
      localStorage.setItem('codex-next', (scenario + 1) % sessions.length);
    } catch {}
    const [name, phases] = sessions[scenario];
    panel.dataset.session = name;
    panel.querySelector('#session').textContent = name;
    steps.forEach((button, i) => button.setAttribute('aria-pressed', i === phase));
    if (!continuing) log.replaceChildren();
    if (reduced.matches) log.scrollTop = 0;
    function line(n) {
      const [type, ru, en] = phases[phase][n];
      const text = document.documentElement.lang === 'en' && en ? en : ru;
      const row = document.createElement('p');
      row.className = type;
      const prefix = document.createElement('b');
      prefix.textContent = symbols[type];
      const output = document.createTextNode('');
      row.append(prefix, output);
      log.append(row);
      function write(count) {
        output.data = text.slice(0, count);
        if (!reduced.matches) log.scrollTop = log.scrollHeight;
        if (count < text.length) {
          row.classList.add('writing');
          schedule(() => write(count + (type === 'user' ? 1 : 3)), 28);
          return;
        }
        row.classList.remove('writing');
        if (n + 1 < phases[phase].length) {
          if (reduced.matches) line(n + 1);
          else
            schedule(
              () => line(n + 1),
              !n ? 800 : type === 'run' ? 850 : Math.min(2900, 900 + text.length * 19),
            );
        } else if (!reduced.matches) {
          schedule(() => (phase < 2 ? play(scenario, phase + 1, true) : play(scenario + 1)), 4800);
        }
      }
      write(!n || reduced.matches || type === 'pass' ? text.length : 1);
    }
    line(0);
  }
  steps.forEach((button, i) => (button.onclick = () => play(scenario, i)));
  panel.querySelector('#prev').onclick = () => play(scenario - 1);
  panel.querySelector('#next').onclick = () => play(scenario + 1);
  document.addEventListener('visibilitychange', resume);
  document.addEventListener('portfolio-language', () => play(scenario, stage));
  log.addEventListener('pointerleave', resume);
  log.addEventListener('blur', () => requestAnimationFrame(resume));
  reduced.addEventListener('change', () => play(scenario, stage));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    }).observe(panel);
  }
  play(scenario);
})();
