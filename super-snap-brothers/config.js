// Everything that is a design choice lives here, so it is quick to change.
// Distances are in game units (the screen is 1280 x 720). Times are in seconds.
const CONFIG = {
  hearts: { normal: 4, muscle: 5, launcher: 5, dragon: 6 },
  speed: 300, jump: 800, gravity: 1950,
  hurtShield: 1.8,          // seconds of safety after a hit
  shotGap: 0.34,            // time between launcher shots
  levelTime: 120,           // seconds on the clock for each level; level 3's clock also covers Credlox
  coinPoints: 5, robotPoints: 15, bossPoints: 50, secondPoints: 10, // score: a coin, a small robot, a boss, and each second left when a level is won
  hurryAt: 20, hurryTempo: 1.15,   // below this many seconds the music plays this much faster
  idleReset: 45,            // seconds without input before the game goes back to the title, for the next visitor
  stomper: { hp: 10, rest: 1.3 }, smelter: { hp: 11, stuck: 1.9 },
  boss: { hp: 250, body: 4, head: 7, vent: 2.2, warn: 1.1, flameTime: 1.8, flameRefill: 0.45 },
};

const HEROES = { t: "TEDDY", r: "ROBBY" };
const STORY = {
  title: "CREDLOX HAS TAKEN ALICE!", intro: ["Fight through three levels,", "defeat Credlox and set her free."],
  ending: "THANK YOU, TEDDY AND ROBBY, FOR DEFEATING CREDLOX AND SETTING ME FREE! NOW I CAN COMPLETE MY QUEST.",
};

const G = 624; // ground height
// ground: [from, to]   plats: [x, y, width]   movers: [x, y, width, travel, period]
// foes: [kind, x, y?]  vents: [x, offset]     walls: [x, hits]   tips: [x, button, word]
// song: the music of the level, from audio.js. Level 3 keeps its track through the Credlox fight.
// A level with a boss ends in an arena: the last 1280 units. dragon: where the dragon waits; the rest of that level is flown,
// and Credlox's room joins on where it ends, at len.
const LEVELS = [
  { name: "LEVEL 1", title: "THE CASTLE ROAD", theme: "meadow", song: "meadow", form: "normal", len: 5000,
    ground: [[0,1500],[1640,2500],[2640,3300],[3440,5000]],
    plats: [[700,494,170],[920,372,190],[1880,494,170],[2110,380,200],[2820,494,200]],
    movers: [], vents: [], walls: [], tips: [[170,"move","MOVE"],[480,"jump","JUMP"],[1010,"atk","HIT"]],
    foes: [["bug",1130],["bug",1390],["hopper",1880],["bug",2360],["drone",2230,290],["bug",2960],["bug",3200],["hopper",3560]],
    hearts: [[2210,330],[3640,560]], check: [2720], boss: "stomper", bossName: "STOMPER",
    clear: ["CREDLOX ISN'T HERE!", "He has taken ALICE to the foundry. Go after him!"], prize: ["muscle", "MUSCLES!", "atk", "PUNCH THROUGH WALLS"] },
  { name: "LEVEL 2", title: "THE FOUNDRY", theme: "foundry", song: "foundry", form: "muscle", len: 5200,
    ground: [[0,1200],[1350,2150],[2700,5200]],
    plats: [[1000,494,150],[1640,470,170],[3030,494,170]],
    movers: [[2200,560,170,260,3.6]], tips: [[560,"atk","PUNCH"]],
    vents: [[1500,0],[1760,1.4],[3050,0],[3270,1.4]], walls: [[780,2],[1960,2],[3480,3]],
    foes: [["bug",1080],["drone",1640,350],["hopper",1880],["bug",2840],["drone",3000,370],["bug",3360],["hopper",3680]],
    hearts: [[1720,420],[3800,560]], check: [2740], boss: "smelter", bossName: "SMELTER",
    clear: ["STILL NO CREDLOX!", "He is hiding behind the last gate. ALICE is close!"], prize: ["launcher", "GRENADE LAUNCHER!", "atk", "SHOOT"] },
  { name: "LEVEL 3", title: "CREDLOX'S GATE", theme: "hall", song: "credlox", form: "launcher", len: 7000, dragon: 2600,
    ground: [[0,1100],[1250,7000]],
    plats: [[1500,494,170]], movers: [], vents: [[1700,0]], walls: [[1000,3],[2150,4]], tips: [[300,"atk","SHOOT"]],
    foes: [["bug",620],["turret",850],["hopper",1450],["drone",1750,360],["turret",2020],["bug",2380],
      ["drone",3700,300],["mine",4000,420],["mine",4180,240],["turret",4400],["drone",4650,420],["drone",4850,200],["mine",5100,330],["turret",5300],["mine",5450,180],["mine",5520,470],["drone",5850,300],["drone",6050,440],["turret",6250],["mine",6350,300]],
    hearts: [[2300,560],[4950,330]], check: [1300], prize: ["dragon", "A DRAGON!", "jump", "FIRE SHIELD"] },
];
