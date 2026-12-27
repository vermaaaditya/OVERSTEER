export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const heading=s=>.68*Math.sin(s/53)+.43*Math.sin(s/26+.6)-.32*Math.sin(s/18+.9)
export const grade=s=>.071+.025*Math.sin(s/63)+.017*Math.cos(s/24)
export const surface=s=>s>=788&&s<990?'ice':'snow'
export const step=1/120
export function reset(){
 return {s:0,x:0,v:0,yaw:heading(0),travel:heading(0),steer:0,rate:0,load:0,roll:0,slide:0,gear:1,rpm:1050,shift:0,fire:0,throttle:0,grip:1,braking:false,impact:0}
}
const ratios=[0,3.32,2.18,1.61,1.29,1.06,.88]
export function drive(d,input,gas,brake,hb){
 let {s,x,v,yaw,travel,gear,rpm}=d
 const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*step))
 const deep=Math.abs(x)>4.94,ice=surface(s)==='ice'
 d.steer=smooth(d.steer,input,Math.sign(d.steer)!==input?14:10)
 d.grip=smooth(d.grip,deep?.59:ice?.79:1,8)
 d.slide=smooth(d.slide,hb?1:0,hb?19:5.8)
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
 const slip=yaw-travel
 const decel=(brake?15.6*d.grip:0)+d.slide*6.3+1.52+.00425*v*v+(deep?v*.49:0)+Math.abs(slip)*5.35
 const accel=force-decel+grade(s)*9.81
 v=clamp(v+step*accel,0,53)
 d.load=smooth(d.load,clamp(-accel/15,-.65,1),8)
 // Progressive rear breakaway. Countersteering builds front bite before rear grip returns.
 const counter=slip*d.steer<0
 const rate=d.steer*Math.min(v*.21,1.95,29/(v+4))*(1+.49*d.slide+.09*d.load)*(counter?1.15:1)
 d.rate=smooth(d.rate,rate,counter?19:15)
 yaw+=d.rate*step
 const envelope=(14.4-7.4*d.slide)*d.grip*(1-.12*Math.abs(d.load)) / Math.max(4,v)
 const turn=clamp((yaw-travel)*(6.15-3.95*d.slide),-envelope,envelope)
 travel+=turn*step
 const angle=.44+.39*d.slide
 yaw=travel+clamp(yaw-travel,-angle,angle)
 d.roll=smooth(d.roll,v*turn/14,9)
 const a=heading(s)
 x+=v*Math.sin(travel-a)*step
 s+=v*Math.max(0,Math.cos(travel-a))*step/clamp(1-x*(heading(s+.5)-heading(s-.5)),.55,1.55)
 if(Math.abs(x)>5.63){
 const k=Math.sign(x)
 x=k*5.53;v*=.78-.25*Math.min(1,Math.abs(Math.sin(travel-a)))
 travel=heading(s)-k*.15;yaw=travel+k*.025;d.rate*=.2;d.impact=.2
 }
 Object.assign(d,{s,x,v,yaw,travel})
}