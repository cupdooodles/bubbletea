const {Engine,Bodies,Body,Composite,Events}=Matter, S=CONFIG.stages, P=CONFIG.physics;
const cv=document.getElementById('c'), x=cv.getContext('2d'), wrap=document.getElementById('wrap'), over=document.getElementById('over');
const load=src=>{const i=new Image();i.src=src;return i};
// the cup is its own layer, enlarged around the middle of its base
const K=CONFIG.cupScale, DY=42, T=([a,b])=>[534+(a-534)*K,1440+DY+(b-1440)*K];
const cupImg=load('assets/cup.webp');
const drawCup=()=>{if(cupImg.complete&&cupImg.naturalWidth)x.drawImage(cupImg,534*(1-K),1440*(1-K)+DY,W*K,H*K)};
const bg=load(CONFIG.background), imgs=S.map(s=>load(s.image));
let W=1080,H=1730;
function resize(){const k=Math.min(innerWidth/W,innerHeight/H);wrap.style.width=W*k+'px';wrap.style.height=H*k+'px';
  const pg=document.getElementById('page').style;pg.width=W*k+'px';pg.height=H*k+'px';pg.margin='auto'; // same frame as the game
  const r=Math.min(devicePixelRatio||1,1.35);cv.width=W*k*r;cv.height=H*k*r;x.setTransform(cv.width/W,0,0,cv.height/H,0,0)}
bg.onload=()=>{W=bg.naturalWidth;H=bg.naturalHeight;resize()};addEventListener('resize',resize);resize();

const music=new Audio(CONFIG.music);music.loop=true;music.volume=CONFIG.musicVolume;
let muted=false;try{muted=sessionStorage.muted==='1'}catch(e){}
music.muted=muted;
const startMusic=()=>{if(music.paused)music.play().catch(()=>{})};

let engine,balls,merges,pops,score,cur,next,aim=540,cool=0,ended;
const rand=()=>Math.floor(Math.random()*CONFIG.dropStages);
// cup walls: the traced shape, extended upward so nothing spills out
const C=CONFIG.cup.map(T), path=[[C[0][0]-55,-600],...C,[C.at(-1)[0]+46,-600]];
function walls(){return path.slice(1).map((b,i)=>{const a=path[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),T=100;
  // push each thick wall outward so its inner face sits on the line
  const nx=-dy/L,ny=dx/L;
  return Bodies.rectangle((a[0]+b[0])/2+nx*T/2,(a[1]+b[1])/2+ny*T/2,L+8,T,{isStatic:true,angle:Math.atan2(dy,dx),friction:P.friction})})}
// x limits of the cup at height y
const side=(a,b,y)=>a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
const clampX=(v,y,r)=>Math.max(side(path[0],path[1],y)+r+2,Math.min(side(path.at(-2),path.at(-1),y)-r-2,v));

function add(i,px,py){const b=Bodies.circle(px,py,S[i].d/2,{restitution:P.restitution,friction:P.friction,frictionStatic:P.frictionStatic},26);
  b.stage=i;b.age=0;b.high=0;balls.add(b);Composite.add(engine.world,b);return b}
function reset(){engine=Engine.create({positionIterations:8,velocityIterations:6});engine.gravity.y=P.gravity;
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
    if(s>24)Body.setVelocity(b,{x:v.x*24/s,y:v.y*24/s});
    const above=b.age>1200&&b.position.y-b.circleRadius<CONFIG.overflowY;
    b.high=above?b.high+dt:0;
    if(b.high>CONFIG.overflowTime){ended=true;}}}

const ready=m=>m.complete&&m.naturalWidth, sprites={};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
function ballArt(i,d){const res=cv.width/W,key=i+':'+d+':'+cv.width;if(sprites[key])return sprites[key];
  const m=imgs[i],r=d/2,size=d+24,c=canvas(size*res,size*res),g=c.getContext('2d');
  g.scale(c.width/size,c.height/size);g.translate(size/2,size/2);
  g.save();g.beginPath();g.arc(0,0,r-2,0,7);g.fillStyle=S[i].color;g.fill();g.clip();
  if(ready(m)){const k=d/Math.min(m.naturalWidth,m.naturalHeight),w=m.naturalWidth*k,h=m.naturalHeight*k;g.drawImage(m,-w/2,-h/2,w,h)}
  g.restore();brush(oval(0,0,r-2,r-2),Math.min(1.3,.6+d/600),g);
  const art={c,size};if(ready(m)&&ready(ink))sprites[key]=art;return art}
