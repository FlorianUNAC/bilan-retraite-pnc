/* Bilan retraite PNC · reconnaissance et lecture des documents de l'entretien, sur l'appareil (pdf.js, Tesseract pour les captures).
 * Relevé de carrière et notification de droits CRPN, relevé de carrière Info Retraite, attestation employeur, bulletins de paie Air France.
 * Le numéro de sécurité sociale n'est ni lu ni conservé. */
(function (root) {
  "use strict";
  const AF = typeof module !== "undefined" && module.exports ? require("./import-af.js") : root.ImportAF;
  const plat = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/[\u00a0\u202f\u2009]/g, " ").replace(/\s+/g, " ").toUpperCase().trim();
  const nb = s => { const t = String(s).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return t && !isNaN(t) ? Number(t) : null; };
  const iso = s => { const m = String(s).match(/(\d\d)[/.](\d\d)[/.](\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
  const MOIS = ["JANVIER", "FEVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOUT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DECEMBRE"];
  const dateTexte = t => { const m = t.match(new RegExp(`(\\d{1,2})(?:ER)? (${MOIS.join("|")}) (\\d{4})`)); return m ? `${m[3]}-${String(MOIS.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : iso(t); };
  const lignesDe = pages => pages.flatMap(it => AF.enLignes(AF.cellules(it), 3).map(l => plat(l.texte)));
  const NOMBRE = "\\d{1,3}(?: \\d{3})*(?:,\\d+)?|\\d+(?:,\\d+)?";

  function naissance(L) {
    const t = L.join("\n"), m = t.match(/DATE DE NAISSANCE\s*:?\s*(\d\d[/.]\d\d[/.]\d{4}|\d{1,2}(?:ER)? [A-Z]+ \d{4})/) || t.match(/\bNEE?(?:\(E\))? LE\s*:?\s*(\d\d[/.]\d\d[/.]\d{4}|\d{1,2}(?:ER)? [A-Z]+ \d{4})/);
    return m ? dateTexte(m[1]) : null;
  }
  const dateDoc = L => { const l = L.find(x => /^.*PARIS, LE /.test(x)); return l ? dateTexte(l) : null; };

  /* ---------- Relevé de carrière CRPN ---------- */
  function lireReleveCRPN(L) {
    const lignes = [], refusees = [];
    for (const t of L) {
      const m = t.match(/(\d\d\/\d\d\/\d{4})\s*(?:AU )?(\d\d\/\d\d\/\d{4})\s*(.+?)\s+(T[A-Z0])\s+(\d{1,3})(?!\d)(.*)$/);
      if (!m) { if (/^\d\d\/\d\d\/\d{4} \d\d\/\d\d\/\d{4}/.test(t)) refusees.push(t); continue; }
      const l = { du: iso(m[1]), au: iso(m[2]), nature: m[3].trim(), type: m[4] === "T0" ? "TO" : m[4], jours: Number(m[5]) }, reste = m[6].trim();
      if (l.type === "TR") l.type = "TO"; // temps racheté : compté avec le temps cotisé
      if (l.type !== "TO" && l.type !== "TE") l.type = "TG";
      const d = reste.match(/^(.*?)(FRF|EUR|FF)\s+([\d,. ]+)$/);
      if (d) {
        l.devise = d[2] === "EUR" ? "EUR" : "FRF";
        const v = d[3].trim().split(" ").map(nb); l.indice = v[0]; l.quotidien = v[1] ?? null;
        // Le salaire figure deux fois (non plafonné, plafonné) : on retient la lecture cohérente avec le salaire indicé
        const jetons = d[1].replace(/[-–—]+/g, " ").trim().split(/\s+/).filter(x => /^\d+$/.test(x)), attendu = l.quotidien && l.indice ? l.quotidien * l.indice * l.jours * (l.devise === "FRF" ? 6.55957 : 1) : null;
        const cand = []; for (let i = 1; i <= Math.min(3, jetons.length); i++) cand.push(Number(jetons.slice(0, i).join("")));
        if (cand.length) l.salaire = attendu ? cand.reduce((a, b) => (Math.abs(b - attendu) < Math.abs(a - attendu) ? b : a)) : Number(jetons.slice(0, Math.max(1, Math.ceil(jetons.length / 2))).join(""));
        if (attendu && l.salaire && Math.abs(l.salaire - attendu) > attendu * 0.02) l.doute = true;
      } else if (l.type === "TO") l.doute = true;
      if (l.jours > 366) l.doute = true;
      lignes.push(l);
    }
    return { type: "crpn-releve", lignes, refusees, naissance: naissance(L), date: dateDoc(L) };
  }

  /* ---------- Notification de droits CRPN ---------- */
  function lireNotificationCRPN(L) {
    const r = { type: "crpn-notification", naissance: naissance(L), date: dateDoc(L) }, T = L.join("\n");
    r.liquideTA = /LIQUIDES EN TA/.test(T);
    // Dernière valeur de la ligne : en temps alterné, la colonne de droite porte la part restant à liquider
    const val = (re, unite) => { for (const l of L) { const m = l.match(re); if (!m) continue; const v = [...l.slice(m.index + m[0].length).matchAll(new RegExp(`(${NOMBRE})\\s*${unite}`, "g"))].map(x => nb(x[1])); if (v.length) return v; } return []; };
    const der = v => (v.length ? v[v.length - 1] : undefined);
    r.onereux = val(/TEMPS ONEREUX/, "JOUR")[0]; r.gratuitCalcul = val(/TEMPS GRATUIT POUR LE CALCUL/, "JOUR")[0]; r.gratuit = val(/TEMPS GRATUIT POUR LES CONDITIONS/, "JOUR")[0]; r.europeen = val(/TEMPS EUROPEEN/, "JOUR")[0];
    const eur = "(?:€|EUR|E\\b|C\\b)?(?= |$)";
    for (const l of L) {
      let m;
      if ((m = l.match(/SALAIRE QUOTIDIEN MOYEN MAJORE\D*?(\d,\d{4,})(?:.*?(\d,\d{4,}))?/))) r.sqmMajore = nb(m[2] || m[1]);
      else if ((m = l.match(/SALAIRE QUOTIDIEN MOYEN\D*?(\d,\d{4,})(?:.*?(\d,\d{4,}))?/))) r.sqm = nb(m[2] || m[1]);
      if ((m = l.match(/INDICE AU [\dA-Z /]*?\d{4} (\d\d,\d+)/))) r.indice = nb(m[1]);
      if ((m = l.match(/VALEUR (\d{4})/)) && !r.valeur) r.valeur = Number(m[1]);
    }
    const montant = re => der(val(re, eur).filter(x => x >= 20));
    r.pension = montant(/PENSION MENSUELLE/); r.majoration = montant(/MAJORATION(?! TEMPORAIRE)/); r.bonification = montant(/BONIFICATION(?: \(3 ENFANTS ET PLUS\))?/);
    if (r.valeur) r.arreteAu = `${r.valeur - 1}-12-31`;
    return r;
  }

  /* ---------- Simulation CRPN ---------- */
  function lireSimulationCRPN(L) {
    const T = L.join("\n"), r = { type: "crpn-simulation", naissance: naissance(L), date: dateDoc(L) }; let m;
    if ((m = T.match(/LIQUIDATION DEFINITIVE\s*:?\s*(\d\d[./]\d\d[./]\d{4})/))) r.liquidation = iso(m[1]);
    if ((m = T.match(/FIN DU CONTRAT DE TRAVAIL[A-Z ]*:?\s*(\d\d[./]\d\d[./]\d{4})/))) r.finContrat = iso(m[1]);
    if ((m = T.match(/SALAIRE ANNUEL DE REFERENCE[A-Z ]*:?\s*(\d[\d ]*)/))) r.salaire = nb(m[1]);
    r.tempsAlterne = /TEMPS ALTERNE/.test(T);
    // Montant repris seulement s'il est unique et libellé « total »
    if ((m = T.match(new RegExp(`(?:PENSION MENSUELLE TOTALE|TOTAL (?:DE LA )?PENSION(?: MENSUELLE)?)[^\\d\\n]*(${NOMBRE})\\s*€`)))) r.pension = nb(m[1]);
    return r;
  }

  /* ---------- Relevé de carrière Info Retraite / Assurance retraite ---------- */
  function lireInfoRetraite(L) {
    const T = L.join("\n").replace(/\n/g, " "), r = { type: "info-retraite", naissance: naissance(L), parAn: {}, agirc: 0, ircantec: 0, salaires: [] }; let m;
    if ((m = T.match(/(\d{3})\s*TRIMESTRES?(?: SONT)? REQUIS/)) || (m = T.match(/TRIMESTRES? REQUIS\D{0,40}(\d{3})/))) r.requis = Number(m[1]);
    if ((m = T.match(/AU (\d\d\/\d\d\/\d{4}),? VOUS EN AVEZ ENREGISTRE\s*(\d{1,3})/))) { r.arreteAu = iso(m[1]); r.trimestres = Number(m[2]); }
    if (!r.trimestres && (m = T.match(/(\d{1,3}) TRIMESTRES? (?:ENREGISTRE|VALIDE|ACQUIS|RETENU)/))) r.trimestres = Number(m[1]);
    if (!r.arreteAu && (m = T.match(/(?:INFORMATIONS AU|ARRETEE?S? AU|SITUATION AU) (\d\d\/\d\d\/\d{4})/))) r.arreteAu = iso(m[1]);
    let an = null;
    for (const l of L) {
      if ((m = l.match(/^((?:19|20)\d\d) ([\dO]) ?TRIM/))) { an = m[1]; r.parAn[an] = Number(m[2]) || 0; }
      for (const x of l.matchAll(/(AGIRC-?ARRCO|IRCANTEC)\s*([\d ]+(?:,\d+)?) ?PTS/g)) r[x[1] === "IRCANTEC" ? "ircantec" : "agirc"] += nb(x[2]) || 0;
      if ((m = l.match(/^((?:19|20)\d\d)\b.*?(\d{1,3}(?: \d{3})+(?:,\d\d)?|\d{4,6}(?:,\d\d)?) ?€/))) r.salaires.push({ an: Number(m[1]), montant: nb(m[2]) });
    }
    const somme = Object.values(r.parAn).reduce((s, x) => s + x, 0); r.totalDetail = somme;
    r.complet = /TRIMESTRES SONT REQUIS|SYNTHESE/.test(T) && r.trimestres > 0;
    return r;
  }

  /* ---------- Attestation employeur (France Travail) ---------- */
  function lireAttestation(L) {
    const mois = {};
    // Début de période (1er du mois) et dernier montant de la rangée ; tolère les barres et dates abîmées d'une image
    for (const l of L) {
      const m = l.match(/^.{0,5}?\b01\/?(0[1-9]|1[0-2])\/((?:19|20)\d\d)\b(.*)$/); if (!m) continue;
      const v = [...m[3].matchAll(/(\d[\d ]{0,7}[.,]\d\d)(?!\d)\s*(HE)?/g)].filter(x => !x[2]).pop(); if (v) mois[`${m[2]}-${m[1]}`] = Number(v[1].replace(/ /g, "").replace(",", "."));
    }
    return { type: "attestation-employeur", mois };
  }

  function genre(L) {
    const T = L.join("\n");
    if (/BULLETIN DE PAIE/.test(T)) return "bulletin";
    const crpn = /CAISSE DE RETRAITE DU PERSONNEL|CRPN/.test(T);
    if (/CUMUL DE VOS (TEMPS|DROITS)|NOTIFICATION DE DROITS/.test(T) && crpn) return "crpn-notification";
    if (/SIMULATION DE (PENSION|DEPART|LA DATE)|VOTRE CARRIERE PROJETEE/.test(T) && crpn) return "crpn-simulation";
    if (/INFO RETRAITE|DUREE PAR REGIME|TRIMESTRES SONT REQUIS|ASSURANCE RETRAITE.*TRIM|L'ASSURANCE RETRAITE/.test(T) && !/RELEVE DE CARRIERE\n?.*CAISSE DE RETRAITE DU PERSONNEL/.test(T)) return "info-retraite";
    if (crpn && (/RELEVE DE CARRIERE/.test(T) || /\bT[OG] \d{1,3}\b/.test(T))) return "crpn-releve";
    if (L.filter(l => /^\d\d\/\d\d\/\d{4} \d\d\/\d\d\/\d{4}.* T[OG] \d{1,3}\b/.test(l)).length > 2) return "crpn-releve";
    if (/SALAIRES DES (25|37) DERNIERS MOIS|ASSURANCE CHOMAGE|HEURE\(S\)/.test(T)) return "attestation-employeur";
    return "autre";
  }
  /* Pages d'un PDF, éventuellement composé de plusieurs documents à la suite */
  function lirePages(pages) {
    const groupes = [];
    for (const p of pages) {
      const L = lignesDe([p]), g = genre(L), der = groupes[groupes.length - 1], cle = g === "bulletin" ? AF.clePage(p).cle : "";
      if (der && (g === "autre" || (g === der.g && cle === der.cle) || (g === "info-retraite" && der.g === g))) { der.pages.push(p); der.L.push(...L); } else groupes.push({ g, cle, pages: [p], L });
    }
    return groupes.map(({ g, pages: ps, L }) => {
      if (g === "bulletin") { const r = AF.lireBulletinAF(ps); r.type = "bulletin"; return r; }
      if (g === "crpn-releve") return lireReleveCRPN(L);
      if (g === "crpn-notification") return lireNotificationCRPN(L);
      if (g === "crpn-simulation") return lireSimulationCRPN(L);
      if (g === "info-retraite") return lireInfoRetraite(L);
      if (g === "attestation-employeur") return lireAttestation(L);
      return { type: "inconnu" };
    });
  }

  async function lireFichier(fichier, progres) {
    if (/\.xls[xm]$/i.test(fichier.name)) return [root.Classeurs.lire(await root.Classeurs.ouvrir(await fichier.arrayBuffer()))];
    const estPDF = /pdf$/i.test(fichier.type) || /\.pdf$/i.test(fichier.name);
    if (/heic|heif/i.test(fichier.type) || /\.hei[cf]$/i.test(fichier.name)) throw new Error("format HEIC non lisible : refaites la capture en PNG ou JPEG");
    if (estPDF) {
      const pages = await AF.pagesPDF(fichier);
      if (pages.reduce((s, p) => s + p.length, 0) >= 5) return lirePages(pages);
      const lib = root.pdfjsLib, doc = await lib.getDocument({ data: await fichier.arrayBuffer(), isEvalSupported: false }).promise, out = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n), vue = page.getViewport({ scale: 2.6 }), cv = document.createElement("canvas"); cv.width = vue.width; cv.height = vue.height;
        await page.render({ canvasContext: cv.getContext("2d"), viewport: vue }).promise;
        out.push(await versPage(cv, progres));
      }
      return marquer(lirePages(out));
    }
    const im = await root.ImportImage.preparer(fichier);
    return marquer(lirePages([await versPage(im.canvas, progres)]));
  }
  const marquer = docs => { docs.forEach(d => { d.capture = true; }); return docs; };
  // Lignes reconnues : une ligne de texte par rangée de mots
  async function versPage(canvas, progres) {
    const l = await root.ImportImage.reconnaitre(canvas, progres);
    return l.map(x => ({ str: x.words.map(w => w.text).join(" "), transform: [1, 0, 0, 1, x.bbox.x0, -(x.bbox.y0 + x.bbox.y1) / 2], width: x.bbox.x1 - x.bbox.x0 }));
  }

  const NOMS = { "crpn-releve": "Relevé de carrière CRPN", "crpn-notification": "Notification de droits CRPN", "crpn-simulation": "Simulation CRPN", "info-retraite": "Relevé de carrière Info Retraite", "attestation-employeur": "Attestation employeur (salaires)", bulletin: "Bulletin de paie", "calc-pensions": "Calculateur de pension nette", "calc-are": "Calculateur ARE", "calc-tauxplein": "Calcul du taux plein CRPN", "calc-cnav": "Recalcul de la pension CNAV", "calc-indemnite": "Estimation de l'indemnité de départ", inconnu: "Document non reconnu" };
  const API = { NOMS, plat, genre, lignesDe, lirePages, lireFichier, lireReleveCRPN, lireNotificationCRPN, lireSimulationCRPN, lireInfoRetraite, lireAttestation };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Lecture = API;
})(typeof window !== "undefined" ? window : globalThis);
