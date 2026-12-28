'use strict';
// Each botanical emblem is painted in local 100-unit coordinates and cached.
const palette = ['#ff4e6d','#fabe3b','#62e9ff','#80ec59','#c990ff','#fff1ca','#ed9561','#8df6cd'];
function paint(type){
 const surface=document.createElement('canvas');
 surface.width=surface.height=220;
 const c=surface.getContext('2d');
 c.scale(2.2,2.2); c.translate(50,50);
 const gold='#ffe4a0',rim='#412533';
 function grad(x,y,u,v,...stops){
   const f=c.createLinearGradient(x,y,u,v); stops.forEach((s,i)=>f.addColorStop(i/(stops.length-1),s)); return f
 }
 function p(path,color,stroke,w=1.5){
   const g=new Path2D(path);
   if(color){ c.fillStyle=color;c.fill(g) }
   if(stroke){ c.strokeStyle=stroke;c.lineWidth=w;c.stroke(g) }
 }
 function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
 function spin(n,off,cb){
    c.save(); c.rotate(off);
    for(let i=0;i<n;i++){ cb(i); c.rotate(2*Math.PI/n) }
    c.restore()
 }
 switch(type){
 case 0:
   spin(5,.64,()=>p('M0 0Q-30 -8 0 -45Q30 -8 0 0',grad(0,-45,0,0,'#ffb678','#bf2846','#57122f'),rim));
   spin(5,0,()=>{
     p('M0 6C-17 -5 -30 -35 -10 -40Q-5 -43 0 -37Q8 -45 15 -38C29 -23 10 5 0 6',grad(-10,-40,6,0,'#ffc399','#ff5054','#d90949','#760637'),'#7d1436');
     p('M-16 -23Q-18 -41 -4 -38Q-14 -34 -16 -23M9 -29Q10 -15 2 -9Q8 -22 9 -29','#ffd7a995');
   });
   spin(5,0,()=>{
     p('M-6 -15Q-12 -26 -7 -34M-2 -18L-1 -31M3 -13Q7 -20 7 -26',null,'#fda78e8a',.9);
     dot(-9,-32,1.35,'#fff6ed');
   });
   spin(5,.5,()=>p('M0 6Q-19 -5 -8 -21C-4 -26 0 -18 6 -21Q20 -18 0 6',grad(-6,-19,0,0,'#ff9978','#ee2846','#95082f'),'#b00d40',1));
   dot(0,0,10,'#7c1828');spin(8,0,()=>dot(0,-8,2.7,gold));dot(-1,-1,5,'#ffac24');dot(-2,-3,2,'#fffeca');
   break;
 case 1:
   spin(4,.78,()=>p('M0 0Q-18 -14 0 -42Q18 -14 0 0',grad(0,-42,0,-12,'#fff2a1','#ffa012','#c95803'),'#77370d'));
   spin(4,0,()=>{
     p('M-17 -16Q-6 -23 0 -46Q6 -23 17 -16L0 0Z',grad(-13,-30,10,-10,'#fffac3','#ffcc28','#ec690d'),'#a74b0b');
     p('M0 -43L0 -10L-13 -16Q-4 -25 0 -43','#fff1a8ac');
   });
   spin(8,0,()=>p('M0 -42L3 -31L0 -24L-1 -31Z','#fff7a586'));
   dot(0,0,17,'#a0400c');dot(0,0,15,gold);dot(0,0,13,'#c4710b');dot(-2,-2,10,'#ffbf1e');dot(-5,-6,5,'#fffaaa');
   break;
 case 2:
   p('M-4 -44C-8 -25 -34 -14 -34 9A34 34 0 0 0 34 9C33 -12 7 -25 3 -44Q0 -50 -4 -44',grad(-10,-34,18,38,'#c4ffff','#35dfff','#008ddd','#194492'),'#112e56',2.4);
   p('M0 -41Q-5 -28 -21 -12Q-44 20 -13 35Q-36 13 -15 -10Z','#e7ffffcb');
   p('M-17 27Q17 44 26 6Q35 40 -17 34Z','#4ee6ff');
   p('M-1 -24Q3 -9 14 2Q24 19 0 30Q-21 17 -13 2Z',grad(0,-24,0,30,'#1267b2','#1cb5fa','#abffff'));
   p('M0 -18Q2 -2 9 5Q17 16 0 23Z','#e4ffff8c');
   dot(-17,-2,5,'#fff');dot(-21,7,2.5,'#fff');
   break;
 case 3:
   p('M-28 30Q-54 -17 31 -39Q35 -38 35 -31Q48 45 -28 30Z',grad(-27,-27,22,32,'#f3fc91','#a1ea45','#1eba5b','#065840'),'#164735',2.5);
   p('M-30 30Q-13 22 33 -36Q14 1 32 4Q25 37 -30 30','#00573d63');
   p('M-31 13Q-31 -18 22 -33Q-18 -14 -31 13','#fff9c085');
   p('M-42 42Q10 -3 32 -36Q5 7 -37 45Z','#e8f48f','#3d912c',1);
   p('M-15 17Q-24 0 -16 -10Q-19 2 -12 13M0 1Q-8 -8 1 -21Q-3 -8 3 -3M-14 17Q4 18 17 11Q10 19 -17 21M1 2Q15 1 24 -7Q19 2 -3 6','#dff985');
   dot(-18,-8,3,'#ffffcd');dot(-22,-1,2,'#ffffcd');
   dot(12,21,6,'#043c387a');dot(12,20,5.3,'#d7fdb987');dot(11,18,2.4,'#ffffe4');dot(19,15,2,'#eaffe5');
   break;
 case 4:
   spin(3,Math.PI,()=>p('M0 0Q-20 -19 0 -43Q20 -19 0 0',grad(0,-42,0,-8,'#ffc7f4','#9658e0','#462087'),'#54236b'));
   spin(3,0,()=>{
    p('M0 9Q-19 3 -23 -25Q-11 -24 0 -45Q11 -24 23 -25Q19 3 0 9Z',grad(-12,-37,9,-2,'#ffddfc','#cb82fb','#8b39e0','#45186f'),'#63249c');
    p('M0 -41Q-6 -26 -18 -22Q-7 -20 0 -5M6 -27Q14 -21 19 -22Q17 -7 5 -4Q16 -16 6 -27','#ffe7ff95');
    p('M0 -26Q9 -9 0 -2Q-9 -9 0 -26','#7830c986');
    p('M0 -34Q-3 -26 0 -13Q3 -26 0 -34','#ffd5fe');dot(-11,-22,2.6,'#fff2fd');
   });
   spin(6,.5,()=>p('M0 4L-4 -4L0 -16L4 -4Z','#fbd5ff'));
   dot(0,0,7,'#ffc443');dot(-2,-2,3,'#fff');
   break;
 case 5:
   p('M15 -38C-21 -48 -53 -4 -28 27C-9 53 36 42 42 1C19 27 -21 0 15 -38Z',grad(-29,-35,19,33,'#fff8ce','#fffdff','#bac7cf','#fff1ab'),'#705140',2);
   p('M-21 -21Q-42 5 -17 28Q-33 10 -21 -21','#fff');
   p('M-2 -35Q-38 8 -1 31Q15 37 31 19Q-7 31 -15 -3Q-14 -20 -2 -35','#fff9ecaf');
   p('M-30 6L-25 3L-22 8L-26 14Z','#ecb656');dot(-22,19,1.7,'#c98e43');dot(-28,-3,1.7,'#c98e43');
   p('M18 -38Q17 -18 1 -19Q17 -18 18 1Q18 -18 34 -19Q18 -20 18 -38','#fff7cc');
   break;
 case 6:
   spin(4,0,()=>{p('M-27 -30L-30 -44L-21 -33Q2 -46 15 -30L28 -41L23 -26L42 -19Q24 -21 14 -24Q-6 -33 -27 -21L-39 -30Z',grad(0,-44,0,-22,'#ffdc90','#df804b','#6d252c'),'#371322',2)});
   break;
 case 7:
   spin(6,0,()=>p('M0 0Q-24 -20 0 -44Q24 -20 0 0',grad(0,-44,0,0,gold,'#72ffda','#158373'),'#114337'));
   dot(0,0,9,gold);break;
 }
 return surface
}
const emblems=palette.map((_,i)=>paint(i));
const icons=emblems.map(c=>c.toDataURL());

