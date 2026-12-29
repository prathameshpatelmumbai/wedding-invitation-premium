(() => {
'use strict';
const stage=document.getElementById('stage'),scenes=[...document.querySelectorAll('.scene')],dots=document.getElementById('dots'),auto=document.getElementById('autoplay'),liveEventButton=document.getElementById('live-events'),loader=document.getElementById('loader');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:820px), (pointer:coarse)');
const garden=stage.querySelector('.garden'),airBack=stage.querySelector('.air-back'),airFront=stage.querySelector('.air-front');
const phoneViewport=matchMedia('(max-width:820px) and (max-aspect-ratio:1/1), (hover:none) and (pointer:coarse) and (max-height:480px)');
const stableRender=true;
function preferLiveSign(){
 const touchPhone=navigator.userAgentData?.mobile===true||
   (navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<850);
 return !touchPhone&&!phoneViewport.matches&&(navigator.hardwareConcurrency||4)>2&&(navigator.deviceMemory||4)>2;
}
function stopArtSelection(e){
 if(!e.target?.closest?.('a,button,input,textarea,select')&&e.target?.closest?.('#stage')){
  if(e.cancelable)e.preventDefault();
 }
}
document.addEventListener('selectstart',stopArtSelection);
document.addEventListener('dragstart',stopArtSelection);
document.addEventListener('contextmenu',stopArtSelection);
document.addEventListener('pointerdown',e=>{
 if(e.target?.closest?.('#stage')&&!e.target.closest('a,button,input,textarea,select'))document.getSelection?.()?.removeAllRanges();
},{passive:true});
document.querySelectorAll('#stage img').forEach(im=>im.setAttribute('draggable','false'));
let visualStride=1,frameLast=0,frameMs=16.7,frameCount=0,slowWindows=0;
let sign3d=null,sign3dPromise=null;
function prepareSign3D(){
 // Safari's WebGL material/context path can flash blue and retain GPU memory
 // after leaving the sign chapter. Phones always use the actual GLB's
 // pre-rendered, color-correct 360-degree turntable instead.
 if(!preferLiveSign()){document.querySelector('.sign3d-canvas').dataset.model='safe-turntable';return Promise.resolve(null)}

 if(!sign3dPromise){
 const canvas=document.querySelector(".sign3d-canvas");
 try{if(!canvas.getContext("webgl2",{alpha:true,antialias:!mobile.matches,powerPreference:"low-power",premultipliedAlpha:true,failIfMajorPerformanceCaveat:true})){canvas.dataset.model="fallback";sign3dPromise=Promise.resolve(null);return sign3dPromise;}}catch{canvas.dataset.model="fallback";sign3dPromise=Promise.resolve(null);return sign3dPromise;}
 sign3dPromise=import("./assets/sign3d/sign-renderer.mjs?v=60").then(m=>{sign3d=m;if(active===vortexScene&&!renderedSign.active&&m.status()==='ready'&&performance.now()-sceneEntered<750)m.enter(sceneEntered);return m;}).catch(()=>null)}
 return sign3dPromise;
}
let active=0,ready=false,playing=false,timer=0,sceneEntered=0,raf=0,lastWheel=0,swipe=null,states=[],boardInkStates=[];
let pendingChapter=null,departingScene=-1,departureTimer=0;
let wheelAt=-Infinity,wheelUsed=false,wheelAmount=0,wheelDir=0,liveDialogOpen=false;
function navigationBase(){return pendingChapter??groomBurst?.target??haldiExit?.target??portraitTransfer?.target??signExit?.target??active}
function finishDeparture(){
 clearTimeout(departureTimer);
 const old=departingScene;if(old<0)return;departingScene=-1;
 const sc=scenes[old];sc.classList.remove('active','soft-departure','pan-landing','pan-approach','world-settled','portrait-transferred');
 if(old===active)return;
 if(portraitInks.has(old)){
  if(mobilePortraitState?.index===old){clearPhoneDirectDust();mobilePortraitState=null}
  for(const c of sc.querySelectorAll('.portrait-reveal,.portrait-bloom-canvas'))c.width=c.height=1;
  sc.classList.remove('portrait-mobile-live','portrait-pixel-forming','portrait-petal-forming','portrait-petal-complete');
  portraitRevealState=null;
 }
 if(old===0)clearGanesh();
 if(isSpiralCeremony(old))clearHaldi(old);
 if(old===mangalIndex)releaseMangal();
 if(old===eventIndex)releaseFrameGlint(old);
 if(old===vortexScene){clearVortex();sign3d?.leave();leaveRenderedSign();releaseHDSign()}
}
function beginDeparture(old){
 finishDeparture();departingScene=old;
 scenes[old].classList.add('soft-departure');
 departureTimer=setTimeout(finishDeparture,610);
}
let boardPan=null, signExit=null, portraitTransfer=null, portraitRevealState=null, portraitHandoff=-1, portraitHandoffAngle=0, portraitHandoffArt=null;
const portraitInks=new Map();
const PAN_MS=2400, WORLD_GAP=1.18, PAN_SETTLED_AGE=5700;
let fieldPosition=0,fieldBuilt=false;
const inkStarts=[0,5850,0,900,950,5850,0,1650,0];
const haldiIndex=scenes.findIndex(scene=>scene.classList.contains("scene-haldi"));
const mangalIndex=scenes.findIndex(scene=>scene.classList.contains("scene-mangal"));
const receptionIndex=scenes.findIndex(scene=>scene.classList.contains("scene-reception"));
const thankIndex=scenes.findIndex(scene=>scene.classList.contains("scene-seven"));
const isSpiralCeremony=index=>index===haldiIndex||index===receptionIndex;
let haldiExit=null;
const boardScene=scenes.findIndex(scene=>scene.classList.contains("scene-one"));
const vortexScene=scenes.findIndex(scene=>scene.contains(document.getElementById("vortex")));
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>0)/4294967296};
const rand=Math.random;
const canvasRatio=(w,h,ideal=1.15)=>Math.max(.55,Math.min(devicePixelRatio||1,ideal,Math.sqrt(1450000/Math.max(1,w*h))));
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
 plant.className='garden-tile';plant.dataset.species=name;plant.dataset.gardenX=String(x);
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
 if(stableRender){
  // Identical complete plant sprite, one rooted sway instead of up to
  // five individually composited GPU textures per flower.
  plant.classList.add('phone-whole-plant');
  plant.append(makeImg('assets/cutouts/'+name+'.png','plant-part'));
  return plant;
 }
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
 for(const [i,plant] of plants.entries()){const el=makePlant(...plant);if([3,5,9,18,23,25].includes(i))el.classList.add('mobile-garden-thin');garden.append(el)}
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
  if([54.4,70.5].includes(x))plant.classList.add('mobile-garden-thin');
  if(behind)plant.style.zIndex='-1';
  garden.append(plant);
 }
 // A few taller, fully rooted sunflower silhouettes in the back layer.
 // Whole plants share the existing garden's pivot, motion and ground line.
 for(const [name,x,height] of [['stem-3',30,116],['stem-1',49,135],['stem-2',73,120]]){
  const el=makePlant(name,x,height);el.classList.add('mobile-tall-garden','garden-depth-far');el.style.zIndex='-2';garden.append(el);
 }
}
// A single continuous garden extends into the next location. Existing
// plants retain their original position, wind seed and height. New plants
// use the same sprites but are arranged asymmetrically beyond the old view.
function prepareTravelField(){
 if(fieldBuilt)return;fieldBuilt=true;
 const original=[...garden.querySelectorAll('.garden-tile')];
 original.forEach((el,i)=>{
  el.classList.add('garden-origin');
  if(i<9||(i>=16&&i<=20))el.classList.add('garden-depth-far');
 });
 const extension=[
  ['bud-2',103,67,1],['bud-1',112,83,1],['bud-2',120,57,1],['bud-1',135,72,1],
  ['bud-2',145,67,1],['bud-1',157,88,1],['bud-2',168,65,1],['bud-1',181,76,1],
  ['bud-2',193,64,1],['bud-1',205,71,1],['bud-2',217,83,1],
  ['leaf',107,38,1],['leaf',126,45,1],['leaf',151,36,1],['leaf',174,41,1],
  ['leaf',197,42,1],['leaf',219,39,1],
  ['stem-1',101,84,0],['stem-3',109,63,0],['stem-2',121,91,0],['stem-1',132,66,0],
  ['stem-3',142,78,0],['stem-2',154,91,0],['stem-1',166,64,0],['stem-3',178,85,0],
  ['stem-2',190,68,0],['stem-1',201,95,0],['stem-3',213,72,0],['stem-2',224,91,0],
  ['stem-1',236,81,0],['stem-3',246,66,0],
  ['bloom-4',105,31,0],['mini-bloom',117,26,0],['bloom-1',128,39,0],['mini-bloom',138,22,0],
  ['bloom-4',149,36,0],['mini-bloom',160,26,0],['bloom-1',174,37,0],['mini-bloom',184,24,0],
  ['bloom-4',195,40,0],['mini-bloom',208,24,0],['bloom-1',220,33,0],['mini-bloom',232,25,0],
  ['bloom-4',240,31,0],['mini-bloom',250,24,0],
  ['stem-3',147,61,0],['stem-2',162,66,0],['stem-1',184,70,0],
  ['stem-2',196,72,0],['stem-3',216,67,0],['stem-2',230,65,0],
  ['bloom-1',155,27,0],['mini-bloom',169,24,0],['bloom-4',182,30,0],
  ['mini-bloom',190,33,0],['bloom-1',199,38,0],['mini-bloom',215,26,0],
  ['bloom-4',227,31,0],['bloom-1',244,31,0]
 ];
 for(const [i,[name,x,h,far]] of extension.entries()){
  const el=makePlant(name,x,h);el.classList.add('garden-extension');
  if(far)el.classList.add('garden-depth-far');
  if(i>=45||[2,4,6,8,11,13,15,32,34,36,38,40,42,44].includes(i))el.classList.add('mobile-garden-thin');
  garden.append(el);
 }
 // Same three grounded back-layer plants in the second camera location.
 for(const [name,x,h] of [['stem-2',139,119],['stem-1',159,134],['stem-3',183,121]]){
  const el=makePlant(name,x,h);el.classList.add('garden-extension','garden-depth-far','mobile-tall-garden');el.style.zIndex='-2';garden.append(el);
 }
}
// Camera coordinates, shared between the anchored world and parallax
// planes. Near blooms move faster than distant buds; the backdrop drifts
// much less. No layer wraps or teleports while the camera is travelling.
const worldLayer=stage.querySelector('.scenes');
function projectField(p,inMotion=false){
 p=Math.max(0,Math.min(1,p));fieldPosition=p;
 const w=stage.clientWidth;
 stage.style.setProperty('--garden-camera-x',(-1.40*w*p).toFixed(2)+'px');
 stage.style.setProperty('--garden-depth-comp',(.32*w*p).toFixed(2)+'px');
 stage.style.setProperty('--paper-camera-x',(-.055*w*p).toFixed(2)+'px');
 stage.style.setProperty('--paper-camera-scale',(1+.14*p).toFixed(4));
 if(inMotion){
  const bob=-2.6*Math.sin(Math.PI*p);
  worldLayer.style.transform='translate3d('+(-WORLD_GAP*w*p).toFixed(2)+'px,'+bob.toFixed(2)+'px,0)';
  stage.dataset.cameraProgress=p.toFixed(3);
 }
 stage.classList.toggle('travel-field',p>0||inMotion);
 stage.classList.toggle('field-landed',p>=.999&&!inMotion);
 if(stableRender){
  // Stop offscreen sprites in the continuous field from retaining layers.
  for(const el of garden.children){
   const x=Number(el.dataset.gardenX);
   const offset=el.classList.contains('garden-depth-far')?108:140;
   el.classList.toggle('phone-field-outside',!inMotion&&(x-p*offset< -19||x-p*offset>119));
  }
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
 // Additional lightweight petals only on phone-sized portrait displays (or
 // a touch phone turned landscape). Desktop preserves every existing layer.
 let phonePetalsMade=false;
 function makePhonePetals(){
  if(!phoneViewport.matches||phonePetalsMade)return;phonePetalsMade=true;
  const random=rng(480128),count=12;
  // Two edge streams and staggered middle/background lanes keep the motion
  // continuous from left to right; additional petals never cover the copy.
  for(let i=0;i<count;i++){
   const im=makeImg('assets/cutouts/petal-'+(1+(i*3+4)%18)+'.png','leaf-fly mobile-flow-petal');
   const edge=i<2,front=edge,top=edge?(i===0?8:82):9+((i-2)*7.9)%76;
   const duration=10.5+random()*6;
   const props={top:(top+random()*4)+'%',size:(15+random()*13)+'px',time:duration+'s',
    lag:(-duration*(i+random())/count)+'s',alpha:.42+random()*.27,r:(random()*360)+'deg',
    turn:((i%2?-1:1)*(170+random()*160))+'deg',lift:((i%2?-1:1)*(2.5+random()*4))+'dvh',drift:((random()-.5)*9)+'dvh'};
   for(const [key,value] of Object.entries(props))im.style.setProperty('--'+key,value);
   (front?airFront:airBack).append(im);
  }
 }
 makePhonePetals();phoneViewport.addEventListener?.('change',makePhonePetals);
 for(let i=0;i<(mobile.matches?7:12);i++){
  const im=makeImg('assets/cutouts/petal-'+(1+i%18)+'.png','leaf-fly ceremony-extra-petal'),dur=10+i*.7;
  const props={top:(i%2===0?7+i*1.4:69+i*1.3)+'%',size:(mobile.matches?22+i%4*5:32+i%5*8)+'px',time:dur+'s',lag:-dur*(i+.3)/(mobile.matches?7:12)+'s',alpha:.62,r:(i*73)+'deg',turn:(i%2?1:-1)*230+'deg',lift:'5dvh',drift:'6dvh'};
  for(const [k,v] of Object.entries(props))im.style.setProperty('--'+k,v);
  (i%3===0?airFront:airBack).append(im);
 }
 // A handful of additional background petals along the open edges of Frame 3.
 for(let i=0;i<(mobile.matches?4:6);i++){
  const im=makeImg('assets/cutouts/petal-'+(2+i*2)+'.png','leaf-fly sign-extra-petal');
  const duration=12+i*1.55;
  const props={top:(i%2===0?7+i*1.1:80+i*.8)+'%',size:(mobile.matches?22+i*2:32+i*3)+'px',
   time:duration+'s',lag:-duration*(.11+i*.14)+'s',alpha:.57+i*.035,r:(i*61)+'deg',turn:(i%2?-1:1)*220+'deg',lift:'4dvh',drift:'2dvh'};
  for(const [k,v] of Object.entries(props))im.style.setProperty('--'+k,v);
  airBack.append(im);
 }
let resizeId;window.addEventListener('resize',()=>{clearTimeout(resizeId);resizeId=setTimeout(()=>{makeGarden();fitCopy();resizeVortex();refreshGaneshLayout();refreshHaldi();projectField(fieldPosition,!!boardPan);if(portraitRevealState&&!portraitRevealState.complete)portraitRevealState=null},100)});
document.querySelectorAll('img').forEach(im=>{im.addEventListener('error',()=>im.classList.add('missing'));if(im.complete&&!im.naturalWidth)im.classList.add('missing')});
scenes.forEach((scene,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',scene.dataset.title);b.addEventListener('click',()=>go(i));dots.append(b)});
function mountInks(){
 states.forEach(s=>window.Template3Ink?.dispose(s));
 states=scenes.map(sc=>sc.classList.contains("scene-one")||sc.classList.contains("portrait-scene")?null:window.Template3Ink?.mount(sc.querySelector('.ink'))||null);
 for(const [i,sc] of scenes.entries())if(sc.classList.contains('portrait-scene')){
  portraitInks.set(i,[...sc.querySelectorAll('.ink[data-portrait-line]')].map(el=>window.Template3Ink?.mount(el)).filter(Boolean));
 }
}
mountInks();
// Fit event details only within the intended artwork aperture. The letter
// canvases remain native-resolution while their complete containers scale.
function fitMangalCopy(){
 const sc=scenes[mangalIndex],copy=sc?.querySelector('.mangal-content'),address=copy?.querySelector('.mangal-address');
 if(!copy||!address||!copy.clientHeight)return;
 const title=copy.querySelector('.mangal-title-block'),dates=copy.querySelector('.mangal-dates'),
  venue=copy.querySelector('.mangal-venue'),label=venue.querySelector('.mangal-venue-label');
 const px=value=>parseFloat(value)||0;
 const outer=el=>{const c=getComputedStyle(el);return el.offsetHeight+px(c.marginTop)+px(c.marginBottom)};
 const need=()=>{const c=getComputedStyle(copy),v=getComputedStyle(venue);
  return outer(title)+outer(dates)+outer(label)+address.scrollHeight+px(v.gap)+px(v.marginTop)+px(v.marginBottom)+px(c.rowGap)*2};
 const room=()=>{const c=getComputedStyle(copy);return copy.clientHeight-px(c.paddingTop)-px(c.paddingBottom)};
 copy.classList.remove('mangal-dense');copy.style.setProperty('--mangal-fit','1');
 if(need()>room()+1){
  copy.classList.add('mangal-dense');
  for(const scale of [.96,.92,.88]){if(need()<=room()+1)break;copy.style.setProperty('--mangal-fit',String(scale))}
 }
 const scroll=address.scrollHeight>address.clientHeight+2;
 address.classList.toggle('venue-scrollable',scroll);
 if(scroll){address.tabIndex=0;address.setAttribute('role','region');address.setAttribute('aria-label','पूर्ण पत्ता')}
 else{address.removeAttribute('tabindex');address.removeAttribute('role');address.removeAttribute('aria-label')}
 copy.dataset.fitScale=copy.style.getPropertyValue('--mangal-fit');copy.dataset.addressScrollable=String(scroll);
}

function fitCopy(){
 fitMangalCopy();
 for(const el of document.querySelectorAll('.scene.active .geo-copy,.scene.active .wreath-copy')){
  const p=el.parentElement;
  if(!p||!p.clientWidth)continue;

  // A measured inner wrap avoids applying an independent scale to the border.
  const maxH=el.clientHeight,maxW=el.clientWidth;
  const children=[...el.children];
  const engagement=el.classList.contains('engagement-copy');
  const sum=children.reduce((n,c)=>{const css=engagement?getComputedStyle(c):null;return n+c.offsetHeight+(css?(parseFloat(css.marginTop)||0)+(parseFloat(css.marginBottom)||0):0)},0)+Math.max(0,children.length-1)*parseFloat(getComputedStyle(el).rowGap||0);
  const wide=Math.max(...children.map(c=>Math.max(c.scrollWidth,c.offsetWidth)),1);
  const scale=Math.min(1,maxH/Math.max(sum,1),maxW/wide);
  const val=Math.max(.45,scale).toFixed(3);if(el.style.getPropertyValue('--content-fit')!==val)el.style.setProperty('--content-fit',val);
 }
}
let fitPending=false;
const fitObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!fitPending){fitPending=true;requestAnimationFrame(()=>{fitPending=false;fitCopy()})}}):null;
if(fitObserver)document.querySelectorAll('.geo-copy,.wreath-copy,.ink').forEach(el=>fitObserver.observe(el));
document.fonts?.ready.then(fitCopy);
function refresh(){
 stage.classList.toggle('cover-active',active===0);
 stage.classList.toggle('board-active',active===boardScene);
 stage.classList.toggle('sign-active',active===vortexScene);
 stage.classList.toggle('portrait-active',portraitInks.has(active));
 stage.classList.toggle('ceremony-active',active===eventIndex||active===haldiIndex||active===mangalIndex||active===receptionIndex);
 stage.classList.toggle('mangal-active',active===mangalIndex);
 [...dots.children].forEach((b,i)=>{b.classList.toggle('active',i===active);if(i===active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
}
// Autoplay is synchronized to the finite reveal of each chapter, not
// an arbitrary 8/11-second interval. Continuous breezes and metal
// reflections never hold up the next chapter.
const AUTO_REVEAL_MS=[6850,7690,5100,6250,6250,9000,8500,9600,8500,6850];
const AUTO_SETTLE_MS=[650,650,650,650,650,850,850,1100,850,650];
let actionInteracting=false;
function autoDeadline(index){
 let ms=AUTO_REVEAL_MS[index]||8000;
 if(reduced.matches)return 850;
 if(isSpiralCeremony(index)&&matchMedia('(max-aspect-ratio:11/10)').matches)ms=8500;
 if(portraitInks.has(index)&&mobilePortraitState?.index===index)ms+=Math.max(0,mobilePortraitState.sketchStart||0)*1000;
 return ms;
}
function finiteRevealComplete(index){
 if(reduced.matches)return true;
 if(index===0)return ganeshIntro.style.transform==='scale(1)'||scenes[0].classList.contains('ganesh-static');
 if(index===boardScene)return boardInkStates.every(st=>!st.ready||st.progress>=.995);
 if(index===vortexScene)return !renderedSign.active||renderCanvas.dataset.nameOpacity==='1.000';
 if(portraitInks.has(index))return scenes[index].classList.contains('portrait-revealed')&&(portraitInks.get(index)||[]).every(st=>!st.ready||st.progress>=.995);
 if(index===eventIndex)return eventDone&&(engagementFormed||states[eventIndex]?.el?.classList.contains('ink-fallback'));
 if(isSpiralCeremony(index))return scenes[index].classList.contains('haldi-static')||scenes[index].dataset.spiralProgress==='1.000';
 if(index===mangalIndex)return mangalDone;
 if(index===thankIndex)return scenes[thankIndex].classList.contains('thank-dissolved')&&!groomBurst;
 return true;
}
function startTimer(){
 clearTimeout(timer);
 if(liveDialogOpen||!playing||document.hidden||boardPan||signExit||portraitTransfer||groomBurst||haldiExit)return;
 const index=active,entered=sceneEntered,minimum=performance.now()+550;
 const total=()=>autoDeadline(index)+(reduced.matches?1100:AUTO_SETTLE_MS[index]);
 stage.dataset.autoplayRevealMs=String(Math.round(autoDeadline(index)));
 stage.dataset.autoplayTargetMs=String(Math.round(total()));
 function advance(){
  if(liveDialogOpen||!playing||document.hidden||index!==active||entered!==sceneEntered)return;
  if(boardPan||signExit||portraitTransfer||groomBurst||haldiExit)return;
  const now=performance.now(),elapsed=now-entered,remaining=Math.max(minimum-now,total()-elapsed);
  if(remaining>0){timer=setTimeout(advance,Math.max(60,remaining));return}
  if(index===mangalIndex&&actionInteracting){timer=setTimeout(advance,250);return}
  // Slow asset/font preparation gets a short bounded grace period.
  if(!finiteRevealComplete(index)&&elapsed<total()+2500){timer=setTimeout(advance,150);return}
  if(index===scenes.length-1){setPlay(false);return}
  go(index+1);
 }
 timer=setTimeout(advance,Math.max(550,total()-(performance.now()-entered)));
}
function setPlay(value){playing=value;auto.setAttribute('aria-pressed',String(value));auto.innerHTML=value?'<span>Ⅱ</span> Pause':'<span>▶</span> Autoplay';startTimer()}
// The board and the sign stand at two fixed locations in one world plane.
// The viewport camera, not either decoration, translates through the field.
function travelBetweenBoardAndSign(reverse=false){
 prepareTravelField();
 const board=scenes[boardScene],sign=scenes[vortexScene],outgoing=reverse?sign:board,incoming=reverse?board:sign;
 const began=performance.now(),oldEntered=sceneEntered;
 clearTimeout(timer);
 board.classList.remove('pan-cleared');sign.classList.remove('pan-cleared');
 board.classList.add('world-member');sign.classList.add('world-member','world-sign');
 if(!reverse){sign.classList.remove('pan-landing','pan-approach','sign-dissolved');}
 stage.classList.add('board-camera-pan');worldLayer.classList.add('travel-world');
 projectField(reverse?1:0,true);
 if(reverse){
  board.classList.add('world-settled');
  board.classList.add('active');
  active=boardScene;sceneEntered=began-8000;
  resetBoardGrowth();
  for(const state of boardInkStates)window.Template3Ink?.setProgress(state,1);
 }else{
  sign.classList.add('active');
  active=vortexScene;sceneEntered=began;
  stopCoverSound();beginVortex();enterSignScene(sceneEntered);
 }
 boardPan={outgoing,incoming,board,sign,reverse,start:began,boardEntered:reverse?sceneEntered:oldEntered,signEntered:reverse?oldEntered:sceneEntered};
 refresh();fitCopy();
}
function finishTravel(){
 if(!boardPan)return;
 const {outgoing,incoming,board,sign,reverse}=boardPan;
 projectField(reverse?0:1,true);
 // Removing the world transform and its fixed sign offset simultaneously
 // leaves the new location at exactly the same screen coordinates.
 outgoing.classList.remove('active','world-member','world-sign','pan-landing','pan-approach','world-settled');
 outgoing.classList.add('pan-cleared');
 incoming.classList.remove('world-member','world-sign','pan-approach');
 worldLayer.classList.remove('travel-world');worldLayer.style.transform='';
 stage.classList.remove('board-camera-pan');delete stage.dataset.cameraProgress;
 if(reverse){clearVortex();sign3d?.leave();leaveRenderedSign()}
 else {finishBoardGrowth();}
 boardPan=null;
 projectField(reverse?0:1,false);
 lastWheel=performance.now();
 startTimer();
}
function updateTravel(now){
 if(!boardPan)return;
 const t=Math.max(0,Math.min(1,(now-boardPan.start)/PAN_MS));
 // Gentle acceleration and braking provide a believable lateral dolly.
 const eased=t*t*t*(t*(t*6-15)+10);
 projectField(boardPan.reverse?1-eased:eased,true);
 if(t>=1)finishTravel();
}
function go(i,force=false,skipExit=false){
 if(!ready)return;i=Math.max(0,Math.min(scenes.length-1,i));if(boardPan||signExit||portraitTransfer||groomBurst||haldiExit){if(!force&&!skipExit)pendingChapter=i;return;}
 finishDeparture();
 if(!force&&!skipExit&&active===receptionIndex&&i===thankIndex&&!reduced.matches){
  try{if(startReceptionBurst(i))return}catch{
   groomBurst=null;signPixels.style.visibility='hidden';signPixels.width=signPixels.height=1;
   stage.classList.remove('portrait-blast-active');scenes[receptionIndex].classList.remove('reception-exiting');
  }
 }
 if(!force&&!skipExit&&active===haldiIndex&&i===mangalIndex&&!reduced.matches){try{if(startHaldiExit(i))return}catch{haldiExit=null;signPixels.style.visibility='hidden'}}
 if(!force&&!skipExit&&active===groomIndex&&i===eventIndex&&!reduced.matches){try{if(startPortraitBlast(i,false,true))return}catch(error){console.warn('Groom blast fallback',error);groomBurst=null;signPixels.style.visibility='hidden';stage.classList.remove('portrait-blast-active')}}
 if(!force&&!skipExit&&i!==active&&portraitInks.has(active)&&portraitInks.has(i)&&!reduced.matches&&startPortraitTransfer(i))return;
 if(!force&&!skipExit&&active===vortexScene&&i>vortexScene&&!reduced.matches){if(portraitInks.has(i)&&startPortraitTransfer(i,true))return;if(!stableRender&&startSignExit(i))return;}
 if(!force&&active===boardScene&&i===vortexScene&&!reduced.matches){travelBetweenBoardAndSign(false);return}
 if(!force&&active===vortexScene&&i===boardScene&&!reduced.matches){travelBetweenBoardAndSign(true);return}
 if(active===i&&!force){startTimer();return}
 // Keep the current frame alive during ordinary crossfades. Only one
 // outgoing scene may exist; rapid navigation cleans it before re-entry.
 const old=active,soft=!force&&!skipExit&&!reduced.matches;
 if(soft)beginDeparture(old);
 else{
  scenes[old].classList.remove('active','pan-landing','pan-approach','world-settled','portrait-transferred');
  if(portraitInks.has(old)){clearPhoneDirectDust();portraitRevealState=null;mobilePortraitState=null;scenes[old].classList.remove('portrait-mobile-live','portrait-pixel-forming','portrait-petal-forming','portrait-petal-complete')}
  if(old===0)clearGanesh();
  if(isSpiralCeremony(old))clearHaldi(old);
 if(old===mangalIndex)releaseMangal();
 if(old===eventIndex)releaseFrameGlint(old);
 }
 scenes[i].classList.remove('haldi-exiting','reception-exiting','thank-dissolved','pan-cleared','sign-dissolved','portrait-dissolved','portrait-revealed','portrait-transferred');
 if(force){void scenes[i].offsetWidth}
 active=i;actionInteracting=false;sceneEntered=performance.now();if(active===thankIndex)scenes[thankIndex].dataset.finaleBurst='0.000';if(active===receptionIndex)scenes[receptionIndex].dataset.receptionBurst='0.000';scenes[active].classList.add('active');
 if(portraitInks.has(active))startPortrait(active);
 if(active===eventIndex)resetEventReveal();
 if(isSpiralCeremony(active))startHaldi(active);
 if(active===mangalIndex)resetMangal();
 if(active===boardScene){prepareTravelField();projectField(0)}else if(active===0)projectField(0);else if(active===vortexScene){prepareTravelField();projectField(1);}
 if(states[active]) window.Template3Ink?.setProgress(states[active],0);
 if(active===0)startGanesh();else stopCoverSound();
 if(active===boardScene){resetBoardGrowth();prepareRenderedSign();prepareSign3D();}else finishBoardGrowth();
 if(active===vortexScene){beginVortex();enterSignScene(sceneEntered);}else if(departingScene!==vortexScene){clearVortex();sign3d?.leave();leaveRenderedSign();if(active!==0&&active!==boardScene)releaseHDSign();}
 refresh();fitCopy();startTimer();
}
scenes[0].addEventListener('click',()=>{if(active===0)go(1)});
window.WeddingLive?.mount({button:liveEventButton,onOpen:()=>{liveDialogOpen=true;clearTimeout(timer);swipe=null},onClose:()=>{liveDialogOpen=false;swipe=null;startTimer()}});auto.addEventListener('click',()=>{if(!playing&&active===scenes.length-1)go(0);setPlay(!playing)});
const mangalActionArea=scenes[mangalIndex].querySelector('.event-actions');
if(mangalActionArea){
 mangalActionArea.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')actionInteracting=true});
 mangalActionArea.addEventListener('pointerleave',()=>{actionInteracting=false});
 mangalActionArea.addEventListener('focusin',()=>{actionInteracting=true});
 mangalActionArea.addEventListener('focusout',e=>{if(!mangalActionArea.contains(e.relatedTarget))actionInteracting=false});
 mangalActionArea.addEventListener('click',()=>{if(playing)setPlay(false)});
 const dateLink=mangalActionArea.querySelector('.save-date-button');
 if(dateLink){
  const selectDate=()=>{
   dateLink.classList.add('date-selected');dateLink.querySelector('.save-date-label').textContent='दिनांक निवडला';
   dateLink.setAttribute('aria-label','दिनांक निवडला — दिनदर्शिकेत जतन करण्यासाठी पुन्हा उघडा');
  };
  try{if(sessionStorage.getItem('t6-date-opened')==='1')selectDate()}catch{}
  // The original link opens the external calendar form; the tick
  // acknowledges the guest's selection, not an unverified calendar save.
  dateLink.addEventListener('click',()=>{selectDate();try{sessionStorage.setItem('t6-date-opened','1')}catch{}});
 }
}
const venueAddress=scenes[mangalIndex].querySelector('.mangal-address');
if(venueAddress){
 let venueTouch=null;
 const pauseForVenue=()=>{if(venueAddress.classList.contains('venue-scrollable')&&playing)setPlay(false)};
 venueAddress.addEventListener('focusin',pauseForVenue);
 venueAddress.addEventListener('wheel',pauseForVenue,{passive:true});
 venueAddress.addEventListener('touchstart',e=>{if(!venueAddress.classList.contains('venue-scrollable'))return;venueTouch=e.changedTouches[0].clientY;pauseForVenue()},{passive:true});
 venueAddress.addEventListener('touchmove',e=>{if(venueTouch===null||!venueAddress.classList.contains('venue-scrollable'))return;const y=e.changedTouches[0].clientY;venueAddress.scrollTop+=venueTouch-y;venueTouch=y;if(e.cancelable)e.preventDefault()},{passive:false});
 venueAddress.addEventListener('touchend',()=>venueTouch=null,{passive:true});
 venueAddress.addEventListener('touchcancel',()=>venueTouch=null,{passive:true});
 if(typeof MutationObserver==='function')new MutationObserver(()=>requestAnimationFrame(fitMangalCopy)).observe(venueAddress,{childList:true,characterData:true,subtree:true});
}
document.addEventListener('visibilitychange',()=>{if(portraitTransfer)portraitTransfer.clockLast=performance.now();if(document.hidden){clearTimeout(timer);clearVortex();stopCoverSound()}else{if(active===vortexScene&&performance.now()-sceneEntered<4600)beginVortex();startTimer()}});
window.addEventListener('wheel',ev=>{
 if(liveDialogOpen||!ready||!ev.deltaY||ev.ctrlKey||ev.target.closest?.(".venue-scrollable"))return;ev.preventDefault();
 const now=performance.now(),dir=ev.deltaY>0?1:-1;
 if(now-wheelAt>200||dir!==wheelDir){wheelUsed=false;wheelAmount=0;wheelDir=dir}
 wheelAt=now;if(wheelUsed)return;
 wheelAmount+=Math.abs(ev.deltaY)*(ev.deltaMode===1?16:ev.deltaMode===2?stage.clientHeight:1);
 if(wheelAmount<24)return;wheelUsed=true;lastWheel=now;
 go(navigationBase()+dir);
},{passive:false});
window.addEventListener('touchstart',ev=>{if(liveDialogOpen||ev.target.closest('button:not(.scene-cover),a,.venue-scrollable'))return;const t=ev.changedTouches[0];swipe={x:t.clientX,y:t.clientY}},{passive:true});
window.addEventListener('touchend',ev=>{if(!swipe)return;const t=ev.changedTouches[0],dy=swipe.y-t.clientY,dx=swipe.x-t.clientX;swipe=null;const d=Math.abs(dy)>=Math.abs(dx)?dy:dx;if(Math.abs(d)>35)go(navigationBase()+(d>0?1:-1))},{passive:true});
window.addEventListener('touchcancel',()=>swipe=null,{passive:true});
window.addEventListener('keydown',ev=>{if(liveDialogOpen||ev.target.closest('button:not(.scene-cover),a,.venue-scrollable'))return;if(['ArrowDown','ArrowRight','PageDown',' '].includes(ev.key)){ev.preventDefault();go(navigationBase()+1)}else if(['ArrowUp','ArrowLeft','PageUp'].includes(ev.key)){ev.preventDefault();go(navigationBase()-1)}else if(ev.key==='Home'){ev.preventDefault();go(0)}else if(ev.key==='End'){ev.preventDefault();go(scenes.length-1)}});
const cv=document.getElementById('vortex'),ctx=cv.getContext('2d'),leaf=new Image();leaf.src='assets/cutouts/petal-3.png';let w=0,h=0,dpr=1,particles=[],vortexStart=0;
function resizeVortex(){w=stage.clientWidth;h=stage.clientHeight;dpr=canvasRatio(w,h,1);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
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
// Reuse Template 4's royal reveal and painting chime on the Ganesh timeline.
let coverAudio,coverOutput,coverOrigin;
function stopCoverSound(){
 if(coverOutput){
  const output=coverOutput;
  coverOutput=null;
  output.gain.setTargetAtTime(0,coverAudio.currentTime,.012);
  setTimeout(()=>output.disconnect(),100);
 }
}
function playCoverSound(){
 stopCoverSound();
 if(document.hidden)return;
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 if(!AudioEngine)return;
 coverAudio??=new AudioEngine();
 if(coverAudio.state!=='running'){
  if(ready===false&&!navigator.userActivation?.isActive){
   return;
  }
  coverAudio.resume().catch(()=>{});
 }
 coverOutput=coverAudio.createGain();
 coverOutput.gain.value=.65;
 coverOutput.connect(coverAudio.destination);
 coverOrigin=coverAudio.currentTime;
 function tone(offset,frequency,level,attack,decay,type='sine'){
  const start=coverOrigin+offset;
  const note=coverAudio.createOscillator();
  const envelope=coverAudio.createGain();
  note.type=type;
  note.frequency.value=frequency;
  envelope.gain.setValueAtTime(.0001,start);
  envelope.gain.exponentialRampToValueAtTime(level,start+attack);
  envelope.gain.exponentialRampToValueAtTime(.0001,start+decay);
  note.connect(envelope);
  envelope.connect(coverOutput);
  note.start(start);
  note.stop(start+decay+.01);
 }
 // One resonant strike at the start of the particle spiral.
 [392,493.88,587.33,783.99,987.77].forEach((pitch,i)=>{
  tone(i*.008,pitch,.045/(1+i*.35),.06,2.2,i%2?'triangle':'sine');
 });
 const finish=reduced.matches ? .45 : GANESH_REVEAL_END;
 tone(finish,1175,.032,.009,.50);
 tone(finish+.07,1760,.023,.009,.42);
 tone(finish+.14,2349,.016,.009,.35);
}
const ganeshCanvas=stage.querySelector('.ganesh-particles');
const ganeshContext=ganeshCanvas.getContext('2d');
const ganeshSymbol=stage.querySelector('.ganesh-symbol');
const ganeshCaption=stage.querySelector('.ganesh-caption');
const ganeshIntro=stage.querySelector('.ganesh-intro');
let ganeshDust=[],ganeshW=0,ganeshH=0,ganeshPivotX=0,ganeshPivotY=0;
const GANESH_REVEAL_END=5.65,GANESH_ZOOM_END=6.85;
const ganeshClamp01=t=>Math.max(0,Math.min(1,t));
const smooth01=t=>{t=ganeshClamp01(t);return t*t*(3-2*t)};
const cameraScale=t=>.70+.30*smooth01(t/GANESH_ZOOM_END);
function clearGanesh(){
 ganeshDust=[];
 if(ganeshContext)ganeshContext.clearRect(0,0,ganeshW,ganeshH);ganeshCanvas.width=ganeshCanvas.height=1;
}
function settleGanesh(){
 clearGanesh();ganeshIntro.style.transform='scale(1)';
 ganeshSymbol.style.opacity='1';ganeshCaption.style.opacity='1';
}
function fitGaneshCaption(){
 // Measure the fully shaped two lines with the approved local Darpan typeface.
 // Never split a Marathi syllable or individually animate character spans.
 ganeshCaption.style.removeProperty('--ganesh-caption-size');
 const available=Math.max(40,ganeshCaption.clientWidth-4);
 const computed=getComputedStyle(ganeshCaption);
 const defaultSize=parseFloat(computed.fontSize)||18;
 const sampler=document.createElement('canvas').getContext('2d');
 if(!sampler)return;
 sampler.font='400 '+defaultSize+'px "MR-darpan","Noto Serif Devanagari",serif';
 if('lang' in sampler)sampler.lang='mr';
 const widest=Math.max(...[...ganeshCaption.querySelectorAll('.ganesh-line')].map(line=>sampler.measureText(line.textContent).width));
 const next=Math.min(defaultSize,defaultSize*(available/Math.max(1,widest))*.98);
 ganeshCaption.style.setProperty('--ganesh-caption-size',Math.max(9,next).toFixed(2)+'px');
 // CSS has final authority, including browsers whose canvas language differs.
 const overflow=Math.max(...[...ganeshCaption.querySelectorAll('.ganesh-line')].map(line=>line.scrollWidth));
 if(overflow>available+1)ganeshCaption.style.setProperty('--ganesh-caption-size',Math.max(8,next*available/overflow*.975).toFixed(2)+'px');
}
// Shared, time-based vortex. Orbit coefficients are calculated once per wave
// per frame, rather than thousands of trigonometric operations per frame.
// The native watercolor and the fully shaped Darpan verse take over at landing.
function prepareGaneshParticles(){
 clearGanesh();
 if(reduced.matches||!ganeshContext||!ganeshSymbol.naturalWidth)return false;
 ganeshIntro.style.transform='scale(1)';
 const bounds=ganeshCanvas.getBoundingClientRect(),box=ganeshSymbol.getBoundingClientRect(),intro=ganeshIntro.getBoundingClientRect();
 const width=bounds.width,height=bounds.height;
 if(width<2||height<2||box.width<2||box.height<2)return false;
 ganeshW=width;ganeshH=height;
 ganeshPivotX=intro.left-bounds.left+intro.width*.5;
 ganeshPivotY=intro.top-bounds.top+intro.height*.45;
 const density=canvasRatio(width,height,1);
 ganeshCanvas.width=Math.round(width*density);ganeshCanvas.height=Math.round(height*density);
 ganeshContext.setTransform(density,0,0,density,0,0);
 const spread=Math.min(width,height),oldPitch=Math.max(2,Math.round(spread/235)),finePixel=oldPitch/2;
 const budget=phoneViewport.matches?1700:2600,groups=new Map(),r=rng(25012);
 const palette=['#bf8d42','#a7753f','#d8ab70','#b47859','#e2c5a0','#8d583a','#dda46f','#f0d49c','#b78a49','#9a641e'];
 const paletteRGB=[[191,141,66],[167,117,63],[216,171,112],[180,120,89],[226,197,160],[141,88,58],[221,164,111],[240,212,156],[183,138,73],[154,100,30]];
 const sample=document.createElement('canvas'),ctx=sample.getContext('2d',{willReadFrequently:true});
 if(!ctx)return false;
 function addMask(rect,quota,paint,isText){
  const pitch=Math.max(finePixel,Math.sqrt(rect.width*rect.height*(isText?.20:.70)/quota));
  const sw=Math.max(2,Math.ceil(rect.width/pitch)),sh=Math.max(2,Math.ceil(rect.height/pitch));
  sample.width=sw;sample.height=sh;
  ctx.setTransform(sw/rect.width,0,0,sh/rect.height,0,0);
  paint(ctx,rect.width,rect.height);
  const pixels=ctx.getImageData(0,0,sw,sh).data,sx=rect.width/sw,sy=rect.height/sh;
  for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
   const i=(y*sw+x)*4;if(pixels[i+3]<65)continue;
   let color=isText?(r()<.22?7:9):0;
   if(!isText){
    if(r()<.20)color=0;else{
     let best=Infinity;
     for(let j=0;j<8;j++){const c=paletteRGB[j],d=(pixels[i]-c[0])**2+(pixels[i+1]-c[1])**2+(pixels[i+2]-c[2])**2;if(d<best){best=d;color=j}}
    }
   }
   const key=(isText?10:0)+color;
   let group=groups.get(key);if(!group){group={color:palette[color],isText,points:[]};groups.set(key,group)}
   // Wave delays stagger the incoming stream without teleportation. The
   // spread and phase offsets create individual wind-driven spiral lanes.
   const wave=Math.min(15,Math.floor(r()*16));
   group.points.push({x:rect.left-bounds.left+(x+.5)*sx-ganeshPivotX,
    y:rect.top-bounds.top+(y+.5)*sy-ganeshPivotY,wave,
    lane:(r()-.5)*.80,rad:.77+r()*.26,size:finePixel*(.90+r()*.50)});
  }
 }
 addMask(box,budget*.73,(c,w,h)=>c.drawImage(ganeshSymbol,0,0,w,h),false);
 const lines=[...ganeshCaption.querySelectorAll('.ganesh-line')];
 const style=getComputedStyle(ganeshCaption),size=parseFloat(style.fontSize)||18;
 for(const line of lines){
  const rect=line.getBoundingClientRect();
  addMask(rect,budget*.135,(c,w,h)=>{
   c.font='400 '+size+'px "MR-darpan","Noto Serif Devanagari",serif';
   if('lang' in c)c.lang='mr';
   c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle='#a16d24';
   const m=c.measureText(line.textContent);
   const ascent=m.fontBoundingBoxAscent??m.actualBoundingBoxAscent,descent=m.fontBoundingBoxDescent??m.actualBoundingBoxDescent;
   const baseline=(h-ascent-descent)/2+ascent;
   c.fillText(line.textContent,w*.5,baseline);
  },true);
 }
 ganeshDust=[...groups.values()];
 ganeshCanvas.dataset.pixelSize=finePixel.toFixed(2);
 ganeshCanvas.dataset.pixelAreaRatio=String((finePixel/oldPitch)**2);
 ganeshCanvas.dataset.particleCount=String(ganeshDust.reduce((n,g)=>n+g.points.length,0));
 ganeshCanvas.dataset.textParticleCount=String(ganeshDust.filter(g=>g.isText).reduce((n,g)=>n+g.points.length,0));
 ganeshCanvas.dataset.motion='right-spiral-in';
 return ganeshDust.length>0;
}
function startGanesh(){
 scenes[0].classList.remove('ganesh-static');
 fitGaneshCaption();
 try{
  if(!prepareGaneshParticles()){scenes[0].classList.add('ganesh-static');settleGanesh();return}
  ganeshSymbol.style.opacity='0';ganeshCaption.style.opacity='0';
  ganeshIntro.style.transform='scale(.70)';
  drawGanesh(0);
 }catch(e){scenes[0].classList.add('ganesh-static');settleGanesh()}
 finally{sceneEntered=performance.now();playCoverSound()}
}
function refreshGaneshLayout(){
 fitGaneshCaption();
 if(!ready||active!==0)return;
 const age=(performance.now()-sceneEntered)/1000;
 if(age<GANESH_REVEAL_END&&!reduced.matches&&!scenes[0].classList.contains('ganesh-static')){
  try{if(!prepareGaneshParticles())settleGanesh();else drawGanesh(age)}catch(e){scenes[0].classList.add('ganesh-static');settleGanesh()}
 }else if(age>=GANESH_ZOOM_END||reduced.matches)settleGanesh();
}
function drawGanesh(elapsed){
 if(scenes[0].classList.contains('ganesh-static')||reduced.matches){if(ganeshDust.length)settleGanesh();return}
 if(elapsed>=GANESH_ZOOM_END){
  if(ganeshIntro.style.transform!=='scale(1)')settleGanesh();
  return;
 }
 const scale=cameraScale(elapsed);
 ganeshIntro.style.transform='scale('+scale.toFixed(4)+')';
 const imageOpacity=smooth01((elapsed-4.24)/1.10),textOpacity=smooth01((elapsed-4.45)/1.20);
 ganeshSymbol.style.opacity=imageOpacity.toFixed(4);ganeshCaption.style.opacity=textOpacity.toFixed(4);
 if(!ganeshDust.length)return;
 if(elapsed>=GANESH_REVEAL_END){clearGanesh();return}
 ganeshContext.clearRect(0,0,ganeshW,ganeshH);
 // The initial radius begins just outside the right edge. As the wind
 // circles inward, the ellipse contracts and each speck finds its target.
 const cx=ganeshPivotX,cy=ganeshPivotY,rx=ganeshW-cx+12,ry=Math.min(ganeshH*.38,rx*.82);
 const waves=[];
 for(let i=0;i<16;i++){
  const t=ganeshClamp01((elapsed-i*.071)/4.35);
  const phase=t*Math.PI*2.30;
  const radial=(1-t)**1.28;
  const landing=smooth01((t-.24)/.76);
  waves.push({co:Math.cos(phase)*radial,si:Math.sin(phase)*radial,radial,landing,visible:t>0});
 }
 for(const group of ganeshDust){
  const alpha=1-(group.isText?textOpacity:imageOpacity);
  if(alpha<.005)continue;
  ganeshContext.globalAlpha=alpha*smooth01(elapsed/.34);
  ganeshContext.beginPath();ganeshContext.fillStyle=group.color;
  for(let j=0;j<group.points.length;j+=visualStride){const p=group.points[j];
   const w=waves[p.wave];if(!w.visible)continue;
   const x=cx+rx*p.rad*w.co + rx*p.lane*w.si*.42 + p.x*scale*w.landing;
   const y=cy+ry*p.rad*w.si + ry*p.lane*w.co + p.y*scale*w.landing;
   const size=p.size*(.68+.38*w.landing);
   if(x<-3||x>ganeshW+3||y<-3||y>ganeshH+3)continue;
   ganeshContext.rect(x-size*.5,y-size*.5,size,size);
  }
  ganeshContext.fill();
 }
 ganeshContext.globalAlpha=1;
}
document.fonts?.ready.then(()=>{if(active===0)refreshGaneshLayout()});
// Frame 2: all stems, individual blossoms, text and wooden artwork stay
// attached to the same swinging parent. CSS performs each rooted unfurl
// and gentle breeze on the compositor; no full-size canvas redraws.
const boardArt=document.querySelector('.board-art'),boardSway=boardArt.parentElement;
let boardInkLast=-Infinity;
function finishBoardGrowth(){}
function resetBoardGrowth(){
 boardInkLast=-Infinity;
 if(!boardInkStates.length)boardInkStates=[...boardSway.querySelectorAll('.board-line')].map(el=>window.Template3Ink?.mount(el)).filter(Boolean);
 for(const state of boardInkStates)window.Template3Ink?.setProgress(state,0);
}
function drawBoardInk(now,entered=sceneEntered){
 if(now-boardInkLast<31)return;
 boardInkLast=now;
 for(const state of boardInkStates){
  if(!state.ready)continue;
  const t=Math.max(0,now-entered-Number(state.el.dataset.start));
  window.Template3Ink?.setProgress(state,reduced.matches?1:Math.min(1,t/Number(state.el.dataset.duration)));
 }
}
// Rendered turntable fallback is made from the same physical GLB (not the
// previous illustration). It is ready even on devices without WebGL 2.
const renderSlot=document.querySelector('.sign-position'),renderCanvas=renderSlot.querySelector('.sign3d-turntable');
const renderCtx=renderCanvas.getContext('2d'),framesAtlas=new Image(),frontRender=new Image();
const hdSign={groups:[],ready:false,loading:false,generation:0};
function decodeImage(im){return im.decode?im.decode().catch(()=>{if(im.complete){if(im.naturalWidth)return;throw Error('image unavailable')}return new Promise((ok,no)=>{im.addEventListener('load',ok,{once:true});im.addEventListener('error',no,{once:true})})}):im.complete&&im.naturalWidth?Promise.resolve():new Promise((ok,no)=>{im.addEventListener('load',ok,{once:true});im.addEventListener('error',no,{once:true})})}
async function prepareHDSign(){
 if(hdSign.loading||hdSign.ready)return;
 hdSign.loading=true;const generation=++hdSign.generation;
 const groups=Array.from({length:4},(_,i)=>{const im=new Image();im.src='assets/sign3d/hd-v53/turn-'+i+'.webp';return im});
 hdSign.groups=groups;
 try{await Promise.all(groups.map(decodeImage));if(generation===hdSign.generation){hdSign.ready=true;renderCanvas.dataset.hdFrames='48'}}
 catch{if(generation===hdSign.generation){hdSign.ready=false;renderCanvas.dataset.hdFrames='fallback'}}
 finally{if(generation===hdSign.generation)hdSign.loading=false}
}
function releaseHDSign(){++hdSign.generation;for(const im of hdSign.groups)im.src='';hdSign.groups=[];hdSign.ready=hdSign.loading=false}
const renderedSign={active:false,ready:false,frontReady:false,loading:false,start:0,last:-Infinity,final:false,w:0,h:0};
let signNameFontReady=!document.fonts;
if(document.fonts)document.fonts.load('400 64px "MR-rozhaone"','आदित्य अदिती').catch(()=>{}).then(()=>{signNameFontReady=true;renderedSign.final=false});
const SIGN_TURN_SECONDS=4.2;
function renderedAngle(t){const u=Math.max(0,Math.min(1,t/SIGN_TURN_SECONDS));return 360*u*u*(3-2*u)}
async function prepareRenderedSign(){
 prepareHDSign();if(renderedSign.loading)return;renderedSign.loading=true;
 framesAtlas.src='assets/sign3d/turntable.webp';frontRender.src='assets/sign3d/front.webp';
 const decoded=im=>im.decode?im.decode().catch(()=>{if(im.complete){if(im.naturalWidth)return;throw Error('image unavailable')}return new Promise((ok,no)=>{im.addEventListener('load',ok,{once:true});im.addEventListener('error',no,{once:true})})}):im.complete&&im.naturalWidth?Promise.resolve():new Promise((ok,no)=>{im.addEventListener('load',ok,{once:true});im.addEventListener('error',no,{once:true})});
 try{await Promise.all([decoded(framesAtlas),decoded(frontRender).then(()=>{renderedSign.frontReady=true})]);renderedSign.ready=true;renderCanvas.dataset.model='rendered-ready';if(active===vortexScene&&!renderedSign.active&&!renderSlot.classList.contains('model3d-active')&&(stableRender||performance.now()-sceneEntered<1100))startRenderedSign(sceneEntered)}
 catch{renderCanvas.dataset.model='unavailable'}
}
function startRenderedSign(start){if((!renderedSign.ready&&!(renderedSign.frontReady&&performance.now()-start>=5500))||!renderCtx)return false;renderedSign.active=true;renderedSign.start=start;renderedSign.last=-Infinity;renderedSign.final=false;renderedSign.hd=hdSign.ready;renderSlot.dataset.renderer=hdSign.ready?'hd-glb-turntable':'fallback-turntable';renderSlot.classList.add('model3d-active','rendered-sign-active');drawRenderedSign(performance.now(),true);return true}
function leaveRenderedSign(){if(!renderedSign.active)return;renderedSign.active=false;renderSlot.classList.remove('rendered-sign-active','model3d-active');if(stableRender){renderCanvas.width=renderCanvas.height=1;renderedSign.w=renderedSign.h=0;}}
function enterSignScene(start){
 leaveRenderedSign();
 if(preferLiveSign()&&sign3d?.status()==='ready'){
  sign3d.enter(start);renderSlot.dataset.renderer='live-glb';return;
 }
 if(!preferLiveSign()){
  if(startRenderedSign(start))return;
  prepareRenderedSign();return;
 }
 if(startRenderedSign(start))return;
 prepareRenderedSign();prepareSign3D();
}
function drawRenderedSign(now,force=false){
 if(!renderedSign.active)return;
 const t=reduced.matches?5.7:Math.max(0,(now-renderedSign.start)/1000);
 const w=renderSlot.clientWidth,h=renderSlot.clientHeight;
 if(w<2||h<2)return;
 const resized=Math.abs(w-renderedSign.w)>.5||Math.abs(h-renderedSign.h)>.5;
 if(!force&&!resized&&renderedSign.final)return;
 if(!force&&!resized&&now-renderedSign.last<31)return;
 renderedSign.last=now;
 if(resized||force){const ratio=Math.min(devicePixelRatio||1,phoneViewport.matches?1.65:1.45,Math.sqrt(950000/Math.max(1,w*h)));renderCanvas.width=Math.round(w*ratio);renderCanvas.height=Math.round(h*ratio);renderCtx.setTransform(ratio,0,0,ratio,0,0);renderedSign.w=w;renderedSign.h=h}
 renderCtx.clearRect(0,0,w,h);
 const portrait=innerHeight>innerWidth*1.1,cut=portrait?1:.735,baseW=760,baseH=980;
 const scale=Math.min(w/baseW,h/(baseH*cut)),dw=baseW*scale,dh=baseH*cut*scale,dx=(w-dw)/2,dy=h-dh,fullHeight=baseH*scale;
 renderCanvas.dataset.turnAngle=renderedAngle(t).toFixed(1);
 if(t>=0&&t<4.2){
   renderCanvas.dataset.nameOpacity='0';
   if(renderedSign.hd){
    const frame=((Math.round(renderedAngle(t)/7.5)%48)+48)%48,g=Math.floor(frame/12),local=frame%12;
    const atlas=hdSign.groups[g];
    if(atlas?.naturalWidth){
     // 48 separately rendered poses of the exact GLB: 512x660 pixels,
     // against the old 288x372 pose. No blurry scaled sprite.
     renderCtx.drawImage(atlas,(local%4)*512,Math.floor(local/4)*660,512,660*cut,dx,dy,dw,dh);
     renderCanvas.dataset.frameResolution='512x660';
     if(t>4.02){renderCtx.globalAlpha=smooth01((t-4.02)/.18);renderCtx.drawImage(frontRender,0,0,frontRender.naturalWidth,frontRender.naturalHeight*cut,dx,dy,dw,dh);renderCtx.globalAlpha=1}
    }else renderedSign.hd=false;
   }
   if(!renderedSign.hd){const frame=((Math.round(renderedAngle(t)/12)%30)+30)%30;const x=(frame%6)*288,y=Math.floor(frame/6)*372;
    renderCtx.drawImage(framesAtlas,x,y,288,372*cut,dx,dy,dw,dh);renderCanvas.dataset.frameResolution='288x372'}

 }else{
   renderCtx.drawImage(frontRender,0,0,frontRender.naturalWidth,frontRender.naturalHeight*cut,dx,dy,dw,dh);
   const a=reduced.matches?1:Math.max(0,Math.min(1,(t-4.25)/.85));
   renderCanvas.dataset.nameOpacity=a.toFixed(3);
   if(a>0){
    renderCtx.save();renderCtx.globalAlpha=a*a*(3-2*a);renderCtx.textAlign='center';renderCtx.textBaseline='alphabetic';renderCtx.fillStyle='#593615';
    if('lang' in renderCtx)renderCtx.lang='mr';
    // The visible centers of the two actual wood planks are different
    // because the arrows point in opposite directions. Draw each complete
    // shaped name in a single pass and center its actual ink bounds.
    const labels=[['.groom-sign',.539,.248],['.bride-sign',.467,.405]];
    for(const [cls,x,y] of labels){
     const name=renderSlot.querySelector(cls+' h2').textContent.trim();
     let size=Math.round(dw*.096);renderCtx.font='400 '+size+'px "MR-rozhaone","Noto Serif Devanagari",serif';
     let m=renderCtx.measureText(name);const limit=dw*.56;
     if(m.width>limit){size=Math.floor(size*limit/m.width);renderCtx.font='400 '+size+'px "MR-rozhaone","Noto Serif Devanagari",serif';m=renderCtx.measureText(name)}
     const inkX=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2||0;
     const inkY=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2||size*.28;
     renderCtx.fillText(name,dx+dw*x+inkX,dy+fullHeight*y+inkY);
    }
    renderCtx.restore();
   }
   if(a>=1&&signNameFontReady)renderedSign.final=true;
 }
}
// Snapshot the sign and its actual inscriptions, then unwind the same
// watercolor-coloured square particles used in the Ganesh introduction.
const signPixels=document.getElementById('sign-pixels'),pixelCtx=signPixels.getContext('2d');
function startSignExit(target){
 if(!pixelCtx)return false;
 const rect=renderSlot.getBoundingClientRect(),stageRect=stage.getBoundingClientRect(),W=stage.clientWidth,H=stage.clientHeight;
 if(rect.width<4||rect.height<4)return false;
 const image=document.createElement('canvas'),ratio=Math.min(1.35,devicePixelRatio||1);
 image.width=Math.ceil(rect.width*ratio);image.height=Math.ceil(rect.height*ratio);
 const ic=image.getContext('2d',{willReadFrequently:true});if(!ic)return false;
 let source=renderedSign.active?renderCanvas:sign3d?.snapshot?.();
 if(!source||!source.width||!source.height){source=frontRender.complete&&frontRender.naturalWidth?frontRender:renderSlot.querySelector('.sign-art')}
 try{ic.drawImage(source,0,0,image.width,image.height)}catch{return false}
 const raw=ic.getImageData(0,0,image.width,image.height),data=raw.data;
 if(!data.some((v,i)=>i%4===3&&v>50))return false;
 const dpr=Math.min(devicePixelRatio||1,mobile.matches?1:1.25);
 signPixels.width=Math.ceil(W*dpr);signPixels.height=Math.ceil(H*dpr);pixelCtx.setTransform(dpr,0,0,dpr,0,0);
 // Halve the previous square's side: each fragment has at most one
 // quarter of its former area. Keep the original image intact until a
 // particular tile releases, rather than crossfading the whole sign.
 const oldPitch=Math.max(2,Math.ceil(Math.sqrt(image.width*image.height/(mobile.matches?6200:8500))));
 const pitch=Math.max(1,Math.floor(oldPitch/2));
 const groups=new Map(),queue=[],r=rng(3721),x0=rect.left-stageRect.left,y0=rect.top-stageRect.top,
 sx=rect.width/image.width,sy=rect.height/image.height;
 for(let y=0;y<image.height;y+=pitch)for(let x=0;x<image.width;x+=pitch){
  const bw=Math.min(pitch,image.width-x),bh=Math.min(pitch,image.height-y);
  let aa=0,rr=0,gg=0,bb=0;
  for(let iy=0;iy<bh;iy++)for(let ix=0;ix<bw;ix++){
   const j=((y+iy)*image.width+x+ix)*4,a=data[j+3];
   aa+=a;rr+=a*data[j];gg+=a*data[j+1];bb+=a*data[j+2];
  }
  if(!aa)continue;
  const key=[rr/aa,gg/aa,bb/aa].map(v=>Math.min(255,Math.round(v/20)*20)).join(',');
  if(!groups.has(key))groups.set(key,[]);
  // Stagger each release in a soft right-to-left wind front. A unique
  // ballistic lifetime begins immediately at the very moment of release.
  const release=.018+.95*(.57*(1-x/image.width)+.13*y/image.height+.30*r()),
   theta=(r()-.5)*Math.PI*.95,velocity=45+r()*W*.18;
  queue.push({ox:x,oy:y,bw,bh,x:x0+x*sx,y:y0+y*sy,
   group:groups.get(key),release,life:.48+r()*.36,
   vx:Math.cos(theta)*velocity,vy:-35-r()*H*.14+Math.sin(theta)*velocity*.4,
   curl:(r()-.5)*63,sz:Math.max(.65,pitch*Math.min(sx,sy)),
   opacity:Math.min(1,aa/(255*bw*bh))});
 }
 if(!queue.length)return false;
 queue.sort((a,b)=>a.release-b.release);
 clearTimeout(timer);
 signExit={target,started:performance.now(),image,ic,x:x0,y:y0,w:rect.width,h:rect.height,groups,queue,next:0,W,H};
 signPixels.dataset.pitch=pitch.toString();signPixels.dataset.previousPitch=oldPitch.toString();
 signPixels.dataset.fragments=queue.length.toString();
 stage.classList.add('sign-dissolving');signPixels.style.visibility='visible';
 renderSignExit(signExit.started);return true;
}
function renderSignExit(now){
 if(!signExit)return;
 const e=signExit,elapsed=Math.max(0,(now-e.started)/1000),duration=1.84,t=elapsed/duration;
 // Excise only the specific tiles whose own release time has arrived.
 // If the browser misses a frame, elapsed time catches each tile up.
 while(e.next<e.queue.length&&e.queue[e.next].release<=elapsed){
  const p=e.queue[e.next++];
  e.ic.clearRect(p.ox,p.oy,p.bw,p.bh);
  if(elapsed-p.release<p.life)p.group.push(p);
 }
 pixelCtx.clearRect(0,0,e.W,e.H);
 pixelCtx.globalAlpha=1;
 pixelCtx.drawImage(e.image,e.x,e.y,e.w,e.h);
 let inFlight=0;
 for(const [rgb,points] of e.groups){
  if(!points.length)continue;
  pixelCtx.fillStyle='rgb('+rgb+')';
  let keep=0;
  for(let i=0;i<points.length;i++){
   const p=points[i],age=elapsed-p.release,u=age/p.life;
   if(u>=1)continue;
   points[keep++]=p;inFlight++;
   // No zero-velocity easing or waiting phase: position advances from
   // age=0, with gentle acceleration and a small curved gust.
   const x=p.x+p.vx*age+p.curl*u*u,
    y=p.y+p.vy*age-22*u*u,
    size=p.sz*(1-.36*u);
   pixelCtx.globalAlpha=p.opacity*(1-u)*(1-.15*u);
   pixelCtx.fillRect(x,y,size,size);
  }
  points.length=keep;
 }
 pixelCtx.globalAlpha=1;
 signPixels.dataset.progress=Math.min(1,t).toFixed(3);
 signPixels.dataset.released=e.next.toString();
 signPixels.dataset.inFlight=inFlight.toString();
 signPixels.dataset.vanished=(e.next-inFlight).toString();
 if(t>=1||e.next===e.queue.length&&!inFlight){
  const target=e.target;signExit=null;pixelCtx.clearRect(0,0,e.W,e.H);signPixels.style.visibility='hidden';
  signPixels.dataset.progress='1.000';
  scenes[vortexScene].classList.add('sign-dissolved');go(target,false,true);stage.classList.remove('sign-dissolving');
 }
}

// Full line-art reveal from the circular centre. Every tiny square flies
// outwards before its precise original gold artwork tile settles.
function portraitTiles(img,side,step){
 const raster=document.createElement('canvas');raster.width=raster.height=side;
 const ctx=raster.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,side,side);
 const pixels=ctx.getImageData(0,0,side,side).data,tiles=[];
 for(let y=0;y<side;y+=step)for(let x=0;x<side;x+=step){
  const bw=Math.min(step,side-x),bh=Math.min(step,side-y);let a=0,rr=0,gg=0,bb=0;
  for(let v=0;v<bh;v++)for(let u=0;u<bw;u++){
   const k=((y+v)*side+x+u)*4,alpha=pixels[k+3];a+=alpha;rr+=pixels[k]*alpha;gg+=pixels[k+1]*alpha;bb+=pixels[k+2]*alpha;
  }
  if(a<5)continue;
  tiles.push({x,y,bw,bh,radius:Math.hypot(x+bw/2-side/2,y+bh/2-side/2)/side,
   color:'rgb('+[rr/a,gg/a,bb/a].map(v=>Math.round(v)).join(',')+')',alpha:Math.min(1,a/(255*bw*bh))});
 }
 tiles.sort((a,b)=>a.radius-b.radius);
 return {raster,tiles};
}
// One permanent art canvas per portrait, used during particle landing AND
// after it lands. No visibility swap between a canvas sprite and DOM image.
function drawPortraitArtwork(sc,canvas,outline,seconds,bloom,photoAlpha){
 const c=canvas.getContext('2d'),side=canvas.width;
 if(!c||side<10)return;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,side,side);c.globalAlpha=1;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.save();c.translate(side/2,side/2);c.rotate(seconds*Math.PI*2/49);
 c.drawImage(outline,-side/2,-side/2,side,side);c.restore();
 const flower=sc.querySelector('.portrait-flower'),photo=sc.querySelector('.portrait-photo');
 if(bloom>0&&flower.complete&&flower.naturalWidth){
  c.save();c.globalAlpha=Math.min(1,bloom*1.5);c.translate(side/2,side/2);
  c.beginPath();c.arc(0,0,side*(.18+.55*bloom),0,Math.PI*2);c.clip();
  const k=.76+.24*bloom;c.drawImage(flower,-side*k/2,-side*k/2,side*k,side*k);c.restore();
 }
 if(photoAlpha>0&&photo.complete&&photo.naturalWidth){
  c.globalAlpha=photoAlpha;c.drawImage(photo,side*.3094,side*.3094,side*.3812,side*.3812);c.globalAlpha=1;
 }
 canvas.dataset.rotation=(seconds*360/49).toFixed(3);canvas.dataset.bloom=bloom.toFixed(3);
 canvas.dataset.photo=photoAlpha.toFixed(3);
}
function startPortrait(index){
 const sc=scenes[index],transferred=portraitHandoff===index,hand=transferred?portraitHandoffArt:null;
 portraitHandoff=-1;portraitHandoffArt=null;portraitHandoffAngle=0;
 sc.classList.remove('portrait-revealed','portrait-dissolved','portrait-transferred','portrait-incoming');
 const canvas=sc.querySelector('.portrait-reveal');canvas.style.visibility='';
 if(stableRender){startMobilePortrait(index,hand);for(const st of portraitInks.get(index)||[])window.Template3Ink?.setProgress(st,0);return}
 sc.classList.remove('portrait-mobile-live');
 if(transferred&&hand){
  // Do not resize, clear, hide or replace the art canvas at the handoff.
  // Its exact last particle-deposited raster and phase remain on screen.
  sc.classList.add('portrait-transferred','portrait-revealed');
  portraitRevealState={index,complete:true,canvas,outline:hand.outline,rotationOffset:hand.seconds,last:-Infinity};
  canvas.dataset.progress='1.000';
 }else portraitRevealState=null;
 for(const st of portraitInks.get(index)||[])window.Template3Ink?.setProgress(st,0);
}
function initPortraitReveal(index){
 const sc=scenes[index],art=sc.querySelector('.portrait-layered'),image=sc.querySelector('.portrait-lineart'),canvas=sc.querySelector('.portrait-reveal');
 if(!image.complete||!image.naturalWidth||!art.clientWidth)return null;
 const side=Math.round(Math.min(1200,art.clientWidth*Math.min(1.85,Math.max(devicePixelRatio||1,mobile.matches?1.5:1.65)))),step=Math.max(1,Math.round(side/art.clientWidth*1.4));
 if(side<20)return null;
 const {raster,tiles}=portraitTiles(image,side,step),settled=document.createElement('canvas'),surface=document.createElement('canvas');
 settled.width=settled.height=surface.width=surface.height=side;canvas.width=canvas.height=side;
 const rr=rng(index*6007),first=tiles[0]?.radius||.17,last=tiles.at(-1)?.radius||.48;
 for(const tile of tiles){
  tile.start=.07+2.65*Math.max(0,Math.min(1,(tile.radius-first)/(last-first)))+rr()*.19;
  tile.life=.42+rr()*.38;
 }
 tiles.sort((a,b)=>a.start-b.start);
 return {index,canvas,ctx:surface.getContext('2d'),surface,settled,scx:settled.getContext('2d'),raster,tiles,next:0,flying:[],side,complete:false,rotationOffset:0,last:-Infinity};
}
function tickPortrait(now){
 if(!portraitInks.has(active))return;
 if(stableRender){tickMobilePortrait(now);return}
 const sc=scenes[active],t=Math.max(0,(now-sceneEntered)/1000),transferred=sc.classList.contains('portrait-transferred');
 const times=transferred?[.80,1.80]:[3.65,4.65],still=reduced.matches;
 for(const [i,st] of (portraitInks.get(active)||[]).entries())if(st.ready)window.Template3Ink?.setProgress(st,still?1:Math.max(0,Math.min(1,(t-times[i])*1000/Number(st.el.dataset.duration))));
 if(!portraitRevealState||portraitRevealState.index!==active)portraitRevealState=initPortraitReveal(active);
 const q=portraitRevealState;if(!q)return;
 const smooth=u=>(u=Math.max(0,Math.min(1,u)),u*u*(3-2*u)),
  bloom=still||transferred?1:smooth((t-.46)/3),photo=still?1:smooth((t-(transferred?.15:3.06))/1);
 if(q.complete){
  if(now-q.last<(mobile.matches?30:15))return;q.last=now;
  drawPortraitArtwork(sc,q.canvas,q.outline||q.raster,still?0:q.rotationOffset+t,bloom,photo);
  return;
 }
 if(still){q.complete=true;q.outline=q.raster;sc.classList.add('portrait-revealed');drawPortraitArtwork(sc,q.canvas,q.raster,0,1,1);return}
 const c=q.ctx,side=q.side;
 while(q.next<q.tiles.length&&q.tiles[q.next].start<=t)q.flying.push(q.tiles[q.next++]);
 c.clearRect(0,0,side,side);
 let keep=0;
 for(const p of q.flying){
  if(t>=p.start+p.life)q.scx.drawImage(q.raster,p.x,p.y,p.bw,p.bh,p.x,p.y,p.bw,p.bh);
  else q.flying[keep++]=p;
 }
 q.flying.length=keep;
 c.globalAlpha=1;c.drawImage(q.settled,0,0);
 for(const p of q.flying){
  const u=Math.max(0,(t-p.start)/p.life),e=1-(1-u)*(1-u),f=.72+.28*e;
  c.globalAlpha=p.alpha*Math.min(1,u*5);c.fillStyle=p.color;
  c.fillRect(side/2+(p.x-side/2)*f,side/2+(p.y-side/2)*f,p.bw,p.bh);
 }
 c.globalAlpha=1;canvasData(q.canvas,'progress',Math.min(1,q.next/Math.max(1,q.tiles.length)).toFixed(3));
 if(q.next===q.tiles.length&&!q.flying.length){q.complete=true;q.outline=sc.querySelector('.portrait-lineart');sc.classList.add('portrait-revealed');}
 drawPortraitArtwork(sc,q.canvas,q.complete?q.outline:q.surface,t,bloom,photo);
}
function canvasData(canvas,key,value){canvas.dataset[key]=value}
// Paint the current artwork exactly as shown: the independently rotating
// outline, fixed petals, faded photo, ornament and native pen-rendered text.
function capturePortrait(sc){
 const el=sc.querySelector('.portrait-layout'),rect=el.getBoundingClientRect(),ratio=Math.min(phoneViewport.matches?.85:1,devicePixelRatio||1,Math.sqrt(270000/Math.max(1,rect.width*rect.height)));
 const image=document.createElement('canvas');image.width=Math.ceil(rect.width*ratio);image.height=Math.ceil(rect.height*ratio);
 const ic=image.getContext('2d',{willReadFrequently:true});if(!ic)return null;
 const phoneArt=stableRender&&sc.classList.contains('portrait-mobile-live');
 const arrange=[...(phoneArt?[sc.classList.contains('portrait-pixel-forming')?'.portrait-reveal':'.portrait-lineart',sc.classList.contains('portrait-petal-forming')?'.portrait-bloom-canvas':'.portrait-flower','.portrait-photo']:['.portrait-reveal']),'.portrait-divider-img','.profile-honor canvas','.profile-name canvas','.portrait-flourish'];
 for(const selector of arrange){
  const node=sc.querySelector(selector);if(!node)continue;
  const cs=getComputedStyle(node),parent=node.parentElement,opacity=Number(cs.opacity)*Number(getComputedStyle(parent).opacity);
  if(opacity<.01||cs.visibility==='hidden'||cs.display==='none'||(node.tagName==='IMG'&&!node.naturalWidth))continue;
  let b=node.getBoundingClientRect();if(b.width<1||b.height<1)continue;
  ic.save();ic.globalAlpha=opacity;ic.scale(ratio,ratio);
  const cx=b.left-rect.left+b.width/2,cy=b.top-rect.top+b.height/2;
  if(selector==='.portrait-lineart'||selector==='.portrait-reveal'||selector==='.portrait-divider-img'){
   const matrix=new DOMMatrixReadOnly(cs.transform==='none'?undefined:cs.transform);
   ic.translate(cx,cy);ic.rotate(Math.atan2(matrix.b,matrix.a)+(phoneArt&&(selector==='.portrait-lineart'||selector==='.portrait-reveal')&&cs.rotate&&cs.rotate!=='none'?(parseFloat(cs.rotate)||0)*Math.PI/180:0));ic.drawImage(node,-node.clientWidth/2,-node.clientHeight/2,node.clientWidth,node.clientHeight);
  }else if(selector==='.portrait-photo'&&phoneArt){ic.beginPath();ic.arc(cx,cy,Math.min(b.width,b.height)/2,0,Math.PI*2);ic.clip();ic.drawImage(node,b.left-rect.left,b.top-rect.top,b.width,b.height)}else ic.drawImage(node,b.left-rect.left,b.top-rect.top,b.width,b.height);
  ic.restore();
 }
 return {image,ic,rect};
}
function captureSignForPortrait(){
 const rect=renderSlot.getBoundingClientRect(),ratio=Math.min(1,devicePixelRatio||1,Math.sqrt(360000/Math.max(1,rect.width*rect.height)));
 const image=document.createElement('canvas');image.width=Math.ceil(rect.width*ratio);image.height=Math.ceil(rect.height*ratio);
 const ic=image.getContext('2d',{willReadFrequently:true});if(!ic)return null;
 let frame=renderedSign.active?renderCanvas:!preferLiveSign()?(frontRender.complete&&frontRender.naturalWidth?frontRender:null):sign3d?.snapshot?.();
 if(!frame||!frame.width||!frame.height)frame=frontRender.complete&&frontRender.naturalWidth?frontRender:renderSlot.querySelector('.sign-art');
 try{ic.drawImage(frame,0,0,image.width,image.height)}catch{return null}
 return {image,ic,rect};
}
function startPortraitTransfer(target,fromSign=false){
 if(!pixelCtx)return false;
 if(stableRender){try{return startPortraitBlast(target,fromSign,true)}catch(error){console.warn('Portrait burst fallback',error);return false}}
 const sourceIndex=active,source=scenes[sourceIndex],destination=scenes[target];
 const captured=fromSign?captureSignForPortrait():capturePortrait(source),tart=destination.querySelector('.portrait-layered'),line=destination.querySelector('.portrait-lineart'),flower=destination.querySelector('.portrait-flower');
 if(!captured||!line.complete||!line.naturalWidth||!flower.complete||!flower.naturalWidth||!tart.clientWidth)return false;
 const {image,ic,rect}=captured,stageRect=stage.getBoundingClientRect(),W=stage.clientWidth,H=stage.clientHeight,
  to=tart.getBoundingClientRect(),offsetX=rect.left-stageRect.left,offsetY=rect.top-stageRect.top,
  tx=to.left-stageRect.left,ty=to.top-stageRect.top,
  destSide=Math.round(Math.min(1200,to.width*Math.min(1.85,Math.max(devicePixelRatio||1,mobile.matches?1.5:1.65)))),ds=Math.max(2,Math.round(destSide/to.width*1.5)),
  {raster,tiles:landing}=portraitTiles(line,destSide,ds);
 if(!landing.length)return false;
 const dest=document.createElement('canvas');dest.width=dest.height=destSide;const dc=dest.getContext('2d');
 const raw=ic.getImageData(0,0,image.width,image.height).data,
   sx=rect.width/image.width,sy=rect.height/image.height,r=rng(sourceIndex*313),
   baseStep=fromSign?Math.max(1,Math.floor(Math.max(2,Math.ceil(Math.sqrt(image.width*image.height/(mobile.matches?6200:8500))))/2)):Math.max(2,Math.floor(Math.sqrt(image.width*image.height/(mobile.matches?20000:30000)))),
   // More actual independent release tiles, but half the visible side length.
   // Avoid a fourfold increase in per-frame calls on touch devices.
   step=Math.max(1,Math.round(baseStep*.71)),queue=[],flightGroups=new Map();
 for(let y=0;y<image.height;y+=step)for(let x=0;x<image.width;x+=step){
  let a=0,rr=0,gg=0,bb=0;const bw=Math.min(step,image.width-x),bh=Math.min(step,image.height-y);
  for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){const k=((y+j)*image.width+x+i)*4,v=raw[k+3];a+=v;rr+=raw[k]*v;gg+=raw[k+1]*v;bb+=raw[k+2]*v}
  if(!a)continue;
  const px=offsetX+x*sx,py=offsetY+y*sy,nx=x/image.width;
  queue.push({ox:x,oy:y,bw,bh,x:px,y:py,release:.018+1.04*((target>sourceIndex?nx:1-nx)*.52+.48*r()),
   life:1.46+.63*r(),color:'rgb('+[rr/a,gg/a,bb/a].map(v=>Math.min(255,Math.round(v/24)*24)).join(',')+')',alpha:Math.min(1,a/(255*bw*bh)),size:Math.max(.45,baseStep*sx*.5),arc:(mobile.matches?(.045+r()*.07):(.10+r()*.14))*H})
  const frag=queue[queue.length-1];if(!flightGroups.has(frag.color))flightGroups.set(frag.color,[]);frag.group=flightGroups.get(frag.color);
 }
 if(!queue.length)return false;
 queue.sort((a,b)=>a.release-b.release);
 const cx=tx+to.width/2,cy=ty+to.height/2;
 let j=0;for(const p of queue){
  const l=landing[Math.min(landing.length-1,Math.floor(j++*landing.length/queue.length))];
  p.tx=tx+l.x/destSide*to.width;p.ty=ty+l.y/destSide*to.height;
  p.radius0=Math.hypot(p.x-cx,p.y-cy);p.radius1=Math.hypot(p.tx-cx,p.ty-cy);
  p.angle0=Math.atan2(p.y-cy,p.x-cx);p.angle1=Math.atan2(p.ty-cy,p.tx-cx);
  p.sweep=((p.angle1-p.angle0+Math.PI*4)%(Math.PI*2))+Math.PI*2;
 }
 clearTimeout(timer);const dpr=Math.min(devicePixelRatio||1,mobile.matches?1:1.25);
 signPixels.width=Math.round(W*dpr);signPixels.height=Math.round(H*dpr);pixelCtx.setTransform(dpr,0,0,dpr,0,0);
 portraitTransfer={sourceIndex,target,started:performance.now(),image,ic,rectX:offsetX,rectY:offsetY,rectW:rect.width,rectH:rect.height,
  dest,dc,raster,landing,flower,fromSign,tx,ty,cx,cy,tw:to.width,th:to.height,queue,next:0,arrived:0,landed:0,flightGroups,last:-Infinity,W,H};
 const liveCanvas=destination.querySelector('.portrait-reveal');
 liveCanvas.width=liveCanvas.height=destSide;liveCanvas.style.visibility='';
 destination.classList.remove('portrait-dissolved','portrait-revealed','portrait-transferred','pan-cleared');
 destination.classList.add('portrait-incoming');portraitTransfer.liveCanvas=liveCanvas;
 if(fromSign){stage.classList.add('sign-dissolving');source.classList.add('sign-dissolved');}else source.classList.add('portrait-dissolved');
 signPixels.style.visibility='visible';signPixels.dataset.portraitTransfer='0';signPixels.dataset.transferSource=fromSign?'sign':'portrait';signPixels.dataset.transferFragments=queue.length.toString();signPixels.dataset.pixelSide=(baseStep*sx*.5).toFixed(2);signPixels.dataset.previousPixelSide=(baseStep*sx).toFixed(2);signPixels.dataset.releaseTile=step.toString();
 drawPortraitTransfer(portraitTransfer.started);return true;
}
function drawPortraitTransfer(now){
 const e=portraitTransfer;if(!e)return;if(e.mobileOptimized){drawMobilePortraitTransfer(now);return}const t=Math.max(0,(now-e.started)/1000);
 if(now-e.last<(mobile.matches?25:12)&&t<3.45)return;e.last=now;
 while(e.next<e.queue.length&&e.queue[e.next].release<=t){
  const p=e.queue[e.next++];e.ic.clearRect(p.ox,p.oy,p.bw,p.bh);p.group.push(p);
 }
 for(const group of e.flightGroups.values()){let keep=0;for(const p of group){if(t>=p.release+p.life)e.arrived++;else group[keep++]=p;}group.length=keep;}
 const limit=Math.floor(e.arrived/e.queue.length*e.landing.length);
 while(e.landed<limit){const l=e.landing[e.landed++];e.dc.drawImage(e.raster,l.x,l.y,l.bw,l.bh,l.x,l.y,l.bw,l.bh);}
 pixelCtx.clearRect(0,0,e.W,e.H);pixelCtx.globalAlpha=1;
 pixelCtx.drawImage(e.image,e.rectX,e.rectY,e.rectW,e.rectH);
 const rotation=t*Math.PI*2/49;
 const b=Math.max(0,Math.min(1,(t-.30)/2.40)),bloom=b*b*(3-2*b);
 // Deposit and bloom directly into the destination's permanent canvas.
 // The global canvas only carries the outgoing pieces and flying pixels.
 drawPortraitArtwork(scenes[e.target],e.liveCanvas,e.dest,t,bloom,0);
 for(const [color,group] of e.flightGroups){if(!group.length)continue;pixelCtx.fillStyle=color;
 for(const p of group){
  const u=Math.max(0,Math.min(1,(t-p.release)/p.life)),ease=u*(2-u);
  // Each fragment follows a true spiral around the destination ring,
  // starting with its original polar coordinates and exactly joining
  // the moving gold line at the end of its personal flight.
  const radial=1-Math.pow(1-u,2.8),angular=u*u*(3-2*u);
  const rad=p.radius0+(p.radius1-p.radius0)*radial,angle=p.angle0+(p.sweep+rotation)*angular;
  const x=e.cx+rad*Math.cos(angle),y=e.cy+rad*Math.sin(angle);
  pixelCtx.globalAlpha=p.alpha*(1-.32*u);
  pixelCtx.fillRect(x,y,p.size*(1-.32*u),p.size*(1-.32*u));
 }}
 pixelCtx.globalAlpha=1;signPixels.dataset.portraitTransfer=Math.min(1,e.arrived/e.queue.length).toFixed(3);
 signPixels.dataset.bloom=bloom.toFixed(3);signPixels.dataset.lineTurn=(rotation*180/Math.PI).toFixed(2);
 if((e.arrived===e.queue.length&&b>=1)||t>3.45){
  if(e.landed<e.landing.length){e.dc.clearRect(0,0,e.dest.width,e.dest.height);e.dc.drawImage(e.raster,0,0);drawPortraitArtwork(scenes[e.target],e.liveCanvas,e.dest,t,1,0);}
  drawPortraitArtwork(scenes[e.target],e.liveCanvas,scenes[e.target].querySelector('.portrait-lineart'),t,1,0);
  const target=e.target;portraitHandoffArt={outline:scenes[e.target].querySelector('.portrait-lineart'),seconds:t};portraitTransfer=null;portraitHandoff=target;portraitHandoffAngle=t;go(target,false,true);
  stage.classList.remove('sign-dissolving');
  pixelCtx.clearRect(0,0,e.W,e.H);signPixels.style.visibility='hidden';signPixels.dataset.portraitTransfer='1.000';signPixels.dataset.bloom='1.000';
 }
}
// Frame 5 -> 6: snapshot the actual moving portrait; every released tile
// leaves at once, outward, while the next scene grows in the same timeline.
let groomBurst=null,eventDone=false;
const eventIndex=scenes.findIndex(s=>s.classList.contains('scene-five'));
const groomIndex=scenes.findIndex(s=>s.querySelector('.groom-layout'));
const eventScene=scenes[eventIndex];
const borderCanvas=eventScene.querySelector('.event-gold-draw-canvas'),borderFinal=eventScene.querySelector('.event-gold-final'),borderSource=borderFinal;
let borderLast=-Infinity,eventLast=-Infinity;
function paintEventBorder(main,extra){
 if(!borderSource.complete||!borderSource.naturalWidth)return false;
 if(main>=1&&extra>=1){
  borderFinal.style.opacity='1';borderCanvas.style.visibility='hidden';borderCanvas.width=borderCanvas.height=1;return true;
 }
 const rect=borderCanvas.getBoundingClientRect(),wide=innerWidth>innerHeight*1.1;
 const width=wide?Math.min(1200,Math.max(600,Math.round(rect.width))):Math.min(850,Math.max(420,Math.round(rect.height)));
 const height=Math.round(width*914/1721);
 if(borderCanvas.width!==width||borderCanvas.height!==height){borderCanvas.width=width;borderCanvas.height=height}
 const c=borderCanvas.getContext('2d');if(!c)return false;
 const k=width/1721,ky=height/914;
 c.clearRect(0,0,width,height);
 function slice(x,y,w,h){
  if(w<=0||h<=0)return;
  const x1=Math.max(0,x),y1=Math.max(0,y),x2=Math.min(1721,x+w),y2=Math.min(914,y+h);
  if(x2<=x1||y2<=y1)return;
  c.drawImage(borderSource,x1,y1,x2-x1,y2-y1,x1*k,y1*ky,(x2-x1)*k,(y2-y1)*ky);
 }
 // Exact geometry; grow from the sunflower corner along two routes.
 const H=1583,V=648,run=main*(H+V);
 slice(69,126,Math.min(H,run),34);
 slice(1616,126,36,Math.max(0,Math.min(V,run-H)));
 slice(69,126,36,Math.min(V,run));
 slice(69,744,Math.max(0,Math.min(H,run-V)),35);
 if(extra>0){slice(864,49,710*extra,77);slice(173+849*(1-extra),779,849*extra,69)}
 borderCanvas.style.visibility='visible';borderFinal.style.opacity='0';return false;
}
const eventOrnaments=[...eventScene.querySelectorAll('.event-ornament')].map(canvas=>{
 const side=canvas.dataset.ornament,src=new Image(),map=new Image();
 src.src='assets/event-v36/ornament-'+side+'.webp';map.src='assets/event-v36/ornament-'+side+'-time.png';
 return {canvas,src,map,data:null,last:-1,bins:null,drawn:0};
});
function prepareEventOrnament(o){
 if(o.data)return true;
 if(!o.src.complete||!o.src.naturalWidth||!o.map.complete||!o.map.naturalWidth)return false;
 const maxW=phoneViewport.matches?400:520;if(o.canvas.width>maxW){const k=maxW/o.canvas.width;o.canvas.height=Math.round(o.canvas.height*k);o.canvas.width=maxW;}
 const c=o.canvas.getContext('2d'),w=o.canvas.width,h=o.canvas.height,buf=document.createElement('canvas');buf.width=w;buf.height=h;
 const b=buf.getContext('2d',{willReadFrequently:true});
 b.drawImage(o.src,0,0,w,h);o.data=b.getImageData(0,0,w,h);b.clearRect(0,0,w,h);b.drawImage(o.map,0,0,w,h);
 const time=b.getImageData(0,0,w,h).data;
 o.bins=Array.from({length:256},()=>[]);
 for(let i=0;i<o.data.data.length;i+=4)if(o.data.data[i+3])o.bins[time[i]].push(i);
 o.visible=c.createImageData(w,h);o.last=-1;o.drawn=0;return true;
}
function resetEventReveal(){
 releaseFrameGlint(eventIndex);
 clearEngagementTitle();eventDone=false;eventLast=-Infinity;
 borderFinal.style.opacity='0';borderCanvas.style.visibility='visible';borderCanvas.getContext('2d')?.clearRect(0,0,borderCanvas.width,borderCanvas.height);
 for(const o of eventOrnaments){o.canvas.getContext('2d').clearRect(0,0,o.canvas.width,o.canvas.height);o.last=-1;o.drawn=0;if(o.visible)o.visible.data.fill(0);}

 eventScene.dataset.borderProgress='0';eventScene.dataset.ornamentProgress='0';
}
function updateEventReveal(now){
 if(active!==eventIndex||eventDone||now-eventLast<35)return;eventLast=now;
 const t=reduced.matches?100:Math.max(0,(now-sceneEntered)/1000);
 const main=smooth01((t-1.15)/4.45);
 const extra=smooth01((t-3.20)/2.40);
 // Both strokes begin at the blooming flower and meet at the adjacent corner.
 const borderDone=paintEventBorder(main,extra);
 eventScene.dataset.borderProgress=main.toFixed(3);
 const f=smooth01((t-1.60)/4.85);
 eventScene.dataset.ornamentProgress=f.toFixed(3);
 for(const o of eventOrnaments){
  if(!prepareEventOrnament(o))continue;
  const n=Math.floor(f*255);if(n<=o.last)continue;
  // Each ink pixel is revealed according to its arrival along the actual
  // connected line, not a fade or a rectangular wipe.
  for(let j=o.last+1;j<=n;j++)for(const i of o.bins[j]){o.visible.data[i]=o.data.data[i];o.visible.data[i+1]=o.data.data[i+1];o.visible.data[i+2]=o.data.data[i+2];o.visible.data[i+3]=o.data.data[i+3];o.drawn++;}
  o.last=n;
  const c=o.canvas.getContext('2d');if(n===255){c.clearRect(0,0,o.canvas.width,o.canvas.height);c.drawImage(o.src,0,0,o.canvas.width,o.canvas.height);}else c.putImageData(o.visible,0,0);
  o.canvas.dataset.revealed=o.drawn;
 }
 if(borderDone&&eventOrnaments.every(o=>o.last===255))eventDone=true;
}
function startGroomBurst(target){
 if(!pixelCtx||active!==groomIndex||target!==eventIndex)return false;
 const source=scenes[active],snap=capturePortrait(source);if(!snap)return false;
 const {image,ic,rect}=snap,W=stage.clientWidth,H=stage.clientHeight,stageRect=stage.getBoundingClientRect(),x0=rect.left-stageRect.left,y0=rect.top-stageRect.top;
 if(!image.width||!image.height)return false;
 const raw=ic.getImageData(0,0,image.width,image.height).data,r=rng(729231),sx=rect.width/image.width,sy=rect.height/image.height;
 const step=Math.max(1,Math.round(Math.sqrt(image.width*image.height/(phoneViewport.matches?2300:4800)))),queue=[],groups=new Map();
 for(let y=0;y<image.height;y+=step)for(let x=0;x<image.width;x+=step){
  let a=0,rr=0,gg=0,bb=0;const bw=Math.min(step,image.width-x),bh=Math.min(step,image.height-y);
  for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){const k=((y+j)*image.width+x+i)*4,v=raw[k+3];a+=v;rr+=raw[k]*v;gg+=raw[k+1]*v;bb+=raw[k+2]*v}
  if(!a)continue;
  const px=x0+(x+bw*.5)*sx,py=y0+(y+bh*.5)*sy;
  // A firecracker releases all its fragments almost at once in genuinely
  // independent directions. Mix radial trajectories with random azimuths
  // and full-viewport destinations so that the former right-side portrait
  // cannot bias the effect toward the right edge.
  const tx=r()*W,ty=r()*H,theta=r()<.52?Math.atan2(ty-py,tx-px)+(r()-.5)*.95:r()*Math.PI*2,
    speed=Math.max(W,H)*(.67+1.15*r()),color=r()<.22?['#ba8b40','#986632','#d7ac51'][Math.floor(r()*3)]:'rgb('+[rr/a,gg/a,bb/a].map(v=>Math.min(255,Math.round(v/24)*24)).join(',')+')';
  const p={ox:x,oy:y,bw,bh,x:px,y:py,release:.002+.092*r(),life:.72+.84*r(),
   vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed,curve:(r()-.5)*85,alpha:Math.min(1,a/(255*bw*bh)),
   size:.55+.48*r(),color};
  if(!groups.has(color))groups.set(color,[]);p.group=groups.get(color);queue.push(p);
 }
 if(!queue.length)return false;
 queue.sort((a,b)=>a.release-b.release);
 clearTimeout(timer);source.classList.add('portrait-dissolved');
 // Enter once, immediately. Frame 6 stays active from initial seed through
 // the completed border, so there is no second reset or flicker.
 go(target,false,true);clearTimeout(timer);
 const ratio=canvasRatio(W,H,1);
 signPixels.width=Math.round(W*ratio);signPixels.height=Math.round(H*ratio);pixelCtx.setTransform(ratio,0,0,ratio,0,0);
 groomBurst={started:sceneEntered,source:source,queue,groups,next:0,image,ic,x0,y0,width:rect.width,height:rect.height,W,H,last:-Infinity};
 signPixels.style.visibility='visible';signPixels.dataset.burstFragments=queue.length;signPixels.dataset.burstPixelRange='0.55–1.03 CSS px';signPixels.dataset.burstReleased='0';signPixels.dataset.burstProgress='0';
 renderGroomBurst(performance.now());return true;
}
function renderGroomBurst(now){
 const e=groomBurst;if(!e)return;if(e.kind==='portrait-blast'){renderPortraitBlast(now);return}const t=Math.max(0,(now-e.started)/1000);
 if(now-e.last<(mobile.matches?25:12)&&t<1.68)return;e.last=now;
 while(e.next<e.queue.length&&e.queue[e.next].release<=t){const p=e.queue[e.next++];e.ic.clearRect(p.ox,p.oy,p.bw,p.bh);p.group.push(p);}
 pixelCtx.clearRect(0,0,e.W,e.H);pixelCtx.globalAlpha=1;if(e.next<e.queue.length)pixelCtx.drawImage(e.image,e.x0,e.y0,e.width,e.height);
 let live=0;
 for(const [color,group] of e.groups){pixelCtx.fillStyle=color;let k=0;
  for(const p of group){const age=t-p.release,u=age/p.life;if(u>=1)continue;group[k++]=p;live++;
   // Strong immediate expansion, air drag and slight downward drift.
   // Tiny sparks fade independently instead of marching into another shape.
   const travel=(1-Math.exp(-2.05*age))/2.05;
   const x=p.x+p.vx*travel+p.curve*u*u,y=p.y+p.vy*travel+46*age*age;
   pixelCtx.globalAlpha=Math.min(1,p.alpha*.96+.10)*Math.pow(1-u,.83);const size=p.size*(1-.21*u);
   pixelCtx.fillRect(x,y,size,size);
  }group.length=k;
 }
 pixelCtx.globalAlpha=1;signPixels.dataset.burstProgress=Math.min(1,t/1.68).toFixed(3);signPixels.dataset.burstInFlight=live;signPixels.dataset.burstReleased=e.next.toString();
 if(t>=1.68||e.next===e.queue.length&&!live){groomBurst=null;pixelCtx.clearRect(0,0,e.W,e.H);signPixels.style.visibility='hidden';signPixels.dataset.burstProgress='1.000';signPixels.dataset.burstInFlight='0';signPixels.width=signPixels.height=1;lastWheel=performance.now();startTimer();}
}

