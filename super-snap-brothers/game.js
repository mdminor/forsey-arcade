"use strict";
const cv = document.getElementById("c"), X = cv.getContext("2d");
let RS = 1.5; // canvas pixels per game unit
const SW = 1280, SH = 720, { max, min, abs, sin, cos, PI, floor, hypot, sign, atan2 } = Math, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), clamp = (v, a, b) => max(a, min(b, v));
const HUD = '700 24px "Courier Prime","Courier New",monospace', STEN = s => `700 ${s}px "Stardos Stencil","Stencil",Impact,serif`;

// ---------------------------------------------------------------- input
const K = {}, P = {};
let dev = matchMedia("(pointer:coarse)").matches ? "touch" : "key", idle = 0;
const press = k => { idle = 0; if (!K[k]) P[k] = true; K[k] = true; }, release = k => { K[k] = false; };
const KEYS = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", " ": "jump", z: "jump", x: "atk", j: "atk", c: "fire", k: "fire", Enter: "ok", p: "pause", Escape: "pause", m: "mute", f: "full" };
const keyOf = e => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener("keydown", e => { const k = keyOf(e); if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); Snd.start(); dev = "key"; if (k === "full") { if (!e.repeat) fullscreen(); return; } if (!e.repeat) press(k); });
const fullscreen = () => { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}); } catch {} };
document.getElementById("full").addEventListener("click", e => { fullscreen(); Snd.start(); e.currentTarget.blur(); cv.focus(); });
// Gamepad: stick or d-pad moves, the bottom button jumps, the others hit. Any standard USB or Bluetooth pad works.
const padHeld = {}; let padSony = false;
function pollPad() {
  let list = []; try { list = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch {}
  const want = {}; for (const g of list) { if (!g || !g.connected) continue; const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0, hat = g.mapping === "standard" ? 9 : g.axes[9] ?? 9, h = v => abs(hat - v) < .1;
    const w = { left: ax < -.4 || b(14) || h(.714), right: ax > .4 || b(15) || h(-.429), down: ay > .45 || b(13) || h(.143), up: (ay < -.45 || b(12) || h(-1)) && (S.mode !== "play" || (p && p.form === "dragon")), jump: b(0) || b(4) || b(6), atk: b(1) || b(2) || b(3) || b(5) || b(7), pause: b(9), pick: b(0) || b(9) };
    if (Object.values(w).some(Boolean)) { dev = "pad"; padSony = /054c|sony|dualshock|dualsense|playstation/i.test(g.id); } for (const k in w) want[k] = want[k] || w[k]; }
  for (const k of ["left", "right", "up", "down", "jump", "atk", "pause", "pick"]) { if (want[k] && !padHeld[k]) { padHeld[k] = true; if (k === "pick") { if (S.mode !== "play" || S.paused) P.ok = true; } else if (k !== "pause" || S.mode === "play") press(k); } else if (!want[k] && padHeld[k]) { padHeld[k] = false; release(k); } }
}
addEventListener("gamepaddisconnected", () => { if (S.mode === "play") S.paused = true; });
addEventListener("keyup", e => { const k = keyOf(e); if (k) release(k); });
const letGo = () => { for (const k in K) K[k] = false; for (const k in P) P[k] = false; };
addEventListener("blur", () => { letGo(); if (S.mode === "play") S.paused = true; });
document.addEventListener("visibilitychange", () => { if (document.hidden) { letGo(); if (S.mode === "play") S.paused = true; } Snd.sleep(document.hidden); });

// Touch: a stick on the left, A (jump) and B (hit) on the right. An upright phone gets the stage turned a quarter, so taps are turned to match.
const $ = id => document.getElementById(id), root = document.documentElement, upright = matchMedia("(orientation:portrait)");
let turned = false, turnOk = false, asked = false, look = "";
const local = e => turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; // screen point to stage point
$("stage").addEventListener("pointerdown", e => { Snd.start(); idle = 0; if (e.pointerType === "touch") dev = "touch"; cv.focus({ preventScroll: true });
  if (S.mode === "select") { const q = cv.getBoundingClientRect(); S.pick = (turned ? (e.clientY - q.top) / q.height : (e.clientX - q.left) / q.width) < .5 ? "t" : "r"; } if ((S.mode !== "play" && S.mode !== "post") || S.paused) P.ok = true; });
// Phones only allow sound and full screen from the end of a tap. iPhones have no full screen for pages, so a refusal is fine.
const unlock = e => { Snd.start(); if (e.type !== "pointerup" || e.pointerType !== "touch" || asked) return; asked = true; if (document.fullscreenElement || !root.requestFullscreen) return;
  try { root.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation.lock("landscape")).catch(() => {}); } catch {} };
for (const t of ["pointerup", "touchend", "click"]) addEventListener(t, unlock);
for (const t of ["contextmenu", "gesturestart", "dblclick", "selectstart"]) document.addEventListener(t, e => e.preventDefault());
document.addEventListener("touchmove", e => { if (e.cancelable && !(root.classList.contains("swipe") && $("tuck").contains(e.target))) e.preventDefault(); }, { passive: false });
$("turn").addEventListener("pointerup", () => { turnOk = true; });
// iPhone browser tabs have no full screen, but put their bars away when the page is scrolled. A card asks for that one swipe. From a Home Screen icon there are no bars.
const barsTuck = /iPhone|iPod/.test(navigator.userAgent) && !root.requestFullscreen && !navigator.standalone && !matchMedia("(display-mode:standalone),(display-mode:fullscreen)").matches;
let noTuck = false, swiping = false;
const barsShown = () => innerHeight < $("full-h").offsetHeight - 8;
$("tuck").addEventListener("touchstart", () => { swiping = true; }, { passive: true });
for (const t of ["touchend", "touchcancel"]) $("tuck").addEventListener(t, () => { swiping = false; const y = scrollY; if (y > 60) setTimeout(() => { if (!swiping && barsShown()) noTuck = true; }, 1200); }); // a real swipe that changes nothing: stop asking
$("skip").addEventListener("click", () => { noTuck = true; swiping = false; });
const grab = (el, down, move, up) => { el.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button) return; e.preventDefault(); e.stopPropagation(); Snd.start(); idle = 0; try { el.setPointerCapture(e.pointerId); } catch {} down(e); });
  if (move) el.addEventListener("pointermove", move); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(t, up); };
const stick = { id: null };
const place = (dx, dy) => { $("knob").style.transform = `translate(${dx}px,${dy}px)`; };
const steer = (dx, dy) => { const fly = S.mode === "play" && p && p.form === "dragon", want = { left: dx < -.3, right: dx > .3, up: fly && dy < -.36, down: fly && dy > .36 }; for (const k in want) want[k] ? K[k] || press(k) : release(k); };
const rest = () => { stick.id = null; $("base").classList.remove("on"); place(0, 0); steer(0, 0); };
const home = () => ({ x: $("base").offsetLeft + $("base").offsetWidth / 2, y: $("stage").offsetHeight - $("move").offsetHeight + $("base").offsetTop + $("base").offsetHeight / 2, r: $("base").offsetWidth * .42 });
// The stick never leaves its place: only the knob moves, and it stops at the rim. On foot only left and right count, however high or low the thumb is.
const haul = e => { if (stick.id !== e.pointerId) return; const q = local(e), h = home(), dx = (q.x - h.x) / h.r, dy = (q.y - h.y) / h.r, k = 1 / max(1, hypot(dx, dy)), fly = !!p && p.form === "dragon";
  place(dx * k * h.r, dy * k * h.r); steer(fly ? dx * k : dx, dy * k); };
grab($("move"), e => { if (stick.id !== null) return; stick.id = e.pointerId; $("base").classList.add("on"); haul(e); }, haul, e => { if (e.pointerId === stick.id) rest(); });
const thumbs = new Map(), BTN = { jump: "bA", atk: "bB" }; // which button each finger is on: always the nearer one, so a near miss still counts
const nearer = e => { const q = local(e), z = $("stage"), far = k => { const b = $(BTN[k]); return hypot(q.x - (z.offsetWidth - $("acts").offsetWidth + b.offsetLeft + b.offsetWidth / 2), q.y - (z.offsetHeight - $("acts").offsetHeight + b.offsetTop + b.offsetHeight / 2)); }; return far("jump") <= far("atk") ? "jump" : "atk"; };
const setThumb = (id, k) => { const was = thumbs.get(id); if (was === k) return; k ? thumbs.set(id, k) : thumbs.delete(id); const on = [...thumbs.values()]; if (was && !on.includes(was)) release(was); if (k) { K[k] = false; press(k); } for (const b in BTN) $(BTN[b]).classList.toggle("on", on.includes(b)); };
grab($("acts"), e => setThumb(e.pointerId, nearer(e)), e => { if (thumbs.has(e.pointerId)) setThumb(e.pointerId, nearer(e)); }, e => setThumb(e.pointerId, null));
grab($("hold"), () => { if (S.mode === "play") S.paused = true; }, null, () => {});
grab($("hush"), () => root.classList.toggle("muted", Snd.mute()), null, () => {});
const padOn = () => dev === "touch" && !S.paused && ["card", "play", "clear", "prize"].includes(S.mode);
function layout() { boardView(); // keeps the page in step with the game; does work only when something changed
  const touch = dev === "touch"; turned = touch && upright.matches; if (!turned) turnOk = false; const ask = turned && !turnOk, live = padOn(), fly = live && !!p && p.form === "dragon", tall = barsTuck && touch && !turned;
  if (root.classList.contains("tall") !== tall) root.classList.toggle("tall", tall);
  const swipe = tall && !noTuck && (swiping || (barsShown() && (S.mode === "title" || S.mode === "select" || (S.mode === "play" && !!S.paused))));
  if (ask && S.mode === "play") S.paused = true;
  const now = [touch, turned, ask, live, fly, touch && S.paused, swipe].join(); if (now === look) return; look = now;
  const c = root.classList; c.toggle("touch", touch); c.toggle("turn", turned); c.toggle("ask", ask); c.toggle("swipe", swipe); c.toggle("live", live); c.toggle("fly", fly); c.toggle("held", touch && !!S.paused);
  if (!live) { if (stick.id !== null) rest(); for (const id of [...thumbs.keys()]) setThumb(id, null); } }

// ---------------------------------------------------------------- state
// Best scores from before the coins and clock scoring are not comparable, so they are dropped once.
let best = 0; try { if (localStorage.getItem("ssb-scoring") !== "2") { localStorage.removeItem("ssb-best"); localStorage.setItem("ssb-scoring", "2"); } best = +localStorage.getItem("ssb-best") || 0; } catch {}
const S = { hero: "t", pick: "t", mode: "load", t: 0, lv: 0, score: 0, continues: 0, played: 0, parts: [], shake: 0, flash: 0 };
let W = null, p = null; // the current level and the player

