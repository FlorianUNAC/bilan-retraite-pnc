/* Bilan retraite PNC · écran d'entretien */
(function () {
  "use strict";
  const R = window.RET, F = window.Frise, Rap = window.Rapport, Lec = window.Lecture, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = F.eur, dl = Rap.dl, auj = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
  const nombre = v => { const t = String(v ?? "").replace(/[\s\u00a0\u202f€]/g, "").replace(",", "."); return t === "" || isNaN(t) ? "" : Number(t); };
  const vide = () => ({ rdv: auj, menePar: lire("menePar") || "", identite: {}, naissance: "", enfants: 0, trimEnfants: 0, trimMilitaires: 0, emploi: "HST", classe: "HC", echelon: "", embauche: "", anciennete56: "", quotite: 100, salaireAnnuel: "", brut36: "", dfs: "oui", chomage: true, joursCP: "", differe: "", valeurMois: "", valeurMoisReel: "", primeForcee: "", csg: "auto", rfr: "", parts: 1, pensionForcee: "", baseForcee: "", sam: "", agirc: "", ircantec: "", pero: "", peroRente: "", carriereLongue: false, choixBase: "auto", depart: "", departAuto: true, simu: [], critere: "droits", relu: false, cadre: false, conservation: lire("conservation") || "", contactDonnees: lire("contactDonnees") || "", horizon: 85, notes: "", crpn: {}, cnav: {}, docs: [], lus: {}, bulletins: {}, exemple: false });
  function lire(k) { try { return localStorage.getItem("bilan-retraite-" + k); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem("bilan-retraite-" + k, v); } catch (e) { /* stockage indisponible */ } }
  let d = vide();
  // Reprise après un rechargement accidentel : conservée seulement dans l'onglet
  const garder = () => { try { sessionStorage.setItem("bilan-retraite", JSON.stringify(d)); } catch (e) { /* onglet privé */ } };
  try { const s = sessionStorage.getItem("bilan-retraite"); if (s) d = Object.assign(vide(), { departAuto: false }, JSON.parse(s)); } catch (e) { /* rien à reprendre */ }

  /* ---------- Étapes ---------- */
  const ETAPES = [["accueil", "Accueil"], ["cadre", "Cadre"], ["documents", "Documents"], ["situation", "Situation"], ["depart", "Dates"], ["compte-rendu", "Compte rendu"]];
  let ici = "accueil", sujet = 0, demo = null;
  const rang = n => ETAPES.findIndex(e => e[0] === n);
  function aller(n, focus = true) {
    if (rang(n) < 0) n = "accueil"; ici = n; $$(".ecran").forEach(e => e.classList.toggle("on", e.id === `e-${n}`)); document.body.classList.toggle("sur-accueil", n === "accueil");
    if (location.hash !== `#${n}`) history.pushState(null, "", n === "accueil" ? location.pathname + location.search : `#${n}`);
    if (n === "accueil") accueil(); if (n === "documents" || n === "cadre") docs(); if (n === "situation") formulaire(); if (n === "depart") resultat(); if (n === "compte-rendu") { $("#notes").value = d.notes; apercu(); }
    entete(); window.scrollTo({ top: 0 }); if (focus) { const t = $(`#t-${n}`); if (t) t.focus({ preventScroll: true }); }
  }
  function entete() {
    const k = rang(ici), fait = [0, d.cadre, d.docs.length > 0 || d.exemple, !manque() && !BLOCS.some((b, i) => aCompleter(i)), k > 4, k > 4 && d.relu && d.cadre];
    $("#route").style.setProperty("--avance", Math.max(0, k - 1) / 4);
    $("#route").innerHTML = ETAPES.slice(1).map(([c, t], i) => `<li class="${c === ici ? "on" : ""}${fait[i + 1] ? " fait" : ""}"><button type="button" data-aller="${c}"${c === ici ? ' aria-current="step"' : ""}><i></i><span>${t}</span></button></li>`).join("");
    $("#bandeau-exemple").hidden = !d.exemple; $("#suite").hidden = ici === "accueil";
    const av = $("#precedent"), ap = $("#suivant"), dansSujets = ici === "situation";
    av.textContent = dansSujets && sujet > 0 ? BLOCS[sujet - 1][0] : k > 0 ? ETAPES[k - 1][1] : ""; ap.hidden = ici === "compte-rendu";
    ap.textContent = dansSujets && sujet < BLOCS.length - 1 ? `Suivant : ${BLOCS[sujet + 1][0].toLowerCase().replace(/^crpn/, "CRPN").replace(/^air france/, "Air France")}` : { cadre: "Passer aux documents", documents: "Vérifier la situation", situation: "Comparer les dates", depart: "Préparer le compte rendu" }[ici] || "";
  }
  const auSujet = i => { sujet = i; montrerSujet(); entete(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  $("#suivant").addEventListener("click", () => (ici === "situation" && sujet < BLOCS.length - 1 ? auSujet(sujet + 1) : aller(ETAPES[rang(ici) + 1][0])));
  $("#precedent").addEventListener("click", () => (ici === "situation" && sujet > 0 ? auSujet(sujet - 1) : aller(ETAPES[rang(ici) - 1][0])));
  document.addEventListener("click", e => { const b = e.target.closest("[data-aller]"); if (b) { if (b.dataset.sujet) sujet = Number(b.dataset.sujet); aller(b.dataset.aller); } });
  window.addEventListener("popstate", () => { const n = location.hash.slice(1) || "accueil"; if (n !== ici) aller(n); });

  /* ---------- Accueil ---------- */
  function accueil() {
    const b = $("#reprendre"), nom = [d.identite.prenom, d.identite.nom].filter(Boolean).join(" "), encours = !d.exemple && (d.naissance || d.docs.length);
    b.hidden = !encours; b.textContent = `Reprendre${nom ? ` avec ${nom}` : " l'entretien"}`;
    if (!demo) { const x = Object.assign(exemple(), { rdv: auj }), op = R.optimiser(x, { horizon: 85, critere: "droits", debut: auj }); if (op.sims) { demo = window.Piste.creer($("#demo"), { d: x, op, depart: op.points[0].depart, titre: "Exemple fictif. Montants bruts. Déplacez l'avion." }); setTimeout(() => demo.decoller(op.propose), 350); } }
  }
  $("#reprendre").addEventListener("click", () => aller(!manque() ? "depart" : d.docs.length ? "situation" : "documents"));

  /* ---------- Documents ---------- */
  const ATTENDUS = [["crpn-releve", "Relevé de carrière CRPN", "crpn.fr, espace personnel : jours, salaires et indices"], ["crpn-notification", "Notification de droits CRPN", "crpn.fr : contrôle du calcul et temps gratuit"], ["info-retraite", "Relevé de carrière tous régimes", "info-retraite.fr : trimestres et points"], ["bulletin", "Bulletins de paie", "MyPeopleDoc : dernier bulletin et, si possible, les 36 derniers mois"], ["attestation-employeur", "Attestation employeur", "Facultative : salaires servant au chômage"], ["calc", "Calculateurs Excel", "Facultatifs : pension nette, ARE, taux plein, CNAV, indemnité. Les cases remplies sont reprises."]];
  function docs() {
    const recus = new Set(d.docs.map(x => (/^calc-/.test(x.type) ? "calc" : x.type)));
    $("#attendus").innerHTML = ATTENDUS.map(([k, t, x], i) => `<li class="${recus.has(k) ? "recu" : ""}${i > 3 ? " option" : ""}"><b>${t}</b><span>${recus.has(k) ? "Reçu" : x}</span></li>`).join("");
    $("#docs").innerHTML = d.docs.map((x, i) => `<div class="docl ${x.ok ? "" : "non"}"><span class="etat">${x.ok ? "✓" : "!"}</span><div><b>${esc(Lec.NOMS[x.type] || x.type)}</b><span>${esc(x.resume)}</span></div><button class="btn fin av" data-retirer="${i}">Retirer</button></div>`).join("");
    $("#cadre-signe").checked = !!d.cadre; $("#menePar").value = d.menePar; $("#conservation").value = d.conservation || ""; $("#contactDonnees").value = d.contactDonnees || "";
  }
  $("#docs").addEventListener("click", e => {
    const b = e.target.closest("[data-retirer]"); if (!b) return; const x = d.docs.splice(Number(b.dataset.retirer), 1)[0], c = d.crpn;
    if (x.type === "crpn-releve") { delete c.lignes; } else if (x.type === "crpn-notification") d.crpn = c.lignes ? { lignes: c.lignes } : {}; else if (x.type === "info-retraite") d.cnav = {}; else if (x.type === "bulletin") { delete d.bulletins[x.cle]; salaires(); } else if (x.type === "attestation-employeur") { delete d.attestation; salaires(); } else if (x.type === "crpn-simulation" && d.lus.pensionForcee) { d.pensionForcee = ""; delete d.lus.pensionForcee; }
    garder(); docs(); entete();
  });
  const poser = (k, v) => { if (v === undefined || v === null || v === "") return; d[k] = v; d.lus[k] = true; };
  const cap = s => String(s || "").toLowerCase().replace(/(^|[\s'-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());

  function salaires() {
    const ms = {}; Object.values(d.bulletins).forEach(b => { if (b.ym && b.brutSS) ms[b.ym] = (ms[b.ym] || 0) + b.brutSS; });
    const src = d.attestation || ms, cles = Object.keys(src).sort().slice(-36);
    if (cles.length) { poser("brut36", Math.round(cles.reduce((s, k) => s + src[k], 0) / cles.length * 100) / 100); d.nbMoisSalaires = cles.length; } else if (d.lus.brut36) { d.brut36 = ""; delete d.lus.brut36; d.nbMoisSalaires = 0; }
  }
  // Cumul brut Sécurité sociale d'une année ; « siAbsent » ne remplace pas une valeur connue
  function cumul(an, montant, siAbsent) {
    const L = d.cnav.salaires = d.cnav.salaires || [], k = L.findIndex(s => Number(s.an) === Number(an));
    if (k >= 0) { if (siAbsent) return; if (montant === "") L.splice(k, 1); else L[k].montant = montant; } else if (montant !== "") L.push({ an: Number(an), montant });
  }
  function classeur(x, o) {
    if (x.type === "calc-pensions") { poser("pensionForcee", x.crpn); poser("baseForcee", x.cnav); if (x.csg !== undefined) poser("csg", String(x.csg)); o.resume = `CRPN ${eur(x.crpn || 0)}, CNAV ${eur(x.cnav || 0)} brut, CSG ${Rap.pc(x.csg || 0)}. Valable pour la date de départ étudiée.`; }
    else if (x.type === "calc-are") { if (x.brut36) { poser("brut36", Math.round(x.brut36 * 100) / 100); d.nbMoisSalaires = 0; } o.ok = !!x.brut36; o.resume = x.brut36 ? `Salaires des 3 années : ${x.annees.map(eur).join(", ")}` : "Les 3 années de salaire ne sont pas remplies."; }
    else if (x.type === "calc-tauxplein") { poser("naissance", x.naissance); if (x.nom && !d.identite.nom) d.identite = { ...d.identite, nom: String(x.nom).toUpperCase(), prenom: cap(x.prenom) }; Object.assign(d.crpn, { onereux: x.onereux, gratuit: x.gratuit, europeen: x.europeen, arreteAu: x.arreteAu || d.crpn.arreteAu }); o.resume = `${x.onereux} jours cotisés, ${x.gratuit} gratuits${x.arreteAu ? ` au ${dl(x.arreteAu)}` : ""}`; }
    else if (x.type === "calc-cnav") { x.salaires.forEach(s => cumul(s.an, s.montant)); o.ok = x.salaires.length > 0; o.resume = `${x.salaires.length} cumuls annuels repris`; }
    else { poser("naissance", x.naissance); poser("embauche", x.embauche); poser("valeurMois", x.valeurMois); poser("valeurMoisReel", x.valeurMoisReel); o.ok = !!(x.valeurMois || x.valeurMoisReel); o.resume = o.ok ? `Montant du mois ${x.valeurMois ? eur(x.valeurMois) : "non rempli"} · salaire moyen ${x.valeurMoisReel ? eur(x.valeurMoisReel) : "non rempli"}` : "Classeur reconnu, mais vide."; }
    return o;
  }
  function integrer(x) {
    const o = { type: x.type, ok: true, resume: "" };
    if (x.naissance) poser("naissance", x.naissance);
    if (/^calc-/.test(x.type)) return classeur(x, o);
    if (x.type === "crpn-releve") {
      if (!x.lignes.length) return { ...o, ok: false, resume: "Aucune ligne lue : déposez le PDF d'origine téléchargé sur crpn.fr." };
      const cle = l => `${l.du}|${l.au}|${l.type}|${l.jours}`, dedans = new Set((d.crpn.lignes || []).map(cle));
      d.crpn.lignes = [...(d.crpn.lignes || []), ...x.lignes.filter(l => !dedans.has(cle(l)))].sort((a, b) => (a.au < b.au ? -1 : 1));
      const to = d.crpn.lignes.filter(l => l.type === "TO"), der = to[to.length - 1], dt = x.lignes.filter(l => l.doute).length + x.refusees.length;
      if (der && der.salaire) { const an = d.crpn.lignes.filter(l => l.au.slice(0, 4) === der.au.slice(0, 4)), t = an.reduce((s, l) => s + l.jours, 0), tg = an.filter(l => l.type !== "TO").reduce((s, l) => s + l.jours, 0); if (!d.salaireAnnuel || d.lus.salaireAnnuel) poser("salaireAnnuel", Math.round(der.salaire * 360 / Math.max(1, t) * R.BAREMES.crpn.ivsc / (der.indice || R.BAREMES.crpn.ivsc))); if (tg > 20 && t > 300) poser("quotite", Math.round((t - tg) / t * 100)); }
      o.resume = `${x.lignes.length} lignes, de ${x.lignes[0].du.slice(0, 4)} à ${x.lignes[x.lignes.length - 1].au.slice(0, 4)}${dt ? ` · ${dt} à relire` : ""}`; o.ok = !dt;
    } else if (x.type === "crpn-notification") {
      if (!x.onereux) return { ...o, ok: false, resume: "Temps cotisé non lu : vérifiez le document." };
      const l = d.crpn.lignes; d.crpn = { ...x, lignes: l }; delete d.crpn.type; o.resume = `${x.onereux} jours cotisés, ${x.gratuit || 0} gratuits · pension théorique ${x.pension ? Rap.e2(x.pension) : "non lue"}${x.liquideTA ? " · droits déjà ouverts en temps alterné" : ""}`;
    } else if (x.type === "crpn-simulation") {
      if (x.pension) poser("pensionForcee", x.pension); if (x.liquidation && x.pension) { d.depart = R.plusJours(x.liquidation, -1); d.departAuto = false; }
      o.ok = !!x.pension; o.resume = x.pension ? `Pension simulée : ${Rap.e2(x.pension)}` : "Reconnue. Reportez la pension mensuelle à l'étape Situation, dans « Pension CRPN selon simulation ».";
    } else if (x.type === "info-retraite") {
      if (!x.trimestres && Object.keys(x.parAn).length) { // page de détail seule : les points complètent la synthèse
        d.cnav.agirc = (d.cnav.agirc || 0) + x.agirc; d.cnav.ircantec = (d.cnav.ircantec || 0) + x.ircantec; o.cle = `detail-${Object.keys(x.parAn)[0]}`; o.resume = `Détail de ${Object.keys(x.parAn)[0]} à ${Object.keys(x.parAn).pop()}${x.agirc || x.ircantec ? " · points relevés" : ""}`; return o;
      }
      if (!x.trimestres) return { ...o, ok: false, resume: "Trimestres non lus : saisissez-les à l'étape Situation." };
      d.cnav = { ...d.cnav, requis: x.requis, trimestres: x.trimestres, arreteAu: x.arreteAu, agirc: x.agirc || d.cnav.agirc || 0, ircantec: x.ircantec || d.cnav.ircantec || 0, salaires: d.cnav.salaires || [] }; x.salaires.forEach(s => cumul(s.an, s.montant, true)); d.lus.trimestres = true;
      o.resume = `${x.trimestres} trimestres${x.arreteAu ? ` au ${dl(x.arreteAu)}` : ""}${x.agirc ? ` · ${Rap.n2(x.agirc)} points Agirc-Arrco` : ""}${x.ircantec ? ` · ${x.ircantec} points Ircantec` : ""}`;
    } else if (x.type === "attestation-employeur") {
      const n = Object.keys(x.mois).length; if (!n) return { ...o, ok: false, resume: "Reconnue, mais sans tableau des salaires." }; d.attestation = { ...(d.attestation || {}), ...x.mois }; salaires(); o.resume = `${n} mois de salaire`;
    } else if (x.type === "bulletin") {
      const m = x.meta || {}, t = x.totaux || {}, cle = `${m.ymPaie || ""}${m.complementaire ? "C" : ""}`; o.cle = cle;
      if (/-12$/.test(m.ymPaie || "") && t.brutSSAnnuel) cumul(m.ymPaie.slice(0, 4), t.brutSSAnnuel);
      d.bulletins[cle] = { ym: m.ymPaie, brutSS: t.brutSS };
      if (m.nom && !d.identite.nom) { d.identite = { nom: m.nom.toUpperCase(), prenom: cap(m.prenom), matricule: m.matricule || "" }; }
      const plusRecent = Object.keys(d.bulletins).sort().pop() === cle;
      if (plusRecent) {
        const e = Lec.plat(m.emploi), nv = Lec.plat(m.niveau); if (/CHEF DE CABINE PRINC|\bCCP\b/.test(e)) poser("emploi", "CCP"); else if (/CHEF DE CABINE|\bCC\b/.test(e)) poser("emploi", "CC"); else if (/HOTESSE|STEWARD|\bHST\b|\bSTW\b/.test(e)) poser("emploi", "HST");
        const cl = /HORS|^H/.test(nv) ? "HC" : /^(?:C(?:L|LASSE)? ?)?([1-4])/.test(nv) ? "C" + nv.match(/([1-4])/)[1] : ""; if (cl) poser("classe", cl); const ech = parseInt(m.echelon, 10); if (ech) poser("echelon", ech); if (m.tauxActivite && m.tauxActivite < 100) poser("quotite", m.tauxActivite); if (m.dfs) poser("dfs", m.dfs === "refusee" ? "non" : "oui");
      }
      salaires(); o.ok = !!m.ymPaie; o.resume = `${m.ymPaie ? m.ymPaie.split("-").reverse().join("/") : "période non lue"}${t.brutSS ? ` · brut Sécurité sociale ${Rap.e2(t.brutSS)}` : ""}`;
    } else return { ...o, ok: false, resume: "Non reconnu. Documents attendus : ceux de la liste ci-dessus." };
    if (x.capture) o.resume += " · lu sur une image, à relire";
    return o;
  }
  async function deposer(liste) {
    if (!liste.length) return; if (d.exemple) d = vide(); d.relu = false; const msg = $("#msg"), erreurs = [];
    for (let i = 0; i < liste.length; i++) {
      const f = liste[i], pre = `Lecture ${i + 1} sur ${liste.length} : ${f.name}`; msg.textContent = pre;
      try { for (const x of await Lec.lireFichier(f, p => { msg.textContent = `${pre} (reconnaissance du texte ${Math.round(p * 100)} %)`; })) { const o = integrer(x), k = d.docs.findIndex(y => y.type === o.type && o.type !== "inconnu" && y.cle === o.cle && o.type !== "crpn-releve" && o.type !== "attestation-employeur"); if (k >= 0) d.docs[k] = o; else d.docs.push(o); } }
      catch (e) { erreurs.push(`${f.name} : ${e && e.name === "PasswordException" ? "PDF protégé par un mot de passe" : e.message || "lecture impossible"}`); }
      docs();
    }
    departDefaut(); garder(); docs(); entete();
    msg.textContent = erreurs.length ? erreurs.join(" · ") : "Lecture terminée. Vérifiez maintenant sa situation.";
  }
  $("#fichiers").addEventListener("change", e => { deposer([...e.target.files]); e.target.value = ""; });
  const dep = $("#depot"); ["dragenter", "dragover"].forEach(t => dep.addEventListener(t, e => { e.preventDefault(); dep.classList.add("survol"); })); ["dragleave", "drop"].forEach(t => dep.addEventListener(t, e => { e.preventDefault(); dep.classList.remove("survol"); }));
  dep.addEventListener("drop", e => deposer([...e.dataTransfer.files]));
  ["dragover", "drop"].forEach(t => window.addEventListener(t, e => e.preventDefault()));

  /* ---------- Situation ---------- */
  const oui = [["oui", "Oui"], ["non", "Non"]];
  const BLOCS = [
    ["Adhérent", "", [["identite.prenom", "Prénom"], ["identite.nom", "Nom"], ["identite.matricule", "Matricule"], ["naissance", "Date de naissance", "date"], ["rdv", "Date de l'entretien", "date"], ["enfants", "Nombre d'enfants", "nb"]]],
    ["Air France", "L'emploi, la classe et l'échelon retenus pour l'indemnité sont ceux du 1er du mois des 56 ans, ou du départ s'il a lieu avant.", [["emploi", "Emploi", Object.entries(R.EMPLOIS)], ["classe", "Classe", Object.entries(R.CLASSES)], ["echelon", "Échelon", "nb"], ["embauche", "Date d'entrée chez Air France", "date"], ["quotite", "Temps de travail (%)", "nb"], ["salaireAnnuel", "Salaire brut annuel actuel", "eur", "Salaire réellement perçu, au temps de travail actuel. Sert à projeter les années restantes."], ["valeurMois", "Montant du mois, départ avant 60 ans", "eur", "Laisser vide pour le barème du 1er avril 2026. À saisir pour les cadres."], ["valeurMoisReel", "Salaire moyen mensuel temps plein", "eur", "Attestation des e-services RH. Sert à l'indemnité après 60 ans."], ["primeForcee", "Indemnité de départ connue", "eur", "Remplace le calcul pour la date étudiée. Indispensable avant 55 ans."], ["anciennete56", "Ancienneté à 56 ans (années)", "nb", "Laisser vide pour la calculer depuis la date d'entrée."]]],
    ["CRPN", "Calculée depuis le relevé de carrière. Une simulation CRPN saisie ici remplace le calcul pour la date étudiée.", [["pensionForcee", "Pension CRPN selon simulation", "eur", "Montant brut mensuel, hors majoration."], ["crpn.gratuit", "Temps gratuit (jours)", "nb", "Lu sur la notification ; ignoré si le relevé est déposé."], ["crpn.europeen", "Temps européen (jours)", "nb"]]],
    ["Chômage", "Le brut Sécurité sociale tient déjà compte de l'abattement DFS.", [["chomage", "Inscription à France Travail", [["true", "Oui"], ["false", "Non"]]], ["brut36", "Brut Sécurité sociale mensuel moyen, 36 derniers mois", "eur"], ["joursCP", "Congés payés au solde de tout compte (jours)", "nb"], ["differe", "Différé spécifique (jours)", "nb", "Laisser vide : 150 jours si l'indemnité dépasse 6 mois, règle du stage."], ["dfs", "Abattement DFS conservé", oui]]],
    ["Retraite de base", "Trimestres enfants : 8 par enfant au plus, souvent absents du relevé avant la demande de retraite.", [["cnav.trimestres", "Trimestres enregistrés", "nb"], ["cnav.arreteAu", "Relevé arrêté au", "date"], ["trimEnfants", "Trimestres enfants à ajouter", "nb"], ["trimMilitaires", "Trimestres militaires à ajouter", "nb"], ["sam", "Salaire annuel moyen", "eur", "Laisser vide pour l'estimer."], ["baseForcee", "Retraite de base selon simulation", "eur", "Montant brut mensuel."], ["choixBase", "Demande de la retraite de base", [["auto", "Selon la situation"], ["legal", "Dès l'âge légal"], ["plein", "Au taux plein"]]], ["carriereLongue", "Droit au départ carrière longue", [["false", "Non"], ["true", "Oui"]]]]],
    ["Prélèvements sociaux", "Les montants restent en brut : ce taux sert seulement à calculer la part de pension déduite du chômage. Il dépend du revenu fiscal de référence : pour 2026, celui de 2024, sur l'avis reçu en 2025.", [["csg", "Taux de CSG sur les pensions", [["auto", "Selon le revenu"], ["0", "Exonération"], ["0.038", "3,8 %"], ["0.066", "6,6 %"], ["0.083", "8,3 %"]]], ["rfr", "Revenu fiscal de référence", "eur", "Laisser vide : taux normal de 8,3 %."], ["parts", "Parts fiscales", "nb"]]],
    ["Autres droits", "", [["agirc", "Agirc-Arrco, brut par mois", "eur"], ["ircantec", "Ircantec, brut par mois", "eur"], ["pero", "PERO, capital", "eur"], ["peroRente", "PERO, rente annuelle estimée", "eur"]]]
  ];
  // Réglages rarement utiles, repliés ; et réponses sans lesquelles le calcul n'est pas fiable
  const RARES = new Set(["identite.matricule", "rdv", "quotite", "valeurMois", "valeurMoisReel", "primeForcee", "anciennete56", "crpn.europeen", "differe", "dfs", "trimMilitaires", "sam", "baseForcee", "choixBase", "carriereLongue"]);
  const REQUIS = [["naissance"], ["echelon", "embauche", "salaireAnnuel"], [], ["brut36"], ["cnav.trimestres"], [], []];
  function aCompleter(i) { if (i === 2) return (d.crpn.lignes || []).length || d.crpn.onereux || d.pensionForcee ? 0 : 1; if (i === 3 && d.chomage === false) return 0; return REQUIS[i].filter(k => { const v = val(k); return v === "" || v === undefined || v === null; }).length; }
  function montrerSujet() {
    $$("#form .bloc").forEach((b, i) => (b.hidden = i !== sujet)); $("#bloc-carriere").classList.toggle("cache", sujet !== 2); $("#bloc-sam").classList.toggle("cache", sujet !== 4);
    $("#sujets").innerHTML = BLOCS.map(([t], i) => { const n = aCompleter(i), opt = i > 4; return `<button type="button" data-aller-sujet="${i}" class="${i === sujet ? "on" : ""} ${n ? "manque" : opt ? "option" : "fait"}"${i === sujet ? ' aria-current="true"' : ""}><i></i><span>${t}<small>${n ? `${n} réponse${n > 1 ? "s" : ""} attendue${n > 1 ? "s" : ""}` : opt ? "Facultatif" : "Complet"}</small></span></button>`; }).join("");
    const b = $("#sujets .on"); if (b && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollTo({ left: b.offsetLeft - 16 });
  }
  $("#sujets").addEventListener("click", e => { const b = e.target.closest("[data-aller-sujet]"); if (b) auSujet(Number(b.dataset.allerSujet)); });
  const val = k => k.split(".").reduce((o, x) => (o || {})[x], d);
  const mettre = (k, v) => { const p = k.split("."); if (p.length > 1) { d[p[0]] = d[p[0]] || {}; d[p[0]][p[1]] = v; } else d[k] = v; };
  function formulaire() {
    const champ = ([k, lib, type, sous]) => {
      const v = val(k), lu = d.lus[k] || d.lus[k.split(".").pop()];
      const ch = Array.isArray(type) ? `<select data-k="${k}">${type.map(([a, b]) => `<option value="${a}"${String(v) === a ? " selected" : ""}>${b}</option>`).join("")}</select>` : type === "date" ? `<input type="date" data-k="${k}" value="${esc(v || "")}">` : type === "eur" ? `<div class="suffixe"><input data-k="${k}" data-n inputmode="decimal" value="${esc(v === "" || v === undefined ? "" : String(v).replace(".", ","))}"><i>€</i></div>` : `<input data-k="${k}"${type === "nb" ? " data-n inputmode=\"decimal\"" : ""} value="${esc(v === undefined || v === null ? "" : String(v).replace(type === "nb" ? "." : "\u0000", ","))}">`;
      const note = k === "brut36" && d.nbMoisSalaires ? `Moyenne de ${d.nbMoisSalaires} mois lus.` : k === "agirc" && d.cnav.agirc ? `${Rap.n2(d.cnav.agirc)} points au relevé.` : k === "ircantec" && d.cnav.ircantec ? `${d.cnav.ircantec} points au relevé.` : k === "cnav.trimestres" && d.cnav.requis ? `${d.cnav.requis} requis d'après le relevé.` : sous || "";
      return `<label class="champ${lu ? " lu" : ""}"><span>${lib}</span>${ch}${note ? `<small>${note}</small>` : ""}</label>`; };
    const vuCRPN = (d.crpn.lignes || []).length ? `${d.crpn.lignes.length} lignes de carrière lues.` : d.crpn.onereux ? `${d.crpn.onereux} jours cotisés, d'après la notification.` : "";
    $("#form").innerHTML = BLOCS.map(([t, aide, cs], i) => { const u = cs.filter(c => !RARES.has(c[0])), rare = cs.filter(c => RARES.has(c[0])), rempli = rare.some(c => { const v = val(c[0]); return !["rdv", "quotite", "dfs", "choixBase", "carriereLongue", "trimMilitaires"].includes(c[0]) && v !== "" && v !== undefined; });
      return `<div class="carte bloc"><h2>${t}</h2>${aide ? `<p class="aide">${aide}</p>` : ""}${i === 2 ? (vuCRPN ? `<p class="vu">${vuCRPN}</p>` : `<p class="attention">Aucune carrière CRPN. <button type="button" data-aller="documents">Déposer le relevé</button> ou saisir la pension d'une simulation.</p>`) : ""}<div class="champs">${u.map(champ).join("")}</div>${rare.length ? `<details class="plus"${rempli ? " open" : ""}><summary>Cas particuliers</summary><div class="champs">${rare.map(champ).join("")}</div></details>` : ""}</div>`; }).join("");
    const sm = manque() ? null : R.salaireAnnuelMoyen({ ...d, sam: "" }, d.depart); $("#bloc-sam").hidden = !(sm && sm.detail);
    if (sm && sm.detail) $("#sam-annees").innerHTML = `<p class="aide">Reportez le cumul brut Sécurité sociale du bulletin de décembre : il remplace l'estimation. Effacez-le pour y revenir. Salaire annuel moyen : <b>${eur(sm.sam)}</b>, sur ${sm.annees} années.</p><div style="overflow-x:auto"><table class="tab-r"><thead><tr><th>Année</th><th class="d">Plafond</th><th>Cumul brut Sécu</th><th class="d">Montant utilisé</th><th class="d">Coefficient</th><th class="d">Revalorisé</th></tr></thead><tbody>${sm.detail.map(x => `<tr><td><b>${x.an}</b>${x.projete ? " · projeté" : ""}</td><td class="d">${eur(x.pass)}</td><td><input data-an="${x.an}" size="9" inputmode="decimal" value="${x.connu ? String(x.brut).replace(".", ",") : ""}" placeholder="${Math.round(x.brut)}"></td><td class="d">${eur(x.utilise)}</td><td class="d">${Rap.n2(x.coef, 3)}</td><td class="d">${eur(x.revalorise)}</td></tr>`).join("")}</tbody></table></div>`;
    const L = d.crpn.lignes || []; $("#bloc-carriere").hidden = !L.length;
    $("#carriere").innerHTML = `<p class="aide">Corrigez une valeur mal lue ; le calcul suit.</p><div style="overflow-x:auto"><table class="tab-r"><thead><tr><th>Période</th><th>Nature</th><th>Type</th><th>Jours</th><th>Salaire</th><th>Indice</th><th class="d">Salaire indicé</th></tr></thead><tbody>${L.map((l, i) => `<tr class="${l.doute ? "sel" : ""}"><td>${dl(l.du)} au ${dl(l.au)}</td><td>${esc(l.nature)}</td><td>${l.type}</td><td><input data-l="${i}" data-c="jours" value="${l.jours}" size="4"></td><td>${l.type === "TO" ? `<input data-l="${i}" data-c="salaire" value="${l.salaire ?? ""}" size="8"> ${l.devise || ""}` : ""}</td><td>${l.type === "TO" ? `<input data-l="${i}" data-c="indice" value="${String(l.indice ?? "").replace(".", ",")}" size="8">` : ""}</td><td class="d">${l.type === "TO" ? Rap.n2(R.salaireIndiceQuotidien(l), 4) : ""}</td></tr>`).join("")}</tbody></table></div>`;
    montrerSujet(); entete();
  }
  $("#form").addEventListener("change", e => {
    const k = e.target.dataset.k; if (!k) return; let v = e.target.value; if (e.target.dataset.n !== undefined) { v = nombre(v); if (v === "" && e.target.value.trim()) { e.target.value = ""; } } else if (v === "true" || v === "false") v = v === "true"; else v = v.trim ? v.trim() : v;
    mettre(k, v); d.relu = false; delete d.lus[k]; delete d.lus[k.split(".").pop()]; e.target.closest(".champ").classList.remove("lu"); if (k === "naissance") { d.depart = ""; d.simu = []; d.departAuto = true; } if (/^(pension|base|prime)Forcee$/.test(k)) d.departAuto = false; departDefaut(); garder(); montrerSujet(); entete();
  });
  $("#sam-annees").addEventListener("change", e => { const a = e.target.dataset.an; if (!a) return; cumul(a, nombre(e.target.value)); garder(); formulaire(); });
  $("#carriere").addEventListener("change", e => { const t = e.target; if (t.dataset.l === undefined) return; const l = d.crpn.lignes[t.dataset.l]; l[t.dataset.c] = nombre(t.value) || 0; delete l.doute; garder(); formulaire(); });

  /* ---------- Départ ---------- */
  function departDefaut() {
    if (!d.naissance || !/^\d{4}-\d\d-\d\d$/.test(d.naissance)) return; const lim = R.plusMois(d.rdv || auj, 5);
    if (!d.depart) { const a = [55, 57, 60, 62, 64, 65].find(x => R.departA(d.naissance, x) >= lim) || 65; d.depart = R.departA(d.naissance, a); if (d.depart < lim) d.depart = R.finMois(lim); }
  }
  const manque = () => (!d.naissance ? "la date de naissance" : !d.salaireAnnuel ? "le salaire brut annuel" : "");
  const simulations = () => R.optimiser(d, { horizon: d.horizon, critere: d.critere, dates: d.simu, debut: d.rdv || auj });
  let onglet = "comparer", vol = null;
  function volComparer(op) {
    const sel = (k, L) => `<select data-regle="${k}">${L.map(([v, x]) => `<option value="${v}"${String(d[k]) === String(v) ? " selected" : ""}>${x}</option>`).join("")}</select>`, li = (L, c) => (L.length ? `<ul class="${c}">${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
    return `<div class="simus">${op.sims.map((s, i) => `<article class="simu${s.propose ? " propose" : ""}${s.depart === d.depart ? " vue" : ""}"><header><span>${s.nom}</span>${s.propose ? "<b>Total le plus élevé</b>" : ""}</header><strong>${F.ageT(s.r.ageDepart)}</strong><label class="champ"><span>Mois de départ</span><input type="month" data-simu="${i}" value="${s.depart.slice(0, 7)}"></label>${li(s.pour, "pour")}${s.contre.length ? `<h3>À savoir</h3>${li(s.contre, "contre")}` : ""}<button type="button" class="btn sec" data-etudier="${s.depart}"${s.depart === d.depart ? " disabled" : ""}>${s.depart === d.depart ? "Date détaillée" : "Voir cette date"}</button></article>`).join("")}</div>
      <div class="frise-boite">${F.svgComparer(op.sims, R, d.naissance)}</div>
      <div class="defile"><table class="tab-r"><thead><tr><th></th>${op.sims.map(s => `<th class="d ${s.propose ? "sel" : ""}">${F.ageT(s.r.ageDepart)}</th>`).join("")}</tr></thead><tbody>${Rap.lignesSimulations(op).map(([x, f, fort]) => `<tr class="${fort ? "fort" : ""}"><td>${esc(x)}</td>${op.sims.map(s => `<td class="d ${s.propose ? "sel" : ""}">${f(s)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="reglages"><label class="champ"><span>Repère : le total perçu</span>${sel("critere", [["droits", "Hors salaires"], ["total", "Salaires compris"]])}</label><label class="champ"><span>Compté jusqu'à</span>${sel("horizon", [[80, "80 ans"], [85, "85 ans"], [90, "90 ans"]])}</label>${op.sims.some(s => !s.auto) ? `<button type="button" class="btn sec" data-simu-auto>Revenir aux dates calculées</button>` : ""}</div>
      <p class="aide">${esc(Rap.regleChoix(op))}</p>`;
  }
  function resultat() {
    departDefaut(); const z = $("#piste"), m = manque(); vol = null;
    if (m) { z.innerHTML = `<div class="carte vide"><p>Il manque ${m}.</p><button class="btn prim" data-aller="situation" data-sujet="${d.naissance ? 1 : 0}">Compléter</button></div>`; $("#resultat").innerHTML = ""; $("#incomplet").hidden = true; return; }
    const op = simulations(); if (d.departAuto && op.propose) d.depart = op.propose;
    if (op.sims) vol = window.Piste.creer(z, { d, op, depart: d.depart, raisons: true, titre: `Le relief montre le total brut perçu jusqu'à ${op.horizon} ans, ${op.critere === "total" ? "salaires compris" : "hors salaires"} ; il ne part pas de zéro. Point jaune : le total le plus élevé des trois dates comparées. C'est un repère, pas une recommandation.`, surChoix: x => { d.depart = x; d.departAuto = false; details(simulations()); } });
    else z.innerHTML = `<div class="carte vide"><p>${esc(op.motif)}</p><button class="btn prim" data-aller="documents">Déposer un document</button></div>`;
    const trous = BLOCS.map((b, i) => [b[0], i]).filter(x => aCompleter(x[1])); $("#incomplet").hidden = !trous.length;
    $("#incomplet").innerHTML = trous.length ? `Montants incomplets. À compléter : ${trous.map(([t, i]) => `<button type="button" data-aller="situation" data-sujet="${i}">${t}</button>`).join(", ")}.` : "";
    details(op);
  }
  function details(op) {
    const r = R.scenario(d, d.depart), al = R.alertes(d, r); if (!op.sims && onglet === "comparer") onglet = "frise";
    const O = [["comparer", "Comparer trois dates"], ["frise", "Sa frise"], ["mois", "Mois par mois"], ["verifier", `À vérifier${al.length ? ` (${al.length})` : ""}`], ["calculs", "Les calculs"]].filter(x => op.sims || x[0] !== "comparer");
    const corps = { comparer: () => volComparer(op), frise: () => `<div class="frise-boite">${F.svg(r, R)}</div><ul class="consequences">${Rap.implications(d, r).map(t => `<li>${esc(t)}</li>`).join("")}</ul>`,
      mois: () => `<div class="frise-boite">${F.svg(r, R, "brut")}</div><p class="brut">${Rap.BRUT}</p>`,
      verifier: () => (al.length ? al.map(a => `<div class="alerte"><b>${esc(a.titre)}</b>${esc(a.detail)}</div>`).join("") : `<p class="aide">Aucun point relevé dans ce dossier.</p>`),
      calculs: () => `<div class="defile"><table class="tab-r calculs"><tbody>${Rap.calculs(d, r).map(([t, ls]) => `<tr class="tg"><td colspan="3">${t}</td></tr>${ls.map(l => `<tr><td><b>${esc(l[0])}</b></td><td class="f">${esc(l[1])}</td><td class="d">${esc(l[2])}</td></tr>`).join("")}`).join("")}</tbody></table></div><p class="aide">Mesure 2 : ${r.m2.ouverte ? `ouverte le ${dl(r.m2.debut)}.` : esc(r.m2.motif)} Mesure 3 : ${r.m3.ouverte ? `ouverte le ${dl(r.m3.debut)}.` : esc(r.m3.motif)}</p>` };
    const epingle = op.sims && op.sims.some(s => s.depart === d.depart);
    $("#resultat").innerHTML = `<div class="sous-piste"><label class="champ ligne"><span>Mois précis</span><input type="month" id="moisDepart" value="${d.depart.slice(0, 7)}"></label>${op.sims ? `<button type="button" class="btn sec" data-epingler${epingle ? " disabled" : ""}>${epingle ? "Date déjà comparée" : "Ajouter à la comparaison"}</button>` : ""}</div>
      <div class="onglets" role="tablist">${O.map(([c, t]) => `<button type="button" role="tab" data-onglet="${c}" aria-selected="${c === onglet}">${t}</button>`).join("")}</div>
      <div class="carte volet" role="tabpanel">${onglet === "comparer" ? "" : `<h2>Départ le ${F.dateC(d.depart)}, à ${F.ageT(r.ageDepart)}</h2>`}${corps[onglet]()}</div>`;
    garder();
  }
  const maj = () => { const y = window.scrollY; resultat(); window.scrollTo(0, y); };
  $("#resultat").addEventListener("click", e => {
    const o = e.target.closest("[data-onglet]"), c = e.target.closest("[data-etudier]"), y = window.scrollY;
    if (o) { onglet = o.dataset.onglet; details(simulations()); $(`[data-onglet="${onglet}"]`).focus({ preventScroll: true }); window.scrollTo(0, y); }
    if (c) { d.depart = c.dataset.etudier; d.departAuto = false; onglet = "frise"; if (vol) vol.aller(d.depart); details(simulations()); window.scrollTo({ top: 0, behavior: "smooth" }); }
    if (e.target.closest("[data-simu-auto]")) { d.simu = []; maj(); }
    if (e.target.closest("[data-epingler]")) { // la date affichée remplace la simulation la plus proche
      const S = simulations().sims, i = S.map((s, j) => [Math.abs(R.jours(s.depart, d.depart)), j]).sort((a, b) => a[0] - b[0])[0][1]; d.simu = [0, 1, 2].map(j => (d.simu || [])[j] || null); d.simu[i] = d.depart; onglet = "comparer"; maj();
    }
  });
  $("#resultat").addEventListener("change", e => {
    const t = e.target; if (t.id === "moisDepart") { if (!/^\d{4}-\d\d$/.test(t.value)) return; d.depart = R.finMois(t.value + "-01"); d.departAuto = false; }
    else if (t.dataset.regle) d[t.dataset.regle] = t.dataset.regle === "horizon" ? Number(t.value) : t.value;
    else if (t.dataset.simu !== undefined && /^\d{4}-\d\d$/.test(t.value)) { d.simu = [0, 1, 2].map(i => (d.simu || [])[i] || null); d.simu[Number(t.dataset.simu)] = R.finMois(t.value + "-01"); } else return;
    maj();
  });

  /* ---------- Compte rendu ---------- */
  let url = null;
  async function produire() { const op = simulations(); if (d.departAuto && op.propose) d.depart = op.propose; return Rap.generer(d, R.scenario(d, d.depart), op, { exemple: d.exemple }); }
  async function apercu() {
    $("#relu").checked = !!d.relu; const pret = d.relu && d.cadre; $("#etat-cadre").innerHTML = d.cadre ? `<span class="ok">Cadre signé</span>` : `<span class="ko">Cadre non signé</span> <button type="button" data-aller="cadre">Y revenir</button>`; $("#etat-pdf").textContent = pret ? "Prêt à remettre et à signer." : "Le PDF portera la mention PROJET, sans signatures."; $("#etat-pdf").classList.toggle("ok", !!pret); entete(); const msg = $("#msg-pdf"), m = manque(); if (m) { msg.textContent = `Il manque ${m}.`; $("#apercu").hidden = true; return; } departDefaut(); msg.textContent = "Préparation…";
    try { const { doc } = await produire(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(doc.output("blob")); $("#apercu").src = url; $("#apercu").hidden = false; msg.textContent = ""; } catch (e) { msg.textContent = `Le PDF n'a pas pu être préparé : ${e.message}`; }
  }
  $("#relu").addEventListener("change", e => { d.relu = e.target.checked; garder(); apercu(); });
  $("#cadre-signe").addEventListener("change", e => { d.cadre = e.target.checked; garder(); entete(); });
  $("#btn-cadre").addEventListener("click", async () => { const { doc, nom } = await Rap.cadre(d); doc.save(nom); });
  ["conservation", "contactDonnees"].forEach(k => $("#" + k).addEventListener("change", e => { d[k] = e.target.value.trim(); ecrire(k, d[k]); garder(); }));
  $("#notes").addEventListener("input", e => { d.notes = e.target.value; garder(); });
  $("#voir-pdf").addEventListener("click", apercu);
  $("#pdf").addEventListener("click", async () => { if (manque()) return apercu(); const { doc, nom } = await produire(); doc.save(nom); });

  /* ---------- Dossier ---------- */
  $("#menePar").addEventListener("change", e => { d.menePar = e.target.value.trim(); ecrire("menePar", d.menePar); garder(); });
  $("#nouveau").addEventListener("click", () => { if (d.naissance && !d.exemple && !confirm("Effacer cet entretien ? Enregistrez d'abord le dossier si vous voulez le garder.")) return; d = vide(); sujet = 0; onglet = "comparer"; garder(); $("#msg").textContent = ""; aller("cadre"); });
  $("#enregistrer").addEventListener("click", () => { const b = new Blob([JSON.stringify({ format: "bilan-retraite-pnc", version: 1, dossier: d })], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `Dossier-retraite_${(d.identite.nom || "sans-nom").replace(/[^A-Za-z0-9-]+/g, "-")}_${d.rdv}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  $("#ouvrir").addEventListener("click", () => $("#fichier-dossier").click());
  $("#fichier-dossier").addEventListener("change", async e => { try { const o = JSON.parse(await e.target.files[0].text()); if (o.format !== "bilan-retraite-pnc") throw 0; d = Object.assign(vide(), { departAuto: false }, o.dossier); garder(); aller(manque() ? "situation" : "depart"); } catch (x) { alert("Ce fichier n'est pas un dossier retraite."); } e.target.value = ""; });
  function exemple() {
    const I = { 1998: 28.9, 1999: 28.919, 2000: 28.2035, 2001: 27.9753, 2002: 28.1537, 2003: 28.0042, 2004: 27.6935, 2005: 28.5663, 2006: 28.8764, 2007: 29.3529, 2008: 29.7962, 2009: 30.4, 2010: 30.9365, 2011: 31.1917, 2012: 31.8525, 2013: 32.2694, 2014: 32.4688, 2015: 32.5517, 2016: 32.5646, 2017: 32.7441, 2018: 33.1, 2019: 33.7, 2020: 34, 2021: 34.05, 2022: 35, 2023: 37.1, 2024: 38.303, 2025: 38.7371 };
    const x = Object.assign(vide(), { exemple: true, identite: { prenom: "Camille", nom: "MARTIN", matricule: "" }, naissance: "1972-08-20", enfants: 2, trimEnfants: 16, emploi: "CC", classe: "C1", echelon: 9, embauche: "1998-04-01", salaireAnnuel: 58000, brut36: 4350, joursCP: 10, pero: 14500, cnav: { requis: 172, trimestres: 124, arreteAu: "2026-01-01" }, notes: "Camille hésite entre 55 et 60 ans.\nDemander la notification de droits CRPN à jour avant de décider." });
    x.crpn = { lignes: Object.entries(I).map(([a, i]) => { a = Number(a); const s = 26500 + (a - 1998) * 1130; return { du: `${a}-01-01`, au: `${a}-12-31`, nature: "TAUX NORMAL", type: "TO", jours: a === 1998 ? 270 : 360, salaire: Math.round((a === 1998 ? 0.75 : 1) * s * (a < 2002 ? 6.55957 : 1)), devise: a < 2002 ? "FRF" : "EUR", indice: i }; }) };
    x.relu = x.cadre = true; return x;
  }
  $("#exemple").addEventListener("click", () => {
    if (d.naissance && !d.exemple && !confirm("Remplacer l'entretien en cours par l'exemple ?")) return;
    d = exemple(); d.menePar = lire("menePar") || ""; onglet = "comparer"; departDefaut(); garder(); aller("depart");
  });

  docs(); aller(location.hash.slice(1) || "accueil", false);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
