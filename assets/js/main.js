/* ==========================================================================
   Barrio Latino — interactions
   Aucune dependance. Tout est progressif : sans JS, le contenu essentiel
   (coordonnees, horaires, liens) reste dans le HTML.
   ========================================================================== */
(function () {
  'use strict';

  var WHATSAPP = '33763920998';
  var EMAIL = 'barriolatino.contact@gmail.com';
  /* Copie des réservations vers Gmail (Formspree), lue par Claude pour l'agenda. Vide = désactivé. */
  var FORMSPREE = 'xkjjljal';
  /* Réservations dans Barrio Latino OS : confirmées tout de suite si une table est libre. Vide = désactivé. */
  var OS_RESA = 'https://barrio-latino-os.netlify.app/api/reservations';
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  /* Icones SVG reutilisees par le JS (les autres sont inline dans le HTML) */
  var ICON = {
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z"/></svg>',
    google: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 12.2c0-.7-.06-1.35-.18-2H12v3.8h5.4a4.7 4.7 0 0 1-2 3.05v2.5h3.2c1.9-1.75 3-4.32 3-7.35z"/><path d="M12 22c2.7 0 4.96-.9 6.6-2.43l-3.2-2.5c-.9.6-2.04.95-3.4.95a5.98 5.98 0 0 1-5.62-4.13H3.06v2.6A9.98 9.98 0 0 0 12 22z"/><path d="M6.38 13.89a6 6 0 0 1 0-3.79V7.5H3.06a10 10 0 0 0 0 9z"/><path d="M12 6.05c1.47 0 2.79.5 3.83 1.5l2.84-2.84A9.95 9.95 0 0 0 12 2a9.98 9.98 0 0 0-8.94 5.5l3.32 2.6A5.98 5.98 0 0 1 12 6.05z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    party: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l6.5-15L21 17.5z"/><path d="M14 3.5l.9 1.8 1.9.3-1.4 1.4.3 1.9-1.7-.9-1.7.9.3-1.9L11.2 5.6l1.9-.3z"/></svg>'
  };

  function stars(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += ICON.star;
    return s;
  }

  /* ======================================================================
     1. En-tete : ombre au scroll, menu burger, lien de section actif
     ====================================================================== */
  var header = $('.header');
  var burger = $('.burger');
  var navLinks = $('.nav-links');

  function onScroll() {
    header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      navLinks.classList.toggle('is-open', !open);
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        burger.setAttribute('aria-expanded', 'false');
        navLinks.classList.remove('is-open');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
        burger.setAttribute('aria-expanded', 'false');
        navLinks.classList.remove('is-open');
        burger.focus();
      }
    });
  }

  /* Lien de navigation correspondant a la section visible */
  var spied = $$('.nav-links a[href^="#"]').map(function (a) {
    return { a: a, sec: document.getElementById(a.getAttribute('href').slice(1)) };
  }).filter(function (x) { return x.sec; });

  if (spied.length) {
    /* On recalcule la section courante a chaque scroll : marquer les liens
       depuis les entrees d'un IntersectionObserver laissait deux liens actifs
       quand deux sections croisaient la ligne de reference dans le meme lot. */
    var spyTick = false;
    function markCurrent() {
      var line = (window.innerHeight || 0) * 0.35;
      var active = null;
      spied.forEach(function (x) {
        var r = x.sec.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) active = x;
      });
      spied.forEach(function (x) {
        if (x === active) x.a.setAttribute('aria-current', 'true');
        else x.a.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', function () {
      if (spyTick) return;
      spyTick = true;
      window.requestAnimationFrame(function () { spyTick = false; markCurrent(); });
    }, { passive: true });
    window.addEventListener('resize', markCurrent, { passive: true });
    markCurrent();
  }

  /* ======================================================================
     2. Reveal au scroll
     ====================================================================== */
  var revealables = $$('.reveal');
  if (revealables.length) {
    if (REDUCED.matches || !('IntersectionObserver' in window)) {
      revealables.forEach(function (n) { n.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      revealables.forEach(function (n) { io.observe(n); });
    }
    /* Décalage : les éléments voisins apparaissent l'un après l'autre (80 ms, 4 au plus) */
    revealables.forEach(function (n) {
      var freres = $$(':scope > .reveal', n.parentNode), i = freres.indexOf(n);
      if (i > 0) n.style.setProperty('--d', Math.min(i, 4) * 80 + 'ms');
    });
  }

  /* ======================================================================
     2 bis. Animations (15 nov. 2026) : guirlande, note Google en points,
     vidéo d'ambiance du traiteur. Rien ne bouge en mouvement réduit.
     ====================================================================== */
  /* Guirlande : les fanions ondulent par animation SVG ; on les fige si demandé */
  $$('svg.picado').forEach(function (svg) {
    function regle() { if (REDUCED.matches) { svg.pauseAnimations(); svg.setCurrentTime(0); } else svg.unpauseAnimations(); }
    if (svg.pauseAnimations) { regle(); if (REDUCED.addEventListener) REDUCED.addEventListener('change', regle); }
  });

  /* « 4,8 » : des points se rassemblent pour dessiner la note, puis le vrai texte revient.
     Le texte reste dans la page (lecteurs d'écran, Google) ; le canvas est décoratif. */
  var note = $('.rating-big');
  if (note && !REDUCED.matches && 'IntersectionObserver' in window && window.requestAnimationFrame) {
    var obsNote = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      obsNote.disconnect();
      setTimeout(function () { dessineNote(note); }, 250);
    }, { threshold: 0.6 });
    obsNote.observe(note);
  }
  function dessineNote(box) {
    var span = box.querySelector('[data-note]');
    if (!span) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var c = document.createElement('canvas'), W = box.offsetWidth + 120, H = box.offsetHeight + 100;
    c.width = W * dpr; c.height = H * dpr; c.setAttribute('aria-hidden', 'true');
    var g = c.getContext('2d'); g.scale(dpr, dpr);
    /* Forme : le texte « 4,8 » dessiné avec la police réelle, à sa position exacte */
    var cs = getComputedStyle(box), r0 = box.getBoundingClientRect(), r1 = span.getBoundingClientRect();
    var off = document.createElement('canvas'); off.width = W; off.height = H;
    var o = off.getContext('2d');
    o.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; o.textBaseline = 'alphabetic'; o.fillStyle = '#000';
    var x0 = r1.left - r0.left + 60, base = r1.top - r0.top + 50 + r1.height * 0.8;
    o.fillText(span.textContent, x0, base);
    var d = o.getImageData(0, 0, W, H).data, pts = [], pas = 2;
    for (var y = 0; y < H; y += pas) for (var x = 0; x < W; x += pas) if (d[(y * W + x) * 4 + 3] > 120) pts.push([x, y]);
    if (!pts.length) return;
    var graine = 7, alea = function () { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
    var P = pts.map(function (p) {
      var a = alea() * Math.PI * 2, rayon = 25 + alea() * 55;
      return { x: p[0], y: p[1], sx: p[0] + Math.cos(a) * rayon, sy: p[1] + Math.sin(a) * rayon, d: alea() * 0.35, o: alea() < 0.12 };
    });
    box.appendChild(c); box.classList.add('points-actifs');
    var t0 = null, DUREE = 1400;
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    (function frame(ts) {
      if (t0 === null) t0 = ts;
      var t = (ts - t0) / DUREE; g.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        var e = ease(Math.max(0, Math.min(1, (t - p.d) / 0.65)));
        g.globalAlpha = 0.35 + 0.65 * e;
        g.fillStyle = p.o ? '#F2811D' : '#12173A';
        g.fillRect(p.sx + (p.x - p.sx) * e - 0.9, p.sy + (p.y - p.sy) * e - 0.9, 1.8, 1.8);
      });
      if (t < 1) requestAnimationFrame(frame);
      else { box.classList.remove('points-actifs'); setTimeout(function () { box.removeChild(c); }, 500); }
    })(performance.now());
  }

  /* Vidéo du traiteur : chargée seulement à l'écran, jamais en mode économie de données
     ni en mouvement réduit ; l'image fixe reste sinon. */
  var film = $('[data-film]');
  var econome = navigator.connection && (navigator.connection.saveData || /(^|-)2g/.test(navigator.connection.effectiveType || ''));
  if (film && !REDUCED.matches && !econome && 'IntersectionObserver' in window) {
    var obsFilm = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      obsFilm.disconnect();
      var v = el('video', { muted: '', loop: '', playsinline: '', preload: 'auto', 'aria-hidden': 'true', tabindex: '-1' });
      v.muted = true;
      v.src = film.getAttribute('data-film');
      v.addEventListener('playing', function () { v.classList.add('joue'); });
      film.appendChild(v);
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }, { rootMargin: '200px 0px' });
    obsFilm.observe(film);
  }

  /* ======================================================================
     3. Horaires : jour en cours + « ouvert / ferme » a l'heure de Paris
     ====================================================================== */
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  /* Minutes depuis minuit. 12h30 = 750, 14h30 = 870, 19h00 = 1140, 22h00 = 1320 */
  var SERVICES = { 3: [[750, 870], [1140, 1320]], 4: [[750, 870], [1140, 1320]],
                   5: [[750, 870], [1140, 1320]], 6: [[750, 870], [1140, 1320]] };
  /* Fermetures exceptionnelles (dates de Paris) : statut et calendrier de reservation.
     L'encadre [data-fetes] se masque apres sa date data-jusqua. */
  var FERMETURES = ['2026-12-24', '2026-12-25', '2026-12-30', '2026-12-31',
    '2027-01-01', '2027-01-02']; /* fêtes : fermé du 24 déc. au 2 janv. inclus (jours d'ouverture seulement), sauf le 26 déc. ouvert midi et soir */

  function addDays(isoStr, n) {
    var d = new Date(isoStr + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function servicesLe(isoStr, dow) {
    return FERMETURES.indexOf(isoStr) > -1 ? [] : (SERVICES[dow] || []);
  }

  function parisNow() {
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Paris', weekday: 'short', hourCycle: 'h23',
        hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      var dows = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        dow: dows[parts.weekday],
        min: parseInt(parts.hour, 10) * 60 + parseInt(parts.minute, 10),
        iso: parts.year + '-' + parts.month + '-' + parts.day
      };
    } catch (e) {
      var d = new Date();
      return { dow: d.getDay(), min: d.getHours() * 60 + d.getMinutes(),
               iso: d.toISOString().slice(0, 10) };
    }
  }

  function hhmm(m) {
    return (m / 60 | 0) + 'h' + String(m % 60).padStart(2, '0');
  }

  (function renderStatus() {
    var box = $('#statut');
    var now = parisNow();

    $$('.hours [data-dow]').forEach(function (row) {
      if (parseInt(row.getAttribute('data-dow'), 10) === now.dow) row.classList.add('is-today');
    });
    $$('[data-fetes]').forEach(function (n) { n.hidden = now.iso > n.getAttribute('data-jusqua'); });
    if (!box) return;

    var today = servicesLe(now.iso, now.dow);
    var open = today.some(function (s) { return now.min >= s[0] && now.min < s[1]; });
    var label;

    if (open) {
      var cur = today.filter(function (s) { return now.min >= s[0] && now.min < s[1]; })[0];
      label = 'Ouvert maintenant — jusqu’à ' + hhmm(cur[1]);
    } else {
      var next = null;
      for (var i = 0; i <= 7 && !next; i++) {
        var d = (now.dow + i) % 7;
        var svc = servicesLe(addDays(now.iso, i), d);
        for (var j = 0; j < svc.length; j++) {
          if (i > 0 || svc[j][0] > now.min) { next = { d: d, m: svc[j][0], i: i }; break; }
        }
      }
      label = next
        ? 'Fermé — ouverture ' + (next.i === 0 ? 'aujourd’hui' : (next.i === 1 ? 'demain' : next.d === now.dow ? 'dans une semaine' : JOURS[next.d])) + ' à ' + hhmm(next.m)
        : 'Fermé';
    }
    box.className = 'status ' + (open ? 'status--open' : 'status--closed');
    box.innerHTML = '<i aria-hidden="true"></i>' + label;
  })();

  /* ======================================================================
     4. La carte (assets/data/menu.json)
     ====================================================================== */
  function renderMenu(data) {
    var tablist = $('#menuTabs');
    var panels = $('#menuPanels');
    if (!tablist || !panels) return;

    tablist.innerHTML = '';
    panels.innerHTML = '';

    data.categories.forEach(function (cat, i) {
      var tab = el('button', {
        type: 'button', role: 'tab', id: 'tab-' + cat.id, class: 'tab',
        'aria-controls': 'panel-' + cat.id, 'aria-selected': String(i === 0),
        tabindex: i === 0 ? '0' : '-1', text: cat.label
      });
      tablist.appendChild(tab);

      var list = el('div', { class: 'dishes' });
      cat.plats.forEach(function (p) {
        var title = el('h4', {}, [document.createTextNode(p.nom)]);
        if (p.vege) title.appendChild(el('span', { class: 'tag-vege', text: 'Végétarien' }));
        var row = el('article', { class: 'dish' + (p.photo ? ' dish--photo' : '') }, [title]);

        if (p.photo) {
          /* alt vide sur la vignette : le nom du plat la precede, une
             description ferait doublon a l'oreille d'un lecteur d'ecran.
             C'est le bouton qui porte le nom accessible, et data-alt sert
             de legende une fois la photo agrandie. */
          var legende = p.nom + (p.description ? ' — ' + p.description : '');
          var bouton = el('button', {
            type: 'button', class: 'dish-photo',
            'data-full': 'assets/img/plats/' + p.photo + '.jpg',
            'data-alt': legende,
            'aria-label': 'Agrandir la photo : ' + p.nom
          }, [
            el('picture', {}, [
              el('source', { srcset: 'assets/img/plats/vignettes/' + p.photo + '.webp', type: 'image/webp' }),
              el('img', {
                src: 'assets/img/plats/vignettes/' + p.photo + '.jpg',
                width: '232', height: '174', alt: '', loading: 'lazy', decoding: 'async'
              })
            ])
          ]);
          row.appendChild(bouton);
        }

        row.appendChild(el('span', { class: 'price', text: p.prix }));
        if (p.description) row.appendChild(el('p', { text: p.description }));
        list.appendChild(row);
      });

      var head = el('div', { class: 'menu-panel-head' }, [
        el('h3', { text: cat.label }),
        el('span', { text: cat.label_es || '' })
      ]);
      if (cat.note) head.appendChild(el('span', { class: 'menu-note', text: cat.note }));

      panels.appendChild(el('div', {
        id: 'panel-' + cat.id, role: 'tabpanel', class: 'menu-panel',
        'aria-labelledby': 'tab-' + cat.id, tabindex: '0',
        'data-galerie': '', hidden: i === 0 ? null : 'hidden'
      }, [head, list]));
    });

    var tabs = $$('.tab', tablist);
    function select(idx, focus) {
      tabs.forEach(function (t, i) {
        var on = i === idx;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (on) { p.removeAttribute('hidden'); } else { p.setAttribute('hidden', 'hidden'); }
      });
      if (focus) {
        tabs[idx].focus();
        tabs[idx].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
    });
    tablist.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); select(n, true); }
    });

    var mention = $('#menuMention');
    if (mention && data.mention) mention.textContent = data.mention;
    var uber = $('#uberLink');
    if (uber) {
      if (data.lien_uber_eats) { uber.href = data.lien_uber_eats; uber.hidden = false; }
      else { uber.hidden = true; }
    }
  }

  /* ======================================================================
     5. Avis (assets/data/avis.json) + carrousel
     ====================================================================== */
  function renderAvis(data) {
    var track = $('#avisTrack');
    if (!track) return;

    $$('[data-note]').forEach(function (n) {
      n.textContent = String(data.note).replace('.', ',');
    });
    $$('[data-nb-avis]').forEach(function (n) { n.textContent = data.nombre; });
    $$('[data-lien-avis]').forEach(function (n) {
      if (data.lien_tous_les_avis) n.href = data.lien_tous_les_avis;
    });
    $$('[data-stars]').forEach(function (n) {
      n.innerHTML = stars(Math.round(data.note));
    });

    track.innerHTML = '';
    data.avis.forEach(function (a) {
      var who = el('div', { class: 'avis-who' }, [
        el('span', { class: 'avatar', 'aria-hidden': 'true', text: a.auteur.charAt(0) }),
        el('b', { text: a.auteur })
      ]);
      if (a.local_guide) who.appendChild(el('span', { class: 'badge-lg', text: 'Local Guide' }));

      track.appendChild(el('li', {}, [
        el('article', { class: 'avis-card' }, [
          el('div', { class: 'stars', role: 'img', 'aria-label': a.etoiles + ' étoiles sur 5',
                      html: stars(a.etoiles) }),
          el('blockquote', { text: '« ' + a.texte + ' »' }),
          who,
          el('p', { class: 'avis-src', html: ICON.google + '<span>Avis Google</span>' })
        ])
      ]));
    });

    initCarousel();
  }

  function initCarousel() {
    var root = $('#carousel');
    var track = $('#avisTrack');
    var dots = $('#carouselDots');
    var live = $('#carouselLive');
    if (!root || !track) return;

    var items = $$('li', track);
    var index = 0, timer = null, paused = false;

    function perView() {
      if (!items.length) return 1;
      return Math.max(1, Math.round(track.clientWidth / items[0].getBoundingClientRect().width));
    }
    function maxIndex() { return Math.max(0, items.length - perView()); }

    function go(i, announce) {
      index = Math.min(Math.max(i, 0), maxIndex());
      track.style.transform = 'translateX(' + (-index * (100 / perView())) + '%)';
      $$('button', dots).forEach(function (d, k) {
        d.setAttribute('aria-current', String(k === index));
      });
      items.forEach(function (li, k) {
        var visible = k >= index && k < index + perView();
        li.setAttribute('aria-hidden', String(!visible));
        $$('a, button', li).forEach(function (f) { f.tabIndex = visible ? 0 : -1; });
      });
      if (announce && live) live.textContent = 'Avis ' + (index + 1) + ' sur ' + (maxIndex() + 1);
    }

    dots.innerHTML = '';
    for (var k = 0; k <= maxIndex(); k++) {
      (function (kk) {
        dots.appendChild(el('button', {
          type: 'button', 'aria-label': 'Aller à l’avis ' + (kk + 1)
        }));
      })(k);
    }
    $$('button', dots).forEach(function (d, k) {
      d.addEventListener('click', function () { go(k, true); restart(); });
    });

    $('#avisPrev').addEventListener('click', function () {
      go(index <= 0 ? maxIndex() : index - 1, true); restart();
    });
    $('#avisNext').addEventListener('click', function () {
      go(index >= maxIndex() ? 0 : index + 1, true); restart();
    });

    function tick() { go(index >= maxIndex() ? 0 : index + 1, false); }
    function start() {
      if (REDUCED.matches || paused || items.length <= perView()) return;
      stop();
      timer = window.setInterval(tick, 6000);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) {
      root.addEventListener(ev, function () { paused = true; stop(); }, { passive: true });
    });
    ['mouseleave', 'focusout'].forEach(function (ev) {
      root.addEventListener(ev, function () {
        if (root.contains(document.activeElement)) return;
        paused = false; start();
      });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    /* Balayage tactile */
    var x0 = null;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) go(dx < 0 ? index + 1 : index - 1, true);
      x0 = null;
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        dots.innerHTML = '';
        for (var k = 0; k <= maxIndex(); k++) {
          dots.appendChild(el('button', { type: 'button', 'aria-label': 'Aller à l’avis ' + (k + 1) }));
        }
        $$('button', dots).forEach(function (d, k) {
          d.addEventListener('click', function () { go(k, true); restart(); });
        });
        go(Math.min(index, maxIndex()), false);
      }, 180);
    });

    go(0, false);
    start();
    REDUCED.addEventListener('change', function () { REDUCED.matches ? stop() : start(); });
  }

  /* ======================================================================
     6. Evenements (assets/data/evenements.json)
     ====================================================================== */
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
    'septembre', 'octobre', 'novembre', 'décembre'];
  /* « 2027-04-01 » → « jeudi 1er avril 2027 » */
  function dateLongue(iso) {
    var p = iso.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
    return JOURS[d.getDay()] + '\u00a0' + (p[2] === 1 ? '1er' : p[2]) + '\u00a0' + MOIS[p[1] - 1] + ' ' + p[0];
  }
  /* Prochaine fiesta du calendrier, affichée jusqu'au soir même (date de Paris). */
  function prochaineFiesta(data) {
    var auj;
    try { auj = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date()); }
    catch (e) { auj = new Date().toISOString().slice(0, 10); }
    var liste = (data.fiestas || []).filter(function (f) { return f.date >= auj; })
      .sort(function (x, y) { return x.date < y.date ? -1 : 1; });
    return liste[0] || null;
  }

  function renderEvents(data) {
    var fiesta = prochaineFiesta(data);
    var h = (fiesta && fiesta.horaire) || data.horaire; /* horaire propre à une soirée, sinon l'horaire commun */
    var horaire = h ? ', ' + h : '';
    if (fiesta) {
      data.prochain = {
        titre: fiesta.titre, date: dateLongue(fiesta.date),
        description: (h ? h.charAt(0).toUpperCase() + h.slice(1) + '. ' : '') +
          fiesta.description + ' Réservation conseillée.',
        lien: data.prochain && data.prochain.lien
      };
    }
    var next = $('#nextEvent');
    if (next) {
      if (data.prochain && data.prochain.titre) {
        next.innerHTML = '';
        next.appendChild(el('span', { class: 'event-flag', 'aria-hidden': 'true', html: ICON.party }));
        /* Sans date annoncée, « Prochain événement » promettrait une
           information que l'encart n'a pas : le programme est publié sur
           Instagram. */
        var body = el('div', {}, [
          el('p', { class: 'eyebrow', text: data.prochain.date ? 'Prochain événement' : 'À l\u2019affiche' }),
          el('h3', { text: data.prochain.titre + (data.prochain.date ? ' — ' + data.prochain.date : '') }),
          el('p', { text: data.prochain.description || '' })
        ]);
        next.appendChild(body);
        next.appendChild(el('a', {
          class: 'btn btn--turquoise', href: data.prochain.lien || 'https://www.instagram.com/barriolatino_fr',
          target: '_blank', rel: 'noopener', text: 'Voir sur Instagram'
        }));
        next.hidden = false;
      } else {
        next.hidden = true;
      }
    }

    var list = $('#eventCards');
    if (!list) return;
    list.innerHTML = '';
    (data.recurrents || []).forEach(function (ev) {
      if (ev.fiesta && fiesta) {
        var d = dateLongue(fiesta.date);
        list.appendChild(el('article', { class: 'card event-card' }, [
          el('p', { class: 'accroche', text: ev.accroche || '' }),
          el('h3', { text: fiesta.titre }),
          el('p', { class: 'event-date', text: d.charAt(0).toUpperCase() + d.slice(1) + horaire })
        ]));
        return;
      }
      list.appendChild(el('article', { class: 'card event-card' }, [
        el('p', { class: 'accroche', text: ev.accroche || '' }),
        el('h3', { text: ev.titre }),
        el('p', { text: ev.description || '' })
      ]));
    });
  }

  /* ======================================================================
     7. Galerie : lightbox accessible (clavier + balayage)
     ====================================================================== */
  (function lightbox() {
    var dlg = $('#lightbox');
    if (!dlg) return;

    var img = $('#lbImg');
    var cap = $('#lbCap');
    var live = $('#lbLive');
    var slides = [], i = 0, opener = null;

    function show(n) {
      i = (n + slides.length) % slides.length;
      img.src = slides[i].src;
      img.alt = slides[i].alt;
      cap.textContent = slides[i].alt;
      if (live) live.textContent = 'Photo ' + (i + 1) + ' sur ' + slides.length;
    }

    /* Chaque conteneur [data-galerie] forme son propre jeu de photos : les
       fleches restent dans la galerie ou l'on a cliqué, au lieu de deriver
       vers celle de la section voisine. Le jeu est construit au moment du
       clic, ce qui couvre aussi la carte, rendue apres le chargement du
       JSON, sans avoir a reinitialiser quoi que ce soit. */
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-galerie] [data-full]');
      if (!b) return;
      var g = b.closest('[data-galerie]');
      var items = $$('[data-full]', g);
      slides = items.map(function (n) {
        var im = $('img', n);
        return {
          src: n.getAttribute('data-full'),
          alt: n.getAttribute('data-alt') || (im ? im.alt : '')
        };
      });
      opener = b;
      show(items.indexOf(b));
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      $('#lbClose').focus();
    });

    $('#lbClose').addEventListener('click', function () { dlg.close(); });
    $('#lbPrev').addEventListener('click', function () { show(i - 1); });
    $('#lbNext').addEventListener('click', function () { show(i + 1); });

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.classList.contains('lb-stage')) dlg.close();
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
    });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });

    var x0 = null;
    dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) show(dx < 0 ? i + 1 : i - 1);
      x0 = null;
    });
  })();

  /* ======================================================================
     8. Reservation : calendrier mer.→sam., validation, envoi WhatsApp
     ====================================================================== */
  (function reservation() {
    var form = $('#resForm');
    if (!form) return;

    var OUVERTS = [3, 4, 5, 6];           /* mercredi, jeudi, vendredi, samedi */
    var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
                'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var DOW = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];

    var grid = $('#calGrid');
    var title = $('#calTitle');
    var prev = $('#calPrev');
    var next = $('#calNext');
    var hidden = $('#resDate');
    var live = $('#calLive');

    var todayIso = parisNow().iso;
    var view = new Date(todayIso + 'T12:00:00');
    view.setDate(1);
    var limit = new Date(view); limit.setMonth(limit.getMonth() + 11);
    var chosen = null;

    function iso(d) {
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
             String(d.getDate()).padStart(2, '0');
    }
    function labelFr(isoStr) {
      var d = new Date(isoStr + 'T12:00:00');
      return ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getDay()] +
             ' ' + d.getDate() + ' ' + MOIS[d.getMonth()] + ' ' + d.getFullYear();
    }

    function draw() {
      title.textContent = MOIS[view.getMonth()] + ' ' + view.getFullYear();
      grid.innerHTML = '';
      DOW.forEach(function (d) {
        grid.appendChild(el('div', { class: 'cal-dow', 'aria-hidden': 'true', text: d }));
      });

      var first = new Date(view.getFullYear(), view.getMonth(), 1);
      var lead = (first.getDay() + 6) % 7;                      /* semaine commencant lundi */
      var days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();

      for (var k = 0; k < lead; k++) grid.appendChild(el('div', { class: 'cal-empty' }));

      for (var d = 1; d <= days; d++) {
        var date = new Date(view.getFullYear(), view.getMonth(), d);
        var is = iso(date);
        var ok = OUVERTS.indexOf(date.getDay()) > -1 && is >= todayIso && FERMETURES.indexOf(is) < 0;
        var btn = el('button', {
          type: 'button', class: 'cal-day', text: String(d),
          'data-iso': is,
          'aria-pressed': String(chosen === is),
          'aria-label': labelFr(is) + (ok ? '' : ' — fermé'),
          tabindex: '-1'
        });
        if (!ok) btn.disabled = true;
        grid.appendChild(btn);
      }

      var usable = $$('.cal-day:not(:disabled)', grid);
      var focusTarget = usable.filter(function (b) { return b.getAttribute('data-iso') === chosen; })[0] || usable[0];
      if (focusTarget) focusTarget.tabIndex = 0;

      prev.disabled = view.getFullYear() === new Date(todayIso + 'T12:00:00').getFullYear() &&
                      view.getMonth() === new Date(todayIso + 'T12:00:00').getMonth();
      next.disabled = view >= limit;
    }

    function pick(btn) {
      chosen = btn.getAttribute('data-iso');
      hidden.value = chosen;
      $$('.cal-day', grid).forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
        b.tabIndex = b === btn ? 0 : -1;
      });
      clearError('resDate');
      if (live) live.textContent = 'Date choisie : ' + labelFr(chosen);
    }

    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.cal-day');
      if (b && !b.disabled) pick(b);
    });
    grid.addEventListener('keydown', function (e) {
      var usable = $$('.cal-day:not(:disabled)', grid);
      var at = usable.indexOf(document.activeElement);
      if (at < 0) return;
      var step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      var n = usable[Math.min(Math.max(at + step, 0), usable.length - 1)];
      if (n) { n.tabIndex = 0; document.activeElement.tabIndex = -1; n.focus(); }
    });
    prev.addEventListener('click', function () { view.setMonth(view.getMonth() - 1); draw(); });
    next.addEventListener('click', function () { view.setMonth(view.getMonth() + 1); draw(); });
    draw();

    /* --- Validation --------------------------------------------------- */
    ['resName', 'resPhone', 'resPeople'].forEach(function (id) {
      var f = document.getElementById(id);
      if (f) f.addEventListener('input', function () { clearError(id); });
    });
    $$('input[name="creneau"]').forEach(function (r) {
      r.addEventListener('change', function () { clearError('creneau'); });
    });

    function validate() {
      var bad = [];
      var name = $('#resName').value.trim();
      var phone = $('#resPhone').value.trim();
      var people = $('#resPeople').value;
      var slot = $('input[name="creneau"]:checked');

      if (name.length < 2) { showError('resName', 'Merci d’indiquer votre nom.'); bad.push('resName'); }
      else clearError('resName');

      if (!people) { showError('resPeople', 'Indiquez le nombre de personnes.'); bad.push('resPeople'); }
      else clearError('resPeople');

      if (!chosen) { showError('resDate', 'Choisissez une date dans le calendrier (mercredi à samedi).'); bad.push('resDate'); }
      else clearError('resDate');

      if (!slot) { showError('creneau', 'Choisissez une heure d’arrivée.'); bad.push('creneau'); }
      else clearError('creneau');

      if (!/^[0-9+\s().-]{8,}$/.test(phone)) {
        showError('resPhone', 'Numéro de téléphone incomplet.'); bad.push('resPhone');
      } else clearError('resPhone');

      if (bad.length) {
        var first = document.getElementById(bad[0]);
        if (bad[0] === 'resDate') first = $('.cal-day:not(:disabled)', grid);
        if (bad[0] === 'creneau') first = $('input[name="creneau"]');
        if (first) { first.focus(); first.scrollIntoView({ block: 'center' }); }
        return null;
      }

      return {
        nom: name,
        personnes: people,
        date: labelFr(chosen),
        iso: chosen,
        creneau: slot.getAttribute('data-label'),
        heure: slot.value,
        tel: phone,
        note: $('#resNote').value.trim()
      };
    }

    function message(r) {
      var t = 'Bonjour Barrio Latino ! Je souhaite réserver une table.\n\n' +
              'Nom : ' + r.nom + '\n' +
              'Personnes : ' + r.personnes + '\n' +
              'Date : ' + r.date + '\n' +
              'Service : ' + r.creneau + '\n' +
              'Téléphone : ' + r.tel;
      if (r.note) t += '\nPrécisions : ' + r.note;
      t += '\n\nMerci !';
      return t;
    }

    /* Envoi silencieux, après l'ouverture de WhatsApp : un échec ne bloque jamais le client. */
    function copie(r, statut) {
      if (!FORMSPREE || !window.fetch) return;
      fetch('https://formspree.io/f/' + FORMSPREE, {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: 'Réservation site (' + statut + ') — ' + r.nom + ' — ' + r.date,
          statut: statut, nom: r.nom, personnes: r.personnes, date: r.iso, service: r.creneau,
          telephone: r.tel, precisions: r.note
        })
      }).catch(function () {});
    }

    /* Même principe : envoi silencieux, jamais bloquant. text/plain évite la requête préalable CORS. */
    function versOS(r) {
      if (!OS_RESA || !window.fetch) return;
      fetch(OS_RESA, {
        method: 'POST', keepalive: true, mode: 'cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          nom: r.nom, telephone: r.tel, date: r.iso, heure: r.heure,
          personnes: r.personnes, precisions: r.note
        })
      }).catch(function () {});
    }

    var done = $('#resDone');
    function lienWa(r) { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(typeof r === 'string' ? r : message(r)); }

    /* Texte seulement (jamais de HTML venant de la saisie) ; `r` ajoute le lien WhatsApp prérempli. */
    function annonce(ok, titre, texte, r) {
      done.className = 'confirm-note' + (ok ? ' confirm-note--ok' : '');
      done.innerHTML = ICON[ok ? 'check' : 'alert'];
      var bloc = el('span');
      bloc.appendChild(el('b', { text: titre }));
      bloc.appendChild(document.createTextNode(' ' + texte + ' '));
      if (r) bloc.appendChild(el('a', { href: lienWa(r), target: '_blank', rel: 'noopener', text: 'Écrire sur WhatsApp au 07\u00a063\u00a092\u00a009\u00a098' }));
      done.appendChild(bloc);
      done.hidden = false; done.focus();
      done.scrollIntoView({ block: 'center' });
    }

    function resume(r) {
      return r.nom + ', ' + r.personnes + (r.personnes === '1' ? ' personne' : ' personnes') + ', ' + r.date + ' à ' +
             r.heure.replace(':', '\u00a0h\u00a0').replace('\u00a000', '') + '.';
    }

    /* La table n'est annoncée confirmée que si l'OS l'a écrit ; tout autre cas renvoie vers WhatsApp. */
    function reponse(statut, r) {
      if (statut === 'confirmee') annonce(true, 'Votre table est confirmée\u00a0!', resume(r) + ' Rendez-vous au 9 rue du Port. Un empêchement ou un changement\u00a0? Prévenez-nous.',
        'Bonjour Barrio Latino ! Ma table est confirmée : ' + resume(r) + '\n\n');
      else if (statut === 'a_confirmer') annonce(false, 'Demande reçue, pas encore confirmée.', resume(r) + ' L’équipe doit la vérifier et vous répond au ' + r.tel + '.', r);
      else if (statut === 'complet') annonce(false, 'Ce service est complet.', 'Votre réservation n’est pas enregistrée. Essayez une autre date ou un autre service, ou écrivez-nous\u00a0: une table peut se libérer.', r);
      else if (statut === 'ferme') annonce(false, 'Pas de réservation possible à ce moment-là.', 'Nous sommes fermés, ou cette heure est déjà passée. Choisissez un autre créneau du mercredi au samedi, ou écrivez-nous.', r);
      else annonce(false, 'Nous n’avons pas pu confirmer votre table.', 'Ne la considérez pas comme réservée. Réessayez dans un instant ou envoyez-nous votre demande\u00a0: le message est déjà rempli.', r);
    }

    var MAILS = { confirmee: 'confirmée', a_confirmer: 'à confirmer', erreur: 'NON ENREGISTRÉE, à vérifier' };
    var bouton = $('#resSend');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = validate();
      if (!r || bouton.disabled) return;
      done.hidden = true;
      bouton.disabled = true; bouton.textContent = 'Nous cherchons une table…';
      var stop = window.AbortController ? new AbortController() : null;
      var minuteur = setTimeout(function () { if (stop) stop.abort(); }, 20000);
      fetch(OS_RESA, {
        method: 'POST', mode: 'cors', signal: stop ? stop.signal : undefined,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          nom: r.nom, telephone: r.tel, date: r.iso, heure: r.heure,
          personnes: r.personnes, precisions: r.note, immediate: true
        })
      }).then(function (rep) {
        if (!rep.ok) throw new Error(rep.status);
        return rep.json();
      }).then(function (d) {
        return d.statut || (d.ok ? 'a_confirmer' : 'erreur');
      }).catch(function () { return 'erreur'; }).then(function (statut) {
        clearTimeout(minuteur);
        bouton.disabled = false; bouton.textContent = 'Réserver ma table';
        reponse(statut, r);
        if (MAILS[statut]) copie(r, MAILS[statut]);
      });
    });

    $('#resWa').addEventListener('click', function () {
      var r = validate();
      if (!r) return;
      window.open(lienWa(r), '_blank', 'noopener');
      copie(r, 'WhatsApp, à confirmer');
      versOS(r);
      annonce(false, 'Il reste à envoyer le message dans WhatsApp.', 'Votre table sera confirmée par notre réponse. Si rien ne s’est ouvert, appelez-nous au 09\u00a081\u00a092\u00a040\u00a025.');
    });

    $('#resMail').addEventListener('click', function (e) {
      e.preventDefault();
      var r = validate();
      if (!r) return;
      versOS(r);
      window.location.href = 'mailto:' + EMAIL +
        '?subject=' + encodeURIComponent('Réservation — ' + r.nom + ' — ' + r.date) +
        '&body=' + encodeURIComponent(message(r));
    });
  })();

  /* ======================================================================
     9. Bouton flottant reseaux
     ====================================================================== */
  (function fab() {
    var box = $('#fab');
    var toggle = $('#fabToggle');
    if (!box || !toggle) return;
    function close() { box.dataset.open = 'false'; toggle.setAttribute('aria-expanded', 'false'); }
    toggle.addEventListener('click', function () {
      var open = box.dataset.open === 'true';
      box.dataset.open = String(!open);
      toggle.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.dataset.open === 'true') { close(); toggle.focus(); }
    });

    /* Le bouton flottant est masque au-dessus de la section Reserver : il y
       ferait doublon avec les pastilles de contact et, sur mobile, il se
       superpose au formulaire. */
    var res = $('#reserver');
    if (res && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          box.classList.toggle('fab--away', en.isIntersecting);
          if (en.isIntersecting) close();
        });
      }, { threshold: 0.12 }).observe(res);
    }
  })();

  /* ======================================================================
     10. Chargement des donnees
     ====================================================================== */
  function load(file, render, fallbackSelector) {
    fetch('assets/data/' + file, { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status + ' ' + file);
        return r.json();
      })
      .then(render)
      .catch(function (err) {
        console.warn('Barrio Latino : ' + file + ' illisible —', err.message);
        var box = fallbackSelector && $(fallbackSelector);
        if (box) box.hidden = false;
      });
  }

  function showError(id, msg) {
    var f = document.getElementById(id);
    var box = document.getElementById('err-' + id);
    if (f) f.setAttribute('aria-invalid', 'true');
    if (box) { box.innerHTML = ICON.alert + '<span>' + msg + '</span>'; box.classList.add('is-shown'); }
  }
  function clearError(id) {
    var f = document.getElementById(id);
    var box = document.getElementById('err-' + id);
    if (f) f.removeAttribute('aria-invalid');
    if (box) { box.classList.remove('is-shown'); box.textContent = ''; }
  }

  /* ======================================================================
     Demande de groupe (section traiteur) : envoi par Formspree, réponse attendue
     ====================================================================== */
  (function groupe() {
    var form = $('#grpForm');
    if (!form) return;
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var today = parisNow().iso;
    $('#grpDate').min = today;

    $$('input,select', form).forEach(function (f) {
      f.addEventListener('input', function () { clearError(f.id); });
    });
    $('#grpPhone').addEventListener('input', function () { clearError('grpEmail'); });
    $('#grpEmail').addEventListener('input', function () { clearError('grpPhone'); });
    $('#grpFlex').addEventListener('change', function () { clearError('grpDate'); });
    $('#grpBudgetType').addEventListener('change', function () { $('#grpBudgetBloc').hidden = !this.value; });

    function lire() {
      var bad = [];
      function test(id, ok, msg) { if (ok) clearError(id); else { showError(id, msg); bad.push(id); } }
      var tel = v('grpPhone'), mail = v('grpEmail'), date = v('grpDate'), flex = v('grpFlex');
      var type = v('grpBudgetType'), n = parseInt(v('grpPeople'), 10);
      var montant = parseFloat(v('grpBudget').replace(/[\s€]/g, '').replace(',', '.'));

      test('grpName', v('grpName').length > 1, 'Indiquez votre nom et votre prénom.');
      if (!tel && !mail) test('grpPhone', false, 'Laissez un téléphone ou un e-mail pour que nous puissions vous répondre.');
      else test('grpPhone', !tel || /^[0-9+\s().-]{8,}$/.test(tel), 'Numéro de téléphone incomplet.');
      test('grpEmail', !mail || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail), 'Adresse e-mail incomplète.');
      test('grpOccasion', v('grpOccasion'), 'Choisissez une occasion.');
      test('grpPeople', /^\d+$/.test(v('grpPeople')) && n > 0, 'Indiquez un nombre de personnes, même approximatif.');
      if (!date) test('grpDate', flex === 'Pas encore de date', 'Indiquez une date, ou choisissez « Pas encore de date ».');
      else test('grpDate', date >= today, 'Cette date est déjà passée.');
      test('grpBudget', !type || montant > 0, 'Indiquez un montant, ou choisissez « Je ne sais pas encore ».');
      test('grpOk', $('#grpOk').checked, 'Cochez cette case pour que nous puissions vous recontacter.');
      if (bad.length) {
        var f = document.getElementById(bad[0]);
        f.focus(); f.scrollIntoView({ block: 'center' });
        return null;
      }
      return {
        nom: v('grpName'), entreprise: v('grpCompany') || 'Non précisée', telephone: tel || 'Non indiqué',
        email: mail, occasion: v('grpOccasion'), personnes: String(n),
        date: date ? date.split('-').reverse().join('/') : 'À définir', flexibilite: flex,
        service: $$('input[name="service"]:checked', form).map(function (c) { return c.value; }).join(', ') || 'À définir ensemble',
        budget: type ? String(montant).replace('.', ',') + ' € ' + type : 'Ne sait pas encore',
        precisions: v('grpNote') || 'Aucune'
      };
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = lire();
      if (!r) return;
      var btn = $('#grpSend'), done = $('#grpDone'), fail = $('#grpFail');
      if (btn.disabled) return;
      $('#grpWa').href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(
        'Bonjour Barrio Latino ! Voici ma demande de groupe.\n\nNom : ' + r.nom + '\nEntreprise : ' + r.entreprise +
        '\nTéléphone : ' + r.telephone + '\nE-mail : ' + (r.email || 'Non indiqué') + '\nOccasion : ' + r.occasion +
        '\nPersonnes : ' + r.personnes + '\nDate : ' + r.date + ' (' + r.flexibilite + ')\nService : ' + r.service +
        '\nBudget : ' + r.budget + '\nPrécisions : ' + r.precisions);
      done.hidden = fail.hidden = true;
      btn.disabled = true; btn.textContent = 'Envoi en cours…';

      /* Formspree répond à l'adresse du champ « email » et écarte les envois où « _gotcha » est rempli. */
      var corps = { _subject: 'Demande de groupe — ' + r.occasion + ' — ' + r.nom, _gotcha: v('grpSite') };
      Object.keys(r).forEach(function (k) { if (r[k]) corps[k] = r[k]; });
      corps.accord_recontact = 'Oui, pour cette demande seulement';

      fetch('https://formspree.io/f/' + FORMSPREE, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(corps)
      }).then(function (rep) {
        if (!rep.ok) throw new Error(rep.status);
        form.reset(); $('#grpBudgetBloc').hidden = true;
        done.hidden = false; done.focus();
      }).catch(function () {
        fail.hidden = false; fail.focus();
      }).then(function () {
        btn.disabled = false; btn.textContent = 'Envoyer ma demande';
      });
    });
  })();

  load('menu.json', renderMenu); /* carte déjà écrite dans index.html : rien à afficher en cas d'échec */
  load('avis.json', renderAvis, '#avisFallback');
  load('evenements.json', renderEvents, '#eventsFallback');
})();
