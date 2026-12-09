const root = document.documentElement;
const preferences = document.querySelector('.preferences');
const themeButton = document.querySelector('.theme-button');
const languages = Array.from(document.querySelectorAll('[data-lang]'));
const translations = Array.from(document.querySelectorAll('[data-en]'), (node) => ({
  node, ru: node.textContent, en: node.dataset.en,
}));
const labels = Array.from(document.querySelectorAll('[data-en-label]'), (node) => ({
  node, ru: node.getAttribute('aria-label'), en: node.dataset.enLabel,
}));
const filters = document.querySelector('.filters');
const filterButtons = Array.from(filters.querySelectorAll('button'));
const cards = Array.from(document.querySelectorAll('.project-card'));
const filterResult = document.querySelector('#filter-result');

let language = root.lang === 'en' ? 'en' : 'ru';
let activeFilter = 'all';
let profileData;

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
  document.querySelector('meta[name="theme-color"]').content = light ? '#f7f7fd' : '#0a0b12';
}

function setFilter(filter, announce = true) {
  activeFilter = filter;
  let count = 0;
  for (const card of cards) {
    card.hidden = filter !== 'all' && card.dataset.status !== filter;
    if (!card.hidden) count++;
  }
  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
  if (announce) {
    filterResult.textContent = language === 'ru' ? `Показано проектов — ${count}` : `${count} projects shown`;
  }
}

function setLanguage(next) {
  language = next;
  root.lang = next;
  document.title = next === 'ru' ? 'Sergey Cheptov — Портфолио' : 'Sergey Cheptov — Portfolio';
  for (const translation of translations) translation.node.textContent = translation[next];
  for (const label of labels) label.node.setAttribute('aria-label', label[next]);
  for (const button of languages) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === next));
  }
  setFilter(activeFilter, Boolean(filterResult.textContent));
  updateTheme();
  renderProfile();
  for (const cover of carousels) cover.refresh();
  updateCoverMotion();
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
for (const button of filterButtons) {
  button.addEventListener('click', () => setFilter(button.dataset.filter));
}

const gallery = document.querySelector('.gallery');
const galleryTitle = document.querySelector('#gallery-title');
const galleryImage = document.querySelector('#gallery-image');
const caption = document.querySelector('#gallery-caption');
const pages = document.querySelector('#gallery-pages');
const steps = Array.from(gallery.querySelectorAll('[data-step]'));

let shots = [];
let current = 0;

function showShot(index) {
  current = (index + shots.length) % shots.length;
  const screenshot = shots[current];
  const description = language === 'en' ? screenshot.dataset.enLabel : screenshot.alt;
  galleryImage.alt = description;
  galleryImage.setAttribute('src', screenshot.getAttribute('src'));
  caption.textContent = description;
  for (const [number, button] of Array.from(pages.children).entries()) {
    button.setAttribute('aria-pressed', String(number === current));
  }
}

function openGallery(id) {
  const template = document.getElementById(`${id}-gallery`);
  shots = Array.from(template.content.querySelectorAll('img'));
  if (!shots.length) return;

  gallery.classList.toggle('full-page-gallery', id === '5gensaves');
  galleryTitle.textContent = document.getElementById(`${id}-title`).textContent;
  pages.replaceChildren(...shots.map((shot, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-button';
    button.textContent = String(index + 1);
    button.setAttribute('aria-label', language === 'en' ? shot.dataset.enLabel : shot.alt);
    button.addEventListener('click', () => showShot(index));
    return button;
  }));
  for (const step of steps) step.hidden = shots.length < 2;
  pages.hidden = shots.length < 2;
  showShot(0);
  gallery.showModal();
}

if (typeof gallery.showModal === 'function') {
  for (const trigger of document.querySelectorAll('[data-gallery]')) {
    trigger.hidden = false;
    trigger.addEventListener('click', () => openGallery(trigger.dataset.gallery));
  }
  for (const button of steps) {
    button.addEventListener('click', () => showShot(current + Number(button.dataset.step)));
  }
  gallery.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showShot(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  gallery.addEventListener('click', (event) => {
    if (event.target === gallery) {
      const { left, right, top, bottom } = gallery.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        gallery.close();
      }
    }
  });
}

