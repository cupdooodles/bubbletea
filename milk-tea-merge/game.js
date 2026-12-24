const {Engine,Bodies,Body,Composite,Events}=Matter, S=CONFIG.stages, P=CONFIG.physics;
const cv=document.getElementById('c'), x=cv.getContext('2d'), wrap=document.getElementById('wrap'), over=document.getElementById('over');
const load=src=>{const i=new Image();i.src=src;return i};
const bg=load('assets/background-clean.jpg'),
  sparkles=[[918,180,1035,425],[0,755,140,1112],[905,1015,1038,1290],[95,292,170,378],[878,582,975,692],[125,1172,215,1272]].map((b,i)=>({b,i,img:load(`assets/sparkles/${i+1}.png`)})), imgs=S.map(s=>load(s.image));
let W=1080,H=1730;
function resize(){const k=Math.min(innerWidth/W,innerHeight/H);wrap.style.width=W*k+'px';wrap.style.height=H*k+'px';
  const pg=document.getElementById('page').style;pg.width=W*k+'px';pg.height=H*k+'px';pg.margin='auto'; // same frame as the game
  const r=Math.min(devicePixelRatio||1,2);cv.width=W*k*r;cv.height=H*k*r;x.setTransform(cv.width/W,0,0,cv.height/H,0,0)}
bg.onload=()=>{W=bg.naturalWidth;H=bg.naturalHeight;resize()};addEventListener('resize',resize);resize();

const music=new Audio(CONFIG.music);music.loop=true;music.volume=CONFIG.musicVolume;
let muted=false;try{muted=sessionStorage.muted==='1'}catch(e){}
music.muted=muted;
const startMusic=()=>{if(music.paused)music.play().catch(()=>{})};

let engine,balls,merges,pops,score,cur,next,aim=540,cool=0,ended;
const rand=()=>Math.floor(Math.random()*CONFIG.dropStages);
// cup walls: the traced shape, extended upward so nothing spills out
const C=CONFIG.cup, path=[[C[0][0]-55,-600],...C,[C.at(-1)[0]+46,-600]];
function walls(){return path.slice(1).map((b,i)=>{const a=path[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),T=100;
  // push each thick wall outward so its inner face sits on the line
  const nx=-dy/L,ny=dx/L;
  return Bodies.rectangle((a[0]+b[0])/2+nx*T/2,(a[1]+b[1])/2+ny*T/2,L+8,T,{isStatic:true,angle:Math.atan2(dy,dx),friction:P.friction})})}
// x limits of the cup at height y
const side=(a,b,y)=>a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
const clampX=(v,y,r)=>Math.max(side(path[0],path[1],y)+r+2,Math.min(side(path.at(-2),path.at(-1),y)-r-2,v));

function add(i,px,py){const b=Bodies.circle(px,py,S[i].d/2,{restitution:P.restitution,friction:P.friction,frictionStatic:P.frictionStatic},40);
  b.stage=i;b.age=0;b.high=0;balls.add(b);Composite.add(engine.world,b);return b}
function reset(){engine=Engine.create({positionIterations:10,velocityIterations:8});engine.gravity.y=P.gravity;
  Composite.add(engine.world,walls());balls=new Set();merges=[];pops=[];score=0;cur=rand();next=rand();cool=0;ended=false;
  const hit=e=>{for(const {bodyA:a,bodyB:b} of e.pairs)
    if(a.stage!==undefined&&a.stage===b.stage&&a.stage<S.length-1&&!a.used&&!b.used){a.used=b.used=true;merges.push([a,b])}};
  Events.on(engine,'collisionStart',hit);Events.on(engine,'collisionActive',hit)}
function merge(){for(const [a,b] of merges.splice(0)){
  for(const o of [a,b]){balls.delete(o);Composite.remove(engine.world,o)}
  const i=a.stage+1,r=S[i].d/2,py=Math.min((a.position.y+b.position.y)/2,C[3][1]-r),
    n=add(i,clampX((a.position.x+b.position.x)/2,py,r),py);
  Body.setVelocity(n,{x:(a.velocity.x+b.velocity.x)/2,y:(a.velocity.y+b.velocity.y)/2});
  n.pop=1;score+=S[i].points;pops.push({x:n.position.x,y:py,r,t:1,p:S[i].points})}}