// Sakharpuda uses the same left-to-centre spiral formation as Haldi.
// The particles are sampled from the already shaped gold glyph canvas,
// and land at its measured position inside the animated frame.
const engagementSpiral=eventScene.querySelector('.engagement-spiral'),engagementSpiralCtx=engagementSpiral.getContext('2d');
let engagementDust=null,engagementFormed=false;
function clearEngagementTitle(){
 engagementDust=null;engagementFormed=false;
 engagementSpiral.style.visibility='hidden';engagementSpiral.width=engagementSpiral.height=1;
}
function buildEngagementTitle(st){
 if(!engagementSpiralCtx||!st?.original)return null;
 const W=stage.clientWidth,H=stage.clientHeight,raw=st.original.data,sw=st.original.width,sh=st.original.height;
 let occupied=0;for(let i=3;i<raw.length;i+=4)if(raw[i]>90)occupied++;
 const quota=phoneViewport.matches?1900:3400,step=Math.max(1,Math.ceil(Math.sqrt(occupied/quota))),random=rng(126287);
 const groups=Array.from({length:6},()=>[]),palette=['#75471a','#98611c','#b77b25','#ca9234','#dcab4e','#d6a34a'];
 for(let y=0;y<sh;y+=step)for(let x=0;x<sw;x+=step){
  const n=(y*sw+x)*4;if(raw[n+3]<85)continue;
  const group=Math.max(0,Math.min(5,Math.round((raw[n]-100)/30)));
  groups[group].push({x:(x+.5)/sw-.5,y:(y+.5)/sh-.5,wave:Math.floor(random()*18),rad:.78+random()*.32,lane:(random()-.5)*.85,size:.88+random()*.38});
 }
 const ratio=canvasRatio(W,H,1);
 engagementSpiral.width=Math.round(W*ratio);engagementSpiral.height=Math.round(H*ratio);
 engagementSpiralCtx.setTransform(ratio,0,0,ratio,0,0);
 engagementSpiral.dataset.particleCount=String(groups.reduce((n,g)=>n+g.length,0));
 engagementSpiral.dataset.motion='left-spiral-in';engagementSpiral.style.visibility='visible';
 return {W,H,groups,palette,last:-Infinity};
}
function drawEngagementTitle(now){
 const st=states[eventIndex];if(!st?.ready)return;
 const elapsed=Math.max(0,(now-sceneEntered)/1000),t=elapsed-2.45,END=4.85;
 if(reduced.matches){window.Template3Ink?.setProgress(st,1);return}
 if(t<0){window.Template3Ink?.setProgress(st,0);return}
 const opacity=smooth01((t-3.6)/1.25);
 if(t>=END){
  window.Template3Ink?.setProgress(st,1);
  st.canvas.style.transform='none';
  if(!engagementFormed){clearEngagementTitle();engagementFormed=true}
  eventScene.dataset.titleParticleProgress='1.000';window.Template3Ink?.shine(st,now);return;
 }
 if(!engagementDust)engagementDust=buildEngagementTitle(st);
 const e=engagementDust;
 st.canvas.style.transform='scale('+(.82+.18*smooth01(t/END)).toFixed(3)+')';
 window.Template3Ink?.setProgress(st,opacity);
 if(!e||now-e.last<30)return;e.last=now;
 const b=st.canvas.getBoundingClientRect(),r=stage.getBoundingClientRect(),cx=b.left-r.left+b.width*.5,cy=b.top-r.top+b.height*.5;
 const rx=cx+24,ry=Math.min(e.H*.31,rx*.90),waves=[];
 for(let i=0;i<18;i++){
  const f=ganeshClamp01((t-i*.045)/3.85),p=f*Math.PI*4.4,orbit=Math.pow(Math.sin(Math.PI*f),.8)*Math.pow(1-f,.65);
  waves.push({visible:f>0,center:-24+rx*(1-Math.pow(1-f,1.25)),co:Math.cos(p)*orbit,si:Math.sin(p)*orbit,rad:1-f,land:smooth01((f-.20)/.80)});
 }
 const c=engagementSpiralCtx;c.clearRect(0,0,e.W,e.H);c.globalAlpha=(1-opacity)*smooth01(t/.25);
 for(let i=0;i<e.groups.length;i++){
  c.fillStyle=e.palette[i];c.beginPath();
  for(let j=0;j<e.groups[i].length;j+=visualStride){
   const q=e.groups[i][j],w=waves[q.wave];if(!w.visible)continue;
   const x=w.center+rx*.55*q.rad*w.si+rx*.22*q.lane*w.co+q.x*b.width*w.land,
         y=cy+ry*.82*q.rad*w.co+ry*q.lane*(.52*w.rad+.50*w.si)+q.y*b.height*w.land,s=q.size*(.84+.18*w.land);
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>e.W||y>e.H)continue;
   c.rect(x-s*.5,y-s*.5,s,s);
  }c.fill();
 }
 c.globalAlpha=1;eventScene.dataset.titleParticleProgress=Math.min(1,t/END).toFixed(3);
}

