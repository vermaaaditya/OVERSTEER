import * as old from './phase2-physics.mjs'
import * as trial from './physics.mjs'
const deg=x=>+(x*180/Math.PI).toFixed(2)
for (let speed of [10,24,35]) for(let len of [12,30,66,120]){
 let rows=[]
 for (const [m,hb] of [[old,false],[trial,false],[trial,true]]){
 const d=m.reset();Object.assign(d,{v:speed,yaw:0,travel:0,gear:2,rpm:5400})
 let peak=0,rate=0,off
 for(let i=0;i<len+72;i++){
 d.x=0;d.s=10
 m.drive(d,Number(i<len),true,false,hb&&i<len)
 peak=Math.max(peak,Math.abs(d.yaw-d.travel));rate=Math.max(rate,Math.abs(d.rate))
 if(i==len-1)off=deg(d.yaw)
 }
 rows.push([off,deg(d.yaw),deg(peak),deg(rate),deg(d.yaw-d.travel)].join('/'))
 }
 console.log(speed,len,rows.join(' | '))
}