import {mud,coast,depth} from './maps.mjs'
import {circuit,ringHeading,ringGrade,routeSeed,endless,dryTrack} from './course.mjs'
import {begin,push,advance,sync,mass} from './chassis.mjs'
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const heading=circuit?ringHeading:endless?endlessHeading:(routeSeed||mud||coast)?sprintHeading:s=>.68*Math.sin(s/53)+.43*Math.sin(s/26+.6)-.32*Math.sin(s/18+.9)
import {grade as mountainGrade,endlessHeading,sprintHeading,roadDrop,takeoff} from './road-profile.mjs'
export const grade=circuit?ringGrade:mountainGrade
let dry=dryTrack
export function setSurfaceMode(enabled){dry=!circuit&&!!enabled}
export const surface=s=>mud?(depth(s)>0?'water':'mud'):dry?'asphalt':!circuit&&!endless&&s>=788&&s<990?'ice':'snow'
export const step=1/120
export function reset(){
 return {surface:surface(0),water:0,spin:0,landId:0,boost:0,charges:0,height:0,vertical:0,airborne:false,pitch:0,landing:0,jumpId:0,airTime:0,slope:grade(0),s:0,x:0,v:0,yaw:heading(0),travel:heading(0),steer:0,rate:0,load:0,roll:0,slide:0,gear:1,rpm:1050,shift:0,fire:0,throttle:0,grip:1,braking:false,impact:0,crashId:0,crashSide:0,crashStrength:0,contact:0,cooldown:0,approach:0,scrape:0,drift:0,pedal:0,wheels:[0,0,0,0],side:[0,0,0,0],held:0,lastKey:0}
}
const ratios=[0,3.32,2.18,1.61,1.29,1.06,.88]
export function drive(d,input,gas,brake,hb){
 let {s,x,v,yaw,travel,gear,rpm}=d
 const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*step))
 d.surface=surface(s)
 d.water=mud&&!d.airborne?depth(s)/.33:0
 const deep=clamp((Math.abs(x)-4.35)/1.25,0,1),ice=d.surface==='ice'
 const traction=mud?.92-.24*d.water:dry?1.18:ice?.81:1
 begin(d)
 const slip=yaw-travel
 const catching=clamp((-input*slip-.035)/.12,0,1)
 const reversal=input*d.steer<0||input*d.rate<-.08
 d.held=input&&input*d.lastKey>0?d.held+step:0
 d.lastKey=input
 // A short tap should be a lane correction. Build lock with a held key;
 // unwind faster than turn-in and let the driver catch the rear promptly.
 d.steer=smooth(d.steer,input,!input?15:reversal?28+4*catching*d.drift:7.6+12*catching)
 d.pedal=smooth(d.pedal,Number(brake),brake?10:16)
 d.grip=smooth(d.grip,traction*(1-.19*deep),8)
 d.slide=smooth(d.slide,hb?clamp((.59-.15*clamp((16-v)/7,0,1)-Math.abs(slip))/.20,0,1):0,hb?32:10.6)
 d.cooldown=Math.max(0,d.cooldown-step)
 d.braking=!!(brake||hb)
 d.shift=Math.max(0,d.shift-step);d.fire=Math.max(0,d.fire-step)
 d.impact=Math.max(0,d.impact-step)
 if(!gas&&d.throttle>.92&&rpm>5150&&!d.shift)d.fire=.087
 d.throttle=smooth(d.throttle,gas&&!brake?Number(gas):0,gas?15:23)
 // Wheel speed outruns ground speed on loose mud, then catches up on lift.
 const wheelspin=mud?d.throttle**2*clamp(1-v/35+d.slide*.4,0,1)*(1-d.water*.72):0
 d.spin=smooth(d.spin,wheelspin,10)
 const shaft=v*4.48*60/(Math.PI*.76)
 if(!d.shift){
 if(rpm>6940&&gear<6&&gas&&!hb){gear++;d.shift=.155;d.fire=.092}
 else if(gear>1&&shaft*ratios[gear]<3990&&shaft*ratios[gear-1]<6480){gear--;d.shift=.14}
 }
 d.gear=gear
 d.rpm=smooth(rpm,clamp(Math.max(1040+1750*d.throttle,shaft*ratios[gear]+d.slide*430+820*d.spin),980,7500),d.shift?13:20)
 const torque=1-.000000021*(rpm-4650)**2
 const force=Math.min((10.3+2.4*clamp((v-7)/20,0,1))*d.grip,torque*ratios[gear]*6.9)*d.throttle*(d.shift>.045?.13:1)

 const fwd=v*Math.cos(slip),lat=-v*Math.sin(slip)
 const speed2=Math.max(v*v,1)
 const reach=.93+.62*clamp((d.held-.05)/.25,0,1)
 const curvature=Math.min(.191,16.5*d.grip/speed2)*reach
 // Taper only small steering corrections at speed. Full lock remains available.
 const precision=.72-.045*clamp((v-22)/16,0,1)*Math.abs(input)*(1-Math.abs(input))*4
 const response=d.steer*(precision+(1-precision)*Math.abs(d.steer))
 const turn=response*curvature
 const lead=clamp((turn*fwd-d.rate)*.126,-.078,.078)+response*.035*clamp(v/15,0,1)
 const steerHelp=catching*.11
 // A handbrake tap frees the rear. A held throttle can lengthen a
 // committed slide, while lifting and countersteering restore rear grip.
 const sliding=clamp((Math.abs(slip)-.08)/.15,0,1)
 const carry=(.60+.40*Math.abs(d.steer))*d.throttle*clamp((v-7)/10,0,1)*(1-.7*catching)
 d.drift=smooth(d.drift,Math.max(d.slide,sliding*carry*clamp(d.drift*2.8,0,1)),d.slide>d.drift?13:3.6+7*catching+4*(1-d.throttle))
 const loose=d.drift*(1-d.slide)*carry
 const lock=(.165*d.slide+.071*loose+steerHelp)*response*clamp(v/6,0,1)
 const rearSlip=Math.atan2(lat-d.rate*1.35,Math.max(3,fwd))
 // As the rear loses grip, unwind the front wheels. Ease the catch
 // during a handbrake pull so the driver can still initiate a slide.
 const catchBias=clamp(rearSlip,-.65,.65)*(.57-.46*d.slide-.23*loose)*clamp((Math.abs(rearSlip)-.075)*6,0,1)
 const rut=mud?(.48+.012*v)*(1+deep):0
 // Water drag acts against travel. Cap entry shocks so speed bleeds off over metres.
 const resistance=1.34+.00265*v*v+deep*v*.22+rut+d.water*Math.min(15,.027*v*v)
 // Reserve tire force for a sustained corner, but leave short corrections gentle.
 const loaded=Math.abs(response)*clamp((v-12)/12,0,1)
 const driveForce=force*(1-.26*loaded-.38*deep)*(1-.57*d.slide)
 let sumSide=0
 for(let i=0;i<4;i++){
  const front=i<2,z=front?1.35:-1.35,x=i%2?.938:-.938
  const along=fwd-d.rate*x,across=lat+z*d.rate
  const request=Math.atan2(turn*2.7,1-x*turn)+lead+lock+catchBias
  // Delay stability assist on a deliberate slide. Predict near-term yaw
  // before reaching the limit, retaining steering authority for the catch.
  const predicted=slip+d.rate*(.16-.03*d.drift)
  const help=clamp((Math.abs(predicted)-.21-.062*d.drift)/.29,0,1)
  const align=Math.atan2(across,Math.max(3.5,along))-(.105+.05*catching*d.drift)*Math.sign(predicted)
  const angle=front?clamp(request+(align-request)*help,-.72,.72):0
  d.wheels[i]=angle
  const c=Math.cos(angle),sn=Math.sin(angle)
  const slipAngle=Math.atan2(across*c-along*sn,Math.max(3.5,along*c+across*sn))
  const load=clamp(1+(front?.205:-.205)*d.load-.16*Math.sign(x)*d.roll,.57,1.48)
  const grip=(front?16.2:17.5)*load*d.grip*(1+.24*loaded*(1-d.slide))
  // Keep some cornering force available when braking or accelerating.
  const brakeDemand=d.pedal*(front?16.8:11.4)*(mud?.83:1)+(front?0:11.7*d.slide)
  // Rear-biased drive during breakaway consumes the rear friction
  // budget. When the driver lifts, the tires regain lateral authority.
  const split=front?1-.64*loose:1+.64*loose
  const longitudinal=clamp(driveForce*split-brakeDemand,-grip*.90,grip*.81)
  const lateralMax=Math.sqrt(Math.max(0,grip*grip-longitudinal*longitudinal))*(front?1:1-.64*d.slide-.235*loose)
  const falloff=front?0:.08*d.drift*clamp((Math.abs(slipAngle)-.13)/.28,0,1)
  const lateral=-lateralMax*(1-falloff)*Math.tanh(slipAngle*(front?11:13))
  d.side[i]=smooth(d.side[i],lateral,clamp(v/.29,45,100))
  const side=clamp(d.side[i],-lateralMax,lateralMax)
  const fy=(side*c+longitudinal*sn)*.25
  sumSide+=fy
  if(!d.airborne)push(fy*mass,(longitudinal*c-side*sn)*mass*.25,x,z)
 }
 // In the packed shoulder, the outside corner of the car reaches the
 // snow first. The spring acts along the road normal, not the car's axis.
 const edge=Math.sign(x),roadAngle=heading(s),relative=yaw-roadAngle
 const outward=edge*v*Math.sin(travel-roadAngle)
 const cornerReach=1.55*Math.abs(Math.sin(relative))
 const intrusion=clamp((Math.abs(x)+cornerReach-4.35)/1.15,0,1)
 const compression=deep*deep*(3-2*deep)
 const contactSpeed=Math.max(0,outward+edge*d.rate*1.35)
 const scraping=deep*clamp(v/9,0,1)
 d.scrape=smooth(d.scrape,scraping,deep?14:8)
 if(deep<.09){d.contact=0;d.approach=0}
 if(deep>0)d.approach=Math.max(d.approach,contactSpeed)
 // One impact per pass. A sustained scrape is not a fresh sound every frame.
 if(deep>.53&&d.contact!==edge&&d.approach>2.3&&v>4&&d.cooldown===0){
  d.contact=edge;d.cooldown=.32
  d.crashId++;d.crashSide=edge
  d.crashStrength=clamp((d.approach-1.5)/14,.08,1)
  d.impact=.045+.115*d.crashStrength
 }
 // A nose impact turns the car along the bank. Fade the torque when aiming
 // back onto the road, so steering away works instead of following a rail.
 if(intrusion>0&&v>1){
  const pull=clamp((edge*relative+.21)/.24,0,1)*(1-.72*clamp(-edge*d.steer,0,1))
  const gap=clamp(roadAngle-yaw-edge*0.032,-.7,.7)
  const torque=clamp(7.4*gap-1.25*d.rate,-2.05,2.05)*intrusion*pull*10*mass*.94
  push(torque,0,0,1);push(-torque,0,0,-1)
 }
 const closing=clamp(outward,0,13)
 // Separate grazing contact from a square hit using normal closing velocity.
 const wallAngle=clamp(closing/Math.max(v,1),0,1)
 const bank=clamp(compression*(19+closing*(10+Math.max(0,wallAngle-.25)*2)),0,80)
 if(bank>0){
  const normal=-edge*bank*mass
  push(normal*Math.cos(relative),normal*Math.sin(relative))
 }
 if(d.airborne)push(.00265*v*v*Math.sin(slip)*mass,-.00265*v*v*Math.cos(slip)*mass)
 else push(resistance*Math.sin(slip)*mass,(grade(s)*9.81-resistance*Math.cos(slip))*mass)
 if(d.boost>0){
  d.boost=Math.max(0,d.boost-step)
  if(!d.airborne&&!brake&&!hb)push(0,12*mass*clamp((53-v)/9,0,1))
 }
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
   const residual=Math.max(-Math.min(.75,d.approach*.075),normalSpeed-42*step)
   d.v=Math.hypot(along,residual)
   d.travel=tangent+wall*Math.atan2(residual,along)
   sync(d)
  }
 }
 // A flight tracks vertical motion in world space relative to the falling road.
 const speed=(s-d.s)/step
 d.landing*=Math.exp(-step*9)
 if(!circuit&&!d.airborne&&takeoff(d.s,s,speed)){
  d.airborne=true;d.vertical=-speed*grade(d.s-1)+Math.min(1.25,speed*.041);d.jumpId++;d.airTime=0
 }
 if(d.airborne){
  d.airTime+=step
  d.height+=roadDrop(d.s,s)+d.vertical*step-4.905*step*step
  d.vertical-=9.81*step
  d.slope=smooth(d.slope,clamp(-d.vertical/Math.max(speed,6),-.16,.23),6)
  if(d.height<=0){
   d.airborne=false;d.height=0
   d.landId++
   d.landing=clamp(-(d.vertical+speed*grade(s))/8,0,1)
   d.vertical=0
  }
 }else d.slope=smooth(d.slope,grade(s),32)
 d.pitch=grade(s)-d.slope
 d.s=s;d.x=x
}