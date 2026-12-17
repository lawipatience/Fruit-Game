// Draw the orchard in depth order, with a moving camera.
const scene = document.querySelector('#garden')
const ctx = scene.getContext('2d')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let xTarget=0, yTarget=0
addEventListener('pointermove', e=>{
 xTarget=e.clientX/innerWidth-.5
 yTarget=e.clientY/innerHeight-.5
})
function paint(){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2)
 scene.width=w*d
 scene.height=h*d
 ctx.setTransform(d,0,0,d,0,0)
 let seed=282
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function oval(x,y,r,s,color,angle=0){
   ctx.beginPath()
   ctx.ellipse(x,y,r,s,angle,0,Math.PI*2)
   ctx.fillStyle=color
   ctx.fill()
 }
 function ball(x,y,r,colors){
   const g=ctx.createRadialGradient(x-r*.37,y-r*.53,0,x,y,r)
   colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
   oval(x,y,r,r,g)
 }
 const grass=['#efff66','#9bdf36','#4aae37','#13834c']
 const green=['#c5f73b','#68c631','#189544','#06694b']
 const red=['#ffb37a','#ff4231','#d61233','#920c38']
 const sky=ctx.createLinearGradient(0,0,0,h*.69)
 sky.addColorStop(0,'#687aff')
 sky.addColorStop(.55,'#65defe')
 sky.addColorStop(1,'#fffec0')
 ctx.fillStyle=sky
 ctx.fillRect(0,0,w,h)
 const glow=ctx.createRadialGradient(w/2,h*.31,0,w/2,h*.31,h*.46)
 glow.addColorStop(0,'#fffedd')
 glow.addColorStop(1,'#ffffff00')
 ctx.fillStyle=glow
 ctx.fillRect(0,0,w,h)
 for(let i=0;i<12;i++){
   let x=rand()*w,y=(.16+rand()*.4)*h
   for(let j=0;j<7;j++)oval(x+j*h*.032,y,h*.055,h*(.018+rand()*.045),'#ffffff99')
 }
 for(let i=0;i<12;i++)ball(i*w/10,h*.83,h*(.25+rand()*.12),['#e6ff94','#96e478','#43b39b'])
 ctx.fillStyle='#a8df39'
 ctx.fillRect(0,h*.62,w,h)
 ctx.beginPath()
 ctx.moveTo(w*.48,h*.62)
 ctx.bezierCurveTo(w*.88,h*.71,w*.12,h*.77,w*.25,h*1.1)
 ctx.lineTo(w*.91,h*1.1)
 ctx.bezierCurveTo(w*.24,h*.81,w*.98,h*.72,w*.52,h*.62)
 ctx.fillStyle='#ffda91'
 ctx.fill()
 function tree(x,y,r){
   oval(x,y,r*.97,r*.17,'#34782860')
   const bark=ctx.createLinearGradient(x-r*.18,0,x+r*.18,0)
   ;['#884325','#dc8440','#713222'].forEach((c,i)=>bark.addColorStop(i/2,c))
   ctx.fillStyle=bark
   ctx.beginPath()
   ctx.moveTo(x-r*.33,y)
   ctx.quadraticCurveTo(x,y-r*.4,x-r*.23,y-r*1.5)
   ctx.lineTo(x+r*.22,y-r*1.5)
   ctx.quadraticCurveTo(x+r*.06,y-r*.2,x+r*.32,y)
   ctx.fill()
   oval(x,y,r*.32,r*.06,bark)
   y-=r*1.65
   for(const [a,b,size] of [[0,-.48,.74],[-.56,0,.61],[.54,-.04,.64],[0,.15,.71]]){
     ball(x+a*r,y+b*r,r*size,green)
   }
   for(const [a,b] of [[-.78,.04],[-.42,-.49],[.1,-.79],[.72,-.21],[.44,.36],[-.23,.49],[.05,-.12]]){
     let u=x+a*r,v=y+b*r
     oval(u,v+r*.05,r*.145,r*.13,'#16432780')
     oval(u+r*.05,v-r*.14,r*.1,r*.04,'#305f18',-.6)
     ball(u,v,r*.13,red)
     oval(u-r*.045,v-r*.06,r*.032,r*.018,'#fff9dc',-.65)
   }
 }
 for(let side of [0,1]){
   const sign=side?-1:1
   tree(side*w+sign*w*.26,h*.66,h*.072)
   tree(side*w+sign*w*.14,h*.76,Math.min(h*.205,w*.21))
   tree(side*w,h*.85,Math.min(h*.32,w*.39))
 }
 for(let i=0;i<220;i++){
   let x=rand()*w,y=(.72+rand()*.33)*h
   if(Math.abs(x/w-.5)<.31)continue
   oval(x,y,2,rand()*h*.024,'#65ae24',rand()-.5)
 }
 for(let side of [0,1]){
   for(let i=0;i<22;i++){
     const t=rand()*.41
     ball(w*(side?1-t:t),h*(.89+t*.45+rand()*.12),h*(.06+rand()*.065),i%2?green:grass)
   }
   for(let i=0;i<32;i++){
     let t=rand()*.38,x=w*(side?1-t:t),y=h*(.82+t*.38+rand()*.18),r=h*(.006+rand()*.014)
     for(let j=0;j<6;j++){
       let a=j*Math.PI/3
       oval(x+r*Math.cos(a),y+r*Math.sin(a),r*.84,r*.53,['#ff81bc','#fffcee','#ffcf34'][i%3],a)
     }
     ball(x,y,r*.63,['#fff88d','#ff9800'])
   }
 }
}
paint()
addEventListener('resize',paint)
let px=0,py=0
function drift(time){
 if(!motion.matches){
   px+=(xTarget-px)*.045
   py+=(yTarget-py)*.045
   scene.style.transform='scale(1.05) translate('+(-px*2+Math.sin(time*.00045)*.5)+'%,'+(-py*2)+'%)'
 }else scene.style.transform=''
 requestAnimationFrame(drift)
}
requestAnimationFrame(drift)

// A pair of wings rotate around the body as the butterfly crosses the path.
const butterfly=document.createElement('div')
butterfly.id='butterfly'
butterfly.setAttribute('aria-hidden','true')
document.body.append(butterfly)
