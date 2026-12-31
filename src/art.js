import {random,radius} from './engine.js'

export const TAU=Math.PI*2
export const polar=(pos,r)=>[Math.sin(pos*TAU/10)*r,-Math.cos(pos*TAU/10)*r]
export const place=(c,x,y,fn,rot=0,scale=1)=>{
  c.save()
  c.translate(x,y)
  c.rotate(rot)
  c.scale(scale,scale)
  fn()
  c.restore()
}
const stops=(g,colors)=>{
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
export const linear=(c,x,y,u,v,...colors)=>stops(c.createLinearGradient(x,y,u,v),colors)
export const radial=(c,x,y,r,...colors)=>stops(c.createRadialGradient(x,y,0,x,y,r),colors)
const brass=['#592c14','#bc722c','#fff1ae','#c88b39','#734019','#d79a44','#fff0a8','#98612c','#46230d']
export const metal=(c,r)=>linear(c,-r,-r,r,r,...brass)
function finish(c,fill,edge,w) {
  if(fill) { c.fillStyle=fill; c.fill() }
  if(edge) { c.strokeStyle=edge; c.lineWidth=w; c.stroke() }
}
export function disc(c,x,y,r,fill,edge,w=1) {
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  finish(c,fill,edge,w)
}
export function arc(c,r,a,b,color,w=1) {
  c.beginPath()
  c.arc(0,0,r,(a-2.5)*TAU/10,(b-2.5)*TAU/10)
  finish(c,null,color,w)
}
export function path(c,points,fill,edge,w=1) {
  c.beginPath()
  for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  if(fill) c.closePath()
  finish(c,fill,edge,w)
}
export function label(c,txt,x,y,size,color,face='Georgia,serif',weight='bold',max=900) {
  c.textAlign='center'
  c.textBaseline='middle'
  c.font=weight+' '+size+'px '+face
  c.fillStyle=color
  c.fillText(txt,x,y,max)
}
export function star(c,x,y,r,color) {
  place(c,x,y,()=>path(c,[0,-r,.18*r,-.2*r,.78*r,0,.18*r,.2*r,0,r,-.18*r,.2*r,-.78*r,0,-.18*r,-.2*r],color))
}
function radialRepeat(c,n,fn) {
  c.save()
  for(let i=0;i<n;i++) { fn(i); c.rotate(TAU/n) }
  c.restore()
}
export function gear(c,x,y,r,n,angle,light,dark) {
  place(c,x,y,()=>{
    const tooth=r*1.6/n
    radialRepeat(c,n,()=>{
      path(c,[-tooth,-r*.88,-tooth*.72,-r,tooth*.72,-r,tooth,-r*.88],light)
    })
    disc(c,0,0,r*.84,null,light,r*.13)
    disc(c,0,0,r*.83,null,dark,r*.025)
    radialRepeat(c,6,()=>path(c,[-r*.06,-r*.82,r*.06,-r*.82,r*.09,0,-r*.09,0],light))
    disc(c,0,0,r*.27,light,dark,r*.025)
    disc(c,0,0,r*.13,dark)
    disc(c,0,0,r*.075,light)
  },angle)
}
function backdrop(c,w,h,wide) {
  const roll=random('sidereal')
  c.fillStyle=radial(c,0,-40,Math.max(w,h)*.6,'#154655','#0b2b38','#051924','#030e18')
  c.fillRect(-w/2,-h/2,w,h)
  // Engine turning, scored borders and recessed works continue past the bezel.
  for(let j=0;j<72;j++) disc(c,0,0,352+j*6,null,j%6?'#f9d78909':'#f9d78918',1)
  const ink='#c49e5b66'
  for(const side of [-1,1]) for(const sign of [-1,1]) {
    c.save()
    c.scale(side,sign)
    const x=w/2, y=h/2
    gear(c,x-24,y*.86,wide?176:124,28,.3,'#99744125','#03111a')
    gear(c,x-166,y*.96,64,12,.21,'#bda97925','#03111a')
    gear(c,wide?445:324,wide?y-2:355,wide?124:62,20,.15,'#ffc6761c','#040e18')
    for(let i=0;i<3;i++) {
      const a=x-14-i*7,b=y-14-i*7,cut=70-i*9
      path(c,[a,0,a,b-cut,a-cut,b,0,b],null,ink,i?1:2)
    }
    path(c,[x-107,y-16,x-107,y-34,x-34,y-107,x-16,y-107],null,ink,2)
    star(c,x-64,y-64,11,'#fae09788')
    for(let i=0;i<14;i++) {
      const a=wide?i*.055:i*.047
      const q=wide?1.17-a:.39+a
      const start=wide?360:355
      const end=wide?Math.min(610,392+i*16):Math.min(460,385+i*6)
      path(c,[start*Math.sin(q),start*Math.cos(q),end*Math.sin(q),end*Math.cos(q)],null,'#ffdc871c',2)
    }
    c.restore()
  }
  for(let i=0;i<w*h/3700;i++) {
    const x=(roll()-.5)*w,y=(roll()-.5)*h
    if(i%13===0) star(c,x,y,roll()*7+2,'#ffe4a59c')
    else disc(c,x,y,.35+roll()*1.2,'#fff0bd69')
  }
  // Knurled crown and the fluted attachment beneath the case.
  for(const k of [-1,1]) place(c,0,k*346,()=>{
    const l=linear(c,-48,0,48,0,...brass)
    c.fillStyle=l
    c.fillRect(-30,-15,60,34)
    if(k===-1) {
      c.beginPath()
      c.roundRect(-48,-42,96,34,9)
      finish(c,l,'#482911',2)
      for(let i=-40;i<=40;i+=5) path(c,[i,-40,i,-11],null,'#512e16aa',2)
      path(c,[-42,-39,42,-39],null,'#ffeab1',2)
    }
  })
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=36+11*i
      path(c,[s*x,-339,s*x,-353,s*(x+16),-369,s*(x+43-i*7),-369],null,'#b4894f',1.6)
    }
    const extent=h/2
    for(const k of [-1,1]) {
      if(!wide && extent<690) continue
      const inset=wide?0:585
      const y=k*(extent-32)
      for(let i=0;i<4;i++) {
        const a=17+i*9
        path(c,[s*a,y,s*a,k*(extent-56-i*5),s*(a+30),k*(extent-86-i*5)],null,ink,2)
      }
      if(extent-inset>124) star(c,0,k*(extent-72),18,'#efc882')
    }
  }
}

