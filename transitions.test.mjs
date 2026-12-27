import {reset,drive,heading} from './physics.mjs'
import assert from 'node:assert/strict'
for(let v of [20,28,34]){
 for(let sign of [1,-1]){
 const d=Object.assign(reset(),{v,gear:3,rpm:5200,travel:0,yaw:0})
 let yawTime,travelTime,ex=0,max=0
 for(let i=-60;i<100;i++){
  d.x=0;d.s=80
  const p=d.travel
  drive(d,i<0?sign:-sign,true,false,false)
  if(i<0)continue
  if(sign*d.rate<0)yawTime??=i
  if(sign*(d.travel-p)<0)travelTime??=i
  else if(!travelTime)ex+=sign*(d.travel-p)
  max=Math.max(max,Math.abs(d.yaw-d.travel))
 }
 assert(yawTime*1000/120<=100 && travelTime*1000/120<=200)
 assert(ex<.026)
 console.log(v,sign,'yaw / path reversal ms',Math.round(yawTime*1000/120),Math.round(travelTime*1000/120),'overshoot deg',+(ex*57.296).toFixed(2),'slip',+(max*57.296).toFixed(2))
 }
}
for(const sign of [-1,1]){
 const d=Object.assign(reset(),{s:80,x:sign*4,v:32,travel:heading(80)+sign*.32,yaw:heading(80)+sign*.32,gear:3})
 let stepLoss=0,snap=0
 for(let i=0;i<140;i++){
 const {yaw,v}=d
 drive(d,-sign,true,false,false)
 stepLoss=Math.max(stepLoss,v-d.v);snap=Math.max(snap,Math.abs(d.yaw-yaw))
 }
 assert(snap<.04 && stepLoss*3.6<7)
 console.log('bank',sign,'max speed step km/h',+(stepLoss*3.6).toFixed(2),'yaw jump deg',+(snap*57.296).toFixed(2),'exit',d.x.toFixed(2))
}