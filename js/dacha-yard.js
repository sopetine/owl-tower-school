// На участке пальцем трогают сами предметы. У каждого ребёнка своё лето.
import { clamp, damp, rnd, V3 } from './core/engine.js';
import { lift } from './core/round.js';
import { P, save } from './core/save.js';
import { clay, LOW } from './core/clay.js';
import { GLOW, RING, STAR, HEART, SMOKE, LEAF } from './core/fx.js';
import { sfx } from './core/sound.js';
import { GEAR, track as flightPath, trip } from './antalya-life.js';
import { guest } from './dacha-summer.js';
import { SEA_Y } from './antalya.js';
import { FUN, D2, LR, Q, PI, RAIN, WOOD, NIL, round, yes } from './dacha-life.js';

const cream='#fff2ce', green=['#267448','#b6db4a'], red=['#bc2d4b','#ff6949'], gold=['#cc7222','#ffda5f'], blue=['#226f92','#77eddf'];
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const xy=(n,cols,step)=>row(n,i=>[(i%cols-(cols-1)/2)*step,0,(Math.floor(i/cols)-(n/cols-1)/2)*step]);
const summer=()=>P.summer??={beds:[1,2,3,0,0,0],table:0,plots:[2,0,4,2,0,3,0,1,0,0,0,0]};
const preserve=(q,W,i,c)=>{save(); sfx.tap(); W.puff(q.s[i].position,.8,[cream,c],STAR,6);};

export function cottageTap(Y,x,y) {
  const W=Y.wonders;
  if(!W.woods.here || Y.ride || W.trip || W.aura?.K.gear) return false;
  let best=28, hit, slot;
  for(const q of W.list) {
    if(!q.K.targets || D2(q,Y.pos)>9) continue;
    q.K.targets.forEach((h,i)=>{
      const a=q.s[i].position, p=Y.screen(V3(a.x,h,a.z));
      if(p.z>1 || p.z< -1) return;
      const d=Math.hypot(p.x-x,p.y-y);
      if(d<best) {best=d;hit=q;slot=i;}
    });
  }
  if(hit) { hit.K.press(hit,W,slot); return true; }
  // Утята подплывают к кругам на воде с западной стороны мостков.
  if(Math.hypot(Y.pos.x-396,Y.pos.z+73)>22) return false;
  const ray=Y.aim(x,y).ray;
  if(ray.direction.y>=0) return false;
  const g=ray.at((SEA_Y-ray.origin.y)/ray.direction.y,V3());
  if(g.x>385 && g.x<401.5 && g.z< -64 && g.z> -81 && lift(g.x,g.z)<SEA_Y && D2(g,Y.pos)<16) {
    W.woods.ripple={x:g.x,z:Math.min(-69.8,g.z),left:9};
    Y.sparks.add(g.x,SEA_Y-lift(g.x,g.z)+.1,g.z,{kind:RING,size:1.4,life:1,color:cream});
    sfx.plop(); return true;
  }
  return false;
}

const leaves=LR.map(k=>['ball',green,k*.21,.46,.06,[.3,.084,.16],[0,k*.48,k*.45]]);
const stem=[['tube',green,0,.55,0,[.045,1.1,.045]],...leaves];
const bloom=(size,c)=>[...round(12,(i,a)=>[['ball',c,Math.sin(a)*size,1.12+Math.cos(a)*size,0,[size*.4,size*.73,.075],[0,0,-a]]]),
  ['ball',c===gold?'#7d3b22':gold,0,1.12,.055,[size*.81,size*.81,.13]]];
const crops=[
  [...leaves,['ball','#e6bd70',0,.3,0,.11]],
  [...leaves,...round(5,(i,a)=>[['drop',red,.34*Math.cos(a),.49+.21*(i%2),.35*Math.sin(a),[.19,.24,.19],[PI,0,.2]],
    ['half',green,.34*Math.cos(a),.69+.21*(i%2),.35*Math.sin(a),[.14,.07,.14]]])],
  [...stem,...bloom(.38,gold)],
  [...stem,...bloom(.27,cream),...LR.flatMap(k=>[...stem,...bloom(.2,cream)].map(([s,c,x,y,z,r,a])=>[s,c,x+.39*k,y*.73,z+.23,r,a]))]
];
const bed=[['slab',['#512b23','#8a4c2b'],0,.09,0,[1.93,.27,1.93]],...LR.flatMap(k=>[
  ['slab',WOOD,k*.97,.17,0,[.11,.42,2.03]],['slab',WOOD,0,.17,k*.97,[1.94,.42,.11]]]),
  ...row(4,i=>['ball','#9d6040',i*.46-.69,.2,0,[.19,.1,.86]])];