function bezel(c) {
  const gold=metal(c,330)
  c.shadowColor='#000c'
  c.shadowBlur=28
  c.shadowOffsetY=10
  disc(c,0,0,347,'#301c0d')
  c.shadowBlur=c.shadowOffsetY=0
  disc(c,0,0,344,gold,'#ffdd92',2)
  disc(c,0,0,341,null,'#fff4bc88',2)
  disc(c,0,0,337,null,'#553417',2)
  radialRepeat(c,180,()=>path(c,[0,-337,1,-325],null,'#3c210cac',2.5))
  radialRepeat(c,180,()=>path(c,[2,-336,3,-326],null,'#fff1be88',1.5))
  disc(c,0,0,325,gold,'#562e15',2.3)
  disc(c,0,0,319,'#0c2027','#ffde93',2)
  disc(c,0,0,313,null,'#70461e',2)
  radialRepeat(c,100,i=>{
    if(i%10===0) {
      path(c,[0,-315,6,-302,0,-294,-6,-302],'#ffdc91','#60370f',1)
    } else {
      path(c,[0,-310,0,i%5===0?-296:-302],null,i%5?'#bc9153':'#f7dda0',i%5?1.8:3.5)
    }
  })
  disc(c,0,0,291,gold)
  disc(c,0,0,285,radial(c,-42,-76,360,'#fffef3','#fff3cf','#e3c093','#926234'),'#573d1a',2)
  disc(c,0,0,279,null,'#ffeec5',2)
  // The ivory chapter ring sits above two sunken enamel tracks.
  for(const r of [190,219]) {
    disc(c,0,0,r,null,'#99622d88',1.5)
    disc(c,0,0,r+2,null,'#fff7dbad',1.5)
  }
  for(const r of radius) {
    disc(c,0,0,r,null,'#644321',47)
    disc(c,0,0,r,null,gold,44)
    disc(c,0,0,r,null,'#081a25',36)
    disc(c,0,0,r,null,linear(c,0,-r,0,r,'#437477','#173b49','#091622','#29545e'),31)
    disc(c,0,0,r,null,linear(c,0,-r,0,r,'#041522','#0b3643','#061b25'),25)
    disc(c,0,0,r-17,null,'#fff0aa88',1.5)
    radialRepeat(c,r===163?70:100,()=>disc(c,0,-r,1.9,'#c4d6bc78'))
  }
  for(let i=1;i<=10;i++) {
    const [x,y]=polar(i,205)
    label(c,String(i),x,y+2,39,'#fff3d4')
    label(c,String(i),x,y,39,i===10?'#a4232e':'#24212a')
    star(c,...polar(i+.5,205),6,'#986832')
  }
  disc(c,0,0,133,'#122633','#7c5526',3)
  disc(c,0,0,126,radial(c,0,0,125,'#1c4149','#0d2935','#071924'),'#c19752',2)
  radialRepeat(c,80,i=>{
    path(c,[0,-124,0,i%4?-118:-111],null,'#e5b37979',i%4?1.3:2.4)
  })
  for(let i=0;i<24;i++) star(c,...polar(i*10/24,100),i%6===0?8:3,'#e7bf726c')
  radialRepeat(c,10,()=>{
    disc(c,0,-328,6,'#583213','#edc47b',1)
    disc(c,0,-328,4.8,linear(c,-3,-333,3,-323,'#ffffce','#e5ac54','#733b18'))
    path(c,[-3,-330,3,-326],null,'#3b2714',2)
  })
}
export function background(canvas,unit,wide) {
  const base=document.createElement('canvas')
  base.width=canvas.width
  base.height=canvas.height
  const c=base.getContext('2d')
  c.setTransform(unit,0,0,unit,base.width/2,base.height/2)
  backdrop(c,base.width/unit,base.height/unit,wide)
  bezel(c)
  return base
}
export function title(c,wide) {
  place(c,wide?-581:0,wide?0:-498,()=>{
    // Hand-set capitals with a dark extrusion and polished top edge.
    function word(text,y,size,width,colors) {
      const g=linear(c,0,y-size*.4,0,y+size*.37,...colors)
      c.font='bold '+size+'px Georgia,serif'
      const letters=[...text],tracking=6
      const total=letters.reduce((n,ch)=>n+c.measureText(ch).width+tracking,0)-tracking
      let x=-total/2
      c.save()
      c.scale(width/total,1)
      c.textAlign='left'
      c.textBaseline='middle'
      for(const ch of letters) {
        c.strokeStyle='#04111a'
        c.lineWidth=7
        c.strokeText(ch,x,y+4)
        c.fillStyle='#7c421b'
        c.fillText(ch,x,y+4)
        c.fillStyle=g
        c.fillText(ch,x,y)
        x+=c.measureText(ch).width+tracking
      }
      c.restore()
    }
    word('SECOND',-43,101,526,['#fffef1','#fff7d7','#fbd695'])
    word('HAND',49,114,392,['#fff3c5','#ffde89','#f6af51'])
    for(const s of [-1,1]) {
      for(let j=-1;j<=1;j++) path(c,[s*215,46+j*11,s*(290-Math.abs(j)*20),46+j*11],null,'#f1c16f',j?1.75:3)
      star(c,s*253,46,13,'#ffde96')
    }
  },0,wide?.66:1)
}
