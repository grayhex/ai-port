const hosted = typeof githubEditor !== 'undefined';
const studio = document.querySelector('#studio');
const loginPanel = document.querySelector('#login-panel');
const logout = document.querySelector('#logout');
let resumePdf;
const outlet = document.querySelector('#editor');
const navigation = document.querySelector('#navigation');
const publishButton = document.querySelector('#publish');
const refreshButton = document.querySelector('#refresh');
const status = document.querySelector('#status');
const reconnect = document.querySelector('#reconnect');
const tones = {
  '': 'Нейтральный', violet: 'Фиолетовый', blue: 'Синий', cyan: 'Бирюзовый',
  green: 'Зелёный', amber: 'Янтарный', rose: 'Розовый',
};
const workIcons = {
  calendar: 'Календарь', people: 'Команда', target: 'Цель', trend: 'График', wallet: 'Бюджет',
  flag: 'Этап', check: 'Галочка', layers: 'Интеграция', box: 'Продукт', bot: 'AI',
};
const metricKinds = {number: 'Крупная цифра или текст', ring: 'Процентное кольцо', bars: 'Столбцы', line: 'Линейный график'};
const bytesPerImage = 8 * 1024 * 1024;
const acceptedFiles = 'image/png,image/jpeg,image/webp';
let section = 'projects';
let selectedProject;
let projectOrderOpen = false;
let state;
let galleries = {};
let galleryEdits = new Set();
let logoUploads = new Map();
let highlightUploads = new Map();
let profilePhoto = null;
let resumeMarkdown;
let openJobs = new Set();
const previewUrls = new Set();
let dirty = false;
let busy = false;

