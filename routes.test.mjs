import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

// Give each driving test a fresh scene, just as a new course selection does.
if(process.argv[2]){
 globalThis.location={search:process.argv[2]}
 const {totalLength,circuit,lapCount,routeSeed,endless}=await import('./course.mjs')
 const {step,heading,grade,surface}=await import('./physics.mjs')
 const {grid,advanceGrid}=await import('./rivals.mjs')
 assert.ok(routeSeed)
 if(endless){
  assert.equal(totalLength,Infinity)
  assert.equal(surface(890),'snow')
  for(const s of [2401,25000,1e6,1e9]){
   assert.ok(Math.abs(grade(s))<.08)
   assert.ok(Math.abs(heading(s+1)-heading(s))<.05)
  }
 }else{
  assert.equal(totalLength,circuit?1200*lapCount:2400)
  const bots=grid(2)
  for(let t=step;t<totalLength/10&&bots.some(b=>!b.finish);t+=step){
   advanceGrid(bots,{s:0,x:0},t)
   for(const b of bots){
    assert.ok(Number.isFinite(b.s+b.v+b.yaw))
    assert.ok(Math.abs(b.yaw-heading(b.s))<1.6)
   }
  }
  assert.ok(bots.every(b=>b.finish&&b.s>=totalLength))
 }
}else{
 const {makeRoute,lap}=await import('./course.mjs')
 const mountainShapes=new Set(),ringShapes=new Set()
 for(let seed=1;seed<=128;seed++){
  const {mountain,loop,hills}=makeRoute(seed)
  assert.equal(loop(123),makeRoute(seed).loop(123))
  mountainShapes.add(mountain(620))
  ringShapes.add(loop(238))
  let x=0,z=0,elevation=0,points=[]
  for(let s=.5;s<2400;s++){
   assert.ok(Math.cos(mountain(s))>.47,'sprint must move forward without intersections')
   assert.ok(Math.abs(mountain(s+1)-mountain(s))<.048)
   if(s>=lap)continue
   if((s-.5)%5===0)points.push([x,z])
   assert.ok(Math.abs(loop(s+1)-loop(s))<.035)
   x+=Math.sin(loop(s));z-=Math.cos(loop(s));elevation-=hills(s)
  }
  assert.ok(Math.hypot(x,z,elevation)<1e-7,'circuit closure')
  assert.ok(Math.abs(loop(lap)-loop(0)-2*Math.PI)<1e-10)
  assert.ok(Math.abs(hills(lap)-hills(0))<1e-10)
  // Grid samples every five metres. With the maximum curvature above,
  // shorter local arcs cannot loop back on themselves.
  for(let i=0;i<points.length;i++){
   for(let j=i+12;j<points.length&&j-i<=points.length-12;j++){
    const dx=points[i][0]-points[j][0],dz=points[i][1]-points[j][1]
    assert.ok(dx*dx+dz*dz>40*40,'circuit branches too close')
   }
  }
 }
 assert.equal(mountainShapes.size,128)
 assert.equal(ringShapes.size,128)
 for(const query of ['track=snow&seed=38','track=dry&seed=511','track=ember&seed=72&laps=2','track=ember&seed=376&laps=3','track=ember&seed=691&laps=5','mode=endless&seed=120']){
  const run=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'?'+query],{encoding:'utf8'})
  assert.equal(run.status,0,query+' '+run.stderr)
 }
 console.log('128 seeded routes per layout, mountain and multi-lap AI races, and long-range endless roads passed')
}
