(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var state = { q: '', open: {}, tech: false, steps: false, faq: false };
  var LIMIT = 6;

  var cats = [0, 1, 2, 3].map(function (i) {
    var btn = $('[data-act="cat"][data-i="' + i + '"]');
    var more = btn.closest('[data-if]');
    var card = more.parentNode;
    return {
      rows: $$('li[data-row]', card),
      more: more,
      empty: $('[data-if="c' + i + '.empty"]'),
      count: $('[data-b="c' + i + '.count"]'),
      label: $('[data-b="c' + i + '.more"]'),
      chev: btn.querySelector('svg'),
      btn: btn
    };
  });

  function bar(name, on) {
    var b = $('[data-act="' + name + '"]');
    b.style.borderColor = on ? '#249AF3' : '#E3E8EE';
    b.setAttribute('aria-expanded', on ? 'true' : 'false');
    b.lastElementChild.style.transform = 'rotate(' + (on ? 180 : 0) + 'deg)';
    $('[data-if="' + name + 'Open"]').hidden = !on;
  }

  function render() {
    var q = state.q.toLowerCase().trim(), total = 0;
    cats.forEach(function (c, i) {
      var hits = c.rows.filter(function (li) { return !q || li.textContent.toLowerCase().indexOf(q) !== -1; });
      var expanded = !!state.open[i] || !!q;
      c.rows.forEach(function (li) { li.hidden = true; });
      hits.forEach(function (li, n) { li.hidden = !expanded && n >= LIMIT; });
      total += hits.length;
      c.count.textContent = hits.length;
      c.empty.hidden = hits.length !== 0;
      c.more.hidden = !!q || hits.length <= LIMIT;
      c.label.textContent = state.open[i] ? 'Zwiń' : 'Pokaż jeszcze ' + (hits.length - LIMIT);
      c.btn.setAttribute('aria-expanded', state.open[i] ? 'true' : 'false');
      if (c.chev) c.chev.style.transform = state.open[i] ? 'rotate(180deg)' : '';
    });
    $('[data-b="summary"]').textContent = q ? 'Znaleziono: ' + total : '39 pozycji w 4 kategoriach';
    $('[data-if="techOpen"]').hidden = !state.tech;
    $('[data-b="techLabel"]').textContent = state.tech ? 'Ukryj kody techniczne' : 'Pokaż wszystkie 61';
    $('[data-act="tech"]').setAttribute('aria-expanded', state.tech ? 'true' : 'false');
    bar('steps', state.steps);
    bar('faq', state.faq);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (el) {
      var a = el.getAttribute('data-act');
      if (a === 'cat') { var i = el.getAttribute('data-i'); state.open[i] = !state.open[i]; }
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
