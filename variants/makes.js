/* Preview only: renders four alternative layouts of the Popular makes section from the demo data. */
(function () {
  'use strict';
  var D = window.BIDCARS_DATA;
  var TYPES = [['auto', 'Automobile'], ['moto', 'Motorcycle'], ['atv', 'ATV']];
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var initials = function (s) { return s.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase(); };
  var logo = function (name) {
    var file = D.MAKE_LOGOS[name];
    return '<span class="mk-logo" aria-hidden="true">' + (file ? '<img src="' + D.MAKE_LOGO_BASE + file + '" alt="" loading="lazy">' : esc(initials(name))) + '</span>';
  };
  var total = function (list) { return list.reduce(function (s, m) { return s + m[1]; }, 0); };
  var tabs = function (type, style) {
    return '<div class="mk-tabs mk-tabs--' + style + '" role="group" aria-label="Vehicle type">' + TYPES.map(function (t) {
      return '<button type="button" data-type="' + t[0] + '" aria-pressed="' + (t[0] === type) + '">' + t[1] + '<small>' + D.POPULAR_MAKES[t[0]].length + '</small></button>';
    }).join('') + '</div>';
  };
  var seeAll = '<a class="mk-all" href="#">All makes<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';

  var VARIANTS = [
    { id: 'a', name: 'Open grid', why: 'No outer card: the heading sits on the page like the lot sections, with bigger logos',
      body: function (list, type) {
        return '<div class="mk-head"><h2>Popular makes<span class="count">' + num(total(list)) + ' lots</span></h2>' + tabs(type, 'pill') + seeAll + '</div>' +
          '<ul class="mka-grid">' + list.map(function (m) {
            return '<li><a class="mka-tile" href="#">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + ' lots</small></a></li>';
          }).join('') + '</ul>';
      } },
    { id: 'b', name: 'Compact chips', why: 'Shortest version: logo, name and count in one pill, like the recent searches',
      body: function (list, type) {
        return '<div class="mk-head"><h2>Popular makes</h2>' + tabs(type, 'pill') + seeAll + '</div>' +
          '<ul class="mkb-chips">' + list.map(function (m) {
            return '<li><a class="mkb-chip" href="#">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + '</small></a></li>';
          }).join('') + '</ul>';
      } },
    { id: 'c', name: 'Top makes + full list', why: 'The makes with the most lots get big tiles; the rest become a quiet A–Z list',
      body: function (list, type) {
        var top = list.slice().sort(function (x, y) { return y[1] - x[1]; }).slice(0, Math.min(8, Math.ceil(list.length / 2)));
        var rest = list.filter(function (m) { return top.indexOf(m) === -1; });
        return '<div class="mk-head"><h2>Popular makes</h2>' + tabs(type, 'underline') + seeAll + '</div>' +
          '<ul class="mkc-top">' + top.map(function (m) {
            return '<li><a class="mkc-tile" href="#">' + logo(m[0]) + '<span><b>' + esc(m[0]) + '</b><small>' + num(m[1]) + ' lots</small></span></a></li>';
          }).join('') + '</ul>' +
          '<ul class="mkc-rest">' + rest.map(function (m) {
            return '<li><a href="#">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + '</small></a></li>';
          }).join('') + '</ul>';
      } },
    { id: 'd', name: 'Logo wall', why: 'One card with hairline dividers instead of 40 separate boxes; calmer and more premium',
      body: function (list, type) {
        return '<div class="mkd-card"><div class="mk-head"><h2>Popular makes</h2>' + tabs(type, 'pill') + seeAll + '</div>' +
          '<ul class="mkd-wall">' + list.map(function (m) {
            return '<li><a href="#">' + logo(m[0]) + '<b>' + esc(m[0]) + '</b><small>' + num(m[1]) + ' lots</small></a></li>';
          }).join('') + '</ul></div>';
      } }
  ];

  var root = document.getElementById('variants');
  root.innerHTML = VARIANTS.map(function (v) {
    return '<section class="mk mk' + v.id + '" data-variant="' + v.id + '"><div class="v-label"><b>Version ' + v.id.toUpperCase() + '</b><span>' + v.name + '</span><em>' + v.why + '</em></div><div class="mk-body v-wrap"></div></section>';
  }).join('');
  var draw = function (section, type) {
    var v = VARIANTS.filter(function (x) { return x.id === section.getAttribute('data-variant'); })[0];
    section.querySelector('.mk-body').innerHTML = v.body(D.POPULAR_MAKES[type], type);
  };
  Array.prototype.forEach.call(root.querySelectorAll('.mk'), function (s) { draw(s, 'auto'); });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.mk-tabs button');
    if (b) { draw(b.closest('.mk'), b.getAttribute('data-type')); return; }
    if (e.target.closest('a[href="#"]')) e.preventDefault();
  });
})();
