import {expedition} from './expedition.js'
import chassisShape from './models/r4-chassis.json'
import {greenhouse,sweep,tyre} from './aero-body.js'
import {mud,depth} from './maps.mjs'
import bonnetShape from './models/r4-bonnet.json'
import archShape from './models/r4-arch.json'
import snowDisc from './models/snow-disc.json'
import wingFin from './models/wing-fin.json'

// Sculta exports Z-up millimetres. Bake only the meshes into the web build.
function sculpted({v,idx},smooth=false){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setIndex(idx)
 g.scale(.001,.001,.001)
 if(smooth)return toCreasedNormals(g,.95)
 const flat=g.toNonIndexed()
 flat.computeVertexNormals()
 return flat
}
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {scene,V,reflections} from './stage.js'
import {normalMap} from './snow.js'
export const car=new T.Group(),body=new T.Group(),wheels=[]
const shell=new T.Group()
scene.add(car);car.add(body);body.add(shell)
const standard=(color,metalness=.15,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness})
const paint=new T.MeshPhysicalMaterial({color:0xf54213,clearcoat:1,clearcoatRoughness:.11,metalness:.52,roughness:.21})
// Paint contamination is evaluated in panel space so the splatters follow
// the chassis. Share one uniform across the shell, skirts and arch flares.
const residue={value:new T.Vector2()}
// Three's general PMREM path rebuilds a 256px GGX convolution for every
// 64px moving probe. Use the probe's native mip chain for glossy highlights,
// keeping the full scene PMREM for diffuse lighting and rough surface dirt.
function liveReflections(shader){
 shader.uniforms.bodyProbe={value:reflections}
 const lighting=T.ShaderChunk.envmap_physical_pars_fragment.replace(
  'textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )',
  'textureLod( bodyProbe, reflectVec, log2(1.0 + 63.0 * roughness * roughness) )'
 )
 shader.fragmentShader='uniform samplerCube bodyProbe;\n'+shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>',lighting)
}
paint.onBeforeCompile=shader=>{
 liveReflections(shader)
 shader.uniforms.residue=residue
 shader.vertexShader='varying vec3 panelPos;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panelPos=position;')
 shader.fragmentShader='varying vec3 panelPos; uniform vec2 residue;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  float reach=1.-smoothstep(.22,.87,panelPos.y);
  float exposure=smoothstep(.75,.91,abs(panelPos.x))+.6*smoothstep(1.85,2.08,panelPos.z);
  vec3 spot=fract(floor(panelPos*88.)*vec3(.057,.097,.114));
  float fleck=fract(dot(spot.yzx,spot.zxy)*39.);
  float dirt=residue.x*min(1.,reach*exposure)*smoothstep(.075,.58,fleck);
  diffuseColor.rgb=mix(diffuseColor.rgb,${mud?'vec3(.135,.066,.025)':'vec3(.73,.81,.87)'},dirt);
  metalnessFactor*=1.-dirt;
  roughnessFactor=mix(roughnessFactor,.82,dirt)*(1.-.68*reach*residue.y);
 `)
}
const black=standard(0x10131a),silver=standard(0xa9aab1,.79,.26),dark=standard(0x272b31,.62),white=standard(0xf4f4ee)
const glass=standard(0x263646,.8,.115);glass.onBeforeCompile=liveReflections
const rear=standard(0x700304,.17,.22),front=standard(0xf1fcff)
rear.emissive.setHex(0xff2511);front.emissive.setHex(0xccedff);front.emissiveIntensity=3
const rubber=standard(0x17191e,0,.78);rubber.normalMap=normalMap
function part(g,m,parent,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);o.castShadow=o.receiveShadow=true;return o
}
function box(m,x,y,z,w,h,d,r=0,parent=shell){
 // Fine grille fins and trim need no bevel, especially on the rival meshes.
 const min=Math.min(w,h,d)
 const g=min<.021?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,1,Math.min(.034,min*.3))
 const o=part(g,m,parent,x,y,z)
 o.rotation.x=r;return o
}
function pipe(m,parent,a,b,r){
 const p=V(...a),q=V(...b)
 const o=part(new T.CylinderGeometry(r,r,p.distanceTo(q),10),m,parent)
 o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(V(0,1,0),q.sub(p).normalize())
 return o
}
// Sculta bodywork. All panels share the physical wheelbase and cabin datum.
const chassis=sculpted(chassisShape,true)
part(chassis,paint,shell)
greenhouse(part,shell,paint,glass,black)
const flareGeometry=sculpted(archShape,true)
const bonnet=new T.Group(),engineBay=new T.Group(),numbers=new T.Group(),stripes=new T.Group(),rs=new T.Group()
const bonnetRally=new T.Group(),bonnetStripes=new T.Group()
body.add(bonnet,engineBay,numbers,stripes,rs)
bonnet.position.set(0,.989,-1.096)
bonnet.add(bonnetRally,bonnetStripes)
part(sculpted(bonnetShape,true),paint,bonnet,0,-.989,1.096)
const redMetal=standard(0xd6220b,.54,.31),amber=standard(0xff7a15,.3,.2)
amber.emissive.setHex(0xff5a01)
const rallyLight=standard(0xfff8c0,.2,.23)
rallyLight.emissive.setHex(0xffd36a).multiplyScalar(1.25)
const liner=standard(0x11161c,.15,.64)
box(liner,0,.65,-1.56,1.359,.108,.904,0,engineBay)
box(dark,0,.755,-1.49,.976,.134,.637,0,engineBay)
box(black,0,.84,-1.43,.698,.109,.376,0,engineBay)
box(redMetal,0,.893,-1.427,.546,.023,.243,0,engineBay)
box(silver,0,.887,-1.176,1.205,.032,.054,0,engineBay)
for(let j=-3;j<=3;j++)box(silver,j*.063,.91,-1.427,.019,.008,.183,0,engineBay)
for(let j=0;j<4;j++){
 const x=-.233+j*.157
 pipe(silver,engineBay,[x,.847,-1.646],[x,.821,-1.79],.054)
 pipe(silver,engineBay,[x,.821,-1.79],[x,.694,-1.882],.054)
}
for(const k of [-1,1]){
 pipe(black,engineBay,[k*.382,.84,-1.385],[k*.565,.783,-1.621],.057)
 box(liner,k*.568,.75,-1.76,.164,.173,.322,0,engineBay)
 box(amber,k*.568,.837,-1.688,.072,.01,.057,0,engineBay)
 for(let j=0;j<5;j++){
  const h=-.017-j*.0106
  box(black,k*.438,h,-.244-j*.096,.258,.02,.072,-.115,bonnet)
 }
 box(silver,k*.569,-.083,-.77,.061,.018,.08,.115,bonnet)
 box(black,k*.569,-.073,-.77,.03,.009,.04,.115,bonnet)
}
engineBay.visible=false
export function garagePose(openAmount){
 const amount=Math.max(0,Math.min(1,openAmount))
 bonnet.rotation.x=1.09*amount
 engineBay.visible=!imported&&amount>.002
}
part(new T.SphereGeometry(1,16,8),paint,shell,0,1.476,.07).scale.set(.338,.079,.36)
box(black,0,1.501,-.197,.449,.052,.018)
for(let j=-2;j<=2;j++)box(dark,j*.088,1.504,-.21,.012,.057,.018)
box(black,0,.257,0,1.473,.108,4.12)
box(black,0,.371,2.067,1.779,.208,.151)
box(dark,0,.77,2.105,1.708,.181,.067)
box(black,0,.521,-2.127,1.031,.397,.1)
box(black,0,.228,-2.078,1.856,.11,.171)
for(let i=-4;i<=4;i++)box(dark,i*.101,.523,-2.181,.011,.309,.014)
for(let i=-3;i<=3;i++)box(dark,0,.539+i*.045,-2.181,.975,.011,.014)
for(let i=-3;i<=3;i++)box(black,i*.143,.258,2.036,.025,.134,.316)
box(black,0,.599,2.107,.607,.168,.053)
box(black,0,1.071,1.902,1.661,.064,.238)
box(paint,0,1.106,1.956,1.684,.033,.157)
box(rear,0,1.076,2.026,.487,.023,.024)
box(black,0,1.409,.962,1.408,.036,.185,.14)
box(paint,0,1.421,.974,1.421,.030,.189,.14)
// The Alpine RS adds a four-lamp pod and a deeper snow splitter.
box(black,0,.737,-2.196,1.096,.243,.158,.1,rs)
box(redMetal,0,.152,-2.07,2.089,.044,.448,0,rs)
for(let i=-1.5;i<=1.5;i++){
 const x=i*.262
 pipe(dark,rs,[x,.755,-2.239],[x,.755,-2.33],.121)
 pipe(rallyLight,rs,[x,.755,-2.33],[x,.755,-2.342],.098)
 pipe(white,rs,[x-.074,.78,-2.349],[x+.074,.78,-2.349],.004)
}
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
 const door=part(new T.PlaneGeometry(.721,.357),raceNumber,numbers,.94*k,.659,-.245)
 door.rotation.y=k*Math.PI/2
 for(let j=0;j<3;j++){
  box(j===1?white:black,k*(.949+.01*j),.623,.281+j*.141,.014,.45,.085,.33,numbers)
 }
 box(dark,k*.943,.641,.179,.019,.506,.009)
 box(white,k*.945,.581,-.041,.012,.141,1.682,0,stripes)
 box(black,k*.945,.466,-.041,.013,.037,1.682,0,stripes)
 box(white,k*.156,-.041,-.46,.188,.012,.922,-.128,bonnetStripes)
 box(black,k*.283,-.041,-.46,.031,.013,.922,-.128,bonnetStripes)
 box(white,k*.156,1.489,.162,.188,.009,.756,.009,stripes)
 box(white,k*.156,.922,2.113,.188,.128,.016,0,stripes)
 box(black,k*.283,.922,2.113,.031,.128,.016,0,stripes)
 box(black,k*.153,-.042,-.463,.067,.013,.877,-.13,bonnetRally)
 box(black,k*.153,1.489,.162,.067,.009,.756,.009,numbers)
}
part(new T.PlaneGeometry(.562,.127),badge('R4  •  04',true),shell,0,.599,2.138)
pipe(black,shell,[0,1.431,.78],[0,1.699,.984],.009)
const wing=new T.Group(),kit=new T.Group()
body.add(wing,kit)
box(black,0,1.532,1.9,2.03,.043,.354,-.126,wing)
box(paint,0,1.556,2.05,2.04,.028,.063,0,wing)
const discGeometry=sculpted(snowDisc),finGeometry=sculpted(wingFin)
const bronze=standard(0xe6a353,.62,.28)
const rimSets=[],snowBands=[],exhaust=new T.Group()
car.add(exhaust);exhaust.position.z=2.18
const flame=new T.MeshBasicMaterial({color:new T.Color(9,1.4,.12)})
for(let k of [-1,1]){
 pipe(black,shell,[.82*k,.94,-1.02],[1.049*k,1.07,-.77],.023)
 part(new T.SphereGeometry(1,14,8),paint,shell,1.025*k,1.084,-.78).scale.set(.131,.063,.104)
 box(glass,k*1.024,1.084,-.698,.174,.082,.015)
 box(black,k*.937,.865,.24,.036,.047,.198)
 pipe(dark,shell,[k*.945,.336,-.887],[k*.963,.422,.904],.017)
 box(black,k*.945,.279,0,.111,.126,1.78)
 box(paint,k*1.014,.205,0,.141,.091,1.94,0,kit)
 box(black,k*.635,1.269,1.836,.052,.57,.117,-.22,wing)
 part(finGeometry,black,wing,k*1.006,1.52,1.92).rotation.y=-Math.PI/2
 // Twin projectors, split DRL strips and amber side markers.
 box(black,k*.679,.721,-2.118,.427,.188,.087).rotation.y=-k*.105
 box(front,k*.674,.796,-2.174,.394,.024,.025).rotation.z=k*.065
 pipe(front,shell,[k*.866,.808,-2.17],[k*.965,.84,-1.962],.012)
 box(amber,k*.855,.742,-2.158,.024,.107,.022)
 for(let j=0;j<2;j++){
  const x=k*(.57+j*.145)
  pipe(silver,shell,[x,.711,-2.148],[x,.711,-2.179],.062)
  pipe(front,shell,[x,.711,-2.179],[x,.711,-2.19],.048)
 }
 box(black,k*.739,.48,-2.121,.262,.224,.093)
 for(let j=0;j<3;j++)box(dark,k*.739,.432+j*.047,-2.176,.236,.012,.036)
 box(black,k*.605,.778,2.122,.507,.189,.071).rotation.z=k*.072
 for(let j=0;j<2;j++)box(rear,k*.632,.741+j*.074,2.162,.408,.026,.026).rotation.z=k*.072
 box(rear,k*.834,.792,2.162,.026,.108,.023)
 box(amber,k*.394,.76,2.162,.042,.094,.023)
 box(black,k*.702,.523,2.123,.262,.132,.065)
 for(let j=0;j<4;j++)box(dark,k*(.609+j*.063),.522,2.161,.014,.112,.019,.25)
 box(rear,k*.701,.438,2.149,.246,.019,.018)
 // Wrap the tail signature into the rear quarter.
 pipe(black,shell,[k*.835,.79,2.134],[k*.976,.833,1.926],.052)
 pipe(rear,shell,[k*.867,.824,2.187],[k*1.045,.862,1.913],.017)
 pipe(amber,shell,[k*1.016,.819,1.93],[k*1.032,.827,1.895],.012)
 box(redMetal,k*.988,.24,1.792,.296,.339,.037,-.15,rs)
 box(black,k*1.043,.317,-1.868,.059,.097,.511,.12,rs)
 pipe(silver,shell,[k*.614,.343,1.989],[k*.614,.343,2.197],.085)
 pipe(black,shell,[k*.614,.343,2.184],[k*.614,.343,2.201],.066)
 part(new T.ConeGeometry(.076,.41,12),flame,exhaust,k*.61,.353,.19).rotation.x=Math.PI/2
 for(let z of [-1.35,1.35]){
 const arch=part(flareGeometry,paint,shell,0,0,z)
 arch.rotation.y=k*Math.PI/2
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
 part(tyre(),rubber,wheel).rotation.z=Math.PI/2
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
 rimSets[index]=variants
 disk(dark,.066,.351)
 const band=part(new T.TorusGeometry(.344,.03,6,36),standard(mud?0x7d5436:0xc4d6dd),wheel,k*.119)
 band.rotation.y=Math.PI/2;band.material.transparent=true;band.material.alphaMap=normalMap
 band.visible=false;snowBands.push(band)
 }
}
box(black,0,.174,-2.035,2.046,.09,.375,0,kit)
box(black,0,.177,2,2.035,.089,.32,0,kit)
// The outer tire casts the wheel shadow. Internal spokes and hubs do not.
for(const w of wheels)w.traverse(o=>{if(o.isMesh&&o.material!==rubber)o.castShadow=false})
// Recessed hatch panel, rear glass wiper, roof vanes and tow eye.
box(black,0,.784,2.143,.745,.12,.033)
box(rear,0,.811,2.164,.712,.014,.015)
box(silver,0,.765,2.165,.136,.023,.016)
pipe(black,shell,[0,1.117,1.854],[.469,1.182,1.736],.016)
for(let i=-3;i<=3;i++)box(black,i*.185,1.465,.716,.017,.043,.13,.15)
for(const k of [-1,1]){
 box(black,k*.95,.842,-1.36,.065,.04,.404)
 box(amber,k*1.075,1.071,-.857,.09,.021,.012)
 for(let i=0;i<3;i++)box(black,k*.936,.909,1.20+i*.097,.04,.078,.04,-.27)
 pipe(silver,shell,[k*.753,.375,2.142],[k*.753,.375,2.167],.017)
}
part(new T.TorusGeometry(.052,.014,7,18),redMetal,shell,.415,.322,2.171)
const suv=expedition({body,box,pipe,part,badge,paint,glass,black,silver,dark,front,rear,amber,white,flare:flareGeometry,chassis})
// Deform all rigid nose/bumper panels, lamps and splitter as a unit.
for(const group of [shell,bonnet,bonnetStripes,bonnetRally,kit,rs,stripes,numbers])sweep(group)
sweep(suv,true)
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
for(const group of [suv,shell,wing,kit,bonnet,engineBay,numbers,stripes,bonnetStripes,bonnetRally,rs,...wheels,...rimSets.flat()])bakeParts(group)
const ghostParts=[...shell.children,...bonnet.children.filter(m=>m.isMesh)].map(m=>{
 m.updateMatrix()
 const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 g.deleteAttribute('uv');g.deleteAttribute('normal')
 g.applyMatrix4(m.matrix)
 if(m.parent===bonnet)g.translate(...bonnet.position)
 return g
})
export const ghost=new T.Mesh(mergeGeometries(ghostParts),new T.MeshBasicMaterial({transparent:true,color:0x71edff,opacity:.18,depthWrite:false}))
ghost.visible=false;scene.add(ghost)
let imported,custom
export function configure(c){
 custom=c;paint.color.set(c.paint)
 const atlas=!imported&&c.vehicle===2
 suv.visible=atlas
 shell.visible=!atlas&&!imported
 const design=c.livery??0
 // Follow the higher belt line and the sloped rear hatch on the Atlas.
 numbers.position.y=stripes.position.y=atlas?.112:0
 wing.position.y=(atlas?.155:0)+(c.wing===1?.231:0)
 wing.position.z=atlas?.183:0
 numbers.visible=bonnetRally.visible=!imported&&design===0
 stripes.visible=bonnetStripes.visible=!imported&&design===1
 rs.visible=!imported&&c.vehicle===1
 bonnet.visible=!imported
 if(imported)engineBay.visible=false
 wing.visible=c.wing>0;wing.scale.set(c.wing===2?1:.91,c.wing===2?1:.78,1)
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
let coat=0,wet=0,lastLanding=0,bounce=1
export function animateCar(d,dt){
 if(!dt&&!d.s){coat=wet=lastLanding=0;bounce=1}
 if(d.landId!==lastLanding){lastLanding=d.landId;bounce=0}
 bounce+=dt
 const landing=(d.landing||0)*Math.cos(bounce*21)
 rear.emissiveIntensity=d.braking?6.5:.28
 exhaust.visible=!suv.visible&&!imported&&(d.fire>0||d.boost>0)
 flame.color.setRGB(...(d.boost>0?[.1,3,9]:[9,1.4,.12]))
 exhaust.scale.z=(d.boost>0?1.12:.78)+.125*Math.sin(d.s*2.1)
 flash.color.setHex(d.boost>0?0x25cfff:0xff5510)
 flash.intensity=exhaust.visible?2.8:0
 body.rotation.z=d.roll*(suv.visible?.094:.077)
 body.rotation.x=-d.load*.055-landing*.016
 body.position.y=Math.sin(d.s*3)*.003+d.impact*.12-.065*landing
 const water=d.water??depth(d.s)/.33
 wet=T.MathUtils.lerp(wet,water,1-Math.exp(-dt*(water>.03?8:.16)))
 if(!d.airborne&&(mud||!d.dry)){
  const spray=d.v*.0045+d.slide*.31+(d.spin||0)*.45
  coat=T.MathUtils.lerp(coat,.96,1-Math.exp(-dt*spray))*Math.exp(-dt*water*1.4)
 }
 residue.value.set(coat,wet)
 snowBands.forEach(m=>{m.visible=coat>.005;m.material.opacity=coat})
 for(const [index,w] of wheels.entries()){
 w.rotation.order='YXZ'
 w.rotation.x-=(d.v+(d.spin||0)*8)*dt/.373*(w.position.z>0?1-d.slide*.91+.36*d.drift*d.throttle*(1-d.slide):1)
 w.rotation.y=-d.wheels[index]
 }
}

// Bake the stock R4 once. Rivals share their meshes, with one draw for
// body paint, trim, rear lamps and one per rotating wheel.
export function rivalModels(colors){
 car.updateMatrixWorld(true)
 function combine(parts,colored=false){
  return mergeGeometries(parts.map(m=>{
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   g.applyMatrix4(m.matrixWorld)
   g.deleteAttribute('uv')
   if(!g.attributes.normal)g.computeVertexNormals()
   if(colored){
    const values=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<values.length;i+=3)m.material.color.toArray(values,i)
    g.setAttribute('color',new T.BufferAttribute(values,3))
   }
   return g
  }))
 }
 const panels=[],trim=[],lights=[]
 const atlasPanels=[],atlasTrim=[],atlasLights=[]
 for(const m of suv.children)if(m.isMesh){
  ;(m.material===paint?atlasPanels:m.material===rear?atlasLights:atlasTrim).push(m)
 }
 const atlasParts=[combine([...atlasPanels,...bonnet.children.filter(m=>m.isMesh&&m.material===paint)]),combine(atlasTrim,true),combine(atlasLights)]
 for(const group of [shell,bonnet,bonnetStripes,stripes,kit,wing]){
  for(const m of group.children)if(m.isMesh&&!m.material.transparent){
   ;(m.material===paint?panels:m.material===rear?lights:trim).push(m)
  }
 }
 const painted=combine(panels),details=combine(trim,true),lamps=combine(lights)
 const tyres=wheels.map((w,i)=>{
  const {x,y,z}=w.position
  const g=combine([...w.children,...rimSets[i][0].children].filter(m=>m.isMesh&&!m.material.transparent),true).translate(-x,-y,-z)
   g.computeBoundingSphere()
   if(g.boundingSphere.radius>.44)throw Error('Rim outside hub: '+w.name)
   return g
 })
 return colors.map(color=>{
  const root=new T.Group(),frame=new T.Group()
  scene.add(root);root.add(frame);root.visible=false
  const finish=standard(color,.34,.26),brakes=rear.clone()
  const parts=new T.MeshStandardMaterial({vertexColors:true})
  const hatch=[painted,details,lamps]
  const panels=hatch.map((g,i)=>part(g,[finish,parts,brakes][i],frame))
  const hubs=tyres.map((g,i)=>{
   const {x,y,z}=wheels[i].position
   return part(g,parts,root,x,y,z)
  })
  return {root,update(b,dt,fade){
   panels.forEach((m,i)=>m.geometry=(b.atlas?atlasParts:hatch)[i])
   for(const mat of [finish,parts,brakes]){
    if(mat.transparent!==(fade<1)){mat.transparent=fade<1;mat.needsUpdate=true}
    mat.opacity=fade
   }
   brakes.emissiveIntensity=b.braking?6.5:.28
   frame.rotation.set(-b.load*.055,0,b.roll*.062)
   for(const [i,w] of hubs.entries()){
    w.rotation.order='YXZ'
    w.rotation.x-=b.v*dt/.373
    w.rotation.y=-b.wheels[i]
   }
  }}
 })
}
