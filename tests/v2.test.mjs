import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,step,RATE,GOLD,LATE,SWEEP,medalFor} from '../src/engine.js'

import {read,update} from '../src/save.js'

// Advance the simulation without player input, clearing the dial of collectibles.
function advance(s,n) {
  for(let i=0;i<n;i++) step(s)
}
function clean(s) {
  s.gems=[]
  s.spikes=[]
}
// Force a gold-window release at the current time, then let the wave finish.
function forceSnap(s) {
  s.press={age:16,touched:true}
  s.charge=GOLD+30
  step(s,['up'])
  while(s.wave && s.status==='play') step(s)
}

test('streak multiplier escalates x1 to x2 to x3 to x4 on consecutive rewinds',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)  // reach t=3.0s
  assert.equal(s.streak,1)
  const scoreBefore=s.score
  forceSnap(s)
  assert.equal(s.streak,2)
  assert.equal(s.bestStreak,2)
  // First rewind used multiplier x1: score += 50*combo*1 where combo became 2
  assert.equal(s.score-scoreBefore,50*2*1)
  // Second consecutive rewind uses x2
  advance(s,RATE*2)
  const score2=s.score
  forceSnap(s)
  assert.equal(s.streak,3)
  assert.equal(s.bestStreak,3)
  // combo is now 3, mult was 2: score += 50*3*2
  assert.equal(s.score-score2,50*3*2)
  // Third uses x3
  advance(s,RATE*2)
  const score3=s.score
  forceSnap(s)
  assert.equal(s.streak,4)
  assert.equal(s.score-score3,50*4*3)
  // Fourth uses x4 (capped)
  advance(s,RATE*2)
  const score4=s.score
  forceSnap(s)
  assert.equal(s.streak,4)
  assert.equal(s.score-score4,50*5*4)
})

test('streak resets to x1 when a crystal is lost',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)
  forceSnap(s)
  assert.equal(s.streak,2)
  // Lose the crystal via overwind (charge past LATE, then release)
  s.press={age:16,touched:true}
  s.charge=LATE+1
  step(s,['up'])
  assert.equal(s.shield,false)
  assert.equal(s.streak,1)
  assert.equal(s.crystalsLost,1)
  // Next rewind starts back at x1
  advance(s,RATE*2)
  const scoreBefore=s.score
  forceSnap(s)
  assert.equal(s.streak,2)
  // combo was reset to 1 by accident, now 2; mult was 1
  assert.equal(s.score-scoreBefore,50*2*1)
})

test('streak persists across loop transitions',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)
  forceSnap(s)
  assert.equal(s.streak,2)
  // Force loop completion
  s.count=s.quota
  s.snaps=1
  s.time=9.999
  step(s)
  assert.equal(s.loop,2)
  assert.equal(s.streak,2)  // streak persists
})

test('double shatter triggers callout, recoil and bonus score',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)
  // Place two teeth on different rings so both shatter in one wave
  s.spikes=[
    {ring:0,center:s.pos,start:0,at:s.world,v:0},
    {ring:1,center:s.pos,start:0,at:s.world,v:0}
  ]
  const scoreBefore=s.score
  forceSnap(s)
  assert.equal(s.teethShattered,2)
  assert.equal(s.callout,'DOUBLE SHATTER!')
  assert(s.recoil>0 || s.calloutTtl>0)  // recoil may have decayed by wave end
  // Score includes shatter points (25*combo*mult per tooth) + 200*mult bonus
  assert(s.score>scoreBefore)
})

test('triple shatter triggers TRIPLE SHATTER callout',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)
  s.spikes=[
    {ring:0,center:s.pos,start:0,at:s.world,v:0},
    {ring:0,center:s.pos,start:0,at:s.world,v:0},
    {ring:1,center:s.pos,start:0,at:s.world,v:0}
  ]
  forceSnap(s)
  assert.equal(s.teethShattered,3)
  assert.equal(s.callout,'TRIPLE SHATTER!')
})

test('heartbeat doubles tick cadence in the final 2 seconds',()=>{
  const s=newGame()
  clean(s)
  // Count ticks from t=5.0 to t=7.0 (2s at normal cadence: ticks at 6.0, 7.0)
  while(s.time<5) step(s)
  let normal=0
  while(s.time<7) { step(s); normal+=s.events.filter(e=>e.type==='tick').length }
  assert.equal(normal,2)
  // Count ticks from t=8.0 to t=9.0 (1s at double cadence: ticks at 8.5, 9.0)
  while(s.time<8) step(s)
  let fast=0
  while(s.time<9) { step(s); fast+=s.events.filter(e=>e.type==='tick').length }
  assert.equal(fast,2)
  // Normal cadence gives 1 tick per second, double gives 2 per second
  // From 5->7 (2s): 2 ticks. From 8->9 (1s): 2 ticks. Same count in half the time.
})

