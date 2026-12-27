// Everything that is a design choice lives here, so it is quick to change.
// Distances are in game units (the screen is 1280 x 720). Times are in seconds.
const CONFIG = {
  hearts: { normal: 4, muscle: 5, launcher: 5, dragon: 6 },
  speed: 300, jump: 800, gravity: 1950,
  hurtShield: 1.8,          // seconds of safety after a hit
  shotGap: 0.34,            // time between launcher shots
  levelTime: 150,           // seconds on the clock for each level; level 3's clock also covers Credlox
  coinPoints: 5, robotPoints: 15, bossPoints: 50, heartPoints: 20, secondPoints: 10, // score: a coin, a small robot, a boss, and each heart and second left when a level is won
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
// ground: [from, to]   plats: [x, y, width]   movers: [x, y, width, travel, period, travel down?]
// foes: [kind, x, y?]  vents: [x, offset]     walls: [x, hits]   tips: [x, button, word]
// spikes: [x, width]   crumble: [x, y, width] (falls soon after it is stood on, then comes back)
// presses: [x, offset] (slams down)   belts: [from, to, speed] (carries the player)   pipes: [x, middle of the way through, its height] (for the flight)
// Coins are placed by game.js: over gaps and platforms, and in rows along the way, clear of anything that hurts.
// song: the music of the level, from audio.js. Level 3 keeps its track through the Credlox fight.
// A level with a boss ends in an arena: the last 1280 units. dragon: where the dragon waits; the rest of that level is flown,
// and Credlox's room joins on where it ends, at len.
const LEVELS = [
  { name: "LEVEL 1", title: "THE CASTLE ROAD", theme: "meadow", song: "meadow", form: "normal", len: 10900,
    ground: [[0,1500],[1640,2500],[2640,3300],[3440,4350],[4830,6000],[6150,7100],[7680,8650],[8800,10900]],
    plats: [[700,494,170],[920,372,190],[1880,494,170],[2110,380,200],[2820,494,200],[5080,494,170],[5310,380,190],[8020,494,180],[8250,380,200]],
    movers: [[7130,560,170,350,4]], crumble: [[4390,560,140],[4640,540,140]], vents: [], walls: [], presses: [], belts: [], pipes: [],
    spikes: [[4000,90],[5270,130],[6720,100],[8330,130],[9150,100]], tips: [[170,"move","MOVE"],[480,"jump","JUMP"],[1010,"atk","HIT"]],
    foes: [["bug",1130],["bug",1390],["hopper",1880],["bug",2360],["drone",2230,290],["bug",2960],["bug",3200],["hopper",3560],
      ["roller",4280],["bug",5000],["drone",5560,330],["roller",5900],["hopper",6350],["bug",6560],["drone",6930,330],["hopper",7850],["roller",8560],["bug",8930],["drone",9340,350],["bug",9440]],
    hearts: [[2210,330],[5400,290],[6480,560],[9540,560]], check: [2720,4900,7760], boss: "stomper", bossName: "STOMPER",
    clear: ["CREDLOX ISN'T HERE!", "He has taken ALICE to the foundry. Go after him!"], prize: ["muscle", "MUSCLES!", "atk", "PUNCH THROUGH WALLS"] },
  { name: "LEVEL 2", title: "THE FOUNDRY", theme: "foundry", song: "foundry", form: "muscle", len: 10700,
    ground: [[0,1200],[1350,2150],[2700,4750],[4900,6300],[6850,8050],[8530,10700]],
    plats: [[1000,494,150],[1640,470,170],[3030,494,170],[5620,494,170],[7560,494,170],[8800,494,170]],
    movers: [[2200,560,170,260,3.6],[6340,560,170,250,3.4]], crumble: [[8090,560,140],[8340,540,140]], tips: [[560,"atk","PUNCH"]], spikes: [[7700,110]], pipes: [],
    vents: [[1500,0],[1760,1.4],[3050,0],[3270,1.4],[6000,.6],[9180,0]], walls: [[780,2],[1960,2],[3480,3],[5900,2],[7920,3]],
    presses: [[4150,0],[4450,1.2],[7060,.5],[8950,1.6]], belts: [[4960,5540,-90],[7180,7520,150]],
    foes: [["bug",1080],["drone",1640,350],["hopper",1880],["bug",2840],["drone",3000,370],["bug",3360],["hopper",3680],
      ["roller",4640],["mortar",5560],["bug",5320],["drone",6060,330],["hopper",6200],["mortar",7480],["bug",7860],["drone",7620,300],["roller",8740],["bug",9340]],
    hearts: [[1720,420],[4825,390],[7640,400],[6960,560],[9300,560]], check: [2740,4940,6900,8560], boss: "smelter", bossName: "SMELTER",
    clear: ["STILL NO CREDLOX!", "He is hiding behind the last gate. ALICE is close!"], prize: ["launcher", "GRENADE LAUNCHER!", "atk", "SHOOT"] },
  { name: "LEVEL 3", title: "CREDLOX'S GATE", theme: "hall", song: "credlox", form: "launcher", len: 13900, dragon: 5100,
    ground: [[0,1100],[1250,2900],[3400,13900]],
    plats: [[1500,494,170],[4020,494,170]], movers: [[2940,560,170,240,3.4]], crumble: [], vents: [[1700,0],[4640,.8]], walls: [[1000,3],[2150,4],[4460,4]], tips: [[300,"atk","SHOOT"]],
    spikes: [[4080,120]], presses: [[3620,0],[3880,1.3]], belts: [], pipes: [[9500,260,350],[10250,430,340],[11150,330,330],[11800,250,330],[12500,430,330]],
    foes: [["bug",620],["turret",850],["hopper",1450],["drone",1750,360],["turret",2020],["bug",2380],["roller",2720],["mortar",3760],["bug",4300],["drone",4560,350],["mortar",4820],
      ["drone",6200,300],["mine",6500,420],["mine",6680,240],["turret",6900],["drone",7150,420],["drone",7350,200],["mine",7600,330],["turret",7800],["mine",7950,180],["mine",8020,470],["drone",8350,300],["drone",8550,440],["turret",8750],["mine",8850,300],
      ["chaser",9900,420],["chaser",10650,200],["mine",10800,460],["turret",10950],["chaser",11450,450],["mine",11520,210],["chaser",12150,150],["mine",12200,440],["turret",12800],["chaser",12950,220],["chaser",13150,430]],
    hearts: [[2300,560],[4940,560],[7450,330],[10450,330],[12050,300]], check: [1300,3440,9150], prize: ["dragon", "A DRAGON!", "jump", "FIRE SHIELD"] },
];
