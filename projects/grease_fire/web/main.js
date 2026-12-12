import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
const W=1080,H=1920,TOTAL=900;
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color('#f7e8cf');
scene.fog=new THREE.Fog('#f7e8cf',18,42);
const camera=new THREE.PerspectiveCamera(50,W/H,0.08,100);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const ramp=(f,a,b)=>clamp((f-a)/(b-a));
const seg=(f,a,b)=>smooth(ramp(f,a,b));
// lights: bright kitchen, window daylight + warm ceiling
scene.add(new THREE.HemisphereLight('#fff6e0','#8a6a4a',0.72));
const sun=new THREE.DirectionalLight('#fff1d6',1.35);sun.position.set(6,7,6);sun.castShadow=false;
sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-4;scene.add(sun);
const fill=new THREE.PointLight('#ffe9c4',5,14,1.6);fill.position.set(0,3.1,1.5);scene.add(fill);
const fireLight=new THREE.PointLight('#ff7a26',0,7,1.8);fireLight.position.set(0,1.6,-1.4);scene.add(fireLight);
const grad=(()=>{const d=new Uint8Array([110,110,110,255,255,255,255,255]);const t=new THREE.DataTexture(d,2,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const toon=o=>new THREE.MeshToonMaterial({gradientMap:grad,...o});
const texM=(c,rx=1,ry=1)=>toon({map:P.tex(c,rx,ry)});
const M={
 floor:texM(P.planks(3),6,6),wall:texM(P.plaster(8,42),4,2),wall2:texM(P.plaster(18,30),4,2),
 cab:toon({color:'#2e6f6a'}),cabD:toon({color:'#245a56'}),counter:toon({color:'#e8dcc4'}),
 tile:toon({color:'#bfe0da'}),steel:toon({color:'#9aa3ab'}),steelD:toon({color:'#5c646c'}),
 black:toon({color:'#26282e'}),white:toon({color:'#f6f1e6'}),wood:toon({color:'#9a6a3e'}),
 red:toon({color:'#c23b2e'}),yellow:toon({color:'#f2b63c'}),teal:toon({color:'#2e8f86'}),
 oil:toon({color:'#d98a1e',emissive:'#8a4a00',emissiveIntensity:.55}),
 glass:new THREE.MeshToonMaterial({gradientMap:grad,color:'#bfe6f2',transparent:true,opacity:.45}),
 water:new THREE.MeshBasicMaterial({color:'#2e9be0',transparent:true,opacity:.92}),
};
const add=(geo,mat,x=0,y=0,z=0,parent=scene,cast=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m};
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cyl=(rt,rb,h,s=20)=>new THREE.CylinderGeometry(rt,rb,h,s);
// ---- one continuous kitchen world ----
const world=new THREE.Group();scene.add(world);
{const fl=add(new THREE.PlaneGeometry(30,24),M.floor,0,0,2,world,false);fl.rotation.x=-Math.PI/2;}
add(box(16,5.4,.3),M.wall,0,2.7,-2.45,world,false);                 // back wall
add(box(.3,5.4,16),M.wall2,-5.6,2.7,2,world,false);                 // left wall
add(box(.3,5.4,16),M.wall2,5.9,2.7,2,world,false);                  // right wall
add(box(16,.25,16),M.white,0,4.35,2,world,false);                   // ceiling
// splashback tiles
for(let i=0;i<14;i++)for(let j=0;j<3;j++)add(box(.56,.28,.04),j%2?M.tile:M.white,-3.9+i*.6,1.12+j*.3,-2.27,world,false);
// counter run + cabinets below
add(box(8.6,.12,1.05),M.counter,0,.92,-1.78,world);
for(let i=0;i<6;i++){add(box(1.32,.82,.92),i%2?M.cab:M.cabD,-3.55+i*1.42,.45,-1.8,world);
  add(box(.5,.05,.05),M.steel,-3.55+i*1.42,.78,-1.31,world,false);}
// wall cabinets + under-light
for(const x of[-3.2,-1.75,1.75,3.2]){add(box(1.35,1.15,.55),M.cab,x,3.05,-2.05,world);
  add(box(.05,.4,.05),M.yellow,x+(x<0?.5:-.5),2.95,-1.74,world,false);}
add(box(7.6,.05,.06),new THREE.MeshBasicMaterial({color:'#fff3c4'}),0,2.44,-1.78,world,false);
// range hood over stove
add(box(1.5,.12,.95),M.steel,0,2.42,-1.85,world);
const hood=add(cyl(.28,.72,.75,4),M.steelD,0,2.85,-1.9,world);hood.rotation.y=Math.PI/4;hood.scale.z=.75;
add(box(.55,1.1,.55),M.steel,0,3.75,-1.95,world);
// window right with daylight + plant
add(box(1.7,1.9,.1),M.white,4.55,2.55,-2.3,world,false);
add(box(1.45,1.65,.06),new THREE.MeshBasicMaterial({color:'#cfeaf7'}),4.55,2.55,-2.24,world,false);
add(box(.07,1.65,.08),M.white,4.55,2.55,-2.2,world,false);add(box(1.45,.07,.08),M.white,4.55,2.55,-2.2,world,false);
const plant=new THREE.Group();plant.position.set(4.15,1.02,-2.0);world.add(plant);
add(cyl(.14,.11,.24,12),M.red,0,.12,0,plant);
const leaves=[];for(let i=0;i<7;i++){const l=add(new THREE.SphereGeometry(.16,8,6),toon({color:i%2?'#3f8a3a':'#57a047'}),Math.cos(i*2.4)*.16,.42+((i*37)%10)/38,Math.sin(i*2.4)*.12,plant);l.scale.y=1.5;leaves.push(l);}
// doorway left (escape route) + door ajar
add(box(1.15,2.5,.12),M.wood,-4.75,1.25,-2.28,world,false);
const door=add(box(1.0,2.35,.07),toon({color:'#b98a58'}),-5.18,1.18,-2.05,world);door.rotation.y=.55;
add(new THREE.SphereGeometry(.055,10,8),M.yellow,-4.78,1.15,-1.92,world,false);
// fridge far right
add(box(1.15,2.3,.95),M.steel,5.05,1.15,-1.65,world);
add(box(.05,.7,.05),M.steelD,4.55,1.45,-1.14,world,false);
for(let i=0;i<5;i++)add(box(.13,.16,.02),[M.red,M.yellow,M.teal,M.white,M.red][i],4.85+(i%3)*.24,1.85-Math.floor(i/3)*.3,-1.16,world,false);
// wall clock (ambient motion)
const clockG=new THREE.Group();clockG.position.set(-3.4,3.35,-2.24);world.add(clockG);
const cf=add(cyl(.34,.34,.06,28),M.white,0,0,0,clockG,false);cf.rotation.x=Math.PI/2;
const handH=add(box(.035,.19,.02),M.black,0,.07,.05,clockG,false);
const handM=add(box(.025,.27,.02),M.black,0,.1,.06,clockG,false);
const handS=add(box(.012,.29,.015),M.red,0,.1,.07,clockG,false);
// sink left + faucet
add(box(1.25,.1,.8),M.steelD,-3.1,.94,-1.78,world);
add(box(1.05,.16,.62),toon({color:'#394048'}),-3.1,.92,-1.78,world,false);
add(cyl(.035,.035,.42,10),M.steel,-3.1,1.2,-2.08,world);
const spout=add(cyl(.03,.03,.42,10),M.steel,-3.1,1.4,-1.9,world);spout.rotation.x=Math.PI/2.4;
// kettle right burner area + utensil crock + jars
const kettle=new THREE.Group();kettle.position.set(1.55,1.0,-1.95);world.add(kettle);
add(cyl(.17,.21,.34,18),M.red,0,.17,0,kettle);add(cyl(.05,.05,.12,10),M.black,0,.4,0,kettle);
const ksp=add(cyl(.035,.06,.24,10),M.red,-.22,.28,0,kettle);ksp.rotation.z=.8;
add(cyl(.15,.13,.3,14),M.yellow,2.45,1.13,-2.0,world);
for(let i=0;i<4;i++){const u=add(cyl(.018,.018,.5,6),M.wood,2.36+i*.07,1.5,-2.0,world,false);u.rotation.z=(i-1.5)*.14;}
for(let i=0;i<3;i++){add(cyl(.11,.11,.3,12),M.glass,3.15+i*.32,1.13,-2.02,world,false);
  add(cyl(.115,.115,.05,12),[M.red,M.teal,M.yellow][i],3.15+i*.32,1.3,-2.02,world,false);}
// table foreground right + mug (second character station)
add(cyl(.85,.85,.07,26),M.wood,3.1,.78,.75,world);
add(cyl(.06,.09,.78,10),M.steelD,3.1,.39,.75,world);
add(cyl(.09,.075,.14,14),M.teal,2.72,.89,.62,world,false);
add(box(.5,.05,.36),M.red,3.45,.85,.95,world,false);
// rug + floor dressing extending beyond frame
const rug=add(new THREE.CircleGeometry(2.3,30),toon({color:'#c26a4a'}),-.4,.015,.9,world,false);rug.rotation.x=-Math.PI/2;rug.scale.set(1.25,.72,1);
// ---- stove, pan, oil, burner, knobs ----
const stove=new THREE.Group();stove.position.set(0,0,-1.78);world.add(stove);
add(box(1.55,.06,.95),M.black,0,.99,0,stove);
const burnerGlow=new THREE.MeshBasicMaterial({color:'#ff5a1e'});
for(const[bx,bz]of[[-.38,.22],[.38,.22],[-.38,-.24],[.38,-.24]]){
  add(cyl(.21,.21,.025,22),M.steelD,bx,1.03,bz,stove,false);
  add(cyl(.15,.15,.03,22),M.black,bx,1.04,bz,stove,false);}
const glowRing=add(new THREE.TorusGeometry(.17,.022,8,28),burnerGlow,-.38,1.055,.22,stove,false);glowRing.rotation.x=Math.PI/2;
const knobs=[];
for(let i=0;i<4;i++){const k=add(cyl(.065,.065,.06,16),M.black,-.55+i*.37,.8,.52,stove);k.rotation.x=Math.PI/2;
  const mark=add(box(.018,.07,.02),M.yellow,-.55+i*.37,.845,.56,stove,false);knobs.push({k,mark,x:-.55+i*.37});}
// pan on front-left burner
const pan=new THREE.Group();pan.position.set(-.38,1.06,.22);stove.add(pan);
const panWall=add(cyl(.34,.27,.11,30),M.black,0,.055,0,pan);
const oil=add(cyl(.305,.305,.025,30),M.oil,0,.095,0,pan,false);
const handle=add(box(.44,.035,.09),M.black,-.5,.075,0,pan);handle.rotation.z=.06;
add(cyl(.035,.035,.05,10),M.steelD,-.7,.09,0,pan,false);
// oil bubbles
const bubbles=[];for(let i=0;i<16;i++){const a=i*2.4,r=.06+((i*53)%20)/100;
  const b=add(new THREE.SphereGeometry(.018+((i*29)%10)/600,8,6),new THREE.MeshBasicMaterial({color:'#ffd98a'}),Math.cos(a)*r,.115,Math.sin(a)*r,pan,false);bubbles.push(b);}
// flames: layered cones, additive
const flames=[];
const flameMats=[new THREE.MeshBasicMaterial({color:'#d94f04',transparent:true,opacity:.78,blending:THREE.AdditiveBlending,depthWrite:false}),
 new THREE.MeshBasicMaterial({color:'#ef7d10',transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),
 new THREE.MeshBasicMaterial({color:'#ffb02e',transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})];
for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=(i%3)*.09;
  const f=add(new THREE.ConeGeometry(.11-(i%3)*.025,.72,7),flameMats[i%3],-.38+Math.cos(a)*r,1.42,-1.56+Math.sin(a)*r,world,false);
  f.userData={a,r,ph:i*1.37};flames.push(f);}
// steam puffs + fire droplets + water droplets
const steam=[];for(let i=0;i<14;i++){const s=add(new THREE.SphereGeometry(.16,10,8),
  new THREE.MeshBasicMaterial({color:'#f4f7f7',transparent:true,opacity:0,depthWrite:false}),0,1.3,-1.56,world,false);
  s.userData={a:i*2.399,ph:(i*37)%100/100};steam.push(s);}
const droplets=[];for(let i=0;i<34;i++){const d=add(new THREE.SphereGeometry(.028,8,6),
  new THREE.MeshBasicMaterial({color:i%3?'#ff8a2a':'#ffd23c'}),0,1.2,-1.56,world,false);
  d.userData={a:i*2.399,v:.9+((i*41)%60)/55,ph:(i*29)%100/100};droplets.push(d);}
const sinkDrops=[];for(let i=0;i<12;i++){const d=add(new THREE.SphereGeometry(.032,8,6),M.water,-.38,1.2,-1.56,world,false);
  d.userData={x:-.38+Math.cos(i*2.4)*.14,z:-1.56+Math.sin(i*2.4)*.12,ph:i/12};sinkDrops.push(d);}
// water jug (3D prop, hero right hand)
const jug=new THREE.Group();world.add(jug);
add(cyl(.13,.16,.34,18),toon({color:'#a8d8ee'}),0,0,0,jug);add(cyl(.135,.135,.07,18),M.white,0,.1,0,jug,false);
add(cyl(.115,.14,.24,18),M.water,0,-.03,0,jug,false);
const jHandle=add(new THREE.TorusGeometry(.11,.022,8,18,Math.PI),M.teal,-.15,.02,0,jug);jHandle.rotation.z=Math.PI/2;
const jSpout=add(cyl(.035,.07,.16,10),toon({color:'#a8d8ee'}),.16,.16,0,jug);jSpout.rotation.z=-.7;
// water stream (angled cylinder, scaled when pouring)
const stream=add(cyl(.022,.03,1,8),M.water,0,0,0,world,false);stream.visible=false;
// metal lid + mitt
const lid=new THREE.Group();world.add(lid);
add(cyl(.37,.38,.035,30),M.steel,0,0,0,lid);
const dome=add(new THREE.SphereGeometry(.35,26,12,0,Math.PI*2,0,Math.PI/2),M.steel,0,.01,0,lid);dome.scale.y=.32;
add(cyl(.055,.07,.07,14),M.black,0,.13,0,lid);
const mitt=add(box(.13,.16,.06),M.red,0,.17,0,lid);mitt.rotation.z=.25;
// phone prop
const phone=add(box(.11,.22,.025),M.black,0,0,0,world);phone.visible=false;
add(box(.09,.18,.01),new THREE.MeshBasicMaterial({color:'#9fd4ff'}),0,0,.018,phone,false);
// ---- character cards ----
const CW=900,CH=1500,CM=2.25;
const cardGeo=new THREE.PlaneGeometry(CM*.6,CM);cardGeo.translate(0,CM/2-CM*.025,0);
const blobTex=P.tex(P.radial('20,14,30',.55));
class Card{constructor(){const c=document.createElement('canvas');c.width=CW;c.height=CH;this.c=c;this.g=c.getContext('2d');
  this.t=new THREE.CanvasTexture(c);this.t.colorSpace=THREE.SRGBColorSpace;this.t.anisotropy=4;
  this.mat=new THREE.MeshBasicMaterial({map:this.t,transparent:true,alphaTest:.02,side:THREE.DoubleSide});
  this.mesh=new THREE.Mesh(cardGeo,this.mat);this.mesh.castShadow=true;
  this.mesh.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:this.t,alphaTest:.5});
  this.blob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}));
  this.blob.rotation.x=-Math.PI/2;this.blob.renderOrder=1;scene.add(this.mesh);scene.add(this.blob);this.key='';}
 draw(key,fn){if(key===this.key)return;this.key=key;const g=this.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,CW,CH);
  g.setTransform(CW/600,0,0,CH/1000,0,0);fn(new T.Pen(g));this.t.needsUpdate=true;}}
