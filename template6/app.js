(() => {
'use strict';
const stage=document.getElementById('stage'),scenes=[...document.querySelectorAll('.scene')],dots=document.getElementById('dots'),auto=document.getElementById('autoplay'),replay=document.getElementById('replay'),loader=document.getElementById('loader');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:820px), (pointer:coarse)');
const garden=stage.querySelector('.garden'),airBack=stage.querySelector('.air-back'),airFront=stage.querySelector('.air-front');
let sign3d=null,sign3dPromise=null;
function prepareSign3D(){
 if(!sign3dPromise){
 const canvas=document.querySelector(".sign3d-canvas");
 try{if(!canvas.getContext("webgl2",{alpha:true,antialias:!mobile.matches,powerPreference:"low-power",premultipliedAlpha:true})){canvas.dataset.model="fallback";sign3dPromise=Promise.resolve(null);return sign3dPromise;}}catch{canvas.dataset.model="fallback";sign3dPromise=Promise.resolve(null);return sign3dPromise;}
 sign3dPromise=import("./assets/sign3d/sign-renderer.mjs?v=20").then(m=>{sign3d=m;if(active===vortexScene&&!renderedSign.active&&m.status()==='ready'&&performance.now()-sceneEntered<750)m.enter(sceneEntered);return m;}).catch(()=>null)}
 return sign3dPromise;
}
let active=0,ready=false,playing=false,timer=0,sceneEntered=0,raf=0,lastWheel=0,swipe=null,states=[];
let boardPan=null;
const PAN_MS=1500, PAN_SETTLED_AGE=5700;
const inkStarts=[0,5850,0,900,950,1500,1650,0];
const boardScene=scenes.findIndex(scene=>scene.classList.contains("scene-one"));
const vortexScene=scenes.findIndex(scene=>scene.contains(document.getElementById("vortex")));
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>0)/4294967296};
const rand=Math.random;
function makeImg(src,cls){const im=new Image();im.src=src;im.className=cls;im.alt='';im.draggable=false;im.addEventListener('error',()=>im.classList.add('missing'));return im}
// Each layer uses the original plant's canvas, with a pivot at its attachment point.
const plantParts={
 'stem-1': [217,294,[99,118],[84,286],[79,153],[96,202]],
 'stem-2': [223,285,[117,117],[132,281],[141,147],[129,207]],
 'stem-3': [221,250,[106,86],[98,245],[103,151],[117,129],[102,176]],
 'bud-1': [157,190,[76,95],[73,186],[64,132]],
 'bud-2': [164,192,[57,99],[53,188],[49,133],[60,154]]
};
function breeze(el,angle){
 el.style.setProperty('--duration',(4.2+rand()*4.8)+'s');
 el.style.setProperty('--delay',(-rand()*9)+'s');
 el.style.setProperty('--tilt',(angle*(.76+rand()*.48))+'deg');
}
function makePlant(name,x,height){
 const plant=document.createElement('div');
 plant.className='garden-tile';
 plant.style.height=height+'%';
 plant.style.left=x+'%';
 breeze(plant,5.6);
 const parts=plantParts[name];
 if(!parts){
  plant.append(makeImg('assets/cutouts/'+name+'.png','loose-bloom'));
  return plant;
 }
 const [width,fullHeight,...pivots]=parts;
 plant.style.aspectRatio=width+'/'+fullHeight;
 plant.style.transformOrigin=pivots[1][0]/width*100+'% 98%';
 pivots.forEach(([px,py],index)=>{
  const part=makeImg('assets/cutouts/parts/'+name+'-'+index+'.png','plant-part');
  part.style.transformOrigin=px/width*100+'% '+py/fullHeight*100+'%';
  if(index!==1){
   part.classList.add(index===0?'flower-head':'plant-leaf');
   breeze(part,index===0?6:10);
  }
  plant.append(part);
 });
 return plant;
}
function makeGarden(){
 const portrait=innerHeight>innerWidth*1.1;
 const bandH=portrait ? Math.min(innerHeight*.17,innerWidth*.34) : Math.min(innerHeight*.31,innerWidth*.18);
 garden.style.height=bandH+'px';
 if(garden.childElementCount)return;
 const plants=[
  ['bud-1',5,70],['bud-2',11,86],['bud-1',24,57],['bud-2',31,54],
  ['bud-1',44,63],['bud-2',51,55],['bud-1',64,78],['bud-2',80,61],['bud-1',97,77],
  ['stem-2',9,63],['stem-1',17,100],['stem-1',39,56],['stem-2',58,76],
  ['stem-3',74,64],['stem-2',86,98],['stem-1',94,63],
  ['leaf',2,45],['leaf',26,36],['leaf',47,38],['leaf',69,42],['leaf',92,40],
  ['mini-bloom',4,28],['bloom-4',22,36],['mini-bloom',28,21],
  ['bloom-1',47,38],['bloom-4',66,42],['mini-bloom',77,28]
 ];
 for(const plant of plants)garden.append(makePlant(...plant));
 // More sunflowers only along the shared bottom garden. Keep the existing
 // breeze, independently pivoting leaves and heads, and maximum garden height.
 // The mid-height plants go behind the old foreground blooms; short ones fill
 // the visible ground gaps. Use fewer on a narrow portrait screen.
 const gapPlants=[
  ['stem-3',35.2,66,true,true],
  ['stem-2',54.4,59,true,true],
  ['stem-1',70.5,71,true,true],
  ['stem-3',90.1,65,true,false],
  ['mini-bloom',14.1,24,false,true],
  ['bloom-1',33.8,33,false,false],
  ['mini-bloom',55.5,26,false,false],
  ['bloom-4',71.8,31,false,false],
  ['mini-bloom',83.1,25,false,true],
  ['bloom-1',90.9,34,false,false],
  ['mini-bloom',99.0,24,false,true]
 ];
 for(const [name,x,height,behind,narrow] of gapPlants){
  const plant=makePlant(name,x,height);
  plant.classList.add('garden-fill');
  if(!narrow)plant.classList.add('garden-fill-wide');
  if(behind)plant.style.zIndex='-1';
  garden.append(plant);
 }
}
function makeAir(){
 const count=mobile.matches?16:24;
 const foregroundHeights=[7,66,23,77,11,58];
 for(let i=0;i<count;i++){
  const front=i%4===0;
  const close=front && i%8===0;
  const im=makeImg('assets/cutouts/petal-'+(1+i%18)+'.png','leaf-fly');
  const duration=front?8+rand()*6:13+rand()*10;
  const size=close?112+rand()*44:front?50+rand()*25:26+rand()*38;
  const props={
   top:(front?foregroundHeights[i/4]+rand()*8:6+rand()*80)+'%',
   size:size*(mobile.matches?.78:1)+'px',
   time:duration+'s',lag:-duration*(i+rand())/count+'s',
   alpha:front?.9:.72+rand()*.23,
   r:rand()*360+'deg',turn:(rand()<.5?-1:1)*(140+rand()*250)+'deg',
   lift:(rand()<.5?-1:1)*(3+rand()*7)+'dvh',
   drift:(rand()-.5)*15+'dvh'
  };
  for(const [key,value] of Object.entries(props))im.style.setProperty('--'+key,value);
  if(close)im.classList.add('near-leaf');
  (front?airFront:airBack).append(im);
 }
}
makeGarden();makeAir();
let resizeId;window.addEventListener('resize',()=>{clearTimeout(resizeId);resizeId=setTimeout(()=>{makeGarden();fitCopy();resizeVortex()},100)});
document.querySelectorAll('img').forEach(im=>{im.addEventListener('error',()=>im.classList.add('missing'));if(im.complete&&!im.naturalWidth)im.classList.add('missing')});
scenes.forEach((scene,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',scene.dataset.title);b.addEventListener('click',()=>go(i));dots.append(b)});
function mountInks(){
 states.forEach(s=>window.Template3Ink?.dispose(s));
 states=scenes.map(sc=>window.Template3Ink?.mount(sc.querySelector('.ink'))||null);
}
mountInks();
// Fit event details only within the intended artwork aperture. The letter
// canvases remain native-resolution while their complete containers scale.
function fitCopy(){
 for(const el of document.querySelectorAll('.geo-copy,.wreath-copy,.board-copy')){
  const p=el.parentElement;
  if(!p||!p.clientWidth)continue;
  el.style.removeProperty('--content-fit');
  // A measured inner wrap avoids applying an independent scale to the border.
  const maxH=el.clientHeight,maxW=el.clientWidth;
  const children=[...el.children];
  const sum=children.reduce((n,c)=>n+c.offsetHeight,0)+Math.max(0,children.length-1)*parseFloat(getComputedStyle(el).rowGap||0);
  const wide=Math.max(...children.map(c=>Math.max(c.scrollWidth,c.offsetWidth)),1);
  const scale=Math.min(1,maxH/Math.max(sum,1),maxW/wide);
  el.style.setProperty('--content-fit',Math.max(.45,scale).toFixed(3));
 }
}
const fitObserver=new ResizeObserver(()=>fitCopy());
document.querySelectorAll('.geo-copy,.wreath-copy,.board-copy,.ink').forEach(el=>fitObserver.observe(el));
document.fonts?.ready.then(fitCopy);
function refresh(){
 [...dots.children].forEach((b,i)=>{b.classList.toggle('active',i===active);if(i===active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
}
function startTimer(){
 clearTimeout(timer);if(!playing||document.hidden||boardPan)return;
 timer=setTimeout(()=>{if(active===scenes.length-1){setPlay(false);return}go(active+1)},active===0?4500:8000);
}
function setPlay(value){playing=value;auto.setAttribute('aria-pressed',String(value));auto.innerHTML=value?'<span>Ⅱ</span> Pause':'<span>▶</span> Autoplay';startTimer()}
// A continuous lateral camera track, matching the reference clip. Keep the
// old board and the new sign in one shared garden, rather than crossfading
// two independent pages. The incoming names are settled before they enter.
function panBoardToSign(){
 const outgoing=scenes[boardScene],incoming=scenes[vortexScene];
 const start=performance.now();
 clearTimeout(timer);
 incoming.classList.remove('pan-cleared');
 outgoing.classList.add('pan-out');
 incoming.classList.add('pan-in','pan-landing');
 stage.classList.add('board-camera-pan');
 active=vortexScene;sceneEntered=start-PAN_SETTLED_AGE;
 incoming.classList.add('active');
 stopCoverSound();clearVortex();
 // Use the actual model if initialized; otherwise use its decoded front
 // render. Never begin a second rotation midway through this camera shot.
 enterSignScene(sceneEntered);
 boardPan={outgoing,incoming};
 refresh();fitCopy();
 let completed=false;
 const finish=()=>{
  if(completed)return;completed=true;
  incoming.removeEventListener('animationend',end);
  outgoing.classList.add('pan-cleared');
  outgoing.classList.remove('active','pan-out');
  incoming.classList.remove('pan-in');
  stage.classList.remove('board-camera-pan');
  finishBoardGrowth();
  boardPan=null;
  lastWheel=performance.now();
  startTimer();
 };
 const end=e=>{if(e.target===incoming&&e.animationName==='board-camera-in')finish()};
 incoming.addEventListener('animationend',end);
 setTimeout(finish,PAN_MS+100);
}
function go(i,force=false){
 if(!ready||boardPan)return;i=Math.max(0,Math.min(scenes.length-1,i));
 if(!force&&active===boardScene&&i===vortexScene&&!reduced.matches){panBoardToSign();return}
 if(active===i&&!force){startTimer();return}
 // Remove and restart only the entered scene; ambient flowers never restart.
 scenes[active].classList.remove('active','pan-landing');
 scenes[i].classList.remove('pan-cleared');
 if(force){void scenes[i].offsetWidth}
 active=i;sceneEntered=performance.now();scenes[active].classList.add('active');
 if(states[active]) window.Template3Ink?.setProgress(states[active],0);
 if(active===0)startGanesh();else stopCoverSound();
 if(active===boardScene)resetBoardGrowth();else finishBoardGrowth();
 if(active===vortexScene){beginVortex();enterSignScene(sceneEntered);}else{clearVortex();sign3d?.leave();leaveRenderedSign();}
 refresh();fitCopy();startTimer();
}
scenes[0].addEventListener('click',()=>{if(active===0)go(1)});
replay.addEventListener('click',()=>go(active,true));auto.addEventListener('click',()=>{if(!playing&&active===scenes.length-1)go(0);setPlay(!playing)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);clearVortex();stopCoverSound()}else{if(active===vortexScene&&performance.now()-sceneEntered<4600)beginVortex();startTimer()}});
window.addEventListener('wheel',ev=>{if(!ready||Math.abs(ev.deltaY)<4)return;ev.preventDefault();if(boardPan)return;const now=performance.now();if(now-lastWheel<660)return;lastWheel=now;go(active+(ev.deltaY>0?1:-1))},{passive:false});
window.addEventListener('touchstart',ev=>{if(ev.target.closest('button:not(.scene-cover),a'))return;const t=ev.changedTouches[0];swipe={x:t.clientX,y:t.clientY}},{passive:true});
window.addEventListener('touchend',ev=>{if(!swipe)return;const t=ev.changedTouches[0],dy=swipe.y-t.clientY,dx=swipe.x-t.clientX;swipe=null;const d=Math.abs(dy)>=Math.abs(dx)?dy:dx;if(Math.abs(d)>35)go(active+(d>0?1:-1))},{passive:true});
window.addEventListener('touchcancel',()=>swipe=null,{passive:true});
window.addEventListener('keydown',ev=>{if(ev.target.closest('button:not(.scene-cover),a'))return;if(['ArrowDown','ArrowRight','PageDown',' '].includes(ev.key)){ev.preventDefault();go(active+1)}else if(['ArrowUp','ArrowLeft','PageUp'].includes(ev.key)){ev.preventDefault();go(active-1)}else if(ev.key==='Home'){ev.preventDefault();go(0)}else if(ev.key==='End'){ev.preventDefault();go(scenes.length-1)}});
const cv=document.getElementById('vortex'),ctx=cv.getContext('2d'),leaf=new Image();leaf.src='assets/cutouts/petal-3.png';let w=0,h=0,dpr=1,particles=[],vortexStart=0;
function resizeVortex(){w=stage.clientWidth;h=stage.clientHeight;dpr=Math.min(window.devicePixelRatio||1,1.5);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
resizeVortex();
function clearVortex(){particles=[];if(ctx)ctx.clearRect(0,0,w,h)}
function beginVortex(){
 clearVortex();if(reduced.matches)return;vortexStart=performance.now();
 const a=rng(861+Math.floor(vortexStart)),n=mobile.matches?36:65;
 for(let i=0;i<n;i++)particles.push({start:.25+a()*2.95,life:1.1+a()*1.5,r:14+a()*Math.min(w*.22,h*.28),angle:a()*Math.PI*2,lift:25+a()*Math.min(h*.38,185),size:i%6===0?7+a()*12:1+a()*4,leaf:i%6===0,phase:a()*6,spin:1.7+a()*2.8});
}
function drawVortex(now){
 if(!particles.length)return;const elapsed=(now-vortexStart)/1000;ctx.clearRect(0,0,w,h);
 if(elapsed>4.7){clearVortex();return}
 const cx=w*.5,cy=h*(innerHeight>innerWidth*1.1?.80:.73),acc=Math.sin(Math.min(1,elapsed/4.7)*Math.PI);
 for(const p of particles){
  const age=elapsed-p.start;if(age<0||age>p.life)continue;
  const life=age/p.life,angle=p.angle+age*p.spin*(1+.8*acc),r=p.r*(.46+life*.95);
  const lift=p.lift*Math.sin(life*Math.PI)*(.6+.4*acc);
  const x=p.leaf?cx-r+life*(2*r+w*.22):cx+Math.cos(angle)*r;
  const y=cy+Math.sin(angle)*r*.26-lift+8*life;
  const alpha=Math.sin(life*Math.PI)*.58*Math.min(1,(4.7-elapsed)/.45);
  ctx.save();ctx.globalAlpha=Math.max(0,alpha);ctx.translate(x,y);ctx.rotate(angle+p.phase);
  if(p.leaf && leaf.complete&&leaf.naturalWidth)ctx.drawImage(leaf,-p.size,-p.size*.48,p.size*2,p.size);
  else{ctx.fillStyle=p.leaf?'#c19a42':'#ad8851';ctx.beginPath();ctx.ellipse(0,0,p.size,p.size*.55,0,0,Math.PI*2);ctx.fill()}
  ctx.restore();
 }
}
// Sample the original artwork and the shaped Marathi text at their final positions.
// Enable the cover cue when the WAV is available by setting data-sound on the cover.
const coverSound=new Audio();
if(scenes[0].dataset.sound)coverSound.src=scenes[0].dataset.sound;
coverSound.preload='auto';
coverSound.volume=.46;
let soundAttempt=0;
function stopCoverSound(){
 soundAttempt++;
 coverSound.pause();
 coverSound.currentTime=0;
 replay.lastChild.textContent=' Replay';
 replay.setAttribute('aria-label','Replay current animation');
}
function playCoverSound(){
 stopCoverSound();
 if(!coverSound.src||coverSound.error||document.hidden)return;
 const attempt=soundAttempt;
 coverSound.play().catch(error=>{
  if(attempt!==soundAttempt||error.name!=='NotAllowedError')return;
  replay.lastChild.textContent=' Replay with sound';
  replay.setAttribute('aria-label','Replay the Ganesh reveal with sound');
 });
}
const ganeshCanvas=stage.querySelector('.ganesh-particles');
const ganeshContext=ganeshCanvas.getContext('2d');
const ganeshSymbol=stage.querySelector('.ganesh-symbol');
const ganeshCaption=stage.querySelector('.ganesh-caption');
let ganeshDust=[];
function startGanesh(){
 playCoverSound();
 ganeshDust=[];
 if(reduced.matches||!ganeshContext||!ganeshSymbol.naturalWidth)return;
 const bounds=ganeshCanvas.getBoundingClientRect();
 const width=bounds.width,height=bounds.height;
 const density=Math.min(devicePixelRatio,2);
 ganeshCanvas.width=Math.round(width*density);
 ganeshCanvas.height=Math.round(height*density);
 ganeshContext.setTransform(density,0,0,density,0,0);
 const sample=document.createElement('canvas');
 sample.width=Math.ceil(width);
 sample.height=Math.ceil(height);
 const source=sample.getContext('2d');
 const spread=Math.min(width,height);
 const step=Math.max(2,Math.round(spread/235));
 for(const element of [ganeshSymbol,ganeshCaption]){
  const label=element===ganeshCaption;
  const box=element.getBoundingClientRect();
  const left=box.left-bounds.left,top=box.top-bounds.top;
  source.clearRect(0,0,width,height);
  if(label){
   const style=getComputedStyle(element);
   source.font=style.font;
   source.fillStyle=style.color;
   source.textAlign='center';
   source.textBaseline='middle';
   source.fillText(element.textContent,left+box.width/2,top+box.height/2);
  }else{
   source.drawImage(element,left,top,box.width,box.height);
  }
  const pixels=source.getImageData(0,0,sample.width,sample.height).data;
  for(let y=0;y<sample.height;y+=step){
   for(let x=0;x<sample.width;x+=step){
    const index=(y*sample.width+x)*4;
    if(pixels[index+3]<90)continue;
    const angle=rand()*Math.PI*2;
    const radius=spread*(.12+rand()*.52);
    ganeshDust.push({
     x,y,angle,radius,depth:rand()*1.3-.4,finish:label?3.3:2.45,
     start:(label?1:0)+rand()*.65+(x-left)/box.width*.18,
     size:step*(.7+rand()*.6),
     color:'rgb('+pixels[index]+','+pixels[index+1]+','+pixels[index+2]+')',
     gold:rand()<.32
    });
   }
  }
 }
}
function drawGanesh(elapsed){
 if(!ganeshDust.length)return;
 const width=ganeshCanvas.clientWidth,height=ganeshCanvas.clientHeight;
 ganeshContext.clearRect(0,0,width,height);
 if(elapsed>=3.35||reduced.matches){ganeshDust=[];return}
 for(const p of ganeshDust){
  const t=Math.max(0,Math.min(1,(elapsed-p.start)/1.45));
  if(t===0||elapsed>=p.finish)continue;
  const remaining=(1-t)**3;
  const perspective=1/(1-p.depth*remaining);
  const angle=p.angle+remaining*2.3;
  const x=p.x+Math.cos(angle)*p.radius*remaining*perspective;
  const y=p.y+Math.sin(angle)*p.radius*remaining*perspective;
  const size=p.size*perspective;
  ganeshContext.globalAlpha=Math.min(1,t*6)*Math.min(1,(p.finish-elapsed)*1.9);
  ganeshContext.fillStyle=p.gold&&t<.68?'#e2a32d':p.color;
  if(p.gold&&t<.68){
   ganeshContext.beginPath();
   ganeshContext.arc(x,y,size*.65,0,Math.PI*2);
   ganeshContext.fill();
  }else{
   ganeshContext.fillRect(x-size/2,y-size/2,size,size);
  }
 }
 ganeshContext.globalAlpha=1;
}
// Board growth is a four-second, registered botanical composition, after
// the 1.85-second gravity catch. Texture, ropes and all final art stay intact.
const boardCanvas=document.getElementById('board-growth'),boardCtx=boardCanvas.getContext('2d');
const boardArt=document.querySelector('.board-art'),boardSway=boardArt.parentElement;
const boardAtlas=new Image();boardAtlas.src='assets/board-growth-v2.webp';
const BW=1005,BH=573,BOARD_DROP=1850,BOARD_GROW=4000;
const boardBuffer=document.createElement('canvas');boardBuffer.width=BW;boardBuffer.height=BH;
const bufferCtx=boardBuffer.getContext('2d');
let boardAnimating=false,boardLast=-Infinity;
const ease=(x)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const clamp01=x=>Math.max(0,Math.min(1,x));
// From the rope-side roots, each asymmetric arrangement creeps outward.
// The three sunflowers open at staggered times, like time-lapse buds.
const boardPlants=[
 {x:0,y:145,w:224,h:345,rx:165,ry:218,hx:137,hy:257,delay:.23,bloom:1.05,flip:-1,radius:302},
 {x:256,y:96,w:495,h:182,rx:515,ry:211,hx:515,hy:190,delay:0,bloom:.68,flip:1,radius:260},
 {x:776,y:160,w:229,h:368,rx:852,ry:218,hx:893,hy:270,delay:.44,bloom:1.35,flip:1,radius:327}
];
function finishBoardGrowth(){boardAnimating=false;boardSway.classList.remove('growing')}
function resetBoardGrowth(){
 boardLast=-Infinity;
 if(reduced.matches||!boardCtx||!bufferCtx||!boardAtlas.complete||!boardAtlas.naturalWidth){boardSway.classList.add('growth-fallback');finishBoardGrowth();return}
 boardSway.classList.remove('growth-fallback');boardAnimating=true;boardSway.classList.add('growing');paintBoardGrowth(0,true);
}
function paintBoardGrowth(ms,force=false){
 if(!boardAnimating)return;
 if(ms>=BOARD_DROP+BOARD_GROW){finishBoardGrowth();return}
 if(!force&&ms-boardLast<(mobile.matches?31:15))return;boardLast=ms;
 const t=Math.max(0,(ms-BOARD_DROP)/1000);
 boardCtx.clearRect(0,0,BW,BH);
 boardCtx.drawImage(boardAtlas,0,0,BW,BH,0,0,BW,BH);
 if(t<=0)return;
 for(const p of boardPlants){
  const q=clamp01((t-p.delay)/(3.52-p.delay)),grow=ease(q);
  if(q>0){
   // The moving soft front follows the branching growth from the hidden root.
   // Compress the first unfurl, then extend outward, without scaling the wood.
   bufferCtx.clearRect(0,0,BW,BH);
   bufferCtx.save();bufferCtx.translate(p.rx,p.ry);
   const fold=1-.22*(1-grow),curl=p.flip*(-.12*(1-grow)+.028*Math.sin(q*Math.PI*2)*(1-grow));
   bufferCtx.rotate(curl);bufferCtx.scale(fold,.72+.28*grow);
   bufferCtx.drawImage(boardAtlas,p.x,BH+p.y,p.w,p.h,p.x-p.rx,p.y-p.ry,p.w,p.h);
   bufferCtx.restore();
   bufferCtx.save();bufferCtx.globalCompositeOperation='destination-in';
   const r=Math.max(2,p.radius*(.06+.98*grow));
   const g=bufferCtx.createRadialGradient(p.rx,p.ry,Math.max(0,r-29),p.rx,p.ry,r);
   g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');
   bufferCtx.fillStyle=g;bufferCtx.fillRect(0,0,BW,BH);bufferCtx.restore();
   boardCtx.save();boardCtx.globalAlpha=ease(q*5);boardCtx.drawImage(boardBuffer,0,0);boardCtx.restore();
  }
  const b=clamp01((t-p.bloom)/1.82);
  if(b>0){
   // Petals unfurl from the stem, move forward over the top edge and settle.
   const k=ease(b),overshoot=.055*Math.sin(b*Math.PI*2)*Math.sin(b*Math.PI);
   const x=p.rx+(p.hx-p.rx)*k,y=p.ry+(p.hy-p.ry)*k;
   boardCtx.save();boardCtx.translate(x,y+13*(1-k));
   boardCtx.rotate(p.flip*(-.38*(1-k)+.055*Math.sin(b*Math.PI*2)*(1-k)));
   boardCtx.scale(.08+.92*k+overshoot,.045+.955*k+overshoot);
   boardCtx.globalAlpha=ease(b*3);
   boardCtx.drawImage(boardAtlas,p.x,2*BH+p.y,p.w,p.h,p.x-p.hx,p.y-p.hy,p.w,p.h);
   boardCtx.restore();
  }
 }
 // Blend only at the end to the exact original supplied artwork.
 const settle=ease((t-3.52)/.48);
 if(settle>0&&boardArt.complete&&boardArt.naturalWidth){
  boardCtx.save();boardCtx.globalAlpha=settle;boardCtx.drawImage(boardArt,0,0,BW,BH);boardCtx.restore()
 }
}
// Rendered turntable fallback is made from the same physical GLB (not the
// previous illustration). It is ready even on devices without WebGL 2.
const renderSlot=document.querySelector('.sign-position'),renderCanvas=renderSlot.querySelector('.sign3d-turntable');
const renderCtx=renderCanvas.getContext('2d'),framesAtlas=new Image(),frontRender=new Image();
const renderedSign={active:false,ready:false,frontReady:false,loading:false,start:0,last:-Infinity,final:false,w:0,h:0};
const signAngles=[[0,0],[.32,18],[.92,130],[1.932,330],[2.944,530],[3.818,680],[4.324,720],[4.6,720]];
function renderedAngle(t){for(let i=1;i<signAngles.length;i++){const a=signAngles[i-1],b=signAngles[i];if(t<=b[0]){let u=Math.max(0,(t-a[0])/(b[0]-a[0]));if(i===1)u*=u;else if(i===6)u=1-(1-u)*(1-u);return a[1]+(b[1]-a[1])*u}}return 720}
async function prepareRenderedSign(){
 if(renderedSign.loading)return;renderedSign.loading=true;
 framesAtlas.src='assets/sign3d/turntable.webp';frontRender.src='assets/sign3d/front.webp';
 try{await Promise.all([framesAtlas.decode(),frontRender.decode().then(()=>{renderedSign.frontReady=true})]);renderedSign.ready=true;renderCanvas.dataset.model='rendered-ready';if(active===vortexScene&&!renderedSign.active&&!renderSlot.classList.contains('model3d-active')&&performance.now()-sceneEntered<1100)startRenderedSign(sceneEntered)}
 catch{renderCanvas.dataset.model='unavailable'}
}
function startRenderedSign(start){if((!renderedSign.ready&&!(renderedSign.frontReady&&performance.now()-start>=5500))||!renderCtx)return false;renderedSign.active=true;renderedSign.start=start;renderedSign.last=-Infinity;renderedSign.final=false;renderSlot.classList.add('model3d-active','rendered-sign-active');drawRenderedSign(performance.now(),true);return true}
function leaveRenderedSign(){if(!renderedSign.active)return;renderedSign.active=false;renderSlot.classList.remove('rendered-sign-active','model3d-active')}
function enterSignScene(start){
 leaveRenderedSign();if(sign3d?.status()==='ready'){sign3d.enter(start);return}
 if(startRenderedSign(start))return;
 prepareRenderedSign();prepareSign3D();
}
function drawRenderedSign(now,force=false){
 if(!renderedSign.active)return;
 const t=reduced.matches?5.7:Math.max(0,(now-renderedSign.start)/1000);
 const bounds=renderSlot.getBoundingClientRect(),w=bounds.width,h=bounds.height;
 if(w<2||h<2)return;
 const resized=Math.abs(w-renderedSign.w)>.5||Math.abs(h-renderedSign.h)>.5;
 if(!force&&!resized&&renderedSign.final)return;
 if(!force&&!resized&&now-renderedSign.last<31)return;
 renderedSign.last=now;
 if(resized||force){const ratio=Math.min(devicePixelRatio||1,mobile.matches?1.6:1.8);renderCanvas.width=Math.round(w*ratio);renderCanvas.height=Math.round(h*ratio);renderCtx.setTransform(ratio,0,0,ratio,0,0);renderedSign.w=w;renderedSign.h=h}
 renderCtx.clearRect(0,0,w,h);
 const portrait=innerHeight>innerWidth*1.1,cut=portrait?1:.735,baseW=760,baseH=980;
 const scale=Math.min(w/baseW,h/(baseH*cut)),dw=baseW*scale,dh=baseH*cut*scale,dx=(w-dw)/2,dy=h-dh,fullHeight=baseH*scale;
 if(t<4.6){
   const frame=((Math.round(renderedAngle(t)/12)%30)+30)%30;const x=(frame%6)*288,y=Math.floor(frame/6)*372;
   renderCtx.drawImage(framesAtlas,x,y,288,372*cut,dx,dy,dw,dh);
 }else{
   renderCtx.drawImage(frontRender,0,0,frontRender.naturalWidth,frontRender.naturalHeight*cut,dx,dy,dw,dh);
   const a=reduced.matches?1:Math.max(0,Math.min(1,(t-4.65)/.85));
   if(a>0){renderCtx.save();renderCtx.globalAlpha=a*a*(3-2*a);renderCtx.textAlign='center';renderCtx.textBaseline='middle';renderCtx.fillStyle='#593615';
    const labels=[['.groom-sign',.49,.222,.267],['.bride-sign',.465,.380,.422]];
    for(const [cls,x,yp,yn] of labels){const el=renderSlot.querySelector(cls);renderCtx.font='600 '+Math.round(dw*.030)+'px "Noto Serif Devanagari",serif';renderCtx.fillText(el.querySelector('small').textContent,dx+dw*x,dy+fullHeight*yp,dw*.60);
    renderCtx.font='400 '+Math.round(dw*.085)+'px "Yatra One","Noto Serif Devanagari",serif';renderCtx.fillText(el.querySelector('h2').textContent,dx+dw*x,dy+fullHeight*yn,dw*.60);}
    renderCtx.restore();
   }
   if(a>=1)renderedSign.final=true;
 }
}
function tick(now){
 if(!document.hidden&&ready){
  const st=states[active];if(st?.ready){const t=Math.max(0,now-sceneEntered-(active===boardScene&&boardSway.classList.contains('growth-fallback')?1600:inkStarts[active]));window.Template3Ink?.setProgress(st,reduced.matches?1:Math.min(1,t/Number(st.el.dataset.duration||2000)))}
  if(active===0)drawGanesh((now-sceneEntered)/1000);
  if(active===vortexScene){drawVortex(now);if(renderedSign.active)drawRenderedSign(now);else if(sign3d?.status()==='failed'&&renderedSign.ready)startRenderedSign(sceneEntered);else sign3d?.frame(now);}
  if(active===boardScene&&boardAnimating)paintBoardGrowth(now-sceneEntered);
 }
 raf=requestAnimationFrame(tick);
}
// Shut the loading gate only when the backdrop and first board have loaded,
// or allow navigation after a bounded slow-network wait. Broken images never flash.
async function boot(){
 const critical=[...document.querySelectorAll('.board-art,.ganesh-symbol'),boardAtlas].map(im=>im.decode?.().catch(()=>{})||Promise.resolve());
 const bg=new Image();bg.src='assets/cutouts/watercolor.jpg';critical.push(bg.decode?.().catch(()=>{})||Promise.resolve());
 if(document.fonts)critical.push(document.fonts.load('600 28px "Noto Serif Devanagari"',ganeshCaption.textContent).catch(()=>{}));
 if(coverSound.src&&coverSound.readyState<3&&!coverSound.error){
  critical.push(new Promise(resolve=>{
   coverSound.addEventListener('canplay',resolve,{once:true});
   coverSound.addEventListener('error',resolve,{once:true});
   setTimeout(resolve,1200);
  }));
 }
 await Promise.race([Promise.all(critical),new Promise(r=>setTimeout(r,6500))]);
 scenes[0].classList.remove('active');void scenes[0].offsetWidth;sceneEntered=performance.now();scenes[0].classList.add('active');
 startGanesh();refresh();fitCopy();document.documentElement.classList.remove('loading');loader.classList.add('finished');ready=true;requestAnimationFrame(tick);prepareRenderedSign();setTimeout(prepareSign3D,500);
}
boot();
})();
