#!/usr/bin/env python3
"""Écrit les pages anglaise (en/index.html) et espagnole (es/index.html).

Usage :
    python3 outils/pages-langues.py            # écrit les deux pages
    python3 outils/pages-langues.py --verifier # échoue si une page n'est pas à jour

Les prix des plats sont lus dans assets/data/menu.json : relancé par
outils/carte-statique.py, ce script garde les trois langues alignées sur la carte.
Les textes traduits sont dans TEXTES ci-dessous (base fournie par Inti, déc. 2026).
Les noms de plats ne sont jamais traduits ; un plat absent de menu.json disparaît.
"""
import html
import json
import pathlib
import re
import sys

RACINE = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://barriolatino.github.io/Barrio-latino/"
WHATSAPP = "33763920998"

# Carte complète : rubriques (id de menu.json) → (anglais, espagnol)
RUBRIQUES = {
    "entrees": ("Starters", "Entrantes"), "plats": ("Mains", "Platos"), "mexicain": ("Mexican", "Mexicano"),
    "desserts": ("Desserts", "Postres"), "cocktails": ("Cocktails", "Cócteles"), "bieres": ("Beers", "Cervezas"),
    "vins": ("Wines (bottle)", "Vinos (botella)"), "sans-alcool": ("Soft drinks", "Sin alcohol"),
    "cafes": ("Coffees", "Cafés"),
}

