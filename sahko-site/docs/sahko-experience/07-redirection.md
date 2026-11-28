# 07 · Redirection: from the orbital atelier to a storefront on Le Labo's skeleton

Date: 2026-11-28. Owner feedback after seeing the atelier prototype: it read as a phone layout scaled up, spacing felt odd on desktop, and the carousel should go. The owner asked to emulate Le Labo's website layout, not copy it, while keeping Sahkō's identity and everything already built (data, Stripe pre-orders, discovery modes, atlas, About/Wholesale/Contact).

## What was inspected (direct observation this time)
Le Labo (www.lelabofragrances.com), desktop 1440 and phone 390, 2026-11-28, after the location gate:
- **Announcement bar** (dark, one line of service copy) above a **quiet header**: logo left, a row of uppercase 12–13 px nav links, utility icons right; 81 px tall. Phone: hamburger, search, centred logo, bag.
- **Home**: a full-bleed photographic hero with a strip of three to four captions at its foot (title, one line, "View more"); then a dense multi-column footer with a newsletter block. Phone: the hero caption is single, then full-width image cards per category, then two-up product cards, then accordion footer.
- **Collection**: breadcrumb, uppercase title, then a **stack of wide bordered panels**, one per product, ~1200 px wide, generous vertical rhythm.
- **Product**: a full-bleed banner image with the breadcrumb on it, then a **bordered content column** split by hairlines: tabs, name + one-line description, uppercase section heading, a **grid of variant cards** (image on grey, name bar, size/price lines, "Add to Cart" as text), further sections. Phone: same column, two-up cards.
- **About**: banner, then a bordered column of sections with uppercase headings and monospaced body lines.
- Type: condensed bold grotesque for headings (uppercase), a typewriter mono for descriptions and prices, Helvetica for utility. Ground `#f6f8f6`, black ink, light grey hairlines.

## Translation (principles, not assets)
| Le Labo device | Sahkō version |
|---|---|
| Dark announcement bar | The pre-order promise from `site.json` ("roast to order, ship within 10 days") |
| Uppercase grotesque nav | Inter 12 px, 0.1 em tracking, uppercase; serif wordmark stays |
| Photo hero + caption strip | The brand file's farm photograph; three captions: The collection / By origin / By profile, each a real entry point (the last two open the Origin atlas or Profile chips) |
| Wide product panels | One bordered panel per coffee: bag on the surface tone left, serif name, origin line, intro, four sensory icons, three facts (altitude, harvest, roast), View + from-price |
| Banner over bordered column | Dark banner with the roasted-bean photograph; sections: head, Specifications (4-up grid), Tasting notes + The lot, Order (variant cards), Also in the collection |
| Variant cards | One card per weight, each its own small form: bag on surface, name bar, size and price, quantity + "Pre-order" as text |
| Dense footer | Four columns: pages, coffees, order facts, contact |
| Mono descriptions | Not adopted: Sahkō's voice is the light sans; the mono would read as borrowed |

## Desktop and phone composed separately
Two explicit stylesheets sections. Desktop: 1200 px bordered column, 5/7 panel split, 4-up specs, 5-up related cards, 4-column footer, caption strip over the hero. Tablet (810–1099): 1/1 panels, 2-up specs, 3-up related. Phone: header 60 px with menu/logo/theme, hero as a plain photograph with the captions as stacked rows under it, the collection as a **two-up card grid** (name, origin, price, View; intro and notes hidden), banner 240 px, 2-up specs and offers, 2-column footer. Below 360 px everything is single column.

## Kept from the previous rounds
Catalogue data and sensory families, Stripe Checkout and the inquiry relay, theme with no flash, Origin Atlas (now inside the collection's Origin filter), Profile chips, legacy redirects, sitemap, the bean mark, the macron as the one ornament.

## Removed
The orbital carousel, the shared-element inspection and their tests and controller (in git history under commits "Rebuild the Sahkō site as The Coffee Atelier" and "Add the Origin Atlas"). The home no longer needs hash routing in the sandbox.


## Addendum · region-level atlas (2026-11-28, later)
Owner asked for the atlas to run full width on desktop and, on choosing a country, to zoom into the growing region. Done with public-domain data only:
- `scripts/regions.py` reads Natural Earth 1:10m Admin 1 (states/provinces), keeps every unit of the four origin countries, simplifies them (Douglas–Peucker 0.03°, 0.012° for highlighted units) and writes `data/regions.json` (135 KB, committed). The shapefile itself is not committed.
- Each coffee now carries `origin.admin1` (and `origin.zone` where the growing zone is below state level): Cerrado and Minas → Minas Gerais; Cauca → Cauca; Antigua → Sacatepéquez; Guji → Oromia (Guji Zone); Yirgacheffe → Southern Nations (Gedeo Zone). Natural Earth has no zone-level boundaries, so Guji and Gedeo are labelled but the fill is the state. No farm pins.
- `scripts/atlas.mjs` adds a detail layer per country (faint admin outlines, fillable growing regions tagged with coffee slugs), a mainland bounding box per country and a centroid per growing region.
- `collection.js` zooms the map to the country's box with a CSS transform (strokes are divided by the zoom factor so they stay hairline), fades the coarse 1:110m country outline out and the 1:10m detail in, moves the markers with the map, swaps country markers for region markers (coffee name + region), and offers "Back to the world". Chips, markers, outlines and the URL stay in sync.
