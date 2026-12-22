// node --test pythagore/maths.test.js
const test = require('node:test'), assert = require('node:assert');
const M = require('./maths.js');
const mk = (pts, right, a, b, unknown, unit = 'cm') => {
  const [p, q] = [...pts].filter(x => x !== right);
  return { pts, right, unknown, unit, len: { [M.key(right + p)]: a, [M.key(right + q)]: b, [M.key(p + q)]: Math.hypot(a, b) } };
};
const A = mk('OCF', 'C', 3, 4, 'OF'), H = mk('OFH', 'F', 6, 8, 'OH'), K = mk('CFH', 'F', 5, 12, 'FH'), O = mk('OCH', 'O', 9, 12, 'CH');
const read = (s, t = A) => M.parse(s, t).lines.map(M.lineText);

// [triangle, ce que le micro écrit, ce que la copie doit montrer]
const cases = [
  [A, 'OF au carré égale OC au carré plus CF au carré', ['OF² = OC² + CF²']],
  [A, 'o f au carré est égal à o c au carré plus c f au carré', ['OF² = OC² + CF²']],
  [A, 'OF² = OC² + CF²', ['OF² = OC² + CF²']],
  [A, 'OF2 = OC2 + CF2', ['OF² = OC² + CF²']],
  [A, "œuf au carré égal au c'est au carré plus c'est f au carré", ['OF² = OC² + CF²']],
  [A, 'off au carré est égal à oser au carré plus chef au carré', ['OF² = OC² + CF²']],
  [A, 'FO carré égale CO carré plus FC carré', ['FO² = CO² + FC²']],
  [A, 'faux au carré égale seau au carré plus effacer au carré', ['FO² = CO² + FC²']],
  [A, 'OFO carré égale OCO carré plus CFO carré', ['OF² = OC² + CF²']],
  [A, 'OF au quart égale OC au car plus CF au carré', ['OF² = OC² + CF²']],
  [H, 'OH au carré égale OF au carré plus FH au carré', ['OH² = OF² + FH²']],
  [H, 'oh au carré est égal à œuf au carré plus f hache au carré', ['OH² = OF² + FH²']],
  [H, 'ho au carré égale faux au carré plus hf au carré', ['HO² = FO² + HF²']],
  [K, "c'est hache au carré égale cf au carré plus fh au carré", ['CH² = CF² + FH²']],
  [K, 'FH au carré égale CH au carré moins CF au carré', ['FH² = CH² − CF²']],
  [O, 'CH au carré égale au c au carré plus au h au carré', ['CH² = OC² + OH²']],
  [O, 'hacher au carré égale OC au carré plus OH au carré', ['HC² = OC² + OH²']],
  [A, 'OF au carré égale 3 au carré plus 4 au carré OF au carré égale 9 plus 16 OF au carré égale 25', ['OF² = 3² + 4²', 'OF² = 9 + 16', 'OF² = 25']],
  [A, 'OF au carré égale trois au carré plus quatre au carré', ['OF² = 3² + 4²']],
  [A, 'OF au carré égale neuf plus seize égale vingt-cinq', ['OF² = 9 + 16 = 25']],
  [A, 'OF égale racine carrée de 25 OF égale 5 centimètres', ['OF = √25', 'OF = 5 cm']],
  [A, 'donc OF mesure 5 cm', ['Donc OF mesure 5 cm']],
  [A, 'OF égale racine de 9 plus 16', ['OF = √9 + 16']],
  [A, 'OF au carré égale 1,5 au carré plus deux virgule cinq au carré', ['OF² = 1,5² + 2,5²']],
  [A, 'OF au carré égale cent soixante-neuf', ['OF² = 169']],
  [A, 'OF au carré égale cent quarante-quatre plus quatre-vingt-un', ['OF² = 144 + 81']],
  [A, 'OF au carré égale deux cent quatre-vingt-neuf', ['OF² = 289']],
  [A, 'OF au carré égale soixante et onze plus quatre-vingt-dix-neuf', ['OF² = 71 + 99']],
  [A, 'OF au carré égale 3x3 + 4x4', ['OF² = 3 × 3 + 4 × 4']],
  [A, "Le triangle OCF est rectangle en C d'après le théorème de Pythagore on a OF au carré égale OC au carré plus CF au carré",
    ['Le triangle OCF est rectangle en C', "D'après le théorème de Pythagore", 'On a OF² = OC² + CF²']],
  [A, "le triangle au c'est f est rectangle en c'est", ['Le triangle OCF est rectangle en C']],
  [H, 'le triangle OFH est rectangle en effe', ['Le triangle OFH est rectangle en F']],
  [O, 'le triangle O C H est rectangle en haut', ['Le triangle OCH est rectangle en O']],
  [A, "j'utilise le théorème de pita gore", ["J'utilise le théorème de Pythagore"]],
  [A, "l'hypoténuse est OF", ["L'hypoténuse est OF"]],
  [A, 'dans un triangle rectangle les deux côtés', ['Dans un triangle rectangle les deux côtés']],
  [A, 'OF au carré égale 9 plus 15 efface OF au carré égale 9 plus 16', ['OF² = 9 + 16']],
  [A, 'OF égale 6 non efface la dernière ligne OF égale 5', ['OF = 5']],
  [A, 'OF égale 6 efface tout OF égale 5', ['OF = 5']],
  [A, 'OF au carré égale bidule au carré plus CF au carré', ['OF² = bidule² + CF²']],
  [A, 'OF au carré égale OC au carré plus', ['OF² = OC² + …']],
  [A, "la longueur de l'échelle est de 5 mètres", ["La longueur de l'échelle est de 5 m"]],
  [A, 'OF au carré euh égale euh neuf plus heu seize', ['OF² = 9 + 16']],
  [A, 'OC égale 3 cm et CF égale 4 cm', ['OC = 3 cm', 'Et CF = 4 cm']]
];
for (const [t, s, want] of cases) test(s, () => assert.deepEqual(read(s, t).map(x => x.replace(/\u00a0/g, ' ')), want));

