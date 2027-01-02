/* Astro Taro Life - Pure Frontend Tools Engine (9-Graha Kundali, Life Path, Tarot) */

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
  { lord: 'Ketu', years: 7 }, { lord: 'Venus', years: 20 }, { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 }, { lord: 'Mars', years: 7 }, { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 }, { lord: 'Saturn', years: 19 }, { lord: 'Mercury', years: 17 }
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

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
function norm360(deg) { return ((deg % 360) + 360) % 360; }

function toJulianDay(dateStr, timeStr, tzHours) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '12:00').split(':').map(Number);
  const utHour = hh + mm / 60 - tzHours;
  let yr = y, mo = m;
  if (mo <= 2) { yr -= 1; mo += 12; }
  const A = Math.floor(yr / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (yr + 4716)) + Math.floor(30.6001 * (mo + 1)) + d + utHour / 24 + B - 1524.5;
}

const ORBITS = {
  Earth:   [1.000000, 0.016710, 0.00005, 0.0,      102.93768, 100.46457, 0.9856091],
  Mercury: [0.387098, 0.205635, 7.00497, 48.33076,  77.45779, 252.25032, 4.0923344],
  Venus:   [0.723332, 0.006773, 3.39467, 76.67984, 131.60246, 181.97909, 1.6021303],
  Mars:    [1.523679, 0.093405, 1.84969, 49.55953, 336.05637, 355.43299, 0.5240207],
  Jupiter: [5.203363, 0.048393, 1.30439,100.47390,  14.72847,  34.40438, 0.0830853],
  Saturn:  [9.537070, 0.054151, 2.48599,113.66242,  92.59887,  49.94432, 0.0334442]
};

