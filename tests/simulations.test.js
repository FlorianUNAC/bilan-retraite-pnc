const test = require("node:test"), assert = require("node:assert/strict"), R = require("../js/regles.js");
const lignes = []; for (let a = 1998; a <= 2025; a++) lignes.push({ type: "TO", jours: a === 1998 ? 270 : 360, salaire: 45000, indice: 39.0668, devise: "EUR", du: `${a}-01-01`, au: `${a}-12-31` });
const base = { rdv: "2026-12-26", naissance: "1972-08-20", enfants: 2, trimEnfants: 16, emploi: "CC", classe: "C1", echelon: 9, embauche: "1998-04-01", salaireAnnuel: 58000, brut36: 4350, crpn: { lignes }, cnav: { trimestres: 124, arreteAu: "2026-01-01" } };
test("Trois simulations : au plus tôt, avant 60 ans, à partir de 60 ans", () => {
  const o = R.optimiser(base), s = o.sims; assert.equal(s.length, 3); assert.equal(s[0].depart, "2027-08-31"); assert.equal(s[0].r.ageDepart.a, 55); assert.ok(s[1].r.ageDepart.a < 60); assert.equal(s[2].r.ageDepart.a, 60);
  assert.equal(s.filter(x => x.propose).length, 1); assert.ok(s[0].pour[0].includes("code des transports")); assert.ok(s[0].contre.some(t => /Décote CRPN/.test(t))); assert.ok(s[2].contre.some(t => /calculée autrement/.test(t)));
  const p = s.find(x => x.propose), m = Math.max(...o.points.map(q => q.droits)); assert.ok(p.droits >= m * 0.99); assert.ok(s.every(x => p.droits >= x.droits * 0.995));
});
test("Total vérifié à la main : indemnité + chaque période jusqu'à 85 ans", () => {
  const r = R.scenario(base, "2030-11-30"), c = R.cumul(base, r, "2030-11-30", 85); let t = r.prime.montant; r.phases.forEach(p => { t += p.brut * R.jours(p.debut, p.fin || "2057-08-20") / 30.4375; }); assert.ok(Math.abs(t - c.droits) < 0.01); assert.equal(c.salaires, 0);
});
test("Date choisie, retour, et montants saisis sans effet sur la recherche", () => {
  const o = R.optimiser(base, { dates: [null, "2031-08-31", null] }); assert.equal(o.sims[1].depart, "2031-08-31"); assert.equal(o.sims[1].nom, "Date choisie");
  assert.equal(R.optimiser({ ...base, depart: "2028-08-31", pensionForcee: 9000 }).propose, R.optimiser(base).propose);
});
test("Tous les âges : dates distinctes, dans l'ordre, jamais avant 55 ans ni après 65", () => {
  for (let a = 1963; a <= 1990; a++) for (const critere of ["droits", "total"]) { const o = R.optimiser({ ...base, naissance: `${a}-03-31` }, { critere, horizon: 90 }); const ds = o.sims.map(s => s.depart); assert.equal(new Set(ds).size, ds.length); assert.deepEqual([...ds].sort(), ds, `${a}`); assert.ok(o.sims.every(s => s.r.ageDepart.a >= 55 && s.depart <= R.departA(`${a}-03-31`, 65)), `${a}`); assert.ok(o.sims.every(s => s.contre.concat(s.pour).every(t => t && !/undefined|NaN/.test(t)))); }
});
test("Sans salaires CRPN ou après 65 ans : message, pas de proposition", () => { assert.match(R.optimiser({ ...base, crpn: {} }).motif, /relevé de carrière/); assert.match(R.optimiser({ ...base, naissance: "1960-01-01" }).motif, /65 ans/); });
