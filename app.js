const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)];
const icons = {
  up: 'M12 21V3M5 10l7-7 7 7',
  ne: 'M5 19 19 5M6 5h13v13',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  down: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  bot: 'M4 7h16v13H4zM12 3v4M9 12v2m6-2v2M1 12v3m22-3v3M9 17h6',
  term: 'M3 5l7 7-7 7m10-1h8',
};
const inlineIcon = (key, s = 17) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
all('[data-icon]').forEach(
  (x) => (x.innerHTML = inlineIcon(x.dataset.icon, x.dataset.icon === 'bot' ? 20 : 17)),
);
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
$('#mesh').innerHTML = seq(
  39,
  (i) =>
    `<path d="M-50 ${155 + i * 6} C 130 ${-100 + i * 9},280 ${510 - i * 6},690 ${80 + i * 6}" stroke="currentColor" stroke-width=".58" fill="none"/>`,
);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
  $('.intro').onpointermove = (e) => {
    if (e.pointerType === 'mouse')
      $('#mesh').style.transform =
        'translate(' +
        (e.clientX / innerWidth - 0.5) * 18 +
        'px,' +
        (e.clientY / innerHeight - 0.25) * 14 +
        'px)';
  };
function art(j) {
  const forms = [
    () => seq(12, (i) => `<path d="M52 ${5 + 4 * i}l43 22-43 22-43-22z" opacity="${0.95 - i * 0.05}"/>`),
    () =>
      seq(
        28,
        (i) =>
          `<ellipse cx="50" cy="50" rx="39" ry="15" transform="rotate(${i * 6.43} 50 50)" opacity=".74"/>`,
      ),
    () =>
      seq(
        12,
        (i) =>
          `<path d="M${8 + i * 6.4} ${67 - i * 4.6}l13-7 5 2.5v${16 + i * 4.6}l-13 7-5-2.5zm0 0 5 2.5 13-7m-13 7v${16 + i * 4.6}" opacity="${0.36 + i * 0.05}"/>`,
      ),
    () =>
      seq(
        19,
        (i) =>
          `<ellipse cx="50" cy="50" rx="40" ry="14" transform="translate(0 ${i * 2 - 18}) rotate(-28 50 50)" opacity="${0.42 + i * 0.028}"/>`,
      ),
  ];
  return `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width=".85" aria-hidden="true">${forms[j]()}</svg>`;
}

const root = document.documentElement;
const englishEnabled = root.dataset.englishEnabled !== 'false';
const showExperience = root.dataset.showExperience !== 'false';
const animateProjects = root.dataset.animateProjects === 'true';
const preferences = document.querySelector('.preferences');
const themeButton = document.querySelector('.theme-button');
const languages = Array.from(document.querySelectorAll('[data-lang]'));
const translations = Array.from(document.querySelectorAll('[data-en]'), (node) => ({
  node, ru: node.textContent, en: node.dataset.en,
}));
const labels = Array.from(document.querySelectorAll('[data-en-label]'), (node) => ({
  node, ru: node.getAttribute('aria-label'), en: node.dataset.enLabel,
}));
const timeline = document.querySelector('.timeline');
const highlights = document.querySelector('.profile-highlights');
const portrait = document.querySelector('#profile-portrait');
const heroTitle = document.querySelector('#hero-title');
const portraitInitials = document.querySelector('.portrait-initials');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

portrait.addEventListener('load', () => { portrait.hidden = false; });
portrait.addEventListener('error', () => { portrait.hidden = true; });

let language = root.lang === 'en' ? 'en' : 'ru';
let profileData;
let screenshots = {};

const localText = (value) => typeof value === 'string' ? value : value?.[language] || value?.ru || value?.en || '';

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  return node;
}

function icon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const use = document.createElementNS(namespace, 'use');
  svg.setAttribute('class', 'ui-icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#icon-${name}`);
  svg.append(use);
  return svg;
}

const tabList = document.getElementById('portfolio-tabs');
const tabs = [...tabList.querySelectorAll('[role="tab"]')];
const experienceTab = document.getElementById('tab-experience');
const tabDivider = tabList.querySelector('.tab-divider');
const defaultTab = root.dataset.defaultTab === 'experience' ? 'experience' : 'projects';
const hashTab = location.hash.slice(1);
let activeTab = ['projects', 'experience'].includes(hashTab) ? hashTab : defaultTab;

