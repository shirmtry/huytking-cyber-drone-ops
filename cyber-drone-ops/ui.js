'use strict';

(() => {
  const $ = id=>document.getElementById(id);
  const audio = new ArcadeAudio();
  let storage;
  try {storage=window.localStorage;audio.enabled=storage.getItem('huytking.sound')!=='off';} catch { /* Tắt lưu cục bộ */ }
  const game=new DroneOps.Game({storage,sound:name=>audio.play(name)});
  const view=new FieldView($('field'));
  const keys=new Set(), stick={x:0,y:0,pointer:null}, pad=$('stick');
  let nitro=false, oldPhase='', dialog='', last=performance.now(), scheduled=false;
  const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const pad2=n=>String(n).padStart(2,'0');
  const duration=n=>pad2(Math.floor(n/60))+':'+pad2(Math.floor(n)%60);
  const score=n=>String(n).padStart(6,'0');
  function text(id,value) {
    const el=$(id);if(el.textContent!==String(value))el.textContent=value;
  }
  function statistics(){
    const s=game.stats;
    $('statistics').innerHTML=[['cup','Kỷ lục',score(s.score)],['layers','Đợt cao nhất',pad2(s.wave)],
      ['box','Đã giao',pad2(s.deliveries)],['alien','Boss đã hạ',pad2(s.bosses)],['clock','Sống lâu nhất',duration(s.time)]]
      .map(([id,label,value])=>'<div class="stat">'+icon(id)+'<div><small>'+label+'</small><b>'+value+'</b></div></div>').join('<i class="divider"></i>');
  }
  function drawCover(){
    const sky=$('sky'),dpr=Math.min(window.devicePixelRatio||1,2),w=sky.clientWidth,h=sky.clientHeight;
    if (!w||!h) return;
    sky.width=Math.round(w*dpr);sky.height=Math.round(h*dpr);
    const c=sky.getContext('2d');c.scale(dpr*h/900,dpr*h/900);
    CoverArt.city(c,w*900/h,900);
  }
  function initArt() {
    const ship=$('craft');ship.width=1800;ship.height=1100;
    const ctx=ship.getContext('2d');ctx.scale(2,2);ctx.translate(8,6);CoverArt.craft(ctx);
    for(let i=0;i<53;i++){
      const p=document.createElement('i');
      p.style.cssText='left:'+(Math.random()*100)+'%;top:'+(Math.random()*100)+'%;animation-delay:-'+(Math.random()*10)+'s;animation-duration:'+(4+Math.random()*6)+'s';
      $('sparks').appendChild(p);
    }
  }
  function resize(){
    scheduled=false;
    const visibleHeight=window.visualViewport?.height || innerHeight;
    $('app').style.height=game.phase==='boss' ? Math.min(visibleHeight,innerHeight)+'px' : '';
    if(game.phase==='menu')drawCover();else {view.resize();view.draw(game);}
  }
  function queueResize(){if(!scheduled){scheduled=true;requestAnimationFrame(resize);}}
  function clearInput(){
    keys.clear();nitro=false;stick.x=stick.y=0;stick.pointer=null;
    pad.firstElementChild.style.transform='';$('nitro').classList.remove('on');
  }
  function closeModal(){
    dialog=''; $('overlay').hidden=true;$('home').inert=$('mission').inert=document.querySelector('header').inert=false;
    clearInput();document.activeElement?.blur();last=performance.now();
  }
  function modal(name,subtitle,title,body,buttons){
    clearInput();dialog=name;
    $('typing').blur();$('home').inert=$('mission').inert=document.querySelector('header').inert=true;
    $('modal').className=name;$('close').hidden=!['help','pause'].includes(name);
    text('eyebrow',subtitle);text('title',title);$('content').innerHTML=body;
    $('options').replaceChildren();
    buttons.forEach(([label,action,style],i)=>{
      const button=document.createElement('button');button.className=style || (i?'secondary':'primary');
      button.innerHTML=label;button.onclick=action;$('options').appendChild(button);
    });
    $('overlay').hidden=false;$('overlay').scrollTop=0;
    $('options').firstElementChild.focus({preventScroll:true});
  }
  function help(){
    modal('help','Cyber Drone Ops','Hướng dẫn',
      '<p><b>01 · Giao hàng.</b> Bay tới vòng vàng trước khi hết giờ. Dùng WASD, phím mũi tên hoặc cần cảm ứng. Giữ Space hoặc Nitro để tăng tốc. Tránh tòa nhà và chú ý gió.</p>'+
      '<p><b>02 · Phòng thủ.</b> Tháp và drone tự bắn. Trạm và drone dùng chung HP. Hút chip vàng, nhấn 1–3 hoặc chạm tên tháp để nâng cấp. Chọn một thẻ sau mỗi đợt.</p>'+
      '<p><b>03 · Diệt virus.</b> Cứ hai đợt sẽ gặp boss. Gõ đúng từng từ để phá khiên, sau đó tiếp tục gõ để hỗ trợ hỏa lực. Trên điện thoại, chạm vào từ để mở bàn phím.</p>'+
      '<p><b>P / Esc</b> tạm dừng · <b>R</b> chơi lại. Khi gõ từ khóa, dùng Esc hoặc nút tạm dừng.</p>',
      [[icon('play')+'Bắt đầu',start],['Quay lại',closeModal]]);
  }
  function home(){
    game.save();game.phase='menu';game.paused=false;game.drone=null;closeModal();
    statistics();syncScreen();
  }
  function start(){
    audio.unlock();audio.play('upgrade');game.save();game.start();closeModal();syncScreen(true);
  }
  function pause(){
    if(!DroneOps.active(game.phase))return;
    game.pause();
    if (!game.paused){closeModal();if(game.phase==='boss'&&touch)$('typing').focus({preventScroll:true});return;}
    audio.engine(null,false);
    modal('pause','Đợt '+pad2(game.wave)+'  /  '+duration(game.time),'Tạm dừng',
      '<p>Điểm <b>'+score(game.score)+'</b> &nbsp; · &nbsp; Đã giao <b>'+game.deliveries+'</b> &nbsp; · &nbsp; Hạ boss <b>'+game.bosses+'</b></p>',
      [[icon('play')+'Tiếp tục',pause],['Chơi lại',start],['Menu',home]]);
  }
  function exitDialog(){if(dialog==='help')closeModal();else if(dialog==='pause')pause();}
  const towers = DroneOps.blueprints.map((bp,i)=>{
    const btn=document.createElement('button');btn.style.setProperty('--tower',bp.color);
    btn.innerHTML=icon(['aim','alien','bolt'][i])+'<span>'+(i+1)+' · '+bp.name+'</span><small></small>';
    btn.onclick=()=>{game.levelUp(i);btn.blur();hud();};$('towerBar').appendChild(btn);return btn;
  });
  function syncScreen(force=false){
    const p=game.phase;
    if(!force && oldPhase===p)return;
    oldPhase=p;clearInput();
    $('app').dataset.screen=p==='menu'?'menu':'game';$('app').dataset.phase=p;
    $('home').hidden=p!=='menu';$('mission').hidden=p==='menu';$('pauseButton').disabled=!DroneOps.active(p);
    $('towerBar').hidden=p!=='defense';$('bossPanel').hidden=$('bossDock').hidden=p!=='boss';$('objective').hidden=p==='boss';
    if(p!=='boss')$('typing').blur();
    if(p==='upgrade'){
      const symbols=['double','aim','shield','bolt','clock','alien','shield','box','bolt','aim'];
      const cards=game.choices.map((u,i)=>[icon(symbols[u.id])+'<b>'+(i+1)+'. '+u.name+'</b><span>'+u.detail+'</span>',()=>pick(i),'card']);
      modal('upgrade','Đợt '+pad2(game.wave)+' hoàn tất','Chọn nâng cấp','Hiệu lực đến hết lượt chơi.',cards);
    }else if(p==='over'){
      modal('over','Kết thúc nhiệm vụ','Game Over',
        '<p>'+game.reason+'</p><p>Điểm <b>'+score(game.score)+'</b> &nbsp; · &nbsp; Đợt <b>'+pad2(game.wave)+'</b> &nbsp; · &nbsp; Thời gian <b>'+duration(game.time)+'</b></p><p>Đã giao <b>'+game.deliveries+'</b> &nbsp; · &nbsp; Boss đã hạ <b>'+game.bosses+'</b></p>',
        [[icon('play')+'Chơi lại',start],['Menu',home]]);
    }
    hud();resize();
  }
  function pick(i){game.pick(i);closeModal();syncScreen();}
  function hud(){
    const g=game;
    if (!g.drone) return;
    text('wave',pad2(g.wave));text('score',score(g.score));text('time',duration(g.time));text('coins',g.credits);
    $('health').style.width=(g.hp/g.maxHp*100)+'%';$('energy').style.width=(g.fuel/g.fuelMax*100)+'%';
    text('hp',g.hp+(g.shield?'+'+g.shield:''));text('fuel',Math.floor(g.fuel));
    let message=g.bannerTime>0 ? g.banner : g.windTime>0 ? 'Gió mạnh' : '';
    if (g.phase==='flight'){
      text('objective','Giao kiện hàng tới vòng vàng   ·   '+Math.ceil(g.deadline)+'s'+(touch?'':'     /     WASD  ·  Space tăng tốc'));
    }else if (g.phase==='defense'){
      text('objective','Bảo vệ trạm  ·  '+(g.remaining+g.enemies.length)+' địch  ·  '+g.credits+' tín dụng');
      towers.forEach((el,i)=>{
        const hint='Cấp '+g.levels[i]+'  ↑ '+g.cost(i)+' ₵';
        if(el.lastElementChild.textContent!==hint)el.lastElementChild.textContent=hint;
        el.disabled=g.credits<g.cost(i);
      });
    }else if (g.phase==='boss') {
      const b=g.boss;
      text('bossId',pad2(g.wave/2));text('bossShield',b.shield?'Khiên '+b.shield+'/'+b.maxShield:'HP '+Math.ceil(b.hp));
      $('bossLife').style.width=(b.hp/b.max*100)+'%';
      text('wordLabel',b.shield?'Gõ để phá khiên':'Vỡ khiên · Gõ bắn laser');text('typed',g.typed);text('word',g.word.slice(g.typed.length));
      $('bossDock').className=g.feedback;
      text('response',g.feedback==='wrong'?'Sai phím!':g.feedback==='correct'?'Chính xác!':touch?'Chạm từ để gõ':'Gõ từng chữ cái');
      message='';
    }else if (g.phase==='clear') {
      message=g.boss?'Boss đã bị tiêu diệt  +1250':'Hoàn tất đợt '+pad2(g.wave);
      text('objective','Đang nhận nâng cấp…');
    }
    text('toast',message);
  }
  function setSound(){
    const b=$('soundButton');b.innerHTML=icon(audio.enabled?'sound':'mute');b.title=audio.enabled?'Tắt âm thanh':'Bật âm thanh';b.setAttribute('aria-label',b.title);
  }
  $('soundButton').onclick=()=>{
    audio.toggle();setSound();$('soundButton').blur();
    try{storage?.setItem('huytking.sound',audio.enabled?'on':'off');}catch{ /* Chỉ giữ thiết lập trong phiên */ }
  };
  $('fullscreen').hidden=!document.fullscreenEnabled;
  $('fullscreen').onclick=async()=>{
    try { if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen(); }
    catch { $('fullscreen').hidden=true; }
    $('fullscreen').blur();
  };
  document.addEventListener('fullscreenchange',()=>{
    const b=$('fullscreen');b.innerHTML=icon(document.fullscreenElement?'shrink':'expand');
    b.title=document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình';b.setAttribute('aria-label',b.title);queueResize();
  });
  $('pauseButton').onclick=pause;$('start').onclick=start;$('guide').onclick=help;$('close').onclick=exitDialog;
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const code=e.code;
    if (code==='Escape' && !e.repeat){
      if(dialog)exitDialog();else pause();e.preventDefault();return;
    }
    if(dialog){
      if(!e.repeat && dialog==='upgrade' && /^Digit[123]$/.test(code))pick(+code[5]-1);
      else if(!e.repeat && code==='KeyR' && dialog!=='help')start();
      else if(!e.repeat && code==='KeyP' && dialog==='pause')pause();
      return;
    }
    if(game.phase==='menu'){
      if((code==='Enter'||code==='Space') && !e.repeat && e.target.tagName!=='BUTTON'){e.preventDefault();start();}
      return;
    }
    if(game.phase==='boss') {
      if (/^[a-z]$/i.test(e.key)||code==='Backspace') {e.preventDefault();if(!e.repeat)game.type(e.key);}
      return;
    }
    if(code==='KeyP'&&!e.repeat)pause();
    else if(code==='KeyR'&&!e.repeat)start();
    else if(/^Digit[123]$/.test(code)&&!e.repeat)game.levelUp(+code[5]-1);
    else if(/^(Key[WASD]|Arrow(Up|Left|Right|Down)|Space)$/.test(code)) {e.preventDefault();keys.add(code);}
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  $('typing').addEventListener('input',e=>{
    if(e.isComposing)return;
    for(const letter of e.target.value)game.type(letter);
    e.target.value='';hud();
  });
  $('typing').addEventListener('beforeinput',e=>{if(e.inputType==='deleteContentBackward'){e.preventDefault();game.type('Backspace');}});
  function joystick(e){
    if(e.pointerId!==stick.pointer)return;
    const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
    const max=r.width*.3,norm=Math.max(Math.hypot(x,y),max);
    stick.x=x/norm;stick.y=y/norm;
    pad.firstElementChild.style.transform='translate('+stick.x*max+'px,'+stick.y*max+'px)';
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick.pointer=e.pointerId;joystick(e);};
  pad.onpointermove=joystick;
  pad.onlostpointercapture=e=>{if(e.pointerId===stick.pointer){stick.pointer=null;stick.x=stick.y=0;pad.firstElementChild.style.transform='';}};
  $('nitro').onpointerdown=e=>{e.preventDefault();$('nitro').setPointerCapture(e.pointerId);nitro=true;$('nitro').classList.add('on');};
  $('nitro').onlostpointercapture=()=>{nitro=false;$('nitro').classList.remove('on');};
  function input(){
    const held=(a,b)=>keys.has(a)||keys.has(b)?1:0;
    const x=stick.x+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
    const y=stick.y+held('ArrowDown','KeyS')-held('ArrowUp','KeyW');
    return {x:view.vertical?y:x,y:view.vertical?-x:y,nitro:nitro||keys.has('Space')};
  }
  function suspend(){
    clearInput();game.save();if(DroneOps.active(game.phase)&&!game.paused)pause();
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  window.addEventListener('pagehide',()=>game.save());
  addEventListener('resize',queueResize);window.visualViewport?.addEventListener('resize',queueResize);
  new ResizeObserver(queueResize).observe($('arena'));
  function frame(now){
    const dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
    if (!game.paused && (DroneOps.active(game.phase)||game.phase==='clear')){
      game.advance(dt,input());syncScreen();hud();view.draw(game);
      audio.engine(game.drone,game.phase==='flight'||game.phase==='defense');
    }
    requestAnimationFrame(frame);
  }
  initArt();statistics();setSound();syncScreen();requestAnimationFrame(frame);
})();
