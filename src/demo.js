import {delta, visible, wrap, toothPos, remaining, catchEligible} from './engine.js'

// Drive the same button as the player. Look ahead along the current orbit,
// avoiding approaching teeth before taking the shortest path to a jewel.
export function pilot(s) {
  if (s.press) {
    if (s.charge>=100 || (!s.charge && s.press.age>32)) return ['up']
    return []
  }
  if (s.wave || s.hop || s.exit) return []
  const gap=delta(s.pos,s.time)
  if (gap>-.65 && gap<-.48 && s.snaps<3 && catchEligible(s)) {
    return ['down']
  }
  let target=s.ring, nearest=.46
  for (const g of s.gems) {
    const distance=wrap(g.pos-s.pos)/s.speed
    if (visible(s,g) && distance<nearest) {
      target=g.ring
      nearest=distance
    }
  }
  // The open crown is on the outer track. Take it on the last lap that fits, or
  // once three rewinds are banked. Until then pass on the inside and stay.
  if (s.gate!==null) {
    const crown=wrap(-s.pos)/s.speed
    if (crown<.45) target=s.snaps>=3 || remaining(s)-crown<10/s.speed+.3 ? 1 : 0
  }
  for (const o of s.spikes) {
    if (!visible(s,o) || s.loop===1) continue
    const eta=delta(toothPos(s,o),s.pos)/(s.speed-o.v)
    if (eta>-.1 && eta<.31) target=1-o.ring
  }
  if (target!==s.ring) return ['down','up']
  return []
}
