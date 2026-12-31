import * as T from 'three'
import {mud,coast,tunnel} from './maps.mjs'
import {climate} from './climate.mjs'

export function weather(scene,skyLight,sun,offset,seed,point){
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
 const volume=new T.CylinderGeometry(1,.038,1,18,1,true)
 volume.translate(0,.5,0);volume.rotateX(-Math.PI/2)
 const mistBeam=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,
  uniforms:{strength:{value:0}},
  vertexShader:`varying float falloff;
   void main(){
    falloff=pow(max(0.,1.-uv.y),2.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying float falloff;uniform float strength;
   void main(){gl_FragColor=vec4(.95,.85,.64,strength*falloff);}`
 })
 const beams=[-1,1].map(side=>{
  const lamp=new T.SpotLight(0xfff4dc,0,83,.395,.76,1.18)
  scene.add(lamp,lamp.target)
  const shaft=new T.Mesh(volume,mistBeam)
  scene.add(shaft)
  return {lamp,side,shaft}
 })
 let inside=0
 const tunnelLight=coast?new T.PointLight(0xffdeab,0,22,1.53):null
 if(tunnelLight)scene.add(tunnelLight)
 const aim=new T.Vector3(),direction=new T.Vector3()
 return function update(time,nightStart,cam,car,snow,quality,asphalt,d,markerMat,dt){
  let {hour,height,daylight,twilight,wet,mist,lamps}=climate(time,nightStart,seed)
  if(coast){wet*=.62;mist*=.58}
  if(mud){
   wet=.33+.67*wet;mist=.48+.52*mist
  }
  const underground=tunnel(d.s)
  const entering=underground||tunnel(d.s+14)
  inside=lerp(inside,entering?1:0,1-Math.exp(-dt*5.2))
  const dark=1-daylight
  markerMat.color.setScalar(.74+1.6*Math.max(inside,dark))
  const high=!!d.highBeams
  lamps=Math.max(lamps,inside,mist*.6,high?1:0)
  if(tunnelLight){
   tunnelLight.intensity=inside*(17+5*Math.cos(d.s*.785))
   tunnelLight.position.copy(car.position).add(direction.set(0,4,-5).applyQuaternion(car.quaternion))
  }
  const angle=hour*Math.PI/12
  offset.set(-Math.sin(angle)*65,Math.max(12,Math.abs(height)*78),-34)
  sun.intensity*=daylight*(1-.82*mist)*(1-.97*inside)
  sun.color.lerp(tint,Math.max(coast?.28:0,twilight))
  skyLight.intensity=lerp(asphalt?.285:.185,.78,daylight)*(1-.25*mist)*(1-.65*inside)
  skyLight.color.setHex(0xd0e6ff).lerp(night,dark*.48)
  scene.environmentIntensity=lerp(.081,.42,daylight)*(1-.45*mist)*(1-.68*inside)
  scene.backgroundIntensity*=(1-.97*dark)*(1-.3*inside)
  scene.fog.color.lerp(tint,twilight*.59).lerp(overcast,mist).lerp(night,dark)
  scene.fog.density=.00314*Math.max(1,220/quality.range)+.008*mist*mist+.001*dark
  sky.position.copy(cam.position)
  const u=sky.material.uniforms
  u.dark.value=dark;u.haze.value=mist;u.gold.value=twilight
  u.moon.value.set(Math.sin(angle),-height*.176,-1).normalize()
  const reach=high?53:28
  // Blend a small amount of road-grade lookahead into the beam aim over crests.
  aim.set(0,0,-reach).applyQuaternion(car.quaternion)
  const distance=high?122:78
  const grade=(point(d.s).y-point(d.s+reach).y)/reach
  const pitch=d.airborne?0:Math.max(-.07,Math.min(.07,grade+aim.y/reach))
  mistBeam.uniforms.strength.value=lamps*(.024+.105*mist+.035*wet)
  for(const {lamp,side,shaft} of beams){
   lamp.intensity=lamps*(asphalt?179:100)*(high?1.85:1)
   lamp.angle=high?.35:.475
   lamp.penumbra=.79
   lamp.distance=distance
   lamp.position.set(.67*side,.84,-2.31).applyQuaternion(car.quaternion).add(car.position)
   lamp.target.position.set((high?3.2:2.35)*side,-.13,-reach).applyQuaternion(car.quaternion).add(car.position)
   lamp.target.position.y-=pitch*reach*.32
   shaft.visible=lamps>.02&&(quality.ao>0||mist>.4)
   if(shaft.visible){
    shaft.position.copy(lamp.position);shaft.lookAt(lamp.target.position)
    shaft.rotateY(Math.PI)
    shaft.scale.set(high?2.4:2.05,1.45,high?17:11)
   }
  }
  if(asphalt){
   asphalt.roughness=mud?.98-.24*wet:.92-.61*wet*(1-inside)
   asphalt.color.setScalar(1-(mud?.13:.38)*wet*(1-inside))
  }
  snow.visible=wet>.002&&!underground
  snow.geometry.setDrawRange(0,Math.floor(quality.flakes*wet))
  const uniforms=snow.material.uniforms
  uniforms.clock.value=time
  uniforms.rain.value=asphalt?1:0
  uniforms.wind.value=1.6*Math.sin(time*.21)*wet
  uniforms.light.value=1-.48*dark
 }
}