const heroCard=new Card(),palCard=new Card();
const HERO={jacket:'#23252d',pants:'#2c2f38',boots:'#f2b63c',skin:'#e8b88a',hair:'#241a14',cap:'#23252d',hood:true};
const PAL={jacket:'#2e6f6a',pants:'#3a3f52',boots:'#f6f1e6',skin:'#f5c9a0',hair:'#5a3b2a'};
const blinkAt=(f,seed)=>{const per=82+(seed*17)%53,ph=(f+seed*13)%per;return ph<2?.5:ph<4?1:0};
function drawHero(p,o){T.poseFront(p,HERO,o);
  // streetwear: yellow chest stripe + crown-ish logo block + white tee triangle
  p.poly([[272,512],[328,512],[318,585],[282,585]],'#f6f1e6',0);
  p.poly([[238,600],[362,600],[362,626],[238,626]],'#f2b63c',0);
  p.poly([[282,540],[292,522],[300,538],[308,522],[318,540],[318,556],[282,556]],'#f2b63c',3);}
function drawPal(p,o){T.poseFront(p,PAL,o);p.poly([[240,598],[360,598],[360,622],[240,622]],'#f6f1e6',0);}
// ---- camera path: one continuous move, arrivals before key words ----
const OPEN={pos:[-.5,1.72,2.35],look:[-.55,1.18,-1.5],fov:52};
const KEYS=[
 {f:0,...OPEN},{f:60,pos:[-.3,1.68,2.2],look:[-.5,1.18,-1.55],fov:50},
 {f:130,pos:[-.05,1.75,2.3],look:[-.65,1.22,-1.56],fov:48},
 {f:200,pos:[-1.25,1.72,2.45],look:[-.8,1.22,-1.3],fov:52},
 {f:285,pos:[-.45,1.66,2.0],look:[-.65,1.18,-1.56],fov:47},
 {f:360,pos:[.3,1.78,1.95],look:[-.38,1.35,-1.56],fov:50},
 {f:455,pos:[1.0,1.9,2.8],look:[-.3,1.28,-1.6],fov:54},
 {f:520,pos:[-1.15,1.7,2.35],look:[-.6,1.15,-1.55],fov:50},
 {f:600,pos:[-.75,1.64,2.15],look:[-.6,1.1,-1.56],fov:48},
 {f:675,pos:[-2.35,1.78,2.65],look:[-2.2,1.18,-1.4],fov:53},
 {f:745,pos:[-1.95,1.74,2.6],look:[-1.5,1.14,-1.45],fov:51},
 {f:830,pos:[-.35,1.68,2.35],look:[-1.05,1.1,-1.5],fov:50},
 {f:868,...OPEN},{f:899,...OPEN}];
