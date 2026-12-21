(() => {
'use strict';
const $=s=>document.querySelector(s), modes=[...document.querySelectorAll('[data-mode]')];
const can=$('#flow'), ctx=can.getContext('2d'), off=document.createElement('canvas'), bg=off.getContext('2d');
const chart=$('#diagram'), stack=$('#outputs');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const data={
 independent:{slug:'sd15',method:'SDv1.5',tit:'Single-modality methods',info:'independently map the noise distribution to the image distribution of each modality.'},
 anchor:{slug:'mmdiff',method:'MMDiff',tit:'Multimodal methods',info:'transfer structural cues from the OPT branch to guide the evolution from noise to the NIR and SAR image distributions.'},
 physics:{slug:'reconstruction',method:'PhysMMG',tit:'Our PhysMMG',info:'maps noise distributions to physical factor distributions and reconstructs each modality’s image from its generated factors according to the sensor-specific image formation equation.'}
};
const colors=['#ff8873','#38e4c4','#8e9bff'], bright=['#ffb39d','#8bffea','#c3ceff'];
const labels=['OPT','NIR','SAR'],factors=['RSS','RRA','NSS','BIR','Bpost','Ncom'];
const initialMode=new URLSearchParams(location.search).get('view');
let mode=Object.hasOwn(data,initialMode)?initialMode:'physics', t=reduce.matches?1:0, play=!reduce.matches, last=0, onScreen=true, handle=0;
let w,h,dpr,compact,narrow,bounds,lanes=[],exchanges=[],alignment=[],joins=[],cloud=[],trail=[],modelWidth;
const textColor='#b0d9ff', cueColor='#ffce83';
// The leading particle reaches the factor, merge point and image in that order.
const travel=.55, merge=.62, arrival=.675, revealEnd=.845;
// Normalized positions along the shared-to-diverging paths in Fig. 2(b).
const mixedAt=.185,anchorAt=.37,branchAt=.675;
const playbackRate=2, ratesByMode={anchor:4800,independent:5600,physics:6200};
let seed=42;
const TAU=Math.PI*2,rand=()=>((seed=seed*16807%2147483647)/2147483647),norm=()=>Math.sqrt(-2*Math.log(Math.max(.00001,rand())))*Math.cos(TAU*rand());
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=t=>{const z=clamp(t);return z*z*(3-2*z)};
const lerp=(a,b,u)=>a+(b-a)*u;
// Sample the same color ramp for the paths, moving particles and leading glow.
function mixColor(a,b,t){
 const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(k=>Math.round(lerp((A>>k)&255,(B>>k)&255,t)).toString(16).padStart(2,'0')).join('');
}
const red='#ff7864';
const ramps=colors.map((target,j)=>Array.from({length:257},(_,i)=>{
 const u=i/256;
 if(u<anchorAt)return mixColor('#ccdef5',red,smooth((u-.035)/(anchorAt-.08)));
 return mixColor(red,j===0?red:target,smooth((u-anchorAt)/(branchAt-anchorAt)));
}));
const tint=(l,u)=>l.kind==='fan'?ramps[l.j][Math.round(clamp(u)*256)]:colors[l.j];
function point(g,x,y,r,col,alpha=1,hollow=false){
 g.globalAlpha=clamp(alpha);g.beginPath();g.arc(x,y,r,0,TAU);
 if(hollow){g.strokeStyle=col;g.lineWidth=.9;g.stroke()}else{g.fillStyle=col;g.fill()}g.globalAlpha=1;
}
function glow(g,x,y,r,col,strength){
 const grad=g.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,col);grad.addColorStop(.35,col+'75');grad.addColorStop(1,col+'00');
 g.fillStyle=grad;g.globalAlpha=strength;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1;
}
function text(g,str,x,y,size,color='#e6effe',weight=560,align='center'){
 g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px Inter, sans-serif';g.fillStyle=color;g.fillText(str,x,y);
}
function line(g,x,y,a,b,color,opacity,width=1){
 g.globalAlpha=opacity;g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();g.globalAlpha=1;
}
function label(g,str,x,y,c){
 const fs=compact?12:narrow?13:15;
 if(str.length<4){text(g,str,x,y,fs,c,660);return}
 text(g,str[0],x-(compact?8:12),y,fs,c,650);
 text(g,str.slice(1),x+(compact?4:5),y+3,fs*.78,c,570);
}
function curve(l,u,depth=0,phase=0){
 const x=lerp(l.x0,l.x1,u),pi=Math.PI;
 let y=lerp(l.y0,l.y1,smooth((u-.035)/.83));
 if(l.kind==='fan'){
  // One trunk ends at the optical anchor. Branch centers coincide until that point.
  const p=clamp((u-anchorAt)/(1-anchorAt));
  const spread=lerp(1.5,u<anchorAt?l.startSpread:l.endSpread,
   u<anchorAt?(1-u/anchorAt):(.56*smooth(p/.38)+.44*smooth(p)));
  y=lerp(l.y0,l.y1,p*(2-p))+depth*spread*(1+.13*Math.sin(phase+u*12));
 }else if(l.kind==='cue'){
  y=lerp(l.y0,l.y1,u);
 }else if(l.kind==='flow'){
  const jitter=Math.sin((u*2.15+l.i*.24)*pi)*Math.sin(u*pi);
  const rad=(l.startSpread*(1-u)+l.endSpread*u)*(1-.47*Math.sin(u*pi)**2);
  y+=l.swing*jitter+depth*rad*(.89+.11*Math.sin(u*14+phase))+
       Math.sin(u*TAU+phase)*Math.sin(u*pi)*(l.wiggle||0);
 }else if(l.kind==='exchange'){
  y=lerp(l.y0,l.y1,smooth(u))+depth*(.5+Math.sin(pi*u))*l.startSpread;
 }else{
  y=lerp(l.y0,l.y1,smooth(u))+Math.sin(u*pi)*depth*3;
 }
 return [x,y];
}
function paintPath(g,l,color,alpha,width=1,depth=0,phase=0,start=0,end=1){
 g.beginPath();const steps=l.kind==='flow'?64:34;
 for(let j=0;j<=steps;j++){const [x,y]=curve(l,lerp(start,end,j/steps),depth,phase);g.lineTo(x,y)}
 g.lineCap='round';g.lineWidth=width;g.strokeStyle=color;g.globalAlpha=alpha;g.stroke();g.globalAlpha=1;
}
function bundle(g,l,col,quantity=32){
 const grad=g.createLinearGradient(l.x0,0,l.x1,0),fan=l.kind==='fan';
 const start=fan&&l.j!==0?anchorAt:0;
 if(fan){
  for(let i=0;i<=32;i++)grad.addColorStop(i/32,tint(l,i/32));
 }else{
  grad.addColorStop(0,l.kind==='flow'?'#a0b9dd':col);grad.addColorStop(.27,col);grad.addColorStop(1,col);
 }
 const core=fan?grad:col;
 paintPath(g,l,core,.037,compact?9:17,0,0,start);paintPath(g,l,core,.066,compact?4:8,0,0,start);
 for(let j=0;j<quantity;j++){
  const z=norm()*.85,ph=rand()*TAU;
  paintPath(g,l,grad,.045+rand()*.125,rand()*.65+.33,z,ph,start);
 }
 for(let j=0;j<quantity*3;j++){
  const u=lerp(start,1,rand()),[x,y]=curve(l,u,norm()*1.08,rand()*TAU);
  point(g,x,y,rand()*.94+.24,fan?tint(l,u):col,.17+rand()*.55);
 }
}
function makeCloud(g,x,y,sx,sy,n,col,hollow=false){
 glow(g,x,y,Math.max(sx,sy)*2.32,col,.13);
 for(let j=0;j<n;j++){
  const dx=norm(),dy=norm(),k=rand();
  if(dx*dx+dy*dy>8.6)continue;
  const rr=(compact?.48:.64)+k*k*(compact?1.05:1.47);
  point(g,x+dx*sx,y+dy*sy,rr,col,.22+rand()*.62,hollow&&k>.46);
 }
}
function drawAlignment(x,y,scale){
 const chipW=compact?36:79,chipH=compact?19:23;
 for(const l of lanes){
  const [xx,yy]=curve(l,.34);
  const ray={kind:'join',x0:x,y0:y,x1:xx,y1:yy};
  alignment.push(ray);
  paintPath(bg,ray,textColor,.08,compact?4:7);
  paintPath(bg,ray,textColor,.6,1);
  glow(bg,xx,yy,18*scale,textColor,.14);
  point(bg,xx,yy,compact?4:6,textColor,.8,true);
  point(bg,xx,yy,1.7,'#deefff');
 }
 bg.beginPath();bg.roundRect(x-chipW/2,y-chipH/2,chipW,chipH,chipH/2);
 bg.fillStyle='#142844';bg.fill();bg.strokeStyle='#85baf7bb';bg.lineWidth=1;bg.stroke();
 text(bg,compact?'Text':'Shared text',x,y,compact?10.5:11.8,'#d1e9ff',620);
}
function notation(g,base,sub,x,y,size,color){
 g.save();g.textBaseline='middle';g.textAlign='left';g.lineJoin='round';
 g.lineWidth=3;g.strokeStyle='#0b1529ed';g.fillStyle=color;
 g.font='650 '+size+'px Inter,sans-serif';
 const a=g.measureText(base).width;
 g.font='620 '+size*.68+'px Inter,sans-serif';
 const left=x-(a+g.measureText(sub).width)/2;
 g.strokeText(sub,left+a,y+size*.24);g.fillText(sub,left+a,y+size*.24);
 g.font='650 '+size+'px Inter,sans-serif';
 g.strokeText(base,left,y);g.fillText(base,left,y);g.restore();
}
function drawFan(s){
 const l=lanes[0],y=l.y0;
 makeCloud(bg,l.x0,y,compact?6:14*s,compact?9:15*s,compact?94:165,'#d1def2');
 notation(bg,'P','noise',l.x0,y+(compact?28:37*s),compact?12:16,'#c6d6ee');
 const [mx,my]=curve(l,mixedAt);
 makeCloud(bg,mx,my,compact?4.5:s*10,compact?6:s*8,compact?40:85,tint(l,mixedAt));
 for(const path of lanes){
  const [bx,by]=curve(path,branchAt);
  makeCloud(bg,bx,by,compact?4.5:s*12,compact?6:s*10,compact?46:95,colors[path.j]);
 }
 // Guidance is shown as dashed segments, with no arrowheads.
 bg.setLineDash(compact?[3,3]:[6,5]);
 for(const ray of exchanges)paintPath(bg,ray,cueColor,.95,compact?1.25:1.8,0,0,.045,.96);
 bg.setLineDash([]);
}
function drawOpticalAnchor(head){
 const [x,y]=curve(lanes[0],anchorAt),pulse=1-smooth(Math.abs(head-anchorAt)/.115);
 const r=(compact?6.5:clamp(w*.012,9,15))*(1+pulse*.17);
 glow(ctx,x,y,r*2.6,cueColor,.28+pulse*.38);
 ctx.save();ctx.beginPath();
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,rr=i%2?r*.27:r;
  ctx.lineTo(x+rr*Math.cos(a),y+rr*Math.sin(a));
 }
 ctx.closePath();ctx.lineJoin='round';
 ctx.strokeStyle='#482e0c';ctx.lineWidth=3.7;ctx.stroke();
 ctx.strokeStyle='#ffbb4f';ctx.lineWidth=1.65;ctx.stroke();
 ctx.fillStyle='#fff7cc';ctx.fill();ctx.restore();
 const fs=compact?11.5:narrow?14:17;
 notation(ctx,'A','OPT',x+r+fs*1.48,y,fs,cueColor);
}
function refresh(){
 seed=1163;w=chart.clientWidth;h=chart.clientHeight;if(w<2||h<2)return;
 dpr=Math.min(window.devicePixelRatio||1,2);
 for(const c of [can,off]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 bg.setTransform(dpr,0,0,dpr,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);compact=w<590;narrow=w<840;
 const ours=mode==='physics',anch=mode==='anchor';
 const min=Math.min;modelWidth=clamp(w/1100,.55,1.5);
 const rowH=(h-38)/3,top=32+rowH*.5;
 // Keep sensor identities stable while arranging the optical anchor as in Fig. 2(b).
 const rowSensors=anch?[1,0,2]:[0,1,2],center=[];
 rowSensors.forEach((sensor,row)=>{center[sensor]=top+row*rowH});
 const gap=min(rowH*.219,32),r=clamp(rowH*.75,compact?38:45,w*(compact?.135:.081));
 const x0=compact?w*.095:w*.083,fx=compact?w*.545:w*.625,labX=compact?w*.631:w*.692,xJoin=compact?w*.742:w*.792;
 const imgX=compact?w*.898:w*.888;
 const yLabel=compact?21:25;
 bounds={x0,fx,labX,xJoin,imgX,r,center,ours,anch,gap};
 const s=clamp(w/1060,.78,1.35);
 for(let x=26;x<w-20;x+=24){for(let y=44;y<h-8;y+=24)point(bg,x,y,.75,'#99bce8',.13)}
 for(let z=0;z<670;z++){
  const x=w*rand(),y=38+rand()*(h-45);point(bg,x,y,.18+rand()*.72,'#b7d2ff',.025+rand()*.18);
 }
 for(let i=0;i<3;i++){
  glow(bg,w*.35,center[i],rowH*1.14,colors[i],.039);
  glow(bg,w*.63,center[i],rowH*.85,colors[i],.058);
 }
 const titleSize=compact?clamp(w*.032,10,12):narrow?12:14,head=(a,x)=>text(bg,a,x,yLabel,titleSize,'#adbfdb',520);
 head(compact||w<900?'Noise':'Noise distribution',x0);
 if(ours){
  head(compact?'Align':w<1050?'Alignment':'Spatial–semantic alignment',w*(compact?.244:.245));
  head(compact?'Fuse':w<710?'Fusion':'Cross-modal fusion',w*(compact?.39:.437));
 }else head(anch?(compact?'Anchor':'Optical anchor'):(compact?'Independent':'Single-modality methods'),w*(compact?.324:.356));
 head(ours?(compact?'Factors':'Physical factors'):(compact?'Images':'Image distributions'),w*(compact?.608:.651));
 head(ours&&!compact?(w<920?'Reconstruction':'Physical reconstruction'):'Images',imgX);
 lanes=[];exchanges=[];alignment=[];joins=[];cloud=[];trail=[];
 const m=ours?6:3;
 for(let i=0;i<m;i++){
  const j=ours?Math.floor(i/2):i,attr=ours&&!!(i%2);
  const end=center[j]+(ours?(attr?gap:-gap):0);
  const l={kind:anch?'fan':'flow',x0,x1:fx,y0:anch?center[0]:end,y1:end,i,j,attr,startSpread:ours?9*s:anch?10*s:14*s,endSpread:ours?7*s:14*s,
   swing:ours?(-1)**i*gap*.43:anch?0:(i===1?-1:1)*rowH*.15,wiggle:(ours?4.5:anch?5:9)*s};
  lanes.push(l);
  for(let k=0;k<(compact?40:82);k++)trail.push({l,u:rand(),z:norm(),ph:rand()*TAU,r:rand(),intensity:rand()});
  for(let k=0;k<(compact?48:94);k++)cloud.push({l,z:norm(),dx:norm(),ph:rand()*TAU,r:rand()});
 }
 if(ours){
  for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==b){
   const u0=a<b?.44:.465,u1=a<b?.785:.81;
   const [x,y]=curve(lanes[2*a],u0),[xx,yy]=curve(lanes[2*b],u1);
   exchanges.push({kind:'exchange',x0:x,y0:y,x1:xx,y1:yy,j:a,startSpread:s*3.8,u0,u1});
  }
 }else if(anch){
  for(let j of [1,2]){
   const u0=anchorAt,u1=branchAt;
   const [x,y]=curve(lanes[0],u0),[xx,yy]=curve(lanes[j],u1);
   exchanges.push({kind:'cue',x0:x,y0:y,x1:xx,y1:yy,j,u0,u1});
  }
 }
 for(let l of exchanges){
  if(anch)continue;
  const col=colors[l.j];
  bundle(bg,l,col,14);bg.setLineDash([4,6]);paintPath(bg,l,col,.63,1.2);bg.setLineDash([]);
 }
 for(let l of lanes){
  const col=colors[l.j],lit=bright[l.j];
  bundle(bg,l,col,ours?32:52);
  if(!anch)makeCloud(bg,l.x0,l.y0,compact?6:14*s,ours?8*s:15*s,compact?84:140,'#d1def2');
  makeCloud(bg,l.x1,l.y1,compact?6:14*s,ours?7.5*s:12.5*s,compact?72:124,col,l.attr);
  if(anch)notation(bg,'P',labels[l.j],labX,l.y1,compact?12:narrow?14:16,lit);
  else label(bg,ours?factors[l.i]:labels[l.j],labX,l.y1,lit);
  const join={kind:'join',j:l.j,x0:labX+(compact?14:23*s),y0:l.y1,x1:xJoin,y1:center[l.j]};
  joins.push(join);
  if(ours){
   for(let p=0;p<10;p++)paintPath(bg,join,col,.1+rand()*.14,.65,norm());
  }else{
   line(bg,join.x0,l.y1,xJoin,l.y1,col,.55,1.4);
  }
 }
 if(ours)drawAlignment(w*(compact?.142:.17),center[1],s);
 if(anch)drawFan(s);
 stack.replaceChildren();
 for(const i of rowSensors){
  const col=colors[i],y=center[i];
  line(bg,xJoin,y,imgX-r/2-1,y,col,.48,1.4);
  if(ours){
   const rr=compact?8:13;glow(bg,xJoin,y,rr*2.5,col,.26);
   point(bg,xJoin,y,rr,'#102239');point(bg,xJoin,y,rr,col,1,true);
   text(bg,'×',xJoin,y-.5,compact?14:19,bright[i],500);
  }
  const btn=document.createElement('button'),im=document.createElement('img');
  btn.className='out';btn.type='button';btn.style.cssText='left:'+imgX+'px;top:'+y+'px;width:'+r+'px;height:'+r+'px;--c:'+col;
  const k=labels[i].toLowerCase();im.src='assets/'+data[mode].slug+'-'+k+'.jpg';im.alt=data[mode].method+' '+labels[i]+' output';
  btn.dataset.zoom=im.getAttribute('src');btn.dataset.caption=data[mode].method+' · '+labels[i]+' output';btn.setAttribute('aria-label','Enlarge '+im.alt);
  btn.append(im);stack.append(btn);
  if(!compact)text(bg,labels[i],imgX+r/2+Math.max(8,w*.012),y,narrow?12:14,bright[i],680,'left');
  else text(bg,labels[i],imgX,y+r/2+12,12,bright[i],650);
 }
 draw();
}
function draw(){
 if(!bounds)return;ctx.clearRect(0,0,w,h);ctx.drawImage(off,0,0,w,h);
 const {ours,anch,xJoin,imgX,r,center}=bounds;
 const head=clamp(t/travel),s=modelWidth;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const a of trail){
  const l=a.l,u=(a.u+t*1.76)%1,[x,y]=curve(l,u,a.z,a.ph);
  if(anch&&(u>head||(l.j!==0&&u<anchorAt)))continue;
  const light=Math.sin(u*Math.PI)*(.18+a.intensity*.53)*(.64+.36*Math.sin(t*TAU*3+a.ph));
  point(ctx,x,y,.46+a.r*1.05,tint(l,u),light);
 }
 // One text condition reaches all six factor streams together, before fusion.
 for(const l of alignment){
  const u=clamp((head-.125)/.215),light=Math.sin(u*Math.PI);
  const [x,y]=curve(l,u);
  paintPath(ctx,l,textColor,.7*light,1.5,0,0,Math.max(0,u-.22),u);
  glow(ctx,x,y,13,textColor,.35*light);
  point(ctx,x,y,2,'#e0f0ff',light);
  const pulse=1-smooth(Math.abs(head-.34)/.09);
  point(ctx,l.x1,l.y1,(compact?4:6)+pulse*4,textColor,pulse,true);
  glow(ctx,l.x1,l.y1,compact?14:25,textColor,.46*pulse);
 }
 for(const l of exchanges){
  const col=anch?cueColor:colors[l.j];
  const sweep=(head-l.u0)/(l.u1-l.u0);
  if(sweep<=0)continue;
  if(anch){
   // A brief pulse links the anchor to the two aligned distributions.
   const u=clamp(sweep),[x,y]=curve(l,u),light=Math.sin(Math.PI*u);
   glow(ctx,x,y,10,col,light*.36);
   point(ctx,x,y,2,col,light);
   const pulse=1-smooth(Math.abs(sweep-1)/.25);
   glow(ctx,l.x1,l.y1,compact?12:24,col,pulse*.5);
   point(ctx,l.x1,l.y1,4+pulse*4,col,pulse,true);
  }else{
   for(let i=0;i<6;i++){
    const u=sweep-i*.115;
    if(u<0||u>1)continue;
    const [x,y]=curve(l,u);
    paintPath(ctx,l,col,.62,1.65,0,0,Math.max(0,u-.052),u);
    point(ctx,x,y,1.7,col,.76);
   }
  }
 }
 for(let l of lanes){
  if(anch&&l.j!==0&&head<anchorAt)continue;
  const [x,y]=curve(l,head),col=tint(l,head);
  const tailStart=anch&&l.j!==0?anchorAt:0;
  glow(ctx,x,y,(compact?15:30)*s**.4,col,.35);
  paintPath(ctx,l,col,.5,1.45,0,0,Math.max(head-.105,tailStart),head);
 }
 for(let a of cloud){
  const l=a.l;
  if(anch&&l.j!==0&&head<anchorAt)continue;
  let u=clamp(head+a.dx*(compact?.042:.028));
  if(anch&&l.j!==0)u=Math.max(anchorAt,u);
  const [x,y]=curve(l,u,a.z*.96,a.ph);
  const flicker=Math.cos(a.ph+t*18),radius=.58+a.r*(compact?1.05:1.34);
  point(ctx,x+Math.cos(a.ph+9*t)*2,y+flicker*1.55,radius,head<.025?'#c1dfff':tint(l,u),(.42+a.r*.38)*(anch&&l.j!==0?smooth((head-anchorAt)/.055):1),l.attr&&a.r>.6);
 }
 // Successive pulses continue to deliver information while the output brightens.
 if(t>=travel&&t<=revealEnd){
  for(let i=0;i<6;i++){
   const clock=t-i*(revealEnd-arrival)/5;
   if(clock<travel||clock>arrival)continue;
   const alpha=i===0?1:.68;
   if(clock<merge){
    const u=(clock-travel)/(merge-travel);
    for(const l of joins){
     const [x,y]=curve(l,u);
     paintPath(ctx,l,colors[l.j],alpha*.7,1.8,0,0,Math.max(0,u-.27),u);
     glow(ctx,x,y,12,colors[l.j],.3*alpha);
     point(ctx,x,y,1.9,bright[l.j],alpha);
    }
   }else{
    const u=(clock-merge)/(arrival-merge),x=lerp(xJoin,imgX-r/2,u);
    for(let j=0;j<3;j++){
     glow(ctx,x,center[j],compact?12:20,colors[j],.49*alpha);
     point(ctx,x,center[j],2.6,bright[j],alpha);
    }
   }
  }
 }
 ctx.restore();
 if(anch)drawOpticalAnchor(head);
 const visibility=smooth((t-arrival)/(revealEnd-arrival));
 stack.style.setProperty('--reveal',String(visibility));
 for(const button of stack.children)button.disabled=visibility<.12;

}
function renderMode(){
 const c=data[mode];$('#flow-text').innerHTML='<strong>'+c.tit+'</strong> '+c.info;
 modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 refresh();
}
function tick(now){
 handle=0;if(!onScreen||!play||document.hidden||$('#lightbox').open){last=0;return}
 if(!last)last=now;
 if(now-last>=1000/60-1){const delta=Math.min(now-last,85);last=now;t+=delta*playbackRate/ratesByMode[mode];if(t>1)t%=1;draw()}
 handle=requestAnimationFrame(tick);
}
function schedule(){if(!handle&&play&&onScreen&&!document.hidden)handle=requestAnimationFrame(tick)}
modes.forEach(b=>b.addEventListener('click',()=>{
 if(mode===b.dataset.mode)return;
 mode=b.dataset.mode;
 if(play){t=0;last=0}
 renderMode();
}));
document.addEventListener('visibilitychange',()=>{last=0;schedule()});$('#lightbox').addEventListener('close',schedule);
new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;last=0;schedule()}).observe(can);
new ResizeObserver(refresh).observe(chart);
reduce.addEventListener('change',e=>{play=!e.matches;last=0;t=play?0:1;draw();schedule()});
document.fonts.ready.then(refresh);renderMode();schedule();
})();
