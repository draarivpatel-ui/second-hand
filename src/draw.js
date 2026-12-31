import {radius,delta,visible,toothPos,gold,goal,catchEligible,remaining,crownPays,crownOpen,crownLesson,UNLOCK,CASH,LATE,GOLD,BREAK,SWEEP,BUFFER,HOLD,HOP,RATE,medalFor} from './engine.js'
import {TAU,polar,place,linear,radial,metal,disc,path,arc,star,label,gear,title} from './art.js'

const cream='#ffefcb',aqua='#85fff7',amber='#ffcd66',red='#ff6e76',sans='system-ui,sans-serif'
function ruby(c,x,y,scale=1,special='') {
  place(c,x,y,()=>{
    disc(c,0,0,42,radial(c,0,0,42,'#ff174fad','#ff164400'))
    path(c,[0,-27,21,-8,19,9,0,27,-19,9,-21,-8],'#be0031','#370f20',6)
    path(c,[0,-27,21,-8,19,9,0,27,-19,9,-21,-8],null,'#ffdfa4',3)
    path(c,[0,-24,-19,-7,-9,-4],'#fff6fc')
    path(c,[0,-24,-9,-4,10,-5],'#ff6282')
    path(c,[0,-24,10,-5,19,-7],'#ff204c')
    path(c,[-19,-7,-10,-4,0,24,-17,8],'#f83161')
    path(c,[-10,-4,10,-5,0,24],'#ef003d')
    path(c,[19,-7,10,-5,0,24,17,8],'#800530')
    path(c,[-10,-4,0,24,3,3],'#ff2451')
    star(c,-9,-10,9,'white')
    if(special) {
      disc(c,0,0,32,null,amber,3)
      c.fillStyle='#172634'
      c.beginPath()
      c.roundRect(-23,20,46,28,10)
      c.fill()
      label(c,special,0,34,21,amber,sans)
    }
  },0,scale)
}
function tooth(c,x,y,angle) {
  place(c,x,y,()=>{
    const shape=[]
    for(let i=0;i<8;i++) shape.push(...polar(i*1.25,32),...polar(i*1.25+.56,17))
    path(c,shape,'#0a0a16','#2a0f16',7)
    path(c,shape,'#060810','#ff8563',3)
    for(let i=0;i<8;i++) path(c,[...polar(i*1.25,27),...polar(i*1.25+.56,15),0,0],'#374056')
    disc(c,0,0,12,'#130c16','#080912',3)
    path(c,[-5,-5,5,5],null,'#ff7649',4)
    path(c,[5,-5,-5,5],null,'#ff7649',4)
  },angle)
}
function ghostTap(c,x,y,p,close) {
  place(c,x,y,()=>{
    c.globalAlpha*=.7
    const r=close?32-19*p:12+20*p
    disc(c,0,0,r,null,aqua,3)
    c.translate(0,close?0:(1-p)*15)
    c.beginPath()
    c.moveTo(-7,32)
    c.lineTo(-7,5)
    c.bezierCurveTo(-7,-5,7,-5,7,5)
    c.lineTo(7,21)
    c.lineTo(26,27)
    c.quadraticCurveTo(35,30,33,43)
    c.lineTo(27,62)
    c.lineTo(-3,62)
    c.lineTo(-25,38)
    c.quadraticCurveTo(-27,27,-17,29)
    c.closePath()
    c.fillStyle='#0c3a48'
    c.strokeStyle='#efffff'
    c.lineWidth=4
    c.fill()
    c.stroke()
  },-.32)
}
// The open crown: lamps run along the outer track to a lit gateway at ten, and the
// plaque on the crown shows what the seconds left are worth right now.
function gateway(c,s,t) {
  if(s.gate===null) return
  const p=s.exit?1:Math.min(1,(s.world-s.gate)/UNLOCK), ease=1-(1-p)**3
  const lesson=crownLesson(s) && !s.exit, on=lesson?(s.ring?1:.4):1
  c.save()
  // First opening only: the inner track answers the gateway with a turning arrow,
  // and lamps that run on past ten. The track you are on is the one that glows.
  if(lesson) {
    c.globalAlpha=ease*(s.ring?.5:1)
    for(let i=-3;i<=3;i++) if(i) place(c,...polar(i*.42,radius[0]),()=>{
      path(c,[-5,-10,6,0,-5,10],null,aqua,5)
    },i*.42*TAU/10)
    place(c,0,-radius[0],()=>{
      disc(c,0,0,24,'#07222c',aqua,3)
      arc(c,12,1.6,9,aqua,4.5)
      path(c,[1,-16,-2,-3,-12,-16],aqua)
    })
  }
  for(let i=0;i<7;i++) {
    const pos=10-.42-i*.27, wave=(t*1.7+i/7)%1
    c.globalAlpha=on*ease*(1-i/10)*(.45+.55*(1-wave))
    place(c,...polar(pos,radius[1]),()=>path(c,[-6,-12,7,0,-6,12],null,'#ffe27a',6),(pos-10)*TAU/10)
  }
  c.globalAlpha=1
  disc(c,0,-radius[1],64,radial(c,0,-radius[1],64,'#ffd95ec0','#ffb43600'))
  const w=27*ease
  c.fillStyle=linear(c,0,-222,0,-340,'#ffd45a','#fff6c8','#ffc23d')
  c.beginPath()
  c.roundRect(-w,-341,w*2,118,[w*.6,w*.6,w*.35,w*.35])
  c.fill()
  c.strokeStyle='#4a250c'
  c.lineWidth=11
  c.stroke()
  c.strokeStyle=metal(c,300)
  c.lineWidth=7
  c.stroke()
  for(let i=0;i<3;i++) {
    const k=(t*1.1+i/3)%1
    c.globalAlpha=ease*Math.sin(k*Math.PI)
    path(c,[-14*ease,-238-78*k,0,-253-78*k,14*ease,-238-78*k],null,'#9c5410',6)
  }
  c.restore()
}
function plaque(c,s) {
  if(s.gate===null) return
  const p=s.exit?1:Math.min(1,(s.world-s.gate)/UNLOCK)
  const pays=s.exit?s.exit.pays-s.exit.paid:crownPays(s)
  c.save()
  c.globalAlpha=p
  c.beginPath()
  c.roundRect(-79,-387,158,44,14)
  c.fillStyle='#1b0f07'
  c.fill()
  c.strokeStyle='#ffe08c'
  c.lineWidth=3
  c.stroke()
  label(c,'+'+pays.toLocaleString('en-US'),0,-364,33,'#ffe48f',sans,'bold',144)
  c.restore()
}
function marble(c,s,t,reduced) {
  const p=1-s.hop/HOP
  const out=s.exit?Math.min(1,s.exit.age/(CASH*.5)):0
  const span=radius[1-s.ring]-radius[s.ring]
  const r=radius[s.ring]+span*(1-p)+(reduced?0:out*out*150)
  if(out>=1) return
  if(!reduced && !out) {
    // Leave the wake on the departure track as the marble jumps across.
    if(s.hop) {
      c.globalAlpha=1-p
      disc(c,...polar(s.pos-p*s.speed*HOP/RATE,radius[1-s.ring]),22+24*p,null,aqua,5)
    }
    for(let i=20;i>0;i--) {
      const lag=.052*i
      const trail=(1-p)*(1+p*Math.min(1,lag*RATE/(s.speed*HOP)))
      c.globalAlpha=(1-i/21)*.65
      disc(c,...polar(s.pos-lag,radius[s.ring]+span*trail),18-i*.8,'#1beaea')
    }
    c.globalAlpha=1
  }
  const [x,y]=polar(s.pos,r)
  place(c,x,y,()=>{
    c.globalAlpha=1-(reduced?out:out**4)
    disc(c,0,0,47,radial(c,0,0,47,'#00ffffad','#14ffff00'))
    if(s.press && (s.press.age<=BUFFER || s.charge)) {
      disc(c,0,0,33,null,gold(s)?amber:aqua,5)
      for(let i=0;i<4;i++) star(c,...polar(t+i*2.5,39),8,cream)
    }
    disc(c,0,0,23,'#052936','#052432',5)
    disc(c,0,0,21,radial(c,-7,-10,32,'#fff','#96ffff','#04cddc','#006981','#09344e'),'#ecffff',3)
    disc(c,-7,-9,6,'white')
    arc(c,16,3.4,5.3,'#4ffbff',2.5)
  },0,1+.2*Math.sin(p*Math.PI))
}

