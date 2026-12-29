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
  const effects='hop ruby catch gold warn weak snap shatter shield loss chime tick'.split(' ')
  for(const type of effects) {
    const before=nodes.length
    mix.step({events:[{type}],charge:0,time:9,combo:5})
    assert(nodes.length>before)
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
