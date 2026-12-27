import {drive,reset,step,heading} from './physics.mjs'
import assert from 'node:assert/strict'
for(let target of [19,23,27,30,35,39]){
 const d=reset()
 let hits=0,angle=0,gears=1,max=0,t=0
 for(;t<24000&&d.s<2400;t++){
 const turn=heading(d.s+d.v*.38)-d.yaw-d.x*.083-(d.travel-heading(d.s))*.25
 const prev=d.v
 drive(d,Math.abs(turn)>.008?Math.sign(turn):0,d.v<target,false,false)
 if(prev-d.v>1)hits++
 angle=Math.max(angle,Math.abs(d.travel-d.yaw))
 gears=Math.max(gears,d.gear)
 max=Math.max(max,d.v)
 }
 console.log({target,sec:t/120,hits,angle,gears,max})
 if(d.s<2400)throw Error('DNF')
}

function corner(hb){
 const d=reset()
 Object.assign(d,{s:100,v:24,yaw:heading(100),travel:heading(100),gear:2,rpm:5750})
 for(let i=0;i<45;i++)drive(d,1,true,false,hb)
 const peak=Math.abs(d.yaw-d.travel)
 for(let i=0;i<90;i++)drive(d,0,false,false,false)
 return {peak,exit:Math.abs(d.yaw-d.travel)}
}
const slide=corner(true),normal=corner(false)
console.log(slide,normal)
assert(slide.peak>normal.peak)
assert(slide.exit<slide.peak)
const d=reset()
for(let i=0;i<360;i++)drive(d,0,true,false,false)
for(let i=0;i<360;i++)drive(d,0,false,true,false)
assert.equal(d.v,0)
assert.equal(d.gear,1)