function circle(i,px,py,d,a=0){const base=S[i].d,{c,size}=ballArt(i,base),k=d/base;x.save();x.translate(px,py);x.rotate(a);
  x.drawImage(c,-size*k/2,-size*k/2,size*k,size*k);
  if(CONFIG.showStageNumbers)text(i+1,0,d*.3,Math.max(22,d*.17));
  x.restore()}
// background + cup never move, so they are combined once (and the lid cut out once)
let still;
function layers(){if(still&&still.w===cv.width)return still;if(!ready(bg)||!ready(cupImg))return null;
  const res=cv.width/W,base=canvas(cv.width,cv.height),g=base.getContext('2d');g.scale(res,cv.height/H);
  g.drawImage(bg,0,0,W,H);g.drawImage(cupImg,534*(1-K),1440*(1-K)+DY,W*K,H*K);
  const P=[...CUPSHAPE.slice(0,9),...[[932,515],[868,538],[862,508],[820,486],[700,469],[560,461],[440,465],[300,478],[192,503],[186,527],[140,514]].map(T)];
  const y0=Math.min(...P.map(p=>p[1]))-4,h=Math.max(...P.map(p=>p[1]))+4-y0,lid=canvas(cv.width,h*res),l=lid.getContext('2d');
  l.scale(res,res);l.translate(0,-y0);l.beginPath();P.forEach((p,i)=>i?l.lineTo(...p):l.moveTo(...p));l.clip();l.drawImage(base,0,0,W,H);
  return still={w:cv.width,base,lid,y0,h:lid.height/res}}
const cache=new Map();
function stamp(key,px,py,w,h,paint){const res=cv.width/W;key+='@'+cv.width;let c=cache.get(key);
  if(!c){c=document.createElement('canvas');c.width=Math.ceil(w*res);c.height=Math.ceil(h*res);
    const g=c.getContext('2d');g.scale(c.width/w,c.height/h);g.translate(w/2,h/2);paint(g);
    if(cache.size>150)cache.clear();if(ink.complete&&ink.naturalWidth)cache.set(key,c)}
  x.drawImage(c,px-w/2,py-h/2,w,h)}
function text(t,px,py,size,maxW=920){const w=Math.min(maxW,String(t).length*size*.8)+size;
  stamp('t'+t+size,px,py,w,size*1.8,g=>{g.font=`${size}px Chalkduster,ChalkFallback,cursive`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    g.lineWidth=size/6;g.strokeStyle='#2b1d18';g.strokeText(t,0,0,maxW);g.fillStyle='#fff';g.fillText(t,0,0,maxW)})}
// ---- doodle extras ----
const INK='#231a12', CUP='#edd8ab', SHADE='#ddc07c';
const flakes=Array.from({length:22},(_,i)=>({x:(i*397)%1080,y:(i*233)%1340,r:3+i%4,v:28+(i*7)%30,ph:i}));
// snowflakes painted once with the same dry-ink stroke, in white
const art={};
function flakeArt(n){if(art[n])return art[n];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  if(!ink.complete||!ink.naturalWidth)return c;
  const dab=(a,len,w)=>{g.save();g.translate(32,32);g.rotate(a);g.drawImage(ink,0,60+n*90+a*20,22,len,-w/2,-len/2,w,len);g.restore()};
  if(n<2)for(let i=0;i<9;i++)dab(i*Math.PI/9,30+n*6,20); // rough round dab
  else for(let i=0;i<(n===2?3:4);i++)dab(i*Math.PI/(n===2?3:4),56,19); // little doodled star
  g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,64,64);
  return art[n]=c}
