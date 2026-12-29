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
          const n=[ink[p-w],ink[p-w+1],ink[p+1],ink[p+w+1],ink[p+w],ink[p+w-1],ink[p-1],ink[p-w-1]];
          const sum=n.reduce((a,b)=>a+b,0);if(sum<2||sum>6)continue;
          let transitions=0;for(let k=0;k<8;k++)if(!n[k]&&n[(k+1)%8])transitions++;
          if(transitions!==1)continue;
          if(phase===0 ? n[0]*n[2]*n[4]||n[2]*n[4]*n[6] : n[0]*n[2]*n[6]||n[0]*n[4]*n[6])continue;
          del.push(p);
        }
        if(del.length)changed=true;
        for(const p of del)ink[p]=0;
      }
    }
    return ink;
  }

  // Carved lettering obtains its grain from the exact supplied board texture.
  // Tint only the RGB values: the font alpha mask remains intact.
  let boardWoodTile=null;
  function woodInk(ctx,fallback){
    if(!boardWoodTile){
      const art=document.querySelector('.scene-one .board-art');
      if(!art?.naturalWidth)return fallback;
      try{
        const tile=document.createElement('canvas');tile.width=360;tile.height=86;
        const g=tile.getContext('2d',{willReadFrequently:true});
        g.drawImage(art,art.naturalWidth*.25,art.naturalHeight*.62,art.naturalWidth*.50,art.naturalHeight*.16,0,0,360,86);
        const img=g.getImageData(0,0,360,86),px=img.data;
        for(let i=0;i<px.length;i+=4){
          const l=.28*px[i]+.54*px[i+1]+.18*px[i+2];
          const variation=Math.max(-19,Math.min(29,(l-187)*.56));
          px[i]=Math.round(88+variation);px[i+1]=Math.round(45+variation*.62);px[i+2]=Math.round(19+variation*.34);px[i+3]=255;
        }
        g.putImageData(img,0,0);boardWoodTile=tile;
      }catch(e){return fallback;}
    }
    return ctx.createPattern(boardWoodTile,'repeat')||fallback;
  }

  // Brushed gold with dark bevel bands and a narrow polished highlight.
  // Render each fully shaped line against its own glyph bounds.
  function metallicFill(ctx,top,bottom,coffee=false){
    const g=ctx.createLinearGradient(0,top,0,Math.max(top+1,bottom));
    if(coffee){
      [[0,'#452817'],[.14,'#59351b'],[.35,'#664023'],[.49,'#795030'],[.55,'#50301a'],[.73,'#654022'],[1,'#432715']].forEach(([p,c])=>g.addColorStop(p,c));
      return g;
    }
    [[0,'#77420f'],[.08,'#ab7626'],[.24,'#bd8732'],[.40,'#9f681e'],[.47,'#dfae4a'],[.53,'#c18c32'],[.64,'#8d591b'],[.82,'#b98129'],[1,'#7b4713']].forEach(([p,c])=>g.addColorStop(p,c));
    return g;
  }
  function prepareGoldSheen(el,canvas){ /* gold is painted safely in the glyph canvas */ }
  function shine(state,now){
    if(!state?.ready||state.progress<1||state.el.dataset.goldPlating!=='true'||now-(state.shineLast||0)<85)return;
    state.shineLast=now;
    const cv=state.canvas,c=state.ctx,W=cv.width,H=cv.height;
    if(!state.shineBase||state.shineBase.width!==W||state.shineBase.height!==H){
      const base=document.createElement('canvas');base.width=W;base.height=H;base.getContext('2d').putImageData(state.original,0,0);state.shineBase=base;
    }
    c.save();c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);c.drawImage(state.shineBase,0,0);
    c.globalCompositeOperation='source-atop';
    if(state.el.dataset.goldTone==='coffee'){
      // Wide, soft pools of reflected warm light moving over the relief,
      // rather than a sharp luminous stripe. The dark coffee base remains.
      const phase=(now/5200)%1,center=(-.20+phase*1.40)*W,cy=H*(.42+.12*Math.sin(phase*Math.PI*2));
      const r=Math.max(H*.9,W*.24),g=c.createRadialGradient(center,cy,0,center,cy,r);
      g.addColorStop(0,'rgba(255,226,154,.86)');g.addColorStop(.22,'rgba(229,169,74,.76)');
      g.addColorStop(.55,'rgba(193,119,39,.40)');g.addColorStop(1,'rgba(193,119,39,0)');
      c.fillStyle=g;c.fillRect(0,0,W,H);
      const reflected=c.createRadialGradient(center-r*.48,H*.78,0,center-r*.48,H*.78,r*.82);
      reflected.addColorStop(0,'rgba(229,179,90,.33)');reflected.addColorStop(1,'rgba(229,179,90,0)');
      c.fillStyle=reflected;c.fillRect(0,0,W,H);
    }else{
      const x=((now/6800)%1)*W*1.6-W*.3,g=c.createLinearGradient(x-W*.15,H,x+W*.15,0);
      g.addColorStop(0,'rgba(255,246,195,0)');g.addColorStop(.5,'rgba(255,244,177,.16)');g.addColorStop(1,'rgba(255,246,195,0)');
      c.fillStyle=g;c.fillRect(0,0,W,H);
    }
    c.restore();
  }

  function prepare(state) {
    const el=state.el;
    if(!el.isConnected)return;
    const width=Math.max(60,Math.round(el.clientWidth));
    if(state.width===width&&state.ready)return;
    const oldProgress=state.progress||0;
    state.width=width;state.shineBase=null;
    const css=getComputedStyle(el);
    const boardLine=el.dataset.boardLine==="true",oneLine=boardLine||el.dataset.portraitLine==="true"||(el.dataset.mobileOneLine==="true"&&matchMedia("(max-aspect-ratio:11/10)").matches);
    const density=matchMedia("(max-width:820px) and (max-aspect-ratio:1/1), (hover:none) and (pointer:coarse) and (max-height:480px)").matches?1.25:Math.min(1.5,1100/width), W=Math.round(width*density), pad=4;
    const source=state.source;
    const direction=css.direction==='rtl'?'rtl':'ltr';
    const cv=state.canvas, ctx=cv.getContext('2d',{willReadFrequently:true});
    if(!ctx){el.classList.add('ink-fallback');return;}
    const family=css.fontFamily;
    const baseSize=parseFloat(css.fontSize)*density;
    let size=baseSize;
    const text=source.trim().replace(/\s+/g,' ') || '';
    const mobileRows=el.dataset.mobileTwoLines==='true' && matchMedia('(max-aspect-ratio:11/10)').matches && text.split(' ').length===2;
    function setFont(n){ctx.font=`${css.fontStyle} ${css.fontWeight} ${n}px ${family}`;ctx.direction=direction;ctx.textAlign='center';ctx.textBaseline='alphabetic';if(oneLine&&'lang' in ctx)ctx.lang='mr';}
    function wrap() {
      const max=W-2*pad, words=text.split(' '), rows=[];
      if(mobileRows)return words;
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
    if(!oneLine&&!mobileRows&&measured>W-2*pad && graphemes(text).length<=35 && measured<(W-2*pad)*1.65){
      size=Math.max(17,size*(W-2*pad)/measured*.985);
      setFont(size);
    }
    if(oneLine&&measured>W-2*pad){size=size*(W-2*pad)/Math.max(1,measured)*.985;setFont(size);}
    let lines=oneLine?[text]:wrap();
    while((lines.length>2||lines.some(t=>ctx.measureText(t).width>W-2*pad))&&size>17){
      size*=.90;setFont(size);lines=oneLine?[text]:wrap();
    }
    const mm=ctx.measureText(text);
    const goldHeading=el.dataset.goldPlating==='true';
    const markExtent=Math.max(...lines.map(line=>{const m=ctx.measureText(line);return (m.actualBoundingBoxAscent||size)+(m.actualBoundingBoxDescent||0)}));
    const lineH=Math.ceil(boardLine?Math.max(size*1.22,(mm.actualBoundingBoxAscent||size)+(mm.actualBoundingBoxDescent||0)+6):goldHeading?Math.max(size*1.48,markExtent+size*.16):size*1.38), H=Math.max(12,Math.ceil(lines.length*lineH+pad*2));
    cv.width=W;cv.height=H;cv.style.width='100%';cv.style.height='auto';
    setFont(size);ctx.clearRect(0,0,W,H);
    if(boardLine){ctx.fillStyle=woodInk(ctx,css.color);}
    else if(el.classList.contains('t3-family-title') || el.classList.contains('t3-marathi-bride-title') || el.classList.contains('t3-engagement-title')){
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
        baseline=(boardLine||goldHeading)?pad+j*lineH+(lineH-(metrics.actualBoundingBoxAscent||size)-(metrics.actualBoundingBoxDescent||0))/2+(metrics.actualBoundingBoxAscent||size):pad+j*lineH+size*1.02;
      if(el.dataset.goldPlating==='true')ctx.fillStyle=metallicFill(ctx,baseline-(metrics.actualBoundingBoxAscent||size),baseline+(metrics.actualBoundingBoxDescent||size*.15),el.dataset.goldTone==='coffee');
      ctx.fillText(line,W/2,baseline);
      const units=graphemes(line), bounds=[0];let prefix='';
      for(const u of units){prefix+=u;bounds.push(ctx.measureText(prefix).width);}
      const rowStart=count;count+=Math.max(1,units.length);
      rowInfo.push({x0:(W-tw)/2,tw,bounds,rowStart,num:Math.max(1,units.length)});
    });
    const original=ctx.getImageData(0,0,W,H);
    if(el.dataset.goldPlating==='true')prepareGoldSheen(el,cv);
    function groupAt(p){
      const x=p%W,y=Math.floor(p/W),r=rowInfo[clamp(Math.floor((y-pad)/lineH),0,rowInfo.length-1)];
      const local=direction==='rtl'?r.tw-(x-r.x0):x-r.x0;
      let i=0;
      while(i<r.num-1&&local>r.bounds[i+1])i++;
      return r.rowStart+i;
    }
    // Particle-formed ceremony headings need only the full, shaped raster.
    // Skip pixel-skeleton tracing; the shared scene canvas performs motion.
    if(el.dataset.particleTitle==='true'){
      state.original=original;state.ctx=ctx;state.ready=true;state.particleTitle=true;
      state.last=-1;state.progress=oldProgress;el.classList.add('ink-ready');
      paint(state,oldProgress);return;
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
    if(progress>0&&progress<1)progress=Math.floor(progress*60)/60;
    state.progress=progress;
    if(progress===state.last)return;
    state.last=progress;
    state.el.dataset.inkProgress=progress.toFixed(3);
    if(state.particleTitle){state.ctx.putImageData(state.original,0,0);state.canvas.style.opacity=String(progress);return;}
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
    const W=Math.min(540,width*2), H=Math.round(W*state.image.naturalHeight/state.image.naturalWidth);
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

  function mount(el){
    if(!el)return null;
    const state={el,source:el.querySelector('.t3-ink-source').textContent,canvas:el.querySelector('canvas'),progress:0,ready:false,start:null,last:-1};
    const artwork=el.dataset.artwork;
    const prepareCurrent=()=>artwork?prepareArtwork(state):prepare(state);
    if(artwork){
      const img=new Image();state.image=img;
      img.onload=()=>{if(el.isConnected){try{prepareCurrent()}catch{el.classList.add('ink-fallback')}}};
      img.onerror=()=>{state.image=null;delete el.dataset.artwork;prepare(state);};
      img.src=artwork;
    }else{
      const css=getComputedStyle(el);
      Promise.resolve(document.fonts?.load(`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`,state.source))
        .catch(()=>{}).then(()=>{if(el.isConnected){try{prepareCurrent()}catch{el.classList.add('ink-fallback')}}});
    }
    if(typeof ResizeObserver!=='undefined'){
      state.observer=new ResizeObserver(()=>{if(state.ready&&el.isConnected&&Math.round(el.clientWidth)!==state.width)state.image?prepareArtwork(state):prepare(state);});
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
  window.Template3Ink={mount,advance,advanceFamily,metallicFill,prepareGoldSheen,shine,setProgress:paint,dispose:state=>state?.observer?.disconnect()};
})();
