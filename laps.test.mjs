import assert from 'node:assert/strict'
import {drive,step,reset,heading,setSurfaceMode} from './physics.mjs'
import {newEvent,advanceEvent,recover,distance} from './race.mjs'
import {grid,advanceGrid} from './rivals.mjs'
for(const dry of [false,true]){
 setSurfaceMode(dry)
 const d=reset(),event=newEvent(3),bots=grid(3)
 for(let i=1;i<60000;i++){
  const a=heading(d.s+d.v*.5)-d.yaw-d.x*.08-(d.travel-heading(d.s))*.25
  drive(d,Math.abs(a)>.01?Math.sign(a):0,d.v<26,false,false)
  advanceGrid(bots,d,i*step,3)
  const mark=advanceEvent(event,d,i*step,step)
  if(mark==='finish')break
  if(mark)assert.equal(distance(recover(event,d)),event.passed*600)
 }
 assert.equal(event.lapTimes.length,3)
 assert.equal(event.splits.length,12)
 assert(event.longest>0)
 assert(bots.every(b=>b.lap===2))
 console.log({dry,laps:event.lapTimes,air:event.longest})
}
