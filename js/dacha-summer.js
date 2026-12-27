// Лето в Орехове. Подвижные части рисуются в координатах земли, как остальные занятия FUN.
import { V3, clamp, damp, rnd, smooth } from './core/engine.js';
import { gap, gapZ, lift, deep } from './core/round.js';
import { STAR, RING, GLOW, SMOKE, HEART } from './core/fx.js';
import { sfx } from './core/sound.js';
import { man } from './data/folk.js';
import { SEA_Y } from './antalya.js';
import { GEAR, track } from './antalya-life.js';
import { FUN, D2, LR, Q, PI, RAIN, WOOD, IRON, WHITE, NIL, drive, kid, pad, round, up, yes } from './dacha-life.js';

const sand = ['#c18442','#ffdf96'], cream = '#fff5ce', leaf = ['#1a7954','#9be042'];
const row = (n,f) => Array.from({length:n},(_,i) => f(i)).flat();
const flag = (x,y,z,c) => [['tube',WOOD,x,y+.46,z,[.033,1,.033]], ['cone',c,x+.32,y+.77,z,[.23,.68,.05],[0,0,-Q]], ['ball',cream,x,y+.99,z,.06]];
const bucket = c => [['cup',c,0,.29,0,[.36,.55,.36]], ['ring',cream,0,.56,0,[.36,.36,.56],[Q,0,0]], ['half',sand,0,.56,0,[.32,.15,.32]], ['ring',c,0,.55,0,[.35,.38,.6]]];
const face = [['half','#a74145',0,1.257,.14,[.047,.03,.019],[PI,0,0]], ...LR.map(k => ['ball','#ff9982',k*.081,1.294,.115,[.034,.019,.016]])];
export const guest = (i,extras=[]) => man({ robe:[RAIN[i%7],cream], scarf:RAIN[(i+3)%7], hair:['#492d24','#dd922e','#82462d'][i%3], skirt:.62,
  add:[...face,['half',RAIN[(i+2)%7],0,1.42,0,[.2,.17,.21]],['disc',cream,0,1.437,.08,[.22,.025,.25]],...extras] });
const walkIn = (q,W,i,x,z,r=1.18) => {
  const Y=W.Y, inside = Math.hypot(gap(Y.pos.x-q.x)-x,gapZ(Y.pos.z-q.z)-z)<r;
  const was = (q.pads ??= [])[i]; q.pads[i]=inside;
  return inside && !was && Y.air<.6 && !Y.ride && !W.trip && !W.aura?.K.gear;
};

// Крепость растёт по одной башне за ведёрко. Флажки остаются до следующей стройки.
const tower = (i,h) => [
  ['cup',sand,0,h/2-.16,0,[.72,h+.32,.72],[PI,0,0]],
  ['disc',sand,0,h,0,[.75,.18,.75]],
  ...round(8,(j,a)=>[['slab',sand,.6*Math.sin(a),h+.18,.6*Math.cos(a),[.27,.33,.23],[0,a,0]]]),
  ...round(4,(j,a)=>[['pill','#8d5029',.57*Math.sin(a),h-.46,.57*Math.cos(a),[.09,.18,.09]]]),
  ...flag(0,h,0,RAIN[i*2])];