function selectTab(panel) {
  activeTab = panel === 'experience' && !experienceTab.hidden && showExperience ? panel : 'projects';
  for (const tab of tabs) {
    const id = tab.getAttribute('aria-controls');
    const selected = id === activeTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(id).hidden = !selected;
  }
}

tabList.addEventListener('click', (event) => {
  const tab = event.target.closest('[role="tab"]');
  if (!tab) return;
  selectTab(tab.getAttribute('aria-controls'));
  history.replaceState(null, '', '#' + activeTab);
});

tabList.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const available = tabs.filter((tab) => !tab.hidden);
  const current = available.findIndex((tab) => tab.getAttribute('aria-controls') === activeTab);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : (current + 1) % available.length;
  event.preventDefault();
  available[next].focus();
  available[next].click();
});

window.addEventListener('hashchange', () => {
  const panel = location.hash.slice(1);
  if (!['projects', 'experience'].includes(panel)) return;
  selectTab(panel);
  requestAnimationFrame(() => tabList.scrollIntoView());
});

document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href="#experience"], a[href="#projects"]');
  if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  selectTab(anchor.hash.slice(1));
  history.replaceState(null, '', '#' + activeTab);
  tabList.scrollIntoView();
});

const aiAccess = document.querySelector('.ai-access');
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !aiAccess.open) return;
  aiAccess.open = false;
  aiAccess.querySelector('summary').focus();
});
document.addEventListener('click', (event) => {
  if (!aiAccess.contains(event.target)) aiAccess.open = false;
});

function savePreference(name, value) {
  try {
    localStorage.setItem(name, value);
  } catch {
    // The current page still works when storage is unavailable.
  }
}

function updateTheme() {
  const light = root.dataset.theme === 'light';
  const themeLabel = language === 'ru'
    ? (light ? 'Тёмная тема' : 'Светлая тема')
    : (light ? 'Switch to dark theme' : 'Switch to light theme');
  themeButton.setAttribute('aria-label', themeLabel);
  themeButton.title = themeLabel;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--base').trim();
  for (const carousel of carousels) carousel.refresh();
}

function setLanguage(next) {
  if (!englishEnabled) next = 'ru';
  language = next;
  root.lang = next;
  for (const {node, ...text} of translations) node.textContent = text[next];
  const name = heroTitle.textContent;
  document.title = name + (next === 'ru' ? ' — Портфолио' : ' — Portfolio');
  portrait.alt = name;
  portraitInitials.textContent = name.split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  for (const {node, ...text} of labels) node.setAttribute('aria-label', text[next]);
  for (const button of languages) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === next));
  }
  renderProfile();
  updateTheme();
  document.dispatchEvent(new Event('portfolio-language'));
}

themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  savePreference('grayhex-theme', root.dataset.theme);
  updateTheme();
});

for (const button of languages) {
  button.addEventListener('click', () => {
    setLanguage(button.dataset.lang);
    savePreference('grayhex-lang', language);
  });
}

const gallery = document.querySelector('.gallery');
const galleryTitle = document.querySelector('#gallery-title');
const galleryImage = document.querySelector('#gallery-image');
const galleryCaption = document.querySelector('#gallery-caption');
const gallerySteps = Array.from(gallery.querySelectorAll('[data-step]'));
const supportsDialog = typeof gallery.showModal === 'function';
let openCover;

function pictureLabel(index, length) {
  return language === 'ru' ? `Скриншот ${index + 1} из ${length}` : `Screenshot ${index + 1} of ${length}`;
}

function setImage(image, src, label) {
  if (image.getAttribute('src') !== src) image.setAttribute('src', src);
  image.hidden = false;
  image.alt = label;
}

function renderGallery({src, title, index, length, project}) {
  gallery.classList.toggle('full-page-gallery', project === '5gensaves');
  galleryTitle.textContent = title;
  const label = pictureLabel(index, length);
  setImage(galleryImage, src, label);
  galleryCaption.textContent = label;
  for (const button of gallerySteps) button.hidden = length < 2;
}