const FORM = { normal: { w: 44, h: 106 }, muscle: { w: 66, h: 128 }, launcher: { w: 66, h: 128 }, dragon: { w: 95, h: 115 } };
function newPlayer(form, x, y) { const f = FORM[form]; return { form, w: f.w, h: f.h, x: x - f.w / 2, y: y - f.h, vx: 0, vy: 0, dir: 1, ground: false, coyote: 0, buf: 0, hp: CONFIG.hearts[form], safe: 0, run: 0, atk: 0, cool: 0, flame: 0, fuel: 1, stun: 0, lastX: x }; }
const FOOT = { turret: 26, hopper: 32, mortar: 28, roller: 26 }; // how far above the ground a robot's middle is
function startLevel(i, cpX) {
  const L = LEVELS[i]; S.lv = i;
  W = { L, cam: 0, time: CONFIG.levelTime, cp: cpX || 0, shots: [], bolts: [], coins: [], t: 0,
    got: 0, beat: new Set(), foes: L.foes.map(([k, x, y], id) => ({ id, k, x, y: y || G - (FOOT[k] || 24), y0: y, x0: x, dir: -1, hp: k === "turret" ? 3 : k === "mortar" ? 2 : 1, t: rnd(2), vy: 0, alive: true })).filter(f => f.x > (cpX || 0) + 150 || !cpX),
    walls: L.walls.map(([x, hp]) => ({ x, hp, full: hp, hit: 0 })).filter(w => w.x > (cpX || 0)),
    movers: L.movers.map(([x, y, w, d, T, dy = 0]) => ({ x, y, w, x0: x, y0: y, d, T, down: dy, dx: 0, dy: 0 })), crumble: L.crumble.map(([x, y, w]) => ({ x, y, w, y0: y, t: 0, vy: 0 })), hearts: L.hearts.map(([x, y]) => ({ x, y })) };
  W.coins = placeCoins(L);
  if (cpX) W.coins = W.coins.filter(c => c.x > cpX);
  p = newPlayer(L.form, cpX || 120, G); if (L.dragon && cpX >= L.dragon) mount(); p.safe = cpX ? 1.5 : 0; W.cam = clamp(p.x - 400, 0, L.len - SW); S.parts = [];
}
// Coins: an arc over each gap that can be jumped, a row over each platform, and rows along the way. Every one can be had without losing a heart:
// a row slides along until it is over firm ground and clear of whatever hurts, and in the flight it sits in the open.
function placeCoins(L) {
  const out = [], put = (x, y) => out.push({ x, y }), air = L.dragon ? L.dragon + 700 : 1e9, near = (list, x, gap) => list.some(([a, w = 0]) => x > a - gap && x < a + w + gap);
  for (const [x, y, w] of L.plats) for (let c = 30; c < w; c += 45) put(x + c, y - 34);
  for (const [x, y, w] of L.crumble) for (const c of [w / 2 - 24, w / 2 + 24]) put(x + c, y - 50);
  L.ground.slice(0, -1).forEach((g, k) => { const a = g[1], b = L.ground[k + 1][0]; if (b - a < 300) for (let c = 0; c < 4; c++) put(a + (b - a) * (c + .5) / 4, G - 120 - sin((c + .5) / 4 * PI) * 50); });
  const firm = x => L.ground.some(([a, b]) => x > a + 70 && x < b - 70) && !near(L.spikes, x, 90) && !near(L.vents.map(v => [v[0]]), x, 90) && !near(L.walls.map(w => [w[0], 60]), x, 70) && !near(L.presses.map(v => [v[0], PRESS]), x, 60) && !(L.dragon && x > L.dragon - 120);
  const open = (x, y) => !L.foes.some(([k, fx, fy = G - 26]) => abs(fx - x) < 150 && abs(fy - y) < 130) && !L.pipes.some(([a, mid, h]) => x > a - 150 && x < a + 210 && abs(y - mid) > h / 2 - 90);
  const end = L.dragon ? L.len - 500 : L.len - SW - 100, HIGH = [570, 420, 260, 340, 500, 200]; let n = 0;
  for (let x = 400; x < end; x += x > air ? 520 : 760) for (let s = 0; s < 32; s++) { const x0 = x + (s % 2 ? -1 : 1) * ((s + 1) >> 1) * 20, row = [0, 45, 90].map(c => x0 + c);
    if (x > air) { const y = HIGH.find((_, i) => row.every(q => open(q, HIGH[(i + n) % 6]))), j = HIGH.indexOf(y); if (j < 0) continue; row.forEach(q => put(q, HIGH[(j + n) % 6])); n++; break; }
    if (x0 > end - 90 || !row.every(firm)) continue; row.forEach(q => put(q, G - 40)); break; }
  return out;
}
function mount() { const c = p.x; p = newPlayer("dragon", c + 60, 460); W.fly = true; }
// entry: how the dragon came through the gate, so the fight begins exactly where the flight ended. Without it (a retry) the dragon starts at the left.
function startBoss(time, entry) {
  const { got, beat } = W || {}; W = { boss: true, got: got || 0, beat: beat || new Set(), L: { name: "LEVEL 3", theme: "hall" }, t: 0, cam: 0, time, shots: [], bolts: [], coins: [], foes: [], walls: [], movers: [], hearts: [] };
  const was = p; p = newPlayer("dragon", 230, 400); if (entry) { for (const k of ["y", "vx", "vy", "cool", "atk", "flame", "fuel", "dry", "safe"]) p[k] = was[k]; p.x = was.x - entry; }
  W.b = { x: 750, y: -480, hp: CONFIG.boss.hp, st: "enter", t: 0, n: 0, hit: 0, headHit: 0, beams: [], wave: null };
  if (entry) for (const q of S.parts) q.x -= entry; else S.parts = [];
}
const go = (m) => { S.mode = m; S.t = 0; S.paused = false; };
function startCard(i, cp) { S.from = { score: S.score, coins: S.coins, robots: S.robots }; startLevel(i, cp); go("card"); Snd.music(LEVELS[i].song); }
function newGame() { S.score = S.coins = S.robots = S.hearts = S.secs = 0; S.continues = S.played = 0; S.timeUp = false; startLevel(0); go("story"); Snd.music("hall"); }

// ---------------------------------------------------------------- effects
function spark(x, y, n, cols, sp = 260, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(PI * 2), v = rnd(.2, 1) * sp; S.parts.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - (o.up || 0), life: rnd(.3, .8) * (o.life || 1), t: 0, c: cols[floor(rnd(cols.length))], s: floor(rnd(2, o.size || 5)) * 2, g: o.g ?? 500 }); } }
const FIRE = ["#fff3b0", "#ffd84a", "#ff9b2f", "#ff5a1f", "#c0341d"], STEAM = ["#ffffffaa", "#dfe6eaaa", "#aeb8beaa"], STEEL = ["#8f9aa3", "#c9d2d6", "#4d565e", "#ff9b2f"];
const boom = (x, y, big = 1) => { spark(x, y, floor(26 * big), FIRE, 330 * big, { size: 7 }); spark(x, y, floor(10 * big), STEAM, 120, { g: -60, life: 1.6, size: 9 }); S.shake = max(S.shake, 6 * big); Snd.play("boom"); };
const say = (x, y, txt) => S.parts.push({ x, y, vx: 0, vy: -70, life: .8, t: 0, txt, g: 0 });
// Points for winning a level: the boss, the hearts still full, and the seconds left on the clock.
const winBonus = () => { S.kept = max(0, p.hp); S.hearts += S.kept; S.score += CONFIG.bossPoints + S.kept * CONFIG.heartPoints; S.left = Math.ceil(W.time); S.secs += S.left; S.score += S.left * CONFIG.secondPoints; }; // the same number the clock shows

// ---------------------------------------------------------------- player damage
function hurt(dx = 0) {
  if (p.safe > 0 || S.mode !== "play") return; p.hp--; p.safe = CONFIG.hurtShield; S.shake = 9; S.flash = .12; Snd.play("hurt");
  if (p.form !== "dragon") { p.vx = dx * 330; p.vy = -330; p.stun = .22; }
  if (p.hp <= 0) lose();
}
function lose(why) { S.why = why || "Credlox's robots got you!"; S.ash = { x: p.x + p.w / 2, y: p.form === "dragon" ? 676 : G }; spark(p.x + p.w / 2, p.y + p.h / 2, 50, [...FIRE, "#777", "#999"], 380); Snd.music(null); Snd.play("lose"); go("over"); }
// Out of hearts: back to the checkpoint or the boss, with the clock and coins as they were, so a retry gains nothing. Out of time: the level again from its start, with a fresh clock and the score it began with.
function resume() { S.continues++; if (S.timeUp) { S.timeUp = false; Object.assign(S, S.from); startCard(S.lv); } else if (W.boss) { startBoss(W.time); go("play"); Snd.music(LEVELS[2].song); } else { const { time, coins, got, beat } = W, i = S.lv; startLevel(i, W.cp); Object.assign(W, { time, coins, got, beat }); go("play"); Snd.music(LEVELS[i].song); } }

