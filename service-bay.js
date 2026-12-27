import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A separate display room lets the camera circle below the tree line, and
// keeps the mountain out of the rendering and reflection passes in the garage.
export function serviceBay(){
 const room=new T.Scene()
 room.background=new T.Color(0x131e2e)
 room.add(new T.HemisphereLight(0xeff6ff,0x91a2c7,1.02))
 const mat=(color,metalness=.35,roughness=.47)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const wall=mat(0x233247),dark=mat(0x0e1724),iron=mat(0x556572),paint=mat(0xfc531b)
 const lamp=new T.MeshBasicMaterial({color:new T.Color(3.4,4.4,5.8)})
 const ember=new T.MeshBasicMaterial({color:new T.Color(2,.23,.025)})
 const batches=new Map()
 function block(m,x,y,z,w,h,d,r=0){
  const g=new T.BoxGeometry(w,h,d)
  g.rotateY(r);g.translate(x,y,z)
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(g)
 }
 const floor=mat(0x374151,.28,.32)
 const ground=new T.Mesh(new T.PlaneGeometry(30,30),floor)
 ground.rotation.x=-Math.PI/2;ground.position.y=-.08;room.add(ground)
 for(let i=-7;i<=7;i++){
  block(dark,i*2,-.078,0,.013,.003,30);block(dark,0,-.078,i*2,30,.003,.013)
 }
 const base=new T.Mesh(new T.CylinderGeometry(3.25,3.3,.09,96),mat(0x526071,.38,.27))
 base.position.y=-.045;room.add(base)
 for(const [r,m,w] of [[3.13,ember,.022],[3,iron,.012],[2.85,dark,.025]]){
  const ring=new T.Mesh(new T.RingGeometry(r-w,r,112),m)
  ring.rotation.x=-Math.PI/2;ring.position.y=.002;room.add(ring)
 }
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32
  block(i%8?iron:paint,Math.sin(a)*2.92,.002,Math.cos(a)*2.92,.027,.003,i%8?.049:.132,a)
 }
 for(let k of [-1,1]){
  block(wall,0,3.9,k*12,28,8,.3)
  block(wall,k*12,3.9,0,.3,8,24)
  for(let j=-10;j<12;j+=4){
   block(dark,j,3.9,k*11.7,.32,8,.33)
   block(iron,k*11.7,3.9,j,.34,8,.32)
   block(lamp,j,3,k*11.48,.053,3.6,.05)
   block(lamp,k*11.48,3,j,.05,3.6,.053)
  }
  block(ember,k*11.42,.74,0,.05,.068,23)
  block(ember,0,.74,k*11.42,23,.068,.05)
  block(dark,k*6,1,k*7,4,2,1.4)
  block(paint,k*6,2,k*7,4.16,.11,1.53)
  for(let j=0;j<6;j++)block(iron,k*6,.28*j+.24,k*6.28,3.8,.045,.04)
  for(let j=-2;j<=2;j++){
   block(lamp,k*3.25,5.3,j*3,.27,.08,2.65)
   block(iron,k*3.25,5.4,j*3,.43,.13,2.9)
  }
 }
 block(dark,0,6,0,26,.12,26)
 for(const [material,parts] of batches)room.add(new T.Mesh(mergeGeometries(parts),material))
 for(const [x,y,z,c,intensity] of [[4,6,2,0xfff2e7,2.2],[-4,3,-4,0xe4f3ff,2.3],[2,1,-5,0xff8953,.84]]){
  const l=new T.DirectionalLight(c,intensity);l.position.set(x,y,z);room.add(l)
 }
 return room
}