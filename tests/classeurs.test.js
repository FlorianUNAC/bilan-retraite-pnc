const test = require("node:test"), assert = require("node:assert/strict"), C = require("../js/classeurs.js");
test("Classeurs : reconnaissance et cases reprises", () => {
  assert.deepEqual(C.lire([{ B1: "Calculateur de pension nette (2026)", C8: 1500, C9: 2100, C15: 0.066 }]), { type: "calc-pensions", cnav: 1500, crpn: 2100, csg: 0.066 });
  assert.equal(C.lire([{ B1: "CALCULATEUR ARE 2026", C7: "55 ans ou plus", D10: 36000, D11: 36000, D12: 36000 }]).brut36, 3000);
  const t = C.lire([{ B12: "Jours Onéreux (TO) validés", B36: "DATE DU TAUX PLEIN", B20: "au 31/12/2025", D8: 27159, D14: 8000, D15: 500, D17: 90 }]); assert.deepEqual([t.onereux, t.gratuit, t.arreteAu, t.naissance], [8090, 500, "2025-12-31", "1974-05-10"]);
  assert.deepEqual(C.lire([{ I4: "CUMUL BRUT SECU", B5: 2001, I5: 25000 }]).salaires, [{ an: 2001, montant: 25000 }]);
  assert.equal(C.lire([{ A1: "autre" }]).type, "inconnu");
});