const corners = [[-1.65,-1.2],[1.65,-1.2],[-1.65,1.2],[1.65,1.2]];
FUN.push({id:'s_castle',name:'Город из песка',tip:'Найди четыре ведёрка вокруг замка!',at:[[423,-34,0]],r:0,clear:6,high:1,
  p:[...LR.flatMap(k=>[['slab',sand,k*1.63,.4,0,[.35,1.45,2.5]],['slab',sand,k*1.1,.45,1.18,[1.2,1.6,.44]]]),
    ['slab',sand,0,.48,-1.2,[3.3,1.55,.48]],['slab',sand,0,1.33,1.2,[3.3,.38,.44]],
    ...row(9,i=>[['slab',sand,(i-4)*.36,1.62,1.2,[.22,.26,.4]]]),
    ['cup',sand,0,1,0,[.91,2.2,.91],[PI,0,0]],['cone',['#ac5d28','#f79c49'],0,2.57,0,[.93,1.34,.93]],...flag(0,3,0,'#ff3851')],
  sub:[...corners.map(([x,z],i)=>[tower(i,i<2?2.6:2),[x,0,z]]),
    ...corners.map(([x,z],i)=>[bucket(RAIN[i*2]),[x*2.05,0,z*2.6]])],
  live(q,W,dt,t,d) {
    if (q.until && t>q.until) { q.until=0; q.n=0; q.built=[]; q.pads=[]; }
    q.built ??= [];
    corners.forEach(([x,z],i)=>{
      const o=q.s[i], b=q.s[i+4];
      if (!q.built[i] && walkIn(q,W,i,x*2.05,z*2.6)) {
        W.met(q.K); q.built[i]=t; q.n++; sfx.knock(); W.puff(o.position,1.3,sand,SMOKE,18);
        if(q.n===4) { q.until=t+52; W.Y.hero.play('Cheer'); W.Y.pal?.play('Cheer'); yes(q,W,'Крепость готова! Поднять флаги!',10); W.Y.sparks.fireworks(V3(q.x,4,q.z),4,.28,W.Y); }
      }
      b.visible=!q.built[i]; b.position.y=.08+.1*Math.sin(t*3+i);
      o.visible=!b.visible; if(o.visible) o.scale.y=smooth(clamp((t-q.built[i])*1.7));
      if (d<13 && b.visible && Math.random()<dt*3) W.Y.sparks.add(b.position.x,1,b.position.z,{color:cream,kind:STAR,size:.28,vy:.6,life:1});
    });
  }
});

// Поворот шлюза пускает по склону воду и кораблик. Колесо крутится, пока в нём вода.
const course = u => [431+Math.sin(u*PI*2)*1.35-4*u,-38-17*u];
const wheel = [...LR.map(k=>['ring',WOOD,k*.35,0,0,[.88,.88,1],[0,Q,0]]),
  ...round(10,(i,a)=>[['slab',i%2 ? '#e44b35' : '#ffab35',0,.84*Math.cos(a),.84*Math.sin(a),[.85,.11,.32],[a,0,0]],['tube',WOOD,0,.4*Math.cos(a),.4*Math.sin(a),[.045,.8,.045],[a,0,0]]]),
  ['tube',IRON,0,0,0,[.12,1.34,.12],[0,0,Q]]];
const boat = [['ball',['#d82334','#ff7666'],0,0,0,[.4,.24,.72]],['tube',WOOD,0,.62,0,[.034,1.25,.034]],
  ['cone',cream,0,.7,.16,[.06,.95,.38]],['cone','#ffbe14',0,.6,-.29,[.06,.64,.3]],...flag(0,.72,0,'#dc3650')];
const segments=22;
FUN.push({id:'s_sluice',name:'Шлюз на песчаной горе',tip:'Открой шлюз на вершине и догони кораблик!',at:[[431,-38,0]],r:1.45,cool:16,T:16,clear:7,
  p:[...pad(1.1,['#1eadae','#94ffec']),...LR.map(k=>['tube',WOOD,k*.8,.54,-.65,[.1,1.5,.1]]),['ring','#ff6941',.8,1.45,-.65,[.45,.45,.9]]],
  sub:[[[['box',WOOD,0,.42,0,[1.56,.88,.16]]],[0,0,-.65]], [wheel,[-2,.98,-9]],[boat,[0,0,0]],
    ...Array.from({length:segments},(_,i)=>{const [x,z]=course((i+.5)/segments);return [[['ball',['#0495cc','#67ffee'],0,0,0,[.59,.12,.7]]],[x-431,0,z+38]];})],
  make(q) {
    for (let i=0;i<segments;i++) {
      const [x,z]=course(i/segments),[u,v]=course((i+1)/segments), o=q.s[i+3];
      o.userData.ry=Math.atan2(u-x,v-z); o.rotation.x=Math.atan2(lift(x,z)-lift(u,v),Math.hypot(u-x,v-z));
    }
  },
  go(q,W) { q.caught=false; sfx.splash(); },
  live(q,W,dt,t,d) {
    const [door,mill,ship]=q.s, u=clamp((q.t-1)/10);
    door.position.y=1.06*clamp(q.k*5); ship.visible=q.k>0;
    if (!q.k) { for(let i=3;i<q.s.length;i++) q.s[i].visible=false; return; }
    for(let i=0;i<segments;i++) {
      const o=q.s[i+3]; o.visible=i/segments<q.t/6 && q.t<13+i/segments*3;
      o.position.y=.06+Math.sin(t*6-i)*.025;
    }
    if(q.t>3 && q.t<14) mill.rotation.x-=dt*3;
    const [x,z]=course(u),[a,b]=course(u+.01);
    ship.position.set(x,.29+.05*Math.sin(8*t),z); ship.rotation.set(Math.sin(t*5)*.09,Math.atan2(a-x,b-z),.1*Math.sin(t*4));
    if(Math.random()<dt*18) W.puff(ship.position,.28,['#b2ffff','#fff'],GLOW,2);
    if (!q.caught && u>.85 && D2(ship.position,W.Y.pos)<2.8) { q.caught=true; yes(ship.position,W,'Кораблик доплыл до озера!',8); }
  }
});