function pointer(c,time,bend,color,lit=false) {
  place(c,0,0,()=>{
    const [tx,ty]=polar(bend,282)
    const [mx,my]=polar(bend*.3,134)
    const shine=linear(c,0,-286,0,40,'#ffefaf',color,'#ffdc78',color)
    if(lit) { c.shadowColor=color; c.shadowBlur=18 }
    path(c,[-8,0,-8,48,0,74,8,48,8,0],shine,'#452615',3)
    disc(c,0,51,13,shine,'#3b2012',3)
    disc(c,0,51,7,'#0a2533')
    c.beginPath()
    c.moveTo(-9,0)
    c.quadraticCurveTo(mx-6,my,tx,ty)
    c.quadraticCurveTo(mx+6,my,9,0)
    c.closePath()
    c.strokeStyle='#461b0e'
    c.lineWidth=6
    c.stroke()
    c.fillStyle=shine
    c.fill()
    c.beginPath()
    c.moveTo(0,0)
    c.quadraticCurveTo(mx,my,tx,ty)
    c.lineWidth=lit?7:4
    c.strokeStyle=color
    c.stroke()
    place(c,tx,ty,()=>{
      path(c,[0,-12,13,32,0,23,-13,32],shine,'#401e11',3)
      path(c,[0,-5,5,24,0,20,-5,24],color)
    },bend*TAU/10)
  },time*TAU/10)
}
function hand(c,s,t,coach,reduced) {
  const q=s.charge, ready=gold(s), late=q>LATE
  const color=late?red:ready?'#ffcf20':q?aqua:'#c55c1d'
  const gap=delta(s.pos,s.time)
  const lit=catchEligible(s), armed=s.press && lit
  if(s.wave) {
    const w=s.wave, p=w.age/SWEEP
    c.globalAlpha=.42
    pointer(c,w.from,0,amber)
    c.globalAlpha=1
    arc(c,289,s.time,w.from,'#fff582',7)
    if(!reduced) {
      for(let i=1;i<=6;i++) {
        c.globalAlpha=.24*(1-i/7)
        pointer(c,s.time+(w.from-s.time)*i/7,0,amber)
      }
      c.globalAlpha=1
    }
    disc(c,0,0,p*338,null,'#ffb436',12)
    disc(c,0,0,p*338,null,'#fffcd0',5)
    disc(c,0,0,p*310,null,'#fff0ad',2)
  } else if(lit) {
    for(const r of radius) {
      arc(c,r,s.time-.49,s.time+.49,armed?'#59f5eacf':'#88fff975',32)
      arc(c,r,s.time-.49,s.time+.49,cream,3)
    }
    if(coach && !armed) ghostTap(c,...polar(s.time,112),(1+Math.sin(8*t))/2,true)
  }
  const bent=q?gap*Math.min(1,q/14):0
  pointer(c,s.time,bent,color,ready||late||lit)
  if(q) {
    const start=s.time+bent-.86, end=start+1.72
    const at=n=>start+1.72*n/BREAK
    arc(c,269,start,end,'#211318',20)
    arc(c,269,start,at(GOLD),aqua,11)
    arc(c,269,at(GOLD),at(LATE),'#ffce25',11)
    arc(c,269,at(LATE),end,'#ec4241',11)
    disc(c,...polar(at(q),269),11,cream,'#452516',4)
    if(ready) for(let i=0;i<6;i++) star(c,...polar(s.time+bent+.11*(i%2?1:-1),80+i*34),8,cream)
  }
  disc(c,0,0,28,metal(c,28),'#462516',3)
  disc(c,0,0,19,'#102933','#ffe396',2)
  disc(c,0,0,12,radial(c,-4,-4,16,'#ffb895','#b01029','#430817'),'#d19341',2)
  star(c,-4,-4,5,cream)
}
function fractures(c,amount) {
  c.save()
  c.globalAlpha=amount
  for(let i=0;i<9;i++) {
    const a=i*10/9
    path(c,[...polar(a,29),...polar(a+.14,100),...polar(a-.12,157),...polar(a+.18,210),...polar(a,289)],null,'#c1ebff',2.5)
    path(c,[...polar(a-.12,157),...polar(a-.38,172),...polar(a-.59,249)],null,cream,1.5)
  }
  c.restore()
}
function shield(c,x,y,full) {
  place(c,x,y,()=>{
    path(c,[-17,-12,0,-20,17,-12,14,8,0,21,-14,8],full?'#1c6772':'#14232d',full?aqua:'#a59174',3)
    if(full) path(c,[0,-16,13,-10,11,6,0,16],'#69d9de')
    else path(c,[0,-18,-5,-2,5,2,0,18],null,'#af9880',3)
  })
}
// The one multiplier, struck on a brass medallion. Its ten beads fill as it climbs.
function multiplier(c,s,reduced) {
  const gone=s.fallen>1 && s.combo===1 && s.crack
  if(s.combo<2 && !gone) return
  const fall=gone && !reduced?1-s.crack/120:0
  const pop=s.wave && !reduced?Math.max(0,1-s.wave.age/20):0
  c.save()
  c.globalAlpha=gone?Math.min(1,s.crack/50):1
  place(c,0,84+fall*fall*70,()=>{
    disc(c,0,0,38,gone?'#3a3230':metal(c,38),'#462516',3)
    disc(c,0,0,31,'#170d08',gone?'#8b7868':'#ffdc91',2)
    for(let i=0;i<10;i++) disc(c,...polar(i+.5,34.5),2.2,!gone && i<s.combo?'#fffbe0':'#5b3517')
    label(c,'×'+(gone?s.fallen:s.combo),0,2,s.combo>9||s.fallen>9?27:32,gone?red:'#ffe7ad',sans)
    if(gone) path(c,[-24,14,-6,-3,3,6,24,-15],null,red,4)
  },fall*.5,1+.45*pop)
  c.restore()
}
// Each engraved division holds one second. Spending or stealing time moves
// the same ten lights. Use dial time so the rim beats with the escapement.
function countdown(c,s,reduced) {
  const urgent=s.time>=8 && !s.exit && !s.wave
  const color=s.exit?amber:urgent?red:aqua
  const pulse=reduced?0:(1-(s.time*2)%1)**3
  if(urgent) {
    c.globalAlpha=.36+.38*pulse
    disc(c,0,0,350,null,'#ff2244',9+9*pulse)
    disc(c,0,0,342,null,'#ff7056',4)
    c.globalAlpha=1
  }
  for(let i=0;i<10;i++) {
    const start=i+.028,end=i+.972
    arc(c,289,start,end,'#271e16',8)
    if(s.time>=i+1) continue
    if(s.time<end) arc(c,289,Math.max(s.time,start),end,color,6)
    const [x,y]=polar(i+1,304)
    disc(c,x,y,9,'#061926','#d5a055',2)
    disc(c,x,y,6.5,color)
    disc(c,x-2,y-2,2.5,'#fff')
  }
}

