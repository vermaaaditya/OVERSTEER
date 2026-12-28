import {heading,reset} from './physics.mjs'

export const length=2400,sector=600
export const distance=d=>(d.lap||0)*length+d.s
export const courseName=dry=>dry?'Pinecrest':'Frostpeak'
export const eventKey=(dry,laps)=>(dry?'dry':'snow')+'-'+laps
export const ghostKey=(dry,laps)=>!dry&&laps===1?'frost-jolt1':'oversteer:ghost:'+eventKey(dry,laps)
export function newEvent(laps){
 return {laps,passed:0,lapTimes:[],splits:[],lapStart:0,air:0,longest:0,airUntil:0}
}
export function nextLap(d){
 d.s-=length
 d.lap=(d.lap||0)+1
 // The two portals differ by less than one degree. Keep the slide and speed.
 const rotation=heading(d.s)-heading(d.s+length)
 d.yaw+=rotation;d.travel+=rotation
}
export function advanceEvent(event,d,time,step){
 if(d.airborne){
  event.air+=step
  event.longest=Math.max(event.longest,event.air)
  event.airUntil=time+.75
 }else if(time>event.airUntil)event.air=0
 const mark=(event.passed+1)*sector
 if(distance(d)<mark)return
 event.passed++
 event.splits.push(time)
 if(event.passed%4)return 'checkpoint'
 event.lapTimes.push(time-event.lapStart)
 event.lapStart=time
 if(event.lapTimes.length===event.laps)return 'finish'
 nextLap(d)
 return 'lap'
}
export function recover(event,d){
 const s=event.passed%4*sector
 return {...reset(),s,yaw:heading(s),travel:heading(s),crashId:d.crashId,lap:Math.floor(event.passed/4)}
}
