// Фотоохота использует только кадр игры. Снимки лежат отдельно от часто сохраняемого прогресса.
import { tr } from './core/lang.js';
import { V3, clamp, smooth } from './core/engine.js';
import { P, save } from './core/save.js';
import { dist, gap, gapZ, lift, near, nearZ } from './core/round.js';
import { screen, icon, round, btn, coins, toast } from './core/ui.js';
import { sfx, say } from './core/sound.js';
import { STAR, FLAKE, HEART, RING } from './core/fx.js';
import { FOLK } from './data/folk.js';
import { PLACES } from './world.js';
import { face } from './shop.js';

const hunt = [
  ['cat','yard','Кто крадётся на мягких лапках? Топ… топ… упс, ваза!',.65],
  ['post','yard','Кто несёт письмо над двором и ни разу не чихнул?',0],
  ['unicorn','forest','У кого грива цвета радуги? Не у парикмахера!',1.16],
  ['deer','forest','Чьи рога сияют в лесу? Люстра туда не заходила!',1.22],
  ['dragonet','dragons','Кто прыгает в долине и пускает огонь? Не чайник!',.42],
  ['dragon','dragon','Кто сторожит золото на горе и храпит?',1.18],
].map(([id, place, hint, y]) => ({ id, place, hint, y, k: FOLK.find(k => k.id === id) }));
const secrets = [
  { id: 'snow', name: 'Снежный вальс', place: 'yard', hint: 'Пощекочи снеговика во дворе. Он сам просил!', x: -3.9, y: 1.15, z: 9, icon: 'frost', color: '#b2ebff' },
  { id: 'pearl', name: 'Лунная жемчужина', place: 'lake', hint: 'Коснись тёмной воды в проруби. Она не кусается!', x: 50, y: .1, z: 51, icon: 'water', color: '#8dffec' },
  { id: 'gold', name: 'Искра дракона', place: 'dragon', hint: 'Коснись золота у горы дракона. Он вроде спит!', x: 17.6, y: 1, z: -55.5, icon: 'stars', color: '#ffd36b' }
];
const friends = [...hunt, {id:'g_dog',y:.77}, {id:'phoenix',y:0}, {id:'drake',y:1.58}, {id:'stud',y:1}, {id:'girl',y:1}];
const all = [...hunt, ...secrets], found = a => !!P.explored?.[a.id], key = a => 'owl-shot-' + P.hero + '-' + a.id;
function photo(a) {
  try { const data = localStorage.getItem(key(a)); if (/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(data)) return data; } catch {}
  return face(a.k);
}
function reward(a, x, y) {
  if (found(a)) return;
  (P.explored ??= {})[a.id] = 1;
  const done = all.every(found);
  coins((a.k ? 5 : 10) + (done ? 25 : 0), x, y);
  if (done) { sfx.win(); toast('Весь альбом собран! Ещё 25 монет! Альбом больше не закрывается!'); }
}

// Секреты можно открыть и без задания, встретив их на прогулке.
export function discover(Y, x, y) {
  for (const a of secrets) {
    if (dist(a, Y.pos) > 10) continue;
    const p = V3(near(a.x,Y.pos.x),a.y,nearZ(a.z,Y.pos.z)), q = Y.screen(p);
    if (q.z > 1 || Math.hypot(q.x-x,q.y-y) > (a.id === 'snow' ? 34 : 47)) continue;
    if (a.id === 'snow') { Y.jolly = 1; Y.onTalk?.('snowman'); }
    if (!Y.search && found(a) && Y.t - (Y.lastSecret ?? -9) < 2) return true;
    Y.lastSecret = Y.t; sfx.chime(6);
    const S = Y.sparks, c = a.color;
    Y.flare({ x:p.x, y:1.2, z:p.z, r:5, c, k:1.5, hold:.4, fade:1 });
    if (a.id === 'gold') {
      const r = Y.crowd.kinds.find(v => v.k.id === 'dragon').list[0];
      r.wave = 3; r.hot = 6; Y.greet(r.K.k, r);
      S.burst(p,40,{ kind:STAR, speed:3, up:4, color:[c,'#fff'], spin:4, life:1.7 });
    } else if (a.id === 'snow') {
      Y.tween(2,t => { for (const s of [-1,1]) S.add(p.x+s*Math.cos(t*15),p.y+t*3,p.z+s*Math.sin(t*15),{ kind:FLAKE, color:c, spin:3, life:.65 }); });
    } else {
      S.ring(p,32,{ color:c, speed:3 });
      Y.tween(2,t => S.add(p.x,.3+Math.sin(t*Math.PI)*3,p.z,{ color:c, size:1.2, life:.26, kind:t<.85?0:STAR }));
    }
    if (Y.search?.a === a) Y.search.finish(); else toast(a.name);
    reward(a,x,y);
    return true;
  }
  return false;
}

