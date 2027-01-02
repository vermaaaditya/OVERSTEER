import {mud,coast,tunnel,bridge,depth} from './maps.mjs'
import {circuit,lap,lapCount,endless,totalLength,title} from './course.mjs'
import {heading} from './physics.mjs'
import {point} from './stage.js'
import {cue} from './pacenotes.mjs'

const $=id=>document.getElementById(id)
const symbols={
 straight:['#71f5c7','M30 53 V8 M14 24 L30 8 L46 24'],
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
// Only the physical route belongs in the map. Repeated laps reuse its
// coordinates. Free drive uses a small local centreline, never the world mesh.
const length=circuit?lap:totalLength
const road=endless?[]:Array.from({length:length+1},(_,s)=>point(s))
const water=!endless&&!circuit?point(893):null
if(water){water.x-=122;water.z+=24}
let base=-1
function refreshRoad(s){
 const start=Math.max(0,Math.floor(s/240)*240-480)
 if(start===base)return
 base=start
 road.length=0
 let x=0,z=0
 road.push({x,z})
 for(let i=0;i<1200;i++){
  const a=heading(base+i+.5)
  x+=Math.sin(a);z-=Math.cos(a)
  road.push({x,z})
 }
}
function route(m){
 if(endless)return road[m-base]
 if(circuit)return road[(m%lap+lap)%lap]
 return road[m]
}
function driver(s,offset){
 if(!endless)return point(s,offset)
 const i=Math.floor(s),t=s-i,p=route(i),q=route(i+1),a=heading(s)
 return {x:p.x+(q.x-p.x)*t+offset*Math.cos(a),z:p.z+(q.z-p.z)*t+offset*Math.sin(a)}
}
function fitOverview(){
 const a=road[0],b=road[length]
 const yaw=circuit?0:Math.atan2(b.z-a.z,b.x-a.x)
 const sn=Math.sin(yaw),cs=Math.cos(yaw)
 const xs=road.map(p=>p.x*cs+p.z*sn)
 const ys=road.map(p=>p.z*cs-p.x*sn)
 const left=Math.min(...xs),right=Math.max(...xs)
 const top=Math.min(...ys),bottom=Math.max(...ys)
 const mx=(right+left)*.5,my=(top+bottom)*.5
 return {yaw,scale:Math.min(634/(right-left),106/(bottom-top)),origin:{x:mx*cs-my*sn,z:mx*sn+my*cs}}
}
const overview=endless?null:fitOverview()
const dark='#061323',white='#f4f9ff',orange='#ff6329'
let wide=false,current,previous=-1
export function mapSize(full){
 wide=full
 button.classList.toggle('expanded',full&&!endless)
 if(endless){
  button.querySelector('small').textContent=full?'M −':'M ＋'
  button.title='Change map zoom · M'
  button.setAttribute('aria-label',full?'Zoom in':'Zoom out')
  button.setAttribute('aria-pressed',full)
  canvas.width=canvas.height=440;previous=-1
  return
 }
 button.setAttribute('aria-expanded',full)
 button.setAttribute('aria-label',full?'Close stage map':'Expand stage map')
 canvas.width=full?1440:440
 canvas.height=full?400:440
 previous=-1
}
button.onclick=()=>{mapSize(!wide);button.blur()}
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
 const expanded=wide&&!endless
 const w=expanded?720:220,h=expanded?200:220,s=Math.min(totalLength,d.s)
 if(endless)refreshRoad(s)
 const me=driver(s,d.x)
 const yaw=expanded?overview.yaw:d.yaw
 const scale=expanded?overview.scale:wide?.42:1.08-Math.min(d.v,40)*.009
 const sn=Math.sin(yaw)*scale,cs=Math.cos(yaw)*scale
 const cx=expanded?360:110,cy=expanded?98:132
 const origin=expanded?overview.origin:me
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
 if(water){
 ctx.translate(x(water),y(water));ctx.rotate(-yaw)
 ctx.beginPath();ctx.ellipse(0,0,149*scale,101*scale,0,0,Math.PI*2)
 ctx.fillStyle='#30678b';ctx.fill()}ctx.restore()
 const lapIndex=circuit?Math.min(lapCount-1,Math.floor(s/lap)):0
 const metre=Math.floor(s-lapIndex*lap)
 const reach=wide?450:245
 const from=expanded?0:circuit?metre-reach:Math.max(0,metre-reach)
 const to=expanded?length:circuit?metre+reach:Math.min(length,metre+reach)
 function line(a,b,color,width,offset=0){
  if(b<=a)return
  ctx.beginPath()
  for(let j=a;j<b;j+=3){
   const p=route(j)
   ctx.lineTo(x(p)+offset,y(p))
  }
  const last=route(b)
  ctx.lineTo(x(last)+offset,y(last))
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 if(!expanded){
  for(const side of [-1,1])for(let n=1;n<=5;n++)line(from,to,'#b5d3f019',1,n*side*21)
  const north=110-Math.cos(yaw)*91
  label('N',110-91*Math.sin(yaw),north+4,14)
 }
 line(from,to,dark,expanded?11:17)
 line(from,to,'#e8f5ff',expanded?7:12)
 line(from,metre,'#7e97ad',expanded?4:7)
 line(metre,circuit&&lapIndex===lapCount-1?Math.min(to,lap):to,orange,expanded?4:7)
 if(expanded){
  if(circuit)label(title+' / LAP '+(lapIndex+1)+' OF '+lapCount,136,24,14)
  else label(title+' / '+(length/1000).toFixed(2)+' KM',114,24,14)
  label('M  ·  CLOSE',650,24,13)
  if(!circuit){
   label('START',x(road[0]),y(road[0])+25)
   label('FINISH',x(road[length]),y(road[length])+25)
   const features=mud?[[580,'BRIDGE'],[1200,'FORD']]:coast?[[750,'TUNNEL'],[1800,'TUNNEL']]:[[890,d.dry?'LAKE':'ICE']]
   for(const [m,word] of features)label(word,x(road[m]),y(road[m])-19,11,'#84ddff')
  }
  label(Math.ceil(totalLength-s)+' M REMAINING',360,188,13)
 }
 for(const m of circuit||endless?[]:[600,1200,1800]){
  if(m<from||m>to)continue
  const p=road[m]
  disk(x(p),y(p),5,white,dark,2)
  if(expanded)label('CP'+m/600,x(p),y(p)+19)
 }
 if(!endless&&(to>=length||circuit&&from<=0)){
  const fx=x(road[length]),fy=y(road[length])
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   ctx.fillStyle=(i+j)%2?dark:white;ctx.fillRect(fx-10+i*5,fy-7+j*5,5,5)
  }
 }
 for(const b of bots){
  if(!circuit&&(b.s<from||b.s>to+1))continue
  const pos=point(Math.min(totalLength,b.s),b.x)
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
 if(turn.apex!==current?.apex){
  if(!document.body.classList.contains('calm')) $('turnIcon').animate([{transform:'scale(.75)',opacity:.5},{transform:'scale(1)',opacity:1}],{duration:190,easing:'ease-out'})
  current=turn
  icon($('turnIcon'),turn)
  $('note').textContent=turn.label
  $('guidance').style.setProperty('--accent',symbols[turn.kind][0])
  $('then').hidden=!next
  if(next)icon($('nextIcon'),next)
 }
 const text=turn.kind==='straight'?'—':distance?distance+' M':'NOW'
 if($('metres').textContent!==text)$('metres').textContent=text
 $('guidance').classList.toggle('active',distance===0&&turn.kind!=='straight')
 const s=d.s, warning=depth(s)?'WATER':depth(s+65)?'FORD AHEAD':bridge(s)?'BRIDGE':tunnel(s)?'TUNNEL':tunnel(s+60)?'TUNNEL AHEAD':!endless&&!circuit&&!d.dry&&s>=788&&s<990?'ICE':''
 if($('ice').textContent!==warning||$('ice').hidden!==!warning){$('ice').hidden=!warning;$('ice').textContent=warning}
 if($('split').textContent!==split)$('split').textContent=split
 if(now-previous>=33||previous<0){drawMap(d,bots);previous=now}
}
