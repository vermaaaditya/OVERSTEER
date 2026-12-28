import {circuit,lap} from './course.mjs'
import {point} from './stage.js'
import {cue} from './pacenotes.mjs'

const $=id=>document.getElementById(id)
const symbols={
 easy:['#71f5c7','M23 53 V40 Q23 31 28 24 L40 9 M23 12 L40 9 L43 26'],
 medium:['#ffd766','M16 54 V41 Q16 26 28 21 L47 14 M30 7 L47 14 L40 31'],
 sharp:['#ff774c','M13 54 V29 Q13 20 22 20 H51 M38 7 L51 20 L38 33'],
 finish:['#fff','M13 54 V10 H49 V36 H13 M25 10 V36 M37 10 V36 M13 23 H49']
}
function icon(node,turn){
 const [color,path]=symbols[turn.kind]
 node.style.color=color
 const p=node.querySelector('path')
 p.setAttribute('d',path)
 p.setAttribute('transform',turn.side==='LEFT'?'translate(60 0) scale(-1 1)':'')
 node.setAttribute('aria-label',turn.label)
}

const button=$('stageMap'),canvas=$('route'),ctx=canvas.getContext('2d')
const road=Array.from({length:2401},(_,s)=>point(s))
const bounds=['x','z'].map(axis=>{
 const values=road.map(p=>p[axis])
 const a=Math.min(...values),b=Math.max(...values)
 return {mid:(a+b)/2,size:b-a}
})
const water=point(893);water.x-=122;water.z+=24
const dark='#061323',white='#f4f9ff',orange='#ff6329'
let expanded=false,current,previous=-1
export function mapSize(full){
 expanded=full
 button.classList.toggle('expanded',full)
 button.setAttribute('aria-expanded',full)
 button.setAttribute('aria-label',full?'Close stage map':'Expand stage map')
 canvas.width=full?1440:440
 canvas.height=full?400:440
 previous=-1
}
button.onclick=()=>{mapSize(!expanded);button.blur()}
mapSize(false)

