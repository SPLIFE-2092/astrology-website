/* Astro Taro Life - Nityakram Puja Prakash UI */
import { filterPujas } from './atl-tools-engine.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

async function init() {
  const listEl = $('#pList');
  try {
    const res = await fetch('/assets/data/puja_library.json');
    if (!res.ok) throw new Error('Failed to load puja library');
    const pujas = await res.json();

    let activeCat = 'all';
    const bookmarks = JSON.parse(localStorage.getItem('atl_puja_bookmarks') || '{}');

    const render = () => {
      const q = $('#pSearch').value || '';
      const filtered = filterPujas(pujas, q, activeCat);
      if (!filtered.length) {
        listEl.innerHTML = `<p style="color:#d9b877;text-align:center;">No matching puja found. Try another keyword.</p>`;
        return;
      }
      listEl.innerHTML = filtered.map((p, idx) => `
        <details id="${p.id}" class="atl-card-box" style="margin-bottom:14px;" ${idx === 0 ? 'open' : ''}>
          <summary style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <span style="font-family:'Marcellus',serif;color:#d9b877;font-size:1.25rem;">${p.title}</span>
            <span style="font-size:0.85rem;opacity:0.85;">${p.duration}</span>
          </summary>
          <div style="margin-top:14px;line-height:1.7;">
            <p style="font-size:1.15rem;color:#f3ece0;background:rgba(217,184,119,0.08);padding:12px 14px;border-left:3px solid #d9b877;border-radius:6px;">${p.sanskrit}</p>
            <p><strong>Hinglish:</strong> <em>${p.hinglish}</em></p>
            <p><strong>Meaning:</strong> ${p.meaning}</p>
            <p><strong>Samagri:</strong> ${p.samagri.join(' • ')}</p>
            <p style="margin-bottom:4px;"><strong>Vidhi (Steps):</strong></p>
            <ol style="padding-left:20px;margin-top:0;">
              ${p.steps.map((st) => `<li>${st}</li>`).join('')}
            </ol>
            <button type="button" class="atl-action-btn atl-bm-btn" data-id="${p.id}" style="padding:6px 14px;font-size:0.85rem;">
              ${bookmarks[p.id] ? '★ Saved in Daily List' : '☆ Save to Daily List'}
            </button>
          </div>
        </details>`).join('');

      $$('.atl-bm-btn', listEl).forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          bookmarks[id] = !bookmarks[id];
          localStorage.setItem('atl_puja_bookmarks', JSON.stringify(bookmarks));
          btn.textContent = bookmarks[id] ? '★ Saved in Daily List' : '☆ Save to Daily List';
        });
      });
    };

    $$('.atl-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.atl-tab').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        activeCat = btn.dataset.cat;
        render();
      });
    });

    $('#pSearch').addEventListener('input', render);
    render();
  } catch (err) {
    listEl.innerHTML = `<p style="color:#d9b877;">Unable to load Nityakram Puja Library. Please refresh.</p>`;
  }

  // Lazy-loaded 22-Chapter Hindi + Hinglish Reader
  const chContainer = $('#pChapters');
  if (chContainer) {
    try {
      const idxRes = await fetch('/assets/data/puja_chapters/index.json');
      if (!idxRes.ok) throw new Error('Failed to load chapter index');
      const chapters = await idxRes.json();
      const cache = {};
      let activeLang = 'hindi';

      const renderChapterBody = (ch, bodyEl) => {
        const paras = ch[activeLang] || ch.hindi || [];
        bodyEl.innerHTML = paras.map((p) => `<p style="margin:0 0 12px;line-height:1.75;">${p}</p>`).join('');
      };

      chContainer.innerHTML = chapters.map((c) => {
        const numPad = String(c.num).padStart(2, '0');
        return `<details class="atl-card-box atl-ch-item" data-file="${c.file}" style="margin-bottom:12px;">
          <summary style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <span style="font-family:'Marcellus',serif;color:#d9b877;font-size:1.1rem;">${numPad}. ${c.title}</span>
            <a href="/puja/chapter-${numPad}/" style="font-size:0.85rem;color:#d9b877;white-space:nowrap;" onclick="event.stopPropagation();">Open Page &rarr;</a>
          </summary>
          <div class="atl-ch-body" style="margin-top:12px;color:#f3ece0;"><p style="opacity:0.75;">Loading chapter...</p></div>
        </details>`;
      }).join('');

      $$('.atl-ch-item', chContainer).forEach((det) => {
        det.addEventListener('toggle', async () => {
          if (!det.open) return;
          const file = det.dataset.file;
          const bodyEl = $('.atl-ch-body', det);
          if (!cache[file]) {
            try {
              const r = await fetch(`/assets/data/puja_chapters/${file}`);
              cache[file] = await r.json();
            } catch {
              bodyEl.innerHTML = `<p style="color:#d9b877;">Failed to load chapter.</p>`;
              return;
            }
          }
          renderChapterBody(cache[file], bodyEl);
        });
      });

      $$('[data-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          $$('[data-lang]').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          activeLang = btn.dataset.lang;
          $$('.atl-ch-item[open]', chContainer).forEach((det) => {
            const ch = cache[det.dataset.file];
            if (ch) renderChapterBody(ch, $('.atl-ch-body', det));
          });
        });
      });
    } catch {
      chContainer.innerHTML = `<p style="color:#d9b877;">Unable to load chapters.</p>`;
    }
  }
}

init();
