import {circuit,lap,totalLength,endless} from './course.mjs'
import {heading,reset} from './physics.mjs'

export const length=totalLength,sector=600
export const distance=d=>d.s
export const courseName=dry=>dry?'Pinecrest':'Frostpeak'
export const eventKey=(dry,laps)=>(dry?'dry':'snow')+'-'+laps
export const ghostKey=(dry,laps)=>!dry&&laps===1?'frost-jolt1':'oversteer:ghost:'+eventKey(dry,laps)
export function newEvent(laps){
 return {laps,passed:0,lapTimes:[],splits:[],lapStart:0,air:0,longest:0,airUntil:0}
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
 if(endless)return 'checkpoint'
 event.splits.push(time)
 if(mark%(circuit?lap:totalLength))return 'checkpoint'
 event.lapTimes.push(time-event.lapStart)
 event.lapStart=time
 if(mark>=totalLength)return 'finish'
 return 'lap'
}
export function recover(event,d){
 const s=event.passed*sector
 return {...reset(),s,yaw:heading(s),travel:heading(s),crashId:d.crashId}
}