// Haldi: sample the actual fully shaped Marathi gold title into a fine
// particle mask. Both the dust and final raster share a single zoom pivot.
let haldiEngineIndex=haldiIndex,haldiScene=scenes[haldiIndex],haldiContent=haldiScene.querySelector('.haldi-content'),
 haldiTitle=haldiScene.querySelector('.haldi-title'),haldiArt=haldiScene.querySelector('.haldi-title-art'),
 haldiCanvas=haldiScene.querySelector('.haldi-spiral'),haldiCtx=haldiCanvas.getContext('2d'),haldiNative=haldiTitle.querySelector('.haldi-title-source');
let haldiDust=null;
const HALDI_FORM_END=5.35,HALDI_ZOOM_END=6.55;
function clearHaldi(index=haldiEngineIndex){
 if(index!==haldiEngineIndex)return;
 if(haldiDust&&haldiCtx)haldiCtx.clearRect(0,0,haldiDust.W,haldiDust.H);
 haldiDust=null;haldiCanvas.width=haldiCanvas.height=1;
}
function buildHaldiTitle(){
 if(!haldiCtx)return false;
 haldiContent.style.setProperty('--haldi-zoom','1');
 haldiScene.classList.add('haldi-canvas-ready');
 const r=haldiArt.getBoundingClientRect(),bounds=haldiCanvas.getBoundingClientRect(),pivot=haldiContent.getBoundingClientRect(),W=bounds.width,H=bounds.height;
 if(r.width<2||r.height<2||W<2||H<2)return false;
 const dpr=phoneViewport.matches?1.25:1.5,cw=r.width,ch=r.height;
 haldiArt.width=Math.round(cw*dpr);haldiArt.height=Math.round(ch*dpr);
 const a=haldiArt.getContext('2d');if(!a)return false;
 a.setTransform(dpr,0,0,dpr,0,0);a.clearRect(0,0,cw,ch);
 let fs=parseFloat(getComputedStyle(haldiTitle).fontSize)||50;
 const phrase=haldiTitle.querySelector('.haldi-title-source').textContent.trim(),font=' "MR-gotu",serif';
 a.font='700 '+fs+'px'+font;if('lang' in a)a.lang='mr';
 const tw=a.measureText(phrase).width;
 fs=Math.min(fs,fs*(cw-8)/Math.max(1,tw));a.font='700 '+fs+'px'+font;
 a.textAlign='center';a.textBaseline='alphabetic';
 // The target is sampled as one shaped run. The finished title is
 // the actual native web text, never a collection of separate glyphs.
 // Match its line-height and font-size to the particle target.
 const m=a.measureText(phrase),ascent=m.actualBoundingBoxAscent||fs*.95,desc=m.actualBoundingBoxDescent||fs*.18,
  fontAscent=m.fontBoundingBoxAscent||ascent,fontDesc=m.fontBoundingBoxDescent||desc,
  base=(ch-fontAscent-fontDesc)*.5+fontAscent;
 haldiNative.style.setProperty('--haldi-title-size',fs.toFixed(3)+'px');
 haldiNative.style.setProperty('--haldi-title-line',ch.toFixed(3)+'px');
 a.fillStyle=window.Template3Ink?.metallicFill(a,base-ascent,base+desc)||'#a97629';
 a.fillText(phrase,cw/2,base);
 haldiArt.style.opacity='0';
 const quota=phoneViewport.matches?1800:3200,pitch=Math.max(.8,Math.sqrt(cw*ch*.32/quota)),sw=Math.ceil(cw/pitch),sh=Math.ceil(ch/pitch);
 const sm=document.createElement('canvas');sm.width=sw;sm.height=sh;
 const sx=sm.getContext('2d',{willReadFrequently:true});sx.drawImage(haldiArt,0,0,sw,sh);
 const pix=sx.getImageData(0,0,sw,sh).data,prng=rng(784312);
 const groups=Array.from({length:6},()=>[]),palette=['#75471a','#98611c','#b77b25','#ca9234','#dcab4e','#d6a34a'];
 const px=pivot.left-bounds.left+pivot.width*.5,py=pivot.top-bounds.top+pivot.height*.5;
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
  const i=(y*sw+x)*4;if(pix[i+3]<75)continue;
  const val=Math.max(0,Math.min(5,Math.round((pix[i]-100)/30)));
  groups[val].push({x:r.left-bounds.left+(x+.5)*cw/sw-px,y:r.top-bounds.top+(y+.5)*ch/sh-py,wave:Math.floor(prng()*18),rad:.78+prng()*.32,lane:(prng()-.5)*.85,size:Math.min(1.25,Math.max(.86,pitch*.82))*(.88+prng()*.22)});
 }
 const density=canvasRatio(W,H,1);
 haldiCanvas.width=Math.round(W*density);haldiCanvas.height=Math.round(H*density);haldiCtx.setTransform(density,0,0,density,0,0);
 haldiDust={W,H,px,py,groups,palette,last:-Infinity};
 haldiCanvas.dataset.particleCount=String(groups.reduce((z,g)=>z+g.length,0));
 haldiCanvas.dataset.motion='left-spiral-in';haldiCanvas.dataset.pixelPitch=pitch.toFixed(2);
 return true;
}
function startHaldi(index=haldiIndex){
 clearHaldi();
 haldiEngineIndex=index;haldiScene=scenes[index];haldiContent=haldiScene.querySelector('.haldi-content');
 haldiTitle=haldiScene.querySelector('.haldi-title');haldiArt=haldiScene.querySelector('.haldi-title-art');
 haldiCanvas=haldiScene.querySelector('.haldi-spiral');haldiCtx=haldiCanvas.getContext('2d');haldiNative=haldiTitle.querySelector('.haldi-title-source');
haldiArt.style.opacity='0';haldiNative.style.opacity='0';haldiScene.dataset.spiralProgress='0.000';haldiScene.classList.remove('haldi-static');
 try{if(!buildHaldiTitle())throw Error('Title canvas unavailable');drawHaldi(sceneEntered)}
 catch(e){haldiScene.classList.remove('haldi-canvas-ready');haldiScene.classList.add('haldi-static');haldiContent.style.setProperty('--haldi-zoom','1');haldiArt.style.opacity='0';haldiNative.style.opacity='1';clearHaldi();}
}
function refreshHaldi(){
 if(!ready||!isSpiralCeremony(active)||active!==haldiEngineIndex)return;
 try{if(buildHaldiTitle())drawHaldi(performance.now())}catch(e){haldiScene.classList.remove('haldi-canvas-ready');haldiContent.style.setProperty('--haldi-zoom','1');haldiNative.style.opacity='1';clearHaldi()}
}
function drawHaldi(now){
 if(haldiScene.classList.contains('haldi-static'))return;
 if(!haldiDust&&haldiScene.dataset.spiralProgress==='1.000'&&haldiContent.style.getPropertyValue('--haldi-zoom')==='1.0000')return;
 const t=Math.max(0,(now-sceneEntered)/1000),e=haldiDust,zoom=reduced.matches?1:.72+.28*smooth01(t/HALDI_ZOOM_END);
 haldiContent.style.setProperty('--haldi-zoom',zoom.toFixed(4));
 const opacity=reduced.matches?1:smooth01((t-4.12)/1.23);haldiNative.style.opacity=opacity.toFixed(4);
 haldiScene.dataset.spiralProgress=(reduced.matches?1:Math.min(1,t/HALDI_FORM_END)).toFixed(3);
 if(!e)return;
 if(reduced.matches||t>=HALDI_FORM_END){clearHaldi();return}
 // Each wave rotates and contracts independently. Batched path draws keep
 // thousands of sub-pixel dots inexpensive on portrait phones.
 if(now-e.last<28)return;e.last=now;
 haldiCtx.clearRect(0,0,e.W,e.H);
 // The centre of the spiral itself travels from beyond the LEFT edge
 // to the title. Its radius grows gently, then contracts to zero, so
 // the trail never appears to enter from the right.
 const rx=e.px+24,ry=Math.min(e.H*.36,rx*.94),waves=[];
 for(let i=0;i<18;i++){
  const f=ganeshClamp01((t-i*.055)/4.25),p=f*Math.PI*4.4,
   orbit=Math.pow(Math.sin(Math.PI*f),.8)*Math.pow(1-f,.65);
  waves.push({visible:f>0,center:-24+rx*(1-Math.pow(1-f,1.25)),co:Math.cos(p)*orbit,si:Math.sin(p)*orbit,rad:1-f,land:smooth01((f-.20)/.80)});
 }
 haldiCtx.globalAlpha=(1-opacity)*smooth01(t/.25);
 for(let i=0;i<e.groups.length;i++){
  haldiCtx.fillStyle=e.palette[i];haldiCtx.beginPath();
  for(let j=0;j<e.groups[i].length;j+=visualStride){const q=e.groups[i][j];
   const w=waves[q.wave];if(!w.visible)continue;
   const x=w.center+rx*.55*q.rad*w.si+rx*.22*q.lane*w.co+q.x*w.land*zoom,
         y=e.py+ry*.82*q.rad*w.co+ry*q.lane*(.52*w.rad+.50*w.si)+q.y*w.land*zoom,s=q.size*(.84+.18*w.land);
   if(x<0||x>e.W||y<0||y>e.H)continue;
   haldiCtx.rect(x-s*.5,y-s*.5,s,s);
  }
  haldiCtx.fill();
 }
 haldiCtx.globalAlpha=1;
}
if(document.fonts)document.fonts.load('700 45px "MR-gotu"','हळदी समारंभ स्वागत समारंभ').then(()=>{if(ready&&isSpiralCeremony(active))refreshHaldi()}).catch(()=>{});

