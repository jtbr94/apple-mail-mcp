// HTML templates for the Sahkō site. Layout skeleton after Le Labo's storefront (announcement bar, quiet header,
// photographic hero with a caption strip, one wide bordered panel per product, bordered content columns split by
// hairlines, variant cards, dense footer) rendered in Sahkō's own palette, type and imagery.
import { formatMoney } from '../lib/catalog.js';
import { FAMILY_ICONS, UI_ICONS } from './icons.mjs';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad2 = (n) => String(n).padStart(2, '0');
const processOf = (c) => c.specs.find(([k]) => k === 'Processing')?.[1] || '';

export function familyOf(note, sensory) {
  for (const f of sensory.families) if (f.notes.includes(note)) return f;
  return null;
}
export function familiesOf(coffee, sensory) {
  const ids = [];
  for (const n of coffee.notes) {
    const f = familyOf(n, sensory);
    if (f && !ids.includes(f.id)) ids.push(f.id);
  }
  return ids;
}
const fromPrice = (site, c) => {
  const live = c.offers.filter((o) => o.availability !== 'soldout');
  if (!live.length) return 'Sold out';
  return `from ${formatMoney(Math.min(...live.map((o) => o.amount)), site.currency, site.locale)}`;
};

const pills = (tags) => `<ul class="tags" aria-label="Character">${tags.map((t) => `<li class="pill">${esc(t)}</li>`).join('')}</ul>`;
const notesList = (c, sensory, limit) =>
  `<ul class="notes-list">${c.notes
    .slice(0, limit || c.notes.length)
    .map((n) => { const f = familyOf(n, sensory); return `<li class="note">${f ? FAMILY_ICONS[f.id] : ''}<span>${esc(n)}</span></li>`; })
    .join('')}</ul>`;

// One order card per weight, like a variant card. Each is its own small form.
export function offerCard(site, c, o) {
  const price = formatMoney(o.amount, site.currency, site.locale);
  const sold = o.availability === 'soldout';
  const verb = sold ? 'Sold out' : o.availability === 'preorder' ? 'Pre-order' : 'Order';
  return `
<form class="offer preorder" data-slug="${esc(c.slug)}" data-currency="${esc(site.currency)}" data-locale="${esc(site.locale)}" novalidate>
  <div class="offer-media"><img src="${esc(c.images.bag)}" width="1024" height="1024" alt="" decoding="async"></div>
  <p class="offer-name">${esc(c.name)}</p>
  <dl class="offer-meta"><div><dt class="visually-hidden">Size</dt><dd>${esc(o.size)} · whole bean</dd></div><div><dt class="visually-hidden">Price</dt><dd>${esc(price)} <span class="muted">${esc(site.currency.toUpperCase())}</span></dd></div></dl>
  <input type="radio" name="size" value="${esc(o.size)}" data-amount="${o.amount}" data-link="${esc(o.paymentLink || '')}" checked hidden>
  <div class="offer-actions">
    <div class="qty"><button type="button" class="qty-btn" data-step="-1" aria-label="Decrease quantity">−</button><input class="qty-input" type="number" name="quantity" inputmode="numeric" min="1" max="${site.preorder.maxQuantity || 20}" value="1" aria-label="Quantity"><button type="button" class="qty-btn" data-step="1" aria-label="Increase quantity">+</button></div>
    <button type="submit" class="textbtn preorder-button" ${sold ? 'disabled' : ''}><span class="label">${verb}</span> <span class="total visually-hidden">${esc(price)}</span></button>
  </div>
  <p class="preorder-error" role="alert" hidden></p>
</form>`;
}

