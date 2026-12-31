// Positions are clock seconds clockwise from the crown. World time drives the
// orbit and encounter chart. Only dial time runs backwards on a release.
export const RATE = 120, HOLD = 16, BUFFER = 30, RANGE = .49, HOP = 14
export const GOLD = 60, LATE = 120, BREAK = 148, SWEEP = 54, TOP = 10
// The crown takes this long to open and this many ticks to pay the stolen seconds.
export const UNLOCK = .8, CASH = 60, READ = 1
const bendRate = q => .54-.34*Math.min(1,q/LATE)
// Dial time spent bending from the catch to a comfortable gold release.
const BEND = Array.from({length:GOLD+12},(_,i)=>bendRate(i+1)/RATE).reduce((a,b)=>a+b)
export const radius = [163, 246]
export const wrap = x => ((x % 10) + 10) % 10
export const delta = (a,b) => wrap(a-b+5)-5
export const dateKey = (date = new Date()) => date.toISOString().slice(0,10)

export function random(seed) {
  let x = 2166136261
  for (const ch of seed) x = Math.imul(x ^ ch.charCodeAt(0), 16777619)
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
}

// Signed passes select the outer (+) or inner (-) track. A tooth triplet
// gives its interception time, track and speed in seconds around the dial.
const charts = [
  [3, 3, [.94, -1.83, 3.88, -5.06, 6.44, 8.24], [[3.76,0,.34]]],
  [4, 3.1, [.8, 1.61, -2.15, -4.22, 5.36, -6.52, 8.28],
    [[3.81,1,-.56],[4.08,0,.57],[6.86,1,-.72]]],
  [5, 3.2, [-.74, 1.55, -2.98, 4.2, -5.12, 6.62, 7.44, -8.78],
    [[1.63,0,.6],[4.6,0,-.54],[6.72,0,-.8],[8.42,1,.6]]],
  [6, 3.36, [.62,-1.33,1.94,3.46,-4.15,-5.08,6.42,-7.3,8.78],
    [[1.18,1,-1.18],[1.85,0,1.2],[3.02,0,-1.26],[4.14,1,1.27],[6.45,0,-1.34],[7.31,1,1.22],[8.49,0,-1.14]]],
  [7, 3.5, [.65,1.4,-2.05,3.36,-4.05,4.78,5.65,-6.5,7.46,-8.32,9.13],
    [[1.8,1,-1],[3.08,0,1],[3.84,1,-1.1],[4.49,0,1.42],[5.28,0,-1],[6.67,1,1],[7.66,0,-1.3],[8.91,0,.8]]],
  [8, 3.65, [-.63,1.3,-1.94,3.21,4.04,-4.74,5.42,-6.48,7.16,-7.92,8.76,-9.46,10.76],
    [[1.19,0,1.1],[1.96,1,-1],[3.04,0,.86],[4.18,0,-1],[5.16,0,1.18],[6.38,1,-1.4],[7.24,0,1.28],[7.88,1,-1.25],[9.33,1,.94],[10.7,0,-1.24]]]
]

export function layout(loop, day = '') {
  const [quota,speed,passes,teeth] = charts[loop-1]
  const roll = random(day + '/' + loop)
  const offset = () => day ? (roll()-.5)*.15 : 0
  const flip = day && loop > 1 && roll() < .5 ? 1 : 0
  const place = t => wrap(4.5 + t*speed)
  const gems = passes.map((pass,i) => {
    const at = Math.abs(pass) + offset()
    const rescue = loop === 6 && i === passes.length-1
    const bonus = loop === 5 && i === 4
    return {at,pos:place(at),ring:(pass>0?1:0)^flip,bonus,rescue,
      start:rescue ? 10.05 : Math.max(0, at - (loop===1 && i===1 ? 1 : 1.64))}
  })
  // Extra passes only enter reach when the player has won time.
  for (let i=0;i<5;i++) {
    const at=(loop===6 ? 11.71 : 9.98)+i*1.02+offset()
    gems.push({at,ring:(i+flip+1)%2,pos:place(at),start:at-1.25,bonus:true})
  }
  const spikes = teeth.map(([time,track,v]) => {
    const at = time + offset()
    return {at,ring:track^flip,v,center:place(at),start:at-1.55}
  })
  // Stolen time is contested too. From loop three on, a tooth follows each extra
  // ruby on the same track, so staying for more is earned and never a free ride.
  if (loop>2) for (const [i,g] of gems.slice(-5).entries()) {
    const at=g.at+.51
    spikes.push({at,ring:g.ring,v:i%2?-.9:.9,center:place(at),start:at-1.55})
  }
  return {quota,speed,gems,spikes}
}

