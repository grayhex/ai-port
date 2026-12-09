(() => {
  const terminal = document.querySelector('.terminal');
  const log = terminal.querySelector('.terminal-log');
  const footer = terminal.querySelector('.terminal-footer');
  const stage = terminal.querySelector('.terminal-stage');
  const toggle = terminal.querySelector('[data-terminal-toggle]');
  const replay = terminal.querySelector('[data-terminal-replay]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const transcript = [
    {type: 'command', text: 'agent run "Improve project previews"'},
    {type: 'agent-output', en: 'Read the cards and screenshot sources', ru: 'Изучаю карточки и исходные скриншоты'},
    {type: 'agent-output', en: 'Plan: preserve aspect ratios and add keyboard navigation', ru: 'План: сохранить пропорции и добавить навигацию с клавиатуры'},
    {type: 'changed', en: 'Edited index.html, styles.css and app.js', ru: 'Обновлены index.html, styles.css и app.js'},
    {type: 'command', text: 'node --check app.js'},
    {type: 'success', en: 'Syntax check passed', ru: 'Синтаксис проверен'},
    {type: 'command', text: 'git diff --stat'},
    {type: 'agent-output', text: '3 files changed, 48 insertions(+), 12 deletions(-)'},
    {type: 'success', en: 'Preview ready for review', ru: 'Превью готово к просмотру'},
  ];
  const markers = {'command': '$', 'agent-output': '›', 'changed': '+', 'success': '✓'};
  let cursor = 0;
  let characters = 0;
  let timer;
  let playing = !reducedMotion.matches;
  let visible = !('IntersectionObserver' in window);

  const lang = () => document.documentElement.lang === 'en' ? 'en' : 'ru';
  const text = (row) => row.text ?? row[lang()];

  function draw() {
    const shown = playing || !reducedMotion.matches ? cursor + 1 : transcript.length;
    const rows = transcript.slice(Math.max(0, shown - 6), shown).map((row, offset) => {
      const line = document.createElement('p');
      const mark = document.createElement('span');
      mark.textContent = markers[row.type];
      line.className = row.type;
      const isTyping = row.type === 'command' && shown === cursor + 1 && offset === Math.min(shown, 6) - 1;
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
  }

  function updateControls() {
    const english = lang() === 'en';
    toggle.textContent = playing ? (english ? 'Pause' : 'Пауза') : (english ? 'Play' : 'Запуск');
    stage.textContent = playing ? (english ? 'Agent session' : 'Сессия агента') : (english ? 'Paused' : 'Пауза');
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
      queue(26);
      return;
    }
    const next = (cursor + 1) % transcript.length;
    cursor = next;
    characters = 0;
    draw();
    queue(next === transcript.length - 1 ? 5100 : transcript[next].type === 'command' ? 300 : 850);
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
