import {newGame,step,actionKey,cancel,dateKey,inputTime,RATE,HOLD} from './engine.js'
import {pilot} from './demo.js'
import {instrument} from './audio.js'
import {read,update} from './save.js'
import {background} from './art.js'
import {draw} from './draw.js'

const el=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false})
const guide=document.querySelector('dialog'), menu=el('menu')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const record=read()
let game=newGame(), demo=false, edges=[], owner, pressedAt, fx=[], sound
let base,unit,wide,previous=performance.now(),debt=0,t=0

function paint() {
  c.setTransform(1,0,0,1,0,0)
  // Decaying case recoil kicks the whole watch (base plate and dial together).
  const recoil=menu.hidden && !motion.matches && game.status==='play' ? game.recoil : 0
  const ox=recoil*.6*unit, oy=recoil*.8*unit
  if(ox||oy) { c.fillStyle='#030e18'; c.fillRect(0,0,canvas.width,canvas.height) }
  c.drawImage(base,ox,oy)
  c.setTransform(unit,0,0,unit,canvas.width/2+ox,canvas.height/2+oy)
  draw(c,game,!menu.hidden,wide,t,motion.matches,demo,record,fx)
}
function resize() {
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w || !h) return
  wide=w/h>=1.3
  const u=wide?Math.min(w/1600,h/900):Math.min(w/720,h/1280)
  const dpr=Math.min(2,devicePixelRatio||1,2600/Math.max(w,h))
  unit=u*dpr
  canvas.width=Math.round(w*dpr)
  canvas.height=Math.round(h*dpr)
  document.body.style.setProperty('--u',u+'px')
  document.body.classList.toggle('wide',wide)
  base=background(canvas,unit,wide)
  paint()
}
function unlock() {
  if(record.muted) return
  try {
    if(!sound && globalThis.AudioContext) sound=instrument(new AudioContext())
    sound?.resume()
  } catch { /* Silent play is available where audio is blocked. */ }
}
function soundLabel() {
  const label=record.muted?'Muted':'Sound on'
  el('sound').setAttribute('aria-pressed',String(!record.muted))
  el('sound').setAttribute('aria-label',label)
  el('sound').title=label+' (M)'
}
function toggle() {
  record.muted=!record.muted
  unlock()
  sound?.quiet(record.muted || guide.open)
  soundLabel()
  update(record)
  canvas.focus()
}
function resetInput() {
  owner=null
  edges=[]
  cancel(game)
  sound?.quiet(true)
  debt=0
  previous=performance.now()
}
function start(day='',auto=false) {
  resetInput()
  game=newGame(day)
  fx=[]
  menu.hidden=true
  demo=auto
  el('exit').hidden=!demo
  el('info').hidden=demo
  canvas.focus()
  unlock()
  sound?.quiet(record.muted)
  el('live').textContent=auto?'Demo':day?'Daily challenge '+day:'Loop 1'
  if (!demo) update(record,game)
  paint()
}
function home() {
  guide.close()
  resetInput()
  menu.hidden=false
  demo=false
  el('exit').hidden=true
  el('info').hidden=false
  canvas.focus()
  paint()
}
function about() {
  if(guide.open) return guide.close()
  resetInput()
  el('records').textContent='Personal bests · Loop '+record.loop+' · '+record.score+' points · '+record.rewind.toFixed(2)+' s rewound'
  guide.showModal()
}
function down(id,stamp) {
  if(guide.open || owner!=null) return
  if(demo) return home()
  if(!menu.hidden || game.status!=='play') return start(menu.hidden?game.day:'')
  canvas.focus()
  unlock()
  const time=inputTime(stamp,performance.now())
  advanceTo(time)
  pressedAt=time
  owner=id
  edges.push('down')
}
function up(id,stamp) {
  if(owner!==id) return
  const time=inputTime(stamp,performance.now())
  // Event delivery can be delayed by a busy compositor, especially on touch.
  // Prefer the actual press duration to the interval between callbacks.
  advanceTo(time)
  owner=null
  edges.push(time-pressedAt < 1000*HOLD/RATE ? 'tap' : 'release')
}
el('play').onclick=()=>start()
el('daily').onclick=()=>start(dateKey())
el('demo').onclick=()=>start('',true)
el('exit').onclick=home
el('sound').onclick=toggle
el('info').onclick=about
el('home').onclick=home
el('back').onclick=()=>guide.close()
guide.onclose=()=>{
  previous=performance.now()
  canvas.focus()
  sound?.quiet(record.muted)
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  down(e.pointerId,e.timeStamp)
}
canvas.onpointerup=e=>up(e.pointerId,e.timeStamp)
canvas.onpointercancel=e=>{
  if(owner===e.pointerId) { resetInput(); sound?.quiet(record.muted) }
}
canvas.oncontextmenu=e=>e.preventDefault()
window.onkeydown=e=>{
  if(guide.open || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if(e.target instanceof HTMLButtonElement && ['Space','Enter'].includes(e.code)) return
  if(actionKey(e.code)) { e.preventDefault(); down(e.code,e.timeStamp) }
  else if(e.code==='KeyM') toggle()
  else if(e.code==='KeyR') start(menu.hidden?game.day:'')
  else if(e.code==='Escape') home()
}
window.onkeyup=e=>up(e.code,e.timeStamp)
window.onblur=()=>{
  if(menu.hidden && game.status==='play' && !guide.open) about()
}
document.onvisibilitychange=()=>{ if(document.hidden) window.onblur() }
window.onresize=resize

function simulate() {
  if(!menu.hidden || game.status!=='play') return
  step(game,demo?pilot(game):edges)
  edges=[]
  if(!record.muted) sound?.step(game)
  for(const ev of game.events) {
    if(ev.ring!=null) fx.push({...ev,age:0,color:ev.type==='ruby'?'#ff3058':ev.type==='shield'?'#7befff':'#ffb446'})
    if(['chime','loss','snap','ruby','shatter','exit','lastsave','multishatter'].includes(ev.type) && !demo) update(record,game)
    if(['chime','loss','gold','open','shield','lastsave','multishatter'].includes(ev.type)) {
      el('live').textContent=game.status==='lost'?game.reason:game.status==='won'?'Rescued':
        ev.type==='gold'?'Release':ev.type==='shield'?'Crystal spent':ev.type==='open'?(game.crowns===1?'Crown open. Outer track leaves, inner track stays':'Crown open'):
        ev.type==='lastsave'?'Last second save':ev.type==='multishatter'?'Multi shatter':'Loop '+game.loop
    }
  }
  // Small, read-only indicators for accessibility and browser smoke tests.
  canvas.dataset.loop=game.loop
  canvas.dataset.tick=game.ticks
  canvas.dataset.ring=game.ring
  canvas.dataset.phase=game.status!=='play'?game.status:game.exit?'exit':game.wave?'rewind':game.charge?'bend':game.press?'pressed':'orbit'
  canvas.dataset.rubies=game.count
  canvas.dataset.rewind=game.best
}
// Settle elapsed time before either input edge. A delayed render must not
// charge a fresh press for time that passed before the finger touched down.
function advanceTo(now) {
  if (now<=previous) return
  const elapsed=Math.max(0,Math.min(.15,(now-previous)/1000))
  previous=now
  if(!guide.open && base) {
    t+=elapsed
    if(game.status==='lost') game.fall=(game.fall||0)+elapsed
    debt+=elapsed
    while(debt>=1/RATE) {
      simulate()
      debt-=1/RATE
    }
    for(const e of fx) e.age+=elapsed*1.65
    fx=fx.filter(e=>e.age<1)
  }
}
function frame(now) {
  advanceTo(now)
  if(!guide.open && base) paint()
  requestAnimationFrame(frame)
}
soundLabel()
resize()
requestAnimationFrame(frame)
if ('serviceWorker' in navigator && window.top===window.self) {
  navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
