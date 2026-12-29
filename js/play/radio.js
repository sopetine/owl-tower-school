import { S } from '../core/save.js';
import { Board } from '../core/board.js';
import { clamp } from '../core/engine.js';
import { sfx, say } from '../core/sound.js';
import { photo } from '../core/photo.js';
import { fig } from '../core/fig.js';
import { WORD } from '../data/room.js';

export default class Radio extends Board {
  pictures = {};
  show(task) {
    this.sent = 0; this.dial = -1; this.held = false; this.soundAt = 0;
    for (const id of task.listen ? task.opts : task.a) {
      if (this.pictures[id]) continue;
      const img = this.pictures[id] = new Image();
      img.src = photo(this.eng,fig(id).m,undefined,160);
    }
    this.question(`<span translate="no">${task.q}</span>`);
  }
  arrange() {
    const { W, H, top, w, task } = this;
    this.rw = Math.min(W,600,H*2.12);
    this.rh = Math.min(H*.91,this.rw*1.15,460);
    this.left = (w-this.rw)/2; this.y0 = top + (H-this.rh)*.61;
    this.step = (this.rw-24)/task.opts.length;
    this.row = this.y0+this.rh*.52; this.send = this.y0+this.rh-36;
    this.held = false; this.forest();
  }
  forest() {
    const { w,h,y0,rh,c,paper } = this;
    this.bg ??= document.createElement('canvas'); this.bg.width = paper.width; this.bg.height = paper.height;
    this.box(0,0,w,h,0,this.gradient(0,h,'#6554bc','#ff9b8d','#ffe591','#115e75'));
    for (let i=5;i>0;i--) this.oval(w*.73,y0*.76,i*23,i*23,i===1 ? '#fffbc1' : '#ffe28733');
    for (let j=0;j<3;j++) {
      const color = ['#b4698277','#645782','#223b60'][j];
      for(let x=-20;x<w+40;x+=18) {
        const y=y0+rh*.23+j*48+Math.sin(x/79+j)*40, k=18+Math.sin(x*4)*10+j*5;
        this.box(x-11,y,23,h,0,color);
        for(let l=0;l<3;l++) {
          const a=y+k*(l-1); c.beginPath(); c.moveTo(x,a-k*2); c.lineTo(x-k*.9,a); c.lineTo(x+k*.9,a); c.fill();
        }
      }
    }
    const desk=y0+rh*.9;
    this.box(0,desk,w,h,0,this.gradient(desk,h-desk,'#eb8a56','#642c49'));
    for(let i=0;i<16;i++) this.stroke([[0,desk+i*16],[w,desk+i*16]],i%3 ? 1 : 3,'#62243d40');
    this.bg.getContext('2d').drawImage(paper,0,0);
  }
  leave() { super.leave(); this.bg = null; }
  down(x,y) {
    if (this.lock) return;
    if (Math.abs(y-this.send)<=24 && Math.abs(x-this.w/2)<78) {
      if (this.dial>=0) this.transmit();
      else if (S.lang === 'ru') this.speak();
      else this.question(`<span translate="no">${this.task.q.split(' · ').map((word,i) => i === this.sent ? `<b>${word}</b>` : word).join(' · ')}</span>`);
    } else if (Math.abs(y-this.row)<Math.max(34,this.rh*.21)) {
      this.held = true; this.tune(x,true);
    }
  }
  move(x) { if (this.held && !this.lock) this.tune(x); }
  up() { this.held = false; }
  tune(x,repeat = false) {
    const i = clamp(Math.floor((x-this.left-12)/this.step),0,this.task.opts.length-1);
    if (this.dial===i && !repeat) return;
    this.dial = i; this.soundAt = this.t+.13; sfx.tap();
  }
  async transmit() {
    const { task, dial } = this, id = task.opts[dial];
    this.lock = true; this.soundAt = 0;
    if (id !== task.a[this.sent]) {
      await this.wrong(); if (!this.hud) return;
      this.lock = false; this.dial = -1; this.speak(); return;
    }
    say(WORD[id][0]); this.sent++; this.flash = this.t;
    if (this.sent === task.a.length) return this.complete(this.w/2,this.send);
    sfx.chime(this.sent); await this.wait(.65); if (!this.hud) return;
    this.dial = -1; this.lock = false;
  }
  draw() {
    const { c,w,h,t,task,dial,rw:b,rh:d,left:x,y0:y,row,send,step } = this;
    if (this.soundAt && t>=this.soundAt) { say(WORD[task.opts[dial]][0]); this.soundAt = 0; }
    c.drawImage(this.bg,0,0,w,h);
    for(let i=0;i<20;i++) this.oval((i*73+t*8)%w,h*.45+Math.sin(t*.7+i*2)*h*.38,2,2,'#fffdbcaa');
    this.oval(w/2,y+d,b*.5,12,'#3e15357a');
    this.stroke([[x+b*.76,y+8],[x+b*.91,y-d*.25]],5,'#502b48');
    this.stroke([[x+b*.76,y+8],[x+b*.91,y-d*.25]],2,'#fff6d5');
    this.oval(x+b*.91,y-d*.25,6,6,'#ffcc74');
    this.box(x,y+6,b,d,28,'#70273a');
    this.box(x,y,b,d,28,this.gradient(y,d,'#ffcf7a','#e75139','#952d3a'));
    this.box(x+6,y+6,b-12,d-12,23,this.gradient(y,d,'#055165','#1d9295','#093551'));
    const mid=y+d*.15, r=Math.min(41,d*.112), id=task.a[Math.min(this.sent,task.a.length-1)];
    for (const side of [-1,1]) {
      const cx = w/2+side*b*.337;
      this.oval(cx,mid,r+3,r+3,'#ffd283'); this.oval(cx,mid,r,r,'#182941');
      for(let i=-3;i<=3;i++) {
        const a=Math.sqrt(1-(i*.24)**2)*r*.91;
        this.stroke([[cx-a,mid+i*r*.24],[cx+a,mid+i*r*.24]],r*.11,'#b47744');
      }
    }
    this.box(x+b*.25,mid-r,b*.5,2*r,12,'#10223c');
    if (task.listen && S.lang !== 'ru') {
      this.label(WORD[id][0], w/2, mid, Math.min(24,r), '#fff3af', b*.45);
    } else if (!task.listen) {
      const img=this.pictures[id];
      if(img.complete) c.drawImage(img,w/2-r,mid-r,r*2,r*2);
    } else {
      for(let i=-9;i<=9;i++) {
        const a=(.15+.7*Math.abs(Math.sin(i*.8+t*6)))*r*(1-Math.abs(i)/13), u=w/2+i*b*.021;
        this.stroke([[u,mid-a],[u,mid+a]],b*.01,i<0 ? '#80f5d4' : '#ffe478');
      }
    }
    const sh = Math.min(92,d*.33);
    this.box(x+10,row-sh/2,b-20,sh,10,'#ffedbe');
    task.opts.forEach((k,i) => {
      const u=x+12+step*(i+.5), active = dial===i;
      if(active) this.box(u-step/2+1,row-sh/2+2,step-2,sh-4,9,'#ffc04d');
      for(let j=-3;j<=3;j++) this.box(u+j*step/8,row+sh/2-(j ? 8 : 14),2,j?6:12,1,'#875337');
      if (task.listen) {
        const img=this.pictures[k], s=Math.min(step,sh-11);
        if (img.complete) c.drawImage(img,u-s/2,row-s/2-4,s,s);
      } else this.label(WORD[k][0],u,row-5,Math.min(22,step*.32),'#282042',step-6);
      if(active) this.stroke([[u,row+sh/2-14],[u,row+sh/2+6]],5,'#e13634');
    });
    const n=task.a.length;
    for(let i=0;i<n;i++) {
      const u=w/2+(i-(n-1)/2)*18;
      this.oval(u,y+d*.31,6,6,i<this.sent ? '#92ff87' : i===this.sent ? '#ffe06a' : '#113844');
    }
    for(const side of [-1,1]) {
      const u=w/2+side*b*.35, a=(dial+1)*.8-2;
      this.oval(u,send,21,21,'#ffa657'); this.oval(u,send,17,17,'#402d45');
      this.stroke([[u,send],[u+12*Math.sin(a),send-12*Math.cos(a)]],3,'#ffedbf');
    }
    this.button(w/2,send,Math.min(156,b*.49),dial<0 ? 'Слушать' : this.sent===n ? 'В эфире! Не чихать!' : 'Передать');
    if (d>285) this.label(dial<0 ? 'Веди по шкале! Тише, там кто-то шепчет!' : WORD[task.opts[dial]][0],w/2,(row+sh/2+send-22)/2,18,'#fff3af');
    if (t-this.flash<.6) {
      const a=(t-this.flash)*60;
      for(let i=0;i<12;i++) this.oval(w/2+Math.cos(i*2.4)*a,mid+Math.sin(i*2.4)*a,3,3,'#ffffbf');
    }
  }
}