export function layout(site, { title, description, path, body, bodyClass = '', extra = '', coffees = [] }) {
  const relative = !!site.__relative;
  const depth = relative ? Math.max(0, path.split('/').filter(Boolean).length - (path.endsWith('/') ? 0 : 1)) : 0;
  const base = relative ? (depth ? '../'.repeat(depth) : './') : '/';
  const fullTitle = title ? `${title} – ${site.brand}` : `${site.brand} – ${site.tagline}`;
  const url = `${site.url.replace(/\/+$/, '')}${path}`;
  const current = (href) => (href === '/' ? path === '/' || path.startsWith('/coffee') : path.startsWith(href));
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.tagline)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || site.tagline)}">
<meta property="og:image" content="${esc(site.url.replace(/\/+$/, ''))}/images/og.png">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var t=localStorage.getItem('sahko-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}document.documentElement.classList.add('js');})();</script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@300;400;500&display=swap">
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body class="${esc(bodyClass)}">
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
<p class="bar"><span>${esc(site.preorder.shipsNote)}</span></p>
<div class="header">
  <button type="button" class="menu" data-menu aria-expanded="false" aria-controls="primary-nav" aria-label="Menu"><span class="macron" aria-hidden="true"></span><span class="macron" aria-hidden="true"></span></button>
  <a class="logo" href="/" aria-label="${esc(site.brand)} home">${esc(site.brand)}</a>
  <nav class="links" id="primary-nav" aria-label="Primary">${site.nav
    .map((n) => `<a href="${esc(n.href)}" ${current(n.href) ? 'aria-current="page"' : ''}>${esc(n.label)}</a>`)
    .join('')}</nav>
  <div class="header-right"><p class="date" data-date></p><button type="button" class="theme" data-theme-toggle aria-label="Switch to dark theme" title="Theme">${UI_ICONS.theme}</button></div>
</div>
</header>
<main id="main">
${body}
</main>
<footer class="footer">
  <div class="footer-grid">
    <div><p class="fh">${esc(site.brand)}</p><ul>${site.nav.map((n) => `<li><a href="${esc(n.href)}">${esc(n.label)}</a></li>`).join('')}</ul></div>
    <div><p class="fh">Coffees</p><ul>${coffees.map((c) => `<li><a href="/coffee/${esc(c.slug)}/">${esc(c.name)}</a></li>`).join('')}</ul></div>
    <div><p class="fh">Orders</p><ul><li>${esc(site.preorder.shipsNote)}</li><li>Ships to ${esc((site.preorder.shippingCountries || []).join(', '))}</li><li>Payment by Stripe</li></ul></div>
    <div><p class="fh">Write to us</p><ul><li><a href="mailto:${esc(site.information.email)}">${esc(site.information.email)}</a></li><li class="muted">${esc(site.positioning)}</li></ul></div>
  </div>
  <p class="footer-base"><span>${UI_ICONS.bean} ${esc(site.brand)} · ${esc(site.tagline)}</span><span class="muted">Outlines in the atlas from Natural Earth.</span></p>
</footer>
${extra || ''}
<script src="/assets/site.js" defer></script>
</body>
</html>`;
  if (!relative) return html;
  return html
    .replace(/(href|src)="\/(?!\/)([^"]*)"/g, (m, attr, rest) => `${attr}="${base}${rest}"`)
    .replace(/"\/images\//g, `"${base}images/`)
    .replace(/'\/images\//g, `'${base}images/`)
    .replace(/href="(\.\/|(?:\.\.\/)+)"/g, (m, b) => `href="${b}index.html"`)
    .replace(/href="((?:\.\.\/)*(?:\.\/)?[a-z0-9/-]+\/)(#[a-z-]*)?"/g, (m, b, h) => `href="${b}index.html${h || ''}"`);
}

export function catalogueJson(site, coffees, sensory) {
  const data = {
    coffees: coffees.map((c, i) => ({ slug: c.slug, name: c.name, index: i, country: c.origin.country, families: familiesOf(c, sensory) })),
    families: sensory.families.map((f) => ({ id: f.id, label: f.label })),
  };
  return `<script type="application/json" id="catalogue">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

// One wide panel per coffee (desktop) / one card per coffee (phone).
function panel(site, c, i, n, sensory) {
  return `
<article class="panel" data-item data-slug="${esc(c.slug)}" data-country="${esc(c.origin.country)}" data-families="${familiesOf(c, sensory).join(' ')}" aria-labelledby="p-${esc(c.slug)}">
  <a class="panel-media" href="/coffee/${esc(c.slug)}/" tabindex="-1" aria-hidden="true"><img src="${esc(c.images.bag)}" width="1024" height="1024" alt="" decoding="async"></a>
  <div class="panel-body">
    <p class="eyebrow"><span class="macron" aria-hidden="true"></span>No. ${pad2(i + 1)} / ${pad2(n)} · ${esc(c.origin.country)}</p>
    <h2 class="panel-name" id="p-${esc(c.slug)}"><a href="/coffee/${esc(c.slug)}/">${esc(c.name)}</a></h2>
    <p class="panel-origin muted">${esc(c.origin.region)} · ${esc(processOf(c))}</p>
    <p class="panel-intro">${esc(c.intro)}</p>
    ${notesList(c, sensory, 4)}
    <dl class="facts">${c.specs.filter(([k]) => ['Altitude', 'Harvest', 'Roast'].includes(k)).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <p class="panel-foot"><a class="textlink" href="/coffee/${esc(c.slug)}/">View</a><span class="muted">${esc(fromPrice(site, c))}</span></p>
  </div>
</article>`;
}

export function homePage(site, coffees, sensory, atlas = null) {
  const n = coffees.length;
  const countries = [...new Set(coffees.map((c) => c.origin.country))];
  const a = site.about;
  const features = [
    { t: 'The collection', d: `${n} coffees, ${countries.length} origins, roasted to order.`, href: '#collection', l: 'View' },
    { t: 'By origin', d: countries.join(', ') + '.', href: '#collection', l: 'Open the atlas', mode: 'origin' },
    { t: 'By profile', d: 'From floral and citrus to cacao and nut.', href: '#collection', l: 'Choose a profile', mode: 'profile' },
  ];
  const originChips = countries
    .map((co) => `<button type="button" class="chip" data-filter="origin" data-value="${esc(co)}" aria-pressed="false">${esc(co)} <span class="muted">${coffees.filter((c) => c.origin.country === co).length}</span></button>`)
    .join('');
  const profileChips = sensory.families
    .filter((f) => coffees.some((c) => familiesOf(c, sensory).includes(f.id)))
    .map((f) => `<button type="button" class="chip" data-filter="profile" data-value="${esc(f.id)}" aria-pressed="false">${FAMILY_ICONS[f.id]}<span>${esc(f.label)}</span></button>`)
    .join('');
  const markers = atlas
    ? countries.filter((co) => atlas.countries[co]).map((co) => { const k = atlas.countries[co]; return `<button type="button" class="marker country" data-marker="${esc(co)}" data-x="${k.x}" data-y="${k.y}" data-bbox="${k.bbox.join(',')}" aria-pressed="false" style="left:${k.x}%;top:${k.y}%" aria-label="${esc(co)}: ${coffees.filter((c) => c.origin.country === co).map((c) => c.name).join(', ')}">${UI_ICONS.bean}<span class="marker-label">${esc(co)}</span></button>`; }).join('') +
      coffees.filter((c) => atlas.regions?.[c.slug]).map((c) => { const r = atlas.regions[c.slug]; const where = c.origin.zone ? `${c.origin.zone}, ${r.region}` : r.region; return `<a class="marker region" href="#p-${esc(c.slug)}" data-slug="${esc(c.slug)}" data-country="${esc(c.origin.country)}" data-x="${r.x}" data-y="${r.y}" style="left:${r.x}%;top:${r.y}%" aria-label="${esc(c.name)}, grown in ${esc(where)}">${UI_ICONS.bean}<span class="marker-label">${esc(c.name)}<span class="marker-sub">${esc(where)}</span></span></a>`; }).join('')
    : '';
  const atlasHtml = atlas
    ? `<div class="atlas" data-atlas data-src="/images/atlas.svg" hidden>
  <div class="atlas-head"><p class="atlas-title" data-atlas-title>Where the collection is grown</p><button type="button" class="textbtn atlas-back" data-atlas-back>Back to the world</button></div>
  <div class="atlas-frame" style="aspect-ratio:${atlas.viewBox[0]} / ${atlas.viewBox[1]}"><div class="atlas-pan" data-atlas-pan><div class="atlas-map" data-atlas-map></div></div>${markers}</div>
  <p class="muted small atlas-note">Regions are shown at state or province level from Natural Earth data; markers sit on the growing region, not on a farm.</p>
</div>`
    : '';
  const body = `
<section class="hero" aria-label="${esc(site.brand)}">
  ${a.photo ? `<img class="hero-img" src="${esc(a.photo)}" width="800" height="534" alt="${esc(a.photoAlt)}" fetchpriority="high">` : ''}
  <div class="hero-strip">${features
    .map((f) => `<a class="feature" href="${f.href}" ${f.mode ? `data-mode="${f.mode}"` : ''}><span class="feature-t">${esc(f.t)}</span><span class="feature-d">${esc(f.d)}</span><span class="textlink">${esc(f.l)}</span></a>`)
    .join('')}</div>
</section>
<section class="column" id="collection" aria-labelledby="collection-title">
  <header class="col-head">
    <p class="crumbs muted">${esc(site.brand)} / Collection</p>
    <h1 class="col-title" id="collection-title">The Collection</h1>
    <div class="modes" role="group" aria-label="Browse by">
      <button type="button" class="mode" data-mode="collection" aria-pressed="true">All</button>
      <button type="button" class="mode" data-mode="origin" aria-pressed="false">Origin</button>
      <button type="button" class="mode" data-mode="profile" aria-pressed="false">Profile</button>
    </div>
  </header>
  <div class="filters" data-filters hidden>
    <div class="chips" data-filter-row="origin" hidden>${originChips}</div>
    <div class="chips" data-filter-row="profile" hidden>${profileChips}<button type="button" class="chip clear" data-clear hidden>Clear</button></div>
    ${atlasHtml}
    <p class="filter-count muted" data-filter-count aria-live="polite"></p>
  </div>
  <div class="panels" data-panels>${coffees.map((c, i) => panel(site, c, i, n, sensory)).join('')}</div>
  <p class="empty muted" data-empty hidden>No coffee matches that selection yet.</p>
</section>`;
  return layout(site, { title: '', description: `${site.tagline}. ${site.positioning}`, path: '/', body, bodyClass: 'home', extra: catalogueJson(site, coffees, sensory), coffees });
}

export function coffeePage(site, c, index, coffees, sensory) {
  const others = coffees.filter((o) => o.slug !== c.slug);
  const body = `
<section class="banner">
  <p class="crumbs"><a href="/">${esc(site.brand)}</a> / <a href="/#collection">Collection</a> / ${esc(c.name)}</p>
  <img class="banner-img" src="${esc(c.images.beans)}" width="1024" height="1024" alt="${esc(c.name)} roasted beans" fetchpriority="high">
</section>
<article class="column detail" aria-labelledby="name-${esc(c.slug)}">
  <header class="section head">
    <p class="eyebrow"><span class="macron" aria-hidden="true"></span>No. ${pad2(index + 1)} / ${pad2(coffees.length)} · Lot ${esc(c.lot)}</p>
    <h1 class="name" id="name-${esc(c.slug)}">${esc(c.name)}</h1>
    <p class="intro">${esc(c.intro)}</p>
    <p class="origin muted">${esc(c.origin.region)}, ${esc(c.origin.country)} · ${esc(processOf(c))}</p>
    ${pills(c.tags)}
  </header>
  <section class="section" aria-labelledby="spec-${esc(c.slug)}">
    <h2 class="sh" id="spec-${esc(c.slug)}">Specifications</h2>
    <dl class="specs">${c.specs.map(([k, v]) => `<div class="spec"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </section>
  <section class="section two" aria-labelledby="notes-${esc(c.slug)}">
    <div><h2 class="sh" id="notes-${esc(c.slug)}">Tasting notes</h2>${notesList(c, sensory)}</div>
    <div><h2 class="sh">The lot</h2><p class="prose">${esc(c.description)}</p></div>
  </section>
  <section class="section" aria-labelledby="order-${esc(c.slug)}">
    <h2 class="sh" id="order-${esc(c.slug)}">Order</h2>
    <div class="offers">${c.offers.map((o) => offerCard(site, c, o)).join('')}</div>
    <p class="muted small order-note">${esc(site.preorder.shipsNote)}${site.pricesVerified ? '' : ' <span class="proto">Prototype pricing, not a live offer.</span>'}</p>
  </section>
  <section class="section" aria-labelledby="more-${esc(c.slug)}">
    <h2 class="sh" id="more-${esc(c.slug)}">Also in the collection</h2>
    <div class="more">${others.map((o) => `<a class="more-card" href="/coffee/${esc(o.slug)}/"><img src="${esc(o.images.bag)}" width="1024" height="1024" alt="" loading="lazy"><span class="more-name">${esc(o.name)}</span><span class="muted">${esc(o.origin.country)} · ${esc(processOf(o))}</span></a>`).join('')}</div>
  </section>
</article>`;
  return layout(site, { title: c.name, description: `${c.name}: ${c.intro} ${c.origin.region}, ${c.origin.country}. ${c.tastingNotes}.`, path: `/coffee/${c.slug}/`, body, bodyClass: 'coffee-page', coffees });
}

function inquiryForm(kind, site) {
  const w = kind === 'wholesale';
  return `
<form class="inquiry" data-inquiry data-kind="${kind}" novalidate>
  <div class="field"><label for="${kind}-name">Name</label><input id="${kind}-name" name="name" autocomplete="name" required></div>
  ${w ? `<div class="field"><label for="${kind}-business">Business</label><input id="${kind}-business" name="business" autocomplete="organization" required></div>` : ''}
  <div class="field"><label for="${kind}-email">Email</label><input id="${kind}-email" name="email" type="email" autocomplete="email" required></div>
  <div class="field"><label for="${kind}-location">Location <span class="muted">optional</span></label><input id="${kind}-location" name="location" autocomplete="address-level2"></div>
  ${w ? `<div class="field"><label for="${kind}-volume">Expected weekly volume <span class="muted">optional</span></label><input id="${kind}-volume" name="volume" placeholder="e.g. 10 kg"></div>` : ''}
  <div class="field wide"><label for="${kind}-message">Message</label><textarea id="${kind}-message" name="message" rows="5" required></textarea></div>
  <div class="field hp" aria-hidden="true"><label for="${kind}-website">Website</label><input id="${kind}-website" name="website" tabindex="-1" autocomplete="off"></div>
  <p class="muted small wide">We use what you send only to reply to you. Nothing is shared or added to a list.</p>
  <div class="form-row wide"><button type="submit" class="button">Send</button><p class="form-status" role="status" aria-live="polite"></p></div>
</form>`;
}

export function aboutPage(site, coffees) {
  const a = site.about;
  const body = `
<section class="banner light">
  <p class="crumbs"><a href="/">${esc(site.brand)}</a> / About</p>
  ${a.photo ? `<img class="banner-photo" src="${esc(a.photo)}" width="800" height="534" alt="${esc(a.photoAlt)}">` : ''}
</section>
<article class="column">
  <header class="section head"><h1 class="name">${esc(site.positioning)}</h1></header>
  <section class="section two"><div><h2 class="sh">${esc(site.brand)}</h2>${a.paragraphs.map((p) => `<p class="prose">${esc(p)}</p>`).join('')}</div><div><h2 class="sh">How we publish a coffee</h2><p class="prose">Every coffee carries the same card: region, varietal, altitude, process, harvest, acidity, body, roast and lot number, the way it appears on the bag label. Tasting notes are descriptors, not ingredients.</p></div></section>
  <section class="section"><h2 class="sh">Visit the collection</h2><div class="more all">${coffees.map((o) => `<a class="more-card" href="/coffee/${esc(o.slug)}/"><img src="${esc(o.images.bag)}" width="1024" height="1024" alt="" loading="lazy"><span class="more-name">${esc(o.name)}</span><span class="muted">${esc(o.origin.country)}</span></a>`).join('')}</div></section>
</article>`;
  return layout(site, { title: 'About', description: site.positioning, path: '/about/', body, bodyClass: 'text-page', coffees });
}

export function wholesalePage(site, coffees) {
  const body = `
<article class="column">
  <header class="section head"><p class="crumbs muted">${esc(site.brand)} / Wholesale</p><h1 class="name">Coffee for the people who pour it.</h1><p class="intro">${esc(site.wholesale.intro)}</p></header>
  <section class="section"><h2 class="sh">Enquire</h2>${inquiryForm('wholesale', site)}<p class="muted small">Or write to <a href="mailto:${esc(site.information.email)}">${esc(site.information.email)}</a>.</p></section>
</article>`;
  return layout(site, { title: 'Wholesale', description: site.wholesale.intro, path: '/wholesale/', body, bodyClass: 'text-page', coffees });
}

export function contactPage(site, coffees) {
  const body = `
<article class="column">
  <header class="section head"><p class="crumbs muted">${esc(site.brand)} / Contact</p><h1 class="name">Say hello.</h1></header>
  <section class="section"><h2 class="sh">Message</h2>${inquiryForm('contact', site)}<p class="muted small">Or write to <a href="mailto:${esc(site.information.email)}">${esc(site.information.email)}</a>.</p></section>
</article>`;
  return layout(site, { title: 'Contact', description: 'Contact Sahkō', path: '/contact/', body, bodyClass: 'text-page', coffees });
}

export function successPage(site, coffees) {
  const body = `
<article class="column" data-success>
  <header class="section head"><p class="eyebrow"><span class="macron" aria-hidden="true"></span>Order confirmed</p><h1 class="name">Thank you.</h1><p class="intro" data-success-lead>Your pre-order is confirmed. A receipt is on its way to your inbox.</p></header>
  <section class="section"><div data-success-items hidden></div><p class="prose muted">${esc(site.preorder?.shipsNote || '')}</p><p><a class="textlink" href="/#collection">Back to the collection</a></p></section>
</article>`;
  return layout(site, { title: 'Order confirmed', description: 'Pre-order confirmed', path: '/success/', body, bodyClass: 'text-page', coffees });
}

export function notFoundPage(site, coffees = []) {
  const body = `<article class="column"><header class="section head"><p class="eyebrow"><span class="macron" aria-hidden="true"></span>Not found</p><h1 class="name">That page is not in the collection.</h1></header><section class="section"><p><a class="textlink" href="/">Back to the collection</a></p></section></article>`;
  return layout(site, { title: 'Not found', path: '/404', body, bodyClass: 'text-page', coffees });
}
