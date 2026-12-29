import {medalFor} from './engine.js'
const key='second-hand.records.v1'
const valid=(n,max)=> Number.isFinite(n) && n>=0 && n<=max ? n : 0
export function read(storage) {
  let raw
  try { raw=JSON.parse((storage??globalThis.localStorage).getItem(key)) } catch {}
  return {
    loop:Math.floor(valid(raw?.loop,6)),score:Math.floor(valid(raw?.score,1e8)),
    rewind:valid(raw?.rewind,2),muted:raw?.muted===true,
    medal:Math.floor(valid(raw?.medal,4))
  }
}
export function update(record,s) {
  if (s) {
    record.loop=Math.max(record.loop,s.loop)
    record.score=Math.max(record.score,s.score)
    record.rewind=Math.max(record.rewind,s.best)
    const medal=medalFor(s)
    if (medal) record.medal=Math.max(record.medal,medal.rank)
  }
  try { globalThis.localStorage.setItem(key,JSON.stringify(record)) } catch {}
}