// Пляжная команда. Одни копают совками, другие носят воду или запускают змея.
const spade = [['tube',WOOD,.34,.49,.19,[.025,.79,.025],[-.65,0,0]],['box','#fb6535',.34,.2,.42,[.22,.27,.05],[-.65,0,0]]];
const kids = [[-5,2],[-3,4],[1,4],[4,3],[5,-1],[1,-5],[-4,-4],[3,-6]];
FUN.push({id:'s_team',name:'Песочная команда',tip:'Подойди к ребятам, они запустят воздушного змея!',at:[[429,-35,0]],r:0,clear:7,p:NIL,
  sub:[...kids.map(([x,z],i)=>[guest(i,i%2 ? spade : []),[x,0,z]]),
    [[['gem',['#f64456','#ffdc51'],0,0,0,[.89,1.32,.15]],['slab',WHITE,0,0,.15,[.06,2.5,.045]],['slab',WHITE,0,.12,.15,[1.6,.06,.04]],
      ...row(8,i=>[['box',RAIN[i%7],.26*Math.sin(i*1.2),-1.4-i*.36,0,[.36,.16,.09],[0,0,i*.7]]])],[0,0,0]]],
  live(q,W,dt,t,d) {
    const Y=W.Y;
    kids.forEach(([x,z],i)=>{
      const o=q.s[i], a=t*.84+i*2, digging=i%2;
      o.scale.setScalar(.85+i%3*.055);
      o.position.set(q.x+x+(digging?0:1.6*Math.sin(a)),digging ? .01 : .14*Math.abs(Math.sin(6*t+i)),q.z+z+(digging ? 0 : 1.2*Math.cos(a)));
      o.rotation.set(digging ? .26+.24*Math.cos(a*3) : .07,digging ? i : a+Q,0);
      if(d<14 && digging && Math.random()<dt*3) W.puff(o.position,.25,sand,SMOKE,2);
      if(q.cool<=0 && D2(Y.pos,o.position)<1.5 && !Y.ride && !W.aura?.K.gear) W.fire(q);
    });
    const kite=q.s.at(-1), k=clamp(q.k*3)*smooth(clamp(q.t/3));
    kite.position.set(q.x+5+Math.sin(t*1.6)*1.9,4+k*7+Math.cos(t*1.7),q.z-2); kite.rotation.z=Math.sin(t*2)*.4;
    if(d<19 && q.k>0) Y.sparks.add(kite.position.x,kite.position.y-3,kite.position.z,{kind:STAR,color:RAIN[Math.floor(t*7)%7],vy:-1,life:1.25,size:.32});
  }, cool:18,T:11,go(q,W,Y) { sfx.whistle(); W.puff(Y.pos,1,RAIN,HEART,16); }
});