function keyboardSteps(event, step) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  step(event.key === 'ArrowLeft' ? -1 : 1);
}

const projectCards = [...document.querySelectorAll('.project-card[data-project]')];
const carousels = projectCards.map((card) => {
  const project = card.dataset.project;
  const cover = card.querySelector('.cover');
  const image = cover.querySelector('img');
  if (animateProjects) image.addEventListener('load', () => {
    if (!reducedMotion.matches) image.animate([{opacity: .55}, {opacity: 1}], {duration: 260, easing: 'ease-out'});
  });
  const count = cover.querySelector('.cover-count');
  const enlarge = cover.querySelector('.cover-enlarge');
  const buttons = Array.from(cover.querySelectorAll('[data-cover-step]'));
  const fallback = [image.getAttribute('src')].filter(Boolean);
  let index = 0;
  let frames = fallback;

  function refresh() {
    const lists = screenshots[project] ?? {};
    const otherTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    frames = [lists[root.dataset.theme], lists[otherTheme], fallback].find((list) => list?.length) ?? [];
    enlarge.hidden = !supportsDialog || !frames.length;
    cover.hidden = !frames.length;
    if (!frames.length) return;
    index = Math.min(index, frames.length - 1);
    const title = card.querySelector('h3').textContent;
    const src = frames[index];
    const label = pictureLabel(index, frames.length);
    setImage(image, src, label);
    count.textContent = `${index + 1} / ${frames.length}`;
    count.setAttribute('aria-label', label);
    count.hidden = frames.length < 2;
    for (const button of buttons) button.hidden = frames.length < 2;
    if (openCover === controller) renderGallery({src, title, index, length: frames.length, project});
  }

  function step(direction) {
    if (frames.length < 2) return;
    index = (index + direction + frames.length) % frames.length;
    refresh();
  }

  const controller = {refresh, step};
  for (const button of buttons) {
    button.addEventListener('click', () => step(Number(button.dataset.coverStep)));
  }
  cover.addEventListener('keydown', (event) => keyboardSteps(event, step));

  if (supportsDialog) {
    enlarge.addEventListener('click', () => {
      openCover = controller;
      refresh();
      gallery.showModal();
    });
  }
  return controller;
});

if (supportsDialog) {
  for (const button of gallerySteps) {
    button.addEventListener('click', () => openCover?.step(Number(button.dataset.step)));
  }
  gallery.addEventListener('keydown', (event) => keyboardSteps(event, (direction) => openCover?.step(direction)));
  gallery.addEventListener('close', () => { openCover = undefined; });
  gallery.addEventListener('click', (event) => {
    if (event.target !== gallery) return;
    const {left, right, top, bottom} = gallery.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      gallery.close();
    }
  });
}

function colorBadge({label, tone}) {
  const text = localText(label);
  const kind = /sql|redis|mongo|database/i.test(text) ? 'database'
    : /react|next|fastify|tauri|compose|grav|twig|vue/i.test(text) ? 'layers'
      : /docker|pages|arm|ghidra/i.test(text) ? 'box' : 'code';
  const badge = element('li', '');
  badge.append(icon(kind), document.createTextNode(text));
  if (tone) badge.dataset.tone = tone;
  return badge;
}

const workObserver = !reducedMotion.matches && 'IntersectionObserver' in window
  ? new IntersectionObserver((entries, observer) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('work-metric-visible');
      observer.unobserve(target);
    }
  }, {threshold: 0.4}) : null;

function workChart(points, kind, format) {
  const chart = element('div', '', 'work-chart');
  const maximum = Math.max(1, ...points.map(({value}) => value));
  const list = element('ul', '', 'work-chart-points');
  list.style.setProperty('--point-count', points.length);
  if (kind === 'line') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const line = document.createElementNS(svg.namespaceURI, 'polyline');
    svg.setAttribute('viewBox', `0 0 ${points.length * 32} 40`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    line.setAttribute('pathLength', '1');
    line.setAttribute('points', points.map(({value}, i) => `${i * 32 + 16},${36 - value / maximum * 32}`).join(' '));
    svg.append(line);
    chart.append(svg);
  }
  for (const point of points) {
    const item = document.createElement('li');
    if (kind === 'bars') {
      const bar = element('span', '', 'work-bar');
      bar.setAttribute('aria-hidden', 'true');
      bar.style.setProperty('--bar-height', `${point.value / maximum * 100}%`);
      item.append(bar);
    }
    item.append(element('strong', format.format(point.value)), element('span', localText(point.label), 'work-point-label'));
    list.append(item);
  }
  chart.append(list);
  return chart;
}