function sky(t){
  x.save();x.beginPath();x.rect(0,0,W,1330); // snow stays off the cup
  [[132,482],[350,440],[560,430],[800,445],[938,492],[928,525],[868,540],[806,1395],[545,1450],[275,1385],[190,530],[140,515]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));
  x.closePath();x.clip('evenodd');x.fillStyle='#ffffffcc';
  for(const f of flakes){const y=(f.y+t/1000*f.v)%1340,px=f.x+Math.sin(t/900+f.ph)*14,sp=flakeArt(f.ph%2),z=f.r*7;
    x.drawImage(sp,px-z/2,y-z/2,z,z)}
  x.restore()}
// dry-ink stroke lifted from the cup's own outline (assets/brush.png)
const ink=load('assets/brush.png');
function brush(pts,k=1,g=x){if(!ink.complete||!ink.naturalWidth)return;let at=40;
  for(let i=1;i<pts.length;i++){const [ax,ay]=pts[i-1],[bx,by]=pts[i],len=Math.hypot(bx-ax,by-ay);
    if(at+len+3>ink.naturalHeight)at=40;
    g.save();g.translate(ax,ay);g.rotate(Math.atan2(by-ay,bx-ax)-Math.PI/2);
    g.drawImage(ink,0,at,22,len+2,-11*k,-1,22*k,len+2);g.restore();at+=len}}
const oval=(cx,cy,rx,ry,a=0,b=Math.PI*2)=>Array.from({length:25},(_,i)=>{const n=a+(b-a)*i/24;return[cx+Math.cos(n)*rx,cy+Math.sin(n)*ry]});
// outline of the cup: anything clipped with this sits behind it
const CUPSHAPE=[[132,492],[152,474],[250,456],[400,438],[560,432],[700,438],[820,453],[900,472],[936,490],[928,525],[868,540],[806,1395],[545,1450],[275,1385],[190,530],[140,515]].map(T);
function behindCup(maxY){x.beginPath();x.rect(0,-50,W,maxY+50);CUPSHAPE.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.clip('evenodd')}
let strawW=80;
function straw(cx,w){w=Math.round(w/4)*4;const top=34,ry=11,bottom=640,H2=700,l=-w/2,r=w/2;
  x.save(); // only draw above the rim, so nothing peeks out beside the cup
  x.beginPath();[[0,-50],[0,CUPSHAPE[0][1]],...CUPSHAPE.slice(0,9),[1080,CUPSHAPE[8][1]],[1080,-50]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.clip();
  stamp('straw'+w,cx,H2/2,w+40,H2,g=>{g.translate(0,-H2/2);const cx=0;
  g.fillStyle='#e19b6c';g.fillRect(l,top,w,bottom-top);
  // dry, broken shading streaks like the ones on the cup
  g.strokeStyle='#c1855c';g.lineCap='round';
  for(const [dx,lw,dash] of [[8,11,[]],[17,3,[70,9,30,6]],[25,2,[18,14,60,22]],[w-10,8,[]],[w-19,2,[44,12]]]){
    g.lineWidth=lw;g.setLineDash(dash);g.beginPath();g.moveTo(l+dx,top+12);g.lineTo(l+dx+3,bottom);g.stroke()}
  g.setLineDash([]);
  for(const px of [l,r])brush(Array.from({length:9},(_,i)=>[px,top+(bottom-top)*i/8]),1,g);
  g.fillStyle='#c1855c';g.beginPath();g.ellipse(cx,top,w/2,ry,0,0,7);g.fill();brush(oval(cx,top,w/2,ry),.85,g);
  });
  x.restore()}
function note(g){g.fillStyle=CUP;
  g.beginPath();g.moveTo(-13,-34);g.lineTo(36,-45);g.lineTo(37,-30);g.lineTo(-12,-19);g.closePath();g.fill();
  brush([[-13,-34],[36,-45],[37,-30],[-12,-19],[-13,-34]],.8,g);
  brush([[-11,23],[-13,-32]],.9,g);brush([[37,13],[36,-42]],.9,g);
  for(const [a,b] of [[-26,25],[22,15]]){g.beginPath();g.ellipse(a,b,17,13,0,0,7);g.fill();brush(oval(a,b,17,13),.8,g)}
  if(muted)brush([[-44,-44],[44,40]],1.1,g);}
const lumi=load('assets/lumi.png'), BTN={x:540,y:1240,w:520,h:170};
new FontFace('ChalkFallback','url(assets/fonts/chalk.ttf)').load().then(f=>{document.fonts.add(f);cache.clear()}).catch(()=>{});
// bold label, centred on the real shape of the letters (fonts differ between devices)
function buttonLabel(t,cx,cy,size,maxW){x.save();x.font=`bold ${size}px Chalkduster,ChalkFallback,cursive`;
  x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';
  const m=x.measureText(t),y=cy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  x.lineWidth=16;x.strokeStyle='#2b1d18';x.strokeText(t,cx,y,maxW);
  x.lineWidth=4;x.strokeStyle='#fff';x.strokeText(t,cx,y,maxW); // thickens fonts that have no bold
  x.fillStyle='#fff';x.fillText(t,cx,y,maxW);x.restore()}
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
  brush(pts,1.5);buttonLabel('PLAY AGAIN',cx,cy,66,440)}
