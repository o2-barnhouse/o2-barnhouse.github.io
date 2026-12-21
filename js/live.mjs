// Живые время и погода в Тегенекли: строка на первом экране и короткая плашка в шапке при прокрутке. Время считается в браузере (по Москве), погода — от MET Norway.
// Не ответил сервис — показываем только время; без JS этих элементов нет.
// Прогноз хранится в памяти браузера до времени из заголовка Expires, как требуют правила сервиса.
import { WEATHER_URL, formatClock, trimForecast, pickNow, cacheUntil } from './weather-core.mjs';
import { iconSvg } from './weather-icons.mjs';

const KEY = 'o2-weather';
const heroLine = document.querySelector('.hero-live');
const heroWeather = heroLine?.querySelector('.hero-weather');
const chip = document.querySelector('.sitebar-live');
const chipTemp = chip?.querySelector('.sitebar-temp');

let series = null;   // прогноз по часам, держим в памяти и перебираем вместе с часами
let until = 0;       // когда спросить сервис снова
let loading = false;
let shown = '';      // что сейчас нарисовано: иконку не пересоздаём зря, иначе её анимация дёргается

function readCache(now) {
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    if (c && c.until > now && Array.isArray(c.series)) return c;
  } catch { /* нет памяти или испорчена — просто спросим сервис */ }
  return null;
}

async function refresh() {
  if (loading) return;
  loading = true;
  try {
    const cached = readCache(Date.now());
    if (cached) { series = cached.series; until = cached.until; return; }
    // Не ответил сервис — следующая попытка через полчаса, а не на каждом тике.
    until = Date.now() + 30 * 60e3;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const r = await fetch(WEATHER_URL, { signal: ctrl.signal });
      if (!r.ok) return;
      const fresh = trimForecast(await r.json());
      if (!fresh) return;
      series = fresh;
      until = cacheUntil(r.headers.get('expires'), Date.now());
      try { localStorage.setItem(KEY, JSON.stringify({ until, series })); } catch { /* приватный режим */ }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    /* сеть отвалилась — остаётся прошлый прогноз, если он ещё не устарел */
  } finally {
    loading = false;
  }
}

function renderWeather() {
  const w = pickNow(series, new Date());
  const key = w ? `${w.kind}|${w.temp}|${w.sky}` : '';
  if (key === shown) return;
  shown = key;
  const sky = w?.sky ? `, ${w.sky}` : '';
  if (heroWeather) heroWeather.innerHTML = w ? ` · ${iconSvg(w.kind)}${w.temp}${sky}` : '';
  if (chipTemp) chipTemp.innerHTML = w ? `${iconSvg(w.kind)}${w.temp} · ` : '';
}

// Часы: «23:30» с мягко мигающим двоеточием. Каркас строится один раз, чтобы мигание не сбивалось.
const clocks = [...document.querySelectorAll('[data-clock]')].map((el) => {
  el.innerHTML = '<span class="hh"></span><span class="colon">:</span><span class="mm"></span>';
  return { hh: el.querySelector('.hh'), mm: el.querySelector('.mm') };
});

// Каждый тик: часы, погода на текущий час, а когда срок прогноза вышел — новый запрос.
function tick() {
  const [h, m] = formatClock(new Date()).split(':');
  for (const c of clocks) { c.hh.textContent = h; c.mm.textContent = m; }
  if (Date.now() >= until) refresh().then(renderWeather);
  else renderWeather();
}

if (heroLine) heroLine.hidden = false;
if (chip) chip.hidden = false;
tick();
setInterval(tick, 20000);
// Ноутбук открыли утром или вернулись во вкладку — сразу свежие время и погода.
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
