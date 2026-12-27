import snowDisc from './models/snow-disc.json'
import wingFin from './models/wing-fin.json'

// Sculta exports Z-up millimetres. Bake only the meshes into the web build.
function sculpted({v,idx}){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setIndex(idx)
 const flat=g.toNonIndexed()
 flat.scale(.001,.001,.001)
 flat.computeVertexNormals()
 return flat
}
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {scene,V,reflections} from './stage.js'
import {normalMap} from './snow.js'
export const car=new T.Group(),body=new T.Group(),wheels=[]
const shell=new T.Group()
scene.add(car);car.add(body);body.add(shell)
const standard=(color,metalness=.15,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness})
const paint=new T.MeshPhysicalMaterial({color:0xf54213,clearcoat:1,clearcoatRoughness:.11,metalness:.52,roughness:.21,envMap:reflections})
const black=standard(0x10131a),silver=standard(0xa9aab1,.79,.26),dark=standard(0x272b31,.62),white=standard(0xf4f4ee)
const glass=standard(0x263646,.8,.115);glass.envMap=reflections
const rear=standard(0xc70402),front=standard(0xf1fcff)
rear.emissive.setHex(0xff0800);front.emissive.setHex(0xccedff);front.emissiveIntensity=3
const rubber=standard(0x17191e,0,.78);rubber.normalMap=normalMap
function part(g,m,parent,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);o.castShadow=o.receiveShadow=true;return o
}
function box(m,x,y,z,w,h,d,r=0,parent=shell){
 const o=part(new RoundedBoxGeometry(w,h,d,1,Math.min(.034,w*.3,h*.3,d*.3)),m,parent,x,y,z)
 o.rotation.x=r;return o
}
function pipe(m,parent,a,b,r){
 const p=V(...a),q=V(...b)
 const o=part(new T.CylinderGeometry(r,r,p.distanceTo(q),10),m,parent)
 o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(V(0,1,0),q.sub(p).normalize())
 return o
}
// Cross-sections at each station run from the sill through the shoulder to the roof.
function panel(sections,m){
 const pts=[],idx=[]
 for(let [z,w,b,t,r] of sections){
 const contour=[[-w*.94,b],[-w,b+.063],[-w*.99,t-.14],[-r-.048,t-.027],[-r,t],[0,t+.018],[r,t],[r+.048,t-.027],[w*.99,t-.14],[w,b+.063],[w*.94,b]]
 for(let [x,y] of contour)pts.push(x,y,z)
 }
 const count=11
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<11;j++){
 const a=i*count+j,b=i*count+(j+1)%count
 idx.push(a,a+count,b,b,a+count,b+count)
 }
 for(let j=1,last=pts.length/3-11;j<10;j++)idx.push(0,j,j+1,last,last+j+1,last+j)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
 part(g,m,shell)
}
panel([[-2.13,.84,.34,.76,.65],[-1.93,.95,.3,.89,.79],[-1.41,.96,.29,.97,.81],[-.96,.94,.3,1,.77],[.32,.94,.32,1.01,.78],[1.34,.98,.36,1.09,.82],[1.92,.94,.38,1.08,.8],[2.1,.85,.42,.98,.78]],paint)
panel([[-1.17,.85,.8,1.01,.71],[-.44,.79,.88,1.472,.65],[-.18,.78,.88,1.512,.65],[.88,.8,.91,1.51,.66],[1.18,.815,.91,1.46,.68],[1.84,.857,.89,1.085,.77]],glass)
box(paint,0,1.51,.36,1.38,.068,1.57)
box(black,0,1.56,-.06,.58,.1,.44)
box(paint,0,1.595,-.045,.62,.046,.47)
box(black,0,.281,0,1.84,.17,4.12)
box(black,0,.414,2.057,1.79,.24,.154)
box(black,0,.76,2.106,1.66,.177,.049)
box(black,0,.55,-2.11,1.15,.37,.112)
box(white,0,.581,2.14,.48,.104,.02)
for(let i=-4;i<=4;i++)box(dark,i*.112,.55,-2.171,.015,.35,.019)
for(let i=-3;i<=3;i++)box(black,i*.135,.259,2.049,.023,.15,.31)
// Vector decals stay crisp while the garage changes the paint beneath them.
function badge(label,maker){
 const cv=document.createElement('canvas')
 cv.width=512;cv.height=256
 const ctx=cv.getContext('2d')
 ctx.fillStyle='#0a1320';ctx.fillRect(0,0,512,256)
 if(!maker){
 ctx.fillStyle='#f9fcff';ctx.fillRect(5,5,502,246)
 ctx.fillStyle='#101a27';ctx.font='italic 1000 196px Arial';ctx.fillText(label,23,193)
 ctx.fillRect(288,0,224,256)
 ctx.fillStyle='#d5ecff';ctx.font='bold italic 32px Arial';ctx.fillText('FROSTPEAK',294,135)
 ctx.fillStyle='#ff5422';ctx.fillRect(304,152,180,11)
 }else{
 ctx.fillStyle='#f2f6fa';ctx.font='bold italic 206px Arial';ctx.fillText(label,18,206,476)
 }
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshStandardMaterial({map:t,roughness:.32})
}
const raceNumber=badge('04',false)
for(let k of [-1,1]){
 const door=part(new T.PlaneGeometry(.73,.345),raceNumber,shell,.944*k,.657,-.23)
 door.rotation.y=k*Math.PI/2
 for(let j=0;j<3;j++)box(j===1?white:black,k*.967,.622,.351+j*.141,.021,.481,.088,.37)
 box(dark,k*.946,.652,.247,.019,.51,.009)
}
part(new T.PlaneGeometry(.562,.127),badge('R4  •  04',true),shell,0,.577,2.155)
pipe(black,shell,[0,1.542,.93],[0,1.95,1.1],.011)
const wing=new T.Group(),kit=new T.Group()
body.add(wing,kit)
const blade=box(black,0,1.57,1.9,2.03,.063,.38,-.09,wing)
box(paint,0,1.595,2.05,2.04,.045,.08,0,wing)
const discGeometry=sculpted(snowDisc),finGeometry=sculpted(wingFin)
const bronze=standard(0xe6a353,.62,.28)
const rimSets=[],snowBands=[],exhaust=new T.Group()
car.add(exhaust)
const flame=new T.MeshBasicMaterial({color:new T.Color(9,1.4,.12)})
for(let k of [-1,1]){
 pipe(paint,shell,[.848*k,.97,-1.18],[.68*k,1.49,-.42],.042)
 pipe(paint,shell,[.84*k,1.045,1.85],[.692*k,1.46,1.14],.064)
 pipe(black,shell,[.92*k,.96,.35],[.75*k,1.495,.35],.047)
 pipe(black,shell,[.82*k,.94,-1.02],[1.049*k,1.07,-.77],.023)
 box(paint,k*1.024,1.084,-.78,.208,.114,.156)
 box(glass,k*1.024,1.084,-.698,.174,.082,.015)
 box(black,k*.937,.865,.24,.036,.047,.198)
 box(black,k*.957,.3,0,.116,.132,1.96)
 box(paint,k*1.014,.205,0,.141,.091,1.94,0,kit)
 box(black,k*.71,1.28,1.827,.07,.59,.121,.32,wing)
 part(finGeometry,black,wing,k*1.006,1.57,1.92).rotation.y=-Math.PI/2
 box(black,k*.64,.775,-2.117,.423,.152,.078)
 box(front,k*.64,.79,-2.159,.361,.051,.036)
 for(let j=0;j<4;j++)box(black,k*.475,.965-j*.011,-1.36-j*.104,.31,.024,.066,.14)
 box(black,k*.63,.756,2.108,.495,.217,.084)
 for(let j=0;j<2;j++)box(rear,k*.638,.72+j*.08,2.152,.404,.033,.022)
 box(rear,k*.828,.76,2.153,.047,.112,.02)
 pipe(silver,shell,[k*.61,.353,1.98],[k*.61,.353,2.2],.083)
 pipe(black,shell,[k*.61,.353,2.185],[k*.61,.353,2.206],.062)
 part(new T.ConeGeometry(.076,.41,12),flame,exhaust,k*.61,.353,2.37).rotation.x=Math.PI/2
 for(let z of [-1.35,1.35]){
 const arch=part(new T.TorusGeometry(.437,.072,9,32,Math.PI),paint,shell,k*.967,.397,z)
 arch.rotation.y=Math.PI/2
 box(black,k*.948,.252,z+.444,.265,.319,.04,-.13)
 // The geometry loop is side-first, while physics and GLBs use FL, FR, RL, RR.
 const index=(z>0?2:0)+(k>0?1:0)
 const wheel=new T.Group()
 wheel.name=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'][index]
 car.add(wheel);wheels[index]=wheel;wheel.position.set(k*.938,.373,z)
 function disk(m,r,depth,offset=0,parent=wheel){
 const o=part(new T.CylinderGeometry(r,r,depth,36),m,parent,offset*k)
 o.rotation.z=Math.PI/2;return o
 }
 disk(rubber,.373,.272)
 disk(black,.283,.279)
 disk(silver,.235,.287)
 disk(dark,.194,.294)
 const variants=[]
 for(let i=0;i<3;i++){
 const group=new T.Group();wheel.add(group);variants.push(group)
 const m=[white,silver,black][i],n=[6,10,5][i]
 for(let j=0;j<n;j++)box(m,k*.158,0,0,.033,[.047,.023,.08][i],.47,j*Math.PI/n,group)
 const ring=part(new T.TorusGeometry(.233,.014,7,36),m,group,k*.161)
 ring.rotation.y=Math.PI/2
 }
 const winter=new T.Group()
 wheel.add(winter);variants.push(winter)
 part(discGeometry,bronze,winter,k*.162).rotation.y=k*Math.PI/2
 const lip=part(new T.TorusGeometry(.229,.012,6,40),bronze,winter,k*.167)
 lip.rotation.y=Math.PI/2
 rimSets.push(variants)
 disk(dark,.066,.351)
 const band=part(new T.TorusGeometry(.348,.022,6,46),standard(0xc4d6dd),wheel,k*.134)
 band.rotation.y=Math.PI/2;band.material.transparent=true;band.material.alphaMap=normalMap
 snowBands.push(band)
 }
}
box(black,0,.174,-2.035,2.046,.09,.375,0,kit)
box(black,0,.177,2,2.035,.089,.32,0,kit)
// The outer tire casts the wheel shadow. Internal spokes and hubs do not.
for(const w of wheels)w.traverse(o=>{if(o.isMesh&&o.material!==rubber)o.castShadow=false})
const flash=new T.PointLight(0xff5510,2.8,2)
flash.position.set(0,.38,2.62);car.add(flash);flash.intensity=0;exhaust.visible=false
const pad=document.createElement('canvas');pad.width=pad.height=128
const context=pad.getContext('2d'),gradient=context.createRadialGradient(64,64,18,64,64,64)
gradient.addColorStop(0,'#000');gradient.addColorStop(.67,'#000a');gradient.addColorStop(1,'#0000')
context.fillStyle=gradient;context.fillRect(0,0,128,128)
const shade=part(new T.PlaneGeometry(3.39,6.01),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false}),car,0,.026)
shade.rotation.x=-Math.PI/2;shade.castShadow=false
// Batch rigid parts within each independently movable assembly. Keep materials
// separate so the garage can change paint, rim sets, body kit and spoiler.
function bakeParts(assembly){
 const batches=new Map()
 for(const part of assembly.children){
  if(!part.isMesh||part.material.transparent)continue
  const material=part.material
  if(!batches.has(material))batches.set(material,[])
  batches.get(material).push(part)
 }
 for(const [material,parts] of batches){
  if(parts.length<2)continue
  const buffers=parts.map(part=>{
   part.updateMatrix()
   const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()
   if(!g.hasAttribute('uv'))g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*g.attributes.position.count),2))
   return g.applyMatrix4(part.matrix)
  })
  const joined=new T.Mesh(mergeGeometries(buffers),material)
  joined.castShadow=joined.receiveShadow=true
  assembly.remove(...parts);assembly.add(joined)
 }
}
for(const group of [shell,wing,kit,...wheels,...rimSets.flat()])bakeParts(group)
const ghostParts=shell.children.map(m=>{
 m.updateMatrix()
 const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 g.deleteAttribute('uv');g.deleteAttribute('normal')
 return g.applyMatrix4(m.matrix)
})
export const ghost=new T.Mesh(mergeGeometries(ghostParts),new T.MeshBasicMaterial({transparent:true,color:0x71edff,opacity:.18,depthWrite:false}))
ghost.visible=false;scene.add(ghost)
let imported,custom
export function configure(c){
 custom=c;paint.color.set(c.paint)
 wing.visible=c.wing>0;wing.scale.set(c.wing===2?1.08:.91,c.wing===2?1:.78,1)
 kit.visible=c.kit>0;kit.scale.x=c.kit===2?1.092:1
 rimSets.forEach(a=>a.forEach((m,i)=>m.visible=c.rim===i))
 if(imported){wing.visible=!imported.getObjectByName("Spoiler")&&c.wing>0;kit.visible=!imported.getObjectByName("Bodykit")&&c.kit>0;imported.traverse(m=>{
 if(m.isMesh&&/paint/i.test(m.material.name))m.material.color.set(c.paint)
 if(/^Spoiler/i.test(m.name))m.visible=c.wing>0
 if(/^Bodykit/i.test(m.name))m.visible=c.kit>0
 })}
}
export async function importCar(file){
 const manager=new T.LoadingManager();manager.setURLModifier(uri=>{if(!/^(data:|blob:)/.test(uri))throw Error("Embed all textures inside your GLB.");return uri})
 const gltf=await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'')
 const model=gltf.scene
 const parts=['FL','FR','RL','RR'].map(id=>model.getObjectByName('Wheel_'+id))
 if(parts.some(p=>!p))throw Error('Name wheels Wheel_FL, Wheel_FR, Wheel_RL and Wheel_RR.')
 if(imported)body.remove(imported)
 imported=model;body.add(model);shell.visible=false
 model.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
 model.updateMatrixWorld()
 parts.forEach((p,i)=>{
 const w=wheels[i]
 w.children.forEach(o=>o.visible=false)
 p.removeFromParent();w.add(p);p.position.setScalar(0)
 })
 configure(custom)
}
let coat=0
export function animateCar(d,dt){
 rear.emissiveIntensity=d.braking?6:1.3
 exhaust.visible=d.fire>0;flash.intensity=exhaust.visible?2.8:0
 body.rotation.z=d.roll*.062
 body.rotation.x=-d.load*.055
 body.position.y=Math.sin(d.s*3)*.003+d.impact*.12
 coat=T.MathUtils.lerp(coat,Math.min(1,d.v*.038+d.slide),1-Math.exp(-dt*1.25))
 snowBands.forEach(m=>m.material.opacity=coat)
 for(const [index,w] of wheels.entries()){
 w.rotation.order='YXZ'
 w.rotation.x-=d.v*dt/.373*(w.position.z>0?1-d.slide*.91:1)
 w.rotation.y=-d.wheels[index]
 }
}