test('last-second save awards bonus when rewinding from >=8.0s to below 8.0s',()=>{
  const s=newGame()
  clean(s)
  // Advance to t=8.5s
  while(s.time<8.5) step(s)
  assert(s.time>=8)
  const scoreBefore=s.score
  forceSnap(s)
  assert.equal(s.lastSave,true)
  assert.equal(s.callout,'LAST SECOND SAVE!')
  // Bonus: +500 for last save plus normal rewind score
  assert(s.score>=scoreBefore+500)
  // Time should now be below 8.0
  assert(s.time<8)
})

test('no last-second save when rewinding entirely below 8.0s',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)  // t=3.0s
  forceSnap(s)
  assert.equal(s.lastSave,false)
  assert.notEqual(s.callout,'LAST SECOND SAVE!')
})

test('timeStolen and teethShattered accumulate across the run',()=>{
  const s=newGame()
  clean(s)
  advance(s,RATE*3)
  forceSnap(s)
  const stolen1=s.timeStolen
  assert(stolen1>0)
  advance(s,RATE*2)
  forceSnap(s)
  assert(s.timeStolen>stolen1)
})

test('medalFor returns correct ranks based on score and crystals',()=>{
  // Not won: no medal
  assert.equal(medalFor({status:'play',score:50000,crystalsLost:0}),null)
  assert.equal(medalFor({status:'lost',score:50000,crystalsLost:0}),null)
  // Bronze: won with low score
  assert.equal(medalFor({status:'won',score:10000,crystalsLost:0}).name,'BRONZE')
  assert.equal(medalFor({status:'won',score:10000,crystalsLost:0}).rank,1)
  // Silver: 18000+
  assert.equal(medalFor({status:'won',score:18000,crystalsLost:2}).name,'SILVER')
  assert.equal(medalFor({status:'won',score:18000,crystalsLost:2}).rank,2)
  // Gold: 24000+
  assert.equal(medalFor({status:'won',score:24000,crystalsLost:1}).name,'GOLD')
  assert.equal(medalFor({status:'won',score:24000,crystalsLost:1}).rank,3)
  // Tourbillon: 30000+ AND flawless (0 crystals lost)
  assert.equal(medalFor({status:'won',score:30000,crystalsLost:0}).name,'TOURBILLON')
  assert.equal(medalFor({status:'won',score:30000,crystalsLost:0}).rank,4)
  // 30000+ but not flawless: only Gold
  assert.equal(medalFor({status:'won',score:35000,crystalsLost:1}).name,'GOLD')
})

test('medal rank persists in localStorage and never regresses',()=>{
  const store={}
  const mockStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}}
  const record=read(mockStorage)
  assert.equal(record.medal,0)
  // Win with Gold medal
  update(record,{loop:6,best:1.5,score:25000,status:'won',crystalsLost:1})
  assert.equal(record.medal,3)
  // Lower score win does not regress the medal
  update(record,{loop:6,best:1.2,score:19000,status:'won',crystalsLost:0})
  assert.equal(record.medal,3)
  // Higher medal replaces
  update(record,{loop:6,best:1.8,score:32000,status:'won',crystalsLost:0})
  assert.equal(record.medal,4)
  // Lost game does not award a medal
  update(record,{loop:3,best:1.0,score:5000,status:'lost',crystalsLost:2})
  assert.equal(record.medal,4)
})

test('recoil decays to zero over time',()=>{
  const s=newGame()
  clean(s)
  s.recoil=5
  step(s)
  assert(s.recoil<5)
  advance(s,30)
  assert.equal(s.recoil,0)
})

test('callout expires after its TTL',()=>{
  const s=newGame()
  clean(s)
  s.callout='DOUBLE SHATTER!'
  s.calloutTtl=10
  advance(s,5)
  assert.equal(s.callout,'DOUBLE SHATTER!')
  assert.equal(s.calloutTtl,5)
  advance(s,5)
  assert.equal(s.callout,'')
  assert.equal(s.calloutTtl,0)
})

test('v2 solver still clears all six loops at 60Hz and 120Hz with streaks',async()=>{
  const {pilot}=await import('../src/demo.js')
  for(const hz of [60,120]) {
    const s=newGame()
    const substeps=RATE/hz
    for(let frame=0;frame<hz*115 && s.status==='play';frame++) {
      const input=pilot(s)
      for(let j=0;j<substeps;j++) step(s,j===0?input:[])
    }
    assert.equal(s.status,'won','loop '+s.loop+' '+s.reason)
    assert(s.bestStreak>=2,'expected streak escalation, got '+s.bestStreak)
    assert(s.teethShattered>0)
    assert(s.timeStolen>0)
    assert(s.score>15000)
  }
})