function disk(x,y,r,fill,edge,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
 ctx.fillStyle=fill;ctx.fill()
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
function label(text,x,y,size=11,color=white){
 ctx.font='bold '+size+'px monospace';ctx.textAlign='center'
 ctx.fillStyle=color;ctx.fillText(text,x,y)
}
function drawMap(d,bots){
 const w=expanded?720:220,h=expanded?200:220,s=Math.min(2400,d.s)
 const me=point(s,d.x)
 const yaw=expanded?(circuit?0:-Math.PI/2):d.yaw
 const scale=expanded&&circuit?Math.min(530/bounds[0].size,138/bounds[1].size):expanded?(w-86)/(road[0].z-road[2400].z):1.08-Math.min(d.v,40)*.009
 const sn=Math.sin(yaw)*scale,cs=Math.cos(yaw)*scale
 const cx=expanded?(circuit?360:43):110,cy=expanded?105:132
 const origin=expanded?(circuit?{x:bounds[0].mid,z:bounds[1].mid}:road[0]):me
 const x=p=>cx+(p.x-origin.x)*cs+(p.z-origin.z)*sn
 const y=p=>cy-(p.x-origin.x)*sn+(p.z-origin.z)*cs
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h)
 ctx.lineCap='round';ctx.lineJoin='round'
 ctx.save()
 if(expanded){
  ctx.fillStyle='#071629f5';ctx.fillRect(0,0,w,h)
 }else{
  disk(110,110,107,'#0a1d30d9','#e7f6ffcc',2)
  ctx.clip()
 }
 ctx.save()
 if(!circuit){
 ctx.translate(x(water),y(water));ctx.rotate(-yaw)
 ctx.beginPath();ctx.ellipse(0,0,149*scale,101*scale,0,0,Math.PI*2)
 ctx.fillStyle='#30678b';ctx.fill()}ctx.restore()
 const from=expanded?0:Math.max(0,Math.floor(s)-240)
 const to=expanded?2400:Math.min(2400,Math.ceil(s)+260)
 function line(a,b,color,width,offset=0){
  if(b<=a)return
  ctx.beginPath()
  for(let j=a;j<b;j+=3){
   const p=road[j]
   ctx.lineTo(x(p)+offset,y(p))
  }
  ctx.lineTo(x(road[b])+offset,y(road[b]))
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 if(!expanded){
  for(const side of [-1,1])for(let n=1;n<=5;n++)line(from,to,'#b5d3f019',1,n*side*21)
  const north=110-Math.cos(yaw)*91
  label('N',110-91*Math.sin(yaw),north+4,14)
 }
 const metre=Math.floor(s),lapStart=circuit&&s>=lap?lap:0
 line(from,to,dark,expanded?11:17)
 line(from,to,'#e8f5ff',expanded?7:12)
 line(Math.max(from,lapStart),metre,'#7e97ad',expanded?4:7)
 line(metre,circuit?Math.min(to,lapStart+lap):to,orange,expanded?4:7)
 if(expanded){
  if(circuit)label('EMBER RING  /  LAP '+(lapStart?2:1)+' OF 2',120,26,14)
  else label((d.dry?'PINECREST':'FROSTPEAK')+' / 2.40 KM',114,26,14)
  label('M  ·  CLOSE',650,26,13)
  if(!circuit){label('START',43,140)
  label('FINISH',677,y(road[2400])+30)
  label(d.dry?'LAKE':'ICE',x(road[890]),y(road[890])-24,11,'#84ddff')}
  label(Math.max(0,2400-metre)+' M REMAINING',360,184,13)
 }
 for(const m of circuit?[]:[600,1200,1800]){
  if(m<from||m>to)continue
  const p=road[m]
  disk(x(p),y(p),5,white,dark,2)
  if(expanded)label('CP'+m/600,x(p),y(p)+24)
 }
 if(to===2400||circuit&&(from===0||from<=lap&&to>=lap)){
  const fx=x(road[2400]),fy=y(road[2400])
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   ctx.fillStyle=(i+j)%2?dark:white;ctx.fillRect(fx-10+i*5,fy-7+j*5,5,5)
  }
 }
 for(const b of bots){
  if(b.s<from||b.s>to+1)continue
  const pos=point(Math.min(2400,b.s),b.x)
  let px=x(pos),py=y(pos)
  // Separate overlapping pins on the grid while keeping distance to scale.
  if(Math.hypot(px-x(me),py-y(me))<17){
   if(expanded)py=y(me)+b.laneSide*17
   else px=x(me)+b.laneSide*17
  }
  disk(px,py,expanded?5:7,b.laneSide<0?'#ffbf14':'#10c7ee',dark,2)
 }
 ctx.translate(x(me),y(me));ctx.rotate(d.yaw-yaw)
 ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,11);ctx.lineTo(0,6);ctx.lineTo(-11,11);ctx.closePath()
 ctx.fillStyle=white;ctx.fill();ctx.strokeStyle=dark;ctx.lineWidth=2.4;ctx.stroke()
 ctx.restore()
}
export function navigate(d,bots,split,now){
 const {turn,next,distance}=cue(d.s)
 if(turn!==current){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) $('turnIcon').animate([{transform:'scale(.75)',opacity:.5},{transform:'scale(1)',opacity:1}],{duration:190,easing:'ease-out'})
  current=turn
  icon($('turnIcon'),turn)
  $('note').textContent=turn.label
  $('guidance').style.setProperty('--accent',symbols[turn.kind][0])
  $('then').hidden=!next
  if(next)icon($('nextIcon'),next)
 }
 const text=distance?distance+' M':'NOW'
 $('metres').textContent=text
 $('guidance').classList.toggle('active',distance===0)
 $('ice').hidden=circuit||d.dry||d.s<788||d.s>=990
 $('split').textContent=split
 if(now-previous>=33||previous<0){drawMap(d,bots);previous=now}
}
