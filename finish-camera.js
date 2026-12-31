import {Vector3,MathUtils} from 'three'
import {point} from './stage.js'
import {heading,grade} from './physics.mjs'
const {smoothstep,lerp}=MathUtils
// Render-only coast. Neither the simulation nor the leaderboard sees this pose.
export function captureFinish(cam,car,d,velocity,reduced){
 const from=cam.position.clone(),rotation=cam.quaternion.clone(),lens=cam.fov
 const original=car.position.clone(),yaw=car.rotation.y,pose=car.quaternion.clone()
 const start=from.clone().sub(original)
 const velocity0=velocity.clone().clampLength(0,60)
 const speed=Math.min(55,d.v)
 let t=0,travelled=0
 const state={...d,wheels:[...d.wheels],boost:0,fire:0}
 function advance(dt,skip){
  const previous=t
  t=skip||reduced?Math.max(6,t):t+dt
  const coast=(1-smoothstep(t,.05,1.65)*.88)*(1-smoothstep(t,1.65,4.45))
  state.v=speed*coast
  travelled=Math.min(36,travelled+state.v*dt)
  const s=state.s=d.s+travelled,straight=smoothstep(t,0,1.9)
  state.x=d.x*(1-straight);state.rpm=lerp(d.rpm,1100,smoothstep(t,0,3))
  state.braking=t>.45&&t<3.3;state.throttle=0;state.pedal=0
  for(const k of ['slide','impact','load','roll','drift','landing'])state[k]=d[k]*(1-straight)
  d.wheels.forEach((w,i)=>state.wheels[i]=w*(1-straight))
  state.yaw=heading(s);state.travel=state.yaw
  car.position.copy(point(s,state.x,.012+d.height*(1-straight)))
  car.quaternion.copy(pose)
  if(straight>0){
   const q=pose.clone()
   car.rotation.set(-grade(s),-state.yaw,0,'YXZ')
   car.quaternion.copy(q.slerp(car.quaternion,straight))
  }
  if(previous===0&&!skip&&!reduced)car.position.lerp(original,1-smoothstep(t,0,.15))
  const portrait=cam.aspect<1
  const release=smoothstep(t,.03,1.5),pass=smoothstep(t,1.5,4.5)
  const side=start.x*Math.cos(yaw)-start.z*Math.sin(yaw)>1?1:-1
  const angle=car.rotation.y+side*(.72+1.93*pass+(reduced?0:.12*Math.sin(Math.max(0,t-4.5)*.48)))
  const offset=new Vector3(Math.sin(angle),0,Math.cos(angle))
  const radius=lerp(7.5,portrait?9:8.4,pass)
  const end=car.position.clone().addScaledVector(offset,radius)
  end.y+=lerp(2,1.28,pass)+.9*Math.sin(Math.PI*pass)
  // Start with the last driving velocity, then follow the coasting chassis.
  const follow=car.position.clone().add(start)
  const lead=from.clone().addScaledVector(velocity0,Math.min(t,.18))
  cam.position.copy(lead.lerp(follow,smoothstep(t,0,.37))).lerp(end,release)
  // Lift the side pass above barriers and banked terrain.
  if(release>.05){
   const rel=cam.position.clone().sub(car.position)
   const across=rel.x*Math.cos(state.yaw)+rel.z*Math.sin(state.yaw)+state.x
   const along=rel.x*Math.sin(state.yaw)-rel.z*Math.cos(state.yaw)
   cam.position.y=Math.max(cam.position.y,point(s+along).y+1.05+Math.max(0,Math.abs(across)-4)*.45)
  }
  const frame=smoothstep(t,3.35,4.75)
  const aim=car.position.clone().add(new Vector3(portrait?0:-offset.z*2.1*frame,.86+(portrait?2.35*frame:0),portrait?0:offset.x*2.1*frame))
  cam.lookAt(aim)
  cam.quaternion.slerp(rotation,1-smoothstep(t,0,1.2))
  cam.fov=lerp(lens,portrait?Math.max(57,2*Math.atan(.38/cam.aspect)*180/Math.PI):Math.max(39,72/cam.aspect),smoothstep(t,0,4.4))
  cam.updateProjectionMatrix()
  return state
 }
 return {advance,get elapsed(){return t}}
}
