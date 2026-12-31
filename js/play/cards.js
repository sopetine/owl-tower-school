import { S } from '../core/save.js';
import { Board } from '../core/board.js';
import { shuffle, int, clamp } from '../core/engine.js';
import { sfx } from '../core/sound.js';

const ranks = { get r() { return '0123456789'.split('').concat(S.lang === 'ru' ? ['10','В','Д','К','Т'] : ['10','J','Q','K','A']); } };
const ink = ['#203456','#d1334d','#197264','#d6512c'];
const suit = ['M0 -11C-4 -6 -15 1 -8 6Q-4 9 -1 4L-4 10H4L1 4Q4 9 8 6C15 1 4 -6 0 -11',
  'M0 10C-20 -4 -6 -16 0 -6C6 -16 20 -4 0 10',
  'M-1 5C-11 13 -14 -4 -5 -3C-12 -14 12 -14 5 -3C14 -4 11 13 1 5L4 10H-4Z',
  'M0 -11L9 0L0 11L-9 0Z'].map(s => new Path2D(s));
const range = n => Array.from({length:n},(_,i) => i);
const pair = a => a.findIndex((v,i) => a.some((b,j) => i!==j && b.r===v.r));
const remove = (a,v) => a.splice(a.indexOf(v),1);
const order = (a,b) => a.r-b.r || a.s-b.s;
const stack = first => shuffle(range(15-first).flatMap(i => range(4).map(s => ({s,r:i+first}))));

