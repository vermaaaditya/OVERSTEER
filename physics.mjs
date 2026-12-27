import {begin,push,advance,sync,mass} from './chassis.mjs'
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const heading=s=>.68*Math.sin(s/53)+.43*Math.sin(s/26+.6)-.32*Math.sin(s/18+.9)
export const grade=s=>.071+.025*Math.sin(s/63)+.017*Math.cos(s/24)
export const surface=s=>s>=788&&s<990?'ice':'snow'
export const step=1/120
export function reset(){
 return {s:0,x:0,v:0,yaw:heading(0),travel:heading(0),steer:0,rate:0,load:0,roll:0,slide:0,gear:1,rpm:1050,shift:0,fire:0,throttle:0,grip:1,braking:false,impact:0,pedal:0,wheels:[0,0,0,0],side:[0,0,0,0],held:0,lastKey:0}
}
const ratios=[0,3.32,2.18,1.61,1.29,1.06,.88]
export function drive(d,input,gas,brake,hb){
 let {s,x,v,yaw,travel,gear,rpm}=d
 const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*step))
 const deep=clamp((Math.abs(x)-4.35)/1.25,0,1),ice=surface(s)==='ice'
 begin(d)
 const slip=yaw-travel
 const catching=clamp((-input*slip-.035)/.12,0,1)
 const reversal=input*d.steer<0||input*d.rate<-.08
 d.held=input&&input===d.lastKey?d.held+step:0
 d.lastKey=input
 // A short tap should be a lane correction. Build lock with a held key;
 // unwind faster than turn-in and let the driver catch the rear promptly.
 d.steer=smooth(d.steer,input,!input?15:reversal?28:7.6+12*catching)
 d.pedal=smooth(d.pedal,brake?1:0,brake?10:16)
 d.grip=smooth(d.grip,(ice?.81:1)*(1-.19*deep),8)
 d.slide=smooth(d.slide,hb?clamp((.49-Math.abs(slip))/.19,0,1):0,hb?32:11)
 d.braking=brake||hb
 d.shift=Math.max(0,d.shift-step);d.fire=Math.max(0,d.fire-step)
 d.impact=Math.max(0,d.impact-step)
 if(!gas&&d.throttle>.92&&rpm>5150&&!d.shift)d.fire=.087
 d.throttle=smooth(d.throttle,gas&&!brake?1:0,gas?15:23)
 const shaft=v*4.48*60/(Math.PI*.76)
 if(!d.shift){
 if(rpm>6940&&gear<6&&gas&&!hb){gear++;d.shift=.155;d.fire=.092}
 else if(gear>1&&shaft*ratios[gear]<3990&&shaft*ratios[gear-1]<6480){gear--;d.shift=.14}
 }
 d.gear=gear
 d.rpm=smooth(rpm,clamp(Math.max(1040+1750*d.throttle,shaft*ratios[gear]+d.slide*430),980,7500),d.shift?13:20)
 const torque=1-.000000021*(rpm-4650)**2
 const force=Math.min(10.3*d.grip,torque*ratios[gear]*5.2)*d.throttle*(d.shift>.045?.13:1)

 const fwd=v*Math.cos(slip),lat=-v*Math.sin(slip)
 const speed2=Math.max(v*v,1)
 const reach=.93+.62*clamp((d.held-.05)/.25,0,1)
 const curvature=Math.min(.191,16.5*d.grip/speed2)*reach
 const response=d.steer*(.72+.28*Math.abs(d.steer))
 const turn=response*curvature
 const lead=clamp((turn*fwd-d.rate)*.126,-.078,.078)+response*.035*clamp(v/15,0,1)
 const steerHelp=catching*.11
 const lock=(.136*d.slide+steerHelp)*response*clamp(v/6,0,1)
 const rearSlip=Math.atan2(lat-d.rate*1.35,Math.max(3,fwd))
 // As the rear loses grip, unwind the front wheels. Ease the catch
 // during a handbrake pull so the driver can still initiate a slide.
 const catchBias=clamp(rearSlip,-.65,.65)*(.57-.41*d.slide)*clamp((Math.abs(rearSlip)-.075)*6,0,1)
 const resistance=1.34+.00374*v*v+deep*v*.34
 // Reserve tire force for a sustained corner, but leave short corrections gentle.
 const loaded=Math.abs(response)*clamp((v-12)/12,0,1)
 const driveForce=force*(1-.26*loaded)*(1-.72*d.slide)
 let sumSide=0
 for(let i=0;i<4;i++){
  const front=i<2,z=front?1.35:-1.35,x=i%2?.938:-.938
  const along=fwd-d.rate*x,across=lat+z*d.rate
  const request=Math.atan2(turn*2.7,1-x*turn)+lead+lock+catchBias
  const predicted=slip+d.rate*.18
  const help=clamp((Math.abs(predicted)-.22)/.26,0,1)
  const align=Math.atan2(across,Math.max(3.5,along))-.105*Math.sign(predicted)
  const angle=front?clamp(request+(align-request)*help,-.72,.72):0
  d.wheels[i]=angle
  const c=Math.cos(angle),sn=Math.sin(angle)
  const slipAngle=Math.atan2(across*c-along*sn,Math.max(3.5,along*c+across*sn))
  const load=clamp(1+(front?.205:-.205)*d.load-.16*Math.sign(x)*d.roll,.57,1.48)
  const grip=(front?16.2:17.5)*load*d.grip*(1+.24*loaded*(1-d.slide))
  // Keep some cornering force available when braking or accelerating.
  const brakeDemand=d.pedal*(front?16.8:11.4)+(front?0:13*d.slide)
  const longitudinal=clamp(driveForce-brakeDemand,-grip*.90,grip*.81)
  const lateralMax=Math.sqrt(Math.max(0,grip*grip-longitudinal*longitudinal))*(front?1:1-.655*d.slide)
  const lateral=-lateralMax*Math.tanh(slipAngle*(front?11:13))
  d.side[i]=smooth(d.side[i],lateral,clamp(v/.29,45,100))
  const side=clamp(d.side[i],-lateralMax,lateralMax)
  const fy=(side*c+longitudinal*sn)*.25
  sumSide+=fy
  push(fy*mass,(longitudinal*c-side*sn)*mass*.25,x,z)
 }
 // Compress the soft shoulder and damp only the outward velocity.
 const edge=Math.sign(x), roadAngle=heading(s)
 const outward=Math.max(0,edge*v*Math.sin(travel-roadAngle))
 // The uphill end of the car touches first. Equal and opposite forces
 // rotate the body along the bank without adding forward speed.
 const intrusion=clamp((Math.abs(x)+1.65*Math.abs(Math.sin(yaw-roadAngle))-4.35)/1.15,0,1)
 if(intrusion>0&&v>1&&edge*(yaw-roadAngle)>0){
  const gap=clamp(roadAngle-yaw,-.68,.68)
  const torque=clamp(7.4*gap-d.rate,-2.05,2.05)*intrusion*10*mass*.94
  push(torque,0,0,1);push(-torque,0,0,-1)
 }
 const bank=deep*(deep*13+outward*9)
 if(bank>0){
  const normal=-edge*bank*mass
  push(normal*Math.cos(yaw-roadAngle),normal*Math.sin(yaw-roadAngle))
 }
 push(resistance*Math.sin(slip)*mass,(grade(s)*9.81-resistance*Math.cos(slip))*mass)
 advance(d,step)
 d.roll=smooth(d.roll,clamp(sumSide/14,-1,1),9)
 d.load=smooth(d.load,clamp((v-d.v)/(step*15),-.65,1),8)
 const a=heading(s)
 x+=d.dx*Math.cos(a)-d.dz*Math.sin(a)
 s+=Math.max(0,d.dx*Math.sin(a)+d.dz*Math.cos(a))/clamp(1-x*(heading(s+.5)-heading(s-.5)),.55,1.55)
 if((d.v<.075&&(!gas||brake||hb))||(Math.cos(d.travel-d.yaw)<0&&v<2)||(v===0&&(brake||hb||!gas))){
  d.yaw=yaw;d.dx=d.dz=0;x=d.x;s=d.s
  d.v=d.rate=0;d.travel=d.yaw;d.side.fill(0);sync(d)
 }
 if(Math.abs(x)>5.61){
  // At full compression keep tangential momentum. Never snap the chassis yaw.
  const wall=Math.sign(x),tangent=heading(s)
  x=wall*5.61
  const normalSpeed=wall*d.v*Math.sin(d.travel-tangent)
  if(normalSpeed>0){
   const along=Math.max(0,d.v*Math.cos(d.travel-tangent))
   const residual=Math.max(0,normalSpeed-105*step)
   d.v=Math.hypot(along,residual)
   d.travel=tangent+wall*Math.atan2(residual,along)
   d.impact=Math.min(.16,normalSpeed*.011)
   sync(d)
  }
 }
 d.s=s;d.x=x
}