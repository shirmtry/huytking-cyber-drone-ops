'use strict';

// Tất cả hiệu ứng được tổng hợp cục bộ sau thao tác đầu tiên.
class ArcadeAudio {
  constructor() {
    this.enabled = true;
    this.last = {};
  }
  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      const ctx = this.ctx = new Context();
      this.master = ctx.createGain(); this.master.gain.value = .32;
      this.master.connect(ctx.destination);
      this.motor = ctx.createGain(); this.motor.gain.value = 0;
      this.motor.connect(this.master);
      this.rotors = [0,4].map(offset => {
        const osc = ctx.createOscillator(); osc.type = 'triangle';
        osc.detune.value = offset*14; osc.connect(this.motor); osc.start(); return osc;
      });
      this.noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    if (this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
  }
  toggle() {
    this.enabled=!this.enabled;
    this.unlock();
    if (this.ctx) this.master.gain.setTargetAtTime(this.enabled ? .32 : 0,this.ctx.currentTime,.01);
    if (this.enabled) this.play('key');
  }
  engine(drone,active) {
    if (!this.ctx) return;
    const t=this.ctx.currentTime;
    const speed=active?Math.hypot(drone.vx,drone.vy):0;
    this.motor.gain.setTargetAtTime(active ? .033+speed*.00011 : 0,t,.07);
    this.rotors.forEach(o=>o.frequency.setTargetAtTime(76+speed*.28,t,.065));
    if (active && drone.boosted && !this.boosting) this.play('nitro');
    this.boosting=active && drone.boosted;
  }
  tone(start,end,duration,kind='sine',amplitude=.17,delay=0) {
    const ctx=this.ctx,t=ctx.currentTime+delay, gain=ctx.createGain();
    let node;
    if (kind==='noise') {
      node=ctx.createBufferSource(); node.buffer=this.noise;
      const filter=ctx.createBiquadFilter();
      filter.type='lowpass'; filter.frequency.setValueAtTime(start,t);
      filter.frequency.exponentialRampToValueAtTime(end,t+duration);
      node.connect(filter); filter.connect(gain);
    } else {
      node=ctx.createOscillator(); node.type=kind;
      node.frequency.setValueAtTime(start,t); node.frequency.exponentialRampToValueAtTime(end,t+duration);
      node.connect(gain);
    }
    gain.connect(this.master); gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(amplitude,t+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    node.start(t); node.stop(t+duration+.02);
  }
  play(name) {
    if (!this.enabled || !this.ctx) return;
    const t=this.ctx.currentTime;
    if (t-this.last[name] < (name==='gun' ? .064 : .023)) return;
    this.last[name]=t;
    const fx=(...args)=>this.tone(...args);
    switch (name) {
      case 'gun': fx(620,85,.105,'triangle',.17); break;
      case 'explosion': case 'hurt': fx(2700,64,.43,'noise',.38); fx(150,39,.29,'triangle',.31); break;
      case 'delivery': fx(333,997,.33); fx(930,1530,.36,'sine',.13,.12); break;
      case 'key': fx(920,1420,.075,'sine',.08); break;
      case 'typing': case 'coin': fx(1230,2100,.24); break;
      case 'wrong': fx(174,110,.16,'square',.11); break;
      case 'break': fx(7000,395,.64,'noise',.29); fx(2040,80,.55,'sawtooth',.13); break;
      case 'destroy': fx(4900,42,.95,'noise',.51); fx(207,26,.86,'triangle',.53); break;
      case 'upgrade': case 'wave': fx(456,1520,.45); fx(651,2200,.47,'triangle',.16,.08); break;
      case 'over': fx(480,48,.97,'triangle',.31); fx(226,36,1.2,'sine',.35,.1); break;
      case 'nitro': fx(420,3400,.55,'noise',.22); fx(85,590,.42,'triangle',.14); break;
      case 'boss': case 'pulse': fx(220,49,.45,'sawtooth',.15); break;
    }
  }
}