function drop(){if(ended||cool>0)return;add(cur,clampX(aim,CONFIG.dropY,S[cur].d/2),CONFIG.dropY);cur=next;next=rand();cool=CONFIG.dropCooldown}

const pageOpen=()=>location.hash==='#namamasko';
function step(dt){if(ended||pageOpen())return;Engine.update(engine,dt);merge();cool-=dt;
  for(const b of balls){b.age+=dt;const v=b.velocity,s=Math.hypot(v.x,v.y);
    if(s>14)Body.setVelocity(b,{x:v.x*14/s,y:v.y*14/s});
    const above=b.age>1200&&b.position.y-b.circleRadius<CONFIG.overflowY;
    b.high=above?b.high+dt:0;
    if(b.high>CONFIG.overflowTime){ended=true;}}}

function circle(i,px,py,d,a=0){const m=imgs[i],r=d/2;x.save();x.translate(px,py);x.rotate(a);
  x.save();x.beginPath();x.arc(0,0,r-2,0,7);x.fillStyle=S[i].color;x.fill();x.clip();
  if(m.complete&&m.naturalWidth){const k=d/Math.min(m.naturalWidth,m.naturalHeight),w=m.naturalWidth*k,h=m.naturalHeight*k;x.drawImage(m,-w/2,-h/2,w,h)} // cover the circle
  x.restore();brush(oval(0,0,r-2,r-2),Math.min(1.3,.6+d/600)); // dry-ink outline on top
  if(CONFIG.showStageNumbers)text(i+1,0,r*.6,Math.max(22,d*.17));
  x.restore()}
function text(t,px,py,size,font='LumiBrush'){x.font=`${size}px ${font},cursive`;x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=size/6;x.strokeStyle='#2b1d18';x.lineJoin='round';x.strokeText(t,px,py);x.fillStyle='#fff';x.fillText(t,px,py)}
// ---- doodle extras ----
const INK='#231a12', CUP='#edd8ab', SHADE='#ddc07c';
const flakes=Array.from({length:34},(_,i)=>({x:(i*397)%1080,y:(i*233)%1340,r:3+i%4,v:28+(i*7)%30,ph:i}));
function sky(t){
  for(const {b:[a,c,d,e],i,img} of sparkles){if(!img.complete||!img.naturalWidth)continue;
    const w=d-a,h=e-c,k=Math.sin(t/520+i*1.9);x.save();x.translate(a+w/2,c+h/2);x.scale(1+k*.08,1+k*.08);x.globalAlpha=.78+k*.22;x.drawImage(img,-w/2,-h/2,w,h);x.restore()}
  x.save();x.beginPath();x.rect(0,0,W,1330); // snow stays off the cup
  [[132,482],[350,440],[560,430],[800,445],[938,492],[928,525],[868,540],[806,1395],[545,1450],[275,1385],[190,530],[140,515]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));
  x.closePath();x.clip('evenodd');x.fillStyle='#ffffffcc';
  for(const f of flakes){const y=(f.y+t/1000*f.v)%1340,px=f.x+Math.sin(t/900+f.ph)*14;x.beginPath();x.ellipse(px,y,f.r,f.r*1.15,f.ph,0,7);x.fill()}
  x.restore()}
// dry-ink stroke lifted from the cup's own outline (assets/brush.png)
const ink=load('assets/brush.png');
function brush(pts,k=1){if(!ink.complete||!ink.naturalWidth)return;let at=40;
  for(let i=1;i<pts.length;i++){const [ax,ay]=pts[i-1],[bx,by]=pts[i],len=Math.hypot(bx-ax,by-ay);
    if(at+len+3>ink.naturalHeight)at=40;
    x.save();x.translate(ax,ay);x.rotate(Math.atan2(by-ay,bx-ax)-Math.PI/2);
    x.drawImage(ink,0,at,22,len+2,-11*k,-1,22*k,len+2);x.restore();at+=len}}
