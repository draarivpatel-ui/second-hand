import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,step,RATE,GOLD,LATE,SWEEP,catchEligible,aligned,gold} from '../src/engine.js'

// v3 regression tests for the truthful hold prompt, the standard-play triple
// shatter and the single streak value shown during the rewind sweep.

for (const hz of [60, 120]) {
  const substeps = RATE / hz
  test(`v3 ${hz} Hz: holding on the first tick the hold prompt appears catches cleanly`, () => {
    const s = newGame()
    // Hop once so the coach chain can reach the hold prompt.
    step(s, ['down', 'up'])
    assert.equal(s.ring, 1)
    // Advance frame by frame until the shared catch-eligibility predicate first
    // fires. This is the exact tick the lit arc and the "Hold to rewind" prompt
    // appear, because both are driven by catchEligible().
    let frames = 0
    while (!catchEligible(s) && frames++ < hz * 10) {
      for (let j = 0; j < substeps; j++) step(s)
    }
    assert(catchEligible(s), 'hold prompt never appeared')
    assert(!s.taught, 'prompt should still be in the teaching phase')
    // Press on the first substep of this very frame, then keep holding.
    for (let j = 0; j < substeps; j++) step(s, j === 0 ? ['down'] : [])
    // The catch must connect: charge builds and never shows "Armed" -> "Missed".
    let caught = false
    for (let f = 0; f < hz * 2 && s.status === 'play' && !caught; f++) {
      for (let j = 0; j < substeps; j++) step(s)
      if (s.charge > 0) caught = true
    }
    assert(caught, 'holding on the first prompt tick never caught')
    // Ride the bend to gold and release for a clean rewind.
    while (!gold(s) && s.status === 'play' && s.charge <= LATE) step(s)
    assert(gold(s), 'never reached the gold window')
    step(s, ['up'])
    assert(s.wave, 'gold release produced no rewind wave')
    assert.equal(s.press, null)
    assert(s.taught, 'a clean first catch should finish the teaching phase')
  })
}

test('v3 standard Loop 6 allows a legal gold release to land a Triple Shatter', () => {
  const s = newGame()
  // Force-advance to Loop 6 through the normal finish() path.
  for (let i = 0; i < 5; i++) {
    s.count = s.quota
    s.snaps = 1
    s.time = 9.999
    step(s)
  }
  assert.equal(s.loop, 6)
  assert.equal(s.status, 'play')
  // Clear gems and keep only the three authored teeth that share the triple
  // window (interception times 6.38, 7.24 and 7.88 on the standard chart).
  s.gems = []
  s.spikes = s.spikes.filter(o => o.at >= 6.38 && o.at <= 7.88)
  assert.equal(s.spikes.length, 3)
  // Stay on ring 0 (no hop) and advance to a late alignment in the second
  // window, around world time 6.0, without striking any of the three teeth.
  let guard = 0
  while (!(aligned(s) && s.world >= 6.0) && guard++ < RATE * 8) step(s)
  assert(aligned(s) && s.world >= 6.0, 'never reached a late second-window alignment')
  assert.equal(s.ring, 0)
  // Legal press and hold through the ordinary input path.
  step(s, ['down'])
  while (!gold(s) && s.status === 'play' && s.charge <= LATE) step(s)
  assert(gold(s), 'never reached the gold window')
  // Legal gold release.
  step(s, ['up'])
  assert(s.wave, 'gold release produced no rewind wave')
  const releaseWorld = s.world
  // The release must land inside the triple-overlap window [6.33, 6.80].
  assert(releaseWorld >= 6.33 && releaseWorld <= 6.80,
    'release world ' + releaseWorld.toFixed(4) + ' outside the triple window')
  // Run the sweep to completion: all three teeth shatter in one wave.
  while (s.wave && s.status === 'play') step(s)
  assert.equal(s.teethShattered, 3)
  assert.equal(s.callout, 'TRIPLE SHATTER!')
})

test('v3 the paid streak stays visible during the sweep and advances once after', () => {
  const s = newGame()
  s.gems = []
  s.spikes = []
  while (s.time < 3) step(s)
  // Land a gold release through the normal release path.
  s.press = {age:16, touched:true}
  s.charge = GOLD + 30
  step(s, ['up'])
  assert(s.wave, 'expected a rewind wave')
  // During the sweep the streak must still show the paid value (x1), so the
  // dial badge, score line and callout never disagree.
  assert.equal(s.streak, 1, 'streak advanced before the sweep finished')
  while (s.wave && s.wave.age < SWEEP / 2 && s.status === 'play') step(s)
  assert.equal(s.streak, 1, 'streak changed mid-sweep')
  // Once the sweep finishes the streak advances exactly one step.
  while (s.wave && s.status === 'play') step(s)
  assert.equal(s.streak, 2)
  assert.equal(s.bestStreak, 2)
})

test('v3 multi-shatter recoil is a perceptible kick that decays to zero', () => {
  const s = newGame()
  s.gems = []
  while (s.time < 3) step(s)
  // Two teeth on different rings so one wave lands a double shatter.
  s.spikes = [
    {ring:0, center:s.pos, start:0, at:s.world, v:0},
    {ring:1, center:s.pos, start:0, at:s.world, v:0}
  ]
  s.press = {age:16, touched:true}
  s.charge = GOLD + 30
  step(s, ['up'])
  let peak = 0
  while (s.wave && s.status === 'play') {
    step(s)
    peak = Math.max(peak, s.recoil)
  }
  assert(peak >= 4, 'double shatter recoil too small: ' + peak)
  // Recoil decays back to zero shortly after the wave.
  for (let i = 0; i < RATE && s.recoil > 0; i++) step(s)
  assert.equal(s.recoil, 0)
})
