(() => {
'use strict';
const parent=document.querySelector('#formation'),optics=parent.querySelector('#optics'),radar=parent.querySelector('#radar');
const intro=parent.querySelector('#orbit-intro'),canvas=intro.getContext('2d'),prefs=matchMedia('(prefers-reduced-motion: reduce)');
const buttons=[...parent.querySelectorAll('button[data-band]')],info=parent.querySelector('#band-text');
const {fit,ease,mix,glow,dot}=SensorDrawing;
const title=parent.querySelector('#formation-title span');
const titles={
 opt:title.textContent,
 nir:'Single-band integration of near-infrared radiance',
 sar:'Coherent imaging of microwave backscatter'
};
const notes={
 opt:['Optical','Three visible channels measure reflected sunlight from the same patch. A shared shading field scales the red, green and blue responses.'],
 nir:['Near-infrared','One detector integrates reflected sunlight over a finite near-infrared passband. Each pixel records a single intensity. Violet represents near-infrared light in the diagram.'],
 sar:['Synthetic aperture radar','The radar emits microwave pulses and records the amplitude and phase of each echo. Measurements from successive positions form a synthetic aperture.']
};
const request=new URLSearchParams(location.search).get('band');
const initial=Object.hasOwn(notes,request)?request:location.hash==='#radar'?'sar':'opt';
const visual=parent.querySelector('.imaging-visual'),lightbox=document.querySelector('#lightbox');
const opening=2.07;
let selected,model,inside=false,handle,previous,clock=0,planet,flight=true;
const craft=new Image(),dish=new Image();
function show(band){
 selected=band;
 title.textContent=titles[band];
 for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.band===band));
 optics.hidden=band==='sar';radar.hidden=!optics.hidden;
 for(const box of optics.querySelectorAll('.solar-view'))box.hidden=box.id!=='band-'+band;
 const [name,copy]=notes[band];
 info.querySelector('strong').textContent=name+'.';
 info.lastChild.textContent=' '+copy;
 model=band==='sar'?SensorModels.radar:SensorModels.optics;
}
// One common timeline drives the approach and the selected sensor.
// The next flight fades in over the last half second of each observation.
function restart(fromSpace){
 clock=fromSpace&&flight&&!prefs.matches?-opening:0;
 intro.hidden=clock>=0;
 intro.style.opacity='1';
 model.reset();
 width=0;
 if(clock<0&&planet&&intro.clientWidth)shot(0,1);
 sync();
}
for(const button of buttons)button.addEventListener('click',()=>{
 show(button.dataset.band);restart(true);
});
let randSeed=70325;
const rand=()=>((randSeed=randSeed*16807%2147483647)/2147483647);
const stars=Array.from({length:980},()=>[rand()-.5,rand()-.5,.1+rand()*.9,rand()]);
let width,height,destination;
// Distinct approaches, registered to the instrument in each scene.
const approaches={
 opt:{start:[.14,.51],via:[.24,.09],bank:-.12,glint:'#ffd99d',sky:'#284e9c'},
 nir:{start:[.89,.16],via:[.82,.38],bank:-1.02,glint:'#deabff',sky:'#533399'},
 sar:{start:[.78,.61],via:[.47,.075],bank:.42,glint:'#78efff',sky:'#0e5988'}
};
function shot(u,opacity){
  const c=canvas;
  if(intro.hidden){intro.hidden=false;width=0}
  if(width!==intro.clientWidth||height!==intro.clientHeight){
   width=intro.clientWidth;height=intro.clientHeight;fit(c,width,height);
   const radarView=selected==='sar';
   const view=parent.querySelector(radarView?'#radar-pass':'#band-'+selected+' .rays').getBoundingClientRect();
   const rect=intro.getBoundingClientRect();
   destination=[view.left-rect.left+view.width*(radarView?135/760:425/580),
    view.top-rect.top+view.height*(radarView?146/396:55/302),view.width*(radarView?188/760:158/580)];
  }
  const w=width,h=height,small=w<700;
  const path=approaches[selected],isRadar=selected==='sar';
  const zoom=ease(0,.96,u),approach=ease(.01,.86,u);
  const arc=mix(Math.min(w,h)*.228,(small?1.02:1.58)*h,zoom*zoom);
  const gx=w*mix(.554,.43,zoom);
  const gy=mix(.52*h,arc+h*(small?.25:.31),ease(0,.64,u));
  c.fillStyle='#030917';c.fillRect(0,0,w,h);
  glow(c,[w*.62,h*.31],w*.58,path.sky,.32,.56);
  for(const [x,y,z,a] of stars){
   const sx=w*(.5+x*(1+z*approach*.75)),sy=h*(.5+y*(1+z*approach*.75));
   if(sx<0||sy<0||sx>w||sy>h)continue;
   dot(c,[sx,sy],z*z*1.23+.13,'#c8e7ff',a*.88);
   if(a>.928&&z>.6)glow(c,[sx,sy],5.5*z,'#5eabff',a*.6);
  }
  const radius=arc/.9;
  c.drawImage(planet,gx-radius,gy-radius,radius*2,radius*2);
  const sunrise=[gx-arc*.42,gy-arc*.91];
  glow(c,sunrise,arc*.31,'#4299ff',.61);
  glow(c,sunrise,arc*.135,'#ffe6bd',.95);
  glow(c,sunrise,w*.23,'#a2dfff',.38,.019);
  // Perspective foreshortening along the approach, with a slight camera bank.
  const depth=1/(1-.78*approach);
  const [dx,dy,targetSize]=destination;
  const point=(k,span,end)=>span*((1-approach)**2*path.start[k]+2*approach*(1-approach)*path.via[k])+end*approach**2;
  const sx=point(0,w,dx),sy=point(1,h,dy);
  const size=targetSize*.22*depth;
  glow(c,[sx,sy],size*.77,path.sky,.30);
  c.save();c.translate(sx,sy);c.rotate(mix(path.bank,isRadar?0:-.47124,approach));
  c.drawImage(isRadar?dish:craft,-size*.5,-size*.25,size,size*.5);
  glow(c,[-size*.046,size*.156],size*.10,path.glint,.94);
  if(selected==='opt'){
   const glint=1-Math.min(1,Math.abs(approach-.79)*5);
   glow(c,[-size*.36,0],size*.17,path.glint,glint);
   glow(c,[-size*.36,0],size*.37,path.glint,glint*.6,.05);
  }
  c.restore();
  intro.style.opacity=opacity;
}
function tick(now){
 if(previous===undefined)previous=now;
 const dt=Math.min(96,now-previous)/1000;
 if(dt>=.014){
  previous=now;
  const duration=model.duration;
  const before=clock;
  clock+=dt;
  if(clock>=duration){
   clock-=duration+(flight?opening:0);
   model.paint(0);
  }
  if(clock<0){
   const u=1+clock/opening;
   shot(u,1-ease(.765,1,u));
  }else{
   if(before<0)intro.hidden=true;
   model.paint(clock);
   if(flight&&planet&&clock>=duration-.50)shot(0,ease(duration-.50,duration-.05,clock));
  }
 }
 handle=requestAnimationFrame(tick);
}
function sync(){
 cancelAnimationFrame(handle);previous=undefined;
 if(!inside||document.hidden||lightbox.open||prefs.matches||!model.ready)return;
 if(flight&&!planet)return;
 handle=requestAnimationFrame(tick);
}
parent.addEventListener('sensorready',e=>{
 if(!e.target.hidden&&!model.ready)intro.hidden=true;
 sync();
});
show(initial);
if(location.hash==='#radar'||location.hash==='#optics')parent.scrollIntoView({behavior:'instant'});
new IntersectionObserver(([entry])=>{
 inside=entry.isIntersecting&&entry.intersectionRatio>=.16;sync();
},{threshold:.16}).observe(visual);
new MutationObserver(sync).observe(lightbox,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',sync);
prefs.addEventListener('change',()=>restart(true));
restart(true);
async function prepare(){
 try{
  craft.src='assets/optics/satellite.png';dish.src='assets/radar/satellite.png';
  [planet]=await Promise.all([window.createEarth(),craft.decode(),dish.decode()]);
  if(clock<0&&intro.clientWidth)shot(0,1);
  sync();
 }catch{flight=false;restart(false)}
}
prepare();
})();
