// Движение страницы: плавная прокрутка, параллакс, сцена «заглянуть в дом»,
// горизонтальная галерея, проявление блоков и «прочитанный» отзыв.
import Lenis from './vendor/lenis.mjs';
import { nextViewport } from './viewport.mjs';

document.documentElement.classList.add('js');

// первый экран стартует, когда фото готово к показу; запасной таймер — в <head>
const heroImg = document.querySelector('.hero-media img');
const heroCopy = document.querySelector('.hero-copy');
const startHero = () => document.documentElement.classList.remove('hero-wait');
if (heroImg) heroImg.decode().then(startHero, startHero); else startHero();

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Телефоны и планшеты: прокрутку ведёт сама система, скрипт догоняет её с опозданием на кадр.
// Поэтому на них ничего не сдвигаем вслед за прокруткой: фото едут вместе со страницей, лента листается пальцем.
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (a, b, t) => clamp((t - a) / (b - a));
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Плавная прокрутка — только колёсиком на компьютере. На телефоне Lenis касания не сглаживает,
// зато вешает на страницу обработчики касаний без passive: айфон ждёт их перед каждым движением пальца.
const lenis = reduce || touch ? null : new Lenis({ lerp: 0.085, anchors: true });

// После обновления страницы — в начало (прежнее место и #якорь из адреса сброшены в <head>)
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  window.scrollTo(0, 0);
  lenis?.scrollTo(0, { immediate: true, force: true });
}

// Ссылки внутри страницы не пишут #якорь в адрес: иначе после обновления браузер прыгает к этому блоку.
// Прокрутку делает Lenis (или браузер без анимации), фокус переходит к цели, как при обычном переходе.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target.closest('a[href^="#"]');
  const target = link && document.getElementById(link.getAttribute('href').slice(1));
  if (!target) return;
  e.preventDefault();
  if (!lenis) target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

// Проявление блоков при появлении на экране.
const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }) : null;
document.querySelectorAll('[data-reveal]').forEach(el => revealIO ? revealIO.observe(el) : el.classList.add('is-in'));

