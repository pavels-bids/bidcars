(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var state = { q: '', all: false, tech: true, steps: false, faq: false };
  var LIMIT = 6;
  var SUMMARY = $('[data-b="summary"]').textContent, TECH_SUMMARY = $('[data-b="techSummary"]').textContent;

  var cats = [0, 1, 2, 3].map(function (i) {
    var count = $('[data-b="c' + i + '.count"]');
    return { rows: $$('li[data-row]', count.closest('h4').parentNode), empty: $('[data-if="c' + i + '.empty"]'), count: count };
  });
  var codes = $$('li[data-code]');

  function has(li, q) { return !q || li.textContent.toLowerCase().indexOf(q) !== -1; }

  function bar(name, on) {
    var b = $('[data-act="' + name + '"]');
    b.style.borderColor = on ? '#249AF3' : '#E3E8EE';
    b.setAttribute('aria-expanded', on ? 'true' : 'false');
    b.lastElementChild.style.transform = 'rotate(' + (on ? 180 : 0) + 'deg)';
    $('[data-if="' + name + 'Open"]').hidden = !on;
  }

  function render() {
    var q = state.q.toLowerCase().trim(), total = 0, found = 0;
    cats.forEach(function (c) {
      var n = 0;
      c.rows.forEach(function (li) {
        var hit = has(li, q);
        li.hidden = !hit || (!state.all && !q && n >= LIMIT);
        if (hit) n++;
      });
      total += n;
      c.count.textContent = n;
      c.empty.hidden = n !== 0;
    });
    codes.forEach(function (li) { var hit = has(li, q); li.hidden = !hit; if (hit) found++; });
    $('[data-b="summary"]').textContent = q ? 'Znaleziono: ' + total : SUMMARY;
    $('[data-b="techSummary"]').textContent = q ? 'Znaleziono: ' + found : TECH_SUMMARY;
    $('[data-if="showAllBtn"]').hidden = !!q;
    $('[data-b="allLabel"]').textContent = state.all ? 'Zwiń wyposażenie' : 'Pokaż całe wyposażenie (39)';
    $('[data-rot="all"]').style.transform = 'rotate(' + (state.all ? 180 : 0) + 'deg)';
    $('[data-act="all"]').setAttribute('aria-expanded', state.all ? 'true' : 'false');
    $('[data-if="techOpen"]').hidden = !state.tech;
    $('[data-if="techEmpty"]').hidden = found !== 0;
    $('[data-b="techLabel"]').textContent = state.tech ? 'Ukryj' : 'Pokaż';
    $('[data-rot="tech"]').style.transform = 'rotate(' + (state.tech ? 180 : 0) + 'deg)';
    $('[data-act="tech"]').setAttribute('aria-expanded', state.tech ? 'true' : 'false');
    bar('steps', state.steps);
    bar('faq', state.faq);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (el) {
      var a = el.getAttribute('data-act');
      if (a === 'all') state.all = !state.all;
      else if (a === 'tech') state.tech = !state.tech;
      else if (a === 'steps') { state.steps = !state.steps; state.faq = false; }
      else if (a === 'faq') { state.faq = !state.faq; state.steps = false; }
      else return;
      render();
      return;
    }
    var go = e.target.closest('[data-goto]');
    if (go) {
      e.preventDefault();
      var where = go.getAttribute('data-goto');
      if (where === 'vin') document.getElementById('dane-fabryczne').scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (where === 'sticker') window.open('img/sticker3.png', '_blank', 'noopener');
      return;
    }
    var link = e.target.closest('a[href="#"]');
    if (link) e.preventDefault();
  });
  $('[data-act="search"]').addEventListener('input', function (e) { state.q = e.target.value; render(); });
  render();
})();
