import {random,gold} from './engine.js'

export function instrument(c) {
  const bus=c.createGain(), limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-12
  limiter.knee.value=5
  limiter.ratio.value=20
  limiter.attack.value=.002
  limiter.release.value=.16
  // A final bounded transfer curve also catches transients inside the attack.
  const ceiling=c.createWaveShaper()
  ceiling.curve=Float32Array.from({length:4097},(_,i)=>.92*Math.tanh(i/2048-1))
  bus.connect(limiter).connect(ceiling).connect(c.destination)
  const noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
  const samples=noise.getChannelData(0),roll=random('escapement')
  for (let i=0;i<samples.length;i++) samples[i]=roll()*2-1
  let coil=null
  // Every sound plays into the current take. Ending a take fades out whatever is
  // still ringing, so an instant retry never starts under the last run's glass.
  let take
  const fresh=()=>{ take=c.createGain(); take.connect(bus) }
  fresh()
  function hit(f,end,vol,duration,type='sine',attack=.004,delay=0) {
    const t=c.currentTime+delay, g=c.createGain()
    let src,pitch
    if (type==='noise') {
      src=c.createBufferSource()
      src.buffer=noise
      const color=c.createBiquadFilter()
      color.type='bandpass'
      color.Q.value=1.4
      pitch=color.frequency
      src.connect(color).connect(g)
    } else {
      src=c.createOscillator()
      src.type=type
      pitch=src.frequency
      src.connect(g)
    }
    pitch.setValueAtTime(f,t)
    pitch.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(vol,t+attack)
    g.gain.exponentialRampToValueAtTime(.0001,t+duration)
    g.connect(take)
    src.start(t)
    src.stop(t+duration+.005)
  }
  function bell(f,vol,length) {
    for (const [i,r] of [1,2.013,3.77,5.43].entries()) {
      hit(f*r,f*r*.998,vol/(i+1),length/(1+i*.35))
    }
  }
  function play(type,s,e) {
    switch(type) {
      case 'tick': {
        const k=gold(s)?.13:1
        const f=Math.floor(s.time)%2?2010:1450
        if (s.time>=8) {
          hit(5700,2300,.26*k,.033,'noise',.001)
          hit(f*1.15,f*.86,.11*k,.037,'triangle',.001)
          hit(5700,2300,.16*k,.03,'noise',.001,.024)
          bell(615,.075*k,.34)
        } else {
          hit(5700,2300,.23*k,.044,'noise',.001)
          hit(f,f*.86,.09*k,.047,'triangle',.001)
        }
        break
      }
      case 'hop': hit(s.ring?370:720,s.ring?880:360,.15,.11,'triangle'); break
      case 'ruby': bell(1046.5*s.combo**.2,.17,.55); break
      case 'catch': hit(1600,440,.26,.1,'noise'); break
      case 'gold': bell(880,.15,.42); break
      case 'warn': hit(170,60,.18,.28,'triangle'); break
      case 'weak': hit(460,164,.13,.15); break
      case 'snap': {
        hit(6400,1100,.54,.12,'noise',.001)
        hit(118,42,.28,.38)
        hit(360,5500,.48,.46,'noise',.31)
        hit(920,140,.11,.42,'triangle',.09)
        const combo=e?.combo||1
        if (combo>2) {
          const base=660*Math.pow(2,(combo-3)*2/12)
          bell(base,.13,.5)
          bell(base*1.5,.07,.38)
        }
        break
      }
      case 'shatter':
        hit(3900,1200,.38,.14,'noise')
        hit(1810,475,.09,.11,'triangle')
        break
      case 'multishatter': {
        const count=e?.count||2
        for(let i=0;i<count;i++) hit(3900+i*440,1200+i*220,.3,.12,'noise',.001,i*.028)
        bell(880+count*110,.1,.42)
        break
      }
      case 'lastsave':
        hit(5200,1200,.3,.18,'noise',.001)
        bell(1046.5,.2,.7)
        bell(1318.5,.15,.6)
        bell(1568,.12,.55)
        break
      case 'shield':
      case 'loss':
        hit(7800,2600,.46,.28,'noise',.001)
        for(let i=0;i<5;i++) hit(2390+i*327,1120+i*448,.06,.33,'sine',.003,i*.023)
        if (type==='loss') hit(240,38,.3,.84,'triangle')
        break
      case 'gate': bell(784,.12,.7); bell(1175,.1,.9); hit(300,900,.1,.3,'noise',.05); break
      case 'exit': hit(500,5200,.3,.4,'noise',.05); bell(1046.5,.14,.8); break
      case 'cash': bell(700*2**((e?.step||1)/12),.07,.22); break
      case 'chime': bell(523,.21,1.4); bell(784,.11,1.1); break
    }
  }
  function bend(charge) {
    if (charge) {
      if (!coil) {
        const osc=c.createOscillator(), amp=c.createGain()
        amp.gain.value=0
        osc.type='triangle'
        osc.connect(amp).connect(take)
        osc.start()
        coil={osc,amp}
      }
      coil.osc.frequency.setTargetAtTime(148+charge*3.7,c.currentTime,.022)
      coil.amp.gain.setTargetAtTime(.04+charge*.00065,c.currentTime,.01)
    } else if (coil) {
      coil.amp.gain.setTargetAtTime(0,c.currentTime,.009)
      coil.osc.stop(c.currentTime+.06)
      coil=null
    }
  }
  return {
    step(s) {
      bend(s.charge)
      for (const e of s.events) play(e.type,s,e)
    },
    quiet(value) {
      bus.gain.value=value?0:1
      if (!value) return
      bend(0)
      take.gain.cancelScheduledValues(c.currentTime)
      take.gain.setTargetAtTime(0,c.currentTime,.004)
      fresh()
    },
    resume() { if (c.state==='suspended') c.resume().catch(()=>{}) }
  }
}
