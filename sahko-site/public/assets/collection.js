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
  function loadAtlas() {
    if (atlasLoaded || !atlas) return;
    atlasLoaded = true;
    fetch(atlas.dataset.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (svg) {
      var map = atlas.querySelector('[data-atlas-map]'); map.innerHTML = svg;
      map.querySelectorAll('.atlas-origin').forEach(function (p) { p.addEventListener('click', function () { toggleOrigin(p.dataset.country); }); });
      syncAtlas();
    }).catch(function () { atlas.hidden = true; });
  }
  function syncAtlas() {
    if (!atlas) return;
    var sel = selected.origin;
    atlas.querySelectorAll('[data-marker]').forEach(function (b) { b.setAttribute('aria-pressed', String(has(sel, b.dataset.marker))); });
    atlas.querySelectorAll('.atlas-origin').forEach(function (p) { p.classList.toggle('is-on', has(sel, p.dataset.country)); });
    var pan = atlas.querySelector('[data-atlas-pan]');
    var one = sel.length === 1 ? atlas.querySelector('[data-marker="' + sel[0] + '"]') : null;
    if (one) { var dx = 50 - parseFloat(one.style.left), dy = 50 - parseFloat(one.style.top); pan.style.transform = 'translate(' + (dx * 0.4).toFixed(1) + '%, ' + (dy * 0.4).toFixed(1) + '%) scale(1.3)'; }
    else pan.style.transform = '';
  }
  if (atlas) atlas.querySelectorAll('[data-marker]').forEach(function (b) { b.addEventListener('click', function () { toggleOrigin(b.dataset.marker); }); });

  // ----- start from URL -----
  var params = new URLSearchParams(location.search);
  var m = params.get('mode');
  if (m === 'origin' || m === 'profile') {
    (params.get('f') || '').split(',').filter(Boolean).forEach(function (v) { selected[m].push(v); });
    setChips(m); setMode(m, false);
  }
})();