// Короткое касание жителя. Перетаскивание по-прежнему двигает героя.
export function petAnimal(Y,x,y) {
  let best = 31, animal;
  for (const a of friends) {
    for (const r of Y.crowd.kinds.find(v => v.k.id === a.id).list) {
      if (!r.seen || r.hex || r.gone > 0 || dist(Y.pos,r)>8) continue;
      const q = Y.screen(point(Y,r,a)), d = Math.hypot(q.x-x,q.y-y);
      if (d < best && q.z < 1) { animal = r; best = d; }
    }
  }
  if (!animal) return false;
  return greet(Y, animal);
}
function greet(Y, r) {
  const k = r.K.k;
  if (Y.t - (r.touched ?? -9) < 1.8) return true;
  r.touched = Y.t; r.wave = 1.6; r.hot = 5; r.w = 1.6; r.run = 0;
  if (k.id === 'post' && !Y.ride) perch(Y,r);
  if (k.id === 'g_dog') fetchBall(Y,r);
  if (k.id === 'cat') { r.a = Math.atan2(gap(Y.pos.x-r.x),gapZ(Y.pos.z-r.z)); r.look = 0; r.up = .48; }
  if (k.id === 'unicorn' || k.id === 'dragonet') r.up = 1;
  Y.greet(k,r,true);
  Y.sparks.add(r.x,r.y+r.s*1.4,r.z,{ kind:HEART, color:'#ff82ad', size:.52, vy:1.3, life:1 });
  return true;
}
// Сова садится на плечо и возвращается на прежний круг полёта.
function perch(Y,r) {
  const { x,y,z,a,amp } = r;
  Y.crowd.hex(r, 3.6, (r,dt,t) => {
    const k = smooth(Math.min(1,t*4,(1-t)*4)), h = Y.hero.root, b = h.rotation.y;
    r.x = x + gap(h.position.x-x+.32*Math.cos(b))*k; r.z = z + gapZ(h.position.z-z-.32*Math.sin(b))*k;
    r.y = y + (h.position.y+1.58*h.scale.y-y)*k; r.a = a + Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
    r.amp = 1-k; r.ph += 14*dt;
  }, () => Object.assign(r,{x,y,z,a,amp}), true);
}

// Пёс ловит брошенный героем огонёк и несёт его обратно.
function fetchBall(Y,r) {
  const {x,z} = r, dx = gap(Y.pos.x-x), dz = gapZ(Y.pos.z-z), d = Math.hypot(dx,dz);
  const steps = Math.ceil(d*3); let limit = 0;
  for (let i=1; i<steps-2; i++) {
    if (!Y.free(x+dx*i/steps,z+dz*i/steps)) break;
    limit = i/steps;
  }
  Y.crowd.hex(r, 2.6, (r,dt,t) => {
    const throwK = Math.min(1,t*4), run = smooth(clamp((t-.25)*1.6)), pass = clamp((t-.875)*8);
    r.x = x+dx*run*limit; r.z = z+dz*run*limit; r.a = Math.atan2(dx,dz); r.look = 0;
    r.ph += dt*13; r.amp = Math.sin(run*Math.PI)*.85;
    const u = (1-throwK) + run*limit + (1-limit*run)*pass;
    Y.sparks.add(x+dx*u,.75+Math.sin(throwK*Math.PI)*1.35+Math.sin(pass*Math.PI)*.45,z+dz*u,{color:'#ffb643',size:.45,life:.12});
  }, () => { r.amp = 0; }, true);
}
const point = (Y,r,a) => V3(near(r.x,Y.pos.x),(r.K ? r.y+(r.dy??0)+a.y*r.s : a.y)+lift(r.x,r.z),nearZ(r.z,Y.pos.z));

