import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
if(!process.argv[2]){
 for(const query of ['?track=snow','?track=dry','?track=ember&laps=2','?track=ember&laps=3','?track=ember&laps=5','?track=dry&mode=endless']){
  execFileSync(process.execPath,[fileURLToPath(import.meta.url),query+'&seed=729'],{stdio:'inherit'})
 }
}else{
 globalThis.location={search:process.argv[2]}
 const {circuit,endless,totalLength,lapCount}=await import('./course.mjs')
 const {newEvent,advanceEvent,recover}=await import('./race.mjs')
 const {reset,heading,step}=await import('./physics.mjs')
 const {advanceGrid,grid}=await import('./rivals.mjs')
 const d=reset(),event=newEvent(lapCount),bots=grid(3)
 const end=endless?60000:totalLength
 for(let s=1;s<=end;s++){
  d.s=s;d.yaw=heading(s);d.v=30
  const mark=advanceEvent(event,d,s/30,step)
  assert.equal(d.s,s)
  assert.equal(d.v,30)
  if(s%600===0){
   assert.equal(recover(event,d).s,s)
   assert.equal(mark,s===totalLength?'finish':circuit&&s%1200===0?'lap':'checkpoint')
  }else assert.equal(mark,undefined)
 }
 assert.equal(event.lapTimes.length,endless?0:lapCount)
 assert.equal(event.splits.length,endless?0:end/600)
 if(circuit){
  for(let i=0;i<lapCount*9000&&!bots.every(b=>b.finish);i++)advanceGrid(bots,d,i*step)
  assert.ok(bots.every(b=>b.finish&&b.s>=totalLength))
 }
 console.log('Continuous event passed',process.argv[2])
}