const beds=xy(6,3,2.18);
const barrel=[['tube',blue,0,.79,0,[.74,1.6,.74]],['disc','#c6ffff',0,1.59,0,[.68,.05,.68]],
  ...[.21,1.35,1.6].map(y=>['thin',cream,0,y,0,[.74,.74,.85],[Q,0,0]]),
  ['tube',gold,-.67,1.14,0,[.09,.98,.09],[0,0,Q]],['drop','#50caff',-1.13,.89,0,[.14,.2,.14]]];
function water(q,W) {
  const b=summer().beds;
  if(!b.some(v=>v>0 && v<4)) return;
  for(let i=0;i<b.length;i++) if(b[i] && b[i]<4) b[i]+=3;
  q.shower=D2(q,W.Y.pos)<18?2:0; save();
  if(D2(q,W.Y.pos)<9) sfx.plop();
}
FUN.push({id:'s_garden',name:'Мой огород',at:[[374.7,38,0]],r:0,clear:5.8,onRain:water,
  tip:'Трогай грядки, чтобы выбрать ростки. Синяя бочка их польёт!',
  p:beds.flatMap(([x,,z])=>bed.map(([s,c,u,y,v,r])=>[s,c,u+x,y,z+v,r])),
  sub:[...beds.map(([x,,z])=>[crops[0],[x,.28,z]]),[barrel,[3.7,0,-1.45]]],targets:[.8,.8,.8,.8,.8,.8,1.1],
  press(q,W,i) {
    if(i===6) { water(q,W); return; }
    const S=summer(),v=S.beds[i];
    if(v>3) {
      const first=!(S.table&(1<<(v-4)));
      S.table|=1<<(v-4); S.beds[i]=0;
      if(first) W.Y.onJoy?.(['Земляника к чаю! Беги к крыльцу.','Подсолнух для веранды!','Ромашки для вазы у дома!'][v-4]);
    } else { S.beds[i]=(v+1)%4; q.seedTime=1.8; }
    preserve(q,W,i,'#a1ee48');
  },
  live(q,W,dt,t,d) {
    if(W.woods.raining && q.seedTime>0 && (q.seedTime-=dt)<=0) water(q,W);
    if(d>22) { for(const o of q.s) o.visible=false; return; }
    if(d<6 && !W.trip) W.met(q.K);
    const S=summer();
    q.shower=Math.max(0,(q.shower||0)-dt);
    S.beds.forEach((v,i)=>{
      const o=q.s[i], k=v>3?v-3:v;
      o.geometry=crops[k].geo??=(k?clay(crops[k],LOW):q.K.sg[0]);
      o.scale.setScalar(damp(o.scale.x,v>3?1.24:v?.68:.38,4,dt));
      o.rotation.z=Math.sin(t*2+i)*.09*W.woods.breeze;
      const p=o.position;
      if(q.shower && Math.random()<dt*14) W.Y.sparks.add(p.x+rnd(-.55,.55),2.4,p.z+rnd(-.55,.55),{kind:GLOW,vy:-3.6,color:'#94faff',life:.6,size:.24});
      if(v>3 && Math.random()<dt*1.6) W.Y.sparks.add(p.x+.38,1.34,p.z,{kind:STAR,vy:.51,size:.22,life:.9,color:cream});
    });
  }
});

