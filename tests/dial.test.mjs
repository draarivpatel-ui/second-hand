import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newGame,step,catchEligible,gold,HOP,LATE,radius} from '../src/engine.js'
import {draw} from '../src/draw.js'

// Record the actual drawing commands without depending on a native canvas package.
function frame(s,{wide=false,demo=false,reduced=false,menu=false}={}) {
  const labels=[],circles=[],fills=[]
  const noop=()=>{},gradient=()=>({addColorStop:noop})
  const c={
    createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:60}),
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,beginPath:noop,
    stroke:noop,closePath:noop,lineTo:noop,moveTo:noop,roundRect:noop,
    quadraticCurveTo:noop,bezierCurveTo:noop,globalAlpha:1,
    arc(x,y,r,a,b) {
      assert([x,y,r,a,b].every(Number.isFinite))
      circles.push({x,y,r,alpha:this.globalAlpha})
    },
    fill(){fills.push(this.fillStyle)},
    fillText(text,x,y){labels.push({text,x,y,font:this.font,color:this.fillStyle})}
  }
  draw(c,s,menu,wide,1,reduced,demo,{score:12345},[])
  return {labels,circles,fills,text:labels.map(l=>l.text)}
}

test('one dial light per remaining second, including the last fraction and a rewind',()=>{
  const s=newGame()
  for(const time of [0,.99,1,2.75,8,9.5,9.99,7.8]) {
    s.time=time
    const {circles,labels}=frame(s)
    assert.equal(circles.filter(o=>o.r===6.5).length,Math.ceil(10-time))
    const digits=labels.filter(l=>l.y===-474)
    assert.equal(digits.map(l=>l.text).join(''),(10-time).toFixed(2).padStart(5,'0'))
    assert.deepEqual(digits.map(l=>l.x),[-96,-38,0,38,96])
    assert(digits.every(l=>l.font.includes('system-ui')))
  }
})

test('rim beats on dial half seconds and stays still in reduced motion',()=>{
  const pulse=(time,reduced=false,exit=null)=>frame({...newGame(),time,exit},{reduced}).circles.find(o=>o.r===350)?.alpha
  assert.equal(pulse(7.99),undefined)
  assert(pulse(8)>pulse(8.4))
  assert.equal(pulse(8),pulse(8.5))
  assert.equal(pulse(9,true),pulse(9.4,true))
  assert.equal(pulse(9,false,{age:10,paid:0,pays:200}),undefined)
})

test('a hop leaves a fading ring on the takeoff track without a second hop',()=>{
  const s=newGame()
  assert(frame(s).text.includes('Tap to hop'))
  step(s,['down','tap'])
  const takeoff=o=>o.r===22 && Math.hypot(o.x,o.y)>0
  const ring=frame(s).circles.find(takeoff)
  assert(Math.abs(Math.hypot(ring.x,ring.y)-radius[0])<.001)
  assert(!frame(s,{reduced:true}).circles.some(takeoff))
  for(let i=0;i<HOP;i++) step(s)
  assert.equal(s.ring,1)
  assert.equal(s.hop,0)
  assert(frame(s).text.includes('Collect rubies'))
})

test('coaching lights the actual catch and release windows in both orientations',()=>{
  const s=newGame('2026-12-31')
  step(s,['down','tap'])
  while(!catchEligible(s) && s.ticks<500) step(s)
  assert(catchEligible(s))
  for(const wide of [false,true]) {
    const held=frame(s,{wide})
    assert(held.text.includes('Hold to rewind') && held.fills.includes('#85fff7'))
    assert(held.text.includes(s.day))
  }
  step(s,['down'])
  while(!s.charge && s.ticks<600) step(s)
  assert(frame(s).text.includes('Hold until gold'))
  while(!gold(s) && s.ticks<700) step(s)
  const ready=frame(s)
  assert(ready.text.includes('Release!') && ready.fills.includes('#ffcd66'))
  s.charge=LATE+1
  assert(frame(s).text.includes('Crystal at risk'))
})

test('cash and stay use the actual track, and a save shows the time won',()=>{
  const s={...newGame(),hopped:true,crowns:1,world:4,gate:2,loop:2}
  assert(frame(s).text.includes('Inner stays'))
  s.ring=1
  assert(frame(s).text.includes('Outer cashes out'))
  s.time=8.5
  s.charge=LATE
  s.press={age:130,touched:true}
  s.message='Crystal spent'
  step(s,['release'])
  assert(s.lastSave)
  assert(frame(s).text.includes('+2.00 s'))
  assert(!frame(s).text.includes('Crystal spent'))
})

test('results show one score, quota, accurate retry action and no live countdown',()=>{
  const s={...newGame(),status:'lost',reason:'Time up',score:1100,loop:2,quota:4,count:3}
  for(const wide of [false,true]) {
    const {text}=frame(s,{wide})
    assert.equal(text.filter(t=>t.includes('1,100')).length,1)
    for(const t of ['Time up','LOOP  2 / 6','3 / 4','Tap to retry','Best  12,345']) assert(text.includes(t))
    assert(!text.includes('SECONDS'))
    const win=frame({...s,loop:6,status:'won',score:101000},{demo:true,wide}).text
    assert(win.includes('Rescued') && win.includes('TOURBILLON') && win.includes('Tap for menu'))
    assert(!win.includes('Tap to retry') && !win.includes('Best  12,345'))
  }
})

test('both disclosure lines match the visible guide exactly',()=>{
  const line='AI coding tools wrote most of the code and tests.'
  assert(readFileSync('index.html','utf8').includes('<small>'+line+'</small>'))
  assert(readFileSync('README.md','utf8').split('\n').includes(line))
})
