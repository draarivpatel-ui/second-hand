import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,step,cancel,layout,goal,remaining,crownPays,crownOpen,crownLesson,catchEligible,gold,delta,wrap,visible,toothPos,CASH,UNLOCK,RATE,dateKey} from '../src/engine.js'

const won=(loop=3)=>{
  const s=newGame()
  while(s.loop<loop) Object.assign(s,{count:9,snaps:1,rescued:true,time:9.9999}), step(s)
  Object.assign(s,{count:s.quota,snaps:1,rescued:true,gems:[],spikes:[]})
  return s
}
const reach=(s,ring)=>{
  s.ring=ring
  const laps=s.loop
  for(let i=0;i<RATE*10 && !s.exit && s.loop===laps && s.status==='play';i++) step(s)
}
test('loop one never opens the crown and keeps its layout',()=>{
  const s=newGame()
  s.count=3
  for(let i=0;i<RATE*9;i++) { step(s); assert.equal(s.gate,null) }
  assert.deepEqual(layout(1).spikes.map(o=>o.at),[3.76])
  assert.equal(layout(1).gems.length,11)
})
test('the crown opens once the loop is won, never before',()=>{
  const s=won()
  s.crowns=1
  s.count=s.quota-1
  step(s)
  assert.equal(s.gate,null)
  s.count++
  step(s)
  assert(s.events.some(e=>e.type==='gate'))
  assert(!crownOpen(s))
  let opened=0
  while(!crownOpen(s)) { step(s); opened+=s.events.filter(e=>e.type==='open').length }
  assert.equal(opened,1,'the opening is announced on the tick the crown can be taken')
  assert(s.world-s.gate>=UNLOCK)
})
test('the first crown always leaves a second to read, and only the first one teaches',()=>{
  for(let start=0;start<240;start+=3) {
    const s=won(2)
    s.count=0
    for(let i=0;i<start;i++) step(s)
    s.count=s.quota
    s.ring=1
    let ready=0
    for(let i=0;i<RATE*8 && !s.exit && s.loop===2;i++) { step(s); if(crownOpen(s)) ready++ }
    assert(s.exit,'no crown from start '+start)
    assert(ready>=RATE*.95,'only '+ready+' ticks to choose from start '+start)
    assert(crownLesson(s))
    while(s.exit) step(s)
    Object.assign(s,{count:s.quota,gems:[],spikes:[]})
    while(s.gate===null) step(s)
    assert(!crownLesson(s))
  }
})
test('the outer track leaves at once and cashes one ruby per second left',()=>{
  const s=won()
  s.combo=4
  const before=s.score
  reach(s,1)
  assert(s.exit)
  const left=remaining(s),pays=s.exit.pays
  assert.equal(pays,crownPays(s))
  assert(Math.abs(pays-left*400)<=2)
  for(let i=0;i<CASH;i++) step(s,i%7?[]:['down','up'])
  assert.equal(s.loop,4)
  assert.equal(s.score,before+pays+1500)
  assert.equal(s.ring,0)
  assert.equal(s.press,null)
})
test('the inner track stays, and time that runs out pays nothing extra',()=>{
  const s=won()
  const before=s.score
  reach(s,0)
  assert(!s.exit)
  assert.equal(s.loop,4)
  assert.equal(s.score,before+1500)
})
test('leaving through the crown can win the final loop',()=>{
  const s=won(6)
  reach(s,1)
  while(s.status==='play') step(s)
  assert.equal(s.status,'won')
})
test('stolen time is contested from loop three and Daily stays fixed',()=>{
  const late=(n,day)=>layout(n,day).spikes.filter(o=>o.at>10.72).length
  assert.deepEqual([1,2,3,4,5,6].map(n=>late(n)),[0,0,4,4,4,5])
  const day=dateKey(new Date(0))
  for(let n=1;n<=6;n++) assert.deepEqual(layout(n,day),layout(n,day))
})

