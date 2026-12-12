# Images du README (SVG autonomes, police Atkinson embarquée) dans l'univers du site.
# Usage : python3 docs/readme/build.py   → réécrit docs/readme/*.svg
import base64, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
C = dict(rail="#5B1340", rail2="#7A1A55", railInk="#F6D9E7", railDim="#D9A9C2", ground="#FBF4F7", paper="#FFFFFF",
         grid="#F1DCE6", line="#EAD3DE", lineStrong="#DDBACB", ink="#261521", muted="#6E5664", pen="#A3175F",
         penSoft="#F7E3ED", day="#E2367E", dayInk="#B51C5A", daySoft="#FDEEF5",
         facile="#23874F", moyen="#C26A08", difficile="#C42121", jamais="#CDBDC6")
F = "Atkinson Hyperlegible, Segoe UI, Helvetica, Arial, sans-serif"


def fonts():
    b = lambda w: base64.b64encode((ROOT / f"site/fonts/atkinson-{w}.woff2").read_bytes()).decode()
    return ("<style>@font-face{font-family:'Atkinson Hyperlegible';font-weight:400;src:url(data:font/woff2;base64,%s) format('woff2')}"
            "@font-face{font-family:'Atkinson Hyperlegible';font-weight:700;src:url(data:font/woff2;base64,%s) format('woff2')}"
            "text{font-family:%s}.b{font-weight:700}.t{font-variant-numeric:tabular-nums}</style>") % (b(400), b(700), F)


def leopard(pid, name):
    inner = re.sub(r"^<svg[^>]*>|</svg>$", "", (ROOT / f"site/img/leopard-{name}.svg").read_text())
    return f'<pattern id="{pid}" width="160" height="160" patternUnits="userSpaceOnUse">{inner}</pattern>'


ICONS = {  # mêmes tracés que le sprite du site (grille 24)
    "pulse": '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
    "today": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    "list": '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    "calendar": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    "chart": '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    "file": '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    "video": '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    "archive": '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
    "wand": '<path d="M4 20L15 9M14 4v3M19 9h-3M17.5 5.5l-2 2M12 6.5L10.5 5"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "download": '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    "book": '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M9 8h7"/>',
    "checks": '<path d="M3 7l2 2 4-4M3 17l2 2 4-4M13 7h8M13 17h8"/>',
    "flag": '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    "grid": '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    "code": '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
    "browser": '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
    "database": '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    "table": '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
}


def icon(name, x, y, size=24, color=C["pen"], sw=1.8):
    s = size / 24
    return (f'<g transform="translate({x} {y}) scale({s})" fill="none" stroke="{color}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round">{ICONS[name]}</g>')


def svg(w, h, body, defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">'
            f'<defs>{fonts()}{defs}</defs>{body}</svg>')


def text(x, y, s, size=15, color=C["ink"], bold=False, anchor="start", extra=""):
    cls = ' class="b"' if bold else ""
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" text-anchor="{anchor}"{cls} {extra}>{s}</text>'


def sheet(x, y, w, h, fill=C["paper"], stroke=C["line"], r=12):
    return (f'<rect x="{x}" y="{y + 3}" width="{w}" height="{h}" rx="{r}" fill="{C["rail"]}" opacity=".06"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}"/>')