function node(tag, text = '', className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function say(message, isError = false, offerReconnect = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
  reconnect.hidden = !offerReconnect;
}

function showRequestError(error, savedDraft = false) {
  const draftMessage = savedDraft ? ' Черновик сохранён в этой вкладке и восстановится после её перезагрузки.'
    : dirty ? ' Правки остались в открытой вкладке.' : '';
  say(error.message + draftMessage, true, error.reconnect);
}

function markChanged() {
  if (!dirty) say('Есть неопубликованные изменения.');
  dirty = true;
  publishButton.disabled = busy;
}

function action(label, handler, className) {
  const button = node('button', label, className);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}

function plain(label, value, update, {multiline = false, placeholder = ''} = {}) {
  const field = node('label', '', 'field');
  const input = node(multiline ? 'textarea' : 'input');
  if (!multiline) input.type = 'text';
  input.value = value ?? '';
  input.placeholder = placeholder;
  input.addEventListener('input', () => {
    update(input.value);
    markChanged();
  });
  field.append(node('span', label), input);
  return field;
}

function bilingual(obj, key, label, multiline = false) {
  const field = node('fieldset', '', 'translated');
  field.append(node('legend', label));
  const value = obj[key];
  const translated = typeof value === 'string' ? {ru: value, en: value} : value ?? {};
  field.append(...['ru', 'en'].map((lang) => plain(
    lang.toUpperCase(), translated[lang],
    (text) => { translated[lang] = text; obj[key] = translated; },
    {multiline},
  )));
  return field;
}

function choice(label, value, options, update, editsContent = true) {
  const field = node('label', '', 'field');
  const select = node('select');
  for (const [key, text] of options instanceof Map ? options : Object.entries(options)) {
    const option = node('option', text);
    option.value = key;
    select.append(option);
  }
  select.value = value ?? '';
  select.addEventListener('change', () => {
    update(select.value);
    if (editsContent) markChanged();
  });
  field.append(node('span', label), select);
  return field;
}

function numberField(label, value, maximum, update) {
  const field = node('label', '', 'field');
  const input = node('input');
  input.type = 'number';
  input.min = 0;
  input.max = maximum;
  input.step = 'any';
  input.value = value ?? '';
  input.addEventListener('input', () => {
    update(input.value === '' ? null : input.valueAsNumber);
    markChanged();
  });
  field.append(node('span', label), input);
  return field;
}

function controls(list, index, commit) {
  const group = node('div', '', 'row-controls');
  const move = (direction) => {
    const [item] = list.splice(index, 1);
    list.splice(index + direction, 0, item);
    commit();
  };
  const earlier = action('↑', () => move(-1));
  const later = action('↓', () => move(1));
  earlier.setAttribute('aria-label', 'Выше');
  later.setAttribute('aria-label', 'Ниже');
  earlier.disabled = index === 0;
  later.disabled = index === list.length - 1;
  group.append(earlier, later, action('Удалить', () => {
    list.splice(index, 1);
    commit();
  }, 'delete'));
  return group;
}

function listEditor(title, list, create, draw, addLabel) {
  const panel = node('section', '', 'panel');
  panel.append(node('h3', title));
  function refresh() {
    markChanged();
    render();
  }
  list.forEach((item, index) => {
    const row = node('div', '', 'list-row');
    row.append(...draw(item, index), controls(list, index, refresh));
    panel.append(row);
  });
  panel.append(action(addLabel, () => {
    list.push(create());
    refresh();
  }, 'add'));
  return panel;
}

function linksEditor(title, items, direct = false) {
  return listEditor(title, items, () => ({label: {ru: '', en: ''}, url: ''}), (item) => [
    bilingual(item, 'label', 'Подпись'),
    plain('Адрес', item.url, (value) => { item.url = value; },
      {placeholder: direct ? 'https://, mailto: или tel:' : 'https://'}),
  ], 'Добавить ссылку');
}

function imagePicker(label, multiple, process) {
  const field = node('label', '', 'file-field');
  const input = node('input');
  input.type = 'file';
  input.accept = acceptedFiles;
  input.multiple = multiple;
  input.addEventListener('change', async () => {
    if (!input.files.length || busy) return;
    const files = Array.from(input.files);
    if (files.some((file) => file.size > bytesPerImage || !file.size)) {
      say('Загрузите изображение размером до 8 МБ.', true);
      input.value = '';
      return;
    }
    setBusy(true);
    try {
      const results = await Promise.all(files.map(readFile));
      process(results);
      markChanged();
      render();
    } catch (error) {
      say(error.message, true);
      input.value = '';
    } finally {
      setBusy(false);
    }
  });
  field.append(node('span', label), input);
  return field;
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
    reader.onload = () => {
      const image = new Image();
      const preview = URL.createObjectURL(file);
      image.onload = () => {
        previewUrls.add(preview);
        resolve({name: file.name, upload: reader.result.split(',')[1], preview, file});
      };
      image.onerror = () => {
        URL.revokeObjectURL(preview);
        reject(new Error('Файл не удалось открыть как изображение.'));
      };
      image.src = preview;
    };
    reader.readAsDataURL(file);
  });
}

function picture(item, className) {
  const image = node('img', '', className);
  image.alt = item.name || item.path.split('/').at(-1);
  image.src = item.preview || (hosted
    ? 'https://raw.githubusercontent.com/grayhex/ai-port/' + state.revision + '/' + item.path.split('/').map(encodeURIComponent).join('/')
    : '/api/image?' + new URLSearchParams({revision: state.revision, path: item.path}));
  return image;
}

function galleryEditor(project, theme) {
  const mode = theme === 'dark' ? 'Тёмная тема' : 'Светлая тема';
  const panel = node('section', '', 'panel');
  const figures = node('div', '', 'media-grid');
  const images = galleries[project][theme];
  const changed = () => {
    galleryEdits.add(`${project}/${theme}`);
    markChanged();
    render();
  };
  images.forEach((item, index) => {
    const figure = node('figure', '', 'media-tile');
    figure.append(picture(item), node('figcaption', `${index + 1} · ${item.name || item.path.split('/').at(-1)}`),
      controls(images, index, changed));
    figures.append(figure);
  });
  panel.append(node('h3', mode));
  if (!images.length) panel.append(node('p', 'Пока пусто. На сайте используются кадры другой темы.', 'muted'));
  panel.append(figures, imagePicker('Добавить кадры', true, (uploaded) => {
    images.push(...uploaded);
    galleryEdits.add(`${project}/${theme}`);
  }));
  return panel;
}

