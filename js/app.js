/* BidCars home page behaviour: vehicle search card and lot carousels. No dependencies. */
(function () {
  'use strict';

  var DATA = window.BIDCARS_DATA;
  if (!DATA) return;

  /* ---------- helpers ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var initials = function (s) { return String(s).replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase(); };
  var icon = function (paths, cls) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24"' + (cls ? ' class="' + cls + '"' : '') + '>' + paths + '</svg>';
  };

  /* A make logo with an initials fallback (see MAKE_LOGOS in data.js). */
  var makeLogoUrl = function (name) {
    var file = DATA.MAKE_LOGOS && DATA.MAKE_LOGOS[name];
    return file ? DATA.MAKE_LOGO_BASE + file : 'assets/makes/' + slug(name) + '.png';
  };
  var makeLogo = function (name, size) {
    return '<span class="make-logo make-logo--' + size + '" aria-hidden="true">' + esc(initials(name)) +
      '<img data-optional src="' + esc(makeLogoUrl(name)) + '" alt="" loading="lazy"></span>';
  };

  /* Once an optional image has loaded, its parent hides the initials underneath it. */
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.hasAttribute('data-optional')) t.parentNode.classList.add('has-img');
  }, true);

  /* Optional images remove themselves when the file is missing, revealing the fallback underneath. */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.hasAttribute('data-optional')) t.remove();
  }, true);

  var yearsLabel = function (from, to, empty) {
    if (from && to) return from === to ? String(from) : from + ' – ' + to;
    if (from) return from + ' and newer';
    if (to) return 'Up to ' + to;
    return empty;
  };

  /* =====================================================================
     Search card
     ===================================================================== */
  var form = $('#search');
  if (form) initSearch(form);

  function initSearch(form) {
    var state = { type: 'auto', open: null, moreOpen: false, make: null, model: null, from: null, to: null, gen: null, q: '', mq: '', recent: DATA.RECENT.slice() };
    var tabsEl = $('#type-tabs', form);
    var recentEl = $('#recent', form);
    var ctaEl = $('#search-cta', form);
    var fields = {};
    $$('.field[data-field]', form).forEach(function (el) {
      fields[el.getAttribute('data-field')] = { root: el, btn: $('.field__btn', el), value: $('.field__value', el), clear: $('.field__clear', el), panel: $('.panel', el) };
    });

    var TYPE_ICONS = {
      auto: '<path d="M3 16v-3.500l2.2-4.600A2 2 0 0 1 7 7h10a2 2 0 0 1 1.8 1.100L21 12.500V16"/><path d="M3 13h18"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
      moto: '<circle cx="5.5" cy="16" r="3"/><circle cx="18.5" cy="16" r="3"/><path d="M5.5 16l4-6h5l4 6"/><path d="M14 6h3l1.5 4"/>',
      atv: '<circle cx="6" cy="16.5" r="2.5"/><circle cx="18" cy="16.5" r="2.5"/><path d="M3.5 13h17M7 13l2-4h6l2 4M11 9V6h3"/>',
      more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'
    };

    /* ----- vehicle type tabs and the More menu ----- */
    function renderTabs() {
      var moreSel = DATA.MORE_TYPES.filter(function (m) { return m[0] === state.type; })[0];
      var html = DATA.VEHICLE_TYPES.map(function (t) {
        return '<button type="button" class="tab" data-type="' + t[0] + '" aria-pressed="' + (state.type === t[0]) + '">' + icon(TYPE_ICONS[t[0]]) + esc(t[1]) + '</button>';
      }).join('');
      html += '<div class="more"><button type="button" class="tab" data-more aria-haspopup="true" aria-expanded="' + state.moreOpen + '" aria-pressed="' + !!moreSel + '">' +
        icon(TYPE_ICONS.more) + esc(moreSel ? moreSel[1] : 'More') + icon('<path d="M6 9l6 6 6-6"/>', 'tab__chev') + '</button>';
      if (state.moreOpen) {
        html += '<div class="menu pop" role="group" aria-label="More vehicle types">' + DATA.MORE_TYPES.map(function (m) {
          return '<button type="button" class="option" data-type="' + m[0] + '" aria-pressed="' + (state.type === m[0]) + '">' + esc(m[1]) + '</button>';
        }).join('') + '</div>';
      }
      tabsEl.innerHTML = html + '</div>';
    }

    tabsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      if (btn.hasAttribute('data-more')) { state.moreOpen = !state.moreOpen; closePanel(); }
      else { state.type = btn.getAttribute('data-type'); state.moreOpen = false; }
      renderTabs();
      if (state.moreOpen) { var first = $('.menu .option', tabsEl); if (first) first.focus(); }
    });

    /* ----- field buttons ----- */
    function renderFields() {
      var hasYear = !!(state.from || state.to);
      var set = function (key, text, filled) {
        var f = fields[key];
        f.value.textContent = text;
        f.value.setAttribute('data-empty', String(!filled));
        f.clear.hidden = !filled;
        f.root.classList.toggle('is-filled', filled);
        f.btn.setAttribute('aria-expanded', String(state.open === key));
      };
      set('make', state.make || 'All makes', !!state.make);
      set('model', state.model || (state.make ? 'All models' : 'Any model'), !!state.model);
      set('year', yearValue('Any year'), hasYear);
      ctaEl.textContent = (state.make || hasYear) ? 'Show vehicles' : 'Show ' + DATA.TOTAL + ' vehicles';
    }

    function openPanel(key) {
      state.open = state.open === key ? null : key;
      state.q = ''; state.mq = ''; state.moreOpen = false;
      renderTabs(); renderFields(); renderPanels(true);
    }
    function closePanel() {
      if (!state.open) return;
      state.open = null;
      renderFields(); renderPanels(true);
    }

    Object.keys(fields).forEach(function (key) {
      fields[key].btn.addEventListener('click', function () { openPanel(key); });
      fields[key].clear.addEventListener('click', function () {
        if (key === 'make') { state.make = null; state.model = null; state.gen = null; }
        if (key === 'model') { state.model = null; state.gen = null; }
        if (key === 'year') { state.from = null; state.to = null; state.gen = null; }
        renderFields(); renderPanels(true);
      });
    });

    /* ----- panels ----- */
    var SEARCH_ICON = icon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>');

    function makeOption(name) {
      return '<button type="button" class="option option--make" data-make="' + esc(name) + '" aria-pressed="' + (state.make === name) + '">' + makeLogo(name, 28) + '<span>' + esc(name) + '</span></button>';
    }

    function makeBody() {
      var q = state.q.trim().toLowerCase();
      if (q) {
        var hits = DATA.MAKES.filter(function (n) { return n.toLowerCase().indexOf(q) !== -1; });
        if (!hits.length) return '<p class="panel__empty">No makes match “' + esc(state.q) + '”. Try the VIN or lot search instead.</p>';
        return '<div><div class="panel__title">' + hits.length + (hits.length === 1 ? ' make matches' : ' makes match') + '</div><div class="list-3">' + hits.map(makeOption).join('') + '</div></div>';
      }
      var groups = {};
      DATA.MAKES.forEach(function (n) { var k = n[0].toUpperCase(); (groups[k] = groups[k] || []).push(n); });
      return '<div><div class="panel__title">Popular brands</div><div class="tiles">' + DATA.POPULAR.map(function (n) {
        return '<button type="button" class="tile" data-make="' + esc(n) + '" aria-pressed="' + (state.make === n) + '">' + makeLogo(n, 40) + '<span>' + esc(n) + '</span></button>';
      }).join('') + '</div></div><div><div class="panel__title">All makes A–Z</div>' + Object.keys(groups).sort().map(function (k) {
        return '<div class="az-group"><span class="az-group__letter">' + k + '</span><div class="az-group__items">' + groups[k].map(makeOption).join('') + '</div></div>';
      }).join('') + '</div>';
    }

    function modelBody() {
      var md = DATA.MODELS[state.make];
      var mq = state.mq.trim().toLowerCase();
      var html = '';
      if (md && !mq) {
        html += '<div><div class="panel__title">Most searched</div><div class="pills">' + md.pop.map(function (m) {
          return '<button type="button" class="pill" data-model="' + esc(m) + '" aria-pressed="' + (state.model === m) + '">' + esc(m) + '</button>';
        }).join('') + '</div></div>';
      }
      var names = md ? md.all.filter(function (m) { return m.toLowerCase().indexOf(mq) !== -1; }) : [];
      html += '<div><div class="panel__title">All models</div><div class="list-2">';
      if (!mq) html += '<button type="button" class="option" data-model="" aria-pressed="' + (state.model === null) + '">All ' + esc(state.make) + ' models</button>';
      html += names.map(function (m) {
        return '<button type="button" class="option" data-model="' + esc(m) + '" aria-pressed="' + (state.model === m) + '">' + esc(m) + '</button>';
      }).join('') + '</div>';
      if (!md) html += '<p class="panel__empty">The model list for ' + esc(state.make) + ' loads from the catalog.</p>';
      else if (!names.length) html += '<p class="panel__empty">No models match “' + esc(state.mq) + '”.</p>';
      return html + '</div>';
    }

    function yearList(kind) {
      var cur = kind === 'from' ? state.from : state.to;
      var out = '';
      for (var y = 2027; y >= 1960; y--) out += '<button type="button" class="option" data-' + kind + '="' + y + '" aria-pressed="' + (cur === y) + '">' + y + '</button>';
      return out;
    }

    var PRESETS = [['2024 and newer', 2024, null], ['2020 – 2023', 2020, 2023], ['2015 – 2019', 2015, 2019], ['Classics · before 1980', null, 1979]];

    /* generations of the chosen make and model, or [] */
    function generations() {
      var byMake = DATA.GENERATIONS && DATA.GENERATIONS[state.make];
      return (state.model && byMake && byMake[state.model]) || [];
    }
    /* a hand-picked year range keeps the generation only while it stays inside it */
    function syncGen() {
      var g = generations().filter(function (x) { return x[0] === state.gen; })[0];
      if (!g || !state.from || !state.to || state.from < g[1] || state.to > g[2]) state.gen = null;
    }
    function yearValue(empty) {
      var years = yearsLabel(state.from, state.to, empty);
      return state.gen ? years + ' · ' + state.gen : years;
    }

    function panelHtml(key) {
      if (key === 'make') {
        return '<div class="panel__head"><label class="panel__search">' + SEARCH_ICON + '<input type="text" data-q aria-label="Search makes" placeholder="Search among ' + DATA.MAKES.length + ' makes" value="' + esc(state.q) + '"></label></div>' +
          '<div class="panel__body" data-body>' + makeBody() + '</div>';
      }
      if (key === 'model') {
        if (!state.make) {
          return '<div class="panel__body"><div><div class="panel__row"><strong>Pick a make first</strong></div><p style="margin-top:4px;font-size:14px;color:var(--muted)">Models are listed per brand. Start with a popular one:</p></div>' +
            '<div class="tiles tiles--4">' + DATA.POPULAR.slice(0, 8).map(function (n) {
              return '<button type="button" class="tile" data-make="' + esc(n) + '">' + makeLogo(n, 40) + '<span>' + esc(n) + '</span></button>';
            }).join('') + '</div></div>';
        }
        return '<div class="panel__head"><div class="panel__row">' + makeLogo(state.make, 28) + '<strong>' + esc(state.make) + ' models</strong><button type="button" class="link-btn" data-change-make>Change make</button></div>' +
          '<label class="panel__search">' + SEARCH_ICON + '<input type="text" data-mq aria-label="Search models" placeholder="Search ' + esc(state.make) + ' models" value="' + esc(state.mq) + '"></label></div>' +
          '<div class="panel__body" data-body>' + modelBody() + '</div>';
      }
      var gens = generations();
      var quick = gens.length
        ? '<div class="panel__title">' + esc(state.make + ' ' + state.model) + ' generations</div><div class="pills">' + gens.map(function (g, i) {
            return '<button type="button" class="pill pill--gen" data-gen="' + i + '" aria-pressed="' + (state.gen === g[0]) + '">' + esc(g[0]) + '<small>' + g[1] + ' – ' + g[2] + '</small></button>';
          }).join('') + '</div>'
        : '<div class="panel__title">Quick pick</div><div class="pills">' + PRESETS.map(function (p, i) {
            return '<button type="button" class="pill" data-preset="' + i + '" aria-pressed="' + (state.from === p[1] && state.to === p[2]) + '">' + esc(p[0]) + '</button>';
          }).join('') + '</div>';
      return '<div class="panel__head"><div>' + quick + '</div></div>' +
        '<div class="years"><div><h3>From</h3><div class="years__list">' + yearList('from') + '</div></div><div><h3>To</h3><div class="years__list">' + yearList('to') + '</div></div></div>' +
        '<div class="panel__foot"><button type="button" class="btn btn--quiet" data-reset>Reset</button><button type="button" class="btn btn--primary" data-apply>Apply · ' + esc(yearValue('Any year')) + '</button></div>';
    }

    /* full = rebuild the open panel; otherwise only refresh its scrolling body so typing keeps focus */
    function renderPanels(full) {
      Object.keys(fields).forEach(function (key) {
        var p = fields[key].panel;
        var isOpen = state.open === key;
        if (!isOpen) { p.hidden = true; p.innerHTML = ''; p.classList.remove('pop'); return; }
        if (full || p.hidden) {
          var tops = $$('.years__list', p).map(function (l) { return l.scrollTop; });
          var wasHidden = p.hidden;
          p.innerHTML = panelHtml(key);
          p.hidden = false;
          if (wasHidden) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
          $$('.years__list', p).forEach(function (l, i) { if (tops[i]) l.scrollTop = tops[i]; });
          var input = $('input', p);
          if (input && wasHidden) { try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); } }
        } else {
          var body = $('[data-body]', p);
          if (body) body.innerHTML = key === 'make' ? makeBody() : modelBody();
        }
      });
    }

    form.addEventListener('input', function (e) {
      if (e.target.hasAttribute('data-q')) { state.q = e.target.value; renderPanels(false); }
      if (e.target.hasAttribute('data-mq')) { state.mq = e.target.value; renderPanels(false); }
    });

    form.addEventListener('click', function (e) {
      var b = e.target.closest('.panel button');
      if (!b) return;
      if (b.hasAttribute('data-make')) { state.make = b.getAttribute('data-make'); state.model = null; state.gen = null; state.open = 'model'; state.q = ''; state.mq = ''; }
      else if (b.hasAttribute('data-model')) { var picked = b.getAttribute('data-model') || null; if (picked !== state.model) state.gen = null; state.model = picked; state.open = 'year'; state.mq = ''; }
      else if (b.hasAttribute('data-change-make')) { state.open = 'make'; state.q = ''; }
      else if (b.hasAttribute('data-from')) { state.from = +b.getAttribute('data-from'); if (state.to && state.to < state.from) state.to = null; syncGen(); }
      else if (b.hasAttribute('data-to')) { state.to = +b.getAttribute('data-to'); if (state.from && state.from > state.to) state.from = null; syncGen(); }
      else if (b.hasAttribute('data-preset')) { var p = PRESETS[+b.getAttribute('data-preset')]; state.from = p[1]; state.to = p[2]; state.gen = null; }
      else if (b.hasAttribute('data-gen')) {
        var g = generations()[+b.getAttribute('data-gen')];
        if (state.gen === g[0]) { state.gen = null; state.from = null; state.to = null; }
        else { state.gen = g[0]; state.from = g[1]; state.to = g[2]; }
      }
      else if (b.hasAttribute('data-reset')) { state.from = null; state.to = null; state.gen = null; }
      else if (b.hasAttribute('data-apply')) { state.open = null; }
      else return;
      /* a different panel may be opening: hide all first so it animates in */
      Object.keys(fields).forEach(function (k) { if (k !== state.open) fields[k].panel.hidden = true; });
      renderFields(); renderPanels(true);
    });

    /* ----- recent searches ----- */
    function renderRecent() {
      if (!state.recent.length) { recentEl.innerHTML = '<span class="recent__empty">Searches you run will show up here.</span>'; return; }
      recentEl.innerHTML = state.recent.slice(0, 8).map(function (r, i) {
        return '<button type="button" class="chip" data-recent="' + i + '">' + makeLogo(r.make, 26) + esc(r.make + (r.model ? ' ' + r.model : '')) +
          '<small>' + esc(yearsLabel(r.from, r.to, 'All years') + (r.gen ? ' · ' + r.gen : '')) + '</small></button>';
      }).join('');
    }

    var drag = null, dragMoved = false;
    recentEl.addEventListener('mousedown', function (e) { drag = { x: e.clientX, left: recentEl.scrollLeft }; dragMoved = false; });
    window.addEventListener('mousemove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) { dragMoved = true; recentEl.classList.add('is-dragging'); }
      recentEl.scrollLeft = drag.left - dx;
    });
    window.addEventListener('mouseup', function () {
      if (!drag) return;
      drag = null; recentEl.classList.remove('is-dragging');
      setTimeout(function () { dragMoved = false; }, 0);
    });
    recentEl.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      var max = recentEl.scrollWidth - recentEl.clientWidth;
      var next = Math.max(0, Math.min(max, recentEl.scrollLeft + e.deltaY));
      if (next !== recentEl.scrollLeft) { recentEl.scrollLeft = next; e.preventDefault(); }
    }, { passive: false });
    recentEl.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-recent]');
      if (!chip || dragMoved) return;
      var r = state.recent[+chip.getAttribute('data-recent')];
      state.make = r.make; state.model = r.model; state.from = r.from; state.to = r.to; state.gen = r.gen || null; state.open = null;
      renderFields(); renderPanels(true);
    });

    /* ----- submit, outside click, Escape ----- */
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var vin = form.elements.vin.value.trim();
      if (!state.make && !vin) { if (state.open !== 'make') openPanel('make'); return; }
      if (state.make) {
        var same = function (r) { return r.make === state.make && r.model === state.model && r.from === state.from && r.to === state.to && (r.gen || null) === state.gen; };
        state.recent = [{ make: state.make, model: state.model, from: state.from, to: state.to, gen: state.gen }].concat(state.recent.filter(function (r) { return !same(r); })).slice(0, 8);
        renderRecent(); recentEl.scrollLeft = 0;
      }
      closePanel();
      form.dispatchEvent(new CustomEvent('bidcars:search', {
        bubbles: true,
        detail: { type: state.type, make: state.make, model: state.model, generation: state.gen, from: state.from, to: state.to, vin: vin, copart: form.elements.copart.checked, iaai: form.elements.iaai.checked, archived: form.elements.archived.checked }
      }));
    });

    /* Handlers above may re-render the clicked element, so test the original event path, not the live DOM. */
    var clickedInside = function (e, selector) {
      var path = e.composedPath ? e.composedPath() : [e.target];
      return path.some(function (n) { return n.nodeType === 1 && n.matches(selector); });
    };
    document.addEventListener('click', function (e) {
      if (state.moreOpen && !clickedInside(e, '.more')) { state.moreOpen = false; renderTabs(); }
      if (state.open && !clickedInside(e, '.field[data-field]')) closePanel();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (state.open) { var btn = fields[state.open].btn; closePanel(); btn.focus(); }
      else if (state.moreOpen) { state.moreOpen = false; renderTabs(); var m = $('[data-more]', tabsEl); if (m) m.focus(); }
    });

    /* another part of the page (the Popular makes grid) can preselect a vehicle type and make */
    document.addEventListener('bidcars:pick-make', function (e) {
      state.type = e.detail.type || state.type;
      state.make = e.detail.make; state.model = null; state.gen = null; state.from = null; state.to = null;
      state.moreOpen = false; state.q = ''; state.mq = '';
      Object.keys(fields).forEach(function (k) { fields[k].panel.hidden = true; });
      state.open = 'model';
      renderTabs(); renderFields(); renderPanels(true);
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });

    renderTabs(); renderFields(); renderRecent();
  }

  /* =====================================================================
     Lot sections
     ===================================================================== */
  var sectionsEl = $('#lot-sections');
  if (sectionsEl) initLots(sectionsEl);

  function initLots(root) {
    var t0 = Date.now();
    var favs = {};
    var period = 'today';

    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var fmt = function (t) {
      var d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
      return d > 0 ? d + 'd ' + h + 'h ' + pad(m) + 'm' : h + 'h ' + pad(m) + 'm ' + pad(s) + 's';
    };
    var leftOf = function (lot) { return lot.left - Math.floor((Date.now() - t0) / 1000); };

    var ICON = {
      clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>',
      heart: '<path d="M12 20s-7-4.4-9.2-8.600C1.4 8.6 3 5 6.5 5c2 0 3.3 1.1 4 2.200h3C14.2 6.1 15.5 5 17.5 5 21 5 22.6 8.6 21.2 11.4 19 15.6 12 20 12 20z"/>',
      prev: '<path d="M15 6l-6 6 6 6"/>', next: '<path d="M9 6l6 6-6 6"/>',
      pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
      gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/>',
      fuel: '<path d="M5 20V6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v14M4 20h11M5 11h9M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
      engine: '<path d="M7 9V6h5v3M4 12v4M4 14h3M7 9h9l3 3v5h-3l-2 2H9l-2-2z"/>',
      play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
      spin: '<path d="M21 11c0-2.2-4-4-9-4s-9 1.8-9 4 4 4 9 4"/><path d="M10 12l3 3-3 3"/>',
      car: '<path d="M3 16v-3.500l2.2-4.600A2 2 0 0 1 7 7h10a2 2 0 0 1 1.8 1.100L21 12.500V16"/><path d="M3 13h18"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
    };

    function lotCard(lot, sectionId) {
      var key = sectionId + '|' + lot.id;
      var sp = lot.title.indexOf(' ');
      var n = lot.photoCount;
      var photos = '', dots = '', arrows = '';
      if (n) {
        for (var i = 1; i <= n; i++) {
          photos += '<img src="assets/lots/' + lot.photoDir + '/' + i + '.jpg" alt="' + esc(lot.title) + ', photo ' + i + '" loading="lazy" decoding="async">';
          dots += '<button type="button" data-photo="' + (i - 1) + '" aria-label="Show photo ' + i + ' of ' + n + '"' + (i === 1 ? ' aria-current="true"' : '') + '></button>';
        }
        arrows = '<button type="button" class="lot__arrow lot__arrow--prev" data-step="-1" aria-label="Previous photo of ' + esc(lot.title) + '">' + icon(ICON.prev) + '</button>' +
          '<button type="button" class="lot__arrow lot__arrow--next" data-step="1" aria-label="Next photo of ' + esc(lot.title) + '">' + icon(ICON.next) + '</button>';
      } else {
        photos = '<div class="lot__noimg"><div>' + icon(ICON.car) + 'Photo coming soon</div></div>';
      }
      var badges = (lot.video ? '<span>' + icon(ICON.play) + 'Video</span>' : '') + (lot.view360 ? '<span>' + icon(ICON.spin) + '360°</span>' : '');
      var spec = function (ic, text) { return '<span>' + icon(ICON[ic]) + '<i>' + esc(text) + '</i></span>'; };
      return '<article class="lot" data-lot="' + lot.id + '" data-key="' + esc(key) + '" data-count="' + n + '" data-index="0">' +
        '<div class="lot__media"><div class="lot__track">' + photos + '</div>' + arrows +
        '<span class="lot__timer" data-timer>' + icon(ICON.clock) + '<span></span></span>' +
        '<button type="button" class="lot__fav" aria-pressed="' + !!favs[key] + '" aria-label="Add ' + esc(lot.title) + ' to watchlist">' + icon(ICON.heart) + '</button>' +
        (badges ? '<div class="lot__badges">' + badges + '</div>' : '') +
        (n ? '<div class="lot__dots">' + dots + '</div>' : '') + '</div>' +
        '<div class="lot__body"><a class="lot__title" href="#"><span>' + esc(lot.title.slice(0, sp)) + '</span> ' + esc(lot.title.slice(sp + 1)) + '</a>' +
        '<div class="lot__chips" data-chips></div>' +
        '<div class="lot__specs">' + spec('pin', lot.location) + spec('gauge', lot.odometer) + spec('fuel', lot.fuel) + spec('engine', lot.engine) + '</div>' +
        '<div class="lot__price" data-price></div></div></article>';
    }

    function sectionLots(sec) { return (sec.periods ? sec.periods[period] : sec.lots).map(function (id) { return DATA.LOTS[id]; }); }

    function render() {
      root.innerHTML = DATA.SECTIONS.map(function (sec) {
        return '<section class="lot-section" data-section="' + sec.id + '" aria-labelledby="sec-' + sec.id + '"><div class="lot-section__head">' +
          '<h2 id="sec-' + sec.id + '">' + esc(sec.title) + (sec.count ? '<span class="count">' + esc(sec.count) + '</span>' : '') + '</h2>' +
          (sec.periods ? '<select class="period" aria-label="Period for ' + esc(sec.title) + '"><option value="today">Today</option><option value="week">This week</option></select>' : '') +
          '<a class="see-all" href="#">See all' + icon(ICON.arrow) + '</a>' +
          '<div class="rail-nav"><button type="button" data-rail="-1" aria-label="Previous lots in ' + esc(sec.title) + '" disabled>' + icon(ICON.prev) + '</button>' +
          '<button type="button" data-rail="1" aria-label="Next lots in ' + esc(sec.title) + '">' + icon(ICON.next) + '</button></div></div>' +
          '<div class="rail" tabindex="0" aria-label="' + esc(sec.title) + ' lots">' + sectionLots(sec).map(function (l) { return lotCard(l, sec.id); }).join('') + '</div></section>';
      }).join('');
      $$('.rail', root).forEach(function (rail) { rail.addEventListener('scroll', function () { syncRail(rail); }, { passive: true }); syncRail(rail); });
      tick();
    }

    function syncRail(rail) {
      var nav = $$('[data-rail]', rail.parentNode);
      nav[0].disabled = rail.scrollLeft <= 2;
      nav[1].disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    }

    /* timers, status chips and prices depend on the time left, so they refresh together */
    function tick() {
      $$('.lot', root).forEach(function (card) {
        var lot = DATA.LOTS[card.getAttribute('data-lot')];
        var left = leftOf(lot), ended = left <= 0, urgent = !ended && left < 6 * 3600;
        var timer = $('[data-timer]', card);
        timer.lastChild.textContent = ended ? 'Auction ended' : (urgent ? 'Ends in ' : '') + fmt(left);
        timer.classList.toggle('is-urgent', urgent);
        var stateKey = ended ? 'ended' : 'live';
        if (card.getAttribute('data-state') === stateKey) return;
        card.setAttribute('data-state', stateKey);
        $('[data-chips]', card).innerHTML = '<span class="chip--' + lot.auction.toLowerCase() + '">' + esc(lot.auction) + '</span>' +
          (ended ? '<span class="chip--ended">Auction finished</span>'
            : '<span class="chip--damage">' + esc(lot.damage) + '</span><span class="' + (lot.run === 'Run & drive' ? 'chip--run' : 'chip--still') + '">' + esc(lot.run) + '</span>');
        $('[data-price]', card).innerHTML = '<div><small>' + (ended ? 'Final bid' : 'Current bid') + '</small><b' + (ended ? ' class="is-final"' : '') + '>' + esc(lot.bid) + '</b></div>' +
          (!ended && lot.buyNow ? '<div><small>Buy now</small><b class="is-buynow">' + esc(lot.buyNow) + '</b></div>' : '');
      });
    }

    function showPhoto(card, index) {
      var n = +card.getAttribute('data-count');
      if (!n) return;
      index = (index + n) % n;
      card.setAttribute('data-index', index);
      $('.lot__track', card).style.transform = 'translateX(-' + index * 100 + '%)';
      $$('.lot__dots button', card).forEach(function (d, i) { if (i === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }

    root.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var card = b.closest('.lot');
      if (b.hasAttribute('data-rail')) {
        var rail = $('.rail', b.closest('.lot-section'));
        var first = $('.lot', rail);
        rail.scrollBy({ left: +b.getAttribute('data-rail') * (first ? first.offsetWidth + 20 : 300), behavior: 'smooth' });
      } else if (card && b.hasAttribute('data-step')) {
        showPhoto(card, +card.getAttribute('data-index') + +b.getAttribute('data-step'));
      } else if (card && b.hasAttribute('data-photo')) {
        showPhoto(card, +b.getAttribute('data-photo'));
      } else if (card && b.classList.contains('lot__fav')) {
        var key = card.getAttribute('data-key');
        favs[key] = !favs[key];
        b.setAttribute('aria-pressed', String(favs[key]));
      }
    });

    root.addEventListener('change', function (e) {
      if (!e.target.classList.contains('period')) return;
      period = e.target.value;
      var section = e.target.closest('.lot-section');
      var sec = DATA.SECTIONS.filter(function (s) { return s.id === section.getAttribute('data-section'); })[0];
      var rail = $('.rail', section);
      rail.innerHTML = sectionLots(sec).map(function (l) { return lotCard(l, sec.id); }).join('');
      rail.scrollLeft = 0;
      syncRail(rail); tick();
    });

    window.addEventListener('resize', function () { $$('.rail', root).forEach(syncRail); });
    render();
    setInterval(tick, 1000);
  }

  /* =====================================================================
     Popular makes
     ===================================================================== */
  var makesTop = $('#makes-top');
  if (makesTop && DATA.POPULAR_MAKES) initMakes();

  function initMakes() {
    var TYPES = [['auto', 'Automobile'], ['moto', 'Motorcycle'], ['atv', 'ATV']];
    var section = $('#makes'), tabs = $('#makes-tabs'), rest = $('#makes-rest'), more = $('#makes-more');
    var type = 'auto', expanded = false;
    var num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
    var logo = function (name) {
      return '<span class="makes__logo" aria-hidden="true">' + esc(initials(name)) + '<img data-optional src="' + esc(makeLogoUrl(name)) + '" alt="" loading="lazy"></span>';
    };

    function render() {
      var all = DATA.POPULAR_MAKES[type];
      var featured = (DATA.FEATURED_MAKES && DATA.FEATURED_MAKES[type]) || [];
      var byName = {};
      all.forEach(function (m) { byName[m[0]] = m; });
      /* featured makes keep the alphabetical order of the full list */
      var top = all.filter(function (m) { return featured.indexOf(m[0]) !== -1; });
      var others = all.filter(function (m) { return featured.indexOf(m[0]) === -1; });

      tabs.innerHTML = TYPES.map(function (t) {
        return '<button type="button" data-type="' + t[0] + '" aria-pressed="' + (type === t[0]) + '">' + esc(t[1]) + '<small>' + DATA.POPULAR_MAKES[t[0]].length + '</small></button>';
      }).join('');
      makesTop.innerHTML = top.map(function (m) {
        return '<li><a class="makes__tile" href="#search" data-make="' + esc(m[0]) + '">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + ' lots</small></a></li>';
      }).join('');
      rest.innerHTML = others.map(function (m) {
        return '<li><a class="makes__row" href="#search" data-make="' + esc(m[0]) + '">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + '</small></a></li>';
      }).join('');
      rest.hidden = !others.length;
      /* small screens keep the A-Z list folded until asked for (the hiding itself is in the CSS) */
      rest.classList.toggle('is-collapsed', !expanded && others.length > 6);
      more.textContent = 'Show ' + others.length + ' more makes';
    }

    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      type = b.getAttribute('data-type'); expanded = false;
      render();
      var again = $('[data-type="' + type + '"]', tabs);
      if (again) again.focus();
    });
    more.addEventListener('click', function () { expanded = true; render(); });
    section.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-make]');
      if (!a) return;
      e.preventDefault();
      /* after this click has finished bubbling, so the search card's outside-click handler doesn't close the panel again */
      var detail = { type: type, make: a.getAttribute('data-make') };
      setTimeout(function () { document.dispatchEvent(new CustomEvent('bidcars:pick-make', { detail: detail })); }, 0);
    });
    render();
  }

  /* =====================================================================
     Logistics gallery and photo viewer
     ===================================================================== */
  var strip = $('#gallery-strip'), viewer = $('#viewer');
  /* ---- rolling counter: every digit is a reel that rolls down into place, like a mechanical counter ----
     reel.set(4463) rolls from the number shown before. { spin: true } gives each digit a full extra turn (first appearance). */
  function makeReel(el) {
    var shown = el.getAttribute('data-value') || '', still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var spaced = function (s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); };
    function set(value, opt) {
      var to = String(Math.round(value)), from = shown, spin = opt && opt.spin;
      shown = to; el.setAttribute('aria-label', spaced(to));
      if (still || !el.animate) { el.textContent = spaced(to); return; }
      while (from.length < to.length) from = ' ' + from;
      from = from.slice(from.length - to.length);
      el.textContent = '';
      for (var i = 0; i < to.length; i++) {
        if (i && (to.length - i) % 3 === 0) el.appendChild(document.createElement('i')).className = 'reel__gap';
        var slot = el.appendChild(document.createElement('span')), strip = slot.appendChild(document.createElement('span'));
        slot.className = 'reel__slot'; strip.className = 'reel__strip';
        var t = +to[i], isNew = from[i] === ' ', f = isNew ? 0 : +from[i];
        var steps = (t - f + 10) % 10; if (spin) steps += 10; else if (!steps && isNew) steps = 10;
        /* top of the strip is the final digit, the bottom is the one shown now; the strip slides down, so the numbers count up */
        for (var k = 0; k <= steps; k++) strip.appendChild(document.createElement('b')).textContent = (t - k + 100) % 10;
        if (!steps) continue;
        var a = strip.animate([{ transform: 'translateY(' + (-steps / (steps + 1) * 100) + '%)' }, { transform: 'translateY(0)' }],
          { duration: 1100 + steps * 55, delay: i * 90, easing: 'cubic-bezier(.2, .9, .25, 1)', fill: 'both' });
        if (isNew) slot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: i * 90, fill: 'both' });
        a.onfinish = (function (strip, t) { return function () { if (strip.isConnected) { strip.textContent = ''; strip.appendChild(document.createElement('b')).textContent = t; } }; })(strip, t);
      }
    }
    return { set: set };
  }

  /* ---- hero counter: vehicles delivered, with a period picker ---- */
  (function () {
    var el = document.getElementById('delivered'), btn = document.getElementById('delivered-btn'), menu = document.getElementById('delivered-menu'), list = DATA.DELIVERED;
    if (!el || !btn || !menu || !list || !list.length) return;
    var reel = makeReel(el), current = list[0], started = false;
    var paint = function () {
      btn.firstElementChild.textContent = current.label;
      menu.innerHTML = list.map(function (p) { return '<button type="button" role="option" data-period="' + esc(p.id) + '" aria-selected="' + (p === current) + '">' + esc(p.label.replace(/^in /, '')) + '</button>'; }).join('');
    };
    var open = function (on) { menu.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) { var s = menu.querySelector('[aria-selected="true"]'); if (s) s.focus(); } };
    paint();
    btn.addEventListener('click', function () { open(menu.hidden); });
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('[data-period]'); if (!b) return;
      current = list.filter(function (p) { return p.id === b.getAttribute('data-period'); })[0] || current;
      paint(); open(false); btn.focus(); reel.set(current.n);
    });
    menu.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(menu.children), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
    document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('.since')) open(false); });
    /* the first roll starts when the counter comes on screen */
    var start = function () { if (!started) { started = true; reel.set(current.n, { spin: true }); } };
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { threshold: 0.6 }); io.observe(el); } else start();
  })();

  /* ---- phone header: the menu opens full screen, the site search opens under the bar ---- */
  (function () {
    var head = $('.site-header'), menuBtn = document.getElementById('menu-toggle'), searchBtn = document.getElementById('search-toggle');
    if (!head || !menuBtn || !searchBtn) return;
    var set = function (menu, search) {
      head.classList.toggle('is-menu', menu); head.classList.toggle('is-search', search);
      menuBtn.setAttribute('aria-expanded', String(menu)); searchBtn.setAttribute('aria-expanded', String(search));
      menuBtn.setAttribute('aria-label', menu ? 'Close menu' : 'Menu');
      document.documentElement.classList.toggle('is-locked', menu);
    };
    menuBtn.addEventListener('click', function () { set(!head.classList.contains('is-menu'), false); });
    searchBtn.addEventListener('click', function () {
      var on = !head.classList.contains('is-search'); set(false, on);
      if (on) { var q = $('.site-search input'); if (q) q.focus(); }
    });
    document.getElementById('site-menu').addEventListener('click', function (e) { if (e.target.closest('a')) set(false, false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (head.classList.contains('is-menu') || head.classList.contains('is-search'))) { set(false, false); menuBtn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 760 && head.classList.contains('is-menu')) set(false, false); });
  })();

  /* footer: show the visitor's own time zone, e.g. "(UTC+01:00) Europe/Warsaw" */
  var tzBtn = document.getElementById('footer-tz');
  if (tzBtn) {
    try {
      var off = -new Date().getTimezoneOffset(), sign = off < 0 ? '-' : '+', abs = Math.abs(off);
      var zone = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').replace(/_/g, ' ');
      var text = '(UTC' + sign + ('0' + Math.floor(abs / 60)).slice(-2) + ':' + ('0' + (abs % 60)).slice(-2) + ')' + (zone ? ' ' + zone : '');
      tzBtn.firstChild.nodeValue = text + ' '; tzBtn.setAttribute('aria-label', 'Time zone: ' + text);
    } catch (e) { /* keep the generic label */ }
  }

  if (strip && viewer && DATA.GALLERY) initGallery();

  function initGallery() {
    var photos = DATA.GALLERY, current = 0, byPointer = false;
    var img = $('#viewer-img'), caption = $('#viewer-caption');
    var url = function (i) { return DATA.GALLERY_BASE + photos[i][0]; };
    var label = function (i) { return photos[i][1] || 'BidCars logistics photo'; };

    /* the photos twice: the second copy only exists to make the loop seamless, so it is hidden from assistive tech and the tab order */
    var group = function (copy) {
      return '<div class="slideshow__group"' + (copy ? ' aria-hidden="true"' : '') + '>' + photos.map(function (p, i) {
        return '<button type="button" class="photo" data-photo="' + i + '"' + (copy ? ' tabindex="-1"' : ' aria-label="Open photo: ' + esc(label(i)) + '"') + '>' +
          '<img src="' + esc(url(i)) + '" alt="" loading="lazy" decoding="async">' + (p[1] ? '<span class="photo__cap">' + esc(p[1]) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    };
    strip.innerHTML = '<div class="slideshow__track">' + group(false) + group(true) + '</div>';

    function show(i) {
      current = (i + photos.length) % photos.length;
      img.src = url(current);
      img.alt = label(current);
      caption.textContent = (photos[current][1] ? photos[current][1] + ' · ' : '') + (current + 1) + ' / ' + photos.length;
    }
    function open(i) {
      show(i);
      strip.classList.add('is-paused');
      if (typeof viewer.showModal === 'function') viewer.showModal(); else viewer.setAttribute('open', '');
    }
    /* a photo opened with the mouse shouldn't keep focus afterwards, or the slideshow would stay paused */
    viewer.addEventListener('close', function () {
      strip.classList.remove('is-paused');
      if (byPointer && strip.contains(document.activeElement)) document.activeElement.blur();
      byPointer = false;
    });

    strip.addEventListener('click', function (e) {
      var b = e.target.closest('[data-photo]');
      if (!b) return;
      byPointer = e.detail > 0;
      open(+b.getAttribute('data-photo'));
    });
    viewer.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && b.hasAttribute('data-step')) show(current + +b.getAttribute('data-step'));
      else if ((b && b.hasAttribute('data-close')) || e.target === viewer) viewer.close();
    });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
  }

  /* The hero video is decorative and heavy (126 MB), so it never competes with the first render. The still image is the
     hero; the video is attached on the visitor's first mouse move, scroll or key press, and only on screens wider than a
     phone. It is skipped for reduced motion, data saving and slow connections. */
  var video = $('.hero__bg');
  if (video && video.getAttribute('data-src')) {
    var conn = navigator.connection || {};
    var skip = (window.matchMedia && (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(max-width: 760px)').matches)) || conn.saveData || /(^|-)[23]g$/.test(conn.effectiveType || '');
    var attached = false, evs = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'];
    var attach = function () {
      if (attached) return; attached = true;
      evs.forEach(function (n) { window.removeEventListener(n, attach); });
      video.addEventListener('playing', function () { video.classList.add('is-playing'); }, { once: true });
      video.src = video.getAttribute('data-src');
      var p = video.play(); if (p && p.catch) p.catch(function () { /* autoplay refused: the still image stays */ });
    };
    if (!skip) evs.forEach(function (n) { window.addEventListener(n, attach, { passive: true }); });
  }
})();