test('« valide » seulement à la fin', () => {
  assert.equal(M.parse('OF égale 5 cm je valide', A).valid, true);
  assert.equal(M.parse("OF égale 5 cm j'ai fini", A).valid, true);
  assert.equal(M.parse('je valide OF égale 5 cm', A).valid, false);
});

const go = (s, t = A) => M.check(M.parse(s, t).lines, t);
const failed = r => r.steps.filter(x => !x.ok).map(x => x.id);
const START = "le triangle OCF est rectangle en C d'après le théorème de Pythagore ";
test('la rédaction modèle est acceptée, dans tous les triangles', () => {
  for (const pts of ['OCF', 'OCH', 'OFH', 'CFH']) for (const right of pts) for (const u of [pts[0] + pts[1], pts[1] + pts[2], pts[0] + pts[2]])
    for (const [a, b] of [[3, 4], [5, 12], [8, 15], [1.5, 2]]) for (const sep of [' ', '\n']) {
      const t = mk(pts, right, a, b, u, 'm'), s = M.model(t).join(sep), r = go(s, t);
      assert.ok(r.ok, s + JSON.stringify(r) + JSON.stringify(read(s, t)));
    }
});
test('erreurs repérées sans être corrigées en douce', () => {
  let r = go(START + 'OC au carré égale OF au carré plus CF au carré');
  assert.match(r.notes.at(-1).msg, /OC comme hypoténuse/);
  r = go('OF égale OC plus CF'); assert.match(r.notes[0].msg, /au carré/);
  r = go('OF au carré égale 6 plus 8'); assert.equal(r.notes[0].ok, false);
  r = go('OF au carré égale 3 au carré plus 4 au carré égale 14'); assert.equal(r.notes[0].ok, false);
  r = go('3 au carré plus 4 au carré égale 14'); assert.match(r.notes[0].msg, /fois 2/);
  r = go('OF égale 25 cm'); assert.match(r.notes[0].msg, /racine/);
  r = go('le triangle OCF est rectangle en O'); assert.equal(r.notes[0].ok, false);
  r = go('OF égale 5 cm carrés'); assert.match(r.notes[0].msg, /aire/);
  r = go('OF égale 5 m'); assert.match(r.notes[0].msg, /unité/);
});
test('étapes oubliées', () => {
  const end = 'OF au carré égale OC au carré plus CF au carré OF au carré égale 3 au carré plus 4 au carré OF au carré égale 25 OF égale 5';
  assert.deepEqual(failed(go(START + end)), ['unit']);
  assert.deepEqual(failed(go(end + ' cm')), ['rect', 'pyth']);
  assert.deepEqual(failed(go(START + 'OF égale 5 cm')), ['lit', 'sub']);
  assert.deepEqual(failed(go(START + "OF au carré égale OC au carré plus CF au carré 3 au carré plus 4 au carré égale 25 la longueur OF est de 5 cm")), []);
});

test('aucun mélange de mots ne bloque la lecture, et une ligne réaffichée se relit pareil', () => {
  const w = "OF OC CF au carré carré plus égale égale moins fois racine de 25 3 cm est c'est donc or on a le triangle rectangle en C Pythagore efface d'après trois vingt et bidule , ² efface j'ai fini".split(' ');
  let x = 7; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) {
    const s = Array.from({ length: 1 + Math.floor(rnd() * 14) }, () => w[Math.floor(rnd() * w.length)]).join(' ');
    const l = M.parse(s, A).lines; M.check(l, A); l.map(M.lineHTML);
  }
  for (const s of M.model(A)) { const a = read(s); assert.deepEqual(read(a.join(' ')), a); }
});
