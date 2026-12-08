/* CMYK spills on the edge of the sheet. Only native scroll drives the ink. */
(() => {
 'use strict';
 const root=document.querySelector('#wf-portfolio[data-wf-editorial]');
 const print=root?.querySelector('#wf-overprint');
 const shell=root?.querySelector('.wf-shell');
 if(!print||!shell||root.querySelector('.wf-edge-ink'))return;
 const ns='http://www.w3.org/2000/svg';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=n=>Math.max(0,Math.min(1,n));
 const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
 const colors=['#00b8d1','#e51c79','#f2ce18','#17191f'];
 const positions=[.025,.12,.23,.34,.45,.57,.69,.79,.87,.935,.98,1.025];
 const make=(tag,attrs,parent)=>{
  const node=document.createElementNS(ns,tag);
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
  parent?.append(node);return node;
 };
 function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
 const layer=document.createElement('div');
 layer.className='wf-edge-ink';layer.setAttribute('aria-hidden','true');
 layer.setAttribute('inert','');root.append(layer);
 const rails=[0,1].map(()=>make('svg',{focusable:'false','aria-hidden':'true'},layer));
 let hits=[],width=0,height=0,end=0,rootTop=0,queued=0,dirty=true;

 // Smooth, asymmetrical outlines: rounded lobes, thrown specks, and a wet core.
 function blot(rng,radius){
  const points=Array.from({length:19},(_,i)=>{
   const angle=i*Math.PI*2/19;
   const reach=radius*(.58+rng()*.52+(i%4===0?.24:0));
   return [Math.cos(angle)*reach,Math.sin(angle)*reach*.78];
  });
  const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  const first=mid(points.at(-1),points[0]);
  let d=`M${first.join(' ')}`;
  points.forEach((p,i)=>{d+=`Q${p.join(' ')} ${mid(p,points[(i+1)%points.length]).join(' ')}`;});
  return d+'Z';
 }
 function drip(x,start,breadth,length){
  const r=breadth*.75,tip=start+length;
  return `M${x-breadth/2} ${start} C${x-breadth*.35} ${start+length*.35} ${x-r*.45} ${tip-r*3} ${x-r} ${tip-r} C${x-r*1.5} ${tip+r} ${x+r*1.5} ${tip+r} ${x+r} ${tip-r} C${x+r*.45} ${tip-r*3} ${x+breadth*.35} ${start+length*.35} ${x+breadth/2} ${start}Z`;
 }
 function layout(){
  rootTop=root.getBoundingClientRect().top+scrollY;
  const bounds=print.getBoundingClientRect();
  end=bounds.top+scrollY-rootTop;
  height=Math.max(1,bounds.bottom+scrollY-rootTop);
  const gutter=parseFloat(getComputedStyle(shell).paddingLeft)||innerWidth*.055;
  width=Math.max(6,Math.min(74,innerWidth*.042,gutter-(innerWidth<760?8:15)));
  layer.style.setProperty('--edge-height',height+'px');
  layer.style.setProperty('--edge-width',width+'px');
  hits=[];
  rails.forEach((rail,side)=>{
   rail.replaceChildren();rail.setAttribute('viewBox',`0 0 ${width} ${height}`);
   positions.forEach((fraction,index)=>{
    const rng=random(4213+side*1031+index*391);
    const color=colors[(index+side*2)%4];
    const radius=width*(.52+rng()*.12);
    const x=width*(-.10+rng()*.17);
    const y=Math.max(145,end*fraction+(side?width*2.1:0));
    if(y>=height-12)return;
    const group=make('g',{fill:color},rail);
    const drips=Array.from({length:index%3===0?3:2},(_,i)=>{
     const dx=width*(.13+i*.18+rng()*.1);
     const start=radius*(.06+rng()*.38);
     const breadth=Math.max(1.3,width*(.035+rng()*.035));
     const max=Math.min(height-y-start-8,(innerWidth<760?95:235)*(0.6+rng()*.95)*(index>7?1.25:1));
     return {node:make('path',{},group),dx,start,breadth,max:Math.max(4,max)};
    });
    make('path',{d:blot(rng,radius)},group);
    for(let i=0;i<23;i++){
     const angle=rng()*Math.PI*2,reach=radius*(.85+rng()*1.15);
     const r=Math.max(.6,radius*(.012+rng()**3*.09));
     make('ellipse',{cx:Math.cos(angle)*reach,cy:Math.sin(angle)*reach*.8,
      rx:r*(1+rng()*1.3),ry:r,transform:`rotate(${angle*180/Math.PI} ${Math.cos(angle)*reach} ${Math.sin(angle)*reach*.8})`},group);
    }
    hits.push({group,x,y,drips,last:''});
   });
  });
  dirty=false;
 }
 function render(){
  queued=0;if(dirty)layout();
  const still=reduce.matches;
  const bottom=scrollY-rootTop+innerHeight;
  layer.dataset.mode=still?'static':'scroll';
  for(const hit of hits){
   const arrive=still?1:ease((bottom-hit.y-innerHeight*.14)/Math.min(260,innerHeight*.44));
   const flow=still?.15:ease((bottom-hit.y-innerHeight*.23)/(innerHeight*1.15));
   const state=arrive.toFixed(3)+','+flow.toFixed(3);
   if(hit.last===state)continue;hit.last=state;
   hit.group.setAttribute('opacity',arrive.toFixed(3));
   // Slide in from the cut edge, without a pop or overshoot.
   hit.group.setAttribute('transform',`translate(${(hit.x-width*.7*(1-arrive)).toFixed(2)} ${hit.y.toFixed(2)})`);
   hit.drips.forEach(({node,dx,start,breadth,max})=>{
    node.setAttribute('d',drip(dx,start,breadth,Math.max(1,max*flow)));
   });
  }
 }
 function queue(){if(!queued&&!document.hidden)queued=requestAnimationFrame(render);}
 function resize(){dirty=true;queue();}
 function motion(){
  removeEventListener('scroll',queue);
  if(!reduce.matches)addEventListener('scroll',queue,{passive:true});
  hits.forEach(hit=>hit.last='');queue();
 }
 addEventListener('resize',resize,{passive:true});
 addEventListener('pageshow',resize);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize();});
 reduce.addEventListener('change',motion);
 if('ResizeObserver'in window)new ResizeObserver(resize).observe(root);
 document.fonts?.ready.then(resize);
 motion();
})();
