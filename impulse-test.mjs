import {sync,begin,push,advance,mass} from './chassis.mjs'
let d={v:20,travel:0,yaw:0,rate:0}
begin(d);push(mass,0,0,1.35);advance(d,1/120);console.log(d)