export function newGame(day = '') {
  const s = {day,score:0,loop:1,best:0,events:[],taught:false,hopped:false,status:'play',
    combo:1,bestCombo:1,crowns:0,teethShattered:0,timeStolen:0,crystalsLost:0,lastSave:false}
  resetDial(s)
  return s
}

function resetDial(s) {
  Object.assign(s,layout(s.loop,s.day),{
    time:0,world:0,pos:4.5,ring:0,hop:0,ticks:0,count:0,shield:true,
    charge:0,press:null,wave:null,crack:0,snaps:0,rescued:false,message:'',ttl:0,
    recoil:0,fallen:0,callout:'',calloutTtl:0,gate:null,unlocked:false,exit:null
  })
}

export function medalFor(s) {
  if (s.status!=='won') return null
  if (s.crystalsLost===0 && s.score>=100000) return {name:'TOURBILLON',color:'#ffdc91',rank:4}
  if (s.score>=75000) return {name:'GOLD',color:'#ffcd66',rank:3}
  if (s.score>=45000) return {name:'SILVER',color:'#c8c8d8',rank:2}
  return {name:'BRONZE',color:'#cd7f32',rank:1}
}

export const visible = (s,o) => !o.gone && s.world >= o.start
export const toothPos = (s,o) => wrap(o.center + (s.world-o.at)*o.v)
export const aligned = s => Math.abs(delta(s.pos,s.time)) <= RANGE + 1e-8
// Can a hold that catches after this many more ticks still reach gold before ten?
const timely = (s,ticks) => s.time + ticks/RATE + BEND < 10
// True when the current press, or one started on this exact tick, is guaranteed to
// catch and to reach gold in time: the marble is aligned now, or it aligns inside
// the press buffer while approaching from behind. The lit arc, the hold prompt and
// the engine agree on this, so a lit arc never leads to a hold that cannot pay.
export const catchEligible = s => {
  if (s.wave || s.charge || s.exit) return false
  if (s.press?.touched) return true
  const age = s.press ? s.press.age : 0
  const gap = delta(s.pos,s.time)
  let wait = 0
  if (Math.abs(gap) > RANGE + 1e-8) {
    if (gap > 0) return false
    wait = Math.ceil((-RANGE-gap)*RATE/(s.speed-1) - 1e-6)
  }
  if (age+wait > (s.press ? BUFFER : BUFFER-2)) return false
  return timely(s,Math.max(HOLD-1-age,wait))
}
export const gold = s => s.charge >= GOLD && s.charge <= LATE
export const remaining = s => Math.max(0,10-s.time)
export const goal = s => s.count >= s.quota && (s.loop!==2 || s.snaps>0) && (s.loop!==6 || s.rescued)
// Every second left on the dial is worth one ruby when the marble takes the crown.
export const crownPays = s => Math.round(remaining(s)*100)*s.combo
export const crownOpen = s => s.gate!==null && s.world-s.gate >= UNLOCK
// The first opening of a run teaches the two tracks. Later ones stay quiet.
export const crownLesson = s => s.crowns===1 && s.gate!==null
export const actionKey = code => /^(Space|Enter|Arrow(Up|Right|Down|Left)|KeyZ)$/.test(code)

function emit(s,type,data={}) { s.events.push({type,...data}) }
function note(s,message,ttl=145) { s.message=message; s.ttl=ttl }

function fail(s,reason) {
  s.status='lost'
  s.reason=reason
  cancel(s)
  emit(s,'loss')
}
function accident(s,reason) {
  cancel(s)
  s.fallen=s.combo
  s.combo=1
  if (!s.shield) return fail(s,reason)
  s.shield=false
  s.crystalsLost++
  s.crack=120
  note(s,'Crystal spent')
  emit(s,'shield',{pos:s.pos,ring:s.ring})
}
export function cancel(s) {
  s.press=null
  s.charge=0
  // A pause or a lost touch in the middle of a cash-out must not leave a finger behind.
  if (s.exit) s.exit.held=false
}

