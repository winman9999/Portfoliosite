(() => {
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 document.querySelectorAll('[data-presslab]').forEach(lab=>{
   const bench=lab.querySelector('[data-paperbench]');
   const inputs=bench.querySelector('.wf-papersources');
   const fronts=[...bench.querySelectorAll('.wf-paperfronts img')];
   const carrier=bench.querySelector('.wf-papercarrier');
   const front=carrier.querySelector('[data-paperfront]');
   const back=carrier.querySelector('[data-paperback]');
   const controls=lab.querySelector('[data-press-controls]');
   const next=lab.querySelector('[data-press-next]');
   const reset=lab.querySelector('[data-press-reset]');
   const status=lab.querySelector('[data-press-status]');
   let step='source', version=0, anims=[], overlays=[];
   const clean=()=>{
     anims.forEach(a=>a.cancel());anims=[];
     overlays.forEach(n=>n.remove());overlays=[];
     carrier.classList.remove('wf-is-imposing');
   };
   function select(value) {
     step=value;bench.dataset.step=value;
     inputs.hidden=value!=='source';carrier.hidden=value==='source';
     front.hidden=value==='back';back.hidden=value!=='back';
     next.textContent={source:'Build the press sheet',front:'Flip to the common back',back:'Flip to the four fronts'}[value];
     reset.hidden=value==='source';
     status.textContent={source:'Source artwork: four fronts and one common back.',front:'Sheet front: four different cards on a single 12 × 18 sheet.',back:'Sheet back: the common artwork repeated behind all four cards.'}[value];
   }
   controls.hidden=false;
   next.addEventListener('click',()=>{
     const token=++version;
     const previous=step;
     const dim=bench.getBoundingClientRect();
     const positions=previous==='source'?fronts.map(n=>n.getBoundingClientRect()):[];
     clean();
     select(previous==='source'?'front':previous==='front'?'back':'front');
     if(reduce.matches||typeof carrier.animate!=='function')return;
     if(previous==='source'){
       const sheet=front.getBoundingClientRect();
       if(!sheet.width || positions.some(r=>!r.width))return;
       carrier.classList.add('wf-is-imposing');
       fronts.forEach((image,i)=>{
         const copy=image.cloneNode();
         copy.alt='';copy.removeAttribute('loading');copy.setAttribute('aria-hidden','true');
         copy.className='wf-flight-card';bench.append(copy);overlays.push(copy);
         const start=positions[i];
         const y=sheet.top-dim.top+sheet.height*(i<2?14/1020:425/1020);
         const x=sheet.left-dim.left+sheet.width*(i%2?311/680:14/680);
         const w=sheet.width*289/680,h=sheet.height*405/1020;
         Object.assign(copy.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
         anims.push(copy.animate([
           {transform:'translate('+(start.left-dim.left-x)+'px,'+(start.top-dim.top-y)+'px) scale('+start.width/w+','+start.height/h+')',opacity:.95},
           {transform:'none',opacity:1,offset:.86},
           {transform:'none',opacity:0}
         ],{duration:560+i*65,easing:'cubic-bezier(.22,.77,.30,1)',fill:'both'}));
       });
       const reveal=front.animate([{opacity:0},{opacity:0,offset:.64},{opacity:1}],{duration:760,fill:'both'});
       anims.push(reveal);
       reveal.finished.then(()=>{if(token===version)clean();}).catch(()=>{});
     } else {
       const outgoing=(previous==='front'?front:back).cloneNode();
       outgoing.hidden=false;outgoing.alt='';outgoing.setAttribute('aria-hidden','true');outgoing.classList.add('wf-flip-out');
       carrier.append(outgoing);overlays.push(outgoing);
       const incoming=step==='front'?front:back;
       anims.push(outgoing.animate([{transform:'perspective(740px) rotateY(0deg)'},{transform:'perspective(740px) rotateY(90deg)'}],{duration:190,easing:'ease-in',fill:'forwards'}));
       const flip=incoming.animate([{transform:'perspective(740px) rotateY(-90deg)',opacity:0},{transform:'perspective(740px) rotateY(-90deg)',opacity:0,offset:.45},{transform:'perspective(740px) rotateY(0deg)',opacity:1}],{duration:420,easing:'ease-out',fill:'both'});
       anims.push(flip);flip.finished.then(()=>{if(token===version)clean();}).catch(()=>{});
     }
   });
   reset.addEventListener('click',()=>{version++;clean();select('source');next.focus();});
   reduce.addEventListener('change',()=>{if(reduce.matches){version++;clean();}});
 });

 const previews=[], tapes=[];
 document.querySelectorAll('[data-game-preview]').forEach(button=>{
   const plate=button.closest('figure'), clip=plate.querySelector('video'), live=plate.querySelector('.wf-cliplive');
   if(!clip?.dataset.src)return;
   previews.push(clip);
   button.hidden=false;clip.muted=true;
   const update=()=>{
     const active=!clip.paused&&!clip.ended;
     button.textContent=active?'Pause preview':clip.hidden?'Preview gameplay':'Resume preview';
     button.setAttribute('aria-pressed',String(active));
     plate.classList.toggle('wf-preview-visible',!clip.hidden);
   };
   clip.addEventListener('play',update);clip.addEventListener('pause',update);
   button.addEventListener('click',async()=>{
     if(!clip.paused){clip.pause();return;}
     previews.forEach(other=>{if(other!==clip)other.pause();});
     live.textContent='';
     if(!clip.getAttribute('src'))clip.src=clip.dataset.src;
     clip.hidden=false;
     try {await clip.play();} catch(e){clip.hidden=true;live.textContent='Clip unavailable. The game link is still available.';}
     update();
   });
   if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
      if(entries.some(e=>!e.isIntersecting))clip.pause();
   },{threshold:.12}).observe(plate);
 });
 const gallery=document.querySelector('[data-still-dialog]');
 if(typeof gallery?.showModal==='function'){
   let opener;
   const shot=gallery.querySelector('img');
   gallery.addEventListener('close',()=>{shot.removeAttribute('src');opener?.focus();});
   document.querySelectorAll('[data-game-still]').forEach(button=>{
     const image=button.closest('figure').querySelector('img');
     button.hidden=false;
     button.addEventListener('click',()=>{
       opener=button;
       gallery.querySelector('h3').textContent=button.dataset.gameStill+' / Screenshot';
       shot.alt=image.alt;shot.src=image.currentSrc||image.src;
       gallery.showModal();
     });
   });
 }
 document.querySelectorAll('[data-tapedeck]').forEach(deck=>{
   const audio=deck.querySelector('audio'), button=deck.querySelector('button'), status=deck.querySelector('.wf-tape-status');
   tapes.push(audio);
   deck.hidden=false;
   const update=()=>{
     const active=!audio.paused&&!audio.ended;
     button.textContent=active?'Pause sample':audio.currentTime>0&&!audio.ended?'Resume sample':'Play sample';
     button.setAttribute('aria-label',button.textContent.replace(' sample',' Spoolhouse audio sample'));
     button.setAttribute('aria-pressed',String(active));
     deck.classList.toggle('wf-tape-playing',active);
   };
   ['play','pause','ended'].forEach(event=>audio.addEventListener(event,update));
   button.addEventListener('click',async()=>{
     if(!audio.paused){audio.pause();return;}
     tapes.forEach(other=>{if(other!==audio)other.pause();});
     status.textContent='';
     if(!audio.getAttribute('src'))audio.src=audio.dataset.src;
     try {await audio.play();} catch(e){status.textContent='Sample unavailable. Open the full player to listen.';}
     update();
   });
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)[...previews,...tapes].forEach(m=>m.pause());});
})();
