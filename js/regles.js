/* Bilan retraite PNC · barèmes et règles de calcul. Aucun accès réseau : tout est calculé sur l'appareil.
 * Montants en euros d'aujourd'hui (derniers barèmes connus), sans hypothèse d'inflation. */
(function (root) {
  "use strict";

  const BAREMES = {
    maj: "2026-12", // dernier mois de vérification des barèmes
    pmss: { 2024: 3864, 2025: 3925, 2026: 4005, 2027: 4075 },
    // Plafond annuel de la Sécurité sociale (euros)
    pass: { 1985: 15648, 1986: 16495, 1987: 17132, 1988: 17849, 1989: 18776, 1990: 19977, 1991: 21001, 1992: 21971, 1993: 22840, 1994: 23343, 1995: 23773, 1996: 24578, 1997: 25099, 1998: 25776, 1999: 26471,
      2000: 26892, 2001: 27349, 2002: 28224, 2003: 29184, 2004: 29712, 2005: 30192, 2006: 31068, 2007: 32184, 2008: 33276, 2009: 34308, 2010: 34620, 2011: 35352, 2012: 36372, 2013: 37032, 2014: 37548,
      2015: 38040, 2016: 38616, 2017: 39228, 2018: 39732, 2019: 40524, 2020: 41136, 2021: 41136, 2022: 41136, 2023: 43992, 2024: 46368, 2025: 47100, 2026: 48060, 2027: 48900 },
    crpn: {
      ivsc: 39.0668, ivscAnnee: 2026, taux1: 0.0185, taux2: 0.014, majoration: 0.008, bonification: 0.0012, talonJour: 0.21364,
      decoteParAnnuite: 0.05,
      // Annuités de référence pour les PNC nés avant 1971 (pension demandée à partir de 55 ans)
      annuitesRef: { 1962: 21, 1963: 22, 1964: 23, 1965: 24, 1966: 25, 1967: 26, 1968: 27, 1969: 28, 1970: 29 }
    },
    cnav: { decoteTrim: 0.00625, trimSalaire: 1803, // salaire validant un trimestre (2026)
      // Coefficients de revalorisation 2026 des salaires portés au compte
      coef: { 2001: 1.449, 2002: 1.418, 2003: 1.395, 2004: 1.374, 2005: 1.348, 2006: 1.324, 2007: 1.302, 2008: 1.29, 2009: 1.279, 2010: 1.267, 2011: 1.256, 2012: 1.231, 2013: 1.205, 2014: 1.191, 2015: 1.191,
        2016: 1.19, 2017: 1.19, 2018: 1.181, 2019: 1.164, 2020: 1.153, 2021: 1.149, 2022: 1.137, 2023: 1.085, 2024: 1.031, 2025: 1.009 },
      // Avant 2001 : revalorisations annuelles, par année d'effet (approchées)
      reval: { 2026: 1.009, 2025: 1.022, 2024: 1.053, 2023: 1.008, 2022: 1.0514, 2021: 1.004, 2020: 1.01, 2019: 1.003, 2018: 1, 2017: 1.008, 2016: 1, 2015: 1.001, 2014: 1, 2013: 1.013, 2012: 1.021, 2011: 1.021, 2010: 1.009,
        2009: 1.01, 2008: 1.0191, 2007: 1.018, 2006: 1.018, 2005: 1.02, 2004: 1.017, 2003: 1.015, 2002: 1.022, 2001: 1.022, 2000: 1.005, 1999: 1.012, 1998: 1.011, 1997: 1.011, 1996: 1.02, 1995: 1.012, 1994: 1.02,
        1993: 1.013, 1992: 1.028, 1991: 1.025, 1990: 1.034 } },
    dfs: { taux: 0.26, plafond: 7600 },
    are: { taux: 0.57, taux2: 0.404, fixe: 13.18, plancher: 32.13, plafondSJR: 0.75, jours55: 685, jours57: 822, diviseur: 111.8, differeMax: 150, attente: 7, cpMax: 30, retraite: 0.03, assiette: 0.9825, seuilCSG: 61 },
    // Prélèvements sur les pensions : CSG selon le revenu fiscal de référence (RFR 2024 pour 2026, métropole), CRDS, CASA, et 1 % maladie sur la CRPN et la majoration
    csg: { crds: 0.005, casa: 0.003, maladie: 0.01, seuils: [[0.038, 13048, 6968], [0.066, 17057, 9110], [0.083, 26472, 14132]] },
    // Valeur du mois de l'indemnité de départ, 1er avril 2026 (NA 26.03, point 6), échelons 1 à 10
    primeMois: {
      HST: {
        HC: [3034.06, 3097.14, 3433.55, 3510.76, 3742.21, 3819.59, 3896.80, 3974.01, 4213.73, 4295.94],
        C1: [2905.49, 2962.71, 3261.89, 3332.04, 3542.64, 3612.78, 3682.75, 3753.07, 3970.91, 4045.70],
        C2: [2590.80, 2642.67, 2934.27, 2998.21, 3189.86, 3253.79, 3317.73, 3381.67, 3580.04, 3648.11],
        C3: [2245.77, 2291.62, 2567.88, 2624.23, 2792.96, 2849.31, 2905.49, 2961.85, 3136.43, 3196.23],
        C4: [2157.02, 2201.31, 2475.33, 2529.62, 2692.83, 2747.11, 2801.40, 2855.86, 3024.75, 3082.66]
      },
      CC: {
        HC: [3724.80, 3817.87, 4013.82, 4109.47, 4395.90, 4491.20, 4586.85, 4682.33, 4777.80, 4873.28],
        C1: [3544.19, 3624.33, 3802.53, 3889.39, 4149.79, 4236.65, 4323.51, 4410.37, 4497.06, 4583.92],
        C2: [3368.92, 3445.61, 3598.82, 3677.24, 3912.83, 3991.07, 4069.66, 4148.07, 4226.66, 4305.07]
      },
      CCP: {
        HC: [4030.71, 4133.25, 4496.54, 4595.30, 4891.55, 4990.30, 5089.05, 5187.80, 5286.55, 5385.31],
        C1: [3958.84, 4058.11, 4348.50, 4444.15, 4730.58, 4825.89, 4921.54, 5017.01, 5112.49, 5207.97],
        C2: [3796.67, 3888.35, 4072.07, 4160.31, 4425.02, 4513.26, 4605.64, 4689.74, 4777.98, 4866.22]
      }
    }
  };
  const EMPLOIS = { HST: "Hôtesse / Steward", CC: "Chef de cabine", CCP: "Chef de cabine principal", CADRE: "Cadre PNC" };
  const CLASSES = { HC: "Hors classe", C1: "1re classe", C2: "2e classe", C3: "3e classe", C4: "4e classe" };

  /* ---------- Dates (chaînes AAAA-MM-JJ, calculs en UTC) ---------- */
  const D = s => { const [a, m, j] = String(s).split("-").map(Number); return new Date(Date.UTC(a, m - 1, j || 1)); };
  const S = d => d.toISOString().slice(0, 10);
  const plusJours = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return S(d); };
  const finMois = s => { const d = D(s); return S(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); };
  const plusMois = (s, n) => { // même quantième, ramené au dernier jour du mois s'il n'existe pas
    const d = D(s), c = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)), der = new Date(Date.UTC(c.getUTCFullYear(), c.getUTCMonth() + 1, 0)).getUTCDate();
    c.setUTCDate(Math.min(d.getUTCDate(), der)); return S(c);
  };
  const premierSuivant = s => (s.slice(8) === "01" ? s : plusJours(finMois(s), 1)); // 1er du mois, ou 1er du mois suivant
  const jours = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  const age = (naiss, s) => { // {a, m} révolus
    const n = D(naiss), d = D(s); let m = (d.getUTCFullYear() - n.getUTCFullYear()) * 12 + d.getUTCMonth() - n.getUTCMonth();
    if (d.getUTCDate() < n.getUTCDate() && S(d) !== finMois(S(d))) m--; // né le 31 : anniversaire au dernier jour des mois plus courts
    return { a: Math.floor(m / 12), m: ((m % 12) + 12) % 12, mois: m };
  };
  const min = (a, b) => (a < b ? a : b), max = (a, b) => (a > b ? a : b);
  const anneeDe = s => Number(s.slice(0, 4));
  const derniereValeur = (o, an) => { const k = Object.keys(o).map(Number).sort((a, b) => a - b); let v = o[k[0]]; for (const x of k) if (x <= an) v = o[x]; return v; };

  /* ---------- Assurance retraite : âge légal et trimestres (calendrier en vigueur après la LFSS 2026) ---------- */
  function regleBase(naiss) {
    const a = anneeDe(naiss), m = Number(naiss.slice(5, 7));
    let mois, trim;
    if (a <= 1962) { mois = 62 * 12 + 6; trim = 169; }
    else if (a === 1963) { mois = 62 * 12 + 9; trim = 170; }
    else if (a === 1964 || (a === 1965 && m <= 3)) { mois = 62 * 12 + 9; trim = 170; }
    else if (a === 1965) { mois = 63 * 12; trim = 171; }
    else if (a === 1966) { mois = 63 * 12 + 3; trim = 172; }
    else if (a === 1967) { mois = 63 * 12 + 6; trim = 172; }
    else if (a === 1968) { mois = 63 * 12 + 9; trim = 172; }
    else { mois = 64 * 12; trim = 172; }
    return { ageMois: mois, trimestres: trim, date: premierSuivant(plusMois(naiss, mois)), date67: premierSuivant(plusMois(naiss, 67 * 12)) };
  }

  /* ---------- CRPN ---------- */
  // Taux de valorisation des annuités au-delà des 25 meilleures (art. R. 6527-41 du code des transports, b = 0,02)
  function tauxValorisation(ageAns, annuites) {
    const v = 0.4 + 0.02 * Math.max(0, Math.min(55, ageAns) - 50) + 0.04 * Math.max(0, ageAns - 55) + 0.02 * Math.max(0, Math.min(30, annuites) - 25) + 0.04 * Math.max(0, annuites - 30);
    return Math.min(1, v);
  }
  // Salaire indicé quotidien d'une ligne du relevé (francs jusqu'en 2001)
  function salaireIndiceQuotidien(l) {
    if (l.salaire && l.indice && l.jours) return l.salaire / (l.devise === "FRF" ? 6.55957 : 1) / l.indice / l.jours;
    return l.quotidien || 0;
  }
  /* Pension mensuelle brute avant décote. lots : [{ jours, q }] de temps onéreux */
  function pensionCRPN(lots, ageAns, B = BAREMES) {
    const c = B.crpn, TT = lots.reduce((s, l) => s + l.jours, 0);
    if (!TT) return { brut: 0, TT: 0, sqm: 0, TV: 0 };
    const tri = [...lots].sort((a, b) => b.q - a.q); let reste = 9000, s25 = 0, autres = 0;
    for (const l of tri) { const p = Math.min(reste, l.jours); s25 += p * l.q; autres += (l.jours - p) * l.q; reste -= p; }
    const TV = TT > 9000 ? tauxValorisation(ageAns, TT / 360) : 0;
    const sqm = s25 / Math.min(9000, TT), sqmMajore = TT > 9000 ? (s25 + autres * TV) / TT : null, base = sqmMajore ?? sqm;
    // Deux tranches : jusqu'à 4 plafonds à 1,85 %, au-delà à 1,40 %
    const lim = 4 * derniereValeur(B.pass, c.ivscAnnee) / 360 / c.ivsc;
    const val = Math.min(base, lim) * c.taux1 + Math.max(0, base - lim) * c.taux2;
    let brut = val * TT * c.ivsc / 12;
    const talon = TT >= 9000 ? c.talonJour * TT : 0, auTalon = talon > brut;
    if (auTalon) brut = talon;
    return { brut, TT, sqm, sqmMajore, TV, s25, autres, auTalon, talon };
  }

  /* Carrière CRPN projetée jusqu'au départ */
  function carriereCRPN(d, depart, B = BAREMES) {
    const c = d.crpn || {}, lots = []; let TG = 0, TE = 0, fin = null, source = "";
    const TO = (c.lignes || []).filter(l => l.type === "TO");
    const joursTO = TO.reduce((s, l) => s + l.jours, 0);
    // Relevé incomplet (page manquante) : la notification, qui porte le total, sert de base
    if (TO.length && !(c.onereux > joursTO + 1 && c.sqm)) {
      source = "releve";
      for (const l of c.lignes) {
        if (l.type === "TO") lots.push({ jours: l.jours, q: salaireIndiceQuotidien(l), an: anneeDe(l.au) }); else if (l.type === "TE") TE += l.jours; else TG += l.jours;
        fin = fin ? max(fin, l.au) : l.au;
      }
      fin = `${anneeDe(fin)}-12-31`; // le relevé est arrêté à la fin de la dernière année déclarée
    } else if (c.onereux) {
      source = "notification";
      fin = c.arreteAu || `${(c.valeur || B.crpn.ivscAnnee) - 1}-12-31`; TG = c.gratuit || 0;
      const ivsc = c.indice || B.crpn.ivsc, q = c.sqm || (c.pension || 0) * 12 / B.crpn.taux1 / ivsc / c.onereux;
      if (c.onereux <= 9000) lots.push({ jours: c.onereux, q });
      else {
        lots.push({ jours: 9000, q });
        const TV = tauxValorisation(age(d.naissance, c.date || fin).mois / 12, c.onereux / 360), r = c.onereux - 9000;
        const q2 = c.sqmMajore ? Math.max(0, (c.sqmMajore * c.onereux - 9000 * q) / TV / r) : q * 0.85;
        lots.push({ jours: r, q: q2 });
      }
    }
    if (!fin) return { lots, TG, source: "", fin: null, joursProjetes: 0, TO: 0 };
    const avantTO = lots.reduce((s, l) => s + l.jours, 0), TGavant = TG;
    // Projection : 360 jours par an, répartis selon le temps de travail
    const quot = (d.quotite || 100) / 100, sal = Number(d.salaireAnnuel) || 0;
    let debut = plusJours(fin, 1), joursProjetes = 0;
    while (debut <= depart) {
      const f = min(`${anneeDe(debut)}-12-31`, depart), m = (Number(f.slice(5, 7)) - Number(debut.slice(5, 7))) + (f === finMois(f) ? 1 : 0), j = Math.max(0, m * 30);
      if (j) { lots.push({ jours: j * quot, q: sal / (360 * quot) / B.crpn.ivsc, an: anneeDe(debut), projete: true }); TG += j * (1 - quot); joursProjetes += j; }
      debut = plusJours(f, 1);
    }
    return { lots, TG, europeen: TE || c.europeen || 0, source, fin, joursProjetes, TO: lots.reduce((s, l) => s + l.jours, 0), TOavant: avantTO, TGavant };
  }

  // Annuités à réunir pour une pension sans décote
  function annuitesRequises(naiss, ageAns, B = BAREMES) {
    if (ageAns >= 60) return 0;
    const a = anneeDe(naiss);
    if (a < 1971 && ageAns >= 55) return B.crpn.annuitesRef[Math.max(1962, a)];
    return 30;
  }

  function droitsCRPN(d, depart, B = BAREMES) {
    const car = carriereCRPN(d, depart, B), effet0 = plusJours(depart, 1), ag = age(d.naissance, effet0), a = ag.mois / 12, annuites = (car.TO + car.TG + (car.europeen || 0)) / 360;
    let effet = effet0, ageEffet = a, reportee = false;
    if (a < 50 || (a < 60 && annuites < 20)) { effet = premierSuivant(plusMois(d.naissance, a < 50 && annuites >= 20 ? 600 : 720)); ageEffet = age(d.naissance, effet).mois / 12; reportee = true; }
    const ref = annuitesRequises(d.naissance, ageEffet, B), manque = Math.max(0, ref - annuites), tauxDecote = Math.min(1, Math.round(manque * 100) / 100 * B.crpn.decoteParAnnuite);
    const p = pensionCRPN(car.lots, ageEffet, B), k = 1 - tauxDecote, pmss = derniereValeur(B.pmss, anneeDe(effet)), ann25 = Math.min(25, car.TO / 360);
    const forcee = Number(d.pensionForcee) > 0 && depart === d.depart;
    const pension = forcee ? Number(d.pensionForcee) : p.brut * k;
    const majPossible = tauxDecote === 0 && annuites >= 20;
    const majoration = majPossible ? pmss * B.crpn.majoration * ann25 : 0;
    const bonification = (d.enfants || 0) >= 3 ? pmss * B.crpn.bonification * ann25 * k : 0;
    // Date à laquelle les annuités de référence sont atteintes (en continuant au même rythme)
    const cible = annuitesRequises(d.naissance, 55, B) * 360, actuel = car.TOavant + car.TGavant + (car.europeen || 0);
    const dateRef = car.fin ? (actuel >= cible ? null : plusJours(car.fin, Math.ceil((cible - actuel) / 360 * 365.25))) : null;
    // Date du taux plein à 30 annuités : 10 800 jours validés, puis 1er du mois suivant
    let date30 = null, reste30 = 0;
    if (car.fin && actuel < 10800) { let an = car.fin; reste30 = Math.round(10800 - actuel); while (reste30 > 360) { an = `${anneeDe(an) + 1}-12-31`; reste30 -= 360; } date30 = plusJours(finMois(plusJours(plusMois(an, Math.floor(reste30 / 30)), reste30 % 30)), 1); }
    return { ...car, annuites, effet, ageEffet, reportee, ref, manque, tauxDecote, avantDecote: p.brut, calcul: p, forcee, pension, majoration, majPossible, bonification, pmss, ann25, dateRef, date30, reste30, joursActuels: actuel };
  }

  /* ---------- Indemnité de départ ---------- */
  function anciennete(d, s) { return d.embauche ? Math.max(0, age(d.embauche, s).mois / 12) : 0; }
  function indemniteDepart(d, depart, B = BAREMES) {
    const ag = age(d.naissance, depart), salMois = (Number(d.salaireAnnuel) || 0) / 12;
    const anc = anciennete(d, depart);
    const legale = salMois * (Math.min(10, anc) / 4 + Math.max(0, anc - 10) / 3);
    if (Number(d.primeForcee) > 0 && depart === d.depart) { const m = Number(d.primeForcee), an = Number(d.salaireAnnuel) || 0, ex = ag.a < 55 ? 0 : Math.max(legale, m / 2, Math.min(an * 2, 6 * derniereValeur(B.pass, anneeDe(depart)))); return { type: "saisie", montant: m, mois: salMois ? m / salMois : 0, valeurMois: salMois, legale, exoneree: ex, imposable: Math.max(0, m - ex), salMois }; }
    if (ag.a < 55) return { montant: 0, motif: "Avant 55 ans : pas de chômage, et indemnité entièrement imposable. Son montant est à demander à la gestion.", legale: 0, mois: 0 };
    // Tranches d'âge Air France : le jour anniversaire appartient encore à la tranche précédente
    const jourJ = plusMois(d.naissance, ag.a * 12) === depart && ag.a > 55, tr = jourJ ? ag.a - 1 : ag.a, transitoire = !d.embauche || d.embauche < "2022-12-20";
    let r;
    if (tr < 60 && transitoire) {
      const d56 = plusMois(d.naissance, 56 * 12), ref = `${d56.slice(0, 7)}-01`, anc56 = d.anciennete56 ? Number(d.anciennete56) : anciennete(d, min(ref, depart));
      const abat = 0.05 * (tr - 55), base = Math.min(12, anc56) + anc56 * 4 / 27, mois = Math.round(base * (1 - abat) * 100) / 100;
      const g = (B.primeMois[d.emploi] || {})[d.classe], vm = Number(d.valeurMois) || (g ? g[Math.min(10, Math.max(1, Number(d.echelon) || 1)) - 1] : 0);
      r = { type: "avant60", anc56, abattement: abat, base, mois, valeurMois: vm, montant: mois * vm };
    } else {
      const mois = Math.round((Math.min(7, anc * 7 / 30) + (tr >= 60 ? 2 : 0)) * 100) / 100, vm = Number(d.valeurMoisReel) || salMois;
      r = { type: tr >= 60 ? "apres60" : "embauche2022", anc, mois, valeurMois: vm, montant: mois * vm };
    }
    const annuel = Number(d.salaireAnnuel) || 0;
    r.legale = legale; r.exoneree = Math.max(legale, r.montant / 2, Math.min(annuel * 2, 6 * derniereValeur(B.pass, anneeDe(depart)))); r.imposable = Math.max(0, r.montant - r.exoneree);
    r.salMois = salMois;
    return r;
  }

  /* ---------- Chômage (France Travail) ---------- */
  function chomage(d, depart, prime, crpn, base, B = BAREMES) {
    const ag = age(d.naissance, depart), A = B.are, moyenne = Number(d.brut36) || 0;
    if (d.chomage === false) return { ouvert: false, motif: "Scénario sans inscription à France Travail." };
    if (ag.a < 55) return { ouvert: false, motif: "Départ avant 55 ans : démission, pas d'allocation chômage." };
    if (!moyenne) return { ouvert: false, motif: "Salaire brut moyen des 36 derniers mois à renseigner." };
    const sjr = moyenne * 36 / 1095, jour = Math.min(Math.max(A.taux * sjr, A.taux2 * sjr + A.fixe, A.plancher), A.plafondSJR * sjr);
    const supra = Math.max(0, prime.montant - prime.legale), calcule = Math.min(A.differeMax, Math.floor(supra / A.diviseur));
    // Règle retenue au stage : une indemnité de plus de 6 mois de salaire entraîne le différé maximal
    const max6 = prime.mois > 6 || !prime.montant, specifique = d.differe !== "" && d.differe !== undefined && d.differe !== null ? Math.min(A.differeMax, Number(d.differe)) : max6 ? A.differeMax : calcule;
    const cp = Math.min(A.cpMax, Number(d.joursCP) || 0), carence = specifique + cp + A.attente;
    const debut = plusJours(depart, 1 + carence), duree = ag.a >= 57 ? A.jours57 : A.jours55, finTheorique = plusJours(debut, duree);
    return { ouvert: true, sjr, jour, supra, calcule, specifique, cp, attente: A.attente, carence, debut, duree, finTheorique, fin: finTheorique, mensuelBrut: jour * 30 };
  }
  /* ---------- Prélèvements sociaux ---------- */
  function prelevements(d, B = BAREMES) {
    const C = B.csg; let csg = 0.083, source = "Taux normal par défaut";
    if (d.csg !== undefined && d.csg !== "" && d.csg !== "auto") { csg = Number(d.csg); source = "Taux choisi"; }
    else if (d.rfr !== undefined && d.rfr !== "" && d.rfr !== null) { csg = 0; const p = Math.max(1, Number(d.parts) || 1); for (const [t, s, pas] of C.seuils) if (Number(d.rfr) >= s + pas * (p - 1)) csg = t; source = "D'après le revenu fiscal de référence"; }
    const crds = csg ? C.crds : 0, casa = csg >= 0.066 ? C.casa : 0, maladie = csg ? C.maladie : 0;
    return { csg, crds, casa, maladie, source, cnav: csg + crds + casa, crpn: csg + crds + casa + maladie, areCSG: csg === 0 ? 0 : csg === 0.038 ? 0.038 : 0.062, areCRDS: crds };
  }

  // Allocation mensuelle après déduction de la pension CRPN (hors majoration)
  function areMensuelle(ch, pensionNette, ageAns, B = BAREMES, pr = prelevements({}, B)) {
    const t = ageAns >= 60 ? 0.75 : ageAns >= 55 ? 0.5 : 0.25, plancher = B.are.plancher * 30;
    const brut = Math.max(Math.min(plancher, ch.mensuelBrut), ch.mensuelBrut - t * pensionNette), auPlancher = brut <= plancher + 0.01;
    // Retenues, par jour : 3 % du salaire de référence (sans passer sous le minimum), puis CSG et CRDS (sans passer sous 61 €)
    const A = B.are, j = brut / 30, retraite = Math.min(A.retraite * ch.sjr, Math.max(0, j - A.plancher)), ap = j - retraite, csg = Math.min(ap * A.assiette * pr.areCSG, Math.max(0, ap - A.seuilCSG)), crds = Math.min(ap * A.assiette * pr.areCRDS, Math.max(0, ap - csg - A.seuilCSG));
    return { taux: t, brut, retraite: retraite * 30, csg: csg * 30, crds: crds * 30, net: (ap - csg - crds) * 30, auPlancher };
  }

  /* ---------- Trimestres : années civiles, 4 au plus par an ---------- */
  function trimestresA(d, date, depart, ch, B = BAREMES) {
    const c = d.cnav || {}; let total = (Number(c.trimestres) || 0) + (Number(d.trimEnfants) || 0) + (Number(d.trimMilitaires) || 0);
    let an = anneeDe(c.arreteAu || `${B.crpn.ivscAnnee}-01-01`); const parAn = [], anFin = anneeDe(date);
    let travail = 0, cho = 0;
    for (; an <= anFin; an++) {
      const finPer = an === anFin ? date : `${an + 1}-01-01`, deb = `${an}-01-01`;
      if (finPer <= deb) break;
      const jT = Math.max(0, jours(deb, min(finPer, plusJours(depart, 1))));
      let t = Math.min(4, Math.floor((Number(d.salaireAnnuel) || 0) * jT / 365 / B.cnav.trimSalaire)); const tT = t;
      if (ch && ch.ouvert) { const jC = Math.max(0, jours(max(deb, ch.debut), min(finPer, ch.fin))); t = Math.min(4, t + Math.floor(jC / 50)); }
      if (an === anFin) t = Math.min(t, Math.floor(Number(date.slice(5, 7)) - 1) / 3 | 0);
      travail += Math.min(t, tT); cho += Math.max(0, t - tT); total += t; if (t) parAn.push({ an, t });
    }
    return { total, travail, chomage: cho, parAn };
  }

  /* Salaire annuel moyen : meilleures années, plafonnées et revalorisées */
  function salaireAnnuelMoyen(d, depart, B = BAREMES) {
    if (Number(d.sam) > 0) return { sam: Number(d.sam), source: "saisi", annees: 0 };
    const par = {};
    for (const l of (d.crpn && d.crpn.lignes) || []) if (l.type === "TO" && l.salaire) par[anneeDe(l.au)] = (par[anneeDe(l.au)] || 0) + l.salaire / (l.devise === "FRF" ? 6.55957 : 1);
    // Cumuls bruts Sécurité sociale connus : ils priment, et tiennent déjà compte de l'abattement DFS
    const connus = new Set(); for (const x of (d.cnav && d.cnav.salaires) || []) { par[x.an] = x.montant; connus.add(Number(x.an)); }
    const derniere = Math.max(0, ...Object.keys(par).map(Number)); if (!derniere) return { sam: 0, source: "", annees: 0 };
    for (let a = derniere + 1; a <= anneeDe(depart); a++) par[a] = (Number(d.salaireAnnuel) || 0) * (a === anneeDe(depart) ? Number(depart.slice(5, 7)) / 12 : 1);
    const coef = an => { if (an >= 2026) return 1; if (B.cnav.coef[an]) return B.cnav.coef[an]; let k = B.cnav.coef[2001]; for (let a = an + 1; a <= 2001; a++) k *= B.cnav.reval[a] || 1.03; return k; };
    const detail = Object.entries(par).map(([a, s]) => { a = Number(a); const ab = connus.has(a) || d.dfs === "non" ? 0 : Math.min(s * B.dfs.taux, B.dfs.plafond), pass = derniereValeur(B.pass, a), brut = s - ab, utilise = Math.min(brut, pass); return { an: a, pass, brut, utilise, coef: coef(a), revalorise: utilise * coef(a), connu: connus.has(a), projete: a > derniere }; });
    const vals = detail.map(x => x.revalorise).filter(x => x > 0).sort((x, y) => y - x);
    const nb = Number(d.trimEnfants) > 0 ? ((d.enfants || 0) >= 2 ? 23 : 24) : 25, pris = vals.slice(0, nb);
    return { sam: Math.min(pris.reduce((s, x) => s + x, 0) / pris.length, derniereValeur(B.pass, 2027)), source: "estime", annees: pris.length, nb, detail, connus: connus.size };
  }
  function pensionBase(d, date, trim, sam, regle, B = BAREMES) {
    const pr = prelevements(d, B), moisAvant67 = Math.max(0, age(date, regle.date67).mois), manque = Math.max(0, Math.min(20, Math.max(0, regle.trimestres - trim), Math.ceil(moisAvant67 / 3)));
    const taux = 0.5 - manque * B.cnav.decoteTrim, prorata = Math.min(1, trim / regle.trimestres);
    let an = Math.min(sam * taux, derniereValeur(B.pass, 2027) * 0.5) * prorata; if ((d.enfants || 0) >= 3) an *= 1.1;
    return { date, trim, manque, taux, prorata, mensuel: an / 12, net: an / 12 * (1 - pr.cnav) };
  }

  /* ---------- Scénario complet ---------- */
  function scenario(d, depart, B = BAREMES) {
    const regle = regleBase(d.naissance), crpn = droitsCRPN(d, depart, B), prime = indemniteDepart(d, depart, B), ch = chomage(d, depart, prime, crpn, regle, B);
    const effet = plusJours(depart, 1), pr = prelevements(d, B), k = 1 - pr.crpn, kb = 1 - pr.cnav, d55 = premierSuivant(plusMois(d.naissance, 660)), ageDep = age(d.naissance, depart), d60 = plusMois(d.naissance, 720), d62 = premierSuivant(plusMois(d.naissance, 744));
    // Taux plein : première date, à partir de l'âge légal, où les trimestres sont réunis (67 ans au plus tard)
    const depTot = max(regle.date, effet);
    let datePlein = regle.date67;
    { let s = depTot; while (s < regle.date67) { if (trimestresA(d, s, depart, ch, B).total >= regle.trimestres) { datePlein = s; break; } s = plusMois(s, 1); } if (s > regle.date67) datePlein = s; }
    if (ch.ouvert) { if (ch.debut >= datePlein) { ch.ouvert = false; ch.motif = "Retraite à taux plein ouverte avant le début de l'indemnisation."; } else if (ch.fin > datePlein) { ch.fin = datePlein; ch.ecourte = true; } }
    const finCh = ch.ouvert ? ch.fin : effet, tFin = trimestresA(d, finCh, depart, ch, B), enfT = regle.trimestres;
    // Mesure 2 : majoration doublée dès 62 ans, après le chômage, avec tous ses trimestres
    const debM2 = max(d62, finCh); let m2 = { ouverte: false }, m3 = { ouverte: false };
    const tM2 = trimestresA(d, debM2, depart, ch, B).total;
    if (d.carriereLongue) m2.motif = "Carrière longue : mesure 2 non accessible.";
    else if (!crpn.majPossible) m2.motif = "Majoration non ouverte (décote ou moins de 20 annuités).";
    else if (debM2 >= regle.date) m2.motif = "Le chômage se termine après l'âge légal.";
    else if (tM2 < enfT) m2.motif = `${tM2} trimestres sur ${enfT} à cette date.`;
    else { const total = Math.min(2 * crpn.majoration, 0.4 * crpn.pmss); m2 = { ouverte: true, debut: debM2, fin: regle.date, total, supplement: total - crpn.majoration }; }
    // Mesure 3 : départ à partir de 60 ans, après épuisement du chômage, tant qu'il manque des trimestres
    if (ageDep.a < 60) m3.motif = "Réservée aux départs à partir de 60 ans.";
    else if (!ch.ouvert || ch.ecourte) m3.motif = "Versée uniquement après épuisement des droits au chômage.";
    else if (crpn.annuites < 20 || crpn.TO < 12 * 360) m3.motif = "20 annuités nécessaires, dont 12 cotisées.";
    else if (tFin.total >= enfT) m3.motif = "Tous les trimestres sont réunis : la mesure 2 s'applique.";
    else { const mt = Math.min(0.5 * (Number(d.brut36) || 0), 0.5 * crpn.pmss); m3 = { ouverte: true, debut: finCh, fin: datePlein, montant: mt }; if (m3.fin <= m3.debut) m3 = { ouverte: false, motif: "Taux plein atteint avant la fin du chômage." }; }
    // Retraite de base : à l'âge légal, sauf mesure 3 (taux plein) ou choix contraire
    const choix = d.choixBase || "auto";
    let dateBase = choix === "legal" ? depTot : choix === "plein" ? max(datePlein, effet) : m3.ouverte ? max(m3.fin, depTot) : depTot;
    if (ch.ouvert && dateBase < ch.fin) { if (choix === "auto") dateBase = max(dateBase, premierSuivant(ch.fin)); else ch.fin = max(ch.debut, dateBase); }
    if (m3.ouverte && dateBase < m3.fin) m3.fin = max(m3.debut, dateBase);
    const sam = salaireAnnuelMoyen(d, depart, B), tBase = trimestresA(d, dateBase, depart, ch, B);
    const basePens = pensionBase(d, dateBase, tBase.total, sam.sam, regle, B); basePens.detailTrim = tBase;
    if (Number(d.baseForcee) > 0 && depart === d.depart) { basePens.mensuel = Number(d.baseForcee); basePens.net = basePens.mensuel * kb; basePens.forcee = true; }
    const base67 = pensionBase(d, max(regle.date67, effet), trimestresA(d, max(regle.date67, effet), depart, ch, B).total, sam.sam, regle, B);

    // Découpage en phases
    const bornes = new Set([effet, dateBase]); const ajoute = x => { if (x && x > effet && x < dateBase) bornes.add(x); };
    ajoute(crpn.effet); ajoute(regle.date); if (crpn.majPossible) ajoute(d55);
    if (ch.ouvert) { ajoute(ch.debut); ajoute(ch.fin); if (d60 > ch.debut && d60 < ch.fin) ajoute(d60); }
    if (m2.ouverte) ajoute(m2.debut); if (m3.ouverte) { ajoute(m3.debut); ajoute(m3.fin); }
    const bs = [...bornes].sort(), phases = [];
    const autres = (Number(d.agirc) || 0) + (Number(d.ircantec) || 0);
    bs.forEach((deb, i) => {
      const fin = bs[i + 1] || null, a = age(d.naissance, deb).mois / 12, el = [], ajoutEl = (cle, brut, net) => { if (brut > 0.5) el.push({ cle, brut, net: net ?? brut * k }); };
      const enCRPN = deb >= crpn.effet, enCh = ch.ouvert && deb >= ch.debut && deb < ch.fin, enM3 = m3.ouverte && deb >= m3.debut && deb < m3.fin, enM2 = m2.ouverte && deb >= m2.debut && deb < m2.fin;
      if (enCRPN) {
        ajoutEl("crpn", crpn.pension); ajoutEl("bonif", crpn.bonification, crpn.bonification * kb);
        if (a >= 55 && deb < regle.date && !(enM3 && m3.montant > crpn.majoration)) { ajoutEl("maj", crpn.majoration); if (enM2) ajoutEl("m2", m2.supplement); }
        if (enM3 && (deb >= regle.date || m3.montant > crpn.majoration)) ajoutEl("m3", m3.montant);
      }
      let are = null;
      if (enCh) { are = areMensuelle(ch, enCRPN ? crpn.pension * k + crpn.bonification * kb : 0, a, B, pr); ajoutEl("are", are.brut, are.net); }
      if (deb >= dateBase) { ajoutEl("base", basePens.mensuel, basePens.net); if (autres) ajoutEl("autres", autres, autres * kb); }
      const nom = deb >= dateBase ? "Retraite" : enCh ? (are.taux === 0.75 ? "Chômage après 60 ans" : "Chômage") : ch.ouvert && deb < ch.debut ? "Carence" : enM3 ? "Mesure 3" : enM2 ? "Mesure 2" : ch.ouvert ? "Après le chômage" : "CRPN seule";
      const pre = phases[phases.length - 1];
      if (pre && pre.nom === nom && pre.elements.length === el.length && pre.elements.every((x, j) => x.cle === el[j].cle && Math.abs(x.net - el[j].net) < 0.01)) { pre.fin = fin; return; }
      phases.push({ nom, debut: deb, fin, age: age(d.naissance, deb), elements: el, are, brut: el.reduce((s, x) => s + x.brut, 0), net: el.reduce((s, x) => s + x.net, 0) });
    });
    return { depart, effet, ageDepart: ageDep, regle, crpn, prime, chomage: ch, m2, m3, datePlein, dateBase, base: basePens, base67, sam, trimFinChomage: tFin, phases, autres, prelevements: pr };
  }

  // Dernier jour du mois au cours duquel l'âge est atteint
  const departA = (naiss, ans) => finMois(plusMois(naiss, ans * 12));

  /* Points d'attention du dossier */
  function alertes(d, r, B = BAREMES) {
    const L = [], c = d.crpn || {}, n = d.cnav || {}, R = r.regle, add = (t, s) => L.push({ titre: t, detail: s });
    if (!r.crpn.source && !r.crpn.forcee) add("Relevé CRPN absent", "La pension CRPN n'est pas calculée : déposez le relevé de carrière CRPN ou saisissez le montant d'une simulation.");
    if (c.onereux && (c.lignes || []).length) {
      const so = c.lignes.filter(l => l.type === "TO").reduce((s, l) => s + l.jours, 0), tg = c.lignes.filter(l => l.type !== "TO").reduce((s, l) => s + l.jours, 0);
      if (Math.abs(so - c.onereux) > 1) add("Relevé et notification CRPN différents", `Le relevé totalise ${so} jours onéreux, la notification ${c.onereux}. Une page du relevé manque peut-être, ou les deux documents n'ont pas la même date.${so < c.onereux && c.sqm ? " Le calcul utilise la notification." : ""}`);
      else if (c.gratuit !== undefined && Math.abs(tg - c.gratuit) > 1) add("Temps gratuit différent", `Le relevé totalise ${tg} jours gratuits, la notification ${c.gratuit}.`);
    }
    if (r.crpn.fin && r.crpn.source === "releve" && Number(r.crpn.fin.slice(0, 4)) < Number((d.rdv || r.depart).slice(0, 4)) - 2) add("Relevé CRPN ancien ou incomplet", `Il s'arrête en ${r.crpn.fin.slice(0, 4)} : les années suivantes sont estimées avec le salaire actuel.`);
    const ans = {}; (c.lignes || []).forEach(l => { const a = anneeDe(l.au); ans[a] = (ans[a] || 0) + l.jours; });
    const cles = Object.keys(ans).map(Number).sort((a, b) => a - b);
    if (cles.length > 2) {
      const trous = []; for (let a = cles[0] + 1; a < cles[cles.length - 1]; a++) if (!ans[a]) trous.push(a);
      const inc = cles.slice(1, -1).filter(a => ans[a] < 355);
      if (trous.length) add("Années absentes du relevé CRPN", `${trous.join(", ")} : à vérifier (congé sans solde, congé parental, oubli de déclaration).`);
      if (inc.length) add("Années CRPN incomplètes", inc.map(a => `${a} (${Math.round(ans[a])} j)`).join(", ") + " : moins de 360 jours validés.");
    }
    if (c.liquideTA) add("Droits déjà ouverts en temps alterné", "La pension finale combine la part liquidée en TA et la part restante : reportez le montant de la simulation CRPN dans « Pension CRPN selon simulation ».");
    if (r.prime.motif) add("Départ avant 55 ans", r.prime.motif);
    if (r.crpn.source && !r.crpn.forcee && !r.crpn.calcul.sqm) add("Pension CRPN à renseigner", "Les annuités sont connues, pas les salaires : déposez le relevé ou la notification CRPN, ou saisissez le montant d'une simulation.");
    if (d.nbMoisSalaires && d.nbMoisSalaires < 36 && r.chomage.ouvert) add("Salaires pour le chômage", `Moyenne calculée sur ${d.nbMoisSalaires} mois : France Travail en retient 36.`);
    if (!d.trimEnfants && d.enfants > 0) add("Trimestres enfants", "Aucun trimestre enfant n'est ajouté : vérifier s'ils figurent déjà au relevé et à qui ils sont attribués.");
    if (r.crpn.reportee) add("Pension CRPN différée", `Moins de 20 annuités au départ, ou départ trop tôt : la pension s'ouvre le ${r.crpn.effet.split("-").reverse().join("/")}.`);
    if (r.crpn.tauxDecote > 0) add("Décote CRPN", `${r.crpn.annuites.toFixed(2).replace(".", ",")} annuités au départ pour ${r.crpn.ref} requises : pension réduite de ${(r.crpn.tauxDecote * 100).toFixed(1).replace(".", ",")} % à vie, et pas de majoration.`);
    if (n.requis && n.requis !== R.trimestres) add("Trimestres requis", `Le relevé indique ${n.requis} trimestres ; le calendrier en vigueur en prévoit ${R.trimestres} pour cette date de naissance.`);
    if (!n.trimestres) add("Relevé de carrière absent", "Le nombre de trimestres n'est pas renseigné : la retraite de base n'est pas fiable.");
    if (r.base.manque > 0) add("Retraite de base avec décote", `Il manque ${r.regle.trimestres - r.base.trim} trimestres au ${r.dateBase.split("-").reverse().join("/")} : taux de ${(r.base.taux * 100).toFixed(2).replace(".", ",")} % au lieu de 50 %.`);
    if (r.prime.type === "avant60" && !r.prime.valeurMois) add("Indemnité de départ", "Valeur du mois à renseigner (emploi, classe et échelon, ou montant pour les cadres).");
    if (r.prime.montant && !d.embauche && !d.anciennete56) add("Ancienneté", "Date d'entrée chez Air France à renseigner.");
    if (r.prime.montant > 0) { const p2 = 2 * derniereValeur(B.pass, anneeDe(r.depart)); if (r.prime.montant > p2) add("Indemnité soumise en partie à cotisations", `Au-delà de 2 plafonds annuels (${p2} €).`); }
    if (r.sam.source === "estime" && r.sam.annees < r.sam.nb) add("Salaire annuel moyen", `Calculé sur ${r.sam.annees} années connues : les salaires antérieurs à la carrière de navigant ne sont pas dans le relevé CRPN.`);
    return L;
  }

  /* ---------- Meilleure date et simulations ----------
   * Chaque fin de mois possible, de 55 à 65 ans, est calculée. Repère : tout ce que le départ rapporte jusqu'à un âge donné
   * (indemnité, chômage, CRPN, retraite de base), hors salaires ou avec. À moins de 0,5 % d'écart, la date la plus proche l'emporte. */
  const NET_SALAIRE = 0.78, EQUIVALENT = 0.995;
  function cumul(d, r, debut, horizon) {
    let droits = r.prime.montant || 0; const lim = plusMois(d.naissance, horizon * 12);
    for (const p of r.phases) { const f = p.fin && p.fin < lim ? p.fin : lim; if (p.debut < lim) droits += p.net * jours(p.debut, f) / 30.4375; }
    const salaires = Math.max(0, jours(debut, r.depart)) / 30.4375 * (Number(d.salaireAnnuel) || 0) / 12 * NET_SALAIRE;
    return { droits, salaires, total: droits + salaires };
  }
  const eu = x => `${Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0€`, fr1 = x => (Math.round(x * 10) / 10).toString().replace(".", ","), jma = s => s.split("-").reverse().join("/");
  const moisSuivant = s => finMois(plusJours(s, 1)), moisAvant = s => plusJours(`${s.slice(0, 7)}-01`, -1);
  /* Ce qui distingue une date : comparaison avec le mois d'avant et le mois d'après */
  function raisons(d, r, B = BAREMES) {
    const pour = [], contre = [], x = r.depart, av = scenario(d, moisAvant(x), B), ap = scenario(d, moisSuivant(x), B), a = r.ageDepart, h = r.chomage, ref = annuitesRequises(d.naissance, 55, B), P = r.prime;
    const premier = age(d.naissance, moisAvant(x)).a < 55, apres60 = P.type === "apres60" || (P.type === "saisie" && a.a >= 60);
    if (premier) pour.push("Limite d'âge de 55 ans du code des transports : premier départ ouvrant droit à l'indemnité et au chômage.");
    if (P.type === "avant60" && ap.prime.montant < P.montant - 500) pour.push(`Dernier mois avant la baisse de l'indemnité : ${eu(P.montant)}, contre ${eu(ap.prime.montant)} le mois suivant.`);
    if (r.crpn.majPossible && !av.crpn.majPossible && !premier) pour.push(a.a >= 60 ? "Pension CRPN sans décote à partir de 60 ans, majoration ouverte." : `${ref} annuités CRPN atteintes : plus de décote, majoration ouverte.`);
    else if (r.crpn.majPossible) pour.push(`Pension CRPN sans décote${a.a >= 60 && r.crpn.annuites < ref ? " : l'âge de 60 ans suffit" : ""}${r.effet < r.regle.date ? ", majoration ouverte" : ""}.`);
    if (h.ouvert && h.duree === B.are.jours57 && av.chomage.ouvert && av.chomage.duree === B.are.jours55) pour.push("Chômage de 27 mois à partir de 57 ans, au lieu de 22,5 mois.");
    if (r.m2.ouverte) pour.push(`Mesure 2 accessible${av.m2.ouverte || premier ? "" : " à partir de cette date"} : ${eu(r.m2.supplement)} brut de plus par mois, du ${jma(r.m2.debut)} au ${jma(r.m2.fin)}.`);
    if (r.m3.ouverte) pour.push(`Mesure 3 accessible, réservée aux départs à partir de 60 ans : ${eu(r.m3.montant)} brut par mois après le chômage.`);
    if (!r.base.manque && r.base.trim < r.regle.trimestres) pour.push(`Retraite de base sans décote, demandée le ${jma(r.dateBase)}.`);
    else if (!r.base.manque) pour.push(av.base.manque && !premier ? `Les ${r.regle.trimestres} trimestres sont réunis : plus de décote sur la retraite de base.` : "Retraite de base sans décote.");
    if (apres60) {
      let y = `${x.slice(0, 7)}-01`; const lim = plusMois(d.naissance, 720); y = moisAvant(`${lim.slice(0, 7)}-01`); const m = indemniteDepart(d, y, B);
      if (m.montant > P.montant + 500 && P.type !== "saisie") contre.push(`Indemnité calculée autrement à partir de 60 ans : ${eu(P.montant)}, contre ${eu(m.montant)} juste avant.`);
    }
    if (r.crpn.tauxDecote) contre.push(`Décote CRPN de ${fr1(r.crpn.tauxDecote * 100)} % à vie et pas de majoration${r.crpn.date30 && r.crpn.date30 > x && ref === 30 ? ` : 30 annuités le ${jma(r.crpn.date30)}` : ""}.`);
    if (r.crpn.reportee) contre.push(`Pension CRPN versée seulement à partir du ${jma(r.crpn.effet)}.`);
    if (h.ouvert) { if (h.ecourte) contre.push(`Chômage écourté : il s'arrête le ${jma(h.fin)}, au taux plein.`); else if (h.duree === B.are.jours55) contre.push("Chômage limité à 22,5 mois : 27 mois à partir de 57 ans."); if (a.a >= 60) contre.push("Chômage réduit de 75 % de la pension CRPN nette dès le début, au lieu de 50 % avant 60 ans."); }
    else contre.push(h.motif);
    if (r.base.manque) contre.push(`Il manque ${r.regle.trimestres - r.base.trim} trimestres : retraite de base réduite, sauf attente du taux plein.`);
    if (P.imposable > 0) contre.push(`${eu(P.imposable)} d'indemnité soumis à l'impôt.`); else if (P.montant) pour.push("Indemnité non soumise à l'impôt sur le revenu.");
    return { pour, contre };
  }
  function optimiser(d, o = {}, B = BAREMES) {
    const horizon = Number(o.horizon) || 85, critere = o.critere === "total" ? "total" : "droits", c = { ...d, pensionForcee: "", baseForcee: "", primeForcee: "", depart: "" };
    const tot = max(finMois(plusMois(o.debut || d.rdv, 5)), departA(d.naissance, 55)), fin = departA(d.naissance, 65);
    if (tot > fin) return { motif: "Le départ a lieu au plus tard à 65 ans : il n'y a plus de date à comparer." };
    const points = []; for (let x = tot; x <= fin; x = moisSuivant(x)) { const r = scenario(c, x, B); if (!r.crpn.source || !r.crpn.calcul.sqm) return { motif: "Déposez le relevé de carrière ou la notification CRPN : sans les salaires de carrière, la pension ne peut pas être calculée à chaque date." }; points.push({ depart: x, age: r.ageDepart, avant60: r.prime.type !== "apres60", ...cumul(c, r, tot, horizon) }); }
    const meilleure = L => { const m = Math.max(...L.map(p => p[critere])); return L.find(p => p[critere] >= m * EQUIVALENT); }; // points dans l'ordre des dates
    const tard = (p, n) => points.filter(q => q.depart >= finMois(plusMois(p.depart, n))), p1 = points[0], retenus = [{ nom: "Au plus tôt", p: p1 }], G = points.filter(p => p.avant60), S = points.filter(p => !p.avant60);
    const ajoute = (nom, L) => { const l = L.filter(q => !retenus.some(z => z.p === q)); if (l.length) retenus.push({ nom, p: meilleure(l) }); };
    if (G.length > 1) { const b = meilleure(G); if (b !== p1) retenus.push({ nom: "Avant 60 ans", p: b }); else ajoute("Avant 60 ans", tard(p1, 12).filter(p => p.avant60)); }
    if (S.length) { if (retenus.length > 1 || S[0] !== p1) ajoute("À partir de 60 ans", S); else { const b = meilleure(S); ajoute("À partir de 60 ans", b === p1 ? tard(p1, 12) : S); } }
    while (retenus.length < 3) { const n = retenus.length; ajoute("Plus tard", tard(retenus[n - 1].p, 12)); if (retenus.length === n) break; }
    const propose = retenus.reduce((a, b) => (b.p[critere] > a.p[critere] ? b : a)).p.depart;
    const sims = retenus.map((z, i) => { const m = (o.dates || [])[i], x = m && m >= departA(d.naissance, 50) && m <= fin ? m : z.p.depart, r = scenario(d, x, B); return { nom: x === z.p.depart ? z.nom : "Date choisie", depart: x, auto: x === z.p.depart, r, ...cumul(d, r, tot, horizon), ...raisons(d, r, B) }; });
    const haut = Math.max(...sims.map(s => s[critere])); let vu = false; sims.forEach(s => { s.propose = !vu && s[critere] === haut; vu = vu || s.propose; });
    return { points, sims, propose, horizon, critere, debut: tot };
  }

  const API = { optimiser, raisons, cumul, NET_SALAIRE, BAREMES, EMPLOIS, CLASSES, scenario, alertes, regleBase, pensionCRPN, tauxValorisation, salaireIndiceQuotidien, droitsCRPN, indemniteDepart, chomage, areMensuelle, trimestresA, salaireAnnuelMoyen, pensionBase, annuitesRequises, prelevements, departA, age, plusMois, plusJours, finMois, premierSuivant, jours, derniereValeur };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.RET = API;
})(typeof window !== "undefined" ? window : globalThis);