const oval=(cx,cy,rx,ry,a=0,b=Math.PI*2)=>Array.from({length:25},(_,i)=>{const n=a+(b-a)*i/24;return[cx+Math.cos(n)*rx,cy+Math.sin(n)*ry]});
// outline of the cup: anything clipped with this sits behind it
const CUPSHAPE=[[132,492],[152,474],[250,456],[400,438],[560,432],[700,438],[820,453],[900,472],[936,490],[928,525],[868,540],[806,1395],[545,1450],[275,1385],[190,530],[140,515]];
function behindCup(maxY){x.beginPath();x.rect(0,-50,W,maxY+50);CUPSHAPE.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.clip('evenodd')}
let strawW=80;
function straw(cx,w){const l=cx-w/2,r=cx+w/2,top=34,ry=11,bottom=640;
  x.save(); // only draw above the rim, so nothing peeks out beside the cup
  x.beginPath();[[0,-50],[0,492],...CUPSHAPE.slice(0,9),[1080,490],[1080,-50]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.clip();
  x.fillStyle=CUP;x.fillRect(l,top,w,bottom-top);
  // dry, broken shading streaks like the ones on the cup
  x.strokeStyle=SHADE;x.lineCap='round';
  for(const [dx,lw,dash] of [[8,11,[]],[17,3,[70,9,30,6]],[25,2,[18,14,60,22]],[w-10,8,[]],[w-19,2,[44,12]]]){
    x.lineWidth=lw;x.setLineDash(dash);x.beginPath();x.moveTo(l+dx,top+12);x.lineTo(l+dx+3,bottom);x.stroke()}
  x.setLineDash([]);
  for(const px of [l,r])brush(Array.from({length:9},(_,i)=>[px,top+(bottom-top)*i/8]));
  x.fillStyle=SHADE;x.beginPath();x.ellipse(cx,top,w/2,ry,0,0,7);x.fill();brush(oval(cx,top,w/2,ry),.85);
  x.restore()}
function note(px,py){x.save();x.translate(px,py);x.fillStyle=CUP;
  x.beginPath();x.moveTo(-13,-34);x.lineTo(36,-45);x.lineTo(37,-30);x.lineTo(-12,-19);x.closePath();x.fill();
  brush([[-13,-34],[36,-45],[37,-30],[-12,-19],[-13,-34]],.8);
  brush([[-11,23],[-13,-32]],.9);brush([[37,13],[36,-42]],.9);
  for(const [a,b] of [[-26,25],[22,15]]){x.beginPath();x.ellipse(a,b,17,13,0,0,7);x.fill();brush(oval(a,b,17,13),.8)}
  if(muted)brush([[-44,-44],[44,40]],1.1);
  x.restore()}
const lumi=load('assets/lumi.png'), BTN={x:540,y:1240,w:520,h:170};
new FontFace('LumiBrush','url(assets/fonts/brush.ttf)').load().then(f=>document.fonts.add(f)).catch(()=>{});
new FontFace('RetroFont','url(assets/fonts/retro.ttf)').load().then(f=>document.fonts.add(f)).catch(()=>{});
function gameOver(){x.fillStyle='#2a1d28b3';x.fillRect(0,0,W,H);
  text('Game Over',540,370,190);text('Score: '+score,540,540,100);
  if(lumi.complete&&lumi.naturalWidth){const h=670,w=h*lumi.naturalWidth/lumi.naturalHeight;x.drawImage(lumi,540-w/2,610,w,h)}
  const {x:cx,y:cy,w,h}=BTN,r=h/2,pts=[];
  for(const [ox,from] of [[cx+w/2-r,-Math.PI/2],[cx-w/2+r,Math.PI/2]]){
    for(let i=0;i<=16;i++){const a=from+Math.PI*i/16;pts.push([ox+Math.cos(a)*r,cy+Math.sin(a)*r])}
    const y=cy+(from<0?r:-r),to=from<0?cx-w/2+r:cx+w/2-r;
    for(let i=1;i<8;i++)pts.push([ox+(to-ox)*i/8,y])}
  pts.push(pts[0]);
  x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.strokeStyle='#fff6e0';x.lineWidth=36;x.lineJoin='round';x.stroke();x.fillStyle='#e59a68';x.fill();
  brush(pts,1.5);text('PLAY AGAIN',cx,cy+6,44,'RetroFont')}
function draw(){x.clearRect(0,0,W,H);if(bg.complete&&bg.naturalWidth)x.drawImage(bg,0,0,W,H);
  const now=performance.now();sky(now);
  x.setLineDash([14,16]);x.lineWidth=4;
  const ax=clampX(aim,CONFIG.dropY,S[cur].d/2);
  if(!ended&&cool<=0){x.beginPath();x.moveTo(ax,CONFIG.dropY);x.lineTo(ax,1300);x.strokeStyle='#ffffffaa';x.stroke()}
  x.setLineDash([]);
  for(const b of balls){b.pop=Math.max(0,(b.pop||0)-.07);circle(b.stage,b.position.x,b.position.y,S[b.stage].d*(1+Math.sin(b.pop*Math.PI)*.1),b.angle)}
  const d=S[cur].d,t=1-Math.max(0,Math.min(1,cool/CONFIG.dropCooldown));
  strawW+=(d+22-strawW)*.2;straw(ax,strawW);
  if(!ended)circle(cur,ax,70+(CONFIG.dropY-70)*t*t,d); // next ball slides down the straw
  // repaint the orange lid on top, so balls pass behind it
  if(bg.complete&&bg.naturalWidth){x.save();x.beginPath();
    [...CUPSHAPE.slice(0,9),[932,515],[868,538],[862,508],[820,486],[700,469],[560,461],[440,465],[300,478],[192,503],[186,527],[140,514]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));
    x.clip();x.drawImage(bg,0,0,W,H);x.restore()}
  pops=pops.filter(p=>(p.t-=.03)>0);
  for(const p of pops){x.globalAlpha=p.t;x.strokeStyle='#fff';x.lineWidth=6;
    for(let k=0;k<8;k++){const a=k*Math.PI/4,q=p.r+10+(1-p.t)*30;x.beginPath();x.moveTo(p.x+Math.cos(a)*q,p.y+Math.sin(a)*q);x.lineTo(p.x+Math.cos(a)*(q+18),p.y+Math.sin(a)*(q+18));x.stroke()}
    text('+'+p.p,p.x,p.y-p.r-(1-p.t)*60,48);x.globalAlpha=1}
  text('Score',150,70,40);text(score,150,135,70);text('Next',850,65,40);circle(next,850,150,Math.min(S[next].d,110));
  note(985,1645);if(ended)gameOver();x.font='100px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#000';x.fillText('🫣',95,1650)}