// Чаепитие у крыльца. Собранные цветы и ягоды остаются на столе.
const tray=[['slab',WOOD,0,.55,0,[3,.18,1.85]],...LR.flatMap(k=>[
  ['slab',WOOD,k*1.24,.23,0,[.14,.62,1.6]],['slab',WOOD,k*1.88,.32,0,[.52,.19,1.8]],
  ...LR.map(s=>['slab',WOOD,k*1.88,.16,s*.65,[.36,.4,.21]])]),
  ...row(60,i=>['slab',(i+Math.floor(i/10))%2?cream:'#d6464c',i%10*.3-1.35,.65,Math.floor(i/10)*.3-.75,[.301,.05,.301]]),
  ['cup',blue,0,.93,-.58,[.24,.52,.24]],['ball',gold,-1,1.1,0,[.34,.4,.34]],['tube',gold,-1,1.25,0,[.13,.98,.13]],
  ...LR.flatMap(k=>[['ring',gold,-1+k*.29,1.12,0,[.14,.17,.23]],['cup',cream,k*.61,.8,.48,[.15,.23,.15]],
    ['ring',cream,k*.61+.16,.8,.48,[.065,.08,.15]],['disc','#ac4927',k*.61,.915,.48,[.13,.02,.13]]]),
  ['disc',cream,1,.7,-.1,[.41,.055,.41]],...row(3,i=>['disc',gold,1,.77+i*.09,-.1,[.35,.09,.35]])];
FUN.push({id:'s_tea',name:'Чай на веранде',at:[[371.5,24,0]],clear:2.6,r:1.8,T:6,cool:8,tip:'На грядках за спиной вырастут ягоды и букет!',
  p:tray,sub:[[crops[1],[0,.62,.23]],[crops[2],[-.16,.97,-.58]],[crops[3],[.16,.88,-.54]],
    ...LR.map(k=>[guest(k+3),[k*1.93,.4,0],-k*1.32])],
  go(q,W) {
    const S=summer();
    if(S.table===7 && !S.feast) { S.feast=true; save(); yes(q,W,'Ягоды и весь букет! Зовём всех к чаю!'); }
    else { sfx.plop(); W.Y.hero.face('joy',2); }
  },
  live(q,W,dt,t,d) {
    q.s.forEach((o,i)=>{
      if(i<3) {o.visible=!!(summer().table&(1<<i));o.scale.setScalar(i===1?.87:.65);o.rotation.z=i===1?.32:-.3;}
      else {o.visible=!!summer().feast; o.position.y=.4+q.k*.32*Math.abs(Math.sin(5*t+i)); o.rotation.x=.12*Math.sin(t*2+i);}
    });
    if(d<14 && Math.random()<dt*3) W.Y.sparks.add(q.x-1,1.8,q.z,{kind:SMOKE,vy:.57,vx:.12,life:1.46,size:.23,color:cream});
    if(q.k>0 && Math.random()<dt*5) W.Y.sparks.add(q.x+rnd(-1.3,1.3),1.3,q.z,{kind:HEART,vy:.96,life:1.77,size:.33,color:'#ff9f8a'});
  }
});

// Цветной ветрячок переводит часы без меню.
const spinner=round(7,(i,a)=>[['cone',RAIN[i],.52*Math.sin(a),.52*Math.cos(a),0,[.35,.87,.12],[.3,0,PI-a]]]).concat([['ball',gold,0,0,.14,.2]]);
FUN.push({id:'s_weather',name:'Ветер перемен',tip:'Коснись вертушки, чтобы сменить погоду и время суток!',at:[[377.7,23.6,0]],clear:1,r:0,
  p:[['tube',WOOD,0,1.05,0,[.081,2.15,.081]],['cup',blue,0,.29,0,[.42,.69,.42]],...leaves],
  sub:[[spinner,[0,2.04,0]]],targets:[2.04],
  press(q,W) {
    const D=W.woods;
    D.time=[60,96,121,181].find(n=>n>D.time+.1)??0;
    D.sound=0; q.spin=2; sfx.whoosh();
    W.puff(q,2,RAIN,LEAF,12);
  },
  live(q,W,dt,t,d) {
    q.spin=Math.max(0,(q.spin||0)-dt);q.s[0].rotation.z-=dt*(.4+W.woods.breeze*3+q.spin*5);
    if(d<4.7 && !W.trip) W.met(q.K);
  }
});

