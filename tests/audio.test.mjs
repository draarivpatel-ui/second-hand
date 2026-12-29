import test from 'node:test'
import assert from 'node:assert/strict'
import {instrument} from '../src/audio.js'

function synth() {
  const nodes=[]
  function param() {
    return {value:0,events:[],setValueAtTime(v,t) {
      assert(Number.isFinite(v) && t>=0)
      this.events.push(v)
    },linearRampToValueAtTime(v,t){this.setValueAtTime(v,t)},
    exponentialRampToValueAtTime(v,t){assert(v>0);this.setValueAtTime(v,t)},
    setTargetAtTime(v,t,k){assert(k>0);this.setValueAtTime(v,t)}}
  }
  const context={currentTime:0,destination:{},sampleRate:44100,
    createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)})}
  for(const name of ['DynamicsCompressor','WaveShaper','Gain','BiquadFilter','Oscillator','BufferSource']) {
    context['create'+name]=()=>{
      const node={name,frequency:param(),gain:param(),Q:param(),threshold:param(),knee:param(),ratio:param(),
        attack:param(),release:param(),connect(dest){this.dest=dest;return dest},
        start(t=0){this.startAt=t},stop(t){assert(t>this.startAt);this.stopped=true}}
      nodes.push(node)
      return node
    }
  }
  const mix=instrument(context)
  return {mix,nodes,context}
}
test('spring pitch updates on every silent event list, mute stops oscillation',()=>{
  const {mix,nodes,context}=synth()
  for(let charge=1;charge<120;charge++) {
    context.currentTime+=1/120
    mix.step({charge,events:[]})
  }
  const osc=nodes.find(n=>n.name==='Oscillator')
  const pitch=osc.frequency.events
  assert.equal(pitch.length,119)
  assert(pitch.every((f,i)=>!i || f>pitch[i-1]))
  mix.quiet(true)
  assert(osc.stopped)
  assert.equal(nodes[0].gain.value,0)
})
test('gold window ducks escapement peaks',()=>{
  const tick=charge=>{
    const {mix,nodes}=synth()
    mix.step({charge,time:3,events:[{type:'tick'}]})
    return nodes.find(n=>n.name==='BufferSource').dest.dest.gain.events[1]
  }
  assert(tick(90)<tick(10)*.2)
})
test('effects terminate through a bounded compressor chain',()=>{
  const {mix,nodes,context}=synth()
  const effects='hop ruby catch gold warn weak snap shatter multishatter lastsave shield loss chime tick'.split(' ')
  for(const type of effects) {
    const before=nodes.length
    mix.step({events:[{type,count:3,streak:4}],charge:0,time:9,combo:5})
    assert(nodes.length>before,type+' produced no nodes')
  }
  const voices=nodes.filter(n=>['Oscillator','BufferSource'].includes(n.name))
  assert(voices.length>30)
  assert(voices.every(n=>n.stopped))
  const [bus,limiter,ceiling]=nodes
  assert.equal(bus.dest,limiter)
  assert.equal(limiter.name,'DynamicsCompressor')
  assert.equal(limiter.dest,ceiling)
  assert(ceiling.curve.every(n=>Math.abs(n)<1))
  assert.equal(ceiling.dest,context.destination)
})
test('streak chimes ascend in pitch for x2, x3, x4',()=>{
  const bases=[]
  for(const streak of [2,3,4]) {
    const {mix,nodes}=synth()
    mix.step({events:[{type:'snap',streak}],charge:0,time:3,combo:1})
    // Collect first-frequency values from all oscillators, excluding the
    // base snap voice frequencies (118 Hz body, 920 Hz triangle).
    const freqs=nodes.filter(n=>n.name==='Oscillator'&&n.frequency.events.length>0)
      .map(o=>o.frequency.events[0])
      .filter(f=>f!==118&&f!==920)
    // The streak chime fundamental is the lowest remaining frequency.
    bases.push(Math.min(...freqs))
  }
  const expected=[2,3,4].map(k=>660*Math.pow(2,(k-2)*2/12))
  bases.forEach((b,i)=>assert(Math.abs(b-expected[i])<1,'streak '+(i+2)+' base '+b+' expected '+expected[i]))
  assert(bases[0]<bases[1]&&bases[1]<bases[2],'streak chime pitches should ascend')
})
test('final-2s double-tick creates more nodes than normal tick',()=>{
  const countAt=(time)=>{
    const {mix,nodes}=synth()
    const before=nodes.length
    mix.step({events:[{type:'tick'}],charge:0,time,combo:1})
    return nodes.length-before
  }
  assert(countAt(9)>countAt(3),'double-tick should create more audio nodes')
})
test('peak limiting holds under simultaneous multi-shatter and lastsave stress',()=>{
  const {mix,nodes,context}=synth()
  // Fire every loud effect at once across many steps
  for(let i=0;i<50;i++) {
    context.currentTime+=1/120
    mix.step({events:[
      {type:'multishatter',count:4},
      {type:'lastsave'},
      {type:'snap',streak:4},
      {type:'shatter'},
      {type:'loss'},
      {type:'tick'}
    ],charge:0,time:9,combo:5})
  }
  const [bus,limiter,ceiling]=nodes
  // Signal chain: bus -> limiter (compressor) -> ceiling (wave shaper) -> destination
  assert.equal(bus.dest,limiter)
  assert.equal(limiter.dest,ceiling)
  assert.equal(ceiling.dest,context.destination)
  // Wave shaper ceiling curve bounds output: max |0.92*tanh(x)| < 0.85
  const maxCeiling=Math.max(...ceiling.curve.map(Math.abs))
  assert(maxCeiling<0.85,'ceiling curve exceeds 0.85: '+maxCeiling)
  // Compressor is configured as a limiter
  assert(limiter.ratio.value>=20)
  assert(limiter.threshold.value<=-12)
  // Every source voice is stopped (no runaway oscillators)
  const voices=nodes.filter(n=>['Oscillator','BufferSource'].includes(n.name))
  assert(voices.every(n=>n.stopped))
})
