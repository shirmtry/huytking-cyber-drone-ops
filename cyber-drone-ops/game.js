'use strict';

// Mô phỏng độc lập với Canvas để có thể kiểm thử trực tiếp bằng Node.
const DroneOps = (() => {
  const W = 1080, H = 600, STEP = 1 / 120;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const words = ['async', 'docker', 'python', 'const', 'deploy', 'sudo', 'kernel', 'array',
    'function', 'promise', 'render', 'commit', 'branch', 'engine', 'compile'];
  const blocks = [[197,50,96,168], [182,396,122,158], [362,227,104,140], [554,42,111,95],
    [544,469,120,86], [814,114,102,127], [825,348,100,146], [980,46,56,72], [32,480,68,76]]
    .map(([x,y,w,h]) => ({x,y,w,h}));
  const blueprints = [
    {name:'Machine Gun', color:'#40faff', range:264, delay:.22, power:11, speed:565},
    {name:'Splash Cannon', color:'#ffad45', range:284, delay:1.16, power:39, speed:353},
    {name:'Slow Tower', color:'#bb8aff', range:263, delay:.73, power:9, speed:415}
  ];
  const upgrades = [
    ['Double Shot', 'Bắn thêm một viên trong mỗi loạt đạn.', 'shots', 1, 3],
    ['Piercing Ammo', 'Đạn xuyên thêm một mục tiêu.', 'pierce', 1, 4],
    ['Shield Boost', 'Tăng 30 giáp năng lượng và nạp đầy giáp.', 'shieldMax', 30],
    ['Nitro Boost', 'Tăng 40 dung lượng nitro và hồi nhanh hơn.', 'fuelMax', 40],
    ['Rapid Fire', 'Tăng 25% tốc độ bắn của cả đội.', 'rate', .25],
    ['Damage Boost', 'Tăng 30% sát thương mọi vũ khí.', 'damage', .3],
    ['Drone Armor', 'Tăng 25 máu tối đa và hồi 40 máu.', 'maxHp', 25],
    ['Magnet Core', 'Tăng 100 tầm hút chip và thưởng thêm tín dụng.', 'magnet', 100],
    ['Overclock', 'Tăng 15% tốc độ bay và 30 tầm bắn.', 'reach', 30],
    ['Critical Strike', 'Thêm 15% cơ hội gây gấp đôi sát thương.', 'crit', .15, .9]
  ].map(([name,detail,key,bonus,cap=Infinity], id) => ({name,detail,key,bonus,cap,id}));
  const defaults = {score:0, wave:0, deliveries:0, bosses:0, time:0};
  const storageKey = 'huytking.cyberDroneOps.v1';
  const active = phase => ['flight','defense','boss'].includes(phase);
  const readStats = store => {
    const result = {...defaults};
    try {
      const data = JSON.parse(store.getItem(storageKey));
      for (const k in result) if (Number.isSafeInteger(data?.[k]) && data[k] >= 0) result[k] = data[k];
    } catch { /* Vẫn chơi được nếu trình duyệt chặn bộ nhớ. */ }
    return result;
  };

  class Game {
    constructor({storage, random=Math.random, sound=()=>{}} = {}) {
      this.storage = storage;
      this.random = random;
      this.sound = sound;
      this.stats = readStats(storage);
      this.phase = 'menu';
      this.paused = false;
    }
    save() {
      if (!this.drone) return;
      this.stats.wave = Math.max(this.stats.wave, this.wave);
      this.stats.score = Math.max(this.stats.score, this.score);
      this.stats.time = Math.max(this.stats.time, Math.floor(this.time));
      try { this.storage?.setItem(storageKey, JSON.stringify(this.stats)); } catch { /* Chế độ riêng tư */ }
    }
    start() {
      Object.assign(this, {wave:1, time:0, score:0, credits:0, hp:100, shield:0, fuel:100,
        shots:1, pierce:0, shieldMax:0, maxHp:100, fuelMax:100, damage:1, rate:1, reach:0,
        crit:0, magnet:65, levels:[1,1,1], paused:false, selected:[], choices:[], reason:'',
        kills:0, deliveries:0, bosses:0, residue:0, wordPool:[]});
      this.beginFlight();
    }
    beginFlight() {
      const odd = this.wave % 2;
      this.phase = 'flight';
      this.residue = 0;
      this.zone = {x:odd ? 681 : 300, y:300, r:43};
      this.drone = {x:odd ? 82 : 999, y:300, r:15, vx:0, vy:0, angle:odd ? 0 : Math.PI, cargo:true, cooldown:0, boosted:false};
      Object.assign(this, {enemies:[], towers:[], bullets:[], particles:[], rings:[], chips:[],
        boss:null, laser:null, typed:'', word:'', feedback:'', feedbackTime:0, hitTime:0,
        wind:{x:0,y:0}, windTime:0, windDelay:4, trail:0, banner:'', bannerTime:0, remaining:0,
        deadline: Math.max(17, 36 - this.wave), phaseTime:0});
      this.fuel = this.fuelMax;
      this.shield = this.shieldMax;
      this.save();
    }
    pause(value = !this.paused) {
      if (!active(this.phase)) return;
      this.paused = value;
      this.residue = 0;
      this.save();
    }
    toast(message) { this.banner = message; this.bannerTime = 1.65; }
    hurt(amount, reason) {
      if (this.hitTime > 0 || !active(this.phase)) return;
      const absorbed = Math.min(this.shield, amount);
      this.shield -= absorbed;
      this.hp = Math.max(0, this.hp - (amount - absorbed));
      this.hitTime = .48;
      this.burst(this.drone, '#ff487b', 12);
      this.sound('hurt');
      if (!this.hp) this.finish(reason);
    }
    finish(reason) {
      this.phase = 'over';
      this.reason = reason;
      this.paused = false;
      this.save();
      this.sound('over');
    }
    burst(pos, color, count = 16) {
      this.rings.push({x:pos.x, y:pos.y, life:.4, color, radius:count*2.1});
      for (let i = 0; i < count; i++) {
        const angle = this.random()*Math.PI*2, v = 35 + this.random()*168;
        this.particles.push({x:pos.x, y:pos.y, vx:Math.cos(angle)*v, vy:Math.sin(angle)*v,
          color, life:.15+this.random()*.38, size:1.2+this.random()*2.4});
      }
    }
    move(dt, input) {
      const d = this.drone;
      let dx = input.x || 0, dy = input.y || 0;
      const len = Math.max(1, Math.hypot(dx,dy));
      dx /= len; dy /= len;
      if (this.phase === 'boss') { dx = 0; dy = 0; }
      d.boosted = !!input.nitro && !!(dx || dy) && this.fuel > 0;
      this.fuel = clamp(this.fuel + (d.boosted ? -38 : input.nitro ? 0 : 20*this.fuelMax/100)*dt, 0, this.fuelMax);
      if ((this.windDelay -= dt) <= 0 && this.phase !== 'boss') {
        this.windTime = 1.55;
        this.windDelay = 6 + this.random()*5;
        const a = this.random()*Math.PI*2;
        this.wind = {x:Math.cos(a)*400,y:Math.sin(a)*400};
      }
      if ((this.windTime -= dt) <= 0) { this.wind.x = 0; this.wind.y = 0; }
      const accel = (d.boosted ? 2160 : 1430)*(1 + this.reach*.005);
      const friction = Math.exp(-(d.boosted ? 4.1 : 6.2)*dt);
      d.vx = (d.vx + (accel*dx + this.wind.x)*dt)*friction;
      d.vy = (d.vy + (accel*dy + this.wind.y)*dt)*friction;
      if (Math.hypot(d.vx,d.vy) > 6) d.angle = Math.atan2(d.vy,d.vx);
      d.x = clamp(d.x + d.vx*dt, d.r+6, W-d.r-6);
      d.y = clamp(d.y + d.vy*dt, d.r+6, H-d.r-6);
      if (d.x <= d.r+6 || d.x >= W-d.r-6) d.vx *= -.42;
      if (d.y <= d.r+6 || d.y >= H-d.r-6) d.vy *= -.42;
      // Tách drone khỏi tường theo pháp tuyến kể cả ở góc nhà.
      for (const b of blocks) {
        const nx = d.x - clamp(d.x,b.x,b.x+b.w), ny = d.y - clamp(d.y,b.y,b.y+b.h);
        const dist = Math.hypot(nx,ny);
        if (dist >= d.r || !dist) continue;
        const dot = (d.vx*nx + d.vy*ny)/dist;
        d.x += nx*(d.r-dist)/dist; d.y += ny*(d.r-dist)/dist;
        if (dot < 0) { d.vx -= 1.46*dot*nx/dist; d.vy -= 1.46*dot*ny/dist; }
        if (dot < -115) this.hurt(d.boosted ? 12 : 5, 'Va chạm công trình');
      }
      if ((this.trail -= dt) <= 0 && Math.hypot(d.vx,d.vy)>28) {
        this.trail = .02;
        this.particles.push({x:d.x, y:d.y, vx:-d.vx*.09, vy:-d.vy*.09, life:.24, size:d.boosted ? 5 : 3, color:d.boosted?'#ff3aba':'#21dfff'});
      }
    }
    deliver() {
      this.drone.cargo = false;
      this.phase = 'defense'; this.phaseTime = 0;
      this.deliveries++; this.stats.deliveries++;
      const award = 200 + Math.ceil(this.deadline)*5;
      this.score += award; this.credits += 30;
      this.towers = blueprints.map((type, i) => ({...type, i, cooldown:0, angle:0,
        x:this.zone.x + (i ? 39 : -85), y:this.zone.y + [0,82,-82][i]}));
      this.remaining = 6 + this.wave*2;
      this.nextEnemy = .65;
      this.burst(this.zone,'#49ffe8',32); this.sound('delivery');
      this.toast('Đã giao hàng  +' + award); this.save();
    }
    cost(i) { return this.levels[i]*30; }
    levelUp(i) {
      if (this.paused || !this.towers[i] || this.phase !== 'defense' || this.credits < this.cost(i)) return false;
      this.credits -= this.cost(i); this.levels[i]++;
      this.burst(this.towers[i],this.towers[i].color); this.sound('upgrade');
      return true;
    }
    spawn() {
      const a = this.random()*Math.PI*2, dx = Math.cos(a), dy = Math.sin(a);
      const l = Math.min(((dx > 0 ? W : 0)-this.zone.x)/dx, ((dy > 0 ? H : 0)-this.zone.y)/dy);
      const kind = this.wave >= 2 && this.remaining%5 === 0 ? 2 : this.remaining%3 === 0 ? 1 : 0;
      const hp = (24 + this.wave*9 + this.wave*this.wave*1.1)*[1,.64,2.25][kind];
      this.enemies.push({x:this.zone.x+dx*l, y:this.zone.y+dy*l, hp, max:hp, kind,
        r:[14,11,19][kind], speed:[62,102,44][kind]+Math.min(65,this.wave*3), slow:0, flash:0});
    }
    fire(source, dt, targets) {
      source.cooldown -= dt;
      if (source.cooldown > 0) return;
      const i = source.i, isDrone = i == null, lvl = isDrone ? 0 : this.levels[i]-1;
      let target = null, nearest = (source.range || 226) + this.reach + lvl*7;
      for (const e of targets) {
        const dist = distance(e,source);
        if (dist < nearest) { nearest = dist; target = e; }
      }
      if (!target) return;
      const angle = Math.atan2(target.y-source.y, target.x-source.x);
      if (!isDrone) source.angle = angle;
      source.cooldown = (source.delay || .39)/(this.rate*(1+.08*lvl));
      for (let n=0; n<this.shots; n++) {
        const offset = (n-(this.shots-1)/2)*7;
        const crit = this.random() < this.crit;
        this.bullets.push({x:source.x-Math.sin(angle)*offset, y:source.y+Math.cos(angle)*offset,
          target, angle, speed:source.speed || 490, life:1.6, color:crit ? '#fff488' : source.color || '#8cffb1',
          kind:i, power:(source.power || 13)*this.damage*(1+lvl*.4)*(crit ? 2 : 1),
          pierce:this.pierce, hit:new Set()});
      }
      this.sound('gun');
    }
    damageEnemy(e, amount, kind) {
      if (e.hp <= 0 || (e === this.boss && e.shield)) return;
      e.hp = Math.max(0,e.hp-amount); e.flash = .075;
      if (kind === 2 && e !== this.boss) e.slow = 2.1;
      if (e.hp || e === this.boss) return;
      this.kills++; this.score += 40+e.kind*15; this.credits += 5;
      this.chips.push({x:e.x,y:e.y,life:7});
      this.burst(e,'#ff4c9d',12); this.sound('explosion');
    }
    projectiles(dt, targets) {
      for (const p of this.bullets) {
        if (p.target?.hp > 0 && !p.hit.size) p.angle = Math.atan2(p.target.y-p.y,p.target.x-p.x);
        p.x += Math.cos(p.angle)*p.speed*dt; p.y += Math.sin(p.angle)*p.speed*dt; p.life -= dt;
        if (p.hostile) {
          if (distance(p,this.drone)<23 || distance(p,this.zone)<27) {
            this.hurt(11,'Virus xâm nhập trạm'); p.life = 0; this.burst(p,'#ff3279',8);
          }
          continue;
        }
        for (const e of targets) {
          if (e.hp <= 0 || p.hit.has(e) || distance(p,e)>e.r+5) continue;
          p.hit.add(e);
          this.damageEnemy(e,p.power,p.kind);
          if (p.kind === 1) {
            this.burst(p,'#ff9447',22);
            for (const other of targets) if (other !== e && distance(other,p)<84) this.damageEnemy(other,p.power*.7,1);
          }
          if (p.hit.size>p.pierce) { p.life=0; break; }
        }
      }
      this.bullets = this.bullets.filter(p=>p.life>0);
    }
    defend(dt) {
      if (this.remaining && (this.nextEnemy -= dt)<=0) {
        this.spawn(); this.remaining--; this.nextEnemy = Math.max(.31,1.02-this.wave*.052);
      }
      for (const e of this.enemies) {
        e.slow -= dt; e.flash -= dt;
        const dist = distance(e,this.zone) || 1;
        const v = e.speed*dt*(e.slow>0 ? .32 : 1);
        e.x += (this.zone.x-e.x)*v/dist; e.y += (this.zone.y-e.y)*v/dist;
        if (dist < 23 + e.r || distance(e,this.drone)<this.drone.r + e.r) {
          this.hurt([12,8,20][e.kind], 'Phòng tuyến bị phá vỡ');
          e.hp = 0; this.burst(e,'#ff3568');
        }
      }
      this.enemies = this.enemies.filter(e=>e.hp>0);
    }
    nextWord() {
      if (!this.wordPool.length) this.wordPool = words.slice();
      this.word = this.wordPool.splice(Math.floor(this.random()*this.wordPool.length),1)[0];
      this.typed = '';
    }
    beginBoss() {
      this.phase = 'boss'; this.phaseTime = 0;
      this.bullets = []; this.windTime = 0; this.bannerTime = 0;
      const hp = 235 + 86*this.wave + 6*this.wave**2;
      const shield = Math.min(6,2+this.wave/2);
      this.boss = {x:this.zone.x+159, y:300, r:52, hp, max:hp, shield, maxShield:shield, attack:4.8, flash:0};
      this.nextWord(); this.burst(this.boss,'#ff328b',38); this.sound('boss');
    }
    type(key) {
      if (this.paused || this.phase !== 'boss') return;
      if (key === 'Backspace') { this.typed = this.typed.slice(0,-1); return; }
      if (!/^[a-z]$/i.test(key)) return;
      const b = this.boss;
      if (key.toLowerCase() !== this.word[this.typed.length]) {
        this.feedback = 'wrong'; this.feedbackTime = .32; this.sound('wrong'); return;
      }
      this.typed += key.toLowerCase(); this.feedback=''; this.sound('key');
      if (this.typed !== this.word) return;
      this.laser = {from:{...this.drone},life:.34};
      this.feedback = 'correct'; this.feedbackTime = .42;
      this.score += 75; this.sound('typing');
      if (b.shield > 0) {
        b.shield--;
        if (!b.shield) { this.sound('break'); this.toast('Vỡ khiên! Tiếp tục gõ để hỗ trợ tháp'); }
      } else this.damageEnemy(b,85*this.damage);
      this.burst(b,b.shield ? '#15edff' : '#fc54bc',22);
      this.nextWord();
    }
    bossTick(dt) {
      const b = this.boss;
      b.y = 300 + Math.sin(this.phaseTime*1.75)*69;
      b.x = this.zone.x + 147 + Math.cos(this.phaseTime*2)*12;
      b.flash -= dt;
      if ((b.attack -= dt) <= 0 && b.hp > 0) {
        b.attack = Math.max(1.95,3.9-.16*this.wave);
        const angle = Math.atan2(this.zone.y-b.y,this.zone.x-b.x);
        for (const offset of [-.42,0,.42]) this.bullets.push({x:b.x,y:b.y,angle:angle+offset,
          life:3,hostile:true,color:'#ff3378',speed:164});
        this.sound('pulse');
      }
    }
    completeWave() {
      if (this.boss) {
        this.stats.bosses++; this.bosses++; this.score += 1250; this.credits += 65;
        this.burst(this.boss,'#ff3ed2',76); this.sound('destroy');
      }
      this.phase = 'clear'; this.phaseTime = 0;
      this.score += this.wave*125; this.bullets = []; this.laser = null;
      this.hp = Math.min(this.maxHp,this.hp+12);
      this.sound('wave'); this.save();
    }
    deal() {
      const pool = upgrades.filter(u=>this[u.key]<u.cap-1e-6);
      this.choices = [];
      while (this.choices.length<3) this.choices.push(pool.splice(Math.floor(this.random()*pool.length),1)[0]);
      this.phase = 'upgrade';
    }
    pick(i) {
      if (this.phase !== 'upgrade' || !this.choices[i]) return;
      const u = this.choices[i];
      this[u.key] += u.bonus;
      if (u.key === 'maxHp') this.hp = Math.min(this.maxHp,this.hp+40);
      this.selected.push(u.id); this.choices = []; this.wave++;
      this.sound('upgrade'); this.beginFlight();
    }
    effects(dt) {
      for (const p of this.particles) { p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt; }
      this.particles = this.particles.filter(p=>p.life>0);
      for (const ring of this.rings) ring.life -= dt;
      this.rings = this.rings.filter(r=>r.life>0);
      if (this.laser && (this.laser.life -= dt)<=0) this.laser=null;
      if ((this.feedbackTime -= dt)<=0) this.feedback='';
      this.hitTime -= dt; this.bannerTime -= dt;
      for (const c of this.chips) {
        c.life -= dt;
        const dist = distance(this.drone,c);
        if (dist < 22) {
          c.life=0; this.credits += 4+Math.round((this.magnet-65)/50); this.score+=15;
          this.sound('coin');
        } else if (dist < this.magnet) {
          c.x += (this.drone.x-c.x)*dt*9; c.y += (this.drone.y-c.y)*dt*9;
        }
      }
      this.chips = this.chips.filter(c=>c.life>0);
    }
    tick(dt,input) {
      this.phaseTime += dt;
      this.effects(dt);
      if (this.phase==='clear') { if (this.phaseTime>1.65) this.deal(); return; }
      const last = Math.floor(this.time);
      this.time += dt;
      if (Math.floor(this.time) !== last && last%5===4) this.save();
      this.move(dt,input);
      if (this.phase==='over') return;
      if (this.phase==='flight') {
        this.deadline -= dt;
        if (distance(this.drone,this.zone)<this.zone.r) this.deliver();
        else if (this.deadline<=0) this.finish('Hết thời gian giao hàng');
        return;
      }
      if (this.phase==='defense') this.defend(dt);
      else this.bossTick(dt);
      if (this.phase==='over') return;
      const targets = this.boss ? [this.boss] : this.enemies;
      for (const source of [...this.towers,this.drone]) this.fire(source,dt,targets);
      this.projectiles(dt,targets);
      if (this.phase==='over') return;
      if (this.boss) {
        if (this.boss.hp<=0) this.completeWave();
      } else if (!this.remaining && !this.enemies.length) {
        if (this.wave%2===0) this.beginBoss(); else this.completeWave();
      }
    }
    // Bước thời gian cố định giúp va chạm ổn định trên cả màn 60 và 120 Hz.
    advance(seconds, input={}) {
      if (this.paused || (!active(this.phase) && this.phase!=='clear')) return;
      this.residue += seconds;
      while (this.residue+1e-10>=STEP && (active(this.phase) || this.phase==='clear')) {
        this.tick(STEP,input); this.residue -= STEP;
      }
    }
  }
  return {Game,W,H,blocks,words,blueprints,upgrades,storageKey,active,clamp};
})();
if (typeof module !== 'undefined') module.exports = DroneOps;
