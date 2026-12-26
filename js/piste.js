/* La piste : un avion que l'on déplace d'un mois de départ à l'autre, de 55 à 65 ans. Les montants suivent. */
(function (root) {
  "use strict";
  const R = root.RET, F = root.Frise, eur = F.eur, esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const AVION = '<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(90 12 12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
  const cinq = x => `calc(26px + (100% - 52px) * ${x.toFixed(5)})`; // même repère que le curseur, dont la poignée fait 52 px

  function chiffres(r) {
    const cho = r.phases.find(p => p.are);
    return [["Indemnité de départ", r.prime.montant ? eur(r.prime.montant) : "À saisir"], ["Par mois, juste après", eur(r.phases[0].brut)], ["Par mois, au chômage", cho ? eur(cho.brut) : "Aucun"], ["Par mois, à la retraite", eur(r.phases[r.phases.length - 1].brut)]];
  }

  /* o : { d, op, depart, raisons, surChoix(date), surEpingle(date), titre } ; renvoie { aller(date) } */
  function creer(boite, o) {
    const { d, op } = o, P = op.points, n = P.length, k = op.critere, v = P.map(p => p[k]), lo = Math.min(...v), hi = Math.max(...v), h = i => 0.2 + 0.52 * ((v[i] - lo) / ((hi - lo) || 1)), X = i => (n > 1 ? i / (n - 1) : 0.5);
    let i = Math.max(0, P.findIndex(p => p.depart >= o.depart)); if (o.depart > P[n - 1].depart) i = n - 1;
    const trait = P.map((p, j) => `${(X(j) * 1000).toFixed(1)},${((1 - h(j)) * 300).toFixed(1)}`).join(" L");
    boite.innerHTML = `<div class="piste">
      <div class="piste-tete"><div class="piste-age"><strong data-age></strong><span data-date></span></div><dl class="piste-chiffres" data-chiffres></dl></div>
      <div class="ciel">
        <svg class="relief" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><path class="sol" d="M0,300 L${trait} L1000,300 Z"/><path class="passe" data-passe d=""/><path class="ligne" d="M${trait}"/></svg>
        ${op.sims.map(s => { const j = P.findIndex(p => p.depart === s.depart); return j < 0 ? "" : `<i class="repere${s.propose ? " haut" : ""}" style="left:${cinq(X(j))};bottom:${(h(j) * 100).toFixed(2)}%"></i>`; }).join("")}
        <i class="fil" data-fil></i><span class="avion" data-avion>${AVION}</span>
        <input type="range" min="0" max="${n - 1}" step="1" value="${i}" aria-label="Mois de départ">
      </div>
      <div class="ages" aria-hidden="true">${P.map((p, j) => (p.age.m === 0 || (j === 0 && p.age.m < 9) ? `<span style="left:${cinq(X(j))}">${p.age.a}<small> ans</small></span>` : "")).join("")}</div>
      ${o.raisons ? '<div class="piste-raisons" data-raisons aria-live="polite"></div>' : ""}
      ${o.titre ? `<p class="piste-note">${o.titre}</p>` : ""}</div>`;
    const q = s => boite.querySelector(s), curseur = q("input"), avion = q("[data-avion]");
    function montrer() {
      const p = P[i], r = R.scenario(d, p.depart), a = h(Math.max(0, i - 2)), b = h(Math.min(n - 1, i + 2)), pente = Math.max(-16, Math.min(16, (a - b) * 160));
      avion.style.left = cinq(X(i)); avion.style.bottom = `${(h(i) * 100).toFixed(2)}%`; avion.style.setProperty("--pente", `${pente.toFixed(1)}deg`);
      const f = q("[data-fil]"); f.style.left = cinq(X(i)); f.style.height = `${(h(i) * 100).toFixed(2)}%`;
      q("[data-passe]").setAttribute("d", i ? `M0,300 L${P.slice(0, i + 1).map((z, j) => `${(X(j) * 1000).toFixed(1)},${((1 - h(j)) * 300).toFixed(1)}`).join(" L")} L${(X(i) * 1000).toFixed(1)},300 Z` : "");
      q("[data-age]").textContent = F.ageT(p.age); q("[data-date]").textContent = `Départ le ${F.dateC(p.depart)}`; curseur.setAttribute("aria-valuetext", `${F.ageT(p.age)}, départ le ${F.dateC(p.depart)}`);
      q("[data-chiffres]").innerHTML = chiffres(r).map(([t, x]) => `<div><dt>${t}</dt><dd>${x}</dd></div>`).join("");
      if (o.raisons) { const z = R.raisons(d, r), li = L => L.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join(""); q("[data-raisons]").innerHTML = `<div><h3>À cette date</h3><ul>${li(z.pour)}</ul></div><div class="non"><h3>À savoir</h3><ul>${li(z.contre) || "<li>Rien de particulier.</li>"}</ul></div>`; }
    }
    curseur.addEventListener("input", () => { boite.dataset.touche = "1"; i = Number(curseur.value); montrer(); });
    curseur.addEventListener("change", () => o.surChoix && o.surChoix(P[i].depart));
    montrer();
    return { date: () => P[i].depart, aller(x) { const j = P.findIndex(p => p.depart === x); if (j >= 0) { i = j; curseur.value = j; montrer(); } },
      // Décollage : une seule fois, interrompu dès que l'on touche au curseur
      decoller(x) { const but = P.findIndex(p => p.depart === x); if (but < 0 || (root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches)) return this.aller(x); const t0 = performance.now(), dur = 1500; i = 0; montrer(); const pas = t => { if (boite.dataset.touche || !boite.isConnected) return; const u = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - u, 3), j = Math.round(e * but); if (j !== i) { i = j; curseur.value = j; montrer(); } if (u < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); } };
  }
  root.Piste = { creer };
})(window);
