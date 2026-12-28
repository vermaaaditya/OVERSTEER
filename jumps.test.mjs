import assert from 'node:assert/strict'
import {drive,heading,reset,setSurfaceMode,surface} from './physics.mjs'
import {jumps} from './road-profile.mjs'

for(const dry of [false,true]){
 setSurfaceMode(dry)
 assert.equal(surface(890),dry?'asphalt':'ice')
 for(const lip of jumps){
  const s=lip-1
  const d={...reset(),s,yaw:heading(s),travel:heading(s),v:26,gear:3}
  let peak=0
  for(let i=0;i<180;i++){
   drive(d,0,false,false,false)
   peak=Math.max(peak,d.height)
   assert(d.height>=0&&Number.isFinite(d.pitch))
   if(d.landing>0)break
  }
  assert.equal(d.jumpId,1)
  assert(peak>.35&&peak<4)
  assert(!d.airborne&&d.landing>0&&d.height===0)
 }
}
setSurfaceMode(false)
console.log('All five jumps launch and land on both surfaces')
