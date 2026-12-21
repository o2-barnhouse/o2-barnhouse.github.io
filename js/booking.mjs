// Форма брони: собирает ссылку WhatsApp из дат и числа гостей.
import { buildBookingMessage, buildWhatsAppUrl, validateStay, normalizeGuests } from './booking-core.mjs';

const form = document.getElementById('booking-form');
const checkIn = document.getElementById('check-in');
const checkOut = document.getElementById('check-out');
const guests = document.getElementById('guests');
const link = document.getElementById('wa-link');
const error = document.getElementById('booking-error');

const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => isoOf(new Date());
const nextDay = iso => {
  const [y, m, d] = iso.split('-').map(Number);
  return isoOf(new Date(y, m - 1, d + 1));
};

const MESSAGES = {
  'in-past': [checkIn, 'Дата заезда уже прошла. Выберите другую.'],
  'out-past': [checkOut, 'Дата выезда уже прошла. Выберите другую.'],
  order: [checkOut, 'Выезд должен быть позже заезда.'],
};

function findError(ci, co, now) {
  if (ci && ci < now) return 'in-past';
  if (co && co < now) return 'out-past';
  if (ci && co) {
    const result = validateStay({ checkIn: ci, checkOut: co, today: now });
    if (!result.ok) return result.error === 'past' ? 'in-past' : 'order';
  }
  return null;
}

function update() {
  const now = today();
  const ci = checkIn.value;
  const co = checkOut.value;
  const n = normalizeGuests(guests.value);

  checkIn.min = now;
  checkOut.min = ci && ci >= now ? nextDay(ci) : nextDay(now);

  const code = findError(ci, co, now);
  for (const input of [checkIn, checkOut]) input.removeAttribute('aria-invalid');
  if (code) {
    const [field, text] = MESSAGES[code];
    field.setAttribute('aria-invalid', 'true');
    error.textContent = text;
    error.hidden = false;
    link.href = buildWhatsAppUrl(buildBookingMessage({ guests: n }));
    return;
  }
  error.hidden = true;
  error.textContent = '';
  link.href = buildWhatsAppUrl(buildBookingMessage({ checkIn: ci, checkOut: co, guests: n, today: now }));
}

if (form) {
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', event => event.preventDefault());
  for (const button of form.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      const current = normalizeGuests(guests.value) ?? 0;
      const next = Math.min(20, Math.max(1, current + Number(button.dataset.step)));
      guests.value = String(next);
      update();
    });
  }
  update();
}

// Прилипающая кнопка: только между первым экраном и формой.
const sticky = document.querySelector('.sticky-cta');
const watched = ['.hero', '#booking', '.footer'].map(s => document.querySelector(s)).filter(Boolean);
if (sticky && watched.length && 'IntersectionObserver' in window) {
  const visible = new Set();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
    sticky.hidden = visible.size > 0;
  });
  watched.forEach(el => io.observe(el));
}
