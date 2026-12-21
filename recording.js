(() => {
'use strict';
const $=s=>document.querySelector(s),pane=$('#trace-pane'),meter=$('.trace-meter'),viewer=$('#lightbox');
const switches=Array.from(document.querySelectorAll('[data-dataset]'));
const media=matchMedia('(prefers-reduced-motion: reduce)');
const base='assets/industrial/',size=208,total=28,pad=i=>String(i).padStart(2,'0');
const datasets={
 whu:{
   title:'WHU-OPT-SAR',
   prompt:'A satellite image shows a large industrial area.',
   rows:[
    {id:'whu-a',path:'whu',row:0},
    {id:'whu-b',path:'whu',row:1},
    {id:'whu-c',path:'whu-detail',row:0}
   ]
 },
 res:{
   title:'MultiResSAR400',
   rows:[
    {id:'res-a',path:'res',row:0,prompt:'A satellite image shows a dense industrial area with numerous large warehouses featuring blue and white roofs, surrounded by patches of green land and adjacent to a residential neighborhood.'},
    {id:'res-b',path:'res',row:1,prompt:'A satellite image shows a mix of industrial buildings with blue roofs, agricultural fields, and residential areas arranged in a grid-like pattern.'}
   ]
 }
};
// Each original sprite reserves three columns per sensor. Only the two
// factor columns are sampled, in attribute/content order for every modality.
const optical={sensor:'OPT',name:'Optical',factors:[
 ['rra','RRA','RGB reflectance appearance',0],
 ['rss','RSS','RGB-shared shading',1]
]};
const infrared={sensor:'NIR',name:'Near-infrared',factors:[
 ['bir','BIR','Band-integrated reflectance',1],
 ['nss','NSS','NIR spatial shading',0]
]};
const radar={sensor:'SAR',name:'Synthetic aperture radar',factors:[
 ['ncom','N<sub>com</sub>','Multiplicative speckle',1],
 ['bpost','B<sub>post</sub>','Posterior mean power',0]
]};
const displayRoles=['attribute','content'];
let current,grid,cells,visible=false,near=false,player,raf=0,previous=0;
// Start earlier in the recorded noise, keeping each frame's original cadence.
const firstStep=16;
const hold=470,fadeBack=240;
const duration=i=>i<=20?100:i===21?140:215;
const note=$('#trace-note'),caption=note.textContent;
function make(name,cls){const el=document.createElement(name);el.className=cls;return el}
function enlarge(cell){
 if(cell.btn.disabled||viewer.open)return;
 const label=cell.caption;
 // The lightbox always opens an actual recorded frame.
 const next=player.step===total?firstStep:player.step+1;
 const step=player.mix>=.5?next:player.step;
 if(step===total){
   $('#large').src=cell.img.src;$('#large').alt=label;
 }else{
   const canvas=make('canvas','trace-detail');canvas.width=canvas.height=size;
   canvas.getContext('2d').drawImage(cell.layers[step%2],0,0);
   canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label);
   $('#large').before(canvas);viewer.addEventListener('close',()=>canvas.remove(),{once:true});
 }
 $('#light-caption').textContent=label;viewer.showModal();
}

function build(name){
 current=datasets[name];cells=[];pane.replaceChildren();
 if(current.prompt){
  const p=make('p','trace-prompt');p.textContent='“'+current.prompt+'”';pane.append(p);
 }
 grid=make('div','trace-grid '+name);grid.setAttribute('role','group');
 grid.setAttribute('aria-label',current.title+' synchronized factor sampling');pane.append(grid);
 const groups=name==='res'?[optical,radar]:[optical,infrared,radar];
 for(const {sensor,name:description} of groups){
  const head=make('div','trace-head');
  head.innerHTML='<b>'+sensor+'</b><span>'+description+'</span>';
  grid.append(head);
 }
 for(const r of current.rows){
  if(r.prompt){
    const info=make('div','trace-row-info'),p=make('p','');
    p.textContent='“'+r.prompt+'”';info.append(p);grid.append(info);
  }
  groups.forEach(({sensor,factors},m)=>{
    const group=make('div','trace-pair');group.setAttribute('role','group');
    group.setAttribute('aria-label',current.title+' · '+sensor);grid.append(group);
    for(const [position,[key,abbr,label,offset]] of factors.entries()){
     const btn=make('button','trace-cell'),layers=[make('canvas',''),make('canvas','')],img=new Image();
     btn.type='button';btn.disabled=true;btn.dataset.map=key;btn.dataset.role=displayRoles[position];
     for(const layer of layers){layer.width=layer.height=size;layer.setAttribute('aria-hidden','true')}
     img.alt='';img.decoding='async';btn.append(...layers,img);
     const badge=make('span','');badge.innerHTML=abbr;btn.append(badge);
     const symbol=key==='bpost'?'Bpost':key==='ncom'?'Ncom':key.toUpperCase();
     const cell={x:m*3+offset,r,btn,layers,img,src:base+r.id+'-'+key+'.png',
      caption:current.title+' · '+symbol+' · '+label};
     btn.setAttribute('aria-label','Enlarge '+cell.caption);
     btn.onclick=()=>enlarge(cell);group.append(btn);cells.push(cell);
    }
  });
 }
}
function pause(){
 cancelAnimationFrame(raf);raf=0;previous=0;
}
function schedule(){
 pause();
 if(visible&&player?.started&&!player.failed&&!document.hidden&&!viewer.open&&!media.matches)raf=requestAnimationFrame(tick);
}
function paint(p,n){
 // Double buffer. Each tile is copied only once per recorded frame.
 if(n===total||p.painted[n%2]===n)return;
 for(const c of cells){
  const source=p.frames[n][c.r.path];
  c.layers[n%2].getContext('2d').drawImage(source,c.x*size,c.r.row*size,size,size,0,0,size,size);
 }
 p.painted[n%2]=n;
}
function progress(p,mix){
 p.mix=mix;
 const position=p.step===total?1-mix:(p.step-firstStep+mix)/(total-firstStep);
 grid.style.setProperty('--mix',mix);
 meter.style.setProperty('--pos',position);
 const rounded=Math.round(position*100);
 if(p.progress!==rounded){meter.setAttribute('aria-valuenow',String(rounded));p.progress=rounded}
}
function present(p,n){
 p.step=n;p.time=0;
 paint(p,n);
 grid.classList.toggle('odd',!!(n%2));
 grid.classList.toggle('ending',n===total-1);
 grid.classList.toggle('final',n===total);
 grid.classList.remove('returning');
 progress(p,0);
 if(!p.started){
  p.started=true;
  for(const c of cells)c.btn.disabled=false;
  grid.setAttribute('aria-busy','false');
  schedule();
 }
}
function tick(now){
 raf=0;
 const p=player;
 if(!p||!p.started||p.failed)return;
 // A media query can become true before its change callback runs. Never
 // leave a partly blended frame on screen when cancelling the animation.
 if(media.matches){present(p,total);return}
 if(!visible||document.hidden||viewer.open)return;
 const dt=previous?Math.min(now-previous,64):0;
 previous=now;
 if(p.step===total){
  p.time+=dt;
  if(p.time>=hold+fadeBack){
   const rest=p.time-hold-fadeBack;
   present(p,firstStep);
   p.time=rest;
  }else if(p.time>hold){
   // Restore the opening frame behind the full-resolution image before fading.
   if(!p.mix){
    paint(p,firstStep);
    grid.classList.replace('final','returning');
   }
   const t=(p.time-hold)/fadeBack;
   progress(p,t*t*(3-2*t));
  }
 }else if(p.frames[p.step+1]){
  paint(p,p.step+1);
  p.time+=dt;
  const length=duration(p.step);
  if(p.time>=length){
   const rest=p.time-length;
   present(p,p.step+1);
   p.time=rest;
  }
  if(p.step<total&&p.frames[p.step+1]){
   paint(p,p.step+1);
   progress(p,Math.min(1,p.time/duration(p.step)));
  }
 }
 raf=requestAnimationFrame(tick);
}
function fail(p,originals){
 if(p!==player)return;
 p.failed=true;pause();
 if(originals){note.textContent='The final factor maps could not be loaded.';return}
 note.textContent='The replay is unavailable. Showing the final factor maps.';
 if(p.frames[total])present(p,total);
}
function startWhenReady(p){
 if(player!==p)return;
 if(media.matches||p.failed){
  if(p.frames[total])present(p,total);
  return;
 }
 // Do not leave the first noisy frame on screen while later frames load.
 if(!p.started&&p.frames.filter(Boolean).length===total-firstStep+1)present(p,firstStep);
}
function preloadFrames(p){
 for(let n=firstStep;n<total;n++){
  const images={};
  Promise.all(p.paths.map(async path=>{
   const img=new Image();images[path]=img;
   img.src=base+path+'/'+pad(n)+'.webp';
   await img.decode();
   if(img.naturalWidth!==size*(path==='res'?6:9)||img.naturalHeight!==size*(path==='whu-detail'?1:2))throw Error('Invalid sprite dimensions');
  })).then(()=>{
   if(p!==player)return;
   p.frames[n]=images;startWhenReady(p);
  }).catch(()=>fail(p,false));
 }
}
function load(){
 if(player||!near)return;
 const p=player={paths:[...new Set(current.rows.map(r=>r.path))],frames:[],painted:[],started:false};
 if(!media.matches)preloadFrames(p);
 Promise.all(cells.map(c=>{c.img.src=c.src;return c.img.decode()})).then(()=>{
  if(p!==player)return;
  p.frames[total]=true;startWhenReady(p);
 }).catch(()=>fail(p,true));
}
function select(name){
 pause();player=null;
 for(const btn of switches)btn.setAttribute('aria-pressed',String(btn.dataset.dataset===name));
 note.textContent=caption;build(name);
 grid.setAttribute('aria-busy','true');meter.setAttribute('aria-valuenow','0');
 meter.style.setProperty('--pos','0');load();
}
for(const button of switches)button.onclick=()=>{if(current!==datasets[button.dataset.dataset])select(button.dataset.dataset)};
media.addEventListener('change',()=>{
 if(media.matches){
  pause();
  if(player?.frames[total])present(player,total);
 }else select(current===datasets.res?'res':'whu');
});
document.addEventListener('visibilitychange',schedule);
new MutationObserver(schedule).observe(viewer,{attributes:true,attributeFilter:['open']});
const preload=new IntersectionObserver(([e])=>{if(e.isIntersecting){near=true;load();preload.disconnect()}},{rootMargin:'750px 0px'});
select(new URLSearchParams(location.search).get('dataset')==='res'?'res':'whu');
preload.observe(pane);
new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>=.12;schedule()},{threshold:.12}).observe(pane);
})();