function workMetric(metric, format) {
  const item = element('li', '', 'work-metric');
  item.dataset.tone = metric.tone || '';
  item.dataset.kind = metric.kind;
  const heading = element('div', '', 'work-metric-heading');
  const copy = element('div', '', 'work-metric-copy');
  const value = metric.kind === 'ring' ? format.format(metric.percent) + '%' : localText(metric.value);
  if (value) copy.append(element('strong', value, 'work-metric-value'));
  copy.append(element('span', localText(metric.label), 'work-metric-label'));
  heading.append(copy);
  if (metric.icon || metric.kind === 'ring') {
    const graphic = element('span', '', metric.kind === 'ring' ? 'work-metric-ring' : 'work-metric-icon');
    if (metric.kind === 'ring') graphic.style.setProperty('--target-progress', `${metric.percent}%`);
    graphic.setAttribute('aria-hidden', 'true');
    if (metric.icon) graphic.append(icon(metric.icon));
    heading.append(graphic);
  }
  item.append(heading);
  if (['bars', 'line'].includes(metric.kind) && metric.points?.length) {
    item.append(workChart(metric.points, metric.kind, format));
  }
  workObserver?.observe(item);
  return item;
}

function renderExperience(experience) {
  const expanded = Array.from(timeline.children, (item) => item.querySelector('details')?.open);
  for (const item of timeline.querySelectorAll('.work-metric')) workObserver?.unobserve(item);
  const numberFormat = new Intl.NumberFormat(language);
  timeline.replaceChildren(...experience.map((job, index) => {
    const entry = element('li', '', 'timeline-entry');
    const company = element('div', '', 'timeline-company');
    const companyName = localText(job.company);
    const logo = element('span', '', 'company-logo');
    logo.setAttribute('aria-hidden', 'true');
    const monogram = element('span', job.monogram || companyName.slice(0, 2), 'company-monogram');
    logo.append(monogram);
    if (job.logo) {
      const image = element('img', '', 'company-logo-image');
      image.alt = '';
      image.addEventListener('load', () => { logo.dataset.loaded = 'true'; });
      image.src = job.logo;
      logo.append(image);
    }
    const period = element('span', '', 'company-period');
    period.append(icon('calendar'), document.createTextNode(localText(job.period)));
    const companyText = element('div', '', 'company-text');
    companyText.append(element('strong', companyName), period);
    company.append(logo, companyText);
    const sidebar = element('div', '', 'timeline-sidebar');
    sidebar.append(company);
    if (job.metrics?.length) {
      const metrics = element('ul', '', 'work-metrics');
      metrics.setAttribute('aria-label', language === 'en' ? 'Role in numbers' : 'Работа в цифрах');
      metrics.append(...job.metrics.map((metric) => workMetric(metric, numberFormat)));
      sidebar.append(metrics);
    }

    const description = element('div', '', 'timeline-content');
    const position = element('div', '', 'timeline-position');
    position.append(element('h3', localText(job.role)), element('p', localText(job.overview)));
    description.append(position);
    if (job.milestones?.length) {
      const details = document.createElement('details');
      details.open = expanded[index] ?? true;
      const summary = document.createElement('summary');
      const label = language === 'en' ? 'Key milestones' : 'Ключевые результаты';
      summary.append(icon('flag'), document.createTextNode(label), element('span', job.milestones.length, 'milestone-count'));
      const list = element('ul', '', 'milestone-list');
      for (const milestone of job.milestones) {
        const item = document.createElement('li');
        const graphic = element('span', '', 'milestone-icon');
        item.dataset.icon = milestone.icon || 'check';
        graphic.append(icon(item.dataset.icon));
        const body = document.createElement('div');
        if (milestone.title) body.append(element('strong', localText(milestone.title)));
        body.append(element('p', localText(milestone.description ?? milestone)));
        item.append(graphic, body);
        list.append(item);
      }
      details.append(summary, list);
      description.append(details);
    }
    entry.append(sidebar, description);
    return entry;
  }));
}

