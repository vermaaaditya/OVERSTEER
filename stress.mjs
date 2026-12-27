import {reset,drive,heading} from './physics.mjs'
let worst=0,failed=0
for(let speed of [6,12,22,32,40])for(let s of [0,800])for(let gas of [true,false])for(let brake of [true,false])for(let hb of [true,false]){
 let d=reset()
 Object.assign(d,{v:speed,gear:2,yaw:0,travel:0})
 let max=0
 for(let i=0;i<240;i++){
 d.s=s;d.x=0
 if(i>0&&d.v<.25)break
 drive(d,i<90?1:0,gas,brake&&i<90,hb&&i<90)
 max=Math.max(max,Math.abs(d.yaw-d.travel))
 }
 worst=Math.max(worst,max)
 if(max>.71||!isFinite(d.v)){failed++;console.log(speed,s,gas,brake,hb,max.toFixed(3))}
}
console.log('worst',worst,'failed',failed)
if(failed)process.exitCode=1
