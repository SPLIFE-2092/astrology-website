import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateLifePath, calculateKundali, drawTarotCards, calculateVastuScore, getDailyPanchang, formatPanchangWhatsApp, filterPujas } from '../assets/js/atl-tools-engine.js';

const root = process.cwd();

test('Data contracts: tarot_deck.json has 78 cards', () => {
  const deck = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/tarot_deck.json'), 'utf8'));
  assert.equal(deck.length, 78);
  assert.ok(deck[0].name && deck[0].upright && deck[0].reversed && deck[0].prompt);
});

test('Data contracts: indian_cities.json, jyotish_reference.json, vastu_directions.json', () => {
  const cities = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/indian_cities.json'), 'utf8'));
  assert.ok(cities.length >= 60);
  assert.ok(cities.some((c) => c.city.includes('Purulia')));
  assert.ok(cities.some((c) => c.city.includes('Arrah')));
  const jyotish = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/jyotish_reference.json'), 'utf8'));
  assert.equal(jyotish.bhavas.length, 12);
  assert.equal(jyotish.grahas.length, 9);
  assert.equal(jyotish.nakshatras.length, 27);
  const vastu = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/vastu_directions.json'), 'utf8'));
  assert.equal(vastu.length, 8);
});

test('Life Path Calculator: 1995-08-15 -> Life Path 2 (The High Priestess)', () => {
  const res = calculateLifePath('1995-08-15');
  assert.equal(res.number, 2);
  assert.equal(res.card, 'The High Priestess');
  assert.ok(res.strengths.length > 0);
});

test('Kundali Engine: returns Lagna, Moon Sign, Sun Sign, Nakshatra, Pada, and 9 Mahadashas', () => {
  const res = calculateKundali({
    name: 'Test',
    date: '1995-08-15',
    time: '10:30',
    lat: 25.3176,
    lon: 82.9739,
    tz: 5.5,
  });
  assert.ok(res.lagna.sign);
  assert.ok(res.moon.sign);
  assert.ok(res.sun.sign);
  assert.ok(res.nakshatra.name);
  assert.ok(res.nakshatra.pada >= 1 && res.nakshatra.pada <= 4);
  assert.equal(res.dashas.length, 9);
  assert.equal(res.houses.length, 12);
  assert.equal(res.planets.length, 9);
  assert.equal(res.houses[0].signNum, res.lagna.signNum);
});

test('Kundali Engine: AstroSage reference parity (1992-02-13 04:15 Arrah)', () => {
  const res = calculateKundali({
    name: 'Sonu Ojha',
    date: '1992-02-13',
    time: '04:15',
    lat: 26.5667,
    lon: 83.6667,
    tz: 5.5,
  });
  assert.equal(res.lagna.signNum, 9); // Sagittarius
  assert.equal(res.moon.signNum, 2);  // Taurus
  assert.equal(res.sun.signNum, 10);  // Capricorn
  assert.equal(res.nakshatra.name, 'Rohini');
  assert.equal(res.navamsha.houses.length, 12);
  assert.ok(res.avkahada.gana && res.avkahada.nadi && res.avkahada.tithi);
  assert.equal(typeof res.doshas.manglik.present, 'boolean');
  assert.equal(typeof res.doshas.kalsarpa.present, 'boolean');
  assert.equal(res.dashas[0].antardashas.length, 9);
  assert.ok(res.planets[0].dignity);
  assert.equal(res.ashtakvarga.length, 12);
  assert.equal(res.chalit.length, 12);
  assert.ok(res.sadeSati && typeof res.sadeSati.active === 'boolean');
});

test('Tarot Draw: draws requested count with upright/reversed orientation', () => {
  const deck = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/tarot_deck.json'), 'utf8'));
  const drawn = drawTarotCards(deck, 3);
  assert.equal(drawn.length, 3);
  assert.ok(typeof drawn[0].isReversed === 'boolean');
});

test('Vastu Score: ideal placements return 100%', () => {
  const res = calculateVastuScore({
    NE: 'Prayer Room (Puja)',
    SE: 'Kitchen',
    SW: 'Master Bedroom'
  });
  assert.equal(res.score, 100);
  assert.equal(res.selectedCount, 3);
  assert.equal(res.breakdown[0].status, 'ideal');
  assert.equal(res.breakdown[0].remedy, null);
});

test('Vastu Remedies: avoid placement returns targeted remedy & element', () => {
  const res = calculateVastuScore({
    NE: 'Bathroom / Toilet',
    SE: 'Kitchen'
  });
  assert.equal(res.score, 50);
  assert.equal(res.breakdown[0].status, 'avoid');
  assert.equal(res.breakdown[0].element, 'Water / Space');
  assert.ok(res.breakdown[0].remedy && res.breakdown[0].remedy.length > 10);
});

test('Daily Panchang: returns Vikram Samvat, Tithi, Nakshatra, Rahu Kaal, and 5 Hero Cards', () => {
  const p = getDailyPanchang(new Date('2027-01-03T06:00:00+05:30'));
  assert.equal(p.vikramSamvat, 2083);
  assert.equal(p.shakaSamvat, 1948);
  assert.equal(p.vara, 'Ravivar');
  assert.ok(p.tithi && p.nakshatra && p.rahuKaal && p.dishaShool);
  assert.equal(p.cards.length, 5);

  const wa = formatPanchangWhatsApp(p);
  assert.ok(wa.includes('Vikram Samvat') && wa.includes('2083'));
  assert.ok(wa.includes('Rahu Kaal') && wa.includes('Disha Shool'));
});

test('Nityakram Puja Library: puja_library.json contract and filterPujas', () => {
  const pujas = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/puja_library.json'), 'utf8'));
  assert.ok(pujas.length >= 12);
  assert.ok(pujas.every((x) => x.id && x.title && x.category && x.sanskrit && x.hinglish && x.meaning));
  const shankh = filterPujas(pujas, 'shankh', 'all');
  assert.ok(shankh.length >= 1 && shankh[0].title.toLowerCase().includes('shankh'));
});

test('Nityakram Puja Chapters: 21 lazy-loaded Hindi + Hinglish JSONs', () => {
  const idx = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/puja_chapters/index.json'), 'utf8'));
  assert.equal(idx.length, 21);
  for (const item of idx) {
    const ch = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/puja_chapters', item.file), 'utf8'));
    assert.ok(ch.title && Array.isArray(ch.hindi) && ch.hindi.length >= 1);
    assert.ok(Array.isArray(ch.hinglish) && ch.hinglish.length === ch.hindi.length);
    const pagePath = path.join(root, 'puja', `chapter-${String(item.num).padStart(2, '0')}`, 'index.html');
    assert.ok(fs.existsSync(pagePath), `Missing ${pagePath}`);
  }
});