// The same steady player with three plans once the ruby quota is met.
function plan(style,day) {
  const s=newGame(day)
  for(let i=0;i<RATE*200 && s.status==='play';i++) {
    let input=[]
    const idle=style==='coast' && goal(s)
    if(s.press) { if(s.charge>=95 || (!s.charge && s.press.age>34)) input=['up'] }
    else if(!s.wave && !s.exit && !s.hop) {
      const gap=delta(s.pos,s.time)
      if(!idle && gap>-.62 && gap<-.45 && s.time<9.5) input=['down']
      else {
        let ring=s.ring,near=.46
        if(!idle) for(const g of s.gems) {
          const d=wrap(g.pos-s.pos)/s.speed
          if(visible(s,g) && d<near) { ring=g.ring; near=d }
        }
        const d=wrap(-s.pos)/s.speed
        if(s.gate!==null && d<.42) ring=style==='leave' || (style==='stay' && remaining(s)-d<10/s.speed+.25) ? 1 : 0
        for(const o of s.spikes) if(visible(s,o) && s.loop>1) {
          const eta=delta(toothPos(s,o),s.pos)/(s.speed-o.v)
          if(eta>-.1 && eta<.31) ring=1-o.ring
        }
        if(ring!==s.ring) input=['down','up']
      }
    }
    step(s,input)
  }
  assert.equal(s.status,'won',style+' '+day+' loop '+s.loop+' '+s.reason)
  return s.score
}
test('coasting is never the best plan: leaving beats it and a clean stay beats both',()=>{
  for(const day of ['',...Array.from({length:12},(_,i)=>dateKey(new Date(Date.UTC(2026,11,29+i))))]) {
    const coast=plan('coast',day),leave=plan('leave',day),stay=plan('stay',day)
    assert(leave>coast*1.2,day+' leave '+leave+' coast '+coast)
    assert(stay>leave,day+' stay '+stay+' leave '+leave)
  }
})

test('a hold invited by the lit arc is never cancelled by the crown',()=>{
  let held=0
  for(let time=8.4;time<9.6;time+=.02) for(let pos=9.2;pos<10.2;pos+=.04) {
    const s=won()
    s.crowns=1
    s.world=(pos-4.5+100)/s.speed
    s.pos=wrap(pos)
    s.ring=1
    s.time=time
    s.gate=s.world-2
    if(!catchEligible(s) || s.exit) continue
    step(s,['down'])
    assert(!s.exit,'swallowed on the press at '+time.toFixed(2)+' '+pos.toFixed(2))
    for(let i=0;i<200 && !gold(s);i++) { step(s); assert(!s.exit,'swallowed at '+time.toFixed(2)+' '+pos.toFixed(2)) }
    assert(gold(s))
    step(s,['release'])
    assert(s.wave)
    held++
  }
  assert(held>100)
})
test('a tap that began before the crown still hops inside and stays',()=>{
  const s=won()
  s.crowns=1
  s.ring=1
  while(!crownOpen(s) || delta(s.pos,0)<-.1 || delta(s.pos,0)>0) step(s)
  step(s,['down'])
  for(let i=0;i<5;i++) step(s)
  step(s,['tap'])
  assert.equal(s.ring,0)
  for(let i=0;i<20;i++) step(s)
  assert(!s.exit)
})
test('a press still held out of the cash-out counts in the next loop, a finished one does not',()=>{
  for(const [edges,hops] of [[{20:'down'},true],[{20:'down',30:'tap'},false],[{20:'down',30:'tap',50:'down'},true]]) {
    const s=won()
    reach(s,1)
    for(let i=1;i<=CASH;i++) step(s,edges[i]?[edges[i]]:[])
    assert.equal(s.loop,4)
    assert.equal(!!s.press,hops)
    for(let i=0;i<4;i++) step(s)
    // The browser reports the whole press as long, because it began in the cash-out.
    step(s,['release'])
    assert.equal(s.ring,hops?1:0)
    assert(!s.press)
  }
})
test('a pause or a lost touch in the cash-out leaves no finger behind in the next loop',()=>{
  const s=won()
  reach(s,1)
  for(let i=1;i<=CASH;i++) {
    step(s,i===20?['down']:[])
    if(i===30) cancel(s)
  }
  assert.equal(s.loop,4)
  assert.equal(s.press,null)
})
test('a finger down since before the crown still counts when the next loop starts',()=>{
  let seen=0
  for(let start=0;start<120;start++) {
    const s=won()
    s.ring=1
    let down=false, kept=false
    for(let i=0;i<RATE*10 && !s.exit && s.loop===3 && s.status==='play';i++) {
      const press=!down && i>=start*10 && s.gate!==null
      kept=!!s.press
      step(s,press?['down']:[])
      down||=press
    }
    if(!s.exit || !kept) continue
    assert.equal(s.exit.held,true)
    for(let i=0;i<CASH;i++) step(s)
    assert.equal(s.loop,4)
    assert.equal(s.press?.carried,true)
    seen++
  }
  assert(seen>0)
})
