import {delta, visible, wrap, toothPos} from './engine.js'

// Drive the same button as the player. Look ahead along the current orbit,
// avoiding approaching teeth before taking the shortest path to a jewel.
export function pilot(s) {
  if (s.press) {
    if (s.charge>=100 || (!s.charge && s.press.age>32)) return ['up']
    return []
  }
  if (s.wave || s.hop) return []
  const gap=delta(s.pos,s.time)
  if (gap>-.65 && gap<-.48 && s.snaps<2 && s.time<9.55) {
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
  for (const o of s.spikes) {
    if (!visible(s,o) || s.loop===1) continue
    const eta=delta(toothPos(s,o),s.pos)/(s.speed-o.v)
    if (eta>-.1 && eta<.31) target=1-o.ring
  }
  if (target!==s.ring) return ['down','up']
  return []
}
