/* Preview only: shows the Popular makes section in different places of the real home page.
   Choose with the bar at the bottom, or ?place=current|band|top|dark in the address. */
(function () {
  'use strict';
  var D = window.BIDCARS_DATA;
  var section = document.getElementById('makes');
  var original = { html: section.innerHTML, parent: section.parentNode, next: section.nextElementSibling };
  var lots = document.getElementById('lot-sections');
  var MODES = [['current', 'On the site now'], ['band', '1 · White band (earlier draft)'], ['top', '2 · Strip under the search'], ['dark', '3 · Joined to the dark band']];
  var TYPES = [['auto', 'Automobile'], ['moto', 'Motorcycle'], ['atv', 'ATV']];
  var mode = (new URLSearchParams(location.search).get('place')) || 'band';
  var type = 'auto';

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var logo = function (name) {
    var file = D.MAKE_LOGOS[name];
    return '<span class="mk-logo" aria-hidden="true">' + (file ? '<img src="' + D.MAKE_LOGO_BASE + file + '" alt="">' : esc(name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase())) + '</span>';
  };
  var tabs = function (style) {
    return '<div class="mk-tabs mk-tabs--' + style + '" role="group" aria-label="Vehicle type">' + TYPES.map(function (t) {
      return '<button type="button" data-type="' + t[0] + '" aria-pressed="' + (t[0] === type) + '">' + t[1] + '<small>' + D.POPULAR_MAKES[t[0]].length + '</small></button>';
    }).join('') + '</div>';
  };
  var seeAll = '<a class="mk-all" href="#">All makes<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';
  var head = function (style) { return '<div class="mk-head"><h2 id="makes-title">Popular makes</h2>' + tabs(style) + seeAll + '</div>'; };

  var BODY = {
    band: function (list) {
      var top = list.slice().sort(function (x, y) { return y[1] - x[1]; }).slice(0, Math.min(8, Math.ceil(list.length / 2)));
      var rest = list.filter(function (m) { return top.indexOf(m) === -1; });
      return head('underline') + '<ul class="mkc-top">' + top.map(function (m) {
        return '<li><a class="mkc-tile" href="#search" data-make="' + esc(m[0]) + '">' + logo(m[0]) + '<span><b>' + esc(m[0]) + '</b><small>' + num(m[1]) + ' lots</small></span></a></li>';
      }).join('') + '</ul><ul class="mkc-rest">' + rest.map(function (m) {
        return '<li><a href="#search" data-make="' + esc(m[0]) + '">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + '</small></a></li>';
      }).join('') + '</ul>';
    },
    top: function (list) {
      return '<h2 id="makes-title">Popular makes</h2>' + tabs('pill') + '<ul class="mkb-chips">' + list.slice().sort(function (x, y) { return y[1] - x[1]; }).map(function (m) {
        return '<li><a class="mkb-chip" href="#search" data-make="' + esc(m[0]) + '">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + '</small></a></li>';
      }).join('') + '</ul>' + seeAll;
    },
    dark: function (list) {
      return head('pill') + '<ul class="mka-grid">' + list.map(function (m) {
        return '<li><a class="mka-tile" href="#search" data-make="' + esc(m[0]) + '">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + ' lots</small></a></li>';
      }).join('') + '</ul>';
    }
  };

  function place() {
    section.className = 'makes';
    if (mode === 'current') {
      original.parent.insertBefore(section, original.next);
      if (!section.querySelector('#makes-top')) location.reload();
      return;
    }
    if (mode === 'top') lots.parentNode.insertBefore(section, lots); else original.parent.insertBefore(section, original.next);
    section.className = 'makes ctx ctx--' + mode;
    section.innerHTML = '<div class="ctx__wrap">' + BODY[mode](D.POPULAR_MAKES[type]) + '</div>';
  }

  section.addEventListener('click', function (e) {
    if (mode === 'current') return;
    var tab = e.target.closest('.mk-tabs button');
    if (tab) { type = tab.getAttribute('data-type'); place(); return; }
    var a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    var make = a.getAttribute('data-make');
    if (make) setTimeout(function () { document.dispatchEvent(new CustomEvent('bidcars:pick-make', { detail: { type: type, make: make } })); }, 0);
  });

  var bar = document.createElement('div');
  bar.className = 'ctx-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Placement of the Popular makes section');
  function drawBar() {
    bar.innerHTML = '<span>Popular makes placement</span>' + MODES.map(function (m) {
      return '<button type="button" data-mode="' + m[0] + '" aria-pressed="' + (m[0] === mode) + '">' + m[1] + '</button>';
    }).join('');
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    mode = b.getAttribute('data-mode');
    history.replaceState(null, '', location.pathname + '?place=' + mode);
    drawBar(); place();
    if (mode !== 'current') section.scrollIntoView({ block: 'center' });
  });
  document.body.appendChild(bar);
  drawBar(); place();
})();