// ---------------------------------------------------------------- level update
const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
const solids = () => [...W.L.ground.map(([a, b]) => [a, G, b - a, 300]), ...W.walls.filter(w => w.hp > 0).map(w => [w.x, -400, 60, 400 + G]), ...(W.lock ? [[W.L.len - SW - 60, -400, 60, 400 + G], [W.L.len, -400, 60, 400 + G]] : [])];
function moveX(e, dx) { e.x += dx; for (const [x, y, w, h] of solids()) if (hit(e.x, e.y, e.w, e.h - 6, x, y, w, h)) { e.x = dx > 0 ? x - e.w : x + w; return true; } }
function updatePlayer(dt) {
  p.safe -= dt; p.cool -= dt; p.stun -= dt; p.atk -= dt; if (P.jump || P.up) p.buf = .13; else p.buf -= dt;
  const want = p.stun > 0 ? 0 : (K.right ? 1 : 0) - (K.left ? 1 : 0); if (want) p.dir = want;
  if (p.stun <= 0) p.vx += clamp(want * CONFIG.speed - p.vx, -2600 * dt, 2600 * dt);
  if (p.ride) { p.x += p.ride.dx; p.y += p.ride.dy; } if (p.ground && !p.ride) for (const [a, b, v] of W.L.belts) if (p.x + p.w / 2 > a && p.x + p.w / 2 < b && abs(p.y + p.h - G) < 2) moveX(p, v * dt); moveX(p, p.vx * dt); p.x = clamp(p.x, 0, W.L.len - p.w);
  if (p.buf > 0 && p.coyote > 0) { p.vy = -CONFIG.jump; p.buf = p.coyote = 0; p.ground = false; p.ride = null; Snd.play("jump"); }
  if (!(K.jump || K.up) && p.vy < -260 && p.stun <= 0) p.vy = -260;
  p.vy = min(p.vy + CONFIG.gravity * dt, 950); const was = p.y + p.h; p.y += p.vy * dt; p.ground = false; p.ride = null;
  const foot = p.y + p.h, on = (y, r) => { if (p.vy >= 0) { p.y = y - p.h; p.vy = 0; p.ground = true; p.ride = r || null; } };
  for (const [x, y, w, h] of solids()) if (hit(p.x, p.y, p.w, p.h, x, y, w, h) && y === G && was <= y + 14) on(y);
  for (const [x, y, w] of W.L.plats) if (p.vy >= 0 && was <= y + 3 && foot >= y && p.x + p.w - 8 > x && p.x + 8 < x + w) on(y);
  for (const m of W.movers) if (p.vy >= 0 && was <= m.y + 3 && foot >= m.y && p.x + p.w - 8 > m.x && p.x + 8 < m.x + m.w) on(m.y, m);
  for (const m of W.crumble) if (!m.gone && p.vy >= 0 && was <= m.y + 3 && foot >= m.y && p.x + p.w - 8 > m.x && p.x + 8 < m.x + m.w) { on(m.y); if (!m.t) { m.t = .01; Snd.play("warn"); } }
  p.coyote = p.ground ? .1 : p.coyote - dt; p.run = p.ground && abs(p.vx) > 20 ? p.run + abs(p.vx) * dt : p.ground ? 0 : p.run;
  if (p.y > SH + 60) { // fell in a gap: lose a heart and go back to the last firm ground
    p.safe = 0; const x = p.safeX || 120; hurt(); if (S.mode !== "play") return; p.x = x; p.y = G - p.h - 60; p.vx = p.vy = 0; p.safe = 1.8; p.stun = .25; }
  if (p.ground && !p.ride) for (const [a, b] of W.L.ground) if (p.x > a + 60 && p.x + p.w < b - 60 && abs(p.y + p.h - G) < 2 && !W.walls.some(w => w.hp > 0 && abs(w.x - p.x) < 90) && !near1(W.L.spikes, p.x + p.w / 2, 110) && !W.L.presses.some(([x]) => p.x + p.w > x - 20 && p.x < x + PRESS + 20)) p.safeX = p.x;
  // attack
  if (p.form === "normal" && P.atk && p.cool <= 0) { p.atk = .2; p.cool = .3; Snd.play("punch"); strike([p.dir > 0 ? p.x + p.w - 10 : p.x - 62, p.y + 10, 72, 92], 1); }
  if (p.form === "muscle" && P.atk && p.cool <= 0) { p.atk = .24; p.cool = .32; Snd.play("punch"); const r = [p.dir > 0 ? p.x + p.w - 14 : p.x - 76, p.y + 6, 90, 116]; strike(r, 1); }
  if (p.form === "launcher" && K.atk && p.cool <= 0) { p.cool = CONFIG.shotGap; p.atk = .12; Snd.play("shoot"); W.shots.push({ x: p.x + p.w / 2 + p.dir * 96, y: p.y + 60, vx: p.dir * 820, vy: 0, t: 0 }); spark(p.x + p.w / 2 + p.dir * 100, p.y + 60, 6, FIRE, 140); }
}
function hitWall(w, n) { w.hp -= n; w.hit = .15; S.shake = 5; Snd.play("clang"); spark(w.x + 30, p.y + 50, 10, STEEL, 300); if (w.hp <= 0) { boom(w.x + 30, G - 90, 1.2); spark(w.x + 30, G - 150, 40, STEEL, 420, { size: 8 }); } }
// Robots come back after a retry, so each one pays only once per try at a level. A robot that is crashed into (crash) pays nothing.
function killFoe(f, crash) { f.alive = false; boom(f.x, f.y, .7); spark(f.x, f.y, 12, STEEL, 300); if (crash || W.beat.has(f.id)) return; W.beat.add(f.id); S.robots++; S.score += CONFIG.robotPoints; say(f.x, f.y - 30, "+" + CONFIG.robotPoints); }
function strike([x, y, w, h], n) { for (const f of W.foes) if (f.alive && hit(x, y, w, h, f.x - 28, f.y - 32, 56, 64)) { f.hp -= f.k === "turret" ? 2 : n; f.hp <= 0 ? killFoe(f) : Snd.play("clang"); } for (const b of W.walls) if (b.hp > 0 && hit(x, y, w, h, b.x, 0, 60, G)) hitWall(b, n); for (const b of W.bolts) if (hit(x, y, w, h, b.x - 10, b.y - 10, 20, 20)) b.dead = true; if (W.mb) hitMini(x, y, w, h, n); }
// The press hangs still, trembles, slams down, stays a moment and is drawn up again. Gives the height of its lower edge.
const PRESS = 110, HANG = 300, pressY = o => { const t = (W.t + o) % 3; return t < 1.75 ? HANG : t < 1.87 ? HANG + (G - HANG) * (t - 1.75) / .12 : t < 2.3 ? G : G - (G - HANG) * (t - 2.3) / .7; }, pressSoon = o => { const t = (W.t + o) % 3; return t > 1.2 && t < 1.75; };
// Things that hurt in the way: spikes, presses and, in the flight, pipes.
const near1 = (list, x, gap) => list.some(([a, w]) => x > a - gap && x < a + w + gap);
function traps(dt, pc) {
  for (const m of W.crumble) if (m.t) { m.t += dt; if (m.t > .8 && !m.gone) { m.gone = true; m.vy = 0; Snd.play("clang"); } if (m.gone) { m.vy += 1600 * dt; m.y += m.vy * dt; } if (m.t > 2.8) { m.t = m.vy = 0; m.gone = false; m.y = m.y0; } }
  for (const [x, w] of W.L.spikes) if (!W.fly && p.y + p.h > G - 18 && p.x + p.w - 14 > x && p.x + 14 < x + w) hurt(sign(pc - x - w / 2) || -1);
  for (const [x, o] of W.L.presses) { const y = pressY(o); if (y > G - 4 && !W.slam?.[x]) { (W.slam ||= {})[x] = true; if (abs(x - pc) < 700) { Snd.play("boom"); S.shake = max(S.shake, 5); } spark(x + PRESS / 2, G - 4, 10, STEAM, 200, { g: -30 }); } else if (y < G - 60 && W.slam) W.slam[x] = false; if (!W.fly && y > HANG + 4 && hit(p.x + 6, p.y + 4, p.w - 12, p.h - 4, x, 36, PRESS, y - 36)) hurt(sign(pc - x - PRESS / 2) || -1); }
  if (W.fly) for (const [x, mid, h] of W.L.pipes) if (p.x + p.w - 8 > x && p.x + 8 < x + 60 && (p.y + 10 < mid - h / 2 || p.y + p.h - 10 > mid + h / 2)) hurt();
}
const steamOn = v => (W.t + v) % 3 < 1.25, steamSoon = v => (W.t + v) % 3 > 2.4;
function updateLevel(dt) {
  for (const m of W.movers) { const x = m.x0 + m.d * (.5 - .5 * cos(W.t / m.T * PI * 2)); m.dx = x - m.x; m.x = x; const y = m.y0 + m.down * (.5 - .5 * cos(W.t / m.T * PI * 2)); m.dy = y - m.y; m.y = y; }
  if (W.fly) { // the view runs on through the gate and slows to a stop with Credlox's room filling the screen
    const end = W.L.len, v = min(300, 50 + (end - W.cam) * 1.6), dx = min(v * dt, end - W.cam); W.cam += dx; p.x += dx; flyMove(dt, W.cam); flame(dt); if (end - W.cam < 110 && !W.shut) { W.shut = .01; Snd.play("clang"); } if (W.shut) W.shut = min(1, W.shut + dt * 5);
    if (W.cam >= end) { startBoss(W.time, end); S.shake = 6; return; } }
  else { updatePlayer(dt); if (S.mode !== "play") return; if (W.L.boss && !W.lock && p.x > W.L.len - SW + 120) { W.lock = true; W.mb = newMini(W.L.boss); W.bolts = []; W.foes = []; W.cp = W.L.len - SW + 180; Snd.music(null); }
    const top = W.L.dragon ? W.L.dragon + 500 : W.L.len; W.cam += (clamp(W.lock ? W.L.len - SW : p.x + p.w / 2 - 500 + p.dir * 40, 0, top - SW) - W.cam) * min(1, dt * (W.lock ? 4 : 7)); }
  const pc = p.x + p.w / 2; if (W.mb) { updateMini(dt); if (S.mode !== "play") return; } traps(dt, pc); if (S.mode !== "play") return;
  for (const f of W.foes) { if (!f.alive) continue; f.t += dt; if (abs(f.x - pc) > 1100) continue; if (W.fly && guard() && f.x > pc && f.x < pc + 290 && abs(f.y - mouth()[1] + 60) < 170) { killFoe(f); continue; }
    if (f.k === "bug") { const nx = f.x + f.dir * 75 * dt; if (!W.L.ground.some(([a, b]) => nx > a + 34 && nx < b - 34) || abs(nx - f.x0) > 150 || W.walls.some(w => w.hp > 0 && nx + 34 > w.x && nx - 34 < w.x + 60)) f.dir *= -1; else f.x = nx; }
    if (f.k === "hopper") { f.vy += 1500 * dt; f.y += f.vy * dt; if (f.y >= G - 32) { f.y = G - 32; if (f.vy > 0) f.wait = .7; f.vy = 0; f.wait -= dt; if (f.wait <= 0) f.vy = -640; } }
    // The roller waits, spins up when the player is near, then races at them. The mortar lobs shells at where the player stands. The chaser flies at the dragon.
    if (f.k === "roller") { f.st ||= "wait"; f.load = 0; f.sp = (f.sp || 0) - dt; if (f.st === "wait" && f.sp <= 0 && abs(pc - f.x) < 640 && abs(pc - f.x) > 40) { f.st = "spin"; f.sp = .6; f.dir = pc < f.x ? -1 : 1; Snd.play("warn"); } else if (f.st === "spin" && f.sp <= 0) { f.st = "roll"; f.sp = 1.9; }
      if (f.st === "roll") { const nx = f.x + f.dir * 340 * dt, blocked = !W.L.ground.some(([a, b]) => nx > a + 30 && nx < b - 30) || W.walls.some(w => w.hp > 0 && nx + 30 > w.x && nx - 30 < w.x + 60) || near1(W.L.spikes, nx, 34); if (blocked || f.sp <= 0) { f.st = "wait"; f.sp = 1; } else { f.x = nx; f.roll = (f.roll || 0) + f.dir * 340 * dt / 26; if (rnd() < .3) S.parts.push({ x: f.x - f.dir * 20, y: G - 6, vx: -f.dir * 60, vy: -60, life: .3, t: 0, c: "#ffd84a", s: 4, g: 200 }); } } }
    if (f.k === "mortar") { f.dir = pc < f.x ? -1 : 1; if (abs(pc - f.x) < 660) { f.load = (f.load ?? 1) + dt; if (f.load > 3) { f.load = 0; W.bolts.push({ x: f.x, y: f.y - 30, vx: clamp((pc - f.x) / 1.2, -430, 430), vy: -620, g: 1100, t: 0, shell: true }); Snd.play("shoot"); } } }
    if (f.k === "chaser" && W.fly && f.x - pc < 950) { f.dir = -1; f.x -= 150 * dt; f.y += clamp(p.y + p.h / 2 - f.y, -105 * dt, 105 * dt); }
    if (f.k === "mine") f.y = f.y0 + sin(f.t * 1.6) * 34;
    if (f.k === "drone") { f.x = f.x0 + sin(f.t * 1.1) * 110; f.y = f.y0 + sin(f.t * 2.3) * 26; f.dir = pc < f.x ? -1 : 1; if (S.lv > 0 && abs(pc - f.x) < 330) { f.load = (f.load || 0) + dt; if (f.load > 2.3) { f.load = 0; W.bolts.push({ x: f.x, y: f.y + 24, vx: 0, vy: 290, t: 0 }); Snd.play("warn"); } } }
    if (f.k === "turret") { f.dir = pc < f.x ? -1 : 1; if (abs(pc - f.x) < 720) { f.load = (f.load ?? 1) + dt; if (f.load > 2.4) { f.load = 0; W.bolts.push({ x: f.x + f.dir * 34, y: f.y - 12, vx: f.dir * 300, vy: 0, t: 0 }); Snd.play("warn"); } } }
    if (hit(p.x, p.y, p.w, p.h, f.x - 24, f.y - 20, 48, 42)) { if (p.vy > 60 && p.y + p.h < f.y + 16 && f.k !== "turret" && f.k !== "mortar" && !W.fly) { killFoe(f); Snd.play("stomp"); p.vy = K.jump || K.up ? -700 : -430; p.coyote = 0; } else { hurt(sign(pc - f.x) || 1); if (W.fly) killFoe(f, true); } if (S.mode !== "play") return; } }
  for (const s of W.shots) { s.t += dt; s.x += s.vx * dt; if (!W.fly) s.vy += 160 * dt; s.y += s.vy * dt; if (s.t > .9 || s.y > G) { s.dead = true; continue; } if (rnd() < .5) S.parts.push({ x: s.x, y: s.y, vx: 0, vy: -20, life: .3, t: 0, c: "#cfd6d9", s: 6, g: 0 }); for (const f of W.foes) if (!s.dead && f.alive && abs(f.x - s.x) < 36 && abs(f.y - s.y) < 56) { s.dead = true; f.hp--; f.hp <= 0 ? killFoe(f) : boom(s.x, s.y, .5); } for (const w of W.walls) if (!s.dead && w.hp > 0 && s.x > w.x - 6 && s.x < w.x + 60) { s.dead = true; boom(s.x, s.y, .6); hitWall(w, 1); } }
  for (const b of W.bolts) { b.t += dt; if (b.g) b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > 4 || b.y > G) { b.dead = true; spark(b.x, b.y, 5, FIRE, 120); } else if (W.walls.some(w => w.hp > 0 && b.x > w.x && b.x < w.x + 60)) b.dead = true; else if (hit(p.x + 6, p.y + 8, p.w - 12, p.h - 12, b.x - 8, b.y - 8, 16, 16)) { b.dead = true; hurt(sign(b.vx)); if (S.mode !== "play") return; } }
  W.shots = W.shots.filter(s => !s.dead); W.bolts = W.bolts.filter(s => !s.dead);
  for (const c of W.coins) if (!c.got && abs(c.x - pc) < p.w / 2 + 18 && c.y > p.y - 18 && c.y < p.y + p.h + 14) { c.got = true; W.got++; S.coins++; S.score += CONFIG.coinPoints; say(c.x, c.y - 14, "+" + CONFIG.coinPoints); Snd.play("coin"); spark(c.x, c.y, 5, ["#ffd84a", "#fff"], 120); }
  for (const h of W.hearts) if (!h.got && abs(h.x - pc) < p.w / 2 + 24 && h.y > p.y - 24 && h.y < p.y + p.h + 20) { h.got = true; Snd.play("heart"); if (p.hp < CONFIG.hearts[p.form]) { p.hp++; say(h.x, h.y - 20, "+1 heart"); } else say(h.x, h.y - 20, "Hearts full"); }
  for (const [x, o] of W.L.vents) if (steamOn(o) && hit(p.x + 8, p.y, p.w - 16, p.h, x - 20, G - 190, 40, 190)) { hurt(sign(pc - x) || -1); if (S.mode !== "play") return; }
  for (const x of W.L.check) if (W.cp < x && pc > x) { W.cp = x; Snd.play("check"); say(x, G - 190, "Checkpoint"); }
  if (W.L.dragon && !W.fly && pc > W.L.dragon) { S.prize = W.L.prize; W.bolts = []; W.shots = []; Snd.play("power"); go("prize"); }
}

// ---------------------------------------------------------------- the robot bosses of levels 1 and 2
function newMini(k) { const c = CONFIG[k], [w, h] = k === "stomper" ? [150, 190] : [210, 210]; return { k, w, h, x: W.L.len - 300, y: -300, vx: 0, vy: 0, hp: c.hp, st: "drop", t: 0, hit: 0, safe: 0, n: 0, waves: [] }; } // x is the middle, y is the top
const angry = b => b.hp <= CONFIG[b.k].hp / 2;
function slam(b, big) { S.shake = 16; Snd.play("boom"); b.waves.push({ x: b.x - 60, v: -400 }, { x: b.x + 60, v: 400 }); spark(b.x, G - 10, 30, STEAM, 300, { g: -30, size: 9 }); }
function damageMini(n) { const b = W.mb; if (b.safe > 0 || b.hp <= 0 || b.st === "drop") return false; b.hp -= n; b.hit = .14; b.safe = .22; Snd.play("clang"); spark(b.x, b.y + 60, 14, STEEL, 340); S.shake = max(S.shake, 5);
  if (b.hp <= 0) { b.waves = []; W.bolts = []; winBonus(); boom(b.x, b.y + 90, 2); Snd.music(null); p.safe = p.atk = 0; go("clear"); } return true; }
function hitMini(x, y, w, h, n) { const b = W.mb; if (hit(x, y, w, h, b.x - b.w / 2, b.y, b.w, b.h)) damageMini(n); }
function updateMini(dt) {
  const b = W.mb, pc = p.x + p.w / 2, L = W.L.len - SW, to = s => { b.st = s; b.t = 0; }; b.t += dt; b.hit -= dt; b.safe -= dt; const floorY = G - b.h, a = angry(b);
  if (b.st === "drop") { b.y = min(floorY, b.y + 900 * dt); if (b.y >= floorY && !b.land) { b.land = true; slam(b); b.waves = []; } if (b.t > 2) { to("rest"); Snd.music("boss"); } return; }
  if (b.k === "stomper") {
    if (b.st === "rest" && b.t > CONFIG.stomper.rest - (a ? .4 : 0)) { to("crouch"); Snd.play("warn"); }
    else if (b.st === "crouch" && b.t > .6) { to("leap"); b.vy = -1000; b.vx = clamp((clamp(pc, L + 90, L + SW - 90) - b.x) / .83, -520, 520); }
    else if (b.st === "leap") { b.vy += 2400 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y >= floorY) { b.y = floorY; slam(b); to("rest"); } }
  } else {
    const up = 110;
    if (b.st === "rest" && b.t > CONFIG.smelter.stuck - (a ? .4 : 0)) { b.n++; to(b.n % 2 ? "shoot" : "hover"); b.side = pc > L + SW / 2 ? L + 190 : L + SW - 190; }
    else if (b.st === "hover") { b.y += (up - b.y) * min(1, dt * 5); b.x += clamp(pc - b.x, -430 * dt, 430 * dt); if (b.t > 1.5 - (a ? .35 : 0)) { to("aim"); Snd.play("warn"); } }
    else if (b.st === "aim" && b.t > .55) { to("slam"); b.vy = 500; }
    else if (b.st === "slam") { b.vy += 4200 * dt; b.y += b.vy * dt; if (b.y >= floorY) { b.y = floorY; slam(b); to("rest"); } }
    else if (b.st === "shoot") { b.y += (250 - b.y) * min(1, dt * 4); b.x += clamp(b.side - b.x, -520 * dt, 520 * dt); const n = a ? 4 : 3; b.shot = b.t < .1 ? 0 : b.shot; if (b.shot < n && b.t > 1 + b.shot * .55) { b.shot++; const d = atan2(p.y + p.h * .6 - b.y - 90, pc - b.x); W.bolts.push({ x: b.x, y: b.y + 90, vx: cos(d) * 310, vy: sin(d) * 310, t: 0 }); Snd.play("shoot"); } if (b.t > 1.3 + n * .55) to("hover"); }
  }
  for (const w of b.waves) { w.x += w.v * dt; if (rnd() < .8) S.parts.push({ x: w.x + rnd(-14, 14), y: G - rnd(44), vx: 0, vy: rnd(-150, -30), life: .3, t: 0, c: FIRE[floor(rnd(5))], s: floor(rnd(3, 7)) * 2, g: 0 }); if (abs(w.x - pc) < p.w / 2 + 12 && p.y + p.h > G - 38) { hurt(sign(w.v)); if (S.mode !== "play") return; } }
  b.waves = b.waves.filter(w => w.x > L - 40 && w.x < L + SW + 40);
  const bx = b.x - b.w / 2; if (b.hp > 0 && hit(p.x, p.y, p.w, p.h, bx, b.y + 8, b.w, b.h - 8)) {
    if (p.vy > 60 && p.y + p.h < b.y + 70) { const ok = damageMini(p.form === "normal" ? 2 : 1); p.vy = -760; p.vx = (pc < b.x ? -1 : 1) * 260; if (ok) Snd.play("stomp"); }
    else if (b.st === "leap" || b.st === "slam") hurt(sign(pc - b.x) || 1);
    else if (b.st === "rest" || b.st === "crouch") moveX(p, (pc < b.x ? bx - p.w : bx + b.w) - p.x > 0 ? min(9, bx + b.w - p.x) : max(-9, bx - p.w - p.x)); }
}

