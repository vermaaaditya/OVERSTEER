import assert from 'node:assert/strict'
import {grid,advanceGrid,place,standings} from './rivals.mjs'
import {drive,reset,step,heading} from './physics.mjs'

assert.deepEqual(grid(0),[])
let slowest=Infinity
for(const level of [1,2,3]){
 const bots=grid(level),d=reset()
 assert.equal(bots.length,2)
 assert.equal(place(bots,0),1)
 let race
 for(let i=1;i<16500;i++){
  // Follow the road in the centre so the AI needs to choose passing lines.
  if(!race){
   const turn=heading(d.s+d.v*.38)-d.yaw-d.x*.083-(d.travel-heading(d.s))*.25
   drive(d,Math.abs(turn)>.008?Math.sign(turn):0,d.v<25,false,false)
  }
  advanceGrid(bots,d,i*step)
  for(const b of bots){
   assert.ok(Number.isFinite(b.s+b.x+b.yaw)&&Math.abs(b.x)<=5.61)
   assert.ok(b.s<=2400.5,'Stopped at finish')
  }
  if(!race && d.s>=2400){
   race=standings(bots,i*step)
   assert.equal(place(bots,d.s),race.findIndex(r=>r.name==='YOU')+1)
  }
  if(race&&bots.every(b=>b.finish))break
 }
 assert.ok(race)
 assert.ok(bots.every(b=>b.finish>75&&b.finish<130&&b.finish<slowest))
 slowest=Math.min(...bots.map(b=>b.finish))
 assert.equal(place(bots,0),3)
 assert.ok(grid(level).every(b=>!b.finish&&!b.s))
 console.log('Difficulty',level,'rival times',bots.map(b=>b.finish),'player place',race.findIndex(r=>r.name==='YOU')+1)
}
