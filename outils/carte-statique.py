#!/usr/bin/env python3
"""Écrit la carte de assets/data/menu.json en dur dans index.html.

Usage :
    python3 outils/carte-statique.py            # met index.html à jour
    python3 outils/carte-statique.py --verifier # échoue si index.html n'est pas à jour

Pourquoi : main.js affiche la carte après un fetch de menu.json. Le HTML servi
contenait donc une carte vide pour les moteurs qui n'exécutent pas le JavaScript.
Ce script écrit dans index.html, entre les marqueurs « carte:debut / carte:fin »,
exactement le balisage que produit renderMenu() de main.js, ainsi que les données
structurées schema.org Menu (marqueurs « carte-ld ») et le lien Uber Eats.
menu.json reste la seule source : main.js continue de redessiner la carte à
partir du JSON, donc un visiteur voit toujours la dernière version.

À lancer après chaque modification de menu.json (met aussi à jour en/ et es/).
"""
import html
import json
import pathlib
import re
import sys

RACINE = pathlib.Path(__file__).resolve().parent.parent
MENU = RACINE / "assets/data/menu.json"
INDEX = RACINE / "index.html"
SITE = "https://barriolatino.github.io/Barrio-latino/"


def e(texte):
    return html.escape(texte or "", quote=True)


def panneaux(data):
    tabs, panels = [], []
    for i, cat in enumerate(data["categories"]):
        premier = i == 0
        tabs.append(
            f'<button type="button" role="tab" id="tab-{e(cat["id"])}" class="tab" '
            f'aria-controls="panel-{e(cat["id"])}" aria-selected="{"true" if premier else "false"}" '
            f'tabindex="{0 if premier else -1}">{e(cat["label"])}</button>'
        )
        plats = []
        for p in cat["plats"]:
            titre = e(p["nom"]) + ('<span class="tag-vege">Végétarien</span>' if p.get("vege") else "")
            corps = [f"<h4>{titre}</h4>"]
            if p.get("photo"):
                legende = p["nom"] + (" — " + p["description"] if p.get("description") else "")
                ph = e(p["photo"])
                corps.append(
                    f'<button type="button" class="dish-photo" data-full="assets/img/plats/{ph}.jpg" '
                    f'data-alt="{e(legende)}" aria-label="Agrandir la photo : {e(p["nom"])}">'
                    f'<picture><source srcset="assets/img/plats/vignettes/{ph}.webp" type="image/webp">'
                    f'<img src="assets/img/plats/vignettes/{ph}.jpg" width="232" height="174" alt="" '
                    f'loading="lazy" decoding="async"></picture></button>'
                )
            corps.append(f'<span class="price">{e(p["prix"])}</span>')
            if p.get("description"):
                corps.append(f"<p>{e(p['description'])}</p>")
            classe = "dish dish--photo" if p.get("photo") else "dish"
            plats.append(f'<article class="{classe}">{"".join(corps)}</article>')
        tete = f'<h3>{e(cat["label"])}</h3><span>{e(cat.get("label_es", ""))}</span>'
        if cat.get("note"):
            tete += f'<span class="menu-note">{e(cat["note"])}</span>'
        panels.append(
            f'<div id="panel-{e(cat["id"])}" role="tabpanel" class="menu-panel" '
            f'aria-labelledby="tab-{e(cat["id"])}" tabindex="0" data-galerie=""'
            f'{"" if premier else " hidden"}>'
            f'<div class="menu-panel-head">{tete}</div><div class="dishes">{"".join(plats)}</div></div>'
        )
    return (
        '<div class="tabs" id="menuTabs" role="tablist" aria-label="Catégories de la carte">'
        + "".join(tabs)
        + '</div>\n      <div id="menuPanels">'
        + "\n".join(panels)
        + "</div>"
    )


def prix(texte):
    """« 2,50 € » → « 2.50 » ; None si le prix n'est pas un nombre."""
    m = re.search(r"\d+(?:[,.]\d+)?", texte or "")
    return f"{float(m.group().replace(',', '.')):.2f}" if m else None


def donnees_structurees(data):
    sections = []
    for cat in data["categories"]:
        items = []
        for p in cat["plats"]:
            item = {"@type": "MenuItem", "name": p["nom"]}
            if p.get("description"):
                item["description"] = p["description"]
            montant = prix(p.get("prix"))
            if montant:
                item["offers"] = {"@type": "Offer", "price": montant, "priceCurrency": "EUR"}
            if p.get("vege"):
                item["suitableForDiet"] = "https://schema.org/VegetarianDiet"
            if p.get("photo"):
                item["image"] = f"{SITE}assets/img/plats/{p['photo']}.jpg"
            items.append(item)
        sections.append({"@type": "MenuSection", "name": cat["label"], "hasMenuItem": items})
    menu = {
        "@context": "https://schema.org",
        "@type": "Menu",
        "@id": f"{SITE}#carte",
        "name": "La carte du Barrio Latino",
        "inLanguage": "fr",
        "url": f"{SITE}#carte",
        "hasMenuSection": sections,
    }
    corps = json.dumps(menu, ensure_ascii=False, indent=1).replace("</", "<\\/")
    return f'<script type="application/ld+json">\n{corps}\n</script>'


def remplacer_bloc(texte, nom, contenu):
    motif = re.compile(rf"(<!-- {nom}:debut -->).*?(<!-- {nom}:fin -->)", re.S)
    nouveau, n = motif.subn(lambda m: f"{m.group(1)}\n      {contenu}\n      {m.group(2)}", texte)
    if n != 1:
        sys.exit(f"ERREUR : marqueurs « {nom} » trouvés {n} fois au lieu de 1. Rien n'a été écrit.")
    return nouveau


def main():
    data = json.loads(MENU.read_text(encoding="utf-8"))
    avant = INDEX.read_text(encoding="utf-8")
    apres = remplacer_bloc(avant, "carte", panneaux(data))
    apres = remplacer_bloc(apres, "carte-ld", donnees_structurees(data))
    lien = data.get("lien_uber_eats") or "#"
    apres, n = re.subn(r'(id="uberLink" href=")[^"]*(")', lambda m: m.group(1) + e(lien) + m.group(2), apres)
    if n != 1:
        sys.exit("ERREUR : lien #uberLink introuvable. Rien n'a été écrit.")

    if "--verifier" in sys.argv:
        if apres != avant:
            sys.exit("index.html n'est pas à jour : lancer python3 outils/carte-statique.py")
        print("carte à jour")
        return
    if apres == avant:
        print("aucun changement")
        return
    INDEX.write_text(apres, encoding="utf-8")
    nb = sum(len(c["plats"]) for c in data["categories"])
    print(f"carte écrite dans index.html : {len(data['categories'])} rubriques, {nb} lignes")


if __name__ == "__main__":
    main()
    # Pages anglaise et espagnole : prix lus dans le même menu.json
    import subprocess
    subprocess.run([sys.executable, str(RACINE / "outils/pages-langues.py"), *sys.argv[1:]], check=True)
