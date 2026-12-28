'use strict';
// Kiểm thử tùy chọn. Playwright chỉ dùng khi phát triển.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {createServer}=require('../../index');
const {once}=require('node:events');
const errors=[];
const out=process.env.SCREENSHOTS;
async function screenshot(p,id){if(out)await p.screenshot({path:path.join(out,id+'.png')});}
function track(p){
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status());});
  p.setDefaultTimeout(6000);
}
async function playable(p){
  const errors=await p.evaluate(()=>{
    const sel=['#soundButton','#fullscreen','#pauseButton','#field','#hud','#stick','#nitro','#towerBar','#objective','#bossDock','#statistics','#start','#guide'];
    return sel.filter(id=>{
      const r=document.querySelector(id).getBoundingClientRect();
      return r.width>0&&(r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1);
    });
  });
  assert.deepEqual(errors,[]);
}
async function desktop(browser,url){
  const p=await browser.newPage({viewport:{width:1280,height:720}});track(p);
  const cdp=await p.context().newCDPSession(p),nodes=new Set();
  cdp.on('WebAudio.audioNodeCreated',({node})=>nodes.add(node.nodeType));
  await cdp.send('WebAudio.enable');
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);await playable(p);
  await p.click('#guide');await p.waitForSelector('#modal.help');await p.keyboard.press('Escape');
  await p.click('#soundButton');assert.equal(await p.locator('#soundButton').getAttribute('aria-label'),'Bật âm thanh');
  await p.click('#soundButton');await p.click('#start');await p.keyboard.down('d');await p.keyboard.down('Space');
  await p.waitForFunction(()=>Number(document.querySelector('#fuel').textContent)<96);
  await p.keyboard.up('d');await p.keyboard.up('Space');await p.keyboard.press('p');await p.waitForSelector('#modal.pause');
  await p.keyboard.press('Escape');await p.keyboard.press('r');
  assert.equal(await p.textContent('#fuel'),'100');assert.equal(await p.textContent('#score'),'000000');
  await p.waitForFunction(()=>document.querySelector('#time').textContent==='00:01');
  assert.ok(nodes.has('Oscillator') && nodes.has('Gain'),[...nodes].join(', '));
  await p.reload();assert.match(await p.textContent('#statistics'),/00:01|00:02/);
  console.log('Desktop OK',url);await p.close();
}
async function mobile(browser,url){
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});track(p);
  const cdp=await p.context().newCDPSession(p),nodes=new Set();
  cdp.on('WebAudio.audioNodeCreated',({node})=>nodes.add(node.nodeType));
  await cdp.send('WebAudio.enable');
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);await playable(p);await p.tap('#start');
  await p.waitForSelector('#stick');await playable(p);
  assert.ok(await p.locator('#field').evaluate(el=>Math.abs(el.width-2*el.clientWidth)<3));
  assert.ok(nodes.has('Gain'));
  const point=async(id,k)=>{const r=await p.locator(id).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2,id:k};};
  const one=await point('#stick',1),two=await point('#nitro',2);
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',[one]);await send('touchStart',[one,two]);
  await send('touchMove',[{...one,y:one.y+35},two]);
  await p.waitForFunction(()=>Number(document.querySelector('#fuel').textContent)<97);await send('touchEnd',[]);
  await p.tap('#pauseButton');await p.waitForSelector('#modal.pause');await p.tap('#options button:nth-child(2)');
  assert.equal(await p.textContent('#fuel'),'100');
  for(const [width,height] of [[844,390],[768,1024],[320,568],[1024,768],[360,800]]) {
    await p.setViewportSize({width,height});await p.waitForTimeout(140);await playable(p);
  }
  console.log('Mobile OK: touch, nitro, pause, restart, DPR, portrait/landscape and tablet');await p.close();
}
async function playThrough(browser,url){
  const p=await browser.newPage({viewport:{width:1140,height:680},hasTouch:true});track(p);
  await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);
  const phase=()=>p.locator('#app').getAttribute('data-phase');
  const advance=async ms=>{while(ms>0){const n=Math.min(100,ms);await p.clock.fastForward(n);ms-=n;}};
  const until=async (target,max)=>{
    for(let i=0;i<max;i++){if(await phase()===target)return;await advance(500);}
    assert.equal(await phase(),target);
  };
  const fly=async route=>{
    for(const [key,ms] of route){await p.keyboard.down(key);await advance(ms);await p.keyboard.up(key);}
    await advance(500);assert.equal(await phase(),'defense');assert.equal(await p.locator('#towerBar button').count(),3);
    await p.keyboard.press('1');await advance(100);const wave=Number(await p.textContent('#wave'));
    assert.ok((await p.textContent('#towerBar button:first-child')).includes('Cấp '+(wave+1)));
  };
  await p.keyboard.press('Enter');await advance(100);
  await fly([['ArrowRight',1040],['ArrowUp',510],['ArrowRight',1640],['ArrowDown',520]]);
  await advance(2600);await screenshot(p,'defense');await until('upgrade',45);
  assert.equal(await p.locator('.card').count(),3);await screenshot(p,'upgrade');
  const list=await p.locator('.card').allTextContents();
  await p.keyboard.press(String(1+list.findIndex(v=>!v.includes('Overclock'))));
  await fly([['a',2180],['s',510],['a',910],['w',520]]);
  await until('boss',45);await playable(p);await screenshot(p,'boss');
  await p.keyboard.press('z');await advance(65);assert.match(await p.textContent('#response'),/Sai/);
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(120);await advance(150);await playable(p);
  await p.focus('#typing');await screenshot(p,'boss-mobile');
  for(let i=0;i<3;i++){
    const word=await p.textContent('#word');assert.ok(word.length>2);
    if(i===0)await p.keyboard.type(word);else await p.keyboard.insertText(word);
    await advance(100);
  }
  assert.match(await p.textContent('#bossShield'),/^HP/);await screenshot(p,'laser-mobile');
  await until('upgrade',30);await playable(p);await screenshot(p,'upgrade-mobile');
  const stats=await p.evaluate(()=>JSON.parse(localStorage.getItem('huytking.cyberDroneOps.v1')));
  assert.equal(stats.bosses,1);assert.equal(stats.wave,2);assert.equal(stats.deliveries,2);
  await p.keyboard.press('1');await until('over',75);await screenshot(p,'over-mobile');
  await p.keyboard.press('r');assert.equal(await phase(),'flight');assert.equal(await p.textContent('#wave'),'01');
  await p.reload();assert.match(await p.textContent('#statistics'),/Boss đã hạ01/);
  console.log('End-to-end OK',stats);await p.close();
}
(async()=>{
  const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  try{
    browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL || undefined});
    console.log('Browser',browser.version());
    const root='http://127.0.0.1:'+server.address().port+'/';
    await desktop(browser,pathToFileURL(path.join(__dirname,'..','index.html')).href);
    await desktop(browser,root);await mobile(browser,root+'cyber-drone-ops/');
    await playThrough(browser,root);
    if(process.env.PUBLIC_GAME_URL)await desktop(browser,process.env.PUBLIC_GAME_URL);
    assert.deepEqual(errors,[]);console.log('No console or network errors');
  }finally{if(errors.length)console.error(errors);await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