// Макет в соснах. Станция в любом ряду даёт остановку на ближайшей стороне овала.
const lots=xy(12,4,1.86);
const base=['slab',['#ab774c','#ebbe88'],0,.08,0,[1.74,.23,1.74]];
const cabin=(c,station)=>[['box',WOOD,0,.56,0,[1.18,.88,1]],...LR.flatMap(k=>[
  ['slab',c,k*.36,1.2,0,[.96,.14,1.34],[0,0,-k*.65]],
  ['slab',cream,k*.37,.66,.515,[.29,.32,.06]],['slab','#ffb63f',k*.37,.66,.55,[.22,.25,.04]]]),
  ['slab',c,0,.49,.52,[.34,.64,.08]],['slab',WOOD,0,1.09,0,[.61,.61,.94],[0,0,PI/4]],
  ...(station?[['disc',cream,0,1.16,.55,[.25,.06,.25],[Q,0,0]],['slab','#263344',0,1.23,.59,[.04,.15,.04]],['slab','#263344',.053,1.16,.59,[.13,.04,.04]]]:
    [['slab',red,-.4,1.39,-.26,[.22,.55,.22]]])];
const models=[
  [['slab',cream,0,.21,0,[.6,.06,.12]],['slab',cream,0,.21,0,[.12,.06,.6]]],
  cabin(red,false),
  [['tube',WOOD,0,.5,0,[.13,.85,.13]],...row(3,i=>['cone',green,0,.94+i*.44,0,[.77-.15*i,1.22,.77-.15*i]])],
  [['disc',blue,0,.23,0,[.69,.12,.7]],...round(7,(i,a)=>[['low',i%2?cream:green,.66*Math.sin(a),.27,.66*Math.cos(a),[.14,.11,.18]]]),['half',cream,0,.31,0,[.22,.12,.34]],['ball',gold,0,.48,.23,.13]],
  cabin(blue,true),
  [['tube',cream,0,.94,0,[.5,1.59,.5]],['cone',red,0,1.98,0,[.68,.85,.68]],['tube',WOOD,0,2.46,0,[.034,.62,.034]],['cone',gold,.23,2.61,0,[.14,.47,.065],[0,0,-Q]],['slab',blue,0,.55,.49,[.46,.76,.09]]]
].map(parts=>[base,...parts]);
const rail=a=>[5.78*Math.sin(a),.13,4.68*Math.cos(a)];
const track=round(54,(i,a)=>{
  const [x,y,z]=rail(a);
  return [['slab',WOOD,x,y-.04,z,[.19,.12,.86],[0,a,0]],...LR.map(k=>['slab','#53424d',x+k*.23*Math.sin(a),y+.02,z+k*.23*Math.cos(a),[.72,.09,.07],[0,Math.atan2(4.68*Math.sin(a),5.78*Math.cos(a)),0]])];
});
const wheels=LR.flatMap(k=>LR.map(j=>['tube','#38344b',k*.32,.21,j*.34,[.19,.12,.19],[0,0,Q]]));
const engine=[...wheels,['slab',red,0,.36,0,[.78,.17,1.4]],['tube',blue,0,.66,.24,[.32,.89,.32],[Q,0,0]],['cup','#393656',0,1,.45,[.15,.52,.15]],['box',red,0,.73,-.43,[.74,.95,.53]],['slab',cream,0,1.24,-.43,[.91,.1,.76]],['ball',gold,0,.67,.68,.15]];
const car=[...wheels,['box',gold,0,.48,0,[.76,.42,1.21]],...LR.map(k=>['ball',k>0?red:green,0,.77,k*.26,.28])];
const stops=lots.map(([x,,z])=>(Math.atan2(x/5.78,z/4.68)+2*PI)%(2*PI));
FUN.push({id:'s_town',name:'Моя деревня',at:[[390,-31,0]],r:0,clear:7,tip:'Трогай квадраты. У синего вокзала с часами поезд остановится!',
  p:track,sub:[...lots.map(v=>[models[0],v]),[engine,[0,.19,0]],[car,[0,.19,0]]],targets:lots.map(()=>.62),
  press(q,W,i) {
    const S=summer();
    S.plots[i]=(S.plots[i]+1)%models.length;
    q.s[i].scale.setScalar(.32); preserve(q,W,i,'#ffaf45');
    if(!S.town && S.plots.every(Boolean)) { S.town=true; save(); yes(q,W,'Застроена вся поляна! Теперь можно всё поменять.'); }
  },
  live(q,W,dt,t,d) {
    if(d<7.6 && !W.trip) W.met(q.K);
    if(d>25) { for(const o of q.s) o.visible=false; q.o.visible=false; return; }
    const S=summer(), a=q.n;
    q.stop=Math.max(0,(q.stop||0)-dt);
    const step=q.stop?0:dt*.56;
    S.plots.forEach((v,i)=>{
      const o=q.s[i],parts=models[v];
      o.geometry=parts.geo??=(v?clay(parts,LOW):q.K.sg[0]);
      o.scale.setScalar(damp(o.scale.x,1,9,dt));
      if(v===4 && (stops[i]-a+2*PI)%(2*PI)<step) {
        q.stop=2; if(d<10) {sfx.dong(1); W.puff(o.position,1.7,[cream,'#ffe56b'],STAR,6);}
      }
    });
    q.n=(a+step)%(PI*2);
    for(let j=0;j<2;j++) {
      const b=q.n-j*.29, o=q.s[12+j],[x,y,z]=rail(b);
      o.position.set(q.x+x,y+.05,q.z+z); o.rotation.y=Math.atan2(5.78*Math.cos(b),-4.68*Math.sin(b));
      if(!j && d<17 && Math.random()<dt*6) W.Y.sparks.add(q.x+x,1.4,q.z+z,{kind:SMOKE,vy:1.04,vx:-.16,life:1.1,color:cream,size:.34});
    }
  }
});

