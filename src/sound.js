// Original Web Audio sound design. One shared noise buffer drives the
// weather, rolling surfaces and short transients. No sample downloads.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const random=(lo,hi)=>lo+Math.random()*(hi-lo);
const tools=[
  // frequency sweep, duration, oscillator, secondary voice interval
  [860,110,.23,'triangle',1.51],
  [1250,310,.095,'sine',2.01],
  [445,42,.55,'triangle',.53],
  [315,92,.22,'sine',1.11],
  [720,180,.12,'triangle',.79],
  [190,37,.46,'triangle',2.16],
  [1980,803,.36,'sine',1.47],
  [170,595,.18,'sine',1.5],
  [1145,126,.29,'triangle',.74],
  [304,810,.36,'sine',1.25],
  [52,424,.62,'triangle',2.01],
  [420,945,.17,'sine',1.49]
];
const tunes={
  pickup:[660,990,1320], power:[392,587,784,988], tag:[494,740,988],
  ob:[392,293.66,196], shield:[247,370,494], menu:[622,932],
  cart:[349,523],finish:[392,494,587,784,988,1175,1568]
};

export class AudioMix {
  start(volume=65) {
    if (!this.ctx) {
      if (!window.AudioContext) return;
      try {this.ctx=new AudioContext({latencyHint:'interactive'});}
      catch {return;}
      const c=this.ctx, limiter=c.createDynamicsCompressor();
      limiter.threshold.value=-12;
      limiter.ratio.value=6;
      limiter.attack.value=.003;
      limiter.release.value=.16;
      this.master=c.createGain();
      this.master.gain.value=0;
      this.bus=c.createGain();
      this.bus.connect(limiter).connect(this.master).connect(c.destination);
      this.buffer=c.createBuffer(1,Math.round(c.sampleRate*3.6),c.sampleRate);
      const noise=this.buffer.getChannelData(0);
      for (let i=0;i<noise.length;i++) noise[i]=Math.random()*2-1;
      this.wind=this.loop('noise',560,-.24);
      this.rain=this.loop('noise',3800,.21);
      this.water=this.loop('noise',1250,.36);
      this.motor=this.loop('triangle',48);
      this.whine=this.loop('sine',260);
      this.tire=this.loop('noise',330);
      this.roll=this.loop('noise',760,-.12);
      this.last={};
      this.birdTime=1.4;this.thunderTime=7;
      this.stride=0;
      this.nextUpdate=0;
    }
    this.volume(volume);
    this.paused=false;
    this.ctx.resume().catch(()=>{});
  }
  volume(v) {
    this.level=clamp(v/100,0,1);
    if (this.ctx) this.master.gain.setTargetAtTime(this.level**1.5,this.ctx.currentTime,.025);
  }
  pause() {
    this.paused=true;
    if(this.ctx) this.ctx.suspend().catch(()=>{});
  }
  source(type,start,freq) {
    const c=this.ctx;
    let node, tail, hz;
    if (type==='noise') {
      node=c.createBufferSource();
      node.buffer=this.buffer; node.loop=true;
      tail=c.createBiquadFilter();
      tail.type='bandpass'; tail.Q.value=.68;
      node.connect(tail);hz=tail.frequency;
      node.start(start,random(0,3.5));
    } else {
      node=c.createOscillator();node.type=type;
      tail=node;hz=node.frequency;
      node.start(start);
    }
    hz.setValueAtTime(freq,start);
    const gain=c.createGain();
    gain.gain.value=0;
    tail.connect(gain);
    return {node,gain,hz};
  }
  out(gain,pan) {
    if (!pan) gain.connect(this.bus);
    else {
      const p=this.ctx.createStereoPanner();p.pan.value=pan;
      gain.connect(p).connect(this.bus);
    }
  }
  loop(type,freq,pan=0) {
    const {gain,hz}=this.source(type,this.ctx.currentTime,freq);
    this.out(gain,pan);
    return (level,frequency,time=.09)=>{
      const t=this.ctx.currentTime;
      gain.gain.setTargetAtTime(level,t,time);
      hz.setTargetAtTime(frequency,t,time);
    };
  }
  voice(type,from,to,duration,peak,delay=0,attack=.003,pan=0) {
    if (!(peak>0)) return;
    const start=this.ctx.currentTime+delay;
    const {node,gain,hz}=this.source(type,start,from);
    this.out(gain,pan);
    hz.exponentialRampToValueAtTime(to,start+duration);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(peak,start+attack);
    gain.gain.exponentialRampToValueAtTime(.00001,start+duration);
    node.stop(start+duration+.008);
  }
  play(event,gain=1) {
    if (!this.ctx || this.paused || !this.level || !(gain>.018)) return;
    const now=this.ctx.currentTime;
    if (now-(this.last[event]??-1)<(event==='step' ? .11 : .044) && gain<.995) return;
    this.last[event]=now;
    const sound=(from,to,duration,g,delay=0,type='sine',attack=.002)=>
      this.voice(type,from,to,duration,g*gain,delay,attack);
    const noise=(from,to,duration,g,delay=0,attack=.002)=>
      sound(from,to,duration,g,delay,'noise',attack);
    const tone=tunes[event];
    if (tone) {
      const long=event==='finish';
      tone.forEach((n,i)=>{
        const delay=i*(long ? .099 : event==='menu' ? .028 : .062);
        sound(n,n,long ? 1 : .34,long ? .2 : .145,delay,'sine',.009);
        sound(n*2.005,n*2,.21,.044,delay,'triangle',.004);
      });
      return;
    }
    if (event.startsWith('gun')) {
      const id=Number(event.slice(3));
      const [f,t,d,wave,interval]=tools[id] || tools[0];
      sound(f,t,d,.29,0,wave,.008);
      sound(f*interval,t*interval,d*1.13,.13,.017);
      noise(f*3,220,d*.83,.23);
      if (id===5 || id===2) sound(151,48,.5,.37,.015,'sine',.02);
      if (id===3 || id===4) for(let i=0;i<6;i++) {
        const bubble=random(250,570);
        sound(bubble,bubble*1.88,.1,.09,.021*i);
      }
      if (id===7 || id===8 || id===11) {
        sound(t,f,d*.66,.10,.09,wave);
        sound(f,t,d*.72,.075,.17,wave);
      }
      return;
    }
    switch(event) {
      case 'swing':
        noise(380,3300,.36,.32,0,.18);
        noise(140,530,.24,.19,.085,.12);
        break;
      case 'drive': case 'iron': case 'putt': {
        const p=event==='putt',w=event==='drive';
        const ring=w?3100:p?1475:2210;
        noise(5500,1230,p?.035:.092,p?.29:.80);
        sound(w?510:400,p?201:91,p?.07:.145,p?.22:.44,0,'triangle');
        sound(ring,ring*.974,w?.33:.15,p?.071:.163);
        sound(ring*1.51,ring*1.49,w?.19:.08,p?.03:.078);
        if (!p) {
          noise(1100,210,.24,.31,.013);
          noise(3800,1550,.125,.098,.092);
        }
        break;
      }
      case 'cup':
        // Hollow plastic resonance followed by a small rattle in the liner.
        for(const [delay,f,g] of [[0,1050,.29],[.038,630,.43],[.111,825,.26],[.165,890,.15],[.196,850,.09]]) {
          noise(3840,1120,.051,g*.62,delay);
          sound(f,f*.9,.106,g,delay,'triangle');
          sound(f*.48,f*.37,.152,g*.39,delay);
        }
        break;
      case 'bounce': case 'step': case 'sand': {
        const shoe=event==='step', f=random(150,225);
        sound(f,66,.126,shoe?.094:.175,0,'triangle');
        noise(shoe?950:1750,330,shoe?.147:.083,shoe?.102:.157);
        if (shoe || event==='sand') noise(4200,1350,.235,shoe?.044:.27,.012,.017);
        break;
      }
      case 'tree': case 'rock': case 'building': case 'rim':
        sound(event==='tree'?523:811,249,.122,.21,0,'triangle');
        sound(event==='rim'?1268:932,901,.09,.12);
        noise(5300,940,.121,.244);
        break;
      case 'water': case 'skip':
        noise(350,2600,.58,.37,0,.021);
        noise(2800,410,.81,.26,.09,.04);
        sound(381,85,.21,.27);
        for(let i=0;i<8;i++) {
          const f=random(380,1400);
          sound(f,f*1.45,.10,.045,.04+i*.032);
        }
        break;
      case 'hit': case 'crash':
        noise(2800,220,.23,.43);
        sound(256,56,.22,.39,0,'triangle');
        if(event==='crash') {
          noise(1250,432,.53,.34,.05);
          sound(173,82,.36,.24,.053,'triangle');
        }
        break;
    }
  }
  update(dt,{speed=0,walk=0,roll=0,wind=0,weather=0,water=false}={}) {
    if (!this.ctx || this.paused || !this.level) return;
    const t=this.ctx.currentTime;
    if (walk>.8 && speed<.4) {
      this.stride+=dt*clamp(1.4+walk*.32,1.7,4.2);
      if (this.stride>=1) {this.play('step',Math.min(.95,.4+walk*.07));this.stride%=1;}
    } else this.stride=0;
    this.birdTime-=dt;
    this.thunderTime-=dt;
    if (t<this.nextUpdate) return;
    this.nextUpdate=t+.048;
    const breeze=clamp(wind/15,0,1);
    const gust=.54+.25*Math.sin(t*1.47)+.21*Math.sin(t*.573);
    const storm=weather===4, wet=storm || weather===3;
    this.wind(.052+breeze*.115+gust*.046,320+gust*185+breeze*160,.32);
    this.rain(wet ? (storm?.086:.046) : 0,3750+gust*450,.47);
    this.water(water ? .093+gust*.034 : 0,1050+gust*390,.32);
    const drive=clamp(speed/21,0,1.4), spin=clamp(roll/9,0,1);
    this.motor(Math.min(.127,drive*.44),44+drive*102,.067);
    this.whine(Math.min(.025,drive*.065),246+drive*529,.068);
    this.tire(drive*.104,390+drive*335);
    this.roll(Math.sqrt(spin)*.113,470+spin*710,.041);
    if(this.birdTime<0 && !wet) {
      const note=random(1870,2980), pan=random(-.91,.91);
      for(let i=0;i<3;i++) {
        const f=note*[1,1.17,.95][i];
        this.voice('sine',f,f*(i===2? .77:1.19),.208,.021,i*.144,.033,pan);
      }
      this.birdTime=random(4,12);
    }
    if(storm && this.thunderTime<0) {
      this.voice('noise',480,72,2.9,.39,0,.068);
      this.voice('noise',160,54,4.5,.56,.16,.18);
      this.thunderTime=random(13,26);
    }
  }
}
