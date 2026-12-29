/* Event times are absolute instants with the invitation's +05:30 offset.
   Each event's editable duration is declared on its scene in index.html. */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WeddingLive=api;
})(typeof window==='object'?window:this,function(){
  'use strict';
  const SECOND=1000,MINUTE=60*SECOND;
  function eventState(events,now){
    const sorted=[...events].filter(e=>Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.end>e.start).sort((a,b)=>a.start-b.start);
    const current=[...sorted].reverse().find(e=>e.start<=now&&now<e.end)||null;
    const next=sorted.find(e=>e.start>now)||null;
    const main=sorted.find(e=>e.main)||null;
    const remaining=main?Math.max(0,Math.ceil((main.start-now)/SECOND)):0;
    return {current,next,main,finished:sorted.length>0&&sorted.every(e=>now>=e.end),
      countdown:{days:Math.floor(remaining/86400),hours:Math.floor(remaining/3600)%24,minutes:Math.floor(remaining/60)%60,seconds:remaining%60},
      mainState:!main?'unavailable':now<main.start?'upcoming':now<main.end?'happening':'complete'};
  }
  function buildSchedule(sections){
    let dateFormatter;
    try{dateFormatter=new Intl.DateTimeFormat('mr-IN',{day:'numeric',month:'long',timeZone:'Asia/Kolkata'})}catch{}
    return [...sections].map(el=>{
      const start=Date.parse(el.dataset.liveStart),duration=Math.max(1,Number(el.dataset.liveDuration)||60);
      const values=el.querySelectorAll('.event-row>div b,.haldi-dates>div b,.mangal-dates>div b');
      const calendarTime=el.querySelector('.calendar-time b');
      const time=calendarTime?calendarTime.textContent.trim():values.length?values[values.length-1].textContent.trim():'';
      let date='';try{if(dateFormatter&&Number.isFinite(start))date=dateFormatter.format(new Date(start))}catch{}
      return {name:el.dataset.title,start,end:start+duration*MINUTE,time:date?date+' · '+time:time,main:el.hasAttribute('data-live-main')};
    }).filter(e=>Number.isFinite(e.start));
  }
  // Each digit rolls independently. The clipped slot never changes size,
  // and the accessible value is updated once, never read as old + new.
  function rollNumber(el,value,animate){
    if(el.dataset.value===value)return;
    const doc=el.ownerDocument,make=(className,content)=>{
      const n=doc.createElement('span');n.className=className;if(content!==undefined)n.textContent=content;return n;
    };
    let visible=el.querySelector('.live-digit-stack'),spoken=el.querySelector('.live-countdown-spoken');
    if(!visible){
      visible=make('live-digit-stack');visible.setAttribute('aria-hidden','true');
      spoken=make('live-countdown-spoken');
      el.replaceChildren(visible,spoken);
    }
    const slots=[...visible.children];
    if(slots.length!==value.length){
      visible.replaceChildren(...[...value].map(d=>{
        const slot=make('live-digit-slot');slot.dataset.digit=d;slot.append(make('live-digit-glyph',d));return slot;
      }));
    }else for(let i=0;i<slots.length;i++){
      const slot=slots[i],previous=slot.dataset.digit,next=value[i];
      if(previous===next)continue;
      slot.dataset.digit=next;
      const incoming=make('live-digit-glyph',next);
      if(!animate){slot.replaceChildren(incoming);continue}
      const outgoing=make('live-digit-glyph digit-leaving',previous);
      incoming.classList.add('digit-entering');slot.replaceChildren(outgoing,incoming);
      // A second change or close can supersede this animation safely.
      const finish=()=>{if(incoming.parentNode===slot){outgoing.remove();incoming.classList.remove('digit-entering')}};
      incoming.addEventListener('animationend',finish,{once:true});
      setTimeout(finish,400);
    }
    spoken.textContent=value;el.dataset.value=value;
  }
  // The one-time moment starts exactly at countdown zero. A visitor who
  // opens LIVE a little late can still see it once during the first minute.
  function shouldCelebrate(state,now,seen,previous){
    return !seen&&state.mainState==='happening'&&
      (previous==='upcoming'||now-state.main.start<60000);
  }
  function celebration(overlay,dialog){
    const canvas=overlay.querySelector('#live-celebration-canvas'),ctx=canvas?.getContext('2d');
    const art=['assets/cutouts/petal-1.png','assets/cutouts/petal-3.png','assets/cutouts/petal-5.png','assets/cutouts/petal-7.png','assets/cutouts/petal-12.png','assets/event-v37/sun-front.webp','assets/event-v37/sun-side.webp'].map(src=>{const im=new Image();im.src=src;return im});
    let raf=0,started=0;
    function stop(){
      cancelAnimationFrame(raf);raf=0;overlay.classList.remove('live-celebrating');
      if(canvas)canvas.width=canvas.height=1;
    }
    function start(){
      stop();if(!ctx||matchMedia('(prefers-reduced-motion: reduce)').matches){return false}
      const r=overlay.getBoundingClientRect(),card=dialog.getBoundingClientRect(),W=r.width,H=r.height;
      if(!W||!H)return false;
      const ratio=Math.min(1.15,devicePixelRatio||1,Math.sqrt(1000000/(W*H)));
      canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
      const phone=W<650,rand=Math.random,colors=['#d49b32','#f3ce66','#b47d2f','#e2b94d','#8e9b55','#fff0a9'];
      const bits=[],flowers=[];
      // Two tasteful golden party-popper sprays from the lower card corners.
      for(let i=0;i<(phone?72:116);i++){
        const side=i%2?1:-1,x=(side<0?card.left+8:card.right-8)-r.left,y=card.bottom-r.top-15;
        bits.push({x,y,vx:-side*(65+rand()*205)+(rand()-.5)*100,vy:-(170+rand()*310),size:2.0+rand()*4.0,
         angle:rand()*Math.PI*2,spin:(rand()-.5)*8,delay:rand()*.18,life:1.45+rand()*1.05,color:colors[i%colors.length],star:i%8===0});
      }
      // Individual petal and occasional small sunflower heads shower down
      // from above, with natural lateral drift and out-of-phase rotation.
      for(let i=0;i<(phone?40:64);i++){
        const full=i%8===0;
        flowers.push({x:rand()*W,y:-35-rand()*90,speed:112+rand()*116,vx:(rand()-.39)*52,
          size:full?19+rand()*12:11+rand()*15,angle:rand()*Math.PI*2,spin:(rand()-.5)*3.0,
          delay:rand()*1.3,phase:rand()*Math.PI*2,im:art[full?5+i%2:i%5],full});
      }
      overlay.classList.add('live-celebrating');overlay.dataset.celebration='running';started=performance.now();
      function frame(now){
        const t=(now-started)/1000,END=4.5;
        if(t>=END||overlay.hidden){overlay.dataset.celebration='complete';stop();return}
        ctx.clearRect(0,0,W,H);
        for(const p of bits){
          const a=t-p.delay;if(a<0||a>p.life)continue;
          const x=p.x+p.vx*a*.82,y=p.y+p.vy*a+175*a*a;
          const alpha=Math.min(1,(p.life-a)/.45);
          if(x<-10||x>W+10||y>H+10)continue;
          ctx.save();ctx.translate(x,y);ctx.rotate(p.angle+p.spin*a);
          ctx.globalAlpha=alpha;ctx.fillStyle=p.color;
          if(p.star){ctx.beginPath();for(let j=0;j<8;j++){const ang=j*Math.PI/4,rad=j%2?p.size*.28:p.size*1.25;ctx.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad)}ctx.closePath();ctx.fill()}
          else ctx.fillRect(-p.size/2,-p.size*.32,p.size,p.size*.64);
          ctx.restore();
        }
        for(const p of flowers){
          const a=t-p.delay;if(a<0)continue;
          const y=p.y+p.speed*a+17*a*a,x=p.x+p.vx*a+16*Math.sin(p.phase+a*2.25);
          if(y<-45||y>H+45||x<-45||x>W+45)continue;
          ctx.save();ctx.translate(x,y);ctx.rotate(p.angle+p.spin*a);
          ctx.globalAlpha=Math.min(.93,a*2,Math.max(0,(END-t)/.7));
          if(p.im.complete&&p.im.naturalWidth){
            const dh=p.size*p.im.naturalHeight/p.im.naturalWidth;ctx.drawImage(p.im,-p.size/2,-dh/2,p.size,dh);
          }else{ctx.fillStyle='#dfb64e';ctx.beginPath();ctx.ellipse(0,0,p.size*.3,p.size*.16,0,0,Math.PI*2);ctx.fill()}
          ctx.restore();
        }
        // Soft brief gold glints at each popper, no flashing white rectangle.
        if(t<.36){
          ctx.globalAlpha=Math.max(0,1-t/.36)*.55;
          for(const x of [card.left-r.left+8,card.right-r.left-8]){
            const y=card.bottom-r.top-15,b=7+t*24;
            ctx.fillStyle='#f6d77c';ctx.beginPath();ctx.arc(x,y,b,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.globalAlpha=1;raf=requestAnimationFrame(frame)
      }
      raf=requestAnimationFrame(frame);return true;
    }
    return{start,stop};
  }
  function mount({button,onOpen,onClose}){
    const overlay=document.getElementById('live-event-overlay'),dialog=document.getElementById('live-event-dialog');
    if(!button||!overlay||!dialog)return;
    const closeBtn=dialog.querySelector('.live-event-close'),schedule=buildSchedule(document.querySelectorAll('[data-live-start]'));
    const currentName=document.getElementById('live-current-name'),currentTime=document.getElementById('live-current-time'),
      nextName=document.getElementById('live-next-name'),nextTime=document.getElementById('live-next-time'),mainTitle=document.getElementById('live-countdown-title');
    const countEls=[...dialog.querySelectorAll('[data-live-unit]')];
    const background=[document.getElementById('stage'),document.querySelector('.controls'),document.getElementById('dots')].filter(Boolean);
    let opened=false,timer=0,returnFocus=null,previousMain=null,seen=false,demoStarted=0;
    const main=schedule.find(e=>e.main),fx=celebration(overlay,dialog);
    const demo=(location.hostname==='sunflower-invitation-template-6.pileddaffodil34.chatgpt.site'||location.hostname==='127.0.0.1'||location.hostname==='localhost')&&new URLSearchParams(location.search).get('celebration')==='1';
    const celebrationKey=main?'t6-mangal-celebrated-'+main.start:'';
    try{seen=!!celebrationKey&&sessionStorage.getItem(celebrationKey)==='1'}catch{}
    const clock=()=>demo&&opened&&main?main.start-5000+(performance.now()-demoStarted):Date.now();
    const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
    function render(animate=false){
      const now=clock(),state=eventState(schedule,now);
      button.classList.toggle('live-happening',!!state.current);
      overlay.classList.toggle('live-happening',!!state.current);
      text(currentName,state.current?.name||(state.finished?'सर्व समारंभ संपन्न':state.next?'सध्या समारंभ नाही':'—'));
      text(currentTime,state.current?.time||'');currentTime.hidden=!state.current;
      text(nextName,state.next?.name||'—');text(nextTime,state.next?.time||'');nextTime.hidden=!state.next;
      text(mainTitle,(state.main?.name||'मंगलाष्टक')+(state.mainState==='complete'?' संपन्न':state.mainState==='happening'?' सुरू':''));
      for(const el of countEls){rollNumber(el,String(state.countdown[el.dataset.liveUnit]).padStart(2,'0'),animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)}
      overlay.dataset.mainState=state.mainState;
      overlay.dataset.currentEvent=state.current?.name||'';
      overlay.dataset.nextEvent=state.next?.name||'';
      if(opened&&shouldCelebrate(state,now,seen,previousMain)){
        seen=true;if(!demo&&celebrationKey){try{sessionStorage.setItem(celebrationKey,'1')}catch{}}
        fx.start();
      }
      previousMain=state.mainState;
    }
    function open(){
      if(opened)return;opened=true;returnFocus=document.activeElement;
      if(demo){demoStarted=performance.now();seen=false;previousMain=null;overlay.dataset.celebration='ready'}
      overlay.hidden=false;render();button.setAttribute('aria-expanded','true');document.body.classList.add('live-dialog-open');
      try{closeBtn.focus({preventScroll:true})}catch{closeBtn.focus()}
      for(const el of background){el.inert=true;el.setAttribute('aria-hidden','true')}
      onOpen?.();timer=setInterval(()=>render(true),1000);
    }
    function close(){
      if(!opened)return;opened=false;clearInterval(timer);timer=0;fx.stop();overlay.hidden=true;
      document.body.classList.remove('live-dialog-open');button.setAttribute('aria-expanded','false');
      for(const el of background){el.inert=false;el.removeAttribute('aria-hidden')}
      const focus=returnFocus&&returnFocus.isConnected?returnFocus:button;
      try{focus.focus({preventScroll:true})}catch{focus.focus()};onClose?.();
    }
    button.addEventListener('click',open);closeBtn.addEventListener('click',close);
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    document.addEventListener('keydown',e=>{
      if(!opened)return;
      if(e.key==='Escape'){e.preventDefault();close();return}
      if(e.key==='Tab'){e.preventDefault();closeBtn.focus()}
    });
    document.addEventListener('visibilitychange',()=>{if(opened&&!document.hidden)render()});
    render();
    return {open,close};
  }
  return{eventState,buildSchedule,mount,rollNumber,shouldCelebrate};
});
