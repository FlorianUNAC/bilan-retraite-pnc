const test = require("node:test"), assert = require("node:assert/strict"), L = require("../js/lecture.js"), R = require("../js/regles.js");
const P = t => t.trim().split("\n").map(L.plat);
// Lignes au format des documents CRPN et Info Retraite (valeurs d'un document anonymisé, sans identité)
const releve = P(`CAISSE DE RETRAITE DU PERSONNEL NAVIGANT
RELEVE DE CARRIERE Paris, le lundi 09 février 2026
Date de naissance : 12/03/1972
01/01/1999 31/12/1999 TAUX NORMAL TO 279 123 319 123 319 - FRF 28,9190 2,3301
01/01/2002 31/12/2002 TAUX NORMAL TO 348 26 584 26 584 - EUR 28,1537 2,7133
01/01/2010 31/12/2010 TEMPS ALTERNE GRATUIT TG 90 - - - - -
01/01/2017 31/12/2017 TAUX NORMAL TO 330 52 909 52 909 - EUR 32,7441 4,8966`);
test("Relevé de carrière CRPN", () => {
  assert.equal(L.genre(releve), "crpn-releve"); const r = L.lireReleveCRPN(releve);
  assert.equal(r.naissance, "1972-03-12"); assert.equal(r.date, "2026-02-09"); assert.equal(r.lignes.length, 4);
  assert.deepEqual(r.lignes.map(l => [l.type, l.jours, l.salaire]), [["TO", 279, 123319], ["TO", 348, 26584], ["TG", 90, undefined], ["TO", 330, 52909]]);
  assert.ok(r.lignes.every(l => !l.doute)); assert.ok(Math.abs(R.salaireIndiceQuotidien(r.lignes[0]) - 2.3301) < 1e-3);
});
test("Notification de droits CRPN", () => {
  const n = P(`CRPN NOTIFICATION DE DROITS Paris, le lundi 09 février 2026
CUMUL DE VOS TEMPS
(a) Temps onéreux 7 878 jours
(b) Temps gratuit pour le calcul des droits 0 jour
(e) Temps européen 0 jour
(f) Temps gratuit pour les conditions de liquidation 768 jours
CUMUL DE VOS DROITS BRUTS THEORIQUES CRPN VALEUR 2026
(g) Salaire quotidien moyen 3,86064737 € Pension mensuelle 1 831,78 €
(h) Salaire quotidien moyen majoré (i) Majoration 701,14 €
(j) Indice au 01 janvier 2026 39,0668 Bonification 105,17 €`);
  assert.equal(L.genre(n), "crpn-notification"); const r = L.lireNotificationCRPN(n);
  assert.deepEqual([r.onereux, r.gratuit, r.europeen, r.sqm, r.pension, r.majoration, r.bonification, r.indice, r.valeur, r.liquideTA], [7878, 768, 0, 3.86064737, 1831.78, 701.14, 105.17, 39.0668, 2026, false]);
});
test("Notification CRPN en temps alterné : part restant à liquider", () => {
  const r = L.lireNotificationCRPN(P(`Temps onéreux (a) 9 768 jours
Temps gratuit pour les conditions de liquidation (e) 1 701 jours
CUMUL DE VOS DROITS BRUTS THEORIQUES CRPN VALEUR 2024
Pour la partie de vos droits liquidés en TA le 01/11/2022 restant à liquider
Pension mensuelle 2 286,59 € 2 293,52 €
Majoration (i) (versée temporairement sous conditions) 753,06 € 772,80 €
Bonification (3 enfants et plus) 112,96 € 115,92 €
Salaire quotidien moyen (g) 4,18990556 € 4,18990556 €
Salaire quotidien moyen majoré (h) 3,96424353 € 3,97626466 €`));
  assert.deepEqual([r.onereux, r.gratuit, r.pension, r.majoration, r.bonification, r.sqm, r.sqmMajore, r.liquideTA], [9768, 1701, 2293.52, 772.8, 115.92, 4.18990556, 3.97626466, true]);
});
test("Relevé Info Retraite", () => {
  const i = P(`INFO RETRAITE
Relevé de carrière
- 172 trimestres sont requis pour partir à taux plein.
- au 01/01/2025 vous en avez enregistré 136.
Durée par régime Points par régime
1990 3 trim. Agirc-Arrco 8,09 pts
Ircantec 37 pts
L'Assurance retraite 3 trim.
1994 4 trim. Agirc-Arrco 6,18 pts
CRPN 120 jrs(B)`);
  assert.equal(L.genre(i), "info-retraite"); const r = L.lireInfoRetraite(i);
  assert.deepEqual([r.requis, r.trimestres, r.arreteAu, r.ircantec, r.parAn["1990"]], [172, 136, "2025-01-01", 37, 3]); assert.ok(Math.abs(r.agirc - 14.27) < 1e-9);
});
test("Attestation employeur", () => {
  const a = P(`Salaires des 25 derniers mois
01 01/02/2021 28/02/2021 28/02/2021 72.92 heure(s) 78.75 heure(s) 1362.10
35 01/12/2023 31/12/2023 31/12/2023 151.67 heure(s) 6291.29`);
  assert.equal(L.genre(a), "attestation-employeur"); assert.deepEqual(L.lireAttestation(a).mois, { "2021-02": 1362.1, "2023-12": 6291.29 });
  const flou = P("9 01/10/2021 | 31/10/2021 | 81.67 heure(s) | 70 heure(s) | 1903.39\n- 0112/2023 31122023 3112/2023 151.67heure(s) | 6291.29 ) |\n01/02/2023 28/02/2023 heures); Oheure(s) 0.00 2");
  assert.deepEqual(L.lireAttestation(flou).mois, { "2021-10": 1903.39, "2023-12": 6291.29, "2023-02": 0 });
});