function draw(){x.clearRect(0,0,W,H);const L=layers();
  if(L&&L.base.parentNode!==wrap){wrap.querySelector('.still')?.remove();L.base.className='still';wrap.insertBefore(L.base,cv)}
  const now=performance.now();sky(now);
  x.setLineDash([14,16]);x.lineWidth=4;
  const ax=clampX(aim,CONFIG.dropY,S[cur].d/2);
  if(!ended&&cool<=0){x.beginPath();x.moveTo(ax,CONFIG.dropY);x.lineTo(ax,1300);x.strokeStyle='#ffffffaa';x.stroke()}
  x.setLineDash([]);
  for(const b of balls){b.pop=Math.max(0,(b.pop||0)-.07);circle(b.stage,b.position.x,b.position.y,S[b.stage].d*(1+Math.sin(b.pop*Math.PI)*.1),b.angle)}
  const d=S[cur].d,t=1-Math.max(0,Math.min(1,cool/CONFIG.dropCooldown));
  strawW+=(d+22-strawW)*.2;straw(ax,strawW);
  if(!ended)circle(cur,ax,20+(CONFIG.dropY-20)*t*t,d); // next ball slides down the straw
  if(L)x.drawImage(L.lid,0,L.y0,W,L.h); // orange lid goes over the balls
  pops=pops.filter(p=>(p.t-=.03)>0);
  for(const p of pops){x.globalAlpha=p.t;x.strokeStyle='#fff';x.lineWidth=6;
    for(let k=0;k<8;k++){const a=k*Math.PI/4,q=p.r+10+(1-p.t)*30;x.beginPath();x.moveTo(p.x+Math.cos(a)*q,p.y+Math.sin(a)*q);x.lineTo(p.x+Math.cos(a)*(q+18),p.y+Math.sin(a)*(q+18));x.stroke()}
    text('+'+p.p,p.x,p.y-p.r-(1-p.t)*60,48);x.globalAlpha=1}
  text('Score',150,70,40);text(score,150,135,70);text('Next',850,65,40);circle(next,850,150,Math.min(S[next].d,110));
  stamp('note'+muted,985,1645,130,130,g=>note(g));if(ended)gameOver();stamp('peek',95,1650,140,140,g=>{g.font='100px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText('🫣',0,0)});
  if(location.hash==='#fps')text(fps+' fps',540,60,40)}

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
let last=performance.now(),acc=0,fps=0,frames=0,since=last;
// one physics step per 1/60 s, never more than two per frame
(function loop(t=last){acc=Math.min(acc+t-last,34);last=t;while(acc>=15){step(1000/60);acc-=1000/60}draw();
  frames++;if(t-since>=1000){fps=Math.round(frames*1000/(t-since));frames=0;since=t}requestAnimationFrame(loop)})();

// "namamasko po" page (the phone's back button also closes it)
const page=document.getElementById('page');
const showPage=()=>{page.style.display=pageOpen()?'block':'none'};
addEventListener('hashchange',showPage);showPage();
document.getElementById('back').onclick=()=>{location.hash=''};