function camAt(f){let c=KEYS[KEYS.length-1];
 if(f<=KEYS[0].f)c=KEYS[0];else for(let i=0;i<KEYS.length-1;i++){const a=KEYS[i],b=KEYS[i+1];
  if(f>=a.f&&f<=b.f){const t=smooth((f-a.f)/(b.f-a.f));
   c={pos:a.pos.map((v,j)=>lerp(v,b.pos[j],t)),look:a.look.map((v,j)=>lerp(v,b.look[j],t)),fov:lerp(a.fov,b.fov,t)};break;}}
 return c;}
// ---- hero choreography ----
function heroAt(f){
 // x path: stove -> recoil -> lid -> door -> back to opening
 let x=-1.02;
 x=lerp(x,-1.5,seg(f,360,420));            // recoil from fireball
 x=lerp(x,-1.28,seg(f,450,500));           // step in with lid
 x=lerp(x,-2.75,seg(f,640,710));           // back to doorway
 x=lerp(x,-1.02,seg(f,800,865));           // return for loop
 const bob=.012*Math.sin(f*.22);
 let expr='shock',look=.45,facing=1,headTilt=4,tilt=-3,L='push',R={kind:'reach',t:[478,470]};
 if(f>=66&&f<192){expr='nervous';L='point';R={kind:'reach',t:[468,500]};tilt=-1;}
 if(f>=192&&f<290){expr='nervous';L='wave';R={kind:'reach',t:[462,430]};look=.1;headTilt=-6;tilt=0;}
 if(f>=290&&f<360){expr='stern';L='hang';R={kind:'reach',t:[486,452]};look=.55;tilt=4;}
 if(f>=360&&f<465){expr='shock';L='cheek';R={kind:'reach',t:[440,520]};look=.5;tilt=-7;headTilt=-5;}
 if(f>=465&&f<533){expr='stern';L='hang';R={kind:'reach',t:[492,540]};look=.5;tilt=5;headTilt=7;}
 if(f>=533&&f<631){expr=f<575?'nervous':'relief';L={kind:'reach',t:[150,640]};R={kind:'reach',t:[492,545]};look=.35;tilt=2;}
 if(f>=631&&f<748){expr='shock';L='cheek';R='point';look=.55;facing=1;tilt=-4;}
 if(f>=748&&f<838){expr='stern';L='hang';R='point';look=.4;tilt=-1;headTilt=-3;}
 if(f>=838){expr='smile';L='hang';R='point';look=0;facing=0;tilt=0;headTilt=0;}
 return{x,y:bob,z:-.62,expr,look,facing,headTilt,tilt,L,R};}
