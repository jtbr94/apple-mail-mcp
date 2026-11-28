#!/usr/bin/env python3
"""Extract and simplify admin-1 boundaries for the catalogue's origin countries.

Source: Natural Earth 1:10m "Admin 1 – States, Provinces" (public domain).
Usage: python3 scripts/regions.py /path/to/ne_10m_admin_1_states_provinces.shp
Writes data/regions.json (committed) so the Node build needs neither Python nor the shapefile.
"""
import json, math, sys, os
import shapefile  # pyshp

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
coffees = json.load(open(os.path.join(root, 'data', 'coffees.json'), encoding='utf-8'))
countries = {}
for c in coffees:
    countries.setdefault(c['origin']['country'], set()).add(c['origin'].get('admin1'))

A3 = {'Brazil': 'BRA', 'Colombia': 'COL', 'Guatemala': 'GTM', 'Ethiopia': 'ETH', 'Honduras': 'HND', 'Kenya': 'KEN', 'Rwanda': 'RWA', 'Peru': 'PER', 'Costa Rica': 'CRI', 'Panama': 'PAN', 'El Salvador': 'SLV', 'Nicaragua': 'NIC', 'Mexico': 'MEX', 'Indonesia': 'IDN', 'Burundi': 'BDI', 'Uganda': 'UGA', 'Tanzania': 'TZA', 'Yemen': 'YEM', 'India': 'IND', 'Vietnam': 'VNM'}
# Natural Earth spellings that differ from the catalogue
ALIAS = {'Oromia': 'Oromiya', 'Southern Nations': 'Southern Nations, Nationalities and Peoples'}

def dp(points, tol):
    """Douglas–Peucker in degrees."""
    if len(points) < 3:
        return points
    def seg_dist(p, a, b):
        (x, y), (x1, y1), (x2, y2) = p, a, b
        dx, dy = x2 - x1, y2 - y1
        if dx == dy == 0:
            return math.hypot(x - x1, y - y1)
        t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
        return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))
    stack = [(0, len(points) - 1)]
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    while stack:
        s, e = stack.pop()
        dmax, idx = 0, -1
        for i in range(s + 1, e):
            d = seg_dist(points[i], points[s], points[e])
            if d > dmax:
                dmax, idx = d, i
        if dmax > tol and idx > 0:
            keep[idx] = True
            stack.append((s, idx)); stack.append((idx, e))
    return [p for p, k in zip(points, keep) if k]

def ring_area(r):
    return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]))) / 2

sf = shapefile.Reader(sys.argv[1])
fields = [f[0] for f in sf.fields[1:]]
ix = {f: i for i, f in enumerate(fields)}
out = {'source': 'Natural Earth 1:10m Admin 1 – States, Provinces (public domain), simplified with Douglas–Peucker', 'countries': {}}
for country, wanted in countries.items():
    a3 = A3[country]
    units = []
    for sr in sf.iterShapeRecords():
        rec = sr.record
        if rec[ix['adm0_a3']] != a3:
            continue
        name = rec[ix['name_en']] or rec[ix['name']]
        raw = rec[ix['name']]
        highlighted = any(w and (w == name or w == raw or ALIAS.get(w) in (name, raw)) for w in wanted)
        tol = 0.012 if highlighted else 0.03
        shp = sr.shape
        parts = list(shp.parts) + [len(shp.points)]
        rings = []
        for s, e in zip(parts, parts[1:]):
            ring = [(round(x, 4), round(y, 4)) for x, y in shp.points[s:e]]
            if ring_area(ring) < (0.002 if highlighted else 0.02):
                continue  # drop islets
            ring = dp(ring, tol)
            if len(ring) >= 4:
                rings.append([[x, y] for x, y in ring])
        if rings:
            units.append({'name': name, 'highlight': highlighted, 'rings': rings})
    found = [u['name'] for u in units if u['highlight']]
    missing = [w for w in wanted if w and not any(w == n or ALIAS.get(w) == n or w in n for n in found)]
    if missing:
        raise SystemExit(f'{country}: highlighted units not found: {missing}; have {sorted(u["name"] for u in units)}')
    out['countries'][country] = {'a3': a3, 'units': units}
    print(country, len(units), 'units, highlighted:', found)
path = os.path.join(root, 'data', 'regions.json')
json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('wrote', path, round(os.path.getsize(path) / 1024), 'KB')