// У кувшинок. За мамой каждый утёнок поворачивает чуть позже предыдущего.
const duck=(c,b)=>[
  ['ball',c,0,.19,0,[.31,.26,.51]],['cone',b,0,.31,-.45,[.18,.4,.19],[-1.16,0,0]],
  ['ball',b,0,.5,.31,[.25,.26,.26]],['ball',gold,0,.46,.58,[.15,.055,.15]],
  ...LR.flatMap(k=>[['ball',b,k*.25,.23,-.11,[.11,.18,.33],[.28,0,0]],['ball','#39283a',k*.165,.56,.49,.046],['ball',cream,k*.172,.578,.521,.015]])
];
const lily=[['disc',green,0,0,0,[.65,.05,.54]],['disc',green,.55,-.01,.44,[.41,.04,.36]],
  ...round(9,(i,a)=>[['ball',i%2?cream:['#d44b88','#ffe6f8'],Math.sin(a)*.26,.12,Math.cos(a)*.26,[.13,.1,.27],[-.4,a,0]]]),
  ['half',gold,0,.21,0,[.14,.13,.14]]];
const pads=[[396,-71],[392,-74],[400,-76]];
FUN.push({id:'s_ducks',name:'Утиная заводь',tip:'Коснись воды у кувшинок. Проведи утят ко всем трём цветам!',r:0,clear:0,at:[[396,-73,0]],p:NIL,
  sub:[[duck(['#8e5d39','#ce9755'],'#805339'),[0,0,0]],...row(4,()=>[duck('#ffdc6b','#fff09f'),[0,0,0]]),...pads.map(()=>[lily,[0,0,0]])],
  live(q,W,dt,t,d) {
    const D=W.woods;
    if(d<12 && !W.trip) W.met(q.K);
    if(d>32) {D.ripple=null; for(const o of q.s) o.visible=false; return;}
    if(q.owner!==P) {q.owner=P; q.visit=0; D.ripple=null;}
    if(D.ripple && (D.ripple.left-=dt)<=0) D.ripple=null;
    let target=D.ripple || {x:396+Math.cos(t*.45)*3,z:-73+Math.sin(t*.27)*1.3};
    for(let i=0;i<5;i++) {
      const o=q.s[i], a=o.userData.swim??={x:396-i*.54,z:-72},dx=target.x-a.x,dz=target.z-a.z;
      const len=Math.hypot(dx,dz),step=clamp(len-(i?.69:.19),0,dt*(i?3.44:3.1));
      if(step>0) { a.x+=dx*step/len; a.z+=dz*step/len; o.rotation.y=Math.atan2(dx,dz); }
      const y=SEA_Y-lift(a.x,a.z)+.04;
      o.position.set(a.x,y+.045*Math.sin(3*t+i),a.z);
      o.scale.setScalar(i?.73:1.35); o.rotation.x=Math.sin(5*t+i)*.09;
      if(step>0 && Math.random()<dt*2) W.Y.sparks.add(a.x,y,a.z,{color:'#b7f6ff',kind:RING,life:.88,size:i?.37:.7});
      target=a;
    }
    pads.forEach(([x,z],i)=>{
      const o=q.s[i+5], y=SEA_Y-lift(x,z)+.06;
      o.position.set(x,y,z);o.rotation.y=t*.18+i;
      if(D.ripple && !(q.visit&(1<<i)) && Math.hypot(q.s[0].position.x-x,q.s[0].position.z-z)<1.38) {
        q.visit|=1<<i; sfx.clink(); W.puff(o.position,y+.15,[cream,'#ff8fbe'],HEART,9);
        if(q.visit===7 && !summer().lilies) { summer().lilies=true; save(); yes(q,W,'Три кувшинки! Семейство утят в сборе!'); }
      }
      const lit=summer().lilies || (q.visit&(1<<i));
      o.scale.setScalar(damp(o.scale.x,lit?1.58:1.04,4,dt));
      if(lit && Math.random()<dt*5) W.Y.sparks.add(x,y+.3,z,{kind:GLOW,size:.61,life:1.24,vy:.72,color:'#ffdf64'});
    });
  }
});

