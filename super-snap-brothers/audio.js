// Effects and most music are generated here. Level 3 plays a recorded track, audio/level3.mp3.
const Snd = (() => {
  let ac, out, timer, song, n = 0, next = 0, muted = false, tempo = 1;
  const start = () => { if (typeof UNMUTE !== "undefined") UNMUTE.unlock(); /* the arcade's unmute.js: sound on iPhones set to silent */ if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination); } if (ac.state !== "running" && !document.hidden) ac.resume().catch(() => {}); };
  const sleep = off => { if (ac) (off ? ac.suspend() : ac.resume()).catch(() => {}); }; // phones keep playing in a pocket otherwise
  const tone = (f, d, type = "square", v = .12, to = f, at = 0) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
  let nb; const noise = (d, v = .25, cut = 1200, at = 0) => { if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; f.type = "lowpass"; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(80, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .3); s.stop(t + d); };
  const fx = {
    jump: () => tone(280, .18, "square", .09, 620), coin: () => { tone(988, .07, "square", .08); tone(1319, .22, "square", .08, 1319, .07); },
    stomp: () => { tone(320, .14, "square", .12, 90); noise(.1, .15, 900); }, punch: () => noise(.13, .3, 1600), clang: () => { tone(210, .2, "sawtooth", .12, 120); noise(.12, .2, 3000); },
    shoot: () => { tone(170, .16, "square", .14, 60); noise(.12, .22, 2200); }, boom: () => { noise(.5, .45, 1500); tone(90, .4, "sine", .3, 30); }, hurt: () => tone(420, .3, "sawtooth", .13, 80),
    heart: () => [523, 659, 784].forEach((f, i) => tone(f, .12, "square", .08, f, i * .07)), warn: () => tone(660, .1, "square", .05), laser: () => { tone(1500, .7, "sawtooth", .08, 180); noise(.6, .15, 5000); },
    flame: () => noise(.18, .14, 900), power: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .2, "square", .1, f, i * .1)), lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .4, "triangle", .2, f * .97, i * .28)), check: () => { tone(660, .1); tone(880, .2, "square", .1, 880, .1); },
  };
  // Songs: a chord root per bar (semitones from A2) and a sixteen-step lead pattern.
  // The foundry: a slow, heavy machine rhythm in D minor. notes: per bar, [step, semitone, length].
  const FOUNDRY = { bass: [-7, -7, -4, -6, -7, -7, -11, -9], notes: [
    [[0,17,3],[3,20,3],[6,24,4],[10,22,2],[12,20,4]], [[0,17,3],[3,20,3],[6,22,5],[12,17,4]], [[0,20,3],[3,24,3],[6,27,4],[10,24,2],[12,22,4]], [[0,18,6],[6,22,5],[12,25,4]],
    [[0,17,3],[3,20,3],[6,24,4],[10,22,2],[12,20,4]], [[0,29,5],[6,27,2],[8,24,4],[12,20,4]], [[0,25,3],[3,22,3],[6,25,5],[12,24,4]], [[0,22,4],[4,19,4],[8,16,4],[12,19,4]] ] };
  const anvil = (at, v) => [1180, 1783, 2741].forEach((f, i) => tone(f, .3 - i * .07, "triangle", v / (i + 1), f * .995, at));
  const foundry = (i, bar, at, d) => { const root = FOUNDRY.bass[bar % 8], calm = bar % 16 >= 8 && bar % 16 < 12; // four bars of machinery alone give the tune a rest
    if ([0, 3, 6, 8, 11, 14].includes(i)) { tone(hz(root), d * 1.9, "sawtooth", .075, undefined, at); tone(hz(root - 12), d * 2.2, "triangle", .15, undefined, at); }
    if (i === 0 || i === 8 || i === 10) tone(120, .12, "sine", .24, 36, at); if (i % 8 === 4) { anvil(at, .05); noise(.12, .11, 2600, at); } if (i % 4 === 2) noise(.035, .05, 7000, at); if (i === 14 && bar % 2) noise(.42, .05, 9000, at);
    if (calm) { if (i % 2 === 0) tone(hz(root + [24, 31, 27, 36][(i / 2) % 4]), d, "square", .02, undefined, at); } else for (const [s, k, l] of FOUNDRY.notes[bar % 8]) if (s === i) { tone(hz(k), d * l, "square", .04, undefined, at); tone(hz(k - 12) * 1.004, d * l, "sawtooth", .022, undefined, at); } };
  const songs = {
    title: { bpm: 126, roots: [3, 8, 10, 3], lead: [12, 0, 16, 19, 0, 16, 24, 0, 19, 0, 16, 12, 0, 14, 16, 0] },
    meadow: { bpm: 138, roots: [3, 3, 8, 10], lead: [12, 0, 16, 0, 19, 16, 0, 24, 0, 19, 0, 16, 14, 0, 12, 0] },
    foundry: { bpm: 104, play: foundry },
    hall: { bpm: 132, roots: [0, -2, -4, -5], lead: [12, 0, 12, 15, 0, 19, 0, 18, 0, 15, 0, 12, 10, 0, 12, 0] },
    boss: { bpm: 156, roots: [0, 0, 1, -2], lead: [12, 0, 24, 12, 0, 19, 12, 18, 0, 12, 17, 0, 15, 12, 13, 0] },
    ending: { bpm: 100, roots: [3, 10, 8, 3], lead: [12, 0, 0, 16, 0, 0, 19, 0, 24, 0, 0, 19, 0, 16, 14, 0] } };
  const hz = s => 110 * 2 ** (s / 12);
  // Recorded tracks: file, loop start and end in seconds, volume. The generated song named in spare plays if the file cannot load.
  const files = { credlox: { src: "level3.mp3", from: 42.093, to: 122.093, gain: .5, spare: "boss" } }; let src = null;
  const bytes = async f => { const d = window.ASSETS && window.ASSETS[f]; if (d) return Uint8Array.from(atob(d.split(",")[1]), c => c.charCodeAt(0)).buffer; const r = await fetch("audio/" + f); if (!r.ok) throw new Error(f); return r.arrayBuffer(); };
  const load = f => f.load ||= bytes(f.src).then(b => ac.decodeAudioData(b)).then(b => { f.buf = b; }).catch(() => { f.failed = true; });
  const halt = () => { if (src) { const { s, g } = src; src = null; g.gain.setTargetAtTime(0, ac.currentTime, .06); s.stop(ac.currentTime + .4); } };
  const playFile = f => { load(f); if (!f.buf || (src && src.f === f)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = f.buf; s.loop = true; s.playbackRate.value = tempo; s.loopStart = f.from; s.loopEnd = f.to; g.gain.value = f.gain; s.connect(g).connect(out); s.start(); src = { s, g, f }; };
  const tick = () => { if (!ac || ac.state !== "running") return; for (const k in files) load(files[k]); if (src && files[song] !== src.f) halt(); if (!song) return; const file = files[song]; if (file && !file.failed) { playFile(file); return; } const s = songs[file ? file.spare : song], d = 15 / s.bpm / tempo; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .15) { const at = next - ac.currentTime, i = n % 16, r = s.roots ? s.roots[(n >> 4) % 4] : 0; if (s.play) { s.play(i, n >> 4, at, d); n++; next += d; continue; } if (i % 2 === 0) tone(hz(r - (i % 4 ? 0 : 12)), d * 1.6, "triangle", .16, undefined, at); const l = s.lead[i]; if (l && ((n >> 6) % 2 === 0 || i % 4 !== 2)) tone(hz(r + l), d * 1.5, "square", .026, undefined, at); if (i % 8 === 4) noise(.09, .07, 3500, at); if (i % 8 === 0) tone(110, .09, "sine", .18, 40, at); n++; next += d; } };
  const hurry = k => { if (k === tempo) return; tempo = k; if (src) src.s.playbackRate.setTargetAtTime(k, ac.currentTime, .15); }; // speeds the music up when the clock runs low
  return { start, sleep, hurry, play: k => fx[k] && fx[k](), music: s => { if (song !== s) { song = s; n = 0; } if (!timer) timer = setInterval(tick, 40); }, mute: () => { muted = !muted; if (out) out.gain.value = muted ? 0 : .5; return muted; } };
})();
