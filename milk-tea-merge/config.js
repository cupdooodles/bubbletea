// ===== EDIT EVERYTHING HERE =====
const CONFIG = {
  background: 'assets/background-nocup.jpg',
  music: 'assets/audio/background-music.mp3',
  musicVolume: 0.8,
  // diameter is in background-image pixels (image is about 1080 wide)
  // images: use square (1:1) pictures; they fill the whole circle
  showStageNumbers: false, // true shows the stage number on each circle
  stages: [ // [image, diameter, points when created, circle colour]
    ['stage-01', 65,  0,'#5a3a2e'], ['stage-02', 88,  1,'#f6b8c4'],
    ['stage-03', 119,  3,'#c9a5e0'], ['stage-04',149,  6,'#ffd27a'],
    ['stage-05',184, 10,'#ff9f80'], ['stage-06',222, 15,'#f47c7c'],
    ['stage-07',265, 21,'#d8e58a'], ['stage-08',315, 28,'#ffc4dd'],
    ['stage-09',373, 36,'#fff0a0'], ['stage-10',441, 45,'#b5e6b0'],
    ['stage-11',504, 55,'#a9d8f0'], ['stage-12',567, 66,'#fff8ec']
  ].map(([n,d,points,color]) => ({image:`assets/evolution/${n}.png`, d, points, color})),
  dropStages: 5,          // only stages 1..5 are handed to the player
  dropCooldown: 500,      // ms
  physics: { gravity: 1.3, restitution: 0.18, friction: 0.3, frictionStatic: 0.5 },
  overflowY: 453,         // danger line
  overflowTime: 2500,     // ms above the line before game over
  dropY: 251,
  // inside edge of the cup, traced on the background (left rim -> bottom -> right rim)
  cupScale: 1.15, // size of the cup compared with the original drawing
  cup: [[192,500],[278,1372],[345,1415],[540,1440],[725,1420],[800,1385],[866,500]]
};