// Полёт на семечке. К озеру ветер несёт над ярмаркой, обратно — над макетом.
const fluff=[['ball',cream,0,0,0,.22],...round(28,(i,a)=>{
  const b=.32+(i%4)*.36,r=Math.sin(b),h=Math.cos(b);
  return [['slab',cream,r*Math.sin(a)*.54,h*.54,r*Math.cos(a)*.54,[.026,.026,1.09],[b-Q,a,0,'YXZ']],
    ['low',i%3?cream:'#fff',r*Math.sin(a),h,r*Math.cos(a),[.21,.16,.2]]];
})];
const seed=[['tube',green,0,1.2,0,[.065,2.4,.065]],...leaves,...round(8,(i,a)=>[['cone',green,.27*Math.sin(a),.28,.27*Math.cos(a),[.16,.92,.1],[1,a,0,'YXZ']]])];
GEAR.fluff=[['drop',gold,0,-.35,0,[.31,.62,.31]],['tube',cream,0,1.23,-.31,[.043,2.94,.043]],...fluff.map(([s,c,x,y,z,r,a])=>[s,c,x,y+2.68,z-.31,r,a])];
const lawn=[378,32], bank=[400,-40];
FUN.push({id:'s_seed',name:'На одуванчике',tip:'Коснись белой пушинки, чтобы перелететь от дома к озеру и обратно!',at:[lawn,bank].map(a=>[...a,0]),clear:1.45,r:0,
  p:seed,sub:[[fluff,[0,2.4,0]]],targets:[2.65],
  press(q,W) {
    const Y=W.Y, out=q.z>0, [x,z]=out?bank:lawn;
    const route=flightPath([[Y.pos.x,Y.pos.z,lift(Y.pos.x,Y.pos.z)+.3],[q.x,q.z,lift(q.x,q.z)+5],
      ...(out?[[386,31,18],[412,32,21],[432,11,16],[422,-19,19],[408,-36,14]]:[[393,-32,15],[391,-15,19],[383,8,21],[380,23,19]]),
      [x,z,lift(x,z)+4],[x,z,lift(x,z)+.06]]);
    if(trip(W,'fluff',11,route,{dest:[x,z],fx:k=>{
      Y.hero.root.rotation.z=.22*Math.sin(k*8*PI);
      if(Math.random()<.36) Y.sparks.add(Y.pos.x+rnd(-.62,.62),Y.air+1.8,Y.pos.z,{kind:LEAF,vy:-.71,life:1.46,color:cream,swirl:1,size:.26});
    }})) {sfx.whoosh(); W.puff(q,2.5,[cream,'#ffe399'],LEAF,20);}
  },
  live(q,W,dt,t,d) {
    const o=q.s[0];
    o.rotation.z=Math.sin(t*1.73)*W.woods.breeze*.26;
    o.rotation.y=t*.24;
    if(d<5.6 && !W.trip) W.met(q.K);
    if(d<12 && Math.random()<dt*2) W.Y.sparks.add(q.x,2.8,q.z,{kind:LEAF,color:cream,life:2.4,vx:1.42,vy:.56,size:.24,swirl:.8});
  }
});
