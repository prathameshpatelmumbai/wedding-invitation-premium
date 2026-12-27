(() => {
'use strict';
const stage=document.getElementById('stage'),scenes=[...document.querySelectorAll('.scene')],dots=document.getElementById('dots'),auto=document.getElementById('autoplay'),replay=document.getElementById('replay'),loader=document.getElementById('loader');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:820px), (pointer:coarse)');
const garden=stage.querySelector('.garden'),airBack=stage.querySelector('.air-back'),airFront=stage.querySelector('.air-front');
let active=0,ready=false,playing=false,timer=0,sceneEntered=0,raf=0,lastWheel=0,swipe=null,states=[];
const motionDurations=[8000,8000,8000,8000,8000,8000,8000],inkStarts=[1600,0,900,950,1500,1650,0];
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>0)/4294967296};
const rand=rng(1275);
function makeImg(src,cls){const im=new Image();im.src=src;im.className=cls;im.alt='';im.draggable=false;im.addEventListener('error',()=>im.classList.add('missing'));return im}
function makeGarden(){
 garden.replaceChildren();
 // Each layer retains its source coordinates and is swayed independently.
 // On phones it is the same field at a larger relative flower size, naturally cropping only peripheral greenery.
 const portrait=innerHeight>innerWidth*1.1;const bandH=portrait?Math.min(160,innerHeight*.19):Math.min(innerHeight*.34,innerWidth*.32);
 const ratio=bandH/320,fullW=1600*ratio;const offset=(innerWidth-fullW)/2;
 garden.style.height=bandH+'px';
 for(let k=0;k<9;k++){
  const a=Math.round(k*1600/9),b=Math.round((k+1)*1600/9),l=Math.max(0,a-38),r=Math.min(1600,b+38);
  const el=makeImg('assets/garden-'+k+'.webp','garden-tile');
  // Fill the full desktop width and preserve natural source aspect on portrait.
  const xRatio=portrait?Math.max(ratio,innerWidth/1600):innerWidth/1600;
  el.style.left=((innerWidth-1600*xRatio)/2+l*xRatio)+'px';el.style.width=(r-l)*xRatio+'px';
  el.style.setProperty('--duration',(4.3+rand()*4.5).toFixed(2)+'s');el.style.setProperty('--delay',(-rand()*9).toFixed(2)+'s');
  el.style.setProperty('--sway',(1.4+rand()*3.2).toFixed(1));el.style.setProperty('--tilt',(1.3+rand()*2.3).toFixed(2));garden.append(el);
 }
}
function makeAir(){
 const a=rng(601);airBack.replaceChildren();airFront.replaceChildren();
 const n=mobile.matches?11:17;
 for(let i=0;i<n;i++){
  const front=i>=n-3,im=makeImg('assets/leaf'+(i%4+1)+'.webp','leaf-fly');
  let size=front?(64+a()*65):(17+a()*42);if(mobile.matches) size*=.76;
  const left=front?(i%2?76:0):(i%2?57+a()*32:0+a()*30);
  const top=-65+a()*75;
  for(const [k,v] of Object.entries({left:left+'%',top:top+'%',size:size+'px',time:(10+a()*13)+'s',lag:(-a()*25)+'s',alpha:front?.9:.68,r:(-65+a()*180)+'deg'}))im.style.setProperty('--'+k,v);
  airBack.append(im);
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
 clearTimeout(timer);if(!playing||document.hidden)return;
 timer=setTimeout(()=>{if(active===scenes.length-1){setPlay(false);return}go(active+1)},motionDurations[active]);
}
function setPlay(value){playing=value;auto.setAttribute('aria-pressed',String(value));auto.innerHTML=value?'<span>Ⅱ</span> Pause':'<span>▶</span> Autoplay';startTimer()}
function go(i,force=false){
 if(!ready)return;i=Math.max(0,Math.min(scenes.length-1,i));
 if(active===i&&!force){startTimer();return}
 // Remove and restart only the entered scene; ambient flowers never restart.
 scenes[active].classList.remove('active');
 if(force){void scenes[i].offsetWidth}
 active=i;sceneEntered=performance.now();scenes[active].classList.add('active');
 if(states[active]) window.Template3Ink?.setProgress(states[active],0);
 if(active===1)beginVortex();else clearVortex();
 refresh();fitCopy();startTimer();
}
replay.addEventListener('click',()=>go(active,true));auto.addEventListener('click',()=>{if(!playing&&active===scenes.length-1)go(0);setPlay(!playing)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);clearVortex()}else{if(active===1&&performance.now()-sceneEntered<4600)beginVortex();startTimer()}});
window.addEventListener('wheel',ev=>{if(!ready||Math.abs(ev.deltaY)<4)return;ev.preventDefault();const now=performance.now();if(now-lastWheel<660)return;lastWheel=now;go(active+(ev.deltaY>0?1:-1))},{passive:false});
window.addEventListener('touchstart',ev=>{if(ev.target.closest('button,a'))return;const t=ev.changedTouches[0];swipe={x:t.clientX,y:t.clientY}},{passive:true});
window.addEventListener('touchend',ev=>{if(!swipe)return;const t=ev.changedTouches[0],dy=swipe.y-t.clientY,dx=swipe.x-t.clientX;swipe=null;const d=Math.abs(dy)>=Math.abs(dx)?dy:dx;if(Math.abs(d)>35)go(active+(d>0?1:-1))},{passive:true});
window.addEventListener('touchcancel',()=>swipe=null,{passive:true});
window.addEventListener('keydown',ev=>{if(ev.target.closest('button,a'))return;if(['ArrowDown','ArrowRight','PageDown',' '].includes(ev.key)){ev.preventDefault();go(active+1)}else if(['ArrowUp','ArrowLeft','PageUp'].includes(ev.key)){ev.preventDefault();go(active-1)}else if(ev.key==='Home'){ev.preventDefault();go(0)}else if(ev.key==='End'){ev.preventDefault();go(scenes.length-1)}});
const cv=document.getElementById('vortex'),ctx=cv.getContext('2d'),leaf=new Image();leaf.src='assets/leaf3.webp';let w=0,h=0,dpr=1,particles=[],vortexStart=0;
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
  const x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r*.26-lift+8*life;
  const alpha=Math.sin(life*Math.PI)*.58*Math.min(1,(4.7-elapsed)/.45);
  ctx.save();ctx.globalAlpha=Math.max(0,alpha);ctx.translate(x,y);ctx.rotate(angle+p.phase);
  if(p.leaf && leaf.complete&&leaf.naturalWidth)ctx.drawImage(leaf,-p.size,-p.size*.48,p.size*2,p.size);
  else{ctx.fillStyle=p.leaf?'#c19a42':'#ad8851';ctx.beginPath();ctx.ellipse(0,0,p.size,p.size*.55,0,0,Math.PI*2);ctx.fill()}
  ctx.restore();
 }
}
function tick(now){
 if(!document.hidden&&ready){
  const st=states[active];if(st?.ready){const t=Math.max(0,now-sceneEntered-inkStarts[active]);window.Template3Ink?.setProgress(st,reduced.matches?1:Math.min(1,t/Number(st.el.dataset.duration||2000)))}
  if(active===1)drawVortex(now);
 }
 raf=requestAnimationFrame(tick);
}
// Shut the loading gate only when the backdrop and first board have loaded,
// or allow navigation after a bounded slow-network wait. Broken images never flash.
async function boot(){
 const critical=[...document.querySelectorAll('.board-art,.corner-flowers img')].map(im=>im.decode?.().catch(()=>{})||Promise.resolve());
 const bg=new Image();bg.src='assets/watercolor.webp';critical.push(bg.decode?.().catch(()=>{})||Promise.resolve());
 await Promise.race([Promise.all(critical),new Promise(r=>setTimeout(r,6500))]);
 scenes[0].classList.remove('active');void scenes[0].offsetWidth;sceneEntered=performance.now();scenes[0].classList.add('active');
 refresh();fitCopy();document.documentElement.classList.remove('loading');loader.classList.add('finished');ready=true;requestAnimationFrame(tick);
}
boot();
})();
