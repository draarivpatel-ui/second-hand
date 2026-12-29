import {radius,delta,visible,toothPos,gold,goal,aligned,remaining,LATE,GOLD,BREAK,SWEEP,BUFFER,medalFor} from './engine.js'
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
function marble(c,s,t,reduced) {
  const p=1-s.hop/14
  const r=radius[s.ring]+(radius[1-s.ring]-radius[s.ring])*(1-p)
  if(!reduced) {
    for(let i=20;i>0;i--) {
      c.globalAlpha=(1-i/21)*.65
      disc(c,...polar(s.pos-i*.052,r),18-i*.8,'#1beaea')
    }
    c.globalAlpha=1
  }
  const [x,y]=polar(s.pos,r)
  place(c,x,y,()=>{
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
  const near=gap>-.49-(s.speed-1)*.25 && gap<.49
  const armed=s.press && s.press.age<=BUFFER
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
  } else if(!q && (near || armed)) {
    for(const r of radius) {
      arc(c,r,s.time-.49,s.time+.49,armed?'#59f5eacf':'#88fff975',32)
      arc(c,r,s.time-.49,s.time+.49,cream,3)
    }
    if(coach && !armed) ghostTap(c,...polar(s.time,112),(1+Math.sin(8*t))/2,true)
  }
  const bent=q?gap*Math.min(1,q/14):0
  pointer(c,s.time,bent,color,ready||late||aligned(s)||armed)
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
function streakBadge(c,streak,x,y,t) {
  if (streak<2) return
  place(c,x,y,()=>{
    const pulse=1+.06*Math.sin(t*8)
    c.scale(pulse,pulse)
    for(const s of [-1,1]) {
      path(c,[s*34,-10,s*50,0,s*34,10,s*38,0],'#ffdc91','#7a4a1a',1.5)
    }
    disc(c,0,0,32,metal(c,32),'#462516',3)
    disc(c,0,0,25,'#1a0f08','#ffdc91',2)
    label(c,'×'+streak,0,1,27,'#ffdc91',sans)
  })
}
function hud(c,s,wide,demo) {
  const left=wide?-574:0,right=wide?574:0
  const top=wide?-112:-552,bottom=wide?0:475
  const over=s.status!=='play'
  const mode=demo?'DEMO':s.day?'DAILY':'LOOP'
  label(c,mode+'  '+s.loop+' / 6',left,top,31,amber,sans)
  label(c,remaining(s).toFixed(2),left,top+81,90,s.time>8?red:cream,'Georgia,serif','bold',330)
  label(c,'SECONDS',left,top+145,22,amber,sans)
  const quotaY=wide?bottom-139:bottom-58
  const scoreY=wide?bottom-71:bottom+9
  ruby(c,right-87,quotaY,.8)
  label(c,s.count+' / '+s.quota,right+8,quotaY,38,goal(s)?aqua:cream,sans)
  shield(c,right+98,quotaY,s.shield)
  label(c,s.score.toLocaleString('en-US')+'   ×'+s.combo,wide?left:right,wide?top+211:scoreY,34,cream,sans)
  if(over) return
  let text='',col=cream
  if(s.wave) text=s.message
  else if(s.charge>LATE) { text=s.shield?'Crystal at risk':'Overwind!'; col=red }
  else if(gold(s)) { text='Release!'; col=amber }
  else if(s.charge) {text='Bend…'; col=aqua}
  else if(s.press) text=s.press.age<=BUFFER?'Armed':'Missed'
  else if(s.ttl) text=s.message
  else if(!s.hopped) text='Tap to hop'
  else if(!s.taught && delta(s.pos,s.time)>-1.55 && delta(s.pos,s.time)<.52) text='Hold to catch'
  else if(s.loop===2 && !s.snaps) text='Rewind once'
  else if(s.loop===3 && s.shield && s.world<3) text='Crystal saves once'
  else if(s.loop===6 && !s.rescued) text=s.snaps?'Find the star ruby':'Rewind to rescue'
  else if(goal(s)) { text='Loop secured'; col=aqua }
  else if(s.loop===5) text='Chase the ×2'
  else if(s.loop===4) text='Dodge the teeth'
  else text='Collect rubies'
  label(c,text,right,wide?bottom-32:bottom+87,wide?34:39,col,sans,'bold',wide?394:555)
  if(s.day) label(c,s.day,right,wide?bottom+40:bottom+138,25,amber,sans)
}

export function draw(c,s,menu,wide,t,reduced,demo,record,effects) {
  if(reduced) t=0
  const g=menu?{time:1.44+.12*Math.sin(t*.7),ring:1,pos:6.34+.13*Math.sin(t*.8),hop:0,charge:0,speed:3}:s
  for(const [x,y,r,n,v] of [[-48,-23,47,18,.27],[22,-52,33,13,-.4],[37,31,53,20,.25],[-32,54,24,10,-.52]]) {
    gear(c,x,y,r,n,t*v,'#be9c5450','#092131')
  }
  if(!menu) {
    arc(c,289,g.time,10,g.time>8?red:aqua,5)
    const tick=Math.floor(g.time)
    disc(c,...polar(tick,304),8,g.time>8?red:cream)
  }
  // Heartbeat rim glow in the final 2 seconds of each loop
  if(!menu && s.status==='play' && s.time>=8) {
    const pulse=(Math.sin(t*12)+1)/2
    const intensity=Math.min(1,(s.time-8)/2)
    c.globalAlpha=.22+.38*pulse*intensity
    disc(c,0,0,350,null,'#ff2244',10+6*pulse)
    disc(c,0,0,342,null,'#ff446644',5)
    c.globalAlpha=1
  }
  // Recoil: subtle decaying watch-case impulse on multi-shatter (disabled under reduced motion)
  c.save()
  if(!menu && !reduced && s.recoil>0) c.translate(s.recoil*.6,s.recoil*.8)
  const coach=!menu && !s.taught && !s.wave && s.hopped
  hand(c,g,t,coach,reduced)
  if(menu) {
    for(const [pos,ring] of [[.58,1],[3.65,0],[7.88,0],[8.9,1]]) ruby(c,...polar(pos,radius[ring]))
    tooth(c,...polar(4.67,246),t*.4)
    tooth(c,...polar(9.53,163),-t*.55)
  } else {
    for(const o of s.spikes) if(visible(s,o)) {
      const [x,y]=polar(toothPos(s,o),radius[o.ring])
      tooth(c,x,y,t*o.v*2)
    }
    for(const o of s.gems) if(visible(s,o)) {
      ruby(c,...polar(o.pos,radius[o.ring]),1+.042*Math.sin(t*6+o.pos),o.rescue?'★':o.bonus?'×2':'')
    }
  }
  marble(c,g,t,reduced)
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
  for(const e of effects) {
    c.save()
    c.globalAlpha=1-e.age
    const [x,y]=polar(e.pos,radius[e.ring])
    if(!reduced) for(let i=0;i<18;i++) {
      const [dx,dy]=polar(i*3.82,(45+(i%7)*12)*Math.sqrt(e.age))
      place(c,x+dx,y+dy+60*e.age**2,()=>{
        path(c,[0,-10,4,3,-3,8],i%3?e.color:cream)
      },i+e.age*6)
    }
    if(e.points) {
      const txt='+'+e.points
      c.shadowColor='#000'
      c.shadowBlur=5
      label(c,txt,x,y-31-40*e.age,32,'white',sans)
    }
    c.restore()
  }
  // Streak badge on the dial
  if(s.status==='play' && s.streak>1) streakBadge(c,s.streak,0,118,t)
  // Floating callout text (multi-shatter, last-second save)
  if(s.calloutTtl>0 && s.callout) {
    const p=1-s.calloutTtl/180
    c.globalAlpha=Math.min(1,s.calloutTtl/30)
    c.shadowColor='#000'
    c.shadowBlur=8
    label(c,s.callout,0,-70-p*50,40,'#ffdc91',sans,'bold',620)
    c.shadowBlur=0
    c.globalAlpha=1
  }
  if(s.crack) fractures(c,s.crack/140)
  hud(c,s,wide,demo)
  if(s.status!=='play') {
    const win=s.status==='won'
    if(!win) {
      fractures(c,.95)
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
    disc(c,0,0,253,'#051725f5','#ffd88a',4)
    star(c,0,-182,30,win?amber:red)
    label(c,win?'Rescued':s.reason,0,-118,52,win?amber:cream,'Georgia,serif','bold',421)
    label(c,'Loop '+s.loop+'    ·    '+s.score.toLocaleString('en-US')+' pts',0,-62,28,cream,sans)
    path(c,[-180,-38,180,-38],null,'#ffd88a55',1.5)
    const stats=[['Loops',s.loop+' / 6','Time Stolen',s.timeStolen.toFixed(2)+' s'],
      ['Teeth Shattered',String(s.teethShattered),'Best Streak','×'+s.bestStreak]]
    stats.forEach((row,i)=>{
      const y=-20+i*46
      label(c,row[0],-95,y,16,amber,sans,'bold',170)
      label(c,row[1],-95,y+20,21,cream,sans,'bold',170)
      label(c,row[2],95,y,16,amber,sans,'bold',170)
      label(c,row[3],95,y+20,21,cream,sans,'bold',170)
    })
    if(win) {
      const medal=medalFor(s)
      if(medal) {
        disc(c,0,92,24,metal(c,24),medal.color,2.5)
        star(c,0,92,13,medal.color)
        label(c,medal.name,0,132,28,medal.color,'Georgia,serif','bold',400)
      }
    }
    label(c,demo?'Demo complete':'Tap to retry',0,win?184:168,32,amber,sans)
  }
}