// The user-provided sunflower lineart has an offline stroke-distance
// clock. The tiny draw front follows connected ink; the finished art
// replaces its pixel-identical canvas and releases the render buffers.
const mangalScene=scenes[mangalIndex],mangalBorder=mangalScene.querySelector('.mangal-frame-art'),
 mangalImage=mangalBorder.querySelector('img'),mangalCanvas=mangalBorder.querySelector('canvas:not(.gilded-frame-glint)'),
 mangalClock=new Image();
mangalClock.src='assets/mangal-v64/stroke-time.png';
let mangalDraw=null,mangalDone=false;
function finishMangal(){
 mangalDone=true;mangalBorder.classList.add('frame-drawn');mangalCanvas.width=mangalCanvas.height=1;
 mangalDraw=null;mangalScene.dataset.drawProgress='1.000';
}
function releaseMangal(){
 releaseFrameGlint(mangalIndex);
 mangalCanvas.width=mangalCanvas.height=1;mangalDraw=null;mangalDone=false;
 mangalBorder.classList.remove('frame-drawn');
}
function resetMangal(){
 releaseMangal();mangalScene.dataset.drawProgress='0.000';
 if(reduced.matches)finishMangal();
}
function prepareMangal(){
 if(mangalDraw)return true;
 if(!mangalImage.complete||!mangalImage.naturalWidth||!mangalClock.complete||!mangalClock.naturalWidth)return false;
 const w=phoneViewport.matches?800:1100,h=Math.round(w*900/1600),c=mangalCanvas;
 c.width=w;c.height=h;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(mangalClock,0,0,w,h);const times=ctx.getImageData(0,0,w,h).data;
 ctx.clearRect(0,0,w,h);ctx.drawImage(mangalImage,0,0,w,h);
 const src=ctx.getImageData(0,0,w,h),visible=ctx.createImageData(w,h),bins=Array.from({length:256},()=>[]);
 visible.data.set(src.data);
 for(let i=0;i<src.data.length;i+=4){if(src.data[i+3])bins[times[i]].push(i+3);visible.data[i+3]=0}
 ctx.clearRect(0,0,w,h);mangalDraw={ctx,src,visible,bins,last:-12,frame:-Infinity};return true;
}
function drawMangal(now){
 if(mangalDone)return;
 if(reduced.matches){finishMangal();return}
 const t=Math.max(0,(now-sceneEntered)/1000);
 if(t>=6.5){finishMangal();return}
 if(!prepareMangal())return;
 const d=mangalDraw;
 if(now-d.frame<34)return;d.frame=now;
 const p=Math.min(1,Math.max(0,(t-2.0)/4.38)),front=Math.floor(p*263);
 if(front===d.last)return;
 for(let j=Math.max(0,d.last-8);j<=Math.min(255,front);j++){
  const f=smooth01((front-j)/8);
  for(const i of d.bins[j])d.visible.data[i]=Math.round(d.src.data[i]*f);
 }
 d.ctx.putImageData(d.visible,0,0);d.last=front;
 mangalScene.dataset.drawProgress=p.toFixed(3);
}
// Real metallic glints: a narrow, angled band clipped to the actual
// alpha of the gold border. Static border remains visible at all times;
// release overlay backing store outside each brief sweep.
const giltFrames=new Map([
 [eventIndex,{canvas:eventScene.querySelector('.gilded-frame-glint'),src:borderSource,ready:()=>eventDone,start:5.65}],
 [mangalIndex,{canvas:mangalBorder.querySelector('.gilded-frame-glint'),src:mangalImage,ready:()=>mangalDone,start:6.6}]
]);
function releaseFrameGlint(index){
 const g=giltFrames.get(index);if(!g)return;
 g.canvas.style.visibility='hidden';g.canvas.width=g.canvas.height=1;g.last=-Infinity;g.on=false;
}
function drawFrameGlint(now){
 const g=giltFrames.get(active);if(!g||!g.ready()||reduced.matches)return;
 const age=(now-sceneEntered)/1000-g.start;
 const phase=age%6.8;
 if(age<0||phase>2.5){if(g.on)releaseFrameGlint(active);return}
 if(now-(g.last||0)<(phoneViewport.matches?50:34))return;g.last=now;
 const c=g.canvas;
 if(!g.on){
  const w=phoneViewport.matches?650:900,h=Math.round(w*g.src.naturalHeight/g.src.naturalWidth);
  if(!h)return;c.width=w;c.height=h;c.style.visibility='visible';g.on=true;
 }
 const ctx=c.getContext('2d'),W=c.width,H=c.height,x=-.28*W+(phase/2.5)*1.56*W;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);ctx.drawImage(g.src,0,0,W,H);
 ctx.globalCompositeOperation='source-in';
 const f=ctx.createLinearGradient(x-W*.14,H,x+W*.14,0);
 for(const [v,color] of [[0,'rgba(255,227,141,0)'],[.32,'rgba(255,227,141,0)'],[.43,'rgba(255,211,108,.40)'],[.49,'rgba(255,248,210,.92)'],[.52,'rgba(255,255,239,.94)'],[.57,'rgba(250,205,97,.42)'],[.68,'rgba(255,227,141,0)'],[1,'rgba(255,227,141,0)']])f.addColorStop(v,color);
 ctx.fillStyle=f;ctx.fillRect(0,0,W,H);ctx.restore();
 c.dataset.glintPhase=(phase/2.5).toFixed(3);
}
// Snapshot the already-shaped Haldi title into immediately released tiny
// chips. The other sections fade; the next scene starts only after the
// last gold flecks have dispersed.
function startHaldiExit(target){
 if(!pixelCtx||!haldiArt.width||!haldiArt.height||parseFloat(haldiNative.style.opacity||'0')<.1)return false;
 const W=stage.clientWidth,H=stage.clientHeight,sr=stage.getBoundingClientRect(),r=haldiArt.getBoundingClientRect(),x0=r.left-sr.left,y0=r.top-sr.top;
 if(r.width<2||r.height<2)return false;
 const image=document.createElement('canvas');image.width=haldiArt.width;image.height=haldiArt.height;const ic=image.getContext('2d',{willReadFrequently:true});ic.drawImage(haldiArt,0,0);
 const raw=ic.getImageData(0,0,image.width,image.height).data,sx=r.width/image.width,sy=r.height/image.height;
 const step=Math.max(1,Math.round(Math.sqrt(image.width*image.height/(phoneViewport.matches?2200:4000)))),random=rng(54219),queue=[];
 for(let y=0;y<image.height;y+=step)for(let x=0;x<image.width;x+=step){
  let a=0,rr=0,gg=0,bb=0;const bw=Math.min(step,image.width-x),bh=Math.min(step,image.height-y);
  for(let j=0;j<bh;j++)for(let k=0;k<bw;k++){const i=((y+j)*image.width+x+k)*4,v=raw[i+3];a+=v;rr+=raw[i]*v;gg+=raw[i+1]*v;bb+=raw[i+2]*v}
  if(!a)continue;
  const px=x0+(x+bw*.5)*sx,py=y0+(y+bh*.5)*sy,angle=random()*Math.PI*2,speed=Math.max(W,H)*(.32+.9*random());
  queue.push({x,y,bw,bh,px,py,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,curve:(random()-.5)*95,delay:random()*.21,life:.75+random()*.78,size:.58+random()*.52,color:'rgb('+[rr/a,gg/a,bb/a].map(v=>Math.round(v/18)*18).join(',')+')',alpha:Math.min(1,a/(255*bw*bh))});
 }
 if(!queue.length)return false;
 queue.sort((a,b)=>a.delay-b.delay);
 clearTimeout(timer);clearHaldi();
 haldiScene.classList.add('haldi-exiting');
 const ratio=canvasRatio(W,H,1);
 signPixels.width=Math.round(W*ratio);signPixels.height=Math.round(H*ratio);pixelCtx.setTransform(ratio,0,0,ratio,0,0);
 signPixels.style.visibility='visible';signPixels.dataset.haldiExitCount=String(queue.length);signPixels.dataset.haldiExitProgress='0.000';
 haldiExit={target,started:performance.now(),queue,next:0,live:[],image,ic,W,H,x0,y0,w:r.width,h:r.height,last:-Infinity};
 return true;
}
function drawHaldiExit(now){
 const e=haldiExit;if(!e)return;const t=Math.max(0,(now-e.started)/1000);
 if(now-e.last<(mobile.matches?23:12)&&t<1.82)return;e.last=now;
 while(e.next<e.queue.length&&e.queue[e.next].delay<=t){const p=e.queue[e.next++];e.ic.clearRect(p.x,p.y,p.bw,p.bh);e.live.push(p)}
 pixelCtx.clearRect(0,0,e.W,e.H);pixelCtx.globalAlpha=1;
 if(e.next<e.queue.length)pixelCtx.drawImage(e.image,e.x0,e.y0,e.w,e.h);
 let k=0;
 for(const p of e.live){const age=t-p.delay,u=age/p.life;if(u>=1)continue;e.live[k++]=p;
  const travel=(1-Math.exp(-1.95*age))/1.95,x=p.px+p.vx*travel+p.curve*u*u,y=p.py+p.vy*travel+32*age*age;
  pixelCtx.fillStyle=p.color;pixelCtx.globalAlpha=p.alpha*Math.pow(1-u,.82);pixelCtx.fillRect(x,y,p.size,p.size);
 }e.live.length=k;pixelCtx.globalAlpha=1;
 signPixels.dataset.haldiExitProgress=Math.min(1,t/1.82).toFixed(3);
 if(t>=1.82||e.next===e.queue.length&&!e.live.length){
  const target=e.target;haldiExit=null;pixelCtx.clearRect(0,0,e.W,e.H);signPixels.style.visibility='hidden';signPixels.dataset.haldiExitProgress='1.000';signPixels.width=signPixels.height=1;
  go(target,false,true);
 }
}

