(() => {
 'use strict';
 const nav=document.querySelector('.orbit-nav');
 const track=nav.querySelector('.orbit-track');
 const flight=track.querySelector('.orbit-flight');
 const progress=track.querySelector('.orbit-progress');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const links=Array.from(track.querySelectorAll('a'));
 const sections=links.map(link=>document.querySelector(link.hash));
 const hashes=links.map(link=>link.hash);
 // The inference diagram introduces factor generation without a separate stop.
 const pipeline=document.querySelector('#pipeline');
 const generation=hashes.indexOf('#results');
 let active=-1,frame,landingTimer;

 // One unit is the distance between two stops. Percentage transforms stay
 // aligned with the curved rail even when the viewport changes mid-flight.
 const position=step=>`translate3d(${step*100}%,${(step-2)**2*100/22}%,0)`;
 const reveal=step=>`inset(0 ${90-step*20}% 0 0)`;
 function flyTo(index){
  // Read the actual position before cancelling an interrupted transition.
  const box=flight.getBoundingClientRect();
  const from=box.width?(box.left-track.getBoundingClientRect().left)/box.width:index;
  const distance=Math.abs(index-from);
  const animate=active>=0&&!reduced.matches&&flight.animate&&distance>.01;
  const duration=animate?Math.round(470+120*distance):0;
  for(const element of [flight,progress]){
   for(const animation of element.getAnimations())animation.cancel();
  }
  flight.style.transform=position(index);
  progress.style.clipPath=reveal(index);
  track.style.setProperty('--arrival',Math.max(0,duration-310)+'ms');
  if(!animate)return;
  // Sample the rail's quadratic curve and let the browser animate transforms.
  const frames=Array.from({length:17},(_,i)=>({transform:position(from+(index-from)*i/16)}));
  const timing={duration,easing:'cubic-bezier(.36,0,.24,1)'};
  flight.animate(frames,timing);
  progress.animate({clipPath:[reveal(from),reveal(index)]},timing);
 }
 function select(index){
  if(index===active)return;
  flyTo(index);
  active=index;
  links.forEach((link,i)=>{
   if(i===index)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  });
 }
 function update(){
  frame=0;
  const bar=nav.getBoundingClientRect();
  nav.classList.toggle('pinned',bar.top<=0);
  if(landingTimer)return;
  const marker=bar.height+Math.min(210,(innerHeight-bar.height)*.32);
  let index=0;
  for(let i=1;i<sections.length;i++){
   const section=i===generation?pipeline:sections[i];
   if(section.getBoundingClientRect().top>marker)break;
   index=i;
  }
  // A short last section can reach the end of the document before the marker.
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)index=links.length-1;
  select(index);
 }
 function schedule(){
  if(!frame)frame=requestAnimationFrame(update);
 }
 function landed(){
  clearTimeout(landingTimer);
  landingTimer=0;
  schedule();
 }
 function waitForLanding(){
  clearTimeout(landingTimer);
  landingTimer=setTimeout(landed,180);
 }
 // Native anchors retain keyboard navigation, deep links and browser history.
 // Fly straight to the requested stop while smooth scrolling passes other ones.
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('a[href^="#"]');
  const index=link?hashes.indexOf(link.hash):-1;
  if(index<0)return;
  select(index);
  waitForLanding();
 });
 window.addEventListener('scroll',()=>{
  if(landingTimer)waitForLanding();
  schedule();
 },{passive:true});
 document.addEventListener('scrollend',landed);
 window.addEventListener('resize',schedule);
 window.addEventListener('pageshow',schedule);
 const observer=new ResizeObserver(schedule);
 for(const element of [nav,document.querySelector('header'),pipeline,...sections])observer.observe(element);
 update();
 requestAnimationFrame(()=>track.classList.add('ready'));
})();
