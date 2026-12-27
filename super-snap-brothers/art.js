// Loads the cut-out sprites and draws the small robots, items and level 1 scenery.
const IMG = {}, FILES = [...["t", "r"].flatMap(h => ["walk", "idle", "big", "head", "m_legl", "m_legr", "m_arm", "m_body", "g_body"].map(f => `${h}_${f}.png`)), "d_lw.png", "d_rw.png", "d_body2.png", "s_boss.png", "f_boss.png", "alice.png", "b_low.png", "b_up.png", "b_head.png", "b_nohead.png", "foundry.jpg", "hall.jpg", "arena.jpg", "wreck.jpg", "ending.jpg", "cover.jpg"];
const loadArt = step => Promise.all(FILES.map(f => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[f.split(".")[0]] = i; step(); ok(); }; i.onerror = () => no(new Error(f)); i.src = (window.ASSETS && window.ASSETS[f]) || "assets/" + f; })));
const PAL = { k: "#15141a", g: "#8f9aa3", l: "#c9d2d6", d: "#4d565e", r: "#ff3b26", o: "#ff9b2f", y: "#ffd84a", Y: "#c98612", w: "#ffffff", b: "#2f6ea5", B: "#1b4468", n: "#5b8c36", N: "#33591f", t: "#8a4b22", p: "#e8a57a", v: "#c0341d" };
// Pixel art from text. A dark outline is added around the shape.
function px(rows) { const h = rows.length + 2, w = Math.max(...rows.map(r => r.length)) + 2, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), at = (i, j) => (rows[j] || "")[i] && rows[j][i] !== "."; for (let j = -1; j < h - 1; j++) for (let i = -1; i < w - 1; i++) { if (at(i, j)) x.fillStyle = PAL[rows[j][i]]; else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) x.fillStyle = PAL.k; else continue; x.fillRect(i + 1, j + 1, 1, 1); } return c; }
const SPR = {
  bug1: px([".....r......",".....d......","...gggggg...","..gllllggg..",".glrrglrrgd.",".glrrglrrgd.",".gggggggggd.","..dkdkdkdd..",".d..d..d..d.","d...d..d...."]),
  bug2: px([".....r......",".....d......","...gggggg...","..gllllggg..",".glrrglrrgd.",".glrrglrrgd.",".gggggggggd.","..dkdkdkdd..","..d..d..d.d.","...d..d....d"]),
  drone1: px(["lllll..lllll","..d......d..","..dggggggd..",".gglllllggg.",".glkrrrrkgd.",".glkrrrrkgd.","..gggggggd..","....dood....",".....oo....."]),
  drone2: px([".lll....lll.","..d......d..","..dggggggd..",".gglllllggg.",".glkrrrrkgd.",".glkrrrrkgd.","..gggggggd..","....dyyd....","............"]),
  hopper1: px(["....r....","...ggg...","..gllgg..",".glrlrgg.",".glrlrgd.",".gggggdd.","..ddddd..","...o.o...","..o...o..","...o.o...","..o...o..",".ddddddd."]),
  hopper2: px(["....r....","...ggg...","..gllgg..",".glrlrgg.",".glrlrgd.",".gggggdd.","..ddddd..","..ooooo..",".ddddddd."]),
  mine: px(["....d....",".d.ggg.d.","..glggg..",".glrrrgd.","dgrwrrrgd",".ggrrrgd.","..ggggd..",".d.ddd.d.","....d...."]),
  turret: px(["......gggggg..",".....gllllllg.","ddddddlkrrkgg.","llllllgkrrkgg.","ddddddggggggd.",".....ddddddd..",".......dd.....","......gggg....",".....gllggg...","....gllggggg..","...dddddddddd."]),
  roller: px(["...d.d.d...","..dgggggd..",".dgglllggd.","dggldddlggd",".gldddddlg.","dgldddddlgd",".gldddddlg.","dggldddlggd",".dgglllggd.","..dgggggd..","...d.d.d..."]), rollerEye: px(["rrr","rwr","rrr"]),
  mortar: px(["....ggggg...","...glkkkkg..","...glkkkkg..","....gllgg...","....gllggg..","...ggllggg..","..dggggggdd.",".dgrrgggggd.",".dgrrgggggd.","dddddddddddd","dkdkdkdkdkdk"]),
  chaser1: px(["......dd....","..ggggggdd..",".grrllllggd.","grwrlllllggo",".grrllllggdy","..ggggggdd..","......dd...."]), chaser2: px(["............","..ggggggddd.",".grrllllggd.","grwrlllllggy",".grrllllggdo","..ggggggddd.","............"]),
  coin1: px(["..yyy..",".yywyy.",".ywyyY.",".ywyyY.",".ywyyY.",".yyyYY.","..YYY.."]), coin2: px(["...y...","..ywY..","..ywY..","..ywY..","..ywY..","..yyY..","...Y..."]),
  heart: px([".rr.rr.","rwrrrrv","rrrrrrv",".rrrrv.","..rrv..","...v..."]), heart0: px([".dd.dd.","ddddddd","ddddddd",".ddddd.","..ddd..","...d..."]),
  muscle: px(["dd........dd","ldd......ldd","ldd......ldd","lddllllllldd","lddddddddldd","ldd......ldd","ldd......ldd","dd........dd"]),
  launcher: px(["....dggd......","....dkkd......",".gggggggggggll","dgllllllllllgk","dgggggggggggll","dd.dnnd..d....","d..dNNd..d...."]),
  missile: px(["r..gggg.","orglllgw","orgggggw","r..dddd."]),
};
const pxDraw = (x, s, cx, cy, k = 4, flip) => { x.save(); x.translate(Math.round(cx), Math.round(cy)); if (flip) x.scale(-1, 1); x.imageSmoothingEnabled = false; x.drawImage(s, -s.width * k / 2, -s.height * k / 2, s.width * k, s.height * k); x.restore(); };
// Level 1 scenery, painted at quarter size so it matches the chunky pixels of the art. Each strip repeats.
const MEADOW = (() => {
  const mk = (w, f) => { const c = document.createElement("canvas"); c.width = w; c.height = 160; f(c.getContext("2d"), w); return c; }, T = Math.PI * 2;
  const wave = (w, a, b, c, base) => i => Math.round(base + a * Math.sin(T * i / w * 2 + 1) + b * Math.sin(T * i / w * 5) + c * Math.sin(T * i / w * 11));
  const cloud = (x, a, b, s) => { x.fillStyle = "#fff"; [[0,4,34,6],[4,0,12,6],[12,-5,14,10],[23,-1,9,6]].forEach(r => x.fillRect(a + r[0] * s, b + r[1] * s, r[2] * s, r[3] * s)); x.fillStyle = "#bfe6f5"; x.fillRect(a + 2 * s, b + 8 * s, 30 * s, 2 * s); };
  const sky = mk(480, (x, w) => { ["#3fb4e6","#55c0ea","#6fcdee","#8bd9f0","#a6e4f2","#c0edf4"].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 24, w, 40); }); cloud(x, 30, 34, 1.5); cloud(x, 170, 58, 1); cloud(x, 270, 26, 2); cloud(x, 410, 64, 1); });
  const far = mk(480, (x, w) => { const f = wave(w, 12, 7, 2, 104); for (let i = 0; i < w; i++) { x.fillStyle = "#6fa9b8"; x.fillRect(i, f(i), 1, 160); x.fillStyle = "#83bcc6"; x.fillRect(i, f(i), 1, 3); }
    const r = (c, a, b, d, e) => { x.fillStyle = c; x.fillRect(a, b, d, e); }, tower = (a, b, d, e) => { r("#4c4f63", a - 1, b - 1, d + 2, e + 1); r("#9a9cae", a, b, d, e); r("#7d8096", a + d - 3, b, 3, e); r("#3b3d50", a + (d >> 1) - 1, b + 6, 2, 4); for (let k = 0; k <= d / 2 + 1; k++) r(k % 3 ? "#d8553a" : "#b13d2b", a - 1 + k, b - 2 - k * 1.6, d + 2 - 2 * k, 2); };
    r("#4c4f63", 99, 77, 62, 40); r("#8d90a3", 100, 78, 60, 40); for (let i = 100; i < 160; i += 6) r("#8d90a3", i, 75, 3, 4); tower(94, 66, 12, 50); tower(152, 68, 12, 50); tower(122, 48, 17, 70); r("#5a3420", 126, 100, 9, 16); r("#e23b2c", 131, 28, 8, 4); r("#4c4f63", 130, 28, 1, 9); });
  const near = mk(480, (x, w) => { const f = wave(w, 9, 6, 2, 126); for (let i = 0; i < w; i++) { x.fillStyle = "#3f8f5a"; x.fillRect(i, f(i), 1, 160); x.fillStyle = "#6cc067"; x.fillRect(i, f(i), 1, 3 + (i * 7 % 3)); } for (let i = 10; i < w; i += 37) { const b = f(i) + 6; x.fillStyle = "#5a3a22"; x.fillRect(i - 1, b - 6, 3, 8); for (let k = 0; k < 16; k++) { x.fillStyle = k % 5 < 2 ? "#2f7a4c" : "#24613f"; const z = Math.floor(k / 2) + 1; x.fillRect(i - z + 1, b - 22 + k, z * 2 - 1, 1); } } });
  return { sky, far, near };
})();