// Phone-specific portrait reveal. Keep the actual high-resolution artwork
// in composited image layers. No giant raster rebuild or per-tile drawImage
// calls during the transition, and no canvas-to-image swap at the handoff.
let mobilePortraitState=null;
const PHONE_PORTRAIT_END=3.65;
function configurePhonePortrait(sc,seconds,settled=false){
 const p=sc.querySelector('.portrait-layered');
 const t=Math.max(0,seconds),ease=smooth01;
 const radius=settled?145:Math.min(145,7+138*ease((t-.06)/4.12));
 const bloom=settled?1:Math.max(0,Math.min(1,(t-.64)/3.72)),photo=settled?1:ease((t-4.03)/1.15);
 p.style.setProperty('--phone-line-radius',radius.toFixed(2)+'%');p.style.setProperty('--stable-line-radius',(radius*.52).toFixed(2)+'%');
 p.classList.toggle('phone-line-settled',radius>=144.9);p.classList.toggle('phone-flower-settled',bloom>=.999);
 p.style.setProperty('--phone-line-turn',(t*360/49).toFixed(3)+'deg');
 // Flower artwork stays in its original registered position and size.
 // Individual opaque petal strokes are drawn in a separate fixed raster.
 p.style.setProperty('--phone-flower-opacity',settled||bloom>=1?'1':'0');
 p.style.setProperty('--phone-flower-scale','1');
 p.style.setProperty('--phone-flower-radius',(18+56*bloom).toFixed(2)+'%');
 p.style.setProperty('--phone-photo',photo.toFixed(3));
 p.dataset.phoneReveal=Math.min(1,t/4.28).toFixed(3);p.dataset.phoneBloom=bloom.toFixed(3);p.dataset.phoneRotation=(t*360/49).toFixed(3);p.dataset.phonePhoto=photo.toFixed(3);
}
// Create actual fine raster cells; every opaque region belongs to a cell.
// No per-frame readback, no expensive imageData update, and all tile writes
// happen exactly once. The budget scales with viewport/device.
function fineCells(image,budget){
 const w=image.width,h=image.height,ctx=image.getContext('2d',{willReadFrequently:true});
 const imageData=ctx.getImageData(0,0,w,h),raw=imageData.data;let occupied=0;
 for(let i=3;i<raw.length;i+=4)if(raw[i])occupied++;
 let step=Math.max(1,Math.ceil(Math.sqrt(occupied/Math.max(1,budget))));
 function collect(){
  const cells=[];
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
   const bw=Math.min(step,w-x),bh=Math.min(step,h-y);let a=0,rr=0,gg=0,bb=0;
   for(let yy=0;yy<bh;yy++)for(let xx=0;xx<bw;xx++){const k=((y+yy)*w+x+xx)*4,alpha=raw[k+3];if(!alpha)continue;a+=alpha;rr+=raw[k]*alpha;gg+=raw[k+1]*alpha;bb+=raw[k+2]*alpha}
   if(!a)continue;
   const r=rr/a,g=gg/a,b=bb/a,color=g>r*1.08?'#88884f':r>205?'#ddb35c':r>155?'#bd8a40':r>95?'#95652d':'#6f4a32';
   cells.push({x,y,bw,bh,px:x+bw*.5,py:y+bh*.5,color,alpha:Math.min(1,a/(255*bw*bh))});
  }return cells;
 }
 let cells=collect();while(cells.length>budget*1.12){step++;cells=collect()}
 return {cells,step,imageData};
}
function prepareLanding(sc){
 const art=sc.querySelector('.portrait-layered'),line=sc.querySelector('.portrait-lineart'),canvas=sc.querySelector('.portrait-reveal'),r=art.getBoundingClientRect(),st=stage.getBoundingClientRect();
 if(!line.naturalWidth||r.width<10)return null;
 const side=Math.max(180,Math.min(phoneViewport.matches?440:650,Math.round(r.width*(phoneViewport.matches?1.15:1.3))));
 const raster=document.createElement('canvas');raster.width=raster.height=side;
 const rc=raster.getContext('2d',{willReadFrequently:true});rc.drawImage(line,0,0,side,side);
 const {cells,imageData}=fineCells(raster,phoneViewport.matches?2900:4600);
 cells.sort((a,b)=>Math.hypot(a.px-side*.5,a.py-side*.5)-Math.hypot(b.px-side*.5,b.py-side*.5));
 if(!cells.length)return null;
 canvas.width=canvas.height=side;canvas.style.visibility='';const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.clearRect(0,0,side,side);
 const visible=ctx.createImageData(side,side);visible.data.set(imageData.data);for(let i=3;i<visible.data.length;i+=4)visible.data[i]=0;
 const W=stage.clientWidth,H=stage.clientHeight,cx=r.left-st.left+r.width/2,cy=r.top-st.top+r.height/2;
 return {sc,canvas,ctx,raster,cells,side,cx,cy,W,H,scale:r.width/side,landed:0,visible,imageData,dirty:false};
}
function assignLanding(d,points){
 // Each arriving source grain deposits actual gold pixels in order from
 // inner ring to outer floral vines. Source and destination are one flow.
 points.sort((a,b)=>a.arrival-b.arrival);
 for(let i=0;i<points.length;i++){
  const p=points[i],first=Math.floor(i*d.cells.length/points.length),last=Math.floor((i+1)*d.cells.length/points.length);
  p.first=first;p.last=last;
  const l=d.cells[Math.min(d.cells.length-1,Math.floor((first+last)*.5))];
  const dx=(l.px-d.side*.5)*d.scale,dy=(l.py-d.side*.5)*d.scale;
  p.r1=Math.hypot(dx,dy);p.a1=Math.atan2(dy,dx);
 }
}
function depositGrain(d,p){
 if(p.deposited)return;p.deposited=true;
 for(let j=p.first;j<p.last;j++){const q=d.cells[j];for(let y=0;y<q.bh;y++)for(let x=0;x<q.bw;x++){const i=((q.y+y)*d.side+q.x+x)*4+3;d.visible.data[i]=d.imageData.data[i]}d.landed++;d.dirty=true}
}
function flushLanding(d){if(d.dirty){d.ctx.putImageData(d.visible,0,0);d.dirty=false}
 }
