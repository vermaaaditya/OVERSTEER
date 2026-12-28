import {drive,reset,step,heading} from './physics.mjs'
import * as previous from './phase2-physics.mjs'
import assert from 'node:assert/strict'

function stage(preview, gain, limit = 39){
 const car=reset()
 let frame=0, maxX=0
 for(;frame<18000&&car.s<2400;frame++){
  const {s,v,x,yaw,travel}=car
  const ahead=Math.max(3,v*preview)
  const turn=heading(s+ahead)-yaw-x*gain-(travel-heading(s))*.25
  drive(car,Math.abs(turn)>.008?Math.sign(turn):0,v<limit,false,false)
  maxX=Math.max(maxX,Math.abs(car.x))
 }
 assert(car.s>=2400)
 console.log({preview,gain,limit,time:frame*step,hits:car.crashId,maxX})
 return frame*step
}
// Keep the road coordinate fixed in these isolated handling checks. Jolt
// still integrates all body positions, velocities, torques and forces.
function maneuver(api, speed, sign, frames, handbrake, road=70) {
 const car=Object.assign(api.reset(),{yaw:0,travel:0,v:speed,gear:2,rpm:5400})
 let peak=0,carry=0
 for(let i=0;i<frames+(handbrake?150:72);i++){
  car.s=road
  car.x=0
  api.drive(car,i<frames?sign:0,true,false,i<frames&&handbrake)
  if(i===frames+60)carry=Math.abs(car.yaw-car.travel)
  peak=Math.max(peak,Math.abs(car.yaw-car.travel))
  assert.ok(Number.isFinite(car.yaw+car.travel+car.v),'finite state')
 }
 return {turn:car.yaw,peak,carry,recovered:Math.abs(car.yaw-car.travel)}
}
const current={drive,reset}
for(const speed of [10,24,35]){
 const tap=maneuver(current,speed,1,12,false)
 const old=maneuver(previous,speed,1,12,false)
 assert.ok(tap.turn>.01 && tap.turn<old.turn*.8,'tap should turn more gently')
 for(const road of [70,850]) {
  const right=maneuver(current,speed,1,66,false,road)
  const left=maneuver(current,speed,-1,66,false,road)
  const slide=maneuver(current,speed,1,66,true,road)
  assert.ok(Math.abs(right.turn+left.turn)<.0005,'mirrored steering')
  assert.ok(right.turn>tap.turn*3,'held turn retains authority')
  assert.ok(slide.peak>right.peak,'handbrake initiates drift')
  if(speed===24)assert.ok(slide.carry>.15,'powered slide should still be visible half a second after release')
  assert.ok(slide.peak<.66 && slide.recovered<.18,'recover after release')
 }
}
const parked=reset()
for(let frame=0;frame<240;frame++)drive(parked,0,false,false,false)
assert.equal(parked.v,0)
assert.ok(Math.abs(parked.s)+Math.abs(parked.x)<.001,'resting car creeps')
const slow=reset()
for(let frame=0;frame<65;frame++)drive(slow,1,true,false,false)
assert.ok(slow.v>1 && slow.v<6,'controlled launch')
assert.ok(slow.wheels[1]>slow.wheels[0],'inside wheel turns tighter')
for(let frame=0;frame<150;frame++)drive(slow,0,false,true,false)
assert.equal(slow.v,0)
assert.equal(slow.rate,0)
assert.equal(slow.gear,1)
assert.ok(stage(.70,.04)<95,'gold medal remains attainable')

const stationary=reset(),initial=stationary.yaw
for(let i=0;i<300;i++)drive(stationary,1,false,true,false)
assert.equal(stationary.yaw,initial)
assert.equal(stationary.x,0)
assert.equal(stationary.s,0)

const handbrake=reset()
Object.assign(handbrake,{v:24,gear:2,s:80,travel:0,yaw:0})
for(let i=0;i<9;i++)drive(handbrake,1,true,false,true)
assert.ok(handbrake.slide>=.9,'handbrake engagement exceeds 75 ms')
for(let i=0;i<27;i++)drive(handbrake,0,false,false,false)
assert.ok(handbrake.slide<.1,'handbrake release exceeds 225 ms')