// Заказ виден над корзиной, выполненные части заказа переезжают внутрь.
const goods = [
  [['ball',['#c81d3e','#ff6a49'],0,.2,0,[.24,.21,.24]],['tube',WOOD,0,.44,0,[.024,.2,.024]],['ball',leaf,.09,.48,0,[.13,.04,.06],[0,0,.35]]],
  [['cone',['#f97920','#ffc147'],0,.26,0,[.17,.53,.17],[PI,0,0]],...LR.map(k=>['ball',leaf,k*.07,.6,0,[.055,.17,.07],[0,0,-k*.44]])],
  [['ball',['#a95420','#ffc665'],0,.16,0,[.38,.18,.22]],...[-1,0,1].map(k=>['ball',cream,k*.16,.307,0,[.036,.026,.12],[0,.32,0]])]
];
const counter = (i,c) => [
  ...LR.map(k=>['tube',WOOD,k*1.62,1.32,0,[.08,2.9,.08]]),
  ...row(9,j=>[['slab',j%2 ? cream : c,(j-4)*.42,2.62,0,[.43,.11,2.9],[.2,0,0]],
    ['half',j%2 ? cream : c,(j-4)*.42,2.32,1.4,[.215,.22,.08],[PI,0,0]]]),
  ['slab',WOOD,0,.44,.77,[3.3,.93,1.03]],['box',cream,0,.94,.77,[3.45,.12,1.17]],
  ['slab',c,0,.72,1.31,[3.34,.32,.06]], ...guest(i+3),
  ...row(6,j=>goods[i].map(([shape,col,x,y,z,s,r])=>[shape,col,x+((j%3)-1)*.92,y+1,z+.54+Math.floor(j/3)*.47,s,r]))
];
const orderNames=['яблоко','морковку','хлеб'];
FUN.push({id:'s_fair', name:'Рынок у сосен',tip:'Смотри на заказ над корзинкой и подходи к прилавкам!',at:[[431,5,0]],clear:10,r:0,high:1,
  p:[['cup',WOOD,0,.44,0,[.8,.76,.66]],['ring',WOOD,0,.8,0,[.72,.73,.6]],...up(guest(2),0,-.86),
    ...row(17,i=>[['tube',WOOD,(i-8)*.73,4.1-.72*Math.sin(i*PI/16),-3,[.022,.78,.022],[0,0,Q]],
      ['cone',RAIN[i%7],(i-8)*.73,3.84-.72*Math.sin(i*PI/16),-3,[.24,.46,.04],[PI,0,0]]]),
    ...LR.map(k=>['tube',WOOD,k*6,2,-3,[.07,4.3,.07]])],
  sub:[...goods.map((item,i)=>[counter(i,RAIN[i*2]),[(i-1)*4.5,0,-4]]),
    ...goods.map(item=>[item,[0,0,0]]),...goods.map(item=>[item,[0,0,0]])],
  live(q,W,dt,t,d) {
    if (d>28) { for (let i=3;i<q.s.length;i++) q.s[i].visible=false; return; }
    const Y=W.Y;
    if(!q.order || q.until && t>q.until) {
      const i=Math.floor(rnd(3));
      q.order=[i]; if(!kid()) q.order.push((i+1+Math.floor(rnd(2)))%3);
      q.n=0; q.until=0;
    }
    for(let i=0;i<3;i++) {
      const sign=q.s[i+3], item=q.s[i+6], j=q.order.indexOf(i), x=(i-1)*4.5;
      sign.visible=j>=q.n; item.visible=j>=0 && j<q.n;
      sign.position.set(q.x+(j-(q.order.length-1)*.5)*1.24,2.1+.12*Math.sin(t*3+i),q.z);
      sign.scale.setScalar(2.1); sign.rotation.y=.45*Math.sin(t*1.7);
      item.position.set(q.x+(j-.5)*.51,.69,q.z);
      if (q.until) continue;
      if (i===q.order[q.n] && d<12) W.spray({x:q.x+x,z:q.z-2},dt*10,{c:[cream,'#ffd454'],kind:STAR,vy:.6,r:.8});
      if(!walkIn(q,W,i,x,-2,1.25)) continue;
      W.met(q.K);
      if(i!==q.order[q.n]) { Y.onJoy?.('Сначала возьми '+orderNames[q.order[q.n]]); continue; }
      q.n++; sfx.clink(); Y.hero.face('joy',1.6); W.puff(Y.pos,1,[cream,'#ffe274'],STAR,12);
      if(q.n===q.order.length) { q.until=t+9; yes(q,W,'Заказ собран! Пора на пикник!',7); W.wild.go(q); }
      else Y.onJoy?.('Теперь возьми '+orderNames[q.order[q.n]]);
    }
  }
});

