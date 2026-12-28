'use strict';

const FieldView=(()=>{
  const {W,H,blocks}=DroneOps;
  const tau=Math.PI*2, cyan='#21f4ff',pink='#ff368a',gold='#ffcc54',ink='#04132c';
  function path(c,points,fill,stroke,width=2) {
    c.beginPath();
    for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function circle(c,x,y,r,fill,stroke,width=2,start=0,end=tau) {
    c.beginPath();c.arc(x,y,r,start,end);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function hex(c,x,y,r,fill,stroke,n=6,rotation=0) {
    const p=[];for(let i=0;i<=n;i++)p.push(x+Math.cos(i*tau/n+rotation)*r,y+Math.sin(i*tau/n+rotation)*r);
    path(c,p,fill,stroke);
  }
  function glow(c,col,blur=9){c.shadowColor=col;c.shadowBlur=blur;}
  function grid(c) {
    c.fillStyle='#04091d';c.fillRect(0,0,W,H);
    CoverArt.light(c,515,283,592,'23,76,152',.35);
    CoverArt.light(c,89,517,392,'70,16,149',.28);
    CoverArt.light(c,930,226,367,'78,21,136',.28);
    for(let x=0;x<W;x+=30)for(let y=0;y<H;y+=30){
      c.strokeStyle='#358ce520';c.lineWidth=.9;c.strokeRect(x,y,30,30);
      if(x%90===0&&y%90===0){c.fillStyle='#537bcb76';c.fillRect(x-1.5,y-1.5,3,3);}
    }
    c.save();
    c.strokeStyle='#1a78b780';c.lineWidth=2;c.strokeRect(5,5,W-10,H-10);
    for(let i=20;i<W-20;i+=24){
      c.fillStyle=i%120===20?cyan:'#256495';c.fillRect(i,6,12,3);c.fillRect(i,H-9,12,3);
    }
    for(let i=20;i<H-20;i+=24){c.fillStyle='#399dde';c.fillRect(6,i,3,10);c.fillRect(W-9,i,3,10);}
    // Mái nhà có quạt máy, đèn cảnh báo và cửa kính.
    for (const [i,{x,y,w,h}] of blocks.entries()) {
      const rim=['#439dff','#bc67ff','#f3449b'][i%3];
      c.save();c.translate(x,y);
      c.fillStyle='#04071cd9';c.fillRect(9,13,w,h);
      c.fillStyle='#060923';c.fillRect(0,0,w,h);
      glow(c,rim,8);c.strokeStyle=rim;c.lineWidth=1.6;c.strokeRect(1,1,w-2,h-2);c.shadowBlur=0;
      c.fillStyle='#152352';c.fillRect(6,7,w-12,h-15);
      c.fillStyle='#080e29';c.fillRect(12,12,w-24,h-24);
      for (let p=11;p<w-12;p+=10) {
        c.fillStyle=(p+i)%3===0 ? '#fbc163' : rim;
        c.fillRect(p,3,5,2);c.fillRect(p,h-6,5,2);
      }
      for (let p=16;p<h-11;p+=12) {
        c.fillStyle=(p*i)%7>1?rim:'#303d71';c.fillRect(4,p,2,6);c.fillRect(w-6,p,2,6);
      }
      for(let p=23;p<h-18;p+=10){c.fillStyle='#17275b';c.fillRect(15,p,w-30,3);}
      if(w>79){
        const u=w/2,v=h*.46;
        c.fillStyle='#0b1436';c.fillRect(u-26,v-26,52,52);
        circle(c,u,v,21,ink,'#465da3',2);circle(c,u,v,16,null,'#2e3e75',1);
        for(let k=0;k<6;k++){
          const a=tau*k/6;path(c,[u,v,u+Math.cos(a)*17,v+Math.sin(a)*17,u+Math.cos(a+.65)*12,v+Math.sin(a+.65)*12],'#263964');
        }
        circle(c,u,v,5,'#1d2a57','#4b5892',1);
        for(let j=0;j<3;j++)path(c,[w/2-14+j*10,h-17,w/2-9+j*10,h-23],null,'#ffb345',3);
      }
      c.restore();
    }
    c.restore();
  }
  function drone(c,d,t) {
    c.save();c.translate(d.x,d.y);c.rotate(d.angle);
    CoverArt.light(c,0,0,56,'0,200,255',.26);
    const len=d.boosted?53:23;
    for(const i of [-1,1]) {
      path(c,[-len-8,i*10,-8,i*7,-8,i*13],d.boosted?'#ff60d7cc':'#51e4ff8f');
      path(c,[-12,i*14,12,-i*14],null,'#789cca',6);
      for(const k of [-1,1]) {
        const x=k*13,y=i*13;
        circle(c,x,y,8,ink,cyan);circle(c,x,y,5,null,'#64f5ff',2,t*22,t*22+4);
        circle(c,x,y,2,'#fff');
      }
    }
    path(c,[-15,-7,4,-10,19,0,4,10,-15,7,-9,0],'#f2f6ff','#126694');
    path(c,[4,-6,13,0,4,6,-1,0],ink,cyan,1.6);
    if(d.cargo){c.fillStyle=gold;c.fillRect(-13,-6,12,12);c.fillStyle='#9e5017';c.fillRect(-9,-6,3,12);}
    c.restore();
  }
  function tower(c,u,lvl,t) {
    const col=u.color;
    c.save(); c.translate(u.x,u.y);
    CoverArt.light(c,0,0,47,u.i===0?'0,210,255':u.i===1?'255,108,31':'138,68,255',.46);
    hex(c,0,0,24,'#10204d',col,8,.4);circle(c,0,0,16,'#081433',col,1);
    c.rotate(u.angle);
    if(u.i===0){
      for(const offset of [-5,5]){c.fillStyle='#729ed6';c.fillRect(1,offset-2,26,4);c.fillStyle=col;c.fillRect(21,offset-2,6,4);}
      hex(c,0,0,10,'#3385ae',cyan,6);
    }else if(u.i===1){
      c.fillStyle='#ff9148';c.fillRect(0,-7,24,14);c.fillStyle='#642f3b';c.fillRect(3,-4,17,8);
      circle(c,0,0,10,'#482239',col,3);circle(c,0,0,4,gold);
    }else{
      hex(c,0,0,13,'#6634bf',col,3,t*2);hex(c,0,0,11,null,'#ebe1ff',3,t*2+1);
    }
    c.restore();
    for(let j=0;j<Math.min(8,lvl);j++){c.fillStyle=col;c.fillRect(u.x-2.5*(Math.min(8,lvl)-1)+j*5,u.y+26,3,3);}
  }
  function virus(c,e,t,boss=false,vertical=false) {
    c.save();c.translate(e.x,e.y);
    if(vertical)c.rotate(-Math.PI/2);
    const r=e.r, col=e.slow>0?'#bd8eff':e.kind===2?'#ff8248':pink;
    if (boss){
      c.rotate(.085*Math.sin(t*6));
      CoverArt.light(c,0,0,115,'251,30,140',.65);
      const charge=1-Math.min(1,e.attack/4);
      circle(c,0,0,76,null,'#ff275f',4,-Math.PI/2,tau*charge-Math.PI/2);
      if(e.shield>0){
        hex(c,0,0,68,'#00aaec33',cyan,10,t*.7);
        for(let j=0;j<e.maxShield;j++)circle(c,0,0,62,null,j<e.shield?cyan:'#383975',4,t+j*tau/e.maxShield,t+(j+1)*tau/e.maxShield-.09);
      }
    }
    c.scale(r/16,r/16);
    const tick=t*4;
    for(let j=0;j<8;j++) {
      const a=tau*j/8+Math.sin(tick)*.24,dx=Math.cos(a),dy=Math.sin(a),l=15+Math.cos(tick+j)*2;
      path(c,[dx*9,dy*9,dx*l,dy*l],null,col,1.55);circle(c,dx*l,dy*l,1.7,col);
    }
    glow(c,col); hex(c,0,0,12,e.flash>0?'#fff':'#3c0d36',col,e.kind===1?4:8,e.kind===1?0:.39);c.shadowBlur=0;
    path(c,[-8,-4,-2,-1,-2,2,-7,0],col);path(c,[8,-4,2,-1,2,2,7,0],col);
    if (boss)path(c,[-5,7,-3,5,0,7,3,5,5,7],null,'#ffa9d6',1.3);
    c.restore();
    if(!boss&&e.hp<e.max){c.fillStyle='#461938';c.fillRect(e.x-14,e.y-26,28,3);c.fillStyle=col;c.fillRect(e.x-14,e.y-26,28*e.hp/e.max,3);}
  }
  class View {
    constructor(canvas) {this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.background=document.createElement('canvas');}
    resize() {
      const {clientWidth:w,clientHeight:h}=this.canvas.parentElement;
      if (!w||!h)return;
      this.vertical = h>w;
      const width=this.vertical?H:W,height=this.vertical?W:H;
      const s=Math.min(w/width,h/height), dpr=Math.min(3,window.devicePixelRatio||1);
      this.canvas.style.width=width*s+'px';this.canvas.style.height=height*s+'px';
      this.canvas.width=Math.round(width*dpr*s); this.canvas.height=Math.round(height*dpr*s);
      this.scale=this.canvas.width/width;
      this.background.width=Math.round(W*this.scale); this.background.height=Math.round(H*this.scale);
      const bg=this.background.getContext('2d');bg.scale(this.scale,this.scale);grid(bg);
    }
    label(text,x,y,color,size=17) {
      const c=this.c;c.save();c.translate(x,y);if(this.vertical)c.rotate(-Math.PI/2);
      c.font='700 '+size+'px Chakra, sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle=ink;c.lineWidth=5;c.strokeText(text,0,0);c.fillStyle=color;c.fillText(text,0,0);c.restore();
    }
    draw(g) {
      if(!g.drone||!this.scale)return;
      const c=this.c, t=g.time+(g.phase==='clear'?g.phaseTime:0), d=g.drone, z=g.zone;
      c.setTransform(this.scale,0,0,this.scale,0,0);
      if(this.vertical){c.translate(H,0);c.rotate(Math.PI/2);}
      c.drawImage(this.background,0,0,W,H);
      this.label('H U Y T K I N G',this.vertical ? 1041:540,this.vertical?300:579,'#88a6ed7d',13);
      if(g.windTime>0) {
        for(let i=0;i<30;i++) {
          const x=(i*1349+g.wind.x*t+W*1e4)%W,y=(i*213+g.wind.y*t+H*1e4)%H;
          path(c,[x,y,x+g.wind.x*.115,y+g.wind.y*.115],null,'#72eaff66');
        }
      }
      if(d.cargo) {
        // Điểm dẫn đường.
        const sign=z.x>d.x?1:-1;
        const guide = g.wave%2 ? [[82,300],[310,300],[331,187],[500,187],[535,300],[681,300]] : [[999,300],[763,300],[517,300],[489,411],[333,411],[300,300]];
        c.save();c.setLineDash([6,14]);c.lineDashOffset=-t*38;
        path(c,guide.flat(),null,'#6bf6ff75',2.5);c.restore();
        for(const [x,y] of guide.slice(1,-1))path(c,[x-sign*5,y-6,x+sign*2,y,x-sign*5,y+6],null,'#74e9ff9c',2);
        this.label('DROP ZONE',z.x+(this.vertical?-78:0),z.y-(this.vertical?0:77),gold,19);
        if(g.phaseTime<3)this.label('BẠN',d.x-(this.vertical?43:0),d.y-(this.vertical?0:42),cyan,16);
      }
      c.save();c.translate(z.x,z.y);
      const color=d.cargo ? gold:cyan;
      CoverArt.light(c,0,0,87,d.cargo?'255,166,30':'0,242,255',.45);
      circle(c,0,0,42,'#091739',color,2);circle(c,0,0,48+6*Math.cos(t*3),null,color+'7a');
      for(let i=0;i<4;i++)circle(c,0,0,54,null,color,4,i*tau/4+t,i*tau/4+t+1.09);
      hex(c,0,0,30,ink,color,6,-t*.55);
      if(d.cargo) {
        hex(c,0,0,17,'#5d3214',gold,6,Math.PI/2);
        path(c,[-15,-8,0,0,15,-8,0,0,0,17],null,gold,2);
      }else hex(c,0,0,15,'#138fae','#abffff',4,t);
      c.restore();
      for(const chip of g.chips)hex(c,chip.x,chip.y,7,'#dc7e19',gold,4,t*2);
      for(const u of g.towers)tower(c,u,g.levels[u.i],t);
      if (g.phase==='boss'&&g.boss.hp>0)virus(c,g.boss,t,true,this.vertical);
      for(const e of g.enemies)if(e.hp>0)virus(c,e,t,false,this.vertical);
      for(const p of g.bullets){
        glow(c,p.color);path(c,[p.x,p.y,p.x-Math.cos(p.angle)*12,p.y-Math.sin(p.angle)*12],null,p.color,p.hostile?6:3);
        circle(c,p.x,p.y,p.hostile?6:3,'#fff',p.color);c.shadowBlur=0;
      }
      if(g.laser){
        const p=[g.laser.from.x,g.laser.from.y,g.boss.x,g.boss.y];
        glow(c,cyan,20);path(c,p,null,cyan,g.laser.life*38);path(c,p,null,'white',g.laser.life*17);c.shadowBlur=0;
      }
      for(const p of g.particles){c.globalAlpha=Math.min(1,p.life*4);c.fillStyle=p.color;c.fillRect(p.x,p.y,p.size,p.size);}
      for(const r of g.rings){c.globalAlpha=r.life/.4;circle(c,r.x,r.y,r.radius*(1-c.globalAlpha),null,r.color,3);}
      c.globalAlpha=1;
      if(g.shield>0)circle(c,d.x,d.y,30,'#16e8ff25','#6afffe');
      if(g.hitTime>0){c.strokeStyle='#fe336ba1';c.lineWidth=g.hitTime*27;c.strokeRect(0,0,W,H);}
      drone(c,d,t);
    }
  }
  return View;
})();
