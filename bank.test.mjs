import {drive,reset,heading} from './physics.mjs'
import assert from 'node:assert/strict'

// Fix the road tangent for reproducible left/right comparisons. Preserve
// all lateral displacement, wheel forces and Jolt angular momentum.
function strike(k,angle,s){
 const start=heading(s)+k*angle
 const d=Object.assign(reset(),{s,v:32,x:k*4,yaw:start,travel:start,gear:3})
 let peak=0,minSpeed=d.v,events=0,scrape=0
 for(let i=0;i<420;i++){
  d.s=s
  const {v,yaw,crashId}=d
  drive(d,0,true,false,false)
  if(d.crashId!==crashId){
   assert.equal(d.crashSide,k)
   assert(d.impact>0&&d.crashStrength>0&&d.crashStrength<=1)
   events++
  }
  assert(Math.abs(d.x)<=5.61)
  assert(Math.abs(d.yaw-yaw)<.04)
  assert(v-d.v<1.1)
  peak=Math.max(peak,Math.abs(d.x))
  minSpeed=Math.min(minSpeed,d.v)
  scrape=Math.max(scrape,d.scrape)
 }
 assert.equal(events,angle<.1?0:1,'Repeated contact triggered multiple impacts')
 assert(Math.abs(d.x)<4.35,'Car did not escape the shoulder')
 assert.equal(d.impact,0)
 assert(scrape>0&&d.scrape<.05)
 return {peak,minSpeed,strength:d.crashStrength}
}
function slide(s,mode){
 const d=Object.assign(reset(),{s,v:24,yaw:0,travel:0,gear:3,rpm:5400})
 let held,peak=0
 for(let i=0;i<210;i++){
  d.s=s;d.x=0
  drive(d,i<65?1:mode==='counter'&&i<82?-1:0,i<65||mode!=='lift',false,i<46)
  const slip=Math.abs(d.yaw-d.travel)
  if(i===100)held=slip
  peak=Math.max(peak,slip)
 }
 assert(peak>.21&&peak<.5)
 assert(Math.abs(d.yaw-d.travel)<.04)
 return held
}
for(const s of [80,890]){
 for(const sign of [-1,1]){
  const graze=strike(sign,.08,s),glance=strike(sign,.30,s),hard=strike(sign,.8,s)
  assert(graze.minSpeed>glance.minSpeed&&glance.minSpeed>hard.minSpeed)
  assert(hard.strength>glance.strength)
 }
 const powered=slide(s,'gas'),lift=slide(s,'lift'),caught=slide(s,'counter')
 assert(powered>lift&&lift>caught,'Throttle and countersteer should modulate slip')
 console.log({s,powered,lift,caught})
}