/* Compte rendu PDF de l'entretien, dans la charte UNAC (jsPDF, dans le navigateur : rien n'est envoyé). */
(function (root) {
  "use strict";
  const M = 16, L = 210, H = 297;
  const FR = [179, 56, 103], FR_PALE = [236, 214, 223], FOND = [235, 235, 235], ENCRE = [58, 56, 60], GRIS = [118, 113, 116], BLANC = [255, 255, 255],
    VERT = [36, 150, 62], ROUGE = [192, 32, 46], JAUNE = [255, 237, 0], FILET = [220, 214, 217], ROSE_TXT = [255, 226, 236], GRIS_CLAIR = [168, 162, 165];
  const LIBELLE = { verif: "À vérifier" };
  const nomComplet = p => [p && p.prenom, p && p.nom].filter(Boolean).join(" ");
  /* ---------- Chargements ---------- */
  let charge = null, polices = null;
  function charger(src) { return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ko(new Error("Chargement impossible : " + src)); document.head.appendChild(s); }); }
  async function bibliotheque() {
    if (!charge) charge = (async () => {
      if (!(root.jspdf && root.jspdf.jsPDF)) await charger("vendor/jspdf.umd.min.js");
      if (!root.jspdf.jsPDF.API.autoTable) await charger("vendor/jspdf.plugin.autotable.min.js");
      if (!root.TitresPDF) await charger("js/titres-pdf.js");
    })();
    await charge; return root.jspdf.jsPDF;
  }
  async function image(url) {
    const b = await (await fetch(url)).blob();
    return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  }
  // Polices de la charte (sous-ensembles SFR) intégrées au PDF
  async function policesCharte(doc) {
    if (!polices) polices = (async () => {
      const b64 = async u => { const o = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ""; for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000)); return btoa(s); };
      return Promise.all([b64("polices/pdf-r.ttf"), b64("polices/pdf-b.ttf")]);
    })();
    const [r, b] = await polices;
    doc.addFileToVFS("vpt1-r.ttf", r); doc.addFont("vpt1-r.ttf", "VPT1", "normal");
    doc.addFileToVFS("vpt1-b.ttf", b); doc.addFont("vpt1-b.ttf", "VPT1", "bold");
  }
  // Titre Novotype pré-tracé : (x, y) = début de la ligne de base ; renvoie la largeur en mm
  function titre(doc, cle, x, y, taillePt, coul, align) {
    const T = root.TitresPDF, e = T && T.t[cle];
    if (!e) return 0;
    const s = taillePt * 25.4 / 72 / T.upm, w = e.w * s;
    const x0 = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    const t = e.d.split(" "), ops = [];
    for (let i = 0; i < t.length;) {
      const c = t[i++];
      if (c === "Z") { ops.push({ op: "h", c: [] }); continue; }
      const n = c === "C" ? 6 : 2, v = [];
      for (let k = 0; k < n; k += 2) v.push(x0 + Number(t[i + k]) * s, y - Number(t[i + k + 1]) * s);
      i += n;
      ops.push({ op: c === "M" ? "m" : c === "L" ? "l" : "c", c: v });
    }
    doc.setFillColor(...coul); doc.path(ops); doc.fill();
    return w;
  }
  function nomFichier(parties) { return parties.filter(Boolean).join("_").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_.-]+/g, "-") + ".pdf"; }

  /* ---------- Boîte à outils de mise en page (charte) ---------- */
  function outils(doc, sousTitre, piedTxt) {
    const c = { doc, y: 0 };
    c.P = s => String(s ?? "").replace(/'/g, "’").replace(/ /g, " ").replace(/−/g, "-").replace(/↔/g, "/").replace(/→/g, "-").replace(/≠/g, "différent de").replace(/[✓≤≥]/g, "");
    c.police = (t, g) => { doc.setFont("VPT1", g ? "bold" : "normal"); doc.setFontSize(t); };
    c.coul = k => doc.setTextColor(k[0], k[1], k[2]);
    c.T = (t, x, y, o) => doc.text(c.P(t), x, y, o);
    c.fond = () => { doc.setFillColor(...FOND); doc.rect(0, 0, L, H, "F"); };
    c.entete = () => { titre(doc, "entete", M, 13, 8.5, FR); c.police(8); c.coul(GRIS); c.T(sousTitre, L - M, 13, { align: "right" }); };
    c.page = () => { doc.addPage(); c.fond(); c.entete(); c.y = 22; };
    c.place = b => { if (c.y + b > H - 18) c.page(); };
    c.pastille = (x, yc, statut, petit, libelle) => {
      const lib = libelle || LIBELLE[statut] || statut;
      const [f, t] = statut === "ecart" ? [ROUGE, BLANC] : statut === "verif" ? [JAUNE, ENCRE] : statut === "ok" ? [VERT, BLANC] : [[201, 196, 199], ENCRE];
      c.police(petit ? 7.5 : 8, true);
      const w = doc.getTextWidth(c.P(lib)) + 5, h = petit ? 4.6 : 5.2;
      doc.setFillColor(...f); doc.roundedRect(x, yc - h / 2, w, h, h / 2, h / 2, "F");
      c.coul(t); doc.text(c.P(lib), x + 2.5, yc + (petit ? 1.05 : 1.15));
      return w;
    };
    c.bandeau = (cle, etiquette, besoin = 30) => {
      c.place(besoin);
      doc.setFillColor(...FR); doc.rect(0, c.y, L, 12, "F");
      if (!titre(doc, cle, M, c.y + 8.2, 10.5, BLANC)) { c.police(12, true); c.coul(BLANC); c.T(cle, M, c.y + 8.1); }
      if (etiquette) { c.police(8.5); c.coul(ROSE_TXT); c.T(etiquette, L - M, c.y + 7.8, { align: "right" }); }
      c.y += 18;
    };
    c.paragraphe = (txt, taille = 10, gras = false, k = ENCRE, largeur = L - 2 * M) => {
      c.police(taille, gras);
      const l = doc.splitTextToSize(c.P(txt), largeur), h = taille * 0.43;
      c.place(l.length * h + 2);
      c.coul(k); doc.text(l, M, c.y);
      c.y += l.length * h + 2.4;
    };
    // Prénom en gras, nom en normal (règle de la charte)
    c.nom = (x, y, id, taille = 11, k = ENCRE) => {
      c.coul(k);
      let w = 0;
      if (id.prenom) { c.police(taille, true); c.T(id.prenom, x, y); w += doc.getTextWidth(c.P(id.prenom)) + 1.6; }
      c.police(taille); c.T(id.nom || (id.prenom ? "" : "Nom à compléter"), x + w, y); w += doc.getTextWidth(c.P(id.nom || (id.prenom ? "" : "Nom à compléter")));
      return w;
    };
    c.couverture = (cle1, cle2, sous, logo, hauteur = 64) => {
      c.fond();
      doc.setFillColor(...FR); doc.rect(0, 0, L, hauteur, "F");
      titre(doc, "entete", M, 16, 9.5, BLANC);
      if (logo) doc.addImage(logo, "PNG", L - M - 18, 8, 18, 19.8);
      const t = hauteur >= 66 ? 32 : 28;
      titre(doc, cle1, M, hauteur - 28, t, BLANC);
      titre(doc, cle2, M, hauteur - 16.5, t, BLANC);
      c.police(10.5); c.coul(BLANC); c.T(sous, M, hauteur - 7);
      c.y = hauteur + 11;
    };
    // Deux cartouches blancs côte à côte : [étiquette, (x, y) => dessin]
    c.cartouches = (gauche, droite, hB = 31) => {
      const w2 = (L - 2 * M - 6) / 2, yB = c.y;
      doc.setFillColor(...BLANC); doc.roundedRect(M, yB, w2, hB, 3, 3, "F"); doc.roundedRect(M + w2 + 6, yB, w2, hB, 3, 3, "F");
      [[gauche, M + 5], [droite, M + w2 + 11]].forEach(([[cle, dessin], x]) => { titre(doc, cle, x, yB + 7, 7, FR); dessin(x, yB); });
      c.y = yB + hB + 7;
    };
    // Cartouche de l'adhérent
    c.blocAdherent = (id, ligne3) => ["adherent", (x, y) => {
      c.nom(x, y + 14, id, 11);
      c.police(8.5); c.coul(GRIS);
      c.T(`Matricule ${id.matricule || "à compléter"} · base ${id.base || "-"}`, x, y + 20);
      if (ligne3) c.T(ligne3, x, y + 25);
    }];
    // Cartouche du délégué en charge
    c.blocDelegue = (d, ligne3) => ["suivi-par", (x, y) => {
      if (d && nomComplet(d)) c.nom(x, y + 14, d, 11); else { c.police(11, true); c.coul(ENCRE); c.T("Vos délégués UNAC", x, y + 14); }
      c.police(8.5); c.coul(GRIS);
      const contact = d ? [d.tel, d.email].filter(Boolean).join(" · ") : "";
      c.T(d && nomComplet(d) ? (d.mandat || "Bilan individualisé retraite") : "Section Air France", x, y + 20);
      c.T(contact || ligne3 || "", x, y + 25);
    }];
    // Bandeau de chiffres clés (framboise pâle)
    c.chiffres = cles => {
      c.place(30);
      doc.setFillColor(...FR_PALE); doc.rect(0, c.y, L, 26, "F");
      const col = (L - 2 * M) / cles.length;
      cles.forEach(([val, lib], i) => {
        const cx = M + col * i + col / 2;
        c.police(val.length > 6 ? 17 : 21, true); c.coul(FR); c.T(val, cx, c.y + 13, { align: "center" });
        c.police(8.5); c.coul(ENCRE);
        doc.text(doc.splitTextToSize(c.P(lib), col - 4), cx, c.y + 19.5, { align: "center" });
      });
      c.y += 32;
    };
    // Encadré blanc avec pastille ronde framboise (« ! » ou coche)
    c.message = (txt, sous, alerte, kTxt) => {
      c.police(10.5, true);
      const lt = doc.splitTextToSize(c.P(txt), L - 2 * M - 24);
      c.police(8.5); const ls = sous ? doc.splitTextToSize(c.P(sous), L - 2 * M - 24) : [];
      const hBloc = lt.length * 4.7 + ls.length * 3.8, h = Math.max(16, hBloc + 9);
      c.place(h + 4);
      doc.setFillColor(...BLANC); doc.roundedRect(M, c.y, L - 2 * M, h, 4, 4, "F");
      const cy = c.y + h / 2;
      doc.setFillColor(...FR); doc.circle(M + 9, cy, 4.6, "F");
      doc.setDrawColor(...BLANC); doc.setFillColor(...BLANC); doc.setLineWidth(0.9); doc.setLineCap("round"); doc.setLineJoin("round");
      if (alerte) { doc.line(M + 9, cy - 2.3, M + 9, cy + 0.6); doc.circle(M + 9, cy + 2.2, 0.5, "F"); }
      else doc.lines([[1.6, 1.6], [3, -3.4]], M + 6.9, cy + 0.1, [1, 1], "S");
      let yy = cy - hBloc / 2 + 3.4;
      c.police(10.5, true); c.coul(kTxt || ENCRE); doc.text(lt, M + 18, yy); yy += lt.length * 4.7;
      if (ls.length) { c.police(8.5); c.coul(GRIS); doc.text(ls, M + 18, yy - 0.4); }
      c.y += h + 7;
    };
    // Encadré d'un point (pastille, titre, lignes d'information, référence)
    c.point = (r, infos) => {
      const largeur = L - 2 * M - 34;
      c.police(10, true); const lt = doc.splitTextToSize(c.P(r.titre), largeur);
      c.police(8.5); const li = infos ? doc.splitTextToSize(c.P(infos), largeur) : [];
      c.police(7.5); const lr = r.ref ? doc.splitTextToSize(c.P(`Réf. : ${r.ref}`), largeur) : [];
      const h = 6 + lt.length * 4.4 + li.length * 3.8 + lr.length * 3.3 + 2;
      c.place(h + 3);
      doc.setFillColor(...BLANC); doc.roundedRect(M, c.y, L - 2 * M, h, 3, 3, "F");
      c.pastille(M + 4, c.y + 6, r.statut);
      let yy = c.y + 7.3;
      c.police(10, true); c.coul(ENCRE); doc.text(lt, M + 30, yy); yy += lt.length * 4.4;
      if (li.length) { c.police(8.5); c.coul(ENCRE); doc.text(li, M + 30, yy); yy += li.length * 3.8; }
      if (lr.length) { c.police(7.5); c.coul(GRIS); doc.text(lr, M + 30, yy); }
      c.y += h + 3;
    };
    c.tableau = (opts, ecart = 8) => {
      const surDessin = opts.didDrawCell;
      doc.autoTable(Object.assign({
        startY: c.y, margin: { left: M, right: M, top: 22, bottom: 18 }, theme: "plain", rowPageBreak: "avoid", showFoot: "lastPage",
        styles: { font: "VPT1", fontSize: 8.5, textColor: ENCRE, cellPadding: { top: 2, bottom: 2, left: 2.6, right: 2.6 }, valign: "middle", overflow: "linebreak" },
        headStyles: { font: "VPT1", fontStyle: "bold", textColor: FR, fontSize: 8.2 },
        bodyStyles: { fillColor: BLANC },
        footStyles: { font: "VPT1", fontStyle: "bold", textColor: FR, fillColor: FR_PALE },
        willDrawPage: d => { if (d.pageNumber > 1) { c.fond(); c.entete(); } }
      }, opts, {
        didDrawCell: d => {
          if (d.section === "body") { doc.setDrawColor(...FILET); doc.setLineWidth(0.2); doc.line(d.cell.x, d.cell.y + d.cell.height, d.cell.x + d.cell.width, d.cell.y + d.cell.height); }
          if (surDessin) surDessin(d);
        }
      }));
      c.y = doc.lastAutoTable.finalY + ecart;
    };
    // Signature du délégué (prénom en gras, nom en normal, mandat et coordonnées)
    c.signatureDelegue = d => {
      c.place(18);
      if (d && nomComplet(d)) {
        c.nom(M, c.y + 2, d, 11);
        c.police(8.5); c.coul(GRIS);
        c.T([d.mandat || "Délégué UNAC", d.tel, d.email].filter(Boolean).join(" · "), M, c.y + 7.5);
      } else { c.police(11, true); c.coul(ENCRE); c.T("Vos délégués UNAC", M, c.y + 2); c.police(8.5); c.coul(GRIS); c.T("Section Air France", M, c.y + 7.5); }
      c.y += 14;
    };
    c.questions = (texte) => {
      c.place(26);
      c.y = Math.max(c.y + 2, H - 18 - 26);
      doc.setFillColor(...FR); doc.rect(0, c.y, L, 22, "F");
      c.police(12); c.coul(BLANC); c.T("Une question ? ", M, c.y + 9);
      const w = doc.getTextWidth(c.P("Une question ? "));
      c.police(12, true); c.T("Contactez vos délégués UNAC.", M + w, c.y + 9);
      if (texte) { c.police(8.5); c.coul(ROSE_TXT); doc.text(doc.splitTextToSize(c.P(texte), L - 2 * M), M, c.y + 15); }
      c.y += 22;
    };
    c.pieds = () => {
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        c.police(7.5); c.coul(GRIS);
        c.T(piedTxt, M, H - 8);
        c.T(`${i} / ${n}`, L - M, H - 8, { align: "right" });
      }
    };
    return c;
  }


  const R = root.RET, F = root.Frise, eur = F.eur, dl = s => s.split("-").reverse().join("/");
  const e2 = x => `${(Math.round(x * 100) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0€`, nj = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"), n2 = (x, k = 2) => Number(x).toFixed(k).replace(".", ","), pc = (x, k = 2) => `${n2(x * 100, k).replace(/,?0+$/, "")} %`;

  /* Dates clés du parcours */
  function datesCles(d, r) {
    const L = [], ag = s => F.ageT(R.age(d.naissance, s)), add = (s, t, x) => { if (s) L.push({ date: s, age: ag(s), titre: t, detail: x || "" }); };
    if (r.crpn.dateRef && r.crpn.dateRef < r.depart) add(r.crpn.dateRef, `${R.annuitesRequises(d.naissance, 55)} annuités CRPN`, "Durée nécessaire pour une pension sans décote dès 55 ans (date estimée)");
    add(r.depart, "Départ d'Air France", r.prime.montant ? `Indemnité de départ : ${eur(r.prime.montant)} brut` : "");
    add(r.crpn.effet, "Ouverture de la pension CRPN", `${eur(r.crpn.pension)} brut par mois${r.crpn.majoration ? ` + majoration ${eur(r.crpn.majoration)}` : ""}`);
    if (r.chomage.ouvert) { add(r.chomage.debut, "Début de l'allocation chômage", `Après ${r.chomage.carence} jours de carence`); add(r.chomage.fin, "Fin de l'allocation chômage", r.chomage.ecourte ? "Taux plein atteint : l'allocation s'arrête" : `${r.chomage.duree} jours d'indemnisation au plus`); }
    if (r.m2.ouverte) add(r.m2.debut, "Mesure 2 : majoration doublée", `${eur(r.m2.total)} brut par mois au total, à demander à la CRPN`);
    if (r.m3.ouverte) add(r.m3.debut, "Mesure 3", `${eur(r.m3.montant)} brut par mois, à demander à la CRPN`);
    add(r.regle.date, "Âge légal", "Fin de la majoration CRPN");
    if (r.dateBase !== r.regle.date) add(r.dateBase, "Retraite de base demandée", "");
    L[L.length - 1].detail += `${L[L.length - 1].detail ? " · " : ""}Retraite de base : ${eur(r.base.mensuel)} brut par mois`;
    return L.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  /* Conséquences du choix, en une phrase chacune */
  function implications(d, r) {
    const L = [], h = r.chomage, a = r.ageDepart.a;
    if (h.ouvert) L.push(`Chômage : inscription le lendemain du départ, ${h.carence} jours de carence, puis ${a >= 57 ? "27" : "22,5"} mois d'indemnisation au plus.`);
    else L.push(a < 55 ? "Départ avant 55 ans : aucun droit au chômage." : `Chômage : ${h.motif}`);
    if (r.crpn.majoration) L.push(a < 55 ? "Majoration CRPN versée à partir de 55 ans, jusqu'à l'âge légal." : "Majoration CRPN versée dès l'ouverture de la pension, jusqu'à l'âge légal.");
    if (a < 55) L.push("Indemnité de départ soumise à l'impôt sur le revenu."); else if (r.prime.montant) L.push(r.prime.imposable ? `Indemnité de départ : ${eur(r.prime.imposable)} soumis à l'impôt sur le revenu.` : "Indemnité de départ non soumise à l'impôt sur le revenu.");
    const m = r.regle.trimestres - r.base.trim; L.push(m > 0 ? `Il manquera ${m} trimestres à l'Assurance retraite sur les ${r.regle.trimestres} requis.` : `Les ${r.regle.trimestres} trimestres requis par l'Assurance retraite seront réunis.`);
    if (h.ouvert && (Number(d.pero) || Number(d.peroRente))) L.push("PERO : déblocage possible en capital à la fin des droits au chômage.");
    return L;
  }

  /* Démarches avec leurs échéances */
  function demarches(d, r, rdv) {
    const L = [], add = (s, t, x) => L.push({ date: s, titre: t, detail: x }), dep = r.depart, m = (s, n) => R.plusMois(s, n), a52 = R.plusMois(d.naissance, 624);
    if (d.dfs !== "non" && R.jours(rdv, dep) > 400) add(`${Number(rdv.slice(0, 4))}-12-31`, "Décider de garder ou non l'abattement DFS", "Y renoncer augmente un peu les cotisations, mais relève la base du chômage et de la retraite de base. Le choix se fait chaque année avant le 31 décembre.");
    if (r.ageDepart.a >= 55) { let an = R.plusMois(d.naissance, 12 * 55); while (an <= dep) { const lim = R.plusJours(m(an, -3), -1); if (lim >= rdv && R.jours(an, dep) > 0) { add(lim, `Prolonger mon activité au-delà de ${R.age(d.naissance, an).a} ans`, "Via Easy RH, au plus tard 3 mois et 1 jour avant la date anniversaire."); break; } an = m(an, 12); } }
    add(R.plusJours(m(R.plusJours(dep, 1), -4), -15), "Demander ma cessation d'activité", "Environ 4 mois et demi avant le départ : 2 mois de prévenance et 2 mois de préavis.");
    add(m(r.crpn.effet, -3), "Demander ma pension CRPN", "3 mois avant. Demander dans la rubrique « Commentaires » l'attestation de pension viagère, hors majoration, pour France Travail.");
    add(m(dep, -1), "Billets médailles et badge retraité", "Anticiper les demandes de médailles du travail. Le badge arrive à domicile environ 8 jours avant le départ : conserver le code Emilie.");
    if (r.chomage.ouvert) add(R.plusJours(dep, 1), "M'inscrire à France Travail", "Le lendemain du départ, avec l'attestation CRPN et l'attestation employeur.");
    add(R.plusJours(dep, 2), "Mutuelle et compte GPnet", r.chomage.ouvert ? "Portabilité de la mutuelle pendant 12 mois, sur justificatif d'indemnisation. Créer son compte GPnet retraité." : "Choisir sa complémentaire santé et créer son compte GPnet retraité.");
    if (r.m2.ouverte) add(m(r.m2.debut, -6), "Demander la mesure 2 à la CRPN", "Elle n'est pas automatique : contacter la CRPN 6 mois avant.");
    if (r.m3.ouverte) add(m(r.m3.debut, -6), "Demander la mesure 3 à la CRPN", "Elle n'est pas automatique : contacter la CRPN 6 mois avant la fin du chômage.");
    if (r.chomage.ouvert && (Number(d.pero) > 0 || Number(d.peroRente) > 0)) add(r.chomage.fin, "Débloquer mon PERO", "Déblocage possible en capital à l'expiration des droits au chômage, avec le dernier relevé de situation France Travail.");
    add(m(r.dateBase, -5), "Demander ma retraite de base", "5 mois avant, sur lassuranceretraite.fr : une seule demande pour l'Assurance retraite, l'Agirc-Arrco et l'Ircantec.");
    return L.sort((a, b) => (a.date < b.date ? -1 : 1));
  }

  /* Calculs détaillés : [titre, [[libellé, formule, résultat]]] */
  function calculs(d, r) {
    const B = R.BAREMES, G = [], c = r.crpn, p = c.calcul, P = r.prime, h = r.chomage, b = r.base, pmss = c.pmss;
    const l = [], pr = r.prelevements;
    if (c.source && p.sqm) {
      l.push(["Temps cotisé au départ", `${nj(c.TOavant)} jours au ${dl(c.fin)}${c.joursProjetes ? ` + ${nj(c.TO - c.TOavant)} jours jusqu'au départ` : ""}`, `${nj(c.TO)} jours`]);
      l.push(["Annuités pour les conditions", `(${nj(c.TO)} cotisés + ${nj(c.TG)} gratuits${c.europeen ? ` + ${c.europeen} européens` : ""}) ÷ 360`, n2(c.annuites)]);
      l.push(["Salaire quotidien moyen indicé", c.TO > 9000 ? "Moyenne des 25 meilleures annuités" : "Moyenne de toute la carrière", n2(p.sqm, 4)]);
      if (p.sqmMajore) l.push(["Salaire quotidien moyen majoré", `Annuités au-delà de 25 comptées à ${pc(p.TV, 1)}, selon l'âge et la durée`, n2(p.sqmMajore, 4)]);
      l.push(["Pension mensuelle", p.auTalon ? `Pension minimale : ${n2(B.crpn.talonJour, 5)} € × ${nj(c.TO)} jours` : `${n2(p.sqmMajore ?? p.sqm, 4)} × 1,85 % ÷ 12 × ${nj(c.TO)} jours × indice ${n2(B.crpn.ivsc, 4)}`, e2(c.avantDecote)]);
      l.push(["Décote", c.ref ? (c.tauxDecote ? `(${c.ref} − ${n2(c.annuites)}) annuités × 5 %` : `${n2(c.annuites)} annuités pour ${c.ref} requises`) : "Aucune à partir de 60 ans", c.tauxDecote ? `-${pc(c.tauxDecote)}` : "Aucune"]);
    }
    l.push(["Pension retenue", c.forcee ? "Montant repris de la simulation CRPN" : `Brut, soit ${e2(c.pension * (1 - r.prelevements.crpn))} net après ${pc(r.prelevements.crpn)} de prélèvements`, e2(c.pension)]);
    l.push(["Majoration, jusqu'à l'âge légal", c.majPossible ? `0,8 % × ${nj(pmss)} € × ${n2(c.ann25)} annuités` : "Non ouverte : décote ou moins de 20 annuités", c.majoration ? e2(c.majoration) : "-"]);
    if (c.bonification) l.push(["Bonification, 3 enfants et plus", `0,12 % × ${nj(pmss)} € × ${n2(c.ann25)} annuités`, e2(c.bonification)]);
    G.push(["CRPN", l]);
    if (c.source) l.splice(c.source && p.sqm ? 2 : 0, 0, ["Taux plein à 30 annuités", c.date30 ? `10 800 jours à valider, ${nj(c.joursActuels)} validés au ${dl(c.fin)}` : "10 800 jours validés", c.date30 ? dl(c.date30) : "Atteint"]);
    if (P.montant && P.type === "saisie") G.push(["Indemnité de départ", [["Montant", "Montant saisi", e2(P.montant)], ["Impôt sur le revenu", P.exoneree ? `Exonération jusqu'à ${eur(P.exoneree)} dans cette situation` : "Départ avant 55 ans", P.imposable ? `${eur(P.imposable)} imposables` : "Non imposable"]]]);
    else if (P.montant) G.push(["Indemnité de départ", [
      P.type === "avant60" ? ["Nombre de mois", `(${n2(Math.min(12, P.anc56))} + ${n2(P.anc56)} ans × 4/27)${P.abattement ? ` × ${pc(1 - P.abattement)}` : ""}`, `${n2(P.mois)} mois`] : ["Nombre de mois", P.type === "apres60" ? `2 + ${n2(P.anc)} ans × 7/30, 9 mois au plus` : `${n2(P.anc)} ans × 7/30, 7 mois au plus (embauche depuis le 20/12/2022)`, `${n2(P.mois)} mois`],
      ["Valeur du mois", P.type === "avant60" ? (Number(d.valeurMois) ? "Montant saisi" : `${R.EMPLOIS[d.emploi]}, ${(R.CLASSES[d.classe] || "").toLowerCase()}, échelon ${d.echelon} : barème du 1er avril 2026`) : Number(d.valeurMoisReel) ? "Salaire moyen mensuel temps plein, attestation Air France" : "Salaire mensuel moyen des 12 derniers mois", e2(P.valeurMois)],
      ["Indemnité brute", `${n2(P.mois)} × ${e2(P.valeurMois)}`, e2(P.montant)],
      ["Impôt sur le revenu", `Exonération jusqu'à ${eur(P.exoneree)} dans cette situation`, P.imposable ? `${eur(P.imposable)} imposables` : "Non imposable"]]]);
    if (h.ouvert) {
      const q = [["Salaire journalier de référence", `${e2(d.brut36)} × 36 mois ÷ 1 095 jours`, e2(h.sjr)], ["Allocation journalière brute", "57 % du salaire journalier de référence, ou 40,4 % + 13,18 € si plus favorable", e2(h.jour)],
        ["Carence", `${h.specifique} jours de différé${h.cp ? ` + ${h.cp} jours de congés payés` : ""} + ${h.attente} jours d'attente`, `${h.carence} jours`], ["Durée maximale", r.ageDepart.a >= 57 ? "Départ à 57 ans ou plus" : "Départ à 55 ou 56 ans", `${h.duree} jours`]];
      r.phases.filter(x => x.are).forEach(x => q.push([x.are.taux === 0.75 ? "Allocation à partir de 60 ans" : "Allocation avant 60 ans", x.are.auPlancher ? "Allocation minimale : 32,13 € × 30 jours" : `${e2(h.mensuelBrut)} − ${pc(x.are.taux)} de la pension CRPN nette, hors majoration`, `${e2(x.are.brut)} brut`], ["Retenues", `Retraite complémentaire ${e2(x.are.retraite)}, CSG ${e2(x.are.csg)}, CRDS ${e2(x.are.crds)}`, `${e2(x.are.net)} net`]));
      G.push(["Chômage", q]);
    }
    G.push(["Retraite de base", [
      ["Trimestres", `${(d.cnav && d.cnav.trimestres) || 0} enregistrés${d.trimEnfants ? ` + ${d.trimEnfants} enfants` : ""}${d.trimMilitaires ? ` + ${d.trimMilitaires} militaires` : ""} + ${b.detailTrim.travail} activité + ${b.detailTrim.chomage} chômage`, `${b.trim} sur ${r.regle.trimestres}`],
      ["Salaire annuel moyen", r.sam.source === "saisi" ? "Montant saisi" : `${r.sam.annees} meilleures années, plafonnées et revalorisées${r.sam.connus ? ` · ${r.sam.connus} cumuls relevés` : " (estimation)"}`, eur(r.sam.sam)],
      ["Taux", b.manque ? `50 % − ${b.manque} trimestres × 0,625` : "Taux plein", pc(b.taux, 3)],
      ["Retraite de base", b.forcee ? "Montant saisi" : `${eur(r.sam.sam)} × ${pc(b.taux, 3)} × ${Math.min(b.trim, r.regle.trimestres)}/${r.regle.trimestres}${d.enfants >= 3 ? " + 10 %" : ""} ÷ 12`, `${e2(b.mensuel)} brut`], ["Net avant impôt", `Prélèvements sociaux de ${pc(pr.cnav)}`, e2(b.net)]].concat(b.manque ? [["En attendant 67 ans", "Taux plein automatique", `${e2(r.base67.mensuel)} brut`]] : [])]);
    return G;
  }

  /* Lignes du tableau de comparaison, communes à l'écran et au PDF */
  function lignesSimulations(op) {
    const ph = (x, f) => { const p = x.phases.find(f); return p ? eur(p.net) : "-"; };
    return [["Indemnité de départ, brut", s => (s.r.prime.montant ? eur(s.r.prime.montant) : "-")], ["Pension CRPN, brut", s => `${eur(s.r.crpn.pension)}${s.r.crpn.tauxDecote ? ` (décote ${pc(s.r.crpn.tauxDecote, 1)})` : ""}`],
      ["Net juste après le départ", s => eur(s.r.phases[0].net)], ["Net pendant le chômage", s => ph(s.r, p => p.are)], ["Net après le chômage", s => ph(s.r, p => s.r.chomage.ouvert && !p.are && p.debut >= s.r.chomage.fin && p.fin)],
      ["Net à la retraite", s => eur(s.r.phases[s.r.phases.length - 1].net), true], ["Trimestres à la retraite", s => `${s.r.base.trim} / ${s.r.regle.trimestres}`],
      [`Total perçu jusqu'à ${op.horizon} ans, hors salaires`, s => eur(s.droits), op.critere === "droits"], [`Avec les salaires gagnés d'ici au départ`, s => eur(s.total), op.critere === "total"]];
  }
  const regleChoix = op => `Repère de calcul, pas une recommandation. Toutes les fins de mois jusqu'à 65 ans ont été calculées ; le total additionne ${op.critere === "total" ? "salaires, " : ""}indemnité, chômage et pensions jusqu'à ${op.horizon} ans. À moins de 0,5 % d'écart, le mois le plus proche est retenu. Salaire net estimé à ${Math.round(R.NET_SALAIRE * 100)} % du brut.`;
  function pageSimulations(doc, c, d, r, op, logo) {
    doc.addPage("a4", "landscape"); doc.setFillColor(...FOND); doc.rect(0, 0, 297, 210, "F"); doc.setFillColor(...FR); doc.rect(0, 0, 297, 24, "F");
    titre(doc, "comparer", 14, 12, 15, BLANC); c.police(9.5); c.coul(BLANC); c.T(`${op.sims.length} simulations, à partir de vos documents`, 14, 19); doc.addImage(logo, "PNG", 270, 3, 15.5, 17);
    const n = op.sims.length, e = 5, w = (269 - e * (n - 1)) / n, y0 = 29, prep = op.sims.map(s => { c.police(7.9); const f = L => L.slice(0, 5).map(t => doc.splitTextToSize(c.P(t), w - 11)); return { pour: f(s.pour), contre: f(s.contre) }; });
    const haut = q => [...q.pour, ...q.contre].reduce((t, l) => t + l.length * 3.3 + 1, 0) + (q.contre.length ? 6 : 0), h = 23 + Math.max(...prep.map(haut));
    op.sims.forEach((s, i) => {
      const x = 14 + i * (w + e); doc.setFillColor(...BLANC); doc.roundedRect(x, y0, w, h, 3, 3, "F"); if (s.propose) { doc.setDrawColor(...FR); doc.setLineWidth(0.9); doc.roundedRect(x, y0, w, h, 3, 3, "S"); c.police(7.6, true); const t = "Total le plus élevé", l = doc.getTextWidth(t) + 6; doc.setFillColor(...FR); doc.roundedRect(x + w - l - 4, y0 + 3.4, l, 5.4, 2.7, 2.7, "F"); c.coul(BLANC); c.T(t, x + w - 4 - l / 2, y0 + 7.1, { align: "center" }); }
      c.police(8); c.coul(GRIS); c.T(s.nom, x + 4, y0 + 6.8); c.police(14, true); c.coul(FR); c.T(F.ageT(s.r.ageDepart), x + 4, y0 + 13.2); c.police(8.5); c.coul(ENCRE); c.T(`Départ le ${dl(s.depart)}`, x + 4, y0 + 17.6);
      let y = y0 + 23.4; const liste = (L, coul) => L.forEach(l => { doc.setFillColor(...coul); doc.circle(x + 5, y - 1, 0.8, "F"); c.police(7.9); c.coul(ENCRE); doc.text(l, x + 7.6, y); y += l.length * 3.3 + 1; });
      liste(prep[i].pour, FR); if (prep[i].contre.length) { y += 1.6; c.police(7.9, true); c.coul(GRIS); c.T("À savoir", x + 4, y); y += 4.2; liste(prep[i].contre, GRIS_CLAIR); }
    });
    let y = F.pdfComparer(doc, op.sims, R, { x: 14, y: y0 + h + 6, w: 269 }, c.P, d.naissance) + 4;
    const L = lignesSimulations(op), lab = 86, col = (269 - lab) / n;
    let H = Math.max(3.9, Math.min(5.6, (193 - y) / (L.length + 1))), tf = Math.min(8.4, H * 1.75);
    if (y + H * (L.length + 1) > 197) { doc.addPage("a4", "landscape"); doc.setFillColor(...FOND); doc.rect(0, 0, 297, 210, "F"); y = 20; H = 8; tf = 10; }
    c.police(tf, true); c.coul(FR); op.sims.forEach((s, i) => c.T(F.ageT(s.r.ageDepart), 14 + lab + col * (i + 0.5), y + H * 0.7, { align: "center" })); y += H;
    L.forEach(([t, f, fort]) => { doc.setFillColor(...BLANC); doc.rect(14, y, 269, H - 0.25, "F"); op.sims.forEach((s, i) => { if (s.propose) { doc.setFillColor(...FR_PALE); doc.rect(14 + lab + col * i, y, col, H - 0.25, "F"); } }); c.police(tf, true); c.coul(ENCRE); c.T(t, 17, y + H * 0.69); op.sims.forEach((s, i) => { c.police(tf, !!fort); c.coul(fort ? FR : ENCRE); c.T(f(s), 14 + lab + col * (i + 0.5), y + H * 0.69, { align: "center" }); }); y += H; });
    c.police(6.7); c.coul(GRIS); doc.text(doc.splitTextToSize(c.P(regleChoix(op)), 269), 14, y + 3);
  }

  /* Les cartes du choix, les confirmations à obtenir, l'origine des données et la portée du document */
  const QUESTIONS = [["Mon budget", "De combien ai-je besoin chaque mois, y compris pendant la carence ? Crédits, loyer, enfants à charge."], ["Mon envie de voler", "Est-ce que je me vois continuer un an, trois ans, cinq ans ? Rythme, fatigue, vie de famille."], ["Mon chômage", "Est-ce que j'accepte de m'inscrire à France Travail et d'en respecter les obligations, dont la recherche d'emploi ?"],
    ["Mon conjoint", "Sa date de départ, ses revenus, sa mutuelle : que devient notre budget commun ?"], ["Mes projets", "Autre activité, déménagement, voyages : à quel âge ai-je envie de les commencer ?"], ["L'imprévu", "Que se passe-t-il si la règle change, si je perds mon aptitude ou si mes revenus baissent ?"]];
  const CONFIRMATIONS = [["CRPN", "Notification de droits à jour et simulation à la date visée : pension, décote, majoration, mesures 2 et 3."], ["Air France, Pôle RH PNC", "Montant de l'indemnité, motif de fin de contrat et date de départ."], ["France Travail", "Droit à l'allocation, montant, carence et durée."], ["Assurance retraite", "Relevé de carrière corrigé, trimestres enfants compris, et estimation de la retraite de base."], ["Service des impôts", "Imposition de l'indemnité et effet du départ sur l'impôt de l'année."]];
  function donnees(d, r) {
    const N = (root.Lecture && root.Lecture.NOMS) || {}, lu = k => (d.lus[k] || d.lus[k.split(".").pop()] ? "Lu dans un document" : "Déclaré ou saisi"), L = [], add = (t, v, o) => { if (v !== "" && v !== undefined && v !== null) L.push([t, v, o]); };
    add("Documents remis", [...new Set((d.docs || []).filter(x => x.ok).map(x => N[x.type] || x.type))].join(", ") || "Aucun", "");
    add("Naissance, enfants", `${dl(d.naissance)}, ${d.enfants || 0} enfant${d.enfants > 1 ? "s" : ""}`, lu("naissance"));
    add("Emploi", `${R.EMPLOIS[d.emploi]}, ${(R.CLASSES[d.classe] || "").toLowerCase()}${d.echelon ? `, échelon ${d.echelon}` : ""}`, lu("emploi"));
    if (d.embauche) add("Entrée chez Air France", dl(d.embauche), lu("embauche"));
    add("Salaire brut annuel", d.salaireAnnuel ? eur(d.salaireAnnuel) : "", lu("salaireAnnuel")); add("Brut mensuel moyen, 36 mois", d.brut36 ? eur(d.brut36) : "", lu("brut36"));
    if (r.crpn.source) add("Carrière CRPN", `${nj(r.crpn.joursActuels)} jours validés au ${dl(r.crpn.fin)}`, r.crpn.source === "releve" ? "Relevé de carrière" : "Notification de droits");
    if (d.pensionForcee) add("Pension CRPN", eur(d.pensionForcee), lu("pensionForcee")); if (d.primeForcee) add("Indemnité de départ", eur(d.primeForcee), lu("primeForcee")); if (d.baseForcee) add("Retraite de base", eur(d.baseForcee), lu("baseForcee"));
    if (d.cnav && d.cnav.trimestres) add("Trimestres", `${d.cnav.trimestres} enregistrés${d.trimEnfants ? ` + ${d.trimEnfants} enfants` : ""}${d.trimMilitaires ? ` + ${d.trimMilitaires} militaires` : ""}`, lu("cnav.trimestres"));
    add("Salaire annuel moyen", eur(r.sam.sam), r.sam.source === "saisi" ? "Déclaré ou saisi" : "Estimé"); add("CSG sur les pensions", pc(r.prelevements.csg), r.prelevements.source);
    return L;
  }
  const PORTEE = ["Ce document informe l'adhérent pour l'aider à choisir. Il ne recommande aucune date de départ et n'engage ni l'UNAC, ni les organismes cités.",
    "Les montants sont des estimations, calculées avec les documents remis, les déclarations de l'adhérent et les règles connues au jour de l'entretien. Une donnée manquante ou inexacte, ou une règle modifiée, peut changer le résultat.",
    "Les calculs supposent le même emploi, le même temps de travail et le même salaire jusqu'au départ, et des barèmes stables, en euros d'aujourd'hui.",
    "La demande de cessation d'activité est une décision importante : elle se prend après confirmation écrite des droits par chaque organisme."];
  function signatures(c, d) {
    const doc = c.doc, w = (L - 2 * M - 6) / 2, h = 38; c.place(h + 16); c.paragraphe("J'ai relu les données utilisées, j'ai reçu ces explications et le choix de ma date de départ m'appartient.", 10, true);
    [["L'adhérent", nomComplet(d.identite || {})], ["Le délégué", d.menePar || ""]].forEach(([t, n], i) => { const x = M + i * (w + 6); doc.setFillColor(...BLANC); doc.roundedRect(x, c.y, w, h, 3, 3, "F"); c.police(9, true); c.coul(FR); c.T(t, x + 5, c.y + 7); c.police(9); c.coul(ENCRE); c.T(n, x + 5, c.y + 12.5); c.police(8); c.coul(GRIS); c.T("Date et signature", x + 5, c.y + 18.5); }); c.y += h + 7;
  }

  async function generer(d, r, op, opts = {}) {
    const J = await bibliotheque(), doc = new J({ unit: "mm", format: "a4" }); await policesCharte(doc);
    const logo = await image("img/logo-unac-blanc.png"), rdv = d.rdv, id = d.identite || {}, qui = d.menePar || "";
    const dq = (() => { const m = qui.trim().split(/\s+/); return m[0] ? { prenom: m[0], nom: m.slice(1).join(" "), mandat: "Bilan individualisé retraite" } : null; })();
    const c = outils(doc, `Bilan individualisé retraite${nomComplet(id) ? ` · ${nomComplet(id)}` : ""}`, `Entretien du ${dl(rdv)}${opts.exemple ? " · Exemple fictif" : ""}`);
    const fin = r.phases[r.phases.length - 1], premier = r.phases[0];

    c.couverture("bilan", "retraite", `Entretien individuel du ${dl(rdv)}${opts.exemple ? " · Exemple fictif" : ""}`, logo, 68);
    c.cartouches(["adherent", (x, y) => { c.nom(x, y + 14, id, 11); c.police(8.5); c.coul(GRIS); c.T([id.matricule ? `Matricule ${id.matricule}` : "", R.EMPLOIS[d.emploi]].filter(Boolean).join(" · "), x, y + 20); c.T(`Naissance : ${dl(d.naissance)}${d.enfants ? ` · ${d.enfants} enfant${d.enfants > 1 ? "s" : ""}` : ""}`, x, y + 25); }], c.blocDelegue(dq));
    c.paragraphe(`Départ détaillé dans ce document : le ${dl(r.depart)}, à ${F.ageT(r.ageDepart)}.`, 13, true, FR);
    if (op && op.sims && op.sims.length > 1) c.paragraphe("D'autres dates sont comparées page suivante. Le choix de la date vous appartient.", 10);
    c.chiffres([[r.prime.montant ? eur(r.prime.montant) : "-", "indemnité de départ, brut"], [eur(premier.net), "net par mois juste après le départ"], [eur(fin.net), "net par mois à la retraite"], [n2(r.crpn.annuites), "annuités CRPN au départ"]]);
    c.bandeau("dates");
    c.tableau({ head: [["Date", "Mon âge", "Étape", "À retenir"]], body: datesCles(d, r).map(x => [dl(x.date), x.age, c.P(x.titre), c.P(x.detail)]), columnStyles: { 0: { cellWidth: 24, fontStyle: "bold", textColor: FR }, 1: { cellWidth: 28 }, 2: { cellWidth: 52, fontStyle: "bold" } } });
    c.paragraphe("Les montants sont des estimations en euros d'aujourd'hui, établies à partir de vos documents et des règles connues au jour de l'entretien. Seuls les organismes (CRPN, France Travail, Assurance retraite, Air France) fixent vos droits définitifs.", 8.5, false, GRIS);

    if (op && op.sims && op.sims.length > 1) pageSimulations(doc, c, d, r, op, logo);

    // Frise en paysage
    doc.addPage("a4", "landscape"); doc.setFillColor(...FOND); doc.rect(0, 0, 297, 210, "F"); doc.setFillColor(...FR); doc.rect(0, 0, 297, 27, "F");
    titre(doc, "frise", 14, 13.5, 17, BLANC); c.police(10); c.coul(BLANC); c.T(`${nomComplet(id) ? `${nomComplet(id)} · ` : ""}départ le ${dl(r.depart)}, à ${F.ageT(r.ageDepart)}`, 14, 21); doc.addImage(logo, "PNG", 268, 4, 17, 18.7);
    F.pdf(doc, r, R, { x: 14, y: 35, w: 269, h: 154, fond: "#EBEBEB" }, c.P);

    // Montants bruts et nets, une ligne par revenu : les deux tableaux et les conséquences tiennent sur une page
    doc.addPage("a4", "landscape"); doc.setFillColor(...FOND); doc.rect(0, 0, 297, 210, "F");
    const imp = implications(d, r), H = Math.min(7.6, (131 - imp.length * 5) / 2 / (F.lignesDe(r).length + 1)); let yf = 7;
    const bandeL = t => { doc.setFillColor(...FR); doc.rect(0, yf, 297, 8, "F"); c.police(11, true); c.coul(BLANC); c.T(t, 14, yf + 5.6); yf += 11; };
    bandeL("Montants bruts par mois"); yf = F.pdf(doc, r, R, { x: 14, y: yf, w: 269, H }, c.P, "brut") + 5;
    bandeL("Montants nets par mois, avant impôt"); yf = F.pdf(doc, r, R, { x: 14, y: yf, w: 269, H }, c.P, "net") + 6;
    c.police(9.3); imp.forEach(t => { doc.setFillColor(...FR); doc.circle(15.2, yf - 1.1, 0.9, "F"); c.coul(ENCRE); c.T(t, 18.5, yf); yf += 5; });
    const paysages = doc.getNumberOfPages();

    doc.addPage("a4", "portrait"); c.fond(); c.entete(); c.y = 22;
    if (Number(d.pero) || Number(d.peroRente)) c.message(`PERO : ${[Number(d.pero) ? `${eur(d.pero)} de capital` : "", Number(d.peroRente) ? `rente estimée à ${eur(d.peroRente)} par an` : ""].filter(Boolean).join(", ")}`, r.chomage.ouvert ? `Déblocage possible en capital à la fin de vos droits au chômage, vers le ${dl(r.chomage.fin)}. Non compté dans les revenus mensuels.` : "Non compté dans les revenus mensuels.");
    c.bandeau("Ce qui compte dans mon choix", "", 60); c.paragraphe("Le montant ne décide pas de tout. À reprendre au calme, chez soi, avant de choisir.", 9.5, false, GRIS);
    c.tableau({ body: QUESTIONS.map(l => l.map(c.P)), columnStyles: { 0: { cellWidth: 42, fontStyle: "bold", textColor: FR } } });
    c.bandeau("À faire confirmer par écrit avant de décider", "", 60);
    c.tableau({ body: CONFIRMATIONS.map(l => ["", ...l.map(c.P)]), columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 46, fontStyle: "bold" } }, didDrawCell: q => { if (q.section === "body" && q.column.index === 0) { doc.setDrawColor(...FR); doc.setLineWidth(0.5); doc.roundedRect(q.cell.x + 2.6, q.cell.y + q.cell.height / 2 - 1.9, 3.8, 3.8, 0.8, 0.8, "S"); } } });
    c.page(); c.bandeau("calculs", "", 70);
    c.paragraphe(`Net après prélèvements sociaux, avant impôt sur le revenu : ${pc(r.prelevements.crpn)} sur la pension CRPN et la majoration, ${pc(r.prelevements.cnav)} sur la bonification et la retraite de base (CSG à ${pc(r.prelevements.csg)}).`, 8.5, false, GRIS);
    c.paragraphe("Chaque ligne reprend la formule et vos chiffres : vous pouvez refaire le calcul si votre situation change.", 9.5, false, GRIS);
    calculs(d, r).forEach(([t, ls]) => {
      c.place(9 + ls.length * 7);
      c.tableau({ styles: { font: "VPT1", fontSize: 8.3, textColor: ENCRE, cellPadding: { top: 1.55, bottom: 1.55, left: 2.6, right: 2.6 }, valign: "middle", overflow: "linebreak" }, body: [[{ content: c.P(t), colSpan: 3, styles: { fillColor: FR_PALE, textColor: FR, fontStyle: "bold", fontSize: 9.5 } }], ...ls.map(l => l.map(c.P))], columnStyles: { 0: { cellWidth: 54, fontStyle: "bold" }, 1: { textColor: GRIS }, 2: { cellWidth: 32, halign: "right", fontStyle: "bold", textColor: FR } } }, 5);
    });

    c.bandeau("demarches", "", 90);
    c.tableau({ head: [["Au plus tard", "Démarche", "Comment"]], body: demarches(d, r, rdv).map(x => [x.date < rdv ? "Dès maintenant" : dl(x.date), c.P(x.titre), c.P(x.detail)]), columnStyles: { 0: { cellWidth: 28, fontStyle: "bold", textColor: FR }, 1: { cellWidth: 52, fontStyle: "bold" } } });
    const al = R.alertes(d, r);
    if (al.length) { c.bandeau("points", "", 40); al.forEach(a => c.point({ titre: a.titre, statut: "verif" }, a.detail)); c.y += 4; }
    if ((d.notes || "").trim()) { c.bandeau("notes", "", 36); d.notes.trim().split(/\n+/).forEach(t => c.paragraphe(t, 10)); }
    c.questions("CRPN : crpn.fr · Assurance retraite : lassuranceretraite.fr · France Travail : francetravail.fr · Relevé tous régimes : info-retraite.fr");
    c.page(); c.bandeau("Les données utilisées"); if (!d.relu) c.message("Données à relire avec l'adhérent", "La relecture n'a pas été confirmée : une erreur de lecture ou de saisie changerait les montants.", true);
    c.tableau({ head: [["Donnée", "Valeur retenue", "Origine"]], body: donnees(d, r).map(l => l.map(c.P)), columnStyles: { 0: { cellWidth: 48, fontStyle: "bold" }, 2: { cellWidth: 48, textColor: GRIS } } });
    c.bandeau("La portée de ce document", "", 100); PORTEE.forEach(t => c.paragraphe(t, 9.3)); c.y += 2; signatures(c, d);
    // Pieds de page (la frise est en paysage)
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); const W = doc.internal.pageSize.getWidth(), Ht = doc.internal.pageSize.getHeight(), x = i > 1 && i <= paysages ? 14 : M; c.police(7.5); c.coul(GRIS); c.T(`Entretien du ${dl(rdv)}${opts.exemple ? " · Exemple fictif" : ""} · Estimation non contractuelle`, x, Ht - 7); c.T(`${i} / ${n}`, W - x, Ht - 7, { align: "right" }); }
    doc.setProperties({ title: "Bilan individualisé retraite", author: "UNAC Section Air France" });
    return { doc, nom: nomFichier(["UNAC", "Bilan-retraite", id.nom, id.prenom, rdv]) };
  }
  root.Rapport = { generer, lignesSimulations, regleChoix, implications, datesCles, demarches, calculs, e2, n2, pc, dl };
})(window);