const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
let pressing=false;
const onMute=p=>Math.hypot(p.x-990,p.y-1650)<80;
function toggle(){muted=!muted;music.muted=muted;try{sessionStorage.muted=muted?'1':'0'}catch(e){}}
cv.addEventListener('pointerdown',e=>{const p=pos(e);if(Math.hypot(p.x-95,p.y-1645)<80){startMusic();location.hash='namamasko';return}if(ended&&Math.abs(p.x-BTN.x)<BTN.w/2&&Math.abs(p.y-BTN.y)<BTN.h/2){reset();startMusic();return}if(onMute(p)){toggle();startMusic();return}pressing=true;aim=p.x;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{aim=pos(e).x});
cv.addEventListener('pointerup',e=>{startMusic();if(pressing){aim=pos(e).x;drop()}pressing=false});
cv.addEventListener('pointercancel',()=>pressing=false);
addEventListener('keydown',e=>{if(pageOpen())return;if(e.code==='Space'){e.preventDefault();startMusic();if(!e.repeat)drop()}
  const d=e.code==='ArrowLeft'?-25:e.code==='ArrowRight'?25:0;if(d)aim=clampX(aim+d,CONFIG.dropY,S[cur].d/2)});
addEventListener('keydown',e=>{if(e.code==='Enter'&&ended)reset()});
reset();
let last=performance.now(),acc=0;
(function loop(t=last){acc+=Math.min(t-last,50);last=t;while(acc>=8){step(8);acc-=8}draw();requestAnimationFrame(loop)})();

// "namamasko po" page (the phone's back button also closes it)
const page=document.getElementById('page');
const showPage=()=>{page.style.display=pageOpen()?'block':'none'};
addEventListener('hashchange',showPage);showPage();
document.getElementById('back').onclick=()=>{location.hash=''};
