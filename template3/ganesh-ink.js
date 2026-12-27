/* Glyph-aware pen reveal for the editable first-frame caption.
   Font shaping is done once by the browser; the original glyph pixels are
   revealed along computed centre-line strokes rather than clipping words. */
(() => {
  'use strict';
  const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
  const graphemes = text => typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(x=>x.segment)
    : Array.from(text);
  const dirs = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];

  function thin(alpha,w,h) {
    const ink=new Uint8Array(w*h);
    for(let p=0;p<ink.length;p++) ink[p]=alpha[p*4+3]>80?1:0;
    const del=[];
    let changed=true, pass=0;
    while(changed && pass++<36) {
      changed=false;
      for(let phase=0;phase<2;phase++) {
        del.length=0;
        for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
          const p=y*w+x;if(!ink[p]) continue;
          const a=ink[p-w],b=ink[p-w+1],c=ink[p+1],d=ink[p+w+1],e=ink[p+w],f=ink[p+w-1],g=ink[p-1],h=ink[p-w-1];
          const sum=a+b+c+d+e+f+g+h;if(sum<2||sum>6)continue;
          const transitions=(!a&&b)+(!b&&c)+(!c&&d)+(!d&&e)+(!e&&f)+(!f&&g)+(!g&&h)+(!h&&a);
          if(transitions!==1)continue;
          if(phase===0 ? a*c*e||c*e*g : a*c*g||a*e*g)continue;
          del.push(p);
        }
        if(del.length)changed=true;
        for(const p of del)ink[p]=0;
      }
    }
    return ink;
  }

  function prepare(state) {
    const el=state.el;
    if(!el.isConnected)return;
    const width=Math.max(60,Math.round(el.clientWidth));
    if(state.width===width&&state.ready)return;
    const oldProgress=state.progress||0;
    state.width=width;
    const css=getComputedStyle(el);
    const density=1.25, W=Math.round(width*density), pad=4;
    const source=state.source;
    const direction=css.direction==='rtl'?'rtl':'ltr';
    const cv=state.canvas, ctx=cv.getContext('2d',{willReadFrequently:true});
    const family=css.fontFamily;
    const baseSize=parseFloat(css.fontSize)*density;
    let size=baseSize;
    const text=source.trim().replace(/\s+/g,' ') || '';
    function setFont(n){ctx.font=`${css.fontStyle} ${css.fontWeight} ${n}px ${family}`;ctx.direction=direction;ctx.textAlign='center';ctx.textBaseline='alphabetic';}
    function wrap() {
      const max=W-2*pad, words=text.split(' '), rows=[];
      let row='';
      for(const word of words) {
        const next=row?row+' '+word:word;
        if(ctx.measureText(next).width<=max){row=next;continue;}
        if(row){rows.push(row);row='';}
        if(ctx.measureText(word).width<=max){row=word;continue;}
        for(const g of graphemes(word)){
          if(row && ctx.measureText(row+g).width>max){rows.push(row);row='';}
          row+=g;
        }
      }
      if(row||!rows.length)rows.push(row);
      return rows;
    }
    setFont(size);
    // Prefer one line for ordinary auspicious captions. This keeps
    // punctuation such as the closing double danda attached to the phrase.
    const measured=ctx.measureText(text).width;
    if(measured>W-2*pad && graphemes(text).length<=35 && measured<(W-2*pad)*1.65){
      size=Math.max(17,size*(W-2*pad)/measured*.985);
      setFont(size);
    }
    let lines=wrap();
    while((lines.length>2||lines.some(t=>ctx.measureText(t).width>W-2*pad))&&size>17){
      size*=.90;setFont(size);lines=wrap();
    }
    const lineH=Math.ceil(size*1.38), H=Math.max(12,Math.ceil(lines.length*lineH+pad*2));
    cv.width=W;cv.height=H;cv.style.width='100%';cv.style.height='auto';
    setFont(size);ctx.clearRect(0,0,W,H);
    if(el.classList.contains('t3-family-title') || el.classList.contains('t3-marathi-bride-title') || el.classList.contains('t3-engagement-title')){
      const color=ctx.createLinearGradient(0,0,W,H);
      color.addColorStop(0,'#79248a');color.addColorStop(1,'#e81a70');
      ctx.fillStyle=color;
    } else if(el.classList.contains('t3-reception-heading')){
      const color=ctx.createLinearGradient(0,0,W,H);color.addColorStop(0,'#4d225e');color.addColorStop(.52,'#713884');color.addColorStop(1,'#a05b90');ctx.fillStyle=color;
    } else if(el.classList.contains('t3-mangal-heading')){
      const color=ctx.createLinearGradient(0,0,W,H);color.addColorStop(0,'#731c51');color.addColorStop(.55,'#96305d');color.addColorStop(1,'#a43968');ctx.fillStyle=color;
    } else if(el.classList.contains('t3-haldi-heading')){
      const gold=ctx.createLinearGradient(0,0,W,H);gold.addColorStop(0,'#b57819');gold.addColorStop(.48,'#e8bc4a');gold.addColorStop(1,'#ad6e16');ctx.fillStyle=gold;
    } else ctx.fillStyle=css.color;
    const rowInfo=[];
    let count=0;
    lines.forEach((line,j)=>{
      const metrics=ctx.measureText(line), tw=metrics.width,
        baseline=pad+j*lineH+size*1.02;
      ctx.fillText(line,W/2,baseline);
      const units=graphemes(line), bounds=[0];let prefix='';
      for(const u of units){prefix+=u;bounds.push(ctx.measureText(prefix).width);}
      const rowStart=count;count+=Math.max(1,units.length);
      rowInfo.push({x0:(W-tw)/2,tw,bounds,rowStart,num:Math.max(1,units.length)});
    });
    const original=ctx.getImageData(0,0,W,H);
    function groupAt(p){
      const x=p%W,y=Math.floor(p/W),r=rowInfo[clamp(Math.floor((y-pad)/lineH),0,rowInfo.length-1)];
      const local=direction==='rtl'?r.tw-(x-r.x0):x-r.x0;
      let i=0;
      while(i<r.num-1&&local>r.bounds[i+1])i++;
      return r.rowStart+i;
    }
    if(el.dataset.letterReveal){
      const timing=new Float32Array(W*H);
      for(let p=0;p<timing.length;p++) timing[p]=original.data[p*4+3] ? .96*groupAt(p)/Math.max(1,count) : 2;
      state.original=original;state.output=ctx.createImageData(W,H);state.output.data.set(original.data);
      state.timing=timing;state.ctx=ctx;state.ready=true;state.duration=1500;state.last=-1;
      el.classList.add('ink-ready');paint(state,oldProgress);
      return;
    }
    trace(state,ctx,original,W,H,count,groupAt,direction,oldProgress);
  }

  function trace(state,ctx,original,W,H,count,groupAt,direction,oldProgress) {
    const el=state.el;
    const rgba=original.data;
    const skeleton=thin(rgba,W,H);
    const groups=Array.from({length:Math.max(1,count)},()=>[]);
    for(let p=0;p<skeleton.length;p++)if(skeleton[p])groups[groupAt(p)].push(p);
    const rank=new Float32Array(W*H);rank.fill(-1);
    const labels=new Int32Array(W*H);labels.fill(-1);
    groups.forEach((list,i)=>list.forEach(p=>labels[p]=i));
    let seq=0;
    const seeds=[];
    // Trace connected stroke skeletons within each grapheme in reading
    // order; keep the complete shaped raster, including joined scripts.
    groups.forEach((list,i)=>{
      let remaining=list.length;
      let cur=-1,prev=-1;
      while(remaining>0){
        if(cur<0){
          let best=Infinity;
          for(const p of list){
            if(rank[p]>=0)continue;
            const x=p%W,y=(p/W)|0;
            let n=0;for(const [dx,dy] of dirs)if(labels[p+dy*W+dx]===i&&rank[p+dy*W+dx]<0)n++;
            const cost=prev>=0?Math.hypot(x-prev%W,y-Math.floor(prev/W))+(n>1?3:0):
              y*.74+(direction==='rtl'?W-x:x)*.23+(n>1?10:0);
            if(cost<best){best=cost;cur=p;}
          }
        }
        if(cur<0)break;
        const p=cur;rank[p]=seq++;seeds.push(p);remaining--;
        let best=-Infinity;cur=-1;
        const oldDx=prev>=0?p%W-prev%W:0,oldDy=prev>=0?Math.floor(p/W)-Math.floor(prev/W):1;
        for(const [dx,dy] of dirs){
          const q=p+dy*W+dx;
          if(labels[q]!==i||rank[q]>=0)continue;
          const continuity=(dx*oldDx+dy*oldDy)/(Math.hypot(dx,dy)*Math.max(1,Math.hypot(oldDx,oldDy)));
          if(continuity>best){best=continuity;cur=q;}
        }
        prev=p;
      }
    });
    // Spread a moving pen nib outward from the skeleton to every pixel of
    // the actual font outline. All original antialiasing is retained.
    const queue=new Int32Array(W*H);
    let tail=0,head=0;
    for(const p of seeds)queue[tail++]=p;
    while(head<tail){
      const p=queue[head++],x=p%W,y=(p/W)|0;
      for(const [dx,dy] of dirs){
        const nx=x+dx,ny=y+dy;if(nx<0||nx>=W||ny<0||ny>=H)continue;
        const q=ny*W+nx;
        if(rank[q]>=0||rgba[q*4+3]===0)continue;
        rank[q]=rank[p];queue[tail++]=q;
      }
    }
    const timing=new Float32Array(W*H);
    for(let p=0;p<timing.length;p++){
      timing[p]=!rgba[p*4+3]?2:rank[p]>=0 ? .98*rank[p]/Math.max(1,seq-1) : .98*groupAt(p)/Math.max(1,count);
    }
    const plating=el.querySelector('.t3-family-plating');
    if(plating){
      const mask='url("'+state.canvas.toDataURL('image/png')+'")';
      plating.style.maskImage=mask;
      plating.style.webkitMaskImage=mask;
    }
    state.original=original;state.output=ctx.createImageData(W,H);
    state.output.data.set(rgba);
    state.timing=timing;state.ctx=ctx;state.ready=true;
    state.duration=state.image?4100:el.classList.contains('t3-marathi-bride-title')?3600:clamp(count*.21,2.8,6.0)*1000;
    state.last=-1;state.progress=oldProgress;
    el.classList.add('ink-ready');paint(state,oldProgress);
  }

  function paint(state,progress){
    if(!state?.ready)return;
    progress=clamp(progress);
    state.progress=progress;
    if(progress===state.last)return;
    state.last=progress;
    state.el.dataset.inkProgress=progress.toFixed(3);
    if(progress>=1){state.ctx.putImageData(state.original,0,0);return;}
    const rgba=state.original.data,out=state.output.data,t=state.timing;
    for(let p=0;p<t.length;p++)out[p*4+3]=Math.round(rgba[p*4+3]*clamp((progress-t[p])/.018));
    state.ctx.putImageData(state.output,0,0);
  }

  function prepareArtwork(state) {
    const el=state.el;
    if(!el.isConnected || !state.image?.naturalWidth)return;
    const width=Math.max(60, Math.round(el.clientWidth));
    if(state.width===width&&state.ready)return;
    const oldProgress=state.progress||0;
    state.width=width;
    const W=Math.min(400,Math.round(width*1.4)), H=Math.round(W*state.image.naturalHeight/state.image.naturalWidth);
    const cv=state.canvas,ctx=cv.getContext('2d',{willReadFrequently:true});
    cv.width=W;cv.height=H;cv.style.width='100%';cv.style.height='auto';
    ctx.clearRect(0,0,W,H);ctx.drawImage(state.image,0,0,W,H);
    const original=ctx.getImageData(0,0,W,H), rgba=original.data;
    // The actual supplied lettering has a plum upper word and pink
    // lower word. Trace each calligraphic group in reading order,
    // keeping colours, connected flourishes and original pixels intact.
    function groupAt(p){
      const x=(p%W)/W, y=Math.floor(p/W)/H;
      const pink=y>.66 || rgba[p*4]-rgba[p*4+2]>27;
      if(pink) return 3+(x<.245?0:x<.425?1:x<.625?2:3);
      return x<.49?0:x<.73?1:2;
    }
    if(el.classList.contains('t3-haldi-heading')){
      trace(state,ctx,original,W,H,8,p=>Math.min(7,Math.floor((p%W)/W*8)),'ltr',oldProgress);
    }else trace(state,ctx,original,W,H,7,groupAt,'ltr',oldProgress);
  }

  // Keep initial painting independent from the more expensive glyph traces.
  // Once the opening has painted, prepare one canvas per idle task, giving
  // priority to the scene currently being viewed. The reveal timelines stay
  // unchanged when a canvas is ready.
  const pendingInk=new Map();
  let inkScheduled=false;
  function queueInk(state,fn){
    pendingInk.set(state,fn);
    scheduleInk();
  }
  function scheduleInk(){
    if(inkScheduled||!pendingInk.size||document.documentElement.classList.contains('t3-booting'))return;
    inkScheduled=true;
    const run=()=>{
      inkScheduled=false;
      const jobs=[...pendingInk];
      const active=jobs.find(([st])=>st.el.closest('.t3-scene.is-active'));
      const ganesh=jobs.find(([st])=>st.el.classList.contains('t3-ganesh-caption'));
      const [st,fn]=active||ganesh||jobs[0]||[];
      if(st){pendingInk.delete(st);if(st.el.isConnected)fn();}
      // A fresh frame between traces prevents one large main-thread stall.
      setTimeout(scheduleInk,100);
    };
    if('requestIdleCallback' in window)window.requestIdleCallback(run,{timeout:160});
    else setTimeout(run,0);
  }
  window.addEventListener('t3-stage-ready',()=>requestAnimationFrame(scheduleInk),{once:true});

  function mount(el){
    if(!el)return null;
    const state={el,source:el.querySelector('.t3-ink-source').textContent,canvas:el.querySelector('canvas'),progress:0,ready:false,start:null,last:-1};
    const artwork=el.dataset.artwork;
    const prepareCurrent=()=>artwork?prepareArtwork(state):prepare(state);
    if(artwork){
      const img=new Image();state.image=img;
      img.onload=()=>{if(el.isConnected)queueInk(state,prepareCurrent);};
      img.onerror=()=>{state.image=null;delete el.dataset.artwork;queueInk(state,()=>prepare(state));};
      img.src=artwork;
    }else{
      const loadFont=()=>{
        const css=getComputedStyle(el);
        return Promise.resolve(document.fonts?.load(`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`,state.source)).catch(()=>{});
      };
      const fontCss=document.getElementById('t3-font-css');
      const configuredFont=fontCss&&fontCss.dataset.ready!=='1'
        ?new Promise(resolve=>document.addEventListener('t3-font-css-ready',resolve,{once:true})).then(loadFont)
        :loadFont();
      let fallbackUsed=false;
      Promise.race([configuredFont,new Promise(resolve=>setTimeout(()=>{fallbackUsed=true;resolve()},1400))])
        .then(()=>{if(el.isConnected)queueInk(state,prepareCurrent);});
      configuredFont.then(()=>{
        if(fallbackUsed&&el.isConnected){state.width=0;queueInk(state,prepareCurrent);}
      });
    }
    if(typeof ResizeObserver!=='undefined'){
      state.observer=new ResizeObserver(()=>{if(state.ready&&el.isConnected&&Math.round(el.clientWidth)!==state.width)queueInk(state,()=>state.image?prepareArtwork(state):prepare(state));});
      state.observer.observe(el);
    }
    return state;
  }
  function advance(state,now,vis,progress){
    if(!state?.ready)return;
    if(progress>.75 || matchMedia('(prefers-reduced-motion: reduce)').matches){paint(state,1);return;}
    if(vis<.45||state.progress>=1)return;
    if(state.start===null)state.start=now;
    paint(state,(now-state.start)/state.duration);
  }
  function advanceFamily(state,now,local){
    if(!state?.ready)return;
    if(local<=-.96){
      if(state.progress>0 || state.start!==null){state.start=null;paint(state,0);}
      return;
    }
    if(local>=.75 || matchMedia('(prefers-reduced-motion: reduce)').matches){paint(state,1);state.start=null;return;}
    const vis=clamp(1-Math.abs(local)*1.28);
    if(vis<.48||state.progress>=1)return;
    if(state.start===null)state.start=now;
    paint(state,(now-state.start)/state.duration);
  }
  window.Template3Ink={mount,advance,advanceFamily,setProgress:paint,prepareOpening:state=>{if(!state||state.ready)return;pendingInk.delete(state);if(state.image?.naturalWidth)prepareArtwork(state);else prepare(state);},dispose:state=>state?.observer?.disconnect()};
})();
