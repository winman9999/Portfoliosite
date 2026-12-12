(() => {
 const root = document.querySelector('[data-wf-editorial]');
 if (!root) return;
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const tabs = [...root.querySelectorAll('[data-case-switch] button')];
 const panels = tabs.map(t => document.getElementById(t.dataset.case));
 const group = root.querySelector('[data-case-switch]');
 if (!group || !tabs.length || panels.some(p=>!p)) return;
 group.setAttribute('role','tablist');
 group.setAttribute('aria-label','Explore portfolio case studies');
 tabs.forEach((tab,i)=>{
   tab.setAttribute('role','tab'); tab.setAttribute('aria-controls',panels[i].id);
   panels[i].setAttribute('role','tabpanel');panels[i].setAttribute('aria-labelledby',tab.id);
   panels[i].tabIndex=0;
 });
 function choose(i,focus=false,animate=true) {
   tabs.forEach((t,j)=>{
     t.tabIndex=i===j ? 0 : -1;
     t.setAttribute('aria-selected',String(i===j));
     panels[j].hidden=i!==j;
     panels[j].classList.remove('wf-case-enter');
   });
   if(focus)tabs[i].focus();
   if(animate&&!reduce.matches)requestAnimationFrame(()=>panels[i].classList.add('wf-case-enter'));
 }
 function route(){
   const i=panels.findIndex(p=>'#'+p.id===location.hash);
   if(i<0)return false;
   choose(i,false,false);
   requestAnimationFrame(()=>group.scrollIntoView({block:'start',behavior:'instant'}));
   return true;
 }
 if(!route())choose(0,false,false);
 addEventListener('hashchange',route);
 // Keep the last choice available to a copied URL or a trip back from a case study.
 // Replacing the fragment avoids an extra Back step per arrow-key press.
 function select(i,focus=false) {
   choose(i,focus);
   const hash='#'+panels[i].id;
   if(location.hash!==hash && location.protocol!=='file:') {
     try { history.replaceState(history.state,'',hash); } catch { /* Sandboxed preview. */ }
   }
 }
 tabs.forEach((t,i)=>{
   t.addEventListener('click',()=>select(i));
   t.addEventListener('keydown',e=>{
     const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
     if(next===undefined)return;
     e.preventDefault();select(next,true);
   });
 });
 const chapters=[...root.querySelectorAll('[data-chapter]')];
 const nav=[...root.querySelectorAll('.wf-navlinks a[href^="#"]')];
 root.classList.add('wf-responsive');
 let queued=false;
 const step=()=>{
   queued=false;
   const scrollable=document.documentElement.scrollHeight-innerHeight;
   root.style.setProperty('--wf-scroll',Math.max(0,Math.min(1,scrollable?scrollY/scrollable:0)).toFixed(4));
   let active;
   const boundary=Math.min(210,innerHeight*.34);
   for(const s of chapters)if(s.getBoundingClientRect().top<=boundary)active=s.id;
   nav.forEach(a=>{
     if(active&&a.hash==='#'+active)a.setAttribute('aria-current','location');
     else a.removeAttribute('aria-current');
   });
 };
 const queue=()=>{if(!queued){queued=true;requestAnimationFrame(step);}};
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});queue();
 if(!reduce.matches&&'IntersectionObserver'in window){
   const observer=new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{
     if(!isIntersecting)return;
     target.classList.add('wf-chapter-arrive');observer.unobserve(target);
   }),{threshold:.08});
   chapters.forEach(c=>observer.observe(c));
 }
 if(matchMedia('(hover: hover) and (pointer: fine)').matches&&!reduce.matches){
   root.querySelectorAll('[data-pointer-card]').forEach(card=>{
     card.addEventListener('pointermove',e=>{
       const r=card.getBoundingClientRect();
       card.style.setProperty('--spot-x',e.clientX-r.left+'px');
       card.style.setProperty('--spot-y',e.clientY-r.top+'px');
     },{passive:true});
   });
 }
})();
