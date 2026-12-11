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
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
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
    card.querySelector('.summary').textContent = localText(project.description);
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
  if (intro.photo && portrait.getAttribute('src') !== intro.photo) {
    portrait.src = intro.photo;
  } else if (!intro.photo) {
    portrait.hidden = true;
    portrait.removeAttribute('src');
  }
  if (intro.experienceDescription) document.querySelector('#experience-description').textContent = localText(intro.experienceDescription);
  document.querySelector('#profile-role').textContent = localText(intro.role);
  document.querySelector('#profile-intro').textContent = localText(intro.description);
  const defaultIcons = ['target', 'layers', 'check', 'code', 'box', 'bot'];
  highlights.replaceChildren(...intro.highlights.map(({value, label, tone, motion, icon: illustration}, index) => {
    const item = element('div', '', 'highlight-card');
    if (tone) item.dataset.tone = tone;
    if (motion) item.dataset.motion = motion;
    const graphic = element('span', '', 'highlight-icon');
    graphic.setAttribute('aria-hidden', 'true');
    graphic.append(icon(defaultIcons[index % defaultIcons.length]));
    if (illustration) {
      const image = document.createElement('img');
      image.alt = '';
      image.hidden = true;
      image.addEventListener('load', () => { image.hidden = false; });
      image.src = illustration;
      graphic.append(image);
    }
    const copy = element('div', '', 'highlight-copy');
    copy.append(element('strong', localText(value)), element('span', localText(label)));
    item.append(graphic, copy);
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