function renderProjects(projects) {
  for (const card of projectCards) {
    if (!Object.hasOwn(projects, card.dataset.project)) continue;
    const project = projects[card.dataset.project];
    const heading = card.querySelector('h3');
    if (project.links) {
      const projectLinks = renderLinks(project.links);
      const sources = projectLinks.filter((link) => new URL(link.href).hostname === 'github.com');
      const primary = projectLinks.find((link) => !sources.includes(link)) || projectLinks[0];
      if (primary) {
        const title = primary.cloneNode(false);
        title.className = 'project-title-link';
        const arrow = element('span', '', 'external-mark');
        arrow.setAttribute('aria-hidden', 'true');
        title.append(document.createTextNode(localText(project.name)), arrow);
        heading.replaceChildren(title);
      } else {
        heading.textContent = localText(project.name);
      }
      for (const link of sources) {
        link.removeAttribute('class');
        if (!/^GitHub\b/i.test(link.textContent)) link.prepend('GitHub · ');
      }
      card.querySelector('.project-source-links').replaceChildren(...sources);
    } else {
      (heading.querySelector('a') || heading).firstChild.textContent = localText(project.name);
    }
    if (project.category) card.querySelector('.category').textContent = localText(project.category);
    if (project.status) {
      const status = card.querySelector('.status');
      status.textContent = localText(project.status.label);
      status.hidden = !status.textContent.trim();
      status.className = 'status';
      if (['live', 'beta', 'paused'].includes(project.status.tone)) status.classList.add(project.status.tone);
    }
    card.querySelector('.summary').textContent = localText(project.summary) || localText(project.description);
    card.querySelector('.description').textContent = localText(project.description);
    card.querySelector('.development-title').hidden = !localText(project.development);
    const development = card.querySelector('.development');
    development.textContent = localText(project.development);
    development.hidden = !development.textContent;

    const stack = card.querySelector('.stack');
    if (!Array.isArray(project.technologies)) continue;
    const techLabels = project.technologies.map(colorBadge);
    const aiLabels = [...(project.models ?? []), ...(project.agents ?? [])].map((model) => {
      const badge = element('li', '', 'ai-tag');
      badge.append(icon('bot'), document.createTextNode(localText(model)));
      return badge;
    });
    stack.replaceChildren(...techLabels, ...aiLabels);
  }
}