# Traductions rangées par TEXTE FRANÇAIS de menu.json (descriptions et notes de rubrique).
# Si le texte français change, la traduction n'est plus trouvée et la page affiche le
# français : jamais une traduction périmée. Les prix viennent toujours de menu.json.
TRADUCTIONS = {
    "Chips de maïs, guacamole, pico de gallo, poulet ou bœuf effiloché et cheddar fondu. Existe en version végétarienne.":
        ("Corn chips, guacamole, pico de gallo, pulled chicken or beef and melted cheddar. Vegetarian version available.",
         "Totopos de maíz, guacamole, pico de gallo, pollo o res desmechados y cheddar fundido. También en versión vegetariana."),
    "Poisson mariné au citron vert, sauce leche de tigre, oignons et camote.":
        ("Fish marinated in lime, leche de tigre, onion and sweet potato.", "Pescado marinado en limón, leche de tigre, cebolla y camote."),
    "Chausson à la viande effilochée.": ("Turnover filled with pulled meat.", "Empanada rellena de carne desmechada."),
    "Bâtonnets de fromage accompagnés de guacamole.": ("Cheese sticks served with guacamole.", "Palitos de queso con guacamole."),
    "Bananes plantains, viande effilochée et guacamole.": ("Plantains, pulled meat and guacamole.", "Patacones, carne desmechada y guacamole."),
    "Porc croustillant, bœuf effiloché, riz, haricots rouges cuisinés et banane plantain.":
        ("Crispy pork, pulled beef, rice, stewed red beans and plantain.", "Cerdo crujiente, res desmechada, arroz, frijoles rojos guisados y plátano."),
    "Saucisse fumée, poulet croustillant, frites et salade sauce Gigi.":
        ("Smoked sausage, crispy chicken, fries and salad with Gigi’s sauce.", "Salchicha ahumada, pollo crujiente, papas fritas y ensalada con salsa de Gigi."),
    "Poitrine de porc croustillante, pommes de terre sautées et banane plantain.":
        ("Crispy pork belly, sautéed potatoes and plantain.", "Panceta de cerdo crujiente, papas salteadas y plátano."),
    "Bœuf sauté aux oignons, tomates et sauce soja, accompagné de pommes de terre sautées et de riz.":
        ("Beef stir-fried with onion, tomato and soy sauce, with sautéed potatoes and rice.", "Res salteada con cebolla, tomate y sillao, con papas salteadas y arroz."),
    "Haricots rouges cuisinés, riz, bananes plantains, totopos et guacamole.":
        ("Stewed red beans, rice, plantain, totopos and guacamole.", "Frijoles rojos guisados, arroz, plátano, totopos y guacamole."),
    "Galette de maïs, guacamole, pico de gallo. Au choix : poulet et/ou bœuf.":
        ("Corn tortilla, guacamole, pico de gallo. Chicken and/or beef.", "Tortilla de maíz, guacamole, pico de gallo. Pollo y/o res."),
    "Galette de blé, effiloché de poulet et cheddar fondu. Existe en version végétarienne.":
        ("Wheat tortilla, pulled chicken and melted cheddar. Vegetarian version available.", "Tortilla de trigo, pollo desmechado y cheddar fundido. También en versión vegetariana."),
    "Gâteau aux trois laits recouvert de chantilly.": ("Three-milk cake topped with whipped cream.", "Torta de tres leches cubierta de chantilly."),
    "Gâteau au chocolat recouvert de la ganache de Gigi.": ("Chocolate cake topped with Gigi’s ganache.", "Torta de chocolate cubierta con la ganache de Gigi."),
    "Servi avec un coulis aux fruits de la passion.": ("Served with a passion fruit coulis.", "Servido con coulis de maracuyá."),
    "Le classique péruvien : pisco, citron vert, sirop de sucre et blanc d’œuf.":
        ("The Peruvian classic: pisco, lime, sugar syrup and egg white.", "El clásico peruano: pisco, limón, jarabe de azúcar y clara de huevo."),
    "Tequila, sirop de sucre et jus de citron vert.": ("Tequila, sugar syrup and lime juice.", "Tequila, jarabe de azúcar y jugo de limón."),
    "Rhum, ananas et crème de coco.": ("Rum, pineapple and coconut cream.", "Ron, piña y crema de coco."),
    "Rhum, menthe fraîche, citron vert et eau gazeuse.": ("Rum, fresh mint, lime and sparkling water.", "Ron, hierbabuena, limón y agua con gas."),
    "Rhum, cola et citron vert.": ("Rum, cola and lime.", "Ron, cola y limón."),
    "Pisco, ginger ale et citron vert.": ("Pisco, ginger ale and lime.", "Pisco, ginger ale y limón."),
    "Pérou.": ("Peru.", "Perú."), "Argentine.": ("Argentina.", "Argentina."),
    "Mexique.": ("Mexico.", "México."), "Colombie.": ("Colombia.", "Colombia."),
    "Chili. La bouteille.": ("Chile. Per bottle.", "Chile. La botella."),
    "Argentine. La bouteille.": ("Argentina. Per bottle.", "Argentina. La botella."),
    "Boisson maltée colombienne.": ("Colombian malt drink.", "Bebida de malta colombiana."),
    "Le soda emblématique du Pérou.": ("Peru’s iconic soft drink.", "La gaseosa emblemática del Perú."),
    "Citronnade glacée.": ("Frozen lemonade.", "Limonada helada."),
    "Selon les fruits du moment.": ("Made with seasonal fruit.", "Según la fruta de temporada."),
    "Cocktails sans alcool : 7 € · Digestif : 6 €": ("Alcohol-free cocktails: €7 · Digestif: €6", "Cócteles sin alcohol: 7 € · Digestivo: 6 €"),
    "22 € la bouteille": ("€22 per bottle", "22 € la botella"),
}