function renderProjectOrder(order, names) {
  const panel = node('details', '', 'panel project-order');
  panel.open = projectOrderOpen;
  panel.addEventListener('toggle', () => {
    if (panel.isConnected) projectOrderOpen = panel.open;
  });
  const list = node('ol');
  for (const [index, id] of order.entries()) {
    const item = node('li');
    const label = node('span', names.get(id), 'project-order-name');
    const buttons = node('div', '', 'row-controls');
    for (const [direction, arrow, verb] of [[-1, '↑', 'Поднять'], [1, '↓', 'Опустить']]) {
      const target = index + direction;
      const button = action(arrow, () => {
        [order[index], order[target]] = [order[target], order[index]];
        state.profile.projectOrder = order;
        projectOrderOpen = true;
        markChanged();
        render();
        const row = outlet.querySelectorAll('.project-order li')[target];
        const next = row.querySelector(direction < 0 ? 'button:first-child' : 'button:last-child');
        (next.disabled ? row.querySelector('button:not(:disabled)') : next)?.focus();
      });
      button.disabled = target < 0 || target >= order.length;
      button.setAttribute('aria-label', `${verb} ${names.get(id)}`);
      buttons.append(button);
    }
    item.append(label, buttons);
    list.append(item);
  }
  panel.append(node('summary', 'Порядок карточек'), list);
  return panel;
}

function projectFields(container) {
  const projects = state.profile.projects;
  const order = [...new Set([...(state.profile.projectOrder ?? []), ...Object.keys(projects)])];
  const names = new Map(order.map((id) => [id,
    typeof projects[id].name === 'string' ? projects[id].name : projects[id].name.ru || projects[id].name.en || 'Новый проект']));
  const toolbar = node('div', '', 'project-toolbar');
  if (selectedProject) {
    toolbar.append(choice('Карточка', selectedProject, names, (key) => {
      selectedProject = key;
      render();
    }, false));
  }
  toolbar.append(action('Добавить проект', () => {
    selectedProject = crypto.randomUUID();
    projects[selectedProject] = {
      name: {}, category: {}, description: {}, development: {}, status: {label: {}, tone: 'live'},
      links: [], technologies: [], models: [], agents: [],
    };
    galleries[selectedProject] = {dark: [], light: []};
    markChanged();
    render();
    outlet.querySelector('.translated input').focus();
  }, 'primary'));
  container.append(toolbar);
  if (order.length > 1) container.append(renderProjectOrder(order, names));
  const project = projects[selectedProject];
  if (!project) return;
  const main = node('section', '', 'panel');
  const name = bilingual(project, 'name', 'Название');
  name.addEventListener('input', () => {
    const label = project.name.ru || project.name.en || 'Новый проект';
    toolbar.querySelector('option:checked').textContent = label;
    const row = container.querySelectorAll('.project-order li')[order.indexOf(selectedProject)];
    if (row) {
      row.querySelector('.project-order-name').textContent = label;
      row.querySelector('button:first-child').setAttribute('aria-label', `Поднять ${label}`);
      row.querySelector('button:last-child').setAttribute('aria-label', `Опустить ${label}`);
    }
  });
  main.append(node('h3', 'Карточка'), name,
    bilingual(project, 'category', 'Категория'),
    bilingual(project.status, 'label', 'Текст статуса на карточке'),
    choice('Цвет статуса', project.status.tone, {live: 'Зелёный', beta: 'Янтарный', paused: 'Фиолетовый'},
      (value) => { project.status.tone = value; }),
    bilingual(project, 'summary', 'Краткое описание на карточке (если пусто, используется полный текст)', true),
    plain('Архитектура · до трёх узлов через запятую', project.architecture?.join(', '), value => {
      project.architecture = value.split(',').map(s => s.trim()).filter(Boolean);
    }, {placeholder: 'Android, API, PostgreSQL'}),
    bilingual(project, 'description', 'Продукт и цель', true),
    bilingual(project, 'development', 'Разработка', true));
  const technologies = listEditor('Технологии', project.technologies, () => ({label: '', tone: ''}), (item) => [
    bilingual(item, 'label', 'Метка'),
    choice('Цвет', item.tone, tones, (value) => { item.tone = value; }),
  ], 'Добавить технологию');
  const tags = (key, title) => {
    project[key] ??= [];
    const list = project[key];
    return listEditor(title, list, () => ({ru: '', en: ''}), (item, index) => [
      bilingual(list, index, 'Метка'),
    ], 'Добавить метку');
  };
  container.append(main, technologies, tags('models', 'AI-модели'), tags('agents', 'AI-инструменты'),
    linksEditor('Кнопки и ссылки', project.links), galleryEditor(selectedProject, 'dark'), galleryEditor(selectedProject, 'light'));
  if (!Object.hasOwn(state.galleries, selectedProject)) {
    container.append(action('Убрать черновик проекта', () => {
      delete projects[selectedProject];
      delete galleries[selectedProject];
      if (state.profile.projectOrder) state.profile.projectOrder = state.profile.projectOrder.filter((id) => id !== selectedProject);
      for (const theme of ['dark', 'light']) galleryEdits.delete(`${selectedProject}/${theme}`);
      selectedProject = Object.keys(projects).at(-1);
      markChanged();
      render();
    }, 'delete'));
  }
}

