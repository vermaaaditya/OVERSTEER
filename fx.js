import * as T from 'three'
import {scene,V,cam} from './stage.js'
import {car} from './car.js'
import {surface} from './physics.mjs'
const n=340,positions=new Float32Array(n*3),state=new Float32Array(n*3)
const g=new T.BufferGeometry()
g.setAttribute('position',new T.BufferAttribute(positions,3))
g.setAttribute('state',new T.BufferAttribute(state,3))
const cloud=new T.Points(g,new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`attribute vec3 state;varying vec2 alpha;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;gl_PointSize=clamp(state.x*690./max(.2,-p.z),1.,146.);
 alpha=state.yz;
 }`,
 fragmentShader:`varying vec2 alpha;
 void main(){
 vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;
 float a=pow(1.-r,1.9);
 if(alpha.y>.5&&alpha.y<1.5){
 // Integrate density through the spherical smoke puff.
 float len=sqrt(1.-r);float od=0.;
 for(int j=0;j<7;j++){
 float z=(float(j)/3.-1.)*len;
 od+=(1.-r-z*z)*(.78+.22*sin(dot(p,vec2(13.,21.))+z*7.));
 }
 a=1.-exp(-od*len*.52);
 }
 vec3 tint=alpha.y<.5?vec3(.82,.91,1.):alpha.y<1.5?vec3(.37,.38,.4):
           alpha.y<2.5?vec3(.143,.071,.035):vec3(.56,.84,.89);
 if(alpha.y>1.5&&alpha.y<2.5)a=1.-smoothstep(.48,1.,r);
 gl_FragColor=vec4(tint,alpha.x*a);
 }`
}))
cloud.visible=false;cloud.frustumCulled=false;scene.add(cloud)
const list=Array.from({length:n},()=>({p:V(),v:V(),life:0}))
const proj=new T.Matrix4(),clip=new T.Frustum(),particle=new T.Sphere()
let lastId=0,lastLanding=0
export function clearSpray(){lastId=lastLanding=0;cloud.visible=false;for(const a of list)a.life=0}
export function spray(dt,d,type=surface(d.s)){
 const water=type==='water',mud=type==='mud',smoke=type==='asphalt'
 const kind=water?3:mud?2:smoke?1:0
 const landing=d.landId!==lastLanding&&d.landId?d.landing:0
 lastLanding=d.landId
 car.updateWorldMatrix(true,false)
 if(d.impact>0&&d.crashId>0&&lastId!==d.crashId){
  for(let i=0;i<18+52*d.crashStrength;i++){
   const a=list[n-i-1],k=d.crashSide
   a.kind=kind
   a.max=a.life=.22+Math.random()*.44
   a.p.set(1.02*k,.21,-1.5+Math.random()*2.8).applyMatrix4(car.matrixWorld)
   a.v.set(-k*(.4+Math.random()*2.5),1+Math.random()*3,Math.random()*3).applyQuaternion(car.quaternion)
   a.size=.15+Math.random()*.75
  }
 }
 lastId=d.crashId
 let active=0
 cam.updateMatrixWorld();clip.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const slip=Math.abs(d.yaw-d.travel)*d.v
 const strength=Math.min(1,.055+d.slide*.62+slip*.12+(Math.abs(d.x)>4.7?.5:0)
  +d.spin*.45+Math.sqrt(d.water)*Math.min(d.v/16,1)+landing)
 let spawn=d.airborne?0:dt*(70+strength*510)+landing*46
 for(let i=0;i<n;i++){
 const a=list[i],k=i%2?1:-1
 a.life-=dt
 if(a.life<=0&&spawn-->0&&d.v>3&&(!smoke||strength>.28)){
 a.kind=kind
 a.max=a.life=(.24+Math.random()*.4)*(smoke?2:1)
 // Water starts at the lake surface; bow spray originates on the front bumper.
 const bow=water&&i%4>=2
 a.p.set(.94*k,water?.04+d.water*.33:.105,i%4<2?1.57:bow?-2.12:-1.15).applyMatrix4(car.matrixWorld)
 const outward=water?1.3+Math.random()*strength*4.1:Math.random()*2
 a.v.set(k*outward,Math.random()*(1.3+strength*4),bow?-d.v*.43:1.7).applyQuaternion(car.quaternion)
 a.size=water?.08+Math.random()*.56:mud?.035+Math.random()*.21:smoke?2.2:i%3?strength*.92+.19:.063
 }
 if(a.life<=0)continue
 const f=a.life/a.max
 a.v.y-=dt*(a.kind===1?-1.2:a.kind>=2?9.81:5.5);a.p.addScaledVector(a.v,dt);particle.center.copy(a.p);particle.radius=a.size
 if(!clip.intersectsSphere(particle))continue
 const j=active++*3;a.p.toArray(positions,j)
 state[j]=a.size*(a.kind===2?.7:1.2-f);state[j+1]=f*(a.kind===1?.43:.82);state[j+2]=a.kind
 }
 cloud.visible=active>0;g.setDrawRange(0,active)
 if(!active)return
 for(const attribute of [g.attributes.position,g.attributes.state]){
  attribute.clearUpdateRanges();attribute.addUpdateRange(0,active*3);attribute.needsUpdate=true
 }
}