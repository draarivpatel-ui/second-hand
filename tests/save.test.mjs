import test from 'node:test'
import assert from 'node:assert/strict'
import {read,update} from '../src/save.js'

test('malformed records, invalid fields and disabled storage are harmless',()=>{
  const empty={loop:0,score:0,rewind:0,muted:false,medal:0}
  for (const raw of [null,'{','42','false','{"score":-1,"loop":7,"rewind":9,"muted":"yes"}']) {
    assert.deepEqual(read({getItem:()=>raw}),empty)
  }
  assert.deepEqual(read({getItem(){throw Error()}}),empty)
})
test('personal records never regress and remain usable if writes throw',()=>{
  const record=read({getItem:()=>'{"score":3000,"rewind":1.23,"muted":true,"loop":2}'})
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error()}})
  update(record,{loop:1,best:1.8,score:120})
  update(record,{loop:4,best:1.4,score:100})
  assert.deepEqual(record,{loop:4,score:3000,rewind:1.8,muted:true,medal:0})
})