function aboutFields(container) {
  const intro = state.profile.intro;
  const panel = node('section', '', 'panel');
  const photo = profilePhoto || (intro.photo ? {path: intro.photo} : null);
  const files = node('div', '', 'logo-row');
  if (photo) files.append(picture(photo, 'portrait-preview'));
  files.append(imagePicker('Загрузить фото', false, ([uploaded]) => { profilePhoto = uploaded; }));
  if (photo) files.append(action('Убрать фото', () => {
    profilePhoto = null;
    delete intro.photo;
    markChanged();
    render();
  }, 'delete'));
  panel.append(bilingual(intro, 'name', 'Имя и фамилия'), files, bilingual(intro, 'role', 'Должность / сфера'),
    bilingual(intro, 'availability', 'Статус в шапке (оставьте пустым, чтобы скрыть)'),
    bilingual(intro, 'description', 'Текст обо мне', true),
    bilingual(intro, 'experienceDescription', 'Вводный текст блока опыта', true));
  container.append(panel,
    listEditor('Показатели под шапкой', intro.highlights, () => ({value: {}, label: {}}), (item) => {
      const illustration = highlightUploads.get(item) || (item.icon ? {path: item.icon} : null);
      const files = node('div', '', 'logo-row');
      if (illustration) files.append(picture(illustration, 'logo-preview'));
      files.append(imagePicker('Загрузить иконку показателя', false, ([uploaded]) => {
        highlightUploads.set(item, uploaded);
      }));
      if (illustration) files.append(action('Убрать иконку', () => {
        highlightUploads.delete(item);
        delete item.icon;
        markChanged();
        render();
      }, 'delete'));
      return [
        bilingual(item, 'value', 'Показатель'),
        bilingual(item, 'label', 'Подпись'),
        choice('Переход по нажатию', item.target || 'experience', {projects: 'Проекты', experience: 'Опыт'},
          value => { item.target = value; }),
        choice('Цветовой акцент', item.tone, tones, (value) => { item.tone = value; }),
        choice('Микроанимация', item.motion ?? 'none',
          {none: 'Без анимации', lift: 'Подъём', pulse: 'Подсветка', tilt: 'Наклон'},
          (value) => { item.motion = value; }),
        files,
      ];
    }, 'Добавить показатель'));
}

function experienceMetrics(job) {
  return listEditor('Работа в цифрах', job.metrics ??= [], () => ({kind: 'number', value: {}, label: {}}), (metric) => {
    const fields = [
      choice('Вид показателя', metric.kind, metricKinds, (kind) => {
        metric.kind = kind;
        render();
      }),
      bilingual(metric, 'label', 'Подпись показателя'),
      choice('Цветовой акцент', metric.tone, tones, (tone) => { metric.tone = tone; }),
      choice('Иконка', metric.icon, {'': 'Без иконки', ...workIcons}, (value) => { metric.icon = value; }),
    ];
    if (metric.kind === 'ring') {
      fields.push(numberField('Процент (0–100)', metric.percent, 100, (value) => { metric.percent = value; }));
    } else {
      fields.push(bilingual(metric, 'value', metric.kind === 'number' ? 'Цифра или текст' : 'Крупная цифра или текст (необязательно)'));
    }
    if (metric.kind === 'bars' || metric.kind === 'line') {
      fields.push(listEditor('Данные графика', metric.points ??= [], () => ({label: {}, value: null}), (point) => [
        bilingual(point, 'label', 'Подпись точки'),
        numberField('Значение', point.value, 1e12, (value) => { point.value = value; }),
      ], 'Добавить точку'));
    }
    return fields;
  }, 'Добавить показатель');
}

