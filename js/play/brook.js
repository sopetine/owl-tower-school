import { Board } from '../core/board.js';
import { clamp, int } from '../core/engine.js';
import { sfx } from '../core/sound.js';

const distance = ([x,y],[a,b]) => Math.hypot(x-a,y-b);
const leaf = ['#40b67a','#89d646','#28a98c'];
export default class Brook extends Board {
  show(task) {
    this.spring = int(2,4)/6; this.flow = this.bloom = 0; this.goal = -1;
    this.question(task.q);
  }
  // Поворот телефона меняет направление русла, но сохраняет пример и выбранную клумбу.
  arrange() {
    const { W,H,pad,top } = this;
    this.wide = W > H; const long = this.wide ? W : H, short = this.wide ? H : W;
    const spot = (u,v) => this.wide ? [pad+v*long,top+u*short] : [pad+u*short,top+v*long];
    this.r = clamp(short*.092,24,43);
    this.source = spot(this.spring, .16);
    this.beds = [.17,.5,.83].map(u => spot(u,.85));
    this.rocks = [spot(this.spring,.43)];
    if (!this.task.kid) this.rocks.push(spot(this.spring > .5 ? .32 : .68,.6));
    this.dragging = false; this.block = 0; this.swim = 0;
    this.path = [this.source];
    if (this.goal >= 0) this.path.push(spot(this.spring > .5 ? .85 : .15,.45),this.beds[this.goal]);
    this.sand();
  }
  // Песок, древесные годовые кольца и ракушки рисуются один раз.
  sand() {
    const { w,h,c,paper } = this;
    this.bg ??= document.createElement('canvas'); this.bg.width = paper.width; this.bg.height = paper.height;
    this.box(0,0,w,h,0,this.gradient(0,h,'#68333a','#e38c4a','#a34932'));
    for (let x=2;x<w;x+=5) this.stroke([[x,0],[x+4,h*.5],[x,h]],1.2,'#ffeca14d');
    this.box(8,7,w-16,h-14,28,'#773122');
    this.box(10,12,w-20,h-23,26,this.gradient(0,h,'#c07a43','#ffe6a2','#f5bd6b'));
    for (let i=0;i<w*h/110;i++) {
      const x=18+Math.random()*(w-36), y=20+Math.random()*(h-40);
      this.oval(x,y,Math.random()*2,.95,i%2 ? '#a0561e38' : '#ffffdd77',i);
    }
    for (let i=0;i<12;i++) {
      const x=i%2 ? w-21 : 21, y=h*(i+1)/13;
      for (let j=-3;j<=3;j++) this.oval(x+Math.sin(j*.34)*7,y-Math.cos(j*.34)*7,2.6,8,j%2 ? '#ffb58b' : '#fff2c6',j*.34);
    }
    this.bg.getContext('2d').drawImage(paper,0,0);
  }
  leave() { super.leave(); this.bg = null; }
  down(x,y) {
    if (this.lock) return;
    if (distance(this.source,[x,y]) < this.r*1.6) { this.path = [this.source]; sfx.bubble(); }
    else if (distance(this.path.at(-1),[x,y]) > this.r*1.3) return;
    this.dragging = true; this.move(x,y);
  }
  move(x,y) {
    if (!this.dragging || this.lock) return;
    const last = this.path.at(-1), d = distance(last,[x,y]); if (d < 3) return;
    // Проверяем весь отрезок даже при редких событиях касания.
    for (let i=1,n=Math.ceil(d/5);i<=n;i++) {
      const p = [last[0]+(x-last[0])*i/n,last[1]+(y-last[1])*i/n];
      if (p[0]<16 || p[0]>this.w-16 || p[1]<this.top || p[1]>this.bottom) break;
      if (this.rocks.some(r => distance(r,p)<this.r*.93)) {
        if (this.block < this.t) sfx.stone(); this.block = this.t+.32; break;
      }
      this.path.push(p);
      const goal = this.beds.findIndex(b => distance(b,p)<this.r*1.15);
      if (goal >= 0) { this.water(goal); break; }
    }
  }
  up(x,y) { this.move(x,y); this.dragging = false; }
  async water(i) {
    this.lock = true; this.dragging = false; this.goal = i; this.path.push(this.beds[i]); sfx.splash();
    await this.tween(.84,k => this.flow = k);
    if (this.task.opts[i] === this.task.a) {
      this.tween(.85,k => this.swim = k); this.tween(.7,k => this.bloom = k); this.complete(...this.beds[i]);
    } else {
      await this.wrong(); if (!this.hud) return;
      this.goal = -1; this.flow = 0; this.path = [this.source]; this.lock = false;
    }
  }
  draw() {
    const { w,h,c,r,t,source:[x,y],path,flow } = this;
    c.drawImage(this.bg,0,0,w,h);
    if (path.length>1) {
      this.stroke(path,26,'#fff0b1'); this.stroke(path,22,'#b56a35'); this.stroke(path,13,'#db904b');
      const wet = path.slice(0,1+Math.floor((path.length-1)*flow));
      this.stroke(wet,17,'#267db3'); this.stroke(wet,12,'#5cdff0');
      for (let i=Math.floor(t*24)%9;i<wet.length;i+=9) this.oval(...wet[i],2,2,'white');
      if (!flow) this.oval(...path.at(-1),11,11,this.block>t ? '#ff683b' : '#fff8ca');
    }
    for (const [a,b] of this.rocks) {
      this.oval(a,b+6,r*.95,r*.74,'#a5633677');
      this.oval(a,b,r*.9,r*.75,this.gradient(b-r,r*2,'#d9d8d4','#79747c','#514151'),-.3);
      this.oval(a-r*.2,b-r*.35,r*.42,r*.14,'#ffffff80',-.38);
      for (let i=0;i<4;i++) this.oval(a+.5*r+i*2,b+r*.42,4,3,i%2 ? '#96bd4f' : '#579651',i);
    }
    this.oval(x,y,r*1.48,r*1.32,'#99552e');
    this.oval(x,y,r*1.4,r*1.23,this.gradient(y-r,2*r,'#147aa7','#2ac5e3','#a3fff6'));
    c.beginPath(); c.ellipse(x,y,r*(.92+.12*Math.sin(t*4)),r*.78,0,0,6.29); c.strokeStyle='#dcfffe'; c.lineWidth=2; c.stroke();
    const n = Math.floor((path.length-1)*this.swim*.88), [a,b] = path[n], [u,v] = path[Math.max(0,n-4)];
    const size = r/30*(1-.32*this.swim);
    c.save(); c.translate(a,b); c.rotate(Math.atan2(b-v,a-u)+.22*Math.sin(t*6)); c.scale(size,size);
    this.oval(-15,-4,10,4,'#ff853e',.56); this.oval(-15,4,10,4,'#ff853e',-.56);
    this.oval(3,0,15,10,'#ff7629'); this.oval(2,0,5,10,'#ffeed1',-.18); this.oval(11,-2,3,3,'#34223a'); c.restore();
    if (path.length===1 || this.block>t) {
      const msg=this.block>t ? 'Обойди камень! Он спит!' : 'Веди от рыбки! Она штурман!', b=Math.max(this.top+14,y-r*1.98);
      this.box(x-62,b-14,124,28,14,'#704126'); this.label(msg,x,b,16);
    }
    this.beds.forEach(([a,b],i) => {
      const k = i===this.goal ? this.bloom : 0;
      this.oval(a,b+6,r*1.16,r,'#b47438');
      for(let j=0;j<10;j++) {
        const f = j*.628+t*.08;
        this.oval(a+Math.cos(f)*r,b+Math.sin(f)*r,r*.42,r*.19,leaf[j%3],f);
        if (k) this.oval(a+Math.cos(f)*r,b+Math.sin(f)*r,r*.58*k,r*.32*k,i===1 ? '#ff6682' : '#fffce3',f);
      }
      this.oval(a,b,r,r,this.gradient(b-r,2*r,'#fff7ce','#ffc566'));
      this.label(this.task.opts[i],a,b+1,r*1.02,'#66321f');
    });
  }
}
