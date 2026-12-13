import { useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { parseAnswer, stripEcho, isSkip, unambiguous, pickPair, vocabulary } from './quiz';

const BLUE = '#1f4fd8', YELLOW = '#ffd23f', NAVY = '#10204f', GREEN = '#2fd27a', RED = '#ff5a5a';
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const fmt = s => s.toFixed(1).replace('.', ',');

export default function App() {
  const [screen, setScreen] = useState('setup'); // setup | play | end
  const [tables, setTables] = useState([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const [mode, setMode] = useState(-1); // -1 = 1 minute chrono, sinon nombre de questions
  const [voice, setVoice] = useState(true);
  const [upto, setUpto] = useState(10);
  const [best, setBest] = useState(0);
  const [q, setQ] = useState([7, 8]);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(60);
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState('');
  const [verdict, setVerdict] = useState(null); // {ok, text}
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [result, setResult] = useState(null);
  const [typed, setTyped] = useState('');

  // état de la partie lu par les écouteurs du micro (toujours à jour)
  const g = useRef({ active: false, locked: true, a: 7, b: 8, t0: 0, full: '', baseFull: '', settle: null, times: [], errors: [], score: 0, i: 0, end: 0, last: null, timer: null, cfg: null });

  // réglages gardés d'une fois sur l'autre
  useEffect(() => {
    AsyncStorage.getItem('cfg').then(v => {
      if (!v) return;
      const c = JSON.parse(v);
      if (c.tables) setTables(c.tables);
      if (c.mode !== undefined) setMode(c.mode);
      if (c.voice !== undefined) setVoice(c.voice);
      if (c.upto) setUpto(c.upto);
      if (c.best) setBest(c.best);
    }).catch(() => {});
  }, []);
  useEffect(() => { AsyncStorage.setItem('cfg', JSON.stringify({ tables, mode, voice, upto, best })).catch(() => {}); }, [tables, mode, voice, upto, best]);

  /* ---------- micro ---------- */
  const startMic = () => {
    const onDevice = ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
    g.current.full = ''; g.current.baseFull = '';
    ExpoSpeechRecognitionModule.start({
      lang: 'fr-FR',
      interimResults: true,
      continuous: true,
      maxAlternatives: 1,
      requiresOnDeviceRecognition: onDevice, // reconnaissance sur le téléphone : bien plus rapide
      addsPunctuation: false,
      contextualStrings: vocabulary(12),
      iosTaskHint: 'confirmation',
      iosVoiceProcessingEnabled: true, // limite l'écho de la voix du téléphone dans le micro
      iosCategory: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker', 'allowBluetooth'], mode: 'default' },
    });
  };

  useSpeechRecognitionEvent('start', () => { setListening(true); setMicError(''); });
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    // la reconnaissance s'arrête parfois toute seule : on la relance aussitôt pendant la partie
    if (g.current.active) setTimeout(() => g.current.active && startMic(), 50);
  });
  useSpeechRecognitionEvent('error', e => {
    if (e.error === 'not-allowed') { setMicError('Autorise le micro et la reconnaissance vocale dans Réglages > Tables.'); g.current.active && stop(); }
    else if (e.error !== 'no-speech' && e.error !== 'aborted') setMicError('Micro : ' + (e.message || e.error));
  });
  useSpeechRecognitionEvent('result', e => {
    const s = g.current;
    const full = (e.results[0]?.transcript || '').replace(/\s+/g, ' ').trim();
    s.full = full;
    if (s.locked || !s.active) { s.baseFull = full; return; }
    if (full === s.baseFull) return;
    let tail;
    if (full.startsWith(s.baseFull)) tail = full.slice(s.baseFull.length);
    else if (full.length < s.baseFull.length) { s.baseFull = ''; tail = full; } // nouvelle phrase
    else { const w = full.split(' '); tail = w.slice(-Math.max(1, Math.min(4, w.length - s.baseFull.split(' ').length))).join(' '); }
    onHeard(tail.trim(), e.isFinal);
  });

  function onHeard(raw, final) {
    const s = g.current;
    const text = stripEcho(raw);
    clearTimeout(s.settle);
    if (!text) return;
    setHeard(text);
    const v = parseAnswer(text), good = s.a * s.b;
    if (isSkip(text)) return answer(null);
    if (v === null) return;
    if (v === good && (final || unambiguous(good))) return answer(v);
    if (final) return answer(v);
    s.settle = setTimeout(() => answer(v), v === good ? 400 : 750);
  }

  /* ---------- partie ---------- */
  function ask() {
    const s = g.current;
    const p = pickPair(s.cfg.tables, s.cfg.upto, s.last);
    s.last = p; s.a = p[0]; s.b = p[1];
    setQ(p); setHeard(''); setVerdict(null); setTyped(''); setIndex(s.i);
    s.baseFull = s.full; s.t0 = Date.now(); s.locked = false;
    if (s.cfg.voice) { Speech.stop(); Speech.speak(`${p[0]} fois ${p[1]}`, { language: 'fr-FR', rate: 1.15 }); }
  }

  function answer(n) {
    const s = g.current;
    if (s.locked || !s.active) return;
    s.locked = true; s.baseFull = s.full; clearTimeout(s.settle);
    Speech.stop();
    const good = s.a * s.b, sec = (Date.now() - s.t0) / 1000;
    if (n === good) {
      s.score++; s.times.push(sec); setScore(s.score);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setVerdict({ ok: true, text: `${good} · ${fmt(sec)} s` });
    } else {
      s.errors.push([s.a, s.b]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setVerdict({ ok: false, text: `${s.a} × ${s.b} = ${good}` });
    }
    s.i++;
    const done = s.cfg.mode > 0 && s.i >= s.cfg.mode;
    setTimeout(() => { if (!s.active) return; done ? finish() : ask(); }, n === good ? 150 : 1000);
  }

  async function start() {
    if (!tables.length) return;
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) { setMicError('Autorise le micro et la reconnaissance vocale pour répondre à voix haute.'); }
    const s = g.current;
    Object.assign(s, { active: true, locked: true, score: 0, i: 0, times: [], errors: [], last: null, cfg: { tables, upto, voice, mode } });
    setScore(0); setResult(null); setScreen('play');
    if (perm.granted) startMic();
    clearInterval(s.timer);
    if (mode < 0) {
      s.end = Date.now() + 60000; setLeft(60);
      s.timer = setInterval(() => {
        const l = Math.max(0, Math.ceil((s.end - Date.now()) / 1000));
        setLeft(l);
        if (l <= 0) finish();
      }, 200);
    }
    ask();
  }

  function finish() {
    const s = g.current;
    if (!s.active) return;
    s.active = false; s.locked = true;
    clearInterval(s.timer); clearTimeout(s.settle);
    Speech.stop();
    ExpoSpeechRecognitionModule.abort();
    const avg = s.times.length ? s.times.reduce((x, y) => x + y, 0) / s.times.length : 0;
    const record = s.cfg.mode < 0 && s.score > best;
    if (record) setBest(s.score);
    const uniq = [...new Map(s.errors.map(e => [e.join('x'), e])).values()];
    setResult({ score: s.score, total: s.i, avg, record, chrono: s.cfg.mode < 0, errors: uniq, prevBest: best });
    setScreen('end');
  }
  const stop = () => finish();

  const submitTyped = () => { const n = parseAnswer(typed); if (n !== null) answer(n); };

  /* ---------- écrans ---------- */
  const Seg = ({ items, value, onChange }) => (
    <View style={st.row}>
      {items.map(([v, label]) => (
        <Pressable key={String(v)} onPress={() => onChange(v)} style={[st.seg, v === value && st.segOn]}>
          <Text style={[st.segTx, v === value && st.segTxOn]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );

  if (screen === 'setup') return (
    <SafeAreaView style={st.bg}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={st.wrap}>
        <Text style={st.h1}>Tables à l'oral</Text>
        <Text style={st.sub}>Réponds à voix haute, le plus vite possible.{best ? `  Record : ${best} en 1 minute.` : ''}</Text>
        <Text style={st.lbl}>Tables à travailler</Text>
        <View style={st.chips}>
          {ALL.map(t => {
            const on = tables.includes(t);
            return (
              <Pressable key={t} onPress={() => setTables(on ? tables.filter(x => x !== t) : [...tables, t].sort((a, b) => a - b))} style={[st.chip, on && st.chipOn]}>
                <Text style={[st.chipTx, on && st.chipTxOn]}>{t}</Text>
              </Pressable>
            );
          })}
        </View>
        <Seg items={[[1, 'Toutes'], [0, 'Aucune']]} value={-9} onChange={v => setTables(v ? ALL : [])} />
        <Text style={st.lbl}>Mode de jeu</Text>
        <Seg items={[[-1, '1 minute chrono'], [10, '10 questions'], [20, '20 questions']]} value={mode} onChange={setMode} />
        <Text style={st.lbl}>Lire la question à voix haute</Text>
        <Seg items={[[true, 'Oui'], [false, 'Non']]} value={voice} onChange={setVoice} />
        <Text style={st.lbl}>Multiplier jusqu'à</Text>
        <Seg items={[[10, '× 10'], [11, '× 11'], [12, '× 12']]} value={upto} onChange={setUpto} />
        <Pressable onPress={start} style={[st.big, !tables.length && { opacity: 0.5 }]}>
          <Text style={st.bigTx}>{tables.length ? 'Commencer' : 'Choisis au moins une table'}</Text>
        </Pressable>
        {!!micError && <Text style={st.note}>{micError}</Text>}
      </ScrollView>
    </SafeAreaView>
  );

  if (screen === 'play') return (
    <SafeAreaView style={st.bg}>
      <StatusBar style="light" />
      <View style={st.wrap}>
        <View style={st.stats}>
          <Text style={st.stat}>{mode < 0 ? `${left} s` : `Question ${index + 1} / ${mode}`}</Text>
          <Text style={st.stat}>Score {score}</Text>
        </View>
        {mode < 0 && <View style={st.bar}><View style={[st.barIn, { width: `${(60 - left) / 60 * 100}%` }]} /></View>}
        <View style={st.card}>
          <Text style={st.q} adjustsFontSizeToFit numberOfLines={1}>{q[0]} <Text style={{ color: BLUE }}>×</Text> {q[1]}</Text>
          <Text style={[st.verdict, { color: verdict ? (verdict.ok ? GREEN : RED) : 'transparent' }]}>{verdict ? verdict.text : ' '}</Text>
          <Text style={st.heard}>{heard ? `« ${heard} »` : listening ? 'J’écoute…' : ' '}</Text>
          <View style={[st.dot, { backgroundColor: listening ? RED : '#9fb0e6' }]} />
          <View style={st.typeRow}>
            <TextInput value={typed} onChangeText={setTyped} onSubmitEditing={submitTyped} keyboardType="number-pad" returnKeyType="done" placeholder="ou tape" placeholderTextColor="#9fb0e6" style={st.input} />
            <Pressable onPress={submitTyped} style={st.ok}><Text style={st.okTx}>OK</Text></Pressable>
          </View>
        </View>
        {!!micError && <Text style={st.note}>{micError}</Text>}
        <Text style={st.note}>Tu peux répondre pendant la lecture. Dis « passe » pour sauter.</Text>
        <Pressable onPress={stop} style={st.ghost}><Text style={st.ghostTx}>Arrêter</Text></Pressable>
      </View>
    </SafeAreaView>
  );

  const r = result || { score: 0, total: 0, errors: [] };
  return (
    <SafeAreaView style={st.bg}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={st.wrap}>
        <View style={st.card}>
          <Text style={st.endLbl}>Résultat</Text>
          <Text style={st.score}>{r.chrono ? r.score : `${r.score} / ${r.total}`}</Text>
          <Text style={st.msg}>
            {r.chrono ? `bonne${r.score > 1 ? 's' : ''} réponse${r.score > 1 ? 's' : ''} en 1 minute. ${r.record ? 'Nouveau record !' : `Ton record : ${r.prevBest}.`}` : ''}
            {r.avg ? `\nTemps moyen : ${fmt(r.avg)} s par bonne réponse.` : ''}
          </Text>
          {r.errors.length > 0 && <>
            <Text style={st.endLbl}>À revoir</Text>
            <View style={st.errs}>{r.errors.map(([a, b]) => <Text key={a + 'x' + b} style={st.err}>{a} × {b} = {a * b}</Text>)}</View>
          </>}
        </View>
        <Pressable onPress={start} style={st.big}><Text style={st.bigTx}>Rejouer</Text></Pressable>
        <Pressable onPress={() => setScreen('setup')} style={st.ghost}><Text style={st.ghostTx}>Réglages</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  bg: { flex: 1, backgroundColor: BLUE },
  wrap: { padding: 20, gap: 12, flexGrow: 1 },
  h1: { color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 8 },
  sub: { color: '#c9d6ff', fontSize: 16 },
  lbl: { color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { width: 58, height: 56, borderRadius: 14, borderWidth: 2, borderColor: '#c9d6ff', alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: YELLOW, borderColor: YELLOW },
  chipTx: { color: '#fff', fontSize: 22, fontWeight: '800' },
  chipTxOn: { color: NAVY },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  seg: { minHeight: 46, paddingHorizontal: 16, borderRadius: 14, borderWidth: 2, borderColor: '#c9d6ff', justifyContent: 'center' },
  segOn: { backgroundColor: '#fff', borderColor: '#fff' },
  segTx: { color: '#fff', fontSize: 16, fontWeight: '700' },
  segTxOn: { color: NAVY },
  big: { backgroundColor: YELLOW, borderRadius: 16, minHeight: 58, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  bigTx: { color: NAVY, fontSize: 20, fontWeight: '800' },
  ghost: { borderRadius: 16, minHeight: 50, borderWidth: 2, borderColor: '#c9d6ff', alignItems: 'center', justifyContent: 'center' },
  ghostTx: { color: '#fff', fontSize: 17, fontWeight: '700' },
  note: { color: '#c9d6ff', fontSize: 14, textAlign: 'center' },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { color: '#fff', fontSize: 22, fontWeight: '800' },
  bar: { height: 10, borderRadius: 6, backgroundColor: 'rgba(255,255,255,.25)', overflow: 'hidden' },
  barIn: { height: '100%', backgroundColor: YELLOW },
  card: { backgroundColor: '#fff', borderRadius: 28, padding: 22, alignItems: 'center', gap: 8 },
  q: { color: NAVY, fontSize: 96, fontWeight: '800' },
  verdict: { fontSize: 28, fontWeight: '800' },
  heard: { color: NAVY, opacity: 0.7, fontSize: 18, minHeight: 24 },
  dot: { width: 16, height: 16, borderRadius: 8 },
  typeRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  input: { width: 120, height: 50, borderRadius: 14, borderWidth: 2, borderColor: '#9fb0e6', textAlign: 'center', fontSize: 22, color: NAVY },
  ok: { backgroundColor: NAVY, borderRadius: 14, paddingHorizontal: 18, justifyContent: 'center' },
  okTx: { color: '#fff', fontSize: 18, fontWeight: '800' },
  endLbl: { color: NAVY, fontSize: 16, fontWeight: '800' },
  score: { color: BLUE, fontSize: 80, fontWeight: '800' },
  msg: { color: NAVY, fontSize: 17, textAlign: 'center' },
  errs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  err: { backgroundColor: 'rgba(255,90,90,.15)', color: NAVY, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontWeight: '800', overflow: 'hidden' },
});