function experienceFields(container) {
  const list = state.profile.experience;
  list.forEach((job, index) => {
    const panel = node('details', '', 'panel');
    panel.open = openJobs.has(job);
    panel.addEventListener('toggle', () => {
      if (panel.open) openJobs.add(job);
      else openJobs.delete(job);
    });
    const company = job.company.ru || job.company.en || 'Новая компания';
    panel.append(node('summary', company),
      bilingual(job, 'company', 'Компания'),
      bilingual(job, 'role', 'Должность'),
      bilingual(job, 'period', 'Период'),
      bilingual(job, 'overview', 'Зона ответственности', true));
    const logos = node('section', '', 'logo-row');
    const logo = logoUploads.get(job) || (job.logo ? {path: job.logo} : null);
    if (logo) logos.append(picture(logo, 'logo-preview'));
    logos.append(plain('Монограмма', job.monogram, (value) => { job.monogram = value; }),
      imagePicker('Загрузить логотип', false, ([uploaded]) => { logoUploads.set(job, uploaded); }));
    if (logo) logos.append(action('Убрать логотип', () => {
      logoUploads.delete(job);
      delete job.logo;
      markChanged();
      render();
    }, 'delete'));
    panel.append(logos, experienceMetrics(job),
      listEditor('Достижения', job.milestones, () => ({title: {}, description: {}}), (item) => [
        bilingual(item, 'title', 'Заголовок'), bilingual(item, 'description', 'Результат', true),
        choice('Иконка достижения', item.icon || 'check', workIcons, (value) => { item.icon = value; }),
      ], 'Добавить достижение'),
      controls(list, index, () => { markChanged(); render(); }));
    container.append(panel);
  });
  container.append(action('Добавить место работы', () => {
    const job = {company: {}, role: {}, period: {}, overview: {}, monogram: '', milestones: []};
    list.unshift(job);
    openJobs.add(job);
    markChanged();
    render();
  }, 'add'));
}

function contactsFields(container) {
  const contacts = state.profile.contacts;
  const panel = node('section', '', 'panel');
  panel.append(bilingual(contacts, 'description', 'Текст блока контактов', true),
    node('p', 'Поля контактов видны посетителям после публикации.', 'muted'));
  container.append(panel, linksEditor('Поля контактов', contacts.links, true));
}

