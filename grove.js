/* Le jardin persiste indépendamment d'une traversée et de ses reliques. */
(() => {
  'use strict';
  const limit=80;
  const titles=['Bosquet','Massifs','Refuges','Faune'];
  const seasons=['Printemps','Été','Automne','Hiver'];
  // Species, dew, fireflies, sanctuary objective (0 = immediately available).
  const book=[
    ['Cerisier',16,0,0],['Glycine',21,0,2],['Saule',16,0,1],['Amanites',8,0,0],
    ['Églantier',8,0,0],['Lys blancs',7,0,0],['Delphiniums',9,0,2],['Fougères',5,0,0],
    ['Bassin',19,0,1],['Lanterne',9,0,0],['Arche',24,1,3],['Chaumière',36,2,4],
    ['Cerf blanc',34,4,5],['Renard',20,2,3],['Lapin',10,1,0],['Oiseaux',15,1,2]
  ];
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const distinct=a=>new Set(a.map(t=>t.kind)).size;
  const nearby=(a,b)=>Math.hypot((a.x-b.x)*16/9,a.y-b.y)<.33;
  const tree=t=>t.kind<3, flower=t=>t.kind>=4&&t.kind<8;
  const goals=[
    ['Première ombre','Plante un arbre.',1,a=>a.filter(tree).length],
    ['Herbier','Réunis trois espèces végétales différentes.',3,a=>distinct(a.filter(t=>t.kind<8))],
    ['Rives fleuries','Installe deux plantes de la rubrique Massifs tout près du même bassin.',2,
      a=>Math.max(0,...a.filter(t=>t.kind===8).map(p=>a.filter(t=>flower(t)&&nearby(t,p)).length))],
    ['Chemin de lune','Place deux lanternes et visite le jardin la nuit.',2,
      a=>g.night?a.filter(t=>t.kind===9).length:0],
    ['Terre d’accueil','Installe une chaumière et accueille trois espèces animales.',3,
      a=>a.some(t=>t.kind===11)?distinct(a.filter(t=>t.kind>=12)):0]
  ];
  const ico={
    back:'M20 12H4M10 5l-7 7 7 7',
    undo:'M9 5l-6 6 6 6M4 11h10q6 0 6 5v3',
    redo:'M15 5l6 6-6 6M20 11H10q-6 0-6 5v3',
    move:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
    flip:'M12 2v20M8 5L2 19h6ZM16 5l6 14h-6Z',
    remove:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    close:'M5 5l14 14M19 5L5 19',
    camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    download:'M4 16v5h16v-5M12 3v13M7 11l5 5 5-5',
    dew:'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13ZM8 15q0 3 3 4',
    firefly:'M12 4v3M2 13h4m12 0h4M5 5l2 2m12-2-2 2M9 12a3 3 0 1 1 6 0v5a3 3 0 1 1-6 0ZM9 14h6M9 17l-4 3m10-3 4 3',
    leaf:'M20 3C16 6 3 2 4 15c2 6 15 8 16-12ZM3 22q3-7 12-13',
    moon:'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    check:'M3 13l6 6L21 5',
    goals:'M3 4q6-2 9 1 3-3 9-1v15q-6-2-9 1-3-3-9-1ZM12 5v15',
    select:'M4 3l15 10-7 1-4 7Z',
    next:'M8 4l8 8-8 8'
  };
  const icon=k=>'<svg aria-hidden="true" class="gv-'+k+'" viewBox="0 0 24 24"><path d="'+ico[k]+'"/></svg>';
  const prices=(dew,light)=>'<span class="gv-amount">'+icon('dew')+dew+'</span>'+(light?'<span class="gv-amount">'+icon('firefly')+light+'</span>':'');
  let g,save,dialog;
  const int=x=>Math.max(0,Number.isSafeInteger(x)?x:0);
  function init(data,persist){
    const old=data.grove||{};
    save=persist;
    const founded=Array.isArray(old.items);
    g=data.grove={
      v:1,dew:founded?int(old.dew):80+int(data.best)*8,
      light:founded?int(old.light):3+Math.floor(int(data.best)/2),
      night:!!old.night,season:int(old.season)%4,
      goals:Array.from({length:goals.length},(_,i)=>!!old.goals?.[i]),
      items:founded?old.items.filter(t=>t&&Number.isInteger(t.kind)&&book[t.kind]&&Number.isFinite(t.x)&&Number.isFinite(t.y))
        .slice(0,limit).map(t=>({kind:t.kind,x:clamp(t.x,.06,.94),y:clamp(t.y,.28,.92),flip:!!t.flip})):[]
    };
    if(!founded)save();
  }
  function award(levelIndex,hard,movesLeft){
    const k=int(levelIndex),m=Math.min(6,int(movesLeft));
    const dew=26+k*3+2*m+(hard?14:0)+(k===6?26:0);
    const light=1+(m>=3?1:0)+(hard?1:0)+(k===6?3:0);
    g.dew+=dew;g.light+=light;
    return '+'+dew+' rosée · +'+light+' luciole'+(light===1?'':'s');
  }
  const label=()=>g?'Mon jardin · '+g.dew+' rosée':'Mon jardin';
  const unlocked=i=>!book[i][3]||g.goals[book[i][3]-1];
  const canPay=i=>g.dew>=book[i][1]&&g.light>=book[i][2];
  const progress=i=>Math.min(goals[i][2],goals[i][3](g.items));
  const names=i=>book.filter(b=>b[3]===i+1).map(b=>b[0]).join(' · ');
  function open(onReturn){
    if(!g||dialog)return;
    const frame=document.createElement('dialog');
    dialog=frame;
    frame.id='grove';frame.setAttribute('aria-label','Mon jardin');
    const control=(key,title,pic=key,text='')=>'<button type="button" data-action="'+key+'" title="'+title+'" aria-label="'+title+'">'+icon(pic)+(text?'<span>'+text+'</span>':'')+'</button>';
    frame.innerHTML=`
      <div class="gv-body">
        <div class="gv-header">
          ${control('exit','Retour','back','Retour')}
          <h2>Mon jardin</h2>
          <div class="gv-cash"></div>
          ${control('goals','Carnet du jardin','goals','Carnet')}
        </div>
        <div class="gv-layout">
          <div class="gv-land">
            <div class="gv-sky">
              ${control('season','Saison suivante','leaf','Printemps')}
              ${control('night','Changer la lumière','moon','Nuit')}
              ${control('photo','Mode photo','camera','Photo')}
            </div>
            <div class="gv-stage">
              <canvas id="grove-view" tabindex="0" aria-label="Ton jardin. Flèches pour viser, Entrée pour placer, crochets pour parcourir les éléments."></canvas>
              <div class="gv-toast" role="status" hidden></div>
            </div>
            <div class="gv-bar">
              ${control('undo','Annuler')}${control('redo','Rétablir')}
              <span class="gv-name"></span>
              ${control('move','Déplacer')}${control('flip','Retourner')}${control('remove','Retirer et rembourser','remove')}
              ${control('cancel','Désélectionner','close')}
            </div>
            <div class="gv-info"></div>
          </div>
          <div class="gv-shelf">
            <div class="gv-tabs">${titles.map((t,i)=>'<button data-group="'+i+'">'+t+'</button>').join('')}</div>
            <div class="gv-shop"></div>
            <button type="button" data-action="journal" class="gv-goal"></button>
          </div>
        </div>
        <div class="gv-photo">
          ${control('photoBack','Retour au jardin','back','Retour au jardin')}
          ${control('download','Enregistrer en PNG','download','Enregistrer')}
        </div>
        <div class="gv-shade" hidden>
          <div class="gv-page">
            <div class="gv-page-top"><h2>Carnet du jardin</h2>${control('close','Fermer le carnet','close')}</div>
            <p>Chaque clairière franchie rapporte de la rosée et des lucioles. Garde trois coups pour gagner une luciole de plus. Toutes tes décorations sont remboursables.</p>
            <div class="gv-list"></div>
            <p>Chaque objectif accompli offre 10 de rosée et une luciole. Tu conserves tes découvertes même si tu réaménages les lieux.</p>
          </div>
        </div>
      </div>`;
    document.body.appendChild(frame);
    const el=s=>frame.querySelector(s),act=s=>el('[data-action="'+s+'"]');
    const stage=el('#grove-view'),c=stage.getContext('2d'),shop=el('.gv-shop'),info=el('.gv-info');
    const shade=el('.gv-shade'),toast=el('.gv-toast');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const undo=[],redo=[];
    let active=true,photo=false,group=0,buy=-1,sel=-1,moving=false,flip=false,preview=null,grab=null;
    let timer,raf,last=-1,dirty=true,w=0,h=0,stamp=0;
    const chime=(hz=400)=>{if(typeof tone==='function')tone(hz,.14,.026)};
    function tell(message){
      clearTimeout(timer);
      toast.textContent=message;toast.hidden=false;
      timer=setTimeout(()=>toast.hidden=true,2900);
    }
    function reward(){
      const earned=[];
      goals.forEach((v,i)=>{
        if(!g.goals[i]&&progress(i)===v[2]){
          g.goals[i]=true;g.dew+=10;g.light++;
          earned.push(names(i));
        }
      });
      if(earned.length){tell('Découverte · '+earned.join(' · '));chime(830)}
    }
    function store(){
      reward();save();refresh();dirty=true;
    }
    function reset(){
      buy=sel=-1;moving=flip=false;preview=grab=null;
    }
    function select(i){
      reset();sel=i;refresh();
    }
    function commit(items,dew,light,index){
      undo.push({before:g.items,after:items,dew,light,beforeIndex:sel,afterIndex:index});
      if(undo.length>48)undo.shift();
      redo.length=0;g.items=items;g.dew-=dew;g.light-=light;
      reset();sel=index;store();chime(510);
    }
    function history(back){
      const from=back?undo:redo,to=back?redo:undo;
      if(!from.length)return;
      const task=from.pop(),sign=back?1:-1;
      to.push(task);g.items=back?task.before:task.after;
      g.dew+=sign*task.dew;g.light+=sign*task.light;
      reset();sel=back?task.beforeIndex:task.afterIndex;store();
    }
    function adjust(i,changes){
      if(!g.items[i])return;
      const items=g.items.slice();items[i]={...items[i],...changes};
      commit(items,0,0,i);
    }
    function refund(){
      if(sel<0)return;
      const [name,dew,light]=book[g.items[sel].kind];
      commit(g.items.filter((_,i)=>i!==sel),-dew,-light,-1);
      tell(name+' · +'+dew+' rosée'+(light?' · +'+light+' luciole'+(light>1?'s':''):''));
    }
    function plan(i){
      if(!unlocked(i)){journal(book[i][3]-1);return}
      if(!canPay(i)){
        const [,dew,light]=book[i],lack=[];
        if(dew>g.dew)lack.push((dew-g.dew)+' de rosée');
        if(light>g.light)lack.push((light-g.light)+' luciole'+(light-g.light>1?'s':''));
        tell('Il manque '+lack.join(' et ')+'. Termine une clairière.');return;
      }
      if(g.items.length>=limit){tell('Jardin complet. Retire un élément pour le remplacer.');return}
      const again=buy===i;reset();
      if(!again){buy=i;preview={kind:i,x:.5,y:.65,flip:false}}
      refresh();
    }
    function limitPoint(x,y){return {x:clamp(x,.06,.94),y:clamp(y,.28,.92)}}
    function place(p){
      if(buy>=0&&canPay(buy)&&unlocked(buy)&&g.items.length<limit){
        const item={kind:buy,...limitPoint(p.x,p.y),flip};
        commit([...g.items,item],book[buy][1],book[buy][2],g.items.length);
      }else if(moving&&sel>=0)adjust(sel,limitPoint(p.x,p.y));
      else select(hit(p));
    }
    function refresh(){
      dirty=true;
      const chosen=sel>=0||buy>=0;
      frame.classList.toggle('gv-shoot',photo);
      stage.style.cursor=photo?'default':buy>=0?'crosshair':moving?'move':'pointer';
      const cash=el('.gv-cash');
      cash.innerHTML=prices(g.dew,g.light||'0');
      cash.title=g.dew+' de rosée · '+g.light+' luciole'+(g.light>1?'s':'');
      cash.setAttribute('aria-label',cash.title);
      el('.gv-name').textContent=chosen?book[buy>=0?buy:g.items[sel].kind][0]:g.items.length+' / '+limit;
      act('season').querySelector('span').textContent=seasons[g.season];
      act('night').innerHTML=icon(g.night?'sun':'moon')+'<span>'+(g.night?'Jour':'Nuit')+'</span>';
      act('night').setAttribute('aria-pressed',g.night);
      act('undo').disabled=!undo.length;act('redo').disabled=!redo.length;
      act('flip').hidden=act('cancel').hidden=!chosen;
      act('move').hidden=act('remove').hidden=sel<0;
      act('move').setAttribute('aria-pressed',moving);
      act('flip').setAttribute('aria-pressed',buy>=0?flip:!!g.items[sel]?.flip);
      info.textContent=buy>=0||moving?'Touche le sol pour placer '+book[buy>=0?buy:g.items[sel].kind][0]+'.':
        sel>=0?'Fais glisser pour déplacer. Retire cet élément pour récupérer son prix.':
        g.items.length?'Choisis un élément à installer ou déplace ceux du jardin.':'Choisis un arbre, puis touche le sol pour le planter.';
      frame.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.group)===group));
      const focused=document.activeElement?.dataset.kind;
      shop.innerHTML=book.slice(group*4,group*4+4).map(([name,dew,light,gate],j)=>{
        const i=j+group*4,lock=!unlocked(i);
        const price=dew+' de rosée'+(light?' et '+light+' luciole'+(light>1?'s':''):'');
        const text=lock?'Objectif « '+goals[gate-1][0]+' »':price;
        return '<button data-kind="'+i+'" aria-pressed="'+(buy===i)+'" aria-label="'+name+' · '+text+'" title="'+text+'" class="'+(lock?'locked':!canPay(i)?'poor':'')+'">'+
          '<img draggable="false" alt="" src="'+window.groveThumb(i)+'"><span>'+name+'</span><small>'+
          (lock?icon('lock')+'Carnet':prices(dew,light))+'</small></button>';
      }).join('');
      if(focused)shop.querySelector('[data-kind="'+focused+'"]')?.focus({preventScroll:true});
      const i=g.goals.indexOf(false);
      act('journal').innerHTML=icon(i<0?'check':'goals')+'<span>'+(i<0?'Sanctuaire accompli':
        goals[i][0]+' · '+progress(i)+' / '+goals[i][2]+'<small>'+goals[i][1]+'</small>')+'</span>'+icon('next');
    }
    function journal(target=-1){
      el('.gv-list').innerHTML=goals.map(([title,desc,need],i)=>
        '<section class="'+(g.goals[i]?'done ':'' )+(target===i?'focus':'')+'"><strong>'+title+'<em>'+
        (g.goals[i]?'Accompli':progress(i)+' / '+need)+'</em></strong>'+desc+'<small>'+names(i)+'</small></section>').join('');
      shade.hidden=false;el('.gv-layout').inert=el('.gv-header').inert=true;
      act('close').focus({preventScroll:true});
      el('.gv-page').scrollTop=0;
      if(target>=0)el('.gv-list .focus').scrollIntoView({block:'nearest'});
    }
    function closeJournal(){
      shade.hidden=true;el('.gv-layout').inert=el('.gv-header').inert=false;act('goals').focus({preventScroll:true});
    }
    function togglePhoto(){
      reset();photo=!photo;toast.hidden=true;refresh();
      act(photo?'photoBack':'photo').focus({preventScroll:true});
    }
    function download(){
      const canvas=document.createElement('canvas');
      canvas.width=1920;canvas.height=1080;
      window.paintGrove(canvas.getContext('2d'),1920,1080,stamp,g.items,{season:g.season,night:g.night,selected:-1,preview:null});
      canvas.toBlob(blob=>{
        if(!blob){tell('Image indisponible. Réessaie dans un instant.');return}
        const link=document.createElement('a');
        link.download='Thornwake-'+seasons[g.season]+(g.night?'-nuit':'')+'.png';
        link.href=URL.createObjectURL(blob);link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      },'image/png');
    }
    const actions={
      close:closeJournal,exit:()=>frame.close(),undo:()=>history(true),redo:()=>history(false),
      season:()=>{g.season=(g.season+1)%4;store()},
      night:()=>{g.night=!g.night;store()},
      photo:togglePhoto,photoBack:togglePhoto,download,
      move:()=>{if(sel<0)return;moving=!moving;preview=moving?{...g.items[sel]}:null;refresh()},
      flip:()=>{
        if(buy>=0){flip=!flip;preview.flip=flip;refresh()}
        else if(sel>=0)adjust(sel,{flip:!g.items[sel].flip});
      },
      remove:refund,cancel:()=>select(-1),goals:()=>journal(),journal:()=>journal()
    };
    frame.onclick=e=>{
      if(e.target===shade){closeJournal();return}
      const b=e.target.closest('button');
      if(!b||b.disabled)return;
      if(b.dataset.kind!==undefined)plan(Number(b.dataset.kind));
      else if(b.dataset.group!==undefined){group=Number(b.dataset.group);select(-1)}
      else actions[b.dataset.action]?.();
    };
    function point(e){
      const r=stage.getBoundingClientRect();
      return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
    }
    function hit(p){return window.groveHit(g.items,p.x*w,p.y*h,w,h)}
    function aim(p){
      if(!moving&&buy<0)return;
      preview={...(moving?g.items[sel]:{kind:buy,flip}),...limitPoint(p.x,p.y)};
      dirty=true;
    }
    function drag(p){
      if(!grab||grab.i<0)return p;
      const t=g.items[grab.i];
      return {x:t.x+p.x-grab.p.x,y:t.y+p.y-grab.p.y};
    }
    stage.onpointerdown=e=>{
      if(photo||!e.isPrimary||e.button!==0||grab)return;
      stage.setPointerCapture(e.pointerId);
      const p=point(e);
      grab={id:e.pointerId,p,i:buy>=0||moving?-1:hit(p)};
      aim(p);
    };
    stage.onpointermove=e=>{
      if(photo||!e.isPrimary)return;
      const p=point(e);
      if(grab?.i>=0&&!moving&&Math.hypot((p.x-grab.p.x)*w,(p.y-grab.p.y)*h)>5){
        sel=grab.i;moving=true;refresh();
      }
      aim(drag(p));
    };
    stage.onpointerup=e=>{
      if(!grab||grab.id!==e.pointerId)return;
      const p=point(e),target=moving?drag(p):p;
      grab=null;place(target);
    };
    stage.onpointercancel=stage.onlostpointercapture=()=>{if(grab)select(-1)};
    frame.onkeydown=e=>{
      if(!shade.hidden||photo||e.key==='Escape')return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault();history(!e.shiftKey);return;
      }
      if(e.key==='['||e.key===']'){
        if(!g.items.length)return;
        select((sel+(e.key===']'?1:sel===-1?0:-1)+g.items.length)%g.items.length);
        stage.focus();e.preventDefault();return;
      }
      if(document.activeElement!==stage&&buy<0&&!moving)return;
      if(e.key==='Enter'||e.key===' '){
        if(!preview)return;
        place(preview);stage.focus();e.preventDefault();return;
      }
      if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();refund();return}
      if(!e.key.startsWith('Arrow')||(!preview&&sel<0))return;
      const p=preview||g.items[sel],step=e.shiftKey?.05:.012;
      moving=sel>=0;
      aim({x:p.x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y:p.y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp'))});
      stage.focus();refresh();e.preventDefault();
    };
    frame.oncancel=e=>{
      if(!shade.hidden){e.preventDefault();closeJournal()}
      else if(photo){e.preventDefault();togglePhoto()}
      else if(moving||buy>=0){e.preventDefault();select(-1)}
    };
    const previous=document.body.style.overflow;
    frame.onclose=()=>{
      if(!active)return;
      active=false;cancelAnimationFrame(raf);clearTimeout(timer);
      document.body.style.overflow=previous;
      frame.remove();dialog=null;onReturn?.();
    };
    function render(now){
      if(!active)return;
      raf=requestAnimationFrame(render);
      if(!dirty&&now-last<(reduced?320:32))return;
      last=now;dirty=false;
      const r=stage.getBoundingClientRect();w=r.width;h=r.height;
      if(!w||!h)return;
      const ratio=Math.min(2,window.devicePixelRatio||1,2400/w);
      const sw=Math.round(w*ratio),sh=Math.round(h*ratio);
      if(stage.width!==sw||stage.height!==sh){stage.width=sw;stage.height=sh}
      c.setTransform(sw/w,0,0,sh/h,0,0);
      if(!reduced)stamp=now/1000;
      const items=moving&&preview?g.items.map((o,i)=>sel===i?preview:o):g.items;
      window.paintGrove(c,w,h,stamp,items,{selected:sel,preview:buy>=0?preview:null,night:g.night,season:g.season});
    }
    document.body.style.overflow='hidden';refresh();frame.showModal();render(performance.now());
  }
  window.Grove={init,award,open,label};
})();
