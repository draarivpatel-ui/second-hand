import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,step,gold,catchEligible,LATE,HOLD} from '../src/engine.js'

const at=(time,pos)=>{
  const s=newGame()
  Object.assign(s,{gems:[],spikes:[],time})
  // World time and marble position stay consistent for the engine's own orbit.
  s.world=(pos-4.5+100)/s.speed
  s.pos=pos
  return s
}
test('late in a loop, a lit arc always reaches gold and a dark arc never takes the hold',()=>{
  let lit=0,dark=0
  for(let time=8.6;time<9.995;time+=.013) for(let gap=-1.2;gap<.6;gap+=.071) {
    const s=at(time,(time+gap+10)%10)
    const promised=catchEligible(s)
    promised?lit++:dark++
    step(s,['down'])
    let reached=false,caught=false,comfort=0
    for(let i=0;i<220 && s.status==='play' && s.press;i++) {
      if(gold(s)) { reached=true; comfort++ }
      if(s.charge) caught=true
      if(s.charge>=LATE) break
      step(s)
    }
    if(promised) assert(reached && comfort>=12,'lit but no gold at '+time.toFixed(3)+' gap '+gap.toFixed(3))
    // The two tick prompt margin may still catch, but then it must reach gold.
    else if(caught) assert(reached,'dark arc took a dead hold at '+time.toFixed(3)+' gap '+gap.toFixed(3))
  }
  assert(lit>400 && dark>400)
})
test('a refused hold is never announced as armed',()=>{
  const s=at(9.9,9.9)
  assert(!catchEligible(s))
  for(let i=0;i<HOLD-1;i++) { step(s,i?[]:['down']); assert(!catchEligible(s)); assert(!s.charge) }
})