// ---------------------------------------------------------------- Credlox
const CAN = [[101, 40], [316, 16]], HEAD = [234, 60];  // cannon muzzles and head, from the robot's top left corner
const box = () => [p.x, p.y, p.w, p.h], mouth = () => [p.x + 158, p.y + 144], drag = () => [p.x - 95, p.y - 60];
function beamHits(b) { const [x, y, w, h] = [p.x + 14, p.y + 12, p.w - 28, p.h - 24]; for (let i = 0; i <= 8; i++) { const cx = x + w * i / 8, yy = b.y0 + (b.y1 - b.y0) * (cx - b.x0) / (b.x1 - b.x0); if (yy > y - 8 && yy < y + h + 8) return true; } return false; }
const guard = () => p.flame > 0;
function flyMove(dt, cam) { const mx = (K.right ? 1 : 0) - (K.left ? 1 : 0), my = (K.down ? 1 : 0) - (K.up ? 1 : 0), m = mx && my ? .75 : 1; p.vx += (mx * 380 * m - p.vx) * min(1, dt * 9); p.vy += (my * 420 * m - p.vy) * min(1, dt * 9); p.x = clamp(p.x + p.vx * dt, cam + 100, cam + 500); p.y = clamp(p.y + p.vy * dt, 125, 500);
  if (W.fly) { p.safe -= dt; p.cool -= dt; p.atk -= dt; if (K.atk && p.cool <= 0) dragonShot(); } }
function dragonShot() { p.cool = CONFIG.shotGap; p.atk = .12; const [dx, dy] = drag(); W.shots.push({ x: dx + 224, y: dy + 74, vx: 900 + (W.fly ? 300 : 0), vy: 0, t: 0 }); spark(dx + 226, dy + 74, 6, FIRE, 160); Snd.play("shoot"); }
// The jump button breathes fire: a shield in front of the dragon while the fuel lasts.
function flame(dt) { const C = CONFIG.boss; if ((K.fire || K.jump) && !p.dry && p.fuel > 0) { if (p.flame <= 0) Snd.play("flame"); p.flame = .1; p.fuel -= dt / C.flameTime; if (p.fuel <= 0) { p.fuel = 0; p.dry = true; } if (rnd() < .25) Snd.play("flame"); const [fx, fy] = mouth(); for (let i = 0; i < 4; i++) S.parts.push({ x: fx + rnd(20), y: fy - rnd(20), vx: rnd(160, 420) + (W.fly ? 300 : 0), vy: rnd(-420, 60), life: rnd(.2, .42), t: 0, c: FIRE[floor(rnd(5))], s: floor(rnd(3, 9)) * 2, g: -300 }); } else { p.flame -= dt; p.fuel = min(1, p.fuel + dt * C.flameRefill); if (p.fuel > .35) p.dry = false; } }
function updateBoss(dt) {
  const b = W.b, C = CONFIG.boss, cx = p.x + p.w / 2, cy = p.y + p.h / 2, hurtLate = b.hp < C.hp * .5; b.t += dt; b.hit -= dt; b.headHit -= dt; p.safe -= dt; p.cool -= dt; p.atk -= dt;
  flyMove(dt, 0); if (b.st !== "enter") flame(dt);
  if (b.st === "enter") { b.y = min(216, b.y + max(200, b.t * 900) * dt); if (b.y >= 216 && !b.land) { b.land = true; S.shake = 22; Snd.play("boom"); spark(1000, 680, 60, STEAM, 420, { g: -40, size: 10, life: 1.6 }); } if (b.t > 2.6) { b.st = "vent"; b.t = 1.2; b.pick = 0; Snd.music(LEVELS[2].song); } return; }
  if (K.atk && p.cool <= 0) dragonShot();
  const open = b.st === "vent", next = () => { const seq = hurtLate ? ["twin", "sweep", "rockets", "twin", "stomp", "rockets"] : ["twin", "rockets", "stomp"]; b.st = seq[b.n++ % seq.length]; b.t = 0; b.fired = 0; b.beams = []; Snd.play("warn"); };
  if (open && b.t > C.vent - (hurtLate ? .5 : 0)) next();
  const warn = C.warn - (hurtLate ? .15 : 0), end = () => { b.st = "vent"; b.t = 0; b.beams = []; b.wave = null; };
  if (b.st === "twin") { // two beams aimed at Teddy: they lock a moment before firing
    if (b.t < warn - .3) b.beams = CAN.map(([x, y], i) => { const x0 = b.x + x, y0 = b.y + y, a = atan2(cy + (i ? 70 : -30) - y0, cx - x0); return { x0, y0, x1: x0 - 1500, y1: y0 - 1500 * Math.tan(a) * -1 * -1 }; });
    if (b.t >= warn && !b.fired) { b.fired = 1; Snd.play("laser"); S.shake = 8; } if (b.fired && b.t < warn + .75) { b.on = true; if (!guard() && b.beams.some(beamHits)) hurt(); } else b.on = false; if (b.t > warn + .75) end();
  } else if (b.st === "sweep") { // a level beam from the eyes that travels up or down the arena
    const T = 2, k = clamp((b.t - warn) / T, 0, 1), dn = b.n % 2, y = dn ? 90 + 520 * k : 610 - 520 * k; b.beams = [{ x0: b.x + HEAD[0] - 20, y0: b.y + HEAD[1], x1: -200, y1: y }]; b.on = b.t > warn; if (b.on && !b.fired) { b.fired = 1; Snd.play("laser"); } if (b.on && !guard() && beamHits(b.beams[0])) hurt(); if (b.t > warn + T) end();
  } else if (b.st === "rockets") { b.on = false; const n = hurtLate ? 5 : 4; if (b.fired < n && b.t > .5 + b.fired * .42) { const c = CAN[b.fired % 2]; W.bolts.push({ rocket: true, x: b.x + c[0], y: b.y + c[1], vx: -330, vy: b.fired % 2 ? -190 : 120, t: 0 }); b.fired++; Snd.play("shoot"); } if (b.t > .5 + n * .42 + 1) end();
  } else if (b.st === "stomp") { // a wall of fire along the floor: fly high
    b.on = false; if (b.t > warn && !b.fired) { b.fired = 1; b.wave = { x: b.x + 60 }; S.shake = 20; boom(b.x + 120, 670, 1.4); } if (b.wave) { b.wave.x -= 620 * dt; for (let i = 0; i < 3; i++) S.parts.push({ x: b.wave.x + rnd(-40, 40), y: 680 - rnd(230), vx: rnd(-60, 60), vy: rnd(-260, -40), life: rnd(.2, .5), t: 0, c: FIRE[floor(rnd(5))], s: floor(rnd(4, 10)) * 2, g: -200 }); if (abs(b.wave.x - cx) < 60 && p.y + p.h - 14 > 430) hurt(); if (b.wave.x < -100) end(); }
  } else b.on = false;
  if (S.mode !== "play") return;
  for (const s of W.shots) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.x > SW + 40) { s.dead = true; continue; } for (const r of W.bolts) if (r.rocket && !r.dead && abs(r.x - s.x) < 34 && abs(r.y - s.y) < 30) { r.dead = s.dead = true; boom(r.x, r.y, .6); }
    if (s.dead) continue; const hx = b.x + HEAD[0], hy = b.y + HEAD[1]; if (hypot(s.x - hx, s.y - hy) < 58) { s.dead = true; b.headHit = .12; b.hit = .08; b.hp -= C.head * (open ? 1.5 : 1); boom(s.x, s.y, .7); } else if (s.x > b.x + 150 && s.y > b.y + 30 && s.x < b.x + 430) { s.dead = true; b.hit = .08; b.hp -= C.body * (open ? 1.5 : 1); boom(s.x, s.y, .5); } }
  for (const r of W.bolts) { r.t += dt; const a = atan2(cy - r.y, cx - r.x), v = 330; if (r.t > .35 && r.t < 2.6) { r.vx += clamp(cos(a) * v - r.vx, -520 * dt, 520 * dt); r.vy += clamp(sin(a) * v - r.vy, -520 * dt, 520 * dt); } r.x += r.vx * dt; r.y += r.vy * dt; if (rnd() < .5) S.parts.push({ x: r.x + 18, y: r.y, vx: 0, vy: 0, life: .4, t: 0, c: "#b9c0c4", s: 6, g: -40 }); const [fx, fy] = mouth(); if (guard() && r.x < fx + 170 && r.x > cx - 60 && abs(r.y - fy + 60) < 190) { r.dead = true; boom(r.x, r.y, .6); } else if (hit(...box(), r.x - 14, r.y - 8, 28, 16)) { r.dead = true; boom(r.x, r.y, .7); hurt(); if (S.mode !== "play") return; } if (r.t > 6 || r.x < -60 || r.y > 690) r.dead = true; }
  W.shots = W.shots.filter(s => !s.dead); W.bolts = W.bolts.filter(s => !s.dead);
  if (hurtLate && rnd() < .12) S.parts.push({ x: b.x + rnd(140, 380), y: b.y + rnd(60, 220), vx: 0, vy: -60, life: 1, t: 0, c: STEAM[floor(rnd(3))], s: 16, g: -40 });
  if (b.hp <= 0) { b.hit = b.headHit = 0; b.beams = []; b.on = false; W.bolts = []; W.shots = []; p.flame = 0; winBonus(); Snd.music(null); boom(b.x + HEAD[0], b.y + HEAD[1], 2.4); go("win"); }
}

const hurried = () => S.mode === "play" && W.time > 0 && W.time <= CONFIG.hurryAt;

// ---------------------------------------------------------------- shared top 25
// Only where the page also loads the arcade's leaderboard.js (LB); everywhere else the game ends as it always did.
// Names go in with an on-screen key grid that works by touch, mouse, arrows or gamepad; a keyboard can simply type.
const BOARD = typeof LB === "undefined" ? null : LB, GAME = "super-snap-brothers";
const KEYROWS = [[..."ABCDEFGHIJKLM"], [..."NOPQRSTUVWXYZ"], [..."0123456789", "SPACE", "DEL"], ["SKIP", "POST SCORE"]], SPAN = { SPACE: 2, SKIP: 4, "POST SCORE": 9 };
const NAMEMAX = 20, N = { name: "", r: 3, i: 1, col: 8, busy: false, hold: 0, view: "", keys: [] };
if (BOARD) KEYROWS.forEach((row, r) => { let c = 0; N.keys.push(row.map((k, i) => { const el = document.createElement("button"), w = SPAN[k] || 1; el.type = "button"; el.tabIndex = -1; el.textContent = k; el.style.gridColumn = "span " + w; if (k.length > 1) el.className = { SKIP: "skip", "POST SCORE": "send" }[k] || "word";
  el.addEventListener("click", () => { if (S.mode === "post" && S.t > .4) { idle = 0; aim(r, i); tapKey(k); } }); $("lbKeys").append(el); c += w; return { el, k, from: c - w, to: c }; })); });
