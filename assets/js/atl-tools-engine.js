/* Astro Taro Life - Pure Frontend Tools Engine (Kundali, Life Path, Tarot) */

const SIGNS = [
  'Mesha (Aries)', 'Vrishabha (Taurus)', 'Mithuna (Gemini)', 'Karka (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchika (Scorpio)',
  'Dhanu (Sagittarius)', 'Makara (Capricorn)', 'Kumbha (Aquarius)', 'Meena (Pisces)'
];

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

const DASHA_ORDER = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 }
];

const LIFE_PATH_CARDS = {
  1: { card: 'The Magician', strengths: 'Initiative, originality, leadership, and focused manifestation.' },
  2: { card: 'The High Priestess', strengths: 'Intuition, diplomacy, quiet wisdom, and emotional depth.' },
  3: { card: 'The Empress', strengths: 'Creativity, warmth, nurturing expression, and abundance.' },
  4: { card: 'The Emperor', strengths: 'Structure, discipline, reliability, and steady foundation.' },
  5: { card: 'The Hierophant', strengths: 'Curiosity, adaptability, teaching, and bridging tradition.' },
  6: { card: 'The Lovers', strengths: 'Harmony, responsibility, heart-centered choices, and care.' },
  7: { card: 'The Chariot', strengths: 'Contemplation, spiritual inquiry, resilience, and inner mastery.' },
  8: { card: 'Strength', strengths: 'Courage, patience, quiet authority, and material stewardship.' },
  9: { card: 'The Hermit', strengths: 'Compassion, wisdom, completion, and humanitarian insight.' }
};

function norm360(deg) {
  return ((deg % 360) + 360) % 360;
}

function toJulianDay(dateStr, timeStr, tzHours) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '12:00').split(':').map(Number);
  const utHour = hh + mm / 60 - tzHours;
  let yr = y;
  let mo = m;
  if (mo <= 2) {
    yr -= 1;
    mo += 12;
  }
  const A = Math.floor(yr / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (yr + 4716)) + Math.floor(30.6001 * (mo + 1)) + d + utHour / 24 + B - 1524.5;
}

export function calculateLifePath(dateStr) {
  const digits = String(dateStr || '').replace(/\D/g, '');
  if (!digits) throw new Error('Invalid date of birth');
  let sum = digits.split('').reduce((acc, ch) => acc + Number(ch), 0);
  while (sum > 9) {
    sum = String(sum).split('').reduce((acc, ch) => acc + Number(ch), 0);
  }
  const info = LIFE_PATH_CARDS[sum] || LIFE_PATH_CARDS[9];
  return { number: sum, card: info.card, strengths: info.strengths };
}

export function calculateKundali({ name = 'Seeker', date, time = '12:00', lat = 28.6139, lon = 77.2090, tz = 5.5 }) {
  if (!date) throw new Error('Date of birth is required');
  const jd = toJulianDay(date, time, tz);
  const T = (jd - 2451545.0) / 36525.0;

  // Lahiri Ayanamsha (approx)
  const ayanamsha = 23.853 + 1.396 * T;

  // Tropical Sun & Moon longitudes
  const sunMean = norm360(280.46646 + 36000.76983 * T);
  const sunAnom = norm360(357.52911 + 35999.05029 * T) * (Math.PI / 180);
  const sunTrop = norm360(sunMean + 1.914602 * Math.sin(sunAnom) + 0.019993 * Math.sin(2 * sunAnom));

  const moonMean = norm360(218.3165 + 481267.8813 * T);
  const moonAnom = norm360(134.9634 + 477198.8675 * T) * (Math.PI / 180);
  const moonTrop = norm360(moonMean + 6.2886 * Math.sin(moonAnom));

  // Sidereal longitudes
  const sunSid = norm360(sunTrop - ayanamsha);
  const moonSid = norm360(moonTrop - ayanamsha);

  // Local Sidereal Time & Ascendant (Lagna)
  const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0));
  const lst = norm360(gmst + lon) * (Math.PI / 180);
  const eps = 23.439291 * (Math.PI / 180);
  const latRad = lat * (Math.PI / 180);
  const ascTrop = norm360(
    Math.atan2(Math.cos(lst), -(Math.sin(lst) * Math.cos(eps) + Math.tan(latRad) * Math.sin(eps))) * (180 / Math.PI)
  );
  const lagnaSid = norm360(ascTrop - ayanamsha);

  const lagnaIdx = Math.floor(lagnaSid / 30);
  const moonIdx = Math.floor(moonSid / 30);
  const sunIdx = Math.floor(sunSid / 30);

  // Nakshatra & Pada (each 13°20' = 13.3333°, pada = 3.3333°)
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(moonSid / nakSpan);
  const nakRem = moonSid - nakIdx * nakSpan;
  const pada = Math.min(4, Math.floor(nakRem / (nakSpan / 4)) + 1);

  // Vimshottari Mahadasha
  const startLordIdx = nakIdx % 9;
  const fracLeft = 1 - nakRem / nakSpan;
  const birthYear = Number(date.split('-')[0]);
  let cursorYear = birthYear;
  const dashas = [];
  for (let i = 0; i < 9; i++) {
    const d = DASHA_ORDER[(startLordIdx + i) % 9];
    const dur = i === 0 ? +(d.years * fracLeft).toFixed(1) : d.years;
    const startY = Math.round(cursorYear);
    cursorYear += dur;
    dashas.push({ lord: d.lord, startYear: startY, endYear: Math.round(cursorYear), years: dur });
  }

  // 12 Bhavas (whole-sign houses from Lagna)
  const houses = Array.from({ length: 12 }, (_, h) => ({
    house: h + 1,
    sign: SIGNS[(lagnaIdx + h) % 12],
    planets: []
  }));
  houses[0].planets.push('Lagna');
  houses[(sunIdx - lagnaIdx + 12) % 12].planets.push('Su');
  houses[(moonIdx - lagnaIdx + 12) % 12].planets.push('Mo');

  return {
    name,
    ayanamsha: +ayanamsha.toFixed(2),
    lagna: { sign: SIGNS[lagnaIdx], deg: +(lagnaSid % 30).toFixed(2) },
    moon: { sign: SIGNS[moonIdx], deg: +(moonSid % 30).toFixed(2) },
    sun: { sign: SIGNS[sunIdx], deg: +(sunSid % 30).toFixed(2) },
    nakshatra: { name: NAKSHATRAS[nakIdx], pada, lord: DASHA_ORDER[startLordIdx].lord },
    dashas,
    houses
  };
}

export function drawTarotCards(deck, count = 1) {
  const pool = [...deck];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).map((card) => ({
    ...card,
    isReversed: Math.random() < 0.35
  }));
}
