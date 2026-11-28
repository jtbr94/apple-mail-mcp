// Collection browsing: All / Origin / Profile filters over the panels, with the Origin Atlas.
(function () {
  'use strict';
  var root = document.querySelector('[data-panels]');
  if (!root) return;
  var catalogue = JSON.parse(document.getElementById('catalogue').textContent);
  var items = Array.prototype.slice.call(root.querySelectorAll('[data-item]'));
  var modes = Array.prototype.slice.call(document.querySelectorAll('[data-mode]'));
  var filtersBox = document.querySelector('[data-filters]');
  var rows = { origin: document.querySelector('[data-filter-row="origin"]'), profile: document.querySelector('[data-filter-row="profile"]') };
  var countEl = document.querySelector('[data-filter-count]');
  var emptyEl = document.querySelector('[data-empty]');
  var clearBtn = document.querySelector('[data-clear]');
  var atlas = document.querySelector('[data-atlas]');
  var mode = 'collection';
  var selected = { origin: [], profile: [] };
  var atlasLoaded = false;

  function has(arr, v) { return arr.indexOf(v) !== -1; }
  function apply(push) {
    var shown = 0;
    items.forEach(function (el) {
      var ok = true;
      if (mode === 'origin' && selected.origin.length) ok = has(selected.origin, el.dataset.country);
      if (mode === 'profile' && selected.profile.length) ok = el.dataset.families.split(' ').some(function (f) { return has(selected.profile, f); });
      el.hidden = !ok; if (ok) shown++;
    });
    var sel = mode === 'origin' ? selected.origin : selected.profile;
    countEl.textContent = mode === 'collection' || !sel.length ? '' : shown + ' of ' + items.length + ' coffees';
    emptyEl.hidden = shown !== 0;
    if (clearBtn) clearBtn.hidden = !(mode === 'profile' && selected.profile.length);
    var params = new URLSearchParams();
    if (mode !== 'collection') params.set('mode', mode);
    if (sel.length) params.set('f', sel.join(','));
    var q = params.toString();
    if (push !== false) history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
    syncAtlas();
  }
  function setMode(m, scroll) {
    mode = m;
    modes.forEach(function (b) { if (b.classList.contains('mode')) b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    filtersBox.hidden = m === 'collection';
    Object.keys(rows).forEach(function (k) { rows[k].hidden = k !== m; });
    if (atlas) { atlas.hidden = m !== 'origin'; if (m === 'origin') loadAtlas(); }
    apply();
    if (scroll) document.getElementById('collection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function setChips(kind) { rows[kind].querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', String(has(selected[kind], x.dataset.value))); }); }
  function toggleOrigin(country) { var was = has(selected.origin, country); selected.origin = was ? [] : [country]; setChips('origin'); apply(); }

  modes.forEach(function (b) { b.addEventListener('click', function (e) { if (b.tagName === 'A') e.preventDefault(); setMode(b.dataset.mode, b.tagName === 'A'); }); });
  document.querySelectorAll('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.dataset.value;
      if (b.dataset.filter === 'origin') { toggleOrigin(v); return; }
      var i = selected.profile.indexOf(v); if (i === -1) selected.profile.push(v); else selected.profile.splice(i, 1);
      setChips('profile'); apply();
    });
  });
  if (clearBtn) clearBtn.addEventListener('click', function () { selected.profile = []; setChips('profile'); apply(); });

  // ----- Origin Atlas -----
  // World view shows one marker per country. Choosing a country zooms the map to that country,
  // reveals its state/province outlines and highlights the growing region of each coffee from it.
  function loadAtlas() {
    if (atlasLoaded || !atlas) return;
    atlasLoaded = true;
    fetch(atlas.dataset.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (svg) {
      var map = atlas.querySelector('[data-atlas-map]'); map.innerHTML = svg;
      map.querySelectorAll('.atlas-origin').forEach(function (p) { p.addEventListener('click', function () { toggleOrigin(p.dataset.country); }); });
      map.querySelectorAll('.atlas-region').forEach(function (p) { p.addEventListener('click', function () { var slug = p.dataset.slugs.split(' ')[0]; var el = document.getElementById('p-' + slug); if (el) el.closest('[data-item]').scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
      syncAtlas();
    }).catch(function () { atlas.hidden = true; });
  }
  function placeMarker(b, s, tx, ty) {
    var x = parseFloat(b.dataset.x), y = parseFloat(b.dataset.y);
    b.style.left = (x * s + tx) + '%';
    b.style.top = (y * s + ty) + '%';
  }
  function syncAtlas() {
    if (!atlas) return;
    var sel = selected.origin;
    var country = sel.length === 1 ? sel[0] : null;
    var pan = atlas.querySelector('[data-atlas-pan]');
    var title = atlas.querySelector('[data-atlas-title]');
    var s = 1, tx = 0, ty = 0;
    if (country) {
      var cm = atlas.querySelector('.marker.country[data-marker="' + country + '"]');
      var bb = cm ? cm.dataset.bbox.split(',').map(Number) : null;
      if (bb) {
        var frame = atlas.querySelector('.atlas-frame').getBoundingClientRect();
        var aspect = frame.width / frame.height; // percent units are not square: correct horizontally
        var bw = bb[2] - bb[0], bh = bb[3] - bb[1];
        s = Math.min(70 / Math.max(bw, 1), 70 / Math.max(bh, 1), 9);
        var cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
        tx = 50 - cx * s; ty = 50 - cy * s;
        void aspect;
      }
    }
    pan.style.transform = 'translate(' + tx.toFixed(2) + '%, ' + ty.toFixed(2) + '%) scale(' + s.toFixed(3) + ')';
    atlas.style.setProperty('--zoom', s.toFixed(3));
    atlas.classList.toggle('is-zoomed', !!country);
    if (title) title.textContent = country ? 'Grown in ' + country : 'Where the collection is grown';
    atlas.querySelectorAll('.marker').forEach(function (b) { placeMarker(b, s, tx, ty); });
    atlas.querySelectorAll('.marker.country').forEach(function (b) { b.setAttribute('aria-pressed', String(has(sel, b.dataset.marker))); });
    atlas.querySelectorAll('.marker.region').forEach(function (b) { b.classList.toggle('is-on', b.dataset.country === country); });
    atlas.querySelectorAll('.atlas-origin').forEach(function (p) { p.classList.toggle('is-on', has(sel, p.dataset.country)); });
    atlas.querySelectorAll('.atlas-detail').forEach(function (g) { g.classList.toggle('is-on', g.dataset.country === country); });
    atlas.querySelectorAll('.atlas-region').forEach(function (p) { p.classList.toggle('is-on', p.dataset.country === country); });
  }
  if (atlas) {
    atlas.querySelectorAll('.marker.country').forEach(function (b) { b.addEventListener('click', function () { toggleOrigin(b.dataset.marker); }); });
    var back = atlas.querySelector('[data-atlas-back]');
    if (back) back.addEventListener('click', function () { selected.origin = []; setChips('origin'); apply(); });
    window.addEventListener('resize', syncAtlas);
  }

  // ----- start from URL -----
  var params = new URLSearchParams(location.search);
  var m = params.get('mode');
  if (m === 'origin' || m === 'profile') {
    (params.get('f') || '').split(',').filter(Boolean).forEach(function (v) { selected[m].push(v); });
    setChips(m); setMode(m, false);
  }
})();
