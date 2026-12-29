import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,step,RATE,GOLD,LATE,BREAK,BUFFER,HOLD,SWEEP,wrap,delta,aligned,visible,gold,
  layout,dateKey,actionKey,cancel,goal,inputTime
} from '../src/engine.js'
import {pilot} from '../src/demo.js'

function advance(s,n,edges=[]) {
  for(let i=0;i<n;i++) step(s,i===0?edges:[])
}
function approach(lead) {
  const s=newGame()
  advance(s,301-lead)
  assert(!aligned(s))
  return s
}
const snap=()=>{
  const s=approach(25)
  advance(s,25+89,['down'])
  assert(gold(s))
  return s
}
for(const hz of [60,120]) {
  const substeps=RATE/hz
  const frames=(s,n,edges)=>advance(s,n*substeps,edges)
  test(hz+' Hz, clock expires at exactly ten seconds',()=>{
    const s=newGame()
    frames(s,hz*10-1)
    assert.equal(s.status,'play')
    frames(s,1)
    assert.equal(s.reason,'Time up')
  })
  test(hz+' Hz, tap only moves on release, including both edges in one frame',()=>{
    const s=newGame()
    frames(s,hz/10,['down'])
    assert.equal(s.ring,0)
    frames(s,1,['up'])
    assert.equal(s.ring,1)
    frames(s,hz/5)
    frames(s,1,['down','up'])
    assert.equal(s.ring,0)
    assert.equal(s.charge,0)
  })
  test(hz+' Hz, full 250 ms buffer and stationary hold, no ring hop',()=>{
    const s=approach(BUFFER)
    frames(s,hz/4,['down'])
    assert.equal(s.ring,0)
    assert.equal(s.charge,0)
    frames(s,1)
    assert(s.charge>0)
    const t=s.time
    frames(s,hz/2)
    assert(gold(s))
    assert(s.time-t<.27)
    frames(s,1,['up'])
    assert(s.wave)
    assert.equal(s.press,null)
    assert.equal(s.ring,0)
  })
  test(hz+' Hz, a hold outside the buffer expires and never re-arms',()=>{
    const s=approach(BUFFER+1)
    frames(s,hz*4,['down'])
    assert(!s.charge)
    frames(s,1,['up'])
    assert(!s.wave)
    assert.equal(s.ring,0)
  })
  test(hz+' Hz, release produces the exact displayed rewind and a traveling wave',()=>{
    const s=snap()
    const old=s.time,world=s.world
    s.spikes.push({...s.spikes[0],ring:1})
    const events=[]
    for(let i=0;i<SWEEP/substeps;i++) {
      for(let j=0;j<substeps;j++) {
        const before=s.time
        step(s,i+j===0?['up']:[])
        assert(s.time<=before)
        assert.equal(s.world,world)
        if(s.events.some(e=>e.type==='shatter')) events.push([s.events[0].ring,i*substeps+j+1])
        if(i===0) {
          assert.equal(s.wave.from,old)
          assert(!s.spikes[0].gone)
        }
      }
    }
    assert.deepEqual(events,[[0,27],[1,40]])
    assert.equal(s.wave,null)
    assert(Math.abs(old-s.time-s.best)<1e-8)
    assert(s.best>1.5 && s.best<1.7)
    assert.equal(s.combo,2)
    assert(s.taught)
  })
  test(hz+' Hz, overhold spends only one crystal and requires a new press',()=>{
    const s=approach(18)
    frames(s,hz*2,['down'])
    assert.equal(s.status,'play')
    assert.equal(s.shield,false)
    assert.equal(s.press,null)
    frames(s,hz)
    assert.equal(s.charge,0)
    frames(s,1,['up'])
    assert.equal(s.ring,0)
    while(!aligned(s)) step(s)
    frames(s,hz*2,['down'])
    assert.equal(s.reason,'Overwound')
  })
}
test('late release is covered once and lethal without the crystal',()=>{
  for(const shield of [true,false]) {
    const s=snap()
    s.shield=shield
    advance(s,LATE-s.charge+1)
    assert(!gold(s))
    assert(s.charge<BREAK)
    step(s,['up'])
    assert.equal(s.status,shield?'play':'lost')
    assert.equal(s.shield,false)
    assert.equal(s.wave,null)
  }
})
test('press started at trailing edge remains eligible after tap cutoff',()=>{
  const s=newGame()
  advance(s,359)
  assert(aligned(s))
  advance(s,HOLD,['down'])
  assert(!aligned(s))
  assert.equal(s.charge,1)
  step(s,['up'])
  assert.equal(s.ring,0)
  assert.equal(s.best,0)
})
test('cancel discards a live bend without snap or hop',()=>{
  const s=snap()
  cancel(s)
  step(s,['up'])
  assert(!s.charge && !s.wave && !s.ring)
})
test('first frame teaches one reachable ruby and no tooth',()=>{
  const s=newGame()
  assert.deepEqual(s.gems.filter(g=>visible(s,g)).map(g=>g.ring),[1])
  assert(!s.spikes.some(o=>visible(s,o)))
  step(s,['down','up'])
  advance(s,120)
  assert.equal(s.count,1)
})
test('clock wraps and supported keys share the same action',()=>{
  assert.equal(wrap(-1),9)
  assert.equal(delta(.25,9.75),.5)
  for(const code of ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Enter','KeyZ','Space']) assert(actionKey(code))
  assert(!actionKey('KeyX'))
  assert.equal(BUFFER/RATE,.25)
  assert.equal(GOLD/RATE,.5)
})
test('layout, UTC rollover and quota ramp',()=>{
  assert.equal(dateKey(new Date('2026-12-29T23:30:00-05:00')),'2026-12-30')
  assert.deepEqual(layout(5,'2026-12-29'),layout(5,'2026-12-29'))
  assert.notDeepEqual(layout(5,'2026-12-29'),layout(5,'2026-12-30'))
  assert.deepEqual([1,2,3,4,5,6].map(n=>layout(n).quota),[3,4,5,6,7,8])
  assert(layout(4).spikes.some(o=>o.v<0) && layout(4).spikes.some(o=>o.v>0))
  assert(layout(6).gems.find(g=>g.rescue).start>10)
})
test('loop two and finale require a rewind and rescue respectively',()=>{
  const s=newGame()
  Object.assign(s,{count:20,loop:2})
  assert(!goal(s))
  s.snaps++
  assert(goal(s))
  s.loop=6
  assert(!goal(s))
  s.rescued=true
  assert(goal(s))
})

function play(day,hz) {
  const s=newGame(day),won=[],types=new Set()
  for(let frame=0;frame<hz*115 && s.status==='play';frame++) {
    const input=pilot(s)
    for(let j=0;j<RATE/hz;j++) {
      const n=s.loop
      step(s,j===0?input:[])
      for(const e of s.events) {
        types.add(e.type)
        if(e.type==='chime') won.push(n)
      }
    }
  }
  assert.equal(s.status,'won',day+' loop '+s.loop+' '+s.reason)
  assert.deepEqual(won,[1,2,3,4,5,6])
  assert(s.rescued)
  assert(types.has('shatter') && types.has('gold'))
  return s
}
for(const hz of [60,120]) test('demo clears all six authored loops at '+hz+' Hz',()=>{
  const s=play('',hz)
  assert(s.gems.some(g=>g.gone && g.bonus))
  assert(s.score>15000)
})
for(let i=0;i<30;i++) {
  const day=dateKey(new Date(Date.UTC(2026,11,29+i)))
  test('daily challenge solvable and reproducible '+day,()=>{
    const a=play(day,120)
    assert.deepEqual(a,play(day,120))
    play(day,60)
  })
}

test('a click over the hand still hops without bending',()=>{
  const s=newGame()
  advance(s,320)
  assert(aligned(s))
  advance(s,HOLD-1,['down'])
  step(s,['up'])
  assert.equal(s.ring,1)
  assert(!s.charge && !s.wave)
})
test('bonus jewel is worth exactly double at the current multiplier',()=>{
  const s=newGame()
  s.combo=3
  s.gems=[{pos:s.pos,ring:s.ring,start:0,bonus:true}]
  step(s)
  assert.equal(s.score,600)
  assert.equal(s.count,1)
  step(s)
  assert.equal(s.score,600)
})
test('tooth damage consumes a crystal, then breaks exposed glass',()=>{
  const s=newGame()
  s.loop=4
  const strike=()=>{
    s.spikes=[{ring:s.ring,center:s.pos,start:0,at:s.world,v:1}]
    step(s)
  }
  strike()
  assert(!s.shield)
  assert.equal(s.status,'play')
  advance(s,RATE)
  strike()
  assert.equal(s.status,'lost')
  assert.equal(s.reason,'Tooth strike')
})
test('a missed hold cannot turn into a hop or leak into a fresh run',()=>{
  const s=newGame()
  advance(s,120,['down'])
  step(s,['up'])
  assert.equal(s.ring,0)
  advance(s,1200)
  assert.equal(s.status,'lost')
  assert.deepEqual(newGame(),newGame(s.day))
})
test('an idle run cannot drift to victory',()=>{
  const s=newGame()
  advance(s,RATE*10)
  assert.equal(s.status,'lost')
  const frozen=JSON.stringify({...s,events:[]})
  step(s,['down','up'])
  assert.equal(JSON.stringify(s),frozen)
})

test('timestamped quick tap survives a delayed pointerup callback',()=>{
  const s=newGame()
  advance(s,320)
  advance(s,HOLD+2,['down'])
  step(s,['tap'])
  assert.equal(s.ring,1)
  assert(!s.press && !s.charge && !s.wave)
  advance(s,20)
  step(s,['down','release'])
  assert.equal(s.ring,1)
})

test('an input stamp from another clock cannot move game time',()=>{
  assert.equal(inputTime(4990,5000),4990)
  assert.equal(inputTime(5000,5000),5000)
  assert.equal(inputTime(1798585000000,5000),5000)
  assert.equal(inputTime(5001,5000),5000)
  assert.equal(inputTime(12,5000),5000)
})
