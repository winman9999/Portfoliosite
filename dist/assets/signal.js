/* Scroll-scrubbed original canvas treatment. No video, animation library, or scroll capture. */
(() => {
 const flight=document.querySelector('.wf-flight');
 const hero=document.querySelector('.wf-herotitle');
 const frame=flight?.querySelector('.wf-flight-frame');
 const canvas=frame?.querySelector('canvas');
 const ctx=canvas?.getContext('2d',{alpha:false});
 if(!ctx||!hero) return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=matchMedia('(max-width:760px)');
 const arrival=frame.querySelector('.wf-flight-arrival');
 const pct=frame.querySelector('.wf-flight-coord span:last-child');
 const guide=frame.querySelector('.wf-flight-guide span:last-child');
 const stamp=document.createElement('canvas'), space=document.createElement('canvas');
 const print=stamp.getContext('2d'), cosmic=space.getContext('2d');
 if(!print||!cosmic)return;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
 function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
 const random=rng(7224789);
 const sparks=Array.from({length:200},()=>[random(),random(),random(),random()]);
 const slices=Array.from({length:37},()=>[random(),random(),random()]);
 let w=0,h=0,d=1,queued=0,last=-1,resizeNeeded=true;
 function light(g,x,y,r,color){
   const v=g.createRadialGradient(x,y,0,x,y,r);
   v.addColorStop(0,color);v.addColorStop(1,'transparent');g.fillStyle=v;
   g.fillRect(x-r,y-r,r*2,r*2);
 }
 function makeSpace(){
   const r=rng(1425074), size=Math.max(w,h);
   cosmic.setTransform(d,0,0,d,0,0);
   cosmic.fillStyle='#10131d';cosmic.fillRect(0,0,w,h);
   light(cosmic,w*.27,h*.48,size*.62,'#352454');
   light(cosmic,w*.79,h*.55,size*.52,'#14434f');
   const tilt=-.34, cs=Math.cos(tilt),sn=Math.sin(tilt);
   // Offset spiral arms, with dust scattered above and below the galactic plane.
   for(let i=0;i<4900;i++){
     const k=r(), rad=Math.pow(k,1.3), a=(i%3)*2.094+rad*7.1+(r()-.5)*(.36+rad*.88);
     const gx=Math.cos(a)*rad*w*.74, gy=Math.sin(a)*rad*h*.48+(r()-.5)*h*.14;
     const x=w*.54+gx*cs-gy*sn, y=h*.55+gx*sn+gy*cs;
     const s=.56+r()*Math.max(1.7,2.8-rad*2.1);
     cosmic.globalAlpha=.07+r()*(1-rad)*.23;
     cosmic.fillStyle=['#c0acfa','#88ece3','#fff3d9','#ff808c'][i%4];
     cosmic.fillRect(x,y,s*1.8,s*.82);
   }
   cosmic.globalAlpha=1;
   for(const [x,y,z,q] of sparks){
     const s=.5+z*1.35;
     cosmic.globalAlpha=.19+q*.6;cosmic.fillStyle=z>.76?'#9ce5df':'#d7d0ec';
     cosmic.fillRect(x*w,y*h,s,s);
     if(z>.95){cosmic.fillRect(x*w-2,y*h+.3,5,.55);cosmic.fillRect(x*w+.3,y*h-2,.55,5);}
   }
   cosmic.globalAlpha=1;
   cosmic.save();cosmic.translate(w*.52,h*.54);cosmic.rotate(-.34);
   cosmic.strokeStyle='#b6e6ef44';cosmic.lineWidth=1;cosmic.beginPath();
   cosmic.ellipse(0,0,w*.61,h*.30,0,.21,2.85);cosmic.stroke();
   cosmic.strokeStyle='#c5b9fb39';cosmic.beginPath();cosmic.ellipse(0,0,w*.65,h*.38,0,3.24,5.68);cosmic.stroke();
   cosmic.restore();
   const horizon=cosmic.createLinearGradient(0,h*.72,0,h);
   horizon.addColorStop(0,'transparent');horizon.addColorStop(1,'#10131d');
   cosmic.fillStyle=horizon;cosmic.fillRect(0,h*.72,w,h*.28);
 }
 function resize(){
   flight.style.setProperty('--flight-frame',Math.round(innerHeight*(compact.matches?.65:.78))+'px');
   w=Math.round(frame.clientWidth);h=Math.round(frame.clientHeight);
   if(!w||!h)return false;
   d=Math.min(devicePixelRatio||1,1.5);
   [canvas,stamp,space].forEach(c=>{c.width=Math.round(w*d);c.height=Math.round(h*d);});
   ctx.setTransform(d,0,0,d,0,0);print.setTransform(d,0,0,d,0,0);
   const size=Math.min(w*.148,h*.265,182), x=w*.5;
   const family=getComputedStyle(hero).fontFamily;
   print.textAlign='center';print.textBaseline='alphabetic';
   print.font='800 '+size+'px '+family;
   if('letterSpacing' in print)print.letterSpacing=(-size*.075)+'px';
   print.fillStyle='#181b20';print.fillText('Offbeat.',x,h*.5,w*.86);
   print.font='italic 400 '+size+'px Georgia,serif';
   print.fillText('On purpose.',x,h*.5+size*.83,w*.86);
   makeSpace();last=-1;return true;
 }
 function draw(t){
   const night=ease(t,.12,.65), fall=ease(t,.08,.79), glitch=ease(t,.07,.34)*(1-ease(t,.51,.85));
   ctx.fillStyle='#f2f0e8';ctx.fillRect(0,0,w,h);
   const push=(1-ease(t,.27,1))*.24;
   ctx.globalAlpha=night;
   ctx.drawImage(space,-w*push/2,-h*push/2,w*(1+push),h*(1+push));
   ctx.globalAlpha=(1-night)*.2;ctx.strokeStyle='#505a6d';ctx.lineWidth=.65;
   const grid=Math.max(25,w/26);
   ctx.beginPath();
   for(let x=0;x<w;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,h);}
   for(let y=0;y<h;y+=grid){ctx.moveTo(0,y);ctx.lineTo(w,y);}
   ctx.stroke();
   ctx.globalAlpha=1;
   if(glitch>.01){
     // Pull rows of the galaxy sideways, then stretch preceding rows down like a damaged frame.
     const cut=Math.abs(Math.sin(t*9.4));
     for(let i=0;i<12;i++){
       const [a,b,c]=slices[i],sy=Math.floor((.13+a*.71)*h),sh=Math.max(1,Math.min(h-sy,Math.floor(2+b*19)));
       const x=(b-.5)*w*glitch*.23, dh=sh*(1+c*7*glitch);
       ctx.globalAlpha=glitch*(.16+c*.73);
       ctx.drawImage(space,0,sy*d,space.width,sh*d,x,sy+4*c,w,dh);
       ctx.fillStyle=i%3===0?'#ff674f':i%3===1?'#86f0e7':'#c5b9fb';
       ctx.globalAlpha=glitch*.68;
       ctx.fillRect((a*.62+cut*.09)*w,sy+Math.round(b*12),w*(.025+.18*c),i%4===0?3:1);
     }
   }
   // Three distinct passes: rolling scanlines, a refracting lens, then block breakup.
   const roll=ease(t,.06,.19)*(1-ease(t,.29,.45));
   const warp=ease(t,.32,.49)*(1-ease(t,.62,.79));
   const error=ease(t,.57,.67)*(1-ease(t,.75,.88));
   if(roll>.008){
     const line=Math.round((t*1960)%h);
     const grad=ctx.createLinearGradient(0,line-30,0,line+55);
     grad.addColorStop(0,'transparent');grad.addColorStop(.36,'#4af1de66');
     grad.addColorStop(.54,'#fff08b8c');grad.addColorStop(.63,'#ff418874');grad.addColorStop(1,'transparent');
     ctx.fillStyle=grad;ctx.globalAlpha=roll;ctx.fillRect(0,line-30,w,85);
     ctx.fillStyle='#57437a';ctx.globalAlpha=roll*.21;
     for(let y=1;y<h;y+=5)ctx.fillRect((y%2)*12,y,w,1);
   }
   if(warp>.008){
     const cx=w*.51,cy=h*.49,base=Math.min(w,h);
     ctx.save();ctx.translate(cx,cy);ctx.rotate(-.33+t*.82);
     for(let i=0;i<17;i++){
       const f=i/16,phase=t*17+f*4,rx=base*(.09+f*.73),ry=base*(.045+f*.39);
       ctx.beginPath();
       ctx.ellipse(Math.sin(phase)*warp*base*.13,Math.cos(phase)*warp*base*.105,
         rx,ry,Math.sin(phase)*.37,t*5.4+i*.14,t*5.4+i*.14+3.48);
       ctx.strokeStyle=['#62fff1','#fd51aa','#ccc5ff','#fff48b'][i%4];ctx.lineWidth=(i%4===0?3.5:1.2);
       ctx.globalAlpha=warp*(.19+(1-f)*.46);ctx.stroke();
     }
     ctx.restore();
   }
   if(error>.01){
     slices.forEach(([a,b,c],i)=>{
       const s=Math.round(4+c*Math.min(w*.115,125)), sx=Math.floor(a*(w-s)),sy=Math.floor(b*(h-s));
       const dx=sx+Math.sin(i+t*14)*w*.1*error,dy=sy+(c-.45)*h*.32*error;
       ctx.globalAlpha=error*(.16+.34*c);
       ctx.drawImage(space,sx*d,sy*d,s*d,s*d,dx,dy,s*(1+c*1.85),s*.55);
       if(i%4===0){ctx.fillStyle=i%3?'#f069ad':'#5cfee1';ctx.fillRect(dx,dy,s*1.24,1.5);}
     });
   }
   const letters=1-ease(t,.49,.82), bh=h/slices.length;
   if(letters>.005){
     slices.forEach(([a,b,c],i)=>{
       const sy=Math.floor(i*bh*d),sh=Math.min(stamp.height-sy,Math.ceil(bh*d));
       const shift=(a-.5)*glitch*w*.36+Math.sin(i*.52+t*23)*warp*w*.098;
       const dy=fall*h*(.33+b*.68)+glitch*c*5;
       const dh=sh/d*(1+glitch*(c>.69?c*5:.3));
       ctx.globalAlpha=letters;
       if(glitch>.035&&i%3===0){
         ctx.globalAlpha=letters*glitch*.76;
         ctx.shadowBlur=0;ctx.shadowColor=i%2?'#86f0e7':'#ff674f';ctx.shadowOffsetX=(i%2?-1:1)*Math.ceil((4+c*18)*d*glitch);
         ctx.drawImage(stamp,0,sy,stamp.width,sh,shift,sy/d+dy,w,dh);
         ctx.shadowOffsetX=0;
       }
       ctx.globalAlpha=letters;
       ctx.drawImage(stamp,0,sy,stamp.width,sh,shift,sy/d+dy,w,dh);
     });
   }
   ctx.globalAlpha=1;
   const arrived=ease(t,.66,.95);
   arrival.style.setProperty('--arrive',arrived.toFixed(3));
   arrival.style.setProperty('--arrive-y',((1-arrived)*40).toFixed(1)+'px');
   frame.classList.toggle('wf-flight-paper',night<.27);
   pct.textContent=Math.round(t*100).toString().padStart(2,'0')+'%';
   guide.textContent=t<.22?'SCROLL TO DESCEND':t<.39?'CHANNEL DRIFT':t<.61?'LENS FRACTURE':t<.81?'FRAME LOSS':'SELECTED WORK';
 }
 function render(){
   queued=0;
   if(reduce.matches)return;
   if(resizeNeeded){resizeNeeded=false;if(!resize())return;}
   const y=window.scrollY;
   const fracture=ease(y,40,165)*(1-ease(y,201,450));
   hero.style.setProperty('--wf-fracture',fracture.toFixed(3));
   hero.style.setProperty('--wf-shear',((Math.sin(y*.156)*7+10)*fracture).toFixed(1)+'px');
   const b=flight.getBoundingClientRect();
   if(b.top>=innerHeight+2||b.bottom<0)return;
   const travel=Math.max(1,b.height-h);
   const t=clamp((innerHeight-b.top-h*.06)/(innerHeight+travel-h*.06));
   if(last>=0&&Math.abs(last-t)<.0005)return;
   last=t;draw(t);
 }
 const queue=()=>{if(!queued)queued=requestAnimationFrame(render);};
 const relayout=()=>{resizeNeeded=true;queue();};
 function motion(){
   flight.classList.toggle('wf-flight-ready',!reduce.matches);
   if(!reduce.matches)relayout();
   else {hero.style.removeProperty('--wf-fracture');hero.style.removeProperty('--wf-shear');}
 }
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',relayout,{passive:true});
 reduce.addEventListener('change',motion);
 document.fonts?.ready.then(relayout);
 motion();
})();
