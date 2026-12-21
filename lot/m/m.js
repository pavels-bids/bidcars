(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var state = { q: '', view: 'eq', all: false, fact: 0 };
  var LIMIT = 4;
  var ON = { bg: '#FFFFFF', sh: '0 1px 3px rgba(31,42,55,.14)', fg: '#1F2A37', cbg: '#249AF3', cfg: '#FFFFFF' };
  var OFF = { bg: 'transparent', sh: 'none', fg: '#66758A', cbg: '#E3E8EE', cfg: '#66758A' };

  var cats = [0, 1, 2, 3].map(function (i) {
    var wrap = $('[data-if="c' + i + '.has"]');
    return { wrap: wrap, rows: $$('li[data-row]', wrap), count: $('[data-b="c' + i + '.count"]') };
  });
  var codes = $$('li[data-code]');
  var tabs = $$('[data-act="view"]').filter(function (t) { return t.querySelector('[data-b]'); });
  var chips = $$('[data-chip]'), dots = $$('[data-dot]'), slider = $('[data-facts]');

  function has(li, q) { return !q || li.textContent.toLowerCase().indexOf(q) !== -1; }

  function closeTips(except) {
    $$('[data-tip]').forEach(function (t) {
      if (t === except) return;
      t.hidden = true;
      t.parentNode.querySelector('[data-act="tip"]').setAttribute('aria-expanded', 'false');
    });
  }

  function renderFacts() {
    chips.forEach(function (c, i) {
      var on = i === state.fact;
      c.style.background = on ? '#1F2A37' : '#FFFFFF';
      c.style.color = on ? '#FFFFFF' : '#334150';
      c.style.borderColor = on ? '#1F2A37' : '#E3E8EE';
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    dots.forEach(function (d, i) {
      var on = i === state.fact, bar = d.firstElementChild;
      bar.style.width = on ? '20px' : '6px';
      bar.style.background = on ? '#249AF3' : '#C9D1DB';
    });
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
      c.wrap.hidden = n === 0;
    });
    codes.forEach(function (li) { var hit = has(li, q); li.hidden = !hit; if (hit) found++; });
    $('[data-b="eqCount"]').textContent = total;
    $('[data-b="codeCount"]').textContent = found;
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-v') === state.view, st = on ? ON : OFF, chip = t.querySelector('span');
      t.style.background = st.bg; t.style.boxShadow = st.sh; t.style.color = st.fg;
      chip.style.background = st.cbg; chip.style.color = st.cfg;
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('[data-if="viewEq"]').hidden = state.view !== 'eq';
    $('[data-if="viewCodes"]').hidden = state.view !== 'codes';
    $('[data-if="showAllBtn"]').hidden = !!q;
    $('[data-if="noEq"]').hidden = total !== 0;
    $('[data-if="techEmpty"]').hidden = found !== 0;
    $('[data-b="allLabel"]').textContent = state.all ? 'Zwiń wyposażenie' : 'Pokaż całe wyposażenie (39)';
    $('[data-rot="all"]').style.transform = 'rotate(' + (state.all ? 180 : 0) + 'deg)';
    $('[data-act="all"]').setAttribute('aria-expanded', state.all ? 'true' : 'false');
    renderFacts();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var a = el.getAttribute('data-act');
    if (a === 'tip') {
      var tip = el.parentNode.querySelector('[data-tip]'), open = tip.hidden;
      closeTips(tip);
      tip.hidden = !open;
      el.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    if (a === 'fact') {
      state.fact = +el.getAttribute('data-i');
      slider.scrollTo({ left: slider.children[state.fact].offsetLeft - slider.children[0].offsetLeft, behavior: 'smooth' });
      renderFacts();
      return;
    }
    if (a === 'all') state.all = !state.all;
    else if (a === 'view') { state.view = el.getAttribute('data-v'); closeTips(); }
    else return;
    render();
  });

  var ticking = false;
  slider.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var step = slider.children[1].offsetLeft - slider.children[0].offsetLeft;
      var i = Math.max(0, Math.min(slider.children.length - 1, Math.round(slider.scrollLeft / step)));
      if (i !== state.fact) { state.fact = i; renderFacts(); }
    });
  }, { passive: true });

  $('[data-act="search"]').addEventListener('input', function (e) { state.q = e.target.value; closeTips(); render(); });
  render();
})();
