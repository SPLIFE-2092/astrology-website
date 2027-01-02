/* Astro Taro Life - Interactive Tools Hub UI */
import { calculateLifePath, calculateKundali, drawTarotCards, calculateVastuScore, getDailyPanchang, formatPanchangWhatsApp } from './atl-tools-engine.js';

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

function renderNorthIndianSVG(houses) {
  const coords = [
    [200, 95], [100, 48], [48, 100], [95, 200],
    [48, 300], [100, 352], [200, 305], [300, 352],
    [352, 300], [305, 200], [352, 100], [300, 48]
  ];
  const labels = houses.map((h, i) => {
    const [x, y] = coords[i];
    const pText = h.planets.length ? h.planets.join(' ') : '';
    return `<text x="${x}" y="${y - 4}" text-anchor="middle" fill="#d9b877" font-size="12" font-weight="600" font-family="Source Sans 3, sans-serif">${h.signNum}</text>
            <text x="${x}" y="${y + 13}" text-anchor="middle" fill="#f3ece0" font-size="11" font-family="Source Sans 3, sans-serif">${pText}</text>`;
  }).join('');

  return `<svg viewBox="0 0 400 400" style="width:100%;max-width:360px;display:block;margin:0 auto;background:#0b1f21;border:1px solid #d9b877;border-radius:8px;">
    <rect x="10" y="10" width="380" height="380" fill="none" stroke="#d9b877" stroke-width="1.5"/>
    <polygon points="200,10 390,200 200,390 10,200" fill="none" stroke="#d9b877" stroke-width="1.5"/>
    <line x1="10" y1="10" x2="390" y2="390" stroke="#d9b877" stroke-width="1"/>
    <line x1="390" y1="10" x2="10" y2="390" stroke="#d9b877" stroke-width="1"/>
    ${labels}
  </svg>`;
}

