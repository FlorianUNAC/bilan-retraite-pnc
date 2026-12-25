/* Frise de départ : un seul dessin, rendu à l'écran (SVG) et dans le PDF (jsPDF). Unités : millimètres. */
(function (root) {
  "use strict";
  const C = { fr: "#B33867", prune: "#4F1530", encre: "#3A383C", gris: "#76716F", clair: "#EBEBEB", blanc: "#FFFFFF", pale: "#ECD6DF" };
  const SOURCES = {
    crpn: { nom: "Pension CRPN", fond: "#B33867", txt: "#FFFFFF" }, bonif: { nom: "Bonification enfants", fond: "#8E2A50", txt: "#FFFFFF" }, maj: { nom: "Majoration CRPN", fond: "#E2A5BC", txt: "#4F1530" },
    m2: { nom: "Mesure 2", fond: "#F1CFDB", txt: "#4F1530" }, m3: { nom: "Mesure 3", fond: "#F1CFDB", txt: "#4F1530" }, are: { nom: "Chômage", fond: "#7D777A", txt: "#FFFFFF" },
    base: { nom: "Retraite de base", fond: "#4F1530", txt: "#FFFFFF" }, autres: { nom: "Agirc-Arrco, Ircantec", fond: "#A79FA3", txt: "#2B2B30" }
  };
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const eur = x => `${Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0€`;
  const dateC = s => `${Number(s.slice(8)) === 1 ? "1er" : Number(s.slice(8))} ${MOIS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`;
  const ageT = a => `${a.a} ans${a.m ? ` ${a.m} mois` : ""}`;
  const duree = (a, b, R) => { const j = R.jours(a, b), m = Math.round(j / 30.44); return m < 1 ? `${j} jours` : m < 24 ? `${m} mois` : `${Math.floor(m / 12)} ans${m % 12 ? ` ${m % 12} mois` : ""}`; };

  /* g : { rect(x,y,w,h,fond,rayon), ligne(x1,y1,x2,y2,coul,ep), rond(x,y,r,fond,bord), poly(points,fond), texte(t,x,y,taille,{gras,coul,align}), largeur(t,taille,gras) } */
  function dessiner(g, r, o, R) {
    const { x, y, w, h } = o, ph = r.phases, n = ph.length + 1;
    // Largeur des colonnes : proportionnelle à la durée, avec un minimum lisible
    const mini = Math.min(33, w / n * 0.86), dur = ph.map(p => (p.fin ? R.jours(p.debut, p.fin) : 900)), somme = dur.reduce((s, d) => s + d, 0), libre = w - mini * n;
    const larg = [mini + 0, ...dur.map(d => mini + libre * d / somme)];
    const haut = y + 21, axe = y + h - 30, hMax = axe - haut - 9, maxi = Math.max(...ph.map(p => p.net)), k = hMax / maxi;
    // Colonne « En activité »
    let cx = x; const nombreux = n > 6, tT = nombreux ? 7.4 : 8.6;
    const etiquette = (nom, sous, x0, w0, fond, coul) => { g.poly([[x0, y], [x0 + w0 - 3.6, y], [x0 + w0 - 0.8, y + 6.5], [x0 + w0 - 3.6, y + 13], [x0, y + 13], ...(x0 > x ? [[x0 + 2.8, y + 6.5]] : [])], fond); const d = x0 > x ? 4.2 : 3; const ls = g.couper(nom, tT, true, w0 - d - 3.6).slice(0, 2); if (ls.length > 1) ls.forEach((l, i) => g.texte(l, x0 + d, y + 5.6 + i * 3.5, tT - 0.6, { gras: true, coul })); else { g.texte(ls[0], x0 + d, y + 5.8, tT, { gras: true, coul }); g.texte(sous, x0 + d, y + 9.9, 6.6, { coul }); } };
    const finA = r.depart;
    etiquette("Air France", "En activité", cx, larg[0], C.clair === o.fond ? "#D9D4D6" : C.clair, C.encre);
    const wb0 = larg[0] - 3; g.rect(cx, axe - 16, wb0, 16, "#D9D4D6", 1.6); g.texte("Salaire", cx + wb0 / 2, axe - 7, 8, { gras: true, coul: C.encre, align: "center" });
    if (r.prime.montant > 0) {
      const py = axe - 47; g.rect(cx, py, wb0, 25, C.blanc, 2); g.texte("Indemnité de départ", cx + wb0 / 2, py + 6, 6.6, { coul: C.gris, align: "center" }); g.texte(eur(r.prime.montant), cx + wb0 / 2, py + 13, 11, { gras: true, coul: C.fr, align: "center" }); g.texte("brut, en une fois", cx + wb0 / 2, py + 17.6, 6.4, { coul: C.gris, align: "center" }); g.texte("versée à M+2", cx + wb0 / 2, py + 21.4, 6.4, { coul: C.gris, align: "center" });
    }
    cx += larg[0];
    // Axe
    g.ligne(x, axe + 5.5, x + w - 2, axe + 5.5, C.fr, 0.9); g.poly([[x + w - 3, axe + 3.6], [x + w, axe + 5.5], [x + w - 3, axe + 7.4]], C.fr);
    const jalon = (px, a, d, fort) => { g.rond(px, axe + 5.5, fort ? 2.3 : 1.8, C.blanc, C.fr); g.texte(ageT(a), px, axe + 13, 8.4, { gras: true, coul: C.fr, align: px < x + 8 ? "left" : "center" }); g.texte(dateC(d), px, axe + 17, 7, { coul: C.encre, align: px < x + 8 ? "left" : "center" }); };
    ph.forEach((p, i) => {
      const w0 = larg[i + 1], wb = w0 - 3, dernier = !p.fin;
      etiquette(p.nom, dernier ? "à vie" : duree(p.debut, p.fin, R), cx, w0, dernier ? C.prune : C.fr, C.blanc);
      let yy = axe;
      p.elements.forEach((e, j) => {
        const hh = e.net * k, s = SOURCES[e.cle]; yy -= hh; g.rect(cx, yy, wb, Math.max(0.4, hh - 0.5), s.fond, Math.min(1.4, hh / 3));
        if (hh >= 9) { g.texte(g.couper(s.nom, 6.6, false, wb - 2)[0], cx + wb / 2, yy + hh / 2 - 0.9, 6.6, { coul: s.txt, align: "center" }); g.texte(eur(e.net), cx + wb / 2, yy + hh / 2 + 3, 8.6, { gras: true, coul: s.txt, align: "center" }); }
        else if (hh >= 3.6) g.texte(eur(e.net), cx + wb / 2, yy + hh / 2 + 1, 7, { gras: true, coul: s.txt, align: "center" });
      });
      g.texte(p.net > 0 ? eur(p.net) : "Aucun revenu", cx + wb / 2, yy - 2.2, nombreux ? 11.5 : 13, { gras: true, coul: C.prune, align: "center" });
      jalon(cx - 1.5, p.age, p.debut, i === 0 || dernier); cx += w0;
    });
    // Légende
    const vues = [...new Set(ph.flatMap(p => p.elements.map(e => e.cle)))]; let lx = x; const ly = y + h - 6;
    vues.forEach(c => { const s = SOURCES[c]; g.rect(lx, ly - 2.8, 3.4, 3.4, s.fond, 0.8); g.texte(s.nom, lx + 4.8, ly, 7.2, { coul: C.encre }); lx += 4.8 + g.largeur(s.nom, 7.2) + 6; });
    g.texte("Nets mensuels estimés, avant impôt, en euros d'aujourd'hui · durées non à l'échelle", x, y + h, 7.2, { coul: C.gris });
  }

  /* Tableau-frise : une ligne par revenu, une colonne par période. mode : "brut" ou "net" */
  const hauteurLignes = (r, H = 7.6) => 13 + (lignesDe(r).length + 1) * H;
  function lignesDe(r) {
    const L = ["crpn", "bonif", "maj", "m2", "m3", "are", "base", "autres"].filter(c => r.phases.some(p => p.elements.some(e => e.cle === c)));
    if (r.chomage.ouvert && !L.includes("are")) L.push("are"); return L;
  }
  function dessinerLignes(g, r, o, R, mode) {
    const { x, y, w } = o, lab = 47, ph = r.phases, H = o.H || 7.6, x0 = x + lab + 2, W = w - lab - 2, mini = Math.min(24, W / ph.length * 0.8), dur = ph.map(p => (p.fin ? R.jours(p.debut, p.fin) : 1300)), som = dur.reduce((s, d) => s + d, 0), larg = dur.map(d => mini + (W - mini * ph.length) * d / som);
    const xs = []; larg.reduce((c, l, i) => { xs[i] = c; return c + l; }, x0);
    // Âges et dates
    g.rect(x, y, lab, 11, C.prune, 1.4); g.texte("Mon âge", x + 3, y + 6.9, 8.6, { gras: true, coul: C.blanc });
    ph.forEach((p, i) => { g.rect(xs[i], y, larg[i] - 0.8, 11, p.fin ? C.fr : C.prune, 1.4); const court = `${p.age.a} ans${p.age.m ? ` ${p.age.m} m.` : ""}`; g.texte(court, xs[i] + 2, y + 4.8, 8.4, { gras: true, coul: C.blanc }); g.texte(p.fin || larg[i] < 34 ? dateC(p.debut) : `${dateC(p.debut)}, à vie`, xs[i] + 2, y + 8.9, 6.2, { coul: C.blanc }); });
    let yy = y + 13;
    const ch = r.chomage, noms = { are: ch.ouvert ? `Chômage, ${Math.round(R.jours(ch.debut, ch.fin) / 30.44)} mois` : "Chômage", base: "Pension CNAV", maj: "Majoration CRPN" };
    for (const c of lignesDe(r)) {
      const s = SOURCES[c]; g.rect(x, yy, lab, H - 1, s.fond, 1.2); g.texte(noms[c] || s.nom, x + 3, yy + H * 0.6, 7.8, { gras: true, coul: s.txt });
      ph.forEach((p, i) => {
        const e = p.elements.find(z => z.cle === c), car = c === "are" && ch.ouvert && p.debut < ch.debut;
        if (e) { g.rect(xs[i], yy, larg[i] - 0.8, H - 1, s.fond, 1.2); g.texte(eur(e[mode]), xs[i] + (larg[i] - 0.8) / 2, yy + H * 0.61, 8.4, { gras: true, coul: s.txt, align: "center" }); }
        else { g.rect(xs[i], yy, larg[i] - 0.8, H - 1, car ? "#D9D4D6" : "#F6F4F5", 1.2); if (car) g.texte(larg[i] > 30 ? `Carence ${ch.carence} j` : `${ch.carence} j`, xs[i] + (larg[i] - 0.8) / 2, yy + H * 0.6, 7, { coul: C.encre, align: "center" }); }
      });
      yy += H;
    }
    g.rect(x, yy, lab, H, C.encre, 1.2); g.texte(mode === "brut" ? "Total brut" : "Total net", x + 3, yy + H * 0.66, 8.8, { gras: true, coul: C.blanc });
    ph.forEach((p, i) => { g.rect(xs[i], yy, larg[i] - 0.8, H, C.encre, 1.2); g.texte(eur(p[mode]), xs[i] + (larg[i] - 0.8) / 2, yy + H * 0.67, 9.4, { gras: true, coul: C.blanc, align: "center" }); });
    return yy + H;
  }

  const PT = 0.352778;
  const xml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let cv = null; const mesure = (t, taille, gras) => { cv = cv || document.createElement("canvas").getContext("2d"); cv.font = `${gras ? 700 : 400} 100px T1, T1c, Inter, sans-serif`; return cv.measureText(t).width / 100 * taille * PT; };
  const coupeur = larg => (t, taille, gras, max) => { const out = []; let c = ""; for (const m of String(t).split(" ")) { const e = c ? `${c} ${m}` : m; if (c && larg(e, taille, gras) > max) { out.push(c); c = m; } else c = e; } out.push(c); return out; };
  function svg(r, R, mode) {
    const w = 268, h = mode ? hauteurLignes(r) + 2 : 131;
    const s = [], g = {
      rect: (x, y, w, h, f, r) => s.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${(r || 0).toFixed(2)}" fill="${f}"/>`),
      ligne: (a, b, c, d, k, e) => s.push(`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${k}" stroke-width="${e}" stroke-linecap="round"/>`),
      rond: (x, y, r, f, b) => s.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${b}" stroke-width="0.9"/>`),
      poly: (p, f) => s.push(`<polygon points="${p.map(q => q.map(v => v.toFixed(2)).join(",")).join(" ")}" fill="${f}"/>`),
      texte: (t, x, y, k, o = {}) => s.push(`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${(k * PT).toFixed(3)}" font-weight="${o.gras ? 700 : 400}" fill="${o.coul || C.encre}" text-anchor="${o.align === "center" ? "middle" : o.align === "right" ? "end" : "start"}">${xml(t)}</text>`),
      largeur: mesure, couper: coupeur(mesure)
    };
    if (mode) dessinerLignes(g, r, { x: 1, y: 1, w: w - 2 }, R, mode); else dessiner(g, r, { x: 1, y: 1, w: w - 2, h: h - 2, fond: "#EBEBEB" }, R);
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Frise des revenus après le départ" xmlns="http://www.w3.org/2000/svg">${s.join("")}</svg>`;
  }
  function pdf(doc, r, R, boite, P, mode) {
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const police = (t, g) => { doc.setFont("VPT1", g ? "bold" : "normal"); doc.setFontSize(t); };
    const larg = (t, k, gr) => { police(k, gr); return doc.getTextWidth(P(t)); };
    const g = {
      rect: (x, y, w, h, f, r) => { doc.setFillColor(...rgb(f)); r ? doc.roundedRect(x, y, w, h, r, r, "F") : doc.rect(x, y, w, h, "F"); },
      ligne: (a, b, c, d, k, e) => { doc.setDrawColor(...rgb(k)); doc.setLineWidth(e); doc.line(a, b, c, d); },
      rond: (x, y, r, f, b) => { doc.setFillColor(...rgb(f)); doc.setDrawColor(...rgb(b)); doc.setLineWidth(0.9); doc.circle(x, y, r, "FD"); },
      poly: (p, f) => { doc.setFillColor(...rgb(f)); doc.lines(p.slice(1).map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]]), p[0][0], p[0][1], [1, 1], "F", true); },
      texte: (t, x, y, k, o = {}) => { police(k, o.gras); doc.setTextColor(...rgb(o.coul || C.encre)); doc.text(P(t), x, y, { align: o.align || "left" }); },
      largeur: larg, couper: coupeur(larg)
    };
    return mode ? dessinerLignes(g, r, boite, R, mode) : dessiner(g, r, boite, R);
  }
  root.Frise = { svg, pdf, hauteurLignes, lignesDe, SOURCES, eur, dateC, ageT, duree };
})(window);
