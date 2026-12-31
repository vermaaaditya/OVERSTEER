import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

if(!process.argv[2]){
 for(const track of ['mud','coast'])for(const format of ['sprint','endless']){
  const query='?track='+track+'&mode='+format+'&seed=984'
  execFileSync(process.execPath,[fileURLToPath(import.meta.url),query],{stdio:'inherit'})
 }
}else{
 globalThis.location={search:process.argv[2]}
 const {mud,tunnel,depth,bridge}=await import('./maps.mjs')
 const {endless}=await import('./course.mjs')
 const {drive,reset,step,surface,heading,grade}=await import('./physics.mjs')
 const {jumps,section,takeoff}=await import('./road-profile.mjs')
 const {grid,advanceGrid}=await import('./rivals.mjs')
 const length=endless?60000:2400
 assert.equal(surface(0),mud?'mud':'asphalt')
 assert.equal(surface(1200),mud?'water':'asphalt')
 for(let s=0;s<length;s++){
  assert.ok(Math.abs(heading(s+1)-heading(s))<.05,'smooth turn at '+s)
  assert.ok(Math.abs(grade(s))<.22,'smooth grade at '+s)
  if(s%400===0&&endless){
   const {lip}=section(s)
   if(Number.isFinite(lip))assert.ok(takeoff(lip-.1,lip,27))
  }
  if(mud&&s%2400===1200){
   let y=.05
   for(let i=s-70;i<s+70;i++){
    assert.ok(Math.abs(heading(i)-heading(s))<1e-9,'aligned crossing')
    y-=grade(i+.5)
    if(Math.abs(i+1-s)<=60)assert.ok(Math.abs(y+depth(i+1))<1e-8,'level lake')
   }
   assert.ok(Math.abs(y-.05)<1e-8)
  }
  if(tunnel(s)||bridge(s)||depth(s)>0)assert.ok(!takeoff(s-.25,s,33))
 }
 if(!endless){
  for(const lip of jumps)assert.ok(takeoff(lip-.1,lip,27))
  const bots=grid(2)
  for(let i=0;i<20000&&!bots.every(b=>b.finish);i++)advanceGrid(bots,{s:0,x:0},step*i)
  assert.ok(bots.every(b=>b.finish),'AI finish')
 }
 const launch=throttle=>{
  const d=reset()
  for(let i=0;i<150;i++)drive(d,0,throttle,0,false)
  return d
 }
 const full=launch(1),part=launch(.4)
 assert.ok(part.v>0&&part.v<full.v*.6)
 assert.equal(full.spin>0,mud)
 if(mud){
  const d=Object.assign(reset(),{s:1135,v:30,gear:3,yaw:heading(1135),travel:heading(1135)})
  let peak=0,min=30
  for(let i=0;i<1600&&d.s<1270;i++){
   drive(d,0,true,false,false)
   peak=Math.max(peak,d.water)
   min=Math.min(d.v,min)
   assert.ok(!d.airborne)
  }
  assert.ok(d.s>=1270&&d.water===0&&peak>.99&&min<25,'drag and exit')
 }
 console.log(process.argv[2],length+' m checked')
}