function hop(s) {
  if (s.hop) return
  s.ring=1-s.ring
  s.hop=HOP
  if (!s.hopped) s.tapFade=26
  s.hopped=true
  emit(s,'hop')
}

function release(s,edge) {
  if (edge==='tap') {
    hop(s)
    cancel(s)
    return
  }
  if (s.charge > LATE) return accident(s,'Overwound')
  if (gold(s)) {
    const gain=Math.min(s.time,1.2+.8*(s.charge-GOLD)/(LATE-GOLD))
    s.wave={age:0,from:s.time,gain,shattered:0}
    s.best=Math.max(s.best,gain)
    if (!s.taught) s.catchFade=32
    s.taught=true
    s.snaps++
    // One multiplier for everything. It rises here, before anything is paid, so the
    // badge already shows the exact rate that this rewind and its sweep pay out.
    s.combo=Math.min(TOP,s.combo+1)
    s.bestCombo=Math.max(s.bestCombo,s.combo)
    s.timeStolen+=gain
    s.score+=100*s.combo
    if (s.time>=8 && s.time-gain<8) {
      s.lastSave=true
      s.score+=500
      s.callout='LAST SECOND SAVE!'
      s.calloutTtl=180
      emit(s,'lastsave')
    } else {
      note(s,'+'+gain.toFixed(2)+' s')
    }
    emit(s,'snap',{gain,combo:s.combo})
  } else if (s.charge) {
    note(s,'Wait for gold',90)
    emit(s,'weak')
  } else if ((edge==='up' || s.press.carried) && s.press.age < HOLD) hop(s)
  cancel(s)
}

function gesture(s,edge) {
  if (edge==='down' && !s.press) s.press={age:0,touched:false}
  if (!s.press) return
  if (edge==='up' || edge==='tap' || edge==='release') return release(s,edge)
  const p=s.press
  if (p.age<=BUFFER && aligned(s) && !s.wave && timely(s,Math.max(HOLD-1-p.age,0)-1e-6)) p.touched=true
  p.age++
  if (p.touched && p.age>=HOLD) {
    if (!s.charge) emit(s,'catch')
    s.charge++
    if (s.charge===GOLD) emit(s,'gold')
    if (s.charge===LATE+1) emit(s,'warn')
    if (s.charge>=BREAK) accident(s,'Overwound')
  }
}

function advanceWave(s) {
  const w=s.wave
  const progress=++w.age/SWEEP
  s.time=w.from-w.gain*(1-(1-progress)**3)
  for (const o of s.spikes) {
    if (visible(s,o) && progress*338>=radius[o.ring]) {
      o.gone=true
      w.shattered++
      s.teethShattered++
      s.score+=50*s.combo
      emit(s,'shatter',{pos:toothPos(s,o),ring:o.ring})
      if (w.shattered===2) {
        s.callout='DOUBLE SHATTER!'
        s.calloutTtl=150
        s.recoil=4
        s.score+=100*s.combo
        emit(s,'multishatter',{count:2})
      } else if (w.shattered===3) {
        s.callout='TRIPLE SHATTER!'
        s.calloutTtl=150
        s.recoil=5.5
        s.score+=200*s.combo
        emit(s,'multishatter',{count:3})
      } else if (w.shattered===4) {
        s.callout='QUADRUPLE SHATTER!'
        s.calloutTtl=150
        s.recoil=6.5
        s.score+=400*s.combo
        emit(s,'multishatter',{count:4})
      }
    }
  }
  if (w.age===SWEEP) s.wave=null
}

function collect(s) {
  for (const g of s.gems) {
    if (!visible(s,g) || g.ring!==s.ring || Math.abs(delta(s.pos,g.pos))>.228) continue
    g.gone=true
    s.count++
    const points=100*s.combo*(g.bonus?2:1)
    s.score+=points
    if (g.rescue) s.rescued=true
    emit(s,'ruby',{pos:g.pos,ring:g.ring,points})
  }
  for (const o of s.spikes) {
    if (!visible(s,o)) continue
    if (s.world>o.at+.42 && s.loop!==1) { o.gone=true; continue }
    if (s.ring!==o.ring || Math.abs(delta(s.pos,toothPos(s,o)))>.195) continue
    if (s.loop===1 || s.crack || s.charge) continue
    o.gone=true
    accident(s,'Tooth strike')
    break
  }
}

