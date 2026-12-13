// Logique partagée : compréhension des nombres dits en français, écho de la question, tirage des calculs.

const W = {zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,vingts:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100,cents:100};
const SOUND = {sang:'cent',sans:'cent',san:'cent',sens:'cent',cet:'sept',cette:'sept',set:'sept',de:'deux',des:'deux',ui:'huit',oui:'huit',neuve:'neuf',dis:'dix',dit:'dix',sis:'six',cinque:'cinq',saint:'cinq',sain:'cinq',quatres:'quatre',vain:'vingt',vin:'vingt',vins:'vingt',vint:'vingt',hein:'un',trentes:'trente'};

function wordsToNum(tokens) {
  let total = 0, cur = 0, any = false;
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    if (w === 'et') continue;
    if (w === 'quatre' && /^vingts?$/.test(tokens[i + 1] || '')) { cur += 80; i++; any = true; continue; }
    if (!(w in W)) return null;
    const v = W[w]; any = true;
    if (v === 100) { total += (cur || 1) * 100; cur = 0; }
    else if (v >= 10 && v <= 16 && (cur === 60 || cur === 80)) cur += v;
    else if (v < 10 && cur % 10 === 0 && cur >= 20) cur += v;
    else if (v >= 7 && v < 10 && cur === 10) cur += v;
    else if (v < 17 && cur === 0) cur = v;
    else if (v >= 20 && cur === 0) cur = v;
    else if (v === 10 && cur % 10 === 0) cur += 10;
    else return null;
  }
  return any ? total + cur : null;
}

export function parseAnswer(text) {
  const raw = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const digits = raw.match(/\d+/g);
  if (digits) return +digits[digits.length - 1];
  const toks = raw.replace(/[-',.!?]/g, ' ').split(/\s+/).filter(Boolean).map(w => SOUND[w] || w);
  let e = toks.length;
  while (e > 0 && !(toks[e - 1] in W)) e--;
  if (!e) return null;
  let s = e;
  while (s > 0 && (toks[s - 1] in W || toks[s - 1] === 'et')) s--;
  for (let k = s; k < e; k++) { const v = wordsToNum(toks.slice(k, e)); if (v !== null) return v; }
  return null;
}

// Enlève l'écho de la question lue par le téléphone (« sept fois huit »).
export function stripEcho(t) {
  const n = t.toLowerCase().replace(/[×*]/g, ' fois ').replace(/(\d)\s*x\s*(\d)/g, '$1 fois $2');
  return n.replace(/(\S+\s+)?fois(\s+\S+)?/g, ' ').replace(/\s+/g, ' ').trim();
}

export const isSkip = t => /pass|suivant|sais pas/i.test(t);

// Une bonne réponse qui ne peut pas être le début d'un nombre plus long est validée sans attendre.
export const unambiguous = n => !(n <= 10 || n % 10 === 0 || n === 4);

export function pickPair(tables, upto, last) {
  let a, b, tries = 0;
  do {
    a = tables[Math.floor(Math.random() * tables.length)];
    b = 1 + Math.floor(Math.random() * upto);
    tries++;
  } while (tries < 20 && last && ((a === last[0] && b === last[1]) || (a === last[1] && b === last[0])));
  return Math.random() < 0.5 ? [a, b] : [b, a];
}

// Mots que la reconnaissance vocale doit s'attendre à entendre : tous les résultats possibles.
export function vocabulary(upto = 12) {
  const set = new Set();
  for (let a = 1; a <= 12; a++) for (let b = 1; b <= upto; b++) set.add(String(a * b));
  return [...set];
}
