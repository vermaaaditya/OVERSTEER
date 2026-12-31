import {distance,length} from './race.mjs'
import {drive,heading,reset,step,surface,clamp} from './physics.mjs'

export const difficulties=['Solo time trial','Rookie','Club','Expert']
export function grid(level){
 if(!level)return []
 return ['KAI','MIRA'].map((name,i)=>{
  const side=i===0?-1:1
  return {...reset(),name,laneSide:side,x:side*2.95,color:i===0?0xffbf14:0x10c7ee,
   top:[0,22,28,34][level]+i*1.8,corner:[0,8,11,14][level]+i*.85,
   delay:(3-level)*.14+i*.09,target:0,input:0,finish:0}
 })
}

// Read the upcoming road at several braking distances. The drivers keep
// opposite passing lines in traffic, with no force applied to the player.
function plan(b,player,other){
 const {s,v,x,laneSide:side}=b

 let desired=b.top
 for(const offset of [0,8,16,24,32,40,52,64]){
  const at=s+offset
  const curvature=Math.abs(heading(at+5)-heading(at-5))/10
  const type=surface(at)
  const grip=type==='ice'?.77:type==='mud'?.91:type==='water'?.65:type==='asphalt'?1.09:1
  if(type==='water')desired=Math.min(desired,Math.sqrt(17**2+Math.max(0,offset-10)*14))
  const braking=Math.max(0,offset-v*.37)
  desired=Math.min(desired,Math.sqrt(b.corner*grip/Math.max(curvature,.001)+17*braking*grip))
 }
 const playerGap=Math.abs(player.s-s),rivalGap=Math.abs(other.s-s)
 const clearance=clamp(1-(playerGap-6)/16,0,1)
 const spacing=clamp(1-(rivalGap-6)/15,0,1)
 const traffic=Math.max(clearance,spacing)
 const bend=heading(s+v*.7)-heading(s)
 const apex=clamp(bend*2.4,-.65,.65)*(1-traffic)
 const lane=apex+side*(.32+Math.max(2.55*clearance,1.62*spacing))
 const approach=heading(s+Math.max(4,v*(.69-.23*traffic)))
 const turn=approach-b.yaw-(x-lane)*(.087+.055*traffic)-(b.travel-heading(s))*.30
 b.target=desired
 b.input=Math.abs(turn)>.012?clamp(turn*15,-1,1):0
}
export function advanceGrid(bots,player,time,laps=1){
 for(let i=0;i<bots.length;i++){
  const b=bots[i]
  if(b.finish||time<b.delay)continue
  if(Math.round(time/step)%4===0 || !b.target)plan(b,player,bots[1-i])
  drive(b,b.input,b.v<b.target,b.v>b.target+1.4,false)
  if(b.s>=length)b.finish=time
 }
}
export function place(bots,s){
 return 1+bots.filter(b=>distance(b)>s||b.finish).length
}
export function standings(bots,time,laps=1){
 return [...bots.map(b=>({name:b.name,s:distance(b),time:b.finish})),{name:'YOU',s:length,time}]
  .sort((a,b)=>a.time&&b.time?a.time-b.time:b.s-a.s)
}