// Once the loop is won, the crown opens on the outer track. Rolling through ends
// the loop at once and cashes the seconds left. Passing on the inner track stays.
function crown(s) {
  if (s.gate===null) {
    if (s.loop===1 || !goal(s)) return
    // The first crown waits for the next lap if this one leaves no time to choose.
    const near=wrap(-s.pos)/s.speed
    if (!s.crowns && near<UNLOCK+READ && remaining(s)>near+10/s.speed+.1) return
    s.gate=s.world
    s.crowns++
    emit(s,'gate')
    return
  }
  if (crownOpen(s) && !s.unlocked) { s.unlocked=true; emit(s,'open') }
  const past=delta(s.pos,0)
  if (!crownOpen(s) || s.ring!==1 || s.charge || past<-.04 || past>.2) return
  // A press already down has priority: a hold the lit arc invited goes on to bend,
  // and a tap still in progress may yet hop inside before the marble is past.
  if (s.press && (catchEligible(s) || (s.press.age<HOLD && past<.15))) return
  const held=!!s.press
  cancel(s)
  s.exit={age:0,from:s.time,pays:crownPays(s),paid:0,held}
  emit(s,'exit',{pos:0,ring:1,points:s.exit.pays})
}
function advanceExit(s,edges) {
  const x=s.exit
  for (const edge of edges) x.held=edge==='down'
  const p=++x.age/CASH, eased=p*p*(3-2*p)
  const due=Math.round(x.pays*eased)
  s.time=x.from+(10-x.from)*eased
  s.score+=due-x.paid
  x.paid=due
  if (x.age%6===0) emit(s,'cash',{step:x.age/6})
  if (x.age===CASH) {
    finish(s)
    // A finger still down when the next loop starts is a fresh press from tick zero.
    if (x.held && s.status==='play') s.press={age:0,touched:false,carried:true}
  }
}
function finish(s) {
  if (!goal(s)) {
    const why=s.count<s.quota?'Time up':s.loop===2?'No rewind':'Ruby lost'
    return fail(s,why)
  }
  s.score+=500*s.loop
  emit(s,'chime')
  if (s.loop===6) { s.status='won'; cancel(s); return }
  s.loop++
  resetDial(s)
}

// The two edges of a quick tap can arrive in one render frame.
export function step(s,edges=[]) {
  s.events.length=0
  if (s.status!=='play') return
  s.ticks++
  if (s.tapFade) s.tapFade--
  if (s.catchFade) s.catchFade--
  if (s.hop) s.hop--
  if (s.crack) s.crack--
  if (s.ttl) s.ttl--
  if (s.recoil) s.recoil=Math.max(0,s.recoil-.35)
  if (s.calloutTtl) { s.calloutTtl--; if (!s.calloutTtl) s.callout='' }
  if (s.exit) return advanceExit(s,edges)
  if (!edges.length) gesture(s)
  else for (const edge of edges) {
    gesture(s,edge)
    if (s.status!=='play') return
  }
  if (s.status!=='play') return
  if (s.wave) return advanceWave(s)
  const dt=(s.charge ? bendRate(s.charge) : 1)/RATE
  const prevTime=s.time
  s.time+=dt
  s.world+=dt
  s.pos=wrap(4.5+s.world*s.speed)
  if (s.time<9.999999) {
    if (s.time>=8) {
      if (Math.floor(s.time*2)!==Math.floor(prevTime*2)) emit(s,'tick')
    } else {
      if (Math.floor(s.time)!==Math.floor(prevTime)) emit(s,'tick')
    }
  }
  collect(s)
  if (s.status!=='play') return
  if (s.time>=10-1e-8) return finish(s)
  crown(s)
}

// Some browsers stamp input events on another clock. Trust a stamp only when it
// is recent, or one press could move game time ahead and stop the watch.
export const inputTime=(stamp,now)=>stamp<=now && now-stamp<1000?stamp:now
