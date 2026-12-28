import assert from 'node:assert/strict'
globalThis.location={search:'?mode=endless&seed=379'}
const {section}=await import('./road-profile.mjs')
const {drive,heading,reset,setSurfaceMode,grade}=await import('./physics.mjs')
for(const dry of [true,false]){
 setSurfaceMode(dry)
 for(let i=0;i<150;i++){
  const {lip,bump}=section(i*400)
  assert.ok(grade(bump+3)>grade(bump-3))
  const s=lip-1,d={...reset(),s,yaw:heading(s),travel:heading(s),v:28,gear:3}
  let peak=0
  for(let j=0;j<230;j++){
   drive(d,0,false,false,false)
   peak=Math.max(d.height,peak)
   if(d.landing>0)break
  }
  assert.ok(d.jumpId===1&&peak>.35&&peak<5&&d.landing>0&&!d.airborne,'jump '+lip)
 }
}
console.log('300 Endless jumps and landings across snow and asphalt passed')
