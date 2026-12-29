import * as T from 'three'
import {climate} from './climate.mjs'

export function weather(scene,skyLight,sun,offset,seed){
 const {lerp}=T.MathUtils
 const tint=new T.Color(0xff944f),night=new T.Color(0x182d50),overcast=new T.Color(0x91a5b2)
 const sky=new T.Mesh(new T.SphereGeometry(1100,32,16),new T.ShaderMaterial({
  side:T.BackSide,transparent:true,depthWrite:false,
  uniforms:{dark:{value:0},haze:{value:0},gold:{value:0},moon:{value:new T.Vector3()}},
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform float dark,haze,gold;uniform vec3 moon;
   void main(){
    vec3 dir=normalize(ray);
    float y=clamp(dir.y,0.,1.);
    float horizon=exp(-5.*y);
    vec3 rgb=mix(vec3(.002,.006,.021),vec3(.037,.074,.14),horizon);
    vec3 cell=floor(dir*205.);
    float star=fract(sin(dot(cell,vec3(72.3,98.7,21.4)))*43758.);
    float r=length(fract(dir*205.)-.5);
    rgb+=smoothstep(.989,1.,star)*(1.-smoothstep(.12,.39,r))*smoothstep(.045,.22,y);
    float d=length(dir-moon);
    rgb+=vec3(.63,.79,1.)*(1.6*(1.-smoothstep(.019,.021,d))+.12*exp(-d*17.));
    rgb=mix(rgb,vec3(.85,.23,.068)*horizon+vec3(.047,.036,.13),gold);
    rgb=mix(rgb,mix(vec3(.19,.24,.29),vec3(.014,.025,.048),dark),haze);
    gl_FragColor=vec4(rgb,max(max(dark,haze),gold*.8));
   }`
 }))
 sky.renderOrder=-10
 scene.add(sky)
 const beams=[-1,1].map(side=>{
  const lamp=new T.SpotLight(0xfff4dc,0,83,.395,.76,1.18)
  scene.add(lamp,lamp.target)
  return {lamp,side}
 })
 return function update(time,nightStart,cam,car,snow,quality,asphalt){
  const {hour,height,daylight,twilight,wet,mist,lamps}=climate(time,nightStart,seed)
  const dark=1-daylight
  const angle=hour*Math.PI/12
  offset.set(-Math.sin(angle)*65,Math.max(12,Math.abs(height)*78),-34)
  sun.intensity*=daylight*(1-.82*mist)
  sun.color.lerp(tint,twilight)
  skyLight.intensity=lerp(asphalt?.18:.105,.78,daylight)*(1-.25*mist)
  skyLight.color.setHex(0xd0e6ff).lerp(night,dark*.62)
  scene.environmentIntensity=lerp(.047,.42,daylight)*(1-.48*mist)
  scene.backgroundIntensity*=1-.97*dark
  scene.fog.color.lerp(tint,twilight*.59).lerp(overcast,mist).lerp(night,dark)
  scene.fog.density=.00314*Math.max(1,220/quality.range)+.008*mist*mist+.001*dark
  sky.position.copy(cam.position)
  const u=sky.material.uniforms
  u.dark.value=dark;u.haze.value=mist;u.gold.value=twilight
  u.moon.value.set(Math.sin(angle),-height*.176,-1).normalize()
  for(const {lamp,side} of beams){
   lamp.intensity=lamps*(asphalt?172:105)
   lamp.position.set(.67*side,.84,-2.31).applyQuaternion(car.quaternion).add(car.position)
   lamp.target.position.set(2.4*side,-.35,-25).applyQuaternion(car.quaternion).add(car.position)
  }
  if(asphalt){
   asphalt.roughness=.92-.61*wet
   asphalt.color.setScalar(1-.38*wet)
  }
  snow.visible=wet>.002
  snow.geometry.setDrawRange(0,Math.floor(quality.flakes*wet))
  const uniforms=snow.material.uniforms
  uniforms.clock.value=time
  uniforms.rain.value=asphalt?1:0
  uniforms.wind.value=1.6*Math.sin(time*.21)*wet
  uniforms.light.value=1-.48*dark
 }
}
