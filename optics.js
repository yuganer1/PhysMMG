// Figure 3(a,b). Shared passive illumination, different spectral integrals.
(() => {
'use strict';
const {tau,amber,ice,white,clamp,ramp,ease,mix,lerp,fit,stroke,polygon,dot,glow,text,ring,light}=SensorDrawing;
const section=document.querySelector('#optics'),panel=section.querySelector('.solar-window');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const sun=new Image(),sensor=new Image(),fields=new Image();
const views=Array.from(panel.querySelectorAll('.solar-view'),(root,i)=>{
 const context=name=>root.querySelector('.'+name).getContext('2d');
 return {root,nir:i===1,terrain:context('landscape'),rays:context('rays'),plot:context('spectra'),shade:context('shade')};
});
const names=['Illumination','Spectral response','Image formation'];
const cues=panel.querySelectorAll('.radar-copy p'),heading=panel.querySelector('.radar-label strong'),bar=panel.querySelector('.radar-time');
const visibleCues=Array.from(cues,p=>p.textContent);
const infraredCues=[
 'Direct and diffuse light illuminate the surface. The detector receives the reflected near-infrared radiance.',
 'One sensitivity curve weights the reflected light across the near-infrared passband, producing a single response.',
 'NIR spatial shading (NSS) scales the band-integrated reflectance (BIR) to give one intensity at each pixel.'
];
const rgb=['#ff7061','#67f590','#62b1ff'],violet='#c38bff', water='#8bc6ff',soil='#ffcf80',leaf='#96fb92';
const W=580,H=302,p=[319,222],source=[74,53],lens=[429,78],period=7.2;
let phase=-1,ready=false,time=0;
let seed=46321;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
const stars=Array.from({length:230},()=>[W*random(),146*random(),.18+.92*random()**3,.67*random()]);
function backdrop(v){
 const c=v.terrain;
 const sky=c.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,'#040c1c');sky.addColorStop(.25,'#0b2043');sky.addColorStop(.5,'#3485c3');sky.addColorStop(1,'#0d1e36');
 c.fillStyle=sky;c.fillRect(0,0,W,H);
 for(const [x,y,r,a] of stars)dot(c,[x,y],r,'#c6eaff',a);
 glow(c,source,142,'#ffa139',.32);
 glow(c,[143,131],264,'#ffce87',.36,.21);
 glow(c,[465,126],265,'#68bdff',.47,.25);
 c.save();c.shadowColor='#92ccff';c.shadowBlur=13;
 // Use the same terrain and patch for both spectral ranges.
 c.drawImage(fields,-94,98,686,245);
 c.restore();
 const tint=c.createLinearGradient(0,112,0,H);
 tint.addColorStop(0,'#2356ad00');tint.addColorStop(.15,'#20427c45');tint.addColorStop(.55,'#0a1c3869');tint.addColorStop(1,'#040f24dd');
 c.fillStyle=tint;c.fillRect(0,112,W,H-112);
 glow(c,[87,134],245,'#fbd68b',.33,.22);
 const patch=[[245,218],[362,194],[424,238],[293,268]];
 polygon(c,patch,'#6ad8ef',.1);
 stroke(c,[...patch,patch[0]],'#e5fbff',1.28,.87);
 for(let i=1;i<5;i++){
  stroke(c,[lerp(patch[0],patch[1],i/5),lerp(patch[3],patch[2],i/5)],white,.65,.28);
  stroke(c,[lerp(patch[0],patch[3],i/5),lerp(patch[1],patch[2],i/5)],white,.65,.28);
 }
 // Material labels and the spectrum legend use the same colors.
 const size=Math.max(14,Math.min(21,727/c.canvas.clientWidth*10));
 const identify=(name,at,knee,x,y,col,align)=>{
  stroke(c,[at,knee,[x+(align==='right'?7:-7),y]],col,1.15,.97);
  dot(c,at,2.7,col);text(c,name,x,y,size,col,align,620);
 };
 identify('Water',[404,287],[435,276],458,276,water,'left');
 identify('Soil',[361,214],[408,192],437,192,soil,'left');
 identify('Vegetation',[283,230],[230,248],175,248,leaf,'right');
 text(c,'Solar illumination',15,size>17?153:132,size,'#ffdea6','left',580);
 text(c,v.nir?'NIR radiance':'RGB channels',563,117,size*.94,v.nir?'#e1caff':'#d1eaff','right',590);
 text(c,'p',p[0]+16,p[1]+17,size+2,white,'left',660);
 c.save();c.translate(...source);c.drawImage(sun,-45,-45,90,90);c.restore();
 // Original Figure 3 places the camera at -27 degrees.
 c.save();c.translate(425,55);c.rotate(-27*Math.PI/180);
 c.drawImage(sensor,-79,-39.5,158,79);c.restore();
}
function photons(c,a,b,color,fill,clock,width){
 if(fill<=0)return;
 const tip=lerp(a,b,fill);
 stroke(c,[a,tip],color,width+3,.16);
 light(c,a,tip,color,width,.87);
 for(let j=0;j<4;j++){
  const f=(clock+j*.25)%1;
  if(f>=fill)continue;
  const u=lerp(a,b,f);
  light(c,lerp(a,b,Math.max(0,f-.075)),u,color,width+.9,.95);
  glow(c,u,width*4.8,color,.58);dot(c,u,width*.86,white,.98);
 }
 if(fill<1)glow(c,tip,10,color,.67);
}
function solar(v,t){
 const c=v.rays;
 c.clearRect(0,0,W,H);
 const incoming=ease(0,.88,t),reflected=ease(.86,1.86,t);
 const end=1-ease(6.69,period,t);
 const shade=1-.45*ease(1.27,2.09,t)*(1-ease(2.5,3.15,t));
 glow(c,source,64+Math.sin(t*tau*2/period)*6,'#ffb533',.28);
 c.save();c.globalAlpha=end;
 c.save();c.globalAlpha*=shade;
 const gradient=c.createLinearGradient(...source,...p);
 gradient.addColorStop(0,'#ffe3a344');gradient.addColorStop(.56,'#ffbc5c15');gradient.addColorStop(1,'#ffc0554d');
 polygon(c,[[47,68],[95,64],lerp([95,64],[344,214],incoming),lerp([47,68],[286,231],incoming)],gradient,.7);
 for(let i=-1;i<2;i++){
  photons(c,[100+9*i,70-9*i],[p[0]+i*25,p[1]-i*6],i?'#ffb657':'#ffce6f',incoming,t*.79+.39*(i+1),1.65);
 }
 c.restore();
 // Diffuse illumination continues when direct sunlight is occluded.
 for(let j=0;j<8;j++){
  const u=(t*.77+j*.17)%1;
  const a=[185+25*j,116+9*Math.sin(j)];
  const b=[p[0]-17+j*4,p[1]+5];
  const k=Math.sin(u*Math.PI);
  stroke(c,[lerp(a,b,Math.max(u-.12,0)),lerp(a,b,u)],'#a6eaff',.95,.6*k);
  dot(c,lerp(a,b,u),1.1,white,.9*k);
 }
 const intensity=incoming*(.33+.67*shade);
 glow(c,p,42,'#ffe693',intensity*.84,.42);ring(c,p,18,'#fff4bd',intensity,.46,2);dot(c,p,3.3,white,intensity);
 if(reflected>0){
  const lightColor=v.nir?violet:'#bcf1ff';
  const points=v.nir?[[0,violet]]:[[-1,rgb[1]],[0,rgb[0]],[1,rgb[2]]];
  const plume=c.createLinearGradient(...p,...lens);
  plume.addColorStop(0,lightColor+'48');plume.addColorStop(.55,lightColor+'11');plume.addColorStop(1,lightColor+'64');
  polygon(c,[[p[0]-18,p[1]+2],lerp(p,[lens[0]-12,lens[1]],reflected),lerp(p,[lens[0]+12,lens[1]],reflected),[p[0]+18,p[1]-2]],plume,.77);
  for(const [i,color] of points){
   photons(c,[p[0]+i*11,p[1]-i*1.5],[lens[0]+i*8,lens[1]+Math.abs(i)*1.6],color,reflected,Math.max(0,t-.85)*.95+.35*(i+1),v.nir?3.4:2.1);
  }
  glow(c,lens,20,lightColor,.85*ease(1.45,1.9,t));
  if(!v.nir){
   for(let i=0;i<3;i++)dot(c,[493+14*i,136],3.7,rgb[i],reflected);
  }else stroke(c,[[491,136],[521,136]],violet,4.5,reflected);
 }
 c.restore();
}
// Schematic spectra, dimensionless and sampled on the same wavelength axis.
// The visible and NIR windows are distinct. Only the sensitivity plot has
// one curve per channel. All three OPT channels share the irradiance term.
const bell=(x,mu,sigma)=>Math.exp(-.5*((x-mu)/sigma)**2);
function spectra(v,t){
 const c=v.plot,nir=v.nir;
 const band=nir?[.52,.91]:[.035,.535], tone=nir?violet:ice;
 const line=ramp(1.87,4.16,t),energy=ease(1.05,1.9,t)*(1-ease(6.68,period,t));
 const cursor=mix(...band,line);
 const graphs=[
  [[leaf,x=>.108+.089*bell(x,.32,.08)+.70*ease(.52,.73,x)],[soil,x=>.32+.15*x+.09*x*x+.018*Math.sin(14*x)],[water,x=>.28*Math.exp(-3.65*x)]],
  [[soil,x=>.1+.75*bell(x,nir?.75:.29,nir?.25:.15)]],
  nir?[[violet,x=>.94*Math.exp(-.5*((x-.735)/.09)**4)]]:rgb.map((color,k)=>[color,x=>.92*bell(x,[.425,.295,.163][k],.08)])
 ];
 c.clearRect(0,0,570,69);
 graphs.forEach((curves,i)=>{
  c.save();c.translate(19+i*190,6);
  const xL=band[0]*145,xR=band[1]*145;
  c.fillStyle=tone+'16';c.fillRect(xL,2,xR-xL,52);
  if(line>0){c.fillStyle=tone+'14';c.fillRect(xL,2,145*cursor-xL,52*energy)}
  stroke(c,[[0,1],[0,54],[149,54]],'#95b6dc',1,.78);
  stroke(c,[[0,28],[145,28]],'#94c6ff',.7,.27,[2,5]);
  for(const [color,fn] of curves){
   const curve=Array.from({length:106},(_,k)=>[145*k/105,53-49*fn(k/105)]);
   stroke(c,curve,color,1.97,.61+.39*energy);
   if(i===2)polygon(c,[[0,54],...curve,[145,54]],color,.09+.06*energy);
   if(line>0&&line<1){
    const loc=[cursor*145,53-49*fn(cursor)];
    glow(c,loc,9,color,.58);dot(c,loc,2.4,white,.99);
   }
  }
  if(line>0&&line<1)stroke(c,[[145*cursor,1],[145*cursor,54]],white,1,.82);
  const size=Math.max(12.5,Math.min(19,6600/c.canvas.clientWidth));
  text(c,'λ',158,54,size,'#bbd7ec');
  c.restore();
 });
}
function shading(v,t){
 const c=v.shade;c.clearRect(0,0,145,78);
 const gain=(.37+.6*ease(.15,.97,t))*(1-.60*ease(6.7,period,t));
 const base=[[3,65],[29,40],[142,40],[119,65]];
 polygon(c,base,'#52779c');stroke(c,[...base,base[0]],'#90bbed',1,.8);
 // The occluder's cast shadow leaves a cool skylight component.
 const block=(x,y,w,h,d,roof=false)=>{
  const l=x+w;
  polygon(c,[[x,y],[x+2*d,y-2*d],[l+2*d+h*.56,y-2*d],[l+h*.56,y]],'#122845',.85);
  polygon(c,[[x,y],[l,y],[l,y-h],[x,y-h]],'#526791');
  polygon(c,[[l,y],[l+d,y-d],[l+d,y-h-d],[l,y-h]],'#253d67');
  polygon(c,[[x,y-h],[l,y-h],[l+d,y-h-d],[x+d,y-h-d]],'#fee0a3',gain);
  stroke(c,[[x,y],[x,y-h],[x+d,y-h-d],[l+d,y-h-d],[l+d,y-d],[l,y],[x,y]],'#bcd8ff',.82,.86);
  if(roof){
   polygon(c,[[x-2,y-h],[x+w/2,y-h-14],[l+2,y-h]],'#aabbd5');
   polygon(c,[[l+2,y-h],[l+d+2,y-h-d],[x+w/2+d,y-h-14-d],[x+w/2,y-h-14]],'#b48750');
  }
 };
 if(v.nir){block(14,60,22,25,8);block(48,49,20,33,8)}else block(15,60,38,21,8,true);
 block(93,60,23,20,9);
 for(const [i,dest] of [[0,[39,20]],[1,[74,49]],[2,[107,36]]]){
  const a=[dest[0]-dest[1]*.54,2];
  const f=(t*1.2+i*.3)%1;
  stroke(c,[a,dest],amber,1.3,gain);
  light(c,lerp(a,dest,.69*f),lerp(a,dest,.69*f+.31),amber,1.75,gain);
 }
 glow(c,[107,36],11,amber,gain);
 dot(c,[107,36],2.6,white);
 text(c,'p',122,25,14,white);
}
function draw(t){
 const next=t<1.82?0:t<4.2?1:2;
 if(next!==phase){
  phase=next;section.dataset.stage=['light','spectra','image'][phase];
  cues.forEach((node,i)=>node.hidden=i!==phase);heading.textContent=names[phase];
 }
 const rise=ease(3.91,5.25,t),exit=1-ease(6.68,period,t);
 bar.style.setProperty('--time',media.matches?1:t/period);
 panel.style.setProperty('--output',.045+.955*rise*exit);
 for(const v of views)if(!v.root.hidden){solar(v,t);spectra(v,t);shading(v,t)}
}
function layout(){
 if(!ready||section.hidden)return;
 for(const v of views){
  if(v.root.hidden)continue;
  fit(v.terrain,W,H);fit(v.rays,W,H);fit(v.plot,570,69);fit(v.shade,145,78);backdrop(v);
 }
 draw(media.matches?5.76:time);
}
SensorModels.optics={
 duration:period, get ready(){return ready},
 reset(){
  const copy=views[1].root.hidden?visibleCues:infraredCues;
  cues.forEach((p,i)=>p.textContent=copy[i]);
  time=0;layout()
 },
 paint(t){time=t;draw(t)}
};
const load=new IntersectionObserver(([e])=>{
 if(!e.isIntersecting)return;
 load.disconnect();
 sun.src='assets/optics/sun.png';sensor.src='assets/optics/satellite.png';fields.src='assets/optics/ground.png';
 const images=[...panel.querySelectorAll('img')];images.forEach(img=>img.loading='eager');
 Promise.all([sun,sensor,fields,...images].map(i=>i.decode()).concat(document.fonts.ready)).then(()=>{
  ready=true;layout();
 }).catch(()=>{
  panel.innerHTML='<p class="model-fallback">The animation could not load. Please refresh the page to try again.</p>';
 }).finally(()=>section.dispatchEvent(new Event('sensorready',{bubbles:true})));
},{rootMargin:'700px 0px'});
load.observe(panel);
new ResizeObserver(layout).observe(panel);
})();