// Минуты до подъёмников досчитываются от нуля, когда цифра появляется на экране.
// Настоящее число всё время лежит в скрытом тексте для экранного диктора.
const counters = reduce || !revealIO ? [] : [...document.querySelectorAll('.distances[data-fact="drive-times"] .num')];
if (counters.length) {
  const countIO = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { countUp(e.target); countIO.unobserve(e.target); }
  }, { threshold: 0.5 });
  for (const el of counters) {
    const to = el.textContent.trim();
    el.dataset.to = to;
    el.innerHTML = `<span class="num-anim" aria-hidden="true">0</span><span class="visually-hidden">${to}</span>`;
    countIO.observe(el);
  }
}
function countUp(el) {
  const out = el.querySelector('.num-anim');
  const to = Number(el.dataset.to);
  const t0 = performance.now();
  const step = (now) => {
    const k = clamp((now - t0) / 1500);
    const v = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
    if (out.textContent !== v) out.textContent = v;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const hero = document.querySelector('.hero');
const peek = document.querySelector('.peek');
const gallery = document.querySelector('.hgallery');
const track = gallery?.querySelector('.hgallery-track');
const parallax = [...document.querySelectorAll('[data-parallax]')];
const slideImgs = gallery ? [...gallery.querySelectorAll('.slide img')] : [];
const profile = document.querySelector('.profile');
const profilePlot = profile?.querySelector('.profile-plot');
const profilePoints = profile ? [...profile.querySelectorAll('.profile-points li')]
  .map(li => ({ li, x: parseFloat(li.style.getPropertyValue('--x')) / 100 })) : [];

// Отзыв «проявляется» по словам по мере прокрутки.
const scrub = document.querySelector('[data-scrub]');
let words = [];
if (scrub && !reduce) {
  const parts = scrub.textContent.split(' ');
  scrub.textContent = '';
  parts.forEach((word, i) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = word;
    scrub.append(s);
    if (i < parts.length - 1) scrub.append(' ');
  });
  words = [...scrub.querySelectorAll('.w')];
}

let geo = {};
let view = null;
function measure() {
  view = nextViewport(view, { w: innerWidth, h: innerHeight }, touch);
  const vw = view.w, vh = view.h;
  const w = vw <= 760 ? 0.64 * vw : Math.min(0.44 * Math.min(vw, vh), 544);
  const h = w * 1.22;
  geo.peekW = w;
  geo.peekCover = Math.max(vw / w, vh / h, (vh / 2 + 0.42 * h * vw / w) / (0.5 * h)) * 1.04;
  if (gallery && track && !reduce && !touch) {
    // правый отступ дорожки не входит в scrollWidth — добавляем, чтобы последнее фото не упиралось в край
    geo.trackShift = Math.max(0, track.scrollWidth + parseFloat(getComputedStyle(track).paddingInlineEnd) - vw);
    gallery.style.setProperty('--hg-height', `${geo.trackShift + vh}px`);
  }
}
measure();
addEventListener('resize', measure);
addEventListener('load', measure);

// На телефоне прокрутку пальцем никто не сглаживает: резкий свайп пролетает сцену за несколько кадров,
// и всё, что привязано к прокрутке, скачет. Там сцены не прыгают за пальцем, а плавно догоняют его
// (постоянная времени ~120 мс). Сцены закреплены на экране, поэтому отставание глазу не видно.
// На компьютере прокрутку уже сглаживает Lenis — там значение берётся как есть.
const glide = new Map();
let lastTime = 0;
let dt = 16;
function smooth(key, target) {
  if (!touch) return target;
  const prev = glide.get(key);
  let v = prev === undefined ? target : prev + (target - prev) * (1 - Math.exp(-dt / 120));
  if (Math.abs(target - v) < 0.0005) v = target;
  glide.set(key, v);
  return v;
}

function frame(time) {
  lenis?.raf(time);
  // пропущенный кадр не превращается в рывок: шаг догоняния не больше двух обычных кадров
  dt = Math.min(34, Math.max(0, time - (lastTime || time)));
  lastTime = time;
  const vh = view.h;

  // Фото первого экрана уходит медленнее страницы (только компьютер). Переменная ставится на само фото:
  // на блоке первого экрана она пересчитывала бы стили всех его потомков на каждом кадре.
  if (heroImg && !reduce && !touch) {
    const p = clamp(scrollY / vh);
    heroImg.style.setProperty('--hero-shift', `${(p * vh * 0.3).toFixed(1)}px`);
  }
  // Заголовок растворяется, пока страницу листают вниз (на телефоне — плавно догоняя палец).
  if (heroCopy && !reduce) {
    const p = smooth('hero', clamp(scrollY / vh));
    heroCopy.style.setProperty('--hero-copy', Math.max(0, 1 - p * 1.6).toFixed(3));
  }

  // С «уменьшить движение» сцена остаётся на итоговом кадре из CSS.
  if (peek && !reduce) {
    const r = peek.getBoundingClientRect();
    const p = smooth('peek', clamp(-r.top / Math.max(1, r.height - vh)));
    const grow = easeInOut(span(0.04, 0.72, p));
    peek.style.setProperty('--w', `${geo.peekW.toFixed(1)}px`);
    peek.style.setProperty('--s', (1 + (geo.peekCover - 1) * grow).toFixed(4));
    peek.style.setProperty('--zoom', (1.32 - 0.32 * grow).toFixed(4));
    peek.style.setProperty('--pan', (1 - grow).toFixed(4));
    peek.style.setProperty('--frame', (1 - span(0.1, 0.32, p)).toFixed(3));
    peek.style.setProperty('--intro', (1 - span(0.06, 0.24, p)).toFixed(3));
  }

  if (gallery && track && geo.trackShift) {
    const r = gallery.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    gallery.style.setProperty('--hg-x', `${(-p * geo.trackShift).toFixed(1)}px`);
    // лёгкий параллакс внутри рамки: фото чуть отстаёт от своей рамки
    for (const img of slideImgs) {
      const s = img.parentElement.getBoundingClientRect();
      if (s.right < 0 || s.left > innerWidth) continue;
      img.style.setProperty('--px', `${(((s.left + s.width / 2) - innerWidth / 2) / innerWidth * -4).toFixed(2)}%`);
    }
  }

  if (!touch) for (const img of parallax) {
    const r = img.parentElement.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) continue;
    const offset = (r.top + r.height / 2 - vh / 2) * Number(img.dataset.parallax);
    img.style.translate = `0 ${(-offset).toFixed(1)}px`;
  }

  // Профиль высот рисуется слева направо, пока блок поднимается по экрану; точки загораются, когда до них дошла линия.
  if (profilePlot && !reduce) {
    const r = profilePlot.getBoundingClientRect();
    const draw = smooth('profile', clamp((vh * 0.92 - r.top) / (vh * 0.55)));
    profile.style.setProperty('--draw', draw.toFixed(4));
    for (const pt of profilePoints) pt.li.classList.toggle('is-on', draw >= pt.x - 0.01);
  }

  if (words.length) {
    const r = scrub.getBoundingClientRect();
    const p = smooth('words', clamp((vh * 0.85 - r.top) / (r.height + vh * 0.05)));
    const lit = p * (words.length + 2);
    words.forEach((w, i) => w.style.setProperty('--o', clamp(lit - i, 0.18, 1).toFixed(2)));
  }

  if (!reduce) requestAnimationFrame(frame);
}
if (reduce) frame(0); else requestAnimationFrame(frame);