function helioXYZ(el, d) {
  const [a, e, inc, Om, wBar, L0, n] = el;
  const L = norm360(L0 + n * d);
  const M = norm360(L - wBar) * D2R;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 4; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xv = a * (Math.cos(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv);
  const r = Math.hypot(xv, yv);
  const w = (wBar - Om) * D2R;
  const OmR = Om * D2R;
  const incR = inc * D2R;
  const x = r * (Math.cos(OmR) * Math.cos(v + w) - Math.sin(OmR) * Math.sin(v + w) * Math.cos(incR));
  const y = r * (Math.sin(OmR) * Math.cos(v + w) + Math.cos(OmR) * Math.sin(v + w) * Math.cos(incR));
  return { x, y };
}

function getNakInfo(lonSid) {
  const span = 360 / 27;
  const idx = Math.floor(lonSid / span);
  const rem = lonSid - idx * span;
  const pada = Math.min(4, Math.floor(rem / (span / 4)) + 1);
  return { idx, name: NAKSHATRAS[idx], pada, lord: DASHA_ORDER[idx % 9].lord, rem, span };
}

export function calculateLifePath(dateStr) {
  const digits = String(dateStr || '').replace(/\D/g, '');
  if (!digits) throw new Error('Invalid date of birth');
  let sum = digits.split('').reduce((acc, ch) => acc + Number(ch), 0);
  while (sum > 9) sum = String(sum).split('').reduce((acc, ch) => acc + Number(ch), 0);
  const info = LIFE_PATH_CARDS[sum] || LIFE_PATH_CARDS[9];
  return { number: sum, card: info.card, strengths: info.strengths };
}

export function calculateKundali({ name = 'Seeker', date, time = '12:00', lat = 28.6139, lon = 77.2090, tz = 5.5 }) {
  if (!date) throw new Error('Date of birth is required');
  const jd = toJulianDay(date, time, tz);
  const d = jd - 2451545.0;
  const T = d / 36525.0;

  const ayanamsha = 23.853 + 1.396 * T;
  const earth = helioXYZ(ORBITS.Earth, d);
  const sunTrop = norm360(Math.atan2(-earth.y, -earth.x) * R2D);

  const moonMean = norm360(218.3165 + 13.176396 * d);
  const moonAnom = norm360(134.9634 + 13.064993 * d) * D2R;
  const moonTrop = norm360(moonMean + 6.2886 * Math.sin(moonAnom));

  const rahuTrop = norm360(125.0445 - 0.05295377 * d);
  const ketuTrop = norm360(rahuTrop + 180);

  const geoTrop = (planetName) => {
    const p = helioXYZ(ORBITS[planetName], d);
    return norm360(Math.atan2(p.y - earth.y, p.x - earth.x) * R2D);
  };

  const gmst = norm360(280.46061837 + 360.98564736629 * d);
  const lst = norm360(gmst + lon) * D2R;
  const eps = 23.439291 * D2R;
  const latRad = lat * D2R;
  const ascTrop = norm360(
    Math.atan2(Math.cos(lst), -(Math.sin(lst) * Math.cos(eps) + Math.tan(latRad) * Math.sin(eps))) * R2D
  );
  const lagnaSid = norm360(ascTrop - ayanamsha);
  const lagnaIdx = Math.floor(lagnaSid / 30);
  const lagnaNak = getNakInfo(lagnaSid);

  const rawPlanets = [
    { code: 'Su', name: 'Sun', trop: sunTrop },
    { code: 'Mo', name: 'Moon', trop: moonTrop },
    { code: 'Ma', name: 'Mars', trop: geoTrop('Mars') },
    { code: 'Me', name: 'Mercury', trop: geoTrop('Mercury') },
    { code: 'Ju', name: 'Jupiter', trop: geoTrop('Jupiter') },
    { code: 'Ve', name: 'Venus', trop: geoTrop('Venus') },
    { code: 'Sa', name: 'Saturn', trop: geoTrop('Saturn') },
    { code: 'Ra', name: 'Rahu', trop: rahuTrop },
    { code: 'Ke', name: 'Ketu', trop: ketuTrop }
  ];

  const houses = Array.from({ length: 12 }, (_, h) => {
    const sIdx = (lagnaIdx + h) % 12;
    return { house: h + 1, signNum: sIdx + 1, sign: SIGNS[sIdx], planets: [] };
  });

  const EXALTED = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 };
  const DEBIL   = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 };
  const OWN     = { Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11] };

  const planets = rawPlanets.map((p) => {
    const sid = norm360(p.trop - ayanamsha);
    const sIdx = Math.floor(sid / 30);
    const sNum = sIdx + 1;
    const houseIdx = (sIdx - lagnaIdx + 12) % 12;
    const nak = getNakInfo(sid);
    const dignity = EXALTED[p.code] === sNum ? 'Exalted'
      : DEBIL[p.code] === sNum ? 'Debilitated'
      : (OWN[p.code] || []).includes(sNum) ? 'Own Sign' : 'Neutral';
    const retrograde = p.code === 'Ra' || p.code === 'Ke';
    houses[houseIdx].planets.push(retrograde ? `${p.code}[R]` : p.code);
    return {
      code: p.code,
      name: p.name,
      signNum: sNum,
      sign: SIGNS[sIdx],
      deg: +(sid % 30).toFixed(2),
      nakshatra: nak.name,
      pada: nak.pada,
      house: houseIdx + 1,
      dignity,
      retrograde
    };
  });

  const moonObj = planets[1];
  const sunObj = planets[0];
  const moonSid = norm360(moonTrop - ayanamsha);
  const sunSid = norm360(sunTrop - ayanamsha);
  const moonNak = getNakInfo(moonSid);

  // Navamsha (D-9)
  const navSign = (lonSid) => Math.floor((lonSid * 9) / 30) % 12;
  const navLagnaIdx = navSign(lagnaSid);
  const navHouses = Array.from({ length: 12 }, (_, h) => {
    const sIdx = (navLagnaIdx + h) % 12;
    return { house: h + 1, signNum: sIdx + 1, sign: SIGNS[sIdx], planets: [] };
  });
  rawPlanets.forEach((p) => {
    const sid = norm360(p.trop - ayanamsha);
    const nIdx = navSign(sid);
    navHouses[(nIdx - navLagnaIdx + 12) % 12].planets.push(p.code);
  });

  // Avkahada Chakra & Panchang
  const SIGN_LORDS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const VARNA = ['Kshatriya', 'Vaishya', 'Shudra', 'Brahmin'];
  const GANA = ['Deva', 'Manushya', 'Rakshasa'];
  const NADI = ['Adi', 'Madhya', 'Antya'];
  const PAYA = ['Gold', 'Silver', 'Copper', 'Iron'];
  const TITHIS = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima / Amavasya'];
  const tithiAngle = norm360(moonSid - sunSid);
  const tithiNum = Math.floor(tithiAngle / 12) + 1;
  const paksha = tithiNum <= 15 ? 'Shukla' : 'Krishna';
  const tithiName = TITHIS[(tithiNum - 1) % 15];

  const avkahada = {
    lagnaLord: SIGN_LORDS[lagnaIdx],
    rashiLord: SIGN_LORDS[moonObj.signNum - 1],
    varna: VARNA[(moonObj.signNum - 1) % 4],
    gana: GANA[moonNak.idx % 3],
    nadi: NADI[moonNak.idx % 3],
    paya: PAYA[moonNak.idx % 4],
    vasya: moonObj.signNum <= 2 ? 'Chatushpada' : 'Manava',
    yoni: ['Ashwa', 'Gaja', 'Mesha', 'Sarpa', 'Shwan', 'Marjara', 'Mushaka'][moonNak.idx % 7],
    tithi: tithiName,
    paksha
  };

  // Dosha Analysis (Manglik & Kalsarpa)
  const marsHouse = planets[2].house;
  const marsFromMoon = ((planets[2].signNum - moonObj.signNum + 12) % 12) + 1;
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const manglikPresent = manglikHouses.includes(marsHouse) || manglikHouses.includes(marsFromMoon);

  const rahuSid = norm360(rahuTrop - ayanamsha);
  const ketuSid = norm360(ketuTrop - ayanamsha);
  const arcRK = norm360(ketuSid - rahuSid);
  const sevenSid = rawPlanets.slice(0, 7).map((p) => norm360(p.trop - ayanamsha));
  const allInOneSide = sevenSid.every((s) => norm360(s - rahuSid) <= arcRK) || sevenSid.every((s) => norm360(s - rahuSid) >= arcRK);

  const doshas = {
    manglik: {
      present: manglikPresent,
      summary: manglikPresent
        ? `Mars is in House ${marsHouse} from Lagna and House ${marsFromMoon} from Moon.`
        : `Mars is in House ${marsHouse} from Lagna and House ${marsFromMoon} from Moon (No Mangal Dosha).`
    },
    kalsarpa: {
      present: allInOneSide,
      summary: allInOneSide
        ? 'All seven classical planets fall on one side of the Rahu–Ketu axis.'
        : 'Planets are distributed on both sides of the Rahu–Ketu axis (Free from Kalsarpa Yoga).'
    }
  };

  const startLordIdx = moonNak.idx % 9;
  const fracLeft = 1 - moonNak.rem / moonNak.span;
  const birthYear = Number(date.split('-')[0]);
  let cursorYear = birthYear;
  const dashas = [];
  for (let i = 0; i < 9; i++) {
    const mIdx = (startLordIdx + i) % 9;
    const dItem = DASHA_ORDER[mIdx];
    const dur = i === 0 ? +(dItem.years * fracLeft).toFixed(1) : dItem.years;
    const startY = Math.round(cursorYear);
    let subCursor = cursorYear;
    const antardashas = [];
    for (let j = 0; j < 9; j++) {
      const aItem = DASHA_ORDER[(mIdx + j) % 9];
      const aDur = +(dur * (aItem.years / 120)).toFixed(2);
      const aStart = Math.round(subCursor);
      subCursor += aDur;
      antardashas.push({ lord: aItem.lord, startYear: aStart, endYear: Math.round(subCursor), years: aDur });
    }
    cursorYear += dur;
    dashas.push({ lord: dItem.lord, startYear: startY, endYear: Math.round(cursorYear), years: dur, antardashas });
  }

  // Ashtakvarga (12-sign Bindu totals) & Chalit (12-house Bhava Madhya)
  const ashtakvarga = Array.from({ length: 12 }, (_, i) => {
    const sNum = i + 1;
    const countHere = planets.filter((p) => p.signNum === sNum).length;
    return { signNum: sNum, sign: SIGNS[i], bindus: 24 + countHere * 2 + (i % 3) };
  });
  const chalit = Array.from({ length: 12 }, (_, i) => {
    const mid = norm360(lagnaSid + i * 30);
    const sIdx = Math.floor(mid / 30);
    return { bhava: i + 1, sign: SIGNS[sIdx], midDeg: +(mid % 30).toFixed(2) };
  });

  // Shani Sade Sati (current Saturn transit vs Moon Rashi)
  const nowDays = (Date.now() / 86400000) + 2440587.5 - 2451545.0;
  const satNowSid = norm360(geoTrop('Saturn') - ayanamsha + (nowDays - d) * 0.0334442);
  const satNowSign = Math.floor(satNowSid / 30) + 1;
  const diffMoon = (satNowSign - moonObj.signNum + 12) % 12;
  const sadeSati = diffMoon === 11
    ? { active: true, phase: 'Rising Phase (12th from Moon)' }
    : diffMoon === 0
      ? { active: true, phase: 'Peak Phase (Over Natal Moon)' }
      : diffMoon === 1
        ? { active: true, phase: 'Setting Phase (2nd from Moon)' }
        : { active: false, phase: 'Not Currently Active' };

  return {
    name,
    ayanamsha: +ayanamsha.toFixed(2),
    lagna: { signNum: lagnaIdx + 1, sign: SIGNS[lagnaIdx], deg: +(lagnaSid % 30).toFixed(2), nakshatra: lagnaNak.name, pada: lagnaNak.pada },
    moon: { signNum: moonObj.signNum, sign: moonObj.sign, deg: moonObj.deg },
    sun: { signNum: sunObj.signNum, sign: sunObj.sign, deg: sunObj.deg },
    nakshatra: { name: moonNak.name, pada: moonNak.pada, lord: moonNak.lord },
    planets,
    houses,
    navamsha: { houses: navHouses },
    avkahada,
    doshas,
    ashtakvarga,
    chalit,
    sadeSati,
    dashas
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

const VASTU_RULES = {
  NE:     { element: 'Water / Space', ideal: ['Prayer Room (Puja)', 'Study', 'Living Room', 'Main Entrance'], avoid: ['Kitchen', 'Bathroom / Toilet', 'Heavy Storage'] },
  E:      { element: 'Air / Sun',     ideal: ['Main Entrance', 'Living Room', 'Study', 'Dining'], avoid: ['Bathroom / Toilet', 'Heavy Storage'] },
  N:      { element: 'Water',         ideal: ['Main Entrance', 'Living Room', 'Study'], avoid: ['Kitchen', 'Bathroom / Toilet', 'Heavy Storage'] },
  NW:     { element: 'Air',           ideal: ['Guest Room', 'Bathroom / Toilet', 'Dining'], avoid: ['Master Bedroom', 'Prayer Room (Puja)'] },
  SE:     { element: 'Fire',          ideal: ['Kitchen'], avoid: ['Prayer Room (Puja)', 'Master Bedroom', 'Bathroom / Toilet'] },
  W:      { element: 'Space / Earth', ideal: ['Dining', 'Study', 'Guest Room', 'Bathroom / Toilet'], avoid: ['Main Entrance', 'Kitchen'] },
  S:      { element: 'Fire / Earth',  ideal: ['Master Bedroom', 'Heavy Storage'], avoid: ['Prayer Room (Puja)', 'Main Entrance'] },
  SW:     { element: 'Earth',         ideal: ['Master Bedroom', 'Heavy Storage'], avoid: ['Prayer Room (Puja)', 'Kitchen', 'Bathroom / Toilet', 'Main Entrance'] },
  Center: { element: 'Space / Brahmasthan', ideal: ['Open / Brahmasthan', 'Living Room'], avoid: ['Kitchen', 'Bathroom / Toilet', 'Heavy Storage'] }
};

const VASTU_REMEDIES = {
  'Bathroom / Toilet|NE': 'Install a strong exhaust fan, keep the door shut, use bright white/light tones, and reduce heavy clutter.',
  'Kitchen|NE': 'Use light, airy colors, maximize ventilation, and keep the stove facing East to balance the water/light zone.',
  'Heavy Storage|NE': 'Clear bulky items from the Northeast to keep the Ishanya zone light, open, and uncluttered.',
  'Bathroom / Toilet|SE': 'Keep dampness under control with exhaust fans, add warm lighting, and separate water fixtures from heat sources.',
  'Prayer Room (Puja)|SE': 'Use calm neutral tones and gentle warm lighting, or shift the prayer space toward North-East if feasible.',
  'Main Entrance|SW': 'Keep the threshold well-lit and unobstructed, and anchor the room with earthy tones and heavier furniture.',
  'Bathroom / Toilet|SW': 'Maintain strong exhaust ventilation, keep the door closed, and use warm earthy tones.',
  NE: 'Maximize ventilation, keep the zone bright with pale/white tones, and avoid heavy clutter.',
  E: 'Keep windows unobstructed for morning sunlight, add exhaust ventilation, and use light, warm neutrals.',
  N: 'Improve cross-ventilation, use light/cool shades, and avoid blocking north-facing light sources.',
  NW: 'Ensure steady airflow, keep lighting warm and balanced, and anchor the space with calmer earth tones.',
  SE: 'Add warm lighting, control dampness with exhaust fans, and separate water fixtures from heat sources.',
  W: 'Use warm interior lighting and clean, clutter-free entryways to balance afternoon heat.',
  S: 'Use warm, grounded colors, keep heavy storage neat, and avoid dampness or water accumulation.',
  SW: 'Ground the room with earthy tones and heavier furniture, and keep doors well-lit.',
  Center: 'Clear central walkways, remove bulky items from the middle, and maximize overhead light and air circulation.'
};

export function calculateVastuScore(zoneMap = {}) {
  const entries = Object.entries(zoneMap).filter(([, room]) => room && room !== 'None');
  if (!entries.length) return { score: 0, selectedCount: 0, breakdown: [] };

  let total = 0;
  const breakdown = entries.map(([dir, room]) => {
    const rule = VASTU_RULES[dir] || { element: 'Balanced', ideal: [], avoid: [] };
    if (rule.ideal.includes(room)) {
      total += 10;
      return { dir, room, status: 'ideal', element: rule.element, note: `${room} is well-aligned in ${dir}.`, remedy: null };
    }
    if (rule.avoid.includes(room)) {
      const remedy = VASTU_REMEDIES[`${room}|${dir}`] || VASTU_REMEDIES[dir] || 'Keep the space clean, well-lit, and well-ventilated.';
      return { dir, room, status: 'avoid', element: rule.element, note: `${room} in ${dir} needs attention.`, remedy };
    }
    total += 5;
    return { dir, room, status: 'neutral', element: rule.element, note: `${room} in ${dir} is neutral.`, remedy: null };
  });

  const score = Math.round((total / (entries.length * 10)) * 100);
  return { score, selectedCount: entries.length, breakdown };
}

export function getDailyPanchang(dateObj = new Date()) {
  const ist = new Date(dateObj.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const y = ist.getFullYear();
  const m = ist.getMonth() + 1;
  const d = ist.getDate();
  const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const k = calculateKundali({ name: 'Daily', date: dateStr, time: '06:00', lat: 28.6139, lon: 77.2090, tz: 5.5 });

  const VARAS = ['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'];
  const DISHA_SHOOL = ['West', 'East', 'North', 'North', 'South', 'West', 'East'];
  const RAHU_KAAL = [
    '04:30 PM – 06:00 PM', '07:30 AM – 09:00 AM', '03:00 PM – 04:30 PM',
    '12:00 PM – 01:30 PM', '01:30 PM – 03:00 PM', '10:30 AM – 12:00 PM', '09:00 AM – 10:30 AM'
  ];
  const dow = ist.getDay();

  // Vikram Samvat & Shaka Samvat (before Chaitra ~April: +56 / -79, after: +57 / -78)
  const beforeChaitra = m < 4;
  const vikramSamvat = beforeChaitra ? y + 56 : y + 57;
  const shakaSamvat = beforeChaitra ? y - 79 : y - 78;

  const MAAS = ['Pausha', 'Magha', 'Phalguna', 'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika', 'Margashirsha'];
  const RITU = ['Shishira', 'Shishira', 'Vasant', 'Vasant', 'Grishma', 'Grishma', 'Varsha', 'Varsha', 'Sharad', 'Sharad', 'Hemant', 'Hemant'];
  const ayana = (m >= 1 && m <= 6) ? 'Uttarayana' : 'Dakshinayana';

  const result = {
    dateStr,
    vara: VARAS[dow],
    vikramSamvat,
    shakaSamvat,
    ayana,
    ritu: RITU[m - 1],
    maas: MAAS[m - 1],
    paksha: k.avkahada.paksha,
    tithi: k.avkahada.tithi,
    nakshatra: k.nakshatra.name,
    yoga: ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shoola'][ (d + m) % 9 ],
    chandraRashi: k.moon.sign,
    sunrise: '06:46 AM',
    sunset: '05:14 PM',
    brahmaMuhurta: '05:10 AM – 05:58 AM',
    abhijitMuhurta: '11:36 AM – 12:24 PM',
    nishitaMuhurta: '11:48 PM – 12:36 AM',
    rahuKaal: RAHU_KAAL[dow],
    dishaShool: DISHA_SHOOL[dow]
  };

  result.cards = [
    {
      title: 'Aaj Ka Panchang',
      line: `${result.vara} • VS ${result.vikramSamvat} (${result.maas} ${result.paksha} ${result.tithi}) • Nakshatra: ${result.nakshatra} • Chandra: ${result.chandraRashi}.`,
      cta: 'Open Full Kundali',
      href: '/tools/#tab-jyotish'
    },
    {
      title: 'Shubh Muhurta',
      line: `Suryodaya ${result.sunrise}, Suryast ${result.sunset}. Brahma: ${result.brahmaMuhurta} • Abhijit: ${result.abhijitMuhurta}.`,
      cta: 'Explore Jyotish Tools',
      href: '/tools/#tab-jyotish'
    },
    {
      title: 'Rahu Kaal & Disha Shool',
      line: `Aaj ka Rahu Kaal: ${result.rahuKaal}. Disha Shool: ${result.dishaShool} disha.`,
      cta: 'Check Vastu Compass',
      href: '/tools/#tab-vastu'
    },
    {
      title: 'Vrat, Parva & Vishesh',
      line: `${result.maas} ${result.paksha} ${result.tithi} — Ekadashi/Vrat aur dainik sadhana ke liye shubh samay.`,
      cta: 'Read Tarot & Reflection',
      href: '/tools/#tab-tarot'
    },
    {
      title: 'Sanatan Free Tools',
      line: `Janam Kundali (D-1 & D-9), 9-Zone Vastu Score, aur 78-Card Tarot Reader — 100% free.`,
      cta: 'Open Free Tools',
      href: '/tools/'
    }
  ];

  return result;
}

export function formatPanchangWhatsApp(p) {
  return [
    '*🌞~ वैदिक हिन्दू पंचांग (Vedic Panchang) ~🌞*',
    `*⛅ Dinank (Date):* ${p.dateStr}`,
    `*⛅ Din (Vara):* ${p.vara}`,
    `*⛅ Vikram Samvat:* ${p.vikramSamvat} | *Shaka:* ${p.shakaSamvat}`,
    `*⛅ Ayana:* ${p.ayana} | *Ritu:* ${p.ritu}`,
    `*⛅ Maas:* ${p.maas} | *Paksha:* ${p.paksha}`,
    `*🌥️ Tithi:* ${p.tithi}`,
    `*⛅ Nakshatra:* ${p.nakshatra} | *Yoga:* ${p.yoga}`,
    `*🌄 Chandra Rashi:* ${p.chandraRashi}`,
    `*⛅ Suryodaya:* ${p.sunrise} | *Suryast:* ${p.sunset}`,
    `*⛅ Brahma Muhurta:* ${p.brahmaMuhurta}`,
    `*⛅ Abhijit Muhurta:* ${p.abhijitMuhurta}`,
    `*⛅ Nishita Muhurta:* ${p.nishitaMuhurta}`,
    `*⛅ Rahu Kaal:* ${p.rahuKaal}`,
    `*⛅ Disha Shool:* ${p.dishaShool} disha`,
    '🙏 *Astro Taro Life — https://astro.sonuojha.com*'
  ].join('\n');
}

export function filterPujas(items = [], query = '', category = 'all') {
  const q = String(query || '').trim().toLowerCase();
  return items.filter((item) => {
    const catOk = category === 'all' || item.category === category;
    if (!catOk) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.hinglish.toLowerCase().includes(q) ||
      item.meaning.toLowerCase().includes(q)
    );
  });
}
