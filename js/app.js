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
  function aller(n) {
    n = Number(n); $$(".etape").forEach((e, i) => e.classList.toggle("on", i + 1 === n)); $$(".etapes button").forEach((b, i) => { b.classList.toggle("on", i + 1 === n); b.classList.toggle("fait", i + 1 < n); });
    if (n === 1) docs(); if (n === 2) formulaire(); if (n === 3) resultat(); if (n === 4) { $("#notes").value = d.notes; apercu(); }
    window.scrollTo({ top: 0 });
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-aller]"); if (b) aller(b.dataset.aller); });

  /* ---------- Documents ---------- */
  const ATTENDUS = [["crpn-releve", "Relevé de carrière CRPN", "crpn.fr, espace personnel : jours, salaires et indices"], ["crpn-notification", "Notification de droits CRPN", "crpn.fr : contrôle du calcul et temps gratuit"], ["info-retraite", "Relevé de carrière tous régimes", "info-retraite.fr : trimestres et points"], ["bulletin", "Bulletins de paie", "MyPeopleDoc : dernier bulletin et, si possible, les 36 derniers mois"], ["attestation-employeur", "Attestation employeur", "Facultative : salaires servant au chômage"], ["calc", "Calculateurs Excel", "Facultatifs : pension nette, ARE, taux plein, CNAV, indemnité. Les cases remplies sont reprises."]];
  function docs() {
    const recus = new Set(d.docs.map(x => (/^calc-/.test(x.type) ? "calc" : x.type)));
    $("#attendus").innerHTML = ATTENDUS.map(([k, t, x]) => `<li class="${recus.has(k) ? "recu" : ""}"><b>${t}${recus.has(k) ? " · reçu" : ""}</b>${x}</li>`).join("");
    $("#docs").innerHTML = d.docs.map((x, i) => `<div class="docl ${x.ok ? "" : "non"}"><span class="etat">${x.ok ? "✓" : "!"}</span><div><b>${esc(Lec.NOMS[x.type] || x.type)}</b><span>${esc(x.resume)}</span></div><button class="btn fin av" data-retirer="${i}">Retirer</button></div>`).join("");
    $("#bandeau-exemple").hidden = !d.exemple; $("#menePar").value = d.menePar; $("#conservation").value = d.conservation || ""; $("#contactDonnees").value = d.contactDonnees || "";
  }
  $("#docs").addEventListener("click", e => {
    const b = e.target.closest("[data-retirer]"); if (!b) return; const x = d.docs.splice(Number(b.dataset.retirer), 1)[0], c = d.crpn;
    if (x.type === "crpn-releve") { delete c.lignes; } else if (x.type === "crpn-notification") d.crpn = c.lignes ? { lignes: c.lignes } : {}; else if (x.type === "info-retraite") d.cnav = {}; else if (x.type === "bulletin") { delete d.bulletins[x.cle]; salaires(); } else if (x.type === "attestation-employeur") { delete d.attestation; salaires(); } else if (x.type === "crpn-simulation" && d.lus.pensionForcee) { d.pensionForcee = ""; delete d.lus.pensionForcee; }
    garder(); docs();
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
    departDefaut(); garder(); docs();
    msg.textContent = erreurs.length ? erreurs.join(" · ") : "Lecture terminée. Vérifiez les valeurs à l'étape Situation.";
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
  const val = k => k.split(".").reduce((o, x) => (o || {})[x], d);
  const mettre = (k, v) => { const p = k.split("."); if (p.length > 1) { d[p[0]] = d[p[0]] || {}; d[p[0]][p[1]] = v; } else d[k] = v; };
  function formulaire() {
    $("#form").innerHTML = BLOCS.map(([t, aide, cs]) => `<div class="carte"><h2><span class="pastille"></span><span>${t}</span></h2>${aide ? `<p class="aide">${aide}</p>` : ""}<div class="champs">${cs.map(([k, lib, type, sous]) => {
      const v = val(k), lu = d.lus[k] || d.lus[k.split(".").pop()];
      const ch = Array.isArray(type) ? `<select data-k="${k}">${type.map(([a, b]) => `<option value="${a}"${String(v) === a ? " selected" : ""}>${b}</option>`).join("")}</select>` : type === "date" ? `<input type="date" data-k="${k}" value="${esc(v || "")}">` : type === "eur" ? `<div class="suffixe"><input data-k="${k}" data-n inputmode="decimal" value="${esc(v === "" || v === undefined ? "" : String(v).replace(".", ","))}"><i>€</i></div>` : `<input data-k="${k}"${type === "nb" ? " data-n inputmode=\"decimal\"" : ""} value="${esc(v === undefined || v === null ? "" : String(v).replace(type === "nb" ? "." : "\u0000", ","))}">`;
      const note = k === "brut36" && d.nbMoisSalaires ? `Moyenne de ${d.nbMoisSalaires} mois lus.` : k === "agirc" && d.cnav.agirc ? `${Rap.n2(d.cnav.agirc)} points au relevé.` : k === "ircantec" && d.cnav.ircantec ? `${d.cnav.ircantec} points au relevé.` : k === "cnav.trimestres" && d.cnav.requis ? `${d.cnav.requis} requis d'après le relevé.` : sous || "";
      return `<label class="champ${lu ? " lu" : ""}"><span>${lib}</span>${ch}${note ? `<small>${note}</small>` : ""}</label>`; }).join("")}</div></div>`).join("");
    const sm = manque() ? null : R.salaireAnnuelMoyen({ ...d, sam: "" }, d.depart); $("#bloc-sam").hidden = !(sm && sm.detail);
    if (sm && sm.detail) $("#sam-annees").innerHTML = `<p class="aide">Reportez le cumul brut Sécurité sociale du bulletin de décembre : il remplace l'estimation. Effacez-le pour y revenir. Salaire annuel moyen : <b>${eur(sm.sam)}</b>, sur ${sm.annees} années.</p><div style="overflow-x:auto"><table class="tab-r"><thead><tr><th>Année</th><th class="d">Plafond</th><th>Cumul brut Sécu</th><th class="d">Montant utilisé</th><th class="d">Coefficient</th><th class="d">Revalorisé</th></tr></thead><tbody>${sm.detail.map(x => `<tr><td><b>${x.an}</b>${x.projete ? " · projeté" : ""}</td><td class="d">${eur(x.pass)}</td><td><input data-an="${x.an}" size="9" inputmode="decimal" value="${x.connu ? String(x.brut).replace(".", ",") : ""}" placeholder="${Math.round(x.brut)}"></td><td class="d">${eur(x.utilise)}</td><td class="d">${Rap.n2(x.coef, 3)}</td><td class="d">${eur(x.revalorise)}</td></tr>`).join("")}</tbody></table></div>`;
    const L = d.crpn.lignes || []; $("#bloc-carriere").hidden = !L.length;
    $("#carriere").innerHTML = `<p class="aide">Corrigez une valeur mal lue ; le calcul suit.</p><div style="overflow-x:auto"><table class="tab-r"><thead><tr><th>Période</th><th>Nature</th><th>Type</th><th>Jours</th><th>Salaire</th><th>Indice</th><th class="d">Salaire indicé</th></tr></thead><tbody>${L.map((l, i) => `<tr class="${l.doute ? "sel" : ""}"><td>${dl(l.du)} au ${dl(l.au)}</td><td>${esc(l.nature)}</td><td>${l.type}</td><td><input data-l="${i}" data-c="jours" value="${l.jours}" size="4"></td><td>${l.type === "TO" ? `<input data-l="${i}" data-c="salaire" value="${l.salaire ?? ""}" size="8"> ${l.devise || ""}` : ""}</td><td>${l.type === "TO" ? `<input data-l="${i}" data-c="indice" value="${String(l.indice ?? "").replace(".", ",")}" size="8">` : ""}</td><td class="d">${l.type === "TO" ? Rap.n2(R.salaireIndiceQuotidien(l), 4) : ""}</td></tr>`).join("")}</tbody></table></div>`;
  }
  $("#form").addEventListener("change", e => {
    const k = e.target.dataset.k; if (!k) return; let v = e.target.value; if (e.target.dataset.n !== undefined) { v = nombre(v); if (v === "" && e.target.value.trim()) { e.target.value = ""; } } else if (v === "true" || v === "false") v = v === "true"; else v = v.trim ? v.trim() : v;
    mettre(k, v); d.relu = false; delete d.lus[k]; delete d.lus[k.split(".").pop()]; e.target.closest(".champ").classList.remove("lu"); if (k === "naissance") { d.depart = ""; d.simu = []; d.departAuto = true; } if (/^(pension|base|prime)Forcee$/.test(k)) d.departAuto = false; departDefaut(); garder();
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
  function carteSimulations(op) {
    const t = `<div class="carte"><h2><span class="pastille"></span><span>Trois dates à comparer</span></h2>`; if (!op.sims) return `${t}<p class="aide">${esc(op.motif)}</p></div>`;
    const sel = (k, L) => `<select data-regle="${k}">${L.map(([v, x]) => `<option value="${v}"${String(d[k]) === String(v) ? " selected" : ""}>${x}</option>`).join("")}</select>`, li = (L, c) => (L.length ? `<ul class="${c}">${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
    return `${t}<p class="aide">De quoi choisir, sans choisir à sa place. Le total est un repère : le budget, la santé, la famille et les projets comptent autant.</p><div class="reglages"><label class="champ"><span>Repère : le total perçu</span>${sel("critere", [["droits", "Hors salaires : indemnité, chômage, pensions"], ["total", "Salaires compris"]])}</label><label class="champ"><span>Total compté jusqu'à</span>${sel("horizon", [[80, "80 ans"], [85, "85 ans"], [90, "90 ans"]])}</label></div>
      <div class="simus">${op.sims.map((s, i) => `<article class="simu${s.propose ? " propose" : ""}"><header><span>${s.nom}</span>${s.propose ? "<b>Total le plus élevé</b>" : ""}</header><strong>${F.ageT(s.r.ageDepart)}</strong><label class="champ"><span>Mois de départ</span><input type="month" data-simu="${i}" value="${s.depart.slice(0, 7)}"></label>${li(s.pour, "pour")}${s.contre.length ? `<h3>À savoir</h3>${li(s.contre, "contre")}` : ""}<button type="button" class="btn ${s.depart === d.depart ? "prim" : "sec"}" data-etudier="${s.depart}"${s.depart === d.depart ? " disabled" : ""}>${s.depart === d.depart ? "Date étudiée" : "Étudier cette date"}</button></article>`).join("")}</div>
      ${op.sims.some(s => !s.auto) ? `<button type="button" class="btn fin" data-simu-auto>Revenir aux dates calculées</button>` : ""}
      <div class="frise-boite">${F.svgComparer(op.sims, R, d.naissance)}</div>
      <div style="overflow-x:auto"><table class="tab-r"><thead><tr><th></th>${op.sims.map(s => `<th class="d ${s.propose ? "sel" : ""}">${F.ageT(s.r.ageDepart)}</th>`).join("")}</tr></thead><tbody>${Rap.lignesSimulations(op).map(([x, f, fort]) => `<tr><td><b>${esc(x)}</b></td>${op.sims.map(s => `<td class="d ${s.propose ? "sel" : ""}" style="font-weight:${fort ? 700 : 500}${fort ? ";color:#B33867" : ";color:inherit"}">${f(s)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <h3 class="sous">Ce que rapporte chaque date de départ</h3><div class="frise-boite">${F.svgCourbe(op)}</div><p class="aide">${esc(Rap.regleChoix(op))}</p></div>`;
  }
  function resultat() {
    departDefaut(); const z = $("#resultat"), m = manque();
    if (m) { z.innerHTML = `<div class="carte vide">Il manque ${m}. <button class="btn sec" data-aller="2">Compléter la situation</button></div>`; $("#ages").innerHTML = ""; return; }
    const op = simulations(); if (d.departAuto && op.propose) d.depart = op.propose;
    $("#moisDepart").value = d.depart.slice(0, 7);
    $("#ages").innerHTML = [52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65].map(a => [a, R.departA(d.naissance, a)]).filter(x => x[1] >= R.finMois(d.rdv || auj)).map(([a, s]) => `<button type="button" data-dep="${s}" class="${s === d.depart ? "on" : ""}" title="${dl(s)}">${a} ans</button>`).join("");
    const r = R.scenario(d, d.depart), der = r.phases[r.phases.length - 1], al = R.alertes(d, r);
    z.innerHTML = `${carteSimulations(op)}<h2 class="titre-date">Départ étudié : le ${dl(d.depart)}, à ${F.ageT(r.ageDepart)}</h2><div class="chiffres" style="margin:0"><div class="chiffre"><b>${r.prime.montant ? eur(r.prime.montant) : "-"}</b><span>indemnité de départ, brut</span></div><div class="chiffre"><b>${eur(r.phases[0].brut)}</b><span>brut par mois juste après le départ</span></div><div class="chiffre"><b>${eur(der.brut)}</b><span>brut par mois à la retraite, dès le ${dl(der.debut)}</span></div><div class="chiffre"><b>${Rap.n2(r.crpn.annuites)}</b><span>annuités CRPN au départ${r.crpn.date30 && r.crpn.annuites < 30 ? `, 30 atteintes vers ${r.crpn.date30.slice(0, 7).split("-").reverse().join("/")}` : ""}</span></div></div>
      <div class="frise-boite">${F.svg(r, R)}</div>
      <div class="carte"><h2><span class="pastille"></span><span>Montants bruts par mois</span></h2><div class="frise-boite" style="background:none;padding:0">${F.svg(r, R, "brut")}</div><p class="brut">${Rap.BRUT}</p><ul style="margin:16px 0 0;padding-left:20px;font-size:14px;line-height:1.6">${Rap.implications(d, r).map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
      ${al.length ? `<div class="carte"><h2><span class="pastille"></span><span>Points à vérifier avec l'adhérent</span></h2>${al.map(a => `<div class="alerte"><b>${esc(a.titre)}</b>${esc(a.detail)}</div>`).join("")}</div>` : ""}
      <div class="carte"><h2><span class="pastille"></span><span>Le détail des calculs</span></h2><div style="overflow-x:auto"><table class="tab-r"><tbody>${Rap.calculs(d, r).map(([t, ls]) => `<tr class="tg"><td colspan="3">${t}</td></tr>${ls.map(l => `<tr><td><b>${esc(l[0])}</b></td><td class="f">${esc(l[1])}</td><td class="d">${esc(l[2])}</td></tr>`).join("")}`).join("")}</tbody></table></div>
      <p class="aide" style="margin-top:12px">Mesure 2 : ${r.m2.ouverte ? `ouverte le ${dl(r.m2.debut)}` : esc(r.m2.motif)} Mesure 3 : ${r.m3.ouverte ? `ouverte le ${dl(r.m3.debut)}` : esc(r.m3.motif)}</p></div>`;
    garder();
  }
  $("#moisDepart").addEventListener("change", e => { if (/^\d{4}-\d\d$/.test(e.target.value)) { d.depart = R.finMois(e.target.value + "-01"); d.departAuto = false; resultat(); } });
  $("#etape-3").addEventListener("click", e => {
    const b = e.target.closest("[data-dep]"), c = e.target.closest("[data-etudier]"), y = window.scrollY;
    if (b) { d.depart = b.dataset.dep; d.departAuto = false; resultat(); }
    if (c) { d.depart = c.dataset.etudier; d.departAuto = false; resultat(); window.scrollTo(0, y); }
    if (e.target.closest("[data-simu-auto]")) { d.simu = []; resultat(); window.scrollTo(0, y); }
  });
  $("#resultat").addEventListener("change", e => {
    const t = e.target, y = window.scrollY; if (t.dataset.regle) d[t.dataset.regle] = t.dataset.regle === "horizon" ? Number(t.value) : t.value;
    else if (t.dataset.simu !== undefined && /^\d{4}-\d\d$/.test(t.value)) { d.simu = [0, 1, 2].map(i => (d.simu || [])[i] || null); d.simu[Number(t.dataset.simu)] = R.finMois(t.value + "-01"); } else return;
    resultat(); window.scrollTo(0, y);
  });

  /* ---------- Compte rendu ---------- */
  let url = null;
  async function produire() { const op = simulations(); if (d.departAuto && op.propose) d.depart = op.propose; return Rap.generer(d, R.scenario(d, d.depart), op, { exemple: d.exemple }); }
  async function apercu() {
    $("#relu").checked = !!d.relu; $("#cadre-signe").checked = !!d.cadre; const msg = $("#msg-pdf"), m = manque(); if (m) { msg.textContent = `Il manque ${m}.`; $("#apercu").hidden = true; return; } departDefaut(); msg.textContent = "Préparation…";
    try { const { doc } = await produire(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(doc.output("blob")); $("#apercu").src = url; $("#apercu").hidden = false; msg.textContent = ""; } catch (e) { msg.textContent = `Le PDF n'a pas pu être préparé : ${e.message}`; }
  }
  $("#relu").addEventListener("change", e => { d.relu = e.target.checked; garder(); apercu(); });
  $("#cadre-signe").addEventListener("change", e => { d.cadre = e.target.checked; garder(); apercu(); });
  $("#cadre").addEventListener("click", async () => { const { doc, nom } = await Rap.cadre(d); doc.save(nom); });
  ["conservation", "contactDonnees"].forEach(k => $("#" + k).addEventListener("change", e => { d[k] = e.target.value.trim(); ecrire(k, d[k]); garder(); }));
  $("#notes").addEventListener("input", e => { d.notes = e.target.value; garder(); });
  $("#voir-pdf").addEventListener("click", apercu);
  $("#pdf").addEventListener("click", async () => { if (manque()) return apercu(); const { doc, nom } = await produire(); doc.save(nom); });

  /* ---------- Dossier ---------- */
  $("#menePar").addEventListener("change", e => { d.menePar = e.target.value.trim(); ecrire("menePar", d.menePar); garder(); });
  $("#nouveau").addEventListener("click", () => { if (d.naissance && !d.exemple && !confirm("Effacer cet entretien ? Enregistrez d'abord le dossier si vous voulez le garder.")) return; d = vide(); garder(); $("#msg").textContent = ""; aller(1); });
  $("#enregistrer").addEventListener("click", () => { const b = new Blob([JSON.stringify({ format: "bilan-retraite-pnc", version: 1, dossier: d })], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `Dossier-retraite_${(d.identite.nom || "sans-nom").replace(/[^A-Za-z0-9-]+/g, "-")}_${d.rdv}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  $("#ouvrir").addEventListener("click", () => $("#fichier-dossier").click());
  $("#fichier-dossier").addEventListener("change", async e => { try { const o = JSON.parse(await e.target.files[0].text()); if (o.format !== "bilan-retraite-pnc") throw 0; d = Object.assign(vide(), { departAuto: false }, o.dossier); garder(); aller(3); } catch (x) { alert("Ce fichier n'est pas un dossier retraite."); } e.target.value = ""; });
  $("#exemple").addEventListener("click", () => {
    if (d.naissance && !d.exemple && !confirm("Remplacer l'entretien en cours par l'exemple ?")) return;
    const I = { 1998: 28.9, 1999: 28.919, 2000: 28.2035, 2001: 27.9753, 2002: 28.1537, 2003: 28.0042, 2004: 27.6935, 2005: 28.5663, 2006: 28.8764, 2007: 29.3529, 2008: 29.7962, 2009: 30.4, 2010: 30.9365, 2011: 31.1917, 2012: 31.8525, 2013: 32.2694, 2014: 32.4688, 2015: 32.5517, 2016: 32.5646, 2017: 32.7441, 2018: 33.1, 2019: 33.7, 2020: 34, 2021: 34.05, 2022: 35, 2023: 37.1, 2024: 38.303, 2025: 38.7371 };
    d = Object.assign(vide(), { exemple: true, identite: { prenom: "Camille", nom: "MARTIN", matricule: "" }, naissance: "1972-08-20", enfants: 2, trimEnfants: 16, emploi: "CC", classe: "C1", echelon: 9, embauche: "1998-04-01", salaireAnnuel: 58000, brut36: 4350, joursCP: 10, pero: 14500, cnav: { requis: 172, trimestres: 124, arreteAu: "2026-01-01" }, notes: "Camille hésite entre 55 et 60 ans.\nDemander la notification de droits CRPN à jour avant de décider." });
    d.crpn = { lignes: Object.entries(I).map(([a, i]) => { a = Number(a); const s = 26500 + (a - 1998) * 1130; return { du: `${a}-01-01`, au: `${a}-12-31`, nature: "TAUX NORMAL", type: "TO", jours: a === 1998 ? 270 : 360, salaire: Math.round((a === 1998 ? 0.75 : 1) * s * (a < 2002 ? 6.55957 : 1)), devise: a < 2002 ? "FRF" : "EUR", indice: i }; }) };
    d.relu = d.cadre = true; d.menePar = lire("menePar") || ""; departDefaut(); garder(); docs(); aller(3);
  });

  docs();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