window.renderFrame=(f)=>{
 const C=camAt(f);camera.position.set(...C.pos);camera.up.set(0,1,0);camera.lookAt(...C.look);
 camera.fov=C.fov;camera.updateProjectionMatrix();
 // ambient
 handS.rotation.z=-f/30*Math.PI*2/60*8;handM.rotation.z=-.8-f/9000;handH.rotation.z=-2.1;
 plant.rotation.z=.02*Math.sin(f*.05);leaves.forEach((l,i)=>l.rotation.z=.06*Math.sin(f*.07+i));
 kettle.position.y=1.0+.004*Math.sin(f*.6);
 bubbles.forEach((b,i)=>{const s=.7+.5*Math.abs(Math.sin(f*.18+i*1.7));b.scale.setScalar(s);});
 // flame level timeline
 let flame=1;
 flame=lerp(flame,.55,seg(f,292,318));                 // water hits, dip
 flame=lerp(flame,2.6,seg(f,330,385));                 // fireball
 flame=lerp(flame,1.25,seg(f,410,465));                // spreading
 flame=lerp(flame,.12,seg(f,500,590));                 // lid smothers
 flame=lerp(flame,.5,seg(f,631,665));                  // hypothetical regrowth wisp
 flame=lerp(flame,.06,seg(f,700,760));
 const flick=.86+.14*Math.sin(f*1.7)*Math.sin(f*.63+1);
 flames.forEach((fl,i)=>{const u=fl.userData;
   fl.visible=flame>.04;
   fl.scale.set(flame*(0.9+.25*Math.sin(f*.9+u.ph)),flame*flick*(0.9+.3*Math.sin(f*1.25+u.ph)),flame);
   fl.position.y=1.16+.36*fl.scale.y;
   fl.position.x=-.38+Math.cos(u.a)*u.r*(1+flame*.35);
   fl.position.z=-1.56+Math.sin(u.a)*u.r*(1+flame*.35);
   fl.rotation.z=.14*Math.sin(f*.8+u.ph);});
 fireLight.intensity=flame*4*(0.85+.3*Math.sin(f*1.9));
 glowRing.material=burnerGlow;burnerGlow.color.set(f>=545?'#3a3f46':'#ff5a1e');
 knobs[0].mark.rotation.z=f>=540?-1.9*seg(f,540,552):0;
 knobs[0].mark.position.x=knobs[0].x+(f>=540?-.045*seg(f,540,552):0);
 // steam burst 319-470 + smoke wisp after lid
 const steamK=seg(f,322,360)*(1-seg(f,420,480));
 const smokeK=seg(f,560,640)*.55+seg(f,631,700)*.3;
 steam.forEach((s,i)=>{const u=s.userData;const life=((f/55)+u.ph)%1;
   const k=Math.max(steamK,smokeK*.7);
   s.material.opacity=k*.5*(1-life);
   const spread=steamK>smokeK?1:.35;
   s.position.set(-.38+Math.cos(u.a)*life*.85*spread,1.25+life*(1.15*spread+.5),-1.56+Math.sin(u.a)*life*.5*spread);
   s.scale.setScalar(.55+life*1.7*spread);s.visible=k>.02;});
 // fire droplets during explosion/spread
 const dropK=seg(f,350,385)*(1-seg(f,440,490));
 droplets.forEach(d=>{const u=d.userData;const t=clamp((f-355-u.ph*22)/52);
   d.visible=dropK>.02&&t>0&&t<1;
   d.position.set(-.38+Math.cos(u.a)*u.v*t*1.7,1.25+Math.sin(t*Math.PI)*1.25*u.v-t*t*.6,-1.56+Math.sin(u.a)*u.v*t*.9);
   d.scale.setScalar(1-t*.5);});
 // sinking water droplets in oil
 const sinkK=seg(f,292,310)*(1-seg(f,345,375));
 sinkDrops.forEach(d=>{const u=d.userData;const t=((f-292)/38+u.ph)%1;
   d.visible=sinkK>.02;d.position.set(u.x,1.24-t*.13,u.z);d.material.opacity=.9*sinkK;});
 // hero
 const hz=heroAt(f);
 const hKey=['h',hz.expr,Math.round(hz.look*4),blinkAt(f,7),hz.facing,Math.round(hz.tilt),JSON.stringify(hz.L),JSON.stringify(hz.R)].join('|');
 heroCard.draw(hKey,p=>drawHero(p,{expr0:hz.expr,look:hz.look,blink:blinkAt(f,7),seed:7,facing:hz.facing,
   headTilt:hz.headTilt,tilt:hz.tilt,L:hz.L,R:hz.R,wv:f*.3}));
 heroCard.mesh.position.set(hz.x,hz.y,hz.z);heroCard.mesh.scale.setScalar(.9);
 heroCard.mesh.rotation.y=Math.atan2(camera.position.x-hz.x,camera.position.z-hz.z)*.35;
 heroCard.blob.position.set(hz.x,.02,hz.z);heroCard.blob.scale.set(.85,.55,1);
 // pal at table: sips, ducks at explosion, watches
 const duck=seg(f,360,390)*(1-seg(f,470,540));
 const pExpr=f<350?'smile':f<500?'shock':f<700?'nervous':'relief';
 const pKey=['p',pExpr,blinkAt(f,11),duck>.5?1:0].join('|');
 palCard.draw(pKey,p=>drawPal(p,{expr0:pExpr,look:-.5,blink:blinkAt(f,11),seed:11,facing:-1,
   headTilt:duck*10,tilt:duck*6,L:duck>.5?'cheek':'hang',R:duck>.5?'cheek':{kind:'reach',t:[150,620]}}));
 palCard.mesh.position.set(3.35,-duck*.16,.15);palCard.mesh.scale.setScalar(.74);
 palCard.mesh.rotation.y=-.35;palCard.blob.position.set(3.35,.02,.15);palCard.blob.scale.set(.8,.5,1);
 // jug follows hero right hand zone; pours 290-360; set down on counter after 748
 let jx=hz.x+.52,jy=1.36,jz=-.95,jrz=-.25;
 if(f>=290&&f<360){jx=lerp(jx,-.78,seg(f,290,305));jy=1.48;jrz=lerp(-.25,-1.85,seg(f,292,312));}
 if(f>=360&&f<465){jrz=lerp(-1.85,-.3,seg(f,360,395));jy=1.25;}
 if(f>=465&&f<748){jx=-1.85;jy=1.16;jz=-1.72;jrz=0;}        // jug parked on counter left
 if(f>=748){jx=-1.85;jy=1.16;jz=-1.72;jrz=0;}
 if(f>=838){jx=hz.x+.55;jy=1.05;jz=-.95;jrz=-.1;}            // lowered at side for loop
 jug.position.set(jx,jy+ .008*Math.sin(f*.3),jz);jug.rotation.z=jrz;
 // stream from jug spout to pan while pouring
 const pour=seg(f,298,312)*(1-seg(f,345,362));
 stream.visible=pour>.02;
 if(stream.visible){const top=new THREE.Vector3(jx+.28,1.42,-1.28),bot=new THREE.Vector3(-.38,1.18,-1.56);
   stream.position.copy(top).add(bot).multiplyScalar(.5);
   stream.scale.set(pour,top.distanceTo(bot),pour);
   stream.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),top.clone().sub(bot).normalize());}
 // lid: counter -> hero hand -> slide over pan -> stays
 let lx=-1.95,ly=1.0,lz=-1.72;
 const grabK=seg(f,452,478),slideK=seg(f,478,526);
 lx=lerp(lx,hz.x+.66,grabK);ly=lerp(ly,1.34,grabK);lz=lerp(lz,-1.15,grabK);
 lx=lerp(lx,-.38,slideK);ly=lerp(ly,1.185,slideK);lz=lerp(lz,-1.56,slideK);
 if(slideK>0&&slideK<1)ly+=.012*Math.sin(slideK*Math.PI*6); // scrape bounce imperfection
 lid.position.set(lx,ly,lz);lid.rotation.z=(1-slideK)*.06*Math.sin(f*.2);
 mitt.visible=f>=452&&f<640;
 // phone to ear during call beat
 phone.visible=f>=672&&f<748;
 if(phone.visible)phone.position.set(hz.x-.42,1.52,hz.z+.18),phone.rotation.z=.25;
 renderer.setRenderTarget(null);renderer.render(scene,camera);
 return true;};
window.TOTAL=TOTAL;window.ready=true;
