import * as T from 'three'
import {scene,V} from './stage.js'
export const car=new T.Group(),body=new T.Group(),wheels=[]
car.add(body);scene.add(car)
const paint=0xff4210,black=0x101523,glass=0x193249,white=0xf4f6fe
function box(c,x,y,z,w,h,d,r=0,parent=body){
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,metalness:.25,roughness:.36}))
 mesh.position.set(x,y,z);mesh.rotation.x=r;parent.add(mesh);return mesh
}
box(black,0,.38,0,1.95,.34,4.22)
box(paint,0,.71,0,1.96,.64,4.26)
box(glass,0,1.24,.18,1.76,.53,1.93)
box(glass,0,1.26,-.98,1.74,.066,.83,.71)
box(glass,0,1.25,1.33,1.74,.065,.7,-.84)
box(paint,0,1.545,.2,1.82,.09,1.95)
box(black,0,1.62,-.21,.7,.11,.43)
box(black,0,1.85,.84,.022,.6,.022,.38)
box(black,0,1.43,1.99,2.14,.095,.39,-.1)
box(black,0,.78,2.14,1.92,.28,.04)
box(black,0,.37,2.14,1.72,.23,.09)
box(black,0,.43,-2.14,1.24,.42,.05)
box(white,0,.73,2.17,.6,.16,.02)
for(let k of [-1,1]){
 box(white,k*.28,1.6,.2,.17,.01,1.93)
 box(white,k*.28,1.036,-1.72,.17,.01,.79)
 box(white,k*.28,1.036,1.86,.17,.01,.53)
 box(black,k*.89,1.28,.12,.05,.54,.12)
 box(paint,k*.89,1.28,1.06,.05,.54,.19)
 box(paint,k*.88,1.26,-.98,.072,.086,.85,.71)
 box(paint,k*.88,1.25,1.33,.09,.095,.7,-.84)
 box(black,k*.7,1.21,1.97,.063,.44,.21)
 box(black,k*1.05,1.44,1.99,.05,.23,.48)
 box(black,k*1.055,1.12,-.82,.26,.14,.19)
 box(black,k*.99,.48,0,.05,.19,2.1)
 box(white,k*.994,.799,0,.03,.41,2)
 for(let i=0;i<3;i++)box(black,k*1.012,.8,.42+i*.2,.035,.44,.105,.36)
 for(let j=0;j<3;j++)box(0xff1530,k*(.86-j*.156),.8,2.176,.12,.14,.04).material.emissive.setHex(0xff2222)
 box(white,k*.71,.8,-2.14,.45,.22,.065).material.emissive.setHex(0xfffabc)
 box(black,k*.64,.26,2.17,.24,.15,.21)
 for(let z of [-1.36,1.36]){
 box(paint,k*.94,.89,z,.29,.25,1.04)
 const wheel=new T.Group();wheel.position.set(k*.966,.39,z);wheels.push(wheel);car.add(wheel)
 for(let [radius,width,c] of [[.39,.32,black],[.267,.335,white],[.185,.345,black],[.073,.38,white]]){
 const m=new T.Mesh(new T.CylinderGeometry(radius,radius,width,24),new T.MeshStandardMaterial({color:c}))
 m.rotation.z=Math.PI/2;wheel.add(m)
 }
 for(let j=0;j<5;j++)box(white,0,0,0,.36,.041,.49,j*.628,wheel)
 }
}
const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x071429,transparent:true,opacity:.58}))
shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.36,2.65,1);shadow.position.y=.03;car.add(shadow)
export const ghost=car.clone()
ghost.traverse(m=>{if(m.material)m.material=new T.MeshBasicMaterial({transparent:true,color:0x71edff,opacity:.19,depthWrite:false})})
scene.add(ghost);ghost.visible=false
const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xe0f4ff,transparent:true,opacity:.58}),100)
scene.add(dust);dust.frustumCulled=false
const particles=Array.from({length:100},()=>({p:new T.Object3D(),v:V(),life:0}))
export function spray(dt,v,slip){
 for(const [i,a] of particles.entries()){
 a.life-=dt
 if(a.life<=0&&v>4){
 a.life=Math.random()*.45
 a.p.position.copy(car.localToWorld(V(i%2?.99:-.99,.14,1.65)))
 a.v.set(Math.random()*4-2,Math.random()*(1.3+slip*.55),1)
 }
 a.p.position.addScaledVector(a.v,dt)
 a.p.scale.setScalar(Math.max(0,a.life)*(.18+slip*.086))
 a.p.updateMatrix();dust.setMatrixAt(i,a.p.matrix)
 }
 dust.instanceMatrix.needsUpdate=true
}
