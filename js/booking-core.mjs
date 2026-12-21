// Чистая логика брони: без DOM и без Date, чтобы часовой пояс не сдвигал даты.

export const WA_PHONE = '79187200003';

const GREETING = 'Здравствуйте! Хотим забронировать домик';

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** '2027-01-03' → { y: 2027, m: 1, d: 3 }; всё остальное → null. */
export function parseIsoDate(iso) {
  const match = typeof iso === 'string' ? ISO_DATE.exec(iso) : null;
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
}

/** «с 3 по 6 января», «с 30 декабря по 2 января»; с годом: «с 30 декабря 2027 по 2 января 2028». */
export function formatStayRange(checkIn, checkOut, { withYear = false } = {}) {
  const a = parseIsoDate(checkIn);
  const b = parseIsoDate(checkOut);
  if (!a || !b) return '';
  const monthA = MONTHS_GENITIVE[a.m - 1];
  const monthB = MONTHS_GENITIVE[b.m - 1];
  if (withYear && a.y !== b.y) return `с ${a.d} ${monthA} ${a.y} по ${b.d} ${monthB} ${b.y}`;
  const tail = withYear ? ` ${b.y}` : '';
  if (a.y === b.y && a.m === b.m) return `с ${a.d} по ${b.d} ${monthB}${tail}`;
  return `с ${a.d} ${monthA} по ${b.d} ${monthB}${tail}`;
}

/** Номер дня по календарю, без Date и часовых поясов (алгоритм Хиннанта). */
function dayNumber({ y, m, d }) {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe;
}

/** Число ночей между датами ISO; null, если дата не разобрана. */
export function countNights(checkIn, checkOut) {
  const a = parseIsoDate(checkIn);
  const b = parseIsoDate(checkOut);
  if (!a || !b) return null;
  return dayNumber(b) - dayNumber(a);
}

// Год пишем, если заезд дальше полугода или срок подозрительно длинный:
// так бронь на следующий Новый год не спутать с ближайшим, а опечатку в годе видно сразу.
const YEAR_AHEAD_DAYS = 183;
const LONG_STAY_NIGHTS = 60;

/** Русская множественная форма: forms = [1, 2–4, 5+]. */
export function pluralRu(n, forms) {
  const mod100 = Math.abs(n) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
}

/** Целое число гостей от 1 до 20, иначе null. */
export function normalizeGuests(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 20) return null;
  return n;
}

/** ISO-строки сравнимы лексикографически, поэтому Date не нужен. */
export function validateStay({ checkIn, checkOut, today }) {
  if (checkIn < today) return { ok: false, error: 'past' };
  if (checkOut <= checkIn) return { ok: false, error: 'order' };
  return { ok: true };
}

export function buildBookingMessage({ checkIn, checkOut, guests, today } = {}) {
  let text = GREETING;
  if (checkIn && checkOut) {
    const nights = countNights(checkIn, checkOut);
    const ahead = today ? countNights(today, checkIn) : null;
    const withYear = (ahead !== null && ahead > YEAR_AHEAD_DAYS) || (nights !== null && nights > LONG_STAY_NIGHTS);
    const range = formatStayRange(checkIn, checkOut, { withYear });
    if (range) {
      text += ` ${range}`;
      if (nights > 0) text += ` (${nights} ${pluralRu(nights, ['ночь', 'ночи', 'ночей'])})`;
    }
  }
  const n = normalizeGuests(guests);
  if (n) text += `, нас ${n} ${pluralRu(n, ['человек', 'человека', 'человек'])}`;
  return `${text}.`;
}

export function buildWhatsAppUrl(text, phone = WA_PHONE) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
