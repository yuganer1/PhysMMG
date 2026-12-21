(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const icon = name => '<svg class="ic" aria-hidden="true"><use href="#'+name+'"/></svg>';
const mk = (tag,cls) => { const n=document.createElement(tag); if(cls)n.className=cls; return n; };
const smallMotion = matchMedia('(prefers-reduced-motion: reduce)');
const paperStatus = $('#paper-status');
$('.pill.paper').addEventListener('click', () => paperStatus.showModal());
paperStatus.addEventListener('click', event => {
 if (event.target === paperStatus) paperStatus.close();
});
const sky=$('#atmosphere');
function background(){
 const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
 sky.width=w*d;sky.height=h*d;
 const c=sky.getContext('2d');c.scale(d,d);
 let n=27581;
 const rand=()=>((n=n*16807%2147483647)/2147483647);
 const span=Math.min(660,w*.41);
 for(let side=0;side<2;side++){
  c.save();if(side){c.translate(w,0);c.scale(-1,1)}
  const veil=c.createLinearGradient(0,0,span,0);
  veil.addColorStop(0,'rgba(47,113,225,.16)');veil.addColorStop(.55,'rgba(67,163,231,.10)');veil.addColorStop(1,'rgba(45,155,203,0)');
  const f=(t,r,b)=> h*((side?.36:.43)+.17*Math.sin(5.1*t+(side?1.1:2.8)+b*1.06+r*.8)+.075*Math.cos(10*t+b*2+r*.75)+r*(.29-.11*t)+(side?-.10:.06)+b*.075);
  for(let b=0;b<2;b++){
   for(let j=0;j<36;j++){
    const r=j/35-.5;c.beginPath();
    for(let i=0;i<=160;i++){
     const t=i/160;c.lineTo(t*span,f(t,r,b));
    }
    c.strokeStyle=veil;c.lineWidth=.55+(j%6===0?.65:0);c.globalAlpha=b?.7:.9;c.stroke();
   }
   for(let i=0;i<860;i++){
    const t=Math.pow(rand(),1.5),r=rand()-.5;
    const y=f(t,r,b)+(rand()-.5)*(20+rand()*100);
    c.fillStyle=side?'#4587ef':'#46a8cf';c.globalAlpha=(1-t)*rand()*.45;
    c.beginPath();c.arc(t*span,y,.3+rand()**4*1.6,0,Math.PI*2);c.fill();
   }
  }
  c.restore();
 }
}
new ResizeObserver(background).observe(sky);
// Keep each pair of display maps registered, then reveal the corresponding
// model output. A, B and C are display names, not numerical seed values.
const sensors=[
 {key:'opt',title:'Optical',content:['rss','RSS','RGB-shared shading'],attribute:['rra','RRA','RGB reflectance appearance']},
 {key:'nir',title:'Near-infrared',content:['nss','NSS','NIR spatial shading'],attribute:['bir','BIR','Band-integrated reflectance']},
 {key:'sar',title:'Radar',content:['bpost','B<sub>post</sub>','Posterior mean power'],attribute:['ncom','N<sub>com</sub>','Multiplicative speckle']}
];
const fusion=$('#reconstruction'),formula=$('#formula'),stages=$$('.fusion-stages span'),box=$('#lightbox');
// Group by prompt, since a row in the sampling replay can use a different text.
const scenes={
 city:{
  text:'A satellite image of a city with a lot of buildings.',
  sensors,count:3,option:'Seed',
  source:(n,id)=>n===1?'assets/city-factors-'+id+'.jpg':'#blocks-'+n+'-'+id
 },
 industry:{
  text:'A satellite image shows a large industrial area.',
  // B and C are different runs with the same noise seed.
  sensors,count:3,option:'Sample',
  source:(n,id)=>'assets/industrial/whu-'+'abc'[n-1]+'-'+id+'.png'
 },
 warehouse:{
  text:'A satellite image shows a dense industrial area with numerous large warehouses featuring blue and white roofs, surrounded by patches of green land and adjacent to a residential neighborhood.',
  sensors:sensors.filter(s=>s.key!=='nir'),count:5,option:'Seed',
  // The fifth seed is also the first row of the MultiResSAR400 sampling replay.
  source:(n,id)=>(n===5?'assets/industrial/res-a-':'assets/warehouse/999_'+n+'-')+id+'.png'
 }
};
const datasetButtons=$$('[data-recon-dataset]'),promptButtons=$$('#reconstruction [data-prompt]');
const switcher=$('#reconstruction .sample-switch'),message=$('.formula-error');
const selected={city:1,industry:1,warehouse:1};
let whuPrompt='city',activeScene,selection=0;
const sampleName=(scene,n)=>scene.option+' '+'ABCDE'[n-1];
for(const {key,title} of sensors){
 const heading=mk('h3',key);
 heading.innerHTML='<strong>'+key.toUpperCase()+'</strong><span>'+title+'</span>';
 $('.sensor-headings').append(heading);
}
function makeReconstruction(scene,example,{key,title,content,attribute}){
 const sample=sampleName(scene,example);
 const label=key.toUpperCase(),name='PhysMMG · '+sample+' · '+label+' · ';
 const source=id=>scene.source(example,id);
 const setZoom=(button,id,description)=>{
  button.dataset.zoom=source(id);button.dataset.caption=name+description;
  button.setAttribute('aria-label','Enlarge '+name+description);
 };
 const fig=mk('figure','sensor '+key),cap=mk('figcaption'),labels=mk('div','factor-labels');
 fig.dataset.example=example;fig.hidden=true;fig.setAttribute('aria-label',sample+', '+title);
 const btn=mk('button','photo');
 btn.type='button';
 setZoom(btn,key,'Reconstruction');
 for(const [id,cls] of [[content[0],'content-layer'],[attribute[0],'attribute-layer'],[key,'result-layer']]){
  const sheet=source(id).startsWith('#');
  const layer=mk(sheet?'canvas':'img',cls);
  if(!sheet){
   layer.alt='';layer.decoding='async';layer.src=source(id);
  }else{
   layer.id=source(id).slice(1);layer.width=layer.height=512;
  }
  btn.append(layer);
 }
 const mag=mk('span','mag');mag.innerHTML=icon('expand');btn.append(mag);
 const component=(kind,[id,symbol,full])=>{
  const button=mk('button','component '+kind+'-name');
  button.type='button';button.innerHTML=symbol;button.title=full;
  setZoom(button,id,full);
  return button;
 };
 const times=mk('span','times');times.textContent='×';times.setAttribute('aria-label','times');
 labels.append(component('content',content),times,component('attribute',attribute),component('result',[key,label,'Reconstruction']));
 cap.append(labels);fig.append(btn,cap);return fig;
}
const citySheets={2:'assets/blocks-2.png?v=26c33b384d5c',3:'assets/blocks-3.png?v=fa900127bc0b'};
async function drawExample(example,figures){
 const sheet=new Image();
 sheet.src=citySheets[example];
 await sheet.decode();
 if(sheet.naturalWidth!==1536||sheet.naturalHeight!==1620)throw new Error('Unexpected reconstruction sheet dimensions: '+sheet.src);
 // Each 512 px row has a 28 px label strip. The OPT pair is stored RRA first.
 const tiles=[['rra','rss','opt'],['nss','bir','nir'],['bpost','ncom','sar']];
 tiles.forEach((row,y)=>row.forEach((id,x)=>{
  const layer=figures[y].querySelector('#blocks-'+example+'-'+id);
  layer.getContext('2d').drawImage(sheet,512*x,28+540*y,512,512,0,0,512,512);
 }));
}
// Load a prompt only on first use. Decode each group independently, including
// when a different dataset has already replaced the original DOM nodes.
function prepare(scene){
 if(scene.groups)return;
 scene.groups=Array.from({length:scene.count},(_,i)=>{
  const n=i+1;
  const figures=scene.sensors.map(sensor=>makeReconstruction(scene,n,sensor));
  const images=figures.flatMap(fig=>Array.from(fig.querySelectorAll('img')));
  const load=images.length?Promise.all(images.map(img=>img.decode())):drawExample(n,figures);
  return {figures,loaded:load.then(()=>true,()=>false)};
 });
}
// One clock for all visible sensors. Switching samples replays from content.
const cycle=3700;
let elapsed=0,ready=false,inView=false,frame,last,phase=-1;
function smooth(a,b){
 const t=Math.min(1,Math.max(0,(elapsed-a)/(b-a)));
 return t*t*(3-2*t);
}
function paintFormula(){
 const reset=1-smooth(3380,cycle);
 const overlay=smallMotion.matches?0:.60*smooth(600,1500)*reset;
 const result=smallMotion.matches?1:smooth(1300,2500)*reset;
 formula.style.setProperty('--attribute',overlay);
 formula.style.setProperty('--result',result);
 // Switch the equation to the sensor name while the image is still resolving.
 const next=result>=.68?2:elapsed>=600&&elapsed<2500?1:0;
 if(next!==phase){
  phase=next;fusion.dataset.phase=['content','attribute','result'][phase];
  stages.forEach((node,i)=>node.classList.toggle('current',i===phase));
 }
}
function tick(now){
 if(last!==undefined)elapsed=(elapsed+Math.min(now-last,80))%cycle;
 last=now;paintFormula();frame=requestAnimationFrame(tick);
}
function syncFormula(){
 cancelAnimationFrame(frame);last=undefined;
 if(ready&&!smallMotion.matches&&inView&&!document.hidden&&!box.open)frame=requestAnimationFrame(tick);
}
async function chooseSample(n){
 const ticket=++selection,scene=scenes[activeScene],group=scene.groups[n-1];
 selected[activeScene]=n;ready=false;message.hidden=true;
 formula.setAttribute('aria-busy','true');
 for(const option of switcher.children)option.setAttribute('aria-pressed',String(+option.dataset.sample===n));
 for(const view of formula.children)view.hidden=+view.dataset.example!==n;
 elapsed=0;last=undefined;paintFormula();syncFormula();
 const ok=await group.loaded;
 if(ticket!==selection)return;
 ready=ok;message.hidden=ok;
 formula.setAttribute('aria-busy','false');
 syncFormula();
}
function chooseScene(key){
 const scene=scenes[key],res=key==='warehouse',dataset=res?'res':'whu';
 if(!res)whuPrompt=key;
 activeScene=key;fusion.dataset.set=dataset;
 for(const button of datasetButtons)button.setAttribute('aria-pressed',String(button.dataset.reconDataset===dataset));
 $('.prompt-switch').hidden=res;
 for(const button of promptButtons)button.setAttribute('aria-pressed',String(button.dataset.prompt===key));
 $('.reconstruction-prompt p').textContent='“'+scene.text+'”';
 switcher.setAttribute('aria-label',scene.option==='Seed'?'Compare random seeds for the same prompt':'Compare samples for the same prompt');
 switcher.replaceChildren();
 for(let n=1;n<=scene.count;n++){
  const button=mk('button');button.type='button';button.dataset.sample=n;
  button.textContent=sampleName(scene,n);button.setAttribute('aria-controls','formula');
  button.addEventListener('click',()=>chooseSample(n));
  switcher.append(button);
 }
 $('.sensor-headings .nir').hidden=res;
 formula.setAttribute('aria-label',scene.sensors.map(s=>s.title).join(', ')+' reconstructions');
 prepare(scene);
 formula.replaceChildren(...scene.groups.flatMap(g=>g.figures));
 chooseSample(selected[key]);
}
for(const button of datasetButtons)button.addEventListener('click',()=>chooseScene(button.dataset.reconDataset==='whu'?whuPrompt:'warehouse'));
for(const button of promptButtons)button.addEventListener('click',()=>chooseScene(button.dataset.prompt));
chooseScene(whuPrompt);
smallMotion.addEventListener('change',()=>{elapsed=0;paintFormula();syncFormula()});
new IntersectionObserver(([e])=>{
 inView=e.isIntersecting;syncFormula();
}).observe(formula);
new MutationObserver(syncFormula).observe(box,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',syncFormula);

document.addEventListener('click',e=>{
 const target=e.target.closest('[data-zoom]');if(!target)return;
 const {zoom,caption}=target.dataset;
 $('#light-caption').textContent=caption;
 if(zoom.startsWith('#blocks-')){
  // Copy only the selected tile. No pixel readback or URL export on file://.
  const tile=$(zoom),detail=mk('canvas','formula-detail');
  detail.width=tile.width;detail.height=tile.height;
  detail.getContext('2d').drawImage(tile,0,0);
  detail.setAttribute('role','img');detail.setAttribute('aria-label',caption);
  $('#large').before(detail);box.addEventListener('close',()=>detail.remove(),{once:true});
 }else{
  $('#large').src=zoom;$('#large').alt=caption;
  if(target.matches('.pipeline-figure')){
   // Let readers pan the tall diagram without scrolling the page or the close button.
   const detail=mk('div','pipeline-detail'),image=$('#large');
   detail.tabIndex=0;detail.setAttribute('role','region');detail.setAttribute('aria-label',caption);
   image.before(detail);detail.append(image);
   box.addEventListener('close',()=>detail.replaceWith(image),{once:true});
  }
 }
 box.showModal();
});
box.onclick=e=>{if(e.target===box||e.target.closest('.light-close'))box.close()};
})();
