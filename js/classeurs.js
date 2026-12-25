/* Lecture des calculateurs Excel de l'entretien (.xlsx, .xlsm), sur l'appareil : seules les cases à saisir sont reprises. */
(function (root) {
  "use strict";
  // Archive zip : répertoire central, puis décompression par le navigateur
  async function fichiers(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), td = new TextDecoder(); let p = buf.byteLength - 22;
    while (p >= 0 && v.getUint32(p, true) !== 0x06054b50) p--; if (p < 0) throw new Error("classeur illisible");
    const out = {}; let n = v.getUint16(p + 10, true), q = v.getUint32(p + 16, true);
    while (n--) {
      const m = v.getUint16(q + 10, true), t = v.getUint32(q + 20, true), ln = v.getUint16(q + 28, true), lx = v.getUint16(q + 30, true), lc = v.getUint16(q + 32, true), o = v.getUint32(q + 42, true), nom = td.decode(u.subarray(q + 46, q + 46 + ln));
      if (/^xl\/(worksheets\/sheet\d+|sharedStrings)\.xml$/.test(nom)) {
        const d = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), brut = u.subarray(d, d + t);
        out[nom] = m === 0 ? td.decode(brut) : await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      }
      q += 46 + ln + lx + lc;
    }
    return out;
  }
  const txt = s => s.replace(/<rPh[\s\S]*?<\/rPh>/g, "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, c) => String.fromCharCode(c)).replace(/&amp;/g, "&");
  function feuille(x, chaines) { const c = {}; for (const m of x.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const t = (m[2].match(/ t="(\w+)"/) || [])[1], v = (m[3] || "").match(/<v>([\s\S]*?)<\/v>/); if (t === "inlineStr") c[m[1]] = txt(m[3]); else if (v) c[m[1]] = t === "s" ? chaines[Number(v[1])] : t === "str" ? txt(v[1]) : Number(v[1]); } return c; }
  async function ouvrir(buf) {
    const f = await fichiers(buf), ch = [...(f["xl/sharedStrings.xml"] || "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => txt(m[1]));
    return Object.keys(f).filter(k => /sheet/.test(k) && !/shared/.test(k)).sort((a, b) => parseInt(a.match(/\d+/), 10) - parseInt(b.match(/\d+/), 10)).map(k => feuille(f[k], ch));
  }
  const N = x => (typeof x === "number" && isFinite(x) ? x : undefined), date = x => (typeof x === "number" && x > 5000 ? new Date(Math.round((x - 25569) * 864e5)).toISOString().slice(0, 10) : undefined);
  function lire(feuilles) {
    for (const c of feuilles) {
      const tout = Object.values(c).filter(x => typeof x === "string").join(" | ");
      if (/Calculateur de pension nette/i.test(tout)) return { type: "calc-pensions", cnav: N(c.C8), crpn: N(c.C9), csg: N(c.C15) };
      if (/CALCULATEUR ARE/i.test(tout)) { const a = [c.D10, c.D11, c.D12].map(N).filter(x => x !== undefined), moins = /^Moins/.test(c.C7 || ""); return { type: "calc-are", annees: a, brut36: a.length === 3 && !moins ? a.reduce((s, x) => s + x, 0) / 36 : undefined }; }
      if (/TAUX PLEIN/.test(tout) && /Jours On/i.test(tout)) { const m = String(c.B20 || "").match(/(\d\d)\/(\d\d)\/(\d{4})/); return { type: "calc-tauxplein", nom: c.D6, prenom: c.D7, naissance: date(c.D8), onereux: (N(c.D14) || 0) + (N(c.D17) || 0), gratuit: N(c.D15) || 0, europeen: N(c.D16) || 0, arreteAu: m ? `${m[3]}-${m[2]}-${m[1]}` : undefined }; }
      if (/CUMUL BRUT SECU/i.test(tout)) { const s = []; for (let l = 5; l <= 40; l++) { const an = N(c["B" + l]), v = N(c["I" + l]); if (an > 1960 && an < 2100 && v) s.push({ an, montant: v }); } return { type: "calc-cnav", salaires: s }; }
      if (/INDEMNITE CESSATION DE SERVICE/i.test(tout)) return { type: "calc-indemnite", naissance: date(c.B9), embauche: date(c.B10), valeurMois: N(c.B14) || undefined, valeurMoisReel: N(c.B17) || undefined };
    }
    return { type: "inconnu" };
  }
  const API = { ouvrir, lire };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Classeurs = API;
})(typeof window !== "undefined" ? window : globalThis);
