/* Compréhension d'une rédaction dictée (théorème de Pythagore) et correction.
   Fonctions pures, sans page : utilisables dans le navigateur (window.Maths) et dans Node.
   Règle importante : on corrige ce que le micro a mal écrit (« au c'est » → OC), jamais ce que l'élève a mal dit. */
(function (root) {
'use strict';

/* ---------- mots ---------- */
const norm = s => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function words(text) {
  let t = ' ' + text + ' ';
  t = t.replace(/[\u00a0\u202f]/g, ' ').replace(/[’`]/g, "'")
    .replace(/²|\^ ?2/g, ' carré ').replace(/√/g, ' racine de ').replace(/[×*]/g, ' fois ')
    .replace(/\+/g, ' plus ').replace(/=/g, ' égale ').replace(/[−–—]/g, ' moins ')
    .replace(/(\d) ?- ?(?=\d)/g, '$1 moins ').replace(/ - /g, ' moins ').replace(/-/g, ' ')
    .replace(/(\d)\.(\d)/g, '$1,$2').replace(/(\d),(\d)/g, '$1\u0002$2')
    .replace(/[.,;:!?()[\]«»"/]/g, ' ').replace(/\u0002/g, ',')
    .replace(/(\d) ?x ?(?=\d)/gi, '$1 fois ')
    .replace(/(\d)(?=[a-zA-Z])/g, '$1 ')
    .replace(/(^|\s)([ocfhOCFH]{2})2(?=\s)/g, '$1$2 carré')
    .replace(/(^|\s)[cs]'(est|était)(?=\s)/gi, "$1c\u0001est").replace(/'/g, "' ").replace(/\u0001/g, "'");
  return t.split(/\s+/).filter(Boolean).map(o => ({ o, n: norm(o) })).filter(x => !/^(euh|heu|hum|hein|bah|ben)$/.test(x.n));
}

/* ---------- lettres des points ---------- */
// façons dont un téléphone écrit une lettre prononcée seule
const LETTER = {
  o: ['o', 'oh', 'eau', 'eaux', 'au', 'aux', 'haut', 'os', 'ho'],
  c: ['c', "c'est", 'ces', 'ses', 'se', 'sait', 'sais', 'cet', 'see', 'ce'],
  f: ['f', 'ef', 'eff', 'effe', 'effes', 'fe'],
  h: ['h', 'hache', 'ache', 'haches', 'aches', 'hach', 'ash', 'hash', 'age']
};
// façons dont il écrit deux lettres prononcées ensemble
const PAIR = {
  oc: ['ose', 'osee', 'oser', 'osez', 'osait', 'hausse', 'hausser', 'haussez', 'ausse', 'osse', 'oce', 'ausee'],
  co: ['seau', 'sceau', 'seaux', 'so', 'sot', 'saut', 'ceo', 'seo'],
  of: ['oeuf', 'oeufs', 'off', 'offe', 'offre', 'ofe', 'aufe'],
  fo: ['faux', 'faut', 'fau', 'effo', 'efo', 'phot'],
  oh: ['ohache', 'oache', 'oach', 'osh'],
  ho: ['acheau', 'hacheau', 'acho', 'hachaud'],
  cf: ['sef', 'cef', 'sf', 'chef', 'self', 'ceffe'],
  fc: ['effacer', 'effacez', 'efface', 'effacee', 'effacait', 'effacais', 'effc', 'effet'],
  ch: ['sh', 'seche', 'ceache', 'sache', 'siege'],
  hc: ['hacher', 'hachee', 'hachez', 'hachait', 'acheter', 'achete', 'achetez'],
  hf: ['acheve', 'hachef', 'achef'],
  fh: ['effache', 'fache', 'effh']
};
const EN_X = { o: ['eno', 'anneau'], c: ['ence', 'encee', 'ensee', 'ancee', 'ance'], f: ['enef', 'eneffe', 'nef'], h: ['enh', 'enhache', 'anache'] };

const RE_CARRE = /^(carre|carree|carres|carrees|carrer|carreau|quarre|karre)$/;
const RE_AU = /^(au|aux|o|oh|eau|haut|ho)$/;
const RE_AUCARRE = /^(aucarre|ocarre|occarre|aucarres|aucarree)$/;
const UNIT = { mm: 'mm', millimetre: 'mm', cm: 'cm', centimetre: 'cm', sentimetre: 'cm', dm: 'dm', decimetre: 'dm', m: 'm', metre: 'm', mettre: 'm', maitre: 'm', km: 'km', kilometre: 'km' };
const NUMW = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100, mille: 1000 };
// mots confondus avec un nombre, acceptés seulement à l'intérieur d'un calcul
const NUMSOUND = { sang: 'cent', sans: 'cent', cet: 'sept', cette: 'sept', set: 'sept', oui: 'huit', dis: 'dix', dit: 'dix', sis: 'six', scie: 'six', cinque: 'cinq', vin: 'vingt', vins: 'vingt', vain: 'vingt', quatres: 'quatre', neuve: 'neuf', seizes: 'seize', treizes: 'treize', toi: 'trois', cat: 'quatre' };

function numWords(ws) { // liste de mots → nombre, ou null
  let total = 0, cur = 0, last = Infinity;
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    if (w === 'et') { if (i === 0 || i === ws.length - 1 || cur % 100 < 20) return null; continue; }
    const v = NUMW[w];
    if (v === undefined) return null;
    if (v === 1000) { total += (cur || 1) * 1000; cur = 0; last = 1000; continue; }
    if (v === 100) { if (cur > 9) return null; cur = (cur || 1) * 100; last = 100; continue; }
    if (v === 20 && ws[i - 1] === 'quatre' && cur % 100 === 4) { cur += 76; last = 20; continue; }
    const r = cur % 100;
    if (v === 0) { if (ws.length > 1) return null; return 0; }
    if (r === 0) cur += v;
    else if ((r === 60 || r === 80) && v >= 10 && v <= 16) cur += v;
    else if (r % 10 === 0 && r >= 20 && v < 10) cur += v;
    else if (r % 10 === 0 && r >= 10 && r !== 20 && v >= 7 && v < 10) cur += v;
    else if ((r === 60 || r === 80) && v === 10) cur += 10;
    else return null;
  }
  return total + cur;
}

/* ---------- lecture ---------- */
function parse(text, tri, base) {
  const T = words(text), N = T.length, pts = tri.pts.toLowerCase().split('');
  const n = i => (i < N && i >= 0 ? T[i].n : '');
  const isPt = c => pts.includes(c);
  const pairOK = s => s.length === 2 && s[0] !== s[1] && isPt(s[0]) && isPt(s[1]);
  const letterAt = i => {
    const w = n(i);
    if ((w === 'oh' || w === 'ho') && isPt('h') && isPt('o')) return null; // c'est le côté OH
    for (const p of pts) if (LETTER[p].includes(w)) return p;
    return null;
  };

  const sqAt = i => { // « au carré »
    const w = n(i);
    if (RE_CARRE.test(w) || RE_AUCARRE.test(w)) return 1;
    if (RE_AU.test(w)) {
      if (RE_CARRE.test(n(i + 1))) return 2;
      if (/^(quart|quarts|car|carte|quatre)$/.test(n(i + 1)) && !(n(i + 1) === 'car' && i + 2 < N && !opAt(i + 2))) return 2;
    }
    if (/^(puissance|exposant)$/.test(w) && /^(2|deux)$/.test(n(i + 1))) return 2;
    return 0;
  };
  function opAt(i) {
    const w = n(i);
    if (/^(plus|plusse|plu)$/.test(w)) return { op: '+', k: 1 };
    if (/^(moins|moin)$/.test(w)) return { op: '-', k: 1 };
    if (/^(fois|multiplie)$/.test(w)) return { op: '*', k: n(i + 1) === 'par' ? 2 : 1 };
    let j = i;
    if (/^(est|et|sont|c'est|ca)$/.test(w)) j++;
    if (/^(egal|egale|egaux|egales|egalent|egalle|legal|legale|regal|regale)$/.test(n(j))) {
      j++;
      if (/^(a|au)$/.test(n(j)) && !(n(j) === 'au' && letterAt(j + 1))) j++;
      return { op: '=', k: j - i, txt: '=' };
    }
    return null;
  }
  // verbes qui valent « = », seulement entre un côté et un nombre
  function verbAt(i) {
    const w = n(i);
    let k = 0, txt = '=';
    if (/^(mesure|mesurent|vaut|fait)$/.test(w)) { k = 1; txt = T[i].n; }
    else if (w === 'est' && n(i + 1) === 'de') { k = 2; txt = 'est de'; }
    else if (/^(est|c'est|donne|soit)$/.test(w)) k = 1;
    if (!k) return null;
    return numAt(i + k, true) || /^racines?$/.test(n(i + k)) ? { op: '=', k, txt } : null;
  }
  const unitAt = i => {
    const w = n(i), u = Object.hasOwn(UNIT, w) ? UNIT[w] : Object.hasOwn(UNIT, w.replace(/s$/, '')) ? UNIT[w.replace(/s$/, '')] : null;
    return u ? { u, k: 1 } : null;
  };

  function intAt(i, math) {
    if (/^\d+$/.test(n(i))) return { v: +n(i), k: 1 };
    const w = [];
    for (let j = i; j < N && j < i + 9; j++) {
      let x = n(j);
      if (!Object.hasOwn(NUMW, x) && x !== 'et' && math && Object.hasOwn(NUMSOUND, x)) x = NUMSOUND[x];
      if (!Object.hasOwn(NUMW, x) && x !== 'et') break;
      w.push(x);
    }
    for (let k = w.length; k > 0; k--) { const v = numWords(w.slice(0, k)); if (v !== null) return { v, k }; }
    return null;
  }
  function numAt(i, afterOp) {
    if (/^\d+,\d+$/.test(n(i))) return { v: +n(i).replace(',', '.'), k: 1 };
    const r = intAt(i, afterOp);
    if (!r) return null;
    if (/^virgules?$/.test(n(i + r.k))) {
      const d = intAt(i + r.k + 1, true);
      if (d) return { v: +(r.v + '.' + d.v), k: r.k + 1 + d.k };
    }
    if (afterOp || /^\d/.test(n(i))) return r;
    const j = i + r.k; // « les deux côtés » n'est pas un calcul
    return sqAt(j) || opAt(j) || unitAt(j) ? r : null;
  }

  // un côté du triangle ; retourne aussi s'il a fallu deviner
  function segAt(i, afterOp) {
    const w = n(i), out = (s, k, sq) => ({ a: s[0].toUpperCase(), b: s[1].toUpperCase(), k, sq: !!sq });
    if (pairOK(w)) return out(w, 1);
    // « OFO carré » : le « au » est collé aux lettres
    if (w.length === 3 && w[2] === 'o' && pairOK(w.slice(0, 2)) && RE_CARRE.test(n(i + 1))) return out(w, 2, true);
    if (w.length === 1 && n(i + 1).length === 1 && pairOK(w + n(i + 1))) return out(w + n(i + 1), 2);
    const near = j => sqAt(j) || opAt(j) || verbAt(j);
    const a = letterAt(i), b = letterAt(i + 1);
    if (a && b && a !== b && (near(i + 2) || (afterOp && !(RE_AU.test(n(i + 1)) && RE_CARRE.test(n(i + 2)))))) return out(a + b, 2);
    for (const p in PAIR) if (pairOK(p) && PAIR[p].includes(w)) {
      if (/^effac/.test(w) ? sqAt(i + 1) || (opAt(i + 1) || {}).op === '=' : near(i + 1) || afterOp) return out(p, 1);
    }
    return null;
  }

  function operandAt(i, afterOp) {
    if (/^(racine|racines|rassine)$/.test(n(i))) {
      let j = i + 1;
      if (RE_CARRE.test(n(j))) j++;
      if (/^(de|des|d'|du)$/.test(n(j))) j++;
      const s = sideAt(j, true);
      return s ? { t: 'root', in: s.side, k: j + s.k - i } : (j >= N ? { t: 'root', in: null, k: j - i } : null);
    }
    const s = segAt(i, afterOp);
    if (s) {
      const q = s.sq ? 0 : sqAt(i + s.k);
      return { t: 'seg', s: s.a + s.b, sq: s.sq || !!q, k: s.k + q };
    }
    const m = numAt(i, afterOp);
    if (m) {
      const r = { t: 'num', v: m.v, sq: false, k: m.k };
      const u = unitAt(i + r.k);
      if (u) {
        r.unit = u.u; r.k += u.k;
        if (RE_CARRE.test(n(i + r.k))) { r.unit += '²'; r.k++; }
      }
      const q = sqAt(i + r.k);
      if (q) { r.sq = true; r.k += q; }
      return r;
    }
    return null;
  }
  // morceau incompris au milieu d'un calcul : on le montre au lieu de l'avaler
  function unknownAt(i) {
    for (let k = 1; k <= 3 && i + k <= N; k++) {
      if (stop(i + k - 1)) return null;
      const q = sqAt(i + k);
      if (q || opAt(i + k)) return { t: 'unk', w: T.slice(i, i + k).map(x => x.o).join(' '), sq: !!q, k: k + q };
    }
    return null;
  }
  const stop = i => cmdAt(i) || /^(donc|or|alors|d'|on|triangle|theoreme)$/.test(n(i));

  function sideAt(i, inRoot, first) {
    const terms = [];
    let j = i, sign = 1, op = null;
    for (;;) {
      let x = (op && cmdAt(j)) ? null : operandAt(j, inRoot || !!op || !first);
      if (!x && (op || !first) && j < N) x = unknownAt(j);
      if (!x) {
        if (!op) return null;
        if (op && terms.length === 1 && first && terms[0].f[0].t === 'num' && !terms[0].f[0].sq && j < N) return { side: { terms }, k: j - 1 - i };
        terms.push({ sign, f: [{ t: 'hole' }] });
        return { side: { terms }, k: j - i };
      }
      j += x.k;
      if (op === '*') terms[terms.length - 1].f.push(x); else terms.push({ sign, f: [x] });
      const o = opAt(j);
      if (!o || o.op === '=') return { side: { terms }, k: j - i };
      op = o.op; if (op !== '*') sign = op === '-' ? -1 : 1;
      j += o.k;
    }
  }
  const solo = s => (s.terms.length === 1 && s.terms[0].f.length === 1 ? s.terms[0].f[0] : null);

  function eqAt(i) {
    let first = sideAt(i, false, true);
    if (!first && /^(au|aux)$/.test(n(i + 1)) && RE_CARRE.test(n(i + 2)) && !cmdAt(i) && !/^(est|le|la|un|et)$/.test(n(i)))
      first = { side: { terms: [{ sign: 1, f: [{ t: 'unk', w: T[i].o, sq: true, k: 3 }] }] }, k: 3 };
    if (!first) return null;
    // on repart de l'opérateur s'il y en a un après un premier morceau incompris
    let j = i + first.k;
    if (solo(first.side) && solo(first.side).t === 'unk') {
      const o = opAt(j);
      if (o && o.op !== '=') { const rest = sideAt(j + o.k, false, false); if (rest) { rest.side.terms[0].sign = o.op === '-' ? -1 : 1; first.side.terms.push(...rest.side.terms); j += o.k + rest.k; } }
    }
    const sides = [first.side], rel = [];
    for (;;) {
      const s0 = solo(sides[sides.length - 1]);
      const o = opAt(j) || (s0 && s0.t === 'seg' ? verbAt(j) : null);
      if (!o || o.op !== '=') break;
      j += o.k; rel.push(o.txt);
      const s = cmdAt(j) ? null : sideAt(j, false, false);
      if (!s) { sides.push({ terms: [{ sign: 1, f: [{ t: 'hole' }] }] }); break; }
      sides.push(s.side); j += s.k;
    }
    const s0 = solo(sides[0]);
    if (sides.length === 1 && s0 && !(s0.sq || s0.t === 'root')) return null;
    return { eq: { kind: 'eq', sides, rel }, k: j - i };
  }

  function cmdAt(i) {
    const w = n(i);
    if (/^(efface|effacer|effacez|supprime|supprimer|annule|annuler|enleve|enlever)$/.test(w)) {
      if (/^effac/.test(w) && isPt('f') && isPt('c') && sqAt(i + 1)) return null;
      let j = i + 1;
      if (n(j) === 'tout') return { c: 'clear', k: 2 };
      while (/^(la|le|cette|ca|ma|derniere|dernier|ligne|phrase|egalite)$/.test(n(j))) j++;
      return { c: 'undo', k: j - i };
    }
    if (/^recommence(r)?$/.test(w) && (n(i + 1) === 'tout' || (n(i + 1) === 'a' && n(i + 2) === 'zero'))) return { c: 'clear', k: n(i + 1) === 'tout' ? 2 : 3 };
    if (/^je$/.test(w) && /^(valide|valider)$/.test(n(i + 1))) return { c: 'valid', k: 2 };
    if (/^(valide|valider|validez)$/.test(w)) return { c: 'valid', k: 1 };
    if (w === "j'" && n(i + 1) === 'ai' && /^(fini|finis|finie|termine|terminer)$/.test(n(i + 2))) return { c: 'valid', k: 3 };
    if (w === 'a' && n(i + 1) === 'la' && n(i + 2) === 'ligne') return { c: 'nl', k: 3 };
    if (/^(nouvelle|retour)$/.test(w) && (n(i + 1) === 'ligne' || n(i + 3) === 'ligne')) return { c: 'nl', k: n(i + 1) === 'ligne' ? 2 : 4 };
    return null;
  }

  let lines = (base || []).slice(), cur = [], facts = {}, valid = false;
  const flush = () => {
    if (cur.length) {
      const s = cur.join(' ').replace(/' /g, "'");
      lines.push(Object.assign({ kind: 'txt', text: s[0].toUpperCase() + s.slice(1) }, facts));
    }
    cur = []; facts = {};
  };
  const LINK = /^((donc|or|alors|ainsi|et|avec|puis|soit|on a|on a donc|donc on a|or on a|alors on a|on obtient|donc on obtient|on calcule|on remplace|on trouve|cela donne|ca donne|ca fait|cela fait|d' ou|et donc|il vient)( que)?)$/;
  const lastW = () => norm(cur[cur.length - 1] || '');

  let i = 0;
  while (i < N) {
    const w = n(i), c = cmdAt(i);
    if (c) {
      flush(); valid = c.c === 'valid';
      if (c.c === 'undo') lines.pop();
      if (c.c === 'clear') lines = [];
      i += c.k; continue;
    }
    if (/^(voila|non|ok)$/.test(w)) { i++; continue; }
    valid = false;

    // « triangle OCF »
    if (/^(triangle|triangles)$/.test(lastW()) || (lastW() === 'rectangle' && norm(cur[cur.length - 2] || '') === 'triangle')) {
      let s = '', j = i;
      while (s.length < 3 && j < N && j < i + 3) {
        const x = n(j); let add = null;
        if (/^[a-z]{1,3}$/.test(x) && [...x].every(isPt)) add = x;
        else if (letterAt(j)) add = letterAt(j);
        else for (const p in PAIR) if (pairOK(p) && PAIR[p].includes(x)) add = p;
        if (!add) break; s += add; j++;
      }
      if (s.length === 3 && new Set(s).size === 3) { cur.push(s.toUpperCase()); i = j; continue; }
    }
    // « rectangle en C », « angle droit en C »
    if (/^(rectangle|rectangles|droit)$/.test(lastW()) || (lastW() === 'est' && norm(cur[cur.length - 2] || '') === 'droit')) {
      let hit = null;
      for (const p of pts) if (EN_X[p].includes(w)) hit = { p, k: 1, t: 'en' };
      if (/^(en|an|au|on)$/.test(w)) {
        const j = /^(point|sommet)$/.test(n(i + 1)) ? i + 2 : i + 1;
        if (letterAt(j)) hit = { p: letterAt(j), k: j + 1 - i, t: j > i + 1 ? 'au ' + n(i + 1) : 'en' };
        else if (w === 'en' && n(j) === 'oh' && isPt('o')) hit = { p: 'o', k: 2, t: 'en' };
      }
      if (hit) { cur.push(hit.t, hit.p.toUpperCase()); facts.right = hit.p.toUpperCase(); i += hit.k; continue; }
    }

    const e = eqAt(i);
    if (e) {
      const link = cur.join(' ');
      let pre = '';
      if (LINK.test(norm(link))) { pre = link.replace(/' /g, "'"); cur = []; }
      flush();
      if (pre) e.eq.pre = pre;
      lines.push(e.eq); i += e.k; continue;
    }

    // texte ordinaire
    const nx = n(i + 1);
    if (cur.length && !LINK.test(norm(cur.join(' '))) && (/^(or|donc|alors|ensuite|puis)$/.test(w) || (w === "d'" && nx === 'apres') ||
      (w === 'on' && /^(a|obtient|calcule|remplace|utilise|sait|peut|applique|trouve)$/.test(nx)) || (w === "j'" && nx === 'utilise')) && !/^(que|car|comme|et)$/.test(lastW())) flush();
    if (/^(pythagore|pitagore|pythagor|pitagor|pithagore|pythagoras|pytagore|pictagore)$/.test(w) || (/^(pita|pitta|pyta)$/.test(w) && /^(gore|gor|gord)$/.test(nx))) {
      cur.push('Pythagore'); facts.pyth = true; i += /gor/.test(w) || /^pythagoras$/.test(w) ? 1 : 2; continue;
    }
    if (/^rectangles?$/.test(w) && /triangle/.test(norm(cur.join(' ')))) { cur.push('rectangle'); facts.rect = true; i++; continue; }
    if (w === 'droit' && lastW() === 'angle') { cur.push('droit'); facts.rect = true; i++; continue; }
    const m = numAt(i, false);
    if (m) {
      const u = unitAt(i + m.k); let k = m.k, un = '';
      if (u) { un = u.u; k += u.k; if (RE_CARRE.test(n(i + k))) { un += '²'; k++; } }
      if (u) (facts.vals = facts.vals || []).push({ v: m.v, unit: un });
      cur.push(fr(m.v) + (un ? '\u00a0' + un : '')); i += k; continue;
    }
    const s = segAt(i, false);
    if (s && !s.sq) { cur.push(s.a + s.b); i += s.k; continue; }
    if (/^[a-z]{3}$/.test(w) && [...w].every(isPt) && new Set(w).size === 3) { cur.push(w.toUpperCase()); i++; continue; }
    cur.push(/^[A-Z]$/.test(T[i].o) || cur.length === 0 ? T[i].o : T[i].o[0].toLowerCase() + T[i].o.slice(1)); i++;
  }
  flush();
  return { lines, valid };
}

/* ---------- affichage ---------- */
const fr = v => String(Math.round(v * 1e6) / 1e6).replace('.', ',');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function opHTML(x) {
  if (x.t === 'hole') return '<i class="hole">…</i>';
  if (x.t === 'root') return '√<span class="rad">' + (x.in ? sideHTML(x.in) : '…') + '</span>';
  const s = x.t === 'seg' ? x.s : x.t === 'unk' ? '<i class="unk">' + esc(x.w) + '</i>' : fr(x.v) + (x.unit ? '\u00a0' + x.unit : '');
  return (x.sq && x.unit ? '(' + s + ')' : s) + (x.sq ? '<sup>2</sup>' : '');
}
const sideHTML = s => s.terms.map((t, i) => (i ? (t.sign < 0 ? ' − ' : ' + ') : '') + t.f.map(opHTML).join(' × ')).join('');
function lineHTML(l) {
  if (l.kind === 'txt') return esc(l.text);
  return (l.pre ? '<span class="pre">' + esc(l.pre[0].toUpperCase() + l.pre.slice(1)) + '</span> ' : '') + l.sides.map((s, i) => (i ? ' ' + l.rel[i - 1] + ' ' : '') + sideHTML(s)).join('');
}
const lineText = l => lineHTML(l).replace(/<sup>2<\/sup>/g, '²').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c));

/* ---------- correction ---------- */
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const key = s => [...s].sort().join('');
function evalSide(s, len, dbl) {
  if (!s) return null;
  let t = 0;
  for (const m of s.terms) {
    let p = m.sign;
    for (const x of m.f) {
      let v;
      if (x.t === 'num') v = x.v; else if (x.t === 'seg') v = len[key(x.s)];
      else if (x.t === 'root') { const r = evalSide(x.in, len, dbl); v = r === null || r < 0 ? null : Math.sqrt(r); } else v = null;
      if (v === null || v === undefined) return null;
      p *= x.sq ? (dbl && x.t === 'num' ? 2 * v : v * v) : v;
    }
    t += p;
  }
  return t;
}
const flat = s => (s ? s.terms.flatMap(t => t.f.flatMap(x => (x.t === 'root' ? flat(x.in) : [x]))) : []);
const solo = s => (s.terms.length === 1 && s.terms[0].f.length === 1 && s.terms[0].sign > 0 ? s.terms[0].f[0] : null);
function lin(s) { // côté formé uniquement de carrés de longueurs → coefficients
  const m = {};
  for (const t of s.terms) { if (t.f.length !== 1 || t.f[0].t !== 'seg' || !t.f[0].sq) return null; const k = key(t.f[0].s); m[k] = (m[k] || 0) + t.sign; }
  return m;
}

/* tri : {pts:'OCF', right:'C', len:{CO:3,CF:4,FO:5}, unknown:'FO', unit:'cm'} (clés triées par ordre alphabétique) */
function check(lines, tri) {
  const [p, q] = [...tri.pts].filter(x => x !== tri.right);
  const hyp = key(p + q), legs = [key(tri.right + p), key(tri.right + q)], unk = key(tri.unknown);
  const known = [hyp, ...legs].filter(k => k !== unk), sqs = known.map(k => tri.len[k] ** 2), res = tri.len[unk];
  const r = { rect: false, pyth: false, lit: false, sub: false, res: false, unit: false };
  let badRight = null, badUnit = null, litTry = false;
  const seen = (v, unit) => { if (near(v, res)) { r.unit = unit === tri.unit; badUnit = unit && unit !== tri.unit ? unit : null; } };

  const notes = lines.map(l => {
    if (l.kind === 'txt') {
      if (l.pyth) r.pyth = true;
      if (l.rect && !(l.right && l.right !== tri.right)) r.rect = true;
      if (l.right) { if (l.right !== tri.right) { badRight = l.right; return { ok: false, msg: `Regarde le petit carré sur la figure : l'angle droit n'est pas en ${l.right}.` }; } r.rect = true; }
      if (l.vals) {
        const last = l.vals[l.vals.length - 1];
        if (near(last.v, res)) { r.res = true; seen(last.v, last.unit); if (last.unit !== tri.unit) return { ok: false, msg: unitMsg(last.unit) }; }
      }
      return { ok: null };
    }
    const all = l.sides.flatMap(flat);
    if (all.some(x => x.t === 'unk')) return { ok: false, unk: true, msg: `Je n'ai pas compris « ${all.find(x => x.t === 'unk').w} ». Touche la ligne pour la corriger, ou redis-la.` };
    if (all.some(x => x.t === 'hole') || l.sides.length < 2) return { ok: false, unk: true, msg: 'Cette égalité n\'est pas terminée.' };

    const L = l.sides.map(lin);
    let wrongLit = false;
    for (let i = 1; i < L.length; i++) if (L[i - 1] && L[i]) {
      const d = {}; for (const k in L[i - 1]) d[k] = (d[k] || 0) + L[i - 1][k]; for (const k in L[i]) d[k] = (d[k] || 0) - L[i][k];
      const h = d[hyp] || 0;
      litTry = true;
      if (Math.abs(h) === 1 && legs.every(k => d[k] === -h)) r.lit = true; else wrongLit = true;
    }
    if (wrongLit) {
      const lone = l.sides.map(solo).find(x => x);
      const plus = l.sides.every(s => s.terms.every(t => t.sign > 0));
      if (plus && lone && key(lone.s) !== hyp) return { ok: false, msg: `Tu as pris ${lone.s} comme hypoténuse. L'hypoténuse est le côté en face de l'angle droit.` };
      return { ok: false, msg: 'Cette égalité n\'est pas celle de Pythagore pour ce triangle.' };
    }
    const V = l.sides.map(s => evalSide(s, tri.len));
    if (V.some((v, i) => i && (v === null || !near(v, V[i - 1])))) {
      const S = l.sides.map(solo), si = S.findIndex(x => x && x.t === 'seg' && !x.sq), D = l.sides.map(s => evalSide(s, tri.len, true));
      if (all.every(x => x.t === 'seg') && all.some(x => !x.sq)) return { ok: false, msg: 'Il manque « au carré » sur au moins une longueur.' };
      if (si >= 0 && V.some((v, i) => i !== si && near(v, V[si] ** 2))) return { ok: false, msg: `C'est la valeur de ${S[si].s}². Il reste à prendre la racine carrée.` };
      if (all.some(x => x.t === 'num' && x.sq) && D.every((v, i) => !i || near(v, D[i - 1]))) return { ok: false, msg: 'Attention : un nombre au carré, c\'est le nombre fois lui-même, pas fois 2.' };
      if (all.every(x => x.t === 'num')) return { ok: false, msg: 'Le calcul n\'est pas juste, refais-le.' };
      return { ok: false, msg: 'Cette égalité est fausse pour ce triangle. Vérifie les longueurs et le calcul.' };
    }
    // remplacement par les valeurs : les deux carrés connus apparaissent en nombres
    const num = l.sides.flatMap(s => { const x = solo(s); return (x && x.t === 'root' && x.in ? x.in : s).terms; })
      .map(t => (t.f.every(x => x.t === 'num') ? evalSide({ terms: [{ sign: 1, f: t.f }] }, {}) : null)).filter(v => v !== null);
    if (sqs.every(v => num.some(x => near(x, v))) && !all.some(x => x.t === 'seg' && key(x.s) !== unk)) r.sub = true;
    // résultat
    if (l.sides.some(s => { const x = solo(s); return x && x.t === 'seg' && !x.sq && key(x.s) === unk; })) {
      const f = l.sides.map(solo).filter(x => x && x.t === 'num' && !x.sq).pop();
      if (f) { r.res = true; seen(f.v, f.unit); if (f.unit && f.unit !== tri.unit) return { ok: false, msg: unitMsg(f.unit) }; }
    }
    return { ok: true };
  });
  function unitMsg(u) { return u.includes('²') ? `${u} mesure une aire. Ici on cherche une longueur.` : `L'unité de l'énoncé est ${tri.unit}, pas ${u}.`; }

  const steps = [
    { id: 'rect', ok: r.rect && !badRight, label: 'Dire que le triangle est rectangle', tip: badRight ? 'Vérifie en quel point est l\'angle droit.' : `Commence par « le triangle ${tri.pts} est rectangle en… ».` },
    { id: 'pyth', ok: r.pyth, label: 'Citer le théorème de Pythagore', tip: 'Dis « d\'après le théorème de Pythagore ».' },
    { id: 'lit', ok: r.lit, label: 'Écrire l\'égalité avec les lettres', tip: litTry ? 'Repère d\'abord l\'hypoténuse, en face de l\'angle droit.' : 'Dis l\'égalité avec les noms des côtés, avant les nombres.' },
    { id: 'sub', ok: r.sub, label: 'Remplacer par les valeurs', tip: 'Remplace les deux longueurs connues par leurs nombres, au carré.' },
    { id: 'res', ok: r.res, label: `Trouver ${tri.unknown}`, tip: `Termine par « ${tri.unknown} égale… ».` },
    { id: 'unit', ok: r.res && r.unit, label: 'Donner l\'unité', tip: badUnit ? 'Vérifie l\'unité.' : 'Ajoute l\'unité au résultat final.' }
  ];
  return { notes, steps, ok: steps.every(s => s.ok) && notes.every(x => x.ok !== false) };
}

function model(tri) { // une rédaction correcte, en phrases à dire
  const [p, q] = [...tri.pts].filter(x => x !== tri.right), R = tri.right, h = p + q, u = tri.unknown;
  const len = s => fr(tri.len[key(s)]), sq = s => fr(tri.len[key(s)] ** 2);
  const out = [`Le triangle ${tri.pts} est rectangle en ${R}`, 'D\'après le théorème de Pythagore', `${h} au carré égale ${p + R} au carré plus ${R + q} au carré`];
  if (key(u) === key(h)) out.push(`${u} au carré égale ${len(p + R)} au carré plus ${len(R + q)} au carré`, `${u} au carré égale ${sq(p + R)} plus ${sq(R + q)}`);
  else { const k = key(u) === key(p + R) ? R + q : p + R; out.push(`${u} au carré égale ${len(h)} au carré moins ${len(k)} au carré`, `${u} au carré égale ${sq(h)} moins ${sq(k)}`); }
  out.push(`${u} au carré égale ${sq(u)}`, `${u} égale racine de ${sq(u)}`, `${u} égale ${len(u)} ${tri.unit}`);
  return out;
}
// combien de mots ont été compris comme des maths : sert à départager les propositions du micro, sans regarder si c'est juste
function clarity(text, tri) {
  let s = 0;
  for (const l of parse(text, tri).lines) {
    if (l.kind === 'eq') for (const x of l.sides.flatMap(flat)) s += x.t === 'unk' ? -2 : x.t === 'hole' ? 0 : 1;
    else s += (l.pyth ? 1 : 0) + (l.rect ? 1 : 0) + (l.right ? 1 : 0);
  }
  return s;
}

const api = { parse, check, model, clarity, lineHTML, lineText, key, fr };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Maths = api;
})(typeof self !== 'undefined' ? self : this);
