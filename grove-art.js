/* Painted scenes and light for the garden. All placement data is relative to the
 * canvas. Depth follows a plant's roots, not the top of its crown. */
(() => {
  'use strict';
  const {min,max,sin,cos,abs,PI,floor}=Math, TAU=2*PI;
  const clamp=(n,a,b)=>max(a,min(b,n)), fract=x=>x-floor(x);
  const height=[.425,.398,.424,.167,.147,.118,.185,.126,.184,.174,.32,.352,.19,.099,.074,.121];
  const width=[.25,.25,.25,.124,.153,.089,.092,.10,.245,.088,.192,.267,.123,.092,.055,.119];
  const contact=[.35,.37,.45,.68,.78,.70,.65,.78,.92,.72,.95,.81,.56,.67,.67,.45];
  const src=k=>'g'+k+'.webp';
  const layers=new Map();
  function paper(w,h){
    const l=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    l.width=w;l.height=h;return l.getContext('2d',{willReadFrequently:true});
  }
  function acquire(k){
    if(layers.has(k))return layers.get(k);
    const im=new Image(),a={im,k,ready:false};
    layers.set(k,a);
    im.onload=()=>{
      const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height;
      if(!W||!H)return;
      // Ignore transparent padding when anchoring the artwork. This mask is
      // also used for picking through leaves, archways and empty corners.
      let l=W,r=0,t=H,b=0;
      if(k>=0)try{
        const pix=paper(W,H);
        pix.drawImage(im,0,0);
        const rgba=pix.getImageData(0,0,W,H),data=rgba.data,m=new Uint8Array(W*H);
        for(let i=0;i<W*H;i++){
          // Remove the soft sheet halo while preserving antialiased edges.
          const value=data[i*4+3];
          const alpha=value<170?max(0,(value-74)*1.77):value;
          data[i*4+3]=m[i]=alpha;
          if(alpha<40)continue;
          const x=i%W,y=floor(i/W);
          l=min(x,l);t=min(y,t);r=max(r,x);b=max(b,y);
        }
        pix.putImageData(rgba,0,0);
        a.mask=m;a.im=pix.canvas;
      }catch{} // file: URLs may not allow readback. Drawing still works.
      if(r<=l||b<=t){l=t=0;r=W-1;b=H-1}
      Object.assign(a,{W,H,l,t,w:r-l+1,h:b-t+1,ready:true});
    };
    im.src=k<0?'meadow.webp':src(k);
    return a;
  }
  // Spring uses the original colours. Compute other palettes once, retaining
  // all the detail in the painted ground, leaves and figures.
  function colour(a,season,night){
    if(!season&&!night)return a.im;
    const id=season+(night?4:0);
    if(a.variant===id)return a.canvas;
    const d=min(1,(a.k<0?1500:560)/max(a.W,a.H));
    const W=Math.round(a.W*d),H=Math.round(a.H*d),c=paper(W,H);
    c.drawImage(a.im,0,0,W,H);
    try{
      const data=c.getImageData(0,0,W,H),p=data.data;
      const greenery=a.k<9||a.k===10||a.k===11;
      for(let j=0;j<p.length;j+=4){
        if(!p[j+3])continue;
        let r=p[j],g=p[j+1],b=p[j+2];
        const light=.28*r+.57*g+.15*b;
        const leaf=greenery?clamp((g-.66*r-.33*b+5)/30,0,1)*clamp((g-b+8)/24,0,1):0;
        if(season===1){
          r*=1.02-.08*leaf;g*=1.04+.018*leaf;b=b*.93+leaf*8;
        }else if(season===2){
          const warm=leaf*clamp(light/94,.23,1)*(a.k<0?.85:1);
          r+=warm*(g*1.18-r+36)+light*.055;
          g*=1-.21*warm;b*=.91-.33*warm;
        }else if(season===3){
          const y=floor(j*.25/W)/H;
          const ground=a.k<0?clamp((y-.24)*4,0,1):0;
          const snow=clamp(leaf*.72+ground*.42,0,.92)*clamp(light/106,.08,1);
          r=.59*r+.24*light+snow*98;
          g=.49*g+.42*light+snow*108;
          b=.52*b+.5*light+snow*119+8;
        }
        if(night){
          const light=.3*r+.55*g+.15*b;
          const warm=(a.k===11||a.k===9||a.k===3)?clamp((r-g)/45,0,1)*clamp((g-62)/82,0,1)*(a.k===9?1:.53):0;
          r=r*(.17+.75*warm)+light*.04;
          g=g*(.24+.61*warm)+light*.13+3;
          b=.26*b+.36*light+15;
        }
        p[j]=r;p[j+1]=g;p[j+2]=b;
      }
      c.putImageData(data,0,0);
    }catch{
      c.globalCompositeOperation='source-atop';
      c.fillStyle=night?'#0615369e':['#ffffff00','#ffc05d16','#e7701b4a','#c5e7ff59'][season];
      c.fillRect(0,0,W,H);
    }
    a.variant=id;a.canvas=c.canvas;return a.canvas;
  }
  function footprint(v,w,h){
    const k=v.kind,a=acquire(k),ratio=a.ready?a.w/a.h:width[k]*w/(height[k]*h);
    const depth=.16+v.y*1.49;
    const scale=min(height[k]*h,width[k]*w/ratio)*depth;
    const x=v.x*w,y=v.y*h;
    return {a,k,x,y,W:scale*ratio,H:scale,flip:!!v.flip};
  }
  function order(items){
    return items.map((item,i)=>i).sort((a,b)=>
      (items[a].kind===8?-1:items[a].y)-(items[b].kind===8?-1:items[b].y)||a-b);
  }
  function hit(items,px,py,w,h){
    let fallback=-1,best=Infinity;
    for(const i of order(items).reverse()){
      const {x,y,W,H,a,flip}=footprint(items[i],w,h);
      const u=(px-x)*(flip?-1:1)/W+.5,v=1+(py-y)/H;
      if(u>=0&&u<1&&v>=0&&v<1&&(!a.mask||a.mask[(a.t+floor(v*a.h))*a.W+a.l+floor(u*a.w)]>32))return i;
      const d=Math.hypot((px-x)*.84,py-y);
      const center=Math.hypot(px-x,py-y+H*.47);
      const near=min(d,center);
      if(near<best&&(d<11||min(W,H)<36&&center<17)){fallback=i;best=near}
    }
    return fallback;
  }
  function ellipse(c,x,y,rx,ry,col,weight=0,tilt=0){
    c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,TAU);
    if(weight){c.lineWidth=weight;c.strokeStyle=col;c.stroke()}
    else {c.fillStyle=col;c.fill()}
  }
  function mist(c,x,y,rx,ry,col,opacity,angle=0){
    if(!rx||!ry||opacity<=0)return;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(1,ry/rx);
    const g=c.createRadialGradient(0,0,0,0,0,rx);
    g.addColorStop(0,col);g.addColorStop(.52,col+'5b');g.addColorStop(1,col+'00');
    c.globalAlpha*=opacity;c.fillStyle=g;c.fillRect(-rx,-rx,2*rx,2*rx);c.restore();
  }
  function light(c,x,y,r,col,a){
    c.save();c.globalCompositeOperation='lighter';
    mist(c,x,y,r,r,col,a*.54);mist(c,x,y,r*.25,r*.25,col,a*.75);
    c.globalAlpha*=a;ellipse(c,x,y,max(1,r*.057),max(1,r*.069),'#fff5b1');c.restore();
  }
  function shadow(c,o,night){
    const {x,y,W,H,k}=o;
    const ink=night?'#01081c':'#100f06';
    const base=contact[k]*W;
    if(k===10){
      for(const d of [-1,1]){
        mist(c,x+d*W*.33,y-H*.02,W*.29,H*.09,ink,.68);
        mist(c,x+d*W*.33+H*.2,y,H*.43,H*.073,ink,.39);
      }
      return;
    }
    if(k!==8)mist(c,x+.19*H,y+.014*H,max(base*.87,H*.46),min(H*.14,base*.25),ink,k===15?.17:.38,-.045);
    mist(c,x,y-H*.02,base*.79,max(2,base*.135),ink,k===15?.14:.64);
    if(k!==15)mist(c,x,y-H*.024,base*.58,max(2,base*.066),ink,.69);
  }
  function ring(c,x,y,rx,ry,t,preview){
    c.save();
    ellipse(c,x,y,rx,ry,'#09291fb0',3.3);
    const col=preview?'#b5ffe1':'#ffe396';
    c.setLineDash([5,4]);c.lineDashOffset=-t*12;
    ellipse(c,x,y,rx,ry,col,1.8);
    c.setLineDash([]);
    for(const d of [-1,1]){
      const X=x+d*rx;
      c.beginPath();c.moveTo(X,y-4);c.lineTo(X+3,y);c.lineTo(X,y+4);c.lineTo(X-3,y);c.closePath();
      c.fillStyle=col;c.fill();
    }
    c.restore();
  }
  function drawPlant(c,o,t,season,night,selected,preview){
    const {a,x,y,k,W,H,flip}=o;
    const phase=x*.043+y*.078+k;
    const wind=sin(t*.72+phase)+.35*sin(t*1.8+phase*.47);
    const plants=k<8;
    const animal=k>=12;
    const breathing=animal?sin(t*(k===12?1.9:k===13?2.45:3.88)+phase):0;
    const hop=k===14?H*.105*pow4(max(0,sin(t*.9+phase)))*abs(sin(t*4.5+phase)):0;
    const sway=plants?wind*(k<3?.007:k===3?.003:.019):0;
    const bird=k===15?sin(t*1.44+phase):0;
    if(selected||preview)ring(c,x,y,max(15,W*contact[k]*.7),max(6,H*.089),t,preview);
    if(!a.ready)return;
    const im=colour(a,season,night);
    c.save();
    c.translate(x+bird*W*.047,y-hop+bird*H*.044);
    c.scale(flip?-1:1,1+breathing*.012);
    c.rotate(sway+bird*.082);
    if(preview)c.globalAlpha=.72;
    if(selected||preview){
      c.shadowColor=preview?'#adffcf':'#ffdf89';
      c.shadowBlur=10;
    }
    const draw=()=>c.drawImage(im,a.l*im.width/a.W,a.t*im.height/a.H,a.w*im.width/a.W,a.h*im.height/a.H,-W*.5,-H,W,H);
    if(k===15){
      // Separate the two swallows along the open diagonal between them.
      for(const side of [-1,1]){
        c.save();c.translate(W*.027*side*cos(phase+t*2),H*.053*sin(phase+t*3.4+side*2));
        c.beginPath();c.moveTo(-W*.5,-H*.32);c.lineTo(-W*.18,-H*.39);
        c.lineTo(W*.033,-H*.58);c.lineTo(W*.5,-H*.74);
        const edge=side<0?-H:0;
        c.lineTo(W*.5,edge);c.lineTo(-W*.5,edge);c.closePath();c.clip();draw();c.restore();
      }
    }else draw();
    c.shadowBlur=0;
    if(k===8){
      c.save();
      for(let j=0;j<3;j++){
        const q=fract(t*.32+phase+j/3);
        c.globalAlpha*=1-q;
        ellipse(c,W*(.064*sin(phase+j)),-H*(.41+.13*j),W*(.01+.12*q),H*(.009+.066*q),night?'#91ebffaa':'#fff4cbbc',.85);
        c.globalAlpha=preview?.72:1;
      }
      c.restore();
      mist(c,-W*.07,-H*.5,W*.17,H*.19,'#9bfff2',.18+.08*sin(t*2+phase));
    }
    if(k===9||k===11||k===3&&night){
      const fw=.87+.064*sin(t*3+phase)+.06*cos(t*7.2);
      if(k===9){
        light(c,0,-H*.55,H*.47,'#ff9944',fw*(night?1:.45));
        mist(c,0,0,H*.82,H*.22,'#ffbc4c',night?.37:.11);
      }
      if(k===11){
        for(const [x,y] of [[-.24,.34],[.27,.34],[.023,.298],[-.136,.728],[.302,.61]]){
          light(c,W*x,-H*y,H*.165,'#ff983e',fw*(night?.83:.22));
        }
        mist(c,0,-H*.22,W*.41,H*.24,'#ffa54e',night?.25:.085);
        for(let i=0;i<6;i++){
          const q=fract(t*.26+phase+i/6);
          const drift=q*(.15+.064*sin(t+q*7));
          const d=W*(.043+.107*q);
          mist(c,W*(.269+drift),-H*(.978+q*.5),d,d,'#e1ebdd',(season===3?.34:.2)*sin(q*PI));
        }
      }
      if(k===3)mist(c,0,-H*.57,W*.6,H*.7,'#ff6935',fw*.17);
    }
    c.restore();
  }
  const pow4=n=>n*n*n*n;
  function butterfly(c,x,y,r,t,col){
    c.save();c.translate(x,y);c.rotate(.56*sin(t*.4));
    const w=r*(.12+.88*abs(sin(t*7.5)));
    for(const d of [-1,1]){
      ellipse(c,d*w*.5,-r*.22,w*.66,r*.55,col,0,-d*.57);
      ellipse(c,d*w*.42,r*.37,w*.45,r*.34,col,0,d*.51);
    }
    ellipse(c,0,0,r*.087,r*.51,'#2c1e19');c.restore();
  }
  function air(c,w,h,t,s,n){
    const scale=max(.48,min(1.45,h/480));
    if(!n&&s<3){
      for(let j=0;j<4;j++){
        const a=t*.61+j*6.92;
        butterfly(c,w*(.48+.38*sin(a*.4+j)+.041*sin(a*1.62)),h*(.54+.15*cos(a*.82)+.046*sin(a*2.7)),scale*(4+j*.48),t+j,j%2?'#ffe6b4':'#81edd7');
      }
    }
    const flecks=s===3?116:s===1?28:43;
    for(let i=0;i<flecks;i++){
      const v=fract(i*.618+2.31),a=t*(.38+.43*v)+13.09*i;
      const q=fract(i*.3743+.0641*t*(.24+v));
      const x=w*fract(i*.27877+t*.012+.039*sin(a)+.11*q),y=q*h;
      const r=scale*(.44+v*(s===0?2.51:s===2?3.12:1.55));
      c.globalAlpha=sin(q*PI)*(.24+.54*v)*(n?.59:1);
      const col=[i%2?'#ffced2':'#ffe8d9','#ffe691',i%3?'#ffc363':'#bd6621','#e6fbff'][s];
      ellipse(c,x,y,r,s===3?r:r*(.14+.41*abs(sin(a))),col,0,a);
    }
    c.globalAlpha=1;
    c.globalCompositeOperation='lighter';
    for(let i=0;i<(n?52:21);i++){
      const a=i*53.89+t*.61;
      const x=w*(.077+.85*fract(.65+i*.5372)+.052*sin(a*.51)),y=h*(.2+.65*fract(i*.17841)+.082*cos(a*.74));
      const b=pow4(.5+.5*cos(a*(2+i%4*.19)));
      const r=scale*(.85+.9*fract(i*.79));
      if(b>.05)mist(c,x,y,r*9,r*9,i%4?'#efaa43':'#85fef1',b*(n?.66:.29));
      c.globalAlpha=.04+.86*b;
      ellipse(c,x,y,r,r,i%4?'#fff39c':'#9affe7');
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
  window.groveThumb=src;
  window.groveHit=hit;
  window.paintGrove=function(c,w,h,t,items,opts={}){
    if(!(w>0&&h>0))return;
    const season=clamp(opts.season|0,0,3),night=!!opts.night;
    const back=acquire(-1);
    c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
    if(back.ready){
      const im=colour(back,season,night);
      const scale=max(w/im.width,h/im.height);
      c.drawImage(im,(w-im.width*scale)*.5,(h-im.height*scale)*.5,im.width*scale,im.height*scale);
    }else{
      c.fillStyle='#10231d';c.fillRect(0,0,w,h);
    }
    const layers=order(items).map(i=>({...footprint(items[i],w,h),selected:i===opts.selected}));
    if(opts.preview)layers.push({...footprint(opts.preview,w,h),preview:true});
    for(const o of layers)if(!o.preview)shadow(c,o,night);
    for(const o of layers)drawPlant(c,o,t,season,night,o.selected,o.preview);
    mist(c,w*(.36+.2*cos(t*.093)),h*.31,w*.54,h*.116,night?'#78d2fb':'#ffeeb9',.076);
    air(c,w,h,t,season,night);
    c.restore();
  };
})();
