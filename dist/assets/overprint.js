/* Four scroll-scrubbed passes on one sheet. Native scroll is the only input. */
(() => {
 const root=document.querySelector('#wf-portfolio');
 const ink=root?.querySelector('.wf-ink-run');
 const frame=ink?.querySelector('.wf-ink-frame');
 const canvas=frame?.querySelector('.wf-ink-canvas');
 const title=frame?.querySelector('#wf-ink-title');
 const key=[...frame?.querySelectorAll('.wf-ink-key span')||[]];
 if(!canvas||!title||key.length!==4)return;

 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cards=[...root.querySelectorAll('[data-card-plate]')];
 // dx, dy and twist are initial registration errors, then all four passes settle at zero.
 const specs=[
  {color:'#00afc6',at:.08,dx:-19,dy:8,angle:-.55,screen:15,sites:[[.09,.19,.28],[.91,.84,.24],[.24,.93,.19]]},
  {color:'#e7237a',at:.24,dx:18,dy:-12,angle:.68,screen:75,sites:[[.88,.18,.29],[.14,.84,.23],[.94,.56,.16]]},
  {color:'#f1cd00',at:.40,dx:-11,dy:-13,angle:-.34,screen:0,sites:[[.84,.88,.32],[.55,.06,.21],[.07,.47,.18]]},
  {color:'#23202a',at:.56,dx:12,dy:11,angle:.31,screen:45,sites:[[.92,.24,.22],[.12,.88,.22],[.45,1.02,.17]]}
 ];
 let observer,cardSweep=new Map(),activeCards=new Set(cards);
 if('IntersectionObserver' in window){
  activeCards.clear();
  observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
    if(isIntersecting)activeCards.add(target);
    else { activeCards.delete(target); cardSweep.delete(target); target.style.removeProperty('--card-sweep'); }
   }
   queue();
  },{rootMargin:'100px 0px'});
  cards.forEach(card=>observer.observe(card));
 }

 let paint,plates,width=0,height=0,last=-1,queued=0,geometry=true;
 function prepare(){
  paint=canvas.getContext('2d');
  if(!paint)return false;
  if(plates)return true;
  const lockup=document.createElement('div');
  lockup.className='wf-ink-lockup';
  const prepared=specs.map((spec,i)=>{
   const plate=document.createElement('div');
   plate.className='wf-ink-title-plate';
   plate.setAttribute('aria-hidden','true');
   plate.style.color=spec.color;
   plate.append(...Array.from(title.childNodes,node=>node.cloneNode(true)));
   const layer=document.createElement('canvas');
   return {spec,plate,layer,pen:layer.getContext('2d'),chip:key[i]};
  });
  if(prepared.some(({pen})=>!pen))return false;
  title.before(lockup);
  lockup.append(title,...prepared.map(({plate})=>plate));
  plates=prepared;
  return true;
 }

 function rng(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 }
 function stamp(pen,spec,index){
  const r=rng(6321+137*index);
  const base=Math.min(width*.88,height*1.4);
  pen.fillStyle=spec.color;
  for(const [xp,yp,rp] of spec.sites){
   const cx=xp*width,cy=yp*height,size=rp*base;
   pen.globalAlpha=index===3?.15:.19;
   pen.beginPath();
   for(let j=0;j<42;j++){
    const a=j*Math.PI/21, edge=.62+r()*.27+Math.sin(j*.83)*.12;
    const x=cx+Math.cos(a)*size*edge,y=cy+Math.sin(a)*size*edge*.79;
    if(j)pen.lineTo(x,y);else pen.moveTo(x,y);
   }
   pen.closePath();pen.fill();

   // Screened dots, printed at a different angle for each separation.
   pen.save();pen.translate(cx,cy);pen.rotate(spec.screen*Math.PI/180);
   pen.globalAlpha=index===3?.87:.83;
   const pitch=Math.max(4.1,Math.min(7.5,base*.011));
   pen.beginPath();
   for(let y=-size;y<=size;y+=pitch){
    for(let x=-size;x<=size;x+=pitch){
     const f=(x/size)**2+(y/(size*.8))**2;
     if(f>.93+r()*.12)continue;
     const radius=Math.min(pitch*.47,Math.max(0,1-f)**.7*pitch*(.4+r()*.16));
     if(radius<.26)continue;
     pen.moveTo(x+radius,y);pen.arc(x,y,radius,0,Math.PI*2);
    }
   }
   pen.fill();pen.restore();

   // Dry, elongated spatter around each screened ink hit.
   for(let j=0;j<118;j++){
    const a=r()*Math.PI*2,dist=size*(.61+r()**1.72*1.55);
    const radius=Math.max(.43,size*(.004+r()**4*.037));
    pen.globalAlpha=.28+r()*.56;
    pen.beginPath();
    pen.ellipse(cx+Math.cos(a)*dist,cy+Math.sin(a)*dist*.68,radius*(1+r()*1.5),radius,a,0,Math.PI*2);
    pen.fill();
   }
  }

  // All four plates use the same camera marks; their movement mirrors the type.
  const inset=Math.max(18,Math.min(84,width*.048));
  pen.globalAlpha=.92;pen.lineWidth=1.25;pen.strokeStyle=spec.color;
  for(const x of [inset+14,width-inset-14]){
   for(const y of [37,height-37]){
    pen.beginPath();pen.arc(x,y,9,0,Math.PI*2);pen.stroke();
    pen.beginPath();pen.moveTo(x-14,y);pen.lineTo(x+14,y);
    pen.moveTo(x,y-14);pen.lineTo(x,y+14);pen.stroke();
   }
  }
  pen.globalAlpha=1;
 }

 function resize(){
  const w=frame.clientWidth,h=frame.clientHeight;
  if(!w||!h)return false;
  if(w===width&&h===height&&last>=0)return true;
  width=w;height=h;
  // Keep the four pre-rendered plates lightweight even on large HiDPI screens.
  const d=Math.min(devicePixelRatio||1,1.3,Math.sqrt(760000/(w*h)));
  const sw=Math.max(1,Math.round(w*d)),sh=Math.max(1,Math.round(h*d));
  canvas.width=sw;canvas.height=sh;
  paint.setTransform(sw/w,0,0,sh/h,0,0);
  plates.forEach(({spec,layer,pen},i)=>{
   layer.width=sw;layer.height=sh;
   pen.setTransform(sw/w,0,0,sh/h,0,0);stamp(pen,spec,i);
  });
  last=-1;
  return true;
 }

 function draw(t){
  const registered=ease((t-.66)/.23);
  const locked=ease((t-.86)/.06);
  const smaller=Math.min(1,Math.max(.62,width/740));
  paint.clearRect(0,0,width,height);
  paint.globalCompositeOperation='multiply';
  for(const {spec,layer,plate,chip} of plates){
   const pulse=clamp((t-spec.at)/.10);
   const opacity=ease(pulse*2.3);
   const inbound=1+.86*(1-ease(pulse));
   const mis=smaller*inbound*(1-registered);
   const x=spec.dx*mis,y=spec.dy*mis,angle=spec.angle*mis;
   if(opacity>0){
    paint.save();
    paint.globalAlpha=opacity;
    paint.translate(width*.5+x,height*.5+y);
    paint.rotate(angle*Math.PI/180);
    paint.drawImage(layer,-width*.5,-height*.5,width,height);
    paint.restore();
   }
   plate.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${angle.toFixed(3)}deg)`;
   plate.style.opacity=((1-locked)*opacity).toFixed(3);
   chip.style.setProperty('--ink-hit',opacity.toFixed(3));
  }
  paint.globalCompositeOperation='source-over';
  title.style.setProperty('--ink-locked',locked.toFixed(3));
  ink.classList.toggle('wf-ink-locked',t>=.92);
 }

 function render(){
  queued=0;
  if(reduced.matches||!plates)return;
  const viewport=innerHeight;
  const bounds=ink.getBoundingClientRect();
  for(const card of activeCards){
   const u=clamp((viewport-card.getBoundingClientRect().top)/(viewport*.37));
   const sweep=(Math.sin(u*Math.PI)*.6).toFixed(2);
   if(cardSweep.get(card)!==sweep){
    cardSweep.set(card,sweep);card.style.setProperty('--card-sweep',sweep);
   }
  }
  if(bounds.top>viewport||bounds.bottom<0)return;
  if(geometry){
   if(!resize())return;
   geometry=false;
  }
  const start=viewport*.76;
  const travel=Math.max(1,bounds.height-frame.offsetHeight);
  const t=clamp((start-bounds.top)/(start+travel));
  if(last===t||(t>0&&t<1&&Math.abs(t-last)<.002))return;
  draw(t);last=t;
 }

 function queue(){if(!queued)queued=requestAnimationFrame(render);}
 function layout(){geometry=true;queue();}
 function motion(){
  const moving=!reduced.matches&&prepare();
  ink.classList.toggle('wf-ink-moving',moving);
  if(moving){layout();return;}
  ink.classList.remove('wf-ink-locked');
  last=-1;
  cardSweep.clear();
  cards.forEach(card=>card.style.removeProperty('--card-sweep'));
  title.style.removeProperty('--ink-locked');
  // Only the clean HTML lockup is displayed in static mode.
  if(plates){
   canvas.width=1;canvas.height=1;
   plates.forEach(({layer,chip})=>{
    layer.width=1;layer.height=1;chip.style.removeProperty('--ink-hit');
   });
  }
 }
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',layout,{passive:true});
 addEventListener('pageshow',layout);
 reduced.addEventListener('change',motion);
 if('ResizeObserver' in window)new ResizeObserver(layout).observe(frame);
 motion();
})();