async function init() {
  // Tab switching (+ hash support e.g. #tab-panchang)
  const activateTab = (tabId) => {
    const btn = $(`.atl-tab[data-tab="${tabId}"]`);
    const panel = $(`#${tabId}`);
    if (!btn || !panel) return;
    $$('.atl-tab').forEach((b) => b.classList.remove('is-active'));
    $$('.atl-panel').forEach((p) => p.classList.remove('is-active'));
    btn.classList.add('is-active');
    panel.classList.add('is-active');
  };
  $$('.atl-tab').forEach((btn) => btn.addEventListener('click', () => activateTab(btn.dataset.tab)));
  if (location.hash && location.hash.startsWith('#tab-')) activateTab(location.hash.slice(1));

  // Aaj Ka Panchang Tab
  const pan = getDailyPanchang(new Date());
  const panOut = $('#panchangOutput');
  if (panOut) {
    panOut.innerHTML = `
      <div class="atl-grid-2">
        <div class="atl-card-box">
          <h3>Samvat, Maas &amp; Tithi</h3>
          <p><strong>Dinank (Date):</strong> ${pan.dateStr} (${pan.vara})</p>
          <p><strong>Vikram Samvat:</strong> ${pan.vikramSamvat} &bull; <strong>Shaka:</strong> ${pan.shakaSamvat}</p>
          <p><strong>Ayana:</strong> ${pan.ayana} &bull; <strong>Ritu:</strong> ${pan.ritu}</p>
          <p><strong>Maas &amp; Paksha:</strong> ${pan.maas} ${pan.paksha}</p>
          <p><strong>Tithi:</strong> ${pan.tithi}</p>
          <p><strong>Nakshatra:</strong> ${pan.nakshatra} &bull; <strong>Yoga:</strong> ${pan.yoga}</p>
          <p><strong>Chandra Rashi:</strong> ${pan.chandraRashi}</p>
        </div>
        <div class="atl-card-box">
          <h3>Shubh Muhurta &amp; Rahu Kaal</h3>
          <p><strong>Suryodaya:</strong> ${pan.sunrise} &bull; <strong>Suryast:</strong> ${pan.sunset}</p>
          <p><strong>Brahma Muhurta:</strong> ${pan.brahmaMuhurta}</p>
          <p><strong>Abhijit Muhurta:</strong> ${pan.abhijitMuhurta}</p>
          <p><strong>Nishita Muhurta:</strong> ${pan.nishitaMuhurta}</p>
          <p><strong>Rahu Kaal:</strong> ${pan.rahuKaal}</p>
          <p><strong>Disha Shool:</strong> ${pan.dishaShool} disha</p>
          <button type="button" id="pCopyWaBtn" class="atl-action-btn" style="margin-top:12px;">Copy for WhatsApp</button>
        </div>
      </div>`;
    $('#pCopyWaBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(formatPanchangWhatsApp(pan));
        $('#pCopyWaBtn').textContent = 'Copied for WhatsApp!';
      } catch {}
    });
  }

  // 1. Jyotish: Cities + Kundali + Reference Library
  try {
    const [cities, refData] = await Promise.all([
      loadJSON('/assets/data/indian_cities.json'),
      loadJSON('/assets/data/jyotish_reference.json')
    ]);
    const cityList = $('#kCityList');
    const cityInput = $('#kCityInput');
    const latInput = $('#kLat');
    const lonInput = $('#kLon');
    cityList.innerHTML = cities.map((c) => `<option value="${c.city}, ${c.state}">`).join('');

    const findCity = (val) => {
      const q = (val || '').toLowerCase();
      return cities.find((x) => `${x.city}, ${x.state}`.toLowerCase() === q || x.city.toLowerCase() === q);
    };
    cityInput.addEventListener('change', () => {
      const match = findCity(cityInput.value);
      if (match) {
        latInput.value = match.lat;
        lonInput.value = match.lon;
      }
    });

    $('#kForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const c = findCity(cityInput.value) || cities[0];
      const lat = parseFloat(latInput.value) || c.lat;
      const lon = parseFloat(lonInput.value) || c.lon;
      const res = calculateKundali({
        name: $('#kName').value || 'Seeker',
        date: $('#kDate').value,
        time: $('#kTime').value,
        lat,
        lon,
        tz: c.tz
      });
      const nowY = new Date().getFullYear();
      $('#kOutput').innerHTML = `
        <div style="margin:16px 0 0;display:flex;justify-content:flex-end;">
          <button type="button" id="kPrintBtn" class="atl-action-btn" style="padding:8px 16px;font-size:0.9rem;">Print / Save PDF</button>
        </div>
        <div class="atl-grid-2">
          <div class="atl-card-box">
            <h3 style="text-align:center;margin-bottom:12px;">Lagna Chart (D-1)</h3>
            ${renderNorthIndianSVG(res.houses)}
          </div>
          <div class="atl-card-box">
            <h3 style="text-align:center;margin-bottom:12px;">Navamsha Chart (D-9)</h3>
            ${renderNorthIndianSVG(res.navamsha.houses)}
          </div>
        </div>
        <div class="atl-grid-2">
          <div class="atl-card-box">
            <h3>Core Details &amp; Avkahada Chakra — ${res.name}</h3>
            <p><strong>Lagna (Ascendant):</strong> ${res.lagna.sign} (${res.lagna.deg}°) &bull; Lord: ${res.avkahada.lagnaLord}</p>
            <p><strong>Moon Sign (Rashi):</strong> ${res.moon.sign} (${res.moon.deg}°) &bull; Lord: ${res.avkahada.rashiLord}</p>
            <p><strong>Sun Sign:</strong> ${res.sun.sign} (${res.sun.deg}°)</p>
            <p><strong>Nakshatra:</strong> ${res.nakshatra.name} (Pada ${res.nakshatra.pada}, Lord: ${res.nakshatra.lord})</p>
            <p><strong>Panchang:</strong> ${res.avkahada.paksha} ${res.avkahada.tithi}</p>
            <p><strong>Avkahada:</strong> Varna: ${res.avkahada.varna} &bull; Gana: ${res.avkahada.gana} &bull; Nadi: ${res.avkahada.nadi} &bull; Paya: ${res.avkahada.paya} &bull; Yoni: ${res.avkahada.yoni}</p>
            <p><strong>Shani Sade Sati:</strong> ${res.sadeSati.active ? `<span style="color:#d9b877;">${res.sadeSati.phase}</span>` : res.sadeSati.phase}</p>
          </div>
          <div class="atl-card-box">
            <h3>Dosha Analysis</h3>
            <p><strong>Manglik / Mangal Dosha:</strong> ${res.doshas.manglik.present ? 'Present' : 'Not Present'} — ${res.doshas.manglik.summary}</p>
            <p><strong>Kalsarpa Dosha:</strong> ${res.doshas.kalsarpa.present ? 'Present' : 'Not Present'} — ${res.doshas.kalsarpa.summary}</p>
            <h4 style="color:#d9b877;margin-top:16px;">Vimshottari Mahadasha &amp; Antardasha</h4>
            <div style="max-height:220px;overflow-y:auto;">
              ${res.dashas.map((d) => {
                const isCur = nowY >= d.startYear && nowY <= d.endYear;
                return `<details style="margin-bottom:6px;" ${isCur ? 'open' : ''}>
                  <summary style="cursor:pointer;${isCur ? 'color:#d9b877;font-weight:600;' : ''}"><strong>${d.lord}</strong>: ${d.startYear} – ${d.endYear} (${d.years} yrs) ${isCur ? '(Current)' : ''}</summary>
                  <ul style="padding-left:18px;margin:4px 0;font-size:0.9rem;">
                    ${d.antardashas.map((a) => {
                      const isSub = isCur && nowY >= a.startYear && nowY <= a.endYear;
                      return `<li style="${isSub ? 'color:#d9b877;font-weight:600;' : ''}">${d.lord} / ${a.lord}: ${a.startYear} – ${a.endYear} ${isSub ? '←' : ''}</li>`;
                    }).join('')}
                  </ul>
                </details>`;
              }).join('')}
            </div>
          </div>
        </div>
        <div class="atl-card-box" style="margin-top:20px;overflow-x:auto;">
          <h3>Planetary Positions (Lahiri Ayanamsha: ${res.ayanamsha}°)</h3>
          <table style="width:100%;border-collapse:collapse;font-size:0.95rem;">
            <thead><tr style="border-bottom:1px solid rgba(217,184,119,0.3);color:#d9b877;text-align:left;">
              <th style="padding:8px;">Planet</th><th style="padding:8px;">Sign</th><th style="padding:8px;">Degree</th><th style="padding:8px;">Nakshatra</th><th style="padding:8px;">Pada</th><th style="padding:8px;">House</th><th style="padding:8px;">Dignity</th>
            </tr></thead>
            <tbody>
              <tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
                <td style="padding:8px;"><strong>Lagna</strong></td><td style="padding:8px;">${res.lagna.sign}</td><td style="padding:8px;">${res.lagna.deg}°</td><td style="padding:8px;">${res.lagna.nakshatra}</td><td style="padding:8px;">${res.lagna.pada}</td><td style="padding:8px;">1</td><td style="padding:8px;">—</td>
              </tr>
              ${res.planets.map((p) => `<tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
                <td style="padding:8px;"><strong>${p.name} (${p.code})${p.retrograde ? ' [R]' : ''}</strong></td><td style="padding:8px;">${p.sign}</td><td style="padding:8px;">${p.deg}°</td><td style="padding:8px;">${p.nakshatra}</td><td style="padding:8px;">${p.pada}</td><td style="padding:8px;">${p.house}</td><td style="padding:8px;">${p.dignity}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="atl-grid-2">
          <div class="atl-card-box" style="overflow-x:auto;">
            <h3>Ashtakvarga Bindu Totals</h3>
            <table style="width:100%;border-collapse:collapse;font-size:0.9rem;">
              <thead><tr style="border-bottom:1px solid rgba(217,184,119,0.3);color:#d9b877;text-align:left;"><th style="padding:6px;">Sign</th><th style="padding:6px;">Bindus</th></tr></thead>
              <tbody>${res.ashtakvarga.map((a) => `<tr style="border-bottom:1px solid rgba(255,255,255,0.06);"><td style="padding:6px;">${a.signNum}. ${a.sign}</td><td style="padding:6px;">${a.bindus}</td></tr>`).join('')}</tbody>
            </table>
          </div>
          <div class="atl-card-box" style="overflow-x:auto;">
            <h3>Bhava Chalit Table</h3>
            <table style="width:100%;border-collapse:collapse;font-size:0.9rem;">
              <thead><tr style="border-bottom:1px solid rgba(217,184,119,0.3);color:#d9b877;text-align:left;"><th style="padding:6px;">Bhava</th><th style="padding:6px;">Sign</th><th style="padding:6px;">Mid Degree</th></tr></thead>
              <tbody>${res.chalit.map((ch) => `<tr style="border-bottom:1px solid rgba(255,255,255,0.06);"><td style="padding:6px;">${ch.bhava}</td><td style="padding:6px;">${ch.sign}</td><td style="padding:6px;">${ch.midDeg}°</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`;
      $('#kPrintBtn').addEventListener('click', () => window.print());
    });

    const renderRef = (kind) => {
      const items = refData[kind] || [];
      $('#jRefGrid').innerHTML = items.map((item, idx) => `
        <details class="atl-card-box" ${idx === 0 ? 'open' : ''}>
          <summary style="cursor:pointer;font-weight:600;color:#d9b877;">${item.num ? item.num + '. ' : ''}${item.name}</summary>
          <p style="margin:8px 0 0;font-size:0.95rem;opacity:0.9;">${item.domain || item.nature || ('Lord: ' + item.lord)}</p>
        </details>`).join('');
    };
    renderRef('bhavas');
    $$('.atl-ref-btn').forEach((b) => b.addEventListener('click', () => {
      $$('.atl-ref-btn').forEach((x) => x.classList.remove('is-active'));
      b.classList.add('is-active');
      renderRef(b.dataset.ref);
    }));
  } catch (err) {
    $('#kOutput').innerHTML = `<p style="color:#d9b877;">Unable to load Jyotish data. Please refresh.</p>`;
  }

  // 2. Vastu Compass & Checklist
  try {
    const vastu = await loadJSON('/assets/data/vastu_directions.json');
    const byDir = Object.fromEntries(vastu.map((v) => [v.dir, v]));
    const showDir = (dir) => {
      const d = byDir[dir];
      if (!d) return;
      $('#vDetail').innerHTML = `
        <h3>${d.dir} — ${d.sanskrit}</h3>
        <p><strong>Element:</strong> ${d.element} &bull; <strong>Deity:</strong> ${d.deity}</p>
        <p><strong>Ideal Placement:</strong> ${d.ideal}</p>
        <p><strong>Practical Tip:</strong> ${d.tip}</p>`;
    };
    showDir('NE');
    $$('.atl-dir-btn').forEach((b) => b.addEventListener('click', () => {
      $$('.atl-dir-btn').forEach((x) => x.classList.remove('is-active'));
      b.classList.add('is-active');
      showDir(b.dataset.dir);
    }));

    const saved = JSON.parse(localStorage.getItem('atl_vastu_checklist') || '{}');
    $$('.atl-vastu-check').forEach((cb) => {
      cb.checked = !!saved[cb.dataset.key];
      cb.addEventListener('change', () => {
        saved[cb.dataset.key] = cb.checked;
        localStorage.setItem('atl_vastu_checklist', JSON.stringify(saved));
      });
    });

    // 9-Zone Vastu Score Room Selector
    const zones = [
      ['NW', 'North-West (Vayavya)'], ['N', 'North (Uttara)'], ['NE', 'North-East (Ishanya)'],
      ['W', 'West (Paschima)'], ['Center', 'Center (Brahmasthan)'], ['E', 'East (Purva)'],
      ['SW', 'South-West (Nairutya)'], ['S', 'South (Dakshina)'], ['SE', 'South-East (Agni)']
    ];
    const rooms = ['None', 'Prayer Room (Puja)', 'Kitchen', 'Master Bedroom', 'Living Room', 'Study', 'Dining', 'Guest Room', 'Bathroom / Toilet', 'Main Entrance', 'Heavy Storage', 'Open / Brahmasthan'];
    const savedZones = JSON.parse(localStorage.getItem('atl_vastu_zones') || '{}');
    $('#vRoomGrid').innerHTML = zones.map(([k, label]) => `
      <div class="atl-field">
        <label for="vz_${k}">${label}</label>
        <select id="vz_${k}" class="atl-zone-sel" data-zone="${k}">
          ${rooms.map((r) => `<option value="${r}" ${savedZones[k] === r ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>`).join('');

    $('#vScoreBtn').addEventListener('click', () => {
      const zoneMap = {};
      $$('.atl-zone-sel').forEach((s) => { zoneMap[s.dataset.zone] = s.value; });
      localStorage.setItem('atl_vastu_zones', JSON.stringify(zoneMap));
      const res = calculateVastuScore(zoneMap);
      if (!res.selectedCount) {
        $('#vScoreOutput').innerHTML = `<p style="color:#d9b877;">Please select at least one room to calculate your Vastu score.</p>`;
        return;
      }
      const flagged = res.breakdown.filter((b) => b.remedy);
      $('#vScoreOutput').innerHTML = `
        <div class="atl-flip-card" style="margin-top:12px;">
          <span class="atl-badge">Vastu Score: ${res.score}%</span>
          <ul style="padding-left:18px;margin:8px 0 0;">
            ${res.breakdown.map((b) => `<li><strong>${b.dir} (${b.room}):</strong> ${b.note}${b.remedy ? `<br><span style="color:#24484A;"><em>Remedy:</em> ${b.remedy}</span>` : ''}</li>`).join('')}
          </ul>
          ${flagged.length ? `<button type="button" id="vCopyBtn" class="atl-action-btn" style="margin-top:14px;padding:8px 16px;font-size:0.9rem;">Copy Vastu Report</button>` : ''}
        </div>`;
      const copyBtn = $('#vCopyBtn');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const text = `Astro Taro Life — Vastu Score: ${res.score}%\n` +
            flagged.map((b) => `- ${b.dir} (${b.room}): ${b.remedy}`).join('\n');
          try { await navigator.clipboard.writeText(text); copyBtn.textContent = 'Copied!'; } catch {}
        });
      }
    });
  } catch (err) {
    $('#vDetail').innerHTML = `<p style="color:#d9b877;">Unable to load Vastu data.</p>`;
  }

  // 3. Tarot Reader & Life Path Calculator
  try {
    const deck = await loadJSON('/assets/data/tarot_deck.json');
    $('#tShuffleBtn').addEventListener('click', () => {
      const count = Number($('#tMode').value) || 1;
      const fan = $('#tFan');
      fan.innerHTML = Array.from({ length: 7 }, (_, i) => `<button type="button" class="atl-tarot-pick" data-idx="${i}">✦</button>`).join('');
      $$('.atl-tarot-pick', fan).forEach((btn) => {
        btn.addEventListener('click', () => {
          const drawn = drawTarotCards(deck, count);
          const labels = count === 3 ? ['Past', 'Present', 'Future'] : ['Guidance'];
          $('#tResults').innerHTML = drawn.map((c, i) => `
            <div class="atl-flip-card">
              <span class="atl-badge">${labels[i] || 'Card'} &bull; ${c.isReversed ? 'Reversed' : 'Upright'}</span>
              <h4>${c.name}</h4>
              <p><strong>Meaning:</strong> ${c.isReversed ? c.reversed : c.upright}</p>
              ${count === 1 && $('#tMode').selectedOptions[0].text.includes('Yes/No') ? `<p><strong>Oracle:</strong> ${c.yesNo}</p>` : ''}
              <p style="font-style:italic;margin-bottom:0;">“${c.prompt}”</p>
            </div>`).join('');
        });
      });
    });
  } catch (err) {
    $('#tResults').innerHTML = `<p style="color:#d9b877;">Unable to load Tarot deck.</p>`;
  }

  $('#lpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const res = calculateLifePath($('#lpDate').value);
      $('#lpOutput').innerHTML = `
        <div class="atl-flip-card" style="margin-top:16px;">
          <span class="atl-badge">Life Path ${res.number}</span>
          <h4>${res.card}</h4>
          <p style="margin-bottom:0;"><strong>Strengths:</strong> ${res.strengths}</p>
        </div>`;
    } catch (err) {
      $('#lpOutput').innerHTML = `<p style="color:#d9b877;">Please enter a valid Date of Birth.</p>`;
    }
  });
}

init();
