import assert from 'node:assert/strict'
globalThis.location={search:'?track=ember'}
const {drive,reset,heading,grade,step}=await import('./physics.mjs')
const {grid,advanceGrid}=await import('./rivals.mjs')
const {collect,activate}=await import('./boost.mjs')
const {turns}=await import('./pacenotes.mjs')
let x=0,y=0,z=0
for(let s=.5;s<1200;s++){
 x+=Math.sin(heading(s));z-=Math.cos(heading(s));y-=grade(s)
}
assert(Math.hypot(x,y,z)<1e-7)
assert(turns.some(t=>t.side==='LEFT')&&turns.some(t=>t.side==='RIGHT'))
const d=reset()
assert(!activate(d))
d.s=42.1;d.v=20;d.x=3
assert(!collect(d,41.9))
d.x=0
assert(collect(d,41.9)&&activate(d))
assert(!activate(d))
for(let i=0;i<20;i++)drive(d,0,true,false,false)
assert(d.v>22)
const racers=grid(2)
let time=0
while(time<180&&racers.some(r=>!r.finish)){
 time+=step
 advanceGrid(racers,{s:0,x:0},time)
 for(const r of racers){
  assert(Math.abs(r.yaw-heading(r.s))<1.5)
  assert(Math.abs(r.travel-r.yaw)<1)
 }
}
console.log('Two lap times',racers.map(r=>r.finish))
assert(racers.every(r=>r.finish))