function finishLanding(d){
 if(!d)return;
 // Fully deposited raster and exact high-res image have been rotating on
 // the same CSS timeline; no orientation or position reset on handoff.
 flushLanding(d);
 d.canvas.dataset.landed=String(d.cells.length);d.canvas.dataset.total=String(d.cells.length);
 d.sc.classList.remove('portrait-pixel-forming');d.sc.classList.add('portrait-revealed');
 d.canvas.width=d.canvas.height=1;d.raster.width=d.raster.height=1;
}
const portraitSketchMap=new Image();portraitSketchMap.src='assets/portrait-v54/lineart-sketch-time.png';
const petalTimeMaps={left:new Image(),right:new Image()};
for(const side of ['left','right'])petalTimeMaps[side].src='assets/portrait-v67/'+side+'-petal-time.png';
const PETAL_BEGIN=.64,PETAL_SECONDS=3.72;
function preparePetalBloom(sc){
 const art=sc.querySelector('.portrait-layered'),im=art.querySelector('.portrait-flower'),canvas=art.querySelector('.portrait-bloom-canvas'),map=petalTimeMaps[sc.dataset.person==='groom'?'right':'left'];
 if(!im?.complete||!im.naturalWidth||!map.complete||!map.naturalWidth||art.clientWidth<10)return null;
 // Each of the thirteen authored petal-and-foliage regions grows root-to-
 // tip in anticlockwise order. This is the supplied exact artwork, never
 // a half-transparent entire-flower fade or a rotating flower.
 const side=Math.max(180,Math.min(phoneViewport.matches?420:650,Math.round(art.clientWidth*(phoneViewport.matches?1.12:1.25))));
 const tmp=document.createElement('canvas');tmp.width=tmp.height=side;const tc=tmp.getContext('2d',{willReadFrequently:true});if(!tc)return null;
 tc.drawImage(im,0,0,side,side);const source=tc.getImageData(0,0,side,side);
 tc.clearRect(0,0,side,side);tc.imageSmoothingEnabled=false;tc.drawImage(map,0,0,side,side);const times=tc.getImageData(0,0,side,side).data;tmp.width=tmp.height=1;
 canvas.width=canvas.height=side;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
 const visible=ctx.createImageData(side,side);visible.data.set(source.data);
 const bins=Array.from({length:256},()=>[]);let count=0;
 for(let i=0;i<visible.data.length;i+=4){const a=source.data[i+3];visible.data[i+3]=0;if(a){bins[times[i]].push(i+3);count++}}
 canvas.dataset.drawMode='anticlockwise-petal-bloom';canvas.dataset.petalCount='13';canvas.dataset.bloomProgress='0.000';canvas.dataset.pixelsTotal=String(count);
 return {sc,canvas,ctx,source,visible,bins,count,front:-4,complete:false};
}
function paintPetalBloom(d,t){
 if(!d||d.complete)return;
 const p=Math.max(0,Math.min(1,(t-PETAL_BEGIN)/PETAL_SECONDS)),front=Math.min(255,Math.floor(p*255));if(front===d.front)return;
 // Only the tiny currently growing petal tips are feathered. Previously
 // revealed petals are fully opaque and remain fixed to the ring.
 for(let j=Math.max(0,d.front-4);j<=Math.min(250,front);j++){
  const f=Math.max(0,Math.min(1,(front-j)/4));
  for(const i of d.bins[j])d.visible.data[i]=Math.round(d.source.data[i]*f);
 }
 d.front=front;d.canvas.dataset.bloomProgress=p.toFixed(3);d.canvas.dataset.petalProgress=(13*p).toFixed(2);
 if(p>=1){
  d.complete=true;d.sc.classList.remove('portrait-petal-forming');d.sc.classList.add('portrait-petal-complete');
  const art=d.canvas.parentElement;art.style.setProperty('--phone-flower-opacity','1');art.style.setProperty('--phone-flower-scale','1');
  d.canvas.dataset.bloomProgress='1.000';d.canvas.width=d.canvas.height=1;d.source=d.visible=d.bins=null;return;
 }
 d.ctx.putImageData(d.visible,0,0);
}
const PORTRAIT_SKETCH_SECONDS=4.20;
function preparePortraitSketch(sc){
 const art=sc.querySelector('.portrait-layered'),line=art.querySelector('.portrait-lineart'),canvas=art.querySelector('.portrait-reveal');
 if(!line.complete||!line.naturalWidth||!portraitSketchMap.complete||!portraitSketchMap.naturalWidth||art.clientWidth<10)return null;
 // Bounded raster writes: at most 420² phone pixels, 640² desktop pixels.
 // The finished result is the original full-resolution native image.
 const side=Math.max(180,Math.min(phoneViewport.matches?420:640,Math.round(art.clientWidth*(phoneViewport.matches?1.12:1.25))));
 const temp=document.createElement('canvas');temp.width=temp.height=side;
 const tc=temp.getContext('2d',{willReadFrequently:true});
 if(!tc)return null;
 tc.drawImage(line,0,0,side,side);const source=tc.getImageData(0,0,side,side);
 tc.clearRect(0,0,side,side);tc.imageSmoothingEnabled=false;tc.drawImage(portraitSketchMap,0,0,side,side);
 const times=tc.getImageData(0,0,side,side).data;temp.width=temp.height=1;
 canvas.width=canvas.height=side;canvas.style.visibility='';const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return null;
 const visible=ctx.createImageData(side,side);visible.data.set(source.data);const bins=Array.from({length:256},()=>[]);let count=0;
 for(let i=0;i<visible.data.length;i+=4){const a=source.data[i+3];visible.data[i+3]=0;if(a){bins[times[i]].push(i+3);count++}}
 canvas.dataset.drawMode='connected-sketch';canvas.dataset.strokesTotal=String(count);canvas.dataset.strokesDrawn='0';canvas.dataset.sketchProgress='0.000';
 return {sc,canvas,ctx,source,visible,bins,count,front:-5,drawn:0,complete:false};
}
function paintPortraitSketch(d,t){
 if(!d||d.complete)return;
 // The authored time map follows the connected center ring, petal
 // outlines, leaf veins, tendrils and floral tips, rather than a radial
 // mask or flying particles. A five-bin feather acts like a moving nib.
 const p=Math.max(0,Math.min(1,(t-.08)/PORTRAIT_SKETCH_SECONDS)),front=Math.min(260,Math.floor(p*260));
 if(front===d.front)return;
 for(let j=Math.max(0,d.front-5);j<=Math.min(255,front);j++){
  const f=smooth01((front-j)/5);
  for(const i of d.bins[j]){const old=d.visible.data[i];const next=Math.round(d.source.data[i]*f);d.visible.data[i]=next;if(!old&&next)d.drawn++}
 }
 d.front=front;d.canvas.dataset.strokesDrawn=String(d.drawn);d.canvas.dataset.sketchProgress=p.toFixed(3);
 if(p>=1){
  // Same angle, same original gold pixels, same position. The native
  // high-resolution artwork keeps rotating without restarting.
  d.complete=true;d.sc.classList.remove('portrait-pixel-forming');d.sc.classList.add('portrait-revealed');
  d.canvas.dataset.strokesDrawn=String(d.count);d.canvas.width=d.canvas.height=1;
  d.source=d.visible=d.bins=null;return;
 }
 d.ctx.putImageData(d.visible,0,0);
}
function clearPhoneDirectDust(){
 const q=mobilePortraitState;if(!q)return;
 if(q.sketch){q.sketch.canvas.width=q.sketch.canvas.height=1;q.sketch.sc.classList.remove('portrait-pixel-forming');q.sketch=null}
 if(q.petals){q.petals.canvas.width=q.petals.canvas.height=1;q.petals.sc.classList.remove('portrait-petal-forming','portrait-petal-complete');q.petals=null}
}
function startMobilePortrait(index,hand){
 const sc=scenes[index];sc.classList.add('portrait-mobile-live');sc.classList.remove('portrait-incoming','portrait-dissolved','portrait-pixel-forming','portrait-transferred','portrait-petal-forming','portrait-petal-complete');
 mobilePortraitState={index,last:-Infinity,sketch:null,sketchStart:0,waiting:false,petals:null,petalWaiting:false};
 configurePhonePortrait(sc,0,reduced.matches);
 if(reduced.matches){sc.classList.add('portrait-revealed');return}
 sc.classList.add('portrait-pixel-forming','portrait-petal-forming');
 mobilePortraitState.sketch=preparePortraitSketch(sc);mobilePortraitState.waiting=!mobilePortraitState.sketch;
 mobilePortraitState.petals=preparePetalBloom(sc);mobilePortraitState.petalWaiting=!mobilePortraitState.petals;
}
function tickMobilePortrait(now){
 const sc=scenes[active],elapsed=Math.max(0,(now-sceneEntered)/1000),still=reduced.matches;
 if(!mobilePortraitState||mobilePortraitState.index!==active)startMobilePortrait(active,null);
 const q=mobilePortraitState;
 if(q.waiting){
  q.sketch=preparePortraitSketch(sc);
  if(q.sketch){q.waiting=false;q.sketchStart=elapsed}
  else if(elapsed>1.6){q.waiting=false;sc.classList.remove('portrait-pixel-forming')}
 }
 if(q.petalWaiting){
  q.petals=preparePetalBloom(sc);
  if(q.petals)q.petalWaiting=false;
  else if(elapsed>1.6){q.petalWaiting=false;sc.classList.remove('portrait-petal-forming')}
 }
 const t=Math.max(0,elapsed-q.sketchStart);
 for(const [i,st] of (portraitInks.get(active)||[]).entries())if(st.ready){window.Template3Ink?.setProgress(st,still?1:Math.max(0,Math.min(1,(t-[3.6,4.32][i])*1000/Number(st.el.dataset.duration))));if(i===1&&!still)window.Template3Ink?.shine(st,now);}
 if(now-q.last<31)return;q.last=now;
 if(q.waiting)return;
 if(t>4.95&&!still&&sc.querySelector('.portrait-layered').dataset.phonePhoto==='1.000'){
  const p=sc.querySelector('.portrait-layered'),a=t*360/49;p.style.setProperty('--phone-line-turn',a.toFixed(3)+'deg');p.dataset.phoneRotation=a.toFixed(3)
 }else configurePhonePortrait(sc,t,still);
 if(q.sketch&&!q.sketch.complete)paintPortraitSketch(q.sketch,t);
 if(q.petals&&!q.petals.complete)paintPetalBloom(q.petals,t);
 if(!q.sketch&&t>=4.28)sc.classList.add('portrait-revealed');
}
// Frame 3 and the portraits now depart as a true all-screen firecracker.
// Incoming portrait drawing starts on the same beat as the burst; it
// never feeds a particle assembly or a heavy morphing transition.
function startPortraitBlast(target,fromSign,enterDuringBlast=false){
 if(!pixelCtx)return false;
 const source=scenes[active],captured=fromSign?captureSignForPortrait():capturePortrait(source);
 if(!captured)return false;
 const {image,ic,rect}=captured,W=stage.clientWidth,H=stage.clientHeight,st=stage.getBoundingClientRect(),x0=rect.left-st.left,y0=rect.top-st.top;
 const {cells,imageData}=fineCells(image,phoneViewport.matches?2400:3700);
 if(!cells.length)return false;
 const rand=rng(8543+active*317),groups=new Map(),points=[],bins=Array.from({length:24},()=>[]),data=imageData.data,ww=image.width;
 const hash=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const release=(x,y)=>enterDuringBlast?0:.006+.165*hash(x,y);
 // Uncorrelated single-pixel erosion: no coarse white mosaic.
 if(!enterDuringBlast)for(let y=0;y<image.height;y++)for(let x=0;x<ww;x++){const i=(y*ww+x)*4+3;if(data[i])bins[Math.min(23,Math.floor(release(x,y)*128))].push(i)}
 for(const cell of cells){
  const x=x0+cell.px*rect.width/image.width,y=y0+cell.py*rect.height/image.height;
  // Scatter to stratified destinations across the entire viewport and
  // beyond the edges; no bias toward the incoming portrait location.
  const angle=rand()*Math.PI*2,speed=(.55+rand()*.85)*Math.max(W,H);
  const tx=rand()<.73?(rand()*1.16-.08)*W:x+Math.cos(angle)*speed;
  const ty=rand()<.73?(rand()*1.16-.08)*H:y+Math.sin(angle)*speed;
  const p={x,y,tx,ty,release:release(Math.round(cell.px),Math.round(cell.py)),life:.92+.48*rand(),size:.58+.42*rand(),curve:(rand()-.5)*85};
  if(!groups.has(cell.color))groups.set(cell.color,[]);groups.get(cell.color).push(p);points.push(p);
 }
 clearTimeout(timer);clearPhoneDirectDust();
 if(fromSign){stage.classList.add('sign-dissolving');source.classList.add('sign-dissolved');leaveRenderedSign();sign3d?.leave();releaseHDSign()}
 else source.classList.add('portrait-dissolved');
 // For portraits and engagement, enter exactly once while the tiny sparks
 // expand. Never show a coarse tiled source or a second blast.
 if(enterDuringBlast){go(target,false,true);clearTimeout(timer)}
 stage.classList.add('portrait-blast-active');
 const ratio=canvasRatio(W,H,1);signPixels.width=Math.round(W*ratio);signPixels.height=Math.round(H*ratio);pixelCtx.setTransform(ratio,0,0,ratio,0,0);
 groomBurst={kind:'portrait-blast',target,source,fromSign,enterDuringBlast,started:performance.now(),last:-Infinity,W,H,x0,y0,w:rect.width,h:rect.height,image,ic,imageData,bins,erode:-1,groups,points};
 signPixels.style.visibility='visible';signPixels.dataset.burstMode=enterDuringBlast?(portraitInks.has(target)?'overlap-portrait-reveal':'single-groom-fine-blast'):'all-screen-fine-pixels';signPixels.dataset.burstPixelRange='0.58–1.00 CSS px';signPixels.dataset.burstFragments=String(points.length);signPixels.dataset.burstProgress='0.000';signPixels.dataset.burstInFlight='0';
 renderPortraitBlast(groomBurst.started);return true;
}
// Reception text leaves as fine individual grains, carried by the same
// left-to-right breeze as the petals. Capture the fully shaped text once,
// then remove each source pixel immediately as the grains take flight.
function startReceptionBurst(target){
 const sc=scenes[receptionIndex],copy=sc.querySelector('.haldi-content'),sr=stage.getBoundingClientRect(),cr=copy.getBoundingClientRect();
 if(!pixelCtx||cr.width<2||cr.height<2)return false;
 const W=stage.clientWidth,H=stage.clientHeight,rect={left:cr.left-4,top:cr.top-4,width:cr.width+8,height:cr.height+8},
  x0=rect.left-sr.left,y0=rect.top-sr.top,ratio=Math.min(1.35,850/rect.width);
 const image=document.createElement('canvas');image.width=Math.max(1,Math.ceil(rect.width*ratio));image.height=Math.max(1,Math.ceil(rect.height*ratio));
 const ic=image.getContext('2d',{willReadFrequently:true});if(!ic)return false;
 ic.scale(ratio,ratio);ic.textAlign='left';ic.textBaseline='alphabetic';if('lang' in ic)ic.lang='mr';
 const effectiveOpacity=el=>{
  let a=1;for(let n=el;n&&n!==copy;n=n.parentElement){const cs=getComputedStyle(n);if(cs.display==='none'||cs.visibility==='hidden')return 0;a*=Number(cs.opacity)||0}return a
 };
 const title=copy.querySelector('.haldi-title'),titleSource=title.querySelector('.haldi-title-source'),titleArt=title.querySelector('.haldi-title-art'),titleOpacity=effectiveOpacity(titleSource);
 if(titleOpacity>.01){
  const r=titleArt.getBoundingClientRect();
  ic.globalAlpha=titleOpacity;
  if(titleArt.width>1&&titleArt.height>1&&r.width>1&&r.height>1)ic.drawImage(titleArt,r.left-rect.left,r.top-rect.top,r.width,r.height);
  else{
   const tr=title.getBoundingClientRect(),cs=getComputedStyle(title),fs=parseFloat(cs.fontSize)||32;
   ic.font=cs.fontWeight+' '+fs+'px '+cs.fontFamily;ic.fillStyle='#ab7629';ic.textAlign='center';
   const m=ic.measureText(titleSource.textContent.trim()),a=m.actualBoundingBoxAscent||fs*.8,d=m.actualBoundingBoxDescent||fs*.2;
   ic.fillText(titleSource.textContent.trim(),tr.left-rect.left+tr.width*.5,tr.top-rect.top+tr.height*.5+(a-d)*.5);
   ic.textAlign='left';
  }
 }
 for(const el of copy.querySelectorAll('.haldi-flourish,.ceremony-calendar img')){
  const r=el.getBoundingClientRect(),alpha=effectiveOpacity(el);if(alpha>.01&&el.complete&&el.naturalWidth&&r.width>1){ic.globalAlpha=alpha;ic.drawImage(el,r.left-rect.left,r.top-rect.top,r.width,r.height)}
 }
 const walker=document.createTreeWalker(copy,NodeFilter.SHOW_TEXT);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const el=node.parentElement;if(!el||el.closest('.haldi-title')||!node.textContent.trim())continue;
  const opacity=effectiveOpacity(el);if(opacity<.01)continue;
  const cs=getComputedStyle(el),fs=parseFloat(cs.fontSize)||18;
  ic.font=(cs.fontStyle==='normal'?'':cs.fontStyle+' ')+cs.fontWeight+' '+fs+'px '+cs.fontFamily;
  ic.fillStyle=cs.color;ic.globalAlpha=opacity;ic.textAlign='left';
  // Keep each Marathi run intact. Only split at real whitespace where the
  // browser wrapped that same text node, never between joined characters.
  const lineGroups=[];const words=node.textContent.matchAll(/\S+/gu);
  for(const word of words){
   const start=word.index,end=start+word[0].length,range=document.createRange();range.setStart(node,start);range.setEnd(node,end);
   const box=range.getBoundingClientRect();if(box.width<.1||box.height<.1)continue;
   const previous=lineGroups[lineGroups.length-1];
   if(previous&&Math.abs(previous.y-box.top)<2){previous.end=end;previous.right=box.right;previous.bottom=Math.max(previous.bottom,box.bottom)}
   else lineGroups.push({start,end,x:box.left,y:box.top,right:box.right,bottom:box.bottom});
  }
  for(const line of lineGroups){
   const phrase=node.textContent.slice(line.start,line.end),m=ic.measureText(phrase);
   const fa=m.fontBoundingBoxAscent||m.actualBoundingBoxAscent||fs*.8,fd=m.fontBoundingBoxDescent||m.actualBoundingBoxDescent||fs*.2;
   const baseline=line.y-rect.top+(line.bottom-line.y-fa-fd)*.5+fa;
   ic.fillText(phrase,line.x-rect.left,baseline);
  }
 }
 ic.globalAlpha=1;ic.setTransform(1,0,0,1,0,0);
 const {cells,imageData}=fineCells(image,phoneViewport.matches?3300:5200);if(!cells.length)return false;
 const random=rng(18091),groups=new Map(),points=[],bins=Array.from({length:24},()=>[]),data=imageData.data,ww=image.width;
 const hash=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 // A slight right-to-left release wave frees each grain individually;
 // there is no second explosion and no moving whole words.
 const release=(x,y)=>.004+.164*(.2*(1-x/image.width)+.8*hash(x,y));
 for(let y=0;y<image.height;y++)for(let x=0;x<ww;x++){const i=(y*ww+x)*4+3;if(data[i])bins[Math.min(23,Math.floor(release(x,y)*128))].push(i)}
 for(const cell of cells){
  const x=x0+cell.px*rect.width/image.width,y=y0+cell.py*rect.height/image.height;
  const p={x,y,tx:x+W*(.22+.85*random()),ty:y-H*(.03+.25*random())+(random()-.5)*H*.15,
   release:release(Math.round(cell.px),Math.round(cell.py)),life:.82+.54*random(),size:.52+.43*random(),curve:(random()-.5)*52};
  if(!groups.has(cell.color))groups.set(cell.color,[]);groups.get(cell.color).push(p);points.push(p);
 }
 clearTimeout(timer);clearHaldi(receptionIndex);sc.classList.add('reception-exiting');sc.dataset.receptionBurst='0.001';
 stage.classList.add('portrait-blast-active');const density=canvasRatio(W,H,1);
 signPixels.width=Math.round(W*density);signPixels.height=Math.round(H*density);pixelCtx.setTransform(density,0,0,density,0,0);
 groomBurst={kind:'portrait-blast',target,source:sc,reception:true,enterDuringBlast:false,started:performance.now(),last:-Infinity,W,H,x0,y0,w:rect.width,h:rect.height,image,ic,imageData,bins,erode:-1,groups,points};
 signPixels.style.visibility='visible';signPixels.dataset.burstMode='reception-fine-breeze';signPixels.dataset.burstPixelRange='0.52–0.95 CSS px';signPixels.dataset.burstFragments=String(points.length);signPixels.dataset.burstProgress='0.000';signPixels.dataset.burstInFlight='0';
 renderPortraitBlast(groomBurst.started);return true;
}
function startFinaleBurst(){
 const sc=scenes[thankIndex],copy=sc.querySelector('.thank-copy'),rect=copy.getBoundingClientRect(),sr=stage.getBoundingClientRect();
 if(!pixelCtx||rect.width<2||rect.height<2)return false;
 const W=stage.clientWidth,H=stage.clientHeight,x0=rect.left-sr.left,y0=rect.top-sr.top;
 const image=document.createElement('canvas'),ratio=Math.min(1.25,800/rect.width);
 image.width=Math.max(1,Math.ceil(rect.width*ratio));image.height=Math.max(1,Math.ceil(rect.height*ratio));
 const ic=image.getContext('2d',{willReadFrequently:true});if(!ic)return false;
 ic.scale(ratio,ratio);ic.textAlign='center';ic.textBaseline='alphabetic';if('lang' in ic)ic.lang='mr';
 for(const el of copy.children){
  const r=el.getBoundingClientRect(),cs=getComputedStyle(el),cx=r.left-rect.left+r.width/2,cy=r.top-rect.top;
  if(el.classList.contains('rule')){
   const im=el.querySelector('img');if(im?.complete&&im.naturalWidth){const q=im.getBoundingClientRect(),scale=Math.min(q.width/im.naturalWidth,q.height/im.naturalHeight),iw=im.naturalWidth*scale,ih=im.naturalHeight*scale;ic.drawImage(im,q.left-rect.left+(q.width-iw)*.5,q.top-rect.top+(q.height-ih)*.5,iw,ih)}continue;
  }
  const fontSize=parseFloat(cs.fontSize)||18,fs=cs.fontStyle==='normal'?'':cs.fontStyle+' ';
  ic.font=fs+cs.fontWeight+' '+fontSize+'px '+cs.fontFamily;ic.fillStyle=cs.color;
  const lines=el.innerText.split(/\n/).filter(Boolean);const whole=lines.length||1;
  const lh=parseFloat(cs.lineHeight)||fontSize*1.25;
  for(let j=0;j<lines.length;j++){
   const line=lines[j],m=ic.measureText(line),a=m.actualBoundingBoxAscent||fontSize*.8,d=m.actualBoundingBoxDescent||fontSize*.2;
   const centerY=cy+r.height/2+(j-(whole-1)/2)*lh;
   ic.fillText(line,cx,centerY+(a-d)/2);
  }
 }
 ic.setTransform(1,0,0,1,0,0);
 const {cells}=fineCells(image,phoneViewport.matches?2200:3800);
 if(!cells.length)return false;
 const rand=rng(91821),groups=new Map(),points=[];
 for(const cell of cells){
  const x=x0+cell.px*rect.width/image.width,y=y0+cell.py*rect.height/image.height,
   angle=rand()*Math.PI*2,speed=(.5+rand()*.8)*Math.max(W,H),
   tx=rand()<.8?(rand()*1.16-.08)*W:x+Math.cos(angle)*speed,
   ty=rand()<.8?(rand()*1.16-.08)*H:y+Math.sin(angle)*speed;
  const p={x,y,tx,ty,release:0,life:.92+.48*rand(),size:.58+.42*rand(),curve:(rand()-.5)*85};
  if(!groups.has(cell.color))groups.set(cell.color,[]);groups.get(cell.color).push(p);points.push(p);
 }
 sc.classList.add('thank-dissolved');sc.dataset.finaleBurst='0.001';
 clearTimeout(timer);stage.classList.add('portrait-blast-active');
 const density=canvasRatio(W,H,1);signPixels.width=Math.round(W*density);signPixels.height=Math.round(H*density);pixelCtx.setTransform(density,0,0,density,0,0);
 groomBurst={kind:'portrait-blast',target:thankIndex,source:sc,enterDuringBlast:true,finale:true,started:performance.now(),last:-Infinity,W,H,groups,points};
 signPixels.style.visibility='visible';signPixels.dataset.burstMode='thank-you-fine-blast';signPixels.dataset.burstFragments=String(points.length);signPixels.dataset.burstProgress='0.000';
 renderPortraitBlast(groomBurst.started);return true;
}
function finishPortraitBlast(e){
 if(!e)return;const target=e.target;groomBurst=null;if(e.finale)e.source.dataset.finaleBurst='1.000';if(e.reception)e.source.dataset.receptionBurst='1.000';
 pixelCtx.clearRect(0,0,e.W,e.H);signPixels.style.visibility='hidden';signPixels.width=signPixels.height=1;
 stage.classList.remove('sign-dissolving','portrait-blast-active');signPixels.dataset.burstProgress='1.000';signPixels.dataset.burstInFlight='0';
 if(!e.enterDuringBlast)go(target,false,true);lastWheel=performance.now();startTimer();
}
function renderPortraitBlast(now){
 const e=groomBurst;if(!e)return;const t=Math.max(0,(now-e.started)/1000),END=1.60;
 if(now-e.last<30&&t<END)return;e.last=now;if(e.finale)e.source.dataset.finaleBurst=Math.min(1,t/END).toFixed(3);if(e.reception)e.source.dataset.receptionBurst=Math.min(1,t/END).toFixed(3);
 if(t>=END){finishPortraitBlast(e);return}
 const n=Math.min(23,Math.floor(t*128));
 if(!e.enterDuringBlast&&n>e.erode){let changed=false;for(let j=e.erode+1;j<=n;j++)for(const i of e.bins[j]){e.imageData.data[i]=0;changed=true}if(changed)e.ic.putImageData(e.imageData,0,0);e.erode=n}
 pixelCtx.clearRect(0,0,e.W,e.H);pixelCtx.globalAlpha=1;
 if(!e.enterDuringBlast&&e.erode<23)pixelCtx.drawImage(e.image,e.x0,e.y0,e.w,e.h);
 let live=0;
 // Batched colour paths and four independent fading buckets keep the
 // tiny firecracker particles inexpensive even on older phones.
 for(const [color,group] of e.groups){
  const paths=typeof Path2D==='function'?Array.from({length:8},()=>new Path2D()):null;
  const rects=paths?null:Array.from({length:8},()=>[]);
  const stride=frameMs>44?2:1;
  for(let j=0;j<group.length;j+=stride){const p=group[j],age=t-p.release;if(age<0||age>=p.life)continue;
   const u=age/p.life,alpha=Math.pow(1-u,.52),band=Math.min(7,Math.floor(alpha*8));
   const f=1-Math.pow(1-u,2.6),x=p.x+(p.tx-p.x)*f+p.curve*u*u,y=p.y+(p.ty-p.y)*f+36*u*u,s=p.size*(1-.18*u);
   if(x<0||y<0||x>e.W||y>e.H)continue;
   if(paths)paths[band].rect(x,y,s,s);else rects[band].push([x,y,s]);live++;
  }
  pixelCtx.fillStyle=color;
  for(let band=0;band<8;band++){pixelCtx.globalAlpha=(band+.5)/8;
   if(paths)pixelCtx.fill(paths[band]);else{pixelCtx.beginPath();for(const [x,y,s] of rects[band])pixelCtx.rect(x,y,s,s);pixelCtx.fill()}
  }
 }
 pixelCtx.globalAlpha=1;signPixels.dataset.burstInFlight=String(live);signPixels.dataset.burstProgress=Math.min(1,t/END).toFixed(3);
}
function makePhonePortraitDust(captured,destination,sourceIndex){
 const {image,ic,rect}=captured,st=stage.getBoundingClientRect(),d=prepareLanding(destination);
 if(!d)return null;
 const {cells,step,imageData}=fineCells(image,phoneViewport.matches?2500:4700),random=rng(4913+sourceIndex*313),points=[],groups=new Map();
 const scaleX=rect.width/image.width,scaleY=rect.height/image.height;
 const noise=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+sourceIndex*1013;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const releaseAt=(x,y)=>.012+.98*(.27*x/image.width+.73*noise(x,y));
 for(const cell of cells){
  // Break a small source cell and immediately send its own visible grain
  // toward the forming ring. No silhouette-wide opacity fade.
  const px=rect.left-st.left+cell.px*scaleX,py=rect.top-st.top+cell.py*scaleY;
  const release=releaseAt(Math.round(cell.px),Math.round(cell.py));
  const p={...cell,x:cell.x,y:cell.y,px,py,release,life:1,arrival:release+1,size:.56+.43*random()};
  points.push(p);
 }
 if(!points.length)return null;
 // Start forming the inner ring in under a second, and continue to
 // deposit a steady stream of pigment until the outermost leaves land.
 points.sort((a,b)=>a.release-b.release);
 for(let i=0;i<points.length;i++){const p=points[i],v=i/Math.max(1,points.length-1);
  p.arrival=Math.max(p.release+.40,.62+2.68*v);p.life=p.arrival-p.release;}
 assignLanding(d,points);
 for(const p of points){
  p.r0=Math.hypot(p.px-d.cx,p.py-d.cy);p.a0=Math.atan2(p.py-d.cy,p.px-d.cx);
  p.sweep=((p.a1-p.a0+Math.PI*4)%(Math.PI*2))+(p.life>1.1?Math.PI*2:0);
  if(!groups.has(p.color))groups.set(p.color,[]);groups.get(p.color).push(p);
 }
 const releases=[...points].sort((a,b)=>a.release-b.release);
 // Each visible flight grain corresponds to a cluster of tiny pigment
 // pixels, but erode those pixels individually instead of punching
 // large square holes. One bounded raster update per draw, no readbacks.
 const bins=Array.from({length:96},()=>[]),pixels=imageData.data,ww=image.width;
 for(const p of points)for(let yy=0;yy<p.bh;yy++)for(let xx=0;xx<p.bw;xx++){
  const i=((p.y+yy)*ww+p.x+xx)*4+3;
  if(!pixels[i])continue;
  const time=releaseAt(p.x+xx,p.y+yy);bins[Math.min(95,Math.floor(time*64))].push(i);
 }
 const erosion={bins,imageData,last:-1,erased:0};
 return {...d,erosion,rectX:rect.left-st.left,rectY:rect.top-st.top,rectW:rect.width,rectH:rect.height,image,ic,points,groups,releases,releaseIndex:0,arrivalIndex:0,step};
}
function startMobilePortraitTransfer(target,fromSign){
 const sourceIndex=active,source=scenes[sourceIndex],destination=scenes[target],line=destination.querySelector('.portrait-lineart');
 if(!line.complete||!line.naturalWidth||!destination.querySelector('.portrait-layered').clientWidth)return false;
 const captured=fromSign?captureSignForPortrait():capturePortrait(source);if(!captured)return false;
 const d=makePhonePortraitDust(captured,destination,sourceIndex);if(!d||!d.points.length)return false;
 clearPhoneDirectDust();clearTimeout(timer);
 const ratio=canvasRatio(d.W,d.H,1);signPixels.width=Math.round(d.W*ratio);signPixels.height=Math.round(d.H*ratio);pixelCtx.setTransform(ratio,0,0,ratio,0,0);
 destination.classList.remove('portrait-dissolved','portrait-revealed','portrait-transferred','pan-cleared');
 destination.classList.add('portrait-incoming','portrait-mobile-live','portrait-pixel-forming');configurePhonePortrait(destination,0);
 if(fromSign){stage.classList.add('sign-dissolving');source.classList.add('sign-dissolved');leaveRenderedSign();sign3d?.leave();releaseHDSign();}else source.classList.add('portrait-dissolved');
 signPixels.style.visibility='visible';signPixels.dataset.portraitTransfer='0.000';signPixels.dataset.transferSource=fromSign?'sign':'portrait';signPixels.dataset.transferFragments=String(d.points.length);signPixels.dataset.transferMode='pixel-break-spiral-deposit';signPixels.dataset.pixelSide='0.55–1.05';signPixels.dataset.sourceReleased='0';signPixels.dataset.destinationLanded='0';signPixels.dataset.destinationTotal=String(d.cells.length);
 portraitTransfer={...d,mobileOptimized:true,sourceIndex,target,started:performance.now(),last:-Infinity};drawMobilePortraitTransfer(portraitTransfer.started);return true;
}
function drawMobilePortraitTransfer(now){
 const e=portraitTransfer;if(!e)return;
 const delta=Math.max(0,now-(e.clockLast??now));e.clockLast=now;
 e.visibleElapsed=(e.visibleElapsed||0)+Math.min(delta,240)/1000;
 e.elapsed=Math.max((e.elapsed||0)+Math.min(delta,110)/1000,e.visibleElapsed-1.1);
 const t=Math.min(PHONE_PORTRAIT_END,e.elapsed),progress=smooth01(t/PHONE_PORTRAIT_END);
 if(now-e.last<25&&t<PHONE_PORTRAIT_END)return;e.last=now;
 configurePhonePortrait(scenes[e.target],t);
 // Erase all newly released pieces directly from the captured artwork.
 // They cannot remain in the signboard after their own flight starts.
 while(e.releaseIndex<e.releases.length&&e.releases[e.releaseIndex].release<=t)e.releaseIndex++;
 const f=e.erosion,n=Math.min(95,Math.floor(t*64));
 if(n>f.last){let changed=false;for(let j=f.last+1;j<=n;j++)for(const i of f.bins[j]){f.imageData.data[i]=0;f.erased++;changed=true}
  if(changed)e.ic.putImageData(f.imageData,0,0);f.last=n;
 }
 while(e.arrivalIndex<e.points.length&&e.points[e.arrivalIndex].arrival<=t){depositGrain(e,e.points[e.arrivalIndex++])}flushLanding(e);
 pixelCtx.clearRect(0,0,e.W,e.H);pixelCtx.globalAlpha=1;
 if(e.erosion.last<95)pixelCtx.drawImage(e.image,e.rectX,e.rectY,e.rectW,e.rectH);
 signPixels.dataset.sourceReleased=String(e.releaseIndex);signPixels.dataset.sourceErased=String(e.erosion.erased);signPixels.dataset.destinationLanded=String(e.landed);e.canvas.dataset.landed=String(e.landed);e.canvas.dataset.total=String(e.cells.length);
 // Particle positions depend only on elapsed time, not completion of raster
 // writes. Batched paths preserve smooth cadence even with missed frames.
 pixelCtx.globalAlpha=.92;
 const rotation=(now-e.started)*Math.PI*2/49000;
 for(const [color,group] of e.groups){pixelCtx.fillStyle=color;pixelCtx.beginPath();for(let j=0;j<group.length;j+=visualStride){const p=group[j];
  if(t<p.release||t>p.release+p.life)continue;
  const u=Math.min(1,(t-p.release)/p.life),angular=smooth01(u),radial=1-Math.pow(1-u,2.25);
  const rad=p.r0+(p.r1-p.r0)*radial,angle=p.a0+(p.sweep+rotation)*angular;
  const x=e.cx+rad*Math.cos(angle),y=e.cy+rad*Math.sin(angle),s=p.size*(1-.18*u);
  if(x<0||y<0||x>e.W||y>e.H)continue;pixelCtx.rect(x,y,s,s);
  if(visualStride===1&&p.size>.86){pixelCtx.rect(x-1.7*Math.sin(angle),y+1.7*Math.cos(angle),.55,.55)}
 }pixelCtx.fill()}
 pixelCtx.globalAlpha=1;signPixels.dataset.portraitTransfer=progress.toFixed(3);signPixels.dataset.lineTurn=(rotation*180/Math.PI).toFixed(2);
 if(t>=PHONE_PORTRAIT_END){
  for(const p of e.points)depositGrain(e,p);finishLanding(e);signPixels.dataset.destinationLanded=String(e.cells.length);
  const target=e.target;portraitHandoffArt={seconds:t,mobile:true};portraitTransfer=null;portraitHandoff=target;portraitHandoffAngle=t;
  go(target,false,true);stage.classList.remove('sign-dissolving');pixelCtx.clearRect(0,0,e.W,e.H);signPixels.style.visibility='hidden';signPixels.width=signPixels.height=1;signPixels.dataset.portraitTransfer='1.000';
 }
}

