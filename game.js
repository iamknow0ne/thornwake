'use strict';
const $=id=>document.getElementById(id);
const board=$('board'), ctx=board.getContext('2d'), modal=$('modal'), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const N=7,T=140, ids=Array.from({length:49},(_,i)=>i),col=i=>i%N,row=i=>Math.floor(i/N);
const dist=(i,j)=>Math.abs(col(i)-col(j))+Math.abs(row(i)-row(j));
const around=(i,r=1)=>ids.filter(j=>Math.max(Math.abs(col(i)-col(j)),Math.abs(row(i)-row(j)))<=r);
const labels=['Rosaces','Soleils','Gouttes','Feuilles','Iris','Lunes','Ronces','Récolte'];
const places=['Le seuil du bois','Les eaux dormantes','Le mur d’épines','La lune captive','La serre fauve','Les sept sources','Le cœur du bois'];
const relics=[
 ['La rosée',2,'Chaque groupe de quatre gouttes récoltées recharge Éclosion de 5 points.'],
 ['Cadran solaire',1,'Deux coups de plus à chaque clairière.'],
 ['Épine de verre',6,'Les ronces détruites comptent double pour tes objectifs.'],
 ['Herbier vivant',3,'La première cascade de trois vagues de chaque coup rend un coup.'],
 ['Lune pleine',5,'Commence chaque clairière avec Éclosion chargée.'],
 ['Lys de feu',4,'Éclosion frappe aussi toute la ligne et toute la colonne.'],
 ['Rose jumelle',0,'Récolter une plante ciblée en donne parfois une seconde (40 %).'],
 ['Aube nouvelle',7,'Deux plantes explosives apparaissent en début de clairière.'],
 ['Étoile filante',1,'Les alignements de quatre créent un souffle en croix.'],
 ['Sève ancienne',3,'Éclosion ne réclame plus que 22 plantes.'],
 ['Pluie d’or',2,'Chaque explosion de plante spéciale ajoute 6 points de charge.'],
 ['Voile de nuit',5,'La première combinaison de cinq ou plus par clairière rend trois coups.']
];
const perks=[
 ['Racines profondes',3,'+1 coup dans chaque clairière.',3],
 ['Réserve de sève',2,'+5 de charge au début de chaque clairière.',3],
 ['Premier soleil',1,'Une plante spéciale en entrant dans le bois.',1]
];
const key='thornwake.v1';
let data={sound:true,seeds:0,best:0,wins:0,perks:[0,0,0],run:null},storage=true;
try{Object.assign(data,JSON.parse(localStorage.getItem(key)))}catch{storage=false}
let visiting=false,hover=-1;
let r=data.run, playing=false,busy=false,armed=false,selected=-1,focus=-1,hint=[],drag,anim=null,flakes=[],idle=0,lastDraw=0,ac;
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{storage=false}}
window.Grove?.init(data,save);
function tone(f,d=.12,g=.045,end=f*1.6){
 if(!data.sound)return;
 try{
  ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
  const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;
  o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
  v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(ac.destination);o.start();o.stop(t+d)
 }catch{}
}
function rand(){r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;return r.seed/4294967296}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function tile(){return {t:Math.floor(rand()*r.colors),s:''}}
const has=i=>r.relics.includes(i),cap=()=>has(9)?22:32;
function swap(i,j){[r.b[i],r.b[j]]=[r.b[j],r.b[i]]}
function lines(){
 let out=[];
 for(const d of [1,N])for(let a=0;a<N;a++){
  let start=d===1?a*N:a;
  for(let x=0;x<N;){
   let i=start+x*d;const seq=[i];
   while(++x<N&&r.b[start+x*d].t===r.b[i].t)seq.push(start+x*d);
   if(seq.length>=3)out.push({seq,d})
  }
 }
 return out
}
function possible(){
 for(const i of ids)for(const j of [i+1,i+N]){
  if(j>=49||dist(i,j)!==1)continue;
  if(r.b[i].s||r.b[j].s)return [i,j];
  swap(i,j);const valid=lines().length;swap(i,j);
  if(valid)return [i,j]
 }
 return []
}
function fresh(){
 do{
  r.b=[];
  for(const i of ids){
   let a;
   do{a=tile()}while((col(i)>1&&r.b[i-1].t===a.t&&r.b[i-2].t===a.t)||(row(i)>1&&r.b[i-N].t===a.t&&r.b[i-2*N].t===a.t));
   r.b.push(a)
  }
 }while(!possible().length)
}
function start(hard=false){
 r=data.run={seed:Math.floor(Math.random()*4294967296),level:0,relics:[],hard,earned:0,score:0};enter()
}
function enter(){
 const k=r.level;
 r.colors=k>=3?6:5;
 const [a,b]=shuffle(Array.from({length:r.colors},(_,i)=>i));
 const goals=[[[7,34]],[[a,10],[b,9]],[[6,14],[7,49]],[[5,13],[a===5?b:a,13]],[[6,20],[a,17]],[[a,18],[b,18]],[[6,30],[7,136]]][k];
 r.goals=goals.map(([t,n])=>({t,n:n+(r.hard?Math.ceil(n*.15):0),got:0}));
 r.thorns=shuffle(ids.slice()).slice(0,r.goals.find(g=>g.t===6)?.n||0);
 r.moves=[12,15,14,17,16,18,18][k]+data.perks[0]+(has(1)?2:0)-(r.hard?2:0);
 r.charge=has(4)?cap():data.perks[1]*5;
 r.used=false;r.water=0;r.status='play';r.choices=[];r.groveReward='';
 fresh();
 shuffle(ids.slice()).slice(0,(k===0?data.perks[2]:0)+(has(7)?2:0)).forEach((i,j)=>r.b[i].s=j%2?'v':'h');
 save();resume()
}
function resume(){
 modal.close();playing=true;busy=armed=false;focus=selected=-1;drag=null;hover=-1;anim=null;flakes=[];hint=[];idle=performance.now();
 $('menu').hidden=true;$('play').hidden=$('pause').hidden=false;document.body.classList.add('ingame');
 $('level').textContent=(r.hard?'Éclipse':'Clairière')+' 0'+(r.level+1)+' / 07';
 $('name').textContent=places[r.level];
 $('route').innerHTML=places.map((_,i)=>'<i class="'+(i===r.level?'current':i<r.level?'done':'')+'"></i>').join('');
 $('goals').innerHTML=r.goals.map(({t,n})=>'<div class="goal"><img alt="" src="'+icons[t]+'"><div class="track"><div class="row">'+labels[t]+'<b id="g'+t+'"></b></div><progress id="p'+t+'" max="'+n+'" aria-label="'+labels[t]+'"></progress></div></div>').join('');
 hud();draw(performance.now());
 if(r.status==='draft')draft();
 if(r.status==='lost'||r.status==='won')end()
}
function hud(){
 const score=$('points'),value=r.score.toLocaleString('fr-FR')+' pts';
 if(!reduced&&score.textContent&&score.textContent!==value)score.animate([{color:'#fff',textShadow:'0 0 15px #8affbb'},{color:'#e4c58e'}],{duration:420});
 score.textContent=value;
 $('moves').textContent=r.moves;$('moves').className=r.moves<4?'low':'';
 for(const {t,n,got} of r.goals){
  $('g'+t).textContent=got>=n?'✓':got+' / '+n;
  $('p'+t).value=got
 }
 $('charge').textContent=armed?'Annuler':r.charge>=cap()?'Prête':r.charge+' / '+cap();
 $('magic').className=(r.charge>=cap()?'ready':'')+(armed?' armed':'');
 $('magic').querySelector('i').style.width=Math.min(100,r.charge/cap()*100)+'%';
 $('relics').textContent='Reliques · '+r.relics.length;
 $('tip').textContent=armed?'Choisis le centre de l’explosion.':r.charge>=cap()?'Éclosion prête ! Une explosion gratuite.':r.thorns.length?'Aligne sur ou près des ronces pour les briser.':r.b.some(b=>b.s)?'Échange un symbole doré pour le déclencher.':r.level===0?'Échange deux voisins pour en aligner trois.':'Aligne quatre plantes pour créer un pouvoir.'
}
function complete(){
 return r.goals.every(g=>g.got>=g.n)
}
function finish(){
 if(r.status!=='play')return;
 if(complete()){
  const award=(r.hard?2:1)+(r.level===6?3:0);
  data.seeds+=award;r.earned+=award;
  r.groveReward=window.Grove?.award(r.level,r.hard,r.moves)||'';
  data.best=Math.max(data.best,r.level+1);r.score+=r.moves*50;
  if(r.level===6){r.status='won';data.wins++}
  else{
   r.status='draft';r.choices=shuffle(relics.map((_,i)=>i).filter(i=>!has(i)&&!(i===2&&r.level>=6))).slice(0,3)
  }
  tone(528,.5,.1,1200)
 } else if(!r.moves&&r.charge<cap()){r.status='lost';tone(320,.6,.1,90)}
 else if(!possible().length){
  fresh();toast('Le bois se renouvelle')
 }
 busy=false;idle=performance.now();save();hud();
 if(r.status==='draft')draft();
 if(r.status==='lost'||r.status==='won')end()
}
function tween(kind,ms,params={}){
 return new Promise(resolve=>{anim={kind,duration:reduced?18:ms,at:performance.now(),p:0,resolve,...params}})
}
async function turn(i,j,spell=false){
 if(busy||!playing||visiting||modal.open||r.status!=='play')return;
 if(spell?r.charge<cap():!r.moves||dist(i,j)!==1)return;
 busy=true;armed=false;selected=-1;hint=[];idle=performance.now();
 let hits=new Set(),target=-1;
 if(spell){
  r.charge=0;around(i).forEach(n=>hits.add(n));
  if(has(5))ids.filter(n=>row(n)===row(i)||col(n)===col(i)).forEach(n=>hits.add(n));
  tone(215,.38,.07,1100)
 }else{
  tone(390,.09);await tween('swap',125,{i,j});swap(i,j);
  if(r.b[i].s||r.b[j].s){
   hits.add(i);hits.add(j);
   if(r.b[i].s==='all')target=r.b[j].t;
   if(r.b[j].s==='all')target=r.b[i].t;
   if(r.b[i].s==='all'&&r.b[j].s==='all')hits=new Set(ids)
  }
  if(!hits.size&&!lines().length){
   tone(210,.17,.04,98);await tween('swap',145,{i,j});swap(i,j);busy=false;idle=performance.now();return
  }
  r.moves--
 }
 let depth=0;
 for(;;){
  const found=lines(),make=new Map(),covered=new Set();
  for(const {seq,d} of found){
   let cross=seq.find(n=>covered.has(n));
   if(cross!==undefined){
    for(const l of found)if(l.seq.includes(cross))for(const n of l.seq)make.delete(n);
    make.set(cross,'burst')
   }else if(seq.length>=4){
    const home=(!depth&&seq.includes(j))?j:(!depth&&seq.includes(i))?i:seq[Math.floor(seq.length/2)];
    make.set(home,seq.length>=5?'all':has(8)?'cross':d===1?'h':'v')
   }
   seq.forEach(n=>{hits.add(n);covered.add(n)})
  }
  if(!hits.size)break;
  const rays=[];
  if(spell&&!depth){
   rays.push({n:i,kind:'spell'});
   if(has(5))rays.push({n:i,kind:'cross'})
  }
  let blasted=0;
  // Set iteration includes newly struck special plants and triggers each only once.
  for(const n of hits){
   let s=r.b[n].s;if(!s)continue;
   blasted++;
   rays.push({n,kind:s,color:target>=0?target:r.b[n].t});
   if(s==='burst')around(n).forEach(h=>hits.add(h));
   else for(const h of ids){
    if(((s==='h'||s==='cross')&&row(h)===row(n))||((s==='v'||s==='cross')&&col(h)===col(n))||(s==='all'&&r.b[h].t===(target>=0?target:r.b[n].t)))hits.add(h)
   }
  }
  depth++;
  const broken=r.thorns.filter(n=>[...hits].some(h=>dist(n,h)<=1));
  r.thorns=r.thorns.filter(n=>!broken.includes(n));
  const counts=Array(8).fill(0);
  for(const n of hits){counts[r.b[n].t]++;burst(n,r.b[n].t)}
  for(const n of broken)burst(n,6);
  counts[6]=broken.length*(has(2)?2:1);counts[7]=hits.size;
  r.score+=hits.size*depth*10;
  for(const g of r.goals){
   const amount=counts[g.t];g.got+=amount;
   if(g.t<6&&has(6))for(let x=0;x<amount;x++)if(rand()<.4)g.got++
  }
  r.water+=counts[2];
  r.charge=Math.min(cap(),r.charge+(spell&&depth===1?0:hits.size)+(has(10)?blasted*6:0)+(has(0)?Math.floor(r.water/4)*5:0));
  r.water%=4;
  if(has(3)&&depth===3)r.moves++;
  if(has(11)&&!r.used&&found.some(l=>l.seq.length>=5)){r.moves+=3;r.used=true;toast('+3 coups')}
  else if(depth>1)toast('Cascade × '+depth+'  ·  +'+hits.size*depth*10);
  else if(make.size)toast('Floraison !');
  tone(blasted?185:340+depth*56,.24,.085,blasted?85:770+depth*75);
  hud();await tween('pop',rays.length?238:185,{hits,rays});
  for(const n of hits)r.b[n]=make.has(n)?{t:r.b[n].t,s:make.get(n)}:null;
  const fall=Array(49).fill(0);
  for(let x=0;x<N;x++){
   let dst=(N-1)*N+x;
   for(let src=dst;src>=0;src-=N){
    if(!r.b[src])continue;
    r.b[dst]=r.b[src];fall[dst]=(dst-src)/N;dst-=N
   }
   const shift=row(dst)+1;
   while(dst>=0){r.b[dst]=tile();fall[dst]=shift;dst-=N}
  }
  await tween('drop',160+Math.max(...fall)*29,{fall});
  hits=new Set();target=-1
 }
 finish()
}
function burst(n,t){
 if(reduced)return;
 const at=performance.now();
 for(let a=0;a<9;a++){
  const theta=(a+Math.random())*.698,f=70+Math.random()*106;
  flakes.push({x:(col(n)+.5)*T,y:(row(n)+.5)*T,vx:f*Math.cos(theta),vy:f*Math.sin(theta)-73,color:a%3?palette[t]:'#ffecac',star:a%3===0,at,life:375+Math.random()*180,w:6+Math.random()*10})
 }
}
function toast(message){
 const t=$('toast');t.textContent=message;
 t.getAnimations().forEach(a=>a.cancel());
 t.animate(reduced?[{opacity:1},{opacity:1}]:[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0',offset:.2},{opacity:1,translate:'0 -6px',offset:.68},{opacity:0,translate:'0 -17px'}],{duration:900})
}
function light(c,x,y,size,color='#fffbdf'){
 c.save();c.translate(x,y);c.scale(size,size);c.fillStyle=color;c.fill(sparkle);c.restore()
}
function rays(c,p){
 // Sweep along the axes of line blooms, or trace arcs to the targeted species.
 const reach=1-(1-p)**3;
 c.save();c.globalAlpha=Math.sin(Math.PI*p)*.95;c.lineCap='round';
 for(const {n,kind,color} of anim.rays){
  const x=T*(col(n)+.5),y=T*(row(n)+.5);
  c.beginPath();
  if(kind==='h'||kind==='cross'){c.moveTo(x*(1-reach),y);c.lineTo(x+(980-x)*reach,y)}
  if(kind==='v'||kind==='cross'){c.moveTo(x,y*(1-reach));c.lineTo(x,y+(980-y)*reach)}
  if(kind==='all'){
   for(const j of anim.hits)if(r.b[j].t===color){
    const u=(col(j)-col(n))*T*reach,v=(row(j)-row(n))*T*reach;
    c.moveTo(x,y);c.quadraticCurveTo(x+.5*u-v*.15,y+.5*v+u*.15,x+u,y+v)
   }
  }
  if(kind==='burst'||kind==='spell'){
   const radius=25+205*reach;c.arc(x,y,radius,0,Math.PI*2);
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6+reach*.4;
    light(c,x+Math.cos(a)*radius,y+Math.sin(a)*radius,22)
   }
  }
  const tint=kind==='spell'?'#69efc8':kind==='all'?palette[color]:'#ffc758';
  for(const [w,t] of [[44,tint+'33'],[19,tint+'8a'],[5,'#fffada']]){
   c.lineWidth=kind==='all'?w*.42:w;c.strokeStyle=t;c.stroke()
  }
 }
 c.restore()
}
function spellArea(n){
 if(!has(5))return around(n);
 return ids.filter(j=>row(n)===row(j)||col(n)===col(j)||dist(n,j)<=2)
}
function draw(time){
 const c=ctx,phase=reduced?0:Math.sin(time*.006),p=anim?.p||0;
 const aim=focus>=0?focus:hover,targets=armed&&aim>=0?spellArea(aim):[];
 c.clearRect(0,0,980,980);
 for(const i of ids){
  const x=T*col(i),y=T*row(i),preview=targets.includes(i);
  c.drawImage(stones[r.thorns.includes(i)?2:i%2],x,y);
  if(i===selected||hint.includes(i)||i===focus||preview){
   c.save();c.translate(x,y);
   c.fillStyle=i===selected?'#fff0974d':preview?'#7effbf42':'#dfffca1a';c.fill(stonePath);
   c.strokeStyle=i===focus?'#96f5e1':i===selected?'#ffe6a0':preview?'#8bffca':'#e7ffbd9c';
   c.lineWidth=preview?4:6;c.stroke(stonePath);c.restore()
  }
 }
 for(const i of ids){
  const {t,s}=r.b[i];
  let x=col(i)+.5,y=row(i)+.5,z=1;
  if(!reduced&&anim?.kind==='swap'&&(i===anim.i||i===anim.j)){
   const j=i===anim.i?anim.j:anim.i;
   let ease=p*p*(3-2*p);x+=(col(j)-col(i))*ease;y+=(row(j)-row(i))*ease
  }
  if(!reduced&&anim?.kind==='drop'&&anim.fall[i]){
   const u=Math.min(1,p/.81),landing=Math.sin(Math.max(0,p-.81)/.19*Math.PI);
   y-=anim.fall[i]*(1-u*u)+landing*.05;z+=.04*landing
  }
  if(!reduced&&anim?.kind==='pop'&&anim.hits.has(i))z=1-p*p+.14*Math.sin(Math.PI*p);
  if(i===selected||hint.includes(i))z*=1.04+phase*.06;
  c.save();c.translate(x*T,y*T);c.scale(z,z);
  if(s){
   c.save();c.rotate(reduced?0:time*.00065);c.drawImage(aura,-90,-90);c.restore();
   const angle=reduced?-2:time*.002;
   light(c,61*Math.cos(angle),61*Math.sin(angle),14+phase*3)
  }
  const w=r.thorns.includes(i)?132:s?136:164;
  c.drawImage(blossoms[t],-w/2,-w/2,w,w);
  const gleam=(time+i*2639)%13500;
  if(gleam<760&&!reduced&&!busy){
   const shine=Math.sin(gleam/760*Math.PI);
   light(c,-21+gleam/60,-25,14*shine)
  }
  if(s){
   c.fillStyle='#432e17';c.beginPath();c.arc(37,36,23,0,7);c.fill();c.strokeStyle='#ffdc78';c.lineWidth=3;c.stroke();
   c.save();c.translate(37,36);c.strokeStyle='#fff4a8';c.lineWidth=3.5;c.lineCap='round';
   if(s==='all')c.stroke(new Path2D('M0 -15L10 0L0 15L-10 0Z'));
   else if(s==='burst'){
    for(let k=0;k<8;k++){c.rotate(Math.PI/4);c.stroke(new Path2D('M0 -5V-14'))}
   }else{
    if(s==='v')c.rotate(Math.PI/2);
    for(let k=0;k<(s==='cross'?2:1);k++){
     c.stroke(new Path2D('M-14 0H14 M-7 -7L-14 0L-7 7 M7 -7L14 0L7 7'));
     c.rotate(Math.PI/2)
    }
   }
   c.restore()
  }
  c.restore()
 }
 for(const n of r.thorns)c.drawImage(emblems[6],T*col(n)-8,T*row(n)-8,T+16,T+16);
 if(anim?.kind==='pop'&&!reduced){
  c.save();
  for(const i of anim.hits){
   const x=(col(i)+.5)*T,y=(row(i)+.5)*T;
   c.globalAlpha=.72*Math.sin(Math.PI*p);
   c.lineWidth=6*(1-p)+1;c.strokeStyle=palette[r.b[i].t];
   c.beginPath();c.arc(x,y,28+48*p,0,2*Math.PI);c.stroke();
   light(c,x,y,40*Math.sin(p*Math.PI))
  }
  c.restore();rays(c,p)
 }
 for(const f of flakes){
  const u=Math.max(0,(time-f.at)/f.life);
  if(u>=1)continue;
  const travel=1-(1-u)**2,w=f.w*(1-u*u);
  c.save();c.translate(f.x+f.vx*travel,f.y+f.vy*travel+128*u*u);
  c.rotate(f.star?u:f.vx+u*5);c.scale(w,w);c.globalAlpha=Math.min(1,(1-u)*2);
  c.fillStyle=f.color;c.fill(f.star?sparkle:petal);c.restore()
 }
 flakes=flakes.filter(f=>time-f.at<f.life)
}
const dust=$('dust'),dc=dust.getContext('2d');
const stars=Array.from({length:74},()=>[Math.random(),Math.random(),Math.random()*9]);
let lastDust=0;
function frame(now){
 requestAnimationFrame(frame);
 if(!reduced&&now-lastDust>40){
  lastDust=now;
  if(dust.width!==innerWidth||dust.height!==innerHeight){dust.width=innerWidth;dust.height=innerHeight}
  dc.clearRect(0,0,dust.width,dust.height);
  dc.shadowColor='#ffdc62';dc.shadowBlur=9;dc.fillStyle='#ffed93';
  for(const [x,y,a] of stars){
   dc.globalAlpha=.4+.38*Math.sin(now*.0018+a);
   dc.beginPath();dc.arc(x*innerWidth+Math.sin(now*.0003+a)*35,((y-now*.000013*(1+a*.1))%1+1)%1*innerHeight,1+a*.1,0,7);dc.fill()
  }
 }
 if(!playing||visiting||modal.open)return;
 if(anim){
  anim.p=Math.min(1,(now-anim.at)/anim.duration);
  if(anim.p>=1){const done=anim.resolve;anim=null;done();return}
 }
 if(!busy&&!armed&&selected<0&&!hint.length&&now-idle>5800)hint=possible();
 if(!anim&&now-lastDraw<(reduced&&!busy?100:33))return;
 lastDraw=now;draw(now)
}
function at(e){
 const q=board.getBoundingClientRect(),x=Math.floor((e.clientX-q.left)/q.width*N),y=Math.floor((e.clientY-q.top)/q.height*N);
 return x>=0&&y>=0&&x<N&&y<N?x+N*y:-1
}
function pick(i){
 if(i<0||busy)return;
 hint=[];idle=performance.now();
 if(armed){turn(i,i,true);return}
 if(!r.moves){toast('Utilise Éclosion');return}
 if(selected>=0&&dist(i,selected)===1){turn(selected,i);return}
 selected=i===selected?-1:i;tone(520,.07,.03)
}
board.onpointerdown=e=>{
 if(visiting||!playing||modal.open||!e.isPrimary||busy||e.button!==0)return;
 const i=at(e);if(i<0)return;
 hover=i;drag={i,x:e.clientX,y:e.clientY,id:e.pointerId};
 board.setPointerCapture(e.pointerId);focus=-1
};
board.onpointercancel=()=>{drag=null;hover=-1};
board.onpointermove=e=>{if(armed&&!busy&&!visiting){focus=-1;hover=at(e)}};
board.onpointerleave=()=>hover=-1;
board.onpointerup=e=>{
 if(visiting||modal.open||!drag||drag.id!==e.pointerId)return;
 const {i,x,y}=drag;drag=null;
 const dx=e.clientX-x,dy=e.clientY-y;
 if(armed||Math.max(Math.abs(dx),Math.abs(dy))<board.clientWidth/N*.24){pick(at(e));return}
 const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*N);
 if(j>=0&&j<49&&dist(i,j)===1){if(!r.moves)toast('Utilise Éclosion');else turn(i,j)}
};
board.onkeydown=e=>{
 if(busy||visiting)return;
 if(focus<0)focus=24;
 let d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
 if(d){
  e.preventDefault();const n=focus+d;
  if(n>=0&&n<49&&dist(n,focus)===1)focus=n
 } else if(e.key===' '||e.key==='Enter'){e.preventDefault();pick(focus)}
};
board.onblur=()=>focus=-1;
$('magic').onclick=()=>{
 if(busy||visiting)return;
 if(r.charge<cap()){toast('Récolte encore '+(cap()-r.charge)+' plantes');return}
 selected=-1;hint=[];armed=!armed;hud();tone(650,.12)
};
function button(label,fn,cls='cta',parent=modal){
 const el=document.createElement('button');el.className=cls;el.innerHTML=label;el.onclick=()=>{tone(420,.09);fn()};parent.append(el);return el
}
function panel(top,title,body='',closable=true){
 if(modal.open)modal.close();
 modal.innerHTML='<div class="label">'+top+'</div><h2>'+title+'</h2>'+body;
 if(closable){const cross=button('×',()=>modal.close(),'close');cross.setAttribute('aria-label','Fermer')}
 modal.oncancel=e=>{if(!closable)e.preventDefault()};
 modal.showModal()
}
function choice(item,fn,extra=''){
 const [label,t,desc]=item;
 const html='<img alt="" src="'+icons[t]+'"><span><b>'+label+'</b>'+desc+extra+'</span>';
 if(fn)return button(html,fn,'choice');
 const card=document.createElement('div');card.className='choice';card.innerHTML=html;modal.append(card)
}
// Preserve the draft, its scroll position and all event handlers during a visit.
function visitGrove(){
 if(visiting||busy||!window.Grove)return;
 const fromPanel=modal.open,scroll=modal.scrollTop;
 visiting=true;drag=null;hint=[];
 if(fromPanel)modal.close();
 window.Grove.open(()=>{
  visiting=false;idle=performance.now();
  if(fromPanel){
   modal.showModal();modal.scrollTop=scroll;
   const visit=modal.querySelector('[data-grove-open]');
   visit.textContent=window.Grove.label();
   visit.focus?.({preventScroll:true})
  }else updateMenu()
 })
}
function showGrove(reward=false){
 if(!window.Grove)return;
 if(reward&&r.groveReward){
  const summary=document.createElement('p');
  summary.className='harvest';summary.textContent=r.groveReward;modal.append(summary)
 }
 const visit=button('',visitGrove,'grove-link');
 visit.textContent=window.Grove.label();visit.setAttribute('data-grove-open','')
}
function draft(){
 panel('Clairière '+(r.level+1)+' franchie · +'+(r.hard?2:1)+' graine'+(r.hard?'s':''),'Choisis une relique','<p>Ta relique restera active jusqu’à la fin de la traversée.</p>',false);
 showGrove(true);
 r.choices.forEach(i=>choice(relics[i],()=>{r.relics.push(i);r.level++;enter()}));
 button('Retour au titre',menu,'sub')
}
function end(){
 const won=r.status==='won';
 panel(won?'Les sept clairières':'Clairière '+(r.level+1)+' sur sept',won?'Le bois s’éveille':'La nuit retombe',
 '<p>'+(won?'La lumière coule à nouveau dans les racines. Le mode Éclipse est accessible depuis le titre.':'Tu n’as plus de coups. Tes graines et ton jardin t’attendront à la prochaine tentative.')+'</p><p><strong>'+r.score+' points · '+r.earned+' graine'+(r.earned>1?'s':'')+'</strong></p>',false);
 showGrove(won);
 const hard=r.hard;
 button('Recommencer',()=>start(hard));
 button('Retour au titre',()=>{data.run=r=null;save();menu()},'sub')
}
function garden(){
 panel(data.seeds+' graine'+(data.seeds>1?'s':'')+' en réserve','La pépinière','<p>Chaque clairière franchie donne des graines. Les améliorations sont permanentes et prennent effet à la prochaine entrée dans une clairière.</p>');
 perks.forEach((v,i)=>{
  const rank=data.perks[i],max=rank>=v[3],cost=2+2*rank;
  const buy=choice(v,()=>{
   if(!max&&data.seeds>=cost){data.seeds-=cost;data.perks[i]++;save();updateMenu();garden()}
  },'<br><em>Rang '+rank+' / '+v[3]+' · '+(max?'Acquis':cost+' graines')+'</em>');
  buy.disabled=max||data.seeds<cost
 });
 button('Retour',()=>modal.close(),'sub')
}
function updateMenu(){
 $('visit-grove').hidden=!window.Grove;
 $('visit-grove').textContent=window.Grove?.label()||'Mon jardin';
 $('garden').textContent='Pépinière · '+data.seeds+' graine'+(data.seeds>1?'s':'');
 $('best').textContent=!storage?'Sauvegarde indisponible sur ce navigateur':data.best?'Record · '+data.best+' / 7 clairières · '+data.wins+' victoire'+(data.wins>1?'s':''):'';
 $('saga').textContent=r?'La lisière garde la trace de tes pas.':'Sept clairières dorment sous les ronces. Rends la lumière au cœur du bois.';
 const startBox=$('start');startBox.innerHTML='';
 if(r){
  button('Reprendre · 0'+(r.level+1),resume,'cta',startBox);
  button('Abandonner la traversée',abandon,'sub',startBox)
 }else{
  button('Entrer dans le bois',()=>start(),'cta',startBox);
  if(data.wins)button('Éclipse · Défi extrême',()=>start(true),'sub',startBox)
 }
}
function abandon(){
 panel('Traversée','Abandonner ?','<p>Tu gardes les graines obtenues. Tes reliques et ta progression dans le bois seront perdues.</p>');
 button('Continuer la traversée',resume);button('Abandonner',()=>{data.run=r=null;save();menu()},'sub')
}
function menu(){
 playing=false;modal.close();document.body.classList.remove('ingame');
 $('pause').hidden=$('play').hidden=true;$('menu').hidden=false;updateMenu()
}
$('pause').onclick=()=>{
 if(busy||visiting)return;
 panel('Clairière '+(r.level+1),'Pause','<p>'+r.score+' points · '+(storage?'Progression sauvegardée':'Sauvegarde indisponible')+'</p>');
 button('Reprendre',()=>modal.close());showGrove();button('Retour au titre',menu,'sub');button('Abandonner',abandon,'sub')
};
$('garden').onclick=garden;
$('visit-grove').onclick=visitGrove;
$('relics').onclick=()=>{
 if(busy||visiting)return;
 panel('Traversée','Reliques',r.relics.length?'':'<p>Franchis une clairière pour choisir une relique parmi trois.</p>');
 r.relics.forEach(i=>choice(relics[i]));
 button('Retour',()=>modal.close(),'sub')
};
$('help').onclick=()=>{
 if(busy||visiting)return;
 panel('Guide du bois','Comment jouer',
 '<p class="rule"><strong>Récolte.</strong> Glisse une plante ou touche deux voisines pour les échanger. Au clavier, utilise les flèches et Entrée. Aligne au moins trois plantes en ligne ou en colonne. Un échange sans effet ne coûte rien.</p>'+
 '<p class="rule"><strong>Clairières.</strong> Remplis les jauges avant de manquer de coups. Récolte compte toutes les plantes. Les ronces cèdent quand tu récoltes dessus ou juste à côté.</p>'+
 '<p class="rule"><strong>Floraisons.</strong> Aligne quatre plantes pour un rayon, cinq pour effacer une espèce, un T ou un L pour une explosion. Échange une plante cerclée d’or avec une voisine pour déclencher son pouvoir.</p>'+
 '<p class="rule"><strong>Éclosion.</strong> La récolte charge ce sort. Une fois prêt, touche son bouton puis une case pour faire exploser un carré de 3 × 3 sans dépenser de coup.</p>'+
 '<p class="rule"><strong>Jardin.</strong> La rosée et les lucioles servent à aménager le jardin. Garde trois coups pour gagner une luciole de plus. La pépinière échange tes graines contre des talents permanents.</p>');
 button('Compris',()=>modal.close())
};
function soundIcon(){
 $('sound').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 9H7L12 4V20L7 15H3Z"/><path d="'+(data.sound?'M15 8Q18 12 15 16M18 5Q24 12 18 19':'M16 9L22 15M22 9L16 15')+'"/></svg>';
 $('sound').setAttribute('aria-pressed',String(data.sound))
}
$('sound').onclick=()=>{data.sound=!data.sound;soundIcon();if(!busy)save();tone(420)};
window.addEventListener('keydown',e=>{if(!visiting&&e.key==='Escape'&&playing&&!modal.open&&!busy){e.preventDefault();if(armed){armed=false;hud()}else $('pause').click()}});
if(r&&['won','lost'].includes(r.status)){data.run=r=null;save()}
soundIcon();menu();requestAnimationFrame(frame);
