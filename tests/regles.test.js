const test = require("node:test"), assert = require("node:assert/strict"), R = require("../js/regles.js");
const pres = (a, b, tol = 0.01, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ""} attendu ${b}, obtenu ${a}`);

test("CRPN : notification 2026 (7 878 jours) retrouvée au centime", () => {
  const p = R.pensionCRPN([{ jours: 7878, q: 3.86064737 }], 53);
  pres(p.brut, 1831.78);
  pres(4005 * 0.008 * 7878 / 360, 701.14); pres(4005 * 0.0012 * 7878 / 360, 105.17);
});
test("CRPN : notification 2024 au-delà de 9 000 jours, salaire moyen majoré", () => {
  // Pension = salaire quotidien moyen majoré x 1,85 % / 12 x jours x indice ; les deux colonnes donnent le même indice
  const i1 = 2293.52 * 12 / 0.0185 / 9768 / 3.97626466, i2 = 2286.59 * 12 / 0.0185 / 9768 / 3.96424353;
  pres(i1, i2, 0.001);
});
test("CRPN : exemple du webinaire, 25 ans à 3 000 € par mois", () => { pres(R.pensionCRPN([{ jours: 9000, q: 36000 / 360 / 39.0668 }], 55).brut, 1922.76, 1); });
test("CRPN : salaire indicé quotidien des lignes du relevé (francs et euros)", () => {
  pres(R.salaireIndiceQuotidien({ salaire: 123319, jours: 279, indice: 28.9190, devise: "FRF" }), 2.3301, 0.0001);
  pres(R.salaireIndiceQuotidien({ salaire: 52909, jours: 330, indice: 32.7441, devise: "EUR" }), 4.8966, 0.0002);
});
test("CRPN : taux de valorisation", () => { pres(R.tauxValorisation(50, 25), 0.4); pres(R.tauxValorisation(55, 30), 0.6); pres(R.tauxValorisation(60, 35), 1); });
test("CRPN : annuités requises", () => { assert.equal(R.annuitesRequises("1969-03-10", 57), 28); assert.equal(R.annuitesRequises("1972-03-10", 57), 30); assert.equal(R.annuitesRequises("1972-03-10", 60), 0); });
test("Âge légal après la LFSS 2026", () => {
  assert.equal(R.regleBase("1965-03-31").trimestres, 170); assert.equal(R.regleBase("1965-04-01").trimestres, 171);
  assert.equal(R.regleBase("1968-06-15").date, "2032-04-01"); assert.equal(R.regleBase("1969-03-10").date, "2033-04-01");
});
test("Indemnité de départ : exemple de la fiche Air France (13,90 mois, 55 239 €)", () => {
  const r = R.indemniteDepart({ naissance: "1968-08-20", emploi: "HST", classe: "HC", echelon: 8, anciennete56: 23.25, salaireAnnuel: 50000 }, "2026-07-31");
  pres(r.mois, 13.9, 0.005); pres(r.montant, 55239, 15);
});
test("Indemnité de départ : à partir de 60 ans, 9 mois au plus", () => { const r = R.indemniteDepart({ naissance: "1966-01-10", embauche: "1994-01-01", salaireAnnuel: 60000 }, "2026-12-31"); pres(r.mois, 9); pres(r.montant, 45000); });

// Cas pratique du stage retraite (personnage fictif)
const nadia = { naissance: "1969-03-15", depart: "2026-12-31", emploi: "HST", classe: "HC", echelon: 10, anciennete56: 30, embauche: "1995-03-01", salaireAnnuel: 4295 * 12, brut36: 4295, enfants: 0,
  pensionForcee: 1800 / 0.899, sam: 38000, crpn: { onereux: 9900, sqm: 4, gratuit: 700, date: "2026-01-01" }, cnav: { trimestres: 0, arreteAu: "2026-01-01" } };
test("Cas pratique du stage : prime, carence, chômage et phases", () => {
  const r = R.scenario({ ...nadia, cnav: { trimestres: 153, arreteAu: "2026-01-01" } }, "2026-12-31");
  pres(r.prime.montant, 63566, 60); assert.equal(r.chomage.carence, 157); assert.equal(r.chomage.debut, "2027-06-07"); assert.equal(r.chomage.fin, "2029-09-06"); assert.equal(r.chomage.duree, 822);
  pres(r.chomage.sjr, 141.21, 0.01); pres(r.crpn.majoration * 0.899, 732.7, 1);
  const p = r.phases; assert.deepEqual(p.map(x => x.nom), ["Carence", "Chômage", "Chômage après 60 ans", "Après le chômage", "Retraite"]);
  pres(p[1].are.net, 1364, 2); pres(p[2].are.net, 959, 6); assert.equal(p[4].debut, "2033-04-01");
});
test("Retraite de base : 168 trimestres sur 172, 47,5 %", () => {
  const b = R.pensionBase({ enfants: 0 }, "2033-04-01", 168, 38000, R.regleBase("1969-03-15")); pres(b.taux, 0.475, 1e-9); pres(b.mensuel * 12, 17630, 1); pres(b.net, 1337, 3);
});
test("Mesure 2 : majoration doublée après le chômage si tous les trimestres sont réunis", () => {
  const r = R.scenario({ ...nadia, cnav: { trimestres: 165, arreteAu: "2026-01-01" } }, "2026-12-31"); assert.ok(r.m2.ouverte); assert.equal(r.m2.debut, "2031-04-01"); pres(r.m2.total, 1630); assert.ok(r.phases.some(p => p.nom === "Mesure 2"));
});
test("Mesure 3 : départ à 60 ans avec trimestres manquants", () => {
  const r = R.scenario({ ...nadia, pensionForcee: 0, cnav: { trimestres: 130, arreteAu: "2026-01-01" } }, "2029-03-31"); assert.equal(r.ageDepart.a, 60); assert.ok(r.m3.ouverte); assert.equal(r.crpn.tauxDecote, 0); pres(r.m3.montant, 2037.5); assert.equal(r.dateBase, r.m3.fin);
});
test("Avant 55 ans : ni prime ni chômage", () => { const r = R.scenario({ ...nadia, naissance: "1975-01-10" }, "2027-12-31"); assert.equal(r.prime.montant, 0); assert.equal(r.chomage.ouvert, false); });
test("Phases contiguës, montants positifs, pour tous les âges de départ", () => {
  for (let a = 55; a <= 66; a++) for (const t of [120, 150, 170]) { const r = R.scenario({ ...nadia, pensionForcee: 0, cnav: { trimestres: t, arreteAu: "2026-01-01" } }, R.departA(nadia.naissance, a));
    r.phases.forEach((p, i) => { assert.ok(p.net > 0, `${a} ${t} ${p.nom}`); if (i) assert.equal(p.debut, r.phases[i - 1].fin); }); assert.equal(r.phases[r.phases.length - 1].nom, "Retraite"); }
});
test("CRPN : relevé incomplet, la notification prend le relais", () => {
  const c = { lignes: [{ type: "TO", jours: 330, salaire: 52909, indice: 32.7441, devise: "EUR", du: "2017-01-01", au: "2017-12-31" }], onereux: 7878, gratuit: 768, sqm: 3.86064737, indice: 39.0668, valeur: 2026, arreteAu: "2025-12-31" };
  const r = R.droitsCRPN({ naissance: "1972-03-12", salaireAnnuel: 55000, quotite: 100, crpn: c }, "2026-12-31"); assert.equal(r.source, "notification"); pres(r.TO, 8238); pres(r.annuites, (8238 + 768) / 360, 1e-9);
});
test("Carrière dans l'ordre : travailler plus longtemps n'abaisse pas la pension", () => {
  const lignes = []; for (let a = 1996; a <= 2025; a++) lignes.push({ type: "TO", jours: 360, salaire: 40000, indice: 39.0668, devise: "EUR", du: `${a}-01-01`, au: `${a}-12-31` });
  let avant = 0; for (let a = 55; a <= 65; a++) { const p = R.droitsCRPN({ naissance: "1971-02-10", salaireAnnuel: 45000, quotite: 100, crpn: { lignes } }, R.departA("1971-02-10", a)).pension; assert.ok(p >= avant); avant = p; }
});
