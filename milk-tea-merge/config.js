// ===== EDIT EVERYTHING HERE =====
const CONFIG = {
  background: 'assets/background-nocup.jpg',
  music: 'assets/audio/background-music.mp3',
  musicVolume: 0.8,
  // diameter is in background-image pixels (image is about 1080 wide)
  // images: use square (1:1) pictures; they fill the whole circle
  showStageNumbers: false, // true shows the stage number on each circle
  stages: [ // [image, diameter, points when created, circle colour]
    ['stage-01', 70,  0,'#5a3a2e'], ['stage-02',105,  1,'#f6b8c4'],
    ['stage-03',145,  3,'#c9a5e0'], ['stage-04',195,  6,'#ffd27a'],
    ['stage-05',255, 10,'#ff9f80'], ['stage-06',330, 15,'#f47c7c'],
    ['stage-07',430, 21,'#d8e58a'], ['stage-08',567, 28,'#fff8ec']
  ].map(([n,d,points,color]) => ({image:`assets/evolution/${n}.png`, d, points, color})),
  dropStages: 4,          // only stages 1..4 are handed to the player
  dropCooldown: 500,      // ms
  physics: { gravity: 1.3, restitution: 0.18, friction: 0.3, frictionStatic: 0.5 },
  overflowY: 453,         // danger line
  overflowTime: 2500,     // ms above the line before game over
  dropY: 251,
  // inside edge of the cup, traced on the background (left rim -> bottom -> right rim)
  cupScale: 1.15, // size of the cup compared with the original drawing
  cup: [[192,500],[278,1372],[345,1415],[540,1440],[725,1420],[800,1385],[866,500]]
};