export function album(Y, walk, go, story) {
  Y.walker.detach(); Y.search = null; Y.snapshot = null; go(walk);
  const cards = group => group.map(a => {
    const got = found(a), pic = a.k ? '<img alt="" src="' + (got ? photo(a) : face(a.k)) + '">' : icon(a.icon);
    return '<button class="quest-card '+(got?'got':'')+'" data-go="seek" data-v="'+a.id+'"><span>'+pic+'</span><b>'+(got ? (a.k?.name ?? a.name) : a.hint)+'</b><small>'+PLACES.find(p=>p.id===a.place).name+'</small>'+(got ? icon('check') : '')+'</button>';
  }).join('');
  const total = all.filter(found).length;
  screen('<div class="bar">'+round('back','back','Назад')+'<h2>Фотоохота</h2><b>'+total+' / '+all.length+'</b></div><div class="list"><div class="quests">'+btn('story','story','Приключения')+'<p>Выбери, кого найти. Иди по стрелке и нажми «Снять».</p><div>'+cards(hunt)+'</div><h2>Секреты мира</h2><p>Найди место и коснись тайника.</p><div>'+cards(secrets)+'</div></div></div>', {
    back: walk, story, seek: id => {
      const a = all.find(v=>v.id===id), back = () => album(Y,walk,go,story);
      if (a.k && found(a)) {
        go(back); screen('<div class="bar">'+round('back','back','Назад')+'<h2>'+a.k.name+'</h2></div><img class="keepsake" alt="" src="'+photo(a)+'">'+btn('again','camera','Снять ещё','gold'),{ back, again:()=>search(Y,a,back,go) },'page');
      } else search(Y,a,back,go);
    }
  }, 'page');
}

