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
      goFact(+el.getAttribute('data-i'));
      return;
    }
    if (a === 'all') state.all = !state.all;
    else if (a === 'view') { state.view = el.getAttribute('data-v'); closeTips(); }
    else return;
    render();
  });

  // Facts slider: swipe by finger (native scroll), drag by mouse, chips and dots.
  var target = -1, lockTimer = 0;
  function step() { return slider.children[1].offsetLeft - slider.children[0].offsetLeft; }
  function nearest() { return Math.max(0, Math.min(slider.children.length - 1, Math.round(slider.scrollLeft / step()))); }
  function unlock() { target = -1; clearTimeout(lockTimer); }
  function goFact(i) {
    state.fact = i;
    renderFacts();
    target = i;                       // ignore positions passed on the way there
    clearTimeout(lockTimer);
    lockTimer = setTimeout(unlock, 900);
    slider.scrollTo({ left: i * step(), behavior: 'smooth' });
  }

  var ticking = false;
  slider.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var i = nearest();
      if (target !== -1) { if (i === target && Math.abs(slider.scrollLeft - target * step()) < 2) unlock(); return; }
      if (i !== state.fact) { state.fact = i; renderFacts(); }
    });
  }, { passive: true });

  var drag = null;
  slider.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;   // touch and pen scroll natively
    unlock();
    drag = { x: e.clientX, left: slider.scrollLeft, moved: false };
    slider.setPointerCapture(e.pointerId);
    slider.style.scrollSnapType = 'none';
    slider.style.cursor = 'grabbing';
    slider.style.userSelect = 'none';
  });
  slider.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 3) drag.moved = true;
    slider.scrollLeft = drag.left - dx;
  });
  function endDrag(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, from = Math.round(drag.left / step()), i = nearest();
    if (i === from && Math.abs(dx) > 40) i = from + (dx < 0 ? 1 : -1);   // a short flick still turns the page
    i = Math.max(0, Math.min(slider.children.length - 1, i));
    drag = null;
    slider.style.cursor = 'grab';
    slider.style.userSelect = '';
    goFact(i);
    setTimeout(function () { if (target === -1) slider.style.scrollSnapType = 'x mandatory'; }, 950);
  }
  slider.addEventListener('pointerup', endDrag);
  slider.addEventListener('pointercancel', endDrag);
  if (window.matchMedia && window.matchMedia('(hover: hover)').matches) slider.style.cursor = 'grab';

  $('[data-act="search"]').addEventListener('input', function (e) { state.q = e.target.value; closeTips(); render(); });
  render();
})();