function tick(now){
 raf=requestAnimationFrame(tick);
 if(document.hidden||!ready){frameLast=0;return}
 const gap=frameLast?now-frameLast:0;frameLast=now;
 if(gap>0&&gap<250){frameMs=frameMs*.96+gap*.04;frameCount++;}
 if(frameCount>=48){frameCount=0;stage.dataset.frameMs=frameMs.toFixed(1);
  if(frameMs>31)slowWindows++;else if(frameMs<21)slowWindows=Math.max(0,slowWindows-1);
  visualStride=slowWindows>=1?2:1;stage.dataset.particleStride=String(visualStride);
 }
 if(!document.hidden&&ready){
  if(pendingChapter!==null&&!boardPan&&!signExit&&!portraitTransfer&&!groomBurst&&!haldiExit){const dest=pendingChapter;pendingChapter=null;if(dest!==active)go(dest)}
  if(boardPan)updateTravel(now);
  if(signExit)renderSignExit(now);
  if(portraitTransfer){
   if(stableRender){try{drawPortraitTransfer(now)}catch(error){
    const dest=portraitTransfer?.target;portraitTransfer=null;signPixels.style.visibility='hidden';stage.classList.remove('sign-dissolving');
    for(const sc of scenes)sc.classList.remove('portrait-incoming','portrait-dissolved','sign-dissolved','portrait-pixel-forming');
    if(Number.isInteger(dest)){portraitHandoff=dest;portraitHandoffArt={seconds:PHONE_PORTRAIT_END,mobile:true};go(dest,false,true)}
   }}else drawPortraitTransfer(now);
  }
  if(!portraitTransfer&&(groomBurst?.kind!=='portrait-blast'||(groomBurst.enterDuringBlast&&active===groomBurst.target))){if(stableRender){try{tickPortrait(now)}catch(error){clearPhoneDirectDust();const sc=scenes[active];if(sc?.classList.contains('portrait-scene')){configurePhonePortrait(sc,4.2,true);sc.classList.remove('portrait-pixel-forming','portrait-petal-forming');sc.classList.add('portrait-revealed')}}}else tickPortrait(now);}
  if(groomBurst){try{renderGroomBurst(now)}catch{const e=groomBurst;if(e?.kind==='portrait-blast')finishPortraitBlast(e);else{groomBurst=null;signPixels.style.visibility='hidden';startTimer()}}}
  if(active===eventIndex){try{updateEventReveal(now)}catch{eventDone=true;borderFinal.style.opacity='1';borderCanvas.style.visibility='hidden';for(const o of eventOrnaments){try{o.canvas.getContext('2d').drawImage(o.src,0,0,o.canvas.width,o.canvas.height)}catch{}}}}
  if(haldiExit){try{drawHaldiExit(now)}catch{const dest=haldiExit.target;haldiExit=null;signPixels.style.visibility='hidden';go(dest,false,true)}}else if(isSpiralCeremony(active)&&!scenes[active].classList.contains('reception-exiting')){try{drawHaldi(now)}catch{haldiScene.classList.add('haldi-static');haldiNative.style.opacity='1';clearHaldi()}}
  if(active===thankIndex&&!reduced.matches&&!groomBurst&&!scenes[thankIndex].classList.contains('thank-dissolved')&&now-sceneEntered>=5250){
   try{if(!startFinaleBurst()){scenes[thankIndex].classList.add('thank-dissolved');scenes[thankIndex].dataset.finaleBurst='1.000'}}catch{scenes[thankIndex].classList.add('thank-dissolved');scenes[thankIndex].dataset.finaleBurst='1.000'}
  }
  if(active===mangalIndex){try{drawMangal(now)}catch{finishMangal()}}
  if(active===eventIndex||active===mangalIndex){try{drawFrameGlint(now)}catch{releaseFrameGlint(active)}}
  const st=states[active];if(active===eventIndex){try{drawEngagementTitle(now)}catch{clearEngagementTitle();window.Template3Ink?.setProgress(st,1)}}else{if(engagementDust)clearEngagementTitle();if(st?.ready){const t=Math.max(0,now-sceneEntered-inkStarts[active]);window.Template3Ink?.setProgress(st,reduced.matches?1:Math.min(1,t/Number(st.el.dataset.duration||2000)));}}
  if(active===0){
   const elapsed=(now-sceneEntered)/1000;
   const audioTime=coverOutput&&coverAudio.state==='running'?coverAudio.currentTime-coverOrigin:elapsed;
   drawGanesh(audioTime);
  }
  if(active===vortexScene&&!signExit&&!portraitTransfer&&groomBurst?.kind!=='portrait-blast'){drawVortex(now);if(renderedSign.active)drawRenderedSign(now);else if(sign3d?.status()==='failed'&&renderedSign.ready)startRenderedSign(sceneEntered);else sign3d?.frame(now);}
  if(active===boardScene)drawBoardInk(now);else if(boardPan)drawBoardInk(now,boardPan.boardEntered);
 }

}
// Shut the loading gate only when the backdrop and first board have loaded,
// or allow navigation after a bounded slow-network wait. Broken images never flash.
async function boot(){
 const critical=[...document.querySelectorAll('.ganesh-symbol')].map(im=>im.decode?.().catch(()=>{})||Promise.resolve());
 const bg=new Image();bg.src='assets/cutouts/watercolor.jpg';critical.push(bg.decode?.().catch(()=>{})||Promise.resolve());
 if(document.fonts){critical.push(document.fonts.load('400 28px "MR-darpan"',ganeshCaption.textContent).catch(()=>{}));document.fonts.load('400 24px "MR-kalam"','संपूर्ण पाटील कुटुंबाकडून').catch(()=>{});document.fonts.load('400 40px "MR-rozhaone"','आग्रहाचे निमंत्रण').catch(()=>{});document.fonts.load('400 50px "MR-tillana"','चि. सौ. कां.').catch(()=>{});}
 await Promise.race([Promise.all(critical),new Promise(r=>setTimeout(r,6500))]);
 scenes[0].classList.remove('active');void scenes[0].offsetWidth;sceneEntered=performance.now();scenes[0].classList.add('active');
 startGanesh();refresh();fitCopy();prepareRenderedSign();document.documentElement.classList.remove('loading');loader.classList.add('finished');ready=true;requestAnimationFrame(tick);setTimeout(()=>{if(active===0||active===boardScene||active===vortexScene){prepareRenderedSign();prepareSign3D()}if(!boardInkStates.length&&active===boardScene)resetBoardGrowth()},7000);
}
boot();
})();
