# Motif léopard moderne de site/img : rosettes en arcs épais à bouts ronds + petites taches, tuile raccordable.
# Usage : python3 tools/leopard.py site/img  (graine fixe : le motif est reproductible)
import math, random, sys, urllib.parse
random.seed(7)
W = 160
def arc(cx, cy, r, a0, a1):
    x0, y0 = cx + r*math.cos(a0), cy + r*math.sin(a0)
    x1, y1 = cx + r*math.cos(a1), cy + r*math.sin(a1)
    return f'M{x0:.1f} {y0:.1f}A{r:.1f} {r:.1f} 0 0 1 {x1:.1f} {y1:.1f}'
centers = [(24, 26), (88, 18), (138, 52), (58, 72), (112, 104), (22, 118), (74, 140), (150, 146), (40, 0), (0, 70)]
arcs, centres, spots = [], [], []
for cx, cy in centers:
    r = random.uniform(8, 11.5)
    n = random.choice([3, 3, 4])
    start = random.uniform(0, 2*math.pi)
    seg = 2*math.pi/n
    for k in range(n):
        a0 = start + k*seg + random.uniform(.25, .45)
        a1 = start + (k+1)*seg - random.uniform(.25, .45)
        for dx in (-W, 0, W):
            for dy in (-W, 0, W):
                if -r-4 < cx+dx < W+r+4 and -r-4 < cy+dy < W+r+4: arcs.append(arc(cx+dx, cy+dy, r, a0, a1))
    for dx in (-W, 0, W):
        for dy in (-W, 0, W):
            if -r < cx+dx < W+r and -r < cy+dy < W+r: centres.append(f'<circle cx="{cx+dx+random.uniform(-1,1):.1f}" cy="{cy+dy:.1f}" r="{r*.42:.1f}"/>')
for _ in range(14):
    x, y, s = random.uniform(0, W), random.uniform(0, W), random.uniform(1.6, 2.8)
    if min(math.hypot(x-cx, y-cy) for cx, cy in centers) < 18: continue
    for dx in (-W, 0, W):
        for dy in (-W, 0, W):
            if -4 < x+dx < W+4 and -4 < y+dy < W+4: spots.append(f'<circle cx="{x+dx:.1f}" cy="{y+dy:.1f}" r="{s:.1f}"/>')
def tile(ring, centre):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{W}" viewBox="0 0 {W} {W}">'
            f'<g fill="{centre}">{"".join(centres)}</g>'
            f'<path fill="none" stroke="{ring}" stroke-width="4.2" stroke-linecap="round" d="{"".join(arcs)}"/>'
            f'<g fill="{ring}">{"".join(spots)}</g></svg>')
def uri(svg): return 'url("data:image/svg+xml,' + urllib.parse.quote(svg, safe=' =:/"<>') .replace('"', "'") + '")'
for name, ring, centre in [('rail', '#6F1D52', '#64174A'), ('soft', '#F2D7E4', '#F8E9F0'), ('on', '#6A1A4E', '#61164A')]:
    svg = tile(ring, centre)
    open(sys.argv[1] + f'/leopard-{name}.svg', 'w').write(svg)