// Квадроциклы на дороге и прокат у поворота. Колёса, арки, багажник и фары.
const quad = c => [
  ['box',IRON,0,.42,0,[1.04,.28,1.85]],['box',c,0,.7,.47,[1.03,.51,.85]],['box','#30263a',0,.8,-.23,[.78,.19,.92]],
  ['tube',IRON,0,1.1,.41,[.058,.6,.058],[-.28,0,0]],['tube',IRON,0,1.34,.32,[.052,1.04,.052],[0,0,Q]],
  ['slab',IRON,0,.89,-.85,[1.31,.08,.36]],['box',IRON,0,.36,1,[1.34,.14,.16]],
  ...LR.flatMap(k=>[['ball',cream,k*.32,.72,.91,[.16,.105,.05]],['tube',IRON,k*.52,.98,-.86,[.035,.44,.035],[Q,0,0]],
    ...LR.flatMap(j=>[['tube','#232434',k*.63,.38,j*.65,[.38,.36,.38],[0,0,Q]],
      ['tube','#adb8c8',k*.82,.38,j*.65,[.21,.04,.21],[0,0,Q]],['tube',c,k*.85,.38,j*.65,[.1,.04,.1],[0,0,Q]],
      ['box',c,k*.57,.8,j*.66,[.54,.12,.89],[j*.08,0,0]]])])];
GEAR.quad = quad(['#bb2038','#ff6244']);
drive('s_quad','quad',80,(w,A,W,dt)=>{
  const v=w.v>.2 ? 11/(Math.hypot(w.x,w.z)||1) : 0;
  A.vx=damp(A.vx??0,w.x*v,3.6,dt); A.vz=damp(A.vz??0,w.z*v,3.6,dt);
  const p=W.Y.pos, stop=(x,z)=>deep(x,z)<.24 || x<356 || x>456 || z>110 || z< -168;
  if(stop(p.x+Math.sign(A.vx)*1.3,p.z)) A.vx=0;
  if(stop(p.x,p.z+Math.sign(A.vz)*1.3)) A.vz=0;
  return [A.vx,A.vz];
},(A,W,dt,Y)=>{
  const v=Math.hypot(A.vx??0,A.vz??0);
  Y.air=.66+.035*Math.sin(Y.t*19)*clamp(v/6); Y.vy=0;
  if(v>3) W.trail(['#e6a862','#ffe6b6'],SMOKE,.57,.14);
  if(deep(Y.pos.x,Y.pos.z)<0) A.t=A.T;
},{y:-.61,pose:'sit'});
FUN.push({id:'s_quad',name:'Прокат квадроциклов',tip:'Рули пальцем. Чтобы слезть, прыгни!',at:[[409,13,0],[447,20,0]],r:1.38,cool:5,clear:4,
  p:[...pad(1.32,['#dd3741','#ffaa51']),...flag(-1.6,.1,0,'#eb3950')],sub:[[GEAR.quad,[2,0,0],-.52]],
  live(q,W) { q.s[0].visible=W.aura?.id!=='s_quad'; },
  go(q,W,Y) { if (Y.ride) return; W.wear('s_quad'); sfx.horn(); Y.onJoy?.('Рули пальцем. Прыжок — слезть!'); }
});
const loop=track([[405,10],[419,5],[434,6],[451,9],[452,26],[441,30],[425,30],[411,32],[403,30],[404,20],[405,10]].map(([x,z])=>[x,z,0]));
FUN.push({id:'s_riders',name:'Дачная колонна',at:[[429,18,0]],quiet:true,clear:0,p:NIL,r:0,far:58,
  sub:[0,3,4].map(i=>[[...quad(RAIN[i]),...up(guest(i,[['half',RAIN[i],0,1.45,0,[.215,.205,.228]],['ball','#31426a',0,1.36,.162,[.18,.085,.063]]]),.48)],[0,0,0]]),
  live(q,W,dt,t,d) {
    q.s.forEach((o,i)=>{
      const u=(t*.042+i*.325)%1, [x,z]=loop(u),[a,b]=loop((u+.003)%1);
      o.position.set(x,.035*Math.abs(Math.sin(t*17)),z); o.rotation.y=Math.atan2(a-x,b-z);
      if(D2(o.position,W.Y.pos)<20) W.spray(o.position,dt*6,{kind:SMOKE,c:['#e7c391'],size:.45,y1:.22,vy:.23});
      if(q.cool<=0 && D2(o.position,W.Y.pos)<2.6) { q.cool=11; sfx.horn(); W.puff(o.position,1.6,RAIN,STAR,9); }
    });
  }
});