function prompt(c,text,x,y,wide,col,lit) {
  if(!text) return
  const w=wide?195:268
  place(c,x,y,()=>{
    const plate=[-w+22,-43,w-22,-43,w,-21,w,21,w-22,43,-w+22,43,-w,21,-w,-21]
    path(c,plate,lit?col:linear(c,0,-43,0,43,'#154151','#08202c','#04141e'),metal(c,w),5)
    for(const sign of [-1,1]) {
      const a=sign*(w-24)
      star(c,a,0,10,lit?'#47331c':col)
    }
    label(c,text,0,1,wide?34:41,lit?'#071b25':col,sans,'bold',w*2-84)
  })
}

function hud(c,s,wide,demo,record) {
  const left=wide?-574:0,right=wide?574:0
  const top=wide?-112:-552,actionY=wide?-30:437
  const over=s.status!=='play'
  const mode=demo?'DEMO':s.day?'DAILY':'LOOP'
  label(c,mode+'  '+s.loop+' / 6',left,top,31,amber,sans)
  if(over) {
    label(c,s.score.toLocaleString('en-US'),left,top+78,78,cream,sans,'bold',wide?350:450)
    label(c,'POINTS',left,top+143,25,amber,sans)
    prompt(c,demo?'Tap for menu':'Tap to retry',right,actionY,wide,amber,true)
    if(!demo) label(c,'Best  '+record.score.toLocaleString('en-US'),right,actionY+95,34,cream,sans)
    return
  }
  // Fixed digit centres prevent the hundredths from shifting the seconds.
  const time=remaining(s).toFixed(2).padStart(5,'0')
  const color=s.exit?amber:s.wave?aqua:s.time>=8?red:cream
  for(const [i,x] of [-96,-38,0,38,96].entries()) label(c,time[i],left+x,top+78,88,color,sans)
  label(c,'SECONDS',left,top+145,24,amber,sans)
  const quotaY=wide?-145:544,quotaX=wide?right:-128
  ruby(c,quotaX-94,quotaY,.85)
  label(c,s.count+' / '+s.quota,quotaX,quotaY,39,goal(s)?aqua:cream,sans,'bold',127)
  shield(c,quotaX+92,quotaY,s.shield)
  label(c,s.score.toLocaleString('en-US')+' pts',wide?left:134,wide?top+224:quotaY,36,cream,sans,'bold',wide?330:230)
  if(!wide) path(c,[7,520,7,568],null,'#ddb77899',2)
  let text='',col=cream,lit=false
  if(s.exit) text=''
  else if(s.wave) { text='+'+s.wave.gain.toFixed(2)+' s'; col=aqua }
  else if(s.charge>LATE) { text=s.shield?'Crystal at risk':'Overwind!'; col=red }
  else if(gold(s)) { text='Release!'; col=amber; lit=true }
  else if(s.charge) { text='Hold until gold'; col=aqua }
  else if(s.press && catchEligible(s)) text='Armed'
  else if(s.press && s.press.age>=HOLD && !s.press.carried) text='Missed'
  else if(crownLesson(s) && crownOpen(s)) {
    text=s.ring?'Outer cashes out':'Inner stays'
    col=s.ring?amber:aqua
  } else if(s.ttl) text=s.message
  else if(!s.hopped) text='Tap to hop'
  else if(!s.taught && catchEligible(s)) { text='Hold to rewind'; col=aqua; lit=true }
  else if(s.loop===2 && !s.snaps) text='Rewind once'
  else if(s.loop===3 && s.shield && s.world<3) text='Crystal saves once'
  else if(s.loop===6 && !s.rescued) text=s.snaps?'Find the star ruby':'Rewind to rescue'
  else if(goal(s)) { text=crownOpen(s)?'Crown open':'Loop secured'; col=crownOpen(s)?amber:aqua }
  else if(s.loop===5) text='Chase the ×2'
  else if(s.loop===4) text='Dodge the teeth'
  else text='Collect rubies'
  prompt(c,text,right,actionY,wide,col,lit)
  if(s.day) label(c,s.day,right,wide?62:600,25,amber,sans)
}