TEXTES = {
    "en": {
        "i": 0, "locale": "en_GB",
        "title": "Barrio Latino — Peruvian & Latin American restaurant in Clermont-Ferrand",
        "description": "Four Latin American cuisines in the historic centre of Clermont-Ferrand: Peru, Colombia, Venezuela and Mexico. Ceviche, lomo saltado, tacos, pisco sour. 9 rue du Port.",
        "kicker": "Peru · Colombia · Venezuela · Mexico",
        "h1": "Peruvian & Latin American restaurant in <span class=\"brush\" style=\"--brush:#F5B921\"><span>Clermont-Ferrand</span></span>",
        "tagline": "Four Latin American cuisines, one address in the historic centre: Peru, Colombia, Venezuela and Mexico.",
        "avis_avant": "on Google,", "avis_apres": "reviews",
        "reouverture": "We reopen on Wednesday 6 January 2027", "reouverture_detail": "Closed for the holidays until 2 January inclusive",
        "jours_ouverts": "Wednesday to Saturday",
        "book": "Book a table", "wa_book": "Book on WhatsApp",
        "wa_text": "Hello Barrio Latino! I would like to book a table.\n\nDate: \nTime: \nNumber of guests: \nName: ",
        "photo_alt": "Gianella and Clément Pélissier in the Barrio Latino dining room, in front of the pink neon sign and the plant wall.",
        "story_eyebrow": "Our story", "story_h2": "A family address in the rue du Port",
        "story": "In 2025, Gianella, originally from Lima, and Clément took over Barrio Latino. Gianella had worked here both in the dining room and the kitchen. The décor was redesigned in their image — pink neon, paper fans, handmade hibiscus flowers — while the menu keeps its South American identity with a Peruvian touch.",
        "menu_eyebrow": "Menu", "menu_h2": "From ceviche to pisco sour, everything is homemade",
        "menu_intro": "Four cuisines on one menu. Dishes are made for sharing: that is the best way to taste your way around it.",
        "menu_regimes": "Vegetarian version available for quesadillas and nachotes. Several dishes are naturally gluten-free (tacos and empanadas made with corn flour, ceviche).",
        "vege": "Vegetarian",
        "menu_note": "Prices include VAT. The menu may change with the seasons. Allergens: <a href=\"../assets/docs/tableau-allergenes.pdf\" target=\"_blank\" rel=\"noopener\">dish-by-dish table</a> (PDF, in French).",
        "cat_eyebrow": "Catering & private events", "cat_h2": "Barrio Latino comes to your event",
        "catering": "Catering & private events: buffets from €20 to €30 per person, and cocktail jars ready to serve — mojito or piña colada, €40 for 3 litres, €100 for 8 litres. Our dining room seats 40 to 50 guests for private events; at your home or venue, we can cater for larger groups.",
        "temoignage": "“Thank you again for this wonderful service, everyone seemed very satisfied.”", "temoignage_qui": "Christmas buffet",
        "jar3": "3-litre jar", "jar8": "8-litre jar", "buffet": "per person, buffet",
        "quote": "Free quote on WhatsApp",
        "wa_quote": "Hello Barrio Latino! I would like a catering quote.\n\nType of event: \nDate: \nPlace: \nNumber of guests: ",
        "info_eyebrow": "Practical information", "info_h2": "Hours, address and access",
        "fetes_h3": "Christmas holidays",
        "fetes": "<strong>Closed from Thursday 24 December to Saturday 2 January inclusive,</strong> except <strong>Saturday 26 December</strong>: exceptionally open for lunch and dinner (12:30–2:30 pm · 7:00–10:00 pm).<br>We reopen on Wednesday 6 January at the usual times.",
        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "open": "12:30–2:30 pm · 7:00–10:00 pm", "closed": "Closed",
        "f_address": "Address", "address": "9 rue du Port, 63000 Clermont-Ferrand<br>Historic centre, a few minutes’ walk from the cathedral.",
        "f_phone": "Phone", "f_parking": "Parking", "parking": "Cathedral car park, a few minutes’ walk away.",
        "f_pay": "Payment", "pay": "Cash, cards and meal vouchers accepted.",
        "f_access": "Accessibility", "access": "The dining room is in the basement and is not wheelchair accessible. Call us before coming and we will look for the best solution with you.",
        "booking": "Booking recommended, especially on Friday and Saturday evenings, by phone or WhatsApp.",
        "faq_eyebrow": "FAQ", "faq_h2": "Before you come",
        "faq": [
            ("What are the opening hours?", "Wednesday to Saturday, 12:30–2:30 pm and 7:00–10:00 pm. Closed Sunday, Monday and Tuesday. Over the Christmas holidays, check the notice in the practical information."),
            ("Do I need to book?", "Booking is recommended, especially on Friday and Saturday evenings, by phone on +33 9 81 92 40 25 or on WhatsApp at +33 7 63 92 09 98."),
            ("Are there vegetarian and gluten-free options?", "Yes: plato vegetariano, vegetarian quesadillas, tequeños, nachotes… Several dishes are naturally gluten-free (tacos and empanadas made with corn flour, ceviche). Tell us about any allergies when you book."),
            ("Where can I park?", "The cathedral car park is a few minutes’ walk away, and the historic centre is easy to explore on foot from the cathedral."),
        ],
        "footer_fr": "Version française", "legal": "Legal notice (in French)",
        "lang_label": "Site language", "brand_sub": "Latin American cuisines", "home": "Barrio Latino, back to top",
    },
    "es": {
        "i": 1, "locale": "es_ES",
        "title": "Barrio Latino — Restaurante peruano y latinoamericano en Clermont-Ferrand",
        "description": "Cuatro cocinas de América Latina en el centro histórico de Clermont-Ferrand: Perú, Colombia, Venezuela y México. Ceviche, lomo saltado, tacos, pisco sour. 9 rue du Port.",
        "kicker": "Perú · Colombia · Venezuela · México",
        "h1": "Restaurante peruano y latinoamericano en <span class=\"brush\" style=\"--brush:#F5B921\"><span>Clermont-Ferrand</span></span>",
        "tagline": "Cuatro cocinas de América Latina en una sola dirección del centro histórico: Perú, Colombia, Venezuela y México.",
        "avis_avant": "en Google,", "avis_apres": "opiniones",
        "reouverture": "Reabrimos el miércoles 6 de enero de 2027", "reouverture_detail": "Cerrado por las fiestas hasta el 2 de enero inclusive",
        "jours_ouverts": "De miércoles a sábado",
        "book": "Reservar una mesa", "wa_book": "Reservar por WhatsApp",
        "wa_text": "¡Hola Barrio Latino! Quisiera reservar una mesa.\n\nFecha: \nHora: \nNúmero de personas: \nNombre: ",
        "photo_alt": "Gianella y Clément Pélissier en la sala del Barrio Latino, delante del neón rosa y del muro vegetal.",
        "story_eyebrow": "Nuestra historia", "story_h2": "Una casa familiar en la rue du Port",
        "story": "En 2025, Gianella, originaria de Lima, y Clément retomaron el Barrio Latino. Gianella había trabajado aquí tanto en sala como en cocina. La decoración se renovó a su imagen — neón rosa, abanicos de papel, flores de hibisco hechas a mano — y la carta mantiene su identidad sudamericana con un toque peruano.",
        "menu_eyebrow": "Carta", "menu_h2": "Del ceviche al pisco sour, todo es casero",
        "menu_intro": "Cuatro cocinas en una sola carta. Los platos se comparten: es la mejor manera de recorrerla.",
        "menu_regimes": "Quesadillas y nachotes disponibles en versión vegetariana. Varios platos son naturalmente sin gluten (tacos y empanadas de harina de maíz, ceviche).",
        "vege": "Vegetariano",
        "menu_note": "Precios con IVA incluido. La carta puede cambiar según la temporada. Alérgenos: <a href=\"../assets/docs/tableau-allergenes.pdf\" target=\"_blank\" rel=\"noopener\">tabla plato por plato</a> (PDF, en francés).",
        "cat_eyebrow": "Catering y eventos", "cat_h2": "El Barrio Latino va a tu evento",
        "catering": "Catering y eventos privados: bufés de 20 a 30 € por persona y jarras de cócteles listas para servir — mojito o piña colada, 40 € la jarra de 3 litros y 100 € la de 8 litros. Nuestra sala acoge de 40 a 50 personas en eventos privados; en tu casa o en tu lugar, podemos atender grupos más grandes.",
        "temoignage": "«Muchas gracias por esta hermosa prestación, todo el mundo parecía muy satisfecho.»", "temoignage_qui": "bufé de Navidad",
        "jar3": "jarra de 3 litros", "jar8": "jarra de 8 litros", "buffet": "por persona, bufé",
        "quote": "Presupuesto gratis por WhatsApp",
        "wa_quote": "¡Hola Barrio Latino! Quisiera un presupuesto de catering.\n\nTipo de evento: \nFecha: \nLugar: \nNúmero de personas: ",
        "info_eyebrow": "Información práctica", "info_h2": "Horario, dirección y acceso",
        "fetes_h3": "Fiestas de fin de año",
        "fetes": "<strong>Cerrado del jueves 24 de diciembre al sábado 2 de enero inclusive,</strong> salvo el <strong>sábado 26 de diciembre</strong>: abierto excepcionalmente a mediodía y por la noche (12:30–14:30 · 19:00–22:00).<br>Reabrimos el miércoles 6 de enero en el horario habitual.",
        "days": ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
        "open": "12:30 – 14:30 · 19:00 – 22:00", "closed": "Cerrado",
        "f_address": "Dirección", "address": "9 rue du Port, 63000 Clermont-Ferrand<br>Centro histórico, a pocos minutos a pie de la catedral.",
        "f_phone": "Teléfono", "f_parking": "Aparcamiento", "parking": "Parking de la catedral, a pocos minutos a pie.",
        "f_pay": "Pago", "pay": "Aceptamos efectivo, tarjeta y títulos restaurante.",
        "f_access": "Accesibilidad", "access": "La sala está en el sótano y no es accesible para personas con movilidad reducida. Llámanos antes de venir y buscaremos la mejor solución contigo.",
        "booking": "Se recomienda reservar, sobre todo los viernes y sábados por la noche, por teléfono o WhatsApp.",
        "faq_eyebrow": "Preguntas frecuentes", "faq_h2": "Antes de venir",
        "faq": [
            ("¿Cuál es el horario?", "De miércoles a sábado, de 12:30 a 14:30 y de 19:00 a 22:00. Cerrado domingo, lunes y martes. Durante las fiestas de fin de año, consulta el aviso en la información práctica."),
            ("¿Hay que reservar?", "Se recomienda reservar, sobre todo los viernes y sábados por la noche, por teléfono al +33 9 81 92 40 25 o por WhatsApp al +33 7 63 92 09 98."),
            ("¿Hay opciones vegetarianas y sin gluten?", "Sí: plato vegetariano, quesadillas vegetarianas, tequeños, nachotes… Varios platos son naturalmente sin gluten (tacos y empanadas de harina de maíz, ceviche). Avísanos de tus alergias al reservar."),
            ("¿Dónde aparcar?", "El parking de la catedral está a pocos minutos a pie, y el centro histórico se recorre fácilmente a pie desde la catedral."),
        ],
        "footer_fr": "Versión en francés", "legal": "Aviso legal (en francés)",
        "lang_label": "Idioma del sitio", "brand_sub": "Cocinas de América Latina", "home": "Barrio Latino, volver arriba",
    },
}