def pancarte(x, y, w, rows, today_col=13, row_h=34, label_w=150):
    """Mini pancarte : 14 colonnes-jours, points d'encre reliés."""
    cw = (w - label_w - 30) / 14  # 30px réservés à la pastille de statut
    out = [f'<rect x="{x + label_w + today_col * cw}" y="{y}" width="{cw}" height="{row_h * (len(rows) + 1)}" fill="{C["daySoft"]}"/>']
    jours = "LMMJVSDLMMJVSD"
    for i in range(14):
        cx = x + label_w + i * cw
        out.append(f'<line x1="{cx}" y1="{y}" x2="{cx}" y2="{y + row_h * (len(rows) + 1)}" stroke="{C["grid"]}"/>')
        out.append(text(cx + cw / 2, y + 22, jours[i], 11, C["dayInk"] if i == today_col else C["muted"], i == today_col, "middle"))
    for r, (num, label, cols, st) in enumerate(rows):
        ry = y + row_h * (r + 1)
        out.append(f'<line x1="{x}" y1="{ry}" x2="{x + w}" y2="{ry}" stroke="{C["grid"]}"/>')
        out.append(text(x + 10, ry + 22, num, 13, C["pen"], extra='class="b t"'))
        out.append(text(x + 52, ry + 22, label, 13, C["ink"]))
        pts = [(x + label_w + c * cw + cw / 2, ry + row_h / 2) for c in cols]
        if len(pts) > 1:
            out.append(f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}" fill="none" stroke="{C["pen"]}" stroke-width="2.4"/>')
        for a, b in pts:
            out.append(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="6.5" fill="{C["pen"]}" stroke="{C["paper"]}" stroke-width="3"/>')
        out.append(f'<circle cx="{x + w - 14}" cy="{ry + row_h / 2}" r="5.5" fill="{C[st]}"/>')
    out.append(f'<line x1="{x}" y1="{y + row_h * (len(rows) + 1)}" x2="{x + w}" y2="{y + row_h * (len(rows) + 1)}" stroke="{C["grid"]}"/>')
    return "".join(out)


def hero():
    rows = [("1", "Constipation", [1, 7, 13], "moyen"), ("170", "Plaie", [0, 12], "difficile"),
            ("4", "Douleur abdo", [2, 6, 11], "difficile"), ("42", "HTA", [5, 9], "facile"), ("288", "PEC dépression", [3, 10, 13], "facile")]
    b = [f'<rect width="1200" height="440" rx="18" fill="{C["rail"]}"/>',
         f'<rect width="1200" height="440" rx="18" fill="url(#leo)" mask="url(#fade)"/>',
         icon("pulse", 64, 70, 44, "#FFFFFF", 2.2),
         text(124, 108, "Constantes", 64, "#FFFFFF", True, extra='letter-spacing="-1.5"'),
         text(66, 160, "Le poste de révision ECOS, du premier passage au jour J.", 22, C["railInk"]),
         text(66, 192, "Stations, agenda, progression : tracés comme une pancarte.", 18, C["railDim"])]
    chips = [("356", "SDD"), ("287", "stations CREPE"), ("221", "nationales"), ("36", "gestes ICAP"), ("35", "annales CCB")]
    cx, cy = 66, 236
    for n, l in chips:
        wdt = 30 + 11.5 * len(n) + 8.2 * len(l)
        if cx + wdt > 640: cx, cy = 66, cy + 48
        b.append(f'<rect x="{cx}" y="{cy}" width="{wdt}" height="38" rx="19" fill="{C["rail2"]}"/>')
        b.append(text(cx + 16, cy + 25, f'<tspan class="b" fill="#FFFFFF">{n}</tspan> {l}', 16, C["railInk"]))
        cx += wdt + 10
    b.append(text(66, 356, "Site statique · hors ligne · aucun compte · données dans le navigateur", 15, C["railDim"]))
    b.append(text(66, 384, "Vanilla HTML · CSS · JS  —  données générées par Python, sans dépendance", 15, C["railDim"]))
    b.append(sheet(690, 50, 470, 300))
    b.append(icon("pulse", 712, 70, 20))
    b.append(text(742, 86, "Pancarte · 14 derniers jours", 16, C["ink"], True))
    b.append(pancarte(700, 106, 450, rows, row_h=38, label_w=140))
    b.append(text(712, 384, "chaque point est un passage, relié à l’encre ; aujourd’hui est en rose vif", 13, C["railDim"]))
    defs = leopard("leo", "rail") + ('<linearGradient id="g" x1="0" x2="1"><stop offset=".35" stop-color="#fff" stop-opacity="0"/>'
                                    '<stop offset="1" stop-color="#fff"/></linearGradient><mask id="fade"><rect width="1200" height="440" fill="url(#g)"/></mask>')
    return svg(1200, 440, "".join(b), defs)


def journee():
    cols = [("today", "Le matin", "Aujourd’hui", ["Le plan du jour, coché au fil de l’eau", "La pancarte des 14 derniers jours", "« À reprendre » : les rouges en attente"]),
            ("list", "Pendant l’entraînement", "Les 356 SDD", ["Taper / puis le n° : la SDD s’ouvre", "Ses stations CREPE et nationales", "+1 passage, difficulté en un clic"]),
            ("chart", "Le soir", "Progression · Agenda", ["L’avancement par famille et matière", "« Recharger » l’agenda selon le niveau", "Écrire ses fiches, liées aux SDD"])]
    b = [f'<rect width="1200" height="400" rx="18" fill="{C["ground"]}"/>',
         text(48, 62, "Une journée avec Constantes", 28, C["ink"], True),
         text(48, 92, "Trois moments, trois vues ; le prochain geste utile est toujours à un clic.", 17, C["muted"])]
    # la ligne de temps, tracée comme une constante
    xs = [48 + 180 + i * 372 for i in range(3)]
    b.append(f'<line x1="48" y1="132" x2="1152" y2="132" stroke="{C["lineStrong"]}" stroke-dasharray="2 6" stroke-linecap="round"/>')
    b.append(f'<polyline points="{" ".join(f"{x},132" for x in xs)}" fill="none" stroke="{C["pen"]}" stroke-width="2.4"/>')
    for i, (ic, moment, vue, items) in enumerate(cols):
        x = 48 + i * 372
        b.append(f'<circle cx="{xs[i]}" cy="132" r="8" fill="{C["day"] if i == 0 else C["pen"]}" stroke="{C["ground"]}" stroke-width="4"/>')
        b.append(sheet(x, 160, 356, 200))
        b.append(f'<rect x="{x + 20}" y="180" width="44" height="44" rx="10" fill="{C["penSoft"]}"/>')
        b.append(icon(ic, x + 30, 190, 24))
        b.append(text(x + 78, 197, moment, 13, C["muted"], extra='letter-spacing=".5"'))
        b.append(text(x + 78, 220, vue, 19, C["ink"], True))
        for k, it in enumerate(items):
            yy = 266 + k * 30
            b.append(f'<circle cx="{x + 30}" cy="{yy - 5}" r="4" fill="{C["pen"]}"/>')
            b.append(text(x + 44, yy, it, 15, C["ink"]))
    return svg(1200, 400, "".join(b))


def priorite():
    groups = [("jamais", "Jamais faites", "d’abord"), ("difficile", "Difficiles", "puis"), ("moyen", "Moyennes", "puis"), ("facile", "Faciles", "les plus anciennes d’abord")]
    b = [f'<rect width="1200" height="380" rx="18" fill="{C["paper"]}" stroke="{C["line"]}"/>',
         icon("wand", 48, 44, 26), text(86, 66, "« Recharger selon ma progression »", 26, C["ink"], True),
         text(48, 100, "L’agenda est vidé à partir d’aujourd’hui (le passé et les SDD cochées restent), puis rempli dans cet ordre :", 16, C["muted"])]
    x = 48
    for i, (st, lab, sub) in enumerate(groups):
        b.append(f'<rect x="{x}" y="128" width="236" height="86" rx="12" fill="{C["ground"]}" stroke="{C["line"]}"/>')
        for k in range(5):
            b.append(f'<circle cx="{x + 26 + k * 20}" cy="154" r="6.5" fill="{C[st]}"/>')
        b.append(text(x + 18, 188, lab, 18, C["ink"], True))
        b.append(text(x + 18, 206, sub, 13, C["muted"]))
        if i < 3:
            b.append(f'<path d="M{x + 244} 171h22m-7-7 7 7-7 7" fill="none" stroke="{C["pen"]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
        x += 274
    # les jours remplis jusqu'à l'objectif
    order = ["jamais"] * 7 + ["difficile"] * 4 + ["moyen"] * 3 + ["facile"] * 4
    b.append(text(48, 262, "Chaque jour reçoit « SDD par jour » ; aujourd’hui est seulement complété, sans reproposer ce qui est déjà fait.", 15, C["ink"]))
    jours = ["sam. 12", "dim. 13", "lun. 14", "mar. 15", "mer. 16", "jeu. 17"]
    k = 0
    for d, j in enumerate(jours):
        dx = 48 + d * 184
        today = d == 0
        b.append(f'<rect x="{dx}" y="280" width="172" height="72" rx="10" fill="{C["paper"]}" stroke="{C["day"] if today else C["line"]}" stroke-width="{2 if today else 1}"/>')
        b.append(text(dx + 14, 302, j, 13, C["dayInk"] if today else C["ink"], True))
        for s in range(3):
            cx = dx + 24 + s * 26
            if today and s == 0:
                b.append(f'<rect x="{cx - 8}" y="{318}" width="16" height="16" rx="3" fill="{C["pen"]}"/>'
                         f'<path d="M{cx - 4} 326l3 3 5-6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>')
                continue
            b.append(f'<circle cx="{cx}" cy="326" r="7" fill="{C[order[k % len(order)]]}"/>')
            k += 1
    return svg(1200, 380, "".join(b))


def donnees():
    sources = [("table", "Tableur perso", "tableau-perso.xlsx · SDD, familles, matières"),
               ("book", "Tutorat CREPE", "export console · banque locale + récap"),
               ("grid", "Banques nationales", "Google Sheets · validées médecins / étudiants"),
               ("video", "ICAP Lyon 1", "page des 36 vidéos de gestes"),
               ("archive", "Annales CCB Rennes", "fichiers Drive des concours blancs")]
    b = [f'<rect width="1200" height="520" rx="18" fill="{C["ground"]}"/>',
         text(48, 62, "D’où viennent les données", 28, C["ink"], True),
         text(48, 92, "Tout est croisé par numéro de SDD, une fois, en local ; le site n’appelle aucun serveur.", 17, C["muted"])]
    for i, (ic, t, s) in enumerate(sources):
        y = 124 + i * 74
        b.append(sheet(48, y, 340, 62, r=10))
        b.append(icon(ic, 64, y + 19, 24))
        b.append(text(102, y + 28, t, 16, C["ink"], True))
        b.append(text(102, y + 48, s, 13, C["muted"]))
        b.append(f'<path d="M388 {y + 31} C 430 {y + 31}, 430 275, 466 275" fill="none" stroke="{C["lineStrong"]}" stroke-width="2"/>')
        b.append(f'<circle cx="388" cy="{y + 31}" r="4" fill="{C["pen"]}"/>')
    # le script
    b.append(f'<rect x="466" y="222" width="250" height="106" rx="12" fill="{C["rail"]}"/>')
    b.append(f'<rect x="466" y="222" width="250" height="106" rx="12" fill="url(#leo)" opacity=".9"/>')
    b.append(icon("code", 486, 242, 24, "#FFFFFF"))
    b.append(text(522, 262, "build_data.py", 18, "#FFFFFF", True))
    b.append(text(486, 292, "Python 3, sans dépendance", 14, C["railInk"]))
    b.append(text(486, 312, "normalise · fusionne · titre", 14, C["railDim"]))
    b.append(f'<path d="M716 275h44m-8-8 8 8-8 8" fill="none" stroke="{C["pen"]}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
    # le navigateur
    b.append(sheet(770, 124, 382, 300))
    b.append(icon("browser", 790, 144, 24))
    b.append(text(826, 162, "site/  ·  ouvert en file://", 17, C["ink"], True))
    files = [("data.js", "les 356 SDD et leurs liens, généré"), ("logic.js", "passages, priorités, agenda (testé)"),
             ("store.js", "localStorage + IndexedDB"), ("app.js", "vues, routeur, raccourcis")]
    for i, (f, d) in enumerate(files):
        y = 186 + i * 46
        b.append(f'<rect x="790" y="{y}" width="342" height="38" rx="8" fill="{C["penSoft"] if i == 0 else C["ground"]}"/>')
        b.append(text(804, y + 25, f, 15, C["pen"], True))
        b.append(text(884, y + 25, d, 14, C["muted"]))
    b.append(icon("database", 790, 384, 22, C["muted"]))
    b.append(text(822, 401, "état et fichiers joints restent dans le navigateur", 14, C["muted"]))
    # sauvegarde
    b.append(f'<path d="M961 424v26" stroke="{C["pen"]}" stroke-width="2.4" stroke-linecap="round"/><path d="M953 442l8 8 8-8" fill="none" stroke="{C["pen"]}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
    b.append(f'<rect x="812" y="458" width="298" height="40" rx="20" fill="{C["pen"]}"/>')
    b.append(icon("download", 830, 467, 22, "#FFFFFF"))
    b.append(text(860, 484, "Sauvegarder → un fichier .json", 15, "#FFFFFF", True))
    return svg(1200, 520, "".join(b), leopard("leo", "on"))


def palette():
    sw = [("rail", "Rail framboise", C["rail"]), ("pen", "Encre stylo", C["pen"]), ("day", "Encre du jour", C["day"]),
          ("ground", "Sol rosé", C["ground"]), ("facile", "Facile", C["facile"]), ("moyen", "Moyen", C["moyen"]),
          ("difficile", "Difficile", C["difficile"]), ("jamais", "Jamais faite", C["jamais"])]
    b = [f'<rect width="1200" height="200" rx="18" fill="{C["paper"]}" stroke="{C["line"]}"/>']
    for i, (k, lab, hexa) in enumerate(sw):
        x = 40 + i * 141
        b.append(f'<rect x="{x}" y="36" width="125" height="82" rx="10" fill="{hexa}" stroke="{C["line"]}"/>')
        if k == "rail":
            b.append(f'<rect x="{x}" y="36" width="125" height="82" rx="10" fill="url(#leo)"/>')
        b.append(text(x, 144, lab, 15, C["ink"], True))
        b.append(text(x, 166, hexa, 13, C["muted"], extra='class="t"'))
    return svg(1200, 200, "".join(b), leopard("leo", "rail"))


if __name__ == "__main__":
    for name, fn in [("hero", hero), ("journee", journee), ("priorite", priorite), ("donnees", donnees), ("palette", palette)]:
        (OUT / f"{name}.svg").write_text(fn())
        print(name, (OUT / f"{name}.svg").stat().st_size // 1024, "Ko")