// В истории ищем те же тайники и жителей. Уже заполненный альбом не мешает пройти маршрут.
export function seekLetter(Y, stage, back, go, done) {
  const a = stage.id === 'lamps' ? { place: 'yard', y: 2.6, icon: 'light' } : all.find(v => v.id === stage.id);
  search(Y, a, back, go, stage, done);
}
function search(Y,a,back,go,stage,done) {
  go(back); const place = PLACES.find(p=>p.id===a.place);
  const hint = stage?.goal ?? a.hint, lamps = stage?.id === 'lamps', visit = stage?.id === 'cat' || stage?.id === 'dragonet';
  const action = stage?.action ?? (a.k ? 'Снять' : 'Открыть тайник');
  Y.carry(...place.at); Y.walker.attach(); Y.place = place;
  const el = screen('<div class="bar">'+round('back','back',stage ? 'Приключения' : 'Альбом')+'<b>'+hint+'</b></div><button class="focus" data-go="snap" aria-label="'+action+'">'+icon(stage?.icon ?? (a.k?'camera':'stars'))+'</button><span class="direction">'+icon('next')+'</span><button class="tip" data-go="snap" disabled></button>',{ back, snap },'seeking');
  const frame = el.querySelector('.focus'), arrow = el.querySelector('.direction'), tip = el.querySelector('.tip');
  // Три фонаря вдоль дорожки к башне. Пройденные остаются отмечены и после выхода.
  const targets = lamps ? [4, 5, 7].map(i => ({ i, x: Y.lamps[i].lx, z: Y.lamps[i].z })) : a.k ? Y.crowd.kinds.find(v=>v.k.id===a.id).list : [a];
  let target = targets[0], ready = false, taking = false;
  const state = Y.search = { a, finish, update, focus: null };
  if (!stage) say(a.hint);
  update();
  function update(dt = 0) {
    let score = Infinity;
    for (const r of targets) {
      if (lamps && P.letterLights?.includes(r.i)) continue;
      const d = dist(Y.pos,r) + (r===target ? -1 : 0);
      if (d < score && !(r.gone > 0) && !r.hide) { score = d; target = r; }
    }
    const pos = point(Y,target,a), q = Y.screen(pos), d = dist(Y.pos,target);
    ready = !(visit && target.hex) && !target.hide && !(target.gone > 0) && (!a.k || target.seen) && d <= (visit ? 6 : lamps ? 5 : a.k ? 12 : 10) && q.z < 1 && q.x > 28 && q.x < Y.w-28 && q.y > 40 && q.y < Y.h-32;
    if (ready && a.id === 'cat' && !target.hex) {
      target.w = .3; target.run = 0; target.hot = 1;
      const angle = Math.atan2(Y.cam.position.x-pos.x,Y.cam.position.z-pos.z) - target.a;
      target.a += Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-7*dt)); target.look = 0;
    }
    state.focus = ready ? pos : null;
    frame.hidden = !ready; arrow.hidden = ready; tip.disabled = !ready;
    if (ready) frame.style.transform = 'translate('+Math.round(q.x)+'px,'+Math.round(clamp(q.y,88,Y.h-80))+'px)';
    else {
      const angle = Math.atan2(gapZ(target.z-Y.pos.z) - (a.id==='post' ? 2.5 : 0),gap(target.x-Y.pos.x));
      arrow.style.transform = 'translate('+Math.cos(angle)*66+'px,'+Math.sin(angle)*66+'px) rotate('+angle+'rad)';
    }
    const text = tr(ready ? action : 'Иди по стрелке') + (lamps ? '  ' + (P.letterLights?.length ?? 0) + '/3' : '');
    if (tip.textContent !== text) tip.textContent = text;
  }
  function snap() {
    if (!ready || taking) return;
    const q = Y.screen(point(Y,target,a));
    if (lamps) {
      Y.kindle(target.i);
      (P.letterLights ??= []).push(target.i);
      if (P.letterLights.length === targets.length) { delete P.letterLights; finish(); }
      else { save(); sfx.good(); update(); }
      return;
    }
    if (visit) { greet(Y, target); finish(); return; }
    if (!a.k) return discover(Y,q.x,q.y);
    taking = true;
    Y.snapshot = canvas => {
      Y.snapshot = null;
      if (Y.search !== state) return;
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      // Размер в метрах превращаем в пиксели с учётом масштаба и положения камеры.
      const height = { cat:2.45, post:2.8, dragonet:2, dragon:13, unicorn:4.1, deer:4.1 }[a.id];
      const depth = -point(Y,target,a).applyMatrix4(Y.cam.matrixWorldInverse).z;
      const s = clamp(height * canvas.height * Y.cam.projectionMatrix.elements[5] / (2*depth), 80, Math.min(canvas.width,canvas.height));
      const left = clamp(q.x/Y.w*canvas.width-s/2,0,canvas.width-s), top = clamp(q.y/Y.h*canvas.height-s/2,0,canvas.height-s);
      cv.getContext('2d').drawImage(canvas,left,top,s,s,0,0,256,256);
      try { localStorage.setItem(key(a),cv.toDataURL('image/jpeg',.82)); } catch { taking = false; toast('Мало места для фото'); return; }
      finish(); reward(a,q.x,q.y);
    };
  }
  function finish() {
    if (Y.search !== state) return;
    Y.search = null; Y.walker.detach(); sfx.good();
    if (done) return done();
    screen('<div class="grow"></div><div class="box">'+(a.k?'<img class="print" src="'+photo(a)+'" alt="">':'')+'<h2>'+(a.k?.name ?? a.name)+'</h2>'+btn('back','book','В альбом','gold')+'</div>',{back},'found');
  }
}
