// Imaging geometry and signal sequence for Fig. 3(c).
(() => {
'use strict';
const $=id=>document.getElementById(id);
const section=$('radar'), panel=section.querySelector('.radar-window');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const label=panel.querySelector('.radar-label strong'), descriptions=panel.querySelectorAll('.radar-copy p');
const bar=panel.querySelector('.radar-time');
const satellite=new Image(), ground=new Image(), observation=panel.querySelector('.radar-frame img');
const [earth,pass,echo,phasor,scan]=['earth','pass','echo','phasor','scan'].map(id=>$('radar-'+id).getContext('2d'));
const {tau,amber,ice,white,clamp,ramp,ease,mix,lerp,fit,stroke,polygon,dot,glow,text,ring,light}=SensorDrawing;
const scatter=$('backscatter').getContext('2d');
const W=760,H=396, duration=8.35, focusAt=3.68, imageAt=5.18;
let ready=false,elapsed=0,stage=-1,unit=1;
let seed=3562;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const stars=Array.from({length:720},()=>[rand()*W,rand()*320,.22+rand()**5*1.04,rand()*.68]);
const flecks=Array.from({length:70},()=>[rand(),rand(),rand()]);
const swath=[[418,485],[1603,278],[1706,320],[488,542]];
const cell=[[976,384],[1270,333],[1346,379],[1048,434]];
// Coordinates of the swath in the original perspective view (2022 by 778).
const geo=([x,y])=>[-126+x*.49,92+y*.49];
const q=geo([1160,383]), field=swath.map(geo), tile=cell.map(geo);
const orbit=x=>[x,115-(x-330)*.158];
const marks=[135,330,525].map(orbit);
const times=['t₁','t₂','t₃'];
function backgrounds(){
 const c=earth;
 const sky=c.createLinearGradient(0,0,0,410);
 sky.addColorStop(0,'#040b1b');sky.addColorStop(.41,'#091a36');sky.addColorStop(.73,'#204b7e');sky.addColorStop(1,'#0a1f39');
 c.fillStyle=sky;c.fillRect(0,0,W,H);
 for(const [x,y,r,a] of stars){
  dot(c,[x,y],r,'#b5daff',a);
  if(r>1.07)glow(c,[x,y],r*5,'#6ab3ff',a*.42);
 }
 glow(c,[150,185],420,'#4eaafb',.36,.31);
 glow(c,[646,141],330,'#408bef',.37,.35);
 c.save();
 c.shadowColor='#85d8ff';c.shadowBlur=19;
 c.drawImage(ground,-126,92,2022*.49,778*.49);
 c.restore();
 const shade=c.createLinearGradient(0,144,0,H);
 shade.addColorStop(0,'#26589900');shade.addColorStop(.18,'#19426e61');shade.addColorStop(.48,'#09214477');
 shade.addColorStop(.82,'#03142885');shade.addColorStop(1,'#041225f2');
 c.fillStyle=shade;c.fillRect(0,144,W,H-144);
 glow(c,[163,198],390,'#70bdff',.23,.12);
 // Project a sparse range grid onto the image strip.
 polygon(c,field,'#29dacf',.27);
 stroke(c,[...field,field[0]],'#81fff6',1.45,.92);
 for(let i=1;i<40;i++){
  stroke(c,[lerp(field[0],field[1],i/40),lerp(field[3],field[2],i/40)],'#d7fffe',.8,i%5===0?.45:.17);
 }
 for(let i=1;i<4;i++)stroke(c,[lerp(field[0],field[3],i/4),lerp(field[1],field[2],i/4)],'#b6fffe',.7,.32);
 // The track below the radar is offset from the obliquely imaged strip.
 stroke(c,[[0,299],[760,175]],'#d6e6fb',1.2,.59,[6,7]);
 stroke(c,[marks[0],[135,277]],'#c9dcff',1.2,.72,[4,6]);
 dot(c,[135,277],3,'#d7e7ff');
 text(c,'Nadir',119,258,15*unit,white,'right');
 stroke(c,[[654,242],[681,263],[728,263]],'#d0fff8',1.4,.95);
 dot(c,[654,242],3,'#b1fff3');
 text(c,'Image swath',728,267+13*unit,15*unit,'#ddfffb','right');
 stroke(c,[[465,292],[500,344],[526,344]],'#b6fcff',1.35,.96);
 dot(c,[465,292],3,'#b4fcff');
 text(c,'Ground cell q',unit>1.22?549:535,unit>1.22?372:344,16*unit,white,unit>1.22?'center':'left',630);
 stroke(c,[orbit(-10),orbit(770)],'#abcfff',1.45,.69,[5,7]);
 text(c,'Flight path',731,orbit(731)[1]-20*unit,15*unit,'#cce3ff','right');
}
function wave(a,b,t,color,returning){
 const c=pass;
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 for(let j=0;j<4;j++){
  const u=t-j*.078;
  if(u<0||u>1)continue;
  const p=lerp(a,b,u),r=(returning?8:10)+u*26, strength=(1-.15*j)*Math.min(1,u*20,(1-u)*12);
  c.save();c.globalAlpha*=strength;c.translate(...p);c.rotate(angle);
  c.shadowBlur=10;c.shadowColor=color;c.strokeStyle=color;c.lineWidth=2.35-j*.32;
  c.beginPath();c.moveTo(-r*.32,-r);c.quadraticCurveTo(r*.5,0,-r*.32,r);c.stroke();c.restore();
  if(!j){glow(c,p,20,color,.62);dot(c,p,2.5,white)}
 }
 if(t>=0&&t<1)light(c,lerp(a,b,clamp(t-.31)),lerp(a,b,t),color,2.5,.95);
}
function drawCraft(at,opacity){
 if(opacity<=0)return;
 const c=pass;c.save();c.globalAlpha=opacity;
 glow(c,at,112,'#3985ee',.25,.67);
 c.drawImage(satellite,at[0]-94,at[1]-47,188,94);
 c.restore();
}
function acquisition(t){
 const c=pass;c.clearRect(0,0,W,H);
 const group=ease(3.59,4.08,t), reset=ease(7.84,duration,t), span=1.34;
 const sat=orbit(135+195*(ease(.89,1.34,t)+ease(2.23,2.68,t)));
 const sweep=ease(.05,3.65,t);
 const a=lerp(field[0],field[1],sweep),b=lerp(field[3],field[2],sweep);
 polygon(c,[field[0],a,b,field[3]],'#34feff',.23*(1-reset));
 light(c,a,b,ice,3,.83*(1-group));
 polygon(c,tile,'#00ceba',.45);
 stroke(c,[...tile,tile[0]],'#c5ffff',2,.95);
 let hit=0;
 for(let i=0;i<3;i++){
  const [x,y]=marks[i],local=t-i*span;
  const down=[x-20,y+28],up=[x-4,y+32],out=[q[0]-5,q[1]],back=[q[0]+5,q[1]];
  const seen=ease(-.04,.15,local)*(1-reset);
  const emit=clamp(local/.44),receive=clamp((local-.44)/.44);
  const power=seen*(1-ease(.84,1.12,local));
  const flash=1-ease(0,.46,Math.abs(local-.44));
  hit+=flash;
  const graze=group*(1-reset);
  const intensity=power+graze*(i===1?.79:.25);
  const g=c.createLinearGradient(...down,...q);
  g.addColorStop(0,'#ffdbcacc');g.addColorStop(.7,'#ffae4808');g.addColorStop(1,'#ffb44988');
  polygon(c,[down,lerp(down,tile[0],emit),lerp(down,tile[2],emit)],g,intensity*.46);
  stroke(c,[down,lerp(down,tile[0],emit)],amber,1.1,intensity*.47);
  stroke(c,[down,lerp(down,tile[2],emit)],amber,1.1,intensity*.47);
  light(c,down,lerp(down,out,emit),amber,1.7,(.14*seen+.67*intensity));
  light(c,back,lerp(back,up,receive),ice,1.8,(.21*seen+.65*intensity));
  if(local>=0&&local<.55)wave(down,out,local/.44,amber,false);
  if(local>=.44&&local<1.01)wave(back,up,(local-.44)/.44,ice,true);
  if(local>=.44&&local<1.14)ring(c,q,12+83*ramp(.44,1.14,local),ice,1-ramp(.44,1.14,local),.29,3);
  // The simultaneous traces show the three recorded paths during focusing.
  if(graze>0){
   const f=(t*.93+i*.18)%1;
   light(c,lerp(back,up,f*.89),lerp(back,up,f*.89+.11),ice,3,graze*.84);
   glow(c,lerp(back,up,f),10,ice,graze*.46);
   const send=(f+.52)%1;
   light(c,lerp(down,out,send*.90),lerp(down,out,send*.90+.10),amber,2.6,graze*.9);
  }
  text(c,times[i],x,y-58,18*unit,seen>.35?white:'#a4c0de','center',640);
  ring(c,[x,y],5,'#b0dfff',.62,1);dot(c,[x,y],2.2,'#dcf7ff',.91);
 }
 for(const [a,b,z] of flecks){
  const p=lerp(lerp(tile[0],tile[1],a),lerp(tile[3],tile[2],a),b);
  const phase=(z+t*1.53)%1;
  dot(c,[p[0],p[1]-(hit*17+5)*phase],.75+z,'#a4fffb',(.27+hit*.69)*(1-phase));
 }
 glow(c,q,72,ice,.53+hit*.4,.45);
 glow(c,q,26+26*hit,white,.72,.45);
 ring(c,q,24+9*hit,ice,.62,.45,2);
 ring(c,q,13+4*hit,white,.99,.45,3);
 dot(c,q,3.5,white);
 // At the end of a pass, superimpose the sampled positions as in the figure.
 if(t<3.59)drawCraft(sat,1);
 else{
  drawCraft(marks[0],mix(.43*group,1,reset));
  drawCraft(marks[1],group*(1-reset));
  drawCraft(marks[2],(1-.57*group)*(1-reset));
 }
}
function traces(t){
 const c=echo;
 c.clearRect(0,0,180,118);
 for(let i=0;i<3;i++){
  const y=21+i*38, age=t-1.34*i-.79;
  const capture=ramp(0,.30,age)*(1-ease(7.9,duration,t));
  const color=[ice,'#ffbc76','#ad9fff'][i];
  text(c,times[i],15,y,15,capture>.05?color:'#849ab7');
  stroke(c,[[31,y],[166,y]],'#a6cdff',.9,.28);
  for(let j=0;j<2;j++){
   const curve=[];
   for(let k=0;k<=136;k++){
    const u=k/136,amp=(14-i)*Math.pow(Math.sin(Math.PI*u),2);
    const a=(u*5.6+u*u*1.2)*tau+1.22*i+j*Math.PI/2;
    curve.push([30+k,y-amp*Math.sin(a)]);
   }
   stroke(c,curve,color,1.3,.15);
   if(capture>0){
    const shown=curve.slice(0,Math.ceil(capture*136)+1);
    stroke(c,shown,color,j?1.25:2,j?.47:.95);
    if(capture<1&&j===0)glow(c,shown.at(-1),8,color,.73);
   }
  }
 }
}
function vector(c,a,b,color,width,opacity){
 stroke(c,[a,b],color,width,opacity);
 if(Math.hypot(a[0]-b[0],a[1]-b[1])<6)return;
 const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
 const wing=d=>[b[0]-8*Math.cos(theta+d),b[1]-8*Math.sin(theta+d)];
 polygon(c,[b,wing(.42),wing(-.42)],color,opacity);
}
function coherent(t){
 const c=phasor;
 c.clearRect(0,0,180,118);
 const start=[28,99];
 for(let x=28;x<155;x+=21)for(let y=15;y<=99;y+=21)dot(c,[x,y],.95,'#95cffd',.3);
 stroke(c,[[28,14],start,[160,99]],'#6e8baf',1.3,.8);
 text(c,'Im',20,13,12,'#9ab2cf','right');text(c,'Re',164,108,12,'#9ab2cf');
 // These vectors represent several scatterers within a focused pixel,
 // distinct from the three along-track acquisition times.
 const pts=[start,[66,92],[66,50],[94,75],[108,30],[139,22]];
 const exit=1-ease(7.88,duration,t);
 const count=5*ramp(focusAt,4.69,t);
 for(let j=1;j<pts.length;j++){
  vector(c,pts[j-1],pts[j],amber,1.35,.21);
  if(count>j-1)vector(c,pts[j-1],lerp(pts[j-1],pts[j],clamp(count-j+1)),amber,2,exit);
 }
 const sum=ramp(4.69,5.12,t)*exit;
 stroke(c,[start,pts.at(-1)],ice,1,.32,[4,5]);
 if(sum>0){
  const end=lerp(start,pts.at(-1),sum);vector(c,start,end,ice,2.6,.99);
  glow(c,end,11,ice,.68);
 }
 text(c,'z',150,17,16,sum>.9?ice:'#8298b1');
}
// Reveal the paper's original observation through a transparent scan mask.
// No imagery is synthesized from the illustrative echo traces.
function observationSweep(t){
 const c=scan, edge=256*ramp(imageAt,6.58,t),reset=ease(7.88,duration,t);
 c.clearRect(0,0,256,256);
 if(edge===256&&!reset)return;
 const start=reset?0:edge;
 c.save();c.beginPath();c.rect(start,0,256-start,256);c.clip();
 c.globalAlpha=(1-.28*ease(focusAt,imageAt,t))*(1-reset)+reset;
 c.fillStyle='#071428';c.fillRect(0,0,256,256);
 for(let i=0;i<=256;i+=32){
  stroke(c,[[0,i],[256,i]],'#639ddc',.8,.21);
  stroke(c,[[i,0],[i,256]],'#639ddc',.8,.21);
 }
 // A moving strip of illustrative echo samples builds up before focusing.
 if(t<imageAt){
  const sweep=ramp(.65,focusAt,t),fade=1-ease(focusAt,imageAt,t);
  const startX=256*sweep;
  c.save();c.globalAlpha*=fade;
  for(let i=0;i<3;i++){
   const y=48+80*i;
   stroke(c,[[0,y],[256,y]],'#82c8f5',.9,.19,[4,4]);
   for(let k=0;k<startX;k+=2.2){
    const wave=Math.sin(k/21+i)*10+Math.cos(k/13)*4;
    const brightness=.54+.24*Math.sin(k/16);
    for(let j=-5;j<=5;j++){
     const z=(Math.cos(141*k+47*j-14*i)*.5+.5);
     dot(c,[k,y+wave+4.2*j+z*5],.9+z*.55,[ice,'#ffc786','#b19aff'][i],z*brightness*(1-.15*Math.abs(j)));
    }
   }
  }
  if(sweep<1&&sweep>0){
   const trail=c.createLinearGradient(startX-53,0,startX,0);
   trail.addColorStop(0,'#55caff00');trail.addColorStop(1,'#55caff2e');c.fillStyle=trail;c.fillRect(startX-53,0,53,256);
   light(c,[startX,0],[startX,256],ice,1.3,.72);
  }
  c.restore();
 }
 c.restore();
 if(edge>0&&edge<256){
  const g=c.createLinearGradient(edge-20,0,edge+9,0);g.addColorStop(0,'#44ebff00');g.addColorStop(.7,'#44ebff69');g.addColorStop(1,'#44ebff00');
  c.fillStyle=g;c.fillRect(edge-20,0,29,256);
  light(c,[edge,0],[edge,256],ice,1.7,.9);
 }
}
// Fixed mean-power peaks appear as the sampled strip crosses the surface.
function powerField(t){
 const c=scatter;
 c.clearRect(0,0,145,78);
 const f=ease(.08,3.65,t)*(1-ease(7.84,duration,t));
 for(let row=0;row<5;row++){
  for(let col=0;col<9;col++){
   const x=10+col*12+(4-row)*7,y=47+row*6;
   const a=1.6+34*Math.exp(-.84*((col-3)**2+(row-1)**2))+23*Math.exp(-.57*((col-6)**2+(row-3)**2));
   const h=a*(.22+.78*ease(col/12,col/12+.30,f));
   polygon(c,[[x,y],[x+11,y],[x+11,y-h],[x,y-h]],'#356199');
   polygon(c,[[x+11,y],[x+17,y-5],[x+17,y-5-h],[x+11,y-h]],'#193359');
   polygon(c,[[x,y-h],[x+11,y-h],[x+17,y-5-h],[x+6,y-5-h]],h>13?'#ffd493':'#76daeb',.79);
  }
 }
}
function render(t){
 const next=t<focusAt?0:t<imageAt?1:2;
 if(stage!==next){
  stage=next;
  section.dataset.stage=['acquire','focus','image'][stage];
  label.textContent=['Echo acquisition','Coherent focusing','Image formation'][stage];
  descriptions.forEach((node,i)=>node.hidden=i!==stage);
 }
 bar.style.setProperty('--time',motion.matches?1:t/duration);
 acquisition(t);traces(t);coherent(t);observationSweep(t);powerField(t);
}
function resize(){
 if(!ready||section.hidden)return;
 unit=Math.min(1.77,Math.max(1,570/pass.canvas.clientWidth));
 fit(earth,W,H);fit(pass,W,H);
 fit(echo,180,118);fit(phasor,180,118);fit(scan,256,256);fit(scatter,145,78);
 backgrounds();
 render(motion.matches?7:elapsed);
}
SensorModels.radar={
 duration, get ready(){return ready},
 reset(){elapsed=0;resize()},
 paint(t){elapsed=t;render(t)}
};
const prefetch=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return;
 prefetch.disconnect();
 satellite.src='assets/radar/satellite.png';ground.src='assets/radar/ground.png';
 observation.loading='eager';
 Promise.all([satellite.decode(),ground.decode(),observation.decode(),document.fonts.ready]).then(()=>{
  ready=true;resize();
 }).catch(()=>{
  panel.innerHTML='<p class="model-fallback">The animation could not load. Please refresh the page to try again.</p>';
 }).finally(()=>section.dispatchEvent(new Event('sensorready',{bubbles:true})));
},{rootMargin:'800px 0px'});
prefetch.observe(panel);
new ResizeObserver(resize).observe(panel);
})();
