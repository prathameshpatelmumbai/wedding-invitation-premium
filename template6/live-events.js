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
      const time=values.length?values[values.length-1].textContent.trim():'';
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
  function mount({button,onOpen,onClose}){
    const overlay=document.getElementById('live-event-overlay'),dialog=document.getElementById('live-event-dialog');
    if(!button||!overlay||!dialog)return;
    const closeBtn=dialog.querySelector('.live-event-close'),schedule=buildSchedule(document.querySelectorAll('[data-live-start]'));
    const currentName=document.getElementById('live-current-name'),currentTime=document.getElementById('live-current-time'),
      nextName=document.getElementById('live-next-name'),nextTime=document.getElementById('live-next-time'),mainTitle=document.getElementById('live-countdown-title');
    const countEls=[...dialog.querySelectorAll('[data-live-unit]')];
    const background=[document.getElementById('stage'),document.querySelector('.controls'),document.getElementById('dots')].filter(Boolean);
    let opened=false,timer=0,returnFocus=null;
    const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
    function render(animate=false){
      const state=eventState(schedule,Date.now());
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
    }
    function open(){
      if(opened)return;opened=true;returnFocus=document.activeElement;
      render();overlay.hidden=false;button.setAttribute('aria-expanded','true');document.body.classList.add('live-dialog-open');
      try{closeBtn.focus({preventScroll:true})}catch{closeBtn.focus()}
      for(const el of background){el.inert=true;el.setAttribute('aria-hidden','true')}
      onOpen?.();timer=setInterval(()=>render(true),1000);
    }
    function close(){
      if(!opened)return;opened=false;clearInterval(timer);timer=0;overlay.hidden=true;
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
  return{eventState,buildSchedule,mount,rollNumber};
});
