'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {Game,words,storageKey,upgrades,blueprints,blocks} = require('../game');

function setup(seed=12345){
  const storage = {getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const sounds=[];
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const game=new Game({storage,random,sound:name=>sounds.push(name)});
  game.start();return {game,storage,sounds};
}
function near(game,points){
  for(const [x,y] of points) {
    for(let step=0;step<270&&game.phase==='flight';step++) {
      const d=game.drone;
      if(Math.hypot(x-d.x,y-d.y)<13)break;
      game.advance(1/60,{x:(x-d.x-.14*d.vx)/21,y:(y-d.y-.14*d.vy)/21});
    }
  }
}
function flight(game) {
  near(game,game.wave%2 ? [[322,300],[331,185],[510,185],[535,300],[681,300]] :
    [[775,300],[512,300],[500,418],[336,418],[300,300]]);
  assert.equal(game.phase,'defense');
}
function until(game,phase,limit=35) {
  for (let i=0;i<limit*20&&game.phase!==phase;i++) game.advance(.05);
  assert.equal(game.phase,phase);
}

test('Acceleration, friction, fuel recovery, drift, gust and wall impact',()=>{
  const {game:g}=setup(), boost=setup().game;
  g.advance(.1,{x:1});const speed=g.drone.vx;
  g.advance(.2,{x:1});assert.ok(g.drone.vx>speed);
  boost.advance(.3,{x:1,nitro:true});assert.ok(boost.drone.x>g.drone.x && boost.fuel<90);
  const pos=boost.drone.x, old=boost.drone.vx;
  boost.advance(.1);assert.ok(boost.drone.x>pos&&boost.drone.vx<old);
  boost.advance(1);assert.equal(boost.fuel,100);
  g.advance(1.3,{x:1});assert.ok(g.hp<100);assert.ok(g.drone.x<=blocks[2].x-g.drone.r);
  g.advance(2.8);assert.ok(g.windTime>0 && Math.hypot(g.wind.x,g.wind.y)>0);
});

test('Full run via movement, two defenses, typing, shield, laser and boss rewards',()=>{
  const {game:g,sounds,storage}=setup();
  flight(g);assert.equal(g.drone.cargo,false);assert.ok(g.score>0);
  assert.deepEqual(g.towers.map(t=>t.name),blueprints.map(t=>t.name));
  assert.ok(g.levelUp(0));assert.equal(g.levels[0],2);assert.equal(g.credits,0);assert.equal(g.levelUp(1),false);
  g.advance(.8);assert.ok(g.enemies.length);
  until(g,'upgrade');assert.ok(g.kills>0);assert.equal(new Set(g.choices).size,3);
  const choice=g.choices[1], before=g[choice.key];g.pick(1);
  assert.equal(g.wave,2);assert.equal(g.residue,0);assert.ok(g[choice.key]>before);
  flight(g);until(g,'boss');const boss=g.boss;
  assert.equal(boss.shield,3);g.advance(6.3);assert.equal(boss.hp,boss.max);
  assert.ok(g.hp<100 || g.shield<g.shieldMax);assert.ok(sounds.includes('pulse'));
  assert.ok(words.includes(g.word));g.type(g.word[0]==='z'?'a':'z');assert.equal(g.feedback,'wrong');
  g.type(g.word[0]);assert.equal(g.typed.length,1);g.type('Backspace');assert.equal(g.typed,'');
  for(let j=2;j>=0;j--){
    for(const ch of g.word)g.type(ch.toUpperCase());
    assert.equal(g.feedback,'correct');assert.equal(boss.shield,j);assert.ok(g.laser.life>0);
  }
  const reward=g.score;g.advance(1.3);assert.ok(boss.hp<boss.max);
  until(g,'upgrade');assert.equal(boss.hp,0);assert.equal(g.bosses,1);assert.ok(g.score>=reward+1250);
  const data=JSON.parse(storage[storageKey]);assert.equal(data.bosses,1);assert.equal(data.deliveries,2);
  assert.equal(data.wave,2);assert.equal(data.score,g.score);assert.ok(data.time>10);
  assert.deepEqual(new Game({storage}).stats,data);
  for(const fx of ['typing','break','destroy','wave','explosion','gun','delivery'])assert.ok(sounds.includes(fx),fx);
});

test('Each tower acquires, fires, respects cooldown and hits with its own effect',()=>{
  for(let i=0;i<3;i++) {
    const {game:g}=setup();g.deliver();const tower=g.towers[i];
    const targets=[55,105].map(distance=>({x:tower.x+distance,y:tower.y,hp:400,r:10,slow:0}));
    g.fire(tower,.01,targets);g.fire(tower,.01,targets);
    assert.equal(g.bullets.length,1);assert.equal(g.bullets[0].target,targets[0]);
    assert.equal(targets[0].hp,400);
    for(let j=0;j<50;j++)g.projectiles(1/120,targets);
    assert.equal(targets[0].hp,400-tower.power);assert.equal(targets[1].hp<400,i===1);
    assert.equal(targets[0].slow>0,i===2);assert.equal(g.bullets.length,0);
    const prev=tower.cooldown;g.levelUp(i);g.fire(tower,2,targets);
    assert.ok(g.bullets[0].power>tower.power);assert.ok(tower.cooldown<prev+.01);
  }
});

test('All ten upgrades affect stats, double and piercing shots hit distinct targets',()=>{
  assert.equal(upgrades.length,10);
  for(const u of upgrades){
    const {game:g}=setup();g.phase='upgrade';g.choices=[u];const initial=g[u.key];g.pick(0);
    assert.equal(g[u.key],initial+u.bonus,u.name);assert.equal(g.shield,g.shieldMax);assert.equal(g.fuel,g.fuelMax);
  }
  const {game:g}=setup();g.deliver();g.shots=2;g.pierce=1;g.crit=1;g.damage=1.3;g.rate=1.25;
  const t=g.towers[0], targets=[60,115].map(x=>({x:t.x+x,y:t.y,hp:500,r:13}));
  g.fire(t,.2,targets);assert.equal(g.bullets.length,2);
  assert.equal(g.bullets[0].power,11*1.3*2);assert.ok(t.cooldown<t.delay);
  for(let i=0;i<50;i++)g.projectiles(1/120,targets);
  assert.ok(targets.every(o=>o.hp<450));assert.equal(g.bullets.length,0);
  g.chips=[{x:g.drone.x+130,y:g.drone.y,life:4}];g.magnet=165;g.effects(.1);g.effects(.1);
  assert.equal(g.chips.length,0);assert.ok(g.credits>30);
});

test('Pause, game over, restart and resilience to unavailable localStorage',()=>{
  const {game:g,sounds}=setup();g.advance(1);g.pause();g.advance(10,{x:1});
  assert.ok(Math.abs(g.time-1)<.001);g.pause(false);g.advance(40);
  assert.equal(g.phase,'over');assert.ok(sounds.includes('over'));
  g.start();g.deliver();g.levelUp(0);g.advance(.9);g.hp=3;g.hurt(5,'impact');assert.equal(g.phase,'over');
  g.start();assert.equal(g.phase,'flight');assert.equal(g.wave,1);assert.equal(g.hp,100);
  assert.equal(g.score,0);assert.equal(g.time,0);assert.equal(g.stats.deliveries,1);assert.equal(g.deliveries,0);
  assert.deepEqual(g.levels,[1,1,1]);assert.deepEqual(g.bullets,[]);assert.equal(g.boss,null);
  const offline=new Game({storage:{getItem(){return 'bad JSON'},setItem(){throw Error('blocked')}}});
  offline.start();offline.advance(1);assert.equal(offline.stats.score,0);
});

test('Unused words are preferred and boss typing cannot trigger while paused',()=>{
  const {game:g}=setup();g.wave=2;g.beginBoss();g.pause();g.type(g.word[0]);assert.equal(g.typed,'');g.pause(false);
  const seen=new Set([g.word]);for(let i=1;i<words.length;i++){g.nextWord();seen.add(g.word);}
  assert.equal(seen.size,15);
});