function settingsFields(container) {
  const {profile, settingsDefaults: defaults} = state;
  const settings = {...defaults, ...profile.settings};
  const update = (key, value) => { (profile.settings ??= {})[key] = value; };
  const panel = node('section', '', 'panel site-settings');
  panel.append(
    choice('Тема по умолчанию', settings.defaultTheme, {dark: 'Тёмная', light: 'Светлая'},
      (value) => update('defaultTheme', value)),
    node('p', 'Тема применяется при первом посещении. Выбор посетителя сохраняется.', 'muted'),
  );
  const titles = {...settings.sectionTitles};
  panel.append(choice('Стартовая вкладка', settings.defaultTab ?? 'projects', {
    projects: titles.projects?.ru || 'Личные проекты', experience: titles.experience?.ru || 'Профессиональный опыт',
  }, (value) => update('defaultTab', value)),
  node('p', 'Если блок опыта скрыт, открываются проекты.', 'muted'));
  for (const [key, label] of [['projects', 'Название блока «Проекты»'], ['experience', 'Название блока «Опыт работы»']]) {
    const field = bilingual(titles, key, label);
    field.addEventListener('input', () => update('sectionTitles', titles));
    panel.append(field);
  }
  for (const [key, name] of [
    ['englishEnabled', 'Показывать английскую версию'],
    ['showExperience', 'Показывать опыт работы и показатели под шапкой'],
    ['animateProjects', 'Анимировать карточки проектов'],
  ]) {
    const label = node('label', '', 'setting-toggle');
    const input = node('input');
    input.type = 'checkbox';
    input.name = key;
    input.checked = settings[key];
    input.addEventListener('change', () => {
      update(key, input.checked);
      markChanged();
    });
    label.append(input, node('span', name));
    panel.append(label);
  }
  const markdown = node('section', '', 'panel');
  markdown.append(node('h3', 'Markdown для AI-агентов'),
    node('p', 'Краткая версия собирается из сайта. Загруженное полное резюме доступно, пока включён опыт работы.', 'muted'));
  const file = node('label', '', 'file-field');
  const input = node('input');
  input.type = 'file';
  input.accept = '.md,.markdown,text/markdown';
  input.addEventListener('change', async () => {
    const [selected] = input.files;
    if (!selected || busy) return;
    if (!selected.size || selected.size > 1024 * 1024) {
      say('Выберите Markdown-файл размером до 1 МБ.', true);
      return;
    }
    setBusy(true);
    try {
      const text = new TextDecoder('utf-8', {fatal: true}).decode(await selected.arrayBuffer());
      if (!text.trim()) throw new Error();
      resumeMarkdown = text;
      markChanged();
      render();
    } catch {
      say('Не удалось прочитать Markdown в UTF-8.', true);
    } finally {
      setBusy(false);
    }
  });
  file.append(node('span', 'Загрузить полное резюме'), input);
  markdown.append(file);
  if (resumeMarkdown ?? state.hasResume) {
    markdown.append(node('p', resumeMarkdown ? 'Новое резюме готово к публикации.' : 'Резюме загружено.', 'muted'));
    markdown.append(action('Убрать полное резюме', () => {
      resumeMarkdown = '';
      markChanged();
      render();
    }, 'delete'));
  }
  container.append(panel, markdown);
  if (hosted) {
    const pdf = node('section', '', 'panel');
    const picker = node('input');
    picker.type = 'file';
    picker.accept = 'application/pdf,.pdf';
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      if (!file || busy) return;
      setBusy(true);
      try {
        if (file.size > bytesPerImage || await file.slice(0,5).text() !== '%PDF-') {
          throw new Error('Выберите PDF-файл размером до 8 МБ.');
        }
        resumePdf = await new Promise((resolve,reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = () => reject(new Error('Не удалось прочитать PDF.'));
          reader.readAsDataURL(file);
        });
        markChanged();
        render();
      } catch (error) {
        say(error.message,true);
      } finally {
        setBusy(false);
      }
    });
    pdf.append(node('h3', 'Краткое резюме в PDF'),
      node('p', 'PDF публикуется отдельным файлом при включённом опыте. При изменении текста обновите и сам файл.', 'muted'), picker);
    if (resumePdf ?? state.hasPdf) {
      pdf.append(node('p', resumePdf ? 'Новый PDF готов к публикации.' : 'PDF загружен.'),
        action('Убрать PDF', () => { resumePdf = ''; markChanged(); render(); }, 'delete'));
    }
    container.append(pdf);
  }
}

const sections = {
  projects: ['Проекты', projectFields],
  experience: ['Опыт работы', experienceFields],
  about: ['Обо мне', aboutFields],
  contacts: ['Контакты', contactsFields],
  settings: ['Настройки сайта', settingsFields],
};

function render() {
  if (!state) return;
  const [title, draw] = sections[section];
  const content = node('div', '', 'fields');
  draw(content);
  outlet.replaceChildren(node('h2', title), content);
  for (const button of navigation.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.section === section));
  }
}

function connectionError(message) {
  return Object.assign(new Error(message), {reconnect: true});
}

