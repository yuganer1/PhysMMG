(() => {
 'use strict';
 const nav=document.querySelector('.orbit-nav');
 const track=nav.querySelector('.orbit-track');
 const links=Array.from(track.querySelectorAll('a'));
 const sections=links.map(link=>document.querySelector(link.hash));
 const hashes=links.map(link=>link.hash);
 // The inference diagram introduces factor generation without a separate stop.
 const pipeline=document.querySelector('#pipeline');
 const generation=hashes.indexOf('#results');
 let active=-1,frame,landingTimer;

 function select(index){
  if(index===active)return;
  active=index;
  links.forEach((link,i)=>{
   if(i===index)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
   link.classList.toggle('passed',i<index);
  });
  track.style.setProperty('--orbit-step',index);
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
