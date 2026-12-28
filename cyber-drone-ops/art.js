'use strict';

// Vẽ bìa theo lớp. Chỉ dựng lại đường chân trời khi kích thước thay đổi.
const CoverArt = (() => {
  const tau=Math.PI*2;
  function gradient(c,x,y,X,Y,colors) {
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v)); return g;
  }
  function light(c,x,y,r,rgb,alpha=1) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+alpha+')'); g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
  }
  function line(c,x,y,X,Y,col,w=1,glow=0) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.strokeStyle=col; c.lineWidth=w;
    c.shadowBlur=glow; c.shadowColor=col; c.stroke(); c.shadowBlur=0;
  }
  function city(c,w,h) {
    let seed=97421;
    function rand() { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; }
    const vanX=w*.625, vanY=h*.8, sx=w*.731, sy=h*.394, sr=Math.min(h*.31,w*.219);
    c.fillStyle=gradient(c,0,0,0,vanY,['#020720','#0c1744','#352085','#9c228e','#fd499e']);
    c.fillRect(0,0,w,h);
    light(c,sx,sy,sr*2,'255,38,147',.6); light(c,w*.52,h*.35,h*.63,'23,108,255',.52);
    for(let i=0;i<420;i++) {
      const x=rand()*w,y=rand()*h*.66, b=rand();
      c.fillStyle='rgba(177,222,255,'+(b*.82)+')'; c.fillRect(x,y,b*2,b*2);
      if (b>.982) light(c,x,y,9,'97,190,255',.67);
    }
    // Mặt trời và sương mù.
    c.save(); c.beginPath(); c.arc(sx,sy,sr,0,tau); c.clip();
    c.fillStyle=gradient(c,0,sy-sr,0,sy+sr,['#ffac68','#ff538b','#ff207b','#be087c','#642a99']);
    c.fillRect(sx-sr,sy-sr,2*sr,sr*.49);
    for(let k=0,y=-.515;k<21;k++,y+=.079) c.fillRect(sx-sr,sy+sr*y,2*sr,sr*Math.max(.009,.077-k*.0035));
    c.restore();
    for(let i=0;i<110;i++) {
      const x=rand()*w, y=(.14+rand()*.55)*h;
      c.fillStyle=gradient(c,x,y,x+230,y,['#7324de00','#fe6aa41b','#ff7d9d00']); c.fillRect(x,y,230,rand()*5);
    }
    for(let k=0;k<4;k++) {
      const unit=h/900;
      for(let x=-4;x<w;) {
        const bw=(16+rand()*46+k*13)*unit;
        const bank=Math.min(1,Math.abs(x-vanX)/(.4*w));
        let y=vanY-(70+rand()*200 + bank*130 - k*32)*unit;
        if (k===1 && rand()<.29) y-=rand()*210*unit;
        if (k===2 && x>w*.91) y-=rand()*280*unit;
        if (k===3 && x>w*.5 && x<w*.78) y+=90*unit;
        const face=['#703692','#302a76','#111a50','#071132'][k];
        const wall=['#923b97','#543487','#1c2257','#0b1440'][k];
        const neon=rand()<.44?'#ff39a7':'#27e6ff';
        const mid=x+bw*.67;
        c.fillStyle=face; c.fillRect(x,y,bw,h-y);
        c.fillStyle=wall; c.fillRect(mid,y,bw*.33,h-y);
        if(rand()<.6) {
          const tx=x+bw*.39;
          c.fillStyle=face; c.fillRect(x+bw*.18,y-bw*.23,bw*.57,bw*.24);
          const top=y-bw*(.46+rand()*.75);
          line(c,tx,y,tx,top,wall,2); line(c,tx,top,tx,top-3,neon,2,5);
        }
        const dx=(5+rand()*6)*unit,dy=(7+rand()*6)*unit, fill=.14+rand()*.38;
        for(let yy=y+6;yy<vanY;yy+=dy) {
          for(let xx=x+3;xx<x+bw-dx*.79;xx+=dx) {
            if(rand()>fill) continue;
            c.globalAlpha=(.1+rand()*.68)*(.35+k*.21);
            c.fillStyle=rand()<.78 ? neon : '#aebfff'; c.fillRect(xx,yy,dx*.55,dy*.27);
          }
        }
        c.globalAlpha=1;
        if (k>=1 && rand()<.79) {
          const bright=rand()>.5 ? x+bw-2:x+1;
          line(c,bright,y,bright,y+rand()*(vanY-y),neon,1.5*unit,7);
          line(c,x,y,mid,y,neon,1.2*unit,5);
        }
        if(k>=2 && rand()<.5) {
          const px=x+bw*.18, py=y+16, led=bw*.23;
          c.fillStyle='#0d0d32'; c.fillRect(px-3,py,led+6,led*3.3);
          c.strokeStyle=neon; c.lineWidth=1.4*unit; c.strokeRect(px-3,py,led+6,led*3.3);
          for(let i=0;i<4;i++) {
            const yy=py+led*(.27+i*.7);
            line(c,px,yy,px+.5*led,yy+.38*led,neon,led*.14,6);
            line(c,px+.5*led,yy+.38*led,px+led,yy,neon,led*.14,6);
          }
        }
        x+=bw*(.82+rand()*.25);
      }
    }
    // Mặt đường ướt và các dải sáng hội tụ.
    c.fillStyle=gradient(c,0,vanY,0,h,['#1e2071','#100f3b','#040a20']); c.fillRect(0,vanY,w,h-vanY);
    light(c,vanX,vanY,h*.27,'79,113,255',.9);
    for(let x=-w*3;x<w*4;x+=w*.1) line(c,vanX,vanY,x,h,'#398dff5c',1.2);
    for(let t=.025;t<=1;t*=1.45) line(c,0,vanY+t*h*.2,w,vanY+t*h*.2,'#687eff4f');
    for(let i=0;i<128;i++) {
      const x=w*(rand()<.5 ? 1.16:-.1), y=h*(.53+rand()*.62), f=rand()*.55;
      const col=rand()<.57 ? '#15dfff' : '#ff1e8e';
      c.globalAlpha=.05+rand()**4*.89;
      line(c,vanX+f*(x-vanX),vanY+f*(y-vanY),x,y,col,rand()**3*6+.6,6);
    }
    c.globalAlpha=1;
    c.fillStyle=gradient(c,0,0,w*.72,0,['#03091af7','#030921ec','#040828c9','#060d302e','#08062000']);c.fillRect(0,0,w,h);
    c.fillStyle=gradient(c,0,h*.72,0,h,['#02051b00','#02072060','#03091afa']); c.fillRect(0,h*.72,w,h*.28);
  }

  function craft(c) {
    c.lineJoin='round'; c.lineCap='round';
    const black='#050c23', steel='#283760', white='#e3faff', cyan='#19faff', pink='#ff3096';
    const shade=(x,y,u,v,...colors)=>gradient(c,x,y,u,v,colors);
    function path(d,fill,stroke=black,width=3) {
      const p=new Path2D(d); if(fill){c.fillStyle=fill;c.fill(p);}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
    }
    function oval(x,y,a,b,fill,stroke,width=1) {
      c.beginPath(); c.ellipse(x,y,a,b,0,0,tau);
      if(fill){c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }
    const neon=(d,col,w=5)=>{c.shadowColor=col; c.shadowBlur=15; path(d,null,col,w);c.shadowBlur=0;path(d,null,'#ebffff',w*.25);};
    function rotor(x,y,s) {
      c.save();c.translate(x,y);c.scale(s,s);
      const rim=shade(-150,0,150,0,'#26e5ff','#115aa6','#101940','#151235','#552262','#ff3595');
      const shell=shade(-140,0,140,0,'#35edff','#dffaff','#b3cdf3','#656eab','#343060','#e43493');
      path('M-123 28 L-100 60 Q0 91 100 60 L124 28 Z',rim);
      oval(0,55,106,24,black,'#4b67ab',3);
      neon('M-99 57 Q-15 95 91 61',cyan,5);
      path('M-148 -1 L-145 34 Q-129 68 0 68 Q133 67 145 34 L148 0 Z',rim);
      path('M-146 7 Q-113 54 0 50 Q111 51 146 4 L144 27 Q120 63 0 62 Q-122 62 -144 27 Z',black,null);
      neon('M-142 23 C-99 69 105 62 143 20',cyan,6);
      path('M-148 0 L-145 13 Q-121 43 -62 43 L-35 34 L30 34 L58 43 Q117 41 146 11 L148 0 Z',shell,null);
      oval(0,0,148,40,shell,black,3);
      oval(0,-1,135,33,black,'#9dfaff',3);
      oval(0,-1,123,27,'#0c2351','#08c8fb',3);
      c.save();c.scale(1,.213);
      for(let a=0;a<12;a++) {
        c.rotate(tau/12);path('M16 -6 L100 -43 L119 -11 L20 7 Z',shade(6,0,120,8,'#203562','#3b9ab8','#377eb4'),null);
      }
      c.restore();
      oval(0,0,36,11,'#24346b',black,3); oval(0,-6,30,10,shell);oval(0,-8,18,6,'#0d1a3d');
      neon('M-110 -19 Q-38 -44 88 -25','#58faff',3);
      path('M-37 37 L-25 32 L23 32 L35 37 L21 46 L-24 46 Z',steel,'#0d1837',2);
      for(const x of [-15,0,15]) line(c,x-1,37,x+1,40,cyan,4,5);
      line(c,-128,4,-105,13,'#fff',3); line(c,110,13,133,4,pink,4,8);
      c.restore();
    }
    // Cánh quạt sau và ăng-ten.
    path('M362 245 L255 134 L287 103 L465 184 L632 112 L719 150 L519 264 Z',steel);
    rotor(268,134,.76);rotor(681,125,.79);
    path('M397 196 L345 102 L365 105 L447 184 M504 187 L568 70 L586 67 L557 181',steel);
    neon('M565 90 L578 70',pink); line(c,462,196,432,81,black,5); light(c,431,81,15,'255,50,111');oval(432,81,4,4,'#ffd0de');
    // Kiện hàng treo.
    path('M304 314 L483 293 L539 339 L517 449 L429 477 L305 438 Z',black,black,8);
    path('M304 341 L432 373 L429 472 L307 436 Z',shade(348,340,321,461,'#fff171','#ffaf23','#ea5f12'));
    path('M432 373 L529 346 L516 446 L429 472 Z',shade(420,360,540,431,'#dc5a0a','#ff8518','#ae3144'));
    path('M306 341 L429 308 L529 345 L432 373 Z','#ffb82e');
    path('M324 349 L341 354 L342 444 L325 438 Z M402 366 L418 371 L416 468 L401 464 Z M477 361 L494 356 L484 453 L469 458 Z','#182142',black,2);
    path('M352 377 L388 386 L388 423 L352 413 Z','#22223e',null);
    path('M359 401 L365 393 L383 397 L375 406 Z M362 409 L376 413',null,'#ffcf30',3);
    path('M309 424 L427 457 L515 434',null,'#652d23',3);
    path('M439 434 L454 430 M493 418 L512 413',null,'#ffe550',4);
    // Vỏ giáp và cảm biến phía trước.
    path('M242 221 L318 172 L489 146 L567 181 L636 225 L580 302 L464 358 L352 337 L276 297 Z',shade(382,171,478,343,'#424886','#1a2348','#080d27','#263c6c'),black,6);
    path('M287 276 L366 310 L500 312 L453 349 L346 334 Z',black);
    path('M303 285 L367 311 L388 332 L349 325 L316 308 Z M423 333 L480 305 L509 313 L455 340 Z','#354578');
    path('M304 203 L373 162 L485 145 L569 179 L544 201 L418 245 L307 226 Z',shade(391,155,428,235,'#ffbbdd','#e3f7ff','#a8ccfb','#5379c2'));
    path('M351 177 L461 155 L528 173 L415 194 Z',steel,black,2);
    path('M385 177 L461 163 L498 174 L413 187 Z',black,null);
    for(let i=0;i<4;i++) line(c,413+i*16,175-i*2.2,424+i*16,180-i*2.2,'#4497cd',3);
    path('M234 217 L312 190 L419 209 L503 195 L460 241 L389 271 L292 252 Z',shade(302,191,283,255,'#fcfdff','#c3e9ff','#5f85cf'));
    path('M419 210 L474 200 L431 229 L404 231 Z',steel,null);
    path('M255 230 L297 214 L391 241 L430 234 L409 270 L365 286 L283 269 Z','#050d25','#111931',5);
    neon('M272 237 L295 230 L375 254 L408 245',cyan,10);
    path('M273 268 L351 288 L380 291 L404 282 L386 313 L350 316 L295 298 Z',shade(324,268,315,312,'#a4e8ff','#3970b2','#264682'));
    neon('M307 288 L345 299',cyan,3);
    path('M512 199 L559 178 L643 207 L597 260 L556 265 L481 307 L423 303 L450 252 Z',shade(508,193,559,295,'#e3fbff','#7197cc','#2c3a74','#511c53'));
    path('M483 235 L503 209 L567 191 L593 201 L551 220 L521 226 Z',black);
    neon('M515 214 L558 202',pink,4);
    path('M444 272 L593 227 L735 260 L683 326 L556 319 L478 292 L448 301 Z',shade(542,245,528,324,'#1d2850','#090f2e','#411849'));
    path('M452 257 L565 220 L689 241 L643 273 L565 263 L510 282 Z',shade(542,223,539,277,'#fdc9e1','#b2ceff','#4c6ab7'));
    path('M482 268 L558 247 L583 249 L533 273 L515 276 Z',steel,null);
    for(let i=0;i<3;i++) line(c,536+i*12,239-i*3,544+i*12,245-i*3,black,4);
    path('M226 279 L266 270 L270 302 L219 316 Z',steel);
    rotor(147,230,.89);rotor(704,282,1.12);
    // Phản quang quanh các động cơ.
    for (const [x,y] of [[138,285],[692,350],[298,246]]) light(c,x,y,95,'0,211,255',.26);
    light(c,789,251,104,'255,38,147',.19);
  }
  return {city,craft,light};
})();