async function request(path, {headers, ...options} = {}) {
  if (hosted) return path === '/api/state' ? githubEditor.read() : githubEditor.publish(JSON.parse(options.body));
  let response;
  try {
    response = await fetch(path, {...options, redirect: 'manual', headers: {Accept: 'application/json', ...headers}});
  } catch {
    throw connectionError('Связь с редактором прервалась. Проверьте соединение или откройте редактор в новой вкладке, затем повторите запрос здесь.');
  }
  if (response.status === 413) {
    throw new Error('Запрос слишком большой. Уменьшите размер изображений или публикуйте их несколькими группами.');
  }
  const json = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() === 'application/json';
  const data = json ? await response.json().catch(() => null) : null;
  if (response.type === 'opaqueredirect' || [401, 403].includes(response.status)) {
    throw connectionError(data?.error || 'Codespaces требует повторного входа. Откройте редактор в новой вкладке, войдите в GitHub и повторите запрос здесь.');
  }
  if (!data || typeof data !== 'object') {
    const http = response.ok ? '' : ` (HTTP ${response.status})`;
    throw connectionError(`Получен неожиданный ответ${http}. Откройте редактор в новой вкладке и повторите запрос здесь.`);
  }
  if (!response.ok) throw new Error(data.error || `Редактор вернул ошибку HTTP ${response.status}.`);
  return data;
}