function renderLinks(items) {
  const links = [];
  for (const item of items) {
    let url;
    try {
      url = new URL(item.url);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:') continue;
    const link = element('a', localText(item.label));
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const mark = element('span', '', 'external-mark');
    mark.setAttribute('aria-hidden', 'true');
    link.append(mark);
    links.push(link);
  }
  return links;
}

function renderProfile() {
  if (!profileData) return;
  const {intro, experience, projects} = profileData;
  document.querySelector('nav [data-experience-only]').hidden = !showExperience || !experience.length;
  if (intro.photo && portrait.getAttribute('src') !== intro.photo) {
    portrait.src = intro.photo;
  } else if (!intro.photo) {
    portrait.hidden = true;
    portrait.removeAttribute('src');
  }
  if (intro.experienceDescription) document.querySelector('#experience-description').textContent = localText(intro.experienceDescription);
  document.querySelector('#profile-role').textContent = localText(intro.role);
  document.querySelector('#profile-intro').textContent = localText(intro.description);
  for (const [tab, count] of [[tabs[0], projectCards.length], [experienceTab, experience.length]]) {
    tab.dataset.count = String(count).padStart(2, '0');
  }
  highlights.replaceChildren(...intro.highlights.map(({value, label, tone, motion, icon: illustration, target}, index) => {
    const item = element('a', '', 'stat');
    item.href = target === 'projects' ? '#projects' : '#experience';
    item.dataset.tone = tone || '';
    item.dataset.motion = motion || 'none';
    item.innerHTML = art(index % 4);
    if (illustration) {
      const image = element('img', '');
      image.alt = '';
      image.src = illustration;
      item.replaceChildren(image);
    }
    const text = localText(value);
    const number = element('strong', text.replace(/\+$/, ''));
    if (text.endsWith('+')) number.append(element('span', '+'));
    if (text.length > 7) number.className = 'long';
    item.append(number, element('small', localText(label)));
    return item;
  }));
  highlights.hidden = !intro.highlights.length;
  experienceTab.hidden = !showExperience || !experience.length;
  tabDivider.hidden = experienceTab.hidden;
  if (!experienceTab.hidden) renderExperience(experience);
  selectTab(activeTab);
  renderProjects(projects);
}

async function readJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load ${path}`);
  return response.json();
}

readJson('content/portfolio.json').then((data) => {
  profileData = data;
  renderProfile();
}).catch((error) => console.warn(error));

readJson('content/screenshots.json').then((data) => {
  screenshots = data;
  for (const carousel of carousels) carousel.refresh();
}).catch((error) => console.warn(error));

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (reducedMotion.matches) continue;
      if (target.classList.contains('contact-section')) {
        target.classList.add('contact-in-view');
        continue;
      }
      target.animate([
        {opacity: 0.55, translate: '0 15px'},
        {opacity: 1, translate: '0 0'},
      ], {duration: 440, easing: 'cubic-bezier(.2,.75,.25,1)'});
    }
  }, {threshold: 0.1});
  reveal.observe(document.querySelector('.contact-section'));
  if (animateProjects) for (const card of projectCards) reveal.observe(card);
}

experienceTab.hidden = !showExperience;
tabDivider.hidden = experienceTab.hidden;
selectTab(activeTab);
if (location.hash === '#experience' && showExperience) requestAnimationFrame(() => tabList.scrollIntoView());
setLanguage(language);
preferences.hidden = false;

const detail = document.querySelector('#detail');
if (supportsDialog) for (const card of projectCards) {
  const trigger = card.querySelector('.detailBtn');
  const content = card.querySelector('.case-content');
  content.hidden = true;
  trigger.hidden = false;
  trigger.addEventListener('click', () => {
    const header = element('div', '', 'casebar');
    const title = element('h2', card.querySelector('h3').textContent);
    title.id = 'caseTitle';
    const close = element('button', '×', 'close');
    close.setAttribute('aria-label', language === 'ru' ? 'Закрыть' : 'Close');
    close.onclick = () => detail.close();
    header.append(title, close);
    const body = content.cloneNode(true);
    body.className = 'caseBody';
    body.hidden = false;
    const links = body.querySelector('.links');
    const project = profileData?.projects[card.dataset.project];
    if (project?.architecture?.length) {
      const diagram = element('div', '', 'diagram');
      project.architecture.forEach((text, index) => {
        if (index) diagram.append(element('div', '', 'wire'));
        const block = element('div', '', 'node');
        block.append(icon(['code', 'layers', 'database'][index]), document.createTextNode(text));
        diagram.append(block);
      });
      links.before(diagram);
    }
    links.before(card.querySelector('.stack').cloneNode(true));
    if (project?.links) {
      const items = renderLinks(project.links);
      for (const link of items) {
        if (new URL(link.href).hostname === 'github.com' && !/^GitHub\b/i.test(link.textContent)) {
          link.prepend('GitHub · ');
        }
      }
      links.replaceChildren(...items);
    }
    const enlarge = card.querySelector('.cover-enlarge');
    if (!enlarge.hidden) {
      const screenshots = element('button', language === 'ru' ? 'Скриншоты' : 'Screenshots', 'secondary');
      screenshots.append(icon('expand'));
      screenshots.onclick = () => enlarge.click();
      links.prepend(screenshots);
    }
    detail.replaceChildren(header, body);
    detail.showModal();
    detail.scrollTop = 0;
  });
}
detail.addEventListener('click', e => {
  if (e.target === detail && !detail.matches(':hover')) detail.close();
});