// Cache relief and translucency at the board's native resolution. No per-frame
// shadow blur is needed for the 49 moving tiles.
function surface2D(size, paintSurface){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 paintSurface(canvas.getContext('2d'));
 return canvas
}
const blossoms=emblems.map((gem,i)=>surface2D(164,c=>{
 const halo=c.createRadialGradient(82,80,6,82,80,81);
 halo.addColorStop(0,palette[i]+'50');halo.addColorStop(1,palette[i]+'00');
 c.fillStyle=halo;c.fillRect(0,0,164,164);
 c.shadowBlur=9;c.shadowOffsetY=6;c.shadowColor='#000f12db';
 c.drawImage(gem,22,22,120,120)
}));
const stonePath=new Path2D('M26 4H114Q136 4 136 26V114Q136 136 114 136H26Q4 136 4 114V26Q4 4 26 4Z');
const stones=[['#2b544e','#183f38','#10342f'],['#1f4344','#102f32','#0e2528'],['#763d40','#492734','#2e1729']].map(([a,b,d],i)=>surface2D(140,c=>{
 const jade=c.createLinearGradient(46,2,94,138);
 jade.addColorStop(0,a);jade.addColorStop(.36,b);jade.addColorStop(1,d);
 c.fillStyle='#061617';c.fillRect(0,0,140,140);
 c.fillStyle=jade;c.fill(stonePath);
 const edge=c.createLinearGradient(0,0,0,140);
 edge.addColorStop(0,i===2?'#eea364':'#98cab76e');edge.addColorStop(.5,i===2?'#92444a':'#5d8a704a');edge.addColorStop(1,'#021315');
 c.strokeStyle=edge;c.lineWidth=2;c.stroke(stonePath);
 c.fillStyle='#afffc209';c.fill(new Path2D('M6 57V24Q6 6 24 6H114Q130 6 134 22C76 12 70 48 6 57'));
 c.fillStyle='#04151430';c.fill(new Path2D('M6 109Q68 141 134 81V114Q134 134 114 134H26Q6 134 6 109'));
 c.translate(70,70);
 for(let k=0;k<4;k++){
  c.rotate(Math.PI/2);c.fillStyle='#d5bb7288';
  c.fill(new Path2D('M70 57L75 70L70 83L65 70Z'));
  c.fillStyle='#e2e8bc4d';
  c.fill(new Path2D('M45 59Q57 54 59 43Q63 59 45 59'))
 }
}));
const sparkle=new Path2D('M0 -1Q.1 -.13 .85 0Q.1 .13 0 1Q-.1 .13 -.85 0Q-.1 -.13 0 -1');
const petal=new Path2D('M-1 0Q-.5 -.96 .98 -.31Q.58 .73 -1 0');
const aura=surface2D(180,c=>{
 const g=c.createRadialGradient(90,90,8,90,90,90);
 g.addColorStop(0,'#ffe57b00');g.addColorStop(.68,'#ffb52e60');g.addColorStop(1,'#ffa42400');
 c.fillStyle=g;c.fillRect(0,0,180,180);
 c.translate(90,90);
 c.beginPath();c.arc(0,0,61,0,Math.PI*2);
 c.lineWidth=3;c.strokeStyle='#ffcb69';c.stroke();
 c.beginPath();c.arc(0,0,57,0,Math.PI*2);c.lineWidth=1;c.strokeStyle='#fff9b4';c.stroke();
 for(let a=0;a<8;a++){
  c.rotate(Math.PI/4);c.fillStyle='#fff1ab';c.fill(new Path2D('M0 -68L4 -61L0 -54L-4 -61Z'))
 }
});
