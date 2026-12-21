// Время и погода в Тегенекли: чистые функции без DOM, чтобы их можно было проверить тестами.
// Погода — MET Norway (Норвежский метеоинститут): бесплатно и для коммерческих сайтов, лицензия CC BY 4.0,
// источник указан в подвале. Небольшим сайтам можно обращаться к сервису прямо из браузера.

// Координаты дома (как на Яндекс Картах, не больше 4 знаков) и его высота — для поправки температуры.
export const WEATHER_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=43.2493&lon=42.6314&altitude=1800';

// Коды погоды MET Norway без _day / _night / _polartwilight; «...showers» читаются как основа.
const SKY = {
  clearsky: 'ясно', fair: 'малооблачно', partlycloudy: 'облачно', cloudy: 'пасмурно', fog: 'туман',
  lightrain: 'небольшой дождь', rain: 'дождь', heavyrain: 'сильный дождь',
  lightsleet: 'мокрый снег', sleet: 'мокрый снег', heavysleet: 'мокрый снег',
  lightsnow: 'небольшой снег', snow: 'снег', heavysnow: 'сильный снег',
};

export function describeWeather(code) {
  if (typeof code !== 'string') return null;
  const base = code.replace(/_(day|night|polartwilight)$/, '');
  if (base.includes('thunder')) return 'гроза';
  return SKY[base.replace(/showers$/, '')] ?? null;
}

// Вид иконки: солнце/луна по времени суток из кода, облака, осадки, гроза.
export function weatherKind(code) {
  if (typeof code !== 'string') return null;
  const night = code.endsWith('_night');
  const base = code.replace(/_(day|night|polartwilight)$/, '');
  if (base.includes('thunder')) return 'thunder';
  const b = base.replace(/showers$/, '');
  if (b === 'clearsky') return night ? 'moon' : 'sun';
  if (b === 'fair' || b === 'partlycloudy') return night ? 'cloud-moon' : 'cloud-sun';
  if (b === 'cloudy') return 'cloud';
  if (b === 'fog') return 'fog';
  if (/^(light|heavy)?rain$/.test(b)) return 'rain';
  if (/^(light|heavy)?sleet$/.test(b)) return 'sleet';
  if (/^(light|heavy)?snow$/.test(b)) return 'snow';
  return null;
}

export function formatTemp(t) {
  const n = Math.round(t);
  if (n === 0) return '0°';
  return `${n > 0 ? '+' : '−'}${Math.abs(n)}°`;
}

const clock = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit' });
export function formatClock(date) {
  return clock.format(date);
}

// Из большого ответа оставляем сутки: час, температуру и код погоды. Это и храним в памяти браузера.
export function trimForecast(json) {
  const ts = json?.properties?.timeseries;
  if (!Array.isArray(ts) || !ts.length) return null;
  return ts.slice(0, 24).map((e) => ({
    time: e?.time,
    t: e?.data?.instant?.details?.air_temperature,
    sym: e?.data?.next_1_hours?.summary?.symbol_code ?? e?.data?.next_6_hours?.summary?.symbol_code,
  }));
}

// Текущий час прогноза: последний, что уже начался. Прогноз старше 3 часов не показываем.
export function pickNow(series, now) {
  if (!Array.isArray(series) || !series.length) return null;
  const at = now.getTime();
  let cur = series[0];
  for (const e of series) if (Date.parse(e.time) <= at) cur = e;
  if (at - Date.parse(cur.time) > 3 * 3600e3) return null;
  if (typeof cur.t !== 'number' || !Number.isFinite(cur.t)) return null;
  return { temp: formatTemp(cur.t), n: Math.round(cur.t) || 0, sky: describeWeather(cur.sym), kind: weatherKind(cur.sym) };
}

// До какого момента хранить прогноз: до Expires из ответа сервиса, но не дольше 2 часов.
// Нет заголовка, мусор или он уже «в прошлом» (часы устройства спешат) — полчаса.
export function cacheUntil(expires, now) {
  const exp = Date.parse(expires ?? '');
  if (!(exp > now)) return now + 30 * 60e3;
  return Math.min(exp, now + 2 * 3600e3);
}