const showName = () => { $("lbName").textContent = N.name; if (N.name.length < NAMEMAX) { const i = document.createElement("i"); i.textContent = "_"; $("lbName").append(i); } };
function aim(r, i) { N.keys[N.r][N.i].el.classList.remove("at"); N.r = r; N.i = i; const k = N.keys[r][i]; N.col = (k.from + k.to) / 2; k.el.classList.add("at"); }
function type(ch) { if (N.busy || N.name.length >= NAMEMAX || (ch === " " && (!N.name || N.name.endsWith(" ")))) return; N.name += /[a-z]$/i.test(N.name) ? ch.toLowerCase() : ch.toUpperCase(); $("lbMsg").textContent = ""; Snd.play("coin"); showName(); }
function rub() { if (N.busy) return; N.name = N.name.slice(0, -1); showName(); }
const tapKey = k => k === "DEL" ? rub() : k === "SPACE" ? type(" ") : k === "SKIP" ? N.busy || openBoard("") : k === "POST SCORE" ? sendScore() : type(k);
function askName() { try { N.name = (localStorage.getItem("arcade.name") || "").slice(0, NAMEMAX); } catch {} N.busy = false; $("lbScore").textContent = "FINAL SCORE " + S.score.toLocaleString(); $("lbMsg").textContent = "Enter your name for the top 25"; showName(); N.name ? aim(3, 1) : aim(0, 0); go("post"); }
// Why a post failed, as the arcade's leaderboard.js tells it in the other games.
const refusal = e => { const b = (e && e.body) || ""; return /scores_name_check/.test(b) ? "The board turned down that name. Try 12 letters or fewer." : /plausible_score/.test(b) ? "That score is above the limit the board allows." : e && e.status ? `The board said no (error ${e.status}). Try again in a moment.` : "Couldn't reach the leaderboard. Check your connection."; };
async function sendScore() {
  if (N.busy) return; const c = BOARD.check(N.name); if (c.err) { $("lbMsg").textContent = c.err; return; }
  N.busy = true; $("lbMsg").textContent = "Posting..."; try { localStorage.setItem("arcade.name", c.name); } catch {} const score = S.score, t0 = N.run = {};
  const here = () => S.mode === "post" && N.run === t0;
  try { await BOARD.submit(GAME, c.name, score, LEVELS.length); } catch (e) { if (here()) { N.busy = false; $("lbMsg").textContent = refusal(e); } return; }
  let line = "Your score is posted!"; try { const [above, all] = await Promise.all([BOARD.count(GAME, score), BOARD.count(GAME)]); line = `You're #${(above + 1).toLocaleString()} of ${all.toLocaleString()}` + (above < 25 ? "!" : ". Top 25 needs more!"); } catch {}
  if (here()) { Snd.play("power"); openBoard(line); }
}
async function openBoard(line) {
  go("board"); $("lbRank").textContent = line; const list = $("lbList"), t0 = N.list = {}; list.textContent = ""; if (!line) $("lbRank").textContent = "Loading...";
  try { const rows = await BOARD.top(GAME, 25); if (N.list !== t0) return; if (!line) $("lbRank").textContent = rows.length ? "" : "No scores yet. Be the first on the board!"; let me = ""; try { me = (localStorage.getItem("arcade.name") || "").toLowerCase(); } catch {}
    rows.forEach((r, i) => { const d = document.createElement("div"); if (me && String(r.name).toLowerCase() === me) d.className = "me"; for (const s of [i + 1, r.name, Number(r.score).toLocaleString()]) { const e = document.createElement("span"); e.textContent = s; d.append(e); } list.append(d); });
  } catch { if (N.list === t0) $("lbRank").textContent = (line ? line + " " : "") + "The list can't be reached right now."; }
}
// Arrows, stick or d-pad move the highlight and repeat while held. A presses the key, B or X rubs out, Start posts.
function namePad(dt) {
  const dir = ["left", "right", "up", "down"].find(k => K[k]); let go1 = ["left", "right", "up", "down"].find(k => P[k]); if (go1) N.hold = .4; else if (dir && (N.hold -= dt) <= 0) { N.hold = .1; go1 = dir; }
  if (go1) { const row = N.keys[N.r]; if (go1 === "left" || go1 === "right") aim(N.r, (N.i + (go1 === "left" ? row.length - 1 : 1)) % row.length); else { const r = (N.r + (go1 === "up" ? N.keys.length - 1 : 1)) % N.keys.length, col = N.col; aim(r, N.keys[r].findIndex(k => col < k.to || k === N.keys[r].at(-1))); N.col = col; } }
  if (P.jump) tapKey(N.keys[N.r][N.i].k); else if (P.atk) rub(); else if (P.ok) sendScore();
}
if (BOARD) addEventListener("keydown", e => { if (S.mode !== "post" || e.ctrlKey || e.metaKey || e.altKey || e.key.startsWith("Arrow")) return; e.preventDefault(); e.stopImmediatePropagation(); Snd.start(); dev = "key"; idle = 0; if (S.t < .4) return;
  if (e.key === "Enter") { if (!e.repeat) tapKey(N.keys[N.r][N.i].k); } else if (e.key === "Escape") tapKey("SKIP"); else if (e.key === "Backspace") rub(); else if (/^[A-Za-z0-9 .'_-]$/.test(e.key)) { type(e.key); aim(3, 1); } }, true);
$("lbOpen").addEventListener("pointerdown", e => { e.stopPropagation(); idle = 0; if (e.pointerType === "touch") dev = "touch"; });
$("lbOpen").addEventListener("click", e => { e.currentTarget.blur(); cv.focus({ preventScroll: true }); if (S.mode === "title") openBoard(""); });
function boardView() { // shows the right half of the panel, and the button on the title screen
  if (!BOARD) return; const view = S.mode + dev; if (view === N.view) return; const fresh = !N.view.startsWith(S.mode); N.view = view; const v = S.mode === "post" || S.mode === "board" ? S.mode : ""; v ? $("lb").dataset.view = v : delete $("lb").dataset.view;
  $("lbNext").textContent = dev === "touch" ? "Tap to go on" : "Press any button to go on"; $("lbOpen").classList.toggle("on", S.mode === "title");
  if (fresh && S.mode === "title") { $("lbOpen").textContent = "Top 25"; BOARD.top(GAME, 1).then(r => { if (r[0]) $("lbOpen").textContent = `Top 25\n#1 ${r[0].name} ${Number(r[0].score).toLocaleString()}`; }).catch(() => {}); }
}

// ---------------------------------------------------------------- one step
function step(dt) {
  if (P.mute) Snd.mute(); if (P.pause && S.mode === "play") S.paused = !S.paused; else if (S.paused && P.ok) S.paused = false;
  const any = P.ok || P.jump || P.atk; idle += dt; if (dev !== "touch" && idle > CONFIG.idleReset && S.mode !== "title" && S.mode !== "ending") { go("title"); S.parts = []; W = p = null; } if (S.paused && (P.jump || P.atk) && !K.pause) { S.paused = false; P.jump = P.atk = false; }
  if (!S.paused) { S.t += dt; S.shake = max(0, S.shake - 40 * dt); S.flash -= dt;
    for (const q of S.parts) { q.t += dt; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; } S.parts = S.parts.filter(q => q.t < q.life); if (S.parts.length > 500) S.parts.splice(0, S.parts.length - 500);
    if (S.mode === "title") { Snd.music("title"); if (any) { go("select"); Snd.play("coin"); } }
    else if (S.mode === "select") { if (P.left || P.right || P.up || P.down) { S.pick = P.left ? "t" : P.right ? "r" : S.pick === "t" ? "r" : "t"; Snd.play("coin"); } if (any && S.t > .3) { S.hero = S.pick; Snd.play("power"); newGame(); } }
    else if (S.mode === "story") { if (S.t > 5 || (any && S.t > .5)) startCard(0); }
    else if (S.mode === "clear") { const b = W.mb; if (S.t < 1.5 && rnd() < .2) boom(b.x + rnd(-90, 90), b.y + rnd(20, 180), .9); if (S.t > 1.5 && !b.gone) { b.gone = true; boom(b.x, G - 80, 2.4); spark(b.x, G - 90, 60, STEEL, 520, { size: 9 }); } if (S.t > 5 || (any && S.t > 2)) { S.prize = W.L.prize; Snd.play("power"); go("prize"); } }
    else if (S.mode === "card") { if (S.t > 2.2 || (any && S.t > .4)) go("play"); }
    else if (S.mode === "play") { W.t += dt; S.played += dt; if (!(W.boss && W.b.st === "enter")) W.time -= dt; if (W.time <= 0) { W.time = 0; p.hp = 0; S.timeUp = true; lose("Time ran out. The level starts again."); } else W.boss ? updateBoss(dt) : updateLevel(dt); }
    else if (S.mode === "prize") { S.parts.length < 200 && spark(640 + W.cam, 380, 3, ["#ffd84a", "#fff", "#ff9b2f"], 260, { g: 0 }); if (S.t > 3 || (any && S.t > 1)) { if (S.lv < 2) startCard(S.lv + 1); else { mount(); W.cp = W.L.dragon; go("play"); } } }
    else if (S.mode === "over") { if (S.t > 1 && any) resume(); }
    else if (S.mode === "win") { const b = W.b; if (S.t < 2.6 && rnd() < .14) boom(b.x + rnd(120, 400), b.y + rnd(40, 380), 1); if (S.t > 2.6 && !b.down) { b.down = true; S.shake = 26; boom(1000, 620, 2.5); spark(980, 650, 120, STEAM, 460, { g: -40, size: 12, life: 2.2 }); } p.y += (300 - p.y) * dt; if (S.t > 5.6) { go("ending"); S.parts = []; Snd.music("ending"); if (S.score > best) { best = S.score; try { localStorage.setItem("ssb-best", best); } catch {} } } }
    else if (S.mode === "ending") { if (any && S.t < 7) S.t = 7; else if ((any && S.t > 7.8) || S.t > 30) BOARD && S.score > 0 ? askName() : go("title"); }
    else if (S.mode === "post") { if (S.t > .4) namePad(dt); }
    else if (S.mode === "board") { if (any && S.t > .6) go("title"); } }
  Snd.hurry(hurried() ? CONFIG.hurryTempo : 1); for (const k in P) P[k] = false;
}

// ---------------------------------------------------------------- drawing
const im = (n, x, y, w, h) => X.drawImage(IMG[n], x, y, w ?? IMG[n].width / 1.5, h ?? IMG[n].height / 1.5);
function text(s, x, y, font, fill = "#fff", align = "left", line, lw = 6) { X.font = font; X.textAlign = align; X.textBaseline = "alphabetic"; if (line) { X.lineJoin = "round"; X.strokeStyle = line; X.lineWidth = lw; X.strokeText(s, x, y); } X.fillStyle = fill; X.fillText(s, x, y); }
const rect = (c, x, y, w, h) => { X.fillStyle = c; X.fillRect(x, y, w, h); };
function leg(n, px, py, a) { X.save(); X.translate(px, py); X.rotate(a); X.translate(-px, -py); im(n, 0, 0); X.restore(); }
function drawHero(cx, foot, form, o = {}) {
  const h = (o.hero || S.hero) + "_"; X.save(); X.translate(cx, foot); if (o.dir < 0) X.scale(-1, 1); const run = o.run || 0, air = o.air;
  if (form === "normal") { if (run || air || o.punch) { const f = air ? 7 : o.punch ? 2 : floor(run / 21) % 10; if (o.punch) X.translate(12, 0); X.drawImage(IMG[h + "walk"], f * 131, 0, 131, 187, -44, -122, 131 / 1.5, 187 / 1.5); if (o.punch) { X.strokeStyle = "#fff"; X.lineWidth = 5; X.beginPath(); X.arc(30, -78, 34, -.9, .9); X.stroke(); } } else { const q = IMG[h + "idle"]; im(h + "idle", -q.width / 3, -q.height / 1.5 + sin(S.t * 4) * .8); } }
  else { const a = air ? .35 : sin(run / 34) * .42 * (run ? 1 : 0), bob = run && !air ? -abs(cos(run / 34)) * 5 : sin(S.t * 4); X.translate(-82, -143); leg(h + "m_legl", 78, 100 + bob / 2, a); leg(h + "m_legr", 96, 100 + bob / 2, -a); X.translate(o.kick ? -5 : 0, bob);
    if (form === "muscle") { im(h + "m_body", 0, 0); X.save(); X.translate(124, 52); X.rotate(o.punch ? -1.25 : air ? -.35 : sin(run / 34) * .1); X.translate(-124, -52); if (o.punch) X.translate(4, 6); im(h + "m_arm", 0, 0); X.restore(); if (o.punch) { X.strokeStyle = "#fff"; X.lineWidth = 5; X.beginPath(); X.arc(130, 62, 78, -.9, .7); X.stroke(); } } else im(h + "g_body", 0, 0); }
  X.restore();
}
// The dragon sheet starts 365 pixels down the original picture, which is 108 units here.
function dragonOnly(flap) { const wing = (n, x, y, k) => { X.save(); X.translate(x, y); X.scale(1, k); X.rotate(n === "d_lw" ? .08 : -.05); X.translate(-x, -y); im(n, 0, 108); X.restore(); }, f = .45 + sin(flap) * .7; wing("d_rw", 172, 143, f); im("d_body2", 0, 108); return () => wing("d_lw", 138, 164, f); }
function drawDragon(x, y, o = {}) { X.save(); X.translate(x + 130, y + 126 + sin(S.t * 5) * 4); X.rotate(clamp((o.vy || 0) / 2600, -.13, .13)); X.translate(-136, -160); const front = dragonOnly(S.t * 10); if (!o.empty) { X.save(); X.translate(145 + (o.kick ? -4 : 0), 151); X.scale(.886, .886); drawHero(0, 0, "launcher"); X.restore(); } front(); X.restore(); }
function drawCage(x, y, k, open) { X.save(); X.translate(x, y); X.scale(k, k); rect("#15141a", -3, -200, 6, 100); rect("#15141a", -62, -104, 124, 12); rect("#1b2430aa", -56, -94, 112, 194); const a = IMG.alice, s = 170 / a.height; X.drawImage(a, -a.width * s / 2, 98 - 170 + sin(S.t * 3) * 2, a.width * s, 170); for (let i = 0; i <= 5; i++) { rect("#15141a", -60 + i * 22.5, -94, 8, 194); rect("#aab4ba", -58 + i * 22.5, -94, 3, 194); } rect("#15141a", -64, 96, 128, 16); rect("#8f9aa3", -60, 99, 120, 5); X.restore(); }
// Button pictures match whatever the player last touched: keyboard, gamepad or screen.
function glyph(b, x, y, k = 1) { X.save(); X.translate(x, y); X.scale(k, k); const F = '700 22px "Courier Prime",monospace';
  const key = (s, dx, w) => { rect("#15141a", dx - w / 2 - 3, -21, w + 6, 46); rect("#c9b98c", dx - w / 2, -18, w, 40); rect("#fdf3d8", dx - w / 2, -18, w, 34); text(s, dx, 6, F, "#17324d", "center"); }, dot = (s, c, dx = 0) => { X.fillStyle = "#15141a"; X.beginPath(); X.arc(dx, 0, 25, 0, 7); X.fill(); X.fillStyle = c; X.beginPath(); X.arc(dx, 0, 21, 0, 7); X.fill(); text(s, dx, 8, '700 24px "Courier Prime",monospace', "#fff", "center"); };
  if (b === "move" || b === "fly") { if (dev !== "key") { dot("", "#444c55"); X.fillStyle = "#c9d2d6"; X.beginPath(); X.arc(sin(S.t * 3) * 8, 0, 12, 0, 7); X.fill(); } else if (b === "move") { key("\u2190", -24, 38); key("\u2192", 24, 38); } else { key("\u2191", 0, 38); X.translate(0, 46); key("\u2193", 0, 38); } }
  else if (dev === "pad") b === "jump" ? dot(padSony ? "\u2715" : "A", padSony ? "#3f6fb5" : "#3f8f3a") : dot(padSony ? "\u25a1" : "X", padSony ? "#b0588f" : "#2f6ea5"); else if (dev === "touch") dot(b === "jump" ? "A" : "B", b === "jump" ? "#3f8f3a" : "#2f6ea5"); else b === "jump" ? key("SPACE", 0, 92) : key("X", 0, 42); X.restore(); }
const MENU = ["GO", "TRY AGAIN", "CARRY ON", "PLAY AGAIN"]; // on a touch screen these are taps, not buttons
function prompt(b, word, x, y, k = 1) { if (dev === "touch" && MENU.includes(word)) { text("TAP TO " + word, x, y + 11 * k, STEN(34 * k), "#ffd84a", "center", "#5a130c", 6); return; } const F = STEN(34 * k), g = (b === "move" && dev === "key" ? 60 : b === "jump" && dev === "key" ? 62 : 36) * k; X.font = F; const w = X.measureText(word).width, l = x - (w + g * 2) / 2; glyph(b, l + g - 8 * k, y, k); text(word, l + g * 2 - 4 * k, y + 11 * k, F, "#ffd84a", "left", "#5a130c", 6); }
function backdrop(th, cam) {
  if (th === "meadow") { X.imageSmoothingEnabled = false; for (const [c, k, y] of [[MEADOW.sky, .08, 0], [MEADOW.far, .25, 0], [MEADOW.near, .55, 0]]) { const w = c.width * 4; for (let x = -((cam * k) % w); x < SW; x += w) X.drawImage(c, floor(x), y, w, 640); } X.imageSmoothingEnabled = true; rect("#1d4a33", 0, 638, SW, 82); return; }
  const i = IMG[th], w = i.width, k = .5, span = w * 2; X.fillStyle = "#241814"; X.fillRect(0, 0, SW, SH); // each strip is followed by its mirror image so that it repeats without a seam
  for (let x = -((cam * k) % span), n = 0; x < SW; x += w, n++) if (x + w > 0) { X.save(); if (n % 2) { X.translate(x + w, 32); X.scale(-1, 1); } else X.translate(x, 32); X.drawImage(i, 0, 0, w + 1, 592); X.restore(); }
  rect("#0000002e", 0, 0, SW, SH);
}
function drawGround(th, a, b) {
  if (th === "meadow") { rect("#15141a", a - 4, G - 4, b - a + 8, 110); rect("#6b3a34", a, G, b - a, 100); for (let y = 0; y < 4; y++) for (let x = a + (y % 2) * 24; x < b; x += 48) { rect("#824a3c", x, G + 24 + y * 20, min(40, b - x), 12); } rect("#3f8f3a", a, G, b - a, 18); rect("#7fd04f", a, G, b - a, 8); for (let x = a; x < b; x += 16) rect("#3f8f3a", x, G + 18, 8, 4 + (x / 16 % 3) * 4); }
  else { rect("#121214", a - 4, G - 4, b - a + 8, 110); rect("#8b8b8b", a, G, b - a, 100); rect("#b5b5b3", a, G, b - a, 5); rect("#6d6d6d", a, G + 26, b - a, 5); rect("#3a3a3c", a, G + 31, b - a, 70); for (let x = a + 40; x < b; x += 120) rect("#5a5a5c", x, G + 6, 4, 20); }
}
function drawPlat(th, x, y, w, mv) { if (th === "meadow") { rect("#15141a", x - 4, y - 4, w + 8, 34); rect("#a5532f", x, y, w, 26); for (let i = 0; i < w; i += 34) { rect("#c4693c", x + i + 2, y + 10, min(28, w - i - 4), 6); rect("#7a3a22", x + i, y + 8, 2, 18); } rect("#7fd04f", x, y, w, 8); } else { rect("#15100e", x - 4, y - 4, w + 8, 32); rect(mv ? "#c98612" : "#a8705a", x, y, w, 24); rect(mv ? "#ffd84a" : "#e8c0ae", x, y + 3, w, 5); rect(mv ? "#7a4d08" : "#6e3f30", x, y + 17, w, 7); for (const i of [6, w - 18]) rect("#e0a83a", x + i, y - 3, 12, 30); if (mv) for (let i = 24; i < w - 24; i += 28) rect("#15100e", x + i, y + 9, 14, 7); } }
function drawCrumble(m) { const j = m.t && !m.gone ? rnd(-3, 3) : 0; X.save(); X.translate(j, 0); rect("#15100e", m.x - 4, m.y - 4, m.w + 8, 30); for (let i = 0, n = Math.round(m.w / 35), w = m.w / n; i < n; i++) { rect(i % 2 ? "#c9b98c" : "#b5a275", m.x + i * w, m.y, w - 3, 22); rect("#8a764c", m.x + i * w, m.y + 16, w - 3, 6); } rect("#fdf3d8", m.x, m.y, m.w, 4); X.strokeStyle = "#4e3f22"; X.lineWidth = 3; X.beginPath(); for (const k of [.22, .55, .8]) { const x = m.x + m.w * k; X.moveTo(x, m.y + 2); X.lineTo(x + 7, m.y + 9); X.lineTo(x + 1, m.y + 15); X.lineTo(x + 6, m.y + 21); } X.stroke(); X.restore(); }
function drawBelt(a, b, v) { rect("#15100e", a, G - 3, b - a, 30); rect("#3a3a3c", a, G, b - a, 22); const w = 44, o = ((S.t * v) % w + w) % w; X.save(); X.beginPath(); X.rect(a, G, b - a, 22); X.clip(); X.fillStyle = "#ffd84a"; for (let x = a - w + o; x < b; x += w) { const d = sign(v) * 9; X.beginPath(); X.moveTo(x - d, G + 3); X.lineTo(x, G + 3); X.lineTo(x + d, G + 11); X.lineTo(x, G + 19); X.lineTo(x - d, G + 19); X.lineTo(x, G + 11); X.fill(); } X.restore(); for (const x of [a, b - 10]) rect("#e0a83a", x, G - 3, 10, 28); }
function drawSpikes(th, x, w) { const n = Math.round(w / 22), s = w / n; rect("#15141a", x - 4, G - 5, w + 8, 10); for (let i = 0; i < n; i++) { const a = x + i * s; X.fillStyle = "#15141a"; X.beginPath(); X.moveTo(a - 2, G); X.lineTo(a + s / 2, G - 38); X.lineTo(a + s + 2, G); X.fill(); X.fillStyle = "#c9d2d6"; X.beginPath(); X.moveTo(a + 3, G - 1); X.lineTo(a + s / 2, G - 30); X.lineTo(a + s / 2, G - 1); X.fill(); X.fillStyle = "#7f8a92"; X.beginPath(); X.moveTo(a + s / 2, G - 1); X.lineTo(a + s / 2, G - 30); X.lineTo(a + s - 3, G - 1); X.fill(); } }
const stripes = (x, y, w, h) => { for (let i = 0; i < w; i += 16) rect((i / 16) % 2 ? "#15141a" : "#ffd84a", x + i, y, min(16, w - i), h); };
function drawPress(x, y, soon) { const j = soon ? rnd(-3, 3) : 0, w = PRESS; stripes(x, G, w, 8); X.save(); X.translate(j, 0); rect("#15100e", x + 31, 36, 48, y - 86); rect("#8f9aa3", x + 35, 36, 40, y - 86); rect("#c9d2d6", x + 40, 36, 8, y - 86); rect("#15100e", x - 4, y - 92, w + 8, 92); rect("#7d4a34", x, y - 88, w, 84); rect("#a8674a", x, y - 88, w, 8); for (const i of [8, w - 16]) rect("#e0a83a", x + i, y - 66, 8, 8); if (soon && floor(S.t * 12) % 2) rect("#ff3b26", x + w / 2 - 10, y - 70, 20, 14); else rect("#5a1410", x + w / 2 - 10, y - 70, 20, 14); stripes(x, y - 22, w, 18); X.restore(); }
function drawPipes(x, mid, h) { const top = mid - h / 2, low = mid + h / 2, bar = (y, k) => { rect("#120d0b", x - 4, y, 68, k); rect("#7d4a34", x, y, 60, k); rect("#c98a68", x + 8, y, 10, k); rect("#4e2a1e", x + 46, y, 14, k); }, cap = y => { rect("#120d0b", x - 14, y, 88, 34); rect("#a8674a", x - 10, y + 4, 80, 26); stripes(x - 10, y + 12, 80, 10); }; bar(36, top - 36); cap(top - 34); bar(low, SH - low); cap(low); }
function drawWall(w) { const x = w.x, k = w.hp / w.full; rect("#120d0b", x - 4, 36, 68, G - 36); rect(w.hit > 0 ? "#c98a68" : "#7d4a34", x, 36, 60, G - 36); for (let y = 44; y < G - 60; y += 64) { rect("#a8674a", x + 4, y, 52, 8); rect("#4e2a1e", x + 4, y + 50, 52, 8); rect("#e0a83a", x + 8, y + 24, 7, 7); rect("#e0a83a", x + 45, y + 24, 7, 7); } for (let i = 0; i < 4; i++) { X.fillStyle = i % 2 ? "#15141a" : "#ffd84a"; X.fillRect(x, G - 150 + i * 14, 60, 14); } X.strokeStyle = "#120d0b"; X.lineWidth = 5; if (k < 1) { X.beginPath(); X.moveTo(x + 8, G - 180); X.lineTo(x + 34, G - 120); X.lineTo(x + 16, G - 80); X.lineTo(x + 42, G - 20); if (k <= .5) { X.moveTo(x + 56, G - 200); X.lineTo(x + 34, G - 120); X.lineTo(x + 56, G - 60); } X.stroke(); } }
function drawParts() { for (const q of S.parts) { if (q.txt) { text(q.txt, q.x, q.y, HUD, "#ffd84a", "center", "#15141a"); continue; } X.globalAlpha = clamp((q.life - q.t) / q.life * 1.6, 0, 1); X.fillStyle = q.c; X.fillRect(floor(q.x / 2) * 2 - q.s / 2, floor(q.y / 2) * 2 - q.s / 2, q.s, q.s); } X.globalAlpha = 1; }
function drawHud() {
  rect("#0b0b0fe6", 0, 0, SW, 36); text("Score " + String(S.score).padStart(5, "0"), 12, 26, HUD); text(W.L.name, SW / 2, 26, HUD, "#fff", "center"); const t = Math.ceil(W.time); text("Time " + String(t).padStart(3, "0"), SW - 12, 26, HUD, t <= CONFIG.hurryAt && (!t || floor(S.t * 4) % 2) ? "#ff6a4d" : "#fff", "right");
  const hd = IMG[S.hero + "_head"]; X.drawImage(hd, 10, 42, hd.width / 1.5 * 1.15, hd.height / 1.5 * 1.15); for (let i = 0; i < CONFIG.hearts[p.form]; i++) pxDraw(X, i < p.hp ? SPR.heart : SPR.heart0, 82 + i * 40, 64, 4);
  if (p.form === "dragon") { text("Fire", 64, 112, HUD, "#fff", "left", "#15141a"); rect("#15141a", 130, 94, 150, 20); rect(p.dry ? "#7a4d3a" : "#ff9b2f", 133, 97, 144 * p.fuel, 14); const b = W.b; if (b && b.st !== "enter") { text("CREDLOX", SW - 14, 72, STEN(26), "#ffd84a", "right", "#8c1a10"); rect("#15141a", SW - 494, 80, 480, 20); rect("#c0341d", SW - 491, 83, 474 * max(0, b.hp) / CONFIG.boss.hp, 14); } }
  if (W.mb && W.mb.st !== "drop") { const b = W.mb; text(W.L.bossName, SW - 14, 72, STEN(26), "#ffd84a", "right", "#8c1a10"); rect("#15141a", SW - 354, 80, 340, 20); rect("#c0341d", SW - 351, 83, 334 * max(0, b.hp) / CONFIG[b.k].hp, 14); }
}
function drawLevel() {
  const th = W.L.theme, c = floor(W.cam); backdrop(th, c); X.save(); X.translate(-c, 0); const see = (x, w = 80) => x + w > c - 40 && x < c + SW + 40;
  for (const [a, b] of W.L.ground) { const l = max(a, floor((c - 100) / 240) * 240 + (a > c - 340 ? 0 : a % 240)), r = min(b, c + SW + 60); if (b > c - 40 && a < c + SW + 40) drawGround(th, a > c - 340 ? a : l, r); }
  if (W.L.dragon && c + SW > W.L.len - 100) drawGate(W.L.len);
  for (const [x, y, w] of W.L.plats) if (see(x, w)) drawPlat(th, x, y, w); for (const m of W.movers) if (see(m.x, m.w)) drawPlat(th, m.x, m.y, m.w, true);
  for (const m of W.crumble) if (see(m.x, m.w) && m.y < SH + 40) drawCrumble(m);
  for (const [a, b, v] of W.L.belts) if (see(a, b - a)) drawBelt(a, b, v);
  for (const [x, w] of W.L.spikes) if (see(x, w)) drawSpikes(th, x, w);
  for (const [x, o] of W.L.presses) if (see(x, PRESS)) drawPress(x, pressY(o), pressSoon(o));
  for (const q of W.L.pipes) if (see(q[0])) drawPipes(...q);
  for (const [x, o] of W.L.vents) if (see(x)) { rect("#15100e", x - 26, G - 12, 52, 14); rect("#e0a83a", x - 22, G - 8, 44, 6); if (steamOn(o)) for (let i = 0; i < 16; i++) { const k = (S.t * 2.2 + i / 16) % 1; X.fillStyle = STEAM[i % 3]; const s = 14 + k * 26; X.fillRect(x - s / 2 + sin(i * 9 + S.t * 9) * 9 * k, G - 14 - k * 180, s, s); } else if (steamSoon(o)) for (let i = 0; i < 4; i++) { X.fillStyle = STEAM[0]; X.fillRect(x - 12 + i * 6, G - 22 - rnd(18), 6, 6); } }
  for (const x of W.L.check) if (see(x)) { const on = W.cp >= x; rect("#15141a", x - 4, G - 150, 10, 150); rect("#c9d2d6", x - 2, G - 148, 6, 148); rect("#15141a", x + 6, G - 150, 62, 42); rect(on ? "#2f6ea5" : "#777", x + 6, G - 146, 58, 34); text(on ? "T" : "", x + 35, G - 119, '700 28px "Courier Prime",monospace', "#fff", "center"); }
  for (const w of W.walls) { w.hit -= .016; if (w.hp > 0 && see(w.x)) drawWall(w); }
  for (const q of W.coins) if (!q.got && see(q.x)) pxDraw(X, floor(S.t * 5 + q.x / 90) % 4 === 1 ? SPR.coin2 : SPR.coin1, q.x, q.y + sin(S.t * 4 + q.x) * 3, 4);
  for (const h of W.hearts) if (!h.got && see(h.x)) pxDraw(X, SPR.heart, h.x, h.y + sin(S.t * 3) * 5, 5);
  for (const f of W.foes) if (f.alive && see(f.x)) { const fr = floor(S.t * 8) % 2; if (f.k === "bug") pxDraw(X, fr ? SPR.bug1 : SPR.bug2, f.x, f.y, 5, f.dir < 0); else if (f.k === "hopper") pxDraw(X, f.y < G - 34 ? SPR.hopper1 : SPR.hopper2, f.x, f.y + (f.y < G - 34 ? 0 : 6), 5, f.dir < 0); else if (f.k === "mine") pxDraw(X, SPR.mine, f.x, f.y, 5 + (floor(S.t * 6) % 2) * .4); else if (f.k === "drone") pxDraw(X, fr ? SPR.drone1 : SPR.drone2, f.x, f.y, 5, f.dir > 0); else if (f.k === "roller") { const j = f.st === "spin" ? rnd(-3, 3) : 0, n = f.st === "wait" ? 0 : f.st === "spin" ? S.t * 20 : f.roll || 0; X.save(); X.translate(f.x + j, f.y); X.rotate(floor(n / (PI / 8)) * PI / 8); pxDraw(X, SPR.roller, 0, 0, 5); X.restore(); pxDraw(X, SPR.rollerEye, f.x + j + f.dir * 4, f.y, 5); } else if (f.k === "mortar") pxDraw(X, SPR.mortar, f.x, f.y - 4, 5, f.dir > 0); else if (f.k === "chaser") pxDraw(X, fr ? SPR.chaser1 : SPR.chaser2, f.x, f.y, 5); else pxDraw(X, SPR.turret, f.x, f.y - 6, 5, f.dir > 0); if (f.load > 1.9) { X.globalAlpha = .6; rect("#ff3b26", f.x + (f.k === "turret" ? f.dir * 38 : 0) - 7, f.y + (f.k === "turret" ? -20 : f.k === "mortar" ? -46 : 18), 14, 14); X.globalAlpha = 1; } }
  for (const [x, b, word] of W.L.tips) if (see(x, 300)) prompt(b, word, x + 60, 215 + sin(S.t * 3) * 5, 1.15);
  if (W.L.dragon && !W.fly && see(W.L.dragon, 400)) { const x = W.L.dragon + 60; X.globalAlpha = .25; X.fillStyle = "#ffd84a"; for (let i = 0; i < 8; i++) { X.save(); X.translate(x + 130, G - 110); X.rotate(S.t * .6 + i * PI / 4); X.fillRect(-9, 0, 18, 210); X.restore(); } X.globalAlpha = 1; X.save(); X.translate(x, G - 292); dragonOnly(S.t * 4)(); X.restore(); text("HOP ON!", x + 120, G - 250, STEN(46), "#ffd84a", "center", "#8c1a10", 8); }
  if (W.mb) drawMini(W.mb);
  for (const s of W.shots) { rect("#15141a", s.x - 13, s.y - 7, 26, 14); rect("#b0b45a", s.x - 10, s.y - 4, 20, 8); } for (const b of W.bolts) { if (b.shell) { rect("#15141a", b.x - 12, b.y - 12, 24, 24); rect("#ff9b2f", b.x - 9, b.y - 9, 18, 18); rect("#fff3b0", b.x - 5, b.y - 5, 8, 8); continue; } rect("#ff3b26", b.x - 10, b.y - 7, 20, 14); rect("#fff3b0", b.x - 5, b.y - 3, 10, 6); }
  if (S.mode === "over") drawAsh(S.ash.x, S.ash.y); else if (W.fly) { if (p.safe <= 0 || floor(S.t * 14) % 2) { const [x, y] = drag(); drawDragon(x, y, { vy: p.vy, kick: p.atk > 0 }); } if (p.flame > 0) glow(); } else if (S.mode !== "prize") { if (p.safe <= 0 || floor(S.t * 14) % 2) drawHero(p.x + p.w / 2, p.y + p.h, p.form, { dir: p.dir, run: p.ground ? p.run : 0, air: !p.ground, punch: p.form !== "launcher" && p.atk > 0, kick: p.atk > 0 }); }
  drawParts(); X.restore(); drawHud(); if (W.fly && W.cam < W.L.dragon + 1000 && S.mode === "play") { prompt("fly", "FLY", 430, 180); prompt("atk", "SHOOT", 640, 200); prompt("jump", "FIRE", 890, 200); }
}
// The end of level 3: Credlox's room, joined to the hall by a gate that shuts once the dragon is through.
function drawGate(x) {
  X.drawImage(IMG.arena, x, 0, SW, SH); X.save(); X.translate(x, 0); drawCage(612, 200, .95); X.restore();
  const l = x - 96, top = 128, low = G + 30; rect("#0b0b0f", l, 36, 96, SH - 36); // the way through is dark
  if (W.shut) { const h = (low - top) * W.shut; for (let y = top + h; y > top; y -= 34) { const a = max(top, y - 34); rect("#4d565e", l + 14, a, 68, y - a); rect("#8f9aa3", l + 14, a, 68, 4); } rect("#ffd84a", l + 14, top + h - 12, 68, 8); }
  for (const a of [l, x - 16]) { rect("#120d0b", a - 3, 36, 22, SH - 36); rect("#7d4a34", a, 36, 16, SH - 36); rect("#a8674a", a, 36, 5, SH - 36); for (let y = 160; y < G; y += 56) rect("#e0a83a", a + 5, y, 6, 6); }
  rect("#120d0b", l - 12, 36, 120, top - 36); rect("#7d4a34", l - 8, 40, 112, top - 48); rect("#a8674a", l - 8, 40, 112, 7);
  for (let i = 0; i < 7; i++) rect(i % 2 ? "#15141a" : "#ffd84a", l - 8 + i * 16, top - 22, 16, 14);
  const on = floor(S.t * 4) % 2; rect("#15141a", x - 66, 56, 36, 36); rect(on ? "#ff3b26" : "#8c1a10", x - 62, 60, 28, 28); if (on) rect("#ffb0a0", x - 56, 64, 8, 8);
  rect("#120d0b", l - 12, low, 120, SH - low); rect("#5c5f66", l - 8, low, 112, 10);
}
function drawMini(b) {
  const L = W.L.len - SW; if (b.gone) { for (let i = 0; i < 7; i++) rect(i % 2 ? "#6b4a2c" : "#3c3a3c", b.x - 90 + i * 26, G - 12 - (i * 7 % 3) * 9, 30, 12 + (i * 7 % 3) * 9); return; }
  const n = b.k === "stomper" ? "s_boss" : "f_boss", q = IMG[n], w = q.width / 1.5, h = q.height / 1.5, shake = b.st === "crouch" || b.st === "aim" || S.mode === "clear" ? rnd(-5, 5) : 0;
  let sy = 1; if (b.st === "crouch") sy = .8; else if (b.st === "rest") sy = 1 - .04 * abs(sin(S.t * 5)) - (b.t < .15 ? .15 : 0); else if (b.st === "leap") sy = 1.06;
  X.globalAlpha = .35; X.fillStyle = "#000"; X.beginPath(); X.ellipse(b.x, G - 2, b.w * .55, 9, 0, 0, 7); X.fill(); X.globalAlpha = 1;
  if (b.st === "aim" || b.st === "hover") { X.globalAlpha = b.st === "aim" ? .35 : .14; X.fillStyle = "#ff3b26"; X.fillRect(b.x - b.w / 2, b.y + h - 10, b.w, G - b.y - h + 10); X.globalAlpha = 1; }
  if (b.k === "smelter" && b.st !== "rest" && b.st !== "slam" && b.st !== "drop") for (let i = 0; i < 5; i++) rect(FIRE[floor(rnd(5))], b.x - 16 + rnd(20), b.y + h - 24 + rnd(40), 14, 14);
  X.save(); X.translate(b.x + shake, b.y + b.h); if (b.k === "stomper" && p && p.x + p.w / 2 > b.x) X.scale(-1, 1); X.scale(1, sy); im(n, -w / 2, -h); if (b.hit > 0) { X.globalCompositeOperation = "lighter"; X.globalAlpha = .6; im(n, -w / 2, -h); } X.restore();
  if (b.st === "rest" && S.mode === "play") { for (let i = 0; i < 3; i++) { const a = S.t * 4 + i * 2.1; pxDraw(X, SPR.coin2, b.x + cos(a) * 60, b.y - 14 + sin(a) * 10, 3); } if (b.hp > CONFIG[b.k].hp * .55) b.k === "stomper" ? prompt("jump", "JUMP ON ITS HEAD!", L + 640, 190) : prompt("atk", "PUNCH IT NOW!", L + 640, 190); }
  if (b.st === "drop" && b.land) text(W.L.bossName, L + 640, 250, STEN(96), "#b3140c", "center", "#ffd84a", 10);
}
const glow = () => { const [fx, fy] = mouth(), g = X.createRadialGradient(fx + 80, fy - 60, 10, fx + 80, fy - 60, 150); g.addColorStop(0, "#fff3b0cc"); g.addColorStop(.4, "#ff9b2f99"); g.addColorStop(1, "#ff5a1f00"); X.fillStyle = g; X.fillRect(fx - 80, fy - 220, 330, 330); };
function drawAsh(x, y) { rect("#2b2b2e", x - 48, y - 8, 96, 8); rect("#8d8d90", x - 44, y - 12, 88, 10); rect("#a9a9ac", x - 32, y - 22, 62, 12); rect("#c4c4c7", x - 16, y - 32, 34, 12); rect("#e2e2e4", x - 6, y - 38, 14, 8); const c = S.hero === "r" ? ["#3f8f3a", "#23551f"] : ["#2f6ea5", "#1b4468"]; rect(c[0], x + 26, y - 20, 26, 12); rect(c[1], x + 46, y - 12, 16, 5); }
function drawBeams(b) { const warn = !b.on; for (const l of b.beams) { let { x0, y0, x1, y1 } = l; if (!warn && guard()) { const fx = p.x + 250, k = (fx - x0) / (x1 - x0); x1 = fx; y1 = y0 + (l.y1 - y0) * k; X.fillStyle = "#fff3b0"; X.beginPath(); X.arc(x1, y1, 20 + rnd(16), 0, 7); X.fill(); if (rnd() < .6) spark(x1, y1, 2, FIRE, 300); } const ln = (c, w, a = 1) => { X.globalAlpha = a; X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); }; if (warn) ln("#ff5a4d", 3, .35 + .35 * (floor(S.t * 12) % 2)); else { ln("#ff2d1a", 30 + rnd(6), .3); ln("#ff5a1f", 16); ln("#fff3b0", 6); } X.globalAlpha = 1; X.fillStyle = warn ? "#ff3b26" : "#ffd0a0"; X.beginPath(); X.arc(x0, y0, warn ? 8 + 10 * min(1, b.t) : 24, 0, 7); X.fill(); } }
function drawArena() {
  const b = W.b; X.drawImage(IMG.arena, 0, 0, SW, SH); drawCage(612, 200, .95);
  if (b.down) { X.globalAlpha = clamp((S.t - 2.6) * 1.6, 0, 1); X.drawImage(IMG.wreck, 0, 0, SW, SH); X.globalAlpha = 1; }
  if (!b.down) { X.globalAlpha = .35; X.fillStyle = "#000"; X.beginPath(); X.ellipse(b.x + 260, 680, 200, 16, 0, 0, 7); X.fill(); X.globalAlpha = 1; const dead = S.mode === "win", w = b.st === "stomp" && b.t < 1 ? -26 * sin(b.t * PI) : 0, bob = dead ? S.t * 14 : sin(S.t * 2.4) * 4; im("b_low", b.x, b.y + w * .4); if (dead) { X.save(); X.translate(b.x + 250, b.y + 300); X.rotate(sin(S.t * 30) * .012 + S.t * .02); X.translate(-b.x - 250, -b.y - 300); }
    im(dead ? "b_nohead" : "b_up", b.x, b.y + bob + w); if (b.hit > 0) { X.globalCompositeOperation = "lighter"; X.globalAlpha = .55; im(b.headHit > 0 ? "b_head" : "b_up", b.x, b.y + bob + w); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; }
    if (b.st === "vent" && !dead && b.t < 5) { X.globalAlpha = .35 + .25 * sin(S.t * 16); X.fillStyle = "#ffd84a"; X.beginPath(); X.arc(b.x + HEAD[0], b.y + HEAD[1] + bob, 62, 0, 7); X.lineWidth = 6; X.strokeStyle = "#ffd84a"; X.stroke(); X.globalAlpha = 1; if (rnd() < .4) S.parts.push({ x: b.x + HEAD[0] + rnd(-40, 40), y: b.y + 20, vx: rnd(-40, 40), vy: -120, life: .8, t: 0, c: STEAM[floor(rnd(3))], s: 12, g: -60 }); }
    if (dead) { X.restore(); X.save(); const k = S.t; X.translate(b.x + 234 + k * 150, b.y + 60 - k * 420 + k * k * 330); X.rotate(k * 5); X.translate(-234, -60); im("b_head", 0, 0); X.restore(); } }
  if (!b.down) drawBeams(b);
  for (const s of W.shots) { rect("#ff9b2f", s.x - 34, s.y - 3, 20, 6); rect("#15141a", s.x - 14, s.y - 8, 28, 16); rect("#b0b45a", s.x - 11, s.y - 5, 22, 10); } for (const r of W.bolts) { X.save(); X.translate(r.x, r.y); X.rotate(atan2(r.vy, r.vx) + PI); pxDraw(X, SPR.missile, 0, 0, 5); X.restore(); }
  if (S.mode === "over") drawAsh(S.ash.x, S.ash.y); else if (p.safe <= 0 || S.mode === "win" || floor(S.t * 14) % 2) { const [x, y] = drag(); drawDragon(x, y, { vy: p.vy, kick: p.atk > 0 }); }
  if (p.flame > 0) glow();
  if (b.st === "stomp" && b.t < CONFIG.boss.warn && S.mode === "play" && floor(S.t * 8) % 2) text("FLY HIGH!", 300, 660, STEN(48), "#ffd84a", "center", "#8c1a10", 8);
  if (b.st === "enter" && b.land) text("CREDLOX", 480, 200, STEN(96), "#b3140c", "center", "#ffd84a", 10);
  if (b.st === "twin" && b.n <= 4 && S.mode === "play") prompt("jump", "FIRE BLOCKS LASERS!", 420, 640);
  if (b.n === 0 && b.st === "vent" && S.mode === "play") prompt("atk", "SHOOT HIS HEAD!", 420, 640);
  drawParts(); drawHud(); if (S.mode === "win" && S.t > 2.9) tally(540);
}
function drawTitle() {
  backdrop("meadow", S.t * 40); X.drawImage(IMG.cover, 0, 0, 720, 720); rect("#0b1a29", 720, 0, 10, SH); rect("#17324de0", 730, 0, 550, SH); const x = 1005;
  im("b_up", 830, 90, 351, 325); X.save(); X.beginPath(); X.rect(730, 380, 550, 60); X.clip(); rect("#17324d", 730, 380, 550, 60); X.restore();
  text("SAVE ALICE.", x, 440, STEN(50), "#fff", "center", "#0b1a29", 8); text("BEAT CREDLOX.", x, 496, STEN(50), "#fff", "center", "#0b1a29", 8);
  if (floor(S.t * 2) % 3 < 2) text(dev === "touch" ? "TAP TO PLAY" : "PRESS ANY BUTTON", x, 590, STEN(dev === "touch" ? 54 : 46), "#ffd84a", "center", "#8c1a10", 8); if (best) text("Best score " + best, x, 660, HUD, "#fdf3d8", "center");
}
function drawSelect() {
  backdrop("meadow", S.t * 30); rect("#0b1a2999", 0, 0, SW, SH); text("CHOOSE YOUR BROTHER", 640, 92, STEN(70), "#ffd84a", "center", "#8c1a10", 10);
  ["t", "r"].forEach((h, i) => { const on = S.pick === h, x = 340 + i * 600, c = h === "t" ? "#2f6ea5" : "#3f8f3a"; rect("#15141a", x - 216, 124, 432, 480); rect(on ? c : "#26394a", x - 208, 132, 416, 464); if (on) { X.strokeStyle = "#ffd84a"; X.lineWidth = 8; X.strokeRect(x - 214, 126, 428, 476); } const q = IMG[h + "_big"], k = (on ? 380 + abs(sin(S.t * 5)) * 8 : 340) / q.height; X.globalAlpha = on ? 1 : .55; X.drawImage(q, x - q.width * k / 2, 532 - q.height * k, q.width * k, q.height * k); X.globalAlpha = 1; text(HEROES[h], x, 582, STEN(48), on ? "#ffd84a" : "#c9d2d6", "center", "#15141a", 8); });
  if (dev === "touch") text("TAP A BROTHER", 640, 670, STEN(38), "#ffd84a", "center", "#5a130c", 6); else { prompt("move", "CHOOSE", 470, 658); prompt("jump", "START", 850, 658); }
}
function drawStory() {
  X.drawImage(IMG.arena, 0, 0, SW, SH); rect("#0b1a2966", 0, 0, SW, SH); drawCage(330, 330, 1.9); im("b_low", 730, 190); im("b_up", 730, 190 + sin(S.t * 2.4) * 4); rect("#0b1a29e8", 0, 540, SW, 180); rect("#e08a1e", 0, 536, SW, 6);
  text(STORY.title, 640, 606, STEN(62), "#ffd84a", "center", "#8c1a10", 8); text(STORY.intro.join(" "), 640, 652, HUD, "#fff", "center"); prompt("jump", "GO", 640, 690, .7);
}
function drawClear() { drawLevel(); if (S.t < 1.9) return; const k = min(1, (S.t - 1.9) * 4); rect(`rgba(11,26,41,${.9 * k})`, 0, 230, SW, 210); rect("#e08a1e", 0, 230, SW * k, 6); rect("#e08a1e", SW - SW * k, 434, SW * k, 6); text(W.L.clear[0], 640, 335, STEN(76), "#ffd84a", "center", "#8c1a10", 10); text(W.L.clear[1], 640, 396, HUD, "#fff", "center"); if (S.t > 2.3) tally(440); }
// How the points of the level just won add up.
function tally(y) { const C = CONFIG, bots = W.beat.size, row = (s, x, n, col = "#fff", al = "left") => text(s, x, y + 34 + n * 32, HUD, col, al), sum = (n, word, k) => `${n} ${word} x ${k} = ${n * k}`; rect("#0b1a29e8", 0, y, SW, 88); rect("#e08a1e", 0, y + 84, SW, 6);
  pxDraw(X, SPR.coin1, 158, y + 26, 4); row(sum(W.got, "coins", C.coinPoints), 184, 0); row(sum(bots, "robots", C.robotPoints), 570, 0); row(`Boss ${C.bossPoints}`, 880, 0); pxDraw(X, SPR.heart, 158, y + 58, 4); row(sum(S.kept, "hearts left", C.heartPoints), 184, 1); row(sum(S.left, "seconds left", C.secondPoints), 570, 1); row(`Score ${S.score}`, 1190, .5, "#ffd84a", "right"); }
function wrap(s, w, font) { X.font = font; const out = [""]; for (const q of s.split(" ")) { const t = out[out.length - 1] + (out[out.length - 1] ? " " : "") + q; if (X.measureText(t).width > w) out.push(q); else out[out.length - 1] = t; } return out; }
function drawEnding() {
  X.drawImage(IMG.ending, 0, 0, SW, SH); const n = floor(max(0, S.t - 1) * 26), F = STEN(30); if (S.t > .6) { X.fillStyle = "#101820"; X.beginPath(); X.roundRect(236, 14, 730, 232, 26); X.moveTo(780, 240); X.lineTo(884, 240); X.lineTo(872, 318); X.fill(); X.fillStyle = "#f2f8f6"; X.beginPath(); X.roundRect(242, 20, 718, 220, 22); X.moveTo(790, 236); X.lineTo(874, 236); X.lineTo(868, 304); X.fill(); let left = n; wrap(STORY.ending, 660, F).forEach((l, i) => { text(l.slice(0, max(0, left)), 272, 66 + i * 44, F, "#b3140c", "left", "#ffd84a", 3); left -= l.length; }); }
  if (S.t > 7) { rect("#0b1a29e8", 0, 610, SW, 110); text(`Final score ${S.score}`, 40, 675, STEN(40), "#ffd84a"); text(`${S.coins} coins, ${S.robots} robots`, 636, 646, HUD, "#fff", "center"); text(`${S.hearts} hearts, ${S.secs} seconds left`, 636, 674, HUD, "#fff", "center"); text(S.score >= best ? "New best score!" : `Best ${best}`, 636, 702, HUD, "#ff9b2f", "center"); prompt("jump", BOARD && S.score > 0 ? "NEXT" : "PLAY AGAIN", 1090, 666, .9); }
}
function drawPrize() {
  drawLevel(); const k = min(1, S.t * 3), form = S.prize[0], big = S.prize[1]; rect(`rgba(11,26,41,${.78 * k})`, 0, 36, SW, SH - 36); X.save(); X.translate(640, 380); X.globalAlpha = .28 * k; X.fillStyle = "#ffd84a"; for (let i = 0; i < 12; i++) { X.rotate(PI / 6); X.beginPath(); X.moveTo(0, 0); X.lineTo(-70, 800); X.lineTo(70, 800); X.fill(); } X.restore();
  const z = 1.9, fl = S.t < .8 && floor(S.t * 14) % 2; X.save(); X.translate(640, 560); X.scale(z, z); if (fl) drawHero(0, 0, W.L.form, {}); else if (form === "dragon") { X.scale(.86, .86); drawDragon(-130, -240); } else drawHero(0, 0, form, {}); X.restore();
  text(big, 640, 140, STEN(84), "#ffd84a", "center", "#8c1a10", 10); if (form === "dragon") { prompt("atk", "SHOOT", 330, 640, 1.2); prompt("jump", "FIRE SHIELD", 880, 640, 1.2); } else { text("LEVEL UP!", 640, 74, STEN(40), "#fff", "center", "#15141a", 8); prompt(S.prize[2], S.prize[3], 640, 640, 1.2); }
}
function drawCard() { drawLevel(); rect("#0b1a29d9", 0, 230, SW, 230); rect("#e08a1e", 0, 230, SW, 6); rect("#e08a1e", 0, 454, SW, 6); text(W.L.name, 640, 300, STEN(44), "#fff", "center"); text(W.L.title, 640, 395, STEN(84), "#ffd84a", "center", "#8c1a10", 10); }
function draw() {
  X.setTransform(RS, 0, 0, RS, 0, 0); if (S.mode === "load") return; X.save(); if (S.shake > 0 && !S.paused) X.translate(rnd(-S.shake, S.shake) * .5, rnd(-S.shake, S.shake) * .5);
  if (S.mode === "title") drawTitle(); else if (S.mode === "select") drawSelect(); else if (S.mode === "story") drawStory(); else if (S.mode === "clear") drawClear(); else if (S.mode === "card") drawCard(); else if (S.mode === "prize") drawPrize(); else if (S.mode === "ending") drawEnding(); else if (S.mode === "post" || S.mode === "board") { backdrop("meadow", S.t * 30); rect("#0b1a29c8", 0, 0, SW, SH); } else W.boss ? drawArena() : drawLevel(); X.restore();
  if (S.flash > 0) rect("#ff3b2655", 0, 0, SW, SH);
  if (S.mode === "over" && S.t > .7) { const k = clamp((S.t - .7) * 1.4, .4, 1); text("GAME", 640, 310, STEN(150 * k), "#b3140c", "center", "#ffd84a", 10); text("OVER", 640, 450, STEN(150 * k), "#b3140c", "center", "#ffd84a", 10); rect("#0b0b0fd9", 330, 490, 620, 130); text(S.why, 640, 528, HUD, "#fff", "center"); prompt("jump", "TRY AGAIN", 640, 580, 1.1); }
  if (S.paused) { rect("#0b1a29cc", 0, 0, SW, SH); text("PAUSED", 640, 350, STEN(96), "#ffd84a", "center", "#8c1a10", 8); prompt("jump", "CARRY ON", 640, 430); }
}

// ---------------------------------------------------------------- run
let last = 0, acc = 0, manual = false;
// A phone that cannot keep up gets a smaller picture: 1920 wide, then 1280, then 960.
let slow = 0, frames = 0;
function pace(ms) { if (dev !== "touch" || S.mode !== "play" || S.paused || ms > 200) { slow = frames = 0; return; } slow += ms; if (++frames < 90) return; if (slow / frames > 23 && RS > .75) { RS = RS > 1 ? 1 : .75; cv.width = SW * RS; cv.height = SH * RS; } slow = frames = 0; }
function loop(t) { requestAnimationFrame(loop); layout(); if (manual) return; pace(t - last); acc += min(.1, (t - last) / 1000 || 0); last = t; while (acc >= 1 / 60) { pollPad(); step(1 / 60); acc -= 1 / 60; } draw(); }
let got = 0; const bar = () => { got++; layout(); X.setTransform(RS, 0, 0, RS, 0, 0); rect("#17324d", 0, 0, SW, SH); rect("#0b1a29", 390, 350, 500, 20); rect("#e08a1e", 390, 350, 500 * got / FILES.length, 20); };
const fonts = Promise.race([Promise.all([document.fonts.load(STEN(40)), document.fonts.load(HUD)]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
Promise.all([loadArt(bar), fonts]).then(() => { go("title"); requestAnimationFrame(loop); }).catch(e => { rect("#17324d", 0, 0, SW, SH); text("Could not load " + e.message + ". Reload the page to try again.", 640, 360, HUD, "#fff", "center"); });