const carousels = Array.from(document.querySelectorAll('[data-carousel]'), (cover) => {
  const template = document.getElementById(`${cover.dataset.carousel}-gallery`);
  const frames = Array.from(template.content.querySelectorAll('img'));
  const image = cover.querySelector('img');
  const count = cover.querySelector('output');
  let index = 0;

  function refresh() {
    const frame = frames[index];
    const caption = language === 'en' ? frame.dataset.enLabel : frame.alt;
    image.alt = caption;
    image.setAttribute('src', frame.getAttribute('src'));
    count.textContent = `${index + 1} / ${frames.length}`;
    count.setAttribute('aria-label', `${caption} (${count.textContent})`);
  }

  function step(direction) {
    index = (index + direction + frames.length) % frames.length;
    refresh();
  }

  for (const button of cover.querySelectorAll('[data-cover-step]')) {
    button.hidden = false;
    button.addEventListener('click', () => step(Number(button.dataset.coverStep)));
  }
  cover.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  count.hidden = false;
  return {refresh};
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coverMotion = document.querySelector('.cover-motion');
const scrollingCover = coverMotion.closest('.cover');
let coverPaused = reducedMotion.matches;

function updateCoverMotion() {
  const label = language === 'en'
    ? (coverPaused ? 'Start preview scroll' : 'Pause preview scroll')
    : (coverPaused ? 'Запустить прокрутку превью' : 'Приостановить прокрутку превью');
  coverMotion.setAttribute('aria-label', label);
  coverMotion.title = label;
  scrollingCover.classList.toggle('cover-paused', coverPaused);
}

coverMotion.addEventListener('click', () => {
  coverPaused = !coverPaused;
  updateCoverMotion();
});
reducedMotion.addEventListener('change', (event) => {
  coverPaused = event.matches;
  updateCoverMotion();
});
scrollingCover.classList.add('cover-motion-ready');
coverMotion.hidden = false;

const localText = (value) => typeof value === 'string' ? value : value?.[language] || value?.ru || value?.en || '';

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  return node;
}

const timeline = document.querySelector('.timeline');
const highlights = document.querySelector('.profile-highlights');
const contacts = document.querySelector('.contact-links');
const modelList = document.querySelector('.project-models');

function colorBadge({label, tone}) {
  const badge = element('li', localText(label));
  if (tone) badge.dataset.tone = tone;
  return badge;
}

function renderProfile() {
  if (!profileData) return;
  const { intro, experience, projects, projectModels = [], contacts: contactData } = profileData;
  document.querySelector('#profile-role').textContent = localText(intro.role);
  document.querySelector('#profile-intro').textContent = localText(intro.description);
  highlights.replaceChildren(...intro.highlights.map(({value, label}) => {
    const item = document.createElement('div');
    item.append(element('strong', localText(value)), element('span', localText(label)));
    return item;
  }));
  highlights.hidden = !intro.highlights.length;

  const expanded = Array.from(timeline.children, (item) => item.querySelector('details')?.open);
  timeline.replaceChildren(...experience.map((job, index) => {
    const entry = element('li', '', 'timeline-entry');
    const company = element('div', '', 'timeline-company');
    company.append(element('strong', localText(job.company)), element('span', localText(job.period)));
    const description = element('div', '', 'timeline-content');
    description.append(element('h3', localText(job.role)), element('p', localText(job.overview)));
    if (job.milestones?.length) {
      const details = document.createElement('details');
      details.open = expanded[index] ?? index === 0;
      const list = document.createElement('ul');
      list.replaceChildren(...job.milestones.map((milestone) => element('li', localText(milestone))));
      details.append(element('summary', language === 'en' ? 'Key milestones' : 'Ключевые результаты'), list);
      description.append(details);
    }
    entry.append(company, description);
    return entry;
  }));
  document.getElementById('experience').hidden = !experience.length;

  modelList.querySelector('ul').replaceChildren(...projectModels.map(colorBadge));
  modelList.hidden = !projectModels.length;

  for (const [id, project] of Object.entries(projects)) {
    const heading = document.getElementById(`${id}-title`);
    const summary = heading?.nextElementSibling;
    if (!summary?.matches('.summary')) continue;
    heading.textContent = localText(project.name);
    summary.textContent = localText(project.description);

    const stack = summary.nextElementSibling;
    if (!stack?.matches('.stack') || !Array.isArray(project.technologies)) continue;
    const techLabels = project.technologies.map(colorBadge);
    const aiLabels = [...(project.models ?? []), ...(project.agents ?? [])].map((model) => {
      const badge = element('li', '', 'ai-tag');
      badge.append(element('span', 'AI'), document.createTextNode(localText(model)));
      return badge;
    });
    stack.replaceChildren(...techLabels, ...aiLabels);
  }

  const contactIntro = document.querySelector('#contact-intro');
  contactIntro.textContent = localText(contactData.description);
  // A contact link can open a public profile or the visitor's email client.
  const links = [];
  for (const contact of contactData.links) {
    let url;
    try {
      url = new URL(contact.url);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'mailto:') continue;
    const link = element('a', localText(contact.label), 'button project-link');
    link.href = url.href;
    if (url.protocol === 'https:') {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const mark = element('span', '', 'external-mark');
      mark.setAttribute('aria-hidden', 'true');
      link.append(mark);
    }
    links.push(link);
  }
  contacts.replaceChildren(...links);
}

fetch('content/portfolio.json')
  .then((response) => {
    if (!response.ok) throw new Error('Portfolio content is unavailable');
    return response.json();
  })
  .then((data) => {
    profileData = data;
    renderProfile();
  })
  .catch((error) => console.warn(error));

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (reducedMotion.matches) continue;
      target.animate([
        {opacity: 0.5, transform: 'translateY(10px)'},
        {opacity: 1, transform: 'translateY(0)'},
      ], {duration: 360, easing: 'ease-out'});
    }
  }, {threshold: 0.1});
  for (const item of document.querySelectorAll('.project-card, .contact-section')) reveal.observe(item);
}

setLanguage(language);
preferences.hidden = false;
filters.hidden = false;