async function draftStore(mode, operation) {
  const database = await new Promise((resolve, reject) => {
    const opening = indexedDB.open('portfolio-editor', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('drafts');
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error);
    opening.onblocked = () => reject(new Error('Хранилище черновиков занято.'));
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('drafts', mode);
      const result = operation(transaction.objectStore('drafts'));
      transaction.oncomplete = () => resolve(result.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

async function saveDraft() {
  try {
    let key = sessionStorage.getItem('portfolio-draft');
    if (!key) {
      key = crypto.randomUUID();
      sessionStorage.setItem('portfolio-draft', key);
    }
    await draftStore('readwrite', (store) => store.put({state, galleries, galleryEdits, logoUploads,
      highlightUploads, profilePhoto, resumeMarkdown, resumePdf, section, selectedProject, openJobs}, key));
    return true;
  } catch {
    return false;
  }
}

async function clearDraft() {
  try {
    const key = sessionStorage.getItem('portfolio-draft');
    if (key) await draftStore('readwrite', (store) => store.delete(key));
  } catch {}
}

async function restoreDraft() {
  let draft;
  try {
    const key = sessionStorage.getItem('portfolio-draft');
    if (key) draft = await draftStore('readonly', (store) => store.get(key));
  } catch {}
  if (!draft || draft.state.login !== state.login) return;

  ({state, galleries, galleryEdits, logoUploads, highlightUploads, profilePhoto, resumeMarkdown, resumePdf,
    section, selectedProject, openJobs} = draft);
  const screenshots = Object.values(galleries).flatMap((modes) => Object.values(modes).flat());
  for (const image of [...screenshots, ...logoUploads.values(), ...highlightUploads.values(), profilePhoto]) {
    if (!image?.file) continue;
    image.preview = URL.createObjectURL(image.file);
    previewUrls.add(image.preview);
  }
  dirty = true;
  render();
  say('Восстановлен черновик. Можно продолжить редактирование или повторить публикацию.');
}

async function load(afterPublish = false) {
  const result = await request('/api/state');
  for (const url of previewUrls) URL.revokeObjectURL(url);
  previewUrls.clear();
  state = result;
  openJobs = new Set(result.profile.experience.slice(0, 1));
  galleries = Object.fromEntries(Object.entries(result.galleries).map(([id, modes]) => [
    id, Object.fromEntries(Object.entries(modes).map(([theme, paths]) => [theme, paths.map((path) => ({path}))])),
  ]));
  galleryEdits = new Set();
  logoUploads = new Map();
  highlightUploads = new Map();
  profilePhoto = null;
  resumeMarkdown = resumePdf = undefined;
  if (!Object.hasOwn(state.profile.projects, selectedProject)) selectedProject = state.profile.projectOrder?.[0] ?? Object.keys(state.profile.projects)[0];
  dirty = false;
  document.querySelector('#account').textContent = `@${result.login} · grayhex/ai-port`;
  render();
  if (!afterPublish) say('Данные загружены из main.');
}

navigation.addEventListener('click', (event) => {
  const button = event.target.closest('[data-section]');
  if (!button || busy) return;
  section = button.dataset.section;
  render();
});

function setBusy(value) {
  busy = value;
  logout.disabled = value;
  outlet.inert = value;
  navigation.inert = value;
  publishButton.disabled = value || !dirty;
  refreshButton.disabled = value;
}

refreshButton.addEventListener('click', async () => {
  if (dirty && !confirm('Загрузить данные из GitHub и сбросить изменения в редакторе?')) return;
  setBusy(true);
  try {
    await load();
    await clearDraft();
  } catch (error) {
    showRequestError(error);
  } finally {
    setBusy(false);
  }
});

publishButton.addEventListener('click', async () => {
  if (!dirty || busy) return;
  setBusy(true);
  if (Object.values(state.profile.projects).some(project => project.architecture?.length > 3)) {
    say('В схеме проекта может быть не более трёх узлов.', true);
    setBusy(false);
    return;
  }
  say('Сохраняю изменения в GitHub…');
  const savedDraft = await saveDraft();
  try {
    const edits = {};
    for (const key of galleryEdits) {
      const [project, theme] = key.split('/');
      edits[project] ??= {};
      edits[project][theme] = galleries[project][theme].map(({path, upload}) => upload ? {upload} : {path});
    }
    const logos = {};
    state.profile.experience.forEach((job, index) => {
      if (logoUploads.has(job)) logos[index] = logoUploads.get(job).upload;
    });
    const highlightIcons = {};
    state.profile.intro.highlights.forEach((item, index) => {
      if (highlightUploads.has(item)) highlightIcons[index] = highlightUploads.get(item).upload;
    });
    const result = await request('/api/publish', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({revision: state.revision, profile: state.profile, galleries: edits,
        logos, highlightIcons, profilePhoto: profilePhoto?.upload, resumeMarkdown, resumePdf}),
    });
    if (typeof result.changed !== 'boolean' || typeof result.revision !== 'string') {
      throw connectionError('Редактор не подтвердил публикацию. Проверьте доступ и повторите запрос здесь.');
    }
    dirty = false;
    await clearDraft();
    const message = result.changed
      ? `Изменения сохранены в main (${result.revision.slice(0, 7)}). GitHub Pages обновляет сайт.`
      : 'Новых изменений нет.';
    say(message);
    try {
      await load(true);
    } catch {
      say(message + ' Нажмите «Обновить» перед дальнейшим редактированием.');
    }
  } catch (error) {
    showRequestError(error, savedDraft);
  } finally {
    setBusy(false);
  }
});

window.addEventListener('beforeunload', (event) => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});

setBusy(true);
if (hosted) {
  const form = document.querySelector('#login-form');
  const input = document.querySelector('#token');
  const message = document.querySelector('#login-status');
  if (window.top === window.self && window.isSecureContext) {
    loginPanel.hidden = false;
    input.focus();
  } else {
    document.body.replaceChildren(node('p','Откройте редактор в отдельной вкладке по HTTPS.'));
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    if (button.disabled) return;
    if (!input.value.trim().startsWith('github_pat_')) {
      message.textContent = 'Используйте fine-grained token, начинающийся с github_pat_.';
      input.value = '';
      return;
    }
    message.textContent = 'Проверяю доступ в GitHub…';
    button.disabled = true;
    input.disabled = true;
    try {
      const login = githubEditor.login(input.value);
      input.value = '';
      await login;
      await load();
      await restoreDraft();
      loginPanel.hidden = true;
      studio.hidden = logout.hidden = false;
      setBusy(false);
    } catch (error) {
      githubEditor.logout();
      message.textContent = error.message;
    } finally {
      input.disabled = button.disabled = false;
    }
  });
  logout.addEventListener('click', async () => {
    if (dirty && !await saveDraft() && !confirm('Не удалось сохранить черновик. Выйти без сохранения?')) return;
    dirty = false;
    githubEditor.logout();
    location.reload();
  });
  window.addEventListener('pagehide', () => { input.value = ''; githubEditor.logout(); studio.hidden = true; });
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
} else if (!document.querySelector('script[src="github.js"]')) {
  studio.hidden = false;
  load().then(restoreDraft).catch(showRequestError).finally(() => setBusy(false));
} else {
  document.body.replaceChildren(node('p','Не удалось загрузить модуль GitHub. Обновите страницу.'));
}