// Компания на сапах. У каждого гребца свой ритм и отдельное подвижное весло.
const paddle = GEAR.dsup.slice(-2), board = GEAR.dsup.slice(0,-2);
FUN.push({id:'s_paddlers',name:'Сапы на озере',at:[[426,-78,0]],quiet:true,clear:0,r:0,p:NIL,far:66,
  sub:[1,3,5].flatMap(i=>[[[...board,...up(guest(i,[['box',RAIN[i],0,.93,.23,[.52,.44,.14]],['slab',cream,0,.9,.3,[.54,.07,.018]]]),.18)],[0,0,0]],[paddle,[0,0,0]]]),
  live(q,W,dt,t) {
    for(let i=0;i<3;i++) {
      const a=t*.21+i*PI*2/3, x=q.x+6.5*Math.sin(a), z=q.z+11*Math.cos(a), y=SEA_Y-lift(x,z)+.05+.043*Math.sin(t*3+i);
      const o=q.s[2*i], blade=q.s[2*i+1], stroke=t*3.3+i;
      o.position.set(x,y,z); o.rotation.set(0,Math.atan2(6.5*Math.cos(a),-11*Math.sin(a)),.048*Math.sin(stroke));
      blade.position.copy(o.position); blade.rotation.set(.5*Math.cos(stroke),o.rotation.y,.12*Math.sin(stroke));
      if(Math.random()<dt*5) W.Y.sparks.add(x,y,z,{color:'#aefff5',kind:RING,size:.68,life:1.2});
    }
  }
});

// На пригорке светлячки садятся на плечи, если замереть. Прыжок выпускает их в небо.
FUN.push({id:'s_firefly',name:'Летнее созвездие',tip:'Замри у фонаря. Когда светлячки слетятся, прыгни!',at:[[382,27,0],[396,37,0]],r:0,clear:3,
  p:[['tube',WOOD,0,1,0,[.085,2,.085]],['cup',['#ffa11e','#fff9aa'],0,2,0,[.34,.62,.34]],['cone',IRON,0,2.45,0,[.5,.35,.5]],
    ...round(6,(i,a)=>[['tube',IRON,.28*Math.sin(a),2,.28*Math.cos(a),[.026,.66,.026]]])],
  live(q,W,dt,t,d) {
    if(d>16) { q.charge=0; return; }
    const Y=W.Y, v=Y.body.linvel(), close=d<3.3 && !Y.ride && !W.trip && !W.aura?.K.gear;
    if(close && q.cool<=0 && Y.air<.1 && Math.hypot(v.x,v.z)<.45) {
      if (!q.charge) W.met(q.K);
      const last=q.charge??0; q.charge=Math.min(1,last+dt*.65);
      if(last<1 && q.charge===1) { sfx.chime(4); Y.hero.face('joy',2); Y.hero.play('Spellcast_Shoot'); Y.onJoy?.('А теперь прыгни!'); }
    } else if(!close) q.charge=0;
    if(close && q.charge===1 && Y.air>.24) {
      q.charge=0; q.cool=22; W.Y.sparks.fireworks(V3(Y.pos.x,4,Y.pos.z),4,.35,Y);
      for(let i=0;i<18;i++) W.grow(q.x+Math.sin(i*PI/9)*3,q.z+Math.cos(i*PI/9)*3);
      yes(q,W,'На лугу зажглись звёзды!');
    }
    const k=q.charge??0, a=t*5;
    for(let i=dt*32;i>0;i--) if(Math.random()<i) {
      const b=rnd(PI*2), r=(1-k)*rnd(1,3)+.7;
      Y.sparks.add(q.x+gap(Y.pos.x-q.x)*k+Math.sin(b+a)*r,1.36+.57*Math.sin(b*3+a),q.z+gapZ(Y.pos.z-q.z)*k+Math.cos(b+a)*r,
        {color:k===1?'#aaffea':'#fff06e',kind:GLOW,size:.23+k*.23,vy:.34,life:.66});
    }
  }
});
