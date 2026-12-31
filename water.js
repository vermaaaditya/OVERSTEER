import * as T from 'three'
import {depth,lakeCenter} from './maps.mjs'

// The entire crossing occupies one bounded planar reflection. Its world-space
// plane remains flat for the mirror pass. Shallow ripples move only the vertices
// seen by the driver, with matching normal distortion in the reflected image.
export function ford(lake,normalMap,point,heading){
 const shader=lake.material
 const driver=new T.Vector3(),wake=new T.Vector4()
 Object.assign(shader.uniforms,{
  clock:{value:0},grain:{value:normalMap},wake:{value:wake},ambient:{value:1}
 })
 shader.transparent=true
 shader.depthWrite=false
 shader.vertexShader=`uniform float clock;
 uniform vec4 wake;
 varying vec2 water;
 varying float foam;
 `+shader.vertexShader.replace('gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );',`
  water=position.xy;
  vec2 d=water-wake.xy;
  float trail=abs(abs(d.x)-1.14+min(0.,d.y-1.4)*.39);
  float arms=exp(-trail*trail*6.)*smoothstep(-10.,-1.,d.y)*(1.-smoothstep(.9,2.,d.y));
  float bow=exp(-5.*pow(abs(d.y-2.+.2*d.x*d.x),2.))*(1.-smoothstep(.7,1.3,abs(d.x)));
  foam=wake.z*max(arms,bow);
  float ripple=sin(position.x*1.7+clock*2.3)*cos(position.y*2.3-clock);
  vec3 displaced=position+vec3(0.,0.,foam*.14+ripple*.017);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(displaced,1.);
 `)
 shader.fragmentShader=`uniform sampler2D grain;
 uniform float clock,ambient;
 varying vec2 water;
 varying float foam;
 `+shader.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
  vec2 n=texture2D(grain,water*.055+vec2(clock*.019,clock*.008)).xy-.5;
  vec4 base=texture2D(tDiffuse,vUv.xy/vUv.w+n*(.026+foam*.1));
 `).replace('vec4( blendOverlay( base.rgb, color ), 1.0 )',`
  vec4(base.rgb*.49+ambient*(vec3(.034,.105,.085)+foam*.6),.8*(1.-smoothstep(58.,60.,abs(water.y))))`)
 lake.rotation.order='YXZ'
 lake.rotation.x=-Math.PI/2
 return (car,d,time,brightness)=>{
  const center=lakeCenter(d.s)
  lake.visible=Math.abs(d.s-center)<320
  if(!lake.visible)return
  lake.position.copy(point(center));lake.position.y+=depth(center)+.003
  lake.rotation.y=-heading(center)
  lake.updateMatrixWorld()
  driver.copy(car.position)
  lake.worldToLocal(driver)
  wake.set(driver.x,driver.y,Math.min(1,d.v/12)*Math.min(1,depth(d.s)*8),0)
  shader.uniforms.clock.value=time
  shader.uniforms.ambient.value=.16+.84*brightness
 }
}

// Two differently scaled ripple fields move in opposite directions. A single
// ocean draw follows the floating origin without sliding the texture.
export function ocean(scene,normalMap){
 const water=new T.Mesh(new T.PlaneGeometry(1000,1000),new T.ShaderMaterial({
  uniforms:{surface:{value:normalMap},clock:{value:0},sunlight:{value:1},horizon:{value:scene.fog.color}},
  vertexShader:`varying vec3 world;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   world=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,
  fragmentShader:`uniform float clock,sunlight;
  uniform sampler2D surface;
  uniform vec3 horizon;
  varying vec3 world;
  void main(){
   vec2 p=world.xz;
   float a=texture2D(surface,p*vec2(.015,.038)+clock*vec2(.017,.009)).x;
   float b=texture2D(surface,p*vec2(.007,.013)-clock*vec2(.009,.012)).y;
   float froth=smoothstep(1.23,1.5,a+b);
   float distanceToEye=length(world-cameraPosition);
   vec3 sea=mix(vec3(.012,.35,.4),vec3(.012,.122,.246),smoothstep(22.,110.,distanceToEye));
   float spec=pow(max(0.,sin(p.x*.084+clock*.88+a*3.+b)*.5+.5),18.);
   vec3 c=sea*(.47+.51*(a+b))+vec3(.34,.62,.73)*(froth+.085*spec);
   gl_FragColor=vec4(mix(c*(.095+sunlight),horizon,smoothstep(45.,380.,distanceToEye)),1.);
  }`
 }))
 water.rotation.x=-Math.PI/2
 scene.add(water)
 return (position,time,brightness)=>{
  water.position.copy(position);water.position.y-=13
  water.material.uniforms.clock.value=time
  water.material.uniforms.sunlight.value=brightness
 }
}
