(() => {
  const terminal = document.querySelector('.terminal');
  const log = terminal.querySelector('.terminal-log');
  const footer = terminal.querySelector('.terminal-footer');
  const stage = terminal.querySelector('.terminal-stage');
  const toggle = terminal.querySelector('[data-terminal-toggle]');
  const replay = terminal.querySelector('[data-terminal-replay]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const workflow = [
    {
      ru: 'Разбор задачи', en: 'Inspecting',
      lines: [
        {type: 'command', text: 'git status --short'},
        {type: 'agent-output', en: 'Task: keep the gallery order set in the editor', ru: 'Задача: сохранить порядок кадров из редактора'},
        {type: 'command', text: "rg -n 'galleryOrder|order_gallery' scripts/build.py"},
        {type: 'path-output', text: 'scripts/build.py:16 · order_gallery(paths, preferred)'},
        {type: 'agent-output', en: 'Keep manually ordered frames first and append new files by name.', ru: 'Сначала кадры из редактора, новые файлы — по имени.'},
      ],
    },
    {
      ru: 'Правка кода', en: 'Editing',
      lines: [
        {type: 'command', text: 'git diff -- scripts/build.py'},
        {type: 'path-output', text: '@@ def order_gallery(paths, preferred):'},
        {type: 'diff-output', text: 'ranked = {name: index for index, name in enumerate(preferred)}'},
        {type: 'diff-output', text: 'name = Path(path).name'},
        {type: 'diff-output', text: 'return ranked.get(name, len(ranked)), name.casefold(), name'},
        {type: 'agent-output', en: 'Both themes use the same ordering function.', ru: 'Обе темы используют одну функцию сортировки.'},
      ],
    },
    {
      ru: 'Проверки', en: 'Verifying',
      lines: [
        {type: 'command', text: 'python3 scripts/build.py /tmp/portfolio-preview'},
        {type: 'command', text: 'python3 -m unittest discover -s tests -v'},
        {type: 'success', text: 'test_link_attaches_session_and_redirects_without_key'},
        {type: 'success', text: 'test_unknown_or_expired_link_grants_no_cookie'},
        {type: 'path-output', text: 'Ran 3 tests · OK'},
        {type: 'command', text: 'git diff --check'},
        {type: 'success', en: 'Build and checks passed. Ready for review.', ru: 'Сборка и проверки прошли. Можно смотреть дифф.'},
      ],
    },
  ];
  const transcript = workflow.flatMap(({lines, ...phase}) => lines.map((line) => ({...line, phase})));
  const markers = {command: '$', 'agent-output': '›', 'path-output': '↳', 'diff-output': '+', success: '✓'};
  const visibleRows = 8;
  let cursor = 0;
  let characters = transcript[0].text.length;
  let timer;
  let playing = !reducedMotion.matches;
  let visible = !('IntersectionObserver' in window);

  const lang = () => document.documentElement.lang === 'en' ? 'en' : 'ru';
  const text = (row) => row.text ?? row[lang()];

  function draw() {
    const shown = playing || !reducedMotion.matches ? cursor + 1 : transcript.length;
    const rows = transcript.slice(Math.max(0, shown - visibleRows), shown).map((row, offset) => {
      const line = document.createElement('p');
      const mark = document.createElement('span');
      mark.textContent = markers[row.type];
      line.className = row.type;
      const isTyping = row.type === 'command' && shown === cursor + 1 && offset === Math.min(shown, visibleRows) - 1;
      const content = isTyping ? text(row).slice(0, characters) : text(row);
      line.append(mark, document.createTextNode(content));
      if (isTyping && playing) {
        const caret = document.createElement('i');
        caret.className = 'terminal-caret';
        line.append(caret);
      }
      return line;
    });
    log.replaceChildren(...rows);
    stage.textContent = playing ? transcript[cursor].phase[lang()] : lang() === 'en' ? 'Paused' : 'Пауза';
  }

  function updateControls() {
    const english = lang() === 'en';
    toggle.textContent = playing ? (english ? 'Pause' : 'Пауза') : (english ? 'Play' : 'Запуск');
    terminal.classList.toggle('terminal-playing', playing);
  }

  function queue(delay = 100) {
    clearTimeout(timer);
    if (playing && visible && !document.hidden) timer = setTimeout(tick, delay);
  }

  function tick() {
    const row = transcript[cursor];
    if (row.type === 'command' && characters < text(row).length) {
      characters++;
      draw();
      queue(characters % 9 === 0 ? 36 : 18);
      return;
    }
    const next = (cursor + 1) % transcript.length;
    cursor = next;
    characters = 0;
    draw();
    const nextType = transcript[next].type;
    queue(next === transcript.length - 1 ? 4900 : nextType === 'command' ? 300 : nextType === 'diff-output' ? 280 : 680);
  }

  function replayFromStart() {
    cursor = 0;
    characters = 0;
    playing = true;
    draw();
    updateControls();
    queue(240);
  }

  toggle.addEventListener('click', () => {
    if (!playing && reducedMotion.matches) {
      replayFromStart();
      return;
    }
    playing = !playing;
    draw();
    updateControls();
    queue();
  });
  replay.addEventListener('click', replayFromStart);
  document.addEventListener('visibilitychange', () => queue());
  reducedMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    playing = false;
    draw();
    updateControls();
    queue();
  });
  new MutationObserver(() => {
    draw();
    updateControls();
  }).observe(document.documentElement, {attributeFilter: ['lang']});

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      queue(350);
    });
    observer.observe(terminal);
  }

  footer.hidden = false;
  draw();
  updateControls();
  queue(350);
})();