DOW = [1, 2, 3, 4, 5, 6, 0]  # data-dow des lignes, comme sur la page française


def e(s):
    return html.escape(s, quote=True)


def wa(texte):
    from urllib.parse import quote
    return f"https://wa.me/{WHATSAPP}?text={quote(texte)}"


def prix(p, lang):
    m = re.search(r"\d+(?:,\d+)?", p)
    if not m:
        return e(p)
    return f"€{m.group().replace(',', '.')}" if lang == "en" else f"{m.group()}&nbsp;€"


def svg(index_html, classe):
    m = re.search(rf'<svg class="{classe}".*?</svg>', index_html, re.S)
    if not m:
        sys.exit(f"ERREUR : ornement {classe} introuvable dans index.html")
    return m.group()


def page(lang, menu, index_html, avis):
    T = TEXTES[lang]
    note = f'{avis["note"]:.1f}'
    if lang == "es":
        note = note.replace(".", ",")
    trad = lambda fr: e(TRADUCTIONS[fr][T["i"]]) if fr in TRADUCTIONS else e(fr)
    rubriques = []
    for cat in menu["categories"]:
        lignes = []
        for p in cat["plats"]:
            tag = f'<span class="tag-vege">{T["vege"]}</span>' if p.get("vege") else ""
            desc = f'<p>{trad(p["description"])}</p>' if p.get("description") else ""
            lignes.append(f'<article class="dish"><h4>{e(p["nom"])}{tag}</h4><span class="price">{prix(p["prix"], lang)}</span>{desc}</article>')
        titre = RUBRIQUES[cat["id"]][T["i"]] if cat["id"] in RUBRIQUES else cat["label"]
        sous = f'<span>{e(cat.get("label_es", ""))}</span>' if lang == "en" else ""
        note = f'<span class="menu-note">{trad(cat["note"])}</span>' if cat.get("note") else ""
        rubriques.append(f'<div class="menu-panel"><div class="menu-panel-head"><h3>{e(titre)}</h3>{sous}{note}</div>'
                         f'<div class="dishes">{"".join(lignes)}</div></div>')
    hours = "\n".join(
        f'          <div data-dow="{DOW[i]}"{" class=\"is-closed\"" if i in (0, 1, 6) else ""}><dt>{T["days"][i]}</dt><dd>{T["closed"] if i in (0, 1, 6) else T["open"]}</dd></div>'
        for i in range(7))
    faq_html = "\n".join(
        f'      <details class="faq-item">\n        <summary>{e(q)}</summary>\n        <p>{e(a)}</p>\n      </details>' for q, a in T["faq"])
    url = f"{SITE}{lang}/"
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "WebPage", "@id": url, "url": url, "name": T["title"], "inLanguage": lang,
             "about": {"@id": f"{SITE}#restaurant"}},
            {"@type": "Restaurant", "@id": f"{SITE}#restaurant", "name": "Barrio Latino",
             "description": T["tagline"], "url": SITE, "telephone": "+33981924025",
             "image": f"{SITE}assets/img/logo/og-image.jpg", "priceRange": "20–30 €",
             "servesCuisine": ["Peruvian", "Colombian", "Venezuelan", "Mexican", "Latin American"],
             "address": {"@type": "PostalAddress", "streetAddress": "9 rue du Port", "postalCode": "63000",
                         "addressLocality": "Clermont-Ferrand", "addressCountry": "FR"},
             "openingHoursSpecification": [
                 {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Wednesday", "Thursday", "Friday", "Saturday"], "opens": "12:30", "closes": "14:30"},
                 {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Wednesday", "Thursday", "Friday", "Saturday"], "opens": "19:00", "closes": "22:00"}],
             "specialOpeningHoursSpecification": [
                 {"@type": "OpeningHoursSpecification", "validFrom": "2026-12-24", "validThrough": "2026-12-25", "opens": "00:00", "closes": "00:00"},
                 {"@type": "OpeningHoursSpecification", "validFrom": "2026-12-26", "validThrough": "2026-12-26", "opens": "12:30", "closes": "14:30"},
                 {"@type": "OpeningHoursSpecification", "validFrom": "2026-12-26", "validThrough": "2026-12-26", "opens": "19:00", "closes": "22:00"},
                 {"@type": "OpeningHoursSpecification", "validFrom": "2026-12-27", "validThrough": "2027-01-02", "opens": "00:00", "closes": "00:00"}],
             "hasMenu": f"{SITE}#carte", "acceptsReservations": "True"},
            {"@type": "FAQPage", "inLanguage": lang, "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in T["faq"]]},
        ],
    }
    ld_txt = json.dumps(ld, ensure_ascii=False, indent=1).replace("</", "<\\/")
    autres = "".join(
        f'<link rel="alternate" hreflang="{l}" href="{SITE}{"" if l == "fr" else l + "/"}">\n' for l in ("fr", "en", "es"))
    langues = "".join(
        f'<a href="{h}" lang="{l}" hreflang="{l}"{" aria-current=\"page\"" if l == lang else ""}>{l.upper()}</a>'
        for l, h in (("fr", "../"), ("en", "../en/"), ("es", "../es/")))
    return f'''<!DOCTYPE html>
<!-- Page écrite par outils/pages-langues.py : ne pas modifier à la main. -->
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(T["title"])}</title>
<meta name="description" content="{e(T["description"])}">
<link rel="canonical" href="{url}">
{autres}<link rel="alternate" hreflang="x-default" href="{SITE}">
<meta name="theme-color" content="#12173A">
<meta name="robots" content="index, follow">
<meta property="og:type" content="restaurant">
<meta property="og:locale" content="{T["locale"]}">
<meta property="og:site_name" content="Barrio Latino">
<meta property="og:title" content="{e(T["title"])}">
<meta property="og:description" content="{e(T["tagline"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}assets/img/logo/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../assets/img/logo/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../assets/img/logo/apple-touch-icon.png">
<link rel="preload" as="font" type="font/woff2" href="../assets/fonts/fraunces-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="../assets/fonts/plus-jakarta-sans-latin.woff2" crossorigin>
<link rel="stylesheet" href="../assets/css/fonts.css">
<link rel="stylesheet" href="../assets/css/style.css">
<script type="application/ld+json">
{ld_txt}
</script>
</head>
<body id="top">

<header class="header">
  <div class="nav">
    <a class="brand" href="#top" aria-label="{e(T["home"])}">
      <img src="../assets/img/logo/logo-icon.png" width="384" height="238" alt="">
      <span><b>Barrio Latino</b><i>{e(T["brand_sub"])}</i></span>
    </a>
    <nav class="langues" aria-label="{e(T["lang_label"])}">{langues}</nav>
  </div>
</header>

<main>
<section class="hero">
  {svg(index_html, "picado")}
  <div class="wrap hero-grid">
    <div>
      <p class="hero-kicker">{e(T["kicker"])}</p>
      <h1>{T["h1"]}</h1>
      <ul class="preuves">
        <li style="--c:var(--sun-deep)"><a href="{e(avis["lien_tous_les_avis"])}" target="_blank" rel="noopener"><b><span data-note>{note}</span>/5</b> <span>{e(T["avis_avant"])} <span data-nb-avis>{avis["nombre"]}</span> {e(T["avis_apres"])}</span></a></li>
        <li style="--c:var(--coral-deep)"><a href="#info"><b>9 rue du Port</b> <span>63000 Clermont-Ferrand</span></a></li>
      </ul>
      <ul class="reperes">
        <li class="reperes-fort" data-fetes data-jusqua="2027-01-06">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4M16 2v4M3 9h18"/><rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M8.5 15l2.4 2.4 4.6-4.6"/></svg>
          <span><b>{e(T["reouverture"])}</b> <span>{e(T["reouverture_detail"])}</span></span>
        </li>
        <li>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>
          <span><b>{e(T["jours_ouverts"])}</b> <span>{e(T["open"])}</span></span>
        </li>
      </ul>
      <p class="lead">{e(T["tagline"])}</p>
      <div class="btn-row">
        <a class="btn" href="tel:+33981924025">{e(T["book"])} · 09 81 92 40 25</a>
        <a class="btn btn--whatsapp" href="{e(wa(T["wa_text"]))}" target="_blank" rel="noopener">{e(T["wa_book"])}</a>
      </div>
      <p class="resa-note">{e(T["booking"])}</p>
    </div>
    <div class="hero-media">
      <div class="hero-frame">
        <picture>
          <source srcset="../assets/img/salle/salle-neon-couple.webp" type="image/webp">
          <img src="../assets/img/salle/salle-neon-couple.jpg" width="760" height="950" alt="{e(T["photo_alt"])}" fetchpriority="high" decoding="async">
        </picture>
      </div>
    </div>
  </div>
  {svg(index_html, "village")}
</section>

<section class="section on-navy">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">{e(T["story_eyebrow"])}</p>
      <h2>{e(T["story_h2"])}</h2>
      <p class="lead">{e(T["story"])}</p>
    </div>
  </div>
</section>

<section class="section" id="menu">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">{e(T["menu_eyebrow"])}</p>
      <h2>{e(T["menu_h2"])}</h2>
      <p class="lead">{e(T["menu_intro"])}</p>
    </div>
    <div class="menu-complet">
      {"".join(rubriques)}
    </div>
    <div class="menu-foot"><div><p>{e(T["menu_regimes"])}</p><p>{T["menu_note"]}</p></div></div>
  </div>
</section>

<section class="section on-navy" id="catering">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">{e(T["cat_eyebrow"])}</p>
      <h2>{e(T["cat_h2"])}</h2>
      <p class="lead">{e(T["catering"])}</p>
    </div>
    <div class="tarifs">
      <ul>
        <li><b>{prix("20", lang)} – {prix("30", lang)}</b> {e(T["buffet"])}</li>
        <li><b>{prix("40", lang)}</b> {e(T["jar3"])}</li>
        <li><b>{prix("100", lang)}</b> {e(T["jar8"])}</li>
      </ul>
    </div>
    <figure class="temoignage">
      <blockquote><p>{e(T["temoignage"])}</p></blockquote>
      <figcaption>— <b>France Active Auvergne</b>, {e(T["temoignage_qui"])}</figcaption>
    </figure>
    <div class="btn-row" style="margin-top:28px">
      <a class="btn btn--whatsapp" href="{e(wa(T["wa_quote"]))}" target="_blank" rel="noopener">{e(T["quote"])}</a>
    </div>
  </div>
</section>

<section class="section section--cream" id="info">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">{e(T["info_eyebrow"])}</p>
      <h2>{e(T["info_h2"])}</h2>
    </div>
    <div class="infos-grid">
      <div>
        <aside class="fetes" data-fetes data-jusqua="2027-01-02">
          <h3>{e(T["fetes_h3"])}</h3>
          <p class="fetes-msg">{T["fetes"]}</p>
        </aside>
        <dl class="hours">
{hours}
        </dl>
      </div>
      <dl class="facts facts--simple">
        <div><dt>{e(T["f_address"])}</dt><dd>{T["address"]}</dd></div>
        <div><dt>{e(T["f_phone"])}</dt><dd><a href="tel:+33981924025">+33 9 81 92 40 25</a> · WhatsApp <a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">+33 7 63 92 09 98</a></dd></div>
        <div><dt>{e(T["f_parking"])}</dt><dd>{e(T["parking"])}</dd></div>
        <div><dt>{e(T["f_pay"])}</dt><dd>{e(T["pay"])}</dd></div>
        <div><dt>{e(T["f_access"])}</dt><dd>{e(T["access"])}</dd></div>
      </dl>
    </div>
    <p class="btn-row" style="margin-top:22px">
      <a class="btn btn--ghost" href="https://www.google.com/maps/dir/?api=1&amp;destination=Barrio+Latino%2C+9+Rue+du+Port%2C+63000+Clermont-Ferrand" target="_blank" rel="noopener">Google Maps</a>
    </p>
  </div>
</section>

<section class="section" id="faq">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">{e(T["faq_eyebrow"])}</p>
      <h2>{e(T["faq_h2"])}</h2>
    </div>
    <div class="faq">
{faq_html}
    </div>
  </div>
</section>
</main>

<footer class="footer">
  <div class="wrap">
    <div class="footer-bottom">
      <p>Barrio Latino · 9 rue du Port, 63000 Clermont-Ferrand · <a href="tel:+33981924025">+33 9 81 92 40 25</a></p>
      <p><a href="../" lang="fr" hreflang="fr">{e(T["footer_fr"])}</a> · <a href="../mentions-legales.html" lang="fr" hreflang="fr">{e(T["legal"])}</a></p>
    </div>
  </div>
</footer>

<script>
/* Masque l'avis des fêtes après sa date (même règle que la page française). */
(function () {{
  var d = new Date(), iso = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  document.querySelectorAll('[data-fetes]').forEach(function (n) {{ n.hidden = iso > n.getAttribute('data-jusqua'); }});
  /* Note et nombre d'avis Google : toujours ceux du fichier tenu par outils/maj-avis-google.py. */
  if (window.fetch) fetch('../assets/data/avis.json').then(function (r) {{ return r.json(); }}).then(function (a) {{
    document.querySelector('[data-note]').textContent = a.note.toFixed(1){'.replace(".", ",")' if lang == "es" else ""};
    document.querySelector('[data-nb-avis]').textContent = a.nombre;
  }}).catch(function () {{}});
}})();
</script>
</body>
</html>
'''


def main():
    menu = json.loads((RACINE / "assets/data/menu.json").read_text(encoding="utf-8"))
    index_html = (RACINE / "index.html").read_text(encoding="utf-8")
    avis = json.loads((RACINE / "assets/data/avis.json").read_text(encoding="utf-8"))
    verifier = "--verifier" in sys.argv
    retard = []
    for lang in TEXTES:
        cible = RACINE / lang / "index.html"
        contenu = page(lang, menu, index_html, avis)
        actuel = cible.read_text(encoding="utf-8") if cible.exists() else ""
        if contenu == actuel:
            continue
        if verifier:
            retard.append(str(cible.relative_to(RACINE)))
        else:
            cible.parent.mkdir(exist_ok=True)
            cible.write_text(contenu, encoding="utf-8")
            print(f"écrit : {cible.relative_to(RACINE)}")
    if retard:
        sys.exit("pas à jour : " + ", ".join(retard) + " — lancer python3 outils/pages-langues.py")
    if verifier:
        print("pages en/es à jour")


if __name__ == "__main__":
    main()
