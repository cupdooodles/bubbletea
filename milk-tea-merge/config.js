// ===== EDIT EVERYTHING HERE =====
const CONFIG = {
  background: 'assets/background.jpg',
  music: 'assets/audio/background-music.mp3',
  musicVolume: 0.8,
  // diameter is in background-image pixels (image is about 1080 wide)
  // images: use square (1:1) pictures; they fill the whole circle
  showStageNumbers: false, // true shows the stage number on each circle
  stages: [ // [image, diameter, points when created, circle colour]
    ['stage-01', 62,  0,'#5a3a2e'], ['stage-02', 84,  1,'#f6b8c4'],
    ['stage-03', 113,  3,'#c9a5e0'], ['stage-04',142,  6,'#ffd27a'],
    ['stage-05',175, 10,'#ff9f80'], ['stage-06',211, 15,'#f47c7c'],
    ['stage-07',252, 21,'#d8e58a'], ['stage-08',300, 28,'#ffc4dd'],
    ['stage-09',355, 36,'#fff0a0'], ['stage-10',420, 45,'#b5e6b0'],
    ['stage-11',480, 55,'#a9d8f0'], ['stage-12',540, 66,'#fff8ec']
  ].map(([n,d,points,color]) => ({image:`assets/evolution/${n}.png`, d, points, color})),
  dropStages: 5,          // only stages 1..5 are handed to the player
  dropCooldown: 500,      // ms
  physics: { gravity: 1.3, restitution: 0.18, friction: 0.3, frictionStatic: 0.5 },
  overflowY: 545,         // danger line
  overflowTime: 2500,     // ms above the line before game over
  dropY: 370,
  // inside edge of the cup, traced on the background (left rim -> bottom -> right rim)
  cup: [[192,500],[278,1372],[345,1415],[540,1440],[725,1420],[800,1385],[866,500]]
};
