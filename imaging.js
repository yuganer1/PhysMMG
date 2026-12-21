// Drawing primitives for the three sensor models in Figure 3.
const SensorModels={};
const SensorDrawing=(()=>{
'use strict';
const tau=Math.PI*2, amber='#ffb75a',ice='#51ebff',white='#eaf7ff';
const clamp=x=>Math.max(0,Math.min(1,x));
const ramp=(a,b,x)=>clamp((x-a)/(b-a));
const ease=(a,b,x)=>{let t=ramp(a,b,x);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];

function fit(c,w,h){
 const el=c.canvas, d=Math.min(2,Math.max(1.35,window.devicePixelRatio||1));
 el.width=Math.max(1,Math.round(el.clientWidth*d));el.height=Math.max(1,Math.round(el.clientHeight*d));
 c.setTransform(el.width/w,0,0,el.height/h,0,0);
 c.lineCap='round';c.lineJoin='round';
}
function stroke(c,ps,color,width=1,alpha=1,dash=[]){
 c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);
 c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore();
}
function polygon(c,ps,color,alpha=1){
 c.save();c.globalAlpha*=alpha;c.fillStyle=color;
 c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.restore();
}
function dot(c,[x,y],r,color,alpha=1){
 c.save();c.globalAlpha*=alpha;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();c.restore();
}
function glow(c,[x,y],r,color,alpha=1,squash=1){
 if(alpha<=0||r<=0)return;
 c.save();c.translate(x,y);c.scale(1,squash);c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
 const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(.28,color+'6f');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
}
function text(c,str,x,y,size,color=white,align='center',weight=560){
 c.save();c.font=weight+' '+size+'px Inter,Arial,sans-serif';c.fillStyle=color;
 c.textAlign=align;c.textBaseline='middle';c.shadowColor='#020a19';c.shadowBlur=5;c.shadowOffsetY=1;
 c.fillText(str,x,y);c.restore();
}

function ring(c,p,r,color,alpha=1,flat=.46,width=1.5){
 c.save();c.translate(...p);c.rotate(-.16);c.scale(1,flat);c.lineWidth=width;c.globalAlpha*=alpha;c.strokeStyle=color;
 c.beginPath();c.arc(0,0,r,0,tau);c.stroke();c.restore();
}
function light(c,a,b,color,width,alpha){
 c.save();c.globalCompositeOperation='lighter';c.shadowBlur=11;c.shadowColor=color;
 stroke(c,[a,b],color,width,alpha);c.restore();
}
return {tau,amber,ice,white,clamp,ramp,ease,mix,lerp,fit,stroke,polygon,dot,glow,text,ring,light};
})();
