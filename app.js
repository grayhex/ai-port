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
  galleryImage.src = screenshot.src;
  caption.textContent = description;
  for (const [number, button] of Array.from(pages.children).entries()) {
    button.setAttribute('aria-pressed', String(number === current));
  }
}

function openGallery(id) {
  const template = document.getElementById(`${id}-gallery`);
  shots = Array.from(template.content.querySelectorAll('img'));
  if (!shots.length) return;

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

setLanguage(language);
preferences.hidden = false;
filters.hidden = false;
