import { initPathStudio } from './path-studio.js';
import { initCyberBackground } from './cyber-background.js';

const root = document.documentElement;
const safeSet = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lang = () => root.lang === 'zh' ? 'zh' : 'en';
const tr = (en, zh) => lang() === 'zh' ? zh : en;
const { render } = initPathStudio({root,reducedMotion});
const cyberScene = initCyberBackground({canvas:document.querySelector('#scene-background'),root,reducedMotion});
// Language and optional neon theme are local preferences.
const themeButton = document.querySelector('#theme-switch');
function syncPreferences() {
  const winter = root.dataset.theme === 'winter';
  themeButton.setAttribute('aria-pressed', String(winter));
  themeButton.title = winter ? tr('Switch to the daily scene','切换日常主题') : tr('Switch to the neon scene','切换霓虹主题');
  document.querySelector('#theme-icon').textContent = winter ? '☀' : '✦';
  document.querySelector('#theme-label').textContent = winter ? tr('daily','日常') : tr('neon','霓虹');
  document.querySelector('meta[name="theme-color"]').content = winter ? '#0e1d35' : '#f8fafb';
  document.querySelectorAll('[data-language]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === lang())));
  render();
}
document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => { root.lang = button.dataset.language; safeSet('xb-language', root.lang); syncPreferences(); }));
themeButton.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'winter' ? 'daily' : 'winter'; safeSet('xb-theme', root.dataset.theme); syncPreferences(); cyberScene.redraw(); });
syncPreferences();

// Scroll-driven navigation, without hiding the actual page content.
const navLinks = [...document.querySelectorAll('.section-nav a')];
const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
let scrolling = false;
function updateNavigation() {
  scrolling = false;
  const y = document.querySelector('.home-header').getBoundingClientRect().height + 90;
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
  const active = atBottom ? sections.at(-1) : sections.filter(section => section.getBoundingClientRect().top <= y).at(-1) || sections[0];
  navLinks.forEach(link => { const isActive = link.hash === `#${active.id}`; link.classList.toggle('active', isActive); if(isActive)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current'); });
}
window.addEventListener('scroll', () => { if (!scrolling) {scrolling=true; requestAnimationFrame(updateNavigation);} }, {passive:true});
updateNavigation();

// Public GitHub stars, lazily requested. No token, no fabricated values.
async function loadStars(card) {
  try {
    const response = await fetch(`https://api.github.com/repos/${card.dataset.repo}`, {headers:{Accept:'application/vnd.github+json'}});
    if(!response.ok) return;
    const result=await response.json();
    if (!Number.isFinite(result.stargazers_count)) return;
    const label = card.querySelector('[data-stars]');
    label.textContent = `★ ${new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(result.stargazers_count)}`;
    label.title = `${result.stargazers_count.toLocaleString()} GitHub stars`;
  } catch { /* Keep the GitHub link when the API is blocked or rate-limited. */ }
}
const repos = [...document.querySelectorAll('[data-repo]')];
if ('IntersectionObserver' in window) {
  const repoObserver = new IntersectionObserver(entries => { entries.forEach(entry => { if(entry.isIntersecting){repoObserver.unobserve(entry.target);loadStars(entry.target);} }); }, {rootMargin:'150px'});
  repos.forEach(card => repoObserver.observe(card));
}
