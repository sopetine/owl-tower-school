// Четыре минуты от утреннего тумана до белой ночи. Освещение плавно меняет mood.
import { T, V3, clamp, damp, rnd } from './core/engine.js';
import { lift, gap, gapZ } from './core/round.js';
import { GLOW, RING, LEAF, SMOKE } from './core/fx.js';
import { sfx } from './core/sound.js';
import { DACHA, snowy, lakeAt } from './dacha.js';

const morning = { fog:'#e9dec5', far:93, up:'#fff4e6', low:'#7e9678', k:.92, mk:1.5, moon:'#ffdc97', sky:['#568abc','#ffcdc1','#fff6da',0] };
const gold = { fog:'#f2c398', far:112, up:'#ffe5d2', low:'#85797b', k:.86, mk:1.82, moon:'#ffb56b', sky:['#7461ab','#ff9372','#ffdfa3',0] };
const lilac = { fog:'#9589b6', far:100, up:'#acbefc', low:'#615581', k:.72, mk:1.04, moon:'#e8d3ff', sky:['#272258','#9c77bd','#ffafab',.34] };
const rain = { fog:'#94b7c0', far:76, up:'#c2dfed', low:'#789686', k:.84, mk:.82, moon:'#d8efff', sky:['#4c657d','#91adbf','#d0dfdf',0] };
const phases = [morning,DACHA.air,gold,lilac];

// Все капли отрисовываются за один вызов. Подвижная завеса занимает только поле зрения.
function shower(scene) {
  const g = new T.BufferGeometry(), a = new Float32Array(230*6);
  for(let i=0;i<a.length;i+=6) {
    a[i]=rnd(-12,12); a[i+1]=Math.random(); a[i+2]=rnd(-13,9);
    a.set([a[i]+.07,a[i+1],a[i+2]],i+3);
  }
  g.setAttribute('position',new T.BufferAttribute(a,3));
  const m = new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0},eye:{value:V3()}},
    vertexShader:`uniform float clock; uniform vec3 eye;
    void main(){ float f=fract(position.y-clock*.86); vec3 p=vec3(position.x-f*2.,f*16.-3.-float(gl_VertexID%2)*.52,position.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(eye+p,1.); }`,
    fragmentShader:'void main(){gl_FragColor=vec4(.72,.89,1.,.38);}'});
  const o = new T.LineSegments(g,m); o.matrixAutoUpdate=false; o.visible=false; o.frustumCulled=false;
  scene.add(o); return o;
}

export function dayMake(W) {
  Object.assign(W.woods,{time:42, shower:shower(W.Y.scene), sound:0, wet:0, night:0, phase:0, breeze:0});
}
export function dayStep(W,dt,t,here) {
  const Y=W.Y, D=W.woods, p=Y.pos, warm=here && !Y.title && snowy(p.z)<.5;
  const sky=Y.sky.material.uniforms.summerSky.value;
  D.shower.visible=false;
  if (!warm && sky.x+sky.y+sky.z+sky.w>0) {sky.set(0,0,0,0);Y.land.u.wetGarden.value=0;}
  if (!warm) { DACHA.now=here && snowy(p.z)>=.5 ? DACHA.frost : null; return; }
  D.time=(D.time+dt)%240; D.phase=Math.floor(D.time/60);
  const raining=D.time>=96 && D.time<116;
  if(raining && !D.raining) for(const q of W.list) q.K.onRain?.(q,W);
  D.raining=raining;
  D.wet=damp(D.wet,raining?1:0,1.8,dt);
  D.night=damp(D.night,D.phase===3?1:0,1,dt);
  D.breeze=.5+.5*Math.sin(t*.63+Math.sin(t*.23));
  DACHA.now=raining?rain:phases[D.phase];
  const water=Y.gulf.material.uniforms;
  water.lakeLight.value.lerp(Y.scene.fog.color,dt*2);
  water.dusk.value=damp(water.dusk.value,D.phase===2?1:0,1.6,dt);
  sky.set(1-D.night,water.dusk.value,D.wet,clamp((D.time-116)/3)*clamp((148-D.time)/8));
  Y.land.u.wetGarden.value=D.wet;
  const lights=Math.round((.16+D.night*.84+(D.phase===2?.44:0)+D.wet*.33)*20);
  if(D.lights!==lights) { D.lights=lights; for(const i of Y.dachaLights) Y.glows.on(i,lights/20); }
  if (raining) {
    D.shower.visible=true; const u=D.shower.material.uniforms;
    u.clock.value=t; u.eye.value.set(p.x,lift(p.x,p.z),p.z);
    if(Math.random()<dt*19) Y.sparks.add(p.x+rnd(-6,6),.12,p.z+rnd(-6,5),{color:'#d9ffff',kind:RING,life:.44,size:.29});
  }
  if(D.night>.2) W.spray(p,dt*7,{r:7,y0:.35,y1:2.7,c:['#e6ff8a','#ffbd6e'],kind:GLOW,vy:.14,size:.32});
  if(D.breeze>.83 && !raining) W.spray(p,dt*3,{r:8,y0:2,y1:6,c:['#bddd60','#ffe499'],kind:LEAF,vy:-.83,swirl:2});
  if(Math.abs(gap(p.x-374))<24 && Math.abs(gapZ(p.z-14))<25 && Math.random()<dt*3)
    Y.sparks.add(371.6,9.25,13,{color:'#fff6ec',kind:SMOKE,size:.64,life:3.1,vy:1.18,vx:.33+D.breeze,solid:.25});
  if ((D.sound-=dt)<0) {
    const lake=lakeAt(p.x,p.z)<1.18;
    sfx.country(raining?'rain':lake?'waves':D.phase===3?'night':D.breeze>.69?'wind':'bird');
    D.sound=raining?.52:lake?rnd(1.1,2.5):rnd(3,8);
  }
}

// У самой воды и у крыльца камеру можно опустить, просто остановившись.
export function vista(Y,to,at,dt) {
  const D=Y.wonders.woods, p=Y.pos;
  if(!D.here) { D.view=0; return; }
  const still=Y.still>1.7 && !Y.air && !Y.care && !Y.search && !Y.ride && !Y.wonders.trip && !Y.wonders.aura;
  const pier=Math.abs(gap(p.x-404))<1.65 && p.z< -45 && p.z> -63;
  const porch=Math.abs(gap(p.x-375))<4 && p.z>22 && p.z<29;
  D.view=damp(D.view??0,still&&(pier||porch)?1:0,still?1.45:6,dt);
  if (D.view<.002) return;
  const k=clamp(D.view), y=lift(p.x,p.z);
  to.y+=(y+(pier?2.35:Y.wide?3.7:5.4)-to.y)*k;
  to.z+=(p.z+(Y.wide?7.2:pier?9:13)-to.z)*k;
  at.y+=(y+(pier?1.35:2.9)-at.y)*k;
}