export default class Cards extends Board {
  show({ mode, q, kid }) {
    this.mode = mode; this.first = this.second = this.lastCard = null;
    this.prompt = ''; this.page = this.farPage = 0; this.end = false; this.targets = [];
    if (mode === 'memo' || mode === 'ten') {
      const list = mode==='memo' ? stack(6).slice(0,kid ? 4 : 8) :
        range(kid ? 3 : 4).map(i => ({r:5-i,s:i}));
      this.grid = shuffle(list.flatMap(a => [a,mode==='memo' ? {...a} : {r:10-a.r,s:3-a.s}]));
      this.count = 0; this.message(q);
    } else if (mode==='queen') {
      const all = shuffle([{s:0,r:12},...range(kid ? 4 : 8).flatMap(i =>
        shuffle([0,1,2,3]).slice(0,2).map(s => ({r:[7,9,11,13,6,8,10,14][i],s})))]);
      this.me = all.splice(0,Math.ceil(all.length/2)).sort(order); this.owlHand = all;
      this.drawn = false; this.owlPairs(); this.queenTurn();
    } else {
      this.limit = kid ? 4 : 6; this.deck = stack(kid ? 10 : 6);
      this.trump = this.deck[0].s; this.me = []; this.owlHand = []; this.table = [];
      this.attack = true; this.refill(); this.turn();
    }
    this.layout();
  }
  message(s) {
    this.task.say = s;
    if (this.prompt !== s) {
      this.prompt = s;
      this.hud.task(s,'text');
      const el = this.hud.taskEl;
      if (this.top && el.offsetTop + el.offsetHeight + 6 > this.top) this.layout();
    }
  }
  arrange() {
    this.targets=[]; const {w,h,c,paper} = this;
    this.bg ??= document.createElement('canvas'); this.bg.width = paper.width; this.bg.height = paper.height;
    this.box(0,0,w,h,0,this.gradient(0,h,'#411e37','#bf7045','#663327'));
    for(let x=0;x<w;x+=6) this.stroke([[x,0],[x+3,h]],1.2,'#fbb86147');
    this.box(7,7,w-14,h-14,38,'#efb569');
    this.box(10,10,w-20,h-20,35,'#182b41');
    const g=c.createRadialGradient(w*.5,h*.52,0,w*.5,h*.52,Math.hypot(w,h)*.52);
    g.addColorStop(0,'#25897a'); g.addColorStop(1,'#092a39');
    this.box(13,13,w-26,h-26,33,g);
    c.setLineDash([4,6]); c.strokeStyle='#ffe48988'; c.lineWidth=1.4;
    c.beginPath(); c.roundRect(19,19,w-38,h-38,28); c.stroke(); c.setLineDash([]);
    for(let i=0;i<1600;i++) this.oval(24+Math.random()*(w-48),24+Math.random()*(h-48),1,.65,'#fff4bf14');
    this.bg.getContext('2d').drawImage(paper,0,0);
  }
  leave() { super.leave(); this.bg = null; }
  down(x,y) {
    if (this.lock || !this.targets) return;
    const hit = this.targets.find(b => Math.abs(b.x-x)<=b.w/2 && Math.abs(b.y-y)<=b.h/2);
    if (hit) { this.targets=[]; sfx.tap(); hit.act(); this.redraw = 0; }
  }
  // Мемори и Десятка оставляют открытыми только найденные пары.
  async flip(v) {
    if (v===this.first) { this.first = null; return; }
    if (!this.first) { this.first=v; this.flipped=this.t; return; }
    this.lock = true; this.second=v; this.flipped=this.t;
    const a = this.first, ten = this.mode==='ten', ok = ten ? a.r+v.r===10 : a.s===v.s && a.r===v.r;
    if (ten) this.message(a.r+' + '+v.r+' = '+(a.r+v.r));
    else this.message(ok ? 'Нашлась пара! Обнялись и плачут!' : 'Запомни их места! Они не умеют сидеть тихо!');
    if (ok) sfx.chime(this.count%5);
    await this.wait(ok ? .48 : 1);
    if (ok) { a.gone = v.gone = true; this.count++; }
    this.first = this.second = null;
    if (this.count*2===this.grid.length) return this.done('Все пары собраны! Свадьба!');
    this.message(this.task.q); this.lock = false;
  }
  // Пиковая дама. У каждого достоинства ровно две карты, только дама без пары.
  owlPairs() {
    let i; while ((i=pair(this.owlHand))>=0) {
      const r=this.owlHand[i].r; this.owlHand=this.owlHand.filter(v => v.r!==r);
    }
  }
  async queenTurn() {
    this.first=this.lastCard=null; this.page=this.farPage=0;
    if (pair(this.me)>=0) { this.message('Найди пару по рангу'); this.lock=false; return; }
    if (!this.me.length || !this.owlHand.length) return this.done(this.me.length ? 'Дама осталась у тебя! Предложи ей чаю!' : 'Дама у совы! Сова делает вид, что ничего!');
    if (this.drawn) {
      this.message('Сова тянет карту! Не подмигивай!'); this.lock=true; await this.wait(.85);
      this.owlHand.push(this.me.splice(int(0,this.me.length-1),1)[0]); this.owlPairs(); sfx.flap();
      this.drawn=false; return this.queenTurn();
    }
    this.owlHand=shuffle(this.owlHand); this.message('Тяни карту у совы! Она косится!'); this.lock=false;
  }
  async queen(v,back) {
    if (back) {
      if (pair(this.me)>=0) { this.message('Сначала убери пары'); return; }
      remove(this.owlHand,v); this.me.unshift(v); this.page=0; this.lastCard=v; this.drawn=true;
      this.lock=true; this.message('Карта открыта'); sfx.flap(); await this.wait(.8);
      return this.queenTurn();
    }
    if (pair(this.me)<0) return;
    if (v===this.first) { this.first=null; return; }
    if (!this.first || v.r!==this.first.r) {
      this.first=v; this.message('Ищи пару для '+ranks.r[v.r]); return;
    }
    remove(this.me,v); remove(this.me,this.first); sfx.chime(); this.queenTurn();
  }
  // Подкидной. Сначала пополняет руку ходивший. Козырь уходит последним.
  refill() {
    const hands=[this.me,this.owlHand];
    for (const hand of this.attack ? hands : hands.reverse()) {
      while (hand.length<this.limit && this.deck.length) hand.push(this.deck.pop());
      hand.sort((a,b) => (a.s===this.trump)-(b.s===this.trump) || order(a,b));
    }
  }
  legal(v, attack = this.attack) {
    const {table,trump} = this;
    if (attack) return !table.length || table.some(c => c.r===v.r);
    const a=table.at(-1);
    return v.s===a.s ? v.r>a.r : v.s===trump;
  }
  turn() {
    this.lock=false; this.page=0;
    const can = this.me.some(v => this.legal(v));
    if (this.attack) this.message(!this.table.length ? 'Твой ход' : can ? 'Подкинь или нажми «Бито»' : 'Нажми «Бито»');
    else this.message(can ? 'Побей или возьми!' : 'Возьми карты');
  }
  async play(v) {
    if (!this.legal(v)) {
      this.message(this.attack ? 'Нужен ранг со стола' : this.table.at(-1).s===this.trump ? 'Нужен старший козырь' : 'Нужна старшая или козырь'); return;
    }
    remove(this.me,v); this.table.push(v); this.lock=true; this.message('Ход совы! Она угукает про себя!'); sfx.flap();
    await this.wait(.55); this.reply();
  }
  async reply() {
    this.lock=true;
    const {table,owlHand,me,attack} = this;
    if (!attack && (table.length===6 || !me.length || !owlHand.length)) return this.clear(false);
    const v=owlHand.find(c => this.legal(c,!attack));
    if (!v) return this.clear(attack);
    remove(owlHand,v); table.push(v); sfx.flap();
    if (attack && (table.length===6 || !owlHand.length || !me.length)) {
      await this.wait(.65); return this.clear(false);
    }
    this.turn();
  }
  async clear(take) {
    this.lock=true;
    const defender = this.attack ? this.owlHand : this.me;
    this.message(!take ? 'Бито! Карты спать!' : this.attack ? 'Сова берёт! Крыльев уже не хватает!' : 'Ты берёшь! Зато веер красивый!');
    await this.wait(.67);
    if (take) defender.push(...this.table);
    this.table=[]; this.refill(); sfx.flap();
    if (!this.me.length || !this.owlHand.length)
      return this.done(!this.me.length ? !this.owlHand.length ? 'Ничья! Обе стороны молодцы!' : 'У тебя кончились карты! А у совы нет!' : 'Сова закончила первой! Она тренировалась ночью!');
    if (!take) this.attack=!this.attack;
    if (this.attack) this.turn(); else this.reply();
  }
  done(title) {
    this.end = true; this.message(title); this.complete(this.w/2,this.h/2);
  }
  pip(s,x,y,r,color=ink[s]) {
    const c=this.c; c.save(); c.translate(x,y); c.scale(r/10,r/10); c.fillStyle=color; c.fill(suit[s]); c.restore();
  }
  portrait(v) {
    const queen=v.r===12, c=this.c;
    this.oval(0,3,16,17,ink[v.s]); this.oval(0,-1,14,16,queen?'#43305a':'#7c4236');
    this.oval(0,0,10,11,'#ffcf9a');
    for (const i of [-1,1]) {
      this.oval(i*4,0,1.6,2.3,'#30203d'); this.oval(i*6,4,2.7,1.4,'#eb8c76');
      if (queen) this.oval(i*11,6,2,3,'#ffe69c');
      if (v.r===13) this.oval(i*3,5,4,2,'#764035',i*.3);
    }
    c.fillStyle='#ee9f32'; c.fill(new Path2D('M-10 -8L-13 -19L-5 -14L0 -22L6 -14L13 -19L10 -8Z'));
    this.pip(v.s,0,-13,3.5); this.pip(v.s,0,15,4,'#ffdb7f');
  }
  card(v,x,y,w,back,glow,act) {
    const c=this.c, h=w*1.36;
    if (act) this.targets.push({x,y,w:Math.max(w+3,46),h:Math.max(h+2,46),act});
    c.save(); c.translate(x,y);
    const flip = this.mode==='memo' && v===(this.second || this.first) && this.t-this.flipped<.24;
    const k = flip ? Math.cos((this.t-this.flipped)*Math.PI/.24) : -1;
    if (k>0) back=true;
    c.scale(w/72*Math.abs(k),w/72);
    this.box(-36,-45,72,98,8,'#09183588');
    if (glow) this.box(-39,-52,78,104,10,'#ffcf42');
    this.box(-36,-49,72,98,8,this.gradient(-49,98,'#fff','#fff1d2'));
    if (back) {
      this.box(-32,-45,64,90,6,this.gradient(-45,90,'#494795','#32265e'));
      for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) this.pip(3,i*12,j*17,5,'#af9ad04a');
      this.oval(0,0,22,22,'#e5a551'); this.oval(0,0,20,20,'#212654');
      for(const k of [-1,1]) { this.oval(8*k,-1,8,10,'#ffe4a7',k*.3); this.oval(7*k,-1,4,5,'#281944'); this.oval(7*k-1,-3,1,1,'#fff'); }
      this.pip(3,0,8,4,'#f69c3c');
    } else {
      for(let i=0;i<2;i++) {
        this.label(ranks.r[v.r],-21,-32,24,ink[v.s],25,'Title'); this.pip(v.s,19,-32,10);
        c.rotate(Math.PI);
      }
      if(v.r>=11 && v.r<=13) this.portrait(v);
      else if(v.r===14) this.pip(v.s,0,0,20);
      else {
        const n=Math.floor(v.r/2);
        for(let i=0;i<n;i++) for(const k of [-1,1]) this.pip(v.s,k*14,(i-(n-1)/2)*Math.min(17,34/Math.max(1,n-1)),n>3 ? 4.5 : 6.5);
        if(v.r%2) this.pip(v.s,0,0,6);
      }
    }
    c.restore();
  }
  spread(hand,back,y,width) {
    const queen=this.mode==='queen', key=back?'farPage':'page';
    const slots=Math.floor((this.W-12)/(width+5)), n=hand.length>slots ? slots-1 : slots;
    const pages=Math.ceil(hand.length/n); if(this[key]>=pages) this[key]=0;
    const shown=hand.slice(this[key]*n,this[key]*n+n);
    const x0=this.w/2-(shown.length-1+(pages>1 ? 1 : 0))*(width+5)/2;
    shown.forEach((v,i) => {
      const hot=queen ? this.first===v || this.lastCard===v : !this.lock && this.legal(v);
      this.card(v,x0+i*(width+5),y-(hot ? 4 : 0),width,back,hot,()=>queen ? this.queen(v,back) : this.play(v));
    });
    if (pages>1) {
      const x=x0+shown.length*(width+5);
      this.button(x,y,width,'Ещё'); this.targets.push({x,y,w:width+4,h:48,act:()=>this[key]=(this[key]+1)%pages});
    }
  }
  draw() {
    const {w,h,W,H,top,mode,table} = this;
    this.c.drawImage(this.bg,0,0,w,h); this.targets=[];
    if (mode==='memo'||mode==='ten') {
      const n=this.grid.length, cols=n===16 && H<265 && W>390 ? 8 : n===16 && H<316 && W>305 ? 6 : 4, rows=Math.ceil(n/cols);
      const dx=Math.min(110,(W-12)/cols,Math.max(47,(H-14)/rows/1.36)), dy=Math.min(dx*1.36,(H-14)/rows);
      this.grid.forEach((v,i) => {
        const up = v===this.first || v===this.second;
        if (!v.gone) this.card(v,w/2+(i%cols-(cols-1)/2)*dx,top+H/2+(Math.floor(i/cols)-(rows-1)/2)*dy,Math.min(dx-5,dy/1.36-4),mode==='memo'&&!up,up,()=>this.flip(v));
      });
    } else {
      const width=clamp(Math.min((W-12)/6-5,(H-54)/3),46,91), y=top+H-width*.68-12;
      this.spread(this.me,false,y,width);
      if(mode==='queen') {
        this.spread(this.owlHand,true,top+width*.68+12,width);
        const cy = top+H/2;
        if (H > 390) {
          const c = this.c;
          this.oval(w/2,cy-14,46,46,'#f7c55b'); this.oval(w/2,cy-14,43,43,'#fff4bf');
          c.save(); c.translate(w/2,cy-14); c.scale(1.8,1.8); this.portrait({s:0,r:12}); c.restore();
        }
        this.label(this.first ? 'Выбрана карта '+ranks.r[this.first.r] : 'Сова   ·   '+this.owlHand.length+'     /     Ты   ·   '+this.me.length,w/2,cy+(H>390 ? 55 : 0),18,'#fff3bd');
      } else {
        this.label('Козырь',w/2-97,top+14,17); this.pip(this.trump,w/2-50,top+14,11,'#ffd78a');
        this.label('Колода '+this.deck.length+'    Сова '+this.owlHand.length,w/2+48,top+14,17);
        const b=Math.min(width,(W-128)/4,(H-1.36*width-54)/1.65), cy=(top+30+y-width*.68)/2;
        if (!table.length) {
          this.card(null,w/2,cy,b,true);
        } else {
          const n=Math.ceil(table.length/2), button=!this.lock && (this.attack || table.length%2);
          table.forEach((v,i) => this.card(v,w/2-(button ? 52 : 0)+(Math.floor(i/2)-(n-1)/2)*b*1.35+(i%2-.5)*b*.35,cy+(i%2-.5)*b*.25,b,false,false));
          if (button) {
            const x=w/2+n*b*.675+4;
            this.button(x,cy,98,this.attack ? 'Бито' : 'Взять'); this.targets.push({x,y:cy,w:100,h:48,act:()=>this.clear(!this.attack)});
          }
        }
      }
    }
    if(this.end) {
      this.box(w/2-139,top+H/2-27,278,54,25,'#18203f');
      this.label(this.prompt,w/2,top+H/2,21,'#ffde8e',252);
    }
  }
}
