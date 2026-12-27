import * as T from 'three'
import {scene,point} from './stage.js'
import {bottles} from './boost.mjs'

const tank=new T.Group()
const blue=new T.MeshBasicMaterial({color:0x00bcff})
const cap=new T.MeshStandardMaterial({color:0x10203d,metalness:.5})
const white=new T.MeshBasicMaterial({color:0xeaffff})
function cylinder(r,h,y,material){
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,16),material)
 mesh.position.y=y;tank.add(mesh)
}
cylinder(.32,.94,0,blue)
cylinder(.18,.22,.56,cap)
cylinder(.21,.07,.67,blue)
for(const k of [-1,1]){
 cylinder(.33,.086,k*.442,cap)
 cylinder(.334,.032,k*.35,white)
 const bolt=new T.Shape()
 bolt.moveTo(.11,.29);bolt.lineTo(-.16,-.034);bolt.lineTo(-.02,-.034)
 bolt.lineTo(-.1,-.29);bolt.lineTo(.17,.04);bolt.lineTo(.02,.04)
 const mesh=new T.Mesh(new T.ShapeGeometry(bolt),white)
 mesh.rotation.y=k===1?0:Math.PI;mesh.position.z=k*.327;tank.add(mesh)
}
const ring=new T.Mesh(new T.TorusGeometry(.67,.035,6,32),blue)
ring.rotation.x=Math.PI/2;ring.position.y=-.8;tank.add(ring)
const items=bottles.map(([s,x])=>{
 const obj=tank.clone()
 obj.position.copy(point(s,x))
 scene.add(obj)
 return {obj,s,y:obj.position.y}
})
export function pickups(d,time,run){
 for(const {obj,s,y} of items){
  obj.visible=run&&s>d.s&&s-d.s<145
  if(!obj.visible)continue
  obj.position.y=y+1.19+.19*Math.sin(time*3+s)
  obj.rotation.y=time*2
 }
}