export function draw(c,s,menu,wide,t,reduced,demo,record,effects) {
  if(reduced) t=0
  const g=menu?{time:1.44+.12*Math.sin(t*.7),ring:1,pos:6.34+.13*Math.sin(t*.8),hop:0,charge:0,speed:3}:s
  for(const [x,y,r,n,v] of [[-48,-23,47,18,.27],[22,-52,33,13,-.4],[37,31,53,20,.25],[-32,54,24,10,-.52]]) {
    const brass=linear(c,x-r,y-r,x+r,y+r,'#704321','#f2cc80','#955829','#f3cd7f','#533119')
    c.globalAlpha=.68
    gear(c,x,y,r,n,t*v,brass,'#061823')
    c.globalAlpha=1
    disc(c,x,y,r*.12,'#0c2029','#e3b66a',1.5)
    disc(c,x-1,y-1,r*.055,'#fce5a7')
  }
  if(!menu && s.status==='play') countdown(c,s,reduced)
  // Case recoil is applied to the whole watch (base plate and dial) in app.js paint().
  c.save()
  const coach=!menu && !s.taught && !s.wave && s.hopped
  if(!menu && s.status==='play') gateway(c,s,t)
  hand(c,g,t,coach,reduced)
  if(menu) {
    for(const [pos,ring] of [[.58,1],[3.65,0],[7.88,0],[8.9,1]]) ruby(c,...polar(pos,radius[ring]))
    tooth(c,...polar(4.67,246),t*.4)
    tooth(c,...polar(9.53,163),-t*.55)
  } else if(s.status==='play') {
    for(const o of s.spikes) if(visible(s,o)) {
      const [x,y]=polar(toothPos(s,o),radius[o.ring])
      tooth(c,x,y,t*o.v*2)
    }
    for(const o of s.gems) if(visible(s,o)) {
      ruby(c,...polar(o.pos,radius[o.ring]),1+.042*Math.sin(t*6+o.pos),o.rescue?'★':o.bonus?'×2':'')
    }
  }
  if(menu || s.status==='play') marble(c,g,t,reduced)
  c.restore()
  if(menu) {
    title(c,wide)
    if(record.loop) label(c,'Best  '+record.score.toLocaleString('en-US')+'   ·   Loop '+record.loop,wide?582:0,wide?241:611,26,cream,sans)
    return
  }
  if((!s.hopped || s.tapFade) && s.status==='play') {
    const pulse=(Math.sin(t*6)+1)/2
    c.globalAlpha=s.hopped?s.tapFade/26:1
    ghostTap(c,...polar(s.pos,230),pulse,false)
    c.globalAlpha=1
  }
  if(s.catchFade && s.wave) {
    c.globalAlpha=s.catchFade/32
    ghostTap(c,...polar(s.wave.from,112),1,true)
    c.globalAlpha=1
  }
  if(s.status==='play') for(const e of effects) {
    c.save()
    c.globalAlpha=1-e.age
    const [x,y]=polar(e.pos,radius[e.ring])
    if(!reduced) for(let i=0;i<18;i++) {
      const [dx,dy]=polar(i*3.82,(45+(i%7)*12)*Math.sqrt(e.age))
      place(c,x+dx,y+dy+60*e.age**2,()=>{
        path(c,[0,-10,4,3,-3,8],i%3?e.color:cream)
      },i+e.age*6)
    }
    if(e.points && e.type!=='exit') {
      const txt='+'+e.points.toLocaleString('en-US')
      c.shadowColor='#000'
      c.shadowBlur=5
      label(c,txt,x,y-31-40*e.age,32,'white',sans)
    }
    c.restore()
  }
  if(s.status==='play') multiplier(c,s,reduced)
  if(s.status==='play') plaque(c,s)
  // Floating callout text (multi-shatter, last-second save)
  if(s.status==='play' && !s.exit && s.calloutTtl>0 && s.callout) {
    const p=1-s.calloutTtl/180
    c.globalAlpha=Math.min(1,s.calloutTtl/30)
    c.shadowColor='#000'
    c.shadowBlur=8
    label(c,s.callout,0,-70-p*50,40,'#ffdc91',sans,'bold',620)
    c.shadowBlur=0
    c.globalAlpha=1
  }
  if(s.status==='play' && s.crack) fractures(c,s.crack/140)
  hud(c,s,wide,demo,record)
  if(s.status!=='play') {
    const win=s.status==='won'
    if(!win) {
      if(!reduced) for(let i=0;i<22;i++) {
        const d=Math.min(1,(s.fall??0)/.68)
        const a=i*3.82
        const [x,y]=polar(a,198+d*(112+i%6*18))
        c.globalAlpha=(1-d)*.76
        place(c,x,y+65*d*d,()=>{
          path(c,[-7,-30,13,5,0,18,-11,8],'#bef6ff97',cream,1.4)
        },a+5*d)
      }
      c.globalAlpha=1
    }
    // The card fills the whole dial, so nothing on the tracks can stick out.
    disc(c,0,0,288,'#051725f7','#ffd88a',4)
    if(!win) fractures(c,.2)
    star(c,0,-214,28,win?amber:red)
    label(c,win?'Rescued':s.reason,0,-148,58,win?amber:cream,'Georgia,serif','bold',440)
    path(c,[-200,-95,200,-95],null,'#ffd88a55',1.5)
    const stats=[['Rubies',s.count+' / '+s.quota,'Time stolen',s.timeStolen.toFixed(2)+' s'],
      ['Teeth broken',String(s.teethShattered),'Best multiplier','×'+s.bestCombo]]
    stats.forEach((row,i)=>{
      const y=(win?-54:-34)+i*94
      for(const k of [0,1]) {
        label(c,row[k*2],k*252-126,y,27,amber,sans,'bold',224)
        label(c,row[k*2+1],k*252-126,y+39,36,cream,sans,'bold',224)
      }
    })
    const medal=medalFor(s)
    if(medal) {
      disc(c,0,153,27,metal(c,27),medal.color,2.5)
      star(c,0,153,16,medal.color)
      label(c,medal.name,0,211,32,medal.color,'Georgia,serif','bold',360)
    }
  }
}